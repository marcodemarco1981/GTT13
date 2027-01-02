/* ============================================================
   TAXI UDINE — Logica di gioco
   Fisica arcade del taxi, traffico IA, taxi rivali, chiamate radio,
   tassametro, varchi ZTL, turni, potenziamenti e salvataggio locale.
   ============================================================ */
(function () {
  "use strict";
  const M = window.GameMap;
  const R = window.Renderer;
  const audio = new window.GameAudio();
  const $ = (id) => document.getElementById(id);

  // ---------------- utility ----------------
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const clampInt = (v, a, b) => clamp(Math.round(Number(v) || 0), a, b);
  const lerp = (a, b, t) => a + (b - a) * t;
  function lerpAngle(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  const fmtEur = (v) => "€ " + (Math.round(v * 100) / 100).toFixed(2).replace(".", ",");
  const fmtEur0 = (v) => "€ " + Math.round(v);
  function fmtTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }
  function fmtDist(px) {
    const m = px / M.D.world.pxPerMeter;
    return m >= 1000 ? (m / 1000).toFixed(1).replace(".", ",") + " km" : Math.round(m / 10) * 10 + " m";
  }
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }

  // ---------------- dati ----------------
  const PHYS = {
    slope: 150,
    maxSpeed: 125, maxReverse: 48, accel: 120, brake: 62, brakeRamp: 0.25, aeroBrake: 0.0006, reverseAccel: 160,
    turnRate: 2.3, turnFall: 0.45, grip: 17, gripHand: 1.25, gripOff: 10,
    dragOn: 0.32, dragOff: 1.4, offMax: 0.68, offAccel: 0.62,
  };
  const BASE_FARE = 3.5;          // euro a tassametro appena sale il cliente
  const RATE_PER_1000 = 2.5;      // euro ogni 1000 px percorsi con il passeggero
  const STOP_SPEED = 42;          // sotto questa velocità (45 km/h) il cliente sale o scende
  const COLLISION_FINE = 2.5;     // euro per incidente con un'altra auto
  const WRONG_STOP_FINE = 1.5;    // euro per sosta all'indirizzo sbagliato

  const SHIFTS = [
    {
      id: "mattina", name: "Turno Mattina", full: "Turno Mattina", icon: "☕",
      desc: "Centro storico e prime commissioni. Traffico calmo, un solo rivale, varchi ZTL quasi sempre verdi.",
      time: 250, target: 35, rivals: 1, rivalSpeed: 0.38, rivalEdge: 1.4, rivalReact: 2.6, traffic: 9,
      ztlDuty: 0.34, ztlPeriod: 10, fine: 4, tipTime: 75, tipMax: 5, music: "morning", night: false, start: "Piazzale Oberdan",
      hot: ["Piazza della Libertà", "Via Mercatovecchio", "Piazza Matteotti", "Piazza San Cristoforo", "Piazza Primo Maggio", "Piazza del Duomo", "Piazza XX Settembre", "Piazzale Oberdan"],
    },
    {
      id: "punta", name: "Ora di Punta", full: "Ora di Punta", icon: "🚌",
      desc: "Uffici, stazione e viale Europa Unita intasati. Due rivali e varchi ZTL più severi.",
      time: 250, target: 45, rivals: 2, rivalSpeed: 0.40, rivalEdge: 1.4, rivalReact: 2.0, traffic: 16,
      ztlDuty: 0.55, ztlPeriod: 9, fine: 5, tipTime: 72, tipMax: 6, music: "punta", night: false, start: "Piazzale Oberdan",
      hot: ["Stazione FS", "Piazzale D'Annunzio", "Piazza della Libertà", "Piazzale Oberdan", "Viale Ungheria", "Via Aquileia", "Piazza Patriarcato", "Teatro Nuovo", "Piazzale Cella"],
    },
    {
      id: "movida", name: "Venerdì Sera · Movida", full: "Venerdì Sera — Movida", icon: "🌙",
      desc: "Centro storico illuminato e ZTL quasi sempre rossa. Tre rivali scatenati tra i borghi.",
      time: 260, target: 55, rivals: 3, rivalSpeed: 0.43, rivalEdge: 1.4, rivalReact: 1.5, traffic: 14,
      ztlDuty: 0.72, ztlPeriod: 8, fine: 6, tipTime: 70, tipMax: 7, music: "movida", night: true, start: "Piazzale Oberdan",
      hot: ["Piazza San Cristoforo", "Via Mercatovecchio", "Piazza Matteotti", "Castello di Udine", "Piazza della Libertà", "Piazzale Oberdan", "Giardino Loris Fortuna", "Piazza Primo Maggio", "Via Poscolle"],
    },
    {
      id: "stadio", name: "Partita allo Stadio", full: "Partita allo Stadio Friuli", icon: "⚽",
      desc: "Tutto il tifo arriva in città: ospedale, Chiavris e viale Venezia in tilt. Tre rivali e tragitti lunghi fino allo stadio.",
      time: 220, target: 65, rivals: 3, rivalSpeed: 0.46, rivalEdge: 1.4, rivalReact: 1.35, traffic: 18,
      ztlDuty: 0.5, ztlPeriod: 8, fine: 7, tipTime: 80, tipMax: 8, music: "stadio", night: true, start: "Piazzale Oberdan",
      hot: ["Stadio Friuli", "Piazzale Chiavris", "Ospedale S. M. della Misericordia", "Piazzale Osoppo", "Piazzale Cella", "Viale Venezia", "Piazzale Cavedalis", "Piazzale Paolo Diacono", "Piazzale Oberdan"],
    },
  ];

  window.GttScelte.turni(SHIFTS); // tempo e obiettivo seguono la difficoltà (js/scelte.js)
  const multa = window.GttScelte.multa;

  const UPGRADES = [
    {
      id: "gomme", name: "Gomme da corsa", costs: [50, 100, 170],
      desc: "Più aderenza in curva e derapate più controllabili: il taxi sta dove lo metti.",
      effect: (l) => "Aderenza +" + l * 18 + "% · sterzo +" + l * 7 + "%",
    },
    {
      id: "turbo", name: "Motore e turbo", costs: [55, 110, 180],
      desc: "Accelerazione più pronta e velocità massima più alta per bruciare i rivali allo scatto.",
      effect: (l) => "Accelerazione +" + l * 10 + "% · velocità +" + l * 8 + "%",
    },
    {
      id: "radar", name: "Radar radio", costs: [40, 80, 140],
      desc: "Svela in anticipo la prossima chiamata mentre porti un passeggero e allunga la finestra della mancia.",
      effect: (l) => "Mancia +" + l * 6 + "s · preavviso chiamata",
    },
    {
      id: "freni", name: "Freni rinforzati", costs: [35, 75, 125],
      desc: "Fermate più precise per clienti e tappe intermedie.",
      effect: (l) => "Potenza frenante +" + l * 15 + "%",
    },
    {
      id: "comfort", name: "Abitacolo comfort", costs: [45, 90, 150],
      desc: "Sedili e sospensioni: mance migliori e maggiore tolleranza nelle corse tranquille.",
      effect: (l) => "Mancia massima +" + l + " € · tolleranza +" + l * 2 + " s",
    },
  ];

  function missionText(call) {
    if (call.kind === "urgent") return "URGENTE · bonus € 6 · " + (call.phase === "carrying" ? fmtTime(call.deadline-call.rideTime) + " rimasti" : fmtTime(call.deadline) + " dalla salita");
    if (call.kind === "comfort") return "GUIDA TRANQUILLA · bonus € 5 · niente incidenti · guida brusca " + Math.floor(call.roughTime || 0) + "/" + (4 + 2 * (save.upgrades.comfort || 0)) + " s (derapata o >160 km/h)";
    if (call.kind === "express") return "CONSEGNA EXPRESS · pacco fragile · bonus € 6 · in tempo e senza urti" + (call.phase === "carrying" ? " · " + fmtTime(call.deadline-call.rideTime) + " rimasti" : "");
    if (call.kind === "group") return "COMITIVA · 4 amici, tassametro ×1,5 · bonus € 4 · guida brusca " + Math.floor(call.roughTime || 0) + "/6 s";
    if (call.kind === "long") return "TRATTA LUNGA · bonus € 8 · arriva senza urti";
    if (call.kind === "stops") return "COMMISSIONI · tappa " + (call.leg+1) + "/" + call.stops.length + " · bonus € 7";
    return "Corsa standard";
  }
  function cityBusy(x, y) {
    const e = G.cityEvent;
    return !!e && Math.hypot(x-e.loc.x,y-e.loc.y) < 950;
  }
  function updateCityEvent() {
    const run = G.run;
    const phase = Math.floor(run.elapsed / 45);
    if (G.cityEvent && G.cityEvent.phase === phase) return;
    const events = {
      mattina: ["Mercato mattutino", "Piazza Matteotti", "Prime commissioni", "Piazza XX Settembre"],
      punta: ["Arrivo treni", "Stazione FS", "Uscita uffici", "Piazzale Oberdan"],
      movida: ["Aperitivo in centro", "Via Mercatovecchio", "Uscita spettacolo", "Teatro Nuovo"],
      stadio: ["Afflusso tifosi", "Stadio Friuli", "Navette dei tifosi", "Piazzale Chiavris"],
    };
    const data = events[run.shift.id] || events.mattina, idx = phase % 2 * 2;
    const loc = M.locs.find(l => l.name === data[idx+1]) || M.locs[0];
    G.cityEvent = { phase, loc, label: data[idx] };
    toast("📻 Viabilità: " + data[idx] + " · " + loc.name + ". Traffico lento e più pedoni nella zona.", "info");
  }

  // ---------------- salvataggio ----------------
  const SAVE_KEY = "taxiUdineSave_v1";
  const LIVERIES = [
    { id: "classica", name: "Bianco classico", color: "#f4f1e8", cost: 0 },
    { id: "oro", name: "Giallo taxi", color: "#f5c542", cost: 30 },
    { id: "notte", name: "Blu notte", color: "#397abd", cost: 60 },
    { id: "menta", name: "Verde menta", color: "#63bda5", cost: 90 },
  ];
  const DEFAULT_SAVE = () => ({ credits: 0, upgrades: { gomme: 0, turbo: 0, radar: 0, freni: 0, comfort: 0 }, liveries: ["classica"], livery: "classica", unlocked: 1, bests: {}, muted: false, totalFares: 0, rep: 50, contacts: {} });
  let save = DEFAULT_SAVE();

  function loadSave() {
    save = DEFAULT_SAVE();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        save.credits = Math.max(0, Math.floor(Number(d.credits) || 0));
        save.unlocked = clampInt(d.unlocked, 1, SHIFTS.length);
        save.totalFares = Math.max(0, Math.floor(Number(d.totalFares) || 0));
        save.muted = !!d.muted;
        save.rep = d.rep === undefined ? 50 : clampInt(d.rep, 0, 100);
        if (d.contacts && typeof d.contacts === "object") {
          for (const [name, c] of Object.entries(d.contacts)) save.contacts[name] = { done: clampInt(c && c.done, 0, 999), refused: clampInt(c && c.refused, 0, 999) };
        }
        save.liveries = LIVERIES.filter(l => l.cost === 0 || (Array.isArray(d.liveries) && d.liveries.includes(l.id))).map(l => l.id);
        save.livery = save.liveries.includes(d.livery) ? d.livery : "classica";
        const up = d.upgrades || {};
        for (const u of UPGRADES) save.upgrades[u.id] = clampInt(up[u.id], 0, 3);
        if (d.bests && typeof d.bests === "object") {
          for (const s of SHIFTS) {
            const b = Number(d.bests[s.id]);
            if (Number.isFinite(b) && b > 0) save.bests[s.id] = Math.round(b * 100) / 100;
          }
        }
      }
    } catch (e) { /* salvataggio illeggibile: si riparte da zero */ }
    audio.muted = save.muted;
  }
  function writeSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* storage non disponibile */ }
  }
  function upgradeCost(id) {
    const u = UPGRADES.find((x) => x.id === id);
    if (!u) return null;
    const lvl = save.upgrades[id] || 0;
    return lvl >= u.costs.length ? null : u.costs[lvl];
  }

  function selectLivery(id) {
    const l = LIVERIES.find(l => l.id === id);
    const garage=G.state==="playing"&&G.onFoot&&window.GttArcade.cityEnabled()&&
      window.taxi3d.bars.foot.inside?.id==="room:garage";
    if (!l || (G.state !== "menu"&&!garage)) return false;
    if (!save.liveries.includes(id)) {
      if (save.credits < l.cost) return false;
      save.credits -= l.cost; save.liveries.push(id);
    }
    save.livery = id; writeSave(); return true;
  }
  function taxiColor() { return LIVERIES.find(l => l.id === save.livery).color; }
  function buyUpgrade(id) {
    const cost = upgradeCost(id);
    if (cost === null) return { ok: false, reason: "max" };
    if (save.credits < cost) return { ok: false, reason: "credits" };
    save.credits -= cost;
    save.upgrades[id] = (save.upgrades[id] || 0) + 1;
    writeSave();
    return { ok: true, cost };
  }

  // ---------------- reputazione, soldi e vigili ----------------
  // La reputazione (0-100) scala le mance da -20% a +20%; a 50 non cambia nulla.
  const tipFactor = () => (0.8 + save.rep / 250) * (hooks.career ? hooks.career.tipMul() : 1) * (carCond() < 60 ? 0.6 + carCond() / 150 : 1);
  function changeRep(delta) {
    if (!G.run || G.run.practice) return;
    save.rep = clamp(save.rep + delta, 0, 100);
    writeSave();
  }
  function spendCredits(amount) {
    const cost = Math.ceil(amount);
    if (save.credits < cost) return false;
    save.credits -= cost; writeSave(); return true;
  }
  // Spese a piedi: contanti in guida libera, crediti officina durante il turno.
  function payFoot(euro) {
    const f = G.run && G.run.free;
    if (!f) return spendCredits(euro);
    if (f.cash < euro) return false;
    f.cash = Math.round((f.cash - euro) * 100) / 100; return true;
  }
  // Compenso per un incarico a piedi: entra nell'incasso del turno.
  function earn(amount) {
    const run = G.run;
    if (!run || run.practice) return false;
    run.income = Math.round((run.income + amount) * 100) / 100;
    audio.cash(); updateHUD(); return true;
  }
  // ---------------- stato dell'auto e benzinai ----------------
  function carCond() { return G.run && G.run.cond != null ? G.run.cond : 100; }
  function damageCar(amount) {
    const run = G.run; if (!run || run.practice) return;
    const before = carCond();
    run.cond = Math.max(5, before - amount * window.GttScelte.d.danni);
    if (before >= 45 && run.cond < 45) toast("🔧 Il taxi è messo male e le mance calano: cerca un benzinaio per ripararlo.", "bad", 5200);
  }
  function repairCost() { return Math.max(1, Math.round((100 - carCond()) * 0.08 * 100) / 100); }
  function updateStations(dt) {
    const run = G.run, list = window.TaxiStations; if (!run || !list || G.onFoot || run.practice) return;
    const p = G.player, cond = carCond();
    // fumo dal cofano quando l'auto è molto danneggiata
    if (cond < 35 && p.speed > 5 && Math.random() < dt * 5) addSmoke(p.x + Math.cos(p.angle) * 9, p.y + Math.sin(p.angle) * 9, rand(-10, 10), rand(-10, 10), "rgba(60,60,60,0.5)");
    let near = null;
    for (const s of list) if (Math.hypot(s.x - p.x, s.y - p.y) < (s.scale?28:85)) { near = s; break; }
    if (!near || cond >= 100 || p.speed > 14) { run.repairT = 0; run.repairS = null; return; }
    if (run.repairS !== near) {
      run.repairS = near; run.repairT = 0;
      if(run.elapsed>=(run.repairHintAt||0)){
        run.repairHintAt=run.elapsed+6;
        toast("⛽ " + near.name + " · " + near.street + ": resta fermo per riparare il taxi (circa " + fmtEur(repairCost()) + ").", "info", 4000);
      }
    }
    run.repairT += dt;
    if (run.repairT < 1) return;
    const add = Math.min(14 * dt, 100 - run.cond);
    run.cond += add; run.repairPaid = (run.repairPaid || 0) + add * 0.08;
    if (Math.random() < dt * 6) addSparks(p.x, p.y, 2, "#9fdcff");
    if (run.cond >= 99.9) {
      run.cond = 100;
      p.dmg=p.pull=p.crashCd=p.brokenMirrors=0;
      p.impact=null;
      const cost = Math.max(1, Math.round(run.repairPaid * 100) / 100); run.repairPaid = 0;
      run.fines = Math.round((run.fines + cost) * 100) / 100;
      addPop(p.x, p.y - 24, "Riparato! -" + fmtEur(cost), "#6fe08a", 11, 1.6);
      toast("🔧 Taxi riparato: spesa " + fmtEur(cost) + ".", "info", 4200);
    }
  }
  // Incidenti e investimenti: il contatore, e il peso accumulato da quando li si è persi o si è stati presi, che chiama
  // le volanti (da 1 a 5 stelle) e poi i carri armati (js/interventi.js). Stesse soglie in Unreal, Vigili.cpp.
  const SOGLIE = [4, 8, 13, 19, 26], PESO_CARRI = 34;
  function segnala(investito) {
    const run = G.run; if (!run || run.visit || run.visitLabel || run.practice && !run.free) return;
    const k = investito ? "investiti" : "incidenti", fino = (run.segnato ??= {});
    if (G.animT < (fino[k] || 0)) return;
    fino[k] = G.animT + (investito ? .6 : 2);
    run[k] = (run[k] || 0) + 1; run.peso = (run.peso || 0) + (investito ? 3 : 1);
    let livello = SOGLIE.filter(s => run.peso >= s).length;
    if (run.peso >= PESO_CARRI) {
      if (!run.carri) toast("Troppi danni: arrivano i carri armati!", "bad", 5200);
      run.carri = true; livello = 5;
    } else if (livello > (run.allarme || 0)) toast(livello === 1 ? "Troppi incidenti: ora le volanti ti cercano." : "Si aggiungono altre volanti.", "bad");
    if (livello) { run.allarme = livello; run.chiama = true; }
  }
  // Presi durante un turno: niente arresto, il turno prosegue con un richiamo pesante.
  function fermato(carri) {
    changeRep(-10); Object.assign(G.player, { vx: 0, vy: 0, speed: 0, vf: 0, vs: 0 }); audio.fineBuzz(); flash("red", 420);
    toast((carri ? "I carri armati ti hanno fermato" : "Fermato dalla pattuglia") + " · il turno continua, reputazione in calo.", "bad", 5200);
    updateHUD();
  }
  // Ogni urto vero conta per i bonus "senza urti", qualunque cosa si colpisca; più contatti nello stesso istante valgono uno.
  function countHit() {
    const run = G.run; if (!run || run.practice || run.elapsed < (run.hitAt || 0)) return;
    run.hitAt = run.elapsed + 1.2; run.collisions++;
  }
  function addFine(amount) { G.run.fines = Math.round((G.run.fines + amount) * 100) / 100; }
  // Tre infrazioni ravvicinate fanno intervenire i vigili.
  function infraction(repLoss) {
    const run = G.run;
    if (!run || run.practice) return;
    changeRep(-repLoss);
    run.heat = (run.heat || 0) + 1;
    if (run.heat >= 3 && !G.police) {
      const p = G.player;
      G.police = { t: 9, still: 0, siren: 0, trail: [], x: p.x - Math.cos(p.angle) * 70, y: p.y - Math.sin(p.angle) * 70, angle: p.angle };
      toast("🚨 Vigili urbani! Accosta e fermati.", "bad");
    }
  }
  // Il taxi urta (o passa sopra) la folla davanti ai locali, vista 3D.
  function crowdHit(kind) {
    const run = kind === "runover";
    audio.thud(1); G.camera.shake = Math.max(G.camera.shake, run ? 10 : 6);
    if (run) audio.crash();
    window.GttImproperi.grida("i", G.player.x, G.player.y);
    const r = G.run;
    if (!r) return;
    segnala(true);
    // Stessa persona o stesso gruppo nello stesso istante: una multa sola, la più alta.
    const last = r.crowdAt !== undefined && G.animT - r.crowdAt < 2 ? r.crowdFine : 0, fine = multa(run ? 40 : 15) - last;
    r.crowdAt = G.animT;
    if (fine <= 0) return;
    r.crowdFine = multa(run ? 40 : 15);
    if (r.practice) { if (r.free) r.free.assault = true; return; }
    countHit(); addFine(fine);
    infraction(run ? 16 : 8);
    if (run) r.heat = (r.heat || 0) + 1;
    addPop(G.player.x, G.player.y - 20, (run ? "Investito! -" : "Passante! -") + fmtEur(fine), "#ff6b5e", 11, 1.5);
    toast(run ? "Sei passato sopra una persona: multa di " + fmtEur(multa(40)) + " in tutto e i vigili ti cercano." : "Hai investito un passante: multa di " + fmtEur(multa(15)) + ".", "bad");
  }
  // Urto contro un'auto in sosta (o altro ostacolo pesante): danni al taxi, multa, effetti a schermo.
  // Ritorna i danni inflitti al taxi (0..1) oppure null se è troppo presto per un altro urto.
  function bodyImpact(p,x,y,power){
    p.dmg=Math.min(1,(p.dmg||0)+power*window.GttScelte.d.danni*window.GttMobility.perf(G).hurt);
    p.impact={x,y,power};
    if(!p.pull)p.pull=Math.sin(p.angle)*(x-p.x)-Math.cos(p.angle)*(y-p.y)>0?1:-1;
  }
  function taxiImpact(x,y,speed){
    if(!window.GttArcade.cityEnabled()||G.run?.free?.ride==="bike")return;
    bodyImpact(G.player,x,y,clamp((speed-45)/480,.02,.28));
  }
  function carCrash(info) {
    const p = G.player, impact = info.impact || 0;
    if ((p.crashCd || 0) > 0) return null;
    p.crashCd = 0.9;
    const add = clamp((impact - 30) / 320, 0.02, 0.3);
    const before = p.dmg || 0;
    bodyImpact(p,info.x,info.y,add);
    if(window.GttArcade.cityEnabled()&&!G.run?.free?.ride){
      damageCar(add*35);
      G.dmgCd=.4; // la successiva separazione dei veicoli è lo stesso urto
    }
    audio.crash(); audio.thud(Math.min(1, 0.55 + impact / 220));
    G.camera.shake = Math.max(G.camera.shake, Math.min(11, 4 + impact / 16));
    if (!info.what) { flash("white", 90); setTimeout(() => flash("red", 500), 110); }
    addSparks(info.x, info.y, 10, "#ffd27a");
    segnala(false);
    const r = G.run, cost = multa(Math.round((2 + impact * 0.05) * 10) / 10);
    addPop(p.x, p.y - 26, r && !r.practice ? "CRASH! -" + fmtEur(cost) : "CRASH!", "#ff6b5e", 14, 1.6);
    if (r && !r.practice) {
      countHit(); addFine(cost); infraction(4);
      toast((info.what ? "Hai danneggiato l'arredo urbano: " : "Hai danneggiato un'auto parcheggiata: ") + fmtEur(cost) + " di danni.", "bad");
    }
    if (before < 0.4 && p.dmg >= 0.4) toast((G.run?.free?.ride?"🔧 Il mezzo è ammaccato":"🔧 Il taxi è ammaccato")+": va più piano e tira da una parte.", "bad");
    if (before < 0.7 && p.dmg >= 0.7) toast(G.run?.free?.ride?"💨 Fumo dal cofano! Il mezzo è messo male.":"💨 Fumo dal cofano! Il taxi è messo male.", "bad");
    return p.dmg;
  }

  // Pugno a un passante (a piedi): cade, poi scappa; alla terza volta di fila arriva la multa.
  function punch(x, y, angle) {
    // Raggio d'azione generoso (circa 6 m) e cono largo davanti al pugile; chi è molto vicino si colpisce in ogni caso.
    let hit = null, best = 20;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    for (const pd of G.peds) {
      const dx = pd.x - x, dy = pd.y - y, d = Math.hypot(dx, dy);
      if (pd.down > 0 || d >= best) continue;
      const along = dx * ca + dy * sa;
      if (along > d * 0.05 || d < 7) { best = d; hit = pd; }
    }
    let extra = false;
    if (!hit || best > 9) { // se il passante è lontano, prima chi sta più vicino (pubblico, folla dei locali)
      extra = hooks.punchExtra ? hooks.punchExtra(x, y, angle) : false; // folla dei locali, commissioni, rissa
      if (extra) hit = null; else if (!hit) return false;
      if (extra === "defense") {
        if(!audio.mix?.effect("hit",.3))audio.thud(.7);
        G.camera.shake = Math.max(G.camera.shake, 4); return true;
      } // legittima difesa: nessuna sanzione
    }
    if (hit) {
      hit.down = 3.5;
      hit.ox = (hit.ox || 0) + Math.cos(angle) * 5; hit.oy = (hit.oy || 0) + Math.sin(angle) * 5;
      for (const pd of G.peds) {
        if (Math.hypot(pd.x - x, pd.y - y) > 110) continue;
        pd.sp = rand(26, 32); pd.pause = 0;
        // Chi scappa prende la direzione che si allontana.
        pd.dir = (pd.x - x) * Math.cos(pd.angle) + (pd.y - y) * Math.sin(pd.angle) >= 0 ? pd.dir : -pd.dir;
      }
    }
    if(!audio.mix?.effect("hit",.28))audio.thud(.6);
    audio.mix?.effect("gasp",.14,null,"voice",.1);
    window.GttImproperi.grida("i", hit ? hit.x : x, hit ? hit.y : y);
    G.camera.shake = Math.max(G.camera.shake, 4);
    const run = G.run;
    if(run?.free)run.free.assault=true;
    if (!run || run.practice) return true;
    changeRep(-6);
    run.heat = (run.heat || 0) + 1;
    if (run.heat >= 2.5) {
      addFine(multa(25)); changeRep(-8); run.heat = 0; audio.siren(); flash("red", 420);
      toast("🚨 I vigili ti hanno fermato: multa di " + fmtEur(multa(25)) + " per aggressione.", "bad");
    } else toast("Hai colpito un passante: reputazione in calo.", "bad");
    updateHUD();
    return true;
  }
  function updatePolice(dt) {
    const run = G.run, p = G.player, q = G.police;
    run.heat = Math.max(0, (run.heat || 0) - dt / 25);
    if (!q||q.free) return;
    q.t -= dt;
    q.siren -= dt;
    if (q.siren <= 0) {
      q.siren = 0.9;
      if(audio.mix){q.siren=4.4;audio.mix.siren("police",q);}
      else audio.siren();
    }
    // La volante ripercorre la scia del taxi con un piccolo ritardo.
    q.trail.push({ x: p.x, y: p.y, angle: p.angle, at: run.elapsed });
    while (q.trail.length > 1 && run.elapsed - q.trail[0].at > 0.9) q.trail.shift();
    const back = q.trail[0];
    const gx = back.x - Math.cos(back.angle) * 24, gy = back.y - Math.sin(back.angle) * 24;
    const k = Math.min(1, dt * 4);
    q.x += (gx - q.x) * k; q.y += (gy - q.y) * k; q.angle = lerpAngle(q.angle, back.angle, k);
    q.still = p.speed < 10 ? q.still + dt : 0;
    const stopped = q.still > 0.7 && q.t < 8;
    if (!stopped && q.t > 0) return;
    const amount = multa(stopped ? 5 : 12);
    addFine(amount);
    if (!stopped) changeRep(-8);
    audio.fineBuzz(); flash("red", 420);
    toast(stopped ? "I vigili ti lasciano andare con una multa di " + fmtEur(amount) : "Non ti sei fermato: verbale di " + fmtEur(amount), "bad");
    G.police = null; run.heat = 0;
  }

  // ---------------- stato globale ----------------
  const hooks = { punchExtra: null, onShiftEnd: null, onStateChange: null, onFootChange: null, onDelivered: null, career: null };
  let el = {};
  let elCache = null;

  function makePlayer() {
    return { x: 0, y: 0, angle: 0, vx: 0, vy: 0, steer: 0, speed: 0, vf: 0, vs: 0, drifting: false, inZtl: false, streetName: "", blink: 0, skidPrev: null, dmg: 0, pull: 0, crashCd: 0, plunge: null, dry: null, inWater: null, sink: 0 };
  }

  const G = {
    state: "menu", animT: 0,
    roadState:window.GttArcade.reset(),
    player: makePlayer(),
    camera: { x: 0, y: 0, zoom: 1, shake: 0 },
    showLabels: true,
    gates: [], call: null, rivals: [], traffic: [], peds: [], bikes: [], bikeSpawnT: 0,
    skids: [], particles: [], pops: [],
    police: null, npcs: [],
    route: null, guidePoint: null, previewPickup: null,
    nightTint: false,
    // Modalità a piedi (solo 3D): mentre G.onFoot è true il turno è in pausa,
    // il timer non scorre e chiamate/rivali restano fermi.
    onFoot: false,
    // Stato "brillo" (0 sobrio … 1 su di giri): dopo un bicchiere al bar
    // bisogna fare due passi prima di riprendere il taxi.
    tipsy: 0,
    run: null,
    nearestGate: null, nearestGateDist: Infinity,
    smokeT: 0, skidT: 0, wallCd: 0, trafficSpawnT: 0, pedSpawnT: 0, routeT: 0, hintT: 0,
    lastGateMsgAt: -10,
  };

  // ---------------- input ----------------
  const input = { up: false, down: false, reverse: false, left: false, right: false, spaceDown: false, handbrake: false, spaceAt: 0 };
  const KEYMAP = {
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  };

  function onKeyDown(e) {
    const code = e.code;
    if (code === "Tab" || code === "Space" || code.startsWith("Arrow")) {
      if (G.state === "playing" || G.state === "map" || G.state === "paused") e.preventDefault();
    }
    if (e.repeat) return;
    // A piedi i tasti di guida non toccano il taxi: si gestiscono solo pausa e menu.
    if (G.onFoot) {
      if (code === "KeyP" || code === "Escape") {
        if (G.state === "playing") pauseGame();
        else if (G.state === "paused") resumeGame();
        else if (G.state === "map") closeMap();
      } else if (code === "KeyM" || code === "Tab") {
        if (G.state === "playing" && !G.walker?.inside) openMap();
        else if (G.state === "map") closeMap();
      }
      return;
    }
    if (code in KEYMAP) {
      if (G.state === "playing") {
        const action = KEYMAP[code];
        // Una pressione iniziata in movimento frena soltanto, anche tenendo premuto.
        if (action === "down" && !input.down) input.reverse = G.player.speed < 8;
        input[action] = true; ensureAudio();
      }
      return;
    }
    if (code === "Space") {
      if (G.state === "playing") {
        input.spaceDown = true; input.spaceAt = performance.now(); input.handbrake = false;
        ensureAudio();
      }
      return;
    }
    if (code === "KeyM" || code === "Tab") {
      if (G.state === "playing") openMap();
      else if (G.state === "map") closeMap();
      return;
    }
    if (code === "KeyP" || code === "Escape") {
      if (G.state === "playing") pauseGame();
      else if (G.state === "paused") resumeGame();
      else if (G.state === "map") closeMap();
    }
  }
  function onKeyUp(e) {
    const code = e.code;
    if (code in KEYMAP) { input[KEYMAP[code]] = false; return; }
    if (code === "Space") {
      if (!input.spaceDown) return;
      input.spaceDown = false;
      const held = performance.now() - input.spaceAt;
      const wasHandbrake = input.handbrake;
      input.handbrake = false;
      if (G.state === "playing" && !wasHandbrake && held < 300) honk();
    }
  }
  function clearInput() { input.up = input.down = input.reverse = input.left = input.right = false; input.spaceDown = false; input.handbrake = false; }

  // Entrata/uscita dalla modalità a piedi (gestita dalla vista 3D). Il cambio
  // azzera gli input di guida e ferma motore/derapata; il turno resta congelato.
  function setOnFoot(v) {
    v = !!v;
    if (G.onFoot === v) return;
    G.onFoot = v;
    clearInput();
    if (v) { audio.engineUpdate(0, false, false); audio.screech(0); }
    audio.musicLevel(!v);
    if (hooks.onFootChange) hooks.onFootChange(v);
  }

  // ---------------- audio helpers ----------------
  let audioReady = false;
  function ensureAudio() {
    if (!audio.ctx) { audio.init(); audio.setMuted(save.muted); }
    else audio.resume();
    // Sui telefoni la voce si sblocca con il primo tocco.
    if (!audio.voiceReady && window.speechSynthesis) { audio.voiceReady = true; speechSynthesis.speak(new SpeechSynthesisUtterance("")); }
    audioReady = true;
  }

  // ---------------- gate ZTL ----------------
  function initGates() {
    G.gates = M.gates.map((g) => {
      const nr = M.nearestRoad(g.x, g.y);
      const angle = nr ? nr.angle : 0;
      return { id: g.id, x: g.x, y: g.y, street: g.street, hw: g.hw, angle, phase: (g.id * 0.6180339887) % 1, red: false };
    });
  }
  function updateGateColors(shift, t) {
    const duty = shift ? shift.ztlDuty : 0.45, period = shift ? shift.ztlPeriod : 10;
    for (const g of G.gates) {
      const cyc = (((t / period + g.phase) % 1) + 1) % 1;
      g.red = cyc < duty;
    }
  }

  // ---------------- strade: lunghezze progressive ----------------
  let drivable = [];
  let strolling = [];
  function prepareRoads() {
    for (const r of M.roads) {
      const cum = [0];
      for (let i = 1; i < r.pts.length; i++) cum.push(cum[i - 1] + Math.hypot(r.pts[i].x - r.pts[i - 1].x, r.pts[i].y - r.pts[i - 1].y));
      r._cum = cum; r._total = cum[cum.length - 1];
    }
    drivable = M.roads.filter((r) => r.len >= 130 && r.cls !== "pedestrian" && r.cls !== "living_street" && r._total >= 130);
    strolling = M.roads.filter((r) => window.GttPassanti.paved(r) && window.GttPassanti.walkable(r) && r._total > 60);
  }
  // punto lungo la strada a distanza s (0..total), direzione dir (+1/-1), scostamento laterale lat verso destra di marcia
  function pointAtRoad(r, s, dir, lat) {
    const cum = r._cum, pts = r.pts;
    s = clamp(s, 0, r._total);
    let lo = 0, hi = cum.length - 1;
    while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
    const a = pts[lo], b = pts[lo + 1];
    const segLen = cum[lo + 1] - cum[lo] || 1;
    const t = (s - cum[lo]) / segLen;
    let tx = (b.x - a.x) / segLen, ty = (b.y - a.y) / segLen;
    if (dir < 0) { tx = -tx; ty = -ty; }
    const nx = -ty, ny = tx;
    return { x: a.x + (b.x - a.x) * t + nx * lat, y: a.y + (b.y - a.y) * t + ny * lat, angle: Math.atan2(ty, tx) };
  }
  function locateOnRoad(r, s, dir, lat) {
    return pointAtRoad(r, s, dir, lat);
  }

  // ---------------- turni ----------------
  function findShift(id) { return SHIFTS.find((s) => s.id === id) || SHIFTS[0]; }
  function isShiftUnlocked(idx) { return idx < save.unlocked; }

  // ---------------- punto di ripristino ----------------
  // Dopo ogni corsa conclusa il turno si salva (resta anche chiudendo la pagina):
  // si riprende dal menu, oppure dalla schermata di fine turno se è andata male.
  const CP_KEY = "taxiUdineCheckpoint_v1";
  function saveCheckpoint() {
    const run = G.run;
    if (!run || run.practice || run.visit || run.finished) return;
    const scal = {};
    for (const k in run) { const v = run[k]; if (k !== "finished" && (typeof v === "number" || typeof v === "boolean" || typeof v === "string")) scal[k] = v; }
    const p = G.player;
    const cp = { v: 1, shiftId: run.shift.id, run: scal, pos: { x: p.x, y: p.y, angle: p.angle }, grigliata: G.grigliata === run, t: Date.now() };
    try { localStorage.setItem(CP_KEY, JSON.stringify(cp)); } catch (e) { /* storage non disponibile */ }
  }
  function readCheckpoint() {
    try {
      const c = JSON.parse(localStorage.getItem(CP_KEY) || "null");
      if (!c || c.v !== 1 || !c.run || !c.pos) return null;
      const idx = SHIFTS.findIndex((s) => s.id === c.shiftId);
      if (idx < 0 || idx >= save.unlocked || !(c.run.timeLeft > 0) || !(c.run.fares > 0)) return null;
      return c;
    } catch (e) { return null; }
  }
  function clearCheckpoint() { try { localStorage.removeItem(CP_KEY); } catch (e) { /* storage non disponibile */ } }
  function checkpointInfo() {
    const c = readCheckpoint();
    if (!c) return null;
    const s = SHIFTS.find((x) => x.id === c.shiftId);
    return { shiftId: c.shiftId, shiftName: s.name, fares: c.run.fares, income: Math.round((c.run.income || 0) * 100) / 100, timeLeft: c.run.timeLeft, target: s.target };
  }
  // refund: se si riprende dopo un turno fallito, si tolgono i crediti di consolazione già dati.
  function resumeCheckpoint() {
    const cp = readCheckpoint();
    if (!cp) return false;
    const refund = cp.refund;
    if (refund) {
      save.credits = Math.max(0, save.credits - (refund.credits || 0));
      save.totalFares = Math.max(0, save.totalFares - (refund.fares || 0));
      writeSave();
    }
    return startShift(cp.shiftId, cp);
  }
  // Turno fallito: si ricorda cosa è stato dato, così riprendendo non si incassa due volte.
  function markCheckpointFailed(refund) {
    try {
      const c = JSON.parse(localStorage.getItem(CP_KEY) || "null");
      if (c) { c.refund = refund; localStorage.setItem(CP_KEY, JSON.stringify(c)); }
    } catch (e) { /* storage non disponibile */ }
  }

  function startShift(shiftId, resume) {
    const idx = Math.max(0, SHIFTS.findIndex((s) => s.id === shiftId));
    const shift = SHIFTS[idx];
    if (!isShiftUnlocked(idx)) return false;
    ensureAudio();
    setOnFoot(false);
    G.tipsy = 0;
    const startLoc = M.locs.find((l) => l.name === shift.start) || M.locs[0];
    G.roadState=window.GttArcade.reset();
    const p = G.player;
    Object.assign(p, makePlayer());
    p.x = startLoc.x; p.y = startLoc.y;
    const nr = M.nearestRoad(p.x, p.y);
    p.angle = nr ? nr.angle : 0;
    if (resume) { p.x = resume.pos.x; p.y = resume.pos.y; p.angle = resume.pos.angle || 0; }
    p.inZtl = M.pointInZTL(p.x, p.y);
    G.call = null; G.rivals = []; G.traffic = []; G.peds = []; G.bikes = []; G.bikeSpawnT = 0; G.skids = []; G.particles = []; G.pops = [];
    G.rescue=null;
    G.route = null; G.guidePoint = null; G.previewPickup = null;
    G.camera.x = p.x; G.camera.y = p.y; G.camera.zoom = 1; G.camera.shake = 0;
    G.nightTint = !!shift.night;
    G.cityEvent = null;
    G.police = null;
    hooks.story?.clear();
    G.wallCd = 0; G.hintT = 0; G.trafficSpawnT = 0; G.pedSpawnT = 0; G.routeT = 0; G.lastGateMsgAt = -10;
    G.run = {
      shift, idx, timeLeft: Math.round(shift.time * calma()), elapsed: 0, income: 0, fines: 0, fares: 0, lost: 0,
      collisions: 0, ztlFines: 0, wrongStops: 0, nextCallAt: 1.1, nextPickup: null, stopT: 0,
      collideCd: 0, wrongCd: 0, targetHit: false, finished: false,
    };
    if (resume) {
      Object.assign(G.run, resume.run);
      G.run.finished = false; G.run.nextPickup = null; G.run.nextCallAt = G.run.elapsed + 1.5; G.run.idx = idx;
      G.grigliata = resume.grigliata ? G.run : null;
    } else { clearCheckpoint(); G.grigliata = null; }
    clearInput();
    const hint = $("hint-bar");
    if (hint) { hint.classList.remove("fade"); setTimeout(() => { if (G.state === "playing") hint.classList.add("fade"); }, 9000); }
    if (!audio.ctx) audio.init();
    audio.setMuted(save.muted); audio.resume();
    audio.startMusic(shift.music);
    hideFlash();
    updateGateColors(shift, G.animT);
    setState("playing");
    if (resume) toast("↩ Turno ripreso dall'ultima corsa: " + G.run.fares + (G.run.fares === 1 ? " consegna, " : " consegne, ") + fmtEur0(G.run.income) + " incassati.", "good", 6000);
    else toast(shift.icon + " " + shift.full + " — obiettivo " + fmtEur0(shift.target) + ". Ogni chiamata ha il suo tempo.", "info");
    spawnTraffic(trafficNow());
    updateHUD();
    return true;
  }

  function endShift() {
    const run = G.run;
    if (!run || run.finished) return;
    run.finished = true;
    const s = run.shift;
    const gross = Math.round(run.income * 100) / 100;
    const fines = Math.round(run.fines * 100) / 100;
    const net = Math.max(0, Math.round((gross - fines) * 100) / 100);
    const win = gross >= s.target;
    const prevBest = save.bests[s.id] || 0;
    const isBest = gross > prevBest;
    if (isBest) save.bests[s.id] = gross;
    let newUnlock = false;
    if (win && run.idx + 1 >= save.unlocked && run.idx + 1 < SHIFTS.length) { save.unlocked = run.idx + 2; newUnlock = true; }
    const creditsGained = Math.floor(net * (win ? 1 : 0.5));
    save.credits += creditsGained;
    save.totalFares += run.fares;
    writeSave();
    clearInput();
    audio.engineUpdate(0, false, false); audio.screech(0);
    G.police = null;
    if (win) audio.winJingle(); else audio.failJingle();
    audio.startMusic("menu");
    G.call = null; G.rivals = []; G.route = null; G.guidePoint = null; G.previewPickup = null;
    const result = {
      shiftId: s.id, shiftName: s.full, idx: run.idx, win, income: gross, fines, net, target: s.target,
      fares: run.fares, lost: run.lost, collisions: run.collisions, ztlFines: run.ztlFines, wrongStops: run.wrongStops,
      creditsGained, newUnlock, best: save.bests[s.id] || 0, isBest, timeLeft: Math.max(0, run.timeLeft),
      nextShiftId: run.idx + 1 < SHIFTS.length ? SHIFTS[run.idx + 1].id : null, nextUnlocked: run.idx + 1 < save.unlocked,
    };
    if (win) clearCheckpoint();
    else { markCheckpointFailed({ credits: creditsGained, fares: run.fares }); result.checkpoint = checkpointInfo(); }
    if (hooks.career) result.career = hooks.career.shiftEnd(result);
    setState("ended");
    if (hooks.onShiftEnd) hooks.onShiftEnd(result);
  }

  // ---------------- chiamate radio ----------------
  function choosePickupLoc(originLoc, isPreview, excludeId) {
    const run = G.run, s = run.shift;
    const ox = originLoc ? originLoc.x : G.player.x, oy = originLoc ? originLoc.y : G.player.y;
    const hot = s.hot || [];
    // Gran parte dei clienti chiama da un indirizzo qualsiasi della città, non solo dai luoghi fissi.
    if (Math.random() < 0.7) {
      const a = M.randomAddress(ox, oy, 350, 2700);
      if (a && a.id !== excludeId && (!originLoc || a.name !== originLoc.name) && M.routeTo(ox, oy, a.node)) return a;
    }
    const pool = [];
    const lastDest = G.call && G.call.dest ? G.call.dest.id : -1;
    for (const l of M.locs) {
      const d = Math.hypot(l.x - ox, l.y - oy);
      if (d < 220 || d > 2900) continue;
      if (l.id === lastDest && d < 600) continue;
      if (l.id === excludeId) continue;
      if (originLoc && l.id === originLoc.id) continue;
      let w = hot.indexOf(l.name) >= 0 ? 3.4 : 1;
      if (d < 750) w *= 1.6;
      pool.push({ l, w });
    }
    if (!pool.length) {
      let best = null, bd = Infinity;
      for (const l of M.locs) {
        if (originLoc && l.id === originLoc.id) continue;
        if (l.id === excludeId) continue;
        const d = Math.hypot(l.x - ox, l.y - oy);
        if (d > 120 && d < bd) { bd = d; best = l; }
      }
      return best || M.locs[0];
    }
    let tot = 0;
    for (const e of pool) tot += e.w;
    let r = Math.random() * tot;
    for (const e of pool) { r -= e.w; if (r <= 0) return e.l; }
    return pool[pool.length - 1].l;
  }

  function chooseDestLoc(pick) {
    if (Math.random() < 0.7) {
      for (let i = 0; i < 6; i++) {
        const l = M.randomAddress(pick.x, pick.y, 700, 3400);
        if (!l) continue;
        const a = M.aStar(pick.node, l.node, false);
        if (a && a.dist >= 1500 && a.dist <= 4800) return l;
      }
    }
    const cands = shuffle(M.locs.filter((l) => l.id !== pick.id));
    let fallback = null;
    for (let i = 0; i < Math.min(14, cands.length); i++) {
      const l = cands[i];
      if (Math.hypot(l.x - pick.x, l.y - pick.y) < 650) continue;
      const a = M.aStar(pick.node, l.node, false);
      if (!a) continue;
      if (a.dist >= 1500 && a.dist <= 4800) return l;
      const score = Math.abs(a.dist - 2900);
      if (!fallback || score < fallback.score) fallback = { l, score };
    }
    return fallback ? fallback.l : cands[0];
  }

  // ---- varietà delle corse: tipi sbloccati dal grado di carriera, clienti con carattere ----
  const KIND_DEFS = [
    { id: "standard", w: 3, lvl: 1 }, { id: "urgent", w: 2, lvl: 1 }, { id: "comfort", w: 2, lvl: 1 }, { id: "stops", w: 2, lvl: 1 },
    { id: "express", w: 1.7, lvl: 2 }, { id: "group", w: 1.6, lvl: 3 }, { id: "long", w: 1.4, lvl: 4 },
  ];
  const PASSENGERS = {
    standard: [
      ["Una turista tedesca", "Wunderbar! Quel castello è proprio in cima alla collina?"], ["Uno studente", "Ho l'esame tra venti minuti e non ho aperto il libro."],
      ["Una signora con la spesa", "Attento alle uova, che sono le ultime del pollaio."], ["Un musicista col contrabbasso", "Il mio amico qui paga metà: occupa un sedile intero."],
      ["Un infermiere a fine turno", "Ho dormito tre ore in tre giorni. Mi svegli all'arrivo."], ["Un nonno col cappello da alpino", "Ai miei tempi andavamo a piedi. Ma anche in salita."],
      ["Un'avvocata di fretta", "Metto in conto tutto, anche la sua faccia preoccupata."], ["Un ragazzo col monopattino rotto", "Lo carico dietro? No? Lo porto in braccio."],
    ],
  };
  const MOODS = [
    { id: "generoso", p: 0.16, mul: 1.5, text: "Sembra di ottimo umore: mancia più ricca." },
    { id: "tirchio", p: 0.14, mul: 0.55, text: "Guarda il tassametro con sospetto: mancia più magra." },
  ];
  function pickKind(run) {
    const lvl = hooks.career ? hooks.career.level() : 1;
    const pool = KIND_DEFS.filter((k) => k.lvl <= lvl && k.id !== run.lastKind);
    let tot = 0; for (const k of pool) tot += k.w;
    let r = Math.random() * tot;
    for (const k of pool) { r -= k.w; if (r <= 0) return k.id; }
    return "standard";
  }
  function chooseLongDest(pick) {
    const cands = shuffle(M.locs.filter((l) => l.id !== pick.id && Math.hypot(l.x - pick.x, l.y - pick.y) > 2600));
    for (let i = 0; i < Math.min(12, cands.length); i++) {
      const a = M.aStar(pick.node, cands[i].node, false);
      if (a && a.dist >= 4200) return cands[i];
    }
    return null;
  }

  function startCall() {
    const run = G.run, s = run.shift, p = G.player;
    if (!run || run.finished) return;
    const story = hooks.story?.next(run);
    let pick = story ? story.pickup : run.nextPickup;
    if(!story&&run.eventPickup!=null){
      pick=M.locs.find(l=>l.id===run.eventPickup)||pick;
      delete run.eventPickup;
    }
    run.nextPickup = null;
    if (!pick || !(pick.dyn || M.locs.includes(pick))) pick = choosePickupLoc(null, false);
    let dest = story ? story.dest : chooseDestLoc(pick);
    if (!pick || !dest) { run.nextCallAt = run.elapsed + 1.2; return; }
    const tipTime = s.tipTime * 1.35 * calma() + 6 * (save.upgrades.radar || 0);
    G.call = {
      phase: "calling", t: 0, pickup: pick, dest, base: BASE_FARE, meter: 0, travel: 0,
      tipTime, tipMax: s.tipMax, elapsed: 0, total: 0, tip: 0,
    };
    let type = pickKind(run);
    run.callSerial = (run.callSerial || 0) + 1;
    if (type === "long" && !story) { const far = chooseLongDest(pick); if (far) { dest = far; G.call.dest = far; } else type = "standard"; }
    run.lastKind = type;
    const call = G.call;
    call.kind = type; call.rideTime = 0; call.roughTime = 0; call.leg = 0;
    call.tipMax += save.upgrades.comfort || 0;
    call.stops = [dest];
    if (type === "stops") {
      const candidates = M.locs.filter(l => l.id !== pick.id && l.id !== dest.id &&
        Math.hypot(l.x - dest.x, l.y - dest.y) > 160);
      candidates.sort((a, b) => Math.hypot(a.x - dest.x, a.y - dest.y) - Math.hypot(b.x - dest.x, b.y - dest.y));
      const next = candidates.find(l => M.routeTo(dest.x, dest.y, l.node));
      if (next) call.stops.push(next); else call.kind = "standard";
      call.tipTime += 35;
    }
    const route = M.routeTo(pick.x, pick.y, dest.node);
    call.deadline = Math.max(25, (route ? route.dist : Math.hypot(dest.x-pick.x,dest.y-pick.y)) / 75 + (type === "express" ? 9 : 16)) * calma();
    if (type === "long") call.tipTime += 45;
    const a = M.routeTo(p.x, p.y, pick.node);
    const straight = Math.hypot(pick.x - p.x, pick.y - p.y);
    const playerPathDist = a ? a.dist : straight;
    // Le corse di una storia non hanno rivali né richieste speciali.
    if (story) { call.story = true; call.kind = "standard"; call.stops = story.stops || [dest]; call.model = story.model; call.tipTime += story.stops ? 140 : 40; G.rivals.length = 0; }
    else {
      spawnRivals(pick, playerPathDist, s);
      const list = PASSENGERS.standard, who = list[(Math.random() * list.length) | 0];
      call.who = who;
      const roll = Math.random(); let acc = 0;
      for (const m of MOODS) { acc += m.p; if (roll < acc) { call.mood = m; call.tipMax *= m.mul; break; } }
      { const vp = venueOf(pick), t = vp && window.TaxiVenueTalk && window.TaxiVenueTalk[vp.kind];
        if (t && t.mood && (!call.mood || call.mood.id !== t.mood) && Math.random() < 0.55) { const mm = MOODS.find((x) => x.id === t.mood); if (mm) { if (call.mood) call.tipMax /= call.mood.mul; call.mood = mm; call.tipMax *= mm.mul; } } }
    }
    // Il tempo della chiamata: strada fino al cliente e poi alle destinazioni, a circa 29 km/h, più 20 s. Le storie hanno i loro tempi.
    if (!story && !run.practice) {
      let lunga = playerPathDist, da = pick;
      for (const l of call.stops) { const t = M.routeTo(da.x, da.y, l.node); lunga += t ? t.dist : Math.hypot(l.x - da.x, l.y - da.y); da = l; }
      call.scade = (lunga / 27 + 20 + 10 * (call.stops.length - 1)) * calma();
    }
    G.previewPickup = null;
    audio.radio();
    toast("📻 Radio Taxi: cliente in " + pick.name + "! Chi arriva primo lo carica.", "info");
    G.routeT = 0;
    recomputeRoute();
    updateHUD();
  }

  function spawnRivals(pick, playerPathDist, shift) {
    G.rivals.length = 0;
    const p = G.player;
    let dj = null;
    try { dj = M.dijkstra(pick.node, false); } catch (e) { dj = null; }
    if (!dj) return;
    const used = new Set();
    for (let k = 0; k < shift.rivals; k++) {
      // i rivali partono da una strada a una distanza pari al percorso del giocatore moltiplicato per rivalEdge:
      // con rivalEdge > 1 sono più lontani (turni facili), con 1.0 sono alla pari ma partono dopo il tempo di reazione
      const desired = clamp(playerPathDist * shift.rivalEdge + 90 + k * 170 + shift.rivalReact * 110, 520, playerPathDist * 1.5 + 1100);
      let bestNode = -1, bestScore = -Infinity;
      const cands = [];
      for (let t = 0; t < 1400; t++) {
        const n = (Math.random() * M.N) | 0;
        if (used.has(n)) continue;
        const d = dj.dist[n];
        if (!isFinite(d) || d < 380) continue;
        const nx = M.nodeX[n], ny = M.nodeY[n];
        if (Math.hypot(nx - p.x, ny - p.y) < 260) continue;
        const score = -Math.abs(d - desired);
        if (score > bestScore) { bestScore = score; bestNode = n; }
        if (d >= desired * 0.82 && d <= desired * 1.18 && cands.length < 70) cands.push(n);
      }
      const startNode = cands.length ? cands[(Math.random() * cands.length) | 0] : bestNode;
      if (startNode < 0 || used.has(startNode)) continue;
      used.add(startNode);
      const route = M.aStar(startNode, pick.node, false);
      if (!route || route.poly.length < 2) continue;
      const poly = route.poly.map((q) => ({ x: q.x, y: q.y }));
      poly.push({ x: pick.x, y: pick.y });
      const sx = M.nodeX[startNode], sy = M.nodeY[startNode];
      G.rivals.push({
        id: k, x: sx, y: sy, angle: Math.atan2(poly[1].y - sy, poly[1].x - sx), routePoly: poly, idx: 1,
        state: "wait", wait: shift.rivalReact + k * 0.22 + Math.random() * 0.25,
        speed: PHYS.maxSpeed * shift.rivalSpeed * window.GttScelte.d.rivali / (guida === 2 ? 1.15 : 1) * (0.96 + Math.random() * 0.07),
        hidden: false, giveT: 0, stun: 0,
      });
    }
  }

  function pickUp() {
    const call = G.call, run = G.run, p = G.player;
    call.phase = "carrying"; call.travel = 0; call.meter = 0; call.pickT = 0;
    audio.pickupBlip();
    flash("white", 110);
    addRing(call.pickup.x, call.pickup.y, "#ffd447", 24, 0.5);
    addSparks(call.pickup.x, call.pickup.y, 10, "#ffe38a");
    addPop(p.x, p.y - 22, "A bordo!", "#ffd447", 11, 1.3);
    toast("Cliente a bordo! Destinazione: " + call.dest.name + " — fermati nel cerchio verde.", "good");
    { const vp = venueOf(call.pickup), t = vp && window.TaxiVenueTalk && window.TaxiVenueTalk[vp.kind]; if (t) toast("📍 Il cliente " + t.pick + " (" + vp.name + ").", "info", 4500); }
    call.collisionStart = run.collisions; call.rideTime = 0;
    if (call.kind !== "standard") toast(missionText(call), "info", 8000);
    if (call.who) {
      toast("👤 " + call.who[0] + (call.mood ? " · " + call.mood.text : ""), "info", 6500);
      audio.say(call.who[1]);
    }
    if (call.story) hooks.story.picked(call);
    for (const r of G.rivals) if (r.state === "wait" || r.state === "drive") { r.state = "giveup"; r.giveT = 0.8 + Math.random() * 0.6; }
    const radar=(save.upgrades.radar||0)>0;
    if (radar||window.GttArcade.cityEnabled()) {
      const end=call.stops?.[call.stops.length - 1] || call.dest;
      const event=G.cityEvent;
      if(window.GttArcade.cityEnabled()&&event&&run.eventPhase!==event.phase&&
          event.loc!==call.pickup&&Math.hypot(event.loc.x-end.x,event.loc.y-end.y)>160&&
          M.routeTo(end.x,end.y,event.loc.node)){
        run.nextPickup=event.loc;run.eventPhase=event.phase;
      }else if(radar)run.nextPickup = choosePickupLoc(end, true, call.pickup.id);
      if(radar)G.previewPickup = run.nextPickup;
    }
    G.routeT = 0;
    recomputeRoute();
    updateHUD();
  }

  // ---------------- locali reali (js/venues.js) ----------------
  const venueOf = (loc) => (loc && window.TaxiVenues) ? window.TaxiVenues.find((v) => v.name === loc.name) : null;
  const VENUE_KEY = "taxiUdineVenues_v1";
  function venueFirstTime(name) {
    let seen = []; try { seen = JSON.parse(localStorage.getItem(VENUE_KEY) || "[]"); } catch (e) { seen = []; }
    if (seen.includes(name)) return false;
    seen.push(name); try { localStorage.setItem(VENUE_KEY, JSON.stringify(seen)); } catch (e) { /* storage non disponibile */ }
    return true;
  }

  function deliver() {
    const call = G.call, run = G.run, s = run.shift, p = G.player;
    if (call.stops && call.leg + 1 < call.stops.length) {
      call.leg++; call.dest = call.stops[call.leg];
      run.stopT = 0; run.wrongCd = 2;
      audio.pickupBlip();
      toast("Tappa completata! Ora: " + call.dest.name, "good");
      G.routeT = 0; recomputeRoute(); updateHUD(); return;
    }
    const tipFrac = clamp(1 - call.elapsed / call.tipTime, 0, 1);
    const tip = Math.floor(call.tipMax * tipFrac * tipFactor() * 10) / 10;
    const ride = Math.round((call.base + call.meter) * 100) / 100;
    let bonus = call.kind === "urgent" && call.rideTime <= call.deadline ? 6 :
      call.kind === "comfort" && run.collisions === call.collisionStart && call.roughTime <= 4 + 2 * (save.upgrades.comfort || 0) ? 5 :
      call.kind === "stops" ? 7 :
      call.kind === "express" && call.rideTime <= call.deadline && run.collisions === call.collisionStart ? 6 :
      call.kind === "group" && call.roughTime <= 6 ? 4 :
      call.kind === "long" && run.collisions === call.collisionStart ? 8 : call.story ? hooks.story.delivered(call) : 0;
    const friend = call.dest && /^Casa di Marco/.test(call.dest.name); // l'amico Marco offre il caffè
    if (friend) bonus += 2;
    if (call.driftStyle && run.collisions === call.collisionStart) bonus += Math.min(2, Math.round(call.driftStyle * 5) / 10); // stile di guida: derapate pulite
    call.bonus = bonus;

    const snack=run.snack?.bonus||0;
    delete run.snack;
    const total = Math.round((ride + tip + bonus + snack) * 100) / 100;
    if(snack)addPop(p.x,p.y-48,"Merenda +"+fmtEur(snack),"#ffd447",12,2);
    if(run.nextPickup===G.cityEvent?.loc&&run.nextPickup)run.eventPickup=run.nextPickup.id;
    run.income = Math.round((run.income + total) * 100) / 100;
    run.fares++;
    changeRep(run.collisions === call.collisionStart ? 3 : 1);
    hooks.career?.delivered({ call, total, bonus, clean: run.collisions === call.collisionStart });
    call.phase = "delivered"; call.t = 0; call.total = total; call.tip = tip; call.ride = ride;
    audio.cash();
    audio.mix?.payment(run.fares%2);
    addRing(call.dest.x, call.dest.y, "#6fe08a", 26, 0.55);
    addRing(call.dest.x, call.dest.y, "#ffd447", 40, 0.8);
    addSparks(call.dest.x, call.dest.y, 16, "#ffe38a");
    addPop(p.x, p.y - 26, "+" + fmtEur(total), "#7dff8a", 14, 1.7);
    if (tip >= 1) addPop(call.dest.x, call.dest.y - 34, "Mancia " + fmtEur(tip), "#ffd447", 9, 1.4);
    toast("✦ Corsa conclusa: " + fmtEur(total) + " (corsa " + fmtEur(ride) + " + mancia " + fmtEur(tip) + (bonus ? " + bonus " + fmtEur(bonus) : "") + (snack ? " + merenda " + fmtEur(snack) : "") + ")", "good");
    const vDest = venueOf(call.dest);
    if (vDest) {
      const talk = window.TaxiVenueTalk && window.TaxiVenueTalk[vDest.kind];
      if (talk) toast("📍 " + vDest.name + ": " + talk.drop, "info", 5000);
      if (venueFirstTime(vDest.name)) { toast("🍴 Nuovo locale scoperto con il taxi: " + vDest.name + "!", "good", 5000); window.TaxiCareer?.event("venue", 10); }
    }
    if (call.dest && /Manhattan/.test(call.dest.name)) toast("🚬 Il tassista si ferma a prendere le sigarette dal Manhattan.", "info");
    if (friend) { toast("Marco: «Grazie, fratello! Il caffè lo offro io!» (+" + fmtEur(2) + ")", "good"); audio.say("Grazie fratello, il caffè lo offro io!"); }
    if (call.kind && call.kind !== "standard") toast(bonus ? "Richiesta soddisfatta: bonus " + fmtEur(bonus) : "Bonus speciale mancato; corsa regolarmente pagata.", bonus ? "good" : "info", 5200);
    G.route = null; G.guidePoint = null; G.previewPickup = null; run.nextPickup = null;
    G.rivals.length = 0;
    run.nextCallAt = run.elapsed + 1.7;
    saveCheckpoint();
    if (run.fares === 1 && !run.practice && !run.visit) toast("💾 Il turno si salva dopo ogni corsa: puoi riprenderlo dal menu.", "info", 4500);
    if (hooks.onDelivered) hooks.onDelivered(call);
    if (run.income >= s.target && !run.targetHit) {
      run.targetHit = true;
      toast("Obiettivo di incasso raggiunto! Turno completato.", "good");
    }
    updateHUD();
  }

  addEventListener("keydown", (e) => {
    if (e.code === "KeyR" && !e.repeat && G.state === "playing") toast("📻 " + audio.nextStation(), "info");
  });
  function failCall(message) {
    const call = G.call, run = G.run;
    if (!call || !run) return;
    call.phase = "lost"; call.t = 0;
    audio.lostBuzz(); toast(message, "bad");
    G.route = null; G.guidePoint = null; G.previewPickup = null;
    run.nextCallAt = run.elapsed + 3;
    updateHUD();
  }

  function loseToRival(r) {
    const call = G.call, run = G.run;
    r.state = "arrived";
    call.phase = "lost"; call.t = 0;
    run.lost++;
    audio.lostBuzz();
    addPop(call.pickup.x, call.pickup.y - 26, "Persa!", "#ff6b5e", 12, 1.6);
    toast("Il taxi rivale ha caricato il cliente a " + call.pickup.name + "!", "bad");
    G.route = null; G.guidePoint = null; G.previewPickup = null;
    for (const o of G.rivals) if (o !== r && (o.state === "wait" || o.state === "drive")) { o.state = "giveup"; o.giveT = 1.2; }
    run.nextCallAt = run.elapsed + 2.0;
    updateHUD();
  }

  function recomputeRoute() {
    const call = G.call, p = G.player;
    let target = null;
    if (call) {
      if (call.phase === "calling" || call.phase === "pickup") target = call.pickup;
      else if (call.phase === "carrying") target = call.dest;
    }
    // Destinazioni fuori dalle corse (serata con gli amici).
    if (!target && G.sideTarget) target = G.sideTarget;
    if (!target) { G.route = null; G.guidePoint = null; return; }
    const hint = G.route && G.route.targetId === target.id ? G.route.nodes : null;
    const a = M.routeTo(p.x, p.y, target.node, hint);
    const poly = a ? a.poly.slice() : [{ x: p.x, y: p.y }, { x: target.x, y: target.y }];
    if (Math.hypot(poly[poly.length - 1].x - target.x, poly[poly.length - 1].y - target.y) > 1) poly.push({ x: target.x, y: target.y });
    G.route = { poly, targetId: target.id, dist: a ? a.dist : 0, nodes: a ? a.nodes : null };
    let gi = 1;
    while (gi < poly.length - 1 && Math.hypot(poly[gi].x - p.x, poly[gi].y - p.y) < 26) gi++;
    G.guidePoint = poly.length > 1 ? poly[gi] : null;
  }

  // ---------------- effetti ----------------
  function addSparks(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(50, 175);
      G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.22, 0.5), maxLife: 0.5, kind: "spark", color: color || "#ffe38a", size: 2, drag: 2.5 });
    }
    while (G.particles.length > 260) G.particles.shift();
  }
  function addSmoke(x, y, vx, vy, color) {
    G.particles.push({ x, y, vx, vy, life: rand(0.4, 0.75), maxLife: 0.75, kind: "puff", color: color || "rgba(225,215,200,0.55)", size: rand(4, 8), drag: 1.8 });
    while (G.particles.length > 260) G.particles.shift();
  }
  function addRing(x, y, color, size, life, grow) {
    G.particles.push({ x, y, vx: 0, vy: 0, life: life || 0.5, maxLife: life || 0.5, kind: "ring", color, size: size || 22, drag: 0, grow: grow || 1 });
  }
  function addPop(x, y, text, color, size, life) {
    G.pops.push({ x, y, text, color: color || "#fff3d6", size: size || 10, t: 0, life: life || 1.2 });
    while (G.pops.length > 24) G.pops.shift();
  }
  function addSkidSeg(x1, y1, x2, y2) {
    G.skids.push({ x1, y1, x2, y2, a: 0.55 });
    if (G.skids.length > 420) G.skids.shift();
  }
  function updateFx(dt) {
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const q = G.particles[i];
      q.life -= dt;
      if (q.life <= 0) { G.particles.splice(i, 1); continue; }
      if (q.drag) { const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy *= k; }
      q.x += q.vx * dt; q.y += q.vy * dt;
    }
    for (let i = G.pops.length - 1; i >= 0; i--) { G.pops[i].t += dt; if (G.pops[i].t >= G.pops[i].life) G.pops.splice(i, 1); }
    for (let i = G.skids.length - 1; i >= 0; i--) { G.skids[i].a -= dt * 0.1; if (G.skids[i].a <= 0.02) G.skids.splice(i, 1); }
  }

  // ---------------- toast / flash ----------------
  // La durata cresce con la lunghezza del testo; ms la forza per i messaggi importanti.
  function toast(text, cls, ms) {
    const box = $("toasts");
    if (!box) return;
    const d = document.createElement("div");
    d.className = "toast " + (cls || "") + (ms ? " imp" : "");
    d.textContent = text;
    box.appendChild(d);
    while (box.children.length > 4) {
      const old = [...box.children].find((c) => !c.classList.contains("imp")) || box.firstChild;
      box.removeChild(old);
    }
    const dur = ms || Math.min(6500, Math.max(2800, 1800 + String(text).length * 46));
    setTimeout(() => {
      d.classList.add("out");
      setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 420);
    }, dur);
  }
  let flashTimer = 0;
  function flash(kind, ms) {
    const f = $("flash"); if (!f) return;
    f.className = kind;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { f.className = ""; }, ms || 60);
  }
  function hideFlash() { const f = $("flash"); if (f) f.className = ""; }

  // ---------------- fisica del taxi ----------------
  function fineZTL(gate) {
    const run = G.run, amount = multa(run.shift.fine);
    if (run.practice) { addPop(G.player.x, G.player.y - 24, "ZTL rossa", "#ff6b5e", 10, 1.2); return; }
    run.fines = Math.round((run.fines + amount) * 100) / 100;
    run.ztlFines++;
    infraction(3);
    audio.fineBuzz(); flash("red", 420);
    G.camera.shake = Math.max(G.camera.shake, 4);
    addPop(G.player.x, G.player.y - 24, "-" + fmtEur(amount) + " ZTL", "#ff6b5e", 12, 1.6);
    toast("Varco ZTL rosso (" + gate.street + "): multa di " + fmtEur(amount), "bad");
  }

  // ---------------- acqua ----------------
  // where = risultato di GameMap.waterAt; power 0..1; quiet = passi in acqua.
  function splash(x, y, where, power, quiet = false, vx = 0, vy = 0) {
    if (!audio.mix?.effect("splash", quiet ? .1 : .3 + .6 * power)) audio._noise?.(quiet ? .14 : .5, quiet ? .04 : .12 + .2 * power, "highpass", 1100);
    if (power > .5) audio.thud(.8);
    hooks.onSplash?.(x, y, where, power, vx, vy);
    const n = Math.round(quiet ? 2 : 6 + 22 * power);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 15 + Math.random() * 65 * power; addSmoke(x, y, Math.cos(a) * v, Math.sin(a) * v, "rgba(214,238,246,0.75)"); }
  }
  // Tuffo nel Ledra o in un laghetto: il taxi affonda, galleggia un momento, poi il soccorso lo riporta sull'ultima strada.
  const PLUNGE_T = 3.6;
  function plunge(where, spd) {
    const p = G.player;
    p.plunge = { t: 0, where, x: p.x, y: p.y, angle: p.angle, spd, bubble: 0 };
    splash(p.x, p.y, where, Math.min(1, .55 + spd / 220), false, p.vx, p.vy);
    G.camera.shake = Math.max(G.camera.shake, 5);
    damageCar(18); if (!G.run?.practice) p.dmg = Math.min(1, (p.dmg || 0) + .1);
    toast(where.lake ? "💦 Splash! Il taxi è finito nel laghetto." : "💦 Splash! Il taxi è finito nel canale.", "bad", 3400);
    if (G.call?.phase === "carrying") addPop(p.x, p.y - 26, "I MIEI PIEDI!", "#bfe9ff", 10, 1.6);
  }
  function updatePlunge(dt) {
    const p = G.player, s = p.plunge, w = s.where; s.t += dt;
    const k = 1 - Math.exp(-dt * 5);
    // Nel canale il taxi si allinea alla corrente, così non attraversa le sponde.
    if (w.angle !== null) {
      let da = Math.atan2(Math.sin(w.angle - p.angle), Math.cos(w.angle - p.angle)); if (Math.abs(da) > Math.PI / 2) da -= Math.sign(da) * Math.PI;
      p.angle += da * k; p.x += (w.x - p.x) * k; p.y += (w.y - p.y) * k;
      if (s.t > .7) { w.x += Math.cos(w.angle) * 3 * dt; w.y += Math.sin(w.angle) * 3 * dt; }
    } else { const v = clamp(s.spd, 44, 80) * Math.exp(-s.t * 2.2); p.x += Math.cos(s.angle) * v * dt; p.y += Math.sin(s.angle) * v * dt; }
    p.sink = (p.sink || 0) + (2.5 - w.level + Math.min(1.1, s.t * .3) + Math.sin(s.t * 3) * .22 - (p.sink || 0)) * (1 - Math.exp(-dt * 8));
    window.GttFisica.ferma(p); p.vx = p.vy = p.vf = p.vs = p.speed = 0; p.steer *= 1 - k; p.slideAmt = 0; p.drifting = p.fxDust = p.fxDrift = p.fxBrake = false; p.skidPrev = null;
    if ((s.bubble -= dt) <= 0) { s.bubble = .55; splash(p.x + Math.cos(p.angle) * 6, p.y + Math.sin(p.angle) * 6, w, .06, true); }
    if (s.t < PLUNGE_T) return;
    let r = p.dry && Math.hypot(p.dry.x - p.x, p.dry.y - p.y) < 500 ? p.dry : null;
    if (!r) { const n = M.nearestRoad(p.x, p.y); r = n ? { x: n.x, y: n.y, angle: n.angle } : { x: p.x, y: p.y, angle: p.angle }; }
    p.x = r.x; p.y = r.y; p.angle = r.angle; p.sink = 0; p.plunge = null; p.inWater = null; G.routeT = 0;
    toast(G.run?.practice ? "Ripescato! Il taxi è di nuovo in strada." : "Ripescato! Il taxi è in strada, ma ha preso acqua: passa da un benzinaio.", "info", 4200);
  }
  // L'auto realistica accelera e gira più piano: un quarto di tempo in più per turni, scadenze e mance.
  const calma = () => guida === 2 ? 1.25 : 1;
  // Guida realistica: prepara comandi, mezzo, fondo e pendenza per js/fisica.js.
  const suolo = [0, 0, 0, 0];
  function realistic(p, vf, vs, dt, { perf, up, dm, maxSpeed, feel, offroad, nr, roadW, thr, brk, hb }) {
    const F = window.GttFisica, half = window.GttMobility.own(G)[0], big = half > 16, k = half / 10.4;
    const c = Math.cos(p.angle), s = Math.sin(p.angle), T = window.Terrain, gr = T ? T.slopeOf(p) : null;
    // Cordolo: la ruota che esce dalla carreggiata sale di dieci centimetri e la sospensione lo sente.
    const edge = nr && !p.onBridge && Math.abs(nr.dist - roadW / 2) < 6, nx = nr ? -Math.sin(nr.angle) : 0, ny = nr ? Math.cos(nr.angle) : 0;
    for (let i = 0; i < 4; i++) {
      const a = i < 2 ? 4 * k : -4 * k, b = i % 2 ? 2.7 : -2.7, x = p.x + c * a - s * b, y = p.y + s * a + c * b;
      suolo[i] = edge ? Math.abs((x - nr.x) * nx + (y - nr.y) * ny) > roadW / 2 ? .1 : 0 : offroad ? .03 * Math.sin(x * .55 + i) * Math.cos(y * .48) : 0;
    }
    const tipsy = Math.min(1, G.tipsy || 0), rear = !!(brk && input.reverse && !thr);
    return F.guida(p, vf, vs, {
      gas: thr || rear ? 1 : 0, freno: brk && !rear ? 1 : 0, retro: rear || (vf < -3 && !thr), mano: hb ? 1 : 0,
      volante: (input.left ? -1 : 0) + (input.right ? 1 : 0), volanteMeteo: feel.turn, frenata: feel.brake,
      aderenza: feel.lateral * (offroad ? .68 : 1) * (1 - .3 * tipsy), fango: offroad, aiuto: assist, suolo,
      gx: gr ? -(gr.x * c + gr.y * s) * 14 : 0, gy: gr ? (gr.x * s - gr.y * c) * 5 : 0,
      mezzo: perf.assetto && !big ? { assetto: perf.assetto, massa: perf.assetto.massa / 1500, passo: 1, alto: perf.assetto.alto / .55, motore: feel.accel * (1 - .25 * dm),
        freno: perf.brake, sterzo: .7 + .3 * perf.turn, tenuta: perf.grip, massima: maxSpeed / F.U * 1.08 }
      : { massa: big ? 5 : perf.hurt < .8 ? 1.35 : 1, passo: big ? k * .95 : 1, alto: big ? 1.7 : perf.hurt < .8 ? 1.3 : 1,
        motore: perf.acc * feel.accel * (1 + .10 * (up.turbo || 0)) * (1 - .25 * dm) * (big ? 3.4 : perf.hurt < .8 ? 1.3 : 1),
        freno: perf.brake * (1 + .15 * (up.freni || 0)), sterzo: big ? 1.15 : .7 + .3 * perf.turn,
        tenuta: perf.grip * (1 + .10 * (up.gomme || 0)), massima: maxSpeed / F.U * 1.08 },
    }, dt);
  }
  function updatePlayer(dt) {
    if (G.player.plunge) { updatePlunge(dt); return; }
    const p = G.player, run = G.run, perf = window.GttMobility.perf(G), up = run?.free?.ride ? {} : save.upgrades; // le officine migliorano solo il taxi
    if (input.spaceDown && !input.handbrake && performance.now() - input.spaceAt > 280) input.handbrake = true;
    const dm = p.dmg || 0; // danni: più il taxi è ammaccato, meno corre e più tira da una parte
    p.crashCd = Math.max(0, (p.crashCd || 0) - dt);
    const cycling=G.run?.free?.ride==="bike",heavy=window.GttMobility.heavy(G); // autobus e camion rubati
    const maxSpeed = cycling?42:PHYS.maxSpeed * perf.max * (1 + 0.08 * (up.turbo || 0)) * (1 - 0.3 * dm);
    const accel = cycling?24:PHYS.accel * perf.acc * (1 + 0.10 * (up.turbo || 0)) * (1 - 0.25 * dm);
    const gripMul = (1 + 0.18 * (up.gomme || 0)) * perf.grip, turnMul = (1 + 0.07 * (up.gomme || 0)) * perf.turn;
    const fx = Math.cos(p.angle), fy = Math.sin(p.angle);
    let vf = p.vx * fx + p.vy * fy;
    let vs = -p.vx * fy + p.vy * fx;
    const thr = input.up, brk = input.down, hb = input.handbrake;
    const vera = guida === 2 && !cycling; // guida realistica: js/fisica.js
    if (!vera) p.fis = null;
    const feel=G.roadState;
    if(arcadePlus)window.GttArcade.handling(G,dt,thr,brk&&!input.reverse,vf);
    if(hb&&!p.brakeSound&&!audio.mix?.effect("skid",.21))audio.mix?.sample("brake",.19);
    p.brakeSound=hb;
    const nr = M.nearestRoad(p.x, p.y);
    const roadW = nr ? nr.w : 20;
    const offroad = !nr || nr.dist > roadW * 0.5 + 5;
    p.streetName = nr && nr.name ? nr.name : (offroad ? "Fuori strada" : "");
    // Un po' di assistenza in curva evita di entrare negli incroci a piena velocità.
    // Derapata "facile": una sterzata decisa a velocità sostenuta (o un colpetto di freno in curva) fa scivolare il taxi in modo controllabile.
    const softDrift = vera ? (p.fis?.slitta || 0) > .06 && Math.abs(vs) > 6 : !hb && !offroad && vf > 85 && G.tipsy <= 0.02 && (Math.abs(p.steer) > 0.82 || (brk && Math.abs(p.steer) > 0.45 && vf > 75));
    p.slideAmt = (p.slideAmt || 0) + ((softDrift ? 1 : 0) - (p.slideAmt || 0)) * (1 - Math.exp(-dt * (softDrift ? 9 : 5)));
    const maxS = maxSpeed * (offroad ? PHYS.offMax : 1) * (hb ? 1 : 1 - (0.25 - 0.13 * p.slideAmt) * Math.abs(p.steer));
    if (vera) [vf, vs] = realistic(p, vf, vs, dt, { perf, up, dm, maxSpeed, feel, offroad, nr, roadW, thr, brk, hb });
    else if (thr) vf += accel * (offroad ? PHYS.offAccel : 1) * feel.accel * dt;
    if (vera) p.brakeP = p.fis.freno;
    else if (brk) {
      if (input.reverse && !thr) vf -= PHYS.reverseAccel * dt;
      else {
        // Frenata progressiva: la pressione sul pedale sale in un attimo, la forza è costante
        // e a velocità alta si somma la resistenza dell'aria. Più vai veloce, più spazio serve.
        p.brakeP = Math.min(1, (p.brakeP || 0) + dt / PHYS.brakeRamp);
        const dec = (PHYS.brake * perf.brake * (1 + 0.15 * (up.freni || 0)) * p.brakeP * feel.brake + vf * vf * PHYS.aeroBrake) * dt;
        if (vf > 0) vf = Math.max(0, vf - dec); else vf = Math.min(0, vf + dec);
      }
    } else p.brakeP = Math.max(0, (p.brakeP || 0) - dt * 6);
    // Salite e discese (colle del Castello): la gravità frena in salita e spinge in discesa.
    // Da fermo, senza gas né freno, il taxi resta dov'è (freno di stazionamento).
    if (window.Terrain) Terrain.track(p, dt);
    if (!vera && window.Terrain && (thr || brk || Math.abs(vf) > 14)) { const gr = Terrain.slopeOf(p); vf -= (gr.x * fx + gr.y * fy) * PHYS.slope * dt; }
    if (!vera && !thr && !brk) vf *= Math.exp(-(offroad ? PHYS.dragOff : PHYS.dragOn) * dt);
    if (hb && !vera) vf *= Math.exp(-1.5 * dt);
    if (vera) { if (vf > maxSpeed) vf = Math.max(maxSpeed, vf - 60 * dt); }
    else if (vf > maxS) vf = Math.max(maxS, vf - 1000 * dt);
    vf=Math.max(vf,cycling?-6:-PHYS.maxReverse);
    // Sull'erba si va al massimo sui 45 km/h, sulla ghiaia di Via dei Prati sui 65. In centro fuori strada c'è il lastricato.
    const ghiaia = !offroad && !!nr && nr.name === "Via dei Prati", erba = offroad && !M.pointInZTL(p.x, p.y);
    if ((ghiaia || erba) && !cycling) {
      const tetto = erba ? 42 : 60;
      if (Math.abs(vf) > tetto) vf = Math.sign(vf) * Math.max(tetto, Math.abs(vf) - 240 * dt);
      if (Math.abs(vf) > 14) G.camera.shake = Math.max(G.camera.shake, erba ? 1.8 : .8);
    }
    // Assistenza alle fermate: rallenta dolcemente soltanto rilasciando l'acceleratore.
    const call = G.call;
    const stop = call && (call.phase === "pickup" ? call.pickup : call.phase === "carrying" ? call.dest : null);
    if (stop && !thr && !input.reverse && Math.hypot(stop.x - p.x, stop.y - p.y) < 120) {
      vf *= Math.exp(-4.5 * dt);
      vs *= Math.exp(-4.5 * dt);
    }
    // sterzo
    const angle0 = p.angle; // con la guida realistica la fisica ha già girato il muso
    const steerTarget = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    // Un tocco corregge poco, tenendo premuto lo sterzo arriva in fondo; il rilascio è rapido.
    if (!vera) p.steer += (steerTarget - p.steer) * (1 - Math.exp(-dt * (!steerTarget ? 16 : steerTarget * p.steer < 0 ? 10 : 4.2)));

    const sf = clamp(Math.abs(vf) / 55, 0, 1) * (1 - PHYS.turnFall * clamp(Math.abs(vf) / maxSpeed, 0, 1));
    const dir = vf >= 0 ? 1 : -1;
    // Sterzo progressivo (piccoli aggiustamenti precisi sul dritto) e meno nervoso a velocità alta.
    const steerEff = Math.sign(p.steer) * Math.pow(Math.abs(p.steer), 1.25) * (1 - 0.22 * clamp((Math.abs(vf) - 55) / 80, 0, 1));
    if (!vera && Math.abs(vf) > 4) p.angle += steerEff * PHYS.turnRate * turnMul * (hb ? 1.3 : 1 + 0.14 * p.slideAmt) * sf * dir * feel.turn * dt;
    if (dm > 0.15 && Math.abs(vf) > 30) p.angle += (p.pull || 0) * (dm - 0.1) * 0.35 * clamp(vf / 90, -1, 1) * dt;
    // Dopo un bicchiere al bar il taxi ondeggia e perde aderenza: guidare
    // "brilli" non conviene, meglio fare due passi e smaltire.
    if (G.tipsy > 0.02) {
      const tipsy = Math.min(1, G.tipsy);
      p.angle += Math.sin(G.animT * 1.9) * 0.55 * tipsy * dt;
      const fx0 = 1 - 0.28 * tipsy;
      p.vx *= 1 - (1 - fx0) * dt * 2; p.vy *= 1 - (1 - fx0) * dt * 2;
    }
    // Aiuto alla guida: senza sterzare, il muso si riallinea dolcemente alla strada.
    if (assist && !steerTarget && !hb && vf > 18 && G.tipsy <= 0.02 && nr && nr.dist < nr.w * 0.5) {
      let off = Math.atan2(Math.sin(nr.angle - p.angle), Math.cos(nr.angle - p.angle));
      if (Math.abs(off) > Math.PI / 2) off -= Math.sign(off) * Math.PI;
      if (Math.abs(off) < 0.4) p.angle += off * Math.min(1, dt * 2.2);
    }
    // Recupero dal testacoda: se il muso si gira troppo rispetto alla direzione di marcia, si raddrizza dolcemente.
    if (assist && !vera && !hb && vf > 25) {
      const beta = Math.atan2(vs, vf), ab = Math.abs(beta);
      if (ab > 0.7) p.angle += beta * (1 - Math.exp(-dt * (2 + 4 * clamp((ab - 0.7) / 0.7, 0, 1)))) * 0.9;
    }
    // Inerzia laterale: quando il muso ruota e le gomme perdono aderenza, la traiettoria non lo segue subito (è questo che produce la scivolata).
    if (!vera && vf > 30) {
      const kSlip = hb ? 0.55 : p.slideAmt + (1-p.slideAmt)*feel.inertia;
      if (kSlip > 0.02) { const dTh = Math.atan2(Math.sin(p.angle - angle0), Math.cos(p.angle - angle0)); vs -= vf * Math.sin(dTh) * kSlip; }
    }
    // aderenza laterale
    let grip = hb ? PHYS.gripHand : (offroad ? PHYS.gripOff : PHYS.grip);
    if (!hb) grip *= 1 - 0.82 * p.slideAmt;
    grip *= gripMul*(hb ? 1 : feel.lateral);
    if (G.tipsy > 0.02) grip *= 1 - 0.3 * Math.min(1, G.tipsy);
    if (!vera) vs *= Math.exp(-grip * dt);
    else { const da = p.angle - angle0, c = Math.cos(da), s = Math.sin(da); [vf, vs] = [vf * c + vs * s, vs * c - vf * s]; } // gli aiuti girano il muso, non la traiettoria
    const nfx = Math.cos(p.angle), nfy = Math.sin(p.angle);
    p.vx = nfx * vf - nfy * vs;
    p.vy = nfy * vf + nfx * vs;
    const prevX = p.x, prevY = p.y;
    p.x += p.vx * dt; p.y += p.vy * dt;
    // Sul ponte i parapetti trattengono il taxi dentro la carreggiata.
    // (solo dove la carreggiata è davvero in quota: ai piedi della rampa si può girare nelle strade laterali)
    if (p.onBridge && p.deck && (p.lift || 0) > 3) {
      const dk = Terrain.deckAt(p.x, p.y, p.deck.id), lim = p.deck.w / 2 - 3.5;
      if (dk && dk.h > 3 && dk.d > lim) {
        const ox = (p.x - dk.cx) / dk.d, oy = (p.y - dk.cy) / dk.d;
        p.x = dk.cx + ox * lim; p.y = dk.cy + oy * lim;
        const vo = p.vx * ox + p.vy * oy;
        if (vo > 0) { p.vx -= vo * ox * 1.2; p.vy -= vo * oy * 1.2; }
      }
    }
    // edifici e bordi del mondo
    // priorità alla carreggiata: dentro la sede stradale il muro non blocca (le strade del centro sono strette),
    // gli edifici respingono solo quando il taxi esce dal corridoio della strada
    // Sul ponte (in quota) edifici e ostacoli a terra non c'entrano.
    const aloft = (p.lift || 0) > 6;
    // La carrozzeria è lunga: due cerchi (muso e coda) invece di uno, così gli spigoli non entrano nei muri.
    const bodyOffs = cycling?[1.6,-1.6]:heavy?window.GttMobility.spine(G):[4.7, -4.7],bodyRadius=cycling?1.35:heavy?4.2:3.5;
    const bump = (hit,off) => {
      p.x += hit.nx * hit.push; p.y += hit.ny * hit.push;
      const vn = p.vx * hit.nx + p.vy * hit.ny;
      if (vn < 0) {
        const impact = -vn, kn = hit.k == null ? 1 : hit.k;
        if (impact > 75 && (G.dmgCd || 0) <= 0) {
          G.dmgCd = 0.4; damageCar(impact / 13); if (hit.k == null) { countHit(); segnala(false); }
          if(off!==undefined)taxiImpact(p.x+nfx*off-hit.nx*bodyRadius,p.y+nfy*off-hit.ny*bodyRadius,impact);
        }
        p.vx -= vn * hit.nx * kn; p.vy -= vn * hit.ny * kn;
        if (vera && off) window.GttFisica.colpo(p, off * (nfx * hit.ny - nfy * hit.nx), impact); // urto di spigolo: l'auto ruota
        if (impact > 75 && G.wallCd <= 0 && hit.k == null) {
          G.wallCd = 0.3;
          audio.thud(Math.min(1, 0.5 + impact / 260)); G.camera.shake = Math.max(G.camera.shake, Math.min(6, impact / 42));
          addSparks(p.x - hit.nx * 6, p.y - hit.ny * 6, 5, "#ffd27a");
        }
      }
    };
    if (!aloft && (offroad || nr.dist > Math.min(roadW * 0.5, 10))) {
      for (const off of bodyOffs) {
        const hit = M.collideBuildings(p.x + nfx * off, p.y + nfy * off, bodyRadius);
        if (hit) bump(hit,off);
      }
    }
    // Piazze pedonali rialzate: il taxi si ferma al gradino.
    if (!aloft) for (const off of bodyOffs) { const z = M.collideZones(p.x + nfx * off, p.y + nfy * off, bodyRadius); if (z) bump(z); }
    // Volumi extra della vista 3D (locali, auto parcheggiate, folla, passaggi a livello).
    if (hooks.collideExtra && !aloft) {
      for (const off of bodyOffs) {
        const extra = hooks.collideExtra(p.x + nfx * off, p.y + nfy * off, bodyRadius);
        if (extra) bump(extra);
      }
    }
    // valori derivati + tracce di derapata
    const spd = Math.hypot(p.vx, p.vy);
    // Acqua: nel Ledra e nei laghetti si affonda, nelle rogge basse si alzano spruzzi e si rallenta.
    if (!offroad) p.dry = { x: nr.x, y: nr.y, angle: Math.cos(nr.angle - p.angle) >= 0 ? nr.angle : nr.angle + Math.PI };
    const wet = aloft || p.onBridge ? null : M.waterAt(p.x, p.y);
    if (wet && wet.deep) { plunge(wet, spd); return; }
    if (wet) {
      const drag = Math.exp(-1.5 * dt); p.vx *= drag; p.vy *= drag;
      p.sprayT = (p.sprayT || 0) - dt;
      if (!p.inWater || p.sprayT <= 0 && spd > 12) { p.sprayT = .16; splash(p.x, p.y, wet, Math.min(.5, .1 + spd / 260), !!p.inWater, p.vx, p.vy); }
    }
    p.inWater = wet; p.sink = (p.sink || 0) + ((wet ? .7 - wet.level : 0) - (p.sink || 0)) * (1 - Math.exp(-dt * 10));
    p.speed = spd; p.vf = vf; p.vs = vs;
    p.ctlDrift = p.slideAmt > 0.5 && spd > 60 && Math.abs(vs) > 9;
    if (p.ctlDrift) p.driftT = (p.driftT || 0) + dt;
    else if (p.driftT) {
      // Uscita di curva scattante: più la derapata è stata lunga e pulita, più spinta e più stile.
      if (p.driftT > 0.45 && !p.crashCd && G.state === "playing") {
        const boost = vera ? 0 : Math.min(16, 5 + p.driftT * 5);
        vf = Math.min(vf + boost, maxSpeed * 1.06);
        p.vx = Math.cos(p.angle) * vf - Math.sin(p.angle) * vs; p.vy = Math.sin(p.angle) * vf + Math.cos(p.angle) * vs;
        p.boostT = vera ? 0 : 0.6; audio.pickupBlip?.();
        addPop(p.x, p.y - 22, "DERAPATA!", "#ffd447", 11, 1.0);
        if (call && call.phase === "carrying") call.driftStyle = (call.driftStyle || 0) + Math.min(1.5, p.driftT);
      }
      p.driftT = 0;
    }
    p.boostT = Math.max(0, (p.boostT || 0) - dt);
    const drifting = (hb && spd > 75) || Math.abs(vs) > 90 || (p.ctlDrift && Math.abs(vs) > 14);
    p.fxDrift = drifting && spd > 50; p.fxBrake = brk && vf > 60 && (p.brakeP || 0) > 0.8; p.fxDust = (offroad && spd > 28) || (spd > 22 && p.streetName === "Via dei Prati");
    const marking = drifting || (vera && (p.fis.ruota > .25 || p.fis.slitta > .12)) || (brk && vf > 55 && (p.brakeP || 0) > 0.9) || (Math.abs(p.steer) > 0.93 && spd > 98);
    if (marking && spd > 40) {
      const nrl = { x: p.x - nfx * 6 - nfy * 4, y: p.y - nfy * 6 + nfx * 4 };
      const nrr = { x: p.x - nfx * 6 + nfy * 4, y: p.y - nfy * 6 - nfx * 4 };
      if (p.skidPrev && Math.hypot(nrl.x - p.skidPrev.lx, nrl.y - p.skidPrev.ly) < 40) {
        addSkidSeg(p.skidPrev.lx, p.skidPrev.ly, nrl.x, nrl.y);
        addSkidSeg(p.skidPrev.rx, p.skidPrev.ry, nrr.x, nrr.y);
      }
      p.skidPrev = { lx: nrl.x, ly: nrl.y, rx: nrr.x, ry: nrr.y };
    } else p.skidPrev = null;
    p.drifting = drifting;
    // fumo
    if ((hb && spd > 70) || (thr && spd < 110 && spd > 5)) {
      G.smokeT -= dt;
      if (G.smokeT <= 0) {
        G.smokeT = 0.06;
        addSmoke(p.x - nfx * 10, p.y - nfy * 10, -nfx * 20 + rand(-12, 12), -nfy * 20 + rand(-12, 12), hb ? "rgba(235,228,215,0.6)" : "rgba(200,190,175,0.35)");
      }
    }
    // ZTL: attraversamento del confine
    const inside = M.pointInZTL(p.x, p.y);
    if (inside !== p.inZtl && run && G.state === "playing") {
      const mx = (p.x + prevX) / 2, my = (p.y + prevY) / 2;
      let best = null, bd = Infinity;
      for (const g of G.gates) { const d = Math.hypot(g.x - mx, g.y - my); if (d < bd) { bd = d; best = g; } }
      if (best && bd <= best.hw * 0.5 + 18) {
        if (best.red) fineZTL(best);
        else { audio.gateGreen(); addPop(mx, my - 14, "ZTL verde", "#7dff8a", 9, 1.1); }
      } else if (run.elapsed - G.lastGateMsgAt > 4) {
        G.lastGateMsgAt = run.elapsed;
        toast(inside ? "Scorciatoia! Sei entrato in ZTL lontano dai varchi." : "Scorciatoia! Sei uscito dalla ZTL senza varco.", "good");
      }
    }
    p.inZtl = inside;
  }

  let assist = true;
  try { assist = localStorage.getItem("taxiUdineAssist") !== "0"; } catch (e) { /* salvataggio non disponibile */ }
  const assistButton = document.createElement("button");
  assistButton.type = "button"; assistButton.id = "opt-assist"; assistButton.className = "btn";
  const assistLabel = () => { assistButton.textContent = "AIUTO STERZO: " + (assist ? "SÌ" : "NO"); };
  assistButton.onclick = () => {
    assist = !assist; assistLabel();
    try { localStorage.setItem("taxiUdineAssist", assist ? "1" : "0"); } catch (e) { /* salvataggio non disponibile */ }
  };
  assistLabel();
  document.querySelector("#screen-pause .menu-buttons")?.append(assistButton);
  // Stile di guida: 2 realistica (js/fisica.js, come nella versione Unreal), 1 arcade+, 0 arcade classica.
  let guida=2;
  try{guida=Number(localStorage.getItem("gttGuida")??2);}catch{}
  if(![0,1,2].includes(guida))guida=2;
  let arcadePlus=guida>0;
  const modeButton=document.createElement("button");
  modeButton.id="arcade-mode";modeButton.type="button";modeButton.className="btn";
  function labelMode(){
    modeButton.textContent="GUIDA: "+["ARCADE CLASSICA","ARCADE+","REALISTICA"][guida];
    modeButton.title="Realistica: motore, marce, gomme e sospensioni vere. Arcade+ e classica: auto più scattante, che gira quasi sul posto.";
  }
  modeButton.onclick=()=>{
    guida=(guida+2)%3;arcadePlus=guida>0;
    G.roadState=window.GttArcade.reset();
    labelMode();
    try{localStorage.setItem("gttGuida",guida);}catch{}
  };
  labelMode();assistButton.after(modeButton);
  const lightsButton=document.createElement("button");
  lightsButton.type="button";lightsButton.id="opt-lights";lightsButton.className="btn";
  const lightsLabel=()=>{lightsButton.textContent="SEMAFORI: "+(window.Semafori.on?"SÌ":"LAMPEGGIANTI");};
  lightsButton.title="Con i semafori attivi il traffico si ferma al rosso e tu rischi la multa. Solo in 3D.";
  lightsButton.onclick=()=>{window.Semafori.on=!window.Semafori.on;lightsLabel();};
  lightsLabel();modeButton.after(lightsButton);
  function honk() {
    window.dispatchEvent(new Event("taxi-horn"));
    audio.horn();
    const p = G.player;
    G.camera.shake = Math.max(G.camera.shake, 0.9);
    addPop(p.x, p.y - 20, "BEEP!", "#ffe38a", 9, 0.7);
    for (const c of G.traffic) if (Math.hypot(c.x - p.x, c.y - p.y) < 330) c.yield = Math.max(c.yield, 1.7);
    const call = G.call;
    if (call && (call.phase === "pickup" || call.phase === "calling") && Math.hypot(call.pickup.x - p.x, call.pickup.y - p.y) < 440) {
      addRing(call.pickup.x, call.pickup.y, "#ffd447", 30, 0.6, 2.4);
      addPop(call.pickup.x, call.pickup.y - 44, "Ti ho sentito!", "#ffd447", 9, 1.0);
    }
    for (const r of G.rivals) if (!r.hidden && r.state === "drive" && Math.hypot(r.x - p.x, r.y - p.y) < 380) r.stun = Math.max(r.stun || 0, 0.25);
  }

  // Centro della simulazione: il taxi, oppure il giocatore a piedi o sull'autobus.
  const eye = () => G.onFoot && G.walker ? G.walker : G.player;
  // Passare con il rosso: la prima volta è un avviso, poi una volta su due c'è la telecamera.
  function checkRed(x0, y0) {
    const p = G.player, run = G.run;
    if (run.practice || p.speed < 14 || run.redCd > run.elapsed || !window.Semafori.ran(x0, y0, p)) return;
    run.redCd = run.elapsed + 6; run.reds = (run.reds || 0) + 1;
    if (run.reds === 1) { toast("Sei passato con il rosso: per stavolta nessuno ti ha visto.", "info"); return; }
    if (Math.random() < .5) { toast("Rosso! Ti è andata bene: niente telecamera.", "info"); return; }
    addFine(multa(8)); infraction(5); audio.fineBuzz(); flash("red", 300);
    addPop(p.x, p.y - 24, "-" + fmtEur(multa(8)) + " rosso", "#ff6b5e", 12, 1.6);
    toast("Semaforo rosso con telecamera: multa di " + fmtEur(multa(8)) + ".", "bad");
  }
  // ---------------- traffico ambientale ----------------
  // Notte: strade quasi vuote, gente solo in centro (dentro la ZTL), dove c'è un evento e nei locali (js/crowd3d.js).
  // Stesse regole in Unreal: ATrafficoUdine::OreQuiete, Traffico.cpp. Si cambiano insieme.
  const NOTTE = { auto: .7, bici: 3, centro: 18, tardi: 6, sparsi: 3 };
  const nightHour = () => window.taxi3d?.hour ?? (G.nightTint ? 22.5 : 11);
  // 0 di giorno, 1 a notte fatta; sfuma tra le 19 e le 20:15 e tra le 5:30 e le 7.
  function quiet() { const h = nightHour(); return h >= 7 && h < 19 ? 0 : h >= 19 && h < 20.25 ? (h - 19) / 1.25 : h >= 5.5 && h < 7 ? (7 - h) / 1.5 : 1; }
  const lively = (x, y) => M.pointInZTL(x, y) || cityBusy(x, y);
  function trafficNow() {
    const me = eye(), busy = cityBusy(me.x, me.y);
    return Math.max(2, Math.round((G.run.shift.traffic + (busy ? 5 : 0)) * (1 - NOTTE.auto * quiet() * (busy ? .5 : 1))));
  }
  function spawnOneTraffic(force) {
    const run = G.run, p = eye(), s = run.shift;
    for (let tries = 0; tries < 26; tries++) {
      const r = drivable[(Math.random() * drivable.length) | 0];
      if (!r || r._total < 150) continue;
      const dir = r.oneway ? 1 : (Math.random() < 0.5 ? 1 : -1);
      const sPos = rand(10, r._total - 10);
      const base = pointAtRoad(r, sPos, dir, 0);
      const d = Math.hypot(base.x - p.x, base.y - p.y);
      const near = force ? 650 : 1150;
      if (d < near || d > 2100) continue;
      // Non farle comparire davanti al muso del taxi: dentro il campo visivo, entro 1600 px, restano fuori.
      if (d < 1600 && p.speed > 25) {
        const da = Math.abs(((Math.atan2(base.y - p.y, base.x - p.x) - p.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (da < 1.15) continue;
      }
      let tooClose = false;
      for (const c of G.traffic) if (Math.hypot(c.x - base.x, c.y - base.y) < 55) { tooClose = true; break; }
      if (tooClose) continue;
      const lane = r.w * 0.24;
      G.traffic.push({
        road: r, s: sPos, dir, lane, lat: lane, x: base.x, y: base.y, angle: base.angle,
        baseSpeed: rand(36, 64) * (1 - (s.traffic - 9) * 0.006), speed: 0, color: (Math.random() * 9) | 0,
        yield: 0, scale: 1, dead: false,
      });
      return true;
    }
    return false;
  }
  function spawnTraffic(target) {
    if(window.GttArcade.cityEnabled()&&G.traffic.length<target&&!G.traffic.some(c=>c.routeBus)){
      const bus=window.GttMobility.serviceOrigin(G,pointAtRoad);
      if(bus)G.traffic.push(bus);
    }
    if(window.GttArcade.cityEnabled()&&G.traffic.length+2<=target)
      window.GttMobility.localTraffic(G,pointAtRoad);
    let guard = 0;
    while (G.traffic.length < target && guard++ < 30) { if (!spawnOneTraffic(false)) break; }
  }

  // Sul cavalcavia non ci si scontra con chi passa sotto, anche dove l'impalcato è basso.
  const sameLevel = (o, p) => Math.abs((o.lift || 0) - (p.lift || 0)) < 7 && !((p.lift || 0) > 1.2 && !((o.lift || 0) > 0)) && !((o.lift || 0) > 1.2 && !((p.lift || 0) > 0));
  function updateTraffic(dt) {
    const p = G.player, run = G.run, me = eye();
    window.Semafori.tick(dt);
    const city=window.GttArcade.cityEnabled();
    if(city)window.GttMobility.rescue(G,dt,pointAtRoad);
    else G.rescue=null;
    G.trafficSpawnT -= dt;
    if (G.trafficSpawnT <= 0) {
      G.trafficSpawnT = 0.6;
      const wanted = trafficNow();
      spawnTraffic(wanted);
      // Si fa notte: le auto di troppo spariscono quando sono lontane.
      if (quiet() > 0) for (let i = G.traffic.length - 1; i >= 0 && G.traffic.length > wanted; i--) {
        const c = G.traffic[i];
        if (!c.line && !c.routeBus && !c.abandoned && Math.hypot(c.x - me.x, c.y - me.y) > 1300) G.traffic.splice(i, 1);
      }
    }
    if(arcadePlus)G.traffic.forEach((car,i)=>{car.order=i;});
    for (let i = G.traffic.length - 1; i >= 0; i--) {
      const c = G.traffic[i];
      if (c.line) { c.line.step(c, dt); if (c.dead) G.traffic.splice(i, 1); continue; } // autobus con il giocatore a bordo
      if (c.yield > 0) c.yield -= dt;
      if (!c.parked && !c.abandoned && window.GttMobility.backing(G, c, dt, pointAtRoad)) continue;
      const before = { ...c };
      const yf = c.yield > 0;
      const markedLane=city&&window.GttMobility.bays.has(c.road)&&!c.routeBus&&!c.cityService;
      const targetLat = c.dodge?c.dodge.lat:markedLane?4:yf&&!(city&&(c.routeBus||c.cityService)) ? c.lane * 2.15 : window.GttMobility.meeting(G,c)?4.7:c.lane;
      if(!city&&c.localCar){
        c.localCar=c.parked=c.returning=c.leaving=false;c.bay=c.passing=null;c.signal=0;
        c.lane=c.road.w*.24;
      }
      if(!c.localCar){
        const step=(targetLat-c.lat)*Math.min(1,dt*4.5),most=c.dodge||c.swing>0?Math.max(c.dodge?5:0,(c.speed||0)*.6)*dt:Infinity; // aggirando un ostacolo si sposta solo avanzando
        c.lat+=clamp(step,-most,most);c.swing=c.dodge?1.5:Math.max(0,(c.swing||0)-dt);
      }
      if(markedLane)window.GttMobility.plan(G,c);
      const oldLat=c.lat;
      const bus=city&&window.taxi3d.trafficType(c)==="bus";
      if(bus&&c.cityService!==city){
        c.cityService=city;c.stopIn=null;c.platform=null;c.departure=0;
      }
      if(bus&&!city){
        c.stopIn=(c.stopIn??(5+i%9))-dt;
        if(c.stopIn< -4)c.stopIn=18;
      }
      const stop=bus&&!city?clamp(c.stopIn< -3.4?(-3.4-c.stopIn)/.6:c.stopIn,0,1):1;
      const cruise = stop*c.baseSpeed * (yf ? 0.5 : 1) * (cityBusy(c.x, c.y) ? 0.62 : 1) * (window.RailState && window.RailState.blocked(c.x, c.y, c.angle) ? 0 : 1);
      let sp=arcadePlus?window.GttArcade.trafficSpeed(G,c,cruise,dt):cruise;
      if(city){
        sp=window.GttMobility.limit(G,c,sp);
        if(bus)sp=window.GttMobility.busSpeed(c,dt,sp);
        else if(c.localCar)sp=window.GttMobility.maneuver(G,c,dt,sp,pointAtRoad);
      }
      const fire=G.run?.free;
      if(fire?.stage>=4&&fire.fireAge>=4&&fire.fireAge<48){
        const dx=c.x-11085,dy=c.y-5880,d=Math.hypot(dx,dy);
        if(d<120&&!c.parked){
          const away=dx*Math.cos(c.angle)+dy*Math.sin(c.angle);
          if(away<0){
            sp=Math.min(sp,Math.max(0,(d-39)*.8));
            if(d<48&&!c.road.oneway&&!c.routeBus&&!c.localCar){c.dir*=-1;c.lat=-c.lat;}
          }
        }
      }
      if(G.police?.block&&Math.hypot(G.police.block.x-c.x,G.police.block.y-c.y)<21)sp=0;
      if(c.halt>0){c.halt-=dt;sp=0;} // fermata dal giocatore a piedi
      if(c.abandoned)sp=0;            // rubata e poi lasciata: resta dov'è
      c.atRed=false;
      if(!c.parked&&!/ambulance|fire/.test(window.taxi3d?.trafficType?.(c)||""))sp=window.Semafori.limit(c,window.GttMobility.size(c)[0],sp);
      if(!c.event&&!c.abandoned)sp=window.GttMobility.bend(c,sp);
      sp=window.GttMobility.barrier(G,c,dt,sp);
      sp=window.GttMobility.walker(G,c,dt,sp);
      if(c.waitsFoot&&!(c.halt>0)&&!c.parked){ // strada sbarrata dal giocatore: dopo un po' suonano
        c.hornT=(c.hornT??2.5)-dt;
        if(c.hornT<=0){c.hornT=rand(4,7);audio.mix?.effect("horn",.2,c,"world")||audio.horn();}
      }else c.hornT=undefined;
      if(c.blast>0){c.blast-=dt;sp=0;} // colpita da un'esplosione: ferma e fumante
      c.s += c.dir * sp * dt;
      if(city&&c.s>c.road._total&&c.road.oneway)window.GttMobility.continueRoad(c,M.roads);
      if((c.s>c.road._total||c.s<0)&&!c.event)window.GttMobility.turnInto(c);
      if (c.s > c.road._total) { if (c.road.oneway) c.dead = true; else { c.s = c.road._total; c.dir = -1; } }
      else if (c.s < 0) { if (c.road.oneway) c.dead = true; else { c.s = 0; c.dir = 1; } }
      if (c.dead) { G.traffic.splice(i, 1); continue; }
      const pos = c.abandoned ? { x: c.x, y: c.y, angle: c.angle } : window.GttMobility.smooth(c, pointAtRoad(c.road, c.s, c.dir, c.lat), dt);
      c.x = pos.x; c.y = pos.y; c.angle = pos.angle; c.speed = sp;
      if(c.swing>0&&sp>0)c.angle+=clamp(Math.atan2(c.lat-oldLat,sp*dt),-.4,.4);
      if(c.localCar){
        c.roadAngle=pos.angle;
        if(sp>0)c.angle+=clamp(Math.atan2(c.lat-oldLat,sp*dt),-.32,.32);
      }
      if(window.GttMobility.settle(G,c,before,dt))continue;
      c.lift = Terrain.roadLift(c.road, c.x, c.y);
      const dx = c.x - p.x, dy = c.y - p.y;
      const distP = Math.hypot(dx, dy);
      if (Math.hypot(c.x - me.x, c.y - me.y) > 2700) { G.traffic.splice(i, 1); continue; }
      // Un taxi parallelo può sfilare accanto a un'auto in sosta.
      const clearSide=city&&c.localCar&&distP<12&&Math.abs(Math.sin(c.angle-p.angle))<.2&&
        Math.abs(dy*Math.cos(c.angle)-dx*Math.sin(c.angle))>7.5;
      const clash=G.state==="playing"&&!G.onFoot?window.GttMobility.clash(G,c):null; // undefined: due auto normali
      if (G.state === "playing" && !G.onFoot && (clash===undefined ? distP < 12 : clash) && !clearSide && sameLevel(c, p)) {
        // spinta: il taxi del giocatore viene respinto dal veicolo
        const d = distP || 1, nx = clash ? clash.nx : -dx / d, ny = clash ? clash.ny : -dy / d;
        const overlap = clash ? clash.push : 12 - distP, give = clash ? 1 : .65;
        p.x += nx * overlap * give; p.y += ny * overlap * give;
        if(!c.localCar&&!clash)c.lat = clamp(c.lat + 4, -c.road.w, c.road.w);
        c.yield = Math.max(c.yield, 1.3);
        const rel = Math.hypot(p.vx - Math.cos(c.angle) * sp, p.vy - Math.sin(c.angle) * sp);
        const vn = p.vx * nx + p.vy * ny;
        if (vn < 0) { p.vx -= vn * nx * 1.15; p.vy -= vn * ny * 1.15; }
        if (rel > 55 && run.collideCd <= 0) {
          taxiImpact((p.x+c.x)/2,(p.y+c.y)/2,rel);
          if(window.GttArcade.cityEnabled()){
            const a=Math.atan2(ny,nx)-c.angle;
            c.dent={forward:Math.cos(a),side:Math.sin(a),depth:Math.min(1.55,(c.dent?.depth||0)+rel/135)};
          }
          run.collideCd = 1.4; countHit(); segnala(false); damageCar(7 + rel / 14);
          if (!run.practice) addFine(multa(COLLISION_FINE));
          audio.thud(Math.min(1.2, rel / 130));
          G.camera.shake = Math.max(G.camera.shake, 5.5);
          addSparks((p.x + c.x) / 2, (p.y + c.y) / 2, 9, "#ffcf6a");
          addPop(p.x, p.y - 20, run.practice ? "Incidente!" : "Incidente! " + fmtEur(multa(COLLISION_FINE)), "#ff6b5e", 10, 1.3);
          audio.crash(); audio.horn(); window.GttImproperi.grida("a", c.x, c.y);
          if (!run.practice) toast("Collisione con un'auto: multa di " + fmtEur(multa(COLLISION_FINE)), "bad");
          infraction(4);
        }
      } else if (G.state === "playing" && distP < 85 && p.speed > 160) {
        c.yield = Math.max(c.yield, 0.8);
      }
    }
  }

  // ---------------- taxi rivali (IA) ----------------
  function driveAlongRoute(r, dt, speed) {
    const poly = r.routePoly;
    if (r.idx >= poly.length) return true;
    r.px ??= r.x; r.py ??= r.y;
    // Tiene la destra e supera chi va piano spostandosi al centro; se non c'è spazio rallenta, ma non resta mai bloccato.
    const cs = Math.cos(r.angle), sn = Math.sin(r.angle), road = M.nearestRoad(r.px, r.py), lane = road && road.dist < 14 ? Math.min(8, road.w * 0.24) : 0;
    const blocked = (lat, far) => G.traffic.some((c) => {
      const dx = c.x - r.px, dy = c.y - r.py, ahead = dx * cs + dy * sn, half = window.GttMobility.size(c)[0];
      return ahead > -half - 8 && ahead < half + far && Math.abs(dy * cs - dx * sn - lat) < 8.5 && Math.abs(c.lift || 0) < 5;
    });
    let want = lane;
    if (blocked(lane, 60)) want = !blocked(-3, 75) ? -3 : lane;
    if (want === lane && blocked(lane, 24) && (r.jam = (r.jam || 0) + dt) < 3.5) speed *= 0.25;
    else if (want !== lane || !blocked(lane, 24)) r.jam = Math.max(0, (r.jam || 0) - dt * 0.5);
    r.lat = (r.lat || 0) + clamp(want - (r.lat || 0), -14 * dt, 14 * dt);
    r.x = r.px; r.y = r.py;
    let remaining = speed * dt, guard = 0;
    while (remaining > 0 && r.idx < poly.length && guard++ < 12) {
      const t = poly[r.idx];
      const dx = t.x - r.x, dy = t.y - r.y, d = Math.hypot(dx, dy);
      if (d > 0.001) r.angle = lerpAngle(r.angle, Math.atan2(dy, dx), Math.min(1, dt * 9));
      if (d <= remaining) { r.x = t.x; r.y = t.y; remaining -= d; r.idx++; }
      else { r.x += (dx / d) * remaining; r.y += (dy / d) * remaining; remaining = 0; }
    }
    r.px = r.x; r.py = r.y;
    r.x -= Math.sin(r.angle) * r.lat; r.y += Math.cos(r.angle) * r.lat;
    return r.idx >= poly.length;
  }

  function updateRivals(dt) {
    const call = G.call, p = G.player, run = G.run;
    for (let i = G.rivals.length - 1; i >= 0; i--) {
      const r = G.rivals[i];
      if (r.hidden) { G.rivals.splice(i, 1); continue; }
      if (r.state === "wait") {
        r.wait -= dt;
        const t = r.routePoly[Math.min(r.idx, r.routePoly.length - 1)];
        if (t) r.angle = lerpAngle(r.angle, Math.atan2(t.y - r.y, t.x - r.x), Math.min(1, dt * 6));
        if (r.wait <= 0) r.state = "drive";
        continue;
      }
      if (r.state === "arrived") { r.giveT -= dt; if (r.giveT <= 0) r.hidden = true; continue; }
      if (r.state === "giveup") { r.giveT -= dt; driveAlongRoute(r, dt, r.speed * 0.85); if (r.giveT <= 0) r.hidden = true; continue; }
      if (r.stun > 0) { r.stun -= dt; continue; }
      const arrived = driveAlongRoute(r, dt, r.speed);
      // collisione con il taxi del giocatore
      const dx = r.x - p.x, dy = r.y - p.y, d = Math.hypot(dx, dy);
      if (d < 12.5 && d > 0.001 && sameLevel(r, p)) {
        const nx = dx / d, ny = dy / d, overlap = 12.5 - d;
        r.x += nx * overlap * 0.75; r.y += ny * overlap * 0.75; r.px += nx * overlap * 0.75; r.py += ny * overlap * 0.75;
        p.x -= nx * overlap * 0.25; p.y -= ny * overlap * 0.25;
        const rel = Math.hypot(p.vx - Math.cos(r.angle) * r.speed, p.vy - Math.sin(r.angle) * r.speed);
        const vn = p.vx * nx + p.vy * ny;
        if (vn > 0) { p.vx -= vn * nx * 1.1; p.vy -= vn * ny * 1.1; }
        r.stun = Math.max(r.stun || 0, 0.35);
        if (rel > 70 && run.collideCd <= 0) {
          taxiImpact((p.x+r.x)/2,(p.y+r.y)/2,rel);
          run.collideCd = 1.4; countHit(); segnala(false); damageCar(7 + rel / 14);
          if (!run.practice) addFine(multa(COLLISION_FINE));
          audio.thud(Math.min(1.2, rel / 130));
          G.camera.shake = Math.max(G.camera.shake, 5.5);
          addSparks((p.x + r.x) / 2, (p.y + r.y) / 2, 9, "#ffcf6a");
          addPop(p.x, p.y - 20, "Scontro! " + fmtEur(multa(COLLISION_FINE)), "#ff6b5e", 10, 1.3);
          toast("Collisione con il taxi rivale: multa di " + fmtEur(multa(COLLISION_FINE)), "bad");
          infraction(4);
        }
      }
      if (arrived) {
        r.state = "arrived"; r.giveT = 1.3;
        if (call && call.phase === "pickup") loseToRival(r);
      }
    }
  }

  // ---------------- pedoni (decorativi) ----------------
  function updatePeds(dt) {
    const p = G.player, me = eye();
    const city=window.GttArcade.cityEnabled();
    G.pedSpawnT -= dt;
    const calm = quiet(), late = calm >= 1 && nightHour() >= 2 && nightHour() < 5.5;
    const pedCap = calm > .5 ? (late ? NOTTE.tardi : NOTTE.centro) + NOTTE.sparsi : cityBusy(me.x, me.y) ? 42 : 30;
    let stray = 0, inside = 0;
    if (calm > .5) for (const q of G.peds) if (lively(q.x, q.y)) inside++; else stray++;
    if (G.pedSpawnT <= 0 && G.peds.length < pedCap) {
      G.pedSpawnT = 0.35;
      const crossings=city&&window.GttMobility.walks.size?[...window.GttMobility.walks]:null;
      for (let tries = 0; tries < 14; tries++) {
        const marked=tries<4?crossings:null;
        // Un passante su due nasce nelle vie pedonali e nelle piazze, se ce ne sono nei dintorni.
        const roads=marked||(tries%2?strolling:drivable);
        const r = roads[(Math.random() * roads.length) | 0];
        if (!r || r._total < (window.GttPassanti.paved(r) ? 60 : 110)) continue;
        const dir = marked?-1:Math.random() < 0.5 ? 1 : -1;
        const s = marked?rand(32,Math.min(105,r._total-10)):rand(10, r._total - 10);
        const side = Math.random() < 0.5 ? 1 : -1;
        const lat = window.GttPassanti.lane(r, side);
        const pos = pointAtRoad(r, s, dir, lat);
        const d = Math.hypot(pos.x - me.x, pos.y - me.y);
        if (d < 150 || d > 900) continue;
        if (calm > .5 && (lively(pos.x, pos.y) ? inside >= pedCap - NOTTE.sparsi : stray >= NOTTE.sparsi)) continue;
        let close = false;
        for (const q of G.peds) if (Math.hypot(q.x - pos.x, q.y - pos.y) < 26) { close = true; break; }
        if (close) continue;
        G.peds.push({
          road: r, s, dir, lat, x: pos.x, y: pos.y, angle: pos.angle,
          c: ["#e2a04a", "#c85a54", "#5a86c8", "#66b07a", "#d8c8a8", "#9a6cc0"][(Math.random() * 6) | 0],
          sp: rand(7, 12), pause: rand(0, 6),
        });
        break;
      }
    }
    for (let i = G.peds.length - 1; i >= 0; i--) {
      const pd = G.peds[i];
      if(pd.calling>0)pd.calling-=dt;
      if(pd.fright>0&&(pd.fright-=dt)<=0)pd.sp=10;
      window.GttPassanti.mind(G,pd,dt,G.state==="playing"&&!G.onFoot,window.GttImproperi.grida);
      if (pd.down > 0) pd.down -= dt;
      else if ((city||pd.crossing)&&window.GttMobility.pedestrian(G,pd,dt,pointAtRoad))pd.pause=0;
      else if (pd.pause > 0) pd.pause -= dt; // si ferma a guardare una vetrina o a chiacchierare
      else {
        pd.s += pd.dir * pd.sp * pd.go * dt;
        if (pd.sp < 15 && Math.random() < dt * 0.06) pd.pause = rand(2.5, 8);
      }
      if (pd.s > pd.road._total || pd.s < 0) window.GttPassanti.turn(pd, pointAtRoad);
      const pos = pointAtRoad(pd.road, pd.s, pd.dir, pd.lat);
      pd.ox = pd.ox || 0; pd.oy = pd.oy || 0;
      const dx = pos.x + pd.ox - p.x, dy = pos.y + pd.oy - p.y, dist = Math.hypot(dx, dy);
      const driving = G.state === "playing" && !G.onFoot, big = window.GttMobility.heavy(G), mine = window.GttMobility.own(G);
      if (driving && !(pd.down > 0) && p.speed > 25 && dist < 48 && pd.dodge !== false) {
        const side = -Math.sin(p.angle) * dx + Math.cos(p.angle) * dy >= 0 ? 1 : -1;
        pd.ox += -Math.sin(p.angle) * side * 42 * dt; pd.oy += Math.cos(p.angle) * side * 42 * dt;
      } else if (!(pd.down > 0) && !(pd.leap > 0) && !pd.chat) { const back = Math.exp(-0.8 * dt); pd.ox *= back; pd.oy *= back; }
      const mx=pos.x+pd.ox-pd.x,my=pos.y+pd.oy-pd.y;
      pd.x = pos.x + pd.ox; pd.y = pos.y + pd.oy;
      if(Math.hypot(mx,my)>.015&&!(pd.down>0)&&!(pd.pause>0))pd.angle=Math.atan2(my,mx);
      window.GttPassanti.face(pd,dt);
      // Anche a bassa velocità (e in prova libera) il pedone è solido: il taxi non gli passa attraverso.
      if (driving && !(pd.down > 0) && !(p.speed > 45 && G.run)) {
        for (const off of big ? window.GttMobility.spine(G) : [5.5, 0, -5.5]) {
          const cx = p.x + Math.cos(p.angle) * off, cy = p.y + Math.sin(p.angle) * off;
          const ddx = cx - pd.x, ddy = cy - pd.y, dd = Math.hypot(ddx, ddy);
          if (dd < 5.4 && dd > 0.01) {
            const ux = ddx / dd, uy = ddy / dd, push = 5.4 - dd;
            p.x += ux * push; p.y += uy * push;
            const vn = p.vx * ux + p.vy * uy;
            if (vn < 0) { p.vx -= vn * ux; p.vy -= vn * uy; }
            pd.ox -= ux * push * 0.4; pd.oy -= uy * push * 0.4;
            break;
          }
        }
      }
      if (driving && !(pd.down > 0) && p.speed > 45 && G.run) {
        const ax = pd.x - p.x, ay = pd.y - p.y, c = Math.cos(p.angle), s = Math.sin(p.angle);
        if (Math.abs(ax * c + ay * s) < (big ? mine[0] + .6 : 10.5) && Math.abs(ay * c - ax * s) < (big ? mine[1] + .9 : 5.2)) {
        // Più il taxi è veloce, più il passante viene sbalzato lontano; poi si rialza.
        const throwK = Math.min(0.75, 0.35 + p.speed / 500);
        pd.down = 3 + Math.min(3, p.speed / 60); pd.kx = p.vx * throwK; pd.ky = p.vy * throwK; pd.chat = null; pd.pause = 0;
        audio.mix?.effect("ouch", .22, pd, "voice"); segnala(true);
        if (G.run.practice) { audio.thud(1); G.camera.shake = Math.max(G.camera.shake, 6); p.vx *= 0.6; p.vy *= 0.6; if (G.run.free) G.run.free.assault = true; }
        else {
        countHit(); addFine(multa(6)); audio.thud(1); audio.say("Attento!"); G.camera.shake = Math.max(G.camera.shake, 6);
        p.vx *= 0.3; p.vy *= 0.3;
        addPop(p.x, p.y - 20, "Pedone! -" + fmtEur(multa(6)), "#ff6b5e", 11, 1.5);
        toast("Hai urtato un pedone: multa di " + fmtEur(multa(6)) + " e reputazione in calo.", "bad");
        infraction(8);
        }
        }
      }
      if (Math.hypot(pd.x - me.x, pd.y - me.y) > (calm > .5 && stray > NOTTE.sparsi && !lively(pd.x, pd.y) ? 700 : 1350)) { if (calm > .5 && !lively(pd.x, pd.y)) stray--; G.peds.splice(i, 1); }
    }
  }

  // ---------------- biciclette ----------------
  // Pedalano sul bordo della strada, nel senso di marcia. Il taxi le tiene d'occhio: toccarle costa caro.
  const BIKE_R = 5.6;
  function updateBikes(dt) {
    const p = G.player, run = G.run, me = eye();
    const maxBikes = (14 + (NOTTE.bici - 14) * quiet()) * (cityBusy(me.x, me.y) ? 1.4 : 1);
    G.bikeSpawnT -= dt;
    if (G.bikeSpawnT <= 0 && G.bikes.length < maxBikes) {
      G.bikeSpawnT = G.bikes.length < maxBikes * 0.5 ? 0.12 : 0.8;
      for (let tries = 0; tries < 40; tries++) {
        const r = drivable[(Math.random() * drivable.length) | 0];
        if (!r || r._total < 120 || r.w > 24 || r.cls === "motorway" || r.cls === "trunk") continue;
        const dir = r.oneway ? 1 : (Math.random() < 0.5 ? 1 : -1);
        const sPos = rand(10, r._total - 10), lat = r.w * 0.5 - 3.2;
        const pos = pointAtRoad(r, sPos, dir, lat);
        const d = Math.hypot(pos.x - me.x, pos.y - me.y);
        if (d < 160 || d > 1000) continue;
        if (G.bikes.some((b) => Math.hypot(b.x - pos.x, b.y - pos.y) < 40)) continue;
        G.bikes.push({ road: r, s: sPos, dir, lat, x: pos.x, y: pos.y, angle: pos.angle, sp: rand(15, 21), down: 0, lift: 0, ox: 0, oy: 0, color: (Math.random() * 8) | 0, ph: Math.random() * 6 });
        break;
      }
    }
    const driving = G.state === "playing" && !G.onFoot;
    for (let i = G.bikes.length - 1; i >= 0; i--) {
      const b = G.bikes[i];
      if (b.kx || b.ky) { b.ox += b.kx * dt; b.oy += b.ky * dt; const k = Math.exp(-3.2 * dt); b.kx *= k; b.ky *= k; if (Math.hypot(b.kx, b.ky) < 1.5) b.kx = b.ky = 0; }
      if (b.down > 0) b.down -= dt;
      else {
        const blocked = window.RailState && window.RailState.blocked(b.x, b.y, b.angle) || window.Semafori.limit(b, 2, 20) < 4;
        if (b.halt > 0) b.halt -= dt;
        const go = blocked || b.halt > 0 ? 0 : 1;
        b.speed = b.sp * go;
        b.s += b.dir * b.speed * dt;
        b.ph += dt * b.speed * 0.5;
      }
      if (b.s > b.road._total) { if (b.road.oneway) { G.bikes.splice(i, 1); continue; } b.s = b.road._total; b.dir = -1; }
      else if (b.s < 0) { if (b.road.oneway) { G.bikes.splice(i, 1); continue; } b.s = 0; b.dir = 1; }
      const pos = pointAtRoad(b.road, b.s, b.dir, b.lat);
      const dx = pos.x - p.x, dy = pos.y - p.y;
      // si sposta se il taxi arriva forte da dietro
      if (driving && b.down <= 0 && p.speed > 40 && Math.hypot(dx, dy) < 50) {
        const side = -Math.sin(p.angle) * dx + Math.cos(p.angle) * dy >= 0 ? 1 : -1;
        b.ox += -Math.sin(p.angle) * side * 18 * dt; b.oy += Math.cos(p.angle) * side * 18 * dt;
      } else { const back = Math.exp(-1.2 * dt); b.ox *= back; b.oy *= back; }
      b.x = pos.x + b.ox; b.y = pos.y + b.oy; b.angle = b.down > 0 ? b.angle : pos.angle;
      b.lift = Terrain.roadLift(b.road, b.x, b.y);
      if (driving && b.down <= 0 && Math.abs(b.lift - (p.lift || 0)) < 7) {
        const ex = p.x - b.x, ey = p.y - b.y, dist = Math.hypot(ex, ey);
        let hit = false;
        for (const off of window.GttMobility.heavy(G) ? window.GttMobility.spine(G) : [7, 0, -7]) {
          const cx = p.x + Math.cos(p.angle) * off, cy = p.y + Math.sin(p.angle) * off;
          if (Math.hypot(cx - b.x, cy - b.y) < BIKE_R) { hit = true; break; }
        }
        if (hit) {
          const nx = dist > 0.01 ? ex / dist : 1, ny = dist > 0.01 ? ey / dist : 0;
          const hard = p.speed > 32;
          if (hard) {
            b.down = 4; audio.thud(0.8); G.camera.shake = Math.max(G.camera.shake, 5);
            b.kx = p.vx * 0.5; b.ky = p.vy * 0.5; // sbalzato in avanti, non teletrasportato
            p.vx *= 0.6; p.vy *= 0.6;
            audio.say("Ehi! Attento!"); segnala(true);
            if (run && !run.practice) {
              countHit(); addFine(multa(12)); infraction(8);
              addPop(p.x, p.y - 22, "Ciclista! -" + fmtEur(multa(12)), "#ff6b5e", 11, 1.5);
              toast("Hai urtato un ciclista: multa di " + fmtEur(multa(12)) + " e reputazione in calo.", "bad");
            }
          } else {
            // piano: il taxi non lo attraversa, la bici viene scostata
            p.x += nx * 1.6; p.y += ny * 1.6;
            b.ox -= nx * 40 * dt; b.oy -= ny * 40 * dt;
            if(p.speed>8&&G.animT>(b.nextHorn||0)){
              b.nextHorn=G.animT+2;
              audio.horn();
            }
          }
        }
      }
      if (Math.hypot(b.x - me.x, b.y - me.y) > (G.bikes.length > maxBikes + 1 ? 700 : 1400)) G.bikes.splice(i, 1);
    }
  }

  // ---------------- chiamata in corso ----------------
  function updateCall(dt) {
    const run = G.run, p = G.player;
    let call = G.call;
    if (!call || call.phase === "delivered" || call.phase === "lost") {
      if (call) call.t += dt;
      // A obiettivo raggiunto non partono altre chiamate: il turno si chiude 4 secondi dopo l'ultima corsa.
      const chiuso = !run.practice && !run.visit && !run.mission && !run.errand && run.income >= run.shift.target;
      if (!chiuso && run.elapsed >= run.nextCallAt) {
        startCall();
        call = G.call;
      }
      if (!call || call.phase !== "calling") return;
      call.elapsed += dt; call.t += dt;
    } else {
      call.elapsed += dt; call.t += dt;
    }
    if (call.scade && call.elapsed > call.scade && (call.phase === "pickup" || call.phase === "carrying" || call.phase === "calling")) {
      changeRep(-2); failCall("Tempo scaduto! Il cliente rinuncia alla corsa."); return;
    }
    if (call.phase === "calling") {
      if (call.t >= 0.95) { call.phase = "pickup"; call.t = 0; }
      return;
    }
    if (call.phase === "pickup") {
      const d = Math.hypot(call.pickup.x - p.x, call.pickup.y - p.y);
      if (d < 50) {
        if (p.speed < STOP_SPEED) { pickUp(); return; }
        if (run.elapsed - (call.slowMsgAt || -9) > 1.6) {
          call.slowMsgAt = run.elapsed;
          addPop(p.x, p.y - 22, "Rallenta per caricare!", "#ffd447", 9, 1.1);
        }
      }
    } else if (call.phase === "carrying") {
      call.rideTime = (call.rideTime || 0) + dt;
      if ((p.drifting && !p.ctlDrift) || p.speed > 150) call.roughTime = (call.roughTime || 0) + dt;
      // tassametro: sale con la distanza percorsa con il passeggero a bordo
      call.travel += p.speed * dt;
      call.meter = (call.travel / 1000) * RATE_PER_1000 * (call.kind === "group" ? 1.5 : 1);
      const d = Math.hypot(call.dest.x - p.x, call.dest.y - p.y);
      if (!call.moving && d < 50 && p.speed < STOP_SPEED) { deliver(); return; }
      if (!call.moving && d < 85 && p.speed >= STOP_SPEED) {
        if (run.elapsed - (call.slowMsgAt || -9) > 1.6) {
          call.slowMsgAt = run.elapsed;
          addPop(p.x, p.y - 22, "Fermati nel cerchio!", "#6fe08a", 9, 1.1);
        }
      }
      // indirizzo sbagliato: sosta vicino a un altro luogo di Udine
      if (p.speed < 20 && !call.moving) run.stopT += dt; else run.stopT = 0;
      if (run.stopT > 1.1 && run.wrongCd <= 0 && d > 320) {
        for (const l of M.locs) {
          if (l.id === call.dest.id) continue;
          if (Math.hypot(l.x - p.x, l.y - p.y) < 46) {
            run.stopT = 0; run.wrongCd = 6; run.wrongStops++;
            changeRep(-2);
            run.fines = Math.round((run.fines + WRONG_STOP_FINE) * 100) / 100;
            audio.wrongBuzz();
            addPop(p.x, p.y - 24, "Indirizzo sbagliato! -" + fmtEur(WRONG_STOP_FINE), "#ff6b5e", 10, 1.6);
            toast("Questo è " + l.name + ", non " + call.dest.name + "! Penale " + fmtEur(WRONG_STOP_FINE), "bad");
            break;
          }
        }
      }
    }
  }

  // ---------------- ciclo di aggiornamento ----------------
  function update(dt) {
    if (G.state === "paused" || G.state === "map" || G.modal) return;
    if (G.state === "playing") {
      G.animT += dt;
      const run = G.run, p = G.player, call = G.call, s = run.shift;
      if(arcadePlus)window.GttArcade.roadState(G,M,G.render3d?window.taxi3d:null,dt);
      // A piedi (o dentro un locale) il turno è sospeso: niente timer, chiamate
      // o rivali, ma la città continua a vivere e il tasso "brillo" cala piano.
      if (G.onFoot) {
        updateTraffic(dt);
        updatePeds(dt); updateBikes(dt);
        updateFx(dt);
        hooks.story?.tick(0);
        if (G.tipsy > 0) G.tipsy = Math.max(0, G.tipsy - dt * 0.004);
        G.camera.shake = 0;
        updateHUD();
        return;
      }
      // Al volante la sbornia passa col tempo (circa un minuto e mezzo dal massimo).
      if (G.tipsy > 0) G.tipsy = Math.max(0, G.tipsy - dt / 90);
      hooks.story?.tick(dt);
      updateGateColors(s, G.animT);
      run.elapsed += dt;
      updateCityEvent();
      run.collideCd = Math.max(0, run.collideCd - dt);
      run.wrongCd = Math.max(0, run.wrongCd - dt);
      G.wallCd = Math.max(0, G.wallCd - dt); G.dmgCd = Math.max(0, (G.dmgCd || 0) - dt);
      updateStations(dt);
      // Il turno finisce, vinto, quando l'obiettivo è raggiunto e l'ultima corsa è chiusa.
      if (!run.practice && !run.visit && !run.mission && !run.errand && run.income >= s.target && (!G.call || (G.call.phase === "delivered" && G.call.t > 4))) { updateHUD(); endShift(); return; }
      const redX = p.x, redY = p.y;
      updatePlayer(dt);
      checkRed(redX, redY);
      updateCall(dt);
      updateRivals(dt);
      updateTraffic(dt);
      updatePeds(dt); updateBikes(dt);
      updatePolice(dt);
      updateFx(dt);
      // camera
      const cam = G.camera;
      const lookX = p.x + p.vx * 0.24, lookY = p.y + p.vy * 0.24;
      const k = 1 - Math.exp(-dt * 4.6);
      cam.x += (lookX - cam.x) * k; cam.y += (lookY - cam.y) * k;
      const spdFrac = clamp(p.speed / PHYS.maxSpeed, 0, 1.2);
      const tz = 1.02 - 0.14 * Math.min(1, spdFrac);
      cam.zoom += (tz - cam.zoom) * Math.min(1, dt * 3);
      cam.shake = Math.max(0, cam.shake - dt * 16);
      if (cam.shake < 0.05) cam.shake = 0;
      // audio
      audio.engineUpdate(Math.min(1, p.speed / (PHYS.maxSpeed * window.GttMobility.perf(G).max * 1.25)), input.up, run.free?.ride!=="bike", guida === 2 && run.free?.ride !== "bike" ? p.fis : null);
      const driftAmt = p.drifting ? clamp((Math.abs(p.vs) + p.speed * 0.25) / 190, 0, 1) : 0;
      audio.screech(driftAmt);
      // percorso guidato
      G.routeT -= dt;
      if (G.routeT <= 0 && call && (call.phase === "pickup" || call.phase === "carrying" || call.phase === "calling")) {
        G.routeT = 0.45;
        recomputeRoute();
      }
      // varco ZTL più vicino (per HUD)
      let ng = null, ngd = Infinity;
      for (const g of G.gates) { const d = Math.hypot(g.x - p.x, g.y - p.y); if (d < ngd) { ngd = d; ng = g; } }
      G.nearestGate = ng; G.nearestGateDist = ngd;
      updateHUD();
    } else if (G.state === "ended") {
      G.animT += dt;
      updateGateColors(G.run ? G.run.shift : null, G.animT);
      updateFx(dt);
      const p = G.player, cam = G.camera;
      const damp = Math.exp(-2.6 * dt);
      p.vx *= damp; p.vy *= damp;
      p.x += p.vx * dt; p.y += p.vy * dt; p.speed = Math.hypot(p.vx, p.vy);
      cam.x += (p.x - cam.x) * Math.min(1, dt * 3); cam.y += (p.y - cam.y) * Math.min(1, dt * 3);
      cam.zoom += (1 - cam.zoom) * Math.min(1, dt * 2);
      cam.shake = Math.max(0, cam.shake - dt * 20);
    } else if (G.state === "menu") {
      G.animT += dt;
      updateGateColors(null, G.animT);
      updateFx(dt);
      const cam = G.camera, p = G.player;
      cam.x += (p.x - cam.x) * Math.min(1, dt * 2);
      cam.y += (p.y - cam.y) * Math.min(1, dt * 2);
      cam.zoom += (1.0 - cam.zoom) * Math.min(1, dt * 2);
      G.route = null; G.guidePoint = null;
    }
  }

  // ---------------- HUD ----------------
  function ui() {
    if (elCache) return elCache;
    elCache = {
      income: $("income"), targetBar: $("target-bar"), targetText: $("target-text"), timer: $("timer"),
      faresDone: $("fares-done"), finesTotal: $("fines-total"), shiftName: $("shift-name"),
      callDot: $("call-dot"), callTitle: $("call-title"), callDist: $("call-dist"), callFrom: $("call-from"), callTo: $("call-to"),
      tipBar: $("tip-bar"), tipValue: $("tip-value"), rivalsInfo: $("rivals-info"),
      speed: $("speed"), streetName: $("street-name"), zoneAlert: $("zone-alert"), zoneState: $("zone-alert-state"),
    };
    return elCache;
  }

  // ---- pannello RICHIESTA: regola, bonus e avanzamento sempre visibili durante la corsa ----
  const escH = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function requestInfo(call) {
    if (!call || !["calling", "pickup", "carrying"].includes(call.phase)) return null;
    const run = G.run, on = call.phase === "carrying";
    const hit = on ? run.collisions - call.collisionStart : 0;
    const lvl = (id) => save.upgrades[id] || 0;
    const rowT = (label, left, total) => ({ label, v: clamp(left / total, 0, 1), txt: on ? (left < 0 ? "scaduto" : fmtTime(left)) : fmtTime(total), st: !on ? "" : left < 0 ? "bad" : left < total * 0.25 ? "warn" : "ok" });
    const rowHit = (label) => ({ label, v: hit ? 1 : 0, txt: hit ? hit + (hit === 1 ? " urto" : " urti") : "nessuno", st: !on ? "" : hit ? "bad" : "ok" });
    const rowRough = (label, lim) => { const r = on ? call.roughTime || 0 : 0; return { label, v: clamp(r / lim, 0, 1), txt: Math.floor(r) + "/" + lim + " s", st: !on ? "" : r >= lim ? "bad" : r > lim * 0.6 ? "warn" : "ok" }; };
    const info = { icon: "🚕", title: "Corsa standard", bonus: "", rule: "Porta il cliente a destinazione: la mancia scende col passare del tempo.", rows: [], who: "", say: "" };
    if (call.who) { info.who = call.who[0] + (call.mood ? " · " + call.mood.id : ""); info.say = call.who[1]; }
    const k = call.kind, left = call.deadline - (call.rideTime || 0);
    if (call.story && hooks.story && hooks.story.info) { const si = hooks.story.info(call, on); if (si) Object.assign(info, si); }
    else if (k === "urgent") Object.assign(info, { icon: "⏱", title: "Urgente", bonus: "+€ 6", rule: "Arriva a destinazione entro il tempo indicato.", rows: [rowT("Tempo", left, call.deadline)] });
    else if (k === "comfort") Object.assign(info, { icon: "☕", title: "Guida tranquilla", bonus: "+€ 5", rule: "Niente urti, niente derapate né velocità eccessive.", rows: [rowRough("Guida brusca", 4 + 2 * lvl("comfort")), rowHit("Urti")] });
    else if (k === "stops") Object.assign(info, { icon: "🛍", title: "Commissioni", bonus: "+€ 7", rule: "Fai tutte le tappe, nell'ordine.", rows: [{ label: "Tappa " + (call.leg + 1) + "/" + call.stops.length, v: call.leg / call.stops.length, txt: on ? call.dest.name : "—", st: on ? "ok" : "" }] });
    else if (k === "express") Object.assign(info, { icon: "📦", title: "Consegna express", bonus: "+€ 6", rule: "Pacco fragile: arriva in tempo e senza urti.", rows: [rowT("Tempo", left, call.deadline), rowHit("Urti")] });
    else if (k === "group") Object.assign(info, { icon: "🎉", title: "Comitiva", bonus: "+€ 4", rule: "4 amici, tassametro ×1,5. Niente guida brusca: soffrono il mal d'auto.", rows: [rowRough("Guida brusca", 6)] });
    else if (k === "long") Object.assign(info, { icon: "🧭", title: "Tratta lunga", bonus: "+€ 8", rule: "Viaggio lungo: arriva senza urti.", rows: [rowHit("Urti"), { label: "Distanza", v: 0, txt: on ? fmtDist(Math.hypot(call.dest.x - G.player.x, call.dest.y - G.player.y)) : "—", st: "" }] });
    return info;
  }
  let rqHtml = "", rqT = 0;
  function renderRequest(call) {
    const el = $("request");
    if (!el) return;
    const now = performance.now();
    if (now - rqT < 110) return;
    rqT = now;
    const info = requestInfo(call);
    if (!info) { if (rqHtml) { rqHtml = ""; el.classList.add("hidden"); } return; }
    let h = "<div class='rq-head'><span>" + info.icon + " " + escH(info.title) + "</span>" + (info.bonus ? "<b>" + escH(info.bonus) + "</b>" : "") + "</div>";
    if (info.who) h += "<div class='rq-who'>👤 " + escH(info.who) + "</div>";
    if (info.rule) h += "<div class='rq-rule'>" + escH(info.rule) + "</div>";
    for (const r of info.rows || []) h += "<div class='rq-row " + (r.st || "") + "'><span>" + escH(r.label) + "</span><div class='rq-bar'><i style='width:" + Math.round(r.v * 100) + "%'></i></div><em>" + escH(r.txt) + "</em></div>";
    if (info.say) h += "<div class='rq-say'>«" + escH(info.say) + "»</div>";
    if (h !== rqHtml) { rqHtml = h; el.innerHTML = h; el.classList.remove("hidden"); }
  }

  function updateHUD() {
    const run = G.run; if (!run) return;
    const u = ui(), call = G.call, s = run.shift, p = G.player;
    const repEl = $("rep");
    if (repEl) repEl.textContent = "★ " + Math.round(save.rep);
    const condEl = $("car-cond"); if (condEl) { const c = Math.round(carCond()); condEl.textContent = "🔧 " + c + "%"; condEl.style.color = c < 35 ? "#ff6b5e" : c < 65 ? "#ffd447" : ""; }
    const alarm = $("police-alert");
    if (alarm) {
      // Contatore, e nei turni anche le stelle (in guida libera le stelle stanno già sotto, con la salute).
      let conta = $("allarme");
      if (!conta) { conta = document.createElement("div"); conta.id = "allarme"; conta.className = "allarme"; alarm.before(conta); }
      const stelle = !run.free && G.police?.stars || 0, testo = (run.incidenti || run.investiti ? "💥 " + (run.incidenti || 0) + " incidenti · 🚶 " + (run.investiti || 0) + " investiti" : "") + (stelle ? "  " + "★".repeat(stelle) + "☆".repeat(5 - stelle) : "");
      conta.hidden = !testo; if (conta.textContent !== testo) conta.textContent = testo;
      alarm.classList.toggle("hidden", !G.police||!!G.police.free);
      if (G.police) alarm.textContent = "🚨 VIGILI · accosta e fermati (" + Math.ceil(Math.max(0, G.police.t)) + " s)";
    }
    const live = call && call.phase === "carrying" ? call.base + call.meter : 0;
    const shown = run.income + live;
    const shownTxt = fmtEur(shown);
    if (u.income.textContent !== shownTxt) u.income.textContent = shownTxt;
    // l'obiettivo si considera centrato solo con incassi già riscossi (come nel toast di fine corsa),
    // mentre la barra e il tassametro mostrano anche la corsa in corso
    const reached = run.income >= s.target;
    u.targetBar.style.width = (clamp(shown / s.target, 0, 1) * 100).toFixed(1) + "%";
    u.targetBar.classList.toggle("done", reached);
    const tgt = run.mission ? "Turno in pausa · missione in corso" : run.visit ? "Piazza Libertà · visita libera" : run.practice ? "Circuito libero · segui gli anelli verdi" : reached ? "Obiettivo raggiunto! Continua per il record" : "Obiettivo " + fmtEur0(s.target);
    if (u.targetText.textContent !== tgt) u.targetText.textContent = tgt;
    const resta = G.call?.scade && G.call.phase !== "delivered" && G.call.phase !== "lost" ? Math.max(0, G.call.scade - G.call.elapsed) : null;
    u.timer.textContent = run.practice && !run.mission ? "LIBERO" : resta === null ? "" : "corsa " + fmtTime(resta);
    u.timer.classList.toggle("low", resta !== null && resta < 15);
    const fTxt = run.fares + (run.fares === 1 ? " consegna" : " consegne");
    if (u.faresDone.textContent !== fTxt) u.faresDone.textContent = fTxt;
    const finTxt = "- " + fmtEur(run.fines) + " multe";
    if (u.finesTotal.textContent !== finTxt) u.finesTotal.textContent = finTxt;
    if (u.shiftName.textContent !== s.name) u.shiftName.textContent = s.name;

    // ---- scheda chiamata ----
    let title = "IN ATTESA DI CHIAMATA", dist = "", from = "—", to = "—", dot = "", tipFrac = 0, tipTxt = "—", tipOn = false, rivals = "", infoCls = false;
    if (call) {
      const tf = clamp(1 - call.elapsed / call.tipTime, 0, 1);
      from = call.pickup.name;
      if (call.phase === "calling" || call.phase === "pickup") {
        dot = "live";
        title = call.phase === "calling" ? "CHIAMATA IN ARRIVO" : "CLIENTE IN ATTESA";
        dist = fmtDist(Math.hypot(call.pickup.x - p.x, call.pickup.y - p.y));
        to = "??? (sali a bordo)";
        tipFrac = tf; tipOn = true; tipTxt = fmtEur(call.tipMax * tf);
      } else if (call.phase === "carrying") {
        dot = "carry"; title = "PASSEGGERO A BORDO";
        dist = fmtDist(Math.hypot(call.dest.x - p.x, call.dest.y - p.y));
        to = call.dest.name;
        tipFrac = tf; tipOn = true; tipTxt = fmtEur(call.tipMax * tf);
      } else if (call.phase === "delivered") {
        title = "CORSA CONCLUSA"; to = call.dest.name;
      } else if (call.phase === "lost") {
        title = "CHIAMATA PERSA"; to = "???";
      }
      if (call.phase === "calling" || call.phase === "pickup") {
        const act = G.rivals.filter((r) => r.state === "wait" || r.state === "drive");
        if (act.length) {
          let nd = Infinity, anyDriving = false;
          for (const r of act) { nd = Math.min(nd, Math.hypot(r.x - call.pickup.x, r.y - call.pickup.y)); if (r.state === "drive") anyDriving = true; }
          rivals = "⚠ " + act.length + (act.length === 1 ? " taxi rivale" : " taxi rivali") + " in corsa · il più vicino è a " + fmtDist(nd) + (anyDriving ? "" : " · in partenza…");
        }
      } else if (call.phase === "carrying" && run.nextPickup && (save.upgrades.radar || 0) > 0) {
        rivals = "📡 Radar: prossima chiamata in " + run.nextPickup.name;
        infoCls = true;
      }
    }
    renderRequest(call);
    const eventLabel = $("city-event");
    if (eventLabel) eventLabel.textContent = G.cityEvent ? G.cityEvent.label + " · " + G.cityEvent.loc.name +
      " · " + (cityBusy(p.x, p.y) ? "ZONA AFFOLLATA" : fmtDist(Math.hypot(p.x-G.cityEvent.loc.x,p.y-G.cityEvent.loc.y))) : "";
    if (u.callTitle.textContent !== title) u.callTitle.textContent = title;
    const dotCls = "call-dot" + (dot ? " " + dot : "");
    if (u.callDot.className !== dotCls) u.callDot.className = dotCls;
    if (u.callDist.textContent !== dist) u.callDist.textContent = dist;
    if (u.callFrom.textContent !== from) u.callFrom.textContent = from;
    if (u.callTo.textContent !== to) u.callTo.textContent = to;
    u.tipBar.style.width = (tipFrac * 100).toFixed(1) + "%";
    u.tipBar.classList.toggle("off", !tipOn || tipFrac <= 0.01);
    if (u.tipValue.textContent !== tipTxt) u.tipValue.textContent = tipTxt;
    if (u.rivalsInfo.textContent !== rivals) u.rivalsInfo.textContent = rivals;
    u.rivalsInfo.classList.toggle("info", infoCls);

    // ---- velocità, via, varco ZTL ----
    const kmh = String(window.GttMobility.kmh(p.speed));
    if (u.speed.textContent !== kmh) u.speed.textContent = kmh;
    const foot=G.onFoot&&window.taxi3d?.bars?.foot;
    const street = (foot?M.nearestRoad(foot.x,foot.y)?.name:p.streetName) || "Udine";
    const radio=$("radio-label"),label=audio.stationName||"Radio spenta";
    if(radio&&radio.textContent!==label)radio.textContent=label;
    if (u.streetName.textContent !== street) u.streetName.textContent = street;
    const ng = G.nearestGate;
    let zaA = null, zaB = "", green = false;
    if (ng && G.nearestGateDist < 200) { zaA = "VARCO ZTL"; zaB = (ng.red ? "ROSSO — " + ng.street : "VERDE — " + ng.street); green = !ng.red; }
    else if (p.inZtl) { zaA = "ZTL"; zaB = "CENTRO STORICO — attento ai varchi"; }
    if (zaA) {
      if (u.zoneAlert.firstChild && u.zoneAlert.firstChild.nodeType === 3) u.zoneAlert.firstChild.textContent = zaA + " ";
      if (u.zoneState.textContent !== zaB) u.zoneState.textContent = zaB;
      u.zoneAlert.classList.remove("hidden");
      u.zoneAlert.classList.toggle("green", green);
    } else {
      u.zoneAlert.classList.add("hidden");
    }
  }

  // ---------------- stradario (pannello) ----------------
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function fillMapPanel() {
    const run = G.run, call = G.call, p = eye();
    const box = $("map-call"), list = $("map-places");
    if (box) {
      box.classList.remove("missions");
      if (call) {
        const tf = clamp(1 - call.elapsed / call.tipTime, 0, 1);
        const destTxt = (call.phase === "calling" || call.phase === "pickup") ? "??? (sali a bordo)" : call.dest.name;
        box.innerHTML = "<b>Chiamata in corso</b><br>Cliente: <b>" + escapeHtml(call.pickup.name) + "</b><br>Destinazione: <span class='mc-to'>" + escapeHtml(destTxt) + "</span><br>Mancia residua: <b>" + fmtEur(call.tipMax * tf) + "</b>";
      } else if (run && hooks.missions?.(box)) { /* guida libera: elenco missioni */
      } else if (run) {
        box.innerHTML = "<b>Nessuna chiamata</b><br>La radio sta per squillare…";
      } else box.innerHTML = "";
    }
    const pkBox = $("map-parking");
    if (pkBox) {
      const S = window.SOSTA_UDINE;
      if (!S || window.SOSTA_VIEW === false) pkBox.innerHTML = "";
      else {
        const fmtFee = (v) => Number(v).toFixed(2).replace(".", ",") + " €/h";
        const nearestBlue = S.meters.filter((m) => m.kind === "blue")
          .map((m) => ({ m, d: Math.hypot(m.x - p.x, m.y - p.y) })).sort((a, b) => a.d - b.d).slice(0, 4);
        const areas = new Map();
        for (const m of S.meters) if (m.kind === "area") {
          const a = areas.get(m.areaName) || { x: 0, y: 0, n: 0, fee: m.fee }; a.x += m.x; a.y += m.y; a.n++; areas.set(m.areaName, a);
        }
        const nearestAreas = [...areas].map(([name, a]) => ({ name, a, d: Math.hypot(a.x / a.n - p.x, a.y / a.n - p.y) }))
          .sort((u, v) => u.d - v.d).slice(0, 2);
        const segDist = (pts, x, y) => {
          let best = Infinity;
          for (let i = 2; i < pts.length; i += 2) {
            const ax = pts[i - 2], ay = pts[i - 1], bx = pts[i], by = pts[i + 1];
            const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
            const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1);
            best = Math.min(best, Math.hypot(x - (ax + dx * t), y - (ay + dy * t)));
          }
          return best;
        };
        const nearestOsm = S.osm.map((o) => ({ o, d: segDist(o.pts, p.x, p.y) })).sort((a, b) => a.d - b.d).slice(0, 3);
        let html = "<h4>Sosta a pagamento più vicina</h4>";
        for (const { m, d } of nearestBlue) {
          const col = S.tariffColors[m.fee.toFixed(2)] || "#00aef0";
          html += "<div class='pk-row'><b title='" + escapeHtml(m.desc) + "'>" + escapeHtml(m.desc) + "</b><span class='pk-fee' style='color:" + col + "'>" + fmtFee(m.fee) + "</span><span>" + fmtDist(d) + "</span></div>";
        }
        html += "<h4>Aree di sosta</h4>";
        for (const { name, a, d } of nearestAreas) {
          const meta = S.areas[name] || { name, where: "", fee: "" };
          html += "<div class='pk-row'><b title='" + escapeHtml(meta.where) + "'>" + escapeHtml(meta.name) + "</b><span>" + fmtFee(a.fee) + "</span><span>" + fmtDist(d) + "</span></div>";
        }
        html += "<h4>Sosta su strada (OSM)</h4>";
        for (const { o, d } of nearestOsm) {
          html += "<div class='pk-row'><b>" + escapeHtml(o.name || "Strada senza nome") + "</b><span>" + fmtDist(d) + "</span></div>";
        }
        html += "<div class='pk-note pk-hours'>Zone blu: " + escapeHtml(S.hours) + ".</div>";
        html += "<div class='pk-note'>Dati SSM aggiornati 10/2025 e OpenStreetMap: la mappatura OSM è parziale, verificare la segnaletica.</div>";
        pkBox.innerHTML = html;
      }
    }
    if (list) {
      const rows = M.locs.map((l) => ({ l, d: Math.hypot(l.x - p.x, l.y - p.y) })).sort((a, b) => a.d - b.d);
      let html = "";
      for (const row of rows) {
        const l = row.l;
        let cls = "";
        if (call && (call.phase === "calling" || call.phase === "pickup") && call.pickup.id === l.id) cls = "hot-pick";
        else if (call && call.phase === "carrying" && call.dest.id === l.id) cls = "hot-drop";
        else if (call && call.phase === "carrying" && run && run.nextPickup && run.nextPickup.id === l.id && (save.upgrades.radar || 0) > 0) cls = "hot-pick";
        html += "<li class='" + cls + "'><span>" + escapeHtml(l.name) + "</span><span>" + fmtDist(row.d) + "</span></li>";
      }
      list.innerHTML = html;
    }
    R.drawBigMap(G);
  }

  // ---------------- stati di gioco ----------------
  function setState(s) {
    G.state = s;
    audio.mix?.state(s==="playing");
    if (s !== "playing") clearInput();
    if (hooks.onStateChange) hooks.onStateChange(s);
  }
  function pauseGame() {
    if (G.state !== "playing") return;
    audio.engineUpdate(0, false, false); audio.screech(0);
    G.camera.shake = 0;
    setState("paused");
  }
  function resumeGame() {
    if (G.state !== "paused") return;
    lastT = performance.now();
    setState("playing");
  }
  function openMap() {
    if (G.state !== "playing") return;
    audio.engineUpdate(0, false, false); audio.screech(0);
    G.camera.shake = 0;
    setState("map");
    fillMapPanel();
  }
  function closeMap() {
    if (G.state !== "map") return;
    lastT = performance.now();
    setState("playing");
  }
  function quitToMenu() {
    setOnFoot(false);
    G.tipsy = 0;
    const loc = M.locs.find((l) => l.name === "Piazzale Oberdan") || M.locs[0];
    const p = G.player;
    G.rescue=null;
    G.run = null; G.call = null; G.rivals.length = 0; G.traffic.length = 0; G.peds.length = 0; G.bikes.length = 0; G.cityEvent = null; G.pins = null; G.skids.length = 0; G.pops.length = 0; G.particles.length = 0;
    G.route = null; G.guidePoint = null; G.previewPickup = null; G.police = null; hooks.story?.clear();
    Object.assign(p, makePlayer());
    p.x = loc.x; p.y = loc.y;
    const nr = M.nearestRoad(p.x, p.y);
    p.angle = nr ? nr.angle : 0; p.inZtl = M.pointInZTL(p.x, p.y);
    G.camera.x = p.x; G.camera.y = p.y; G.camera.zoom = 1; G.camera.shake = 0;
    G.nightTint = false;
    audio.engineUpdate(0, false, false); audio.screech(0);
    audio.startMusic("menu");
    setState("menu");
  }
  function toggleMute() {
    save.muted = !save.muted;
    audio.setMuted(save.muted);
    writeSave();
    return save.muted;
  }

  // ---------------- avvio e loop ----------------
  let lastT = 0, rafId = 0;
  function frame(now) {
    rafId = requestAnimationFrame(frame);
    let dt = (now - lastT) / 1000; lastT = now;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    if(G.packOpen)dt*=.18;
    if(!window.taxi3d?.preparing)update(dt);
    if(audio.mix&&G.state==="playing"){
      if(!audio.mix.playing)audio.mix.state(true);
      audio.mix.update(G,G.render3d?window.taxi3d:null,dt);
    }
    if (G.state === "playing" || G.state === "paused" || G.state === "map") {
      R.drawMinimap(G);
      if (G.state === "map") R.drawBigMap(G);
    }
  }

  function init() {
    loadSave();
    R.init();
    initGates();
    prepareRoads();
    // posizione iniziale (anche sfondo del menu)
    const loc = M.locs.find((l) => l.name === "Piazzale Oberdan") || M.locs[0];
    const p = G.player;
    Object.assign(p, makePlayer());
    p.x = loc.x; p.y = loc.y;
    const nr = M.nearestRoad(p.x, p.y);
    p.angle = nr ? nr.angle : 0; p.inZtl = M.pointInZTL(p.x, p.y);
    G.camera.x = p.x; G.camera.y = p.y; G.camera.zoom = 1;
    updateGateColors(null, 0);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearInput);
    audio.startMusic("menu");
    lastT = performance.now();
    if (!rafId) rafId = requestAnimationFrame(frame);
    setState("menu");
  }

  window.TaxiGame = {
    hooks, init, punch, crowdHit, carCrash, segnala, fermato, failCall, completeCall: deliver, say: (text, force) => audio.say(text, force), startShift, pauseGame, resumeGame, openMap, closeMap, quitToMenu, toggleMute, buyUpgrade, upgradeCost, ensureAudio,
    setOnFoot, fillMapPanel, spendCredits, payFoot, earn, changeRep, toast, splash, writeSave, SHIFTS, UPGRADES, LIVERIES, selectLivery, taxiColor, audio,
    get state() { return G.state; },
    get run() { return G.run; },
    get save() { return save; },
    checkpointInfo, resumeCheckpoint, clearCheckpoint,
    get onFoot() { return G.onFoot; },
    _debug: { G, input, M, R, startCall, deliver, pickUp, endShift, fineZTL, updateHUD, choosePickupLoc, chooseDestLoc, recomputeRoute },
  };
})();
