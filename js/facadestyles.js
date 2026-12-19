// ============================================================
// FACCIATE DELLE DUE PIAZZE PEDONALI (Piazza Matteotti/San Giacomo e Piazza XX Settembre).
// Palette, imposte, tetti e portici presi dalle foto di riferimento (Wikimedia Commons):
//  - Matteotti: case a tinte pastello (ocra, giallo, salmone, crema, bianco), imposte verdi e marroni,
//    tetti in coppi, portici e dehors con ombrelloni bianchi.
//  - XX Settembre: palazzi chiari (bianco, verde pallido, crema), imposte verdi; un palazzo neoclassico con
//    timpano e colonne e uno liberty con torretta d'angolo e portici.
// Ogni stile: { wall, shutter, roof, arcade, pediment, tower } letto da view3d.js (b.i = indice edificio).
// ============================================================
(() => {
  const M = window.GameMap, Z = window.TaxiPedZones;
  if (!M || !Z) return;
  const styles = {};
  const PAL = {
    "Piazza Matteotti": {
      walls: ["#e6c57d", "#efdc9f", "#dfa98d", "#e8c9b5", "#f1eee3", "#e9b27a", "#d9c28a", "#f0e2c0"],
      shutters: ["#3f6b4a", "#7a3a2a", "#6b4a32", "#3f6b4a", "#4a5f6a"],
      roofs: ["#b86a4a", "#c27a58", "#a85f45"],
    },
    "Piazza XX Settembre": {
      walls: ["#efece2", "#cfd8c0", "#e6d9bf", "#e9e1cf", "#d9d2c0", "#f1ede0"],
      shutters: ["#3f6b4a", "#4a6a55", "#5a6a58"],
      roofs: ["#b86a4a", "#a85f45", "#c27a58"],
    },
  };
  const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return n >>> 0; };
  for (const z of Z) {
    const f = z.flat; let cx = 0, cy = 0; for (let i = 0; i < f.length; i += 2) { cx += f[i]; cy += f[i + 1]; } cx /= f.length / 2; cy /= f.length / 2;
    const pal = PAL[z.name]; if (!pal) continue;
    // Distanza di un edificio dal bordo della piazza (minimo fra i suoi vertici e il perimetro).
    const dist = (b) => { let best = Infinity; for (let i = 0; i < b.flat.length; i += 2) for (let j = 0; j < f.length; j += 2) { const k = (j + 2) % f.length, d = M.segDist2(b.flat[i], b.flat[i + 1], f[j], f[j + 1], f[k], f[k + 1]).d2; if (d < best) best = d; } return Math.sqrt(best); };
    for (const b of M.buildings) {
      if (Math.hypot(b.cx - cx, b.cy - cy) > 230) continue;
      const d = dist(b); if (d > 75) continue;
      const h = hash(b.i * 2654435 + 17);
      styles[b.i] = {
        wall: pal.walls[h % pal.walls.length], shutter: pal.shutters[(h >>> 5) % pal.shutters.length], roof: pal.roofs[(h >>> 9) % pal.roofs.length],
        arcade: d < 40 && (h >>> 3) % 3 !== 0, cx, cy,
      };
    }
  }
  // Palazzi riconoscibili dalle foto di Piazza XX Settembre.
  const near = (x, y) => M.buildings.reduce((a, b) => Math.hypot(b.cx - x, b.cy - y) < Math.hypot(a.cx - x, a.cy - y) ? b : a);
  const neo = near(8905, 7420), lib = near(9130, 7650);
  if (styles[neo.i] || neo) styles[neo.i] = { ...(styles[neo.i] || {}), wall: "#f1eee3", shutter: "#4a5f6a", roof: "#b86a4a", arcade: true, pediment: true, cx: 8934, cy: 7547 };
  if (styles[lib.i] || lib) styles[lib.i] = { ...(styles[lib.i] || {}), wall: "#e6d9bf", shutter: "#3f6b4a", roof: "#a85f45", arcade: true, tower: true, cx: 8934, cy: 7547 };
  window.TaxiFacadeStyle = styles;
})();
