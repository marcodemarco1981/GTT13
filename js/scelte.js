// Scelte di chi gioca, uguali nella versione Unreal (Scelte.h): difficoltà e modello del taxi. Se si cambia un numero qui va cambiato anche là.
(() => {
  const KEY = "gttScelte";
  // tempo e obiettivo del turno, velocità dei rivali, multe, danni al mezzo, velocità delle pattuglie, tempo per seminarle.
  const LIVELLI = {
    basso: { nome: "BASSO", tempo: 1.25, obiettivo: .8, rivali: .88, multe: .5, danni: .6, pattuglie: .85, fuga: .7, testo: "Più tempo, obiettivi più bassi, rivali e pattuglie più lenti, multe e danni ridotti." },
    medio: { nome: "MEDIO", tempo: 1, obiettivo: 1, rivali: 1, multe: 1, danni: 1, pattuglie: 1, fuga: 1, testo: "Il gioco com'è pensato." },
    alto: { nome: "ALTO", tempo: .88, obiettivo: 1.2, rivali: 1.1, multe: 1.5, danni: 1.4, pattuglie: 1.12, fuga: 1.35, testo: "Meno tempo, obiettivi più alti, rivali e pattuglie più veloci, multe e danni più pesanti." },
  };
  // max, acc, turn, brake, grip, hurt: come PERF in js/mobilita.js (1 = la berlina).
  const TAXI = [
    { id: "classico", nome: "Berlina GTT", testo: "Il taxi di sempre: equilibrato in tutto.", perf: { max: 1, acc: 1, turn: 1, brake: 1, grip: 1, hurt: 1 } },
    { id: "xtrail", nome: "Nissan X-Trail", testo: "Robusto: si ammacca meno, ma è meno agile.", perf: { max: 1, acc: .94, turn: .93, brake: .96, grip: .98, hurt: .82 } },
    { id: "modely", nome: "Tesla Model Y", testo: "Scatta più di tutti, ma i danni pesano di più.", perf: { max: 1.08, acc: 1.22, turn: 1, brake: 1.06, grip: 1.04, hurt: 1.15 } },
    { id: "stilo", nome: "Fiat Stilo", testo: "Stabile e solida, un po' più lenta a ripartire.", perf: { max: 1, acc: .96, turn: 1.02, brake: 1.02, grip: 1.04, hurt: .92 } },
    { id: "pandina", nome: "Fiat Panda", testo: "La più agile nei vicoli, la più lenta in viale.", perf: { max: .93, acc: .96, turn: 1.14, brake: 1.05, grip: 1.02, hurt: 1 } },
  ];
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || "null") || {}; } catch (e) { s = {}; }
  let livello = Object.hasOwn(LIVELLI, s.livello) ? s.livello : "medio", taxi = TAXI.some(t => t.id === s.taxi) ? s.taxi : null;
  const scrivi = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, livello, taxi })); } catch (e) { /* storage non disponibile */ } };
  const mio = () => TAXI.find(t => t.id === taxi) || TAXI[0];
  const ELETTRICHE = ["modely", "xtrail", "xpeng", "yu7"]; // suono in js/motore.js; in Unreal: Scelte::Elettrica
  window.GttScelte = {
    LIVELLI, TAXI, elettrica: nome => ELETTRICHE.includes(nome),
    get livello() { return livello; }, set livello(v) { if (Object.hasOwn(LIVELLI, v)) { livello = v; scrivi(); } },
    get d() { return LIVELLI[livello]; },
    multa: euro => Math.round(euro * LIVELLI[livello].multe * 100) / 100,
    get scelto() { return taxi !== null; }, get taxi() { return mio().id; }, get perf() { return mio().perf; }, get mio() { return mio(); },
    set taxi(v) { if (TAXI.some(t => t.id === v)) { taxi = v; scrivi(); window.dispatchEvent(new Event("gtt-taxi")); } },
    // Tempo e obiettivo dei turni seguono la difficoltà del momento.
    turni(lista) {
      for (const t of lista) {
        const tempo = t.time, obiettivo = t.target;
        Object.defineProperties(t, { time: { enumerable: true, get: () => Math.round(tempo * LIVELLI[livello].tempo) }, target: { enumerable: true, get: () => Math.round(obiettivo * LIVELLI[livello].obiettivo) } });
      }
    },
    // Pagine del menu: le apre js/main.js.
    pagine(T, apri, chiudi, aggiorna) {
      const $ = id => document.getElementById(id);
      function opzioni() {
        const box = $("options-content"); if (!box) return;
        box.innerHTML = "<h3>Difficoltà</h3><div class='opt-seg' role='radiogroup' aria-label='Difficoltà'>" + Object.entries(LIVELLI).map(([id, l]) =>
          `<button type="button" class="btn${id === livello ? " btn-primary" : ""}" role="radio" aria-checked="${id === livello}" data-livello="${id}">${l.nome}</button>`).join("") +
          `</div><p class="garage-note">${LIVELLI[livello].testo}${T.run ? " Tempo e obiettivo cambiano dal prossimo turno." : ""}</p>` +
          `<h3>Il tuo taxi</h3><div class="opt-taxi"><img src="assets/taxi/taxi${TAXI.indexOf(mio())}.webp" alt=""><div><b>${mio().nome}</b><p>${mio().testo}</p><button type="button" class="btn btn-small" id="opt-taxi">CAMBIA TAXI</button></div></div>` +
          "<h3>Guida</h3><div class='opt-guida'></div>";
        for (const b of box.querySelectorAll("[data-livello]")) b.onclick = () => { window.GttScelte.livello = b.dataset.livello; T.audio.click(); opzioni(); box.querySelector("[data-livello][aria-checked=true]").focus(); aggiorna(); };
        $("opt-taxi").onclick = () => apri("taxi");
        // Gli stessi comandi della pausa.
        for (const id of ["arcade-mode", "opt-assist", "opt-lights"]) {
          const vero = $(id); if (!vero) continue;
          const b = document.createElement("button"); b.type = "button"; b.className = "btn btn-small"; b.textContent = vero.textContent; b.title = vero.title;
          b.onclick = () => { vero.click(); b.textContent = vero.textContent; T.audio.click(); };
          box.querySelector(".opt-guida").append(b);
        }
      }
      let dopo = null;
      function scelta() {
        const box = $("taxi-list"); if (!box) return;
        box.innerHTML = "";
        TAXI.forEach((t, i) => {
          const b = document.createElement("button"), si = taxi === t.id, p = t.perf, tacche = v => "●".repeat(Math.max(1, Math.min(5, v))) + "○".repeat(5 - Math.max(1, Math.min(5, v)));
          b.type = "button"; b.className = "shift-card taxi-card" + (si ? " mio" : ""); b.setAttribute("aria-pressed", si);
          b.innerHTML = `<img src="assets/taxi/taxi${i}.webp" alt="">${si ? "<span class='sc-state'>IL TUO TAXI</span>" : ""}<span class="sc-name">${t.nome}</span><span class="sc-desc">${t.testo}</span>` +
            `<span class="sc-meta"><span>Scatto <b>${tacche(Math.round(3 + (p.acc - 1) * 10))}</b></span><span>Agilità <b>${tacche(Math.round(3 + (p.turn - 1) * 15))}</b></span><span>Robustezza <b>${tacche(Math.round(3 + (1 - p.hurt) * 11))}</b></span></span>`;
          b.onclick = () => { T.ensureAudio(); T.audio.click(); window.GttScelte.taxi = t.id; const poi = dopo; dopo = null; chiudi(); if (poi) poi.click(); else apri("options"); };
          box.append(b);
        });
        box.querySelector(".mio")?.focus();
      }
      // La prima volta si sceglie il taxi prima di partire.
      document.querySelector("#screen-menu .menu-buttons")?.addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b || taxi !== null || /^btn-(garage|career|help|options)$/.test(b.id)) return;
        e.stopImmediatePropagation(); e.preventDefault(); T.ensureAudio(); apri("taxi"); dopo = b;
      }, true);
      return { opzioni, scelta, scorda: () => { dopo = null; } };
    },
  };
})();
