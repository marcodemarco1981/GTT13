// ============================================================
// CAMPO DA PADEL al Tennis Città di Udine (Paderno): pavimento blu, vetri,
// rete, luci e quattro giocatori. Sempre presente; si vede avvicinandosi.
// ============================================================
export function initPadel3d({ THREE, scene, M, G, createPersonFigure, personK = 1 }) {
  const loc = M.locs.find((l) => l.name === "Tennis Città di Udine");
  if (!loc) return { update() {} };
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
  // centro del complesso tennistico; si sposta di poco se cade su un edificio
  const C = { x: 10287, y: -33 };
  let spot = null, bestD = 1e9;
  for (let dx = -60; dx <= 60; dx += 10) for (let dy = -60; dy <= 60; dy += 10) {
    const x = C.x + dx, y = C.y + dy;
    let bad = false;
    for (const ox of [-17, 0, 17]) for (const oy of [-34, 0, 34]) if (M.collideBuildings(x + ox, y + oy, 2)) bad = true;
    if (bad) continue;
    const d = Math.hypot(dx, dy);
    if (d < bestD) { bestD = d; spot = { x, y }; }
  }
  if (!spot) spot = { x: loc.x - 6, y: loc.y - 70 };

  const root = new THREE.Group(); root.position.set(spot.x, 0, spot.y); root.visible = false; scene.add(root);
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); root.add(o); return o; };
  const W = 30, L = 60, GH = 10;
  add(new THREE.BoxGeometry(W + 10, 0.3, L + 10), mat("#2d3340"), 0, 0.2, 0);           // fondo esterno
  add(new THREE.BoxGeometry(W, 0.3, L), mat("#2a6fb0"), 0, 0.45, 0);                   // campo blu
  const line = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const ln = (w, d, x, z) => add(new THREE.BoxGeometry(w, 0.1, d), line, x, 0.65, z);
  ln(W, 0.35, 0, -L * 0.27 + 0); ln(W, 0.35, 0, L * 0.27); ln(0.35, L * 0.46, 0, 0);   // linee di servizio
  const glass = new THREE.MeshStandardMaterial({ color: "#bfe6ff", transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, depthWrite: false });
  const frame = mat("#9aa3ad");
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.25, GH, L), glass, sx * W / 2, GH / 2 + 0.5, 0);
  for (const sz of [-1, 1]) add(new THREE.BoxGeometry(W, GH, 0.25), glass, 0, GH / 2 + 0.5, sz * L / 2);
  for (const sx of [-1, 1]) for (let i = -3; i <= 3; i++) add(new THREE.BoxGeometry(0.4, GH, 0.4), frame, sx * W / 2, GH / 2 + 0.5, i * L / 6);
  for (const sz of [-1, 1]) for (const sx of [-1, 0, 1]) add(new THREE.BoxGeometry(0.4, GH, 0.4), frame, sx * W / 2, GH / 2 + 0.5, sz * L / 2);
  // rete
  add(new THREE.BoxGeometry(W + 0.6, 3, 0.15), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.35 }), 0, 2.2, 0);
  add(new THREE.BoxGeometry(W + 0.6, 0.22, 0.2), mat("#f2f2f2"), 0, 3.7, 0);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.4, 3.6, 0.4), frame, sx * (W / 2 + 0.2), 2.3, 0);
  // luci ai quattro angoli
  const bulb = new THREE.MeshBasicMaterial({ color: "#fff4cf" });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.3, 0.4, 22, 6), mat("#555a62"), sx * (W / 2 + 2), 11, sz * (L / 2 + 2));
    add(new THREE.BoxGeometry(2.4, 0.6, 1.2), bulb, sx * (W / 2 + 1), 22, sz * (L / 2 + 2));
  }
  // quattro giocatori
  const JACKETS = ["#f5c542", "#e84a8a", "#f3f0ea", "#3fbf7a", "#ff7a3a"];
  const players = [];
  [[-7, -18], [7, -18], [-7, 18], [7, 18]].forEach(([x, z], i) => {
    const fig = createPersonFigure({ model: (Math.random() * 11) | 0, jacket: JACKETS[i], pants: "#262a36", hair: pick(["#15110e", "#3a2a1a", "#9a9288"]) });
    fig.scale.setScalar(personK); fig.position.set(spot.x + x, 0.7, spot.y + z); fig.rotation.y = z < 0 ? 0 : Math.PI;
    fig.visible = false; scene.add(fig); players.push({ fig, x, z, ph: rnd(0, 6) });
  });
  let t = 0;
  function update(dt) {
    const near = Math.hypot(G.camera.x - spot.x, G.camera.y - spot.y) < 700;
    root.visible = near;
    for (const p of players) p.fig.visible = near;
    if (!near) return;
    t += dt;
    for (const p of players) {
      p.fig.position.x = spot.x + p.x + Math.sin(t * 1.3 + p.ph) * 5;
      p.fig.position.z = spot.y + p.z + Math.cos(t * 0.9 + p.ph) * 2.5;
      p.fig.rotation.y = (p.z < 0 ? 0 : Math.PI) + Math.sin(t * 1.7 + p.ph) * 0.4;
    }
  }
  return { update, spot };
}
