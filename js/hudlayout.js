// HUD di computer e telefono: cruscotto con tassametro in basso, mappa tonda in alto a destra, messaggi a fumetto uno alla volta.
// Gli elementi sono quelli di index.html e degli altri moduli: qui vengono solo spostati, chi li aggiorna non cambia.
// Regola: al centro dello schermo non va nulla. Il telefono (html.touch) ha misure e posizioni proprie in fondo a css/hud.css.
(() => {
  "use strict";
  const $ = id => document.getElementById(id), hud = $("hud"), app = $("app");
  if (!hud || !app) return;
  document.documentElement.classList.add("hudb");
  const make = (id, parent, html = "") => { const e = document.createElement("div"); e.id = id; e.innerHTML = html; parent.append(e); return e; };
  const put = (to, ...nodes) => nodes.forEach(n => n && to.append(n));

  // ---- cruscotto ----
  const dash = make("dash", hud, '<div class="d-call"></div><div class="d-meter"><div class="d-foot"></div></div><div class="d-speed"><div class="d-gauge"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 78A42 42 0 1 1 82 78"/><path class="d-arc" pathLength="100" d="M18 78A42 42 0 1 1 82 78"/></svg></div><div class="d-where"><div class="d-state"></div></div></div>');
  const [call, meter, speed] = dash.children, card = $("call-card");
  card.querySelectorAll(".call-line").forEach((l, i) => l.classList.add(i ? "to" : "from"));
  put(call, card.querySelector(".call-head"), ...card.querySelectorAll(".call-line"), card.querySelector(".tip-row"), $("rivals-info"));
  meter.prepend($("income"), $("target-bar").parentNode);
  put(meter.querySelector(".d-foot"), $("target-text"), $("timer"));
  speed.querySelector(".d-gauge").append($("speed").parentNode);
  speed.querySelector(".d-where").prepend($("street-name"));
  put(speed.querySelector(".d-state"), $("rep"), $("car-cond"));
  // ---- mappa ----
  const map = make("hud-map", hud), wrap = $("minimap-wrap");
  map.append(wrap); map.append($("radio-card"));
  // ---- pile: in alto a sinistra gli obiettivi, sopra il cruscotto le azioni ----
  const notes = make("hud-notes", app), act = make("hud-act", app), warn = make("hud-warn", app), chat = make("hud-chat", app);
  chat.setAttribute("aria-live", "polite");
  put(window.TAXI_TOUCH ? notes : warn, $("police-alert"), $("zone-alert")); put(act, $("hint-bar"));
  const NOTES = ["free-goal", "request", "city-event", "free-status"], NOTE_CLASS = ["errand-chip", "practice-info", "story-chip"], ACT_CLASS = ["interact-prompt", "foot-hint"];
  function adopt() {
    for (const id of NOTES) { const e = $(id); if (e && e.parentNode !== notes) notes.append(e); }
    for (const c of NOTE_CLASS) for (const e of document.getElementsByClassName(c)) if (e.parentNode !== notes) notes.append(e);
    for (const c of ACT_CLASS) for (const e of document.getElementsByClassName(c)) if (e.parentNode !== act) act.append(e);
    const show = !hud.classList.contains("hidden");
    if (chat.hidden === show) { chat.hidden = !show; if (!show) { queue.length = 0; chat.replaceChildren(); now = null; } }
  }

  // ---- velocità ----
  const arc = dash.querySelector(".d-arc"), num = $("speed");
  new MutationObserver(() => { arc.style.strokeDashoffset = 100 - Math.min(100, (parseFloat(num.textContent) || 0) / 1.9); }).observe(num, { childList: true, characterData: true, subtree: true });
  arc.style.strokeDashoffset = 100;

  // ---- messaggi: ogni avviso diventa un fumetto con il nome di chi parla ----
  const queue = []; let now = null, timer = 0;
  const WHO = [[/^📻/u, "Radio Taxi", "#ffc93c"], [/pattugli|posto di blocco/iu, "Centrale operativa", "#5aa9ff"], [/^🚨|vigili|multa|ZTL/iu, "Vigili urbani", "#5aa9ff"], [/^(🔧|⛽)/u, "Officina", "#b9c2c9"], [/^📞/u, "Telefono", "#7be495"]];
  function sender(text, cls) {
    // chi parla è il cliente della corsa: nome suo e fumetto suo
    const name = window.TaxiGame?._debug?.G?.call?.who?.[0], plain = text.replace(/^[^\p{L}«]+/u, "");
    if (name && plain.startsWith(name)) {
      const rest = plain.slice(name.length).replace(/^[\s·:]+/u, "");
      return rest ? { from: name, text: rest.replace(/^«|»$/g, ""), color: "#7be495" } : { text: "" };
    }
    const said = /^([\p{Lu}][\p{L}'’. ]{1,24}): *(.+)$/u.exec(text.replace(/^[^\p{L}\p{N}€«]+/u, ""));
    const up = t => t.replace(/^«|»$/g, "").replace(/^\p{Ll}/u, c => c.toUpperCase());
    if (said) return { from: said[1], text: up(said[2]), color: WHO.find(w => w[1] === said[1])?.[2] || "#7be495" };
    const w = WHO.find(w => w[0].test(text));
    return { from: w ? w[1] : /\bbad\b/.test(cls) ? "Attenzione" : "Centrale", text: text.replace(/^[^\p{L}\p{N}€«+-]+/u, ""), color: w ? w[2] : /\bbad\b/.test(cls) ? "#ff7466" : /\bgood\b/.test(cls) ? "#7be495" : "#ffc93c" };
  }
  function say(m) {
    if (!m.text || now?.text === m.text || queue.some(q => q.text === m.text)) return;
    if (m.urgent) queue.unshift(m); else queue.push(m);
    while (queue.length > 4) { const i = queue.findIndex(q => !q.urgent); queue.splice(i < 0 ? queue.length - 1 : i, 1); }
    if (!now) next(); else if (m.urgent && !now.urgent) { clearTimeout(timer); next(); }
  }
  function next() {
    const m = now = queue.shift() || null, old = chat.firstElementChild;
    if (old) { old.classList.add("out"); setTimeout(() => old.remove(), 220); }
    if (!m) return;
    const b = document.createElement("div"); b.className = "bubble" + (m.urgent ? " urgent" : "");
    const face = document.createElement("i"), body = document.createElement("div"), who = document.createElement("b"), text = document.createElement("p");
    face.textContent = m.from.slice(0, 1); face.style.background = m.color; who.textContent = m.from; text.textContent = m.text; body.append(who, text);
    if (m.note) { const s = document.createElement("small"); s.textContent = m.note; body.append(s); }
    b.append(face, body); chat.append(b);
    // più messaggi in attesa: si va un po' più veloci, ma sempre leggibili
    timer = setTimeout(next, Math.max(2200, (1500 + 45 * (m.text.length + (m.note?.length || 0))) * (queue.length > 1 ? .72 : 1)));
  }
  const toasts = $("toasts");
  new MutationObserver(list => {
    for (const r of list) for (const n of r.addedNodes) if (n.classList?.contains("toast")) say({ ...sender(n.textContent.trim(), n.className), urgent: n.classList.contains("bad") });
  }).observe(toasts, { childList: true });
  // Il cliente parla quando sale; la regola della corsa sta nella stessa bolla.
  let spoken = "";
  const dot = $("call-dot");
  new MutationObserver(() => {
    if (!dot.classList.contains("carry")) { spoken = ""; return; }
    setTimeout(() => {
      const r = $("request"), line = r.querySelector(".rq-say")?.textContent || "", who = (r.querySelector(".rq-who")?.textContent || "Cliente").replace(/^[^\p{L}]+/u, "").split(" · ")[0];
      if (!line || line === spoken) return;
      spoken = line; say({ from: who, text: line.replace(/^«|»$/g, ""), note: r.querySelector(".rq-rule")?.textContent, color: "#7be495" });
    }, 350);
  }).observe(dot, { attributes: true, attributeFilter: ["class"] });
  setInterval(adopt, 300); adopt();
  window.GttHud = { say };
})();
