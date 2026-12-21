#!/usr/bin/env python3
"""Altezze degli edifici dalla Carta Tecnica Regionale Numerica FVG (CTRN 1:5000) + DTM 1 m.

Dati: Regione autonoma Friuli Venezia Giulia, IRDAT (licenza IODL 2.0): citare la fonte.
Uso: python3 tools/osm/bake_heights_ctrn.py <cartella con shp/AREA_066110.* e dtm/*.asc> [--write]
Altezza = MEDIA_Q (quota media dell'edificio) - quota del terreno (DTM) al centro.
Dove l'edificio e' nella CTRN usa la misura regionale (anche al posto della stima OSM); con --write sovrascrive js/heights.js.
"""
import sys, os, re, glob, json, math, struct, importlib.util, statistics

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
spec = importlib.util.spec_from_file_location("bake_map", os.path.join(HERE, "bake_map.py"))
bm = importlib.util.module_from_spec(spec); spec.loader.exec_module(bm)
SRC = sys.argv[1]; WRITE = "--write" in sys.argv
WANT = {"4A1A0ED", "4A1AMED", "4A1ANED", "4A1A0CU", "4A1AMCU", "4A1A0TO", "4A1A0IN", "4A1AMIN", "4A1ANIN", "4A1A0AF", "4A1AMAF", "4A1A0IS"}

# --- RDN2008/TM33 (UTM 33N, GRS80) -> lon/lat ---
A = 6378137.0; F = 1 / 298.257222101; E2 = F * (2 - F); EP2 = E2 / (1 - E2); K0 = 0.9996
def tm_inv(x, y):
    x -= 500000.0; m = y / K0
    mu = m / (A * (1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256))
    e1 = (1 - math.sqrt(1 - E2)) / (1 + math.sqrt(1 - E2))
    p = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * math.sin(4 * mu) + (151 * e1 ** 3 / 96) * math.sin(6 * mu)
    n = A / math.sqrt(1 - E2 * math.sin(p) ** 2); t = math.tan(p) ** 2; c = EP2 * math.cos(p) ** 2
    r = A * (1 - E2) / (1 - E2 * math.sin(p) ** 2) ** 1.5; d = x / (n * K0)
    lat = p - (n * math.tan(p) / r) * (d ** 2 / 2 - (5 + 3 * t + 10 * c - 4 * c ** 2 - 9 * EP2) * d ** 4 / 24)
    lon = (d - (1 + 2 * t + c) * d ** 3 / 6 + (5 - 2 * c + 28 * t - 3 * c ** 2 + 8 * EP2 + 24 * t ** 2) * d ** 5 / 120) / math.cos(p)
    return math.radians(15) + lon if False else 15 + math.degrees(lon), math.degrees(lat)

def shp_rings(p):
    d = open(p, "rb").read(); pos = 100; out = []
    while pos < len(d):
        _, cl = struct.unpack(">ii", d[pos:pos + 8]); rec = d[pos + 8:pos + 8 + cl * 2]; pos += 8 + cl * 2
        if struct.unpack("<i", rec[:4])[0] == 0: out.append(None); continue
        np_, npt = struct.unpack("<ii", rec[36:44]); parts = struct.unpack("<%di" % np_, rec[44:44 + 4 * np_]); o = 44 + 4 * np_
        pts = struct.unpack("<%dd" % (2 * npt), rec[o:o + 16 * npt])
        out.append(list(zip(pts[0::2], pts[1::2]))[:parts[1] if np_ > 1 else npt])   # solo anello esterno
    return out
def dbf_rows(p):
    f = open(p, "rb"); h = f.read(32); n, hl, rl = struct.unpack("<IHH", h[4:12]); fl = []
    while True:
        x = f.read(32)
        if x[0] == 13: break
        fl.append((x[:11].split(b"\0")[0].decode(), x[16]))
    f.seek(hl)
    for _ in range(n):
        r = f.read(rl); o = 1; row = {}
        for nm, l in fl: row[nm] = r[o:o + l].decode("latin1").strip(); o += l
        yield row

