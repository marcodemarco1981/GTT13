// ============================================================
// GRIGLIATA DA MARCO: dopo la consegna del prosecco e di Mattia, il giardino
// di Casa di Marco si anima (griglia con fumo, tavolo con bottiglie, invitati).
// A piedi, avvicinandosi agli invitati, partono battute da grigliata.
// ============================================================
export function initGrigliata({ THREE, scene, M, G, createPersonFigure, personK = 1, foot, toast, say }) {
  const loc = M.locs.find((l) => /^Casa di Marco/.test(l.name));
  if (!loc) return { update() {} };
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
  // posto libero da edifici e strade, vicino alla casa
  let spot = { x: loc.x + 22, y: loc.y + 8 }, best = -1;
  for (let i = 0; i < 400; i++) {
    const a = Math.random() * 6.283, r = 14 + Math.random() * 34, x = loc.x + Math.cos(a) * r, y = loc.y + Math.sin(a) * r;
    if (M.collideBuildings(x, y, 11)) continue;
    const rd = M.nearestRoad(x, y), d = rd ? Math.hypot(rd.x - x, rd.y - y) : 99;
    if (d > best) { best = d; spot = { x, y }; }
  }
  const root = new THREE.Group(); root.position.set(spot.x, 0, spot.y); root.visible = false; scene.add(root);
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); root.add(o); return o; };
  // griglia
  add(new THREE.BoxGeometry(3.4, 1.4, 2.2), mat("#2a2a2e"), 0, 1.6, 0);
  const embers = add(new THREE.BoxGeometry(3.0, 0.2, 1.9), new THREE.MeshBasicMaterial({ color: "#ff6a1e" }), 0, 2.4, 0);
  for (const sx of [-1.4, 1.4]) for (const sz of [-0.8, 0.8]) add(new THREE.BoxGeometry(0.2, 1.0, 0.2), mat("#1c1c1f"), sx, 0.5, sz);
  // tavolo con bottiglie e bicchieri
  add(new THREE.BoxGeometry(8, 0.3, 2.6), mat("#7a5a3a"), 0, 2.2, 6.5);
  for (const sx of [-3.5, 3.5]) for (const sz of [5.5, 7.5]) add(new THREE.BoxGeometry(0.3, 2.1, 0.3), mat("#5a3f28"), sx, 1.05, sz);
  const glass = mat("#2f6a3a", { roughness: 0.3 });
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.22, 0.28, 1.2, 8), glass, -3 + i * 1.1, 2.95, 6.5 + (i % 2 ? 0.5 : -0.4));
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.2, 0.15, 0.5, 8), mat("#eaeaea", { transparent: true, opacity: 0.8 }), -2.2 + i * 1.5, 2.6, 7.1);
  // gazebo di luci
  const bulb = new THREE.MeshBasicMaterial({ color: "#ffd98a" });
  for (const sx of [-5, 5]) add(new THREE.CylinderGeometry(0.12, 0.12, 6, 6), mat("#3a3a3a"), sx, 3, -3);
  for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.2, 6, 5), bulb, -5 + i * 1.25, 5.6 - Math.sin((i / 8) * Math.PI) * 0.7, -3);
  // fumo
  const smoke = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.MeshBasicMaterial({ color: "#c9c9ce", transparent: true, opacity: 0.35, depthWrite: false });
    const o = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), m); root.add(o); smoke.push({ o, m, ph: i / 9 });
  }
  // invitati attorno alla griglia
  const GUESTS = [
    { name: "Marco", lines: ["La salsiccia è quasi cruda, ma il prosecco è già finito.", "Non toccare la griglia: c'è la mia reputazione lì sopra.", "Ce n'è per tutti! Cioè, quasi tutti."] },
    { name: "Mattia", lines: ["Ti voglio bene, giuro! Anche alla tua targa!", "Il Ledra mi sembra Venezia. Gondola?", "Ho bevuto un bicchiere. Uno solo. Alto."] },
    { name: "Un invitato", lines: ["Chi ha messo la costina nel gelato?", "Questa salsiccia ha visto cose.", "I vicini chiamano i vigili ogni mezz'ora: è tradizione."] },
    { name: "Una invitata", lines: ["Si balla in mutande dopo le dieci. È scritto sul volantino.", "Il cane ha mangiato tre bistecche e sta benissimo, io no.", "Ho ancora la brace nei capelli e nell'anima."] },
  ];
  const JACKETS = ["#c9503a", "#3f6fa6", "#5a8f4a", "#d8a63a", "#7a5aa6", "#b8b2a4", "#2f7f7a", "#a64a6a"];
  const people = [];
  for (let i = 0; i < 9; i++) {
    const g = GUESTS[i < 4 ? i : 2 + (i % 2)], a = (i / 9) * 6.283 + rnd(-0.2, 0.2), r = rnd(5, 10);
    const fig = createPersonFigure({ model: (Math.random() * 11) | 0, jacket: pick(JACKETS), pants: pick(["#2b2f3a", "#3a3f4d", "#5a4a3a"]), hair: pick(["#15110e", "#3a2a1a", "#9a9288", "#6a4a2a"]) });
    fig.scale.setScalar(personK);
    const x = spot.x + Math.cos(a) * r, y = spot.y + Math.sin(a) * r;
    fig.position.set(x, 0.06, y); fig.rotation.y = -(Math.atan2(spot.y - y, spot.x - x)); fig.visible = false; scene.add(fig);
    people.push({ g, fig, x, y, cool: rnd(0, 6), wait: rnd(2, 6) });
  }
  let t = 0;
  function update(dt, onFoot) {
    const active = !!(G.run && G.grigliata === G.run);
    const near = active && Math.hypot(G.camera.x - spot.x, G.camera.y - spot.y) < 520;
    root.visible = near;
    for (const p of people) p.fig.visible = near;
    if (!near) return;
    t += dt;
    embers.material.color.setHSL(0.06 + Math.sin(t * 7) * 0.01, 1, 0.5 + Math.sin(t * 11) * 0.06);
    for (const s of smoke) {
      const k = (t * 0.22 + s.ph) % 1;
      s.o.position.set(Math.sin(t * 0.6 + s.ph * 9) * 1.2 + k * 3, 3 + k * 22, Math.cos(t * 0.5 + s.ph * 7) * 0.6);
      s.o.scale.setScalar(0.8 + k * 4.2); s.m.opacity = 0.38 * (1 - k);
    }
    for (const p of people) {
      p.cool -= dt;
      if ((p.wait -= dt) <= 0) { p.wait = rnd(2, 6); p.fig.rotation.y += rnd(-0.5, 0.5); }
      if (onFoot && foot && p.cool <= 0 && Math.hypot(foot.x - p.x, foot.y - p.y) < 14) {
        p.cool = 30;
        const line = pick(p.g.lines);
        if (say) say(line);
        if (toast) toast(p.g.name + ": «" + line + "»", "info");
      }
    }
  }
  return { update, spot };
}
