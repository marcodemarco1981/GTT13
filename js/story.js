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
  // Missioni goliardiche: cliente brillo di notte, prosecco per Mattia, grigliata da Marco.
  const ENOTECA = "Eurospar Udine Est", MATTIA_AT = "Laipacco", MARCO_AT = "Casa di Marco";
  const DRUNKS = [
    { name: "Gigi", call: "Taaassista! Ho bevuto tre spritz, due bianchi e tre Negroni. Mi porta a casa?", aboard: "Sono sobrio, eh! Sobrio come un bambino. Un bambino di un bar." },
    { name: "Franca", call: "Ho perso una scarpa e il fidanzato, nell'ordine. Mi venga a prendere, presto!", aboard: "Lei ha una faccia onesta. Anzi due. Ne vedo due." },
    { name: "Toni", call: "Il mio amico dorme nel cassonetto ma io sono lucidissimo. Mi carica?", aboard: "Non faccia curve, che la strada gira." },
    { name: "Beppino", call: "Sono uscito per un aperitivo e sono le tre. Qualcuno mi ha fregato il tempo!", aboard: "Mi voglio bene, sa? Anche alla sua macchina." },
  ];
  const DRUNK_CHAT = [
    "Lo sa che ho limonato un lampione? Mi ha ascoltato più della mia ex.",
    "Se canto lei mi accompagna, vero? Che tanto stono pure da sobrio.",
    "Il Ledra a quest'ora sembra Venezia. Mi porta in gondola?",
    "Ho fame! Hanno aperto le salsicce? Mi basta anche una cosa che muove la coda.",
    "Mi sa che ho dimenticato il portafoglio. O la dignità. Una delle due.",
    "Ma lei è vero o è un taxi che ho bevuto?",
    "BRRAAP! Scusi, era il terzo spritz che saluta.",
  ];
  // Missione segreta: il cliente misterioso che gioca a padel di nascosto.
  const TENNIS = "Tennis Città di Udine", PADEL_FROM = "Giardino Loris Fortuna";
  const PADEL = { title: "Il cliente misterioso", reward: 25, secret: true, from: PADEL_FROM, to: TENNIS,
    offer: "Messaggio anonimo: «Giardino Loris Fortuna, subito. Porta il taxi e la discrezione. Nessuno deve sapere del padel.»",
    aboard: "Zitto, io non esisto. Al Tennis Città di Udine, presto, e niente varchi rossi: nessuno deve vedermi!",
    win: "Sono io, il Dott. Pittini, senza cravatta. A Elena ho detto che ero in riunione. Ora una partita: primo a 5 punti!",
    timed: true, clean: true, smooth: true };
  const CRACKS = ["Clink! Una bottiglia di prosecco è andata. Mattia s'incazzerà.", "Splash! Il prosecco ha deciso di fare il bagno nel sedile.", "Crack! Una bollicina in meno nel mondo."];
  // «L'ultimo, giuro!»: Mattia offre mille prosecchi e altrettanti limoncelli. Tre bar e tre bicchieri da non bere, poi a casa sua.
  const BARS = ["Piazza San Cristoforo", "Piazza XX Settembre", "Piazza Primo Maggio"];
  const RING = [
    "Dove sei?! Ho mille prosecchi e altrettanti limoncelli, e tu sei in giro a lavorare?",
    "Ancora al lavoro? Allora duemila prosecchi! E i limoncelli li ho messi in freezer!",
    "Mi offendo, eh! Ho aperto anche la grappa. Vieni subito!",
  ];
  const GLASS = [
    "Eccoti! Prosecco numero uno. Alla salute dei ceroni!",
    "Limoncello! È frutta, quindi fa bene. Giù tutto d'un fiato!",
    "L'ultimo, giuro! E stavolta dico sul serio. Quasi.",
  ];
  const SING = [
    "O ce biel cjscjel a Udin! Dai, canta anche tu!",
    "Apro il finestrino, che la città deve sentirmi. Mandi a tutti!",
    "Fermati lì, l'ultimo! No? Va bene, il penultimo.",
    "Sai che ti voglio bene? Più che al limoncello. Quasi.",
  ];
  let done = 0;
  try { done = Math.max(0, Number(localStorage.getItem(KEY)) || 0); } catch (e) { /* salvataggio non disponibile */ }

  const T = window.TaxiGame;
  const app = document.getElementById("app");
  const card = document.createElement("div"); card.className = "story-card panel hidden"; app.append(card);
  const chip = document.createElement("div"); chip.className = "story-chip hidden"; app.append(chip);
  let cardTimer = 0, job = null, lastText = "";

  function show(title, text) {
    card.innerHTML = "";
    const b = document.createElement("b"); b.textContent = title;
    const p = document.createElement("p"); p.textContent = text;
    card.append(b, p); card.classList.remove("hidden");
    cardTimer = 8 + text.length / 20;
    lastText = text;
    T.say(text.replace(/^[^:]{0,24}: /, ""), true);
  }
  const loc = (name) => T._debug.M.locs.find((l) => l.name === name);
  // Riquadro con le risposte (tasti 1, 2, 3 o un tocco).
  const ask = document.createElement("div"); ask.className = "npc-dialog panel hidden"; ask.setAttribute("role", "dialog"); ask.setAttribute("aria-label", "Mattia"); app.append(ask);
  const dark = document.createElement("div"); dark.style.cssText = "position:absolute;inset:0;z-index:7;background:#000;opacity:0;pointer-events:none;transition:opacity .5s"; app.append(dark);
  let answers = null;
  function question(title, text, options) {
    ask.innerHTML = "<b></b><p></p><small></small>";
    ask.children[0].textContent = title; ask.children[1].textContent = "«" + text + "»";
    answers = options.map(([label, act], i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "btn btn-small" + (i ? "" : " btn-primary");
      b.textContent = (window.TAXI_TOUCH ? "" : i + 1 + " · ") + label;
      const go = () => { if (T._debug.G.state !== "playing") return; hush(); act(); };
      b.onclick = go; ask.append(b); return go;
    });
    ask.classList.remove("hidden"); card.classList.add("hidden"); cardTimer = 0;
    T.say(text, true);
  }
  function hush() { answers = null; ask.classList.add("hidden"); }
  addEventListener("keydown", (e) => {
    if (!answers || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const i = ["Digit1", "Digit2", "Digit3"].indexOf(e.code.replace("Numpad", "Digit"));
    if (i >= 0 && answers[i]) { e.preventDefault(); answers[i](); }
  });
  function clear() { if (job?.sick > 0) T._debug.G.vomito = null; hush(); job = null; lastText = ""; T._debug.G.fugitive = null; chip.classList.add("hidden"); }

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

  function offerPadel(run) {
    if (run.padelDone || !window.TaxiCareer || window.TaxiCareer.level() < 5 || run.fares < (run.padelAt ?? 4)) return null;
    const pickup = loc(PADEL_FROM), dest = loc(TENNIS);
    if (!pickup || !dest) return null;
    clear();
    run.padelAt = run.fares + 4;
    if (window.TaxiPadel && window.TaxiPadel.preload) window.TaxiPadel.preload();
    job = { ch: PADEL, run, secret: true };
    show("🎾 Missione segreta", PADEL.offer);
    return { pickup, dest };
  }
  function offerGrigliata(run) {
    const pickup = loc(MATTIA_AT), dest = T._debug.M.locs.find((l) => l.name.indexOf(MARCO_AT) === 0);
    if (!pickup || !dest) { run.sideState = 2; return null; }
    clear();
    job = { side: "grigliata", run, bottles: run.bottles || 0, seen: run.collisions, cd: 0 };
    show("Grigliata da Marco", "Mattia: passa a prendermi a " + MATTIA_AT + ", si va da Marco: grigliata e DJ set! " + (job.bottles ? "Porto il prosecco." : "Porto un cartone di bianco, vabbè."));
    return { pickup, dest, model: "mattia" };
  }
  function offerProsecco(run) {
    if (run.sideDone || run.fares < (run.sideAt ?? 3)) return null;
    const pickup = loc(ENOTECA), dest = loc(MATTIA_AT);
    if (!pickup || !dest) return null;
    run.sideDone = true;
    clear();
    job = { side: "prosecco", run, bottles: 6, seen: run.collisions, cd: 0 };
    show("Prosecco per Mattia", "Mattia: passa dall'Eurospar a prendere sei bottiglie di prosecco, che stasera si sbraca! Portamele a Laipacco e non rompere niente.");
    return { pickup, dest };
  }
  function offerMattia(run) {
    const ever = window.TaxiCareer?.view().awards.find((a) => a.name === "Ospite d'onore")?.now;
    if (run.mattiaDone || !(run.mattiaAt || ever) || run.fares < (run.mattiaAt ?? 3)) return null;
    const stops = [...BARS.slice(1), MATTIA_AT].map(loc), pickup = loc(BARS[0]);
    if (!pickup || stops.some((s) => !s)) return null;
    clear();
    const n = run.mattiaNo || 0;
    job = { mattia: true, run, ring: 16, mood: 2, leg: -1, time: 0, chat: 9, glass: 0, passed: false };
    show("L'ultimo, giuro!", "Mattia ti aspetta in " + BARS[0] + ".");
    question("📞 Mattia · L'ultimo, giuro!", RING[n], [
      ["Arrivo!", () => { job.ring = 0; show("L'ultimo, giuro!", "Mattia: Bravo! Ti aspetto in " + BARS[0] + ". Tu però guidi, quindi occhio agli sbirri."); }],
      ["Sto lavorando", refuse],
    ]);
    return { pickup, dest: stops[0], stops, model: "mattia" };
  }
  function refuse() {
    const run = job.run;
    run.mattiaNo = (run.mattiaNo || 0) + 1; run.mattiaAt = run.fares + 1;
    if (run.mattiaNo >= RING.length) run.mattiaDone = true;
    clear();
    T.failCall(run.mattiaDone ? "Mattia: E allora li bevo tutti io. Non ti chiamo più!" : "Mattia si è offeso. Richiamerà, e alzerà l'offerta.");
  }
  // Un bicchiere per bar. Versarlo nella pianta riesce solo quando Mattia non guarda.
  const watching = () => job.time % 3.4 < 1.7;
  function glass(n) {
    job.glass = 10; job.n = n;
    const mood = (d, title, text) => { job.glass = 0; job.mood += d; show(title, "Mattia: " + text); };
    const options = [
      ["Bevi (e non guidi più)", drink],
      ["Solo un sorso", sip],
      ["Versa nella pianta", () => watching() ? mood(-2, "Beccato!", "Ti ho visto! Quella pianta beve più di te. Mi hai offeso.") : mood(0, "La pianta ringrazia", "Già finito? Così mi piaci! Si riparte!")],
    ];
    if (!job.passed) options.push(["Passalo al vicino", () => { job.passed = true; mood(0, "Cin cin!", "Hai fatto felice il vicino. Però la prossima volta tocca a te!"); }]);
    question("Mattia · bicchiere " + n + " di 3", GLASS[n - 1], options);
  }
  // Il sorso: si continua a guidare, ma la sbornia si sente e lo stomaco va trattato bene fino all'ultimo bar.
  function sip() {
    const G = T._debug.G;
    job.sips = (job.sips || 0) + 1; job.nausea = (job.nausea || 0) + 30; job.glass = 0;
    G.tipsy = Math.min(1, (G.tipsy || 0) + .22);
    show("Un sorsino", "Mattia: Un sorso è già qualcosa! Adesso però guida come se portassi le uova.");
  }
  // Il tassista non ce la fa: scende, si piega accanto al taxi e il taxi resta fermo finché non ha finito.
  function heave(G, p) {
    const left = 9;
    G.vomito = { x: p.x + Math.sin(p.angle) * left, y: p.y - Math.cos(p.angle) * left, angle: p.angle - Math.PI / 2 };
    job.sick = 4.2; job.nausea = 40; job.vomited = true; job.mood--;
    G.tipsy = Math.max(0, (G.tipsy || 0) - .12);
    T.changeRep(-2); T.audio.thud(.5); T.audio.mix?.effect("splash", .3, null, "world");
    T.audio.say("Blaaargh!", true);
    show("🤮 Blaaargh!", "Mattia: Ahahah! Tassista, hai dipinto il marciapiede! E dicevi di reggere!");
  }
  // Chi beve non guida: arriva un collega, che si tiene l'incasso, e ci si sveglia sul divano.
  function drink() {
    const G = T._debug.G, M = T._debug.M, run = job.run, p = G.player, home = loc(MATTIA_AT), r = M.nearestRoad(home.x, home.y);
    const at = r ? { x: r.x, y: r.y, angle: r.angle } : { x: home.x, y: home.y, angle: 0 };
    clear(); run.mattiaDone = true; run.snack = { name: "Limoncello di Mattia", bonus: 6 };
    dark.style.opacity = 1; setTimeout(() => { dark.style.opacity = 0; }, 1900);
    Object.assign(p, at, { vx: 0, vy: 0, vf: 0, vs: 0, speed: 0, steer: 0 }); G.tipsy = 0;
    T.failCall("Hai bevuto: guida un collega, e l'incasso è suo."); T.changeRep(2);
    show("Sul divano di Mattia", "Mattia: Buongiorno! Hai sboccato tutta la notte. Tieni una cassa di limoncello: vale 6 euro in più alla prossima consegna.");
  }
  function mattiaTick(dt, G, p, call) {
    const j = job; j.time += dt;
    if (j.sick > 0) {
      G.run.stopT = 0; G.run.wrongCd = 6; p.vx = p.vy = p.speed = 0;
      if ((j.sick -= dt) <= 0) G.vomito = null;
      chip.textContent = "L'ultimo, giuro! · stai vomitando 🤮";
      return;
    }
    if (!j.on) { if (j.ring > 0 && (j.ring -= dt) <= 0) refuse(); return; }
    if (call.leg !== j.leg) { j.leg = call.leg; if (j.leg < 3) glass(j.leg + 1); }
    if (j.glass > 0) {
      G.run.stopT = 0; G.run.wrongCd = 6; // e dopo c'è il tempo di ripartire senza penale
      p.vx = p.vy = p.speed = 0; // col bicchiere davanti il taxi resta fermo
      ask.children[2].textContent = (watching() ? "👀 Mattia ti guarda" : "🎤 Mattia canta a occhi chiusi") + " · " + Math.ceil(j.glass) + " s";
      if ((j.glass -= dt) <= 0) { j.glass = 0; hush(); j.mood--; show("Bicchiere scaldato", "Mattia: Lo lasci lì a scaldarsi? Che tristezza!"); }
    } else if ((j.chat -= dt) <= 0) { j.chat = 13 + Math.random() * 6; show("Mattia", "Mattia: " + SING[(Math.random() * SING.length) | 0]); }
    // Dopo un sorso: urti, derapate, frenate secche e velocità rivoltano lo stomaco.
    if (j.sips && j.glass <= 0) {
      const harsh = p.drifting || (p.brakeP > 0.9 && p.speed > 55);
      if (j.seen !== undefined && G.run.collisions > j.seen) j.nausea += 45;
      j.nausea = harsh ? j.nausea + dt * 34 : p.speed > 75 ? j.nausea + dt * 8 : Math.max(0, j.nausea - dt * 3);
      if (j.nausea >= 100) heave(G, p);
    }
    j.seen = G.run.collisions;
    chip.textContent = "L'ultimo, giuro! · Mattia è " + (j.mood >= 2 ? "felice" : j.mood === 1 ? "un po' deluso" : "offeso") + (j.leg < 2 ? " · bar " + (j.leg + 1) + "/3" : " · a casa!") + (j.sips ? " · stomaco " + (j.nausea > 66 ? "verde 🤢" : j.nausea > 33 ? "ballerino" : "tranquillo") : "");
    chip.classList.toggle("hidden", G.state !== "playing" || G.onFoot);
  }
  function offerDrunk(run) {
    if (!run.shift || !run.shift.night || run.fares < (run.drunkAt ?? 2)) return null;
    const M = T._debug.M, bars = ["Piazza San Cristoforo", "Via Mercatovecchio", "Piazza XX Settembre", "Piazza Primo Maggio", "Teatro Nuovo", "Piazza Matteotti"]
      .map(loc).filter(Boolean);
    if (!bars.length) return null;
    const pickup = bars[(Math.random() * bars.length) | 0], dest = T._debug.chooseDestLoc(pickup);
    if (!dest) return null;
    const who = DRUNKS[(run.drunkSerial = (run.drunkSerial ?? (Math.random() * DRUNKS.length) | 0) + 1) % DRUNKS.length];
    run.drunkAt = run.fares + 4;
    clear();
    job = { drunk: who, run, nausea: 0, time: 0, chat: 9, seen: run.collisions, changed: false, req: null, reqDone: false };
    show(who.name + " · cliente brillo", who.name + ": " + who.call);
    return { pickup, dest, M };
  }

  function next(run) {
    if (run.practice) return null;
    if (run.sideState === 1) { const g = offerGrigliata(run); run.sideState = 2; if (g) return g; }
    const mt = offerMattia(run); if (mt) return mt;
    const pd = offerPadel(run); if (pd) return pd;
    if (done >= CHAPTERS.length || run.fares < (run.storyAt ?? 1)) return offerProsecco(run) || offerDrunk(run) || nonna(run);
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
    if (job.mattia) { hush(); job.ring = 0; job.on = true; return; }
    if (job.nonna) {
      show(job.nonna.name, job.nonna.name + ": " + job.nonna.aboard);
      job.on = true; job.rough = 0; job.collisions = job.seen = G.run.collisions;
      return;
    }
    if (job.side) {
      job.on = true; job.seen = G.run.collisions;
      show(job.side === "prosecco" ? "Bottiglie caricate" : "Mattia a bordo",
        job.side === "prosecco" ? "Cassa di prosecco a bordo: sei bottiglie. Dolcezza in curva e frenate!" : "Mattia: " + (job.bottles ? "Ho il prosecco, guida piano che stasera ci spacchiamo!" : "Andiamo, che il cartone si scalda."));
      return;
    }
    if (job.drunk) {
      job.on = true; job.seen = G.run.collisions;
      show(job.drunk.name, job.drunk.name + ": " + job.drunk.aboard);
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
      if (gentle) window.TaxiCareer?.event("nonne", 8);
      show(gentle ? "Arrivata sana e salva" : "Arrivata, un po' scossa",
        job.nonna.name + ": " + (gentle ? job.nonna.win : "Sono arrivata… ma che spaventi!"));
      clear();
      return gentle ? 16 : 8;
    }
    if (job.mattia) {
      const friend = job.mood > 0;
      job.run.mattiaDone = true;
      T.changeRep(friend ? 6 : -2);
      if (friend) window.TaxiCareer?.event("mattia", 25);
      // Sorsi bevuti e stomaco intatto fino a casa: c'è un premio in più.
      const escaped = job.sips && !job.vomited;
      show(escaped ? "L'hai scampata!" : friend ? "Astemio sotto copertura" : "Mattia non ti saluta",
        escaped ? "Mattia: " + (job.sips > 1 ? "Tutti quei sorsi" : "Un sorso") + " e nemmeno un rigurgito. Stomaco d'acciaio: tieni, te li sei guadagnati."
          : friend ? "Mattia: Che serata! E tu reggi benissimo, non sembri nemmeno in balla! Tieni, mancia piena." : "Mattia: Buonanotte a tutti tranne che a te. E alla pianta.");
      clear();
      return (friend ? 18 : 0) + (escaped ? 8 : 0);
    }
    if (job.side === "prosecco") {
      const b = job.bottles, G = T._debug.G;
      G.run.bottles = b; G.run.sideState = 1;
      T.changeRep(b >= 5 ? 4 : b ? 1 : -2);
      if (b === 6) window.TaxiCareer?.event("prosecco", 15); else if (b) window.TaxiCareer?.event(null, 5);
      show(b ? "Prosecco consegnato" : "Cassa vuota",
        b === 6 ? "Mattia: Sei su sei! Sei un mito. Stasera grigliata da Marco, vieni anche tu!"
        : b ? "Mattia: Ne mancano " + (6 - b) + "… hai fatto il bagno nel prosecco? Vabbè, stasera si beve lo stesso."
        : "Mattia: Mi porti una cassa di vetri rotti? Grazie, eh. Almeno il cartone c'è.");
      clear();
      return Math.round(b * 2.5 * 10) / 10;
    }
    if (job.side === "grigliata") {
      const b = job.bottles, G = T._debug.G;
      G.grigliata = G.run; G.run.mattiaAt = G.run.fares + 2;
      T.changeRep(5);
      window.TaxiCareer?.event("grigliata", 20);
      show("Grigliata da Marco", "Marco: Ecco il tassista! Ardelut? Il prosecco è " + (b ? "già in fresco" : "finito prima di cominciare") + ". Scendi, che si mangia!");
      clear();
      return 4 + Math.round(b * 1.5 * 10) / 10;
    }
    if (job.drunk) {
      const j = job, base = j.vomit ? 0 : 5 + (j.relief ? 3 : 0) + (j.nausea < 30 ? 3 : 0);
      T.changeRep(j.vomit ? -2 : 4);
      window.TaxiCareer?.event(j.vomit ? null : "drunkOk", j.vomit ? 2 : 12);
      show(j.drunk.name + (j.vomit ? " · sedili da lavare" : " · arrivato"),
        j.drunk.name + ": " + (j.vomit ? "Mi spiace per prima… sono stato benissimo! Tenga, per la pulizia." : j.relief ? "Lei è un santo. Un santo con il tassametro. Mancia da ubriaco!" : "Ho il portafoglio! No, era il biglietto del parcheggio. Mancia da sbronzo!"));
      clear();
      return base;
    }
    const ch = job.ch;
    if (job.secret) {
      T._debug.G.run.padelDone = true;
      T.changeRep(6);
      window.TaxiCareer?.event("padel", 40);
      show("🎾 Segreto mantenuto", ch.win);
      clear();
      // Partita a padel contro Pittini: la vittoria vale un premio extra.
      if (window.TaxiPadel) setTimeout(() => window.TaxiPadel.play({ opponent: "Dott. Pittini", onEnd: (r) => {
        if (r.win) {
          T.earn(15); T.changeRep(4); window.TaxiCareer?.event("padelWin", 30);
          show("🎾 Vittoria " + r.me + "-" + r.opp, "Pittini: Ha vinto lei! Tenga altri 15 euro, ma a Elena dica che ho vinto io.");
        } else {
          T.changeRep(1);
          show("🎾 Sconfitta " + r.me + "-" + r.opp, "Pittini: Ha perso! Dica pure a tutti che sono un campione. Cioè, a nessuno.");
        }
      } }), 1200);
      return 10;
    }
    done++;
    window.TaxiCareer?.event("chapters", 30);
    try { localStorage.setItem(KEY, String(done)); } catch (e) { /* salvataggio non disponibile */ }
    T.changeRep(5);
    window.GttCompiuta(); show(done >= CHAPTERS.length ? "Storia completata!" : "Capitolo superato", ch.win);
    clear();
    return ch.reward;
  }

  function breakBottles(n) {
    if (!job.bottles) return;
    job.bottles = Math.max(0, job.bottles - n); job.cd = 1.6;
    show("Bottiglie", CRACKS[(Math.random() * CRACKS.length) | 0]);
  }

  function vomit() {
    const run = T._debug.G.run;
    job.vomit = true; job.nausea = 0; job.req = null;
    run.fines = Math.round((run.fines + 6) * 100) / 100;
    T.changeRep(-2);
    show("🤮 Blaaargh!", job.drunk.name + ": Scusi… blaaargh. Mi son vomitato anche l'anima. Pulizia sedili: 6 €.");
  }

  function drunkTick(dt, G, p, call) {
    const j = job; j.time += dt; j.chat -= dt;
    const harsh = p.drifting || (p.brakeP > 0.9 && p.speed > 55);
    if (G.run.collisions > j.seen) { j.seen = G.run.collisions; j.nausea += 45; }
    j.nausea = harsh ? j.nausea + dt * 34 : Math.max(0, j.nausea - dt * 3);
    if (j.nausea >= 100) vomit();
    if (j.chat <= 0 && !j.req) { j.chat = 11 + Math.random() * 6; show(j.drunk.name, j.drunk.name + ": " + DRUNK_CHAT[(Math.random() * DRUNK_CHAT.length) | 0]); }
    // A metà corsa cambia idea sulla destinazione.
    if (!j.changed && j.time > 16 && call.phase === "carrying") {
      j.changed = true;
      const M = T._debug.M, c = M.locs.filter((l) => l.id !== call.dest.id && Math.hypot(l.x - p.x, l.y - p.y) > 700 && Math.hypot(l.x - p.x, l.y - p.y) < 2600)
        .sort(() => Math.random() - 0.5).slice(0, 6).find((l) => M.routeTo(p.x, p.y, l.node));
      if (c) {
        call.dest = c; call.stops = [c]; call.leg = 0; G.routeT = 0; T._debug.recomputeRoute();
        show(j.drunk.name + " cambia idea", j.drunk.name + ": Aspetti! Non a casa, mi porti a " + c.name + ", che lì mi aspetta un amico. O un cane. Boh.");
      }
    }
    // Richiesta di sosta d'urgenza.
    if (!j.reqDone && j.time > 34 && !j.req && call.phase === "carrying") {
      j.req = { t: 12, still: 0 }; j.reqDone = true;
      show("Fermati!", j.drunk.name + ": Si fermi subito! Devo scaricare l'acqua o la scarico qui dentro!");
    }
    if (j.req) {
      j.req.t -= dt;
      j.req.still = p.speed < 7 ? j.req.still + dt : 0;
      if (j.req.still > 1.4) {
        j.relief = true; j.req = null; T.changeRep(2);
        show("Sollievo", j.drunk.name + ": Ahhh… che sollievo! Lei è un angelo con l'indicatore di direzione.");
      } else if (j.req.t <= 0) vomit();
    }
    chip.textContent = j.drunk.name + " · stomaco " + (j.nausea > 66 ? "verde 🤢" : j.nausea > 33 ? "ballerino" : "tranquillo") + (j.req ? " · FERMATI! " + Math.ceil(j.req.t) + " s" : "");
    chip.classList.toggle("hidden", G.state !== "playing" || G.onFoot);
  }

  function tick(dt) {
    const G = T._debug.G, p = G.player, call = G.call;
    if (cardTimer > 0 && (cardTimer -= dt) <= 0) card.classList.add("hidden");
    if (!job) return;
    if (G.run !== job.run || !call || call.phase === "lost" || call.phase === "delivered") { clear(); return; }
    if (job.mattia) { mattiaTick(dt, G, p, call); return; }
    if (!job.on) return;
    if (job.side) {
      job.cd -= dt;
      const hard = p.brakeP > 0.9 && p.speed > 55;
      if (G.run.collisions > job.seen) { job.seen = G.run.collisions; breakBottles(2); }
      else if (job.cd <= 0 && job.bottles && (p.drifting || hard)) breakBottles(1);
      chip.textContent = (job.side === "prosecco" ? "Prosecco" : "Grigliata") + " · 🍾 " + job.bottles + (job.side === "prosecco" ? "/6" : "") + (job.bottles ? " · piano!" : " · tutto rotto");
      chip.classList.toggle("hidden", G.state !== "playing" || G.onFoot);
      return;
    }
    if (job.drunk) { drunkTick(dt, G, p, call); return; }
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

  // Dati per il pannello RICHIESTA: regola, avanzamento e ultima battuta restano a schermo.
  function info(call, on) {
    if (!job) return null;
    const G = T._debug.G, run = G.run;
    const out = { icon: "📖", title: "Missione", bonus: "", rule: "", rows: [], say: lastText.replace(/^[^:]{0,24}: /, "") };
    const row = (label, v, txt, st) => ({ label, v: Math.max(0, Math.min(1, v)), txt, st: on ? st : "" });
    if (job.mattia) {
      Object.assign(out, { icon: "🥂", title: "L'ultimo, giuro!", bonus: "+€ 18", rule: "Tre bar: non bere, versa solo quando Mattia non guarda, poi portalo a casa.",
        rows: [row("Umore di Mattia", job.mood / 2, job.mood >= 2 ? "felice" : job.mood === 1 ? "deluso" : "offeso", job.mood >= 2 ? "ok" : job.mood === 1 ? "warn" : "bad")] });
    } else if (job.nonna) {
      const hit = on ? run.collisions - job.collisions : 0;
      Object.assign(out, { icon: "👵", title: job.nonna.name, bonus: "+€ 8", rule: "Guida dolce: niente derapate, niente urti, non sopra i 100 km/h.",
        rows: [row("Scosse", (job.rough || 0) / 4, Math.floor(job.rough || 0) + "/4 s", job.rough >= 4 ? "bad" : job.rough > 2.4 ? "warn" : "ok"), row("Urti", hit ? 1 : 0, hit ? hit + " urti" : "nessuno", hit ? "bad" : "ok")] });
    } else if (job.side) {
      const total = job.side === "prosecco" ? 6 : Math.max(1, run.bottles || 6), b = job.bottles;
      Object.assign(out, { icon: "🍾", title: job.side === "prosecco" ? "Prosecco per Mattia" : "Grigliata da Marco", bonus: "€ 2,5 / bottiglia", rule: "Urti, derapate e frenate forti rompono le bottiglie.",
        rows: [row("Bottiglie", b / total, b + "/" + total, b === total ? "ok" : b ? "warn" : "bad")] });
    } else if (job.drunk) {
      const j = job;
      Object.assign(out, { icon: "🥴", title: j.drunk.name + " · cliente brillo", bonus: "+€ 3", rule: "Niente derapate, frenate o urti: se vomita paghi €6.",
        rows: [row("Stomaco", j.nausea / 100, j.nausea > 66 ? "verde" : j.nausea > 33 ? "ballerino" : "tranquillo", j.nausea > 66 ? "bad" : j.nausea > 33 ? "warn" : "ok")] });
      if (j.req) out.rows.push(row("FERMATI!", j.req.t / 12, Math.ceil(j.req.t) + " s", j.req.t < 4 ? "bad" : "warn"));
    } else if (job.ch) {
      const ch = job.ch, hit = on ? run.collisions - job.collisions : 0;
      const rules = [];
      if (ch.smooth) rules.push(ch.timed ? "al massimo 1 urto" : "nessun urto");
      if (ch.clean) rules.push("niente varchi rossi");
      if (ch.timed) rules.push("a tempo");
      if (ch.follow) rules.push("resta vicino all'auto nera");
      if (ch.chase) rules.push("raggiungi il fuggitivo");
      Object.assign(out, { icon: ch.secret ? "🎾" : "📖", title: ch.secret ? "Missione segreta" : "Capitolo " + (done + 1) + " · " + ch.title, bonus: "+€ " + ch.reward, rule: rules.length ? rules.join(" · ") : ch.title, rows: [] });
      if (job.limit) out.rows.push(row("Tempo", (job.limit - job.time) / job.limit, Math.max(0, Math.ceil(job.limit - job.time)) + " s", job.limit - job.time < 12 ? "bad" : job.limit - job.time < job.limit * 0.3 ? "warn" : "ok"));
      if (ch.smooth) out.rows.push(row("Urti", hit / (ch.timed ? 2 : 1), hit ? hit + (hit === 1 ? " urto" : " urti") : "nessuno", hit >= (ch.timed ? 2 : 1) ? "bad" : hit ? "warn" : "ok"));
      if (job.car) { const d = Math.hypot(job.car.x - G.player.x, job.car.y - G.player.y); out.rows.push(row(ch.follow ? "Distanza" : "Fuggitivo", 1 - d / 600, Math.round(d / 3) + " m", ch.follow ? (d > 520 ? "bad" : d > 380 ? "warn" : "ok") : "ok")); }
    }
    return out;
  }

  T.hooks.story = { next, picked, delivered, tick, info, clear() { clear(); card.classList.add("hidden"); } };
  window.TaxiStory = { get chapter() { return done; }, total: CHAPTERS.length };
})();
