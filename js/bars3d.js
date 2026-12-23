// ============================================================
// LOCALI DI UDINE & MODALITÀ A PIEDI (vista 3D)
// Osteria Senza Nome (Via Trento), Bar Torriani (Via dei Torriani),
// Dai Croati (Piazza Primo Maggio): esterni dedicati, interni 3D,
// ordini e collezione in localStorage, regola "due passi prima di guidare".
// ============================================================
import { createTalk } from "./dialoghi3d.js?v=1";
import { createEvents } from "./eventi3d.js?v=1";
import { createUse } from "./usa3d.js?v=2";
import { initErrands } from "./errands3d.js?v=5";
import { entrances,room } from "./interni.js?v=24";
import { dressPerson, PERSON_K, strike } from "./models3d.js?v=47";
import { createDecor } from "./arredi3d.js?v=2";
import { initCrowd } from "./crowd3d.js?v=63";
import { initStation } from "./station3d.js?v=2";
import { initSkate } from "./skate3d.js?v=2";
import { initGrigliata } from "./grigliata3d.js?v=2";
import { initPadel3d } from "./padel3d.js?v=1";
import { createRooms, STANZE } from "./stanze3d.js?v=1";
import { decorateVenue, venueStyle } from "./venueinterior3d.js?v=3";

