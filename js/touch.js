// ============================================================
// COMANDI TOUCH (iPhone e altri schermi tattili).
// I pulsanti simulano i tasti che il gioco già ascolta.
// Si attiva sui dispositivi touch oppure con ?touch=1.
// ============================================================
(function () {
  "use strict";
  const forced = new URLSearchParams(location.search).get("touch") === "1";
  const touch = forced || (matchMedia("(pointer: coarse)").matches && navigator.maxTouchPoints > 0);
  window.TAXI_TOUCH = touch;
  if ("serviceWorker" in navigator && (location.protocol === "https:"||["localhost","127.0.0.1"].includes(location.hostname)))
    navigator.serviceWorker.register("sw.js").catch(() => {});
  if (!touch) return;
  document.documentElement.classList.add("touch");

  const held = new Map(); // code -> pulsante che lo tiene premuto
  const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  function press(code, el) { if (held.has(code)) return; held.set(code, el); el.classList.add("on"); send("keydown", code); }
  function release(code) { const el = held.get(code); if (!el) return; held.delete(code); el.classList.remove("on"); send("keyup", code); }
  const releaseAll = () => [...held.keys()].forEach(release);

  const app = document.getElementById("app");
  const root = document.createElement("div");
  root.id = "touch"; root.className = "hidden";
  app.append(root);
  function group(cls, buttons) {
    const g = document.createElement("div"); g.className = "t-group " + cls;
    for (const [code, label, extra, name] of buttons) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "t-btn " + (extra || ""); b.textContent = label; b.setAttribute("aria-label", name);
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(code, b); });
      for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, () => release(code));
      b.addEventListener("contextmenu", (e) => e.preventDefault());
      g.append(b);
    }
    root.append(g);
    return g;
  }
  const steer = group("t-left", [["ArrowLeft", "◀", "big", "Sinistra"], ["ArrowRight", "▶", "big", "Destra"]]);
  const drive = group("t-right", [["Space", "📣", "small", "Clacson, tieni premuto per il freno a mano"], ["KeyE", "E", "small only3d", "Scendi dal taxi"],
    ["ArrowDown", "FRENO", "big brake", "Freno e retromarcia"], ["ArrowUp", "GAS", "big gas", "Acceleratore"]]);
  const walk = group("t-right walk", [["KeyF", "PUGNO", "small punch", "Dai un pugno"], ["KeyE", "E", "small act", "Parla, entra o torna al taxi"],
    ["ArrowDown", "▼", "big", "Indietro"], ["ArrowUp", "▲", "big", "Avanti"]]);
  // A piedi: tenendo premuto "avanti" per 3 secondi l'omino inizia a correre (finché non si rilascia).
  const fwdBtn = walk.querySelector('[aria-label="Avanti"]');
  let runT = 0;
  fwdBtn.addEventListener("pointerdown", () => {
    clearTimeout(runT);
    runT = setTimeout(() => { if (held.has("ArrowUp")) { press("ShiftLeft", fwdBtn); fwdBtn.classList.add("running"); navigator.vibrate?.(30); } }, 3000);
  });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) fwdBtn.addEventListener(ev, () => { clearTimeout(runT); release("ShiftLeft"); fwdBtn.classList.remove("running"); });
  const top = group("t-top", [["KeyC", "VISTA", "small only3d", "Cambia visuale"], ["KeyR", "RADIO", "small", "Cambia stazione"], ["KeyM", "MAPPA", "small", "Stradario"], ["KeyP", "II", "small", "Pausa"]]);

  const rotate = document.createElement("div");
  rotate.className = "rotate-note"; rotate.textContent = "Gira il telefono in orizzontale ↻";
  app.append(rotate);
  document.getElementById("minimap-wrap")?.addEventListener("click", () => { send("keydown", "KeyM"); send("keyup", "KeyM"); });
  // Su iOS l'audio si sblocca al termine del tocco.
  document.addEventListener("touchend", () => window.TaxiGame?.ensureAudio(), { passive: true });
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    releaseAll();
    if (window.TaxiGame?.state === "playing") { send("keydown", "KeyP"); send("keyup", "KeyP"); }
  });

  let mode = "";
  setInterval(() => {
    const T = window.TaxiGame;
    if (!T) return;
    const G = T._debug.G, inBar = document.querySelector(".inside-bar");
    const next = T.state !== "playing" || inBar ? "off" : G.onFoot ? "foot" : "drive";
    document.documentElement.classList.toggle("has3d", !!window.taxi3d);
    if (next === mode) return;
    mode = next; releaseAll();
    root.classList.toggle("hidden", next === "off");
    drive.classList.toggle("hidden", next !== "drive");
    walk.classList.toggle("hidden", next !== "foot");
  }, 150);
})();
