"""PR00F Score core: CoinGecko onchain API + Solana RPC -> 0-100 rug-risk report. Stdlib only."""
import json, os, re, time, urllib.request, urllib.error
from datetime import datetime, timezone

CG = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana"
ADDR = re.compile(r"^[1-9A-HJ-NP-Za-km-z]{32,44}$")

def _load_env():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    if os.path.exists(p):
        for l in open(p):
            if "=" in l and not l.startswith("#"):
                k, v = l.strip().split("=", 1); os.environ.setdefault(k, v)
_load_env()

def _http(url, data=None, headers=None, timeout=15):
    req = urllib.request.Request(url, data=data, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read())

def cg(path):
    key = os.environ.get("COINGECKO_API_KEY")
    if not key: raise RuntimeError("COINGECKO_API_KEY not set")
    for i in range(3):
        try:
            return _http(f"{CG}/{path}", headers={"x-cg-pro-api-key": key, "accept": "application/json"})
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if e.code == 429 and i < 2: time.sleep(1.5); continue
            raise

def rpc(method, params):
    """If HELIUS_API_KEY is set, use Helius first, then SOLANA_RPC_URL, then public endpoints."""
    urls = []
    helius = os.environ.get("HELIUS_API_KEY")
    if helius:
        urls.append(f"https://mainnet.helius-rpc.com/?api-key={helius}")
    urls += [u for u in (os.environ.get("SOLANA_RPC_URL"), "https://solana-rpc.publicnode.com",
                        "https://api.mainnet-beta.solana.com") if u]
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode()
    for url in dict.fromkeys(urls):
        try:
            r = _http(url, body, {"content-type": "application/json", "user-agent": "pr00f-score"}, timeout=8)
            if "result" in r: return r["result"]
        except Exception:
            pass
    return None

def f(x):
    try: return float(x)
    except (TypeError, ValueError): return None

def onchain_mint(addr):
    """Solana RPC: read the SPL mint account directly (authorities, supply, decimals)."""
    res = rpc("getAccountInfo", [addr, {"encoding": "jsonParsed"}])
    v = (res or {}).get("value")
    if not v: return None
    d = v.get("data")
    if not isinstance(d, dict) or d.get("parsed", {}).get("type") != "mint": return {"not_mint": True}
    i = d["parsed"]["info"]
    return {"mint_authority": i.get("mintAuthority"), "freeze_authority": i.get("freezeAuthority"),
            "supply": f(i.get("supply")), "decimals": i.get("decimals"), "program": v.get("owner")}

def onchain_top(addr, supply, decimals):
    """Solana RPC: top-10 token accounts share of supply (best effort, heavy call)."""
    res = rpc("getTokenLargestAccounts", [addr])
    if not res or not supply: return None
    vals = [f(x["amount"]) for x in res["value"][:10]]
    return round(sum(vals) / supply * 100, 2)

