const INDEX_HTML = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>PR00F Score</title><script src=\"https://telegram.org/js/telegram-web-app.js\"></script>\n<style>\n:root{--bg:#0a0d0a;--fg:#c8f7c5;--dim:#6b8f6b;--ok:#3ddc84;--mid:#f5d90a;--hi:#ff9f1c;--bad:#ff4d4d;--line:#1c2b1c}\n*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 ui-monospace,Menlo,Consolas,monospace}\nmain{max-width:640px;margin:0 auto;padding:20px 14px 40px}h1{font-size:24px;letter-spacing:2px;margin:0}h1 span{color:var(--ok)}\n.sub{color:var(--dim);margin:2px 0 16px}form{display:flex;gap:8px}input{flex:1;min-width:0;background:#000;border:1px solid var(--line);color:var(--fg);padding:10px;font:inherit;border-radius:4px}\nbutton{background:var(--ok);color:#000;border:0;padding:10px 14px;font:inherit;font-weight:700;border-radius:4px;cursor:pointer}\n.card{border:1px solid var(--line);border-radius:6px;padding:14px;margin-top:14px;background:#0d130d}\n.big{font-size:56px;font-weight:700;line-height:1}.lbl{font-size:16px;margin-left:8px}.bar{height:8px;background:#000;border-radius:4px;margin:10px 0;overflow:hidden}.bar i{display:block;height:100%}\n.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 16px}.grid div span{display:block;color:var(--dim);font-size:11px;text-transform:uppercase}\nul{padding-left:18px;margin:6px 0}li{margin:4px 0}.note,.foot{color:var(--dim);font-size:12px}.err{color:var(--bad)}a{color:var(--ok)}\n.tk{display:flex;align-items:center;gap:10px}.tk img{width:36px;height:36px;border-radius:50%}\n.ex{margin-top:8px;font-size:12px;color:var(--dim)}.ex a{cursor:pointer;margin-right:10px}\n</style></head><body><main>\n<h1>PR<span>00</span>F <span>SCORE</span></h1><div class=\"sub\">Paste a Solana token address. Get a 0–100 rug-risk check before you buy.</div>\n<form id=\"f\"><input id=\"a\" placeholder=\"Token mint address\" autocomplete=\"off\" spellcheck=\"false\"><button>SCAN</button></form>\n<div class=\"ex\">try: <a data-a=\"JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN\">JUP</a><a data-a=\"DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263\">BONK</a></div>\n<div id=\"out\"></div>\n<p class=\"foot\" style=\"margin-top:24px\">Data: <a href=\"https://www.coingecko.com/en/api\" target=\"_blank\">CoinGecko API</a> (onchain / GeckoTerminal) + Solana RPC. Not financial advice.</p>\n</main><script>\nconst $=id=>document.getElementById(id),out=$('out');\nconst fm=(x,p='$')=>{if(x==null)return'n/a';for(const[l,s]of[[1e9,'B'],[1e6,'M'],[1e3,'K']])if(Math.abs(x)>=l)return p+(x/l).toFixed(2)+s;return p+x.toLocaleString(undefined,{maximumFractionDigits:2})};\nconst pr=x=>x==null?'n/a':x>=1?'$'+x.toFixed(2):'$'+x.toFixed(8).replace(/0+$/,'');\nconst col=l=>({LOW:'var(--ok)',MEDIUM:'var(--mid)',HIGH:'var(--hi)',EXTREME:'var(--bad)'}[l]);\nconst esc=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));\nfunction age(h){return h==null?'n/a':h<48?Math.round(h)+'h':Math.round(h/24)+'d'}\nfunction render(r){const c=col(r.label),au=v=>`<b style=\"color:${v=='active'?'var(--bad)':v=='revoked'?'var(--ok)':'var(--mid)'}\">${v}</b>`;\nout.innerHTML=`<div class=\"card\"><div class=\"tk\">${r.image?`<img src=\"${esc(r.image)}\">`:''}<div><b>${esc(r.name)}</b> $${esc(r.symbol)}<div class=\"note\">${esc(r.address)}</div></div></div></div>\n<div class=\"card\"><span class=\"big\" style=\"color:${c}\">${r.score}</span><span class=\"lbl\" style=\"color:${c}\">/100 · ${r.label} RISK</span>\n<div class=\"bar\"><i style=\"width:${r.score}%;background:${c}\"></i></div><ul>${r.reasons.map(x=>`<li>${esc(x.text)}</li>`).join('')}</ul></div>\n<div class=\"card grid\"><div><span>Price</span>${pr(r.price_usd)}</div><div><span>Volume 24h</span>${fm(r.volume_24h_usd)}</div>\n<div><span>Liquidity</span>${fm(r.liquidity_usd)}</div><div><span>FDV / MCap</span>${fm(r.fdv_usd)} / ${fm(r.mcap_usd)}</div>\n<div><span>Pool age</span>${age(r.pool_age_hours)}</div><div><span>Buys / sells 24h</span>${r.buys_24h} / ${r.sells_24h}${r.sell_ratio!=null?` (${Math.round(r.sell_ratio*100)}% sells)`:''}</div>\n<div><span>Mint authority</span>${au(r.mint_authority)}</div><div><span>Freeze authority</span>${au(r.freeze_authority)}</div>\n<div><span>Top-10 holders</span>${r.top10_pct==null?'n/a':r.top10_pct.toFixed(1)+'%'}</div><div><span>Holders</span>${r.holders_count??'n/a'}</div>\n<div style=\"grid-column:1/3\"><span>LP</span>${esc(r.lp.main_pool||'n/a')}${r.lp.liq_to_fdv_pct!=null?` · liquidity = ${r.lp.liq_to_fdv_pct}% of FDV`:''} · ${r.pool_count} pool(s)</div></div>\n<p class=\"note\">⚠ ${esc(r.nfa)}<br>Authorities via: ${esc(r.authority_source)}. ${esc(r.attribution)}</p>`}\nasync function go(a){out.innerHTML='<div class=\"card\">scanning…</div>';try{const j=await(await fetch('/api/score?address='+encodeURIComponent(a))).json();j.error?out.innerHTML=`<div class=\"card err\">${esc(j.error)}</div>`:render(j)}catch(e){out.innerHTML='<div class=\"card err\">network error</div>'}}\n$('f').onsubmit=e=>{e.preventDefault();const a=$('a').value.trim();if(a)go(a)};\ndocument.querySelectorAll('.ex a').forEach(x=>x.onclick=()=>{$('a').value=x.dataset.a;go(x.dataset.a)});\nif(window.Telegram?.WebApp){Telegram.WebApp.ready();Telegram.WebApp.expand()}\nconst q=new URLSearchParams(location.search).get('address');if(q){$('a').value=q;go(q)}\n</script></body></html>\n";
// PR00F Score on Cloudflare Workers: port of score.py + server.py. Secret: COINGECKO_API_KEY. Optional: HELIUS_API_KEY, SOLANA_RPC_URL.
const CG = "https://pro-api.coingecko.com/api/v3/onchain/networks/solana";
const ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const NFA = "Not financial advice. Heuristic score from public data; it can miss scams. Do your own research.";
const ATTR = "Data: CoinGecko API (onchain / GeckoTerminal) + Solana RPC";
const f = (x) => { const n = parseFloat(x); return Number.isFinite(n) ? n : null; };
const cache = new Map(), hits = new Map();

