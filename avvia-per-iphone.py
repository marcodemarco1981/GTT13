#!/usr/bin/env python3
"""Serve SOLO i file del gioco sulla rete di casa, per provarlo dall'iPhone.

Uso:  python3 avvia-per-iphone.py          (Ctrl+C per fermare)
Backup, archivi scaricati e strumenti non sono raggiungibili.
"""
import http.server, os, socket, sys, urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
FILES = {"index.html", "manifest.webmanifest", "sw.js"}
FOLDERS = ("css/", "js/", "icons/", "assets/models/")

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_head(self):
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path).lstrip("/") or "index.html"
        parts = path.split("/")
        allowed = path in FILES or (path.startswith(FOLDERS) and not path.endswith("/"))
        if not allowed or any(p.startswith(".") for p in parts):
            self.send_error(404)
            return None
        return super().send_head()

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
http.server.ThreadingHTTPServer((host, port), Handler).serve_forever()
