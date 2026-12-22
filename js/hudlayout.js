// Riquadri in alto al centro (evento, obiettivo della guida libera, messaggi): occupano solo
// lo spazio libero fra tassametro e minimappa e si impilano, senza coprirsi. Solo su computer.
(() => {
  "use strict";
  if (window.TAXI_TOUCH) return;
  const GAP = 14, get = id => document.getElementById(id);
  const shown = el => el && el.offsetParent !== null && getComputedStyle(el).visibility !== "hidden" && el.getBoundingClientRect().height > 0;
  function set(el, key, value) { if (el.style[key] !== value) el.style[key] = value; }
  function layout() {
    const left = get("hud-leftcol"), right = get("hud-right"), goal = get("free-goal"), event = get("city-event"), toasts = get("toasts");
    const stacked = innerWidth > 800 && shown(goal) && shown(left);
    if (!stacked) {
      for (const el of [event, toasts]) if (el?.dataset.stacked) {
        delete el.dataset.stacked;
        for (const k of ["left", "top", "width", "maxWidth"]) el.style[k] = "";
      }
      return;
    }
    const a = left.getBoundingClientRect(), b = shown(right) ? right.getBoundingClientRect() : { left: innerWidth };
    const from = a.right + GAP, to = b.left - GAP;
    if (to - from < 180) return;
    const centre = (from + to) / 2, room = to - from;
    let y = Math.max(10, a.top);
    // Con "zoom" le misure in stile vanno divise per il fattore di ingrandimento.
    for (const el of [event, goal, toasts]) {
      if (!el) continue;
      const zoom = parseFloat(getComputedStyle(el).zoom) || 1;
      el.dataset.stacked = "1";
      set(el, "left", (centre / zoom).toFixed(1) + "px");
      set(el, "top", (y / zoom).toFixed(1) + "px");
      set(el, "maxWidth", (room / zoom).toFixed(1) + "px");
      if (el === toasts) set(el, "width", (room / zoom).toFixed(1) + "px");
      if (el === goal) { set(el, "width", "max-content"); set(el, "boxSizing", "border-box"); }
      if (el !== toasts && shown(el)) y = el.getBoundingClientRect().bottom + 8;
    }
  }
  setInterval(layout, 250);
  addEventListener("resize", layout);
})();
