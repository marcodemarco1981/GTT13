#!/usr/bin/env python3
"""Arredo urbano reale (OpenStreetMap, tiles/*.osm) -> js/furniture.js.

Usa la stessa proiezione di bake_map.py. Non tocca mapdata.js.
Uso: python3 tools/osm/bake_furniture.py
"""
import glob, json, math, os, xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
LON0, LON1, LAT0, LAT1, PXM = 13.172, 13.272, 46.010, 46.092, 3.0
ORG_LON, ORG_LAT = 13.196, 46.084  # origine storica
MLAT = 110540.0
MLON = 111320.0 * math.cos(math.radians((46.052 + 46.084) / 2))  # scala fissa
RULES = [
    ("highway", "street_lamp", "lamp"), ("amenity", "bench", "bench"), ("amenity", "fountain", "fountain"),
    ("amenity", "drinking_water", "tap"), ("amenity", "waste_basket", "bin"), ("amenity", "bicycle_parking", "bikes"),
    ("highway", "traffic_signals", "signal"), ("highway", "bus_stop", "bus"), ("barrier", "bollard", "bollard"),
    ("historic", "memorial", "memorial"), ("historic", "monument", "monument"),
]

def kind_of(tags):
    for key, value, kind in RULES:
        if tags.get(key) == value:
            return kind

nodes, found = {}, {}
for path in sorted(glob.glob(os.path.join(HERE, "tiles", "*.osm"))):
    root = ET.parse(path).getroot()
    for n in root.findall("node"):
        pos = (float(n.get("lon")), float(n.get("lat")))
        nodes[n.get("id")] = pos
        kind = kind_of({t.get("k"): t.get("v") for t in n.findall("tag")})
        if kind:
            found["n" + n.get("id")] = (kind, pos)
    for w in root.findall("way"):
        kind = kind_of({t.get("k"): t.get("v") for t in w.findall("tag")})
        pts = [nodes[r.get("ref")] for r in w.findall("nd") if r.get("ref") in nodes]
        if kind and pts:
            found["w" + w.get("id")] = (kind, (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)))

out = {}
for kind, (lon, lat) in found.values():
    if LON0 <= lon <= LON1 and LAT0 <= lat <= LAT1:
        out.setdefault(kind, []).append([round((lon - ORG_LON) * MLON * PXM), round((ORG_LAT - lat) * MLAT * PXM)])
for points in out.values():
    points.sort()
with open(os.path.join(HERE, "..", "..", "js", "furniture.js"), "w", encoding="utf-8") as f:
    f.write("// GENERATO da tools/osm/bake_furniture.py — non modificare a mano.\n")
    f.write("// Dati: © OpenStreetMap contributors (ODbL)\n")
    f.write("window.FURNITURE = " + json.dumps(out, separators=(",", ":"), sort_keys=True) + ";\n")
print({k: len(v) for k, v in sorted(out.items())})