def analyze(addr):
    addr = addr.strip()
    if not ADDR.match(addr): raise ValueError("Not a valid Solana address")
    tok = cg(f"tokens/{addr}")
    if not tok: raise LookupError("CoinGecko has no onchain data for this token (no pools yet?)")
    t = tok["data"]["attributes"]
    info = ((cg(f"tokens/{addr}/info") or {}).get("data") or {}).get("attributes", {})
    hd = (cg(f"tokens/{addr}/top_holders") or {}).get("data")
    holders_cg = hd.get("attributes", {}).get("holders", []) if isinstance(hd, dict) else []
    pools = (cg(f"tokens/{addr}/pools?page=1") or {}).get("data", [])
    mint = onchain_mint(addr)
    r = {"address": addr, "name": t.get("name"), "symbol": t.get("symbol"), "image": t.get("image_url"),
         "price_usd": f(t.get("price_usd")), "fdv_usd": f(t.get("fdv_usd")), "mcap_usd": f(t.get("market_cap_usd")),
         "volume_24h_usd": f((t.get("volume_usd") or {}).get("h24")), "liquidity_usd": f(t.get("total_reserve_in_usd")),
         "gt_score": info.get("gt_score"), "holders_count": (info.get("holders") or {}).get("count"),
         "is_honeypot": info.get("is_honeypot"), "dev_holding_pct": f(info.get("developer_holding_percentage"))}
    # pools / age / pressure
    pl = []
    buys = sells = 0; created = []
    for p in pools:
        a = p["attributes"]
        h = (a.get("transactions") or {}).get("h24") or {}
        buys += h.get("buys", 0); sells += h.get("sells", 0)
        if a.get("pool_created_at"): created.append(a["pool_created_at"])
        pl.append({"name": a.get("name"), "dex": p["relationships"]["dex"]["data"]["id"], "address": a["address"],
                   "liquidity_usd": f(a.get("reserve_in_usd")), "volume_24h_usd": f((a.get("volume_usd") or {}).get("h24"))})
    # fallback to pool-level numbers for fresh tokens (e.g. pump.fun) where token-level fields are empty
    if pools:
        pa = pools[0]["attributes"]
        if r["liquidity_usd"] is None: r["liquidity_usd"] = sum(x["liquidity_usd"] or 0 for x in pl) or None
        if r["volume_24h_usd"] is None: r["volume_24h_usd"] = sum(x["volume_24h_usd"] or 0 for x in pl)
        if r["fdv_usd"] is None: r["fdv_usd"] = f(pa.get("fdv_usd"))
        if r["mcap_usd"] is None: r["mcap_usd"] = f(pa.get("market_cap_usd"))
        if r["price_usd"] is None: r["price_usd"] = f(pa.get("base_token_price_usd"))
    r["pools"] = pl[:5]; r["pool_count"] = len(pools)
    r["buys_24h"], r["sells_24h"] = buys, sells
    r["sell_ratio"] = round(sells / (buys + sells), 3) if buys + sells else None
    r["price_change_24h_pct"] = f(((pools[0]["attributes"].get("price_change_percentage") or {}).get("h24"))) if pools else None
    if created:
        c = min(created); r["pool_created_at"] = c
        r["pool_age_hours"] = round((datetime.now(timezone.utc) - datetime.fromisoformat(c.replace("Z", "+00:00"))).total_seconds() / 3600, 1)
    else: r["pool_age_hours"] = None
    # authorities: Solana RPC first, CoinGecko as fallback/cross-check
    if mint and not mint.get("not_mint"):
        r["mint_authority"] = "active" if mint["mint_authority"] else "revoked"
        r["freeze_authority"] = "active" if mint["freeze_authority"] else "revoked"
        r["authority_source"] = "Solana RPC getAccountInfo"
        r["token_program"] = mint["program"]
    else:
        m, fr = info.get("mint_authority"), info.get("freeze_authority")
        r["mint_authority"] = {"no": "revoked", "yes": "active"}.get(m, "unknown")
        r["freeze_authority"] = {"no": "revoked", "yes": "active"}.get(fr, "unknown")
        r["authority_source"] = "CoinGecko token info (Solana RPC unavailable)"
    if r["fdv_usd"] is None and r["price_usd"] and mint and mint.get("supply"):
        r["fdv_usd"] = r["price_usd"] * mint["supply"] / 10 ** (mint["decimals"] or 0)  # price x supply from Solana RPC
        if r["mcap_usd"] is None: r["mcap_usd"] = r["fdv_usd"]
    # holders
    top10 = None; src = None
    dist = (info.get("holders") or {}).get("distribution_percentage") or {}
    if f(dist.get("top_10")) is not None: top10, src = f(dist["top_10"]), "CoinGecko holders"
    elif holders_cg: top10, src = round(sum(f(h["percentage"]) or 0 for h in holders_cg[:10]), 2), "CoinGecko top holders"
    r["top10_pct"], r["top10_source"] = top10, src
    r["top1_pct"] = f(holders_cg[0]["percentage"]) if holders_cg else None
    if top10 is None and mint and not mint.get("not_mint"):
        rt = onchain_top(addr, mint["supply"], mint["decimals"])
        r["top10_pct_rpc"] = rt
        if top10 is None and rt is not None: r["top10_pct"], r["top10_source"] = rt, "Solana RPC getTokenLargestAccounts"
    # LP info
    big = max(pl, key=lambda x: x["liquidity_usd"] or 0) if pl else None
    r["lp"] = {"main_pool": big["name"] + " on " + big["dex"] if big else None,
               "main_pool_share_pct": round((big["liquidity_usd"] or 0) / r["liquidity_usd"] * 100, 1) if big and r["liquidity_usd"] else None,
               "liq_to_fdv_pct": round(r["liquidity_usd"] / r["fdv_usd"] * 100, 3) if r["liquidity_usd"] and r["fdv_usd"] else None}
    r.update(score(r))
    return r

