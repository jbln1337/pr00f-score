"""Minimal Telegram bot (long polling). Env: BOT_TOKEN, COINGECKO_API_KEY. Commands: /score <address> or just paste an address."""
import json, os, re, time, urllib.request, urllib.parse
import score

TOKEN = os.environ.get("BOT_TOKEN")
API = f"https://api.telegram.org/bot{TOKEN}/"

def tg(method, **kw):
    data = urllib.parse.urlencode(kw).encode()
    with urllib.request.urlopen(urllib.request.Request(API + method, data), timeout=40) as r:
        return json.loads(r.read())

def handle(text):
    """Pure function: message text -> reply text (testable without Telegram)."""
    text = (text or "").strip()
    if text.startswith(("/start", "/help")):
        return "PR00F SCORE\nPaste a Solana token address (or /score <address>) and get a 0-100 rug-risk report.\n\n" + score.NFA
    m = re.search(r"[1-9A-HJ-NP-Za-km-z]{32,44}", text)
    if not m: return "Send a Solana token address, e.g. /score JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"
    try: return score.text_report(score.analyze(m.group(0)))
    except (ValueError, LookupError) as e: return "⚠️ " + str(e)
    except Exception as e: return "⚠️ Upstream error, try again in a minute."

def main():
    if not TOKEN: raise SystemExit("BOT_TOKEN not set")
    off = 0
    while True:
        try:
            for u in tg("getUpdates", offset=off, timeout=30)["result"]:
                off = u["update_id"] + 1
                msg = u.get("message") or {}
                if msg.get("text"):
                    tg("sendMessage", chat_id=msg["chat"]["id"], text=handle(msg["text"]), disable_web_page_preview="true")
        except Exception: time.sleep(3)

if __name__ == "__main__": main()