async function cg(env, path) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(`${CG}/${path}`, { headers: { "x-cg-pro-api-key": env.COINGECKO_API_KEY, accept: "application/json" } });
    if (r.status === 404) return null;
    if (r.status === 429 && i < 2) { await new Promise((s) => setTimeout(s, 1500)); continue; }
    if (!r.ok) throw new Error("cg " + r.status);
    return r.json();
  }
}
async function rpc(env, method, params) {
  const urls = [...new Set([
    env.HELIUS_API_KEY ? `https://mainnet.helius-rpc.com/?api-key=${env.HELIUS_API_KEY}` : null,
    env.SOLANA_RPC_URL, "https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com"
  ].filter(Boolean))];
  for (const u of urls) {
    try {
      const r = await fetch(u, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(8000) });
      const j = await r.json(); if (j.result !== undefined) return j.result;
    } catch (e) {}
  }
  return null;
}

async function analyze(env, addr) {
  if (!ADDR.test(addr)) throw Object.assign(new Error("Not a valid Solana address"), { user: 1 });
  const [tok, infoR, hdR, plR, acc] = await Promise.all([
    cg(env, `tokens/${addr}`), cg(env, `tokens/${addr}/info`), cg(env, `tokens/${addr}/top_holders`), cg(env, `tokens/${addr}/pools?page=1`),
    rpc(env, "getAccountInfo", [addr, { encoding: "jsonParsed" }]),
  ]);
  if (!tok) throw Object.assign(new Error("CoinGecko has no onchain data for this token (no pools yet?)"), { user: 1 });
  const t = tok.data.attributes, info = infoR?.data?.attributes || {};
  const hd = hdR?.data, holdersCg = hd && !Array.isArray(hd) ? hd.attributes?.holders || [] : [];
  const pools = plR?.data || [];
  let mint = null; const d = acc?.value?.data;
  if (d && typeof d === "object" && d.parsed?.type === "mint") { const i = d.parsed.info;
    mint = { ma: i.mintAuthority, fa: i.freezeAuthority, supply: f(i.supply), decimals: i.decimals, program: acc.value.owner }; }
  const r = { address: addr, name: t.name, symbol: t.symbol, image: t.image_url, price_usd: f(t.price_usd), fdv_usd: f(t.fdv_usd), mcap_usd: f(t.market_cap_usd),
    volume_24h_usd: f(t.volume_usd?.h24), liquidity_usd: f(t.total_reserve_in_usd), gt_score: info.gt_score ?? null, holders_count: info.holders?.count ?? null,
    is_honeypot: info.is_honeypot, dev_holding_pct: f(info.developer_holding_percentage) };
  let buys = 0, sells = 0; const created = [], pl = [];
  for (const p of pools) { const a = p.attributes, h = a.transactions?.h24 || {};
    buys += h.buys || 0; sells += h.sells || 0; if (a.pool_created_at) created.push(a.pool_created_at);
    pl.push({ name: a.name, dex: p.relationships.dex.data.id, address: a.address, liquidity_usd: f(a.reserve_in_usd), volume_24h_usd: f(a.volume_usd?.h24) }); }
  if (pools.length) { const pa = pools[0].attributes;
    if (r.liquidity_usd == null) r.liquidity_usd = pl.reduce((s, x) => s + (x.liquidity_usd || 0), 0) || null;
    if (r.volume_24h_usd == null) r.volume_24h_usd = pl.reduce((s, x) => s + (x.volume_24h_usd || 0), 0);
    if (r.fdv_usd == null) r.fdv_usd = f(pa.fdv_usd); if (r.mcap_usd == null) r.mcap_usd = f(pa.market_cap_usd);
    if (r.price_usd == null) r.price_usd = f(pa.base_token_price_usd); }
  r.pools = pl.slice(0, 5); r.pool_count = pools.length; r.buys_24h = buys; r.sells_24h = sells;
  r.sell_ratio = buys + sells ? Math.round((sells / (buys + sells)) * 1000) / 1000 : null;
  r.price_change_24h_pct = pools.length ? f(pools[0].attributes.price_change_percentage?.h24) : null;
  if (created.length) { const c = created.sort()[0]; r.pool_created_at = c; r.pool_age_hours = Math.round((Date.now() - Date.parse(c)) / 36e4) / 10; } else r.pool_age_hours = null;
  if (mint) { r.mint_authority = mint.ma ? "active" : "revoked"; r.freeze_authority = mint.fa ? "active" : "revoked";
    r.authority_source = "Solana RPC getAccountInfo"; r.token_program = mint.program; }
  else { const m = { no: "revoked", yes: "active" }; r.mint_authority = m[info.mint_authority] || "unknown"; r.freeze_authority = m[info.freeze_authority] || "unknown";
    r.authority_source = "CoinGecko token info (Solana RPC unavailable)"; }
  if (r.fdv_usd == null && r.price_usd && mint?.supply) { r.fdv_usd = (r.price_usd * mint.supply) / 10 ** (mint.decimals || 0); if (r.mcap_usd == null) r.mcap_usd = r.fdv_usd; }
  let top10 = null, src = null; const dist = info.holders?.distribution_percentage || {};
  if (f(dist.top_10) != null) { top10 = f(dist.top_10); src = "CoinGecko holders"; }
  else if (holdersCg.length) { top10 = Math.round(holdersCg.slice(0, 10).reduce((s, h) => s + (f(h.percentage) || 0), 0) * 100) / 100; src = "CoinGecko top holders"; }
  if (top10 == null && mint?.supply) { const res = await rpc(env, "getTokenLargestAccounts", [addr]);
    if (res) { top10 = Math.round((res.value.slice(0, 10).reduce((s, x) => s + f(x.amount), 0) / mint.supply) * 1e4) / 100; src = "Solana RPC getTokenLargestAccounts"; } }
  r.top10_pct = top10; r.top10_source = src; r.top1_pct = holdersCg.length ? f(holdersCg[0].percentage) : null;
  const big = pl.reduce((b, x) => (!b || (x.liquidity_usd || 0) > (b.liquidity_usd || 0) ? x : b), null);
  r.lp = { main_pool: big ? big.name + " on " + big.dex : null,
    main_pool_share_pct: big && r.liquidity_usd ? Math.round(((big.liquidity_usd || 0) / r.liquidity_usd) * 1000) / 10 : null,
    liq_to_fdv_pct: r.liquidity_usd && r.fdv_usd ? Math.round((r.liquidity_usd / r.fdv_usd) * 1e5) / 1e3 : null };
  return Object.assign(r, score(r));
}

