// ============================================================
// BRASIL BAR CAFFÈ · Viale Europa Unita: condominio chiaro con i tre negozi al piano terra (parrucchiere, bar, abbigliamento),
// dehors, luci da discoteca di notte e tre canzoni (audio/brasil1…3.m4a) che si sentono avvicinandosi.
// Misure nel riferimento della facciata: x lungo il muro (positivo a destra per chi guarda), z verso la strada, 3 unità = 1 metro.
// Unreal usa lo stesso modello: strumenti/brasil.js lo esporta, Brasil.cpp muove luci e musica.
// ============================================================
export const BRASIL = { name: "Brasil Bar Café", x: 10406.84, y: 9218.61, ry: 0.3329 };
// Canzoni: battute al minuto e primo colpo in secondi, per le luci a tempo.
export const SONGS = [["brasil1", 92, 0.037], ["brasil2", 92, 0.023], ["brasil3", 98, 0.061]];
const TAU = Math.PI * 2;

// Facciata e arredo fermi: la costruisce js/shopfronts3d.js al posto del fronte generico.
export function brasilFront(g, { B, C, K, sign, plane, canvasTex, std, glass, tableSet }) {
  const wall = std("#cdc6b8"), loggia = std("#a59f93"), grey = std("#8b8e8d"), light = std("#b3b4b1"), band = std("#4a4846"), dark = std("#23211f"), slab = std("#bdb8ad"), rail = std("#9aa1a3"),
    metal = std("#a9aeb0", { metalness: 0.55, roughness: 0.45 }), orange = std("#d9591c"), red = std("#c4202a"), stone = std("#9b978d"), pane = glass("#33434b"); pane.roughness = 0.42;
  const L = -28.3, R = 24.5, box = (m, x0, x1, y0, y1, z0, z1) => B(g, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
  // ---- piani alti: muro chiaro con logge e balconi
  box(loggia, L, R, 13, 50, -0.4, 1);
  const cols = [-19.5, -2, 15.5], w = 9.4, edges = [L, ...cols.flatMap((c) => [c - w / 2, c + w / 2]), R];
  for (let i = 0; i < edges.length; i += 2) box(wall, edges[i], edges[i + 1], 13, 50, 1, 2.5);
  for (let f = 0; f < 3; f++) {
    const y = 13 + f * 12.33;
    for (const [i, c] of cols.entries()) {
      box(wall, c - w / 2, c + w / 2, y, y + 0.9, 1, 2.5); box(wall, c - w / 2, c + w / 2, y + 10, y + 12.33, 1, 2.5);
      const shut = [0.35, 0.7, 0.15, 0.5, 1, 0.3, 0.6, 0.2, 0.45][f * 3 + i], top = y + 9.4, h = 8.4; // tapparelle a mezza altezza, ognuna diversa
      box(pane, c - 3.6, c + 3.6, y + 1, top, 1, 1.15); box(light, c - 3.6, c + 3.6, top - h * shut, top, 1.15, 1.35); box(light, c - 0.15, c + 0.15, y + 1, top, 1.15, 1.4);
      box(slab, c - w / 2 - 0.9, c + w / 2 + 0.9, y + 0.1, y + 0.9, 1, 5.4);
      box(rail, c - w / 2 - 0.9, c + w / 2 + 0.9, y + 1.5, y + 4, 5.1, 5.25); box(metal, c - w / 2 - 0.9, c + w / 2 + 0.9, y + 4.3, y + 4.5, 5, 5.35);
      for (const s of [-1, 1]) { const x = c + s * (w / 2 + 0.8); box(rail, x - 0.08, x + 0.08, y + 1.5, y + 4, 2.5, 5.2); box(metal, x - 0.12, x + 0.12, y + 0.9, y + 4.4, 5, 5.3); }
      if ((f + i) % 3 === 0) K(g, ["bosso", "#ffffff", c - 3, y + 0.9, 4, 0, 0.6]);
    }
  }
  box(slab, L, R, 49.6, 50.8, -0.4, 3.1);
  // ---- piano terra: pilastri grigi, fascia scura sporgente
  box(dark, L, R, 0, 11.6, -0.4, 0.9); box(band, L, R, 11.6, 13.2, -0.4, 3.6);
  for (const [a, b] of [[L, -26.8], [-14.6, -13.2], [10, 11.2], [23.3, R]]) box(grey, a, b, 0, 11.6, 0.9, 2.7);
  box(light, -26.8, 23.3, 9.2, 11.6, 0.9, 2.5);
  const open = (x0, x1, y0, y1, m = grey) => { box(pane, x0, x1, y0, y1, 0.9, 1.3); for (const x of [x0, x1]) box(m, x - 0.18, x + 0.18, y0, y1, 0.9, 1.7); box(m, x0, x1, y1 - 0.18, y1 + 0.18, 0.9, 1.7); };
  // Parrucchiere Shangai
  box(grey, -26.8, -18.6, 0, 2.3, 0.9, 2.5); box(stone, -26.9, -18.4, 2.3, 2.7, 0.9, 3); open(-26.4, -18.9, 2.7, 9);
  for (let i = 0; i < 3; i++) box(metal, -26.6, -18.7, 3 + i * 0.45, 3.14 + i * 0.45, 2.5, 2.62);
  open(-18, -15, 0.3, 9); box(metal, -15.7, -15.5, 3.6, 5.2, 1.3, 1.9);
  sign(g, "PARRUCCHIERE SHANGAI", 11.4, 2.1, -20.7, 10.4, 2.62, { bg: "#ecd423", fg: "#3b1c4c", font: "Impact, Arial Black" });
  plane(g, "brasil-poster", canvasTex("brasil-poster", 256, 160, (c, W, H) => {
    c.fillStyle = "#e9edf0"; c.fillRect(0, 0, W, H); const hair = ["#2a1a14", "#6b3a1e", "#c08a4a", "#1c1c22", "#8a2f2a"];
    for (let i = 0; i < 6; i++) { const x = i ? 118 + ((i - 1) % 3) * 48 : 52, y = i ? 46 + (i > 3 ? 56 : 0) : 70, r = i ? 17 : 34; c.fillStyle = hair[i % 5]; c.beginPath(); c.ellipse(x, y, r * 1.25, r * 1.45, 0, 0, 7); c.fill(); c.fillStyle = "#e3b795"; c.beginPath(); c.ellipse(x, y + r * 0.15, r * 0.78, r, 0, 0, 7); c.fill(); }
    c.fillStyle = "#3b4a55"; c.font = "bold 15px Arial"; c.fillText("TAGLIO · PIEGA · COLORE", 14, 150);
  }), 6, 3.75, -22.6, 6.6, 1.36);
  // Brasil Bar Caffè: serrande alzate, insegna rossa, tenda chiusa nel cassonetto
  box(grey, -13.2, -3, 0, 2.2, 0.9, 2.5); box(stone, -13.2, -2.9, 2.2, 2.6, 0.9, 3); open(-12.9, -3.2, 2.6, 8.6); box(grey, -8.2, -7.9, 2.6, 8.6, 1.3, 1.7);
  open(-2.6, 2.6, 0.3, 8.6, red); box(red, -0.12, 0.12, 0.3, 8.6, 1.3, 1.7); for (const s of [-1, 1]) box(metal, s * 0.6 - 0.1, s * 0.6 + 0.1, 3.4, 5.4, 1.7, 2);
  box(grey, 3, 10, 0, 1.2, 0.9, 2.5); open(3.2, 9.8, 1.2, 8.6);
  for (const [a, b] of [[-13, -3.1], [3.1, 9.9]]) for (let i = 0; i < 3; i++) box(metal, a, b, 7.9 + i * 0.45, 8.25 + i * 0.45, 1.7, 2.1);
  box(light, -13, 9.8, 9, 10, 2.5, 4.4); box(slab, -13, 9.8, 8.8, 9.1, 4.1, 4.7);
  box(red, -9.6, -0.4, 10.1, 13.1, 3.6, 4.1); sign(g, "BRASIL", 9, 2.9, -5, 11.6, 4.16, { bg: "#c4202a", fg: "#ffffff", font: "Arial Black, Arial", sub: "BAR · CAFFÈ", border: "#f4d9d6" });
  sign(g, "CAFFÈ · CAIPIRINHA · SPRITZ", 6, 1, 6.5, 7.2, 1.36, { fg: "#ffe9b0", font: "Georgia" });
  // Abbigliamento con la cornice arancione
  open(11.7, 22.8, 2.4, 9, orange); box(orange, 11.4, 23.1, 1.9, 2.4, 0.9, 3); box(grey, 11.2, 23.3, 0, 1.9, 0.9, 2.5);
  for (let i = 0; i < 12; i++) box(orange, 11.7 + i, 11.82 + i, 2.4, 4.3, 2.7, 2.8); box(orange, 11.6, 22.9, 4.2, 4.4, 2.65, 2.85);
  for (let i = 0; i < 6; i++) { const c = std(["#2c2a33", "#8a7f70", "#6b2430", "#d8d2c4", "#33485a", "#6f7a5c"][i]), x = 12.9 + i * 1.75; box(c, x - 0.6, x + 0.6, 4.9 + (i % 2) * 0.4, 7.9, 1.3, 1.55); box(c, x - 0.85, x + 0.85, 6.9, 7.8, 1.3, 1.5); }
  // ---- marciapiede: ombrellone chiuso, vaso, casse, tavolini (libero il passaggio verso la porta)
  C(g, metal, -13.6, 5.6, 8.4, 0.16, 11.2); C(g, std("#262929"), -13.6, 6.4, 8.4, 0.75, 7.4); C(g, std("#1f2222"), -13.6, 3.6, 8.4, 1, 1.8); box(stone, -14.9, -12.3, 0, 0.5, 7.1, 9.7);
  box(stone, 11.4, 14.8, 0, 2.6, 7.4, 10.8); K(g, ["olivo", "#ffffff", 13.1, 0.9, 9.1, 0, 1.15]);
  for (const s of [-1, 1]) { const x = s * 11.7; box(dark, x - 1.1, x + 1.1, 0, 5.4, 3.2, 5.2); for (const [y, r] of [[1.6, 0.85], [3.7, 0.65]]) { const o = C(g, std("#4d5154"), x, y, 5.24, r, 0.16); o.rotation.x = Math.PI / 2; } }
  K(g, ...tableSet(-10, 11.2, 3, 0.4), ...tableSet(8.4, 11.6, 3, 1.5), ...tableSet(-5.4, 15.4, 2, 0.9), ...tableSet(5.2, 16.2, 2, 2.1));
}

// Traliccio, sfera a specchi, fasci e musica.
export function initBrasil({ THREE, scene, G, T, foot, lampSpots, block }) {
  const root = new THREE.Group(); root.name = "Luci Brasil"; root.position.set(BRASIL.x, 0, BRASIL.y); root.rotation.y = BRASIL.ry; root.visible = false; scene.add(root); root.updateMatrixWorld(true);
  const fixed = new THREE.Group(), party = new THREE.Group(), ledGroup = new THREE.Group(); root.add(fixed, party); party.add(ledGroup);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1), steel = new THREE.MeshStandardMaterial({ color: "#2b2e31", metalness: 0.6, roughness: 0.45 });
  const bar = (to, m, x, y, z, w, h, d) => { const o = new THREE.Mesh(boxGeo, m); o.position.set(x, y, z); o.scale.set(w, h, d); o.castShadow = m === steel; to.add(o); return o; };
  const PX = 15.2, PZ = 17.8, TOP = 13.6;
  for (const s of [-1, 1]) {
    bar(fixed, steel, s * PX, TOP / 2, PZ, 0.5, TOP, 0.5); bar(fixed, steel, s * PX, 0.2, PZ, 2, 0.4, 2); bar(fixed, steel, s * PX, TOP, (PZ + 3) / 2, 0.4, 0.4, PZ - 3);
    const w = { x: BRASIL.x + s * PX * Math.cos(BRASIL.ry) + PZ * Math.sin(BRASIL.ry), y: BRASIL.y - s * PX * Math.sin(BRASIL.ry) + PZ * Math.cos(BRASIL.ry) }; block?.({ ...w, ry: BRASIL.ry, hw: 0.9, hd: 0.9 });
  }
  for (const y of [TOP, TOP - 0.9]) bar(fixed, steel, 0, y, PZ, PX * 2, 0.22, 0.22); for (let i = -6; i <= 6; i++) bar(fixed, steel, i * 2.4, TOP - 0.45, PZ, 0.14, 0.9, 0.14); bar(fixed, steel, 0, TOP, 10, PX * 2, 0.3, 0.3);
  const HEADS = [-10.5, -3.6, 3.6, 10.5]; for (const x of HEADS) bar(fixed, steel, x, TOP - 1.5, PZ, 1, 1.1, 1);
  // Strisce luminose: tre famiglie che si rincorrono di colore.
  const leds = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: "#ff3388", toneMapped: false })), led = (k, ...a) => { const o = bar(ledGroup, leds[k], ...a); o.castShadow = false; return o; };
  led(0, -1.8, 13.35, 3.7, 52, 0.22, 0.22); led(1, 0, 8.95, 1.85, 5.6, 0.2, 0.2); for (const s of [-1, 1]) led(1, s * 2.85, 4.5, 1.85, 0.2, 8.8, 0.2);
  led(2, -8, 2.75, 3.1, 10, 0.16, 0.16); led(2, 6.5, 1.35, 2.6, 6.8, 0.16, 0.16); led(0, -5, 13.2, 3.95, 9.4, 0.16, 0.16); led(0, -5, 9.95, 4.5, 9.4, 0.16, 0.16);
  led(1, 0, TOP + 0.25, PZ, PX * 2, 0.16, 0.16); for (const s of [-1, 1]) led(2, s * PX, TOP / 2, PZ + 0.32, 0.16, TOP, 0.12);
  // Lampadine appese fra muro e traliccio.
  const N = 44, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 6, 5), new THREE.MeshBasicMaterial({ color: "#ffcf86", toneMapped: false }), N), dummy = new THREE.Object3D();
  for (let i = 0; i < N; i++) { const row = i % 4, t = (Math.floor(i / 4) + 0.5) / (N / 4), x = -13.5 + row * 9; dummy.position.set(x, 13 - 1.6 * 4 * t * (1 - t), 4 + (PZ - 4) * t); dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix); } bulbs.frustumCulled = false; party.add(bulbs);
  // Sfera a specchi e puntini di luce che girano su marciapiede e facciata.
  const BALL = new THREE.Vector3(0, 11, 10), ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 3), new THREE.MeshStandardMaterial({ color: "#f4f7ff", metalness: 1, roughness: 0.16, flatShading: true, emissive: "#6f7f99", emissiveIntensity: 0.5 })); ball.position.copy(BALL); party.add(ball); bar(fixed, steel, 0, 12.9, 10, 0.1, 1.4, 0.1);
  const glow = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), q = x.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, "#fff"); q.addColorStop(0.55, "#bbb"); q.addColorStop(1, "#000"); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const add = (o) => new THREE.MeshBasicMaterial({ map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, ...o });
  const ND = 72, dots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), add({ opacity: 0.8 }), ND), dir = new THREE.Vector3(), tint = new THREE.Color(); dots.frustumCulled = false; party.add(dots);
  const rays = Array.from({ length: ND }, (_, i) => { const y = 1 - 2 * (i + 0.5) / ND * 0.93, a = i * 2.39996; return [a, y - 0.05, Math.sqrt(1 - y * y)]; });
  for (let i = 0; i < ND; i++) dots.setColorAt(i, tint.setHSL((i * 0.137) % 1, 0.55, 0.7));
  // Fasci dei quattro fari e chiazze a terra.
  const cone = new THREE.CylinderGeometry(0.28, 2.3, 1, 18, 1, true); cone.translate(0, -0.5, 0);
  const beams = HEADS.map((x) => { const m = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, opacity: 0.1 })); m.position.set(x, TOP - 2, PZ); party.add(m); return m; });
  const pools = HEADS.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), add({ opacity: 0.5 })); m.rotation.x = -Math.PI / 2; party.add(m); return m; });
  // Una lampada vera, quella condivisa dei locali (js/bars3d.js): qui cambia colore a tempo.
  const lamp = { at: new THREE.Vector3(0, 9.5, 15).applyMatrix4(root.matrixWorld), color: new THREE.Color("#ff5599"), intensity: 0, distance: 120 }; lampSpots?.push(lamp);

  // ---------- musica: un solo lettore, le tre canzoni in fila ----------
  let el = null, gain, cut, song = Math.floor(Math.random() * 3), ducked = false, quiet = 0, level = 0;
  function player(c, mix) {
    el = new Audio(); el.preload = "auto"; el.playsInline = true; el.src = "audio/" + SONGS[song][0] + ".m4a";
    gain = c.createGain(); gain.gain.value = 0; cut = c.createBiquadFilter(); cut.type = "lowpass"; cut.frequency.value = 700;
    c.createMediaElementSource(el).connect(cut).connect(gain).connect(mix.buses.music);
    el.addEventListener("ended", () => { song = (song + 1) % SONGS.length; el.src = "audio/" + SONGS[song][0] + ".m4a"; if (quiet < 1.5) el.play().catch(() => { }); });
  }
  function music(d, dt) {
    const A = T.audio, c = A?.ctx, mix = A?.mix; if (!c || !mix) return;
    const inside = foot?.inside?.venueName === BRASIL.name || foot?.inside?.name === BRASIL.name, live = G.state === "playing" && d < 330 && (inside || !foot?.inside);
    if (live && !el) player(c, mix); if (!el) return;
    const k = 1 / (1 + (d / 60) ** 2) * Math.max(0, 1 - d / 330); level = live ? (inside ? 0.42 : (night ? 0.8 : 0.5) * k * (G.onFoot ? 1 : 0.7)) : 0;
    mix.set(gain.gain, level, 0.12); mix.set(cut.frequency, inside ? 6000 : G.onFoot ? 900 + 14000 * Math.max(0, 1 - d / 170) : 420 + 2600 * k, 0.15);
    const low = live && (inside || d < 130); if (low !== ducked && !mix.utterance) { ducked = low; mix.set(mix.duck.gain, low ? 0.12 : 1, 0.4); } else if (low && mix.utterance) ducked = false;
    if (live) { quiet = 0; if (el.paused && c.state === "running" && !(retry > 0)) { retry = 1; el.play().catch(() => { }); } } else if ((quiet += dt) > 1.5 && !el.paused) el.pause();
    retry -= dt;
  }
  let retry = 0, checkT = 0, night = false, close = false, clock = 0;
  const isNight = () => { const h = window.GttArcade.cityEnabled() ? window.taxi3d?.hour : null; return h == null ? !!G.nightTint : h < 6.5 || h >= 18; };
  function update(dt) {
    if ((checkT -= dt) <= 0) { checkT = 0.4; const d = Math.hypot(G.camera.x - BRASIL.x, G.camera.y - BRASIL.y); night = isNight(); root.visible = d < 800; close = d < 480; party.visible = night; }
    const w = G.onFoot && foot ? foot : G.player; music(Math.hypot(w.x - BRASIL.x, w.y - BRASIL.y), dt);
    if (!night || !close) { lamp.intensity = 0; return; }
    if (G.state !== "paused") clock += Math.min(dt, 0.05);
    const s = SONGS[song], b = el && !el.paused && el.currentTime > 0 ? Math.max(0, el.currentTime - s[2]) * s[1] / 60 : clock * 92 / 60, p = Math.exp(-4 * (b % 1)), hue = (n) => (b / 16 + n) % 1;
    leds.forEach((m, i) => m.color.setHSL(hue(i / 3), 1, 0.45 + 0.17 * p));
    lamp.color.setHSL(hue(0.1), 0.75, 0.6); lamp.intensity = 110 + 120 * p;
    ball.rotation.y = b * 0.4;
    for (let i = 0; i < ND; i++) {
      const [a, y, r] = rays[i]; dir.set(Math.cos(a + b * 0.16) * r, y, Math.sin(a + b * 0.16) * r);
      const tg = dir.y < 0 ? (0.32 - BALL.y) / dir.y : 1e9, tw = dir.z < 0 ? (4.25 - BALL.z) / dir.z : 1e9, t = Math.min(tg, tw), far = t > 34;
      dummy.position.copy(BALL).addScaledVector(dir, far ? 0 : t); dummy.rotation.set(tg < tw ? -Math.PI / 2 : 0, 0, 0); dummy.scale.setScalar(far ? 0 : 0.8 + t * 0.045); dummy.updateMatrix(); dots.setMatrixAt(i, dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
    beams.forEach((m, i) => {
      const gx = HEADS[i] * 0.55 + 7 * Math.sin(b * 0.39 + i * 1.7), gz = 11 + 6.5 * Math.sin(b * 0.52 + i * 2.1); dir.set(gx, 0.3, gz).sub(m.position); const len = dir.length();
      m.quaternion.setFromUnitVectors(tmp.set(0, -1, 0), dir.normalize()); m.scale.set(1, len, 1); m.material.color.setHSL(hue(i / 4), 1, 0.55); m.material.opacity = 0.05 + 0.1 * p;
      pools[i].position.set(gx, 0.36 + i * 0.03, gz); pools[i].material.color.copy(m.material.color); pools[i].material.opacity = 0.3 + 0.45 * p;
    });
  }
  const tmp = new THREE.Vector3();
  return { root, fixed, ledGroup, bulbs, ball, update, get state() { return { night, close, song: SONGS[song][0], level, playing: !!el && !el.paused, time: el?.currentTime || 0 }; } };
}
