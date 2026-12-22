// ============================================================
// INTERNI DEI LOCALI REALI: ogni locale ha pavimento, colori e arredi suoi.
// Si applica sopra l'interno base di bars3d.js (banco, retrobanco, amici).
// Zone libere nella sala: sinistra (x -28…-12, z 6…20), destra (x 14…28, z 4…20),
// pareti laterali (x ±30) e soffitto. Il centro (banco, tavolino alto) non si tocca.
// ============================================================
export const VENUE_STYLE = {
  "Gnagne Sese":      { floor: "parquet",   wall: "#6f8a63", accent: "#e8532b", packs: ["pennants", "jukebox", "tv"] },
  "Da Michele":       { floor: "checker",   wall: "#c2a070", accent: "#1f6b8f", packs: ["frames", "tv", "tablesPlain"] },
  "Pieri Mortadele":  { floor: "terracotta", wall: "#86553a", accent: "#a02a3a", packs: ["mortadelle", "cheese", "crates", "frames"] },
  "Da Pozzo":         { floor: "terracotta", wall: "#6a4a32", accent: "#3f5f3a", packs: ["jars", "cheese", "barrels"] },
  "Al Fagiano":       { floor: "parquet",   wall: "#5a2a2e", accent: "#c9a14a", packs: ["tablecloth", "wineRack", "pheasant", "candles"] },
  "Al Marinaio":      { floor: "blueTiles", wall: "#2f5a7a", accent: "#e8e0cf", packs: ["nautical", "tablecloth", "candles"] },
  "Osteria da Lucia": { floor: "checker",   wall: "#c8b48a", accent: "#7a1f2b", packs: ["tablecloth", "frames", "garlic"] },
  "Bar Verdi":        { floor: "checker",   wall: "#8fae7d", accent: "#1f5f3a", packs: ["tablecloth", "tv"] },
  "Buonissimo Kebab": { floor: "checker",   wall: "#e6d79c", accent: "#2f8f3a", packs: ["kebabGrill", "kebabMenu", "plasticTables"] },
  "Istanbul Kebab":   { floor: "blueTiles", wall: "#d6c79e", accent: "#0d5fa8", packs: ["kebabGrill", "turkish", "plasticTables"] },
  "Casaupa":          { floor: "concrete",  wall: "#2a2b2f", accent: "#a0121a", packs: ["bannersRed", "records", "sofas", "stringLights"] },
};
const KIND_STYLE = {
  bar: { floor: "parquet", packs: ["frames", "tv"] }, ristorante: { floor: "terracotta", packs: ["tablecloth", "candles"] },
  kebab: { floor: "checker", packs: ["kebabGrill", "plasticTables"] }, centrosociale: { floor: "concrete", packs: ["records", "sofas"] },
};

export function venueStyle(name, kind) { return { ...(KIND_STYLE[kind] || KIND_STYLE.bar), ...(VENUE_STYLE[name] || {}) }; }

