// Skate park del Parco urbano "Ardito Desio" ai Rizzi, dietro l'università. Perimetro e posizione della pista in cemento
// da OpenStreetMap; bowl, rampe, muretto e binari ci sono davvero, ma misure e disposizione qui sono di fantasia.
// Di giorno qualche skater; di notte festa hip hop con DJ, MC, breaker, pubblico e base musicale generata dal codice.
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
export const SKATE = { x: 2183.5, y: 1150.5, ry: 0.2755, hw: 47.5, hd: 45 };
const C = Math.cos(SKATE.ry), S = Math.sin(SKATE.ry);
const toWorld = (u, v) => ({ x: SKATE.x + u * C + v * S, y: SKATE.y - u * S + v * C });
const toLocal = (x, y) => { const dx = x - SKATE.x, dy = y - SKATE.y; return { u: dx * C - dy * S, v: dx * S + dy * C }; };
// Niente alberi sulla pista e dove sta il pubblico.
export const skateClear = (x, y) => { const p = toLocal(x, y); return p.u > -58 && p.u < 68 && p.v > -56 && p.v < 56; };
const BOWL = { u: -15.5, v: -16, kx: 1.15, r: 17, t: 5.5, deck: 21, out: 27 };
const STAGE = { u: 32, v: -38, hw: 13, hd: 4.4 }, CYPHER = { u: 31, v: -17, r: 8 };
// Punto a caso per il pubblico: davanti al palco e attorno al cerchio dei breaker, anche sull'erba di fianco.
export function skateSpot(rnd) {
  for (let i = 0; i < 40; i++) {
    const u = 17 + rnd() * 43, v = -29 + rnd() * 40, d = Math.hypot(u - CYPHER.u, v - CYPHER.v);
    if (d < CYPHER.r + 2 || Math.hypot((u - BOWL.u) / BOWL.kx, v - BOWL.v) < BOWL.out + 1) continue;
    if (d > 15 && rnd() < 0.55) continue;
    return toWorld(u, v);
  }
  return toWorld(52, 0);
}
const arc = (r, d) => r - Math.sqrt(Math.max(0, r * r - d * d));
// Quota della superficie in coordinate della pista: vale per gli skater e per chi ci cammina sopra.
function heightAt(u, v) {
  const e = Math.hypot((u - BOWL.u) / BOWL.kx, v - BOWL.v);
  if (e < BOWL.out) {
    if (e < BOWL.r - BOWL.t) return 0;
    if (e < BOWL.r) return arc(BOWL.t, Math.min(BOWL.t * 0.985, e - BOWL.r + BOWL.t));
    return e < BOWL.deck ? BOWL.t : BOWL.t * (BOWL.out - e) / (BOWL.out - BOWL.deck);
  }
  const a = Math.abs(u);
  if (v > 15 && v < 42 && a > 40 && a < 47) return a > 44.8 ? 4.8 : arc(4.8, Math.min(4.73, a - 40));
  if (a < 14 && Math.abs(v - 42.5) < 1.2) return 1.4;
  if (v > 17 && v < 28 && a < 13) return a < 6 ? 2.2 : 2.2 * (13 - a) / 7;
  return 0;
}
const BPM = 92, BEAT = 60 / BPM, BARS_N = 8;

// Base originale: cassa, rullante, charleston col passo storto, basso, accordi e graffi di vinile. Si calcola una volta
// sola fuori linea e poi gira in ciclo, così la musica non pesa sul gioco.
function renderBeat() {
  const rate = 32000, dur = BEAT * 4 * BARS_N, c = new OfflineAudioContext(1, Math.round(rate * dur), rate), step = BEAT / 4;
  const out = c.createGain(); out.gain.value = 0.5; out.connect(c.destination);
  const noise = c.createBuffer(1, rate, rate), nd = noise.getChannelData(0); let s = 7; for (let i = 0; i < nd.length; i++) nd[i] = ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 2147483648) - 1;
  const at = (bar, n) => bar * BEAT * 4 + n * step + (n % 2 ? step * 0.18 : 0), hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const env = (t, vol, len, attack = 0.003) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0004, t + len); return g; };
  const tone = (type, f, t, len, vol, cut, to = out) => { const o = c.createOscillator(), g = env(t, vol, len); o.type = type; o.frequency.value = f; if (cut) { const q = c.createBiquadFilter(); q.type = "lowpass"; q.frequency.value = cut; o.connect(q).connect(g); } else o.connect(g); g.connect(to); o.start(t); o.stop(Math.min(dur, t + len)); return o; };
  const hiss = (t, len, vol, type, f, q = 0.8) => { const n = c.createBufferSource(), b = c.createBiquadFilter(), g = env(t, vol, len, 0.001); n.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; n.connect(b).connect(g).connect(out); n.start(t, (t * 7.3) % 0.4); n.stop(Math.min(dur, t + len)); return b; };
  const CHORDS = [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [50, 53, 57, 60, 64], [52, 56, 59, 62, 67]], ROOT = [33, 29, 26, 28];
  for (let b = 0; b < BARS_N; b++) {
    const h = b % 4, fill = b === 7;
    for (const n of fill ? [0, 3, 10] : b % 2 ? [0, 7, 8, 10] : [0, 6, 10]) { const o = tone("sine", 118, at(b, n), 0.34, 1.05); o.frequency.setValueAtTime(130, at(b, n)); o.frequency.exponentialRampToValueAtTime(43, at(b, n) + 0.11); }
    for (const n of fill ? [4, 12, 14, 15] : [4, 12]) { hiss(at(b, n), 0.2, 0.62, "bandpass", 1900, 0.5); tone("triangle", 185, at(b, n), 0.13, 0.5); }
    for (let n = 0; n < 16; n += b > 3 && n % 4 === 2 ? 1 : 2) hiss(at(b, n), n % 8 === 6 ? 0.17 : 0.045, n % 4 ? 0.2 : 0.12, "highpass", 7400);
    for (const [n, k, l] of [[0, 0, 2.6], [6, 0, 1.2], [10, 7, 1.3], [13, 12, 1.4]]) { const t = at(b, n), f = hz(ROOT[h] + k); tone("sine", f, t, l * BEAT / 2, 0.62); tone("sawtooth", f, t, l * BEAT / 2, 0.17, 240); }
    // Accordo "campionato" da un disco: sbattuto sul primo tempo e in levare.
    for (const [n, l, v] of [[0, 1.5, 0.12], [6, 0.7, 0.085], [11, 0.5, 0.07]]) for (const m of CHORDS[h]) { tone("triangle", hz(m), at(b, n), l, v, 1500); tone("sine", hz(m) * 2.003, at(b, n), l * 0.6, v * 0.3); }
    if (b > 3) for (const [n, m] of [[2, 76], [3, 74], [5, 72], [8, 69], [14, 67]]) tone("square", hz(m + (h === 3 && m === 72 ? -1 : 0)), at(b, n), 0.24, 0.05, 1900);
    if (h === 3) for (const [n, up] of [[12, 1], [13, 0], [14, 1], [15, 0]]) { const q = hiss(at(b, n), 0.11, 0.7, "bandpass", 900, 3.5); q.frequency.setValueAtTime(up ? 600 : 2600, at(b, n)); q.frequency.exponentialRampToValueAtTime(up ? 2900 : 500, at(b, n) + 0.1); }
  }
  for (let i = 0; i < 90; i++) hiss((i * 0.2317 * 1.7) % (dur - 0.1), 0.006, 0.09 + 0.08 * (i % 3), "highpass", 3000); // puntina
  return c.startRendering();
}

