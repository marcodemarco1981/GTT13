#!/usr/bin/env python3
"""Converte udine_osm.json nel dataset di gioco (js/mapdata.js).

- proiezione equirettangolare locale, 3 px per metro reale (citta' compressa per il gioco)
- strade semplificate con larghezza arcade per classe
- edifici, parchi, acque semplificati
- alberi procedurali nei parchi, aiuole delle rotonde
- zona ZTL del centro storico + varchi calcolati sulle intersezioni strada/confine
- 29 luoghi reali di Udine agganciati alla rete stradale

Dati (c) OpenStreetMap contributors, ODbL.
"""
import json, math, os, random, sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "js", "mapdata.js")

LON0, LON1 = 13.172, 13.272   # ampliata verso ovest (era 13.196) e verso est (era 13.252)
LAT0, LAT1 = 46.010, 46.092   # ampliata verso sud (era 46.052, fino alla Tangenziale Sud) e verso nord (era 46.084)
ORG_LON, ORG_LAT = 13.196, 46.084  # origine storica (0,0): ovest e nord hanno coordinate negative
LATMID = (46.052 + 46.084) / 2  # fisso: la scala non cambia, le coordinate esistenti restano valide
PXM = 3.0  # px di gioco per metro reale
M_PER_DEG_LAT = 110540.0
M_PER_DEG_LON = 111320.0 * math.cos(math.radians(LATMID))
X0 = int(round((LON0 - ORG_LON) * M_PER_DEG_LON * PXM))
Y0 = int(round((ORG_LAT - LAT1) * M_PER_DEG_LAT * PXM))
W = int(round((LON1 - LON0) * M_PER_DEG_LON * PXM))
H = int(round((LAT1 - LAT0) * M_PER_DEG_LAT * PXM))

def px(lon, lat):
    return ((lon - ORG_LON) * M_PER_DEG_LON * PXM, (ORG_LAT - lat) * M_PER_DEG_LAT * PXM)

WIDTH = {
    "trunk": 42, "trunk_link": 22, "primary": 36, "primary_link": 20,
    "secondary": 30, "secondary_link": 18, "tertiary": 26, "tertiary_link": 17,
    "residential": 20, "unclassified": 19, "living_street": 18, "pedestrian": 20,
}

def simplify(pts, tol):
    if len(pts) <= 2:
        return pts
    # anello chiuso (primo == ultimo): spezza nel punto piu' lontano dal primo
    if len(pts) > 3 and math.hypot(pts[0][0] - pts[-1][0], pts[0][1] - pts[-1][1]) < 1e-6:
        ring = pts[:-1]
        m = max(range(len(ring)), key=lambda i: (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2)
        if m == 0:
            return pts
        a = simplify(ring[:m + 1], tol)
        b = simplify(ring[m:] + [ring[0]], tol)
        return a[:-1] + b
    # Douglas-Peucker
    def dp(a, b, P):
        if b <= a + 1:
            return []
        x1, y1 = P[a]; x2, y2 = P[b]
        dx, dy = x2 - x1, y2 - y1
        L = math.hypot(dx, dy) or 1e-9
        idx, dmax = -1, 0.0
        for i in range(a + 1, b):
            x, y = P[i]
            d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L
            if d > dmax:
                idx, dmax = i, d
        if dmax > tol:
            return dp(a, idx, P) + [idx] + dp(idx, b, P)
        return []
    keep = [0] + dp(0, len(pts) - 1, pts) + [len(pts) - 1]
    return [pts[i] for i in sorted(set(keep))]

def poly_area(p):
    a = 0.0
    for i in range(len(p)):
        x1, y1 = p[i]; x2, y2 = p[(i + 1) % len(p)]
        a += x1 * y2 - x2 * y1
    return abs(a) / 2

def point_in_poly(x, y, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]; xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi):
            inside = not inside
        j = i
    return inside

def seg_inter(a, b, c, d):
    """intersezione tra segmenti a-b e c-d; ritorna (x,y,t,u) o None"""
    ax, ay = a; bx, by = b; cx, cy = c; dx, dy = d
    den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx)
    if abs(den) < 1e-9:
        return None
    t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den
    u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den
    if 0 <= t <= 1 and 0 <= u <= 1:
        return (ax + t * (bx - ax), ay + t * (by - ay), t, u)
    return None

