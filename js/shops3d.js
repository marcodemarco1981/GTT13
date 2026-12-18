// ============================================================
// NEGOZI RICONOSCIBILI: il Despar di Largo del Teatro con vetrina,
// insegna, porte scorrevoli, totem, banchi di frutta e carrelli.
// Si appoggia sulla facciata dell'edificio più vicino (nessun edificio viene tolto).
// ============================================================
export function initShops({ THREE, scene, M, G, T, camera }) {
  const world = (lat, lon) => {
    const mlon = 111320 * Math.cos(46.068 * Math.PI / 180);
    return { x: Math.round((lon - 13.196) * mlon * 3), y: Math.round((46.084 - lat) * 110540 * 3) };
  };
  const AT = world(46.06608, 13.24391); // stesso punto del Despar della serata
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  const put = (parent, geo, material, x, y, z, sx, sy, sz) => {
    const o = new THREE.Mesh(geo, material);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  };
  const box = (p, m, x, y, z, w, h, d) => put(p, boxGeo, m, x, y, z, w, h, d);
  const tex = (w, h, draw) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const sprite = (p, map, w, h, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m;
  };

  // --- Facciata più vicina al punto del Despar ---
  let best = null;
  for (const b of M.buildings) {
    if (Math.hypot(b.cx - AT.x, b.cy - AT.y) > 220) continue;
    const f = b.flat, n = f.length;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const r = M.segDist2(AT.x, AT.y, f[j], f[j + 1], f[i], f[i + 1]);
      if (!best || r.d2 < best.d2) best = { d2: r.d2, qx: r.qx, qy: r.qy, ax: f[j], ay: f[j + 1], bx: f[i], by: f[i + 1], flat: f };
    }
  }
  if (!best) return { update() {}, root: null };
  const len = Math.hypot(best.bx - best.ax, best.by - best.ay) || 1;
  let nx = -(best.by - best.ay) / len, ny = (best.bx - best.ax) / len;
  // La facciata guarda verso l'esterno dell'edificio (non verso il suo interno).
  if (M.pointInPoly(best.qx + nx * 4, best.qy + ny * 4, best.flat)) { nx = -nx; ny = -ny; }
  const W = Math.max(30, Math.min(len - 6, 68));

  const g = new THREE.Group(); g.name = "Despar · supermercato";
  g.position.set(best.qx + nx * 0.5, 0, best.qy + ny * 0.5);
  g.rotation.y = Math.atan2(nx, ny); // +z locale = verso la strada

  const green = std("#0f8a43", { roughness: 0.55 }), greenDark = std("#0a5f2e"), white = std("#f1f2ee"), red = std("#d52a2e");
  const glass = std("#35545e", { metalness: 0.45, roughness: 0.12, emissive: "#ffd9a0", emissiveIntensity: 0.12 });
  const doorGlass = std("#6f9aa6", { metalness: 0.4, roughness: 0.1, emissive: "#fff0c8", emissiveIntensity: 0.2 });
  const steel = std("#aeb4ba", { metalness: 0.6, roughness: 0.35 }), plinth = std("#8c8f92"), wood = std("#9a6b3f");
  const signMats = [green];

  // Vetrina a tutta larghezza con montanti, zoccolo e porte scorrevoli al centro.
  box(g, plinth, 0, 0.5, 0.45, W, 1.0, 1.1);
  box(g, glass, 0, 6.4, 0.3, W - 1.5, 10.6, 0.5);
  for (let x = -W / 2 + 1; x <= W / 2 - 0.9; x += 7.5) box(g, white, x, 6.4, 0.65, 0.7, 10.8, 0.7);
  box(g, white, 0, 11.9, 0.65, W - 1, 0.7, 0.8);
  box(g, doorGlass, 0, 5.4, 0.72, 12, 9.0, 0.35);
  box(g, steel, 0, 10.1, 0.9, 13, 0.8, 0.8);
  for (const x of [-6.2, 0, 6.2]) box(g, steel, x, 5.4, 0.9, 0.5, 9.2, 0.6);

  // Insegna verde a bandiera lungo tutta la facciata.
  box(g, green, 0, 14.6, 1.0, W + 2, 4.8, 2.0);
  box(g, red, 0, 11.95 + 0.0, 1.9, W + 2, 0.55, 0.5);
  box(g, white, 0, 17.3, 1.0, W + 2, 0.5, 2.1);
  const signTex = tex(1024, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#ffffff"; c.font = "900 150px 'Arial Black', Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("DESPAR", w * 0.45, h * 0.52);
    // fogliolina e cuore: richiamano il marchio di un supermercato di quartiere
    c.fillStyle = "#ffd447"; c.beginPath(); c.ellipse(w * 0.88, h * 0.4, 26, 52, 0.7, 0, 7); c.fill();
    c.fillStyle = "#d52a2e"; c.beginPath(); c.arc(w * 0.1, h * 0.52, 30, 0, 7); c.fill();
  });
  sprite(g, signTex, Math.min(W * 0.78, 52), Math.min(W * 0.78, 52) / 4, 0, 14.6, 2.05);

  // Tettoia sopra l'ingresso.
  box(g, white, 0, 12.7, 4.0, 24, 0.7, 7);
  box(g, green, 0, 12.2, 7.6, 24, 1.2, 0.5);
  for (const x of [-11, 11]) box(g, steel, x, 6.2, 7.2, 0.6, 12.4, 0.6);

  // Volantini in vetrina: offerte e prezzi.
  const posters = [["OFFERTE", "#ffd447", "#c8181f"], ["-30%", "#d52a2e", "#ffffff"], ["FRESCO", "#2f9e4f", "#ffffff"], ["3x2", "#ff8a1f", "#ffffff"], ["BIO", "#7bbf3a", "#16401f"]];
  posters.forEach(([txt, bg, fg], i) => {
    const px = (i - 2) * (W / 5.4) + (i < 2 ? -4 : i > 2 ? 4 : 0);
    if (Math.abs(px) < 8) return;
    sprite(g, tex(128, 160, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = "900 38px 'Arial Black', Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, w / 2, h * 0.38); c.font = "bold 18px Arial"; c.fillText("solo oggi", w / 2, h * 0.7); }), 5.6, 6.6, px, 5.6, 0.95);
  });

  // Banchi di frutta e verdura davanti alla vetrina.
  const crates = ["#d93b30", "#f08a1a", "#67b231", "#f2c523", "#a63a7a", "#e8e3c4"].map((c) => std(c, { roughness: 0.6 }));
  const standX = [-W / 2 + 9, -W / 2 + 20, W / 2 - 22];
  for (const x of standX) {
    box(g, wood, x, 1.9, 4.0, 8.5, 3.8, 3.6);
    box(g, wood, x, 4.1, 3.2, 8.5, 0.5, 2.0);
    for (let i = 0; i < 6; i++) box(g, crates[(i + Math.abs(Math.round(x))) % crates.length], x - 3.2 + i * 1.3, 4.7, 3.2, 1.1, 0.9, 1.6);
    box(g, red, x, 6.6, 2.6, 8.8, 0.35, 2.4); // tendina
  }

  // Carrelli in fila.
  const cartMat = std("#b9c0c6", { metalness: 0.6, roughness: 0.35 }), cartRed = std("#d52a2e");
  for (let i = 0; i < 6; i++) {
    const cx = W / 2 - 8 + i * 0.0, cz = 4 + i * 1.7;
    box(g, cartMat, cx, 2.0, cz, 3.2, 1.7, 1.5);
    box(g, cartRed, cx - 1.6, 3.2, cz, 0.3, 1.2, 1.4);
    box(g, steel, cx, 0.7, cz, 2.8, 0.25, 1.2);
  }
  // Totem pubblicitario sul marciapiede, visibile da lontano.
  const pole = put(g, cylGeo, steel, W / 2 + 9, 12, 10, 0.6, 24, 0.6);
  box(g, greenDark, W / 2 + 9, 27.5, 10, 12, 13, 1.4);
  const pylonTex = tex(256, 280, (c, w, h) => {
    c.fillStyle = "#0f8a43"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "900 54px 'Arial Black', Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DESPAR", w / 2, h * 0.3);
    c.fillStyle = "#d52a2e"; c.fillRect(20, h * 0.46, w - 40, 12); c.fillStyle = "#fff"; c.font = "bold 26px Arial"; c.fillText("SUPERMERCATO", w / 2, h * 0.64); c.fillText("aperto 8–20", w / 2, h * 0.82);
  });
  sprite(g, pylonTex, 11.4, 12.4, W / 2 + 9, 27.5, 10.75);
  sprite(g, pylonTex, 11.4, 12.4, W / 2 + 9, 27.5, 9.25, Math.PI);
  // Cestino e bici: arredo da negozio.
  box(g, std("#2e3338"), -W / 2 - 3, 2.2, 3, 2.0, 4.4, 2.0);

  g.traverse((o) => { if (o.isMesh) o.frustumCulled = true; });
  scene.add(g);

  let lastNight = null;
  function update() {
    // Si disegna solo quando la camera è abbastanza vicina.
    const d = Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z);
    const show = d < 900;
    if (g.visible !== show) g.visible = show;
    const night = !!G.nightTint;
    if (night !== lastNight) {
      lastNight = night;
      glass.emissiveIntensity = night ? 1.0 : 0.12;
      doorGlass.emissiveIntensity = night ? 1.2 : 0.2;
      for (const m of signMats) { m.emissive = new THREE.Color("#0f8a43"); m.emissiveIntensity = night ? 0.7 : 0; }
    }
  }
  return { update, root: g, at: AT };
}
