#!/usr/bin/env python3
"""Estrae la ferrovia (railway=rail) dalle tessere OSM in js/rail.js (dati OpenStreetMap, ODbL)."""
import glob, json, math, os, importlib.util
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("bake_map", os.path.join(HERE, "bake_map.py"))
bm = importlib.util.module_from_spec(spec); spec.loader.exec_module(bm)
OUT = os.path.join(os.path.dirname(os.path.dirname(HERE)), "js", "rail.js")
ways = {}
crossings = []
for f in sorted(glob.glob(os.path.join(HERE, "tiles", "*.osm"))):
    root = ET.parse(f).getroot()
    nodes = {n.get("id"): (float(n.get("lon")), float(n.get("lat"))) for n in root.iter("node")}
    for n in root.iter("node"):
        if any(t.get("k") == "railway" and t.get("v") == "level_crossing" for t in n.iter("tag")):
            x, y = bm.px(float(n.get("lon")), float(n.get("lat")))
            if bm.X0 <= x <= bm.X0 + bm.W and bm.Y0 <= y <= bm.Y0 + bm.H and (int(x), int(y)) not in [tuple(c) for c in crossings]:
                crossings.append([int(round(x)), int(round(y))])
    for w in root.iter("way"):
        tags = {t.get("k"): t.get("v") for t in w.iter("tag")}
        if tags.get("railway") != "rail" or tags.get("service") in ("yard", "spur") or tags.get("tunnel") == "yes":
            continue
        pts = [nodes[n.get("ref")] for n in w.iter("nd") if n.get("ref") in nodes]
        if len(pts) >= 2:
            ways[w.get("id")] = (pts, tags)
lines = []
for wid, (pts, tags) in ways.items():
    xy = [bm.px(lon, lat) for lon, lat in pts]
    # tieni solo la parte dentro la mappa
    xy = [p for p in xy if bm.X0 - 50 <= p[0] <= bm.X0 + bm.W + 50 and bm.Y0 - 50 <= p[1] <= bm.Y0 + bm.H + 50]
    if len(xy) < 2:
        continue
    sp = [(int(round(x)), int(round(y))) for x, y in bm.simplify(xy, 1.2)]
    c = [sp[0]]
    for q in sp[1:]:
        if q != c[-1]:
            c.append(q)
    if len(c) >= 2:
        lines.append({"p": [v for q in c for v in q], "b": 1 if tags.get("bridge") in ("yes", "viaduct") else 0,
                      "m": 1 if tags.get("usage") == "main" or tags.get("service") is None else 0})
total = sum(sum(math.dist((l["p"][i], l["p"][i+1]), (l["p"][i+2], l["p"][i+3])) for i in range(0, len(l["p"]) - 2, 2)) for l in lines)
with open(OUT, "w") as f:
    f.write("// Generato da tools/osm/bake_rail.py - ferrovia (dati OpenStreetMap, ODbL)\nwindow.RAIL = " + json.dumps(lines, separators=(",", ":")) + ";\nwindow.RAIL_CROSSINGS = " + json.dumps(crossings, separators=(",", ":")) + ";\n")
print("passaggi a livello", len(crossings))
print("tratte", len(lines), "lunghezza px", int(total), "ponti", sum(l["b"] for l in lines))
# vicinanza ai sovrappassi/ponti stradali
L = json.load(open(os.path.join(HERE, "..", "..", "js", "levels.js").replace("levels.js", "levels.js"))) if False else None