export function initBars(ctx) {
  const { THREE, scene, camera, renderer, mat, box, proceduralTexture, plasterTex, blobTex, M, G, T } = ctx;

  // ---------- salvataggio collezione locali ----------
  const BAR_SAVE_KEY = "taxiUdineBars_v1";
  const barSave = { visited: {}, orders: {}, sips: 0 };
  try {
    const raw = localStorage.getItem(BAR_SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && typeof d === "object") {
        barSave.visited = d.visited && typeof d.visited === "object" ? d.visited : {};
        barSave.orders = d.orders && typeof d.orders === "object" ? d.orders : {};
        barSave.sips = Math.max(0, Math.floor(Number(d.sips) || 0));
      }
    }
  } catch (e) { /* salvataggio illeggibile: si riparte dalla collezione vuota */ }
  const writeBarSave = () => { try { localStorage.setItem(BAR_SAVE_KEY, JSON.stringify(barSave)); } catch (e) { /* storage non disponibile */ } };

  // ---------- utility locali ----------
  function showToast(text, cls) {
    const boxEl = document.getElementById("toasts");
    if (!boxEl) return;
    const d = document.createElement("div");
    d.className = "toast " + (cls || "");
    d.textContent = text;
    boxEl.appendChild(d);
    while (boxEl.children.length > 3) boxEl.removeChild(boxEl.firstChild);
    setTimeout(() => { d.classList.add("out"); setTimeout(() => d.remove(), 420); }, 3200);
  }
  function ringTexture(color, w = 256) {
    const c = document.createElement("canvas"); c.width = c.height = w;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(w / 2, w / 2, w * 0.1, w / 2, w / 2, w * 0.5);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.72, color); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, w, w);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // ---------- insegne e testi (canvas locali, nessun asset remoto) ----------
  const signMats = new Map();
  function signMaterial(text, opts = {}) {
    const key = JSON.stringify([text, opts.bg || "", opts.color || "", opts.border || "", opts.w || 512, opts.h || 128, opts.scale || 1, opts.font || "", opts.weight || "", !!opts.transparent]);
    if (signMats.has(key)) return signMats.get(key);
    const c = document.createElement("canvas"); c.width = opts.w || 512; c.height = opts.h || 128;
    const g = c.getContext("2d");
    if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, c.width, c.height); }
    if (opts.border) {
      g.strokeStyle = opts.border; g.lineWidth = Math.max(4, c.height * 0.055);
      g.strokeRect(g.lineWidth / 2 + 3, g.lineWidth / 2 + 3, c.width - g.lineWidth - 6, c.height - g.lineWidth - 6);
    }
    g.textAlign = "center"; g.textBaseline = "middle";
    const lines = Array.isArray(text) ? text : [text];
    const maxLen = Math.max(...lines.map(l => l.length));
    const size = Math.min((c.height / lines.length) * 0.7 * (opts.scale || 1), (c.width * 0.88) / (maxLen * 0.6));
    g.font = (opts.weight || "800") + " " + Math.round(size) + "px " + (opts.font || "Georgia, serif");
    const colors = Array.isArray(opts.color) ? opts.color : null;
    lines.forEach((ln, i) => {
      g.fillStyle = colors ? colors[i % colors.length] : (opts.color || "#f6e7c8");
      g.fillText(ln, c.width / 2, c.height * ((i + 0.5) / lines.length) + (opts.dy || 0));
    });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: !!opts.transparent, side: THREE.DoubleSide });
    signMats.set(key, m); return m;
  }
  function addSign(parent, text, w, h, x, y, z, opts = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMaterial(text, opts));
    m.position.set(x, y, z); if (opts.rotY) m.rotation.y = opts.rotY;
    parent.add(m); return m;
  }

  // ---------- materiali dei locali ----------
  const BM = {
    wood: mat("#6a4427", { roughness: 0.7 }), woodDark: mat("#3c2617", { roughness: 0.78 }),
    cream: mat("#efe3ca"), red: mat("#8f352d"), green: mat("#2e8b57", { roughness: 0.62 }), greenDark: mat("#1b5a39"),
    gold: mat("#d9b25f", { metalness: 0.5, roughness: 0.36 }), steel: mat("#c6ccd0", { metalness: 0.7, roughness: 0.26 }),
    // Vetri e lampade dei locali: luce prevalentemente emissiva (il sole non li "sbianca").
    glow: mat("#6b5636", { emissive: "#ffc56a", emissiveIntensity: 1.45, roughness: 0.4, envMapIntensity: 0.1 }),
    glowSoft: mat("#5a4630", { emissive: "#e89545", emissiveIntensity: 0.95, roughness: 0.5, envMapIntensity: 0.1 }),
    dark: mat("#231f1c"), metal: mat("#3a454c", { metalness: 0.4, roughness: 0.5 }),
    stone: mat("#b8ad9c"), white: mat("#f4efe4"), awning: mat("#b8453a"), cloth: mat("#f3e8d2"),
  };

  // ---------- persona low-poly (autista e amici) ----------
  // Modello rivolto verso +x (come il taxi): rotation.y = -angolo.
  let figureCount = 0;
  function createPersonFigure(opts = {}) {
    const g = new THREE.Group();
    const skin = mat(opts.skin || "#d9a889", { roughness: 0.75 });
    const hair = mat(opts.hair || "#33241b", { roughness: 0.8 });
    const jacket = mat(opts.jacket || "#f0a93a", { roughness: 0.78 });
    const pants = mat(opts.pants || "#2f3a4a", { roughness: 0.8 });
    const shoe = mat("#1c1c1e", { roughness: 0.6 });
    const legs = [];
    for (const z of [-1.1, 1.1]) {
      const pivot = new THREE.Group(); pivot.position.set(0, 5.1, z); g.add(pivot);
      const leg = new THREE.Mesh(sharedBox(), pants); leg.scale.set(1.85, 4.7, 1.6); leg.position.y = -2.35; leg.castShadow = true; pivot.add(leg);
      const foot = new THREE.Mesh(sharedBox(), shoe); foot.scale.set(2.7, 1.05, 1.75); foot.position.set(0.45, -4.6, 0); foot.castShadow = true; pivot.add(foot);
      legs.push(pivot);
    }
    const torso = new THREE.Mesh(sharedBox(), jacket); torso.scale.set(2.65, 5.4, 4.2); torso.position.y = 7.85; torso.castShadow = true; g.add(torso);
    if (opts.apron) { const ap = new THREE.Mesh(sharedBox(), mat(opts.apron, { roughness: 0.8 })); ap.scale.set(2.75, 3.2, 3.0); ap.position.set(0.35, 6.4, 0); g.add(ap); }
    const belt = new THREE.Mesh(sharedBox(), mat("#2a2c31")); belt.scale.set(2.72, 0.55, 4.28); belt.position.y = 5.35; g.add(belt);
    const arms = [];
    for (const z of [-2.72, 2.72]) {
      const pivot = new THREE.Group(); pivot.position.set(0, 9.9, z); g.add(pivot);
      const arm = new THREE.Mesh(sharedBox(), jacket); arm.scale.set(1.45, 4.5, 1.35); arm.position.y = -2.05; arm.castShadow = true; pivot.add(arm);
      const hand = new THREE.Mesh(sharedBox(), skin); hand.scale.set(1.25, 1.15, 1.25); hand.position.y = -4.55; pivot.add(hand);
      arms.push(pivot);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.78, 14, 10), skin); head.position.y = 11.75; head.scale.set(1, 1.08, 1); head.castShadow = true; g.add(head);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.86, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hair); cap.position.set(-0.1, 11.95, 0); g.add(cap);
    if (opts.cap) { const brim = new THREE.Mesh(sharedBox(), hair); brim.scale.set(1.7, 0.32, 1.6); brim.position.set(1.55, 12.05, 0); g.add(brim); }
    const nose = new THREE.Mesh(sharedBox(), skin); nose.scale.set(0.7, 0.55, 0.45); nose.position.set(1.78, 11.5, 0); g.add(nose);
    if (opts.glass) {
      const gm = mat(opts.glass, { roughness: 0.2, transparent: true, opacity: 0.85 });
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 1.5, 8), gm);
      gl.position.set(0.9, -4.7, 0.2); arms[0].rotation.z = 0.95; arms[0].add(gl);
    }
    g.userData = { legs, arms, canSit:!!opts.canSit, full:opts.full, hip:opts.hip||null, rider:!!opts.rider };
    dressPerson(g, opts.model ?? figureCount++, opts.skinTone);
    return g;
  }
  let sharedBoxGeo = null;
  function sharedBox() { return ctx.sharedBox; }

  // ---------- catalogo dei tre locali reali di Udine ----------
  // ry orienta la facciata (locale +z) verso la strada; hw/hd sono le mezze
  // dimensioni del volume esterno usato anche per le collisioni.
  const BARS = [
    {
      id: "osteria", name: "Osteria Senza Nome", short: "Osteria",
      x: 10996, y: 6197, ry: Math.PI, hw: 20, hd: 4.5, color: "#ffb347",
      street: "Via Trento", tag: "Osteria di quartiere · vini friulani e taglieri",
      intro: "«Te ga fato ben a passar: senti che profumo de Refosco!»",
      cheers: "Evviva! Un calice di Refosco non si nega a nessuno.",
      sober: "Meglio un tagliere: domani si guida.",
      friends: ["Marta", "Luca", "Ivan"],
      wall: "#b98756", accent: "#7d2f27",
      menu: [
        { id: "vino", label: "Tai di vino", desc: "Refosco del Friuli, il classico tajut.", price: 1.5, alc: 0.5 },
        { id: "tagliere", label: "Tagliere di prosciutto S. Daniele", desc: "Con focaccia tiepida e formaggio latteria.", price: 9, alc: 0 },
        { id: "grappa", label: "Grappa friulana", desc: "Ammazzacaffè: meglio non esagerare.", price: 3.5, alc: 0.7 },
      ],
    },
    {
      id: "torriani", name: "Bar Torriani", short: "Torriani",
      x: 8314, y: 6624, ry: Math.atan2(-7, 24), hw: 22, hd: 13, color: "#e05a4a",
      street: "Via dei Torriani", tag: "Caffè, spritz e birre artigianali friulane",
      intro: "«Ehi! Ti vedo stanco: un caffè o uno spritz?»",
      cheers: "Cin cin! Lo spritz a Udine ha tutto un altro sapore.",
      sober: "Un caffè e si riparte con il piede giusto.",
      friends: ["Sofia", "Marco", "Ale"],
      wall: "#b26f4b", accent: "#8f352d",
      menu: [
        { id: "spritz", label: "Spritz veneziano", desc: "Aperitivo arancione con olive e arancio.", price: 5, alc: 0.45 },
        { id: "birra", label: "Birra grande", desc: "IPA artigianale friulana alla spina.", price: 5, alc: 0.4 },
        { id: "caffe", label: "Caffè espresso", desc: "Miscela del bar, tazzina calda.", price: 1.5, alc: 0 },
        { id: "tramezzino", label: "Tramezzino del bar", desc: "Prosciutto e formaggio, fatto al momento.", price: 3.5, alc: 0 },
      ],
    },
    {
      // "id" resta "love" (nome precedente) per non perdere visite e ordinazioni già salvate.
      id: "love", name: "Dai Croati", short: "Dai Croati",
      x: 9795, y: 5809, ry: Math.atan2(16, -19), hw: 12.6, hd: 9, color: "#ff5a4a",
      street: "Piazza Primo Maggio", tag: "Chiosco · cevapcici alla griglia, Jelen e slivovica",
      intro: "«Dobar dan! Cevapcici appena tolti dalla griglia.»",
      cheers: "Živjeli! Piano con la slivovica, che scalda.",
      sober: "Cevapcici, cipolla e ajvar: poi si torna in strada.",
      friends: ["Ivana", "Goran", "Sara"],
      wall: "#b9a184", accent: "#a3222c",
      menu: [
        { id: "cevapcici", label: "Cevapcici", desc: "Alla griglia, con lepinja, cipolla e ajvar.", price: 8, alc: 0 },
        { id: "patatine", label: "Patatine fritte", desc: "Croccanti, in cono di carta.", price: 4, alc: 0 },
        { id: "birra", label: "Birra Jelen", desc: "Bionda, ghiacciata.", price: 4, alc: 0.4 },
        { id: "slivovica", label: "Slivovica", desc: "Grappa di prugne: un bicchierino basta.", price: 3, alc: 0.7 },
        { id: "bibita", label: "Bibita", desc: "Aranciata o cola, con ghiaccio.", price: 3, alc: 0 },
      ],
    },
    {
      id: "stronza", name: "Dalla Stronza", short: "Dalla Stronza",
      x: 12948, y: 10167, ry: -0.72, hw: 20, hd: 4.5, color: "#ff5fa2",
      street: "Via Pradamano 67", tag: "L'Osteria di Simonetta Venier · vino, tagliere e risate",
      intro: "«Vieni, vieni! Simonetta ha appena stappato una bottiglia.»",
      cheers: "Evviva! Da Simonetta non si brinda mai da soli.",
      sober: "Un bicchier d'acqua e un tagliere: poi si riparte.",
      friends: ["Simonetta", "Dario", "Nadia"],
      wall: "#a8674a", accent: "#7a1f4a", sign: "DALLA STRONZA", subSign: "L'OSTERIA DI SIMONETTA VENIER",
      menu: [
        { id: "vino", label: "Tai di vino", desc: "Rosso o bianco, versato da Simonetta.", price: 1.5, alc: 0.5 },
        { id: "tagliere", label: "Tagliere misto", desc: "Salumi, formaggi e giardiniera.", price: 9, alc: 0 },
        { id: "spritz", label: "Spritz della Stronza", desc: "Aperol, prosecco e una fetta d'arancia.", price: 5, alc: 0.45 },
      ],
    },
  ];
  for (const b of BARS) {
    b.door = { x: b.x + Math.sin(b.ry) * (b.hd + 4), y: b.y + Math.cos(b.ry) * (b.hd + 4) };
    b.doorR = 13;
  }
  const footprints = BARS.map(b => ({ x: b.x, y: b.y, ry: b.ry, hw: b.hw + 2.2, hd: b.hd + 2.2 }));

  // Collisione con i volumi dei locali (usata dal pedone e dal taxi).
  // Restituisce la spinta lungo l'asse di penetrazione minore, in coordinate mondo.
  function barBlocked(x, y, rad) {
    let best = null;
    for (const b of footprints) {
      const dx = x - b.x, dy = y - b.y, c = Math.cos(b.ry), s = Math.sin(b.ry);
      const lx = dx * c - dy * s, lz = dx * s + dy * c;
      const px = b.hw + rad - Math.abs(lx), pz = b.hd + rad - Math.abs(lz);
      if (px <= 0 || pz <= 0) continue;
      let nxL, nzL, push;
      if (px < pz) { nxL = Math.sign(lx) || 1; nzL = 0; push = px; }
      else { nxL = 0; nzL = Math.sign(lz) || 1; push = pz; }
      if (!best || push < best.push) best = { nx: nxL * c + nzL * s, ny: -nxL * s + nzL * c, push };
    }
    return best;
  }

  // ---------- segnalini luminosi davanti ai locali ----------
  const markerGroup = new THREE.Group(); markerGroup.name = "Segnalini locali"; scene.add(markerGroup);
  function addMarker(b) {
    const col = new THREE.Color(b.color);
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.4, 8.4, 44),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(b.door.x, 0.62, b.door.y); ring.renderOrder = 3; markerGroup.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(6.2, 36),
      new THREE.MeshBasicMaterial({ map: ringTexture(b.color), transparent: true, opacity: 0.5, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(b.door.x, 0.6, b.door.y); disc.renderOrder = 2; markerGroup.add(disc);
    // Fascio di luce verticale stile missione, visibile da lontano.
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.8, 26, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    beacon.position.set(b.door.x, 13.4, b.door.y); beacon.renderOrder = 4; markerGroup.add(beacon);
    b._ring = ring; b._beacon = beacon; b._disc = disc;
  }
  for (const b of BARS) addMarker(b);
  function pulseMarkers(dt) {
    const t = performance.now() * 0.001;
    BARS.forEach((b, i) => {
      const s = 1 + 0.07 * Math.sin(t * 2.6 + i * 1.3);
      b._ring.scale.setScalar(s);
      b._beacon.material.opacity = 0.14 + 0.05 * Math.sin(t * 2.1 + i);
      if (b.venue) { // i locali reali si segnalano solo a piedi e da vicino
        const vis = G.onFoot && Math.hypot(foot.x - b.door.x, foot.y - b.door.y) < 220;
        b._ring.visible = b._beacon.visible = b._disc.visible = vis;
      }
    });
  }

  // ---------- locali reali aggiunti dopo (js/venues.js): si può entrare, ordinare, collezionarli ----------
  const VENUE_TPL = {
    bar: { color: "#ffb347", wall: "#b2764f", accent: "#7d2f27", tag: "Bar · caffè e aperitivi",
      intro: "«Ciao! Cosa ti porto?»", cheers: "Cin cin! A Udine si brinda sempre.", sober: "Un caffè e si riparte.", friends: ["Anna", "Paolo", "Elena"],
      menu: [{ id: "caffe", label: "Caffè espresso", desc: "Tazzina calda.", price: 1.3, alc: 0 }, { id: "spritz", label: "Spritz", desc: "Aperitivo con olive e arancia.", price: 4.5, alc: 0.45 },
        { id: "birra", label: "Birra grande", desc: "Alla spina, ben fredda.", price: 5, alc: 0.4 }, { id: "vino", label: "Tai di vino", desc: "Il classico tajut.", price: 1.5, alc: 0.5 }, { id: "tramezzino", label: "Tramezzino", desc: "Fatto al momento.", price: 3, alc: 0 }] },
    ristorante: { color: "#e07a5f", wall: "#a8674a", accent: "#6a2a2a", tag: "Ristorante · cucina e vino",
      intro: "«Benvenuto, c'è un tavolo libero.»", cheers: "Alla salute! Il vino della casa è buono.", sober: "Un piatto caldo e poi si guida.", friends: ["Maria", "Giorgio", "Lucia"],
      menu: [{ id: "piatto", label: "Piatto del giorno", desc: "Chiedi in sala.", price: 12, alc: 0 }, { id: "vino", label: "Calice di vino", desc: "Rosso o bianco della casa.", price: 4, alc: 0.5 },
        { id: "acqua", label: "Acqua e caffè", desc: "Per chiudere.", price: 3, alc: 0 }] },
    kebab: { color: "#f4c20d", wall: "#8a6a3a", accent: "#c4262e", tag: "Kebab · panini e dürüm",
      intro: "«Prego! Kebab o dürüm?»", cheers: "Sù, una birra ghiacciata ci sta tutta.", sober: "Bibita fresca e si riparte.", friends: ["Ali", "Sara", "Marco"],
      menu: [{ id: "kebab", label: "Kebab", desc: "Pane caldo, carne e salse.", price: 5, alc: 0 }, { id: "falafel", label: "Falafel", desc: "Con insalata e salsa.", price: 5, alc: 0 },
        { id: "patatine", label: "Patatine fritte", desc: "Croccanti.", price: 3, alc: 0 }, { id: "bibita", label: "Bibita", desc: "Con ghiaccio.", price: 2, alc: 0 }] },
    centrosociale: { color: "#c4161c", wall: "#3a3d42", accent: "#a0121a", tag: "Spazio sociale · birre e panini",
      intro: "«Entra pure, c'è posto.»", cheers: "Cin cin, compagni!", sober: "Un caffè e si riparte.", friends: ["Chiara", "Matteo", "Ilaria"],
      menu: [{ id: "birra", label: "Birra", desc: "A prezzo popolare.", price: 3, alc: 0.4 }, { id: "panino", label: "Panino", desc: "Fatto in cucina.", price: 4, alc: 0 }, { id: "caffe", label: "Caffè", desc: "Tazzina calda.", price: 1, alc: 0 }] },
  };
  const slug = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function addVenue(v, g, W) {
    const t = VENUE_TPL[v.kind]; if (!t || BARS.some(b => b.venueName === v.name)) return null;
    const dx = Math.sin(g.rotation.y), dz = Math.cos(g.rotation.y), hd = 4;
    const street = v.street.replace("Piazzale Gio Batta Cella", "Piazzale Cella");
    const b = { id: "v-" + slug(v.name), name: v.name, short: v.name, venue: true, kind: v.kind, venueName: v.name, group: g,
      x: g.position.x - dx * (hd - 0.5), y: g.position.z - dz * (hd - 0.5), ry: g.rotation.y, hw: Math.max(8, W / 2), hd,
      street: street + (v.num ? " " + v.num : ""), ...t, menu: v.menu || [...t.menu, ...(v.extra || [])] };
    for (const k of ["tag", "intro", "sober"]) if (v[k]) b[k] = v[k];
    b.door = { x: b.x + dx * (hd + 4), y: b.y + dz * (hd + 4) }; b.doorR = 13;
    BARS.push(b);
    footprints.push({ x: b.x, y: b.y, ry: b.ry, hw: b.hw + 2.2, hd: b.hd + 2.2 });
    camBoxes.push({ x: b.x, y: b.y, ry: b.ry, hw: b.hw + 0.8, hd: b.hd + 1.6 });
    addMarker(b);
    return b;
  }


  // ============================================================
  // ESTERNI DEI TRE LOCALI
  // ============================================================
  // Una sola lampada vera per tutti: sta davanti al locale più vicino (distano fra loro oltre 1000 unità e fanno luce per 140).
  // Ogni luce in più, anche lontanissima, si paga su ogni pixel della città.
  const lampSpots = [], lamp = new THREE.PointLight("#ffffff", 0, 130, 1.7); scene.add(lamp);
  function streetLamp(g, pl) { g.updateWorldMatrix(true, false); lampSpots.push({ at: pl.position.clone().applyMatrix4(g.matrixWorld), color: pl.color, intensity: pl.intensity, distance: pl.distance }); }
  function moveLamp() {
    let best = null, d = Infinity; for (const s of lampSpots) { const e = s.at.distanceToSquared(camera.position); if (e < d) { d = e; best = s; } }
    if (!best) return; lamp.position.copy(best.at); lamp.color.copy(best.color); lamp.distance = best.distance;
    lamp.intensity = best.intensity * (1 - THREE.MathUtils.smoothstep(Math.sqrt(d), 420, 560));
  }
  function barGroup(bar) {
    const g = new THREE.Group();
    g.position.set(bar.x, 0, bar.y); g.rotation.y = bar.ry; g.name = bar.name;
    scene.add(g); return g;
  }

  // ---- Osteria Senza Nome · Via Trento ----
  // Insegna in legno scuro addossata alla facciata esistente, con vetrine calde.
  function buildOsteria(bar) {
    const g = barGroup(bar);
    box(g, BM.stone, 0, 1.4, 0, 41, 2.8, 9.5);
    box(g, BM.wood, 0, 12.2, 0, 38, 21.6, 7.6);
    box(g, BM.woodDark, 0, 23.4, 0.3, 41, 1.8, 9.2);
    box(g, BM.woodDark, 0, 5.2, 3.9, 38, 2.2, 0.6);
    for (const sx of [-1, 1]) {
      box(g, BM.woodDark, sx * 18.4, 12.2, 3.9, 1.4, 21.6, 0.5);
      const wx = sx * 10.6;
      const win = box(g, BM.glow, wx, 12.8, 3.95, 10.4, 10.2, 0.3); win.castShadow = false;
      box(g, BM.woodDark, wx, 12.8, 4.12, 0.55, 10.4, 0.22);
      box(g, BM.woodDark, wx, 12.8, 4.12, 10.4, 0.55, 0.22);
      for (const ox of [-5.5, 5.5]) box(g, BM.woodDark, wx + ox, 12.8, 4.1, 0.8, 11.4, 0.4);
      for (const oy of [7.2, 18.4]) box(g, BM.woodDark, wx, oy, 4.1, 11.8, 0.8, 0.4);
      box(g, BM.woodDark, wx, 6.3, 5.0, 12.6, 0.55, 1.8);
      box(g, BM.gold, wx - 2.6, 8.6, 4.28, 0.9, 2.6, 0.7);
      box(g, mat("#7a2c2c"), wx + 1.2, 8.3, 4.28, 0.85, 2.1, 0.7);
      box(g, mat("#3c5a3a"), wx + 3.3, 8.6, 4.28, 0.9, 2.6, 0.7);
    }
    // Porta a due ante con vetro caldo e maniglie in ottone.
    box(g, BM.woodDark, 0, 9.6, 3.86, 9.2, 19.2, 0.7);
    const g1 = box(g, BM.glowSoft, -2.1, 13.4, 4.26, 3.0, 10.2, 0.22); g1.castShadow = false;
    const g2 = box(g, BM.glowSoft, 2.1, 13.4, 4.26, 3.0, 10.2, 0.22); g2.castShadow = false;
    box(g, BM.wood, 0, 4.5, 4.3, 8.2, 9.0, 0.3);
    box(g, BM.woodDark, 0, 4.5, 4.48, 0.35, 9.0, 0.2);
    for (const sx of [-1, 1]) box(g, BM.gold, sx * 1.1, 8.3, 4.55, 0.35, 2.4, 0.35);
    // Tenda a righe.
    const awn = box(g, BM.red, 0, 22.0, 7.3, 36, 0.55, 7.0); awn.rotation.x = 0.3;
    for (let i = -3; i <= 3; i++) { const st = box(g, BM.cloth, i * 5.15, 22.1, 7.35, 1.9, 0.62, 7.05); st.rotation.x = 0.3; }
    // Insegna principale e sottotitolo.
    addSign(g, bar.sign || "OSTERIA SENZA NOME", 31, 5.2, 0, 27.6, 3.98, { bg: "#2c1b12", color: "#f6e3b4", border: "#c79a4e", w: 1024, h: 172, font: "Georgia, serif", scale: 0.92 });
    addSign(g, bar.subSign || "VINI · TAGLIERI · CUCINA FRIULANA", 24, 1.9, 0, 24.7, 3.98, { transparent: true, color: "#e8cc8d", w: 1024, h: 72, weight: "700", scale: 0.9 });
    // Lanterne calde.
    for (const sx of [-1, 1]) {
      box(g, BM.metal, sx * 14.5, 20.6, 5.4, 0.4, 3.2, 0.4);
      const l = box(g, BM.glow, sx * 14.5, 18.2, 5.4, 2.2, 2.6, 2.2); l.castShadow = false;
      box(g, BM.metal, sx * 14.5, 19.8, 5.4, 2.9, 0.5, 2.9);
    }
    // Botte sul marciapiede, cassa di vino e lavagnetta del giorno.
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 7.2, 14), BM.wood);
    barrel.position.set(15.6, 3.9, 6.6); barrel.castShadow = true; g.add(barrel);
    for (const yy of [1.7, 6.1]) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.26, 6, 16), BM.metal); hoop.rotation.x = Math.PI / 2; hoop.position.set(15.6, yy, 6.6); g.add(hoop); }
    box(g, BM.wood, 11.2, 2.2, 7.0, 5.2, 4.4, 4.0);
    for (const ox of [-1.4, 0, 1.4]) { const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 2.4, 8), mat("#2f5a33")); neck.position.set(11.2 + ox, 5.8, 7.0); g.add(neck); }
    const board = box(g, BM.woodDark, -14.8, 5.0, 6.9, 6.4, 8.8, 0.55); board.rotation.x = -0.14;
    addSign(g, ["OGGI", "VINO", "E TAGLIERI"], 5.4, 7.6, -14.8, 5.1, 7.26, { transparent: true, color: "#f2e2c2", w: 192, h: 256, scale: 0.82, font: "Georgia, serif" });
    for (const sx of [-1, 1]) { const leg = box(g, BM.woodDark, -14.8 + sx * 2.6, 0.9, 7.4, 0.5, 1.8, 0.5); leg.castShadow = false; }
    // Luce calda che si riversa su Via Trento.
    const pl = new THREE.PointLight("#ffb45e", 320, 130, 1.7); pl.position.set(0, 17, 11); streetLamp(g, pl);
    return g;
  }

  // ---- Bar Torriani · Via dei Torriani ----
  function buildTorriani(bar) {
    const g = barGroup(bar);
    box(g, BM.stone, 0, 1.2, 0, 45, 2.4, 27);
    box(g, BM.cream, 0, 12.6, 0, 43, 21.6, 25.4);
    // Fascia in legno, cornice e tetto a padiglione.
    box(g, BM.wood, 0, 3.2, 12.72, 42.1, 3.4, 0.4);
    box(g, BM.woodDark, 0, 4.4, 12.78, 43, 1.5, 0.5);
    box(g, BM.cream, 0, 24.2, 0, 45.6, 1.6, 28);
    const roofMat = mat("#a9553f", { map: plasterTex, roughness: 0.82 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 6.4, 4), roofMat);
    roof.rotation.y = Math.PI / 4; roof.scale.set(22.9, 1, 14.3); roof.position.set(0, 29.9, 0); roof.castShadow = true; g.add(roof);
    box(g, BM.metal, 0, 34.2, 0, 1.4, 3.6, 1.4);
    // Porta e vetrine calde con infissi.
    box(g, BM.woodDark, -2, 9.2, 12.8, 8.6, 17.4, 0.7);
    const dg = box(g, BM.glowSoft, -2, 11.8, 13.2, 5.2, 8.6, 0.22); dg.castShadow = false;
    box(g, BM.wood, -2, 4.4, 13.16, 7.4, 8.2, 0.3);
    box(g, BM.gold, -0.6, 8.2, 13.3, 0.35, 2.4, 0.35);
    for (const [wx, ww] of [[-14.6, 10.6], [11.2, 15.2]]) {
      const wg = box(g, BM.glow, wx, 9.4, 12.78, ww, 9.6, 0.3); wg.castShadow = false;
      box(g, BM.woodDark, wx, 9.4, 12.95, 0.5, 9.6, 0.22);
      box(g, BM.woodDark, wx, 9.4, 12.95, ww, 0.5, 0.22);
      for (const ox of [-ww / 2, ww / 2]) box(g, BM.woodDark, wx + ox, 9.4, 12.95, 0.8, 10.6, 0.4);
      for (const oy of [4.6, 14.2]) box(g, BM.woodDark, wx, oy, 12.95, ww + 1.2, 0.8, 0.4);
      box(g, BM.woodDark, wx, 3.9, 13.6, ww + 1.6, 0.5, 1.6);
      // Piccole bottiglie e bicchieri in vetrina.
      for (let k = -1; k <= 1; k++) box(g, k ? mat("#6e2424") : BM.gold, wx + k * ww * 0.22, 5.6, 13.1, 0.9, 2.4, 0.6);
    }
    // Insegna e motto.
    addSign(g, "BAR TORRIANI", 30, 5.0, -2, 20.0, 12.98, { bg: "#7d2a22", color: "#f6e2b8", border: "#e3b465", w: 1024, h: 164, font: "Georgia, serif", scale: 0.96 });
    addSign(g, "CAFFÈ · APERITIVI · BIRRE ARTIGIANALI", 25, 1.5, -2, 16.9, 12.98, { transparent: true, color: "#5a3a26", w: 1024, h: 64, weight: "800", scale: 0.86 });
    // Tenda a righe.
    const awn = box(g, BM.awning, 0, 15.2, 15.6, 42.4, 0.5, 6.4); awn.rotation.x = 0.3;
    for (let i = -5; i <= 5; i++) { const st = box(g, BM.cloth, i * 3.9, 15.28, 15.63, 1.65, 0.56, 6.44); st.rotation.x = 0.3; }
    // Ghirlanda di lampadine.
    for (let i = -5; i <= 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), BM.glow); b.position.set(i * 3.9, 14.4 - Math.abs(i) * 0.12, 18.6); g.add(b); }
    // Tavolini all'aperto con sedie e ombrellone.
    function table(tx, tz, umbrella) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.55, 20), BM.white); top.position.set(tx, 8.0, tz); top.castShadow = true; g.add(top);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.3, 8, 10), BM.metal); ped.position.set(tx, 4, tz); g.add(ped);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.5, 14), BM.metal); base.position.set(tx, 0.25, tz); g.add(base);
      for (const sx of [-5.2, 5.2]) {
        box(g, BM.wood, tx + sx, 4.4, tz, 3.1, 0.5, 3.1);
        box(g, BM.wood, tx + sx + Math.sign(sx) * 1.4, 7.2, tz, 0.5, 5.4, 3.1);
        box(g, BM.metal, tx + sx, 2.1, tz, 0.6, 4.2, 0.6);
      }
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 1.5, 8), BM.gold); gl.position.set(tx + 1.6, 9.0, tz + 1.2); g.add(gl);
      const gl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 1.5, 8), mat("#e07a3a", { roughness: 0.2 })); gl2.position.set(tx - 1.4, 9.0, tz - 1.3); g.add(gl2);
      if (umbrella) {
        box(g, BM.metal, tx, 16, tz, 0.55, 24, 0.55);
        const can = new THREE.Mesh(new THREE.ConeGeometry(12.5, 4.6, 12), BM.cloth); can.position.set(tx, 29.4, tz); can.castShadow = true; g.add(can);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.4, 12), BM.awning); cap.position.set(tx, 32.6, tz); g.add(cap);
      }
    }
    table(-13.5, 17.6, true);
    table(11.5, 18.4, true);
    table(21.0, 16.4, false);
    // Luce calda del locale.
    const pl = new THREE.PointLight("#ffbe78", 380, 140, 1.7); pl.position.set(0, 15, 20); streetLamp(g, pl);
    return g;
  }

  // ---- Dai Croati · Piazza Primo Maggio ----
  function buildLove(bar) {
    const g = barGroup(bar), red = mat("#b3262e", { roughness: 0.62 }), blue = mat("#1f3f7a");
    box(g, blue, 0, 1.1, 0, 25, 2.2, 17);
    box(g, red, 0, 8.8, 0, 23.4, 13.2, 15.4);
    box(g, BM.cream, 0, 15.5, 0, 25.6, 1.4, 17.6);
    box(g, blue, 0, 16.6, 0, 24.2, 0.9, 16.2);
    // Pensilina a righe e pali di sostegno.
    const can = box(g, blue, 0, 14.4, 10.4, 25.2, 0.5, 6.6); can.rotation.x = 0.2;
    for (let i = -2; i <= 2; i++) { const s = box(g, i % 2 ? BM.cloth : red, i * 4.9, 14.48, 10.44, 2.5, 0.56, 6.64); s.rotation.x = 0.2; }
    for (const sx of [-1, 1]) box(g, BM.metal, sx * 11.6, 7.6, 13.0, 0.55, 14, 0.55);
    // Botola di servizio calda e bancone.
    box(g, BM.dark, 0, 9.7, 7.76, 15.4, 5.8, 0.3);
    const hatch = box(g, BM.glow, 0, 9.9, 7.94, 14.0, 4.6, 0.25); hatch.castShadow = false;
    box(g, BM.wood, 0, 6.45, 9.0, 17.6, 0.9, 3.8);
    box(g, BM.woodDark, 0, 5.75, 8.05, 16.8, 1.0, 0.6);
    // Teiera/piastra e panini in vetrina.
    box(g, BM.steel, -4.4, 8.2, 8.05, 3.6, 2.2, 1.6);
    for (let i = 0; i < 3; i++) { const roll = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), mat("#d9a154")); roll.scale.set(1.4, 0.8, 1); roll.position.set(1.6 + i * 2.1, 7.9, 8.05); g.add(roll); }
    // Grande insegna sul tetto.
    for (const sx of [-1, 1]) box(g, BM.woodDark, sx * 8.6, 18.0, 8.2, 0.7, 3.2, 0.7);
    box(g, BM.woodDark, 0, 20.4, 8.35, 22.6, 5.2, 0.7);
    addSign(g, ["DAI CROATI"], 21.6, 4.7, 0, 20.4, 8.76, { bg: "#1f3f7a", color: "#ffffff", border: "#e8e0cf", w: 1024, h: 224, font: "Arial, sans-serif", weight: "900", scale: 0.9 });
    // Fascia a scacchi bianchi e rossi sotto l'insegna.
    for (let i = 0; i < 22; i++) for (const r of [0, 1]) box(g, (i + r) % 2 ? red : BM.white, (i - 10.5) * 1.03, 16.95 + r * 0.9, 8.6, 1.03, 0.9, 0.3);
    for (const sd of [-1, 1]) addSign(g, ["DAI", "CROATI"], 5.6, 5.6, sd * 11.85, 11.8, 0.4, { bg: "#a3222c", color: "#ffffff", border: "#e8e0cf", w: 256, h: 256, rotY: sd * Math.PI / 2, font: "Arial, sans-serif", scale: 0.9 });
    // Menù su lavagnetta e sgabelli alti.
    box(g, BM.woodDark, -8.4, 9.2, 11.6, 3.4, 4.2, 0.4);
    addSign(g, ["CEVAPCICI", "JELEN", "SLIVOVICA"], 3.0, 3.8, -8.4, 9.2, 11.84, { transparent: true, color: "#f7ecd2", w: 192, h: 244, scale: 0.72, font: "Arial, sans-serif" });
    for (const sx of [-4.6, 4.4]) {
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.7, 14), BM.wood); seat.position.set(sx, 6.3, 11.4); seat.castShadow = true; g.add(seat);
      box(g, BM.metal, sx, 3.1, 11.4, 0.55, 6.2, 0.55);
      box(g, BM.metal, sx, 0.3, 11.4, 3.2, 0.4, 3.2);
    }
    // Fioriere ai lati.
    for (const sx of [-1, 1]) {
      box(g, BM.woodDark, sx * 11.8, 2.6, 11.4, 3.0, 3.6, 3.8);
      for (let k = 0; k < 3; k++) { const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 - k * 0.15, 0), mat(k % 2 ? "#4f8a4f" : "#3f7946")); bush.position.set(sx * 11.8 + (k - 1) * 0.8, 5.4 + k * 1.0, 11.4 + (k - 1) * 0.5); g.add(bush); }
    }
    // Ghirlanda di lampadine sotto la pensilina.
    for (let i = -4; i <= 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), BM.glow); b.position.set(i * 2.7, 13.0, 13.5); g.add(b); }
    const pl = new THREE.PointLight("#ffd08a", 300, 120, 1.7); pl.position.set(0, 11.5, 13.5); streetLamp(g, pl);
    return g;
  }

  const builders = { osteria: buildOsteria, stronza: buildOsteria, torriani: buildTorriani, love: buildLove };
  for (const b of BARS) { if (builders[b.id]) b.group = builders[b.id](b); }

  // ============================================================
  // INTERNI 3D DEI LOCALI (scena separata, costruiti una volta sola)
  // ============================================================
  const barScene = new THREE.Scene();
  barScene.background = new THREE.Color("#140e0a");
  barScene.fog = new THREE.Fog("#1a110c", 85, 150);
  const interiorCache = new Map();
  let roomModels;
  const floorTex = proceduralTexture(128, (g, s) => {
    g.fillStyle = "#7b5230"; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#6d4728" : "#845a35"; g.fillRect(0, i * 16, s, 16);
      g.fillStyle = "rgba(35,20,10,0.4)"; g.fillRect(0, i * 16, s, 1);
      for (let k = 0; k < 4; k++) g.fillRect((i * 37 + k * 31) % s, i * 16, 1, 16);
    }
  }, 5, 4);
  const bottleGeo = new THREE.CylinderGeometry(0.55, 0.68, 2.7, 8);
  const bottleNeckGeo = new THREE.CylinderGeometry(0.22, 0.32, 1.1, 8);
  let decor;
  const drinkGlassGeo = new THREE.CylinderGeometry(0.62, 0.42, 1.5, 10);
  const bottleMats = ["#2f5a33", "#7a2c2c", "#c9a04a", "#3c6f8f", "#8a4b2a", "#4c7f4a"].map(c => mat(c, { roughness: 0.25, metalness: 0.15 }));
  const servingMats = new Map();
  function servingMat(col) {
    if (!servingMats.has(col)) servingMats.set(col, mat(col, { roughness: 0.18, metalness: 0.08 }));
    return servingMats.get(col);
  }

  function buildInterior(bar) {
    if (bar.venue) { const vs = venueStyle(bar.name, bar.kind); bar.wall = vs.wall || bar.wall; bar.accent = vs.accent || bar.accent; }
    const g = new THREE.Group(); g.name = "Interno · " + bar.name;
    decor ??= createDecor({ THREE, mat, box, createPersonFigure });
    const wood = BM.wood, dark = BM.woodDark, cream = BM.cream, shelves = decor.shelf();
    // Il colore del locale resta, ma smorzato: su tutto il banco sarebbe un muro di tinta pura.
    const accent = mat("#" + new THREE.Color(bar.accent).lerp(new THREE.Color("#4a3324"), 0.42).getHexString(), { roughness: 0.62 });
    const boards = mat("#ffffff", { map: decor.panels, roughness: 0.6 });
    const wall = mat(bar.wall, { roughness: 0.92 });

    // ---- guscio della sala ----
    const floor = box(g, mat("#8a623c", { map: floorTex, roughness: 0.72 }), 0, -0.4, 2, 64, 0.8, 50);
    floor.castShadow = false;
    box(g, wall, 0, 16, -19.3, 64, 32, 1.4);
    box(g, wall, -31.3, 16, 2, 1.4, 32, 50);
    box(g, wall, 31.3, 16, 2, 1.4, 32, 50);
    box(g, mat("#241812", { roughness: 0.95 }), 0, 32.5, 2, 64, 1.0, 50);
    box(g, mat("#1c130e", { roughness: 0.95 }), 0, 16, 27.7, 64, 32, 1.0);
    for (const sx of [-1, 1]) {
      box(g, boards, sx * 30.55, 4.2, 2, 0.5, 8.4, 48);
      box(g, wood, sx * 30.5, 8.8, 2, 0.6, 0.6, 48);
    }
    box(g, boards, 0, 4.2, -18.55, 62, 8.4, 0.5);
    box(g, wood, 0, 8.8, -18.5, 62, 0.6, 0.6);
    box(g, cream, 0, 30.7, -18.5, 64, 1.3, 0.7);
    for (const sx of [-1, 1]) box(g, cream, sx * 30.5, 30.7, 2, 0.7, 1.3, 50);
    if (bar.id !== "love") for (const z of [-13, -4, 5, 14]) box(g, dark, 0, 31.3, z, 62, 1.6, 1.2);
    else for (let i = -2; i <= 2; i++) box(g, cream, i * 13, 31.35, 2, 2.0, 0.9, 48);

    // ---- retrobanco con mensole e bottiglie ----
    box(g, dark, 0, 11.0, -16.8, 48, 0.9, 3.8);
    box(g, wood, 0, 4.8, -16.9, 45, 9.6, 3.4);
    box(g, accent, 0, 5.2, -15.1, 44, 7.6, 0.25);
    for (let i = -5; i <= 5; i++) box(g, dark, i * 4, 5.2, -14.9, 0.45, 7.9, 0.25);
    box(g, mat("#2a1a12", { roughness: 0.6 }), 0, 20.5, -18.15, 46, 17.5, 0.3);
    for (const y of [16.4, 21.8]) {
      box(g, dark, 0, y, -16.9, 45, 0.7, 2.6);
      for (const x of [-22, -11, 0, 11, 22]) box(g, dark, x, y - 2.5, -17.2, 0.7, 5.0, 2.2);
    }
    function bottle(x, y, z, ci, s = 1) {
      shelves.add(x, y, z, ci * 5 + Math.round(Math.abs(x) * 3), s);
    }
    const rows = [{ y: 11.45, z: -16.3 }, { y: 16.75, z: -16.85 }, { y: 22.15, z: -16.85 }];
    rows.forEach((row, r) => {
      let k = 0;
      for (let x = -21.2; x <= 21.3; x += 1.55, k++) {
        if (r === 2 && (k === 4 || k === 17)) continue; // qualche vuoto tra le bottiglie
        bottle(x, row.y, row.z, k * 7 + r * 3, 0.92 + ((k * 13 + r * 5) % 5) * 0.025);
      }
    });
    // insegna luminosa sopra il retrobanco
    const signText = [bar.name.toUpperCase()];
    addSign(g, signText, 36, 5.2, 0, 27.6, -17.93, {
      bg: bar.accent, color: new THREE.Color(bar.accent).getHSL({}).l > .62 ? "#1f4a68" : "#f8e7c2", border: "#e0b25e",
      w: 1024, h: 180, font: bar.id === "love" ? "Arial, sans-serif" : "Georgia, serif", scale: 0.9,
    });
    g.children.at(-1).userData.stay = true;

    // ---- bancone ----
    box(g, wood, 0, 5.1, -1.8, 38, 10.2, 4.4);
    // Fronte del banco: specchiature in legno con riquadri nel colore del locale, zoccolo e cornice.
    box(g, boards, 0, 5.1, 0.5, 38.2, 9.6, 0.34);
    for (let i = -4; i <= 4; i++) { box(g, dark, i * 4.2 + 2.1, 5.4, 0.72, 0.36, 9, 0.24); if (i < 4 || true) { box(g, accent, i * 4.2, 5.7, 0.72, 2.9, 5.6, 0.12); box(g, wood, i * 4.2, 8.65, 0.76, 3.3, 0.22, 0.16); box(g, wood, i * 4.2, 2.75, 0.76, 3.3, 0.22, 0.16); } }
    box(g, dark, 0, 0.7, 0.8, 38.4, 1.4, 0.5); box(g, wood, 0, 9.95, 0.9, 39, 0.5, 0.7);
    const topMat = bar.id === "love" ? mat("#d8d2c4", { roughness: 0.4 }) : mat("#3b2416", { roughness: 0.35, metalness: 0.05 });
    box(g, topMat, 0, 10.65, -1.7, 40, 0.95, 5.7);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 38, 10), BM.gold);
    rail.rotation.z = Math.PI / 2; rail.position.set(0, 2.3, 1.55); g.add(rail);
    for (const x of [-17, -6, 6, 17]) box(g, BM.gold, x, 2.15, 1.15, 0.3, 0.3, 0.9);
    for (const x of [-14.5, -8.8, 10.5, 16]) {
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.8, 16), wood); seat.position.set(x, 6.4, 3.4); g.add(seat);
      box(g, BM.metal, x, 3.2, 3.4, 0.5, 6.2, 0.5);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 0.4, 16), BM.metal); base.position.set(x, 0.2, 3.4); g.add(base);
    }
    // ---- lampade sospese sul bancone ----
    const shadeMat = mat("#3b2a20", { side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 });
    for (const x of [-12, 0, 12]) {
      box(g, BM.metal, x, 26.6, -1.4, 0.22, 10.8, 0.22);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.4, 18, 1, true), shadeMat);
      shade.position.set(x, 21.0, -1.4); g.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), new THREE.MeshBasicMaterial({ color: "#ffe2ae" }));
      bulb.position.set(x, 20.1, -1.4); g.add(bulb);
    }
    // ---- tavolino alto con la compagnia ----
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.45, 20), wood); tTop.position.set(6.4, 8.9, 4.4); g.add(tTop);
    box(g, BM.metal, 6.4, 4.4, 4.4, 0.6, 8.8, 0.6);
    const tBase = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 0.4, 16), BM.metal); tBase.position.set(6.4, 0.2, 4.4); g.add(tBase);
    shelves.add(6.4, 9.12, 4.4, 0, 0.62);
    for (const [ox, oz, col] of [[-1.4, 0.6, "#ff8a2a"], [1.2, -0.8, "#e9e2cf"], [1.2, 0.9, "#ff8a2a"]]) {
      const gl = decor.glass(col); gl.scale.setScalar(0.72); gl.position.set(6.4 + ox, 9.13, 4.4 + oz); gl.userData.stay = true; g.add(gl);
    }
    const friendDefs = [
      { x: 2.4, z: 5.6, jacket: "#3f6f8f", hair: "#4a3120", skin: "#e2b595", glass: "#c98a3a" },
      { x: 10.2, z: 6.0, jacket: "#8f4b3a", hair: "#1f1a16", skin: "#c98f6b", glass: "#d7a14a" },
      { x: 6.4, z: 0.6, jacket: "#4f7a4a", hair: "#6b4a2a", skin: "#e6bea0", glass: "#c98a3a" },
    ];
    const friends = friendDefs.map((f, i) => {
      const fig = createPersonFigure({ jacket: f.jacket, hair: f.hair, skin: f.skin, pants: "#2b2f3a", glass: f.glass });
      fig.position.set(f.x, 0.1, f.z);
      const ang = Math.atan2(9.4 - f.z, -4.8 - f.x);
      fig.rotation.y = -ang;
      g.add(fig);
      return { fig, base: fig.userData.arms.map(a => a.rotation.z), phase: i * 1.7 };
    });
    const tender = createPersonFigure({ model: 9, jacket: "#2f2a28", apron: bar.accent, hair: "#2a1d15", skin: "#d7a585" });
    tender.position.set(-1.5, 0.1, -8.6); tender.rotation.y = -Math.PI / 2; g.add(tender);

    // ---- dettagli al banco per ogni locale ----
    function counterGlass(x, z, col) {
      const m = decor.glass(col); m.position.set(x, 11.13, z); g.add(m); return m;
    }
    if (bar.id === "osteria" || bar.id === "stronza") {
      bottle(-12.2, 11.125, -2.0, 1, 0.85); bottle(-10.4, 11.125, -2.2, 0, 0.85);
      counterGlass(-8.9, -1.6, "#7a1f2b"); counterGlass(-8.1, -2.4, "#e9e2cf");
      box(g, BM.wood, 9.4, 11.2, -1.6, 6.6, 0.35, 2.8);
      const ham = new THREE.Mesh(new THREE.LatheGeometry([[0,-2.6],[.35,-2.55],[.42,-1.7],[.95,-.7],[1.2,.5],[1.05,1.5],[.6,2.2],[0,2.35]].map(([r,y])=>new THREE.Vector2(r,y)), 18), mat("#b5674f", { roughness: 0.45 }));
      ham.rotation.z = Math.PI / 2; ham.rotation.y = 0.35; ham.scale.setScalar(0.8); ham.position.set(9.4, 12.65, -1.6); g.add(ham);
      box(g, dark, 7.2, 11.9, -1.6, 0.5, 1.6, 0.5); box(g, dark, 11.6, 11.9, -1.6, 0.5, 1.6, 0.5);
    } else if (bar.id === "torriani") {
      box(g, BM.steel, -10.4, 13.4, -2.0, 5.2, 4.6, 3.0);
      box(g, dark, -10.4, 15.9, -2.0, 5.4, 0.5, 3.2);
      box(g, BM.gold, -11.8, 13.6, -0.45, 0.7, 0.9, 0.5);
      for (const x of [-12.2, -11.0]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.95, 10), BM.white); cup.position.set(x, 16.65, -2.0); g.add(cup); }
      for (const [x, z] of [[-6.3, -2.2], [-4.4, -1.5], [-2.7, -2.3]]) counterGlass(x, z, "#ff8a2a");
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat("#dff0ff", { transparent: true, opacity: 0.22, roughness: 0.05 }));
      dome.position.set(10.0, 11.12, -1.7); g.add(dome);
      for (const [ox, oz] of [[-0.8, 0], [0.8, 0.3], [0, -0.8]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.78, 10, 8), mat("#d99a4a")); b.scale.set(1.3, 0.7, 1); b.position.set(10.0 + ox, 11.5, -1.7 + oz); g.add(b); }
    } else {
      box(g, BM.steel, -10.4, 12.7, -2.0, 5.4, 3.2, 3.2);
      box(g, dark, -10.4, 14.4, -2.0, 5.0, 0.5, 2.8);
      const basket = box(g, mat("#c9a25a", { metalness: 0.5, roughness: 0.4 }), -10.4, 14.1, -0.3, 2.6, 1.4, 0.8); basket.rotation.x = 0.35;
      // Panini; dai Croati piatti di cevapcici: lepinja, rotolini di carne, cipolla e ajvar.
      const meat = mat("#6b3420", { roughness: 0.8 }), bread = mat("#e0b26e");
      if (bar.id !== "love") for (let i = 0; i < 3; i++) {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 8), mat("#d99a54")); bun.scale.set(1.25, 0.62, 1.25); bun.position.set(6.6 + i * 1.9, 11.78, -1.9); g.add(bun);
        box(g, mat("#7a3d22"), 6.6 + i * 1.9, 11.38, -1.9, 1.8, 0.35, 1.8);
      } else for (const x of [6.4, 9.6]) {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.2, 0.18, 20), BM.white); plate.position.set(x, 11.22, -1.8); g.add(plate);
        const flat = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.24, 18), bread); flat.position.set(x - 0.1, 11.42, -1.95); g.add(flat);
        for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.85, 4, 8), meat); c.rotation.x = Math.PI / 2; c.position.set(x - 0.72 + i * 0.36, 11.7, -1.75); g.add(c); }
        const ajvar = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 6), mat("#c8401e")); ajvar.scale.y = 0.55; ajvar.position.set(x + 1.0, 11.38, -1.2); g.add(ajvar);
        const onion = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 5), mat("#f3eee2")); onion.scale.y = 0.5; onion.position.set(x - 0.6, 11.38, -0.85); g.add(onion);
      }
      for (const [x, col] of [[12.0, "#d33a2a"], [12.8, "#e8b93a"]]) { const sq = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.35, 2.2, 8), mat(col)); sq.position.set(x, 12.25, -1.8); g.add(sq); }
    }
    // ---- quadri e insegne alle pareti ----
    const wallArt = bar.venue ? [[bar.name.toUpperCase()], [bar.street.split(" ").slice(0, 3).join(" ").toUpperCase()]] : bar.id === "osteria" || bar.id === "stronza" ? [["VINI", "DEL", "FRIULI"], ["BON", "VIN"]] : bar.id === "torriani" ? [["CAFFÈ", "E AMICI"], ["UDINE", "SPRITZ"]] : [["ŽIVJELI!"], ["CEVAPCICI", "JELEN", "SLIVOVICA"]];
    addSign(g, wallArt[0], 9, 7, -30.35, 19.5, 3, { rotY: Math.PI / 2, bg: "#2a1a12", border: "#c79a4e", color: "#f1ddb8", w: 256, h: 200, font: "Georgia, serif", scale: 0.8 });
    addSign(g, wallArt[1], 9, 7, 30.35, 19.5, 3, { rotY: -Math.PI / 2, bg: bar.accent, border: "#e0b25e", color: "#f8e7c2", w: 256, h: 200, font: "Georgia, serif", scale: 0.85 });
    addSign(g, wallArt[1], 9, 7, -30.35, 19.5, 15, { rotY: Math.PI / 2, bg: bar.accent, border: "#e0b25e", color: "#f8e7c2", w: 256, h: 200, font: "Georgia, serif", scale: 0.8 });

    const vdeco = bar.venue ? decorateVenue(g, bar, { THREE, box, mat, addSign, proceduralTexture, BM }) : null;
    // Con una sala modellata restano solo persone, bicchieri, insegna del locale e bottiglie: il resto si nasconde quando è pronta.
    const modelled=STANZE[bar.name],shell=modelled?g.children.filter(o=>!o.userData.arms&&!o.userData.stay):[];
    shelves.build(g);
    const furniture = decor.furnish(g, bar, vdeco ? vdeco.seats || [] : []);
    // ---- luci dell'interno: calde ma non arancioni, così legni e colori si distinguono ----
    g.add(new THREE.HemisphereLight("#fff1df", "#4a3626", 1.75));
    const key = new THREE.PointLight("#ffe3bd", 330, 130, 1.45); key.position.set(-4, 25, 12); g.add(key);
    const back = new THREE.PointLight("#ffcf98", 120, 90, 1.55); back.position.set(4, 19, -10); g.add(back);
    const tint = new THREE.PointLight(bar.color, 34, 60, 1.7); tint.position.set(20, 12, 10); g.add(tint);

    if(modelled)(roomModels??=createRooms(THREE)).dress(g,bar.name,shell);
    g.userData = { furniture, bar, friends, tender, toast: 0, served: 0, spin: vdeco ? vdeco.spin : [] };
    return g;
  }

  // Durante il caricamento si disegna una sala fuori scena: gli effetti dei locali sono pronti alla prima visita.
  function warm(draw) {
    const inter = buildInterior(BARS[0]), was = playerFig.visible, at = camera.position.clone(), turn = camera.quaternion.clone();
    barScene.add(inter, playerFig); playerFig.visible = true;
    camera.position.set(0, 19, 27); camera.lookAt(0, 10, -4); camera.updateMatrixWorld(true); barScene.updateMatrixWorld(true);
    try { draw(barScene); } finally {
      interiorCache.set(BARS[0].id, inter); barScene.remove(inter); scene.add(playerFig); playerFig.visible = was;
      camera.position.copy(at); camera.quaternion.copy(turn); camera.updateMatrixWorld(true);
    }
  }
  function getInterior(bar) {
    if (!interiorCache.has(bar.id)) interiorCache.set(bar.id, buildInterior(bar));
    return interiorCache.get(bar.id);
  }

  // ============================================================
  // AVATAR A PIEDI E INTERFACCIA (prompt, hint, overlay locali)
  // ============================================================
  const playerFig = createPersonFigure({ model: 3, canSit:true, jacket: "#f0a93a", pants: "#27364a", hair: "#2f2219", skin: "#d9a889" });
  const snackGeo=new THREE.BoxGeometry(1.48,.63,1.04);
  const stool=new THREE.Mesh(new THREE.CylinderGeometry(1.86,1.52,4.2,12),servingMat("#674431"));
  let guardUntil=0;
  ctx.rigid?.(playerFig, "dritto"); playerFig.visible = false; scene.add(playerFig); playerFig.scale.setScalar(PERSON_K);
  const footShadow = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.55 }));
  footShadow.rotation.x = -Math.PI / 2; footShadow.position.y = 0.28; footShadow.visible = false; scene.add(footShadow); footShadow.scale.setScalar(PERSON_K + 0.15);
  const FK = PERSON_K + 0.07; // la camera a piedi si avvicina in proporzione

  const foot = { on: false, inside: null, x: 0, y: 0, angle: 0, booze: 0, walked: 0, phase: 0, anim: 0, soberTold: false, uiT: 0 };
  G.walker = foot; // le mappe mostrano il personaggio quando è a piedi
  const footKeys = { ShiftLeft: 1, ShiftRight: 1, KeyW: 1, ArrowUp: 1, KeyS: 1, ArrowDown: 1, KeyA: 1, ArrowLeft: 1, KeyD: 1, ArrowRight: 1 };
  const keys = Object.create(null);
  const visits=entrances(M),rooms=new Map();
  function stalls(){
    const f=window.TaxiPedFurniture?.fountain;
    return f&&window.GttArcade.cityEnabled()&&window.taxi3d.marketOpen&&
      Math.abs(foot.x-f.x)<36&&Math.abs(foot.y-f.y-22)<19;
  }
  const goodsHere=()=>use.riding?"bus":events.menu().length?"event":talk.menu().length?"talk":stalls()?"stalls":use.stop()?"bus":"";
  function products(type){
    if(type==="bus")return use.menu();
    if(type==="event")return events.menu();
    if(type==="talk")return talk.menu();
    if(type==="garage")return T.LIVERIES.map(l=>({
      label:l.name+(T.save.livery===l.id?" ✓":T.save.liveries.includes(l.id)?"":" · "+l.cost+" cr"),
      use:()=>T.selectLivery(l.id)?"Livrea applicata: "+l.name:"Crediti insufficienti"
    })).concat({label:"Ripara · 5 cr",use(){
      if((G.run.cond??100)>=100&&!G.player.dmg)return "Taxi già in ordine";
      if(!T.spendCredits(5))return "Crediti insufficienti";
      G.run.cond=100;Object.assign(G.player,{dmg:0,pull:0,crashCd:0,brokenMirrors:0,impact:null});
      G.run.repairPaid=0;G.run.repairT=0;return "Taxi riparato";
    }});
    if(type==="casa"||type==="hotel")return [{label:"Riposa · recupera lucidità",use(){
      foot.booze=G.tipsy=0;foot.soberTold=true;return "Riposo completato";
    }}];
    if(type==="market"||type==="stalls"){
      return (type==="market"?["Acqua","Panino"]:["Mela","Frico"]).map((name,i)=>({
        label:name+" · "+(i+1)+(G.run?.free?" €":" cr"),use(){
          const f=G.run?.free;
          if(f){ // in guida libera si mangia subito
            if(f.cash<i+1)return "Servono "+(i+1)+" €";
            f.cash-=i+1;f.health=Math.min(100,f.health+12+14*i);f.stamina=100;if(f.health>=90)f.wounds=0;foot.booze=Math.max(0,foot.booze-.15);
            return name+" · salute +"+(12+14*i);
          }
          if(!G.run||G.run.practice)return "Acquisti disponibili durante il turno";
          if(G.run.snack)return "Hai già una merenda per il prossimo cliente";
          if(!T.spendCredits(i+1))return "Crediti insufficienti";
          G.run.snack={name,bonus:3+2*i};return name+" · +"+G.run.snack.bonus+" € alla prossima consegna";
        }
      }));
    }
    return [];
  }
  function options(type){
    return products(type).map((a,i)=>`${i+1} ${a.label}`).join("   /   ");
  }
  function roomInfo(){
    const {name,id}=foot.inside;
    const choices=options(id.slice(5));
    roomHint.textContent=name+" · WASD cammina · F schermo · E esci"+
      (choices?`  |  ${T.save.credits} cr · ${choices}`:"");
  }
  let exploring=false,ix=0,iz=17,heading=0;
  function exploreBar(enabled){
    exploring=enabled;ix=0;iz=17;heading=0;
    playerFig.visible=!enabled;
    roomHint.textContent="WASD · visita il locale   /   N · torna al banco   /   E · esci";
    roomHint.classList.toggle("hidden",!enabled);
    for(const k in keys)keys[k]=false;
  }
  const roomHint=document.createElement("div");
  roomHint.style.cssText="width:max-content;max-width:90%;white-space:normal;text-align:center;line-height:1.55";
  roomHint.className="foot-hint hidden";document.getElementById("app").append(roomHint);
  function visit(){
    if(!window.GttArcade.cityEnabled())return;
    return visits.find(v=>Math.hypot(v.x-foot.x,v.y-foot.y)<(v.street?48:38));
  }
  function enterRoom(v){
    if(!rooms.has(v.type))rooms.set(v.type,room(v));
    const r=rooms.get(v.type);
    r.reset(v.name);
    if (!calmMotion.matches) { veil.style.transition = "none"; veil.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => veilTo(0, 450))); doorSound(true); }
    foot.inside={id:"room:"+v.type,name:v.name,room:r,door:{x:foot.x,y:foot.y},ry:0};
    barScene.add(r.group);playerFig.visible=false;hidePrompt();
    roomInfo();
    document.documentElement.classList.add("inside-bar");
    for(const k in keys)keys[k]=false;
  }
  const footCamPos = new THREE.Vector3(), footCamGoal = new THREE.Vector3(), footRay = new THREE.Raycaster();
  let footCamYaw = 0, footCamReady = false, footRayT = 0, footRayLen = 0;
  // Camera libera: trascina con il mouse per guardarti intorno.
  let orbit = 0, dragX = null;
  renderer.domElement.addEventListener("pointerdown", (e) => { if (G.onFoot && !foot.inside) dragX = e.clientX; });
  addEventListener("pointermove", (e) => { if (dragX === null) return; orbit += (e.clientX - dragX) * 0.006; if (use.riding) { orbit = 0; use.drag((e.clientX - dragX) * 0.006); } dragX = e.clientX; });
  addEventListener("pointerup", () => { dragX = null; });
  const camBoxes = BARS.map(b => ({ x: b.x, y: b.y, ry: b.ry, hw: b.hw + 0.8, hd: b.hd + 1.6 }));

  const app = document.getElementById("app");
  const footHint = document.createElement("div");
  footHint.className = "foot-hint hidden";
  footHint.innerHTML = "<span><b>WASD / Frecce</b> cammina</span><span><b>Shift</b> corri</span><span><b>Trascina</b> guarda intorno</span><span><b>F</b> pugno</span><span><b>E</b> parla / entra / torna al taxi</span><span><b>P</b> pausa</span>";
  app.append(footHint);

  const promptEl = document.createElement("div");
  promptEl.className = "interact-prompt hidden";
  app.append(promptEl);

  const barUi = document.createElement("div");
  barUi.className = "bar-ui hidden";
  barUi.innerHTML = `
    <div class="bar-head">
      <div class="bar-title-wrap">
        <div class="bar-kicker">LOCALE DI UDINE · VIA / PIAZZA</div>
        <h3 class="bar-name"></h3>
        <div class="bar-street"></div>
      </div>
      <button class="btn btn-small bar-exit" type="button">ESCI <span class="key-badge">E</span></button>
    </div>
    <div class="bar-menu panel">
      <div class="bar-menu-title">AL BANCO</div>
      <div class="bar-menu-list"></div>
      <div class="bar-order-msg"></div>
    </div>
    <aside class="bar-side">
      <div class="panel bar-friends-card">
        <div class="bar-card-title">IN COMPAGNIA</div>
        <div class="bar-friends-list"></div>
        <div class="bar-quote"></div>
      </div>
      <div class="panel bar-booze-card">
        <div class="bar-booze-line"><span>TASSO BRILLO</span><span class="bar-booze-val">0%</span></div>
        <div class="bar-booze-track"><div class="bar-booze-fill"></div></div>
        <div class="bar-booze-hint"></div>
      </div>
      <div class="panel bar-collection-card">
        <div class="bar-card-title">LOCALI DI UDINE</div>
        <div class="bar-collection-list"></div>
        <div class="bar-collection-foot"></div>
      </div>
    </aside>`;
  app.append(barUi);
  const barUiEls = {
    name: barUi.querySelector(".bar-name"), street: barUi.querySelector(".bar-street"),
    menu: barUi.querySelector(".bar-menu-list"), exit: barUi.querySelector(".bar-exit"),
    msg: barUi.querySelector(".bar-order-msg"), friends: barUi.querySelector(".bar-friends-list"),
    quote: barUi.querySelector(".bar-quote"), boozeVal: barUi.querySelector(".bar-booze-val"),
    boozeFill: barUi.querySelector(".bar-booze-fill"), boozeHint: barUi.querySelector(".bar-booze-hint"),
    collection: barUi.querySelector(".bar-collection-list"), collFoot: barUi.querySelector(".bar-collection-foot"),
  };
  barUiEls.exit.addEventListener("click", () => { if (G.state === "playing" && foot.inside) exitBar(); });
  if(window.TAXI_TOUCH){
    const visitButton=document.createElement("button");
    visitButton.className="btn btn-small bar-exit";visitButton.textContent="ESPLORA";
    visitButton.onclick=()=>{if(G.state==="playing"&&foot.inside&&!foot.inside.room)exploreBar(true);};
    barUiEls.exit.before(visitButton);
  }

  function renderBarMenu(bar) {
    barUiEls.name.textContent = bar.name;
    barUiEls.street.textContent = bar.street + " · " + bar.tag;
    barUiEls.menu.replaceChildren();
    for (const item of bar.menu) {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "bar-item" + (item.alc > 0 ? " alc" : ""); btn.dataset.id = item.id;
      btn.innerHTML = '<span class="bar-item-main"><span class="bar-item-label"></span><span class="bar-item-desc"></span></span><span class="bar-item-side"><span class="bar-item-price"></span><span class="bar-item-alc"></span></span>';
      btn.querySelector(".bar-item-label").textContent = item.label;
      btn.querySelector(".bar-item-desc").textContent = item.desc;
      btn.querySelector(".bar-item-price").textContent = "€ " + item.price.toFixed(2).replace(".", ",");
      btn.querySelector(".bar-item-alc").textContent = item.alc > 0 ? "alcolico" : "analcolico";
      btn.addEventListener("click", () => orderItem(bar, item));
      barUiEls.menu.append(btn);
    }
    barUiEls.friends.replaceChildren();
    for (const name of bar.friends) {
      const chip = document.createElement("span"); chip.className = "friend-chip"; chip.textContent = name; barUiEls.friends.append(chip);
    }
    barUiEls.quote.textContent = bar.intro;
    barUiEls.msg.textContent = "";
  }

  function updateBarUI() {
    const bar = foot.inside; if (!bar) return;
    const pct = Math.min(100, Math.round(foot.booze * 100));
    barUiEls.boozeVal.textContent = pct + "%";
    barUiEls.boozeFill.style.width = pct + "%";
    barUiEls.boozeFill.className = "bar-booze-fill" + (foot.booze > 0.45 ? " high" : foot.booze > 0.06 ? " mid" : "");
    if (foot.booze <= 0.06) barUiEls.boozeHint.textContent = "Sobrio: puoi tornare al taxi.";
    else barUiEls.boozeHint.textContent = "Brillo: puoi guidare, ma vedrai doppio. Per smaltire cammina (~" + Math.max(1, Math.round(foot.booze * 83)) + " m a piedi).";
    let visited = 0;
    barUiEls.collection.replaceChildren();
    for (const b of BARS) {
      const ok = !!barSave.visited[b.id];
      if (ok) visited++;
      const row = document.createElement("div");
      row.className = "bar-coll-row" + (ok ? " done" : "") + (b.id === bar.id ? " here" : "");
      row.innerHTML = '<span class="bar-coll-dot"></span><span class="bar-coll-name"></span><span class="bar-coll-mark"></span>';
      row.querySelector(".bar-coll-dot").style.background = b.color;
      row.querySelector(".bar-coll-name").textContent = b.short + " · " + b.street;
      row.querySelector(".bar-coll-mark").textContent = ok ? "✓" + (barSave.orders[b.id] ? " ×" + barSave.orders[b.id] : "") : "—";
      barUiEls.collection.append(row);
    }
    barUiEls.collFoot.textContent = visited + "/" + BARS.length + " locali scoperti · " + barSave.sips + " ordinazioni · crediti " + Math.floor(T.save.credits);
  }

  function orderItem(bar, item) {
    if (!foot.inside || foot.inside.id !== bar.id) return;
    // Si paga con i crediti dell'officina; a tasche vuote gli amici offrono una volta per visita.
    const paid = T.spendCredits(item.price);
    if (!paid && foot.treated) {
      barUiEls.msg.textContent = "Non hai abbastanza crediti (" + Math.floor(T.save.credits) + "). Chiudi un turno e torna.";
      return;
    }
    if (!paid) foot.treated = true;
    if (item.alc > 0) {
      foot.booze = Math.min(1.25, foot.booze + item.alc);
      foot.soberTold = false;
      G.tipsy = Math.min(1, foot.booze);
      T.hooks.onDrink?.(bar, item);
    }
    barSave.visited[bar.id] = true;
    barSave.orders[bar.id] = (barSave.orders[bar.id] || 0) + 1;
    barSave.sips++; writeBarSave();
    barUiEls.quote.textContent = item.alc > 0 ? bar.cheers : bar.sober;
    barUiEls.msg.textContent = (paid ? "Pagato € " + Math.ceil(item.price) : "Offerto dagli amici") + " · " + item.label + (item.alc > 0 ? " · +" + Math.round(item.alc * 100) + "% brillo" : " · analcolico, resta sobrio");
    const inter = interiorCache.get(bar.id);
    if (inter) {
      inter.userData.toast = 2.8;
      const colors = { vino: "#7a1f2b", grappa: "#e9e2cf", slivovica: "#efe0b0", spritz: "#ff8a2a", birra: "#e0a53a", caffe: "#efe6da", bibita: "#ffb347" };
      const col = colors[item.id] || "#d9a154";
      const food=!colors[item.id]&&!item.alc;
      const gl = food ? new THREE.Mesh(snackGeo, servingMat(col)) : decor.glass(col);
      inter.userData.order={gl,food};
      T.audio.mix?.tone(1570,1260,.28,.05,.22,.52,T.audio.mix.buses.fx);
      const k = inter.userData.served++;
      gl.position.set(-16.5 + (k % 9) * 1.5, 11.73, 0.35); gl.scale.setScalar(0.8);
      inter.add(gl);
    }
    updateBarUI();
  }

  function updateInterior(dt, t) {
    const bar = foot.inside; if (!bar) return;
    const inter = interiorCache.get(bar.id); if (!inter) return;
    const ud = inter.userData;
    for (const sp of ud.spin) sp.rotation.y += dt * 0.9;
    if (ud.toast > 0) ud.toast = Math.max(0, ud.toast - dt * 1.1);
    const toast = Math.sin(Math.min(1, ud.toast/1.65) * Math.PI);
    const mix=T.audio.mix,ultra=["ultra","extreme"].includes(window.taxi3d?.quality);
    const dance=mix&&mix.bar===bar ? .5+.5*Math.cos((mix.time-mix.beat)*mix.bpm*Math.PI/30):0;
    playerFig.userData.guard=0;
    foot.arrive = Math.max(0, (foot.arrive || 0) - dt);
    ud.furniture?.frame(dt, t);
    const seatK = foot.arrive > 0 ? 0 : 1;
    playerFig.userData.sit=ultra&&seatK?1:0;stool.visible=ultra;
    playerFig.userData.cheer=toast*1.52;
    if(ud.order&&ultra){
      const {gl,food}=ud.order;
      const pass=THREE.MathUtils.smoothstep(2.8-ud.toast,.1,1.1);
      const sip=toast**1.5;
      gl.position.set(-1.5-pass*3.3+1.6*pass*(1-sip),11.9-2.65*pass+1.01*sip,-6+pass*10+sip*3.75);
      gl.rotation.x=food?0:-.92*sip;
      if(!ud.toast){gl.visible=false;inter.remove(gl);ud.order=null;}
    }
    ud.friends.forEach((f, i) => {
      const fig = f.fig, u = fig.userData;
      u.cheer = toast;
      u.dance=dance*(i%2 ? .84 : .42);
      fig.rotation.z = Math.sin(t * 1.2 + f.phase) * 0.025;
      fig.position.y = 0.1 + Math.sin(t * 1.5 + i) * 0.1;
      u.arms.forEach((arm, k) => {
        const cheer = (k === 0 ? 1 : 0.45) * toast * 0.95;
        arm.rotation.z = f.base[k] + Math.sin(t * 1.6 + i * 1.3 + k) * 0.05 + cheer;
      });
    });
    const tu = ud.tender.userData;
    tu.greet=ud.toast>1.6 ? .97+.42*Math.sin(ud.toast*17) : 0;
    // Il barista: a ogni ordinazione va allo scaffale, prende la bottiglia e torna al banco.
    const work = ud.toast > 0 ? 1 - ud.toast / 2.8 : 0, trip = work > 0 && work < 0.62 ? Math.sin(work / 0.62 * Math.PI) : 0;
    ud.tender.position.x = -1.5 + Math.sin(t * 0.7) * 1.2 * (1 - trip) + trip * 4.5;
    ud.tender.position.z = -8.6 - trip * 4.6;
    const facing = -Math.PI / 2 + (work > 0 && work < 0.36 ? Math.PI : 0);
    ud.tender.rotation.y += Math.atan2(Math.sin(facing - ud.tender.rotation.y), Math.cos(facing - ud.tender.rotation.y)) * Math.min(1, dt * 9);
    tu.arms.forEach((arm, k) => { arm.rotation.z = Math.sin(t * 1.4 + k * 2) * 0.08 + (k === 0 ? Math.max(0, Math.sin(t * 0.6)) * 0.35 : 0); });
    const tipsy = Math.min(1, foot.booze);
    playerFig.rotation.z = Math.sin(t * 1.9) * 0.055 * tipsy;
    playerFig.position.y = 0.1 + Math.sin(t * 1.3) * 0.06;
    if (!playerFig.userData.canWalkIn) playerFig.userData.canWalkIn = true;
    const k = foot.arrive > 0 ? 1 - foot.arrive / ARRIVE : 1, e = Math.min(1, k * 1.12), walk = e * e * (3 - 2 * e);
    playerFig.position.x = -1.2 + (-4.8 + 1.2) * walk; playerFig.position.z = 21.5 + (9.4 - 21.5) * walk;
    playerFig.rotation.y = Math.PI / 2 + (walk < 1 ? 0.28 * Math.sin(walk * Math.PI) : 0);
    barUi.classList.toggle("arriving", foot.arrive > 0.55);
  }

  let promptKey = "";
  function hidePrompt() { promptKey = ""; promptEl.classList.add("hidden"); }
  function currentTarget() {
    let nearBar = null, bestBar = Infinity;
    for (const b of BARS) {
      const d = Math.hypot(foot.x - b.door.x, foot.y - b.door.y);
      if (d < b.doorR && d < bestBar) { bestBar = d; nearBar = b; }
    }
    const p = G.player, dTaxi = Math.hypot(foot.x - p.x, foot.y - p.y);
    const dTab = Math.hypot(foot.x - TAB.door.x, foot.y - TAB.door.y);
    if (dTab < TAB.doorR && dTab < bestBar && !(dTaxi < 24 && dTaxi < dTab)) return { type: "tab" };
    if (nearBar && (!(dTaxi < 24) || bestBar / nearBar.doorR <= dTaxi / 24)) return { type: "bar", bar: nearBar };
    const person = errands.target(foot);
    if (person && !(dTaxi < 12)) return { type: "npc", npc: person };
    if (G.witness && Math.hypot(G.witness.x - foot.x, G.witness.y - foot.y) < 13) return { type: "do", label: G.run?.free?.cash >= 10 ? "Convinci il testimone · 10 €" : "Prova a convincere il testimone", run: calmWitness };
    const happening = events.target();
    if (happening) return { type: "do", ...happening };
    const thing = use.target();
    if (thing && !(dTaxi < 24 && dTaxi < 14 + thing.d)) return { type: "use", thing };
    if (dTaxi < 24) return { type: "taxi" };
    // Un passante tranquillo a portata di voce.
    let ped = null, reach = 10;
    for (const pd of G.peds) { const d = Math.hypot(pd.x - foot.x, pd.y - foot.y); if (d < reach && window.GttPassanti.calm(pd) && !pd.talkTo) { reach = d; ped = pd; } }
    if (ped) return { type: "ped", ped };
    return null;
  }
  function updatePrompt() {
    if (use.riding) { promptKey = "bus"; promptEl.className = "interact-prompt"; const t = use.prompt(); if (promptEl.textContent !== t) promptEl.textContent = t; return; }
    if (use.act) { if (promptKey) hidePrompt(); return; }
    const target = (G.onFoot && !foot.inside && G.state === "playing") ? currentTarget() : null;
    const v=G.onFoot&&!foot.inside&&G.state==="playing"&&visit();
    const goods=target&&target.type!=="do"||!target?(G.onFoot&&!foot.inside&&G.state==="playing"?goodsHere():""):"";
    // Sul telefono le scelte sono già pulsanti: niente testo doppio.
    if(window.TAXI_TOUCH&&(goods==="talk"||goods==="event"||goods==="bus"&&!use.ride)){if(promptKey)hidePrompt();return;}
    if(goods==="talk"||goods==="event"){
      promptKey=goods;promptEl.className="interact-prompt";
      const t=(goods==="talk"?"Passante":"Decidi")+"   |   "+options(goods);if(promptEl.textContent!==t)promptEl.textContent=t;return;
    }
    if(goods==="stalls"){
      promptKey="stalls";promptEl.className="interact-prompt";
      promptEl.textContent="Mercato · "+options("stalls");return;
    }
    if(v&&!target&&window.TAXI_TOUCH){if(promptKey)hidePrompt();return;} // c'è già il pulsante ENTRA
    if(v&&(!target||target.type==="taxi")){
      promptKey="visit";promptEl.className="interact-prompt";promptEl.textContent="N · Entra · "+v.name+(target?"   /   E · Taxi":"");return;
    }
    if (!target) { if (promptKey) hidePrompt(); return; }
    if (target.type === "use" && target.thing.kind === "pensilina") {
      promptKey = "stop"; promptEl.className = "interact-prompt";
      const t = use.ride ? "Fermata · il tuo autobus sta arrivando" : "Autobus · " + (G.run?.free ? "1,50 €" : "1 credito") + "   |   " + options("bus");
      if (promptEl.textContent !== t) promptEl.textContent = t; return;
    }
    let key, cls = "interact-prompt", html;
    if (target.type === "do") {
      key = "do:" + target.label;
      html = '<span class="key-badge">E</span><span>' + target.label + "</span>";
    } else if (target.type === "use") {
      key = "use:" + target.thing.prop.id;
      html = '<span class="key-badge">E</span><span>' + target.thing.label + "</span>";
    } else     if (target.type === "tab") {
      key = "tab";
      html = '<span class="key-badge">E</span><span>Entra · <b>Bar Tabaccheria Manhattan</b></span>';
    } else if (target.type === "bar") {
      key = "bar:" + target.bar.id;
      html = '<span class="key-badge">E</span><span>Entra · <b>' + target.bar.name + "</b></span>";
    } else if (target.type === "npc") {
      key = "npc:" + target.npc.name;
      html = '<span class="key-badge">E</span><span>Parla con <b>' + target.npc.name + "</b></span>";
    } else if (target.type === "ped") {
      key = "ped"; html = '<span class="key-badge">E</span><span>Parla</span>';
    } else if (foot.booze > 0.06) {
      key = "taxi:no"; cls += " warn";
      html = '<span class="key-badge">E</span><span>Torna al taxi <em>· sei brillo: vedrai doppio</em></span>';
    } else {
      key = "taxi:ok";
      html = '<span class="key-badge">E</span><span>Torna al taxi</span>';
    }
    if (key === promptKey) return;
    promptKey = key; promptEl.className = cls; promptEl.innerHTML = html;
  }

  // ============================================================
  // LOGICA A PIEDI: uscita/rientro taxi, ingresso locali, camera
  // ============================================================
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function animateFoot(fig, moving, t) {
    const u = fig.userData;
    const swing = moving ? Math.sin(foot.phase) * 0.62 : 0;
    u.legs[0].rotation.z = swing; u.legs[1].rotation.z = -swing;
    const base = u.baseArmZ || (u.baseArmZ = u.arms.map(a => a.rotation.z));
    const idle = moving ? 0 : Math.sin(t * 1.5) * 0.03;
    u.arms[0].rotation.z = base[0] - swing * 0.7 + idle;
    u.arms[1].rotation.z = base[1] + swing * 0.7 - idle;
  }

  function startOnFoot() {
    if (G.onFoot || G.state !== "playing" || !G.run) return false;
    const p = G.player;
    if (p.plunge) { showToast("Aspetta: ti stanno ripescando.", "bad"); return false; }
    if (Math.abs(p.speed || 0) > 16) { showToast("Ferma il taxi per scendere (E).", "bad"); return false; }
    if (p.onBridge && (p.lift || 0) > 2) { showToast("Non puoi scendere sul ponte: aspetta di essere a terra.", "bad"); return false; }
    const ca = Math.cos(p.angle), sa = Math.sin(p.angle);
    const end = window.GttMobility.own(G)[0] + 10.6; // dietro e davanti al mezzo: il bus è più lungo
    const candidates = [
      [p.x - sa * 15, p.y + ca * 15],
      [p.x + sa * 15, p.y - ca * 15],
      [p.x - ca * end, p.y - sa * end],
      [p.x + ca * end, p.y + sa * end],
    ];
    const spot = candidates.find(([x, y]) => !M.collideBuildings(x, y, 2.8)) || candidates[0];
    let nx = clamp(spot[0], M.X0 + 30, M.X1 - 30), nz = clamp(spot[1], M.Y0 + 30, M.Y1 - 30);
    for (let it = 0; it < 3; it++) {
      let pushed = false;
      const bb = barBlocked(nx, nz, 2.8);
      if (bb) { nx += bb.nx * bb.push; nz += bb.ny * bb.push; pushed = true; }
      const bh = M.collideBuildings(nx, nz, 2.8);
      if (bh) { nx += bh.nx * bh.push; nz += bh.ny * bh.push; pushed = true; }
      if (!pushed) break;
    }
    // La sbornia resta: chi scende brillo è ancora brillo.
    foot.x = nx; foot.y = nz; foot.angle = p.angle; foot.booze = G.tipsy > 0.06 ? G.tipsy : 0; foot.walked = 0; foot.phase = 0;
    foot.inside = null; foot.soberTold = false;
    T.setOnFoot(true);
    foot.on = true;
    for (const k in keys) keys[k] = false;
    promptKey = ""; hidePrompt();
    playerFig.visible = true;
    playerFig.position.set(foot.x, 0.06, foot.y);
    playerFig.rotation.set(0, -foot.angle, 0);
    footShadow.visible = true; footShadow.position.set(foot.x, 0.28, foot.y);
    footCamYaw = foot.angle; footCamReady = false;
    document.documentElement.classList.add("onfoot-mode");
    document.documentElement.classList.remove("inside-bar");
    footHint.classList.remove("hidden");
    G.camera.x = foot.x; G.camera.y = foot.y;
    showToast(G.run.free?.ride?"Mezzo lasciato · T per tornare al taxi":"Sei sceso dal taxi. Raggiungi un locale col segnalino luminoso e premi E!", "info");
    return true;
  }

  function enterTaxi() {
    if (G.state !== "playing" || foot.inside || !foot.on) return false;
    const p = G.player, d = Math.hypot(foot.x - p.x, foot.y - p.y);
    if (d >= 24) return false;
    const booze = foot.booze > 0.06 ? Math.min(1, foot.booze) : 0;
    G.tipsy = booze;
    if (booze) showToast("Guidi da brillo (" + Math.round(booze * 100) + "%): vedi doppio, vai piano!", "bad");
    G.camera.x = p.x; G.camera.y = p.y;
    if (ctx.resetCamera) ctx.resetCamera();
    T.setOnFoot(false);
    footCamReady = false;
    return true;
  }

  // ---------- ingresso e uscita animati ----------
  // Avvicinamento alla porta, dissolvenza, camminata fino al banco con la camera che segue.
  const veil = document.createElement("div"); veil.id = "door-veil"; document.getElementById("app").append(veil);
  const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const veilTo = (v, ms) => { veil.style.transition = "opacity " + ms + "ms ease"; veil.style.opacity = v; };
  let approach = null;
  const doorSound = (open) => { if (!T.audio.mix?.effect(open ? "door-open" : "door-close", 0.24)) T.audio.thud?.(0.25); };
  function approachBar(bar) {
    if (!G.onFoot || foot.inside || G.state !== "playing" || approach) return false;
    if (calmMotion.matches) return enterBar(bar);
    // Punto sulla soglia: dalla porta un passo verso il locale.
    const dx = Math.sin(bar.ry), dz = Math.cos(bar.ry), d = Math.min(5, Math.max(2, bar.hd - 1));
    approach = { bar, t: 0, fx: foot.x, fy: foot.y, tx: bar.door.x - dx * d, ty: bar.door.y - dz * d, angle: Math.atan2(-dz, -dx) };
    hidePrompt(); for (const k in keys) keys[k] = false;
    return true;
  }
  function updateApproach(dt) {
    const a = approach; if (!a) return false;
    if (!G.onFoot || G.state === "menu") { approach = null; veilTo(0, 0); return false; }
    if (G.state !== "playing") return true;
    const T0 = Math.max(0.55, Math.min(1.5, Math.hypot(a.tx - a.fx, a.ty - a.fy) / 13));
    a.t += dt;
    const k = Math.min(1, a.t / T0), e = k * k * (3 - 2 * k);
    const nx = a.fx + (a.tx - a.fx) * e, ny = a.fy + (a.ty - a.fy) * e;
    const want = k < 0.7 ? Math.atan2(a.ty - a.fy, a.tx - a.fx) : a.angle, da = Math.atan2(Math.sin(want - foot.angle), Math.cos(want - foot.angle));
    foot.angle += da * Math.min(1, dt * 7); foot.x = nx; foot.y = ny;
    if (!a.opened && k > 0.5) { a.opened = true; doorSound(true); }
    if (!a.dark && a.t > T0 - 0.28) { a.dark = true; veilTo(1, 260); }
    if (a.t > T0 + 0.05) { approach = null; enterBar(a.bar); }
    return true;
  }
  function enterBar(bar) {
    if (!G.onFoot || foot.inside || G.state !== "playing") return false;
    foot.inside = bar;
    foot.treated = false;
    const inter = getInterior(bar);
    barScene.add(inter);
    inter.add(playerFig); playerFig.scale.setScalar(1);
    inter.add(stool);stool.position.set(-4.8,2.1,9.4);
    playerFig.visible = true;
    playerFig.position.set(-1.2, 0.1, 21.5);
    playerFig.rotation.set(0, Math.PI / 2, 0);
    inter.userData.toast = 0; inter.userData.served = 0;
    inter.userData.furniture?.light(window.taxi3d?.hour != null ? window.taxi3d.hour < 6 || window.taxi3d.hour >= 18 : !!G.nightTint);
    foot.arrive = calmMotion.matches ? 0 : ARRIVE; veil.style.transition = "none"; veil.style.opacity = foot.arrive ? 1 : 0;
    if (foot.arrive) { requestAnimationFrame(() => requestAnimationFrame(() => veilTo(0, 420))); setTimeout(() => foot.inside && doorSound(false), 350); }
    barSave.visited[bar.id] = true;
    writeBarSave();
    renderBarMenu(bar);
    updateBarUI();
    barUi.classList.remove("hidden");
    hidePrompt(); footHint.classList.add("hidden");
    document.documentElement.classList.add("inside-bar");
    for (const k in keys) keys[k] = false;
    return true;
  }

  const ARRIVE = 1.9;
  function exitBar() {
    if (!foot.inside || G.state !== "playing") return false;
    foot.arrive = 0;
    if (!calmMotion.matches) { veil.style.transition = "none"; veil.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => veilTo(0, 380))); doorSound(true); if (!foot.inside.room) foot.leave = 0.55; }
    if(exploring)exploreBar(false);
    const bar = foot.inside, inter = interiorCache.get(bar.id);
    if(bar.room){
      barScene.remove(bar.room.group);roomHint.classList.add("hidden");
      foot.inside=null;playerFig.visible=true;footCamReady=false;
      document.documentElement.classList.remove("inside-bar");return true;
    }
    playerFig.userData.sit=playerFig.userData.cheer=0;
    if (inter) barScene.remove(inter);
    const dx = Math.sin(bar.ry), dz = Math.cos(bar.ry);
    foot.x = bar.door.x + dx * 6; foot.y = bar.door.y + dz * 6;
    for (let it = 0; it < 2; it++) {
      const bb = barBlocked(foot.x, foot.y, 2.8);
      if (bb) { foot.x += bb.nx * bb.push; foot.y += bb.ny * bb.push; }
    }
    foot.angle = Math.atan2(dz, dx);
    foot.inside = null;
    scene.add(playerFig); playerFig.scale.setScalar(PERSON_K);
    playerFig.visible = true;
    playerFig.position.set(foot.x, 0.06, foot.y);
    playerFig.rotation.set(0, -foot.angle, 0);
    footShadow.visible = true; footShadow.position.set(foot.x, 0.28, foot.y);
    footCamYaw = foot.angle; footCamReady = false;
    barUi.classList.add("hidden");
    document.documentElement.classList.remove("inside-bar");
    footHint.classList.toggle("hidden", G.state !== "playing");
    promptKey = "";
    return true;
  }

  function footInteract() {
    if (G.state !== "playing" || !G.onFoot) return false;
    if (foot.inside) return exitBar();
    if (tabOpen) { closeTab(); return true; }
    if (errands.dialogOpen()) { errands.close(); return true; }
    if (use.riding) return use.getOff();
    if (use.act) return true;
    const target = currentTarget();
    if (target?.type === "do") return target.run();
    if (target?.type === "use") return use.use(target.thing);
    if (!target) { showToast("Qui non c'è nulla: cerca una persona o un locale col segnalino luminoso.", "info"); return false; }
    if (target.type === "tab") { if (brawlOn) { showToast("Prima finisci la rissa!", "bad"); return false; } openTab(); return true; }
    if (target.type === "bar") return approachBar(target.bar);
    if (target.type === "npc") return errands.talk(target.npc);
    if (target.type === "ped") return talk.open(target.ped);
    return enterTaxi();
  }

  function cleanupFoot() {
    use.abort();
    if(exploring)exploreBar(false);
    if(foot.inside?.room){barScene.remove(foot.inside.room.group);roomHint.classList.add("hidden");}
    if (foot.inside) {
      const inter = interiorCache.get(foot.inside.id);
      if (inter) barScene.remove(inter);
      foot.inside = null;
    }
    if (playerFig.parent !== scene) scene.add(playerFig);
    playerFig.visible = false; footShadow.visible = false;
    errands.abort();
    closeTab(); clearBrawl();
    orbit = 0;
    foot.on = false; foot.booze = 0; foot.walked = 0; foot.phase = 0; foot.soberTold = false;
    for (const k in keys) keys[k] = false;
    hidePrompt();
    barUi.classList.add("hidden");
    footHint.classList.add("hidden");
    document.documentElement.classList.remove("onfoot-mode", "inside-bar");
    footCamReady = false;
  }

  function interactKey() {
    if (G.state !== "playing") return false;
    if (!G.onFoot) return startOnFoot();
    return footInteract();
  }

  let punchReady = 0;
  function footPunch() {
    if (G.state !== "playing" || !G.onFoot || foot.inside || errands.dialogOpen() || foot.anim < punchReady) return false;
    const s=G.run?.free;
    if(s?.equipped>=5)return false; // con un'arma in mano F spara o lancia
    if(s){
      if(s.down||s.jump||s.stamina<9)return false;
      s.stamina-=9;s.rest=.7;s.crouch=false;
    }
    punchReady = foot.anim + 0.5;
    playerFig.userData.punch = 0.5;
    // Il colpo arriva a metà del gesto, come nell'animazione: si valuta chi c'è davanti in quel momento.
    foot.strike=.17;
    return true;
  }

  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "")) return;
    const s=G.run?.free;
    if(s&&G.onFoot&&!foot.inside&&G.state==="playing"){
      if(s.down)return;
      if(!errands.dialogOpen()&&!G.modal&&!s.jump){
        if(e.code==="KeyX"||e.code==="KeyY")s.crouch=false;
        if(e.code==="KeyV")s.crouch=!s.crouch;
        if(e.code==="Space"&&s.stamina>=18){
          s.crouch=false;s.jump=.68;s.stamina-=18;s.rest=.85;
        }
      }
    }
    if (e.code === "KeyE") {
      if (G.state !== "playing") return;
      e.preventDefault(); interactKey(); return;
    }
    if(G.onFoot&&G.state==="playing"){
      if(/^Digit[1-5]$/.test(e.code)&&!e.metaKey&&!e.ctrlKey&&!tabOpen&&!errands.dialogOpen()){
        const type=foot.inside?.room?foot.inside.id.slice(5):!foot.inside?goodsHere():"";
        const item=products(type)[Number(e.code.slice(-1))-1];
        if(item){
          e.preventDefault();const result=item.use();if(result)showToast(result,"info");
          if(foot.inside)roomInfo();
          return;
        }
      }
      if(foot.inside&&!foot.inside.room&&e.code==="KeyN"&&window.GttArcade.cityEnabled()){
        exploreBar(!exploring);return;
      }
      if(exploring){if(footKeys[e.code]){keys[e.code]=true;e.preventDefault();}return;}
      if(foot.inside?.room){
        if(e.code==="KeyF")foot.inside.room.switch();
        if(footKeys[e.code]){keys[e.code]=true;e.preventDefault();}
        return;
      }
      if(!foot.inside&&e.code==="KeyN"&&!tabOpen&&!errands.dialogOpen()){
        const v=visit();if(v)enterRoom(v);return;
      }
    }
    if (e.code === "KeyF") { footPunch(); return; }
    if (!G.onFoot || foot.inside || G.state !== "playing") return;
    if(e.code==="KeyQ")guard();
    if (footKeys[e.code]) { keys[e.code] = true; e.preventDefault(); }
  });
  addEventListener("keyup", (e) => { if (footKeys[e.code]) keys[e.code] = false; });
  addEventListener("blur", () => { for (const k in keys) keys[k] = false; });

  // Ray 2D contro l'ingombro di un locale: serve a non far entrare la camera nei muri.
  function rayFootprint2D(x0, z0, x1, z1, b) {
    const c = Math.cos(b.ry), s = Math.sin(b.ry);
    const lx0 = (x0 - b.x) * c - (z0 - b.y) * s, lz0 = (x0 - b.x) * s + (z0 - b.y) * c;
    const lx1 = (x1 - b.x) * c - (z1 - b.y) * s, lz1 = (x1 - b.x) * s + (z1 - b.y) * c;
    const dx = lx1 - lx0, dz = lz1 - lz0;
    let tmin = 0, tmax = 1;
    for (const [p, d, half] of [[lx0, dx, b.hw], [lz0, dz, b.hd]]) {
      if (Math.abs(d) < 1e-6) { if (Math.abs(p) > half) return null; continue; }
      let t1 = (-half - p) / d, t2 = (half - p) / d;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
    return Math.max(0.02, tmin);
  }

  function updateCamera(dt) {
    const t = foot.anim;
    if(exploring){
      camera.position.set(ix,13.2,iz);camera.lookAt(ix+20*Math.sin(heading),11,iz-20*Math.cos(heading));
      camera.fov=71;camera.updateProjectionMatrix();return;
    }
    if(foot.inside?.room)return foot.inside.room.camera(camera);
    if (foot.inside) {
      // All'ingresso la camera parte dietro le spalle, bassa, e si alza fino all'inquadratura del banco.
      const k = foot.arrive > 0 ? 1 - foot.arrive / ARRIVE : 1, e = k * k * (3 - 2 * k), mix = (a, b) => a + (b - a) * e;
      camera.position.set(mix(-1.2, 0.8 + Math.sin(t * 0.22) * 1.6), mix(13.6, 19.2 + Math.sin(t * 0.35) * 0.35), mix(26.6, 27.2 + Math.cos(t * 0.19) * 0.4));
      camera.fov = mix(66, 62); camera.updateProjectionMatrix();
      camera.lookAt(mix(-1.5, -0.8 + Math.sin(t * 0.18) * 0.7), mix(10.4, 10.2), -4.5);
      return;
    }
    if (!foot.on) return;
    if (use.riding) { use.camera(camera, dt); footCamReady = false; return; }
    const tipsy = Math.min(1, foot.booze);
    if (!footCamReady) {
      footCamYaw = foot.angle;
      footCamPos.set(foot.x - Math.cos(foot.angle) * 27 * FK, 17.5 * FK, foot.y - Math.sin(foot.angle) * 27 * FK);
      footCamReady = true; footRayT = 0; footRayLen = Infinity;
    }
    const dy = Math.atan2(Math.sin(foot.angle - footCamYaw), Math.cos(foot.angle - footCamYaw));
    footCamYaw += dy * (1 - Math.exp(-5 * dt));
    const fx = Math.cos(footCamYaw + orbit), fz = Math.sin(footCamYaw + orbit);
    const back = 27 * FK, h = 17.5 * FK;
    const sway = Math.sin(t * 1.8) * 3.2 * tipsy;
    const bob = Math.abs(Math.sin(foot.phase)) * 0.45;
    footCamGoal.set(foot.x - fx * back - fz * sway, h + bob, foot.y - fz * back + fx * sway);
    let lim = 1;
    for (const b of camBoxes) {
      const th = rayFootprint2D(foot.x, foot.y, footCamGoal.x, footCamGoal.z, b);
      if (th !== null) lim = Math.min(lim, Math.max(0.14, th - 0.08));
    }
    if (lim < 1) {
      footCamGoal.x = foot.x + (footCamGoal.x - foot.x) * lim;
      footCamGoal.z = foot.y + (footCamGoal.z - foot.y) * lim;
      footCamGoal.y = 11.5 * FK + (footCamGoal.y - 11.5 * FK) * Math.max(0.45, lim);
    }
    const fdx = footCamGoal.x - foot.x, fdy = footCamGoal.y - 11.5 * FK, fdz = footCamGoal.z - foot.y;
    const fd = Math.hypot(fdx, fdy, fdz);
    footRayT -= dt;
    if (footRayT <= 0) {
      footRayT = 0.06;
      if (fd > 0.01) {
        footRay.set(new THREE.Vector3(foot.x, 11.5 * FK, foot.y), new THREE.Vector3(fdx / fd, fdy / fd, fdz / fd));
        footRay.far = fd + 2;
        // Anche tende, tavolini e insegne dei locali fermano la camera.
        const hit = footRay.intersectObjects([...(ctx.occluders || []), ...BARS.map(b => b.group)], true)[0];
        footRayLen = hit ? Math.max(3.5, hit.distance - 2.5) : fd + 5;
      }
    }
    if (fd > footRayLen && fd > 0.01) {
      const k = footRayLen / fd;
      footCamGoal.set(foot.x + fdx * k, Math.max(5.5, 11.5 * FK + fdy * k), foot.y + fdz * k);
    }
    footCamPos.lerp(footCamGoal, 1 - Math.exp(-9 * dt));
    camera.position.copy(footCamPos);
    const ground = (x, z) => window.Terrain ? Terrain.heightAt(x, z) : 0, base = ctx.loggiaLift(foot.x, foot.y) + skate.lift(foot.x, foot.y);
    const hillLift = ground(foot.x, foot.y) + base, behind = ground(camera.position.x, camera.position.z);
    // La camera segue il terreno sotto di sé e guarda il terreno davanti: niente vista schiacciata in salita.
    camera.position.y += base + Math.max(ground(foot.x, foot.y) * 0.25 + behind * 0.75, behind - 2);
    camera.fov = 55; camera.updateProjectionMatrix();
    const swell = tipsy > 0.02 ? Math.sin(t * 1.9) * 0.9 * tipsy : 0;
    camera.lookAt(foot.x + fx * 9 * FK - fz * sway * 1.3, 10.6 * FK + swell + (hillLift + ground(foot.x + fx * 9 * FK, foot.y + fz * 9 * FK) + base) / 2, foot.y + fz * 9 * FK + fx * sway * 1.3);
    // Se un muro costringe la camera addosso al giocatore, meglio "in soggettiva" che con la testa davanti all'obiettivo.
    const camDist = Math.hypot(camera.position.x - foot.x, camera.position.z - foot.y);
    const showFig = camDist > 9.5 * FK;
    if (playerFig.visible !== showFig) playerFig.visible = showFig;
    if (footShadow.visible !== showFig) footShadow.visible = showFig;
  }

  // I mezzi sono solidi per tutta la loro lunghezza, anche quando si sta fermi e sono loro a muoversi.
  const parkedAt = { x: 0, y: 0 };
  function offCars() {
    const Q = window.GttMobility, x0 = foot.x, y0 = foot.y;
    const out = (o, angle, sz) => { const h = Q.push(foot.x, foot.y, 1.7, o, angle, sz); if (h) { foot.x += h.nx * h.push; foot.y += h.ny * h.push; } };
    for (const c of G.traffic) if (!((c.lift || 0) > 6)) out(c, c.angle, Q.size(c));
    for (const c of G.rivals) if (!c.hidden) out(c, c.angle, Q.sizeOf());
    for (const c of ctx.parkedCars) {
      if (Math.abs(c.x - foot.x) > 18 || Math.abs(c.z - foot.y) > 18) continue;
      parkedAt.x = c.x; parkedAt.y = c.z; out(parkedAt, -c.yaw, Q.sizeOf());
    }
    out(G.player, G.player.angle, Q.own(G));
    if (G.crew) out(G.crew, G.crew.angle, Q.sizeOf("van"));
    if (G.rescue) out(G.rescue, G.rescue.angle, Q.sizeOf("ambulance"));
    for (const c of G.services?.values() || []) out(c, c.angle, Q.sizeOf(c.type));
    if (foot.x === x0 && foot.y === y0) return;
    const wall = M.collideBuildings(foot.x, foot.y, 2, window.GttArcade.cityEnabled() ? ctx.arcades : null);
    if (wall) { foot.x += wall.nx * wall.push; foot.y += wall.ny * wall.push; }
  }

  function frame(dt) {
    foot.anim += dt;
    const t = foot.anim;
    pulseMarkers(dt);
    moveLamp();
    crowd.update(dt);
    skate.update(dt);
    errands.update(dt, t, foot);
    if(G.state==="playing")updateBrawl(dt);
    station.update(dt, G.onFoot && !foot.inside);
    grigliata.update(dt, G.onFoot && !foot.inside);
    padel3d.update(dt);
    if(!G.onFoot||foot.inside){
      foot.strike=0;
      if(G.run?.free){G.run.free.crouch=false;G.run.free.jump=0;}
      playerFig.userData.down=false;
    }
    if (!G.onFoot) {
      if (foot.on || foot.inside) cleanupFoot();
      return;
    }
    const playing = G.state === "playing";
    if(foot.inside?.room){
      if(playing&&!window.GttArcade.cityEnabled()){exitBar();return;}
      if(playing)foot.inside.room.walk(keys,dt);
      roomHint.classList.toggle("hidden",!playing);footHint.classList.add("hidden");return;
    }
    if (foot.inside) {
      updateInterior(dt, t);
      if(exploring&&!window.GttArcade.cityEnabled())exploreBar(false);
      if(exploring){
        roomHint.classList.toggle("hidden",!playing);
        if(playing){
          heading+=2*dt*((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0));
          const d=15*dt*((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0));
          const a=clamp(ix+d*Math.sin(heading),-27,27),b=clamp(iz-d*Math.cos(heading),3,24);
          if(b>9||Math.abs(a)>21){ix=a;iz=b;}
        }
      }
      barUi.classList.toggle("hidden", !playing||exploring);
      footHint.classList.add("hidden");
      hidePrompt();
      foot.uiT -= dt;
      if (foot.uiT <= 0 && playing) { foot.uiT = 0.25; updateBarUI(); }
      return;
    }
    if (use.frame(dt, keys, playing)) {
      if (!playing) for (const k in keys) keys[k] = false;
      G.camera.x = foot.x; G.camera.y = foot.y; G.tipsy = Math.min(1, foot.booze);
      footShadow.visible = !use.riding; footShadow.position.set(foot.x, 0.28, foot.y);
      updatePrompt(); footHint.classList.add("hidden"); return;
    }
    const s=G.run?.free;
    let moved = 0;
    const px0 = foot.x, py0 = foot.y;
    if (approach && updateApproach(dt)) { if (foot.inside) return; moved = Math.hypot(foot.x - px0, foot.y - py0); G.camera.x = foot.x; G.camera.y = foot.y; }
    else if (playing) {
      if(foot.strike>0&&(foot.strike-=dt)<=0&&!s?.down)T.punch(foot.x,foot.y,foot.angle);
      if(s){
        s.jump=Math.max(0,s.jump-dt);
        s.rest=Math.max(0,s.rest-dt);
        if(s.down&&(s.down=Math.max(0,s.down-dt))===0){
          s.health=60;s.wounds=0;s.stamina=65;showToast("Ti sei rialzato · salute 60","info");
        }
        if(s.stamina>=25)s.exhausted=false;
      }
      const fwd = ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0);
      const turn = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
      const tipsy = Math.min(1, foot.booze);
      const running = (keys.ShiftLeft || keys.ShiftRight) && tipsy < 0.06 && !ctx.aiming?.() && !s?.crouch&&!s?.exhausted;
      if (foot.leave > 0) foot.leave -= dt; // uscendo si fanno due passi avanti
      const vel = errands.dialogOpen()||s?.down ? 0 : foot.leave > 0 ? 13 : fwd > 0 ? (running ? 31 : ctx.aiming?.() ? 10 : 15) : fwd < 0 ? -9 : 0;
      if(s){
        if(vel===31){
          s.stamina=Math.max(0,s.stamina-14*dt);s.rest=.55;
          if(!s.stamina)s.exhausted=true;
        }else if(!s.rest)s.stamina=Math.min(100,s.stamina+18*dt);
      }
      if (vel !== 0) orbit *= Math.exp(-2.5 * dt);
      const swayAng = tipsy > 0.02 ? Math.sin(t * 2.1) * 0.75 * tipsy : 0;
      foot.angle += (turn * (ctx.aiming?.() ? 1.1 : 2.6) + swayAng) * dt;
      if (vel !== 0) {
        const slow = (foot.water ? (foot.water.deep ? .42 : .7) : 1)*(1 - 0.12 * tipsy)*(s?.wounds ? .85 : 1)*(s?.crouch ? .48 : 1);
        let nx = foot.x + Math.cos(foot.angle) * vel * slow * dt;
        let nz = foot.y + Math.sin(foot.angle) * vel * slow * dt;
        nx = clamp(nx, M.X0 + 30, M.X1 - 30); nz = clamp(nz, M.Y0 + 30, M.Y1 - 30);
        for (let it = 0; it < 3; it++) {
          let pushed = false;
          const bh = M.collideBuildings(nx,nz,2,window.GttArcade.cityEnabled()?ctx.arcades:null);
          if (bh) { nx += bh.nx * bh.push; nz += bh.ny * bh.push; pushed = true; }
          const bb = barBlocked(nx, nz, 2.0);
          if (bb) { nx += bb.nx * bb.push; nz += bb.ny * bb.push; pushed = true; }
          if (!pushed) break;
        }
        // Auto e persone sono solide.
        const solid = (ox, oz, rad) => {
          const dx = nx - ox, dz = nz - oz, d = Math.hypot(dx, dz);
          if (d < rad && d > 0.001) { nx = ox + dx / d * rad; nz = oz + dz / d * rad; }
        };
        const still=ctx.footSolid?.(nx,nz,1.4);
        if(still&&!(s?.jump>0)){nx+=still.nx*still.push;nz+=still.ny*still.push;}
        for (const c of G.peds) solid(c.x, c.y, 3.2);
        moved = Math.hypot(nx - foot.x, nz - foot.y);
        foot.x = nx; foot.y = nz;
        if (moved > 0.0001) {
          foot.walked += moved;
          foot.phase += moved * 0.55 * Math.sign(vel);
          if (foot.booze > 0) {
            foot.booze = Math.max(0, foot.booze - moved * 0.004);
            if (foot.booze <= 0.06 && !foot.soberTold) {
              foot.soberTold = true;
              showToast(foot.booze > 0 ? "Quasi sobrio." : "Sobrio di nuovo.", "good");
            }
          }
        }
      }
      offCars();
      G.tipsy = Math.min(1, foot.booze);
      G.camera.x = foot.x; G.camera.y = foot.y;
      updatePrompt();
      footHint.classList.remove("hidden");
    } else {
      for (const k in keys) keys[k] = false;
      updatePrompt();
      footHint.classList.add("hidden");
    }
    // Acqua: tuffo all'ingresso, passi lenti con spruzzi, poi si risale.
    const water=M.waterAt(foot.x,foot.y);
    if(water&&!foot.water&&playing){
      T.splash(foot.x,foot.y,water,water.deep?.42:.16);
      if(water.deep)showToast(water.lake?"Splash! Sei finito nel laghetto.":"Splash! Sei finito nel Ledra.","info");
    }
    foot.water=water;
    foot.sink=(foot.sink||0)+((water?water.deep?5-water.level:1.2-water.level:0)-(foot.sink||0))*(1-Math.exp(-dt*9));
    if(water&&moved>.01&&(foot.wade=(foot.wade||0)-dt)<=0){foot.wade=water.deep?.5:.34;T.splash(foot.x,foot.y,water,.07,true);}
    const walking = moved > 0.02;
    if (!walking) foot.phase *= Math.max(0, 1 - dt * 9);
    const tipsy = Math.min(1, foot.booze);
    animateFoot(playerFig, walking, t);
    const lift=s?.jump?4.1*Math.sin(Math.PI*s.jump/.68):0;
    playerFig.userData.down=!!s?.down;
    playerFig.userData.crouch=!!s?.crouch;
    playerFig.userData.airborne=lift>0;
    playerFig.userData.ground=ctx.loggiaLift(foot.x,foot.y)+lift+(foot.ramp=skate.lift(foot.x,foot.y))/PERSON_K;
    playerFig.scale.set(PERSON_K,PERSON_K*(s?.crouch ? .72 : 1),PERSON_K);
    playerFig.position.set(foot.x, 0.06 + (walking ? Math.abs(Math.sin(foot.phase)) * 0.5 : 0.05 + Math.sin(t * 1.4) * 0.05)-foot.sink, foot.y);
    playerFig.rotation.set(0, -foot.angle, Math.sin(t * 2.0) * 0.055 * tipsy);
    playerFig.userData.guard=performance.now()<guardUntil?1:0;
    playerFig.rotation.z+=(s?.crouch?-.24:lift?-.09:0);
    playerFig.rotation.x=tipsy*(.13*Math.sin(foot.phase)+.29*Math.pow(Math.max(0,Math.sin(t*1.43)),12));
    footShadow.position.set(foot.x, 0.28+playerFig.userData.ground-lift-foot.ramp*(1/PERSON_K-1), foot.y);
  }

  // ============================================================
  // PULSANTE MENU "SERATA AL BAR" E API
  // ============================================================
  function startBarNight() {
    ctx.startPractice();
    G.run.visit = true;
    G.run.visitLabel = "SERATA AL BAR · SUD";
    G.run.restart = startBarNight;
    const p = G.player;
    // Taxi parcheggiato su Via Trento davanti all'Osteria Senza Nome.
    p.x = 11002; p.y = 6176.5; p.vx = 0; p.vy = 0; p.speed = 0; p.vf = 0; p.vs = 0; p.steer = 0;
    p.angle = 0.35; p.inZtl = M.pointInZTL(p.x, p.y);
    G.camera.x = p.x; G.camera.y = p.y;
    G.route = null;
    foot.booze = 0; foot.soberTold = false; G.tipsy = 0;
    if (ctx.getChase && !ctx.getChase()) ctx.toggleChase();
    if (ctx.resetCamera) ctx.resetCamera();
    showToast("Serata al bar: raggiungi il segnalino luminoso, scendi dal taxi con E e entra nel locale!", "info");
  }
  // Il pulsante "SERATA AL BAR" non è più nel menu; la funzione resta disponibile via API (startBarNight).


  // ============================================================
  // BAR TABACCHERIA MANHATTAN: si entra per le sigarette ... e scatta la rissa
  // ============================================================
  const TAB = (() => {
    const mlon = 111320 * Math.cos(46.068 * Math.PI / 180);
    const at = { x: Math.round((13.2467589 - 13.196) * mlon * 3), y: Math.round((46.084 - 46.0532316) * 110540 * 3) };
    const road = M.nearestRoad(at.x, at.y), w = road.w;
    const dx = at.x - road.x, dy = at.y - road.y, d = Math.hypot(dx, dy) || 1;
    const door = { x: road.x + dx / d * (w / 2 + 5), y: road.y + dy / d * (w / 2 + 5) };
    for (let i = 0; i < 4; i++) { const h = M.collideBuildings(door.x, door.y, 3.5); if (!h) break; door.x += h.nx * h.push; door.y += h.ny * h.push; }
    return { id: "manhattan", name: "Bar Tabaccheria Manhattan", door, doorR: 13 };
  })();
  {
    const col = new THREE.Color("#4aa3ff");
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.4, 8.4, 44), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(TAB.door.x, 0.62, TAB.door.y); ring.renderOrder = 3; markerGroup.add(ring);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.8, 26, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    beacon.position.set(TAB.door.x, 13.4, TAB.door.y); beacon.renderOrder = 4; markerGroup.add(beacon);
  }
  const tabDlg = document.createElement("div");
  tabDlg.className = "npc-dialog panel hidden";
  document.getElementById("app").append(tabDlg);
  let tabOpen = false, cigs = 0;
  const brawlers = [];
  let brawlOn = false, brawlT = 0;
  function guard(){
    const s=G.run?.free;
    if((brawlOn||s)&&!s?.down&&performance.now()>guardUntil+430){
      if(s){if(s.stamina<5)return;s.stamina-=5;s.rest=.5;}
      guardUntil=performance.now()+490;
    }
  }
  function closeTab() { tabOpen = false; tabDlg.classList.add("hidden"); }
  function dlg(title, text, buttons) {
    tabDlg.replaceChildren();
    const b = document.createElement("b"); b.textContent = title;
    const p = document.createElement("p"); p.textContent = text;
    tabDlg.append(b, p);
    for (const [label, fn] of buttons) {
      const bt = document.createElement("button"); bt.className = "btn"; bt.textContent = label; bt.onclick = fn; tabDlg.append(bt);
    }
    tabDlg.classList.remove("hidden"); tabOpen = true;
  }
  function openTab() {
    dlg("Bar Tabaccheria Manhattan", "Dentro è pieno di gente burbera: ti squadrano appena entri. Alla cassa il banconista aspetta.", [
      ["Un pacchetto di sigarette (€ 5,50)", buyCigs], ["Esci", closeTab],
    ]);
    showToast("Entri al Manhattan: aria pesante, sguardi storti.", "info");
  }
  function buyCigs() {
    const s=G.run?.free;
    const paid = s?s.cash>=5.5:T.spendCredits(5.5);
    if(s&&paid)s.cash-=5.5;
    cigs++;
    dlg("Bar Tabaccheria Manhattan", (paid ? "Paghi € 5,50 e " : "Il banconista segna sul conto e ") + "prendi le sigarette. Un tizio alle tue spalle borbotta: «Cosa cazzo guardi, tassista?»", []);
    T.audio.say?.("Un pacchetto di bionde, grazie.");
    const run=G.run;
    setTimeout(()=>{if(G.run===run&&tabOpen)startBrawl();},1500);
  }
  function startBrawl() {
    closeTab();
    if (!G.onFoot || G.state !== "playing") return;
    clearBrawl();
    const looks = [
      { jacket: "#2b2d31", pants: "#1f2228", hair: "#15110e", skin: "#d4a07e", model: 9 },
      { jacket: "#5a2f2a", pants: "#22252b", hair: "#3a2a1a", skin: "#e2b48f", model: 3 },
      { jacket: "#34402f", pants: "#2a2a2a", hair: "#241a12", skin: "#cc9a78", model: 9 },
      { jacket: "#3a3f4d", pants: "#1c1f25", hair: "#0f0d0b", skin: "#dba982", model: 3 },
    ];
    looks.forEach((lk, i) => {
      const fig = createPersonFigure(lk);
      const a = i * 1.57 + 0.4;
      const b = { fig, x: TAB.door.x + Math.cos(a) * 7, y: TAB.door.y + Math.sin(a) * 7, state: "chase", t: 0, cd: 0.6 + i * 0.35 };
      fig.scale.setScalar(PERSON_K); fig.position.set(b.x, 0.06, b.y); scene.add(fig);
      brawlers.push(b);
    });
    brawlOn = true; brawlT = 28;
    G.camera.shake = Math.max(G.camera.shake, 6);
    T.audio.thud?.(0.8);
    T.audio.say?.("Rissa! Rissa!");
    showToast("RISSA! Quelli del Manhattan ti si buttano addosso: scappa o colpisci con F!", "bad");
  }
  function clearBrawl() { for (const b of brawlers) scene.remove(b.fig); brawlers.length = 0; brawlOn = false; }
  function updateBrawl(dt) {
    if (!brawlOn) return;
    brawlT -= dt;
    let active = 0;
    for (const b of brawlers) {
      const u = b.fig.userData;
      if (b.state === "down") {
        u.down = true; b.t -= dt;
        if (b.t <= 0) { u.down = false; b.state = "flee"; b.t = 6; }
        continue;
      }
      const dx = foot.x - b.x, dy = foot.y - b.y, d = Math.hypot(dx, dy) || 1;
      if (b.state === "flee" || brawlT <= 0) {
        b.t -= dt;
        b.x -= dx / d * 24 * dt; b.y -= dy / d * 24 * dt;
        b.fig.rotation.y = -Math.atan2(-dy, -dx);
        if (d > 160 || b.t <= 0) { b.fig.visible = false; b.state = "gone"; }
      } else if (b.state === "chase") {
        active++;
        if (d > 4.5) { b.x += dx / d * 17 * dt; b.y += dy / d * 17 * dt; }
        b.fig.rotation.y = -Math.atan2(dy, dx);
        b.cd -= dt;
        if (d < 7 && b.cd <= 0) {
          b.cd = 1.3; u.punch = 0.5;
          setTimeout(() => {
            if (G.state!=="playing" || !brawlers.includes(b) || b.state !== "chase" || !G.onFoot || foot.inside || Math.hypot(foot.x - b.x, foot.y - b.y) > 10) return;
            if(performance.now()<guardUntil){
              showToast("Parata!","good");if(!T.audio.mix?.effect("guard",.26))T.audio.thud(.3);return;
            }
            if(G.run?.free){
              const s=G.run.free;
              if(s.down||s.jump>.15&&s.jump<.53)return;
              s.wounds=1;s.health=Math.max(0,s.health-20);
              if(!s.health){s.down=3;s.crouch=false;clearBrawl();}
            }
            else T.spendCredits(2);
            G.camera.shake = Math.max(G.camera.shake, 6);
            if(!T.audio.mix?.effect("hit",.39))T.audio.thud?.(.9);
            T.audio.mix?.effect("ouch",.14,null,"voice");
            T.flash?.("red", 260);
            foot.x += (dx / d) * 4; foot.y += (dy / d) * 4;
            const s=G.run?.free;
            showToast(!s?"Ti prendi un pugno! -€ 2":s.down?"A terra · riprendi fiato":s.kits?"Ferito · usa il kit nello zaino":"Ferito · cerca di parare","bad");
          }, 170);
        }
      }
      if (b.state !== "gone") b.fig.position.set(b.x, 0.06, b.y);
    }
    if (active === 0 && brawlers.every(b => b.state !== "chase")) {
      if (brawlers.every(b => b.state === "gone")) { clearBrawl(); showToast("La rissa è finita. Con le sigarette in tasca, si riparte.", "good"); }
    }
  }
  function brawlPunch(x, y, angle) {
    if (!brawlOn) return false;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    let best = null, bd = 20;
    for (const b of brawlers) {
      if (b.state !== "chase") continue;
      const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy);
      if (d < bd && (dx * ca + dy * sa > d * 0.05 || d < 7)) { bd = d; best = b; }
    }
    if (!best) return false;
    best.state = "down"; best.t = 3.2;
    best.x += ca * 12; best.y += sa * 12;
    return "defense";
  }

  const station = initStation({ THREE, scene, M, G, createPersonFigure, personK: PERSON_K, foot, toast: showToast, say: (t) => T.say(t, true) });
  const padel3d = initPadel3d({ THREE, scene, M, G, createPersonFigure, personK: PERSON_K });
  const grigliata = initGrigliata({ THREE, scene, M, G, createPersonFigure, personK: PERSON_K, foot, toast: showToast, say: (t) => T.say(t, true) });
  const crowd = initCrowd({ THREE, scene, M, G, T, BARS, createPersonFigure, personK: PERSON_K });
  function addBlock(b){const all=[{...b},{...b,hw:b.hw+.8,hd:b.hd+.8}];footprints.push(all[0]);camBoxes.push(all[1]);return on=>{for(const v of all)v.x=on?b.x:1e9;};}
  const skate = initSkate({ THREE, scene, G, T, createPersonFigure, personK: PERSON_K, block: addBlock, foot, crowd });
  { const blast = crowd.blast; crowd.blast = (x, z, near, far) => { blast(x, z, near, far); skate.blast(x, z, Math.max(near, far * 0.35)); }; }
  const errands = initErrands({ THREE, scene, M, G, T, createPersonFigure, animate: animateFoot, personK: PERSON_K });

  // Cose da usare con E e autobus da passeggero (js/usa3d.js).
  const use = createUse({ THREE, scene, G, game: T, foot, fig: playerFig, near: (x, z, r) => window.taxi3d?.crash.near(x, z, r) || [], toast: showToast, personK: PERSON_K, veil: veilTo, rigid: ctx.rigid,
    person: (jacket) => createPersonFigure({ jacket }) });
  // Fatti di strada e dialoghi con i passanti.
  const events = createEvents({ THREE, scene, G, game: T, foot, keys, toast: showToast, personK: PERSON_K, person: (jacket, model) => createPersonFigure({ jacket, model }),
    report: (...a) => window.taxi3d?.report?.(...a), fx: { emitSmoke: (...a) => ctx.fx?.emitSmoke(...a), emitDebris: (...a) => ctx.fx?.emitDebris(...a) } });
  const talk = createTalk({ G, game: T, foot, fig: playerFig, toast: showToast, events: () => events });
  // Chi sta chiamando i vigili si può convincere a riattaccare.
  function calmWitness() {
    const w = G.witness, s = G.run?.free; if (!w || !s) return false;
    const cost = 10;
    if (s.cash >= cost) { s.cash -= cost; w.paid = true; w.talkTo = foot; T.say("Va bene, non ho visto niente.", true); return true; }
    if (Math.random() < .35) { w.paid = true; w.talkTo = foot; T.say("Per stavolta lascio perdere.", true); }
    else showToast("Testimone: «Niente scuse, sto già parlando con loro!»", "bad");
    return true;
  }
  foot.camReset = () => { footCamYaw = foot.angle; footCamReady = false; };
  T.hooks.onFootChange = (v) => { if (!v) cleanupFoot(); };
  T.hooks.collideExtra = (x, y, rad) => (G.crew && window.GttMobility.push(x, y, rad, G.crew, G.crew.angle, window.GttMobility.sizeOf("van"))) || (G.rescue && window.GttMobility.push(x, y, rad, G.rescue, G.rescue.angle, window.GttMobility.sizeOf("ambulance"))) || barBlocked(x, y, rad) || crowd.solid(x, y, rad) || skate.solid(x, y, rad);
  T.hooks.punchExtra = (x, y, a) => brawlPunch(x, y, a) || crowd.punch(x, y, a) || skate.punch(x, y, a) || strikeAny(x, y, a);
  playerFig.userData.untouchable = true;
  function strikeAny(x, y, a) {
    const h = strike(x, y, a); if (!h) return false;
    G.fright = { x: h.x, y: h.z, run: G.run, until: G.animT + 14, at: G.animT };
    return true;
  }

  return {
    get exploring(){return exploring;},
    guard,playerFig,
    recentre(){orbit=0;footCamYaw=foot.angle;},
    facePoint(p){orbit=0;foot.angle=Math.atan2(p.y-foot.y,p.x-foot.x);footCamReady=false;},
    touchActions(){
      const type=foot.inside?.room?foot.inside.id.slice(5):!foot.inside?goodsHere():"";
      return {entry:!foot.inside&&visit()?.name,guard:brawlOn,items:products(type).map(p=>p.label)};
    },
    // Volume solido in più; la funzione restituita lo toglie (false) o lo rimette (true).
    addBlock, use, events, talk, warm,
    skate, crowd, errands, station, grigliata, padel3d, BARS, addVenue, TAB, foot, barSave, barScene, startOnFoot, enterTaxi, enterBar, exitBar, footInteract: interactKey, footPunch, startBarNight,
    frame, updateCamera, inside: () => foot.inside || null, onFoot: () => G.onFoot, tipsy: () => foot.booze,
  };
}
