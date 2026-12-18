#!/usr/bin/env python3
"""Scarica i dati OpenStreetMap (API ufficiale, a riquadri) per il centro di Udine
e li riduce a un piccolo dataset per il gioco (strade, edifici, parchi, POI).

Uso: python3 fetch_osm.py
Output: udine_osm.json (grezzo ridotto), road_stats.txt
Dati (c) OpenStreetMap contributors, licenza ODbL.
"""
import json
import os
import sys
import time
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "tiles")
os.makedirs(CACHE, exist_ok=True)

LON0, LON1 = 13.196, 13.252
LAT0, LAT1 = 46.052, 46.084
NCOL, NROW = 4, 4
UA = "UdineTaxiGame/1.0 (local dev; data (c) OpenStreetMap contributors)"

ROAD_CLASSES = {
    "primary", "secondary", "tertiary", "residential", "unclassified",
    "living_street", "pedestrian", "primary_link", "secondary_link",
    "tertiary_link", "trunk", "trunk_link", "service",
}
SKIP_SERVICE = True


def tile_path(ix, iy):
    return os.path.join(CACHE, f"tile_{ix}_{iy}.osm")


def fetch_tile(ix, iy):
    p = tile_path(ix, iy)
    if os.path.exists(p) and os.path.getsize(p) > 200:
        return p
    dlon = (LON1 - LON0) / NCOL
    dlat = (LAT1 - LAT0) / NROW
    left = LON0 + ix * dlon
    right = left + dlon
    bottom = LAT0 + iy * dlat
    top = bottom + dlat
    url = f"https://api.openstreetmap.org/api/0.6/map?bbox={left:.6f},{bottom:.6f},{right:.6f},{top:.6f}"
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            if len(data) < 200:
                raise RuntimeError("empty")
            with open(p, "wb") as f:
                f.write(data)
            print(f"tile {ix},{iy}: {len(data)//1024} KB", flush=True)
            return p
        except Exception as e:  # noqa
            print(f"tile {ix},{iy} attempt {attempt}: {e}", flush=True)
            time.sleep(2 + attempt * 3)
    raise SystemExit(f"failed tile {ix},{iy}")


# Gli edifici da relazione vanno in coda: gli indici di quelli già esistenti (usati dai monumenti) non cambiano.
REL_BUILDINGS = []


