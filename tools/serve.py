"""Local server for the site: python tools/serve.py, then http://artpulse.localhost:4173.
The browser keeps no old copies, and an open page reloads by itself when a file changes (not /admin/, where someone may be typing)."""
import functools
import http.server
import io
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
RELOAD = b"""<script>(() => { let seen; setInterval(async () => { try {
  const now = await (await fetch("/__changed")).text(); if (seen && now !== seen) location.reload(); seen = now;
} catch { /* server stopped */ } }, 1000); })();</script>"""


def changed():
    files = [f for d in ("css", "js", "data", "assets") for f in (ROOT / d).rglob("*")] + list(ROOT.glob("*.html"))
    return str(max(f.stat().st_mtime_ns for f in files)).encode()


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, body, kind):
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        return io.BytesIO(body)

    def send_head(self):
        url = self.path.split("?")[0]
        if url == "/__changed":
            return self.reply(changed(), "text/plain")
        page = ROOT / ("index.html" if url == "/" else url[1:])
        if page.parent == ROOT and page.suffix == ".html" and page.is_file():
            return self.reply(page.read_bytes() + RELOAD, "text/html; charset=utf-8")
        return super().send_head()

    def log_request(self, *args):
        if self.path != "/__changed":
            super().log_request(*args)


if __name__ == "__main__":
    http.server.ThreadingHTTPServer(("127.0.0.1", 4173), functools.partial(Handler, directory=str(ROOT))).serve_forever()
