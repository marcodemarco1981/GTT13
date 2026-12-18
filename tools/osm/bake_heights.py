#!/usr/bin/env python3
"""Abbina l'altezza reale degli edifici (tag OSM height / building:levels) agli edifici di mapdata.js.

Output: js/heights.js, un elenco di metri nello stesso ordine di MAPDATA.buildings (0 = ignota).
Dati (c) OpenStreetMap contributors, ODbL.
"""
import glob, json, math, os, re, importlib.util, subprocess
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
spec = importlib.util.spec_from_file_location("bake_map", os.path.join(HERE, "bake_map.py"))
bm = importlib.util.module_from_spec(spec); spec.loader.exec_module(bm)

def parse_h(t):
    m = re.match(r"\s*([0-9]+(?:[.,][0-9]+)?)", t.get("height", ""))
    if m:
        return float(m.group(1).replace(",", "."))
    m = re.match(r"\s*([0-9]+(?:[.,][0-9]+)?)", t.get("building:levels", ""))
    if m:
        return float(m.group(1).replace(",", ".")) * 3.2 + 1.5
    return 0.0

osm = []   # (bbox, poly px, altezza)
seen = set()
for f in sorted(glob.glob(os.path.join(HERE, "tiles", "*.osm"))):
    root = ET.parse(f).getroot()
    nodes = {n.get("id"): bm.px(float(n.get("lon")), float(n.get("lat"))) for n in root.iter("node")}
    for w in root.iter("way"):
        if w.get("id") in seen:
            continue
        t = {x.get("k"): x.get("v") for x in w.iter("tag")}
        if "building" not in t or t["building"] == "roof":
            continue
        h = parse_h(t)
        pts = [nodes[n.get("ref")] for n in w.iter("nd") if n.get("ref") in nodes]
        if len(pts) < 3 or h <= 0:
            continue
        seen.add(w.get("id"))
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        osm.append(((min(xs), min(ys), max(xs), max(ys)), pts, h))
CELL = 128
grid = {}
for i, (bb, pts, h) in enumerate(osm):
    for gy in range(int(bb[1] // CELL), int(bb[3] // CELL) + 1):
        for gx in range(int(bb[0] // CELL), int(bb[2] // CELL) + 1):
            grid.setdefault((gx, gy), []).append(i)

def inside(x, y, pts):
    c = False
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            c = not c
    return c

out = [0] * 0
mapdata = open(os.path.join(ROOT, "js", "mapdata.js"), encoding="utf-8").read()
data = json.loads(mapdata[mapdata.index("{"): mapdata.rindex("}") + 1])
found = 0
for kind, seed, flat in data["buildings"]:
    xs = flat[0::2]; ys = flat[1::2]
    cx = sum(xs) / len(xs); cy = sum(ys) / len(ys)
    best = None
    for i in grid.get((int(cx // CELL), int(cy // CELL)), []):
        bb, pts, h = osm[i]
        if bb[0] <= cx <= bb[2] and bb[1] <= cy <= bb[3] and inside(cx, cy, pts):
            area = (bb[2] - bb[0]) * (bb[3] - bb[1])
            if best is None or area < best[0]:
                best = (area, h)
    h = best[1] if best else 0
    found += 1 if h else 0
    out.append(round(h, 1))
with open(os.path.join(ROOT, "js", "heights.js"), "w") as f:
    f.write("// Generato da tools/osm/bake_heights.py - altezze degli edifici in metri (OpenStreetMap, ODbL)\nwindow.BUILDING_HEIGHTS = " + json.dumps(out, separators=(",", ":")) + ";\n")
hs = sorted(h for h in out if h)
print("edifici", len(out), "con altezza", found, "mediana", hs[len(hs) // 2], "max", hs[-1], "p95", hs[int(len(hs) * .95)])
