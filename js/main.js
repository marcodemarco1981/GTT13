/* ============================================================
   TAXI UDINE — Interfaccia: menu, turni, officina, pausa,
   stradario, fine turno. Collega i pulsanti a window.TaxiGame.
   ============================================================ */
(function () {
  "use strict";
  const T = window.TaxiGame;
  const $ = (id) => document.getElementById(id);
  const fmtEur = (v) => "€ " + (Math.round(v * 100) / 100).toFixed(2).replace(".", ",");
  const fmtEur0 = (v) => "€ " + Math.round(v);
  const fmtTime = (sec) => {
    const s = Math.max(0, Math.ceil(Number(sec) || 0));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const screens = {
    menu: $("screen-menu"), shifts: $("screen-shifts"), garage: $("screen-garage"), help: $("screen-help"), career: $("screen-career"), options: $("screen-options"), taxi: $("screen-taxi"),
    pause: $("screen-pause"), map: $("screen-map"), end: $("screen-end"),
  };
  const allOverlays = ["shifts", "garage", "career", "help", "options", "taxi", "pause", "map", "end"];
  const PANELS = ["shifts", "garage", "career", "help", "options", "taxi"];
  let menuPanel = null;

  function hideAllOverlays() {
    for (const k of allOverlays) screens[k].classList.add("hidden");
    screens.menu.classList.add("hidden");
    menuPanel = null;
  }
  function openMenuPanel(name) {
    for (const k of PANELS) screens[k].classList.add("hidden");
    menuPanel = name;
    screens[name].classList.remove("hidden");
    if (name === "shifts") renderShifts();
    if (name === "garage") renderGarage();
    if (name === "career") renderCareer();
    if (name === "options") pagine.opzioni();
    if (name === "taxi") pagine.scelta();
    T.audio.click();
  }
  function closeMenuPanel() {
    for (const k of PANELS) screens[k].classList.add("hidden");
    menuPanel = null; pagine.scorda();
  }
  const pagine = window.GttScelte.pagine(T, openMenuPanel, closeMenuPanel, () => refreshMenu());

  // ---------------- stato di gioco → schermate ----------------
  T.hooks.onStateChange = function (state) {
    const hud = $("hud");
    if (state === "menu") {
      hideAllOverlays();
      screens.menu.classList.remove("hidden");
      hud.classList.add("hidden");
      refreshMenu();
    } else if (state === "playing") {
      hideAllOverlays();
      hud.classList.remove("hidden");
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    } else if (state === "paused") {
      screens.pause.classList.remove("hidden");
    } else if (state === "map") {
      screens.map.classList.remove("hidden");
      T.fillMapPanel();
    } else if (state === "ended") {
      screens.end.classList.remove("hidden");
    }
  };

  T.hooks.onShiftEnd = function (r) {
    renderEnd(r);
  };

  // ---------------- menu principale ----------------
  function refreshMenu() {
    const save = T.save;
    const playable = T.SHIFTS[Math.min(save.unlocked, T.SHIFTS.length) - 1];
    const rs = $("btn-resume"), cp = T.checkpointInfo();
    if (rs) {
      rs.classList.toggle("hidden", !cp);
      if (cp) { rs.textContent = "RIPRENDI TURNO"; rs.title = cp.shiftName + " · " + cp.fares + (cp.fares === 1 ? " consegna" : " consegne") + " · € " + Math.round(cp.income) + " · " + fmtTime(cp.timeLeft) + " rimasti"; }
    }
    const btn = $("btn-play");
    if (btn) btn.textContent = save.unlocked > 1 ? "GIOCA · " + playable.name.toUpperCase() : "GIOCA";
    const box = $("menu-save");
    if (box) {
      const best = Math.max(0, ...Object.values(save.bests || {}));
      const cv = window.TaxiCareer ? window.TaxiCareer.view() : null;
      let txt = (cp ? "Turno salvato: <b>" + esc(cp.shiftName) + "</b> · " + cp.fares + (cp.fares === 1 ? " consegna" : " consegne") + " · " + fmtEur0(cp.income) + " · " + fmtTime(cp.timeLeft) + " rimasti · " : "") + (cv ? "Grado: <b>" + esc(cv.rank) + "</b> · " : "") + "Crediti officina: <b>" + fmtEur(save.credits) + "</b> · Turni sbloccati: <b>" + save.unlocked + "/" + T.SHIFTS.length + "</b> · Consegne: <b>" + save.totalFares + "</b>";
      if (best > 0) txt += " · Record: <b>" + fmtEur(best) + "</b>";
      box.innerHTML = txt;
    }
    renderMute();
  }
  function renderMute() {
    const b = $("btn-mute");
    if (!b) return;
    const m = !!T.save.muted;
    b.textContent = m ? "AUDIO: OFF" : "AUDIO: ON";
    b.setAttribute("aria-pressed", m ? "true" : "false");
  }

  // ---------------- selezione turno ----------------
  function renderShifts() {
    const box = $("shift-list");
    if (!box) return;
    const save = T.save;
    box.innerHTML = "";
    T.SHIFTS.forEach((s, idx) => {
      const unlocked = idx < save.unlocked;
      const best = save.bests[s.id] || 0;
      const passed = best >= s.target;
      const prev = idx > 0 ? T.SHIFTS[idx - 1] : null;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "shift-card" + (unlocked ? "" : " locked");
      card.dataset.shift = s.id;
      if (!unlocked) card.setAttribute("aria-disabled", "true");
      let stateTxt;
      if (!unlocked) stateTxt = "BLOCCATO";
      else if (passed) stateTxt = "SUPERATO ✓";
      else stateTxt = "DA AFFRONTARE";
      let extra = "";
      if (best > 0) extra = "<div class='sc-best'>Record: " + fmtEur(best) + (passed ? " · obiettivo centrato" : " · obiettivo " + fmtEur0(s.target)) + "</div>";
      else if (!unlocked && prev) extra = "<div class='sc-best' style='color:#cdb896'>Per sbloccarlo: supera «" + esc(prev.name) + "» con " + fmtEur0(prev.target) + " d'incasso.</div>";
      card.innerHTML =
        "<span class='sc-emoji' aria-hidden='true'>" + s.icon + "</span>" +
        "<span class='sc-state'>" + stateTxt + "</span>" +
        "<span class='sc-name'>" + esc(s.name) + "</span>" +
        "<span class='sc-desc'>" + esc(s.desc) + "</span>" +
        "<span class='sc-meta'><span>Obiettivo <b>" + fmtEur0(s.target) + "</b></span><span>Durata <b>" + Math.round(s.time) + "s</b></span><span>Rivali <b>" + s.rivals + "</b></span><span>Mancia <b>" + fmtEur0(s.tipMax) + "</b></span></span>" +
        extra;
      if (unlocked) {
        card.addEventListener("click", () => { T.ensureAudio(); T.audio.click(); T.startShift(s.id); });
      } else {
        card.addEventListener("click", () => { T.audio.click(); });
      }
      box.appendChild(card);
    });
  }

  // ---------------- carriera ----------------
  function renderCareer() {
    const box = $("career-content"), C = window.TaxiCareer;
    if (!box || !C) return;
    const v = C.view();
    let h = "<div class='car-top'><div><div class='car-lv'>GRADO " + v.level + "/" + v.ranks.length + "</div><div class='car-rank'>" + esc(v.rank) + "</div></div>" +
      "<div class='car-xp'><div class='car-bar'><i style='width:" + v.pct + "%'></i></div><div class='car-xpt'>" +
      (v.next ? v.xp + " / " + v.next.xp + " XP · prossimo: <b>" + esc(v.next.name) + "</b><br>Sblocca: " + esc(v.next.unlock) : v.xp + " XP · hai raggiunto il grado più alto!") + "</div></div></div>";
    h += "<h3 class='car-h'>Gradi e sblocchi</h3><div class='car-ranks'>";
    v.ranks.forEach((r, i) => {
      h += "<div class='car-r" + (r.got ? " got" : "") + "'><b>" + (r.got ? "✓ " : "🔒 ") + (i + 1) + ". " + esc(r.name) + "</b><span>" + r.xp + " XP</span><em>" + esc(r.unlock) + (r.reward ? " · +€ " + r.reward + " crediti" : "") + "</em></div>";
    });
    h += "</div><h3 class='car-h'>Obiettivi (" + v.awards.filter((a) => a.done).length + "/" + v.awards.length + ")</h3><div class='car-awards'>";
    for (const a of v.awards) {
      h += "<div class='car-a" + (a.done ? " done" : "") + "'><b>" + (a.done ? "🏅 " : "") + esc(a.name) + "</b><span>" + esc(a.desc) + "</span>" +
        "<div class='car-ab'><i style='width:" + Math.round(a.now / a.goal * 100) + "%'></i></div><em>" + (a.done ? "Completato" : a.now + " / " + a.goal) + " · premio € " + a.reward + "</em></div>";
    }
    h += "</div><p class='garage-note'>Ogni corsa, turno e missione dà XP. Salendo di grado sblocchi nuovi tipi di corsa, premi in crediti e mance più ricche.</p>";
    box.innerHTML = h;
  }

  // ---------------- officina ----------------
  function renderGarage() {
    const save = T.save;
    const credits = $("garage-credits");
    if (credits) credits.textContent = fmtEur(save.credits);
    const box = $("upgrade-list");
    if (!box) return;
    box.innerHTML = "";
    for (const u of T.UPGRADES) {
      const lvl = save.upgrades[u.id] || 0;
      const cost = T.upgradeCost(u.id);
      const maxed = cost === null;
      const can = !maxed && save.credits >= cost;
      const card = document.createElement("div");
      card.className = "upgrade-card";
      let pips = "";
      for (let i = 0; i < 3; i++) pips += "<span class='pip" + (i < lvl ? " on" : "") + "'></span>";
      const effNow = lvl > 0 ? u.effect(lvl) : "Nessun potenziamento installato";
      const effNext = !maxed ? "<div class='up-desc' style='min-height:0;color:#9fd8ff'>Prossimo livello: " + esc(u.effect(lvl + 1)) + "</div>" : "";
      card.innerHTML =
        "<div class='up-name'>" + esc(u.name) + "</div>" +
        "<div class='up-desc'>" + esc(u.desc) + "</div>" +
        "<div class='pips' aria-label='Livello " + lvl + " di 3'>" + pips + "</div>" +
        "<div class='up-effect'>" + esc(effNow) + "</div>" +
        effNext;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-small";
      if (maxed) {
        btn.textContent = "LIVELLO MAX";
        btn.disabled = true;
      } else {
        btn.textContent = can ? "POTENZIA · " + fmtEur0(cost) : "SERVI " + fmtEur0(cost) + " (mancano " + fmtEur0(cost - save.credits) + ")";
        btn.disabled = !can;
        btn.addEventListener("click", () => {
          T.ensureAudio();
          const res = T.buyUpgrade(u.id);
          if (res.ok) T.audio.pickupBlip(); else T.audio.wrongBuzz();
          renderGarage();
          refreshMenu();
        });
      }
      card.appendChild(btn);
      box.appendChild(card);
    }
    // Livree: acquisto permanente
    for (const l of T.LIVERIES) {
      const owned = save.liveries.includes(l.id), selected = save.livery === l.id;
      const card = document.createElement("div");
      card.className = "upgrade-card";
      card.innerHTML = "<div class='up-name'>" + esc(l.name) + "</div><div class='up-desc'>Livrea del taxi · acquisto permanente</div>";
      card.style.borderTop = "5px solid " + l.color;
      const btn = document.createElement("button");
      btn.className = "btn btn-small"; btn.type = "button";
      btn.textContent = selected ? "EQUIPAGGIATA" : owned ? "EQUIPAGGIA" : "SBLOCCA · " + fmtEur0(l.cost);
      btn.disabled = selected || (!owned && save.credits < l.cost);
      btn.addEventListener("click", () => {
        if (T.selectLivery(l.id)) T.audio.pickupBlip();
        renderGarage(); refreshMenu();
      });
      card.appendChild(btn); box.appendChild(card);
    }
  }

  // ---------------- fine turno ----------------
  function careerNotes(r) {
    const c = r.career;
    if (!c) return "";
    let h = "<div class='end-unlock'>⭐ <b>+" + c.xpGained + " XP</b> · " + esc(c.rank) + " (grado " + c.level + ")</div>";
    for (const k of c.ranks) h += "<div class='end-unlock'>🎖 Nuovo grado: <b>" + esc(k.name) + "</b> · " + esc(k.unlock) + (k.reward ? " · +€ " + k.reward + " crediti" : "") + "</div>";
    for (const a of c.awards) h += "<div class='end-unlock'>🏅 Obiettivo: <b>" + esc(a.name) + "</b> · +€ " + a.reward + " crediti</div>";
    return h;
  }
  function renderEnd(r) {
    const box = $("end-content");
    if (!box) return;
    const rows = [
      ["Incasso lordo", fmtEur(r.income)],
      ["Multe e penali", "- " + fmtEur(r.fines)],
      ["Consegne completate", r.fares],
      ["Chiamate perse", r.lost],
      ["Collisioni con auto", r.collisions],
      ["Multe varchi ZTL", r.ztlFines],
      ["Soste all'indirizzo sbagliato", r.wrongStops],
      ["Obiettivo del turno", fmtEur0(r.target)],
    ];
    let grid = "";
    for (const [k, v] of rows) grid += "<div class='ek'>" + esc(k) + "</div><div class='ev'>" + esc(String(v)) + "</div>";
    let notes = "";
    if (r.win) {
      notes += "<div class='end-unlock'>✓ Turno superato! Crediti officina: <b>+" + fmtEur0(r.creditsGained) + "</b>" + (r.isBest ? " · <b>nuovo record personale</b>" : " · record " + fmtEur(r.best)) + "</div>";
      if (r.newUnlock && r.nextShiftId) {
        const ns = T.SHIFTS.find((s) => s.id === r.nextShiftId);
        notes += "<div class='end-unlock'>🔓 Nuovo turno sbloccato: <b>" + esc(ns ? ns.name : r.nextShiftId) + "</b></div>";
      }
    } else {
      notes += "<div class='end-unlock' style='background:rgba(138,47,42,.2);border-color:#8a2f2a;color:#ffd9d5'>Mancavano <b>" + fmtEur(Math.max(0, r.target - r.income)) + "</b> all'obiettivo. Crediti di consolazione: <b>+" + fmtEur0(r.creditsGained) + "</b>" + (r.isBest ? " · nuovo record personale" : "") + "</div>";
    }
    const cp = !r.win ? r.checkpoint : null;
    if (cp) notes += "<div class='end-unlock'>💾 Puoi riprendere dall'ultima corsa conclusa: <b>" + cp.fares + (cp.fares === 1 ? " consegna" : " consegne") + "</b>, <b>" + fmtEur0(cp.income) + "</b> incassati, <b>" + fmtTime(cp.timeLeft) + "</b> rimasti.</div>";
    const showNext = r.win && r.nextShiftId && r.nextUnlocked;
    box.innerHTML =
      "<h2 class='end-title " + (r.win ? "ok" : "fail") + "'>" + (r.win ? "TURNO COMPLETATO!" : "TURNO NON RIUSCITO") + "</h2>" +
      "<p class='end-sub'>" + esc(r.shiftName) + " · tempo rimasto " + fmtTime(r.timeLeft) + "</p>" +
      "<div class='end-big'>" + (r.win ? "+ " : "") + fmtEur(r.net) + " <span style='font-size:.45em;color:#cdb896'>netti</span></div>" +
      "<div class='end-grid'>" + grid + "</div>" +
      notes + careerNotes(r) +
      "<div class='end-buttons'>" +
      (showNext ? "<button type='button' class='btn btn-primary' id='end-next'>PROSSIMO TURNO</button>" : "") +
      (cp ? "<button type='button' class='btn btn-primary' id='end-resume'>RIPRENDI DALL'ULTIMA CORSA</button>" : "") +
      "<button type='button' class='btn" + (showNext || cp ? "" : " btn-primary") + "' id='end-retry'>RIGIOCA DA CAPO</button>" +
      "<button type='button' class='btn' id='end-shifts'>TURNI</button>" +
      "<button type='button' class='btn' id='end-menu'>MENU</button>" +
      "</div>";
    const resume = $("end-resume"); if (resume) resume.addEventListener("click", () => { T.ensureAudio(); T.resumeCheckpoint(); });
    const retry = $("end-retry"); if (retry) retry.addEventListener("click", () => { T.ensureAudio(); T.startShift(r.shiftId); });
    const next = $("end-next"); if (next) next.addEventListener("click", () => { T.ensureAudio(); T.startShift(r.nextShiftId); });
    const menu = $("end-menu"); if (menu) menu.addEventListener("click", () => { T.audio.click(); T.quitToMenu(); });
    const shifts = $("end-shifts");
    if (shifts) shifts.addEventListener("click", () => {
      // mostra il menu e poi il pannello turni
      T.quitToMenu();
      openMenuPanel("shifts");
    });
  }

  // ---------------- pulsanti statici ----------------
  function wire() {
    const on = (id, fn) => { const b = $(id); if (b) b.addEventListener("click", fn); };
    on("btn-resume", () => { T.ensureAudio(); T.audio.click(); T.resumeCheckpoint(); });
    on("btn-play", () => {
      T.ensureAudio(); T.audio.click();
      const save = T.save;
      const s = T.SHIFTS[Math.min(save.unlocked, T.SHIFTS.length) - 1];
      T.startShift(s.id);
    });
    on("btn-shifts", () => openMenuPanel("shifts"));
    on("btn-garage", () => openMenuPanel("garage"));
    on("btn-career", () => openMenuPanel("career"));
    on("btn-help", () => openMenuPanel("help"));
    on("btn-options", () => openMenuPanel("options"));
    on("pause-options", () => openMenuPanel("options"));
    on("btn-mute", () => { T.ensureAudio(); T.toggleMute(); renderMute(); if (!T.save.muted) T.audio.click(); });
    document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => { T.audio.click(); closeMenuPanel(); }));
    on("pause-resume", () => { T.audio.click(); T.resumeGame(); });
    on("pause-restart", () => {
      T.ensureAudio(); T.audio.click();
      const run = T.run; if (!run) return;
      // le modalità libere (solo 3D) ripartono da sé stesse, non dal turno normale
      if (run.practice && run.restart) run.restart(); else T.startShift(run.shift.id);
    });
    on("pause-quit", () => { T.audio.click(); T.quitToMenu(); });
    on("map-close", () => { T.audio.click(); T.closeMap(); });
    const sostaBtn = document.getElementById("map-sosta-toggle");
    if (sostaBtn) {
      window.SOSTA_VIEW = true;
      sostaBtn.addEventListener("click", () => {
        window.SOSTA_VIEW = window.SOSTA_VIEW === false;
        sostaBtn.setAttribute("aria-pressed", String(window.SOSTA_VIEW));
        sostaBtn.textContent = window.SOSTA_VIEW ? "SOSTA SU STRADA" : "SOSTA NASCOSTA";
        T.fillMapPanel();
        T.audio.click();
      });
    }

    // audio sbloccato al primo gesto dell'utente
    const unlock = () => { T.ensureAudio(); };
    document.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", (e) => {
      unlock();
      if (e.code === "Escape" && T.state === "menu" && menuPanel) { e.preventDefault(); closeMenuPanel(); }
    });
  }

  wire();
  T.init();
})();