LOCATIONS = [
    ("Piazza della Libertà", 46.06350, 13.23570),
    ("Via Mercatovecchio", 46.06390, 13.23450),
    ("Piazza San Cristoforo", 46.06580, 13.23350),
    ("Piazza Matteotti", 46.06333, 13.23331),
    ("Castello di Udine", 46.06440, 13.23620),
    ("Piazza Primo Maggio", 46.06596, 13.23778),
    ("Piazza del Duomo", 46.06273, 13.23716),
    ("Piazza XX Settembre", 46.06140, 13.23490),
    ("Teatro Nuovo", 46.06608, 13.24452),
    ("Giardino Ricasoli", 46.06253, 13.24015),
    ("Piazza Patriarcato", 46.06300, 13.24040),
    ("Piazzale Osoppo", 46.07092, 13.23497),
    ("Piazzale Chiavris", 46.07850, 13.23480),
    ("Ospedale S. M. della Misericordia", 46.07874, 13.22809),
    ("Piazzale Cavedalis", 46.06710, 13.22600),
    ("Piazzale Oberdan", 46.06857, 13.24438),
    ("Stazione FS", 46.05600, 13.24100),
    ("Piazzale D'Annunzio", 46.05755, 13.24535),
    ("Viale Ungheria", 46.05903, 13.24496),
    ("Piazzale Cella", 46.05450, 13.22940),
    ("Piazzale 26 Luglio 1866", 46.06050, 13.22900),
    ("Via Poscolle", 46.06110, 13.23080),
    ("Via Cussignacco", 46.05833, 13.23454),
    ("Via Percoto", 46.05665, 13.23860),
    ("Viale Venezia", 46.05725, 13.22138),
    ("Via Aquileia", 46.05830, 13.24420),
    ("Via Cividale", 46.06950, 13.24860),
    ("Stadio Friuli", 46.08140, 13.19974),
    ("Piazzale Paolo Diacono", 46.07032, 13.22879),
    ("Giardino Loris Fortuna", 46.06767, 13.23585),
    # luoghi nelle zone aggiunte (est e sud), in coda per non cambiare l'ordine dei precedenti
    ("Centro Commerciale Panorama", 46.05198, 13.24587),
    ("Bowling 71", 46.04861, 13.24921),
    ("Chiesa di San Pio X", 46.05170, 13.25024),
    ("Campo Sportivo San Gottardo", 46.06751, 13.25931),
    ("Carabinieri Udine Est", 46.07595, 13.26089),
    ("Centro Sportivo Pellegrini", 46.07830, 13.26274),
    ("Parco degli Alpini", 46.07655, 13.26807),
    ("Eurospar Udine Est", 46.07677, 13.27152),
    ("Laipacco", 46.06040, 13.26800),
    ("San Osvaldo", 46.04474, 13.22046),
    ("Motorizzazione Civile", 46.04721, 13.21405),
    ("Piscina Swim", 46.04405, 13.19997),
    ("Città Fiera", 46.08560, 13.18050),
    ("Pizzeria Al Quadrifoglio", 46.06518, 13.24272),
    ("Pizzeria da Mario", 46.0436256, 13.2547015),
    ("Bar Tabaccheria Manhattan", 46.0532316, 13.2467589),
    ("Casa di Marco · Via Lauzacco 11", 46.0425466, 13.2558565),
    ("Tennis Città di Udine", 46.0841, 13.2404),  # Paderno, complesso "Carlo de Braida"
    ("Gnagne Sese", 46.053145, 13.237963),  # locale reale (js/shopfronts3d.js VENUES)
    ("Da Michele", 46.061435, 13.229388),  # locale reale (js/shopfronts3d.js VENUES)
    ("Pieri Mortadele", 46.065063, 13.234368),  # locale reale (js/shopfronts3d.js VENUES)
    ("Da Pozzo", 46.055401, 13.229741),  # locale reale (js/shopfronts3d.js VENUES)
    ("Al Fagiano", 46.062898, 13.232163),  # locale reale (js/shopfronts3d.js VENUES)
    ("Al Marinaio", 46.059611, 13.233216),  # locale reale (js/shopfronts3d.js VENUES)
    ("Buonissimo Kebab", 46.057201, 13.241377),  # locale reale (js/shopfronts3d.js VENUES)
    ("Istanbul Kebab", 46.055956, 13.245844),  # locale reale (js/shopfronts3d.js VENUES)
    ("Casaupa", 46.076196, 13.209396),  # locale reale (js/shopfronts3d.js VENUES)
    ("Osteria da Lucia", 46.059861, 13.244381),  # locale reale (js/shopfronts3d.js VENUES)
    ("Tabacchi Fratelli Radio Marelli", 46.059716, 13.246004),  # locale reale (js/shopfronts3d.js VENUES)
]

