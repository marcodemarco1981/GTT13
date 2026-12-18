// ============================================================
// STORIE DI UDINE: missioni a capitoli, proposte via radio durante i turni.
// Riusano la chiamata normale (segnalini, percorso, mappa) con regole proprie.
// ============================================================
(function () {
  "use strict";
  const KEY = "taxiUdineStory_v1";
  const CHAPTERS = [
    { title: "La valigetta", from: "Piazza Matteotti", to: "Stazione FS", reward: 15,
      offer: "Dott. Pittini: mi porti in stazione. E attento: la valigetta non deve prendere colpi.",
      aboard: "Piano, mi raccomando. Un solo urto e salta tutto.", win: "Perfetto. Si ricordi: non mi ha mai visto.",
      smooth: true },
    { title: "Segui quella macchina", from: "Stazione FS", to: "Piazza Primo Maggio", reward: 18,
      offer: "Signora Elena: quello con la valigetta è mio marito! Venga a prendermi, presto.",
      aboard: "Eccolo, l'auto nera! Gli stia dietro senza farsi notare troppo.", win: "Lo sapevo, va dall'avvocato. Grazie!",
      follow: true },
    { title: "Non ha pagato!", from: "Piazza San Cristoforo", to: "Piazzale Cella", reward: 20,
      offer: "Sandro del bar: un tale è scappato senza pagare trenta tajuts! Passi a prendermi.",
      aboard: "È in quella macchina nera. Lo raggiunga e gli stia incollato!", win: "Preso! Stasera offro io.",
      chase: true },
    { title: "Corsa in ospedale", from: "Piazza del Duomo", to: "Ospedale S. M. della Misericordia", reward: 22,
      offer: "Giulia: ci siamo, nasce il bambino! Venga subito in Piazza del Duomo.",
      aboard: "All'ospedale! Veloce, ma senza sbattere!", win: "È una bimba! La chiamiamo come la sua via preferita.",
      timed: true, smooth: true },
    { title: "Gran finale al Castello", from: "Piazza XX Settembre", to: "Castello di Udine", reward: 45,
      offer: "Dott. Pittini: ultima corsa. In Castello mi aspettano, e la valigetta è di nuovo con me.",
      aboard: "Niente varchi rossi: non voglio vigili. E il tempo stringe.", win: "Dentro c'erano le ricette della nonna. Il museo la ringrazia!",
      timed: true, clean: true },
  ];
  // Corse solidali, sempre disponibili: le signore anziane da portare in ospedale.
  const HOSPITAL = "Ospedale S. M. della Misericordia";
  const NONNE = [
    { name: "Signora Rosina", call: "ho la visita alle gambe, mi viene a prendere?", aboard: "Vada piano, giovanotto, che mi gira la testa.", win: "Che bravo! Tenga, e si prenda una caramella." },
    { name: "Signora Teresa", call: "devo fare le analisi e l'autobus non passa.", aboard: "Ai miei tempi qui era tutta campagna. Piano in curva!", win: "Mandi, frut! La prossima volta chiedo di lei." },
    { name: "Signora Ines", call: "mio marito è ricoverato e gli porto il pigiama.", aboard: "Senza scossoni, che ho anche il brodo nella borsa.", win: "Il brodo è salvo. Grazie di cuore." },
    { name: "Signora Delfina", call: "mi fa male l'anca, non riesco a camminare.", aboard: "Piano, piano. L'anca sente ogni buca.", win: "Mi ha trattata come una regina." },
  ];
  let done = 0;
  try { done = Math.max(0, Number(localStorage.getItem(KEY)) || 0); } catch (e) { /* salvataggio non disponibile */ }

  const T = window.TaxiGame;
  const app = document.getElementById("app");
  const card = document.createElement("div"); card.className = "story-card panel hidden"; app.append(card);
  const chip = document.createElement("div"); chip.className = "story-chip hidden"; app.append(chip);
  let cardTimer = 0, job = null;

  function show(title, text) {
    card.innerHTML = "";
    const b = document.createElement("b"); b.textContent = title;
    const p = document.createElement("p"); p.textContent = text;
    card.append(b, p); card.classList.remove("hidden");
    cardTimer = 7;
    T.say(text.replace(/^[^:]{0,24}: /, ""), true);
  }
  const loc = (name) => T._debug.M.locs.find((l) => l.name === name);
  function clear() { job = null; T._debug.G.fugitive = null; chip.classList.add("hidden"); }

  function nonna(run) {
    if (run.fares < (run.nonnaAt ?? 2)) return null;
    const dest = loc(HOSPITAL);
    const places = T._debug.M.locs.filter((l) => dest && Math.hypot(l.x - dest.x, l.y - dest.y) > 900);
    if (!places.length) return null;
    const pickup = places[(Math.random() * places.length) | 0];
    const who = NONNE[(run.nonnaSerial = (run.nonnaSerial ?? (Math.random() * NONNE.length) | 0) + 1) % NONNE.length];
    clear();
    job = { nonna: who, run };
    run.nonnaAt = run.fares + 3;
    show(who.name + " · in ospedale", who.name + ": " + who.call);
    return { pickup, dest };
  }

  function next(run) {
    if (run.practice) return null;
    if (done >= CHAPTERS.length || run.fares < (run.storyAt ?? 1)) return nonna(run);
    const ch = CHAPTERS[done], pickup = loc(ch.from), dest = loc(ch.to);
    if (!pickup || !dest) return null;
    clear();
    job = { ch, run };
    run.storyAt = run.fares + 2;
    show("Capitolo " + (done + 1) + " · " + ch.title, ch.offer);
    return { pickup, dest };
  }

  function picked(call) {
    const G = T._debug.G, M = T._debug.M;
    if (!job) return;
    if (job.nonna) {
      show(job.nonna.name, job.nonna.name + ": " + job.nonna.aboard);
      job.on = true; job.rough = 0; job.collisions = job.seen = G.run.collisions;
      return;
    }
    const ch = job.ch;
    show(ch.title, ch.aboard);
    job.on = true; job.time = 0; job.lost = 0; job.near = 0;
    job.collisions = G.run.collisions; job.ztl = G.run.ztlFines;
    const end = loc(ch.to), route = M.routeTo(call.pickup.x, call.pickup.y, end.node);
    job.limit = ch.timed ? Math.round((route ? route.dist : 2500) / 62 + 14) : ch.chase ? 75 : 0;
    if (ch.follow || ch.chase) {
      const poly = route ? route.poly.map((q) => ({ x: q.x, y: q.y })) : [{ x: end.x, y: end.y }];
      poly.push({ x: end.x, y: end.y });
      // L'auto parte un po' avanti, sulla strada verso la sua meta.
      const car = { x: call.pickup.x, y: call.pickup.y, angle: 0, idx: 0 };
      drive(car, poly, 130);
      job.car = car; job.poly = poly;
      G.fugitive = car;
      call.moving = true;
      call.dest = { id: end.id, name: ch.follow ? "l'auto nera" : "il fuggitivo", node: end.node, x: car.x, y: car.y };
      call.stops = [call.dest];
    }
  }

  function drive(car, poly, distance) {
    while (distance > 0 && car.idx < poly.length) {
      const t = poly[car.idx], dx = t.x - car.x, dy = t.y - car.y, d = Math.hypot(dx, dy);
      if (d > 0.01) car.angle = Math.atan2(dy, dx);
      if (d <= distance) { car.x = t.x; car.y = t.y; distance -= d; car.idx++; }
      else { car.x += dx / d * distance; car.y += dy / d * distance; distance = 0; }
    }
    return car.idx >= poly.length;
  }

  function fail(reason) {
    const run = job.run;
    clear();
    run.storyAt = run.fares + 1;
    T.failCall("Missione fallita: " + reason + " Ci riproverai più avanti.");
  }

  function delivered() {
    if (!job) return 0;
    if (job.nonna) {
      const G = T._debug.G, gentle = G.run.collisions === job.collisions && job.rough < 4;
      T.changeRep(gentle ? 6 : 2);
      show(gentle ? "Arrivata sana e salva" : "Arrivata, un po' scossa",
        job.nonna.name + ": " + (gentle ? job.nonna.win : "Sono arrivata… ma che spaventi!"));
      clear();
      return gentle ? 16 : 8;
    }
    const ch = job.ch;
    done++;
    try { localStorage.setItem(KEY, String(done)); } catch (e) { /* salvataggio non disponibile */ }
    T.changeRep(5);
    show(done >= CHAPTERS.length ? "Storia completata!" : "Capitolo superato", ch.win);
    clear();
    return ch.reward;
  }

  function tick(dt) {
    const G = T._debug.G, p = G.player, call = G.call;
    if (cardTimer > 0 && (cardTimer -= dt) <= 0) card.classList.add("hidden");
    if (!job) return;
    if (G.run !== job.run || !call || call.phase === "lost" || call.phase === "delivered") { clear(); return; }
    if (!job.on) return;
    if (job.nonna) {
      // Guida dolce: niente derapate, poca velocità e nessun urto.
      if (p.drifting || p.speed > 92) job.rough += dt;
      if (G.run.collisions > job.seen) { job.seen = G.run.collisions; show(job.nonna.name, job.nonna.name + ": Ahi, la mia schiena!"); }
      chip.textContent = job.nonna.name + " a bordo · " + (job.rough >= 4 || job.seen > job.collisions ? "è un po' scossa" : p.speed > 92 ? "rallenta!" : "guida dolce");
      chip.classList.toggle("hidden", G.state !== "playing" || G.onFoot);
      return;
    }
    const ch = job.ch;
    job.time += dt;
    if (ch.smooth && G.run.collisions > job.collisions + (ch.timed ? 1 : 0)) return fail("troppi colpi.");
    if (ch.clean && G.run.ztlFines > job.ztl) return fail("un varco rosso ha chiamato i vigili.");
    if (job.limit && job.time > job.limit) return fail("tempo scaduto.");
    let text = ch.title;
    if (job.limit) text += " · " + Math.max(0, Math.ceil(job.limit - job.time)) + " s";
    if (job.car) {
      const d = Math.hypot(job.car.x - p.x, job.car.y - p.y);
      // Chi scappa accelera se lo incalzi; chi è seguito va tranquillo e aspetta un poco se resti indietro.
      const speed = ch.chase ? (d < 130 ? 72 : 58) : d > 380 ? 30 : 62;
      const arrived = drive(job.car, job.poly, speed * dt);
      call.dest.x = job.car.x; call.dest.y = job.car.y;
      if (ch.follow) {
        job.lost = d > 520 ? job.lost + dt : 0;
        if (job.lost > 6) return fail("l'hai perso di vista.");
        text += d > 520 ? " · lo stai perdendo!" : " · resta vicino";
        if (arrived && d < 260) return T.completeCall();
      } else {
        job.near = d < 34 ? job.near + dt : 0;
        if (job.near > 1.2) return T.completeCall();
        // Arrivato in fondo si ferma: basta raggiungerlo.
        text += " · " + Math.round(d / 3) + " m";
      }
    }
    chip.textContent = text;
    chip.classList.toggle("hidden", G.state !== "playing" || G.onFoot);
  }

  T.hooks.story = { next, picked, delivered, tick, clear() { clear(); card.classList.add("hidden"); } };
  window.TaxiStory = { get chapter() { return done; }, total: CHAPTERS.length };
})();