def parse_tile(p, roads, buildings, parks, waters, pois, seen_way):
    root = ET.parse(p).getroot()
    nodes = {}
    inside = set()
    for n in root.findall("node"):
        lat = float(n.get("lat"))
        lon = float(n.get("lon"))
        nid = n.get("id")
        nodes[nid] = (lon, lat)
        if LAT0 <= lat <= LAT1 and LON0 <= lon <= LON1:
            inside.add(nid)
            tags = {t.get("k"): t.get("v") for t in n.findall("tag")}
            name = tags.get("name")
            if name and (("place" in tags) or ("amenity" in tags and tags["amenity"] in ("hospital", "bus_station", "taxi") or "railway" in tags and tags.get("railway") == "station")):
                pois.setdefault(("n", n.get("id")), {"name": name, "lon": lon, "lat": lat, **tags})
    for w in root.findall("way"):
        wid = w.get("id")
        if wid in seen_way:
            continue
        tags = {t.get("k"): t.get("v") for t in w.findall("tag")}
        hw = tags.get("highway")
        bld = tags.get("building")
        leisure = tags.get("leisure")
        landuse = tags.get("landuse")
        natural = tags.get("natural")
        waterway = tags.get("waterway")
        if not (hw or bld or leisure or natural == "water" or waterway == "riverbank"):
            continue
        nds = [nd.get("ref") for nd in w.findall("nd")]
        nds_ok = [i for i in nds if i in nodes]
        pts = [nodes[i] for i in nds_ok if i in inside]
        if len(pts) < 2:
            continue
        # tieni solo way interamente (o quasi) nel riquadro
        if len(pts) < len(nds) * 0.5:
            continue
        seen_way.add(wid)
        if hw in ROAD_CLASSES:
            if hw == "service" and SKIP_SERVICE:
                continue
            roads.append({
                "id": wid, "name": tags.get("name", ""), "cls": hw,
                "oneway": tags.get("oneway", ""), "pts": [nodes[i] for i in nds_ok], "nds": nds_ok,
                "bridge": tags.get("bridge", ""), "tunnel": tags.get("tunnel", ""),
                "junction": tags.get("junction", ""),
            })
        elif bld and bld != "roof":
            buildings.append({"pts": pts, "kind": bld, "name": tags.get("name", "")})
        elif leisure in ("park", "garden", "playground", "pitch") or landuse in ("grass", "forest", "cemetery", "recreation_ground"):
            parks.append({"pts": pts, "kind": leisure or landuse})
        elif natural == "water" or waterway == "riverbank":
            waters.append({"pts": pts, "kind": "water"})
        if tags.get("name") and any(k in tags for k in ("highway", "building", "leisure", "amenity", "tourism")):
            pois.setdefault(("w", wid), {"name": tags["name"], "lon": pts[0][0], "lat": pts[0][1], **tags})

    # Edifici disegnati come relazioni multipoligono (molti palazzi del centro storico): i lati esterni sono way
    # senza tag "building", per questo prima mancavano. Si ricompongono gli anelli esterni (i cortili interni si ignorano).
    way_nds = {w.get("id"): [nd.get("ref") for nd in w.findall("nd")] for w in root.findall("way")}
    for rel in root.findall("relation"):
        rid = "r" + rel.get("id")
        if rid in seen_way:
            continue
        tags = {t.get("k"): t.get("v") for t in rel.findall("tag")}
        bld = tags.get("building")
        if tags.get("type") != "multipolygon" or not bld or bld == "roof":
            continue
        outer = [m.get("ref") for m in rel.findall("member") if m.get("type") == "way" and m.get("role") in ("outer", "")]
        outer = [r for r in outer if r in way_nds]
        if not outer or all(r in seen_way for r in outer):
            continue  # già presente come way con tag building
        segs = [list(way_nds[r]) for r in outer]
        rings = []
        while segs:
            ring = segs.pop()
            grown = True
            while grown and ring[0] != ring[-1]:
                grown = False
                for i, sg in enumerate(segs):
                    if sg[0] == ring[-1]: ring += sg[1:]
                    elif sg[-1] == ring[-1]: ring += sg[::-1][1:]
                    elif sg[-1] == ring[0]: ring = sg[:-1] + ring
                    elif sg[0] == ring[0]: ring = sg[::-1][:-1] + ring
                    else: continue
                    segs.pop(i); grown = True; break
            if ring[0] == ring[-1] and len(ring) >= 4:
                rings.append(ring)
        added = False
        for ring in rings:
            ok = [i for i in ring if i in nodes]
            pts = [nodes[i] for i in ok if i in inside]
            if len(pts) < 3 or len(pts) < len(ring) * 0.5:
                continue
            REL_BUILDINGS.append({"pts": pts, "kind": bld, "name": tags.get("name", "")}); added = True
        if added:
            seen_way.add(rid)
            seen_way.update(outer)


def main():
    roads, buildings, parks, waters, pois = [], [], [], [], {}
    seen_way = set()
    for iy in range(NROW):
        for ix in range(NCOL):
            p = fetch_tile(ix, iy)
            parse_tile(p, roads, buildings, parks, waters, pois, seen_way)
            time.sleep(0.4)
    buildings.extend(REL_BUILDINGS)
    out = {
        "attribution": "© OpenStreetMap contributors (ODbL)",
        "bbox": [LON0, LAT0, LON1, LAT1],
        "roads": roads,
        "buildings": buildings,
        "parks": parks,
        "waters": waters,
        "pois": list(pois.values()),
    }
    with open(os.path.join(HERE, "udine_osm.json"), "w") as f:
        json.dump(out, f, separators=(",", ":"))
    print(f"roads={len(roads)} buildings={len(buildings)} parks={len(parks)} waters={len(waters)} pois={len(pois)}")
    with open(os.path.join(HERE, "road_stats.txt"), "w") as f:
        from collections import Counter
        c = Counter((r["cls"], r["name"]) for r in roads)
        for (cls, name), n in sorted(c.items()):
            f.write(f"{cls:15} {name:40} {n}\n")


if __name__ == "__main__":
    main()