export function decorateVenue(g, bar, H) {
  const { THREE, box, mat, addSign, proceduralTexture, BM } = H;
  const st = venueStyle(bar.name, bar.kind), out = { spin: [], seats: [] };
  const cyl = (x, y, z, r, h, color, extra) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), mat(color, extra)); m.position.set(x, y, z); g.add(m); return m; };
  const sph = (x, y, z, r, color, extra) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat(color, extra)); m.position.set(x, y, z); g.add(m); return m; };
  const glow = (color) => new THREE.MeshBasicMaterial({ color });
  const cv = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const poster = (tex, w, h, x, y, z, rotY) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = rotY; g.add(m); return m; };

  // ---- pavimento diverso per ogni locale (sopra quello base) ----
  const floorMat = {
    checker: () => mat("#fff", { map: proceduralTexture(64, (c, s) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? "#e9e4d4" : "#2b2a2a"; c.fillRect(i * s / 2, j * s / 2, s / 2, s / 2); } }, 12, 9), roughness: 0.5 }),
    terracotta: () => mat("#fff", { map: proceduralTexture(64, (c, s) => { c.fillStyle = "#a85a3a"; c.fillRect(0, 0, s, s); c.strokeStyle = "#7a3d26"; c.lineWidth = 2; c.strokeRect(1, 1, s - 2, s - 2); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${90 + i % 50},${40 + i % 20},30,0.18)`; c.fillRect((i * 37) % s, (i * 53) % s, 6, 4); } }, 10, 8), roughness: 0.8 }),
    blueTiles: () => mat("#fff", { map: proceduralTexture(64, (c, s) => { c.fillStyle = "#e8eef0"; c.fillRect(0, 0, s, s); c.fillStyle = "#2f6f9a"; c.fillRect(2, 2, s / 2 - 4, s / 2 - 4); c.fillRect(s / 2 + 2, s / 2 + 2, s / 2 - 4, s / 2 - 4); c.strokeStyle = "#1c4a6a"; c.strokeRect(2, 2, s - 4, s - 4); }, 12, 9), roughness: 0.4 }),
    concrete: () => mat("#fff", { map: proceduralTexture(64, (c, s) => { c.fillStyle = "#6b6d70"; c.fillRect(0, 0, s, s); for (let i = 0; i < 140; i++) { const v = 90 + (i * 29) % 50; c.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; c.fillRect((i * 41) % s, (i * 67) % s, 3, 2); } }, 6, 5), roughness: 0.95 }),
  }[st.floor];
  if (floorMat) { const f = box(g, floorMat(), 0, 0.04, 2, 63.4, 0.08, 49.4); f.castShadow = false; }

  const tables = (list, cloth, chairCol, round) => {
    for (const [x, z, c2] of list) {
      out.seats.push([x, z]);
      const col = c2 || cloth;
      if (round) cyl(x, 6.4, z, 3.0, 0.4, col); else box(g, mat(col), x, 6.4, z, 5.6, 0.4, 5.6);
      box(g, BM.woodDark, x, 3.2, z, 0.7, 6.4, 0.7);
      for (const [dx, dz] of [[-3.8, 0], [3.8, 0], [0, 3.8], [0, -3.8]]) { box(g, mat(chairCol), x + dx, 2.6, z + dz, 2.4, 0.5, 2.4); box(g, mat(chairCol), x + dx, 4.6, z + dz + (dz ? Math.sign(dz) * 1.1 : 0), dz ? 2.4 : 0.4, 3.4, dz ? 0.4 : 2.4); }
    }
  };
  const tex = {
    star: (c, cx, cy, R, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.382 : R; c[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); c.fill(); },
  };

  const PACKS = {
    // ---- bar ----
    pennants() { // sciarpe e gagliardetti bianconeri lungo la parete sinistra
      for (let i = 0; i < 13; i++) { const z = -15 + i * 2.6; box(g, mat(i % 2 ? "#f2f2f2" : "#161616"), -30.1, 24.4 - (i % 2) * 0.6, z, 0.2, 3.2, 1.9); }
      box(g, mat("#8a8a8a"), -30.2, 26.2, 2, 0.1, 0.1, 36);
    },
    jukebox() {
      box(g, mat("#6a2a1c"), -28.3, 6.8, 11, 4.6, 13.6, 7.2);
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 7.2, 16, 1, false, 0, Math.PI), mat("#8a3a24")); arch.rotation.x = Math.PI / 2; arch.rotation.z = Math.PI / 2; arch.position.set(-28.3, 13.6, 11); g.add(arch);
      box(g, glow("#ffcf6a"), -26.0, 9.4, 11, 0.2, 5.2, 5.2); box(g, glow("#ff5a8a"), -26.0, 5.2, 11, 0.2, 1.2, 5.2);
    },
    tv() {
      box(g, mat("#101012"), 30.2, 22, 12, 0.5, 6.8, 11); box(g, glow("#3a6fa8"), 29.9, 22, 12, 0.15, 6.0, 10.2);
      box(g, glow("#e8e8e8"), 29.85, 22, 12, 0.1, 0.5, 8); box(g, mat("#222"), 30.1, 25.6, 12, 0.3, 1.2, 0.6);
    },
    frames() {
      const cols = ["#d8c9a8", "#9fb7c9", "#c98f6b", "#a8b890"];
      for (let i = 0; i < 4; i++) { box(g, mat("#3a2a1e"), 30.2, 18 + (i % 2) * 5.5, -12 + i * 6.2, 0.4, 4.2, 4.2); box(g, mat(cols[i]), 29.9, 18 + (i % 2) * 5.5, -12 + i * 6.2, 0.2, 3.4, 3.4); }
    },
    tablesPlain() { tables([[-20, 12], [20, 12]], "#cfae7c", "#3a2a1c", false); },
    // ---- salumeria / osteria ----
    mortadelle() {
      box(g, mat("#3a2a1e"), 0, 29.4, -11, 40, 0.6, 0.6);
      for (let i = -6; i <= 6; i++) { box(g, mat("#999"), i * 3, 28.6, -11, 0.08, 1.4, 0.08); const m = cyl(i * 3, 25.6 - (i % 3) * 0.5, -11, 1.15, 4.4 + (i % 2) * 1.2, i % 3 ? "#d98c8c" : "#c97a7a", { roughness: 0.55 }); m.rotation.z = 0.0; for (let k = 0; k < 4; k++) sph(i * 3 + (k % 2 ? 0.5 : -0.5), 25.6 - (i % 3) * 0.5 + (k - 1.5) * 0.9, -9.9, 0.18, "#f0e4cf"); }
      box(g, BM.steel, 12.8, 11.9, -1.6, 4.2, 2.4, 3.2); cyl(14.8, 13.2, -1.6, 1.6, 0.3, "#d8d8d8", { metalness: 0.6 }).rotation.x = Math.PI / 2;
    },
    cheese() {
      for (let s = 0; s < 3; s++) for (let k = 0; k < 3 - s; k++) cyl(-24 + s * 4.2, 1.3 + k * 2.1, -10 + s, 2.4, 1.9, s % 2 ? "#e9d27a" : "#dcc06a", { roughness: 0.7 });
      box(g, mat("#6a4a2c"), -24, 0.6, -10.4, 7.5, 1.2, 5);
    },
    crates() {
      for (const [x, z, col] of [[24, -8, "#a98558"], [26.4, -12, "#8f6c44"], [24, -13, "#a98558"]]) { box(g, mat(col), x, 2.2, z, 4.2, 4.4, 4.2); box(g, mat("#6a4a2c"), x, 4.5, z, 4.4, 0.4, 4.4); for (let i = 0; i < 3; i++) sph(x - 1.2 + i * 1.2, 5.2, z, 0.6, ["#7a1f2b", "#e8c23a", "#3f7a3a"][i]); }
    },
    jars() { // vecchi scaffali da "coloniali": barattoli, scatole e bilance
      for (let r = 0; r < 3; r++) { box(g, mat("#5a3d26"), 30.1, 8 + r * 5.4, -4, 0.8, 0.5, 20); for (let i = 0; i < 9; i++) { const c0 = ["#a24a3c", "#d8b86a", "#4f7a4a", "#e8e0cf", "#7a5a9a"][(i + r) % 5]; cyl(29.4, 9.6 + r * 5.4, -12.5 + i * 2.1, 0.8, 2.2 + (i % 3) * 0.4, c0, { roughness: 0.4 }); } }
      box(g, mat("#6b4a2c"), -24, 6.5, 14, 9, 0.5, 5); box(g, mat("#2a1a12"), -24, 3, 14, 8.4, 6, 4.4); cyl(-26, 7.6, 14, 1.2, 0.3, "#c9a14a", { metalness: 0.6 }); cyl(-22, 7.6, 14, 1.2, 0.3, "#c9a14a", { metalness: 0.6 });
    },
    barrels() {
      for (const [x, z] of [[24, 14], [20.2, 16.4], [24.4, 9.8]]) { const b = cyl(x, 3.6, z, 2.6, 7.2, "#7a5230", { roughness: 0.8 }); for (const y of [1.2, 6.0]) cyl(x, y, z, 2.7, 0.35, "#2a2a2c", { metalness: 0.6 }); }
      box(g, mat("#c9a25a"), 22.2, 7.4, 13, 5.5, 0.4, 5.5);
    },
    // ---- ristorante ----
    tablecloth() { tables([[-21, 13, "#f3ecd8"], [-21, 4, "#c4262e"], [22, 14, "#f3ecd8"]], "#f3ecd8", "#4a3020", true); },
    candles() { for (const [x, z] of [[-21, 13], [-21, 4], [22, 14]]) { cyl(x, 7.0, z, 0.3, 1.2, "#f6efd8"); sph(x, 7.9, z, 0.24, "#ffcf6a", { emissive: "#ffb347", emissiveIntensity: 1.2 }); } },
    wineRack() {
      box(g, mat("#4a2f1c"), 30.1, 12, 4, 0.9, 14, 16);
      for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const b = cyl(29.5, 6.4 + r * 2.6, -2.8 + c * 2.6, 0.55, 0.6, ["#2a4a2a", "#3a5a2a", "#1f3a1f"][(r + c) % 3]); b.rotation.z = Math.PI / 2; }
    },
    pheasant() { // un fagiano impagliato sulla mensola
      box(g, mat("#5a3d26"), -30.1, 15, -6, 0.8, 0.4, 7);
      const body = sph(-29.2, 16.4, -6, 1.5, "#9a5a2a"); body.scale.set(1.6, 1, 1);
      sph(-27.9, 18.0, -4.8, 0.7, "#2f6a5a"); box(g, mat("#c4262e"), -27.7, 18.1, -4.6, 0.2, 0.5, 0.7);
      const tail = box(g, mat("#7a4a2a"), -29.6, 16.2, -8.6, 0.4, 0.5, 4.2); tail.rotation.y = 0.2;
    },
    garlic() { for (let i = 0; i < 6; i++) { sph(-18 + i * 1.4, 24.4, 17.2 - (i % 2) * 0.4, 0.7, "#efe6cf"); box(g, mat("#3a3a2a"), -18 + i * 1.4, 26, 17.2, 0.08, 3, 0.08); } for (let i = 0; i < 5; i++) { sph(8 + i * 1.5, 24, 17, 0.6, "#c4262e"); box(g, mat("#3a3a2a"), 8 + i * 1.5, 25.8, 17, 0.08, 3.4, 0.08); } },
    nautical() {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.7, 10, 24), mat("#ffffff")); ring.rotation.y = Math.PI / 2; ring.position.set(30.1, 18.4, 12); g.add(ring);
      for (let i = 0; i < 4; i++) { const seg = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.72, 6, 6, 0.7), mat("#c4262e")); seg.rotation.y = Math.PI / 2; seg.rotation.x = i * Math.PI / 2; seg.position.set(30.1, 18.4, 12); g.add(seg); }
      poster(cv(256, 128, (c, w, h) => { c.fillStyle = "#1c3a54"; c.fillRect(0, 0, w, h); c.strokeStyle = "#e8e0cf"; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 20 + i * 18); c.quadraticCurveTo(w / 2, 4 + i * 18, w, 20 + i * 18); c.stroke(); } c.fillStyle = "#e8e0cf"; c.beginPath(); c.moveTo(70, 80); c.lineTo(190, 80); c.lineTo(170, 104); c.lineTo(90, 104); c.fill(); c.fillRect(128, 30, 4, 50); c.beginPath(); c.moveTo(134, 32); c.lineTo(134, 76); c.lineTo(176, 76); c.fill(); }), 11, 5.5, -30.2, 21, 2, Math.PI / 2);
      for (let i = 0; i < 6; i++) box(g, mat("#e8e0cf"), -30.1, 3.2 + i * 0.5, -12 + i * 6, 0.2, 0.3, 4);
      cyl(-28, 3, 17, 0.4, 6, "#7a5a3a"); for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.18, 6, 14), mat("#c9a76a")); r.position.set(-28, 1.2 + i * 1.2, 17); r.rotation.x = Math.PI / 2; g.add(r); }
    },
    // ---- kebab ----
    kebabGrill() {
      box(g, BM.steel, 12.6, 12.8, -2.0, 5.6, 3.4, 3.4); box(g, glow("#ff7a2a"), 12.6, 13.0, -0.2, 3.6, 2.2, 0.15);
      const spit = new THREE.Group(); spit.position.set(12.6, 18.2, -2.0); g.add(spit);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.1, 6.6, 14), mat("#8a4a22", { roughness: 0.95 })); spit.add(body);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 8), BM.steel); spit.add(rod);
      out.spin.push(spit);
    },
    kebabMenu() {
      poster(cv(512, 256, (c, w, h) => { c.fillStyle = "#fff7e0"; c.fillRect(0, 0, w, h); c.fillStyle = "#2f8f3a"; c.fillRect(0, 0, w, 44); c.fillStyle = "#fff"; c.font = "bold 32px Arial"; c.textAlign = "center"; c.fillText("MENÙ", w / 2, 33);
        for (let i = 0; i < 4; i++) { const x = 32 + i * 118; c.fillStyle = "#e9c98a"; c.beginPath(); c.ellipse(x + 40, 130, 44, 30, 0, 0, 7); c.fill(); c.fillStyle = "#7ab648"; c.fillRect(x + 12, 112, 56, 12); c.fillStyle = "#d83a2a"; c.fillRect(x + 16, 120, 50, 9); c.fillStyle = "#8a4a22"; c.fillRect(x + 14, 128, 52, 12); c.fillStyle = "#c4262e"; c.fillRect(x, 190, 80, 8); } }), 18, 9, 30.3, 19, 10, -Math.PI / 2);
    },
    plasticTables() {
      for (const [x, z] of [[-21, 12], [-21, 3], [21, 14]]) { out.seats.push([x, z]); box(g, mat("#e6e6e6"), x, 6.4, z, 5.4, 0.4, 5.4); box(g, mat("#999"), x, 3.2, z, 0.7, 6.4, 0.7); for (const [dx, dz, col] of [[-3.8, 0, "#c4262e"], [3.8, 0, "#f4c20d"], [0, 3.8, "#c4262e"]]) { box(g, mat(col), x + dx, 2.8, z + dz, 2.4, 0.5, 2.4); box(g, mat(col), x + dx, 1.4, z + dz, 0.4, 2.8, 0.4); } }
    },
    turkish() {
      poster(cv(256, 170, (c, w, h) => { c.fillStyle = "#d8232a"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.beginPath(); c.arc(100, 85, 44, 0, 7); c.fill(); c.fillStyle = "#d8232a"; c.beginPath(); c.arc(114, 85, 36, 0, 7); c.fill(); tex.star(c, 148, 85, 20, "#fff"); }), 12, 8, -30.2, 20, 8, Math.PI / 2);
      for (let i = 0; i < 5; i++) { const col = ["#d8232a", "#2f6fa8", "#e8b93a", "#2f8f6a", "#c4562e"][i]; sph(-18 + i * 8.5, 22 - (i % 2) * 1.4, 14, 1.2, col, { emissive: col, emissiveIntensity: 0.9 }); box(g, mat("#222"), -18 + i * 8.5, 27, 14, 0.08, 9 + (i % 2) * 2.8, 0.08); }
    },
    // ---- centro sociale ----
    bannersRed() {
      const ban = cv(256, 400, (c, w, h) => { c.fillStyle = "#c4161c"; c.fillRect(0, 0, w, h); tex.star(c, w / 2, 110, 60, "#f6d34a"); c.fillStyle = "#f1e8cf"; c.font = "bold 52px Impact, Arial Black"; c.textAlign = "center"; c.fillText("CASAUPA", w / 2, 280); c.fillStyle = "#16171a"; c.fillRect(0, h - 24, w, 24); });
      poster(ban, 7, 10.9, -30.2, 17, 14, Math.PI / 2); poster(ban, 7, 10.9, 30.2, 17, -8, -Math.PI / 2);
      const graf = cv(512, 256, (c, w, h) => { c.fillStyle = "#26272b"; c.fillRect(0, 0, w, h); const cl = ["#f6d34a", "#e8532b", "#2f8f5b", "#4aa3df", "#f1e8cf"]; for (let i = 0; i < 12; i++) { c.fillStyle = cl[i % 5]; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(60 + (i * 83) % 440, 60 + (i * 47) % 150, 34 + (i * 7) % 26, 20 + (i * 5) % 16, i, 0, 7); c.fill(); } c.globalAlpha = 1; tex.star(c, 256, 128, 50, "#c4161c"); });
      poster(graf, 16, 8, 8, 19, -18.5, 0);
    },
    records() {
      box(g, mat("#5a3d26"), 28.2, 7, 14, 3.4, 14, 9); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) box(g, mat(["#c4161c", "#1c1c1f", "#f6d34a", "#2f6fa8", "#e8e0cf"][(r + i) % 5]), 26.4, 3.4 + r * 3.2, 11.4 + i * 1.5, 0.3, 2.6, 1.1);
    },
    sofas() {
      for (const [x, z, col, ry] of [[-22, 14, "#7a3a3a", 0], [-18, 5, "#3a5a6a", 0.3], [22, 15, "#6a6a3a", 0]]) { const s = box(g, mat(col), x, 2.6, z, 9, 2.4, 4); s.rotation.y = ry; const b = box(g, mat(col), x, 5.2, z - 1.7, 9, 3, 0.9); b.rotation.y = ry; box(g, mat("#3a2a1e"), x, 1.2, z, 8.4, 1.0, 3.4).rotation.y = ry; }
      box(g, mat("#6b4a2c"), -20, 3, 10, 5, 0.6, 3); // tavolino di pallet
    },
    stringLights() {
      for (let k = 0; k < 3; k++) for (let i = -15; i <= 15; i++) { const col = ["#ffd27a", "#ff7a7a", "#7affb0", "#7ab8ff"][(i + k + 20) % 4]; sph(i * 1.9, 28.2 - Math.abs(Math.sin(i * 0.45)) * 1.1, 4 + k * 6, 0.32, col, { emissive: col, emissiveIntensity: 1.4 }); }
    },
  };
  for (const p of st.packs) PACKS[p]?.();
  return out;
}