grids = []
for p in glob.glob(os.path.join(SRC, "dtm", "*.asc")):
    f = open(p); hd = {}
    for _ in range(6):
        k, v = f.readline().split(); hd[k.lower()] = float(v)
    grids.append((hd, [l.split() for l in f]))
def dtm(x, y):
    for hd, data in grids:
        c = int(round(x - hd["xllcenter"])); r = int(round(hd["yllcenter"] + hd["nrows"] - 1 - y))
        if 0 <= c < hd["ncols"] and 0 <= r < hd["nrows"]:
            v = float(data[r][c]); return None if v < -9000 else v
    return None

rings = shp_rings(os.path.join(SRC, "shp", "AREA_066110.shp")); rows = list(dbf_rows(os.path.join(SRC, "shp", "AREA_066110.dbf")))
ctrn = []   # (bbox px, poly px, altezza m)
for ring, row in zip(rings, rows):
    if not ring or row["CODICE_SOT"] not in WANT: continue
    cx = sum(p[0] for p in ring) / len(ring); cy = sum(p[1] for p in ring) / len(ring)
    g = dtm(cx, cy)
    try: q = float(row["MEDIA_Q"])
    except ValueError: continue
    if g is None or q <= 0: continue
    h = q - g
    if not (2.0 <= h <= 60): continue
    poly = [bm.px(*tm_inv(x, y)) for x, y in ring]
    xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
    ctrn.append(((min(xs), min(ys), max(xs), max(ys)), poly, h))
CELL = 128; grid = {}
for i, (bb, pts, h) in enumerate(ctrn):
    for gy in range(int(bb[1] // CELL), int(bb[3] // CELL) + 1):
        for gx in range(int(bb[0] // CELL), int(bb[2] // CELL) + 1): grid.setdefault((gx, gy), []).append(i)
def inside(x, y, pts):
    c = False
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: c = not c
    return c

mapdata = open(os.path.join(ROOT, "js", "mapdata.js"), encoding="utf-8").read()
data = json.loads(mapdata[mapdata.index("{"): mapdata.rindex("}") + 1])
old = json.loads(re.search(r"=\s*(\[.*\])", open(os.path.join(ROOT, "js", "heights.js")).read(), re.S).group(1))
new = list(old); filled = 0; both = []
for i, (kind, seed, flat) in enumerate(data["buildings"]):
    xs = flat[0::2]; ys = flat[1::2]; cx = sum(xs) / len(xs); cy = sum(ys) / len(ys); best = None
    for j in grid.get((int(cx // CELL), int(cy // CELL)), []):
        bb, pts, h = ctrn[j]
        if bb[0] <= cx <= bb[2] and bb[1] <= cy <= bb[3] and inside(cx, cy, pts):
            a = (bb[2] - bb[0]) * (bb[3] - bb[1])
            if best is None or a < best[0]: best = (a, h)
    if not best: continue
    if old[i] > 0: both.append((old[i], best[1]))
    else: filled += 1
    new[i] = round(best[1], 1)   # la misura regionale vale piu' della stima da piani OSM
print("edifici CTRN utilizzabili", len(ctrn), "| gia' con altezza OSM", sum(1 for h in old if h > 0), "| nuove altezze", filled)
if both:
    d = [c - o for o, c in both]; print("confronto con OSM su", len(both), "edifici: differenza mediana %.1f m, |diff| mediana %.1f m" % (statistics.median(d), statistics.median(abs(x) for x in d)))
    big = sum(1 for x in d if abs(x) > 4); print("  differenza >4 m:", big, "(%.0f%%)" % (100 * big / len(d)))
if WRITE:
    with open(os.path.join(ROOT, "js", "heights.js"), "w") as f:
        f.write("// Generato da tools/osm/bake_heights.py (OpenStreetMap, ODbL) e tools/osm/bake_heights_ctrn.py (CTRN Regione FVG/IRDAT, IODL 2.0)\nwindow.BUILDING_HEIGHTS = " + json.dumps(new, separators=(",", ":")) + ";\n")
    print("scritto js/heights.js")
