// ============================================================
// COMANDI TOUCH (iPhone e altri schermi tattili).
// I pulsanti simulano i tasti che il gioco già ascolta.
// Si attiva sui dispositivi touch oppure con ?touch=1.
// ============================================================
(function () {
  "use strict";
  const forced = new URLSearchParams(location.search).get("touch") === "1";
  const touch = forced || /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 0 && (matchMedia("(any-pointer: coarse)").matches ||
      matchMedia("(pointer: coarse)").matches || navigator.platform==="MacIntel"));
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
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault(); b.setPointerCapture(e.pointerId);
        // Safari grants media playback on touch release.
        if(code!=="KeyR"&&code!=="KeyP")press(code,b);
      });
      if(code==="KeyP")b.addEventListener("pointerup",()=>{
        // Il pulsante di gioco può soltanto mettere in pausa; Riprendi ha un suo comando.
        releaseAll();
        window.TaxiGame?.pauseGame();
      });
      if(code==="KeyR")b.addEventListener("pointerup",()=>{
        window.TaxiGame?.ensureAudio();
        press(code,b);
      });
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
  const mission = group("t-mission", [["KeyX", "AZIONE", "small", "Parla, compra, lancia il razzo o riscuoti"], ["KeyY", "CONSEGNA", "small", "Ritira o consegna la pellicola"], ["KeyG", "FERMA", "small mezzo", "Ferma o prendi il mezzo vicino"]]);
  // A piedi: tenendo premuto "avanti" per 3 secondi l'omino inizia a correre (finché non si rilascia).
  const fwdBtn = walk.querySelector('[aria-label="Avanti"]');
  let runT = 0;
  fwdBtn.addEventListener("pointerdown", () => {
    clearTimeout(runT);
    runT = setTimeout(() => { if (held.has("ArrowUp")) { press("ShiftLeft", fwdBtn); fwdBtn.classList.add("running"); navigator.vibrate?.(30); } }, 3000);
  });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) fwdBtn.addEventListener(ev, () => { clearTimeout(runT); release("ShiftLeft"); fwdBtn.classList.remove("running"); });
  const top = group("t-top", [["KeyC", "VISTA", "small only3d", "Cambia visuale"], ["KeyR", "RADIO", "small", "Cambia stazione"], ["KeyM", "MAPPA", "small", "Stradario"], ["KeyP", "II", "small", "Pausa"]]);
  const more=document.createElement("button");
  more.className="t-btn small only3d";more.textContent="AUTO";
  more.setAttribute("aria-expanded","false");top.append(more);
  const list=(cls,items)=>group(cls,items.map(([code,label])=>[code,label,"small",label]));
  const car=list("t-tools",[
    ["KeyU","Portiere"],["KeyV","Finestrino"],["KeyH","Cofano"],["KeyB","Bagagliaio"],
    ["KeyJ","Freccia sx"],["KeyK","4 frecce"],["KeyL","Freccia dx"],["KeyI","Lavaggio"],["KeyO","Foto"]
  ]);
  const footTools=list("t-tools t-mezzi",[["KeyG","Ferma / ruba mezzo"],["KeyT","Recupera taxi"]]);
  const entry=list("t-entry",[["KeyN","Entra"],["KeyQ","Parata"]]);
  const moves=list("t-moves",[["Space","Salta"],["KeyV","Abbassati"]]);
  const goods=list("t-goods",Array.from({length:5},(_,i)=>["Digit"+(i+1),String(i+1)]));
  const photo=list("t-photo",[["Minus","−"],["Equal","+"],["KeyF","Filtro"],["KeyA","Fuoco"],["KeyT","Ora"],["Enter","Salva"],["KeyO","Esci"]]);
  let expanded=false;
  function tools(open){
    expanded=open;more.setAttribute("aria-expanded",String(open));
    app.classList.toggle("tools-open",open);
    car.classList.toggle("hidden",!open||mode!=="drive");
    footTools.classList.toggle("hidden",!open||mode!=="foot");
  }
  more.onclick=()=>tools(!expanded);
  for(const panel of [car,footTools])panel.addEventListener("pointerup",()=>tools(false));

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
    const G=T._debug.G,bars=window.taxi3d?.bars,inside=bars?.inside();
    const next=app.classList.contains("gtt-photo")?"photo":T.state!=="playing"?"off":
      inside?.room?"room":bars?.exploring?"explore":inside?"off":G.onFoot?"foot":"drive";
    const free=next==="foot"&&!!G.run?.free&&!G.run.visitLabel;
    moves.classList.toggle("hidden",!free||expanded||!!G.run?.free?.down);
    const posture=G.run?.free?.crouch?"Alzati":"Abbassati";
    if(moves.lastChild.textContent!==posture){
      moves.lastChild.textContent=posture;moves.lastChild.setAttribute("aria-label",posture);
    }
    const actions=next==="foot"||next==="room"?bars?.touchActions():null;
    const items=actions?.items||[];
    goods.classList.toggle("hidden",!items.length);
    for(const [i,b] of [...goods.children].entries()){
      b.hidden=!items[i];
      if(items[i]&&b.textContent!==items[i]){b.textContent=items[i];b.setAttribute("aria-label",items[i]);}
    }
    entry.children[0].hidden=!(actions?.entry||next==="explore");
    const entryTitle=next==="explore"?"Al banco":actions?.entry?"Entra · "+actions.entry:"Entra";
    if(entry.children[0].textContent!==entryTitle)entry.children[0].textContent=entryTitle;
    entry.children[1].hidden=!actions?.guard;
    entry.classList.toggle("hidden",!actions?.entry&&!actions?.guard&&next!=="explore");
    const alarm=next==="drive"&&G.run?.free?window.taxi3d?.mezzo?.()||"":""; // lampeggianti e sirena di un mezzo di servizio rubato
    mission.classList.toggle("hidden",!(free&&!items.length||alarm)||expanded);
    mission.children[0].hidden=mission.children[1].hidden=!!alarm;
    const ride=free?window.taxi3d?.mezzo?.()||"":alarm,rideButton=mission.children[2];
    rideButton.hidden=!ride;
    if(ride&&rideButton.textContent!==ride){rideButton.textContent=ride;rideButton.setAttribute("aria-label",ride);}
    more.hidden=!free&&(next!=="drive"||!!G.run?.free?.ride);
    if(more.hidden&&expanded)tools(false);
    document.documentElement.classList.toggle("has3d", !!window.taxi3d);
    if(next==="foot"&&next===mode){
      const held=free?G.run.free.equipped:0,armed=held>=5,label=armed?held===5?"FUOCO":"LANCIA":"PUGNO",b=walk.children[0];
      if(b.textContent!==label){b.textContent=label;b.setAttribute("aria-label",armed?held===5?"Lancia il missile":"Lancia":"Dai un pugno");}
    }
    if (next === mode) return;
    mode = next; releaseAll();tools(false);
    more.textContent=next==="foot"?"MEZZI":"AUTO";
    photo.classList.toggle("hidden",next!=="photo");
    for(const panel of [top,steer])panel.classList.toggle("hidden",next==="photo");
    root.classList.toggle("hidden", next === "off");
    drive.classList.toggle("hidden", next !== "drive");
    walk.classList.toggle("hidden", !["foot","room","explore"].includes(next));
    walk.children[0].hidden=next==="explore";
    walk.children[0].textContent=next==="room"?"VIDEO":"PUGNO";
    walk.children[0].setAttribute("aria-label",next==="room"?"Schermo":"Dai un pugno");
    walk.children[1].textContent=inside?"ESCI":"E";
    walk.children[1].setAttribute("aria-label",inside?"Esci":"Parla, entra o torna al taxi");
  }, 150);
})();
