"""Tiny backend proxy + static host. The CoinGecko key stays server-side."""
import json, os, time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import score

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
CACHE = {}; HITS = {}

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send(self, code, body, ctype="application/json"):
        self.send_response(code); self.send_header("content-type", ctype); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/score":
            ip = self.client_address[0]; now = time.time()
            HITS[ip] = [t for t in HITS.get(ip, []) if now - t < 60] + [now]
            if len(HITS[ip]) > 20: return self.send(429, b'{"error":"rate limited, slow down"}')
            a = (parse_qs(u.query).get("address") or [""])[0].strip()
            try:
                c = CACHE.get(a)
                if not c or now - c[0] > 60: c = CACHE[a] = (now, score.analyze(a))
                r = dict(c[1]); r["nfa"] = score.NFA; r["attribution"] = score.ATTR
                return self.send(200, json.dumps(r).encode())
            except (ValueError, LookupError) as e: return self.send(400, json.dumps({"error": str(e)}).encode())
            except Exception as e: return self.send(502, json.dumps({"error": "upstream error: " + type(e).__name__}).encode())
        p = "index.html" if u.path in ("/", "") else u.path.lstrip("/")
        fp = os.path.normpath(os.path.join(WEB, p))
        if not fp.startswith(WEB) or not os.path.isfile(fp): return self.send(404, b"not found", "text/plain")
        self.send(200, open(fp, "rb").read(), {"html": "text/html", "js": "text/javascript", "css": "text/css"}.get(fp.rsplit(".", 1)[-1], "application/octet-stream"))

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    print("PR00F Score on http://localhost:%d" % port)
    ThreadingHTTPServer(("0.0.0.0", port), H).serve_forever()
