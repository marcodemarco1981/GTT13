// ============================================================
// LOCALI REALI DI UDINE: ognuno è costruito su misura (stile + colori, tende,
// insegne, tavolini, dettagli) e si appoggia alla facciata più vicina della sua via.
// Si aggiungono SOLO locali richiesti dal proprietario del gioco (js/venues.js):
// niente nomi inventati. Gli stili disponibili: bar, tabacchi, ristorante, kebab, gelateria.
// ============================================================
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
  const stripeMats = new Map();
  const stripeMat = (a, b, n = 14) => {
    const k = a + b + n; let m = stripeMats.get(k);
    if (!m) { const t = canvasTex("st" + k, 256, 32, (c, w, h) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(i * w / n, 0, w / n + 1, h); } }); m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); stripeMats.set(k, m); }
    return m;
  };
  function awning(p, W, y, z, depth, mat, valance) {
    const a = B(p, mat, 0, y, z + depth / 2, W, 0.45, depth); a.rotation.x = 0.3;
    if (valance) B(p, valance, 0, y - depth * 0.28, z + depth * 0.97, W, 1.1, 0.25);
  }
  function umbrella(p, x, z, col, r = 3.4) { C(p, std("#8a8a8a"), x, 3.0, z, 0.18, 6); put(p, coneGeo, std(col, { roughness: 0.9 }), x, 6.3, z, r, 1.5, r); }
  function table(p, x, z, cloth, chairs = 2, chairCol = "#2a2420") {
    C(p, std(cloth), x, 3.0, z, 1.5, 0.3); C(p, std("#555"), x, 1.5, z, 0.2, 3);
    for (let i = 0; i < chairs; i++) { const a = (i / chairs) * Math.PI * 2 + 0.6; B(p, std(chairCol), x + Math.cos(a) * 2.5, 1.6, z + Math.sin(a) * 2.5, 1.3, 3.2, 1.3); }
  }
  function plant(p, x, z, big = false) { C(p, std("#8a4a2c"), x, 1.1, z, big ? 1.1 : 0.9, 2.2); S(p, std("#3f7a3a", { roughness: 0.9 }), x, big ? 3.7 : 3.1, z, big ? 1.6 : 1.2); }
  const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];

  // ---------- STILI ----------
  function buildBar(g, W, R, name) {
    const frame = std(pick(R, ["#2a2420", "#1f3a2c", "#5a2a22", "#223a56", "#e8e0cf", "#3a3a3d", "#6a3a1e"]));
    const accent = pick(R, ["#e8532b", "#c4262e", "#f0b323", "#2f8f5b", "#1c6fa8", "#d6336c"]);
    const gl = glass(), dark = std("#2a2420"), brass = std("#c9a14a", { metalness: 0.6, roughness: 0.4 });
    const style = Math.floor(R() * 3), doorX = pick(R, [-0.28, 0, 0.3]) * W;
    B(g, dark, 0, 0.6, 0.4, W, 1.2, 0.9);
    B(g, frame, 0, 5.4, 0.2, W - 0.6, 9.8, 0.4);
    const winW = (W - 8) / 2;
    for (const sd of [-1, 1]) { const cx = doorX + sd * (4.2 + winW / 2) * (Math.abs(doorX) > 0 || true ? 1 : 1); if (Math.abs(cx) + winW / 2 < W / 2) B(g, gl, cx, 5.6, 0.5, winW, 7.6, 0.3); }
    B(g, gl, doorX, 5.0, 0.6, 3.8, 8.6, 0.3); B(g, brass, doorX + 1.3, 4.8, 1.0, 0.3, 1.8, 0.3);
    B(g, frame, 0, 10.6, 0.6, W, 1.1, 0.8);
    // fascia insegna
    const fb = pick(R, ["#1b1b1d", "#f1ead8", "#7a1f2b", "#173b2c", "#e8532b", "#1d3557"]), light = ["#f1ead8", "#e8532b"].includes(fb);
    B(g, std(fb), 0, 12.4, 0.9, W, 2.6, 1.0);
    sign(g, name.toUpperCase(), W * 0.9, 2.2, 0, 12.4, 1.45, { fg: light ? "#1b1b1d" : pick(R, ["#f6e7b8", "#ffffff", accent]), font: pick(R, ["Georgia", "Arial Black", "Trebuchet MS", "Impact"]) });
    // tenda
    const v = Math.floor(R() * 3);
    if (v === 0) awning(g, W, 10.0, 0.8, 5.2, stripeMat(accent, "#f6f0e2"), std(accent));
    else if (v === 1) awning(g, W * 0.7, 10.0, 0.8, 4.6, std(accent), std(accent));
    // bandiera "BAR" a muro
    if (R() < 0.7) { const fx = (R() < 0.5 ? -1 : 1) * (W / 2 - 1.2); B(g, dark, fx, 9.2, 1.4, 0.3, 0.3, 2.4); const f = sign(g, "BAR", 2.2, 3.6, fx, 7.8, 2.6, { bg: accent, fg: "#fff", round: true }); f.rotation.y = Math.PI / 2; f.position.x = fx + 0.1; }
    // lavagna con le offerte
    const cb = B(g, std("#232825"), (R() < 0.5 ? -1 : 1) * W * 0.3, 2.8, 5.5, 3, 5.2, 0.5); cb.rotation.y = 0.2;
    sign(g, pick(R, ["SPRITZ 3,50", "APERITIVO", "Caffè 1,20", "TRAMEZZINI", "Menù del giorno"]), 2.5, 2.0, cb.position.x, 3.6, 5.8, { fg: "#f6f0e2", bg: "#232825", font: "Comic Sans MS, Arial" }).rotation.y = 0.2;
    // dehors
    const n = 1 + Math.floor(R() * 3), um = pick(R, ["#e8532b", "#c4262e", "#f1ead8", "#f0b323", "#1d3557", "#2f8f5b"]);
    for (let i = 0; i < n; i++) { const tx = (i - (n - 1) / 2) * 9.5 + (R() - 0.5) * 2; table(g, tx, 9.4 + R() * 1.5, pick(R, ["#f6f0e2", "#cfae7c", "#2f4a3a"]), 2 + (R() < 0.4), "#3a2a1c"); if (style === 0) umbrella(g, tx, 9.4, um); }
    if (R() < 0.7) { plant(g, -W / 2 + 1.2, 3.4); plant(g, W / 2 - 1.2, 3.4); }
  }

  function buildTabacchi(g, W, R, name, idx) {
    const navy = R() < 0.5;
    const base = std(navy ? "#14213d" : "#1d1d1f"), gold = std("#d8b04a", { metalness: 0.5, roughness: 0.4 }), gl = glass("#2a3a46");
    B(g, std("#2a2a2c"), 0, 0.6, 0.4, W, 1.2, 0.9);
    B(g, base, 0, 5.6, 0.25, W - 0.4, 10.2, 0.5);
    B(g, gl, -W * 0.18, 5.6, 0.55, W * 0.5, 7.4, 0.3);
    B(g, gl, W * 0.33, 4.9, 0.6, 3.6, 8.4, 0.3);
    // locandine nella vetrina (gratta e vinci, lotto, giornali)
    const cols = ["#f0b323", "#e8532b", "#2f8f5b", "#d6336c", "#4aa3df", "#f6f0e2", "#c4262e"];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) if (R() < 0.85) B(g, std(pick(R, cols), { emissive: "#222", emissiveIntensity: 0.15 }), -W * 0.18 - W * 0.22 + i * (W * 0.44 / 5), 3.8 + r * 3.1, 0.75, 1.9, 2.6, 0.1);
    sign(g, "LOTTO", 4, 1.6, -W * 0.18 + W * 0.12, 8.4, 0.8, { bg: "#f0b323", fg: "#c4262e", round: true });
    // fascia
    B(g, base, 0, 12.2, 0.8, W, 3.0, 0.9); B(g, gold, 0, 10.55, 0.9, W, 0.35, 1.0);
    sign(g, name.toUpperCase(), W * 0.9, 2.4, 0, 12.2, 1.28, { fg: pick(R, ["#ffffff", "#f6e7b8"]), font: pick(R, ["Arial Black", "Georgia"]) });
    // la grande T a bandiera
    const tx = (R() < 0.5 ? -1 : 1) * (W / 2 - 0.9);
    B(g, std("#555"), tx, 9.6, 1.5, 0.25, 0.25, 2.8);
    const t1 = sign(g, "T", 3.2, 4.4, tx + 0.2, 7.2, 2.9, { bg: navy ? "#0d3b8c" : "#0a2a6a", fg: "#fff", round: true, border: "#fff", font: "Arial Black" }); t1.rotation.y = Math.PI / 2;
    const t2 = t1.clone(); t2.position.x = tx - 0.2; t2.rotation.y = -Math.PI / 2; g.add(t2);
    // espositore giornali + distributore
    B(g, std("#3a3f46"), W * 0.5 + 1.5, 4.0, 2.2, 2.8, 7.0, 1.6); sign(g, "H24", 2, 1.2, W * 0.5 + 1.5, 6.2, 3.1, { bg: "#c4262e", fg: "#fff" });
    const rack = B(g, std("#5a4a3a"), -W * 0.42, 2.2, 3.2, 3.4, 4.4, 1.3);
    for (let i = 0; i < 4; i++) B(g, std(pick(R, cols)), -W * 0.42 - 1.2 + i * 0.8, 3.0, 3.95, 0.7, 1.6, 0.1);
    if (idx % 2) awning(g, W * 0.9, 10.2, 0.9, 3.2, std(navy ? "#14213d" : "#6b1f2a"));
  }

  function buildRistorante(g, W, R, name) {
    const wood = std(pick(R, ["#5a3a22", "#2f4a3a", "#3a2a22", "#6a2a2a", "#2b3a55"])), cream = std("#efe6cf"), gl = glass("#3a4a4a");
    const awC = pick(R, ["#7a1f2b", "#2f5a3c", "#1d3557", "#8a5a1a", "#3a3a3d"]);
    B(g, std("#2a2420"), 0, 0.6, 0.4, W, 1.2, 0.9);
    B(g, wood, 0, 3.0, 0.25, W - 0.4, 4.4, 0.5);                 // pannellatura bassa
    B(g, wood, 0, 5.0, 0.2, W - 0.4, 9.6, 0.35);
    const wins = W > 26 ? 2 : 1;
    for (let i = 0; i < wins; i++) {
      const cx = (wins === 2 ? (i ? 1 : -1) * W * 0.27 : -W * 0.2), ww = wins === 2 ? W * 0.28 : W * 0.4;
      B(g, gl, cx, 6.6, 0.45, ww, 5.6, 0.25);
      for (let m = -1; m <= 1; m++) B(g, cream, cx + m * ww * 0.25, 6.6, 0.7, 0.25, 5.6, 0.2);   // vetri a riquadri
      B(g, cream, cx, 6.6, 0.7, ww, 0.25, 0.2);
      B(g, std(pick(R, ["#c4262e", "#f6f0e2", "#2f5a3c"])), cx, 8.8, 0.8, ww, 1.6, 0.15);     // tendina a quadri
    }
    const dx = wins === 2 ? 0 : W * 0.28;
    B(g, wood, dx, 5.0, 0.6, 5.0, 9.4, 0.5); B(g, gl, dx, 6.2, 0.9, 3.4, 5.4, 0.2);
    put(g, cylGeo, gl, dx, 9.6, 0.9, 1.7, 0.2, 1.7).rotation.x = Math.PI / 2;       // lunetta
    B(g, cream, 0, 10.5, 0.7, W, 0.8, 0.8);
    B(g, std("#1d1b19"), 0, 12.4, 0.9, W, 3.0, 0.9);
    sign(g, name, W * 0.9, 2.5, 0, 12.4, 1.4, { fg: pick(R, ["#e9c46a", "#f6f0e2", "#f4a261"]), font: pick(R, ["Georgia", "Palatino Linotype, Georgia", "Brush Script MT, cursive"]) });
    awning(g, W - 3, 10.1, 0.9, 4.3, std(awC), std(awC));
    // menù e lanterne
    const mb = B(g, std("#2a2420"), dx + 4.6, 5.4, 1.3, 3.0, 4.6, 0.35); sign(g, "MENÙ", 2.5, 4.0, dx + 4.6, 5.4, 1.55, { bg: "#2a2420", fg: "#f6f0e2", font: "Georgia", border: "#c9a14a" });
    for (const sx of [-1, 1]) { C(g, std("#222"), sx * (W / 2 - 1.5), 9.4, 1.6, 0.12, 1.4); S(g, std("#ffd27a", { emissive: "#ffb347", emissiveIntensity: 0.9 }), sx * (W / 2 - 1.5), 8.4, 1.6, 0.8); }
    plant(g, dx - 4.2, 2.2, true); plant(g, dx + 6.8, 2.2, true);
    if (R() < 0.7) { const n = 1 + Math.floor(R() * 2); for (let i = 0; i < n; i++) table(g, -W * 0.25 + i * 9, 9.2, pick(R, ["#f6f0e2", "#c4262e"]), 2, "#3a2a1c"); }
  }

  const kebabSpits = [];
  function buildKebab(g, W, R, name) {
    const [fa, ft, fb] = pick(R, [["#f4c20d", "#c4262e", "#c4262e"], ["#c4262e", "#ffffff", "#f4c20d"], ["#1f7a3a", "#ffffff", "#f4c20d"], ["#161616", "#ff9f1c", "#ff9f1c"], ["#0d5fa8", "#ffffff", "#f4c20d"]]);
    const gl = glass("#37464c");
    B(g, std("#2a2a2c"), 0, 0.6, 0.4, W, 1.2, 0.9);
    B(g, std("#e9e4d6"), 0, 5.4, 0.25, W - 0.4, 9.6, 0.5);
    B(g, gl, -W * 0.18, 5.8, 0.55, W * 0.5, 7.4, 0.3);
    B(g, gl, W * 0.33, 5.0, 0.6, 3.8, 8.6, 0.3);
    // spiedo girevole in vetrina
    const spit = new THREE.Group(); spit.position.set(-W * 0.3, 5.2, 1.6);
    put(spit, cylGeo, std("#6a3a1e", { roughness: 0.95 }), 0, 0, 0, 1.5, 5.2, 1.5); put(spit, cylGeo, std("#8a4a22", { roughness: 0.95 }), 0, 2.2, 0, 1.9, 1.4, 1.9);
    put(spit, cylGeo, std("#999", { metalness: 0.7 }), 0, 0, 0, 0.12, 7.2, 0.12); spit.userData.keep = true; spit.children.forEach(c => { c.castShadow = true; }); g.add(spit); kebabSpits.push(spit);
    // pannelli con foto stilizzate
    const dishes = canvasTex("kebabmenu" + fa, 256, 128, (c, w, h) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) { const x = 14 + i * 82; c.fillStyle = "#e9c98a"; c.beginPath(); c.ellipse(x + 34, 70, 34, 24, 0, 0, 7); c.fill(); c.fillStyle = "#7ab648"; c.fillRect(x + 8, 52, 52, 10); c.fillStyle = "#d83a2a"; c.fillRect(x + 12, 58, 46, 7); c.fillStyle = "#8a4a22"; c.fillRect(x + 10, 64, 50, 10); c.fillStyle = "#f6f0e2"; c.fillRect(x + 18, 70, 36, 6); }
      c.fillStyle = fb; c.fillRect(0, 0, w, 20); c.fillStyle = ft; c.font = "bold 16px Arial"; c.textAlign = "center"; c.fillText("MENÙ  €4  €5  €6", w / 2, 15);
    });
    plane(g, "dish" + fa, dishes, W * 0.34, W * 0.17, W * 0.04, 6.4, 0.75);
    // fascia gialla/rossa a tutta larghezza
    B(g, std(fa), 0, 12.0, 0.8, W, 3.4, 1.0); B(g, std(fb), 0, 10.4, 0.9, W, 0.5, 1.0);
    sign(g, name.toUpperCase(), W * 0.9, 2.7, 0, 12.0, 1.32, { fg: ft, font: pick(R, ["Impact", "Arial Black"]) });
    // neon APERTO + bandiere
    const neon = std(pick(R, ["#ff3355", "#35e0ff", "#7dff6a"]), { emissive: "#ffffff", emissiveIntensity: 0.0 });
    sign(g, "APERTO", 4.4, 1.3, W * 0.33, 10.0, 0.85, { bg: "#14101a", fg: pick(R, ["#ff3355", "#35e0ff", "#7dff6a"]), round: true, border: "#ffffff" });
    for (let i = 0; i < 6; i++) B(g, std(i % 2 ? "#c4262e" : "#ffffff"), -W / 2 + 2 + i * ((W - 4) / 5), 10.0, 1.4, 1.6, 1.0, 0.1);
    // sgabelli e tavolo di plastica
    B(g, std("#cfcfcf"), W * 0.1, 3.0, 6.2, 3.2, 0.3, 2.2); B(g, std("#888"), W * 0.1, 1.4, 6.2, 0.3, 2.8, 0.3);
    for (const sx of [-1, 1]) B(g, std(pick(R, ["#c4262e", "#f4c20d", "#cfcfcf"])), W * 0.1 + sx * 2.8, 1.8, 6.2, 1.4, 3.6, 1.4);
    if (R() < 0.6) awning(g, W * 0.6, 10.0, 0.9, 3.4, stripeMat(fb, "#ffffff", 10));
  }

  function buildGelateria(g, W, R, name) {
    const [pa, pb] = pick(R, [["#f7b7cf", "#fff1f6"], ["#a8e0c9", "#f2fff9"], ["#ffd88a", "#fff8e6"], ["#b5d3f5", "#f2f8ff"]]);
    const gl = glass("#4a6a70");
    B(g, std("#2a2420"), 0, 0.6, 0.4, W, 1.2, 0.9);
    B(g, std(pb), 0, 5.4, 0.25, W - 0.4, 9.6, 0.5);
    B(g, gl, -W * 0.12, 5.8, 0.55, W * 0.62, 7.0, 0.3);
    B(g, gl, W * 0.36, 5.0, 0.6, 3.4, 8.2, 0.3);
    B(g, std("#e9e4d6"), -W * 0.12, 2.8, 1.4, W * 0.62, 3.0, 1.6);    // bancone
    for (let i = 0; i < 7; i++) C(g, std(pick(R, ["#f7b7cf", "#fff1b8", "#8a5a3c", "#a8e0c9", "#f6f0e2", "#d94a6a"])), -W * 0.12 - W * 0.26 + i * (W * 0.52 / 6), 4.6, 1.5, 0.8, 0.9);
    B(g, std(pa), 0, 12.0, 0.8, W, 3.4, 1.0);
    sign(g, name, W * 0.74, 2.6, -W * 0.08, 12.0, 1.32, { fg: "#ffffff", font: "Brush Script MT, Georgia, cursive" });
    // cono gigante sull'insegna
    put(g, coneGeo, std("#d9a45a"), W * 0.4, 12.1, 1.6, 2.0, 5.2, 2.0).rotation.z = Math.PI;
    S(g, std("#f7b7cf"), W * 0.4, 15.0, 1.6, 1.9); S(g, std("#8a5a3c"), W * 0.4, 16.4, 1.6, 1.5);
    awning(g, W, 10.0, 0.9, 4.2, stripeMat(pa, "#ffffff", 16), std(pa));
    const sb = B(g, std("#3a3a3d"), W * 0.28, 2.9, 5.4, 3, 5.4, 0.4); sb.rotation.y = -0.2;
    sign(g, "GELATO €2", 2.6, 3.8, W * 0.28, 3.0, 5.65, { bg: "#3a3a3d", fg: "#fff", ry: -0.2 });
    plant(g, -W / 2 + 1.2, 3.0);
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
    B(g, std("#6b4a2c"), -W * 0.05, 1.6, 5.4, 6, 0.5, 2); B(g, std("#6b4a2c"), -W * 0.05, 3.0, 4.6, 6, 2.2, 0.4);
    for (const sx of [-2.4, 2.4]) B(g, std("#444"), -W * 0.05 + sx, 0.8, 5.4, 0.4, 1.6, 1.6);
    for (let i = 0; i < 3; i++) { const bx = W * 0.42 - i * 1.6; C(g, std("#111"), bx, 1.7, 5.6, 1.6, 0.25).rotation.z = Math.PI / 2; B(g, std(["#c4161c", "#3a3d42", "#2f8f5b"][i]), bx, 2.4, 5.6, 0.2, 2.2, 3.2); }
    B(g, std("#a98558"), -W * 0.42, 0.8, 5.0, 4, 1.6, 4); B(g, std("#a98558"), -W * 0.42, 2.4, 5.0, 4, 1.6, 4);
    plant(g, W * 0.1, 3.0, true);
  }

  const BUILDERS = { centrosociale: buildCasaupa, bar: buildBar, tabacchi: buildTabacchi, ristorante: buildRistorante, kebab: buildKebab, gelateria: buildGelateria };

  // ---------- fusione in pochi oggetti ----------
  function bake(g) {
    const groups = new Map(), keep = [];
    g.updateMatrixWorld(true);
    for (const c of [...g.children]) {
      if (c.userData.keep || !c.isMesh) { keep.push(c); continue; }
      c.updateMatrix();
      const geo = c.geometry.clone(); geo.applyMatrix4(c.matrix);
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
    F.g.userData.kind = v.kind;
    BUILDERS[v.kind](F.g, W, R, v.name, c.venue);
    bake(F.g);
    doneVenue.add(c.venue);
    v.road = { x: Math.round(rd.x), y: Math.round(rd.y) };
    v.group = F.g; v.W = W; v.index = c.venue;
    if (api.onBuilt) api.onBuilt(v, F.g, W);
    placed.push({ x: gx, y: gz });
    scene.add(F.g); entries.push(F.g);
  }

  let lastNight = null, spin = 0, scan = 0;
  function update(dt) {
    const cx = camera.position.x, cz = camera.position.z;
    // costruisce al massimo un negozio per frame, i più vicini al taxi
    let built = 0;
    for (let n = 0; cands.length && n < 260 && built < 1; n++) {
      const c = cands[scan = (scan + 1) % cands.length]; if (!c || c.done) continue;
      if (Math.abs(c.at.x - cx) < BUILD_R && Math.abs(c.at.y - cz) < BUILD_R && Math.hypot(c.at.x - cx, c.at.y - cz) < BUILD_R) { tryBuild(c); built++; }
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
