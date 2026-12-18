// Generato da tools/osm/bake_levels.py - ponti e sottopassi (dati OpenStreetMap, ODbL)
window.LEVELS = {"bridges":[{"n":"Via Cormor Basso","c":"tertiary","w":26,"o":0,"p":[2704,8868,2755,8864,2925,8847]},{"n":"Tangenziale Ovest","c":"trunk","w":42,"o":1,"p":[1785,10611,1685,10408]},{"n":"Cavalcavia Santi Ermacora e Fortunato","c":"primary","w":36,"o":0,"p":[11552,8809,11709,9260,11773,9448,11775,9461,11775,9473]},{"n":"Tangenziale Ovest","c":"trunk","w":42,"o":1,"p":[647,7840,633,7694]},{"n":"Viale Giovanni Boccaccio","c":"secondary","w":30,"o":1,"p":[1013,7363,1065,7356,1383,7326]},{"n":"Viale Giovanni Boccaccio","c":"secondary","w":30,"o":1,"p":[1375,7296,1054,7330,1009,7332]},{"n":"Tangenziale Ovest","c":"trunk","w":42,"o":1,"p":[433,6945,447,7101]},{"n":"Tangenziale Ovest","c":"trunk","w":42,"o":1,"p":[574,7090,560,6939]},{"n":"Tangenziale Ovest","c":"trunk","w":42,"o":1,"p":[504,7704,521,7846]},{"n":"Via Martignacco","c":"secondary","w":30,"o":0,"p":[1759,3311,1851,3320]},{"n":"Via Martignacco","c":"secondary","w":30,"o":0,"p":[1158,3247,1344,3268]},{"n":"Cavalcavia Sandro Pertini","c":"secondary","w":30,"o":0,"p":[6054,3690,6125,3605,6245,3478,6291,3432,6340,3385,6501,3243]},{"n":"Via Diego Simonetti","c":"primary","w":36,"o":0,"p":[12751,4108,11692,4110]}],"tunnels":[{"n":"Via Cormor Basso","c":"tertiary","w":26,"o":0,"p":[677,8594,822,8561]},{"n":"Via Bernardo De Rubeis","c":"tertiary","w":26,"o":0,"p":[9549,9788,9509,9682]},{"n":"Via Graziadio Isaia Ascoli","c":"primary","w":36,"o":1,"p":[7564,10378,7588,10452]},{"n":"Via Lumignacco","c":"primary","w":36,"o":1,"p":[7852,10360,7829,10289]},{"n":"Via Bernardo De Rubeis","c":"tertiary","w":26,"o":0,"p":[9500,9661,9478,9604]},{"n":"Viale Palmanova","c":"unclassified","w":19,"o":1,"p":[11427,9045,11464,9145]},{"n":"Piazzale Repubblica Argentina","c":"unclassified","w":19,"o":1,"p":[1000,1307,1118,1272]}]};
(() => {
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