ZTL_LATLON = [
    (46.0603, 13.2308), (46.0602, 13.2338), (46.0609, 13.2358), (46.0614, 13.2378),
    (46.0624, 13.2392), (46.0648, 13.2388), (46.0662, 13.2380), (46.0664, 13.2348),
    (46.0659, 13.2327), (46.0645, 13.2312), (46.0626, 13.2301),
]

def main():
    d = json.load(open(os.path.join(HERE, "udine_osm.json")))
    rng = random.Random(1997)

    # ---------- strade ----------
    roads_out = []
    ztl_poly = [px(lon, lat) for lat, lon in ZTL_LATLON]
    CLS_CODE = {"living_street": 1, "pedestrian": 2}

    for r in d["roads"]:
        cls = r["cls"]
        if r.get("tunnel") == "yes":
            continue
        pts = [px(lon, lat) for lon, lat in r["pts"]]
        # semplifica in coordinate px
        sp = simplify(pts, 0.9)
        sp = [(int(round(x)), int(round(y))) for x, y in sp]
        # rimuovi duplicati consecutivi
        clean = [sp[0]]
        for p in sp[1:]:
            if p != clean[-1]:
                clean.append(p)
        if len(clean) < 2:
            continue
        w = WIDTH.get(cls, 20)
        name = r.get("name", "")
        oneway = r.get("oneway", "")
        ow = oneway in ("yes", "1", "true") or r.get("junction") == "roundabout"
        roads_out.append({"n": name, "c": cls, "w": w, "p": [v for p in clean for v in p], "o": 1 if ow else 0})

    # ---------- grafo stradale (topologia OSM: i nodi condivisi dalle way sono gli incroci) ----------
    g_index = {}        # osm node id -> indice
    pts_list = []
    g_x = []
    edges = []          # [a, b, oneway, clsCode]

    def gnode(nid, lon, lat):
        idx = g_index.get(nid)
        if idx is None:
            x, y = px(lon, lat)
            idx = len(pts_list)
            g_index[nid] = idx
            pts_list.append([int(round(x)), int(round(y))])
        return idx

    seen_edge = set()
    for r in d["roads"]:
        if r.get("tunnel") == "yes":
            continue
        nds = r.get("nds")
        if not nds or len(nds) < 2:
            continue
        cls = r["cls"]
        if cls == "service":
            continue
        oneway = r.get("oneway", "")
        ow = 1 if (oneway in ("yes", "1", "true") or r.get("junction") == "roundabout") else 0
        rev = oneway == "-1"
        code = CLS_CODE.get(cls, 0)
        raw = r["pts"]
        for k in range(len(nds) - 1):
            ia = gnode(nds[k], raw[k][0], raw[k][1])
            ib = gnode(nds[k + 1], raw[k + 1][0], raw[k + 1][1])
            if ia == ib:
                continue
            a, b = (ib, ia) if rev else (ia, ib)
            key = (a, b, code)
            rkey = (b, a, code)
            if key in seen_edge or rkey in seen_edge:
                continue
            seen_edge.add(key)
            edges.append([a, b, ow, code])

    # ---------- ZTL varchi ----------
    gates = []
    for r in roads_out:
        p = r["p"]
        pts = [(p[i], p[i + 1]) for i in range(0, len(p), 2)]
        for a, b in zip(pts, pts[1:]):
            for i in range(len(ztl_poly)):
                c = ztl_poly[i]; e = ztl_poly[(i + 1) % len(ztl_poly)]
                hit = seg_inter(a, b, c, e)
                if hit:
                    gates.append({"x": hit[0], "y": hit[1], "street": r["n"] or "Centro storico", "hw": r["w"]})
    # dedupe
    merged = []
    for g in sorted(gates, key=lambda g: -g["hw"]):
        for m in merged:
            if math.hypot(m["x"] - g["x"], m["y"] - g["y"]) < 105:
                break
        else:
            merged.append(g)
    gates = [g for g in merged if g["hw"] >= 19]
    for i, g in enumerate(gates):
        g["id"] = i

    # ---------- edifici ----------
    bld_out = []
    for b in d["buildings"]:
        pts = [px(lon, lat) for lon, lat in b["pts"]]
        if len(pts) > 12:
            pts = simplify(pts, 1.4)
        sp = [(int(round(x)), int(round(y))) for x, y in simplify(pts, 1.1)]
        if len(sp) < 3:
            continue
        if sp[0] == sp[-1]:
            sp = sp[:-1]
        if len(sp) < 3:
            continue
        if poly_area(sp) < 70:
            continue
        cx = sum(p[0] for p in sp) / len(sp); cy = sum(p[1] for p in sp) / len(sp)
        if not (X0 <= cx <= X0 + W and Y0 <= cy <= Y0 + H):
            continue
        # restringi leggermente gli edifici (5%): allarga le strade strette del centro storico
        # e rende la guida arcade più fluida senza cambiare l'aspetto dei palazzi
        shr = [(int(round(cx + (x - cx) * 0.95)), int(round(cy + (y - cy) * 0.95))) for x, y in sp]
        ded = [shr[0]]
        for q in shr[1:]:
            if q != ded[-1]:
                ded.append(q)
        if len(ded) > 1 and ded[0] == ded[-1]:
            ded.pop()
        if len(ded) < 3 or poly_area(ded) < 55:
            continue
        bld_out.append({"p": [v for p in ded for v in p], "k": b["kind"], "s": rng.randrange(8)})

    # ---------- parchi / acque ----------
    parks_out = []; waters_out = []
    trees = []
    for pk in d["parks"]:
        pts = simplify([px(lon, lat) for lon, lat in pk["pts"]], 1.6)
        sp = [(int(round(x)), int(round(y))) for x, y in pts]
        if len(sp) >= 3 and poly_area(sp) >= 140:
            parks_out.append({"p": [v for p in sp for v in p], "k": pk["kind"]})
            if pk["kind"] in ("park", "garden", "forest", "grass", "cemetery", "recreation_ground"):
                xs = [p[0] for p in sp]; ys = [p[1] for p in sp]
                x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
                step = 52
                for gy in range(y0 + 18, y1 - 10, step):
                    for gx in range(x0 + 18, x1 - 10, step):
                        tx = gx + rng.randint(-14, 14); ty = gy + rng.randint(-14, 14)
                        if point_in_poly(tx, ty, sp) and len(trees) < 3500:
                            trees.append((tx, ty, rng.randrange(3)))
    for wt in d["waters"]:
        pts = simplify([px(lon, lat) for lon, lat in wt["pts"]], 1.6)
        sp = [(int(round(x)), int(round(y))) for x, y in pts]
        if len(sp) >= 3:
            waters_out.append({"p": [v for p in sp for v in p]})

    waterways_out = []
    for ww in d.get("waterways", []):
        pts = simplify([px(lon, lat) for lon, lat in ww["pts"]], 2.5)
        sp = [(int(round(x)), int(round(y))) for x, y in pts]
        if len(sp) >= 2:
            waterways_out.append([ww["name"], ww["kind"], [v for p in sp for v in p]])

    # ---------- rotonde ----------
    rbways = [r for r in d["roads"] if r.get("junction") == "roundabout"]
    clusters = []
    for r in rbways:
        pts = [px(lon, lat) for lon, lat in r["pts"]]
        cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
        placed = False
        for c in clusters:
            if math.hypot(c["cx"] - cx, c["cy"] - cy) < 85:
                c["pts"].extend(pts); c["n"] += 1
                c["cx"] = sum(p[0] for p in c["pts"]) / len(c["pts"]); c["cy"] = sum(p[1] for p in c["pts"]) / len(c["pts"])
                placed = True; break
        if not placed:
            clusters.append({"cx": cx, "cy": cy, "pts": list(pts), "n": 1})
    roundabouts = []
    for c in clusters:
        xs = [p[0] for p in c["pts"]]; ys = [p[1] for p in c["pts"]]
        w = max(xs) - min(xs); h = max(ys) - min(ys)
        rad = max(9, min(26, min(w, h) * 0.30))
        if c["n"] >= 2 and w < 190 and h < 190:
            roundabouts.append([int(c["cx"]), int(c["cy"]), int(rad)])
            if len(trees) < 3550:
                trees.append((int(c["cx"]), int(c["cy"]), 0))
    # alberi anche nelle piazze alberate note (Piazzale Osoppo, Giardino Loris Fortuna, ecc.)
    extra_trees = [
        (46.07092, 13.23497, 38, 7), (46.06767, 13.23585, 34, 5), (46.06390, 13.23160, 40, 4),
        (46.06857, 13.24438, 34, 4), (46.06350, 13.24050, 34, 4), (46.06050, 13.22900, 40, 5),
        (46.07850, 13.23480, 30, 4), (46.05755, 13.24535, 34, 4), (46.06020, 13.22430, 40, 5),
    ]
    for lat, lon, rad, n in extra_trees:
        cx, cy = px(lon, lat)
        for i in range(n):
            ang = rng.random() * math.tau; rr = rad * math.sqrt(rng.random())
            tx, ty = int(cx + math.cos(ang) * rr), int(cy + math.sin(ang) * rr)
            # evita di piantare alberi in mezzo alla carreggiata
            near_road = False
            for r in roads_out:
                p = r["p"]
                for j in range(0, len(p) - 2, 2):
                    if abs(p[j] - tx) < 40 and abs(p[j + 1] - ty) < 40:
                        x1, y1, x2, y2 = p[j], p[j + 1], p[j + 2], p[j + 3]
                        dx, dy = x2 - x1, y2 - y1
                        L2 = dx * dx + dy * dy or 1
                        t = max(0, min(1, ((tx - x1) * dx + (ty - y1) * dy) / L2))
                        d2 = (tx - (x1 + t * dx)) ** 2 + (ty - (y1 + t * dy)) ** 2
                        if d2 < (r["w"] / 2 + 14) ** 2:
                            near_road = True; break
                if near_road:
                    break
            if not near_road and len(trees) < 3650:
                trees.append((tx, ty, rng.randrange(3)))

    # ---------- luoghi ----------
    # aggancia ogni luogo al nodo stradale piu' vicino che appartenga alla componente principale del grafo
    # (cosi' tutti i luoghi sono raggiungibili in auto; niente marciapiedi o passerelle isolate)
    parent = list(range(len(pts_list)))
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for a, b, ow, code in edges:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
    comp_size = defaultdict(int)
    for i in range(len(pts_list)):
        comp_size[find(i)] += 1
    main_comp = max(comp_size, key=comp_size.get)
    main_pts = [tuple(pts_list[i]) for i in range(len(pts_list)) if find(i) == main_comp]
    print(f"  grafo: {len(pts_list)} nodi, {len(comp_size)} componenti, componente principale {comp_size[main_comp]} nodi")
    locs_out = []
    for i, (name, lat, lon) in enumerate(LOCATIONS):
        tx, ty = px(lon, lat)
        best = min(main_pts, key=lambda p: (p[0] - tx) ** 2 + (p[1] - ty) ** 2)
        dist = math.hypot(best[0] - tx, best[1] - ty)
        locs_out.append({"id": i, "name": name, "x": best[0], "y": best[1], "snap": int(dist / PXM)})
        print(f"  loc {i:2} {name:36} -> ({best[0]:5},{best[1]:5}) snap {dist / PXM:5.0f} m reali")

    print(f"world {W}x{H}px  roads={len(roads_out)} edges={len(edges)} graphPts={len(pts_list)} buildings={len(bld_out)} parks={len(parks_out)} waters={len(waters_out)} trees={len(trees)} roundabouts={len(roundabouts)} gates={len(gates)}")
    for g in gates:
        print(f"  gate {g['id']:2} {g['street'][:32]:32} ({int(g['x'])},{int(g['y'])}) hw={g['hw']}")

    data = {
        "attribution": "Mappa: © OpenStreetMap contributors (ODbL) — dati rielaborati e stilizzati per il gioco",
        "world": {"x0": X0, "y0": Y0, "w": W, "h": H, "pxPerMeter": PXM, "lon0": LON0, "lat0": LAT0, "lon1": LON1, "lat1": LAT1},
        "roads": [[r["n"], r["c"], r["w"], r["o"], r["p"]] for r in roads_out],
        "buildings": [[b["k"], b["s"], b["p"]] for b in bld_out],
        "parks": [[p["k"], p["p"]] for p in parks_out],
        "waters": [w["p"] for w in waters_out],
        "waterways": waterways_out,
        "trees": trees,
        "roundabouts": roundabouts,
        "ztl": [[int(round(x)), int(round(y))] for x, y in ztl_poly],
        "gates": [{"id": g["id"], "x": int(round(g["x"])), "y": int(round(g["y"])), "street": g["street"], "hw": g["hw"]} for g in gates],
        "locations": locs_out,
        "graph": {"pts": pts_list, "edges": edges},
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        f.write("// GENERATO da tools/osm/bake_map.py — non modificare a mano.\n")
        f.write("// " + data["attribution"] + "\n")
        f.write("window.MAPDATA = " + json.dumps(data, separators=(",", ":"), ensure_ascii=False) + ";\n")
    print("scritto", OUT, os.path.getsize(OUT) // 1024, "KB")


if __name__ == "__main__":
    main()
