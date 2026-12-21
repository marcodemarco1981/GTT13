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

# Area originale (i riquadri 4x4 già scaricati) e area ampliata verso est e sud.
# L'origine (LON0, LAT1) resta la stessa, così le coordinate di mondo esistenti non cambiano.
OLD = (13.196, 46.052, 13.252, 46.084)      # lon0, lat0, lon1, lat1
LON0, LAT1 = 13.196, 46.084
LON1, LAT0 = 13.272, 46.010   # terza ampliazione: sud fino alla Tangenziale Sud (A23 esclusa)
# Seconda ampliazione: ovest e nord (Stadio Friuli, Città Fiera). Le coordinate di mondo diventano negative lì.
LON0 = 13.172
LAT1 = 46.092
NCOL, NROW = 4, 4
# Riquadri aggiunti: (nome, sinistra, sotto, destra, sopra)
EXTRA = [(f"e_{ix}_{iy}", 13.252 + ix * 0.010, 46.044 + iy * 0.008, 13.262 + ix * 0.010, 46.052 + iy * 0.008) for ix in range(2) for iy in range(5)] + \
        [(f"s_{ix}_0", 13.196 + ix * 0.014, 46.044, 13.210 + ix * 0.014, 46.052) for ix in range(4)]
# Ovest (colonna lon 13.172-13.196 su tutta l'altezza) e nord (striscia lat 46.084-46.092).
EXTRA2 = [(f"w_{ix}_{iy}", 13.172 + ix * 0.008, 46.044 + iy * 0.008, 13.180 + ix * 0.008, 46.052 + iy * 0.008) for ix in range(3) for iy in range(6)] + \
         [(f"n_{ix}", 13.196 + ix * 0.0076, 46.084, 13.2036 + ix * 0.0076, 46.092) for ix in range(10)]
# Sud: fascia lat 46.010-46.044 su tutta la larghezza (Tangenziale Sud a lat ~46.016).
EXTRA3 = [(f"t_{ix}_{iy}", 13.172 + ix * 0.010, 46.010 + iy * 0.0085, 13.182 + ix * 0.010, 46.0185 + iy * 0.0085) for ix in range(10) for iy in range(4)]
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
    dlon = (OLD[2] - OLD[0]) / NCOL
    dlat = (OLD[3] - OLD[1]) / NROW
    left = OLD[0] + ix * dlon
    right = left + dlon
    bottom = OLD[1] + iy * dlat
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


def fetch_extra(name, left, bottom, right, top):
    p = os.path.join(CACHE, f"tile_{name}.osm")
    if os.path.exists(p) and os.path.getsize(p) > 200:
        return p
    url = f"https://api.openstreetmap.org/api/0.6/map?bbox={left:.6f},{bottom:.6f},{right:.6f},{top:.6f}"
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
            if len(data) < 200:
                raise RuntimeError("empty")
            with open(p, "wb") as f:
                f.write(data)
            print(f"tile {name}: {len(data)//1024} KB", flush=True)
            return p
        except Exception as e:  # noqa
            print(f"tile {name} attempt {attempt}: {e}", flush=True)
            time.sleep(3 + attempt * 4)
    # troppo grande per l'API (limite di nodi): si divide in quattro e si uniscono i pezzi
    raise RuntimeError(f"failed tile {name}")


def subtiles(name, l, b, r, t):
    """Prova il riquadro intero; se l'API lo rifiuta (troppi nodi) lo divide in quattro."""
    try:
        fetch_extra(name, l, b, r, t)
        return [(name, (l, b, r, t))]
    except RuntimeError:
        ml, mb = (l + r) / 2, (b + t) / 2
        return [(f"{name}_{k}", box) for k, box in enumerate([(l, b, ml, mb), (ml, b, r, mb), (l, mb, ml, t), (ml, mb, r, t)])]


# Gli edifici da relazione vanno in coda: gli indici di quelli già esistenti (usati dai monumenti) non cambiano.
REL_BUILDINGS = []


WATERWAYS = []

def parse_tile(p, roads, buildings, parks, waters, pois, seen_way, bbox=None):
    b_lon0, b_lat0, b_lon1, b_lat1 = bbox or (LON0, LAT0, LON1, LAT1)
    root = ET.parse(p).getroot()
    nodes = {}
    inside = set()
    for n in root.findall("node"):
        lat = float(n.get("lat"))
        lon = float(n.get("lon"))
        nid = n.get("id")
        nodes[nid] = (lon, lat)
        if b_lat0 <= lat <= b_lat1 and b_lon0 <= lon <= b_lon1:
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
        wline = waterway in ("river", "canal", "stream") and (waterway != "stream" or tags.get("name")) and tags.get("tunnel") != "culvert"
        if not (hw or bld or leisure or natural == "water" or waterway == "riverbank" or wline):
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
        elif wline:
            WATERWAYS.append({"name": tags.get("name", ""), "kind": waterway, "pts": [nodes[i] for i in nds_ok]})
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
            parse_tile(p, roads, buildings, parks, waters, pois, seen_way, OLD)
            time.sleep(0.4)
    buildings.extend(REL_BUILDINGS); REL_BUILDINGS.clear()
    # Zone aggiunte: dopo tutto il resto, per non spostare gli indici degli edifici usati dai monumenti.
    for name, l, b, r, t in EXTRA:
        p = fetch_extra(name, l, b, r, t)
        parse_tile(p, roads, buildings, parks, waters, pois, seen_way)
        time.sleep(1.0)
    buildings.extend(REL_BUILDINGS); REL_BUILDINGS.clear()
    for name, l, b, r, t in EXTRA2:
        p = fetch_extra(name, l, b, r, t)
        parse_tile(p, roads, buildings, parks, waters, pois, seen_way)
        time.sleep(1.0)
    buildings.extend(REL_BUILDINGS); REL_BUILDINGS.clear()
    for name, l, b, r, t in EXTRA3:
        for sub, (l2, b2, r2, t2) in subtiles(name, l, b, r, t):
            p = fetch_extra(sub, l2, b2, r2, t2)
            parse_tile(p, roads, buildings, parks, waters, pois, seen_way)
            time.sleep(1.0)
    buildings.extend(REL_BUILDINGS)
    out = {
        "attribution": "© OpenStreetMap contributors (ODbL)",
        "bbox": [LON0, LAT0, LON1, LAT1],
        "roads": roads,
        "buildings": buildings,
        "parks": parks,
        "waters": waters,
        "waterways": WATERWAYS,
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