export function initSkate({ THREE, scene, G, T, createPersonFigure, personK: K, block, foot, crowd }) {
  const mobile = !!window.TAXI_TOUCH, pick = (a) => a[(Math.random() * a.length) | 0], V = () => new THREE.Vector3();
  const root = new THREE.Group(); root.name = "Skate park Ardito Desio"; root.position.set(SKATE.x, 0, SKATE.y); root.rotation.y = SKATE.ry; root.visible = false; scene.add(root);
  const party = new THREE.Group(); party.name = "Festa hip hop"; root.add(party);
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const add = (to, geo, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow && !mobile; o.receiveShadow = true; to.add(o); return o; };
  const boxes = (list) => mergeGeometries(list.map(([x, y, z, w, h, d, ry = 0, rz = 0]) => new THREE.BoxGeometry(w, h, d).rotateZ(rz).rotateY(ry).translate(x, y, z)));
  function canvas(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  let seed = 4711; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const TAGS = ["RIZZI", "UDINE", "SKATE", "33100", "FLOW", "KRÙ"], PAINT = ["#ff4d6d", "#ffd23a", "#36d1c4", "#8f5bff", "#ff8a2a", "#59d64f"];
  function tag(g, text, x, y, size, color, tilt) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.font = "900 italic " + size + "px Impact, 'Arial Black', sans-serif"; g.textAlign = "center"; g.lineJoin = "round";
    g.lineWidth = size * 0.26; g.strokeStyle = "#14131a"; g.strokeText(text, 0, 0); g.lineWidth = size * 0.12; g.strokeStyle = "#f4f1ea"; g.strokeText(text, 0, 0); g.fillStyle = color; g.fillText(text, 0, 0); g.restore();
  }
  const concrete = (g, w, h, tone) => {
    g.fillStyle = tone; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w * 5; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(30,28,26,.07)"; const r = 1 + rnd() * 5; g.fillRect(rnd() * w, rnd() * h, r, r); }
    g.strokeStyle = "rgba(25,25,28,.16)"; g.lineCap = "round"; for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 6.3, l = 20 + rnd() * 110; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 9, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  };

  // ---------- pista ----------
  const slabTex = canvas(1024, 1024, (g, w, h) => {
    concrete(g, w, h, "#a9a69f"); g.strokeStyle = "rgba(40,40,42,.3)"; g.lineWidth = 3;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * w / 6, 0); g.lineTo(i * w / 6, h); g.moveTo(0, i * h / 6); g.lineTo(w, i * h / 6); g.stroke(); }
    tag(g, "RIZZI", 815, 620, 96, PAINT[2], -0.1);
  });
  const slabMat = std("#ffffff", { map: slabTex, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const slab = add(root, new THREE.BoxGeometry(95, 1, 90), [slabMat, slabMat, slabMat, slabMat, slabMat, slabMat], 0, -0.3, 0, false); slab.material = slabMat;
  const cem = std("#b4b1a9", { roughness: 0.75 }), steel = std("#c9ced3", { metalness: 0.75, roughness: 0.28 }), dark = std("#22242a");
  // Bowl: fondo, raccordo curvo, bordo e scarpata, tutto in un solido di rotazione stirato.
  const prof = [[0, 0.24], [BOWL.r - BOWL.t, 0.24]];
  for (let i = 1; i <= 9; i++) { const a = i / 9 * 1.45; prof.push([BOWL.r - BOWL.t + BOWL.t * Math.sin(a), 0.24 + (BOWL.t - 0.24) * (1 - Math.cos(a))]); }
  prof.push([BOWL.r, BOWL.t], [BOWL.r + 0.01, BOWL.t], [BOWL.deck, BOWL.t], [BOWL.deck + 0.01, BOWL.t], [BOWL.out, 0.05]);
  const bowlTex = canvas(1024, 256, (g, w, h) => { concrete(g, w, h, "#bdbab2"); });
  const bowlMat = std("#ffffff", { map: bowlTex, side: THREE.DoubleSide, roughness: 0.78 });
  add(root, new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), mobile ? 36 : 64).scale(BOWL.kx, 1, 1), bowlMat, BOWL.u, 0, BOWL.v, false);
  // L'ombra la proietta un anello nascosto dentro il bordo: la superficie inclinata da sola si riga.
  add(root, new THREE.CylinderGeometry(19, 19, 4.9, 32, 1, true).scale(BOWL.kx, 1, 1).translate(0, 2.5, 0), std("#888888", { side: THREE.DoubleSide }), BOWL.u, 0, BOWL.v);
  add(root, new THREE.TorusGeometry(BOWL.r, 0.2, 6, mobile ? 36 : 64).rotateX(Math.PI / 2).scale(BOWL.kx, 1, 1), steel, BOWL.u, BOWL.t + 0.08, BOWL.v);
  // Scritte sulla scarpata esterna: ritagli che ne seguono la curva.
  const patch = (a, half) => { const pos = [], uv = [], idx = [], N = 8; for (let i = 0; i <= N; i++) for (let j = 0; j <= 1; j++) { const b = a + half * (1 - 2 * i / N), r = j ? 21.7 : 26.2; pos.push(Math.cos(b) * r * BOWL.kx, BOWL.t * (BOWL.out - r) / 6 + 0.09, Math.sin(b) * r); uv.push(i / N, j); } for (let i = 0; i < N; i++) { const q = i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  TAGS.forEach((t, i) => { const m = add(root, patch(0.35 + i * Math.PI / 3, 0.27), std("#ffffff", { transparent: true, side: THREE.DoubleSide, depthWrite: false, map: canvas(384, 160, (g) => tag(g, t, 192, 122, 112, PAINT[i], (rnd() - 0.5) * 0.1)) }), BOWL.u, 0, BOWL.v, false); m.renderOrder = 1; });
  // Rampe curve ai due capi e gobba al centro: profili estrusi.
  const extrude = (pts, depth) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2); };
  const quarter = [[0, 0.05]]; for (let i = 1; i <= 8; i++) { const a = i / 8 * 1.4; quarter.push([4.8 * Math.sin(a), 4.8 * (1 - Math.cos(a))]); } quarter.push([4.8, 4.8], [7, 4.8], [7, 0]);
  const q1 = extrude(quarter, 27).translate(40, 0, 28.5), q2 = extrude(quarter, 27).rotateY(Math.PI).translate(-40, 0, 28.5);
  add(root, mergeGeometries([q1, q2, extrude([[-13, 0.05], [-6, 2.2], [6, 2.2], [13, 0.05]], 11).translate(0, 0, 22.5), new THREE.BoxGeometry(28, 1.4, 2.4).translate(0, 0.7, 42.5).toNonIndexed()].map((g) => (g.index ? g.toNonIndexed() : g))), cem);
  add(root, mergeGeometries([new THREE.CylinderGeometry(0.18, 0.18, 27, 6).rotateX(Math.PI / 2).translate(44.8, 4.85, 28.5), new THREE.CylinderGeometry(0.18, 0.18, 27, 6).rotateX(Math.PI / 2).translate(-44.8, 4.85, 28.5),
    boxes([[0, 1.32, 36, 18, 0.18, 0.18], [-8, 0.65, 36, 0.18, 1.3, 0.18], [8, 0.65, 36, 0.18, 1.3, 0.18], [0, 0.65, 36, 0.18, 1.3, 0.18], [0, 1.42, 41.3, 28, 0.14, 0.14], [0, 2.24, 17.05, 12, 0.12, 0.12], [0, 2.24, 27.95, 12, 0.12, 0.12],
      // binario "kink": scende, spiana, scende
      [26, 2.1, 9, 5.4, 0.18, 0.18, 0, -0.38], [30.4, 1.1, 9, 4, 0.18, 0.18], [34.6, 0.72, 9, 4.6, 0.18, 0.18, 0, -0.18], [24, 1.5, 9, 0.18, 3, 0.18], [30, 0.55, 9, 0.18, 1.1, 0.18], [36.6, 0.2, 9, 0.18, 0.5, 0.18]])]), steel);
  // Torri faro: palo, testa e chiazza di luce (nessuna luce vera: costerebbe a tutta la scena).
  const lampMat = std("#30343a", { emissive: "#fff0c8", emissiveIntensity: 0 }), POLES = [[-47, -44], [-47, 13], [47, 44]];
  add(root, mergeGeometries(POLES.map(([x, z]) => new THREE.CylinderGeometry(0.35, 0.5, 26, 7).translate(x, 13, z))), dark);
  add(root, boxes(POLES.map(([x, z]) => [x, 26, z, 3.4, 1.3, 1, Math.atan2(-x, -z)])), lampMat, 0, 0, 0, false);
  const glowTex = canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 63); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.5, "rgba(255,255,255,.36)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const addMat = (color, opacity, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, ...o });
  const pool = (to, x, y, z, r, color, o) => { const m = add(to, new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), addMat(color, o, { map: glowTex, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }), x, y, z, false); m.receiveShadow = false; m.renderOrder = 3; return m; };
  const floods = new THREE.Group(); root.add(floods); pool(floods, BOWL.u, 0.42, BOWL.v, 15, "#ffe9bd", 0.3); pool(floods, 0, 0.3, 34, 44, "#ffe9bd", 0.2); pool(floods, 24, 0.32, -6, 30, "#c9a0ff", 0.16);

  // ---------- palco ----------
  const st = new THREE.Group(); st.position.set(STAGE.u, 0, STAGE.v); party.add(st);
  add(st, boxes([[0, 0.8, 0, 26, 1.6, 8.4]]), std("#1b1c22"));
  const wall = std("#ffffff", { map: canvas(1024, 384, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, w, h); k.addColorStop(0, "#1c1440"); k.addColorStop(0.5, "#5a1a5e"); k.addColorStop(1, "#0f3a52"); g.fillStyle = k; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = PAINT[i % 6] + "55"; g.beginPath(); g.arc(rnd() * w, rnd() * h, 3 + rnd() * 26, 0, 6.3); g.fill(); }
    tag(g, "RIZZI JAM", w / 2, 215, 190, "#ffd23a", -0.05); tag(g, "HIP HOP · SKATE · UDINE", w / 2, 330, 58, "#36d1c4", -0.02);
  }), emissiveIntensity: 0.55 }); wall.emissiveMap = wall.map; wall.emissive.set("#ffffff");
  add(st, new THREE.PlaneGeometry(26, 9.75), wall, 0, 8, -4);
  add(st, boxes([[-13.3, 7.5, -4, 0.5, 15, 0.5], [13.3, 7.5, -4, 0.5, 15, 0.5], [0, 14.8, -4, 27, 0.5, 0.5], [0, 13.6, -4, 27, 0.25, 0.25], [0, 8, -4.3, 26.4, 10.2, 0.3], [0, 3.1, 0.6, 9, 3, 2.4], ...[-10.6, 10.6].flatMap((x) => [[x, 3.7, 1.4, 4, 4.2, 3], [x, 7.6, 1.4, 4, 3.4, 3]])]), std("#15161a", { roughness: 0.6 }));
  add(st, boxes([[0, 3.1, 1.85, 8.4, 2.2, 0.1]]), std("#ffd23a", { map: canvas(256, 64, (g) => { g.fillStyle = "#101014"; g.fillRect(0, 0, 256, 64); tag(g, "DJ FRICO", 128, 47, 40, "#ff4d6d", 0); }), emissive: "#554433" }), 0, 0, 0, false);
  const decks = [-2.6, 2.6].map((x) => { const d = add(st, new THREE.CylinderGeometry(1.05, 1.05, 0.12, 20), std("#0c0c0e", { roughness: 0.35 }), x, 4.72, 0.6, false); add(d, new THREE.BoxGeometry(0.5, 0.14, 0.5), std("#ff4d6d"), 0.2, 0, 0, false); return d; });
  const cones = [-10.6, 10.6].flatMap((x) => [[x, 4.4, 1.35], [x, 7.6, 1]].map(([a, b, r]) => add(st, new THREE.CylinderGeometry(r, r * 0.55, 0.4, 16).rotateX(Math.PI / 2), std("#3a3d45", { roughness: 0.4 }), a, b, 2.95, false)));
  // Barre luminose che seguono la musica.
  const NB = 14, bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 1, 0.3).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), NB), dummy = new THREE.Object3D(); bars.frustumCulled = false; st.add(bars);
  { const c = new THREE.Color(); for (let i = 0; i < NB; i++) bars.setColorAt(i, c.setHSL(0.92 - i * 0.045, 0.95, 0.56)); }
  const HUES = ["#ff3d7f", "#36d1c4", "#ffd23a", "#8f5bff"];
  const beams = HUES.slice(0, mobile ? 2 : 4).map((color, i, a) => { const p = new THREE.Group(); p.position.set(a.length === 2 ? i * 18 - 9 : i * 7 - 10.5, 14.4, -3.6); add(p, new THREE.ConeGeometry(4.6, 40, 18, 1, true).translate(0, -20, 0), addMat(color, 0.07, { side: THREE.DoubleSide }), 0, 0, 0, false).receiveShadow = false; st.add(p); return p; });
  const spots = beams.map((b, i) => pool(party, STAGE.u, 0.34 + i * 0.03, -10, 9, HUES[i], 0.4));
  // Lampadine tese fra palco e torre faro.
  { const pts = []; for (const [a, b] of [[[45, -42], [47, 14]], [[19, -42], [17, 14]], [[17, 14], [47, 14]]]) for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([a[0] + (b[0] - a[0]) * u, 13.5 - 9 * u * (1 - u), a[1] + (b[1] - a[1]) * u]); }
    const l = new THREE.InstancedMesh(new THREE.SphereGeometry(0.36, 6, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), pts.length), c = new THREE.Color(); pts.forEach((q, i) => { dummy.position.set(...q); dummy.scale.setScalar(1); dummy.updateMatrix(); l.setMatrixAt(i, dummy.matrix); l.setColorAt(i, c.set(["#ffd27a", ...PAINT][i % 5])); }); l.frustumCulled = false; party.add(l);
    add(party, boxes([[17, 6.8, 14, 0.4, 13.6, 0.4], [47, 6.8, 14, 0.4, 13.6, 0.4]]), dark); }
  const solidStage = block({ ...toWorld(STAGE.u, STAGE.v), ry: SKATE.ry, hw: STAGE.hw, hd: STAGE.hd }); solidStage(false);

  // ---------- persone ----------
  // hip: angoli della posa, applicati alle ossa in js/models3d.js. "rider" = si muove col mezzo, non cammina.
  const LOOKS = [[2, "#e6b794"], [4, "#8d5a3a"], [11, "#d4a07e"], [3, "#4a2e1d"], [2, "#6a4129"], [12, "#f1c9a5"], [1, "#b97f58"], [8, "#8d5a3a"]];
  function person(to, look, opts = {}) { const fig = createPersonFigure({ model: LOOKS[look % LOOKS.length][0], skinTone: LOOKS[look % LOOKS.length][1], hip: {}, rider: true, ...opts }); fig.scale.setScalar(K); to.add(fig); return fig; }
  const wheel = new THREE.CylinderGeometry(0.13, 0.13, 0.66, 8).rotateX(Math.PI / 2), wheels = mergeGeometries([wheel.clone().translate(-0.85, 0.13, 0), wheel.clone().translate(0.85, 0.13, 0)]), wheelMat = std("#f1ead8");
  const deckGeo = mergeGeometries([new THREE.BoxGeometry(1.9, 0.1, 0.72).translate(0, 0.33, 0), new THREE.BoxGeometry(0.5, 0.1, 0.68).rotateZ(0.35).translate(1.15, 0.41, 0), new THREE.BoxGeometry(0.5, 0.1, 0.68).rotateZ(-0.35).translate(-1.15, 0.41, 0)]);
  const skaters = [];
  function addSkater(i, line, day) {
    const rig = new THREE.Group(), body = new THREE.Group(), board = new THREE.Group(); root.add(rig); rig.add(body, board); body.position.y = 0.36;
    add(board, deckGeo, std(PAINT[i % 6])); add(board, wheels, wheelMat, 0, 0, 0, false);
    const side = i % 2 ? 1 : -1, fig = person(body, i); fig.rotation.y = side * Math.PI / 2;
    const s = { i, line, day, rig, body, board, fig, side, u: 0, v: 0, y: 0, vy: 0, air: false, rail: false, turn: 0, down: 0, flip: 0, yaw: 0, n: new THREE.Vector3(0, 1, 0), yaw0: 0, dir: { u: 1, v: 0 }, v0: line === "bowl" ? 17.2 + i * 0.3 : 19 + i * 0.4, crouch: 0.5, spin: 0 };
    if (line === "bowl") { s.u = BOWL.u - 8 + i * 5; s.v = BOWL.v + (i % 2 ? 6 : -6); aim(s); } else { s.v = line; s.u = (i % 3) * 22 - 22; s.dir = { u: i % 2 ? 1 : -1, v: 0 }; }
    s.yaw = Math.atan2(-s.dir.v, s.dir.u); skaters.push(s);
  }
  // Nella bowl ogni passata punta a un tratto diverso del bordo opposto.
  function aim(s) { const a = Math.atan2(s.v - BOWL.v, (s.u - BOWL.u) / BOWL.kx) + Math.PI + (Math.random() - 0.5) * 1.5, tu = BOWL.u + Math.cos(a) * 17 * BOWL.kx, tv = BOWL.v + Math.sin(a) * 17, d = Math.hypot(tu - s.u, tv - s.v) || 1; s.dir = { u: (tu - s.u) / d, v: (tv - s.v) / d }; }
  addSkater(0, "bowl", true); addSkater(1, 22.5, true); addSkater(2, 36, true); addSkater(3, "bowl", false); if (!mobile) { addSkater(4, 25.8, false); addSkater(5, 33, false); }
  const breakers = [0, 1, 2].slice(0, mobile ? 2 : 3).map((i) => { const rig = new THREE.Group(); party.add(rig); return { rig, fig: person(rig, i + 3), i }; });
  const dj = person(party, 6, { cap: true }), mc = person(party, 1); dj.position.set(STAGE.u, 1.5, STAGE.v - 1.4); dj.rotation.y = -Math.PI / 2; mc.position.set(STAGE.u + 6.6, 1.5, STAGE.v + 1.6); mc.rotation.y = -Math.PI / 2;
  // La posa annulla la quota della figura (vedi js/models3d.js): chi sta sul palco va alzato con "ground".
  for (const f of [dj, mc]) { f.position.y = 0; f.userData.ground = 1.6 / K; }
  const mic = new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(0.13, 0.1, 0.8, 7).translate(0, -0.2, 0).toNonIndexed(), new THREE.IcosahedronGeometry(0.26, 1).translate(0, 0.32, 0).deleteAttribute("uv")].map((g) => { g.deleteAttribute("uv"); return g; })), std("#26282e", { roughness: 0.4 }));
  let micOn = false;
  const audience = crowd.groups.find((c) => c.bar.id === "skatepark")?.people || [];

  const TAU = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function pose(h, o) { h.knees = o.knees || 0; h.wide = o.wide || 0; h.ur = o.ur || 0; h.lr = o.lr || 0; h.ul = o.ul || 0; h.ll = o.ll || 0; h.sr = o.sr || 0; h.sl = o.sl || 0; h.lean = o.lean || 0; h.twist = o.twist || 0; h.nod = o.nod || 0; h.look = o.look || 0; h.line = !!o.line; }
  // Quattro modi di stare a tempo; b = battute trascorse.
  function groove(h, kind, b, k = 1) {
    const p = 0.5 + 0.5 * Math.cos(TAU * b), half = Math.sin(Math.PI * b), slow = Math.sin(Math.PI * b / 4);
    if (kind === 0) pose(h, { knees: 0.16 + 0.3 * p * k, wide: 0.12, ur: 2.35 + 0.4 * p, lr: 0.3, ul: 0.25, ll: 0.7, lean: 0.05 + 0.08 * p, nod: 0.22 * p, twist: 0.12 * half });
    else if (kind === 1) pose(h, { knees: 0.22 + 0.32 * p * k, wide: 0.17, ur: 0.45 + 0.6 * half, lr: 1.35, ul: 0.45 - 0.6 * half, ll: 1.35, lean: 0.14 + 0.1 * p, nod: 0.18 * p, twist: 0.34 * half * k });
    else if (kind === 2) pose(h, { knees: 0.08 + 0.16 * p, wide: 0.1, ur: 0.55, lr: 1.75, ul: 0.45, ll: 1.65, nod: 0.3 * p, lean: 0.06 * p });
    else pose(h, { knees: 0.2 + 0.28 * p * k, wide: 0.2, ur: 1.1 + 0.5 * slow, lr: 0.9 + 0.5 * p, ul: 1.1 - 0.5 * slow, ll: 0.9 + 0.5 * p, sr: 0.5, sl: 0.5, lean: 0.08, twist: 0.25 * slow, nod: 0.15 * p });
  }
  const up = V(), fw = V(), rt = V(), want = V(), mtx = new THREE.Matrix4(), e1 = new THREE.Euler(), Y = new THREE.Vector3(0, 1, 0), quat = new THREE.Quaternion(), tilt = new THREE.Quaternion();
  const near = (d) => { const w = foot && G.onFoot ? foot : G.player; return Math.max(0, 1 - Math.hypot(w.x - SKATE.x, w.y - SKATE.y) / d); };
  const clack = (vol, f) => { const n = near(230); if (n > 0) T.audio?._noise?.(0.07, vol * n * n, "bandpass", f, 1.2); };
  function slam(s, push = 0) { if (s.down > 0) return; s.down = 3.4 + Math.random(); s.fig.userData.down = true; s.slide = push || 7; s.vy = 0; s.boardOff = 0; clack(0.12, 380); }
  function ride(s, dt) {
    const h0 = heightAt(s.u, s.v), hip = s.fig.userData.hip;
    if (s.down > 0) {
      s.down -= dt; s.slide *= Math.exp(-3 * dt);
      const nu = s.u + s.dir.u * s.slide * dt, nv = s.v + s.dir.v * s.slide * dt; if (heightAt(nu, nv) < h0 + 0.5) { s.u = nu; s.v = nv; }
      s.y = Math.max(heightAt(s.u, s.v), s.y - 22 * dt); s.boardOff = Math.min(4, s.boardOff + 6 * dt); s.board.position.set(s.boardOff, 0, s.boardOff * 0.3 * s.side); s.board.rotation.set(Math.PI, 0.6, 0); s.board.position.y = 0.5;
      if (s.down <= 0.9) s.fig.userData.down = false;
      if (s.down <= 0) { s.board.position.set(0, 0, 0); s.board.rotation.set(0, 0, 0); s.air = s.rail = false; s.flip = 0; s.turn = 0; }
    } else if (s.turn > 0) { s.turn -= dt; }
    else {
      const a = Math.abs(s.u), out = s.u * s.dir.u > 0, slopeAt = (heightAt(s.u + s.dir.u * 0.4, s.v + s.dir.v * 0.4) - heightAt(s.u - s.dir.u * 0.4, s.v - s.dir.v * 0.4)) / 0.8;
      const speed = Math.sqrt(Math.max(20, s.v0 * s.v0 - 58 * (s.air ? Math.min(h0, s.y) : h0))), k = s.air || s.rail ? 1 : 1 / Math.sqrt(1 + Math.min(9, slopeAt * slopeAt));
      const pu = s.u; s.u += s.dir.u * speed * k * dt; s.v += s.dir.v * speed * k * dt; s.speed = speed;
      const passes = (x) => (pu - x) * (s.u - x) <= 0;
      if (s.line === "bowl") {
        if (Math.hypot((s.u - BOWL.u) / BOWL.kx, s.v - BOWL.v) > BOWL.r - 0.75 - 0.5 * (s.i % 2) && (s.u - BOWL.u) * s.dir.u + (s.v - BOWL.v) * s.dir.v > 0) { s.turn = 0.34; s.yaw0 = s.yaw; aim(s); clack(0.05, 1500); }
      } else {
        if (a > 44.2 && out) { s.u = Math.sign(s.u) * 44.2; s.dir.u *= -1; s.turn = 0.36; s.yaw0 = s.yaw; clack(0.05, 1500); }
        else if (!s.air && !s.rail) {
          const rail = Math.abs(s.v - 36) < 0.5, edge = rail ? -11.6 : s.line < 30 ? 5 : 0;
          if (passes(s.dir.u * edge) && Math.random() < (rail ? 0.85 : 0.75)) { s.air = true; s.vy = rail ? 13.5 : 11.5 + Math.random() * 2.5; s.y = h0; s.trick = rail ? 0 : (Math.random() * 3) | 0; s.t = 0; s.slide90 = rail && Math.random() < 0.6; clack(0.1, 1100); }
        }
      }
      const h = heightAt(s.u, s.v), onRail = Math.abs(s.v - 36) < 0.5 && Math.abs(s.u) < 9;
      if (s.air) {
        s.t += dt; s.vy -= 44 * dt; s.y += s.vy * dt; if (s.trick) s.flip = Math.min(1, s.t / 0.42);
        if (s.vy < 0 && onRail && s.y <= 1.42) { s.air = false; s.rail = true; s.y = 1.42; clack(0.13, 2600); }
        else if (s.y <= h) { s.y = h; s.air = false; s.flip = 0; clack(0.13, 700); if (Math.random() < 0.1) slam(s); }
      } else if (s.rail) { s.y = 1.42; if (!onRail) { s.rail = false; s.air = true; s.trick = 0; s.vy = 3; s.t = 0; } }
      else s.y = h;
    }
    // Assetto: perpendicolare alla superficie quando la tavola è a terra.
    const goal = Math.atan2(-s.dir.v, s.dir.u);
    if (s.turn > 0) s.yaw = s.yaw0 + wrap(goal - s.yaw0 || Math.PI) * (1 - s.turn / 0.36); else s.yaw += wrap(goal - s.yaw) * Math.min(1, dt * 12);
    if (s.air || s.rail) want.set(0, 1, 0); else { const d = 0.35; want.set(heightAt(s.u - d, s.v) - heightAt(s.u + d, s.v), 2 * d, heightAt(s.u, s.v - d) - heightAt(s.u, s.v + d)).normalize(); if (want.y < 0.25) { want.y = 0.25; want.normalize(); } }
    if (s.down > 0) want.lerp(Y, 0.6).normalize();
    s.n.lerp(want, 1 - Math.exp(-dt * 16)).normalize();
    fw.set(Math.cos(s.yaw), 0, -Math.sin(s.yaw)); fw.addScaledVector(s.n, -fw.dot(s.n)).normalize(); rt.crossVectors(fw, s.n);
    s.rig.quaternion.setFromRotationMatrix(mtx.makeBasis(fw, s.n, rt)); s.rig.position.set(s.u, s.y + 0.2, s.v);
    const turned = s.rail && s.slide90 ? Math.PI / 2 : 0; s.spin += (turned - s.spin) * Math.min(1, dt * 12);
    if (!(s.down > 0)) { s.body.rotation.y = s.spin; s.board.rotation.set(s.trick === 2 ? -TAU * s.flip : TAU * s.flip, s.spin, 0); s.board.position.y = s.air ? 0.12 : 0; }
    s.body.position.y = s.air && s.trick && s.flip < 1 ? 0.36 + 0.55 * Math.sin(Math.PI * s.flip) : 0.36;
    s.crouch += ((s.air ? 0.95 : s.rail ? 0.75 : s.turn > 0 ? 0.8 : 0.42 + Math.min(0.3, heightAt(s.u, s.v) * 0.09)) - s.crouch) * Math.min(1, dt * 11);
    const w = Math.sin(performance.now() * 0.003 + s.i * 2) * 0.12;
    pose(hip, s.down > 0 ? {} : { line: true, knees: s.crouch, wide: 0.17, sr: 0.75 + (s.air ? 0.5 : 0) + w, sl: 0.75 + (s.air ? 0.5 : 0) - w, lr: 0.35, ll: 0.35, lean: 0.3 * s.crouch, look: s.side * 1.1 });
  }

  // Breaker: a turno passi in piedi, giro sulla schiena, giro sulla testa e posa ferma; gli altri aspettano a tempo.
  function breakdance(d, b, dt) {
    const n = breakers.length, slot = 24, turnOf = Math.floor(b / slot) % n, hip = d.fig.userData.hip, a0 = d.i / n * TAU + 0.6, t = (b % slot) / slot;
    const on = turnOf === d.i, ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const centre = on ? ease(t * 9) * (1 - ease((t - 0.92) * 13)) : 0, r = (CYPHER.r - 1.4) * (1 - centre);
    d.x = CYPHER.u + Math.cos(a0) * r; d.z = CYPHER.v + Math.sin(a0) * r; let y = 0.2, yaw = Math.PI - a0;
    let lie = 0, flip = 0;
    if (on) { lie = ease((t - 0.3) * 14) * (1 - ease((t - 0.55) * 14)); flip = ease((t - 0.58) * 14) * (1 - ease((t - 0.86) * 14)); }
    d.spin = (d.spin || 0) + dt * ((lie * 7.5 + (t > 0.58 && t < 0.78 ? 9 : 0) * flip) * (on ? 1 : 0)); if (!on) d.spin = 0;
    yaw += d.spin;
    if (flip > 0.02) { // sulla testa: gambe che si aprono e si raccolgono, mani a terra
      const w = Math.sin(b * Math.PI); pose(hip, { knees: 0.35 + 0.3 * w, wide: 0.5 + 0.2 * w, ur: 2.3 * flip, ul: 2.3 * flip, lr: 0.7, ll: 0.7, sr: 0.5, sl: 0.5 }); y += flip * 6.35; tilt.setFromAxisAngle(up.set(0, 0, 1), -Math.PI * flip);
    } else if (lie > 0.02) { pose(hip, { knees: 1.05 * lie, wide: 0.35 * lie, ur: 0.7 * lie, ul: 0.7 * lie, lr: 1.6 * lie, ll: 1.6 * lie, nod: 0.5 * lie }); y += lie * 0.95; tilt.setFromAxisAngle(up.set(0, 0, 1), Math.PI / 2 * lie); }
    else { groove(hip, on ? 1 : d.i % 2 ? 2 : 3, on ? b * 1 : b, on ? 1.5 : 1); tilt.identity(); if (on) { d.x += Math.cos(b * Math.PI / 2) * 1.6 * centre; d.z += Math.sin(b * Math.PI / 2) * 1.6 * centre; } }
    // Sdraiato sulla schiena il perno è a metà corpo.
    d.rig.quaternion.setFromAxisAngle(Y, yaw).multiply(tilt); up.set(0, -3.6 * lie, 0).applyQuaternion(d.rig.quaternion); d.rig.position.set(d.x + up.x, y, d.z + up.z);
  }

  // ---------- musica ----------
  let buffer = null, making = false, src = null, gain, cut, t0 = 0, ducked = false;
  function music(on, dt) {
    const A = T.audio, c = A?.ctx, mix = A?.mix; if (!c || !mix) return;
    const w = G.onFoot ? foot : G.player, d = Math.hypot(w.x - SKATE.x, w.y - SKATE.y), hear = on && d < 640;
    if (hear && !buffer && !making) { making = true; renderBeat().then((b) => { buffer = b; }).catch(() => { }); }
    if (hear && buffer && !src) {
      gain = c.createGain(); gain.gain.value = 0; cut = c.createBiquadFilter(); cut.type = "lowpass"; cut.frequency.value = 700;
      src = c.createBufferSource(); src.buffer = buffer; src.loop = true; src.connect(cut).connect(gain).connect(mix.buses.music); t0 = c.currentTime + 0.05; src.start(t0);
    }
    if (!src) return;
    const live = hear && G.state === "playing" && !foot?.inside, k = 1 / (1 + (d / 85) ** 2) * Math.max(0, 1 - d / 640);
    mix.set(gain.gain, live ? 1.15 * k * (G.onFoot ? 1 : 0.72) : 0, 0.12); mix.set(cut.frequency, G.onFoot ? 900 + 13000 * Math.max(0, 1 - d / 260) : 420 + 2200 * k, 0.15);
    // In auto vicino alla festa la radio si abbassa: due musiche insieme sarebbero solo rumore.
    const low = live && d < 210; if (low !== ducked && !mix.utterance) { ducked = low; mix.set(mix.duck.gain, low ? 0.16 : 1, 0.4); } else if (low && mix.utterance) ducked = false;
    if (!hear && (gone += dt) > 2) { src.stop(); src.disconnect(); gain.disconnect(); src = null; gone = 0; } else if (hear) gone = 0;
  }
  let gone = 0, checkT = 0, lively = false, close = false, clock = 0, shout = 6, greeted = null;
  const LINES = ["Rizzi, su le mani!", "Fate un cerchio, spazio ai breaker!", "Questa è per chi arriva dal centro in taxi!", "Un applauso agli skater nella bowl!", "Udine, fatevi sentire!"];
  const isNight = () => { const h = window.GttArcade.cityEnabled() ? window.taxi3d?.hour : null; return h == null ? !!G.nightTint : h < 6 || h >= 18; };
  function update(dt) {
    if ((checkT -= dt) <= 0) {
      checkT = 0.4; const d = Math.hypot(G.camera.x - SKATE.x, G.camera.y - SKATE.y), n = isNight();
      root.visible = d < 900; close = d < 460; if (n !== lively) { lively = n; solidStage(n); }
      party.visible = floods.visible = n; lampMat.emissiveIntensity = n ? 3 : 0;
      for (const s of skaters) s.rig.visible = close && (n || s.day);
    }
    const step = G.state === "paused" ? 0 : Math.min(dt, 0.05);
    music(lively && G.state !== "menu", dt); if (!root.visible || !step) return;
    clock += step; const c = T.audio?.ctx, b = (src && c?.state === "running" ? Math.max(0, c.currentTime - t0) : clock) / BEAT;
    if (close) for (const s of skaters) if (s.rig.visible) { ride(s, step); hitByCar(s); }
    if (!lively || !close) { for (const f of [dj, mc, ...breakers.map((d) => d.fig)]) f.visible = false; return; }
    dj.visible = mc.visible = true;
    const p = Math.exp(-4 * (b % 1)), p2 = 0.5 + 0.5 * Math.cos(TAU * b);
    for (const d of breakers) { d.fig.visible = true; breakdance(d, b, step); }
    pose(dj.userData.hip, { knees: 0.1 + 0.14 * p2, wide: 0.12, ur: 0.75 + 0.1 * Math.sin(b * TAU * 2) * (b % 16 > 11 ? 1 : 0.2), lr: 0.75, ul: b % 32 > 24 ? 2.3 : 0.7, ll: b % 32 > 24 ? 0.4 : 0.8, lean: 0.12, nod: 0.3 * p2 });
    groove(mc.userData.hip, 1, b, 0.8); Object.assign(mc.userData.hip, { ur: 0.95, lr: 1.75, ul: 1.6 + 0.6 * Math.sin(b * Math.PI / 2), ll: 0.5, twist: 0.35 * Math.sin(b * Math.PI / 8) });
    if (!micOn) { const w = mc.getObjectByName("WristR"); if (w) { micOn = true; w.getWorldScale(up); mic.scale.setScalar(0.9 / up.x); mic.position.set(0, 0.1 * 1, 0); w.add(mic); } }
    audience.forEach((e, i) => { const h = e.fig.userData.hip; if (h && e.state === "stand") groove(h, (i * 7) % 4, b + (i % 5) * 0.02); });
    for (const m of cones) m.scale.setScalar(1 + 0.12 * p); for (const m of decks) m.rotation.y -= step * 3.5; wall.emissiveIntensity = 0.16 + 0.16 * p;
    for (let i = 0; i < NB; i++) { const k = 0.35 + 2.2 * p * (1 - i / NB) + 1.4 * Math.abs(Math.sin(b * Math.PI * (1 + (i % 4) * 0.5) + i * 1.7)); dummy.position.set((i - (NB - 1) / 2) * 1.75, 13.75, -3.55); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, k * 0.9, 1); dummy.updateMatrix(); bars.setMatrixAt(i, dummy.matrix); } bars.instanceMatrix.needsUpdate = true;
    beams.forEach((m, i) => {
      const rx = -0.95 + 0.28 * Math.sin(b * 0.39 + i * 1.7), rz = 0.3 * Math.sin(b * 0.52 + i * 2.1); m.rotation.set(rx, 0, rz); m.children[0].material.opacity = 0.05 + 0.07 * p;
      // Chiazza dove il fascio tocca terra.
      up.set(0, -1, 0).applyEuler(e1.set(rx, 0, rz)); const t = 14.2 / -up.y; spots[i].position.set(STAGE.u + m.position.x + up.x * t, 0.34 + i * 0.03, STAGE.v - 3.6 + up.z * t); spots[i].material.opacity = 0.25 + 0.4 * p;
    });
    if (G.state === "playing" && G.onFoot && !foot.inside && foot && Math.hypot(foot.x - SKATE.x, foot.y - SKATE.y) < 110) {
      if (greeted !== G.run) { greeted = G.run; T.toast?.("Rizzi Jam · festa hip hop allo skate park", "info", 4200); }
      if ((shout -= step) <= 0) { shout = 26 + Math.random() * 16; T.audio.say?.(pick(LINES)); }
    }
  }
  function hitByCar(s) {
    const p = G.player; if (G.state !== "playing" || G.onFoot || s.down > 0) return; const w = toWorld(s.u, s.v);
    if (Math.hypot(w.x - p.x, w.y - p.y) < 7 && Math.abs(p.speed || 0) > 12) { slam(s, Math.min(30, Math.abs(p.speed) * 0.5)); if (p.speed > 25) T.crowdHit?.("hit"); }
  }
  // Le rampe fermano le auto; a piedi invece ci si sale.
  const RECTS = [[43.5, 28.5, 3.5, 13.5], [-43.5, 28.5, 3.5, 13.5], [0, 22.5, 12, 5.5], [0, 42.5, 14, 1.2], [0, 36, 9, 0.3], [30, 9, 7, 0.3], ...POLES.map(([x, z]) => [x, z, 0.6, 0.6])];
  function solid(x, y, r) {
    if (Math.abs(x - SKATE.x) > 80 || Math.abs(y - SKATE.y) > 80 || (G.player.lift || 0) > 6) return null;
    const { u, v } = toLocal(x, y); let best = null; const take = (nu, nv, push) => { if (push > 0 && (!best || push > best.push)) best = { nx: nu * C + nv * S, ny: -nu * S + nv * C, push }; };
    const du = (u - BOWL.u) / BOWL.kx, dv = v - BOWL.v, e = Math.hypot(du, dv) || 1; if (e < BOWL.out + r) { const l = Math.hypot(du / BOWL.kx, dv) || 1; take(du / BOWL.kx / l, dv / l, BOWL.out - 1 + r - e); }
    for (const [cu, cv, hw, hd] of RECTS) { const a = u - cu, b = v - cv, pu = hw + r - Math.abs(a), pv = hd + r - Math.abs(b); if (pu > 0 && pv > 0) { if (pu < pv) take(Math.sign(a) || 1, 0, pu); else take(0, Math.sign(b) || 1, pv); } }
    return best;
  }
  const lift = (x, y) => { if (Math.abs(x - SKATE.x) > 70 || Math.abs(y - SKATE.y) > 70) return 0; const p = toLocal(x, y); return heightAt(p.u, p.v); };
  const each = (x, y, r, act) => { let hit = false; for (const s of skaters) if (s.rig.visible && !(s.down > 0)) { const w = toWorld(s.u, s.v); if (Math.hypot(w.x - x, w.y - y) < r) { act(s); hit = true; } } return hit; };
  return { root, update, solid, lift, skaters, breakers, heightAt, toWorld, blast: (x, y, r) => each(x, y, r, (s) => slam(s, 22)), punch: (x, y, a) => each(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 8, (s) => slam(s, 5)), get music() { return { ready: !!buffer, on: !!src, level: gain?.gain.value }; } };
}