def score(r):
    pts, why = 0, []
    def add(n, msg): 
        nonlocal pts; pts += n; why.append({"points": n, "text": msg})
    if r["mint_authority"] == "active": add(25, "Mint authority is active: the creator can print unlimited new tokens.")
    elif r["mint_authority"] == "unknown": add(5, "Could not verify mint authority.")
    if r["freeze_authority"] == "active": add(20, "Freeze authority is active: the creator can freeze your tokens.")
    elif r["freeze_authority"] == "unknown": add(5, "Could not verify freeze authority.")
    if r.get("is_honeypot") == "yes": add(40, "Flagged as honeypot: selling may be impossible.")
    t = r["top10_pct"]
    if t is None: add(5, "Holder concentration unavailable.")
    elif t > 80: add(25, f"Top 10 holders own {t:.0f}% of supply: extreme concentration.")
    elif t > 60: add(18, f"Top 10 holders own {t:.0f}% of supply: heavy concentration (may include team vaults/pools).")
    elif t > 40: add(10, f"Top 10 holders own {t:.0f}% of supply.")
    elif t > 25: add(5, f"Top 10 holders own {t:.0f}% of supply: moderate.")
    L = r["liquidity_usd"]
    if not L: add(25, "No measurable liquidity.")
    elif L < 5_000: add(25, f"Liquidity is only ${L:,.0f}: tiny, any sale moves the price a lot.")
    elif L < 25_000: add(18, f"Liquidity is low (${L:,.0f}).")
    elif L < 100_000: add(10, f"Liquidity is modest (${L:,.0f}).")
    elif L < 500_000: add(4, f"Liquidity is OK for small trades (${L:,.0f}).")
    a = r["pool_age_hours"]
    if a is None: add(8, "Pool age unknown.")
    elif a < 1: add(15, "Pool is less than 1 hour old.")
    elif a < 24: add(10, f"Pool is only {a:.0f} hours old.")
    elif a < 168: add(5, f"Pool is {a/24:.1f} days old: still new.")
    lf = r["lp"]["liq_to_fdv_pct"]
    if lf is not None and lf < 0.5: add(8, f"Liquidity is just {lf:.2f}% of FDV: price can collapse on small sells.")
    elif lf is not None and lf < 2: add(4, f"Liquidity is {lf:.2f}% of FDV: thin.")
    n = r["buys_24h"] + r["sells_24h"]
    if n >= 30 and r["sell_ratio"] and r["sell_ratio"] > 0.6: add(8, f"Sell pressure: {r['sell_ratio']*100:.0f}% of 24h trades are sells.")
    if r.get("gt_score") is not None and r["gt_score"] < 40: add(5, f"Low CoinGecko/GeckoTerminal trust score ({r['gt_score']:.0f}/100).")
    if r.get("dev_holding_pct") and r["dev_holding_pct"] > 10: add(8, f"Developer holds {r['dev_holding_pct']:.0f}% of supply.")
    s = min(100, pts)
    if not why: why.append({"points": 0, "text": "No red flags found in the checked signals."})
    label = "LOW" if s < 25 else "MEDIUM" if s < 50 else "HIGH" if s < 75 else "EXTREME"
    return {"score": s, "label": label, "reasons": why}

NFA = "Not financial advice. Heuristic score from public data; it can miss scams. Do your own research."
ATTR = "Data: CoinGecko API (onchain / GeckoTerminal) + Solana RPC"

def fmt(x, p="$"):
    if x is None: return "n/a"
    for lim, s in ((1e9, "B"), (1e6, "M"), (1e3, "K")):
        if abs(x) >= lim: return f"{p}{x/lim:.2f}{s}"
    return f"{p}{x:,.2f}"

def price(x):
    if x is None: return "n/a"
    return f"${x:,.2f}" if x >= 1 else f"${x:.8f}".rstrip("0")

def text_report(r):
    age = "n/a" if r["pool_age_hours"] is None else (f"{r['pool_age_hours']:.0f}h" if r["pool_age_hours"] < 48 else f"{r['pool_age_hours']/24:.0f}d")
    e = {"LOW": "🟢", "MEDIUM": "🟡", "HIGH": "🟠", "EXTREME": "🔴"}[r["label"]]
    lines = [f"PR00F SCORE — {r['name']} (${r['symbol']})", f"{e} RISK {r['score']}/100 · {r['label']}", "",
        f"Price {price(r['price_usd'])} · Vol 24h {fmt(r['volume_24h_usd'])}",
        f"Liquidity {fmt(r['liquidity_usd'])} · FDV {fmt(r['fdv_usd'])} · MCap {fmt(r['mcap_usd'])}",
        f"Pool age {age} · Buys/Sells 24h {r['buys_24h']}/{r['sells_24h']}",
        f"Mint auth: {r['mint_authority']} · Freeze auth: {r['freeze_authority']}",
        f"Top-10 holders: {r['top10_pct']}%" if r["top10_pct"] is not None else "Top-10 holders: n/a",
        f"LP: {r['lp']['main_pool'] or 'n/a'}", "", "Why:"]
    lines += [f"• {x['text']}" for x in r["reasons"]]
    lines += ["", NFA, ATTR]
    return "\n".join(lines)

if __name__ == "__main__":
    import sys
    r = analyze(sys.argv[1]); print(text_report(r)); 
