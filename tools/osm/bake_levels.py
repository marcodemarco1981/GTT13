#!/usr/bin/env python3
"""Ricava da udine_osm.json i ponti/cavalcavia e i sottopassi stradali (js/levels.js).

Le geometrie sono semplificate esattamente come in bake_map.py, così a runtime
si riconoscono le strade già presenti in mapdata.js (stessi punti).
"""
import json, math, os, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("bake_map", os.path.join(HERE, "bake_map.py"))
bm = importlib.util.module_from_spec(spec); spec.loader.exec_module(bm)
OUT = os.path.join(os.path.dirname(os.path.dirname(HERE)), "js", "levels.js")
SKIP = {"pedestrian", "living_street", "service", "footway", "path", "cycleway", "track", "steps"}

def clean(r):
    pts = [bm.px(lon, lat) for lon, lat in r["pts"]]
    sp = [(int(round(x)), int(round(y))) for x, y in bm.simplify(pts, 0.9)]
    out = [sp[0]]
    for p in sp[1:]:
        if p != out[-1]:
            out.append(p)
    return out

def length(p):
    return sum(math.dist(a, b) for a, b in zip(p, p[1:]))

d = json.load(open(os.path.join(HERE, "udine_osm.json")))
bridges, tunnels = [], []
for r in d["roads"]:
    if r["cls"] in SKIP:
        continue
    p = clean(r)
    if len(p) < 2:
        continue
    item = {"n": r.get("name", ""), "c": r["cls"], "w": bm.WIDTH.get(r["cls"], 20),
            "o": 1 if (r.get("oneway", "") in ("yes", "1", "true") or r.get("junction") == "roundabout") else 0,
            "p": [v for q in p for v in q]}
    if r.get("bridge") in ("yes", "viaduct") and length(p) >= 90:
        bridges.append(item)
    elif r.get("tunnel") == "yes" and length(p) >= 60:
        tunnels.append(item)
with open(OUT, "w") as f:
    f.write("// Generato da tools/osm/bake_levels.py - ponti e sottopassi (dati OpenStreetMap, ODbL)\n")
    f.write("window.LEVELS = " + json.dumps({"bridges": bridges, "tunnels": tunnels}, separators=(",", ":"), ensure_ascii=False) + ";\n")
    f.write("""(() => {
  const D = window.MAPDATA, L = window.LEVELS;
  const index = new Map(D.roads.map((r, i) => [r[4].join(","), i]));
  L.bridges.forEach((b, i) => { const k = index.get(b.p.join(",")); b.found = k !== undefined; if (b.found) D.roads[k][5] = i + 1; });
  // I sottopassi non erano nella mappa: si aggiungono come strade, segnate in galleria.
  L.tunnels.forEach((t, i) => D.roads.push([t.n, t.c, t.w, t.o, t.p, -(i + 1)]));
  // ...e al grafo del navigatore, agganciando le due estremità agli incroci più vicini.
  const G = D.graph, near = (x, y) => {
    let best = -1, bd = 14;
    for (let i = 0; i < G.pts.length; i++) { const d = Math.hypot(G.pts[i][0] - x, G.pts[i][1] - y); if (d < bd) { bd = d; best = i; } }
    return best;
  };
  L.tunnels.forEach((t) => {
    const n = t.p.length / 2, ids = [];
    for (let i = 0; i < n; i++) {
      const x = t.p[i * 2], y = t.p[i * 2 + 1];
      let id = (i === 0 || i === n - 1) ? near(x, y) : -1;
      if (id < 0) { id = G.pts.length; G.pts.push([x, y]); }
      ids.push(id);
    }
    t.linked = ids[0] < G.pts.length - n && ids[n - 1] < G.pts.length - n;
    for (let i = 0; i < n - 1; i++) if (ids[i] !== ids[i + 1]) G.edges.push([ids[i], ids[i + 1], t.o, 0]);
  });
})();
""")
print("ponti", len(bridges), "sottopassi", len(tunnels))
for b in bridges: print(" ponte", b["n"], int(length([(b["p"][i], b["p"][i+1]) for i in range(0, len(b["p"]), 2)])), b["p"][:2])
for t in tunnels: print(" sotto", t["n"], t["p"][:2])
