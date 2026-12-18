// ============================================================
// FERROVIA (dati OpenStreetMap): binari su massicciata, rilevato dove
// la linea scavalca una strada in sottopasso, e un treno che passa.
// ============================================================
export function initRail({ THREE, scene }) {
  const lines = window.RAIL || [], T = window.Terrain, L = window.LEVELS || { tunnels: [] };
  const group = new THREE.Group(); scene.add(group);
  const TOP = 21.4, HALF = 7, STEP = 8;
  const segDist = (x, y, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
    return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
  };
  const polyDist = (x, y, pts) => { let d = Infinity; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(x, y, pts[i], pts[i + 1])); return d; };
  const xy = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push({ x: p[i], y: p[i + 1] }); return o; };
  const rails = lines.map((l) => ({ pts: xy(l.p), main: l.m }));
  // Sottopassi stradali sopra cui passa la ferrovia: lì i binari salgono sulla soletta.
  const sources = L.tunnels.map((t) => ({ pts: xy(t.p), w: t.w })).filter((s) => rails.some((r) => {
    for (const p of s.pts) if (polyDist(p.x, p.y, r.pts) < 60) return true;
    return false;
  }));
  // Quota del binario e distanza dall'impalcato più vicino (< flat: sulla soletta).
  function railState(x, y) {
    let h = 0, onRoof = false;
    for (const s of sources) {
      const flat = s.w / 2 + 5, d = polyDist(x, y, s.pts);
      if (d <= flat) { h = TOP; onRoof = true; }
      else if (d < flat + 200) { const u = 1 - (d - flat) / 200; h = Math.max(h, TOP * u * u * (3 - 2 * u)); }
    }
    return { h, onRoof };
  }
  const tex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = "#7d7a74"; g.fillRect(0, 0, 64, 64);
    let seed = 7;
    for (let i = 0; i < 260; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; const v = 100 + ((seed >>> 24) % 60); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect((seed >>> 3) % 64, (seed >>> 11) % 64, 2, 2); }
    g.fillStyle = "#4a3a2c"; g.fillRect(8, 8, 48, 14);            // traversina
    g.fillStyle = "#cfd3d6"; g.fillRect(22, 0, 3, 64); g.fillRect(39, 0, 3, 64); // rotaie
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  })();
  const ballast = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
  const earth = new THREE.MeshStandardMaterial({ color: "#7a7258", roughness: 1, side: THREE.DoubleSide });
  const top = [], topUv = [], side = [];
  for (const r of rails) {
    // campiona la tratta ogni STEP px
    const S = []; let acc = 0;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(len / STEP));
      for (let k = (i ? 1 : 0); k <= n; k++) { const t = k / n; S.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: acc + len * t, ...railState(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t) }); }
      acc += len;
    }
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
      if (l < 0.01) continue;
      const nx = -dy / l * HALF, nz = dx / l * HALF;
      const ya = a.h + 0.35, yb = b.h + 0.35;
      top.push(a.x - nx, ya, a.y - nz, a.x + nx, ya, a.y + nz, b.x + nx, yb, b.y + nz, a.x - nx, ya, a.y - nz, b.x + nx, yb, b.y + nz, b.x - nx, yb, b.y - nz);
      topUv.push(0, a.s / 9, 1, a.s / 9, 1, b.s / 9, 0, a.s / 9, 1, b.s / 9, 0, b.s / 9);
      // rilevato di terra ai lati, solo fuori dalla soletta
      if (!a.onRoof && !b.onRoof && (a.h > 0.6 || b.h > 0.6)) {
        for (const sd of [-1, 1]) {
          const ea = [a.x + nx * sd, a.h, a.y + nz * sd], eb = [b.x + nx * sd, b.h, b.y + nz * sd];
          const fa = [a.x + nx * sd * (1 + a.h * 0.23), 0, a.y + nz * sd * (1 + a.h * 0.23)], fb = [b.x + nx * sd * (1 + b.h * 0.23), 0, b.y + nz * sd * (1 + b.h * 0.23)];
          side.push(...ea, ...fa, ...fb, ...ea, ...fb, ...eb);
        }
      }
    }
  }
  const mk = (pos, uv, mat) => {
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; group.add(m);
  };
  mk(top, topUv, ballast); mk(side, null, earth);

  // ---- il treno: locomotiva e tre carrozze sulla linea principale più lunga ----
  const lenOf = (pts) => pts.reduce((s, p, i) => s + (i ? Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);
  const track = rails.filter((r) => r.main).sort((a, b) => lenOf(b.pts) - lenOf(a.pts))[0];
  const train = new THREE.Group(); train.visible = false; scene.add(train);
  const cars = [];
  if (track) {
    const colours = ["#b8362d", "#d8d6cf", "#d8d6cf", "#d8d6cf"];
    colours.forEach((c, i) => {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(76, 11, 9), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
      body.position.y = 8.5; body.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(76.4, 2.6, 9.3), new THREE.MeshStandardMaterial({ color: "#2b4a6b", roughness: 0.6 }));
      stripe.position.y = 10.5;
      const windows = new THREE.Mesh(new THREE.BoxGeometry(70, 2.6, 9.4), new THREE.MeshStandardMaterial({ color: "#1b2733", roughness: 0.3 }));
      windows.position.y = 12.2;
      car.add(body, stripe, windows); train.add(car); cars.push(car);
    });
  }
  let clock = Math.random() * 60;
  const pose = (s) => {
    const pts = track.pts; let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (acc + l >= s || i === pts.length - 2) { const t = Math.max(0, Math.min(1, (s - acc) / (l || 1))); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x) }; }
      acc += l;
    }
  };
  function update(dt, px, pz) {
    if (!track) return;
    clock += dt;
    const total = lenOf(track.pts), run = Math.max(1, total / 110), cycle = 2 * run + 40;
    const u = clock % cycle;
    // andata, sosta, ritorno, sosta; 110 px/s
    let s, dir = 1;
    if (u < run) s = u * 110; else if (u < run + 20) s = total; else if (u < 2 * run + 20) { s = total - (u - run - 20) * 110; dir = -1; } else s = 0;
    const head = pose(Math.max(0, Math.min(total, s)));
    if (!head || Math.hypot(head.x - px, head.y - pz) > 1800) { train.visible = false; return; }
    train.visible = true;
    cars.forEach((car, i) => {
      const p = pose(Math.max(0, Math.min(total, s - dir * i * 80))) || head;
      const st = railState(p.x, p.y);
      car.position.set(p.x, st.h + 0.6, p.y); car.rotation.y = -p.a;
    });
  }
  return { group, update, railState, count: rails.length };
}
