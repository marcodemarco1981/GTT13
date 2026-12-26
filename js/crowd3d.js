// ============================================================
// FOLLA DAVANTI AI LOCALI (vista 3D)
// Persone che bevono, fumano e festeggiano davanti ai bar, fino in mezzo
// alla strada. Davanti al Bar Torriani la festa c'è solo di notte e tra la
// gente ci sono alieni di ogni specie (e un disco volante sopra il locale).
// Le figure si accendono solo quando il giocatore è vicino.
// ============================================================
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { SKATE, skateSpot } from "./skate3d.js?v=2";
export function initCrowd({ THREE, scene, M, G, T, BARS, createPersonFigure, personK = 1 }) {
  const K = personK;
  const rnd = (() => { let s = 20241; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();
  const pick = (a) => a[(rnd() * a.length) | 0];
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const glow = (color) => new THREE.MeshBasicMaterial({ color });

  // ---- oggetti condivisi ----
  const glassGeo = new THREE.CylinderGeometry(0.7, 0.55, 1.9, 8);
  const glassMats = ["#e8a93a", "#8a1f2f", "#ff8a2a", "#f4e9c4"].map((c) => std(c, { roughness: 0.3, emissive: c, emissiveIntensity: 0.12 }));
  const cigGeo = new THREE.BoxGeometry(0.35, 0.35, 1.5);
  const cigMat = std("#f2efe6"), emberMat = glow("#ff7a2a");
  const hatGeo = new THREE.ConeGeometry(1.25, 3.2, 8);
  const hatMats = ["#ff5fa2", "#ffd23a", "#4fd0ff", "#7dff6a", "#c05cff"].map((c) => std(c, { emissive: c, emissiveIntensity: 0.35 }));
  const tableTop = new THREE.CylinderGeometry(3.4, 3.4, 0.5, 14), tableLeg = new THREE.CylinderGeometry(0.45, 0.7, 8.2, 8);
  const tableMat = std("#2a2c31", { metalness: 0.4 });

  let puff = null;
  function puffTex() {
    if (puff) return puff;
    const c = document.createElement("canvas"); c.width = c.height = 32;
    const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return (puff = new THREE.CanvasTexture(c));
  }

  // ---- alieni ----
  const ALIEN_KINDS = [
    { skin: "#9aa7a0", eyes: 2, antenna: false },
    { skin: "#5fe05f", eyes: 2, antenna: true },
    { skin: "#c05cff", eyes: 1, antenna: false },
    { skin: "#ff7ad9", eyes: 3, antenna: true },
    { skin: "#5fd0ff", eyes: 3, antenna: false, tall: true },
    { skin: "#ffa23a", eyes: 2, antenna: true, squid: true },
  ];
  const headGeo = new THREE.SphereGeometry(2.9, 14, 10), eyeGeo = new THREE.SphereGeometry(0.9, 8, 6);
  const bodyGeo = new THREE.CylinderGeometry(1.5, 2.1, 5.6, 10), limbGeo = new THREE.CylinderGeometry(0.42, 0.34, 4.4, 6);
  const ballGeo = new THREE.SphereGeometry(0.55, 6, 5), stalkGeo = new THREE.CylinderGeometry(0.12, 0.12, 3.4, 4);
  const eyeMat = std("#05060a", { roughness: 0.15 });
  const alienMats = ALIEN_KINDS.map((k) => std(k.skin, { emissive: k.skin, emissiveIntensity: 0.1, roughness: 0.55 }));
  const ballMats = ALIEN_KINDS.map((k) => glow(k.skin));

  function makeAlien(kind) {
    const k = ALIEN_KINDS[kind], m = alienMats[kind];
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const sc = (k.tall ? 1.35 : 0.85 + rnd() * 0.3); body.scale.setScalar(sc);
    const torso = new THREE.Mesh(bodyGeo, m); torso.position.y = k.squid ? 6.2 : 6.6; torso.castShadow = true; body.add(torso);
    if (k.squid) {
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2, t = new THREE.Mesh(limbGeo, m); t.position.set(Math.cos(a) * 1.3, 2.9, Math.sin(a) * 1.3); t.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); body.add(t);
      }
    } else for (const z of [-0.9, 0.9]) { const l = new THREE.Mesh(limbGeo, m); l.position.set(0, 2.2, z); body.add(l); }
    const head = new THREE.Mesh(headGeo, m); head.position.y = 11.7; head.scale.set(1, 1.2, 1); head.castShadow = true; body.add(head);
    const eyeZ = k.eyes === 1 ? [0] : k.eyes === 2 ? [-1.25, 1.25] : [-1.5, 0, 1.5];
    eyeZ.forEach((z, i) => {
      const e = new THREE.Mesh(eyeGeo, eyeMat);
      const big = k.eyes === 1 ? 1.9 : 1;
      e.position.set(2.3, 12.1 + (k.eyes === 3 && i === 1 ? 1.4 : 0), z); e.scale.set(0.55 * big, 0.9 * big, 1.1 * big); body.add(e);
    });
    if (k.antenna) for (const z of [-0.9, 0.9]) {
      const st = new THREE.Mesh(stalkGeo, m); st.position.set(0, 16.2, z * 1.3); st.rotation.x = z * 0.35; body.add(st);
      const ball = new THREE.Mesh(ballGeo, ballMats[kind]); ball.position.set(0, 18, z * 2.0); body.add(ball);
    }
    const arms = [];
    for (const z of [-2.3, 2.3]) {
      const pv = new THREE.Group(); pv.position.set(0, 9.2, z); body.add(pv);
      const a = new THREE.Mesh(limbGeo, m); a.position.y = -2.0; pv.add(a); arms.push(pv);
    }
    if (rnd() < 0.55) {
      const hat = new THREE.Mesh(hatGeo, pick(hatMats)); hat.position.set(0, 15.4, 0); hat.rotation.z = 0.2; body.add(hat);
    }
    if (rnd() < 0.6) { const gl = new THREE.Mesh(glassGeo, std("#54f0ff", { emissive: "#54f0ff", emissiveIntensity: 0.9 })); gl.position.set(0.6, -3.6, 0); arms[1].add(gl); }
    g.userData = { body, arms, ph: rnd() * 6.28, base: sc };
    return g;
  }
  // Gli alieni veri (assets/models/mostri) prendono il posto di quelli fatti di forme semplici quando ci si avvicina;
  // finche' non sono pronti, o senza rete, restano questi ultimi.
  let aliensAsked = false;
  async function realAliens(list) {
    if (aliensAsked) return; aliensAsked = true;
    const loader = new GLTFLoader();
    const models = (await Promise.all(["vecchio", "occhio"].map(k => loader.loadAsync(`assets/models/mostri/AL_${k}.glb`).catch(() => null)))).filter(Boolean);
    if (!models.length) return;
    list.forEach((e, i) => {
      const u = e.fig.userData, m = models[i % models.length].scene.clone();
      m.traverse(o => { if (o.isMesh) o.castShadow = !window.TAXI_TOUCH; });
      m.scale.multiplyScalar(4.2 / K * (.9 + (i * 7 % 5) * .05)); m.rotation.y = Math.PI / 2; // 4,2 px per metro; il modello guarda +z, il gioco +x
      for (const c of u.body.children) c.visible = false;
      u.body.scale.setScalar(1); u.body.add(m);
    });
  }

  // ---- singoli gruppi ----
  const groups = [];
  const scratch = {};
  // Gruppi senza locale di serie: il dehors del Brasil Bar Café e la gente al laghetto di notte.
  const lake = (M.lakes || [])[0], EXTRA = [
    { id: "brasil", short: "Brasil Bar Café", x: 10405.7, y: 9215.3, ry: 0.333, hw: 13, hd: 4, door: { x: 10408.3, y: 9222.8 },
      folk: { people: 16, plus: 5, tables: 0, depth: 15, skip: (u, v) => Math.abs(u) < 13 && v < 18 } },
  ];
  if (lake) {
    let cx = 0, cy = 0; const n = lake.flat.length / 2; for (let i = 0; i < n; i++) { cx += lake.flat[i * 2] / n; cy += lake.flat[i * 2 + 1] / n; }
    EXTRA.push({ id: "laghetto", short: "Laghetto", x: cx, y: cy, ry: 0, hw: 10, hd: 4, door: { x: cx, y: cy },
      folk: { people: 24, plus: 4, tables: 5, night: true, dance: true, focus: { x: cx, y: cy }, lamps: true,
        // Sulla riva dal lato del ristorante e della strada: la baracca dall'altra parte resta deserta.
        spot: () => { const i = (n * (0.18 + 0.44 * rnd())) | 0, k = 1.16 + 0.42 * rnd(), u = rnd(), a = i % n, b = (i + 1) % n, x = lake.flat[a * 2] + (lake.flat[b * 2] - lake.flat[a * 2]) * u, y = lake.flat[a * 2 + 1] + (lake.flat[b * 2 + 1] - lake.flat[a * 2 + 1]) * u; return { x: cx + (x - cx) * k, y: cy + (y - cy) * k }; } } });
  }
  // Pubblico della festa hip hop allo skate park dei Rizzi: a tempo ci pensa js/skate3d.js.
  EXTRA.push({ id: "skatepark", short: "Rizzi Jam", x: SKATE.x, y: SKATE.y, ry: SKATE.ry, hw: 10, hd: 4, door: { x: SKATE.x, y: SKATE.y },
    folk: { people: 26, plus: 3, tables: 0, night: true, hip: true, focus: { x: SKATE.x + 18, y: SKATE.y - 36 }, spot: () => skateSpot(rnd) } });
  // Donne in carne in abito da sera: il corpo lo adatta models3d.js (opzione "full" = colore del vestito).
  const DRESSES = ["#b3122f", "#c81e82", "#0c7a64", "#23202b", "#d8a21c", "#5b2a9c"], TONES = ["#f1c9a5", "#d4a07e", "#8d5a3a", "#e6b794", "#4a2e1d"];
  let dressAt = 0;
  function plusFigure(P, hip) {
    const n = dressAt++, fig = createPersonFigure({ hip: hip ? {} : null, model: 10, full: DRESSES[n % DRESSES.length], skinTone: TONES[n % TONES.length] });
    fig.userData.pose = n % 2 ? "Wave" : "Idle"; P.add(fig); return fig;
  }
  // Ciò che si tiene in mano o in testa segue le ossa del modello, che arriva qualche istante dopo.
  const hands = [], BARE = new Set([0, 3, 8, 9, 10]), wq = new THREE.Quaternion(), pq = new THREE.Quaternion(), ws = new THREE.Vector3();
  let handAt = 0;
  function holdThings(dt) {
    // Le ossa si cercano solo per chi è in scena, quattro volte al secondo.
    if ((handAt += dt) < 0.25) return; dt = handAt; handAt = 0;
    for (let i = hands.length - 1; i >= 0; i--) {
      const h = hands[i]; let on = true; for (let o = h.fig; o; o = o.parent) if (!o.visible) { on = false; break; }
      if (!on) continue;
      const bone = h.fig.getObjectByName(h.hat ? "Head" : "WristL"); if (!bone) continue;
      if (!h.hat) h.fig.userData.drink = true;
      if ( (h.wait -= dt) > 0) continue;
      h.fig.updateWorldMatrix(true, true); bone.getWorldQuaternion(wq); h.fig.getWorldQuaternion(pq); bone.getWorldScale(ws);
      const k = K / ws.x, inv = wq.invert();
      h.item.quaternion.copy(inv).multiply(pq);
      // Scostamento in misure della persona: il bicchiere davanti al polso, il cappellino in cima al capo.
      h.item.position.set(...(h.hat ? [-0.1, 3.5, 0] : [1.15, 0.25, 0])).applyQuaternion(h.item.quaternion).multiplyScalar(k);
      h.item.scale.setScalar(k * (h.hat ? 0.82 : 0.62)); bone.add(h.item); hands.splice(i, 1);
    }
  }
  for (const bar of [...BARS, ...EXTRA]) {
    const folk = bar.folk || {}, party = bar.id === "torriani", nightOnly = party || !!folk.night;
    const f = { x: Math.sin(bar.ry), y: Math.cos(bar.ry) }, tg = { x: Math.cos(bar.ry), y: -Math.sin(bar.ry) };
    const nr = M.nearestRoad(bar.door.x, bar.door.y);
    const dist = nr ? nr.dist : 14;
    const depth = folk.depth || Math.max(26, Math.min(48, dist + 8));
    const root = new THREE.Group(); root.name = "Folla " + bar.short; root.visible = false; scene.add(root);
    const spots = [], put = (u, v) => folk.spot ? folk.spot() : folk.skip?.(u, v) ? { x: bar.x, y: bar.y } : { x: bar.x + tg.x * u + f.x * v, y: bar.y + tg.y * u + f.y * v };
    const free = (p, r) => !M.collideBuildings(p.x, p.y, 2) && !(folk.spot && M.waterAt(p.x, p.y)) && spots.every((s) => Math.hypot(s.x - p.x, s.y - p.y) > r);
    // tavolini alti
    const nTables = folk.tables ?? (party ? 5 : 4);
    for (let tries = 0, n = 0; n < nTables && tries < 80; tries++) {
      const p = put((rnd() * 2 - 1) * (bar.hw + 6), bar.hd + 6 + rnd() * depth * 0.8);
      if (!free(p, 9 * Math.max(K, 0.6))) continue;
      spots.push({ ...p, r: 9 * Math.max(K, 0.6) }); n++;
      const t = new THREE.Group(); t.position.set(p.x, 0, p.y); t.scale.setScalar(K);
      const top = new THREE.Mesh(tableTop, tableMat); top.position.y = 8.2; t.add(top);
      const leg = new THREE.Mesh(tableLeg, tableMat); leg.position.y = 4.1; t.add(leg);
      for (let i = 0; i < 3; i++) { const gl = new THREE.Mesh(glassGeo, pick(glassMats)); gl.position.set(Math.cos(i * 2.1) * 1.6, 9.4, Math.sin(i * 2.1) * 1.6); t.add(gl); }
      root.add(t);
    }
    const nPeople = folk.people ?? (party ? 26 : 24), nAliens = party ? 13 : 0;
    const people = [], aliens = [], smokers = [];
    const place = (kindFn, count, list, spread, gap = 4.6 * Math.max(K, 0.6)) => {
      for (let tries = 0, n = 0; n < count && tries < 2500; tries++) {
        const v = bar.hd + 4 + Math.pow(rnd(), spread) * depth;
        const p = put((rnd() * 2 - 1) * (bar.hw + 16), v);
        if (!free(p, gap)) continue;
        spots.push({ ...p, r: gap }); n++;
        const P = new THREE.Group(); P.position.set(p.x, 0, p.y); P.scale.setScalar(K);
        const toward = folk.focus && rnd() < (folk.hip ? 0.85 : 0.55) ? { x: folk.focus.x - p.x, y: folk.focus.y - p.y } : rnd() < 0.5 ? { x: bar.x + f.x * 12 - p.x, y: bar.y + f.y * 12 - p.y } : { x: rnd() - 0.5, y: rnd() - 0.5 };
        P.rotation.y = -Math.atan2(toward.y, toward.x);
        const fig = kindFn(P, n);
        root.add(P);
        list.push({ P, fig, kind: list === aliens ? "a" : "p", home: { x: p.x, y: p.y }, state: "stand", t: 0, vx: 0, vz: 0, run: false, bleed: 0, bubble: null, pool: null, basePose: fig.userData.pose || null, rot: P.rotation.y });
      }
    };
    place((P, n) => {
      if (n <= (folk.plus || 0)) return plusFigure(P, folk.hip);
      const model = (n * 5 + groups.length * 3) % 14, fig = createPersonFigure({ model: folk.hip ? [2, 3, 4, 8, 11, 12, 1][n % 7] : model, hip: folk.hip ? {} : null });
      fig.userData.pose = rnd() < 0.5 && !folk.hip ? "Wave" : "Idle";
      P.add(fig);
      if (rnd() < 0.6) hands.push({ fig, item: new THREE.Mesh(glassGeo, pick(glassMats)), wait: 1.2 });
      if (rnd() < 0.3) {
        const c = new THREE.Mesh(cigGeo, cigMat); c.scale.setScalar(0.6); c.position.set(2.05, 11.5, 0.25); c.rotation.y = 1.35; P.add(c);
        const em = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), emberMat); em.scale.setScalar(0.6); em.position.set(2.05 + Math.sin(1.35) * 0.45, 11.5, 0.25 + Math.cos(1.35) * 0.45); P.add(em);
        smokers.push({ P,x: p0(P, 3.4, 0.5).x, y: p0(P, 3.4, 0.5).y });
      }
      if (!folk.hip && rnd() < 0.4 && BARE.has(model)) hands.push({ fig, item: new THREE.Mesh(hatGeo, pick(hatMats)), hat: true, wait: 0.6 });
      return fig;
    }, nPeople, people, 1.15);
    function p0(P, lx, lz) { const r = P.rotation.y; lx *= K; lz *= K; return { x: P.position.x + lx * Math.cos(r) + lz * Math.sin(r), y: P.position.z - lx * Math.sin(r) + lz * Math.cos(r) }; }
    place((P, n) => { const al = makeAlien((n + (rnd() * 6 | 0)) % ALIEN_KINDS.length); P.add(al); return al; }, nAliens, aliens, 0.9, 4.2);

    // fumo (un unico Points per locale)
    const PUF = 5;
    let smoke = null;
    if (smokers.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(smokers.length * PUF * 3), 3));
      smoke = new THREE.Points(geo, new THREE.PointsMaterial({ map: puffTex(), color: "#d9d9dc", size: 2.6, transparent: true, opacity: 0.45, depthWrite: false }));
      smoke.frustumCulled = false; root.add(smoke);
    }

    // disco volante sopra il Torriani
    let ufo = null;
    if (folk.lamps) lampions(root, bar);
    if (party) {
      ufo = new THREE.Group(); ufo.position.set(bar.x + f.x * 14, 64, bar.y + f.y * 14);
      const disc = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 10), std("#aab4c0", { metalness: 0.7, roughness: 0.3 })); disc.scale.set(1, 0.26, 1); ufo.add(disc);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std("#7dffd8", { emissive: "#7dffd8", emissiveIntensity: 0.8, transparent: true, opacity: 0.8 })); dome.position.y = 1.6; ufo.add(dome);
      const lamps = [];
      for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(ballGeo, glow(["#ff5fa2", "#ffd23a", "#4fd0ff", "#7dff6a"][i % 4])); l.position.set(Math.cos(i / 8 * 6.283) * 8.2, -0.4, Math.sin(i / 8 * 6.283) * 8.2); ufo.add(l); lamps.push(l); }
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(5, 17, 64, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#8affc8", transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = -32; ufo.add(beam); ufo.userData.lamps = lamps;
      root.add(ufo);
    }
    // schizzi di sangue (o di gelatina verde, per gli alieni): anello di particelle
    const NS = 70, sprayGeo = new THREE.BufferGeometry();
    sprayGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NS * 3).fill(-999), 3));
    const spray = new THREE.Points(sprayGeo, new THREE.PointsMaterial({ map: puffTex(), color: "#c3121a", size: 2.2, transparent: true, opacity: 0.95, depthWrite: false }));
    spray.frustumCulled = false; root.add(spray);
    const sprayVel = new Float32Array(NS * 3), sprayLife = new Float32Array(NS);
    groups.push({ bar, root, nightOnly, people, aliens, all: [...people, ...aliens], smokers, smoke, PUF, ufo, dance: !!folk.dance, active: false, spray, sprayVel, sprayLife, sprayI: 0, NS });
  }

  // Lampadine colorate tese fra i pali sulla riva: accese solo di notte, perché il gruppo si vede solo allora.
  function lampions(root, bar) {
    const n = lake.flat.length / 2, poles = []; const wood = std("#5a4330"), geo = new THREE.CylinderGeometry(0.28, 0.36, 13, 6), bulb = new THREE.SphereGeometry(0.42, 6, 5);
    for (let k = 0; k < 6; k++) { const i = Math.round(n * (0.17 + 0.09 * k)) % n, x = bar.x + (lake.flat[i * 2] - bar.x) * 1.1, y = bar.y + (lake.flat[i * 2 + 1] - bar.y) * 1.1; if (M.collideBuildings(x, y, 2)) continue; const p = new THREE.Mesh(geo, wood); p.position.set(x, 6.5, y); p.castShadow = true; root.add(p); poles.push(p.position); }
    const spots = []; for (let k = 1; k < poles.length; k++) for (let j = 0; j <= 9; j++) { const u = j / 9; spots.push([poles[k - 1].x + (poles[k].x - poles[k - 1].x) * u, 12.6 - 9.6 * u * (1 - u), poles[k - 1].z + (poles[k].z - poles[k - 1].z) * u]); }
    const lights = new THREE.InstancedMesh(bulb, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), Math.max(1, spots.length)), o = new THREE.Object3D(), c = new THREE.Color();
    spots.forEach((q, i) => { o.position.set(...q); o.updateMatrix(); lights.setMatrixAt(i, o.matrix); lights.setColorAt(i, c.set(["#ffd27a", "#ff7a7a", "#7affb0", "#7ab8ff"][i % 4])); }); lights.frustumCulled = false; root.add(lights);
  }

  let t = 0, checkT = 0;
  function update(dt) {
    t += dt; checkT -= dt;
    const extreme=window.GttArcade.cityEnabled();
    const hour=extreme?window.taxi3d.hour:null;
    const night=hour==null?!!G.nightTint:hour<6||hour>=18;
    if (checkT <= 0) {
      checkT = 0.4;
      const cx = G.camera.x, cy = G.camera.y;
      for (const c of groups) {
        const on = Math.hypot(c.bar.x - cx, c.bar.y - cy) < 460 && (!c.nightOnly || night);
        if (on !== c.root.visible) c.root.visible = on;
        if(!on)continue;
        if(c.aliens.length)realAliens(c.aliens);
        const h=hour??(night?22:G.run?.shift.id==="punta"?17:9);
        const turnout=h<2?.65:h<6?.12:h<11?.38:h<15?.7:h<17?.46:h<23?1:.82;
        const count=extreme?Math.ceil(turnout*c.people.length):c.people.length;
        c.people.forEach((e,i)=>{
          if(e.state!=="stand"||e.bubble?.visible)return;
          e.absent=i>=count;e.P.visible=!e.absent;
        });
      }
    }
    interact(dt); if (hands.length) holdThings(dt);
    for (const c of groups) {
      if (!c.root.visible) continue;
      if (c.dance) c.people.forEach((e, i) => { if (e.state === "stand" && i % 3) { e.fig.rotation.y = Math.sin(t * 2.6 + i) * 0.4; e.fig.position.x = Math.sin(t * 5.2 + i * 1.7) * 0.35; } });
      for (const e of c.aliens) {
        if (e.state !== "stand") continue;
        const u = e.fig.userData, ph = u.ph, bob = Math.abs(Math.sin(t * 4.2 + ph)) * 1.6;
        const b = u.body; b.position.y = bob; b.rotation.y = Math.sin(t * 2 + ph) * 0.5; b.rotation.z = Math.sin(t * 4.2 + ph) * 0.1;
        u.arms[0].rotation.z = 2.3 + Math.sin(t * 7 + ph) * 0.6; u.arms[1].rotation.z = -1.0 + Math.sin(t * 6 + ph) * 0.5;
      }
      if (c.ufo) {
        c.ufo.rotation.y += dt * 0.9; c.ufo.position.y = 64 + Math.sin(t * 1.3) * 3;
        c.ufo.userData.lamps.forEach((l, i) => { l.visible = ((t * 6 + i) | 0) % 2 === 0; });
      }
      if (c.smoke) {
        const arr = c.smoke.geometry.attributes.position.array;
        c.smokers.forEach((s, i) => {
          for (let k = 0; k < c.PUF; k++) {
            const age = ((t * 0.35 + k / c.PUF + i * 0.17) % 1), o = (i * c.PUF + k) * 3;
            arr[o] = s.x + Math.sin(age * 5 + k) * (1 + age * 2.5); arr[o + 1] = s.P.visible?11.8 + age * 13:-100; arr[o + 2] = s.y + Math.cos(age * 4 + i) * (1 + age * 2.5);
          }
        });
        c.smoke.geometry.attributes.position.needsUpdate = true;
      }
    }
  }

  // ============================================================
  // URTI, FUGA E SANGUE
  // Sotto i 25 px/s la gente è solida (il taxi si ferma contro di loro); più veloci, cadono. Se poi il taxi
  // passa sopra chi è a terra, perde sangue e si dimena. Chi assiste urla e scappa.
  // ============================================================
  const SCREAMS = ["AAAH!", "AIUTO!", "NOOO!", "ODDIO!", "FERMO!"];
  const SHOUTS = ["Aiuto!", "Ha investito qualcuno!", "Chiamate un'ambulanza!", "Assassino!", "Oddio, il sangue!", "Fermatelo!"];
  const bubbleTex = SCREAMS.map((txt) => {
    const c = document.createElement("canvas"); c.width = 128; c.height = 56;
    const x = c.getContext("2d"); x.fillStyle = "#fff6e0"; x.strokeStyle = "#1c1c1e"; x.lineWidth = 4;
    x.beginPath(); x.roundRect(4, 4, 120, 36, 10); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(52, 40); x.lineTo(64, 54); x.lineTo(72, 40); x.fill();
    x.fillStyle = "#c3121a"; x.font = "bold 24px Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, 64, 22);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const poolGeo = new THREE.CircleGeometry(1, 18);
  const bloodMat = new THREE.MeshBasicMaterial({ color: "#7a0c10", transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const gooMat = new THREE.MeshBasicMaterial({ color: "#2fcf63", transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const aloft = () => (G.player.lift || 0) > 6;

  function showBubble(e, idx) {
    if (!e.bubble) {
      e.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex[idx], depthWrite: false, color: "#a8a49b", toneMapped: false }));
      e.bubble.scale.set(11 / K, 4.8 / K, 1); e.bubble.position.y = 20; e.P.add(e.bubble);
    }
    e.bubble.material.map = bubbleTex[idx]; e.bubble.visible = true; e.bubbleT = 3.2 + rnd() * 2;
  }
  function setPose(e, pose) { if (e.kind === "p") e.fig.userData.pose = pose; }
  function fleeFrom(e, x, z, secs, speed) {
    const dx = e.P.position.x - x, dz = e.P.position.z - z;
    e.dir = Math.atan2(dz, dx) + (rnd() - 0.5) * 1.2; e.P.rotation.y = -e.dir; e.state = "flee"; e.t = secs; e.speed = speed;
    setPose(e, "Run");
  }
  function emit(c, e, n) {
    const arr = c.spray.geometry.attributes.position.array;
    for (let k = 0; k < n; k++) {
      const i = c.sprayI = (c.sprayI + 1) % c.NS, a = rnd() * 6.283, sp = 6 + rnd() * 16;
      arr[i * 3] = e.P.position.x; arr[i * 3 + 1] = 3 + rnd() * 3; arr[i * 3 + 2] = e.P.position.z;
      c.sprayVel[i * 3] = Math.cos(a) * sp; c.sprayVel[i * 3 + 1] = 10 + rnd() * 18; c.sprayVel[i * 3 + 2] = Math.sin(a) * sp; c.sprayLife[i] = 0.7 + rnd() * 0.5;
    }
    c.spray.material.color.set(e.kind === "a" ? "#2fcf63" : "#c3121a");
  }
  function startWitnesses(c, from, runover) {
    let shouted = false;
    for (const e of c.all) {
      if (e.absent||e === from || e.state !== "stand") continue;
      const d = Math.hypot(e.P.position.x - from.P.position.x, e.P.position.z - from.P.position.z);
      if (d > (runover ? 110 : 80) || rnd() < 0.15) continue;
      showBubble(e, (rnd() * SCREAMS.length) | 0);
      if (rnd() < 0.3) { e.state = "scream"; e.t = 3.5 + rnd() * 2; setPose(e, "Wave"); }
      else fleeFrom(e, from.P.position.x, from.P.position.z, 2.5 + rnd() * 2, 24 + rnd() * 8);
      if (!shouted && T.say && rnd() < 0.7) { shouted = true; T.say(pick(SHOUTS)); }
    }
  }
  function knock(c, e) {
    const pl = G.player, a = pl.angle, sp = Math.abs(pl.speed || 0);
    e.state = "down"; e.t = 9; e.run = false; e.vx = Math.cos(a) * sp * 0.5; e.vz = Math.sin(a) * sp * 0.5;
    if (e.kind === "p") e.fig.userData.down = true;
    if (e.bubble) e.bubble.visible = false;
    pl.vx *= 0.6; pl.vy *= 0.6;
    startWitnesses(c, e, false);
    if (T.crowdHit) T.crowdHit("hit");
  }
  function runOver(c, e) {
    const pl = G.player;
    e.run = true; e.bleed = 1.6; e.t = 26;
    e.pool = new THREE.Mesh(poolGeo, e.kind === "a" ? gooMat : bloodMat);
    e.pool.rotation.x = -Math.PI / 2; e.pool.position.set(e.P.position.x, 0.62, e.P.position.z); e.pool.scale.setScalar(0.5); e.pool.renderOrder = 2;
    c.root.add(e.pool); e.poolR = 0.5;
    pl.vx *= 0.9; pl.vy *= 0.9;
    startWitnesses(c, e, true);
    if (T.crowdHit) T.crowdHit("runover");
  }

  function interact(dt) {
    const pl = G.player, wheels = G.state === "playing" && !G.onFoot && !aloft();
    const sp = Math.abs(pl.speed || 0);
    const honk = wheels && sp < 25 && T._debug && T._debug.input && T._debug.input.spaceDown;
    for (const c of groups) {
      if (!c.root.visible) continue;
      for (const e of c.all) {
        if(e.absent)continue;
        const P = e.P, dx = P.position.x - pl.x, dz = P.position.z - pl.y, d = Math.hypot(dx, dz);
        if (e.bubble && e.bubble.visible) { e.bubbleT -= dt; if (e.bubbleT <= 0) e.bubble.visible = false; }
        switch (e.state) {
          case "stand":
            if (wheels && sp >= 25 && d < 7.5) knock(c, e);
            else if (honk && d < 45 && d > 0.1 && (dx * Math.cos(pl.angle) + dz * Math.sin(pl.angle)) > 0) fleeFrom(e, pl.x, pl.y, 2, 18);
            break;
          case "scream":
            e.t -= dt; if (e.t <= 0) { e.state = "stand"; setPose(e, e.basePose); }
            break;
          case "flee":
            P.position.x += Math.cos(e.dir) * e.speed * dt; P.position.z += Math.sin(e.dir) * e.speed * dt;
            if (M.collideBuildings(P.position.x, P.position.z, 2)) { P.position.x -= Math.cos(e.dir) * e.speed * dt; P.position.z -= Math.sin(e.dir) * e.speed * dt; e.t = Math.min(e.t, 0.2); }
            e.t -= dt; if (e.t <= 0) { e.state = "return"; e.t = 20; setPose(e, "Walk"); }
            break;
          case "return": {
            const hx = e.home.x - P.position.x, hz = e.home.y - P.position.z, hd = Math.hypot(hx, hz);
            e.t -= dt;
            if (hd < 1.5 || e.t <= 0) { P.position.set(e.home.x, 0, e.home.y); P.rotation.y = e.rot; e.state = "stand"; setPose(e, e.basePose); break; }
            P.position.x += hx / hd * 22 * dt; P.position.z += hz / hd * 22 * dt; P.rotation.y = -Math.atan2(hz, hx);
            break;
          }
          case "down": {
            P.position.x += e.vx * dt; P.position.z += e.vz * dt;
            const k = Math.exp(-3.2 * dt); e.vx *= k; e.vz *= k;
            if (e.kind === "a") { e.fig.rotation.z = Math.min(1.5, e.fig.rotation.z + dt * 6); e.fig.position.y = 1.8; }
            if (!e.run && wheels && sp > 8 && d < 6.5) runOver(c, e);
            if (e.run) {
              // si dimena: rotolamenti e scatti, sempre più deboli
              const w = Math.min(1, e.t / 12);
              e.fig.rotation.y = Math.sin(t * 11 + e.P.id) * 0.7 * w; e.fig.position.x = Math.sin(t * 17 + e.P.id) * 0.9 * w;
              if (e.kind === "p") e.fig.rotation.x = Math.sin(t * 8) * 0.14 * w;
              if (e.bleed > 0) { e.bleed -= dt; emit(c, e, 2); }
              if (e.pool && e.poolR < 8) { e.poolR = Math.min(8, e.poolR + dt * 1.3); e.pool.scale.setScalar(e.poolR); }
            }
            e.t -= dt;
            if (e.t <= 0) {
              if (e.run) { e.state = "gone"; e.t = 50; P.visible = false; }
              else { e.state = "stand"; if (e.kind === "p") e.fig.userData.down = false; else { e.fig.rotation.z = 0; e.fig.position.y = 0; } setPose(e, e.basePose); showBubble(e, (rnd() * SCREAMS.length) | 0); }
            }
            break;
          }
          case "gone":
            e.t -= dt;
            if (e.pool && e.t < 12) { e.pool.material = e.pool.material.clone(); e.pool.material.opacity = Math.max(0, e.t / 12 * 0.88); }
            if (e.t <= 0) {
              if (e.pool) { c.root.remove(e.pool); e.pool.material.dispose?.(); e.pool = null; }
              P.position.set(e.home.x, 0, e.home.y); P.rotation.y = e.rot; P.visible = true;
              Object.assign(e.fig.rotation, { x: 0, y: 0, z: 0 }); e.fig.position.set(0, 0, 0);
              if (e.kind === "p") e.fig.userData.down = false;
              e.state = "stand"; e.run = false; setPose(e, e.basePose);
            }
            break;
        }
      }
      // particelle dei schizzi
      const arr = c.spray.geometry.attributes.position.array;
      let any = false;
      for (let i = 0; i < c.NS; i++) {
        if (c.sprayLife[i] <= 0) continue;
        any = true; c.sprayLife[i] -= dt; c.sprayVel[i * 3 + 1] -= 60 * dt;
        arr[i * 3] += c.sprayVel[i * 3] * dt; arr[i * 3 + 1] += c.sprayVel[i * 3 + 1] * dt; arr[i * 3 + 2] += c.sprayVel[i * 3 + 2] * dt;
        if (c.sprayLife[i] <= 0 || arr[i * 3 + 1] < 0.7) { c.sprayLife[i] = 0; arr[i * 3 + 1] = -999; }
      }
      if (any) c.spray.geometry.attributes.position.needsUpdate = true;
    }
  }

  // Contro la gente in piedi il taxi lento si ferma (collisione cerchio-cerchio).
  function solid(x, y, rad) {
    if (G.state !== "playing" || G.onFoot || Math.abs(G.player.speed || 0) >= 25) return null;
    let best = null;
    for (const c of groups) {
      if (!c.root.visible) continue;
      for (const e of c.all) {
        if (e.absent||e.state === "down" || e.state === "gone") continue;
        const dx = x - e.P.position.x, dz = y - e.P.position.z, d = Math.hypot(dx, dz), lim = rad + 2.4 * Math.max(K, 0.6);
        if (d < lim && (!best || lim - d > best.push)) best = { nx: d > 0.01 ? dx / d : 1, ny: d > 0.01 ? dz / d : 0, push: lim - d };
      }
    }
    return best;
  }

  // Pugno a piedi: colpisce chi sta davanti entro ~6 m (cono largo); cade e poi si rialza e protesta.
  function punch(x, z, angle) {
    const ca = Math.cos(angle), sa = Math.sin(angle);
    let best = null, bd = 20, bc = null;
    for (const c of groups) {
      if (!c.root.visible) continue;
      for (const e of c.all) {
        if (e.absent||e.state === "down" || e.state === "gone") continue;
        const dx = e.P.position.x - x, dz = e.P.position.z - z, d = Math.hypot(dx, dz);
        if (d >= bd) continue;
        if (dx * ca + dz * sa > d * 0.05 || d < 7) { bd = d; best = e; bc = c; }
      }
    }
    if (!best) return false;
    best.state = "down"; best.t = 3.2; best.run = false; best.vx = ca * 16; best.vz = sa * 16;
    if (best.kind === "p") best.fig.userData.down = true;
    if (best.bubble) best.bubble.visible = false;
    startWitnesses(bc, best, false);
    return true;
  }
  // Esplosione: chi è vicino cade e si rialza, gli altri scappano.
  function blast(x, z, near, far) {
    for (const c of groups) {
      if (!c.root.visible) continue;
      for (const e of c.all) {
        if (e.absent || e.state === "down" || e.state === "gone") continue;
        const dx = e.P.position.x - x, dz = e.P.position.z - z, d = Math.hypot(dx, dz) || 1;
        if (d < near) {
          e.state = "down"; e.t = 4 + rnd() * 2; e.run = false; e.vx = dx / d * 24; e.vz = dz / d * 24;
          if (e.kind === "p") e.fig.userData.down = true;
          if (e.bubble) e.bubble.visible = false;
        } else if (d < far) {
          showBubble(e, (rnd() * SCREAMS.length) | 0);
          fleeFrom(e, x, z, 3 + rnd() * 2, 24 + rnd() * 8);
        }
      }
    }
  }
  return { update, groups, solid, punch, blast };
}
