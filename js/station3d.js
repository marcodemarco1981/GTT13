// ============================================================
// STAZIONE FS: zona molto frequentata, con viaggiatori di ogni origine
// e, ai margini, qualche tipo equivoco (spacciatori, prostitute) che
// bazzica la zona. Il ruolo dipende dal comportamento, non dall'aspetto:
// ogni gruppo pesca i colori della pelle dalla stessa tavolozza.
// ============================================================
export function initStation({ THREE, scene, M, G, createPersonFigure, personK = 1, foot, toast, say }) {
  const loc = M.locs.find(l => /^Stazione/.test(l.name));
  if (!loc) return { update() {} };
  const SKINS = ["#f1c9a5", "#e6b794", "#d4a07e", "#b97f58", "#8d5a3a", "#6a4129", "#4a2e1d", "#3a2417"];
  const HAIR = ["#15110e", "#241a12", "#3a2a1a", "#6a4a2a", "#9a9288", "#0f0d0b"];
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
  // Il piazzale pedonale davanti alla stazione: i viaggiatori stanno qui, non sparsi sul viale.
  const PLAZA = [[10457, 9283], [10500, 9269], [10518, 9320], [10586, 9297]];
  const onPlaza = (spread = 15) => {
    for (let i = 0; i < 80; i++) {
      const k = (Math.random() * (PLAZA.length - 1)) | 0, u = Math.random(), a = PLAZA[k], b = PLAZA[k + 1];
      const x = a[0] + (b[0] - a[0]) * u + rnd(-spread, spread), y = a[1] + (b[1] - a[1]) * u + rnd(-spread, spread);
      if (M.collideBuildings(x, y, 4)) continue;
      const rd = M.nearestRoad(x, y);
      if (rd && rd.cls !== "pedestrian" && rd.dist < rd.w / 2 + 7) continue;
      return { x, y };
    }
    return { x: PLAZA[1][0], y: PLAZA[1][1] };
  };
  const people = [];
  function add(role, look, spot) {
    const fig = createPersonFigure({ model: (Math.random() * 11) | 0, hair: pick(HAIR), skinTone: pick(SKINS), ...look });
    fig.scale.setScalar(personK); fig.position.set(spot.x, 0.06, spot.y); fig.visible = false; scene.add(fig);
    const p = { role, fig, x: spot.x, y: spot.y, tx: spot.x, ty: spot.y, wait: rnd(0, 4), sp: rnd(8, 12), ang: Math.random() * 6.283 };
    people.push(p); return p;
  }
  const JACKETS = ["#c9503a", "#3f6fa6", "#5a8f4a", "#d8a63a", "#7a5aa6", "#3a3f4d", "#b8b2a4", "#2f7f7a", "#a64a6a"];
  // viaggiatori e pendolari, tutti i giorni
  for (let i = 0; i < 15; i++) add("walk", { jacket: pick(JACKETS), pants: pick(["#2b2f3a", "#3a3f4d", "#5a4a3a", "#27364a"]) }, onPlaza());
  // chi bazzica la zona: fermo ai margini, in piccoli gruppi
  const spots = [onPlaza(18), onPlaza(18), onPlaza(18)];
  for (let i = 0; i < 6; i++) { const s = spots[i % 3]; add("loiter", { jacket: i % 2 ? "#23252a" : "#4a3a3a", pants: "#1f2228", cap: true }, { x: s.x + rnd(-5, 5), y: s.y + rnd(-5, 5) }); }
  for (let i = 0; i < 3; i++) { const s = onPlaza(18); add("stand", { jacket: pick(["#d23a6a", "#e0b33a", "#8a3fc0"]), pants: "#20222a" }, s); }

  const camDist = () => Math.hypot(G.camera.x - loc.x, G.camera.y - loc.y);
  let acc = 0;
  // Chi bazzica la zona si fa avanti quando passi a piedi: offerte (solo a parole), poi si tira indietro.
  const OFFERS = {
    loiter: [["Psst, tassista… roba buona, ti interessa?", "Uno spacciatore ti sussurra: «Psst… roba buona, ti interessa?»"], ["Ehi amico, ho quello che cerchi. Prezzi onesti.", "Uno spacciatore: «Ehi amico, ho quello che cerchi. Prezzi onesti.»"]],
    stand: [["Ciao bello, serata solitaria? Vieni con me.", "Una prostituta ti chiama: «Ciao bello, serata solitaria? Vieni con me.»"], ["Hai da accendere? O vuoi compagnia?", "Una prostituta: «Hai da accendere? O vuoi compagnia?»"]],
  };
  function offers(dt) {
    if (!foot) return;
    for (const p of people) {
      p.cool = (p.cool || 0) - dt;
      if (p.role === "walk" || p.cool > 0) continue;
      const d = Math.hypot(foot.x - p.x, foot.y - p.y);
      if (d > 14) continue;
      p.cool = 40;
      p.ang = Math.atan2(foot.y - p.y, foot.x - p.x);
      const o = pick(OFFERS[p.role]);
      if (say) say(o[0]);
      if (toast) toast(o[1] + " Rifiuta e prosegui.", "info");
      break;
    }
  }
  function update(dt, onFoot) {
    if (onFoot) offers(dt);
    acc += dt;
    const near = camDist() < 420;
    for (const p of people) {
      if (p.fig.visible !== near) p.fig.visible = near;
      if (!near) continue;
      if (p.role === "walk") {
        if (p.wait > 0) p.wait -= dt;
        else {
          const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
          if (d < 2) { const t = onPlaza(); p.tx = t.x; p.ty = t.y; p.wait = Math.random() < 0.4 ? rnd(2, 6) : 0; }
          else {
            const nx = p.x + dx / d * p.sp * dt, ny = p.y + dy / d * p.sp * dt;
            if (M.collideBuildings(nx, ny, 3)) { p.tx = p.x; p.ty = p.y; p.wait = 0.3; }
            else { p.x = nx; p.y = ny; p.ang = Math.atan2(dy, dx); }
          }
        }
      } else {
        // fermi, ogni tanto si voltano a guardarsi intorno
        if ((p.wait -= dt) <= 0) { p.wait = rnd(2, 6); p.ang += rnd(-1.4, 1.4); }
      }
      p.fig.position.set(p.x, 0.06, p.y);
      p.fig.rotation.y = -p.ang;
    }
  }
  return { update, people };
}
