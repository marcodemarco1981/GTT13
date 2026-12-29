// ============================================================
// FERROVIA (dati OpenStreetMap): binari su massicciata, rilevato dove
// la linea scavalca una strada in sottopasso, e un treno che passa.
// ============================================================
export function initRail({ THREE, scene, M }) {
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
  // Per le strade in trincea (terrain.js) il rilevato è quello vero: nessuno a viale Palmanova, 3 m a via Marsala.
  const sources = L.tunnels.map((t) => { const x = T.TRINCEE.find((v) => v.nome === t.n); return { pts: xy(t.p), w: t.w, top: x ? x.rilevato || 0 : TOP }; }).filter((s) => s.top).filter((s) => rails.some((r) => {
    for (const p of s.pts) if (polyDist(p.x, p.y, r.pts) < 60) return true;
    return false;
  }));
  // Quota del binario e distanza dall'impalcato più vicino (< flat: sulla soletta).
  function railState(x, y) {
    let h = 0, onRoof = false;
    for (const s of sources) {
      const flat = s.w / 2 + 5, d = polyDist(x, y, s.pts);
      if (d <= flat) { h = Math.max(h, s.top); onRoof = true; }
      else if (d < flat + 200) { const u = 1 - (d - flat) / 200; h = Math.max(h, s.top * u * u * (3 - 2 * u)); }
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
  const mk = (pos, uv, mat) => {
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m);
  };
  for (const r of rails) {
    const top = [], topUv = [], side = [];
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
    mk(top, topUv, ballast); mk(side, null, earth);
  }

  // ---- passaggi a livello: la linea con più passaggi ospita il treno ----
  const lenOf = (pts) => pts.reduce((s, p, i) => s + (i ? Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);
  const crossRaw = [];
  for (const c of window.RAIL_CROSSINGS || []) if (!crossRaw.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 30)) crossRaw.push(c);
  const score = (r) => crossRaw.filter((c) => polyDist(c[0], c[1], r.pts) < 8).length;
  const track = rails.filter((r) => r.main).sort((a, b) => score(b) - score(a) || lenOf(b.pts) - lenOf(a.pts))[0];
  const trackLen = track ? lenOf(track.pts) : 0;
  const along = (x, y) => {     // ascissa curvilinea del punto più vicino sulla linea del treno
    let best = Infinity, s = 0, acc = 0;
    for (let i = 0; i < track.pts.length - 1; i++) {
      const a = track.pts[i], b = track.pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1, l = Math.sqrt(l2);
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
      const d = Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
      if (d < best) { best = d; s = acc + t * l; }
      acc += l;
    }
    return s;
  };
  const stripes = (() => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 8; const g = c.getContext("2d");
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f2f2ee" : "#d3261d"; g.fillRect(i * 8, 0, 8, 8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const armMat = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 }), postMat = new THREE.MeshStandardMaterial({ color: "#ecebe6", roughness: 0.7 });
  const lampOn = new THREE.MeshBasicMaterial({ color: "#ff2a1f", toneMapped: false }), lampOff = new THREE.MeshStandardMaterial({ color: "#4a1511", roughness: 0.6 });
  const crossings = [];
  for (const c of crossRaw) {
    const nr = M.nearestRoad(c[0], c[1]);
    if (!nr || nr.dist > 30) continue;
    const ang = nr.angle, w = nr.w, rx = Math.cos(ang), ry = Math.sin(ang), lx = -ry, ly = rx;
    const cr = { x: c[0], y: c[1], w, open: 1, lamps: [], arms: [], onTrack: !!track && polyDist(c[0], c[1], track.pts) < 10 };
    if (cr.onTrack) cr.s = along(c[0], c[1]);
    for (const side of [1, -1]) {
      const bx = c[0] + rx * side * (HALF + 7) + lx * side * (w / 2 + 1.5), by = c[1] + ry * side * (HALF + 7) + ly * side * (w / 2 + 1.5);
      const dirx = -lx * side, diry = -ly * side, len = w / 2 + 0.5;
      const post = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7, 1.6), postMat); post.position.set(bx, 3.5, by); post.castShadow = true;
      const pivot = new THREE.Group(); pivot.position.set(bx, 6.6, by); pivot.rotation.y = -Math.atan2(diry, dirx);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9, 1.1), armMat); arm.position.x = len / 2; arm.castShadow = true;
      pivot.add(arm);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), lampOff); lamp.position.set(bx, 8.2, by);
      const lamp2 = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), lampOff); lamp2.position.set(bx, 6.4, by);
      group.add(post, pivot, lamp, lamp2);
      cr.lamps.push(lamp, lamp2); cr.arms.push({ pivot, base: { x: bx, y: by }, tip: { x: bx + dirx * len, y: by + diry * len } });
    }
    crossings.push(cr);
  }

  // ---- il treno: locomotiva e tre carrozze ----
  const train = new THREE.Group(); train.visible = false; scene.add(train);
  const cars = [];
  if (track) {
    const colours = ["#b8362d", "#d8d6cf", "#d8d6cf", "#d8d6cf"];
    colours.forEach((c) => {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(76, 11, 9), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
      body.position.y = 8.5; body.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(76.4, 2.6, 9.3), new THREE.MeshStandardMaterial({ color: "#2b4a6b", roughness: 0.6 }));
      stripe.position.y = 10.5;
      const windows = new THREE.Mesh(new THREE.BoxGeometry(70, 2.6, 9.4), new THREE.MeshStandardMaterial({ color: "#1b2733", roughness: 0.3 }));
      windows.position.y = 12.2;
      car.add(body, stripe, windows); train.add(car); cars.push(car);
      if(cars.length>1){
        const freight=new THREE.Group();car.add(freight);freight.visible=false;
        for(const s of [-1,1]){
          const mat=new THREE.MeshStandardMaterial({color:s===1?0x9c4934:0x3e646f});
          const container=new THREE.Mesh(new THREE.BoxGeometry(36,12,9.3),mat);
          container.position.set(s*18.6,9,0);freight.add(container);
          if(!window.TAXI_TOUCH)for(let j=0;j<9;j++){
            const rib=new THREE.Mesh(new THREE.BoxGeometry(.55,11.7,9.8),mat);
            rib.position.set(s*18.6-16+j*4,9,0);freight.add(rib);
          }
        }
      }
    });
  }
  const SPEED = 110, CAR = 80;
  let clock = Math.random() * 60, bellT = 0;
  const state = { lo: -1e9, hi: -1e9, dir: 0, moving: false };
  const pose = (s) => {
    const pts = track.pts; let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (acc + l >= s || i === pts.length - 2) { const t = Math.max(0, Math.min(1, (s - acc) / (l || 1))); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x) }; }
      acc += l;
    }
  };
  function update(dt, px, pz, ring) {
    if (!track) return;
    clock += dt;
    const run = Math.max(1, trackLen / SPEED), cycle = 2 * run + 40, u = clock % cycle;
    let s, dir = 1, moving = true;
    if (u < run) s = u * SPEED; else if (u < run + 20) { s = trackLen; moving = false; } else if (u < 2 * run + 20) { s = trackLen - (u - run - 20) * SPEED; dir = -1; } else { s = 0; moving = false; }
    s = Math.max(0, Math.min(trackLen, s));
    const tail = s - dir * (cars.length * CAR);
    state.lo = Math.min(s, tail); state.hi = Math.max(s, tail); state.dir = dir; state.moving = moving;
    const head = pose(s);
    if (!head || Math.hypot(head.x - px, head.y - pz) > 1800) train.visible = false;
    else {
      train.visible = true;
      cars.forEach((car, i) => {
        if(car.children[3]){
          const freight=dir<0&&window.GttArcade.cityEnabled();
          car.children[3].visible=freight;
          for(let k=0;k<3;k++)car.children[k].visible=!freight;
        }
        const p = pose(Math.max(0, Math.min(trackLen, s - dir * i * CAR))) || head;
        const st = railState(p.x, p.y);
        car.position.set(p.x, st.h + 0.6, p.y); car.rotation.y = -p.a;
      });
    }
    // sbarre: si abbassano prima che il treno arrivi, e si alzano dopo il passaggio
    let anyClosed = false;
    for (const cr of crossings) {
      let closed = false;
      if (cr.onTrack) closed = dir > 0 ? (cr.s >= state.lo - CAR && cr.s <= state.hi + 340) : (cr.s <= state.hi + CAR && cr.s >= state.lo - 340);
      if (!moving && !(cr.s >= state.lo - 8 && cr.s <= state.hi + 8)) closed = false;
      const target = closed ? 0 : 1;
      cr.open += Math.sign(target - cr.open) * Math.min(Math.abs(target - cr.open), dt * 0.45);
      cr.closed = cr.open < 0.35;
      for (const a of cr.arms) a.pivot.rotation.z = cr.open * 1.45;
      const flashing = closed || cr.open < 0.98, phase = Math.floor(clock * 2.4) % 2;
      cr.lamps.forEach((l, i) => { l.material = flashing && (i + phase) % 2 === 0 ? lampOn : lampOff; });
      if (closed && Math.hypot(cr.x - px, cr.y - pz) < 650) anyClosed = true;
    }
    bellT -= dt;
    if (anyClosed && bellT <= 0) { bellT = 0.9; if (ring) ring(); }
  }
  // Il treno e le sbarre abbassate sono ostacoli per il taxi.
  function solid(x, y, rad) {
    if (train.visible) for (const car of cars) {
      if (car.position.y > 8) continue;
      const dx = x - car.position.x, dz = y - car.position.z, a = -car.rotation.y, c = Math.cos(a), s = Math.sin(a);
      const lx = dx * c + dz * s, lz = -dx * s + dz * c, hx = 38, hz = 4.8;
      const qx = Math.max(-hx, Math.min(hx, lx)), qz = Math.max(-hz, Math.min(hz, lz));
      const ox = lx - qx, oz = lz - qz, d = Math.hypot(ox, oz);
      let nxl, nzl, push;
      if (d > 0.001) { if (d >= rad) continue; nxl = ox / d; nzl = oz / d; push = rad - d; }
      else { const px = hx - Math.abs(lx), pz = hz - Math.abs(lz); if (px < pz) { nxl = Math.sign(lx) || 1; nzl = 0; push = px + rad; } else { nxl = 0; nzl = Math.sign(lz) || 1; push = pz + rad; } }
      return { nx: nxl * c - nzl * s, ny: nxl * s + nzl * c, push };
    }
    for (const cr of crossings) {
      if (cr.open > 0.45 || Math.hypot(cr.x - x, cr.y - y) > cr.w + 30) continue;
      for (const arm of cr.arms) {
        const dx = arm.tip.x - arm.base.x, dy = arm.tip.y - arm.base.y, l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((x - arm.base.x) * dx + (y - arm.base.y) * dy) / l2));
        const qx = arm.base.x + dx * t, qy = arm.base.y + dy * t, d = Math.hypot(x - qx, y - qy);
        if (d < rad + 1.5) { const n = d > 0.001 ? [(x - qx) / d, (y - qy) / d] : [0, 1]; return { nx: n[0], ny: n[1], push: rad + 1.5 - d }; }
      }
    }
    return null;
  }
  // Il traffico si ferma davanti alle sbarre abbassate.
  function blocked(x, y, angle) {
    for (const cr of crossings) {
      if (cr.open > 0.7) continue;
      const dx = cr.x - x, dy = cr.y - y, d = Math.hypot(dx, dy);
      if (d < 75 && d > 8 && dx * Math.cos(angle) + dy * Math.sin(angle) > 0) return true;
    }
    return false;
  }
  window.RailState = { blocked };
  // I binari restano in piano anche dove passano sopra la trincea del sottopasso.
  group.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) { m.userData.noHill = true; m.customProgramCacheKey = () => "noHill"; } });
  return { group, update, solid, railState, count: rails.length, crossings: crossings.length,
    debug: { crossings, cars, state, SPEED, setClock: (v) => { clock = v; }, trackLen: () => trackLen } };
}