function score(r) {
  let pts = 0; const why = []; const add = (n, text) => { pts += n; why.push({ points: n, text }); };
  const usd = (x) => "$" + Math.round(x).toLocaleString("en-US");
  if (r.mint_authority === "active") add(25, "Mint authority is active: the creator can print unlimited new tokens."); else if (r.mint_authority === "unknown") add(5, "Could not verify mint authority.");
  if (r.freeze_authority === "active") add(20, "Freeze authority is active: the creator can freeze your tokens."); else if (r.freeze_authority === "unknown") add(5, "Could not verify freeze authority.");
  if (r.is_honeypot === "yes") add(40, "Flagged as honeypot: selling may be impossible.");
  const t = r.top10_pct;
  if (t == null) add(5, "Holder concentration unavailable.");
  else if (t > 80) add(25, `Top 10 holders own ${t.toFixed(0)}% of supply: extreme concentration.`);
  else if (t > 60) add(18, `Top 10 holders own ${t.toFixed(0)}% of supply: heavy concentration (may include team vaults/pools).`);
  else if (t > 40) add(10, `Top 10 holders own ${t.toFixed(0)}% of supply.`);
  else if (t > 25) add(5, `Top 10 holders own ${t.toFixed(0)}% of supply: moderate.`);
  const L = r.liquidity_usd;
  if (!L) add(25, "No measurable liquidity."); else if (L < 5e3) add(25, `Liquidity is only ${usd(L)}: tiny, any sale moves the price a lot.`);
  else if (L < 25e3) add(18, `Liquidity is low (${usd(L)}).`); else if (L < 1e5) add(10, `Liquidity is modest (${usd(L)}).`); else if (L < 5e5) add(4, `Liquidity is OK for small trades (${usd(L)}).`);
  const a = r.pool_age_hours;
  if (a == null) add(8, "Pool age unknown."); else if (a < 1) add(15, "Pool is less than 1 hour old."); else if (a < 24) add(10, `Pool is only ${a.toFixed(0)} hours old.`); else if (a < 168) add(5, `Pool is ${(a / 24).toFixed(1)} days old: still new.`);
  const lf = r.lp.liq_to_fdv_pct;
  if (lf != null && lf < 0.5) add(8, `Liquidity is just ${lf.toFixed(2)}% of FDV: price can collapse on small sells.`); else if (lf != null && lf < 2) add(4, `Liquidity is ${lf.toFixed(2)}% of FDV: thin.`);
  if (r.buys_24h + r.sells_24h >= 30 && r.sell_ratio > 0.6) add(8, `Sell pressure: ${Math.round(r.sell_ratio * 100)}% of 24h trades are sells.`);
  if (r.gt_score != null && r.gt_score < 40) add(5, `Low CoinGecko/GeckoTerminal trust score (${r.gt_score.toFixed(0)}/100).`);
  if (r.dev_holding_pct > 10) add(8, `Developer holds ${r.dev_holding_pct.toFixed(0)}% of supply.`);
  const s = Math.min(100, pts); if (!why.length) why.push({ points: 0, text: "No red flags found in the checked signals." });
  return { score: s, label: s < 25 ? "LOW" : s < 50 ? "MEDIUM" : s < 75 ? "HIGH" : "EXTREME", reasons: why };
}

const json = (o, c = 200) => new Response(JSON.stringify(o), { status: c, headers: { "content-type": "application/json" } });
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname !== "/api/score") return u.pathname === "/" ? new Response(INDEX_HTML, { headers: { "content-type": "text/html; charset=utf-8" } }) : new Response("not found", { status: 404 });
    if (!env.COINGECKO_API_KEY) return json({ error: "COINGECKO_API_KEY secret is not configured on this Worker" }, 503);
    const ip = req.headers.get("cf-connecting-ip") || "x", now = Date.now();
    const h = (hits.get(ip) || []).filter((x) => now - x < 6e4).concat(now); hits.set(ip, h);
    if (h.length > 20) return json({ error: "rate limited, slow down" }, 429);
    const a = (u.searchParams.get("address") || "").trim();
    try {
      let c = cache.get(a);
      if (!c || now - c[0] > 6e4) { c = [now, await analyze(env, a)]; cache.set(a, c); if (cache.size > 200) cache.clear(); }
      return json({ ...c[1], nfa: NFA, attribution: ATTR });
    } catch (e) { return e.user ? json({ error: e.message }, 400) : json({ error: "upstream error" }, 502); }
  },
};
