#!/usr/bin/env python3
"""Serve SOLO i file del gioco sulla rete di casa, per provarlo dall'iPhone.

Uso:  python3 avvia-per-iphone.py          (Ctrl+C per fermare)
Backup, archivi scaricati e strumenti non sono raggiungibili.
"""
import http.server, mimetypes, os, re, socket, sys, urllib.parse
mimetypes.add_type("audio/mp4", ".m4a")

ROOT = os.path.dirname(os.path.abspath(__file__))
FILES = {"index.html", "manifest.webmanifest", "sw.js"}
FOLDERS = ("css/", "js/", "icons/", "assets/models/", "assets/textures/", "assets/sounds/")

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_head(self):
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path).lstrip("/") or "index.html"
        parts = path.split("/")
        allowed = path in FILES or (path.startswith(FOLDERS) and not path.endswith("/")) or (path.startswith("audio/") and path.endswith(".m4a"))
        if not allowed or any(p.startswith(".") for p in parts):
            self.send_error(404)
            return None
        self._remaining = None
        rng = self.headers.get("Range")
        if rng and path.startswith("audio/"):
            return self._send_range(os.path.join(ROOT, path), rng)
        return super().send_head()

    # Safari chiede l'audio a pezzi (Range): il server standard non lo sa fare.
    def _send_range(self, fp, rng):
        try:
            size = os.path.getsize(fp)
            m = re.match(r"bytes=(\d*)-(\d*)", rng)
            start = int(m.group(1)) if m and m.group(1) else 0
            end = min(int(m.group(2)) if m and m.group(2) else size - 1, size - 1)
            if start > end:
                self.send_error(416); return None
            f = open(fp, "rb"); f.seek(start)
        except (OSError, ValueError):
            self.send_error(404); return None
        self._remaining = end - start + 1
        self.send_response(206)
        self.send_header("Content-Type", "audio/mp4")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(self._remaining))
        self.end_headers()
        return f

    def copyfile(self, source, outputfile):
        try:
            if self._remaining is None:
                return super().copyfile(source, outputfile)
            left = self._remaining
            while left > 0:
                chunk = source.read(min(65536, left))
                if not chunk: break
                outputfile.write(chunk); left -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
host = sys.argv[2] if len(sys.argv) > 2 else "0.0.0.0"
probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
try:
    probe.connect(("192.0.2.1", 9))  # nessun pacchetto inviato: serve solo a sapere l'IP locale
    ip = probe.getsockname()[0]
except OSError:
    ip = "IP-DEL-MAC"
finally:
    probe.close()
print(f"Sull'iPhone (stessa rete Wi-Fi) apri:  http://{ip}:{port}/index.html?view=3d")
class GameServer(http.server.ThreadingHTTPServer):
    # Più schede possono richiedere insieme i moduli e i modelli all'avvio.
    request_queue_size = 128

GameServer((host, port), Handler).serve_forever()
