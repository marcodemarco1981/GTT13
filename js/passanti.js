// Comportamento dei passanti, comune a 2D e 3D: svoltano agli incroci, si fermano a parlare,
// si scansano fra loro, saltano via se arriva il taxi, vengono sbalzati se colpiti e poi si rialzano.
(() => {
  "use strict";
  const CELL = 40, ends = new Map();
  let ready = false;
  const key = (x, y) => Math.floor(x / CELL) * 8192 + Math.floor(y / CELL);
  const walkable = r => !(r.lvl > 0) && r._total > 40 && !/^(trunk|motorway)/.test(r.cls);
  const paved = r => r.cls === "pedestrian" || r.cls === "living_street";
  function prepare() {
    ready = true;
    for (const r of window.GameMap.roads) if (walkable(r)) for (const last of [0, 1]) {
      const p = r.pts[last ? r.pts.length - 1 : 0], k = key(p.x, p.y);
      if (!ends.has(k)) ends.set(k, []);
      ends.get(k).push({ r, last, x: p.x, y: p.y });
    }
  }
  // Distanza dal centro strada: marciapiede, oppure in mezzo alla via se è pedonale.
  const lane = (r, side) => side * (paved(r) ? (0.12 + Math.random() * 0.3) * r.w : r.w * 0.5 + 6.5);
  // In fondo alla strada prosegue in una via collegata; se non c'è, torna indietro sullo stesso lato.
  function turn(pd, point) {
    if (!ready) prepare();
    const road = pd.road, atEnd = pd.s > road._total, e = road.pts[atEnd ? road.pts.length - 1 : 0];
    const options = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of ends.get(key(e.x + i * CELL, e.y + j * CELL)) || [])
      if (o.r !== road && Math.hypot(o.x - e.x, o.y - e.y) < 26) options.push(o);
    pd.crossed = false;
    if (!options.length || Math.random() < 0.18) {
      pd.s = atEnd ? road._total : 0; pd.dir = atEnd ? -1 : 1; pd.lat = -pd.lat; return;
    }
    const o = options[Math.random() * options.length | 0], dir = o.last ? -1 : 1, s = o.last ? o.r._total - 1 : 1;
    let best = null;
    for (const side of [1, -1]) {
      const lat = lane(o.r, side), q = point(o.r, s, dir, lat), d = Math.hypot(q.x - pd.x, q.y - pd.y);
      if (!best || d < best.d) best = { lat, q, d };
    }
    // Lo scarto fra le due vie si riassorbe camminando: niente salti.
    pd.road = o.r; pd.s = s; pd.dir = dir; pd.lat = best.lat; pd.ox = pd.x - best.q.x; pd.oy = pd.y - best.q.y; pd.glide = 1;
  }
  const calm = pd => !(pd.down > 0) && !(pd.fright > 0) && !pd.crossing && !(pd.calling > 0) && pd.sp < 15;
  const LINES = ["Mandi!", "Attento!", "Ma guarda dove vai!", "Oh, piano!", "Orcocan!"];
  function mind(G, pd, dt, driving, say) {
    const p = G.player, free = calm(pd);
    pd.go = (pd.go ?? 1) + ((pd.pause > 0 || pd.down > 0 ? 0 : 1) - (pd.go ?? 1)) * Math.min(1, dt * 5);
    // Spinta ricevuta in un urto o in un'esplosione.
    if (pd.kx || pd.ky) {
      pd.ox = (pd.ox || 0) + pd.kx * dt; pd.oy = (pd.oy || 0) + pd.ky * dt;
      const k = Math.exp(-3.4 * dt); pd.kx *= k; pd.ky *= k;
      if (Math.hypot(pd.kx, pd.ky) < 1.5) pd.kx = pd.ky = 0;
    }
    if (pd.react > 0) pd.react -= dt;
    // Salto di lato davanti al taxi.
    if (driving && !(pd.down > 0) && p.speed > 28) {
      const c = Math.cos(p.angle), s = Math.sin(p.angle), dx = pd.x - p.x, dy = pd.y - p.y, a = dx * c + dy * s, l = dy * c - dx * s;
      const danger = a > 0 && a < 16 + p.speed * 0.95 && Math.abs(l) < 8;
      // Decide una volta per ogni avvicinamento: a velocità alta molti non fanno in tempo.
      if (danger && pd.dodge === undefined) { pd.dodge = Math.random() < Math.max(0.3, Math.min(0.96, 1.15 - p.speed / 170)); if (!pd.dodge) pd.react = 1.2; }
      if (danger) pd.dodgeT = 1.5;
      if (danger && pd.dodge && !(pd.leap > 0)) {
        pd.leap = 0.55; pd.leapX = -s * (l >= 0 ? 1 : -1) * 34; pd.leapY = c * (l >= 0 ? 1 : -1) * 34; pd.react = 1.4; pd.pause = 0; pd.chat = null;
        if (Math.random() < 0.35) say(LINES[Math.random() * LINES.length | 0]);
      }
    }
    if (pd.dodge !== undefined && (pd.dodgeT -= dt) <= 0) pd.dodge = undefined;
    if (pd.leap > 0) { pd.leap -= dt; pd.ox = (pd.ox || 0) + pd.leapX * dt; pd.oy = (pd.oy || 0) + pd.leapY * dt; }
    if (!free) { if (pd.chat) { pd.chat.with.chat = null; pd.chat = null; } return; }
    if (pd.chat) {
      const o = pd.chat.with;
      if (!(pd.pause > 0) || !G.peds.includes(o) || !calm(o)) { if (o.chat?.with === pd) o.chat = null; pd.chat = null; }
      return;
    }
    let near = null, best = 13;
    for (const o of G.peds) {
      if (o === pd) continue;
      const dx = pd.x - o.x, dy = pd.y - o.y, d = Math.hypot(dx, dy);
      // Si scansano senza passarsi attraverso.
      if (d < 4.4 && d > 0.05 && !(o.down > 0) && !(pd.pause > 0)) { const f = (4.4 - d) * 5 * dt; pd.ox = (pd.ox || 0) + dx / d * f; pd.oy = (pd.oy || 0) + dy / d * f; }
      if (d < best && calm(o) && !o.chat) { best = d; near = o; }
    }
    if (near && !(pd.pause > 0) && !(pd.chatty > 0) && Math.random() < dt * 0.55) {
      const t = 6 + Math.random() * 9;
      pd.chat = { with: near, first: true, t0: Math.random() * 6 }; near.chat = { with: pd, first: false, t0: pd.chat.t0 };
      pd.pause = near.pause = t; pd.chatty = near.chatty = t + 25;
    }
    if (pd.chatty > 0) pd.chatty -= dt;
  }
  // Orientamento finale: chi parla guarda l'interlocutore.
  function face(pd, dt) {
    const o = pd.chat?.with || pd.talkTo;
    if (pd.talkTo && !(pd.pause > 0)) pd.talkTo = null;
    if (!o || !(pd.pause > 0)) return;
    const want = Math.atan2(o.y - pd.y, o.x - pd.x), d = Math.atan2(Math.sin(want - pd.angle), Math.cos(want - pd.angle));
    pd.angle += d * Math.min(1, dt * 6);
  }
  const SMALL = ["Mandi! Bella giornata, no?", "Un tai di vin? Volentieri, ma dopo.", "Cerca il Castello? Sempre dritto in su.", "Oggi in centro c'è un sacco di gente.",
    "Ma lei è il tassista? La vedo sempre correre!", "Scusi, ho l'autobus tra due minuti.", "Il mercato è in Piazza Matteotti, la mattina.", "Ha visto che tempo? Domani piove.",
    "Mandi mandi!", "La stazione è giù per Viale Europa Unita.", "Piano con quella macchina, eh!", "Il frico più buono? Quello di mia nonna.", "Sto aspettando un'amica, è sempre in ritardo.", "Se va in Via Mercatovecchio, si fermi sotto i portici."];
  let last = -1;
  function talk(G, pd, foot, say, toast) {
    let i; do i = Math.random() * SMALL.length | 0; while (i === last); last = i;
    pd.pause = 4.5; pd.talkTo = foot; pd.chat = null; pd.hello = 1.6;
    say(SMALL[i], true); toast("«" + SMALL[i] + "»", "info");
  }
  window.GttPassanti = { turn, mind, face, talk, lane, walkable, paved, calm };
})();
