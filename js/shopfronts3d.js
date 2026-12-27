// ============================================================
// LOCALI REALI DI UDINE: ognuno è costruito su misura (stile + colori, tende,
// insegne, tavolini, dettagli) e si appoggia alla facciata più vicina della sua via.
// Si aggiungono SOLO locali richiesti dal proprietario del gioco (js/venues.js):
// niente nomi inventati. Gli stili disponibili: bar, tabacchi, ristorante, kebab, centrosociale.
// ============================================================
import { pieceMat, cluster, tableSet, storefront } from "./pezzi3d.js?v=3";
import { BRASIL, brasilFront } from "./brasil3d.js?v=4";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";

export function initShopfronts({ THREE, scene, M, G, camera, avoid }) {
  const CENTER = { x: 8990, y: 7229 };
  const SHOW_R = 700, BUILD_R = 800;
  // Locali reali. street = nome della via nella mappa; num = civico (se noto), per scegliere il punto.
  const VENUES = (window.TaxiVenues || []).map(v => ({ ...v }));   // vedi js/venues.js


  // ---------- utilità ----------
  const rngOf = (n) => { let a = (n >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const matCache = new Map();
  const std = (color, extra) => {
    const key = color + (extra ? JSON.stringify(extra) : "");
    let m = matCache.get(key);
    if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...extra }); matCache.set(key, m); }
    return m;
  };
  const glassMats = [];
  const glass = (tint = "#3a4f58") => { const m = std(tint, { metalness: 0.3, roughness: 0.15, emissive: "#ffcf7a", emissiveIntensity: 0.05 }); if (!glassMats.includes(m)) glassMats.push(m); return m; };
  const boxGeo = new THREE.BoxGeometry(1, 1, 1), cylGeo = new THREE.CylinderGeometry(1, 1, 1, 12), coneGeo = new THREE.CylinderGeometry(0.12, 1, 1, 14), sphGeo = new THREE.SphereGeometry(1, 12, 10), planeGeo = new THREE.PlaneGeometry(1, 1);
  const put = (p, geo, m, x, y, z, sx, sy, sz, keep) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); if (keep) o.userData.keep = true; p.add(o); return o; };
  const B = (p, m, x, y, z, w, h, d) => put(p, boxGeo, m, x, y, z, w, h, d);
  const C = (p, m, x, y, z, r, h) => put(p, cylGeo, m, x, y, z, r, h, r);
  const S = (p, m, x, y, z, r) => put(p, sphGeo, m, x, y, z, r, r, r);
  const texCache = new Map();
  const canvasTex = (key, w, h, draw) => {
    let t = texCache.get(key);
    if (!t) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); }
    return t;
  };
  const flatMat = (map, extra) => new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, ...extra });
  const planeMats = new Map();
  const plane = (p, key, map, w, h, x, y, z, ry = 0) => {
    let m = planeMats.get(key); if (!m) { m = flatMat(map); planeMats.set(key, m); }
    const o = put(p, planeGeo, m, x, y, z, w, h, 1); o.rotation.y = ry; o.castShadow = false; return o;
  };
  // Insegna con testo (font, colori e cornice cambiano da un locale all'altro).
  function sign(p, text, w, h, x, y, z, o = {}) {
    const key = ["s", text, o.bg, o.fg, o.font, o.border, o.sub, o.round].join("|");
    const map = canvasTex(key, 512, Math.round(512 * h / w), (c, cw, ch) => {
      if (o.bg) { c.fillStyle = o.bg; if (o.round) { c.beginPath(); c.roundRect(0, 0, cw, ch, ch * 0.22); c.fill(); } else c.fillRect(0, 0, cw, ch); }
      if (o.border) { c.strokeStyle = o.border; c.lineWidth = ch * 0.06; if (o.round) { c.beginPath(); c.roundRect(ch * 0.04, ch * 0.04, cw - ch * 0.08, ch * 0.92, ch * 0.2); c.stroke(); } else c.strokeRect(ch * 0.05, ch * 0.05, cw - ch * 0.1, ch * 0.9); }
      c.fillStyle = o.fg || "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
      let fs = ch * (o.sub ? 0.5 : 0.62); const font = o.font || "Arial Black, Arial";
      do { c.font = `bold ${fs}px ${font}`; fs -= 2; } while (c.measureText(text).width > cw * 0.92 && fs > 10);
      c.fillText(text, cw / 2, ch * (o.sub ? 0.38 : 0.52));
      if (o.sub) { c.font = `${ch * 0.2}px ${font}`; c.fillStyle = o.subFg || o.fg || "#fff"; c.fillText(o.sub, cw / 2, ch * 0.78); }
    });
    return plane(p, key, map, w, h, x, y, z, o.ry || 0);
  }
  const K = (p, ...list) => { const m = cluster(list); p.add(m); return m; };
  const front = (g, W, o) => { const f = storefront(W, { glass: glass(), back: std("#1c1a18"), ...o }); for (const m of f.meshes) g.add(m); return f; };
  // Lavagna a cavalletto con la scritta sul lato della strada.
  function board(p, text, x, z, ry = 0.2) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.userData.keep = true; p.add(g); g.add(cluster([["lavagna", "#ffffff", 0, 0, 0]]));
    const s = sign(g, text, 2.2, 2.4, 0, 3.0, 0.5, { fg: "#f6f0e2", font: "Comic Sans MS, Arial" }); s.rotation.x = -0.17; return g;
  }
  const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];

  // ---------- STILI ----------
  // Tavolini in fila sul marciapiede: solo se ci stanno senza finire sulla strada.
  function rowOfTables(g, n, step, skip, umbrella, R) {
    const z = Math.min(9.6, g.userData.room - 2.6), out = [];
    if (z < 5.6) return out;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * step; if (!skip(x)) out.push(...tableSet(x, z, z > 8 ? 2 + (i % 2) : 2, z > 8 ? R() * 3 : 0, z > 8 ? umbrella : null)); }
    return out;
  }
  // [infissi, insegna, scritta, tenda, ombrelloni]: un vestito diverso per ogni locale.
  const BARS_LOOK = [["#1f3a2c", "#173b2c", "#f6e7b8", null, null], ["#5a2a22", "#efe6d2", "#5a2a22", "#a82c30", "#efe8d8"], ["#6a3a1e", "#2a1c14", "#e9c46a", "#2f7a52", null], ["#e8e0cf", "#7a1f2b", "#ffffff", "#7a1f2b", "#7a1f2b"], ["#223a56", "#f1ead8", "#223a56", "#d99a2b", "#efe8d8"], ["#d9a021", "#1f7a48", "#ffe27a", "#1f7a48", "#d9a021"], ["#2f4f3a", "#24523a", "#ffffff", "#3f8f5b", "#efe8d8"]];
  const REST_LOOK = [["#2b3a55", "#1c2740", "#e9c46a", "#1d3557"], ["#5a3a22", "#2a1c14", "#f0d9a0", "#7a1f2b"], ["#2f4a3a", "#1f3328", "#f6f0e2", "#2f5a3c"], ["#6a2a2a", "#3a1a18", "#f0d9a0", "#8a5a1a"]];
  const seen = { bar: 0, ristorante: 0 };
  function buildBar(g, W, R, name) {
    const [paint, fascia, text, awning, um] = BARS_LOOK[seen.bar++ % BARS_LOOK.length], accent = awning || paint, i = seen.bar;
    const f = front(g, W, { paint, fascia, awning, door: [0, 2, 1][i % 3] });
    sign(g, i % 2 ? name : name.toUpperCase(), W * 0.9, 2.1, 0, 12.05, 1.0, { fg: text, font: ["Georgia", "Arial Black", "Trebuchet MS", "Impact"][i % 4] });
    // bandiera "BAR" a muro
    const fx = (R() < 0.5 ? -1 : 1) * (W / 2 - 0.6);
    for (const s of [-1, 1]) sign(g, "BAR", 2.2, 3, fx + s * 0.06, 8.6, 2.9, { bg: accent, fg: "#fff", round: true }).rotation.y = s * Math.PI / 2;
    B(g, std("#2a2420"), fx, 10.2, 1.9, 0.2, 0.2, 3.4);
    board(g, pick(R, ["SPRITZ 3,50", "APERITIVO", "Caffè 1,20", "TRAMEZZINI", "Menù del giorno"]), f.doorAt + (f.doorAt > 0 ? -4.4 : 4.4), 4.6);
    const list = rowOfTables(g, W > 20 ? 3 : 2, 9.6, () => false, um, R);
    list.push(["olivo", "#ffffff", f.doorAt - 3.4, 0, 2.3, R() * 6], ["olivo", "#ffffff", f.doorAt + 3.4, 0, 2.3, R() * 6]);
    K(g, ...list);
  }

  function buildTabacchi(g, W, R, name) {
    const navy = R() < 0.5, paint = navy ? "#14213d" : "#26262a";
    const f = front(g, W, { paint, door: 9, awning: null }), cols = ["#f0b323", "#e8532b", "#2f8f5b", "#d6336c", "#4aa3df", "#f6f0e2", "#c4262e"];
    // locandine nella vetrina (gratta e vinci, lotto, giornali)
    for (const bx of f.bays) for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) if (R() < 0.85) B(g, std(pick(R, cols)), bx + (i - 1) * f.bw * 0.27, 4.2 + r * 2.4, 0.6, f.bw * 0.2, 1.9, 0.06);
    sign(g, "LOTTO", 3.6, 1.3, f.bays[0], 9.0, 0.95, { bg: "#f0b323", fg: "#c4262e", round: true });
    sign(g, name.toUpperCase(), W * 0.92, 2.2, 0, 12.05, 1.0, { fg: "#ffffff", font: "Arial Black" });
    // la grande T a bandiera
    const tx = -W / 2 + 0.6; B(g, std("#555"), tx, 10.0, 1.9, 0.25, 0.25, 3.4);
    for (const s of [-1, 1]) sign(g, "T", 2.6, 3.6, tx + s * 0.1, 8.0, 3.0, { bg: navy ? "#0d3b8c" : "#0a2a6a", fg: "#fff", round: true, border: "#fff", font: "Arial Black" }).rotation.y = s * Math.PI / 2;
    K(g, ["distributore", "#ffffff", W * 0.5 + 2.2, 0, 0.4], ["giornali", "#ffffff", f.bays[0], 0, 2.4], ["cestino", "#ffffff", -W * 0.5 - 1.6, 0, 1.6]);
    sign(g, "H24", 1.4, 0.7, W * 0.5 + 3.2, 6.8, 2.12, { bg: "#c4262e", fg: "#fff" });
  }

  function buildRistorante(g, W, R, name) {
    const [paint, fascia, text, aw] = REST_LOOK[seen.ristorante++ % REST_LOOK.length];
    const f = front(g, W, { style: "osteria", paint, fascia, awning: aw, awningWidth: 0.96, lanterns: true });
    sign(g, name, W * 0.9, 2.3, 0, 12.05, 1.0, { fg: text, font: pick(R, ["Georgia", "Palatino Linotype, Georgia"]) });
    sign(g, "MENÙ", 1.7, 2.6, f.doorAt + 2.75, 5.2, 1.15, { bg: "#2a2420", fg: "#f6f0e2", font: "Georgia", border: "#c9a14a" });
    const list = rowOfTables(g, Math.max(2, Math.round(W / 12)), 10.5, x => Math.abs(x - f.doorAt) < 3, null, R);
    list.push(["bosso", "#ffffff", f.doorAt - 3.5, 0, 2.4], ["bosso", "#ffffff", f.doorAt + 3.5, 0, 2.4], ["botte", "#ffffff", W / 2 - 1.8, 0, 3.0]);
    for (const x of f.bays) if (Math.abs(x - f.doorAt) > 6) list.push(["fioriera_lunga", paint, x, 0, 2.0, 0, [f.bw / 7, 0.8, 0.8]]);
    K(g, ...list);
  }

  const kebabSpits = [];
  function buildKebab(g, W, R, name) {
    const [fa, ft, fb] = pick(R, [["#e0ad1c", "#a8201f", "#a8201f"], ["#a8201f", "#ffffff", "#e0ad1c"], ["#1f6a38", "#ffffff", "#e0ad1c"], ["#1a1a1a", "#ff9f1c", "#d97a18"], ["#1a568c", "#ffffff", "#e0ad1c"]]);
    const f = front(g, W, { paint: "#e6e1d4", fascia: fa, door: 9, awning: fb, awningWidth: 0.8 }), bx = f.bays[0];
    // banco d'acciaio con lo spiedo che gira davanti alla piastra
    B(g, std("#b9bfc2", { metalness: 0.7, roughness: 0.35 }), bx, 1.35, 2.3, 4.6, 2.7, 3.2);
    K(g, ["grill", "#ffffff", bx, 2.7, 1.7, 0, 0.72]);
    const spit = cluster([["spiedo", "#ffffff", 0, 0, 0, 0, 0.72]]); spit.position.set(bx, 2.75, 2.7); spit.userData.keep = true; g.add(spit); kebabSpits.push(spit);
    // pannelli con foto stilizzate
    const dishes = canvasTex("kebabmenu" + fa, 256, 128, (c, w, h) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) { const x = 14 + i * 82; c.fillStyle = "#d9b26a"; c.beginPath(); c.ellipse(x + 34, 74, 34, 24, 0, 0, 7); c.fill(); c.fillStyle = "#7ab648"; c.fillRect(x + 8, 54, 52, 9); c.fillStyle = "#c83a2a"; c.fillRect(x + 12, 62, 44, 7); c.fillStyle = "#8a4a22"; c.fillRect(x + 10, 69, 48, 9); c.fillStyle = "#e9c98a"; c.beginPath(); c.ellipse(x + 34, 90, 32, 12, 0, 0, 7); c.fill(); }
      c.fillStyle = fb; c.fillRect(0, 0, w, 20); c.fillStyle = "#fff"; c.font = "bold 16px Arial"; c.textAlign = "center"; c.fillText("MENÙ  €4  €5  €6", w / 2, 15);
    });
    if (f.bays[1] !== undefined) plane(g, "dish" + fa, dishes, f.bw * 0.86, f.bw * 0.43, f.bays[1], 5.6, 0.62);
    sign(g, name.toUpperCase(), W * 0.9, 2.3, 0, 12.05, 1.0, { fg: ft, font: pick(R, ["Impact", "Arial Black"]) });
    sign(g, "APERTO", 3.6, 1.1, f.doorAt, 8.9, 0.95, { bg: "#14101a", fg: pick(R, ["#ff3355", "#35e0ff", "#7dff6a"]), round: true, border: "#ffffff" });
    const x = f.bays[f.bays.length - 1] - 1;
    const z = Math.min(7.4, g.userData.room - 2);
    if (z > 4.6) K(g, ["tavolo_alto", "#ffffff", x, 0, z], ["sgabello", fb, x - 2.4, 0, z], ["sgabello", fb, x + 2.4, 0, z], ["tavolo_alto", "#ffffff", x - 9, 0, z], ["sgabello", fb, x - 11.3, 0, z], ["sgabello", fb, x - 6.7, 0, z]);
    K(g, ["cestino", "#ffffff", W / 2 + 1.4, 0, 2]);
  }

  // ---- disegni su canvas: stella rossa, falce e martello ----
  function drawStar(c, cx, cy, R, col) {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.382 : R; c[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    c.closePath(); c.fill();
  }
  function drawHammerSickle(c, cx, cy, S, col) {
    c.save(); c.translate(cx, cy); c.scale(S / 100, S / 100); c.fillStyle = col; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round";
    c.save(); c.rotate(-0.75); c.fillRect(-5, -58, 10, 120); c.fillRect(-27, -68, 54, 24); c.restore();   // martello
    c.lineWidth = 13; c.beginPath(); c.arc(6, 0, 52, Math.PI * 0.78, Math.PI * 1.75, false); c.stroke();    // falce
    c.lineWidth = 7; c.beginPath(); c.arc(6, 0, 52, Math.PI * 1.7, Math.PI * 2.22, false); c.stroke();
    c.lineWidth = 11; c.beginPath(); c.moveTo(-34, 33); c.lineTo(-54, 66); c.stroke();
    c.restore();
  }
  function buildCasaupa(g, W, R, name) {
    const red = "#c4161c", dark = "#16171a", cream = "#f1e8cf";
    // facciata dipinta: murale rosso e nero con stelle, falce e martello e scritte
    const mural = canvasTex("casaupa-mural", 1024, 512, (c, w, h) => {
      c.fillStyle = "#26272b"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(${40 + (i * 7) % 40},${40 + (i * 11) % 40},${44 + (i * 5) % 40},0.35)`; c.fillRect((i * 97) % w, (i * 53) % h, 40 + (i * 13) % 90, 3 + (i * 7) % 10); }
      // fascia rossa centrale
      c.fillStyle = red; c.fillRect(w * 0.06, h * 0.12, w * 0.5, h * 0.62);
      c.strokeStyle = cream; c.lineWidth = 8; c.strokeRect(w * 0.06 + 10, h * 0.12 + 10, w * 0.5 - 20, h * 0.62 - 20);
      drawHammerSickle(c, w * 0.31, h * 0.4, 210, "#f6d34a");
      drawStar(c, w * 0.31, h * 0.2, 36, "#f6d34a");
      // scritta a stencil
      c.fillStyle = cream; c.textAlign = "center"; c.font = "bold 66px Impact, Arial Black"; c.fillText("CASAUPA", w * 0.31, h * 0.66);
      // pannelli laterali colorati, sagome a spray
      const tags = ["#f6d34a", "#e8532b", "#2f8f5b", "#f1e8cf", "#4aa3df"];
      for (let i = 0; i < 9; i++) { c.fillStyle = tags[i % tags.length]; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(w * (0.62 + (i % 3) * 0.12), h * (0.2 + Math.floor(i / 3) * 0.22), 34 + (i * 9) % 26, 20 + (i * 5) % 16, (i * 0.7) % 3, 0, 7); c.fill(); }
      c.globalAlpha = 1; drawStar(c, w * 0.74, h * 0.5, 50, red); drawStar(c, w * 0.9, h * 0.22, 26, red); drawStar(c, w * 0.9, h * 0.8, 30, cream);
      c.strokeStyle = red; c.lineWidth = 10; c.beginPath(); c.moveTo(0, h * 0.9); for (let x = 0; x <= w; x += 20) c.lineTo(x, h * 0.9 + Math.sin(x / 40) * 8); c.stroke();
    });
    // base dell'edificio: zoccolo, porta con serranda dipinta
    B(g, std("#2a2a2c"), 0, 0.6, 0.4, W, 1.2, 0.9);
    B(g, std("#3a3d42"), 0, 8.0, 0.2, W - 0.4, 15.4, 0.4);
    const mw = W - 0.6, mh = mw * 0.5; plane(g, "casaupa-mural", mural, mw, Math.min(mh, 14.4), 0, 8.4, 0.48);
    // serranda e porta
    B(g, std("#6a6d72", { metalness: 0.5, roughness: 0.5 }), -W * 0.3, 4.2, 0.7, 7.5, 8.4, 0.3);
    for (let i = 0; i < 7; i++) B(g, std("#575a5f"), -W * 0.3, 1.2 + i * 1.15, 0.9, 7.5, 0.12, 0.1);
    B(g, std(red), W * 0.28, 4.3, 0.7, 4.4, 8.6, 0.4); drawDoorStar();
    function drawDoorStar() { const m = canvasTex("casaupa-door", 128, 256, (c, w, h) => { c.fillStyle = red; c.fillRect(0, 0, w, h); drawStar(c, w / 2, h * 0.38, 40, "#f6d34a"); c.fillStyle = "#16171a"; c.fillRect(w * 0.1, h * 0.76, w * 0.8, 6); }); plane(g, "casaupa-door", m, 4.2, 8.4, W * 0.28, 4.3, 0.95); }
    // striscione in alto con stella
    const ban = canvasTex("casaupa-banner", 512, 96, (c, w, h) => { c.fillStyle = red; c.fillRect(0, 0, w, h); c.fillStyle = cream; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 58px Impact, Arial Black"; c.fillText("CASAUPA", w * 0.5, h * 0.54); drawStar(c, w * 0.1, h * 0.5, 30, "#f6d34a"); drawStar(c, w * 0.9, h * 0.5, 30, "#f6d34a"); });
    plane(g, "casaupa-banner", ban, W * 0.8, W * 0.8 * 96 / 512, 0, 17.2, 0.6);
    // bandiere rosse a sbalzo
    const flag = canvasTex("casaupa-flag", 128, 192, (c, w, h) => { c.fillStyle = red; c.fillRect(0, 0, w, h); drawHammerSickle(c, w * 0.5, h * 0.5, 78, "#f6d34a"); drawStar(c, w * 0.5, h * 0.17, 20, "#f6d34a"); });
    const nF = W > 26 ? 3 : 2;
    for (let i = 0; i < nF; i++) {
      const fx = -W / 2 + 3 + i * ((W - 6) / (nF - 1)), fy = 14.5;
      const pole = C(g, std("#2a2a2c"), fx, fy, 2.2, 0.12, 4.2); pole.rotation.x = Math.PI / 2 - 0.45; pole.position.set(fx, fy - 0.9, 1.6);
      const f1 = plane(g, "casaupa-flag", flag, 2.6, 3.9, fx + 1.4, fy - 2.6, 3.2, 0); f1.rotation.y = 0;
      const f2 = plane(g, "casaupa-flag", flag, 2.6, 3.9, fx + 1.4, fy - 2.6, 3.19, Math.PI);
    }
    // panchine, bici, pallet, piante: l'esterno vissuto
    K(g, ["panchina", "#ffffff", -W * 0.05, 0, 5.2], ["rastrelliera", "#ffffff", W * 0.36, 0, 6.6], ["bancale", "#ffffff", -W * 0.42, 0, 5.2, 0.1], ["bancale", "#ffffff", -W * 0.42, 1.85, 5.2, -0.15, 0.9], ["olivo", "#ffffff", W * 0.1, 0, 3], ["botte", "#ffffff", -W * 0.24, 0, 5]);
  }

  const BUILDERS = { centrosociale: buildCasaupa, bar: buildBar, tabacchi: buildTabacchi, ristorante: buildRistorante, kebab: buildKebab };

  // ---------- fusione in pochi oggetti ----------
  function bake(g) {
    const groups = new Map(), keep = [];
    g.updateMatrixWorld(true);
    for (const c of [...g.children]) {
      if (c.userData.keep || !c.isMesh) { keep.push(c); continue; }
      c.updateMatrix();
      const geo = c.geometry.index && c.material !== pieceMat ? c.geometry.toNonIndexed() : c.geometry.clone(); geo.applyMatrix4(c.matrix);
      const k = c.material.uuid; if (!groups.has(k)) groups.set(k, { m: c.material, geos: [], shadow: c.castShadow });
      groups.get(k).geos.push(geo);
      g.remove(c);
    }
    for (const { m, geos, shadow } of groups.values()) {
      const merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
      const mesh = new THREE.Mesh(merged, m); mesh.castShadow = shadow; mesh.receiveShadow = true; g.add(mesh);
      if (geos.length > 1) geos.forEach(x => x.dispose());
    }
    g.userData.built = true;
  }

  // ---------- facciata più vicina (stessa logica dei luoghi della storia) ----------
  function facade(AT, name) {
    let best = null;
    for (const b of M.buildings) {
      if (Math.abs(b.cx - AT.x) > 260 || Math.abs(b.cy - AT.y) > 260) continue;
      const f = b.flat, n = f.length;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
        const r = M.segDist2(AT.x, AT.y, f[j], f[j + 1], f[i], f[i + 1]);
        if (!best || r.d2 < best.d2) best = { d2: r.d2, qx: r.qx, qy: r.qy, ax: f[j], ay: f[j + 1], bx: f[i], by: f[i + 1], flat: f };
      }
    }
    if (!best) return null;
    const len = Math.hypot(best.bx - best.ax, best.by - best.ay) || 1;
    let nx = -(best.by - best.ay) / len, ny = (best.bx - best.ax) / len;
    if (M.pointInPoly(best.qx + nx * 4, best.qy + ny * 4, best.flat)) { nx = -nx; ny = -ny; }
    const g = new THREE.Group(); g.name = name;
    g.position.set(best.qx + nx * 0.5, 0, best.qy + ny * 0.5);
    g.rotation.y = Math.atan2(nx, ny);
    return { g, len };
  }

  // ---------- candidati: punti lungo la via di ogni locale ----------
  const cands = [];
  {
    const roads = (window.MAPDATA ? window.MAPDATA.roads : []);
    VENUES.forEach((v, vi) => {
      if (v.at) { cands.push({ at: { x: v.at[0], y: v.at[1] }, w: 18, venue: vi, h: 1000 + vi * 77, d: 0, fixed: true }); return; }
      const pieces = roads.filter(r => r[0] === v.street);
      if (!pieces.length) return;
      // il tratto più vicino al centro (o, col civico, vicino all'inizio della via)
      // v.dist = distanza approssimata dal centro in metri (per vie lunghe con civico alto)
      let piece = null;
      if (v.dist) {
        let bd = Infinity;
        for (const r of pieces) { if (/link/.test(r[1])) continue; for (let i = 0; i < r[4].length; i += 2) { const e = Math.abs(Math.hypot(r[4][i] - CENTER.x, r[4][i + 1] - CENTER.y) - v.dist * 3); if (e < bd) { bd = e; piece = r; } } }
      }
      if (!piece) piece = pieces.slice().sort((a, b) => Math.hypot(a[4][0] - CENTER.x, a[4][1] - CENTER.y) - Math.hypot(b[4][0] - CENTER.x, b[4][1] - CENTER.y))[0];
      const p = piece[4], pts = [];
      for (let i = 2; i < p.length; i += 2) {
        const ax = p[i - 2], ay = p[i - 1], bx = p[i], by = p[i + 1], len = Math.hypot(bx - ax, by - ay);
        for (let t = 0; t < len; t += 8) pts.push({ x: ax + (bx - ax) * t / len, y: ay + (by - ay) * t / len, ux: (bx - ax) / len, uy: (by - ay) / len });
      }
      if (!pts.length) return;
      let start = Math.min(pts.length - 1, Math.floor(pts.length * (v.num && !v.dist ? Math.min(0.9, v.num / 40) : 0.5)));
      if (v.dist) { let bd = Infinity; pts.forEach((q, k) => { const e = Math.abs(Math.hypot(q.x - CENTER.x, q.y - CENTER.y) - v.dist * 3); if (e < bd) { bd = e; start = k; } }); }
      const off = (piece[2] || 18) / 2 + 12, order = [];
      for (let k = 0; k < pts.length; k++) { const q = pts[(start + (k % 2 ? 1 : -1) * Math.ceil(k / 2) + pts.length * 2) % pts.length]; order.push(q); }
      for (const q of order.slice(0, 60)) for (const sd of [1, -1])
        cands.push({ at: { x: q.x - q.uy * sd * off, y: q.y + q.ux * sd * off }, w: piece[2] || 18, venue: vi, h: 1000 + vi * 77, d: 0 });
    });
  }
  const placed = [], entries = [], doneVenue = new Set();
  function tryBuild(c) {
    c.done = true;
    if (doneVenue.has(c.venue)) return;
    const v = VENUES[c.venue];
    if (avoid && avoid().some(q => Math.hypot(q.position.x - c.at.x, q.position.z - c.at.y) < 36)) return;
    const R = rngOf(c.h + c.venue * 131);
    const F = facade(c.at, v.name);
    if (!F || F.len < 16) return;
    const gx = F.g.position.x, gz = F.g.position.z;
    if (placed.some(q => Math.hypot(q.x - gx, q.y - gz) < 24)) return;
    const rd = M.nearestRoad(gx, gz); if (!rd || !c.fixed && rd.dist > c.w / 2 + 16) return;
    const W = Math.max(15, Math.min(F.len - 3, v.kind === "tabacchi" ? 22 : v.kind === "ristorante" ? 34 : 26));
    F.g.userData.kind = v.kind; F.g.userData.room = v.at ? 14 : rd.dist - rd.w / 2; // marciapiede libero davanti
    if (v.name === BRASIL.name) brasilFront(F.g, { B, C, K, sign, plane, canvasTex, std, glass, tableSet }); else BUILDERS[v.kind](F.g, W, R, v.name, c.venue);
    bake(F.g);
    doneVenue.add(c.venue);
    v.road = { x: Math.round(rd.x), y: Math.round(rd.y) };
    v.group = F.g; v.W = W; v.index = c.venue;
    if (api.onBuilt) api.onBuilt(v, F.g, W);
    placed.push({ x: gx, y: gz });
    scene.add(F.g); entries.push(F.g);
  }

  // Ogni locale prova i suoi punti sempre nello stesso ordine: così resta allo stesso posto in ogni partita.
  const queues = VENUES.map((v, i) => cands.filter(c => c.venue === i));
  let lastNight = null, spin = 0, scan = 0;
  function update(dt) {
    const cx = camera.position.x, cz = camera.position.z;
    // costruisce al massimo un negozio per frame, i più vicini al taxi
    for (let n = 0; n < queues.length; n++) {
      const q = queues[scan = (scan + 1) % queues.length], c = q[0]; if (!c) continue;
      if (Math.hypot(c.at.x - cx, c.at.y - cz) < BUILD_R) { q.shift(); tryBuild(c); if (doneVenue.has(c.venue)) q.length = 0; break; }
    }
    for (const g of entries) { const show = Math.hypot(cx - g.position.x, cz - g.position.z) < SHOW_R; if (g.visible !== show) g.visible = show; }
    spin += (dt || 0.016) * 1.2;
    for (const s of kebabSpits) s.rotation.y = spin;
    const night = !!G.nightTint;
    if (night !== lastNight) { lastNight = night; for (const m of glassMats) m.emissiveIntensity = night ? 1.1 : 0.05; }
  }
  const api = { update, entries, venues: VENUES, onBuilt: null };
  return api;
}
