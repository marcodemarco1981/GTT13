// ============================================================
// CARRIERA: gradi del tassista, esperienza (XP), sblocchi chiari e obiettivi con premio.
// Si legge dal menu (schermata CARRIERA) e a fine turno. Salvataggio proprio.
// ============================================================
(function () {
  "use strict";
  const KEY = "taxiUdineCareer_v1";
  const T = window.TaxiGame;

  // Ogni grado: XP necessaria, cosa sblocca, premio in crediti officina.
  const RANKS = [
    { name: "Apprendista di Piazza", xp: 0, unlock: "Corse standard, urgenti, tranquille e commissioni", reward: 0 },
    { name: "Tassista di Quartiere", xp: 120, unlock: "Consegne express: pacchi fragili da portare in fretta (bonus € 6)", reward: 10 },
    { name: "Autista del Ledra", xp: 320, unlock: "Comitive: gruppi di amici, tassametro ×1,5 ma niente guida brusca (bonus € 4)", reward: 15 },
    { name: "Veterano della ZTL", xp: 620, unlock: "Tratte lunghe fino ai confini della città (bonus € 8)", reward: 20 },
    { name: "Asso del Friuli", xp: 1050, unlock: "Missione segreta: il padel al Tennis Città di Udine", reward: 25 },
    { name: "Maestro della Derapata", xp: 1600, unlock: "Mance +8% da tutti i clienti", reward: 30 },
    { name: "Leggenda GTT", xp: 2400, unlock: "Mance +15% da tutti i clienti", reward: 40 },
    { name: "Mito di Udine", xp: 3500, unlock: "Mance +20% e il titolo più alto della città", reward: 60 },
  ];
  const TIP_MUL = [1, 1, 1, 1, 1, 1.08, 1.15, 1.2];

  // Obiettivi: contano una statistica, danno crediti al raggiungimento.
  const AWARDS = [
    { id: "primo", name: "Primo giro", desc: "Completa 1 corsa", stat: "rides", goal: 1, reward: 3 },
    { id: "instancabile", name: "Instancabile", desc: "Completa 25 corse", stat: "rides", goal: 25, reward: 10 },
    { id: "centometri", name: "Cento corse", desc: "Completa 100 corse", stat: "rides", goal: 100, reward: 30 },
    { id: "piombo", name: "Piedi di piombo", desc: "10 corse senza nemmeno un urto", stat: "clean", goal: 10, reward: 10 },
    { id: "derapata", name: "Re della derapata", desc: "10 corse con bonus di stile", stat: "style", goal: 10, reward: 10 },
    { id: "turni", name: "Professionista", desc: "Supera 4 turni", stat: "shiftsWon", goal: 4, reward: 15 },
    { id: "express", name: "Corriere svelto", desc: "5 consegne express in tempo", stat: "express", goal: 5, reward: 8 },
    { id: "group", name: "Comitiva felice", desc: "3 comitive portate senza scosse", stat: "group", goal: 3, reward: 8 },
    { id: "long", name: "Giramondo", desc: "3 tratte lunghe senza urti", stat: "long", goal: 3, reward: 10 },
    { id: "nonne", name: "Nipote preferito", desc: "5 nonne portate sane e salve", stat: "nonne", goal: 5, reward: 10 },
    { id: "prosecco", name: "Sommelier", desc: "Consegna il prosecco senza romperne una", stat: "prosecco", goal: 1, reward: 8 },
    { id: "grigliata", name: "Ospite d'onore", desc: "Porta Mattia alla grigliata di Marco", stat: "grigliata", goal: 1, reward: 8 },
    { id: "mattia", name: "Astemio sotto copertura", desc: "Riporta a casa Mattia senza bere e senza offenderlo", stat: "mattia", goal: 1, reward: 15 },
    { id: "stomaco", name: "Stomaco di ferro", desc: "3 clienti brilli portati senza sedili sporchi", stat: "drunkOk", goal: 3, reward: 10 },
    { id: "storia", name: "Cronista di Udine", desc: "Completa i 5 capitoli della storia", stat: "chapters", goal: 5, reward: 20 },
    { id: "padel", name: "Segreto di padel", desc: "Porta il cliente misterioso al Tennis Città di Udine", stat: "padel", goal: 1, reward: 20 },
    { id: "padelWin", name: "Smash vincente", desc: "Batti il Dott. Pittini a padel", stat: "padelWin", goal: 1, reward: 15 },
    { id: "venue5", name: "Giro dei locali", desc: "Porta clienti in 5 locali diversi di Udine", stat: "venue", goal: 5, reward: 8 },
    { id: "venueAll", name: "Re dei locali", desc: "Porta clienti in tutti i locali di Udine", stat: "venue", goal: 13, reward: 20 },
    { id: "ricco", name: "Re del Ledra", desc: "Incassa 500 € in totale", stat: "earned", goal: 500, reward: 25 },
  ];

  let st = { xp: 0, stats: {}, got: {} };
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || "null");
    if (d && typeof d === "object") st = { xp: Math.max(0, Number(d.xp) || 0), stats: d.stats || {}, got: d.got || {} };
  } catch (e) { /* salvataggio illeggibile */ }
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage non disponibile */ } };

  function levelFor(xp) { let l = 0; for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i].xp) l = i; return l; }
  const level = () => levelFor(st.xp) + 1;

  function addCredits(n) { if (!n) return; T.save.credits += n; T.writeSave(); }
  function checkAwards(out) {
    for (const a of AWARDS) {
      if (st.got[a.id] || (st.stats[a.stat] || 0) < a.goal) continue;
      st.got[a.id] = 1; addCredits(a.reward); out.push(a);
    }
  }
  // Aggiunge XP e segnala gli avanzamenti di grado; `out` raccoglie ciò che è successo.
  function gainXp(n, out) {
    const before = levelFor(st.xp);
    st.xp += Math.round(n);
    const after = levelFor(st.xp);
    for (let i = before + 1; i <= after; i++) { addCredits(RANKS[i].reward); out.ranks.push(RANKS[i]); }
  }
  function announce(out) {
    for (const r of out.ranks) T.toast("⭐ Nuovo grado: " + r.name + " · " + r.unlock + (r.reward ? " · +€ " + r.reward + " crediti" : ""), "good");
    for (const a of out.awards) T.toast("🏅 Obiettivo: " + a.name + " · +€ " + a.reward + " crediti", "good");
  }
  function bump(stat, n, out) { st.stats[stat] = (st.stats[stat] || 0) + (n === undefined ? 1 : n); checkAwards(out.awards); }

  // Un evento esterno (missioni della storia, ecc.).
  function event(stat, xp) {
    const out = { ranks: [], awards: [] };
    if (xp) gainXp(xp, out);
    if (stat) bump(stat, 1, out);
    write(); announce(out);
  }

  function delivered(info) {
    const call = info.call, out = { ranks: [], awards: [] };
    let xp = 12 + info.total * 1.6 + (info.bonus ? 8 : 0) + (info.clean ? 4 : 0);
    if (call.story) xp += 14;
    gainXp(xp, out);
    st.stats.rides = (st.stats.rides || 0) + 1;
    st.stats.earned = Math.floor((st.stats.earned || 0) + info.total);
    if (info.clean) st.stats.clean = (st.stats.clean || 0) + 1;
    if (call.driftStyle && info.clean) st.stats.style = (st.stats.style || 0) + 1;
    if (info.bonus && ["express", "group", "long"].includes(call.kind)) st.stats[call.kind] = (st.stats[call.kind] || 0) + 1;
    checkAwards(out.awards);
    write();
    T.toast("+" + Math.round(xp) + " XP · " + RANKS[levelFor(st.xp)].name + (levelFor(st.xp) + 1 < RANKS.length ? " (" + st.xp + "/" + RANKS[levelFor(st.xp) + 1].xp + ")" : ""), "info");
    announce(out);
  }

  function shiftEnd(result) {
    const out = { ranks: [], awards: [] }, startXp = st.xp;
    gainXp(result.win ? 70 : 15, out);
    if (result.win) bump("shiftsWon", 1, out);
    write();
    return { xpGained: st.xp - startXp, xp: st.xp, level: level(), rank: RANKS[levelFor(st.xp)].name, ranks: out.ranks.map((r) => ({ name: r.name, unlock: r.unlock, reward: r.reward })), awards: out.awards.map((a) => ({ name: a.name, reward: a.reward })) };
  }

  function view() {
    const li = levelFor(st.xp), cur = RANKS[li], next = RANKS[li + 1] || null;
    return {
      xp: st.xp, level: li + 1, rank: cur.name, next: next ? { name: next.name, xp: next.xp, unlock: next.unlock } : null,
      pct: next ? Math.round((st.xp - cur.xp) / (next.xp - cur.xp) * 100) : 100,
      ranks: RANKS.map((r, i) => ({ name: r.name, xp: r.xp, unlock: r.unlock, reward: r.reward, got: i <= li })),
      awards: AWARDS.map((a) => ({ name: a.name, desc: a.desc, goal: a.goal, reward: a.reward, now: Math.min(a.goal, Math.floor(st.stats[a.stat] || 0)), done: !!st.got[a.id] })),
    };
  }

  T.hooks.career = { level, tipMul: () => TIP_MUL[levelFor(st.xp)] || 1, delivered, shiftEnd };
  window.TaxiCareer = { level, event, view, get xp() { return st.xp; }, _debug: { st, write } };
})();
