// Musica del menu principale: audio/menu.m4a (ricavata da dub.flac) in loop mentre il gioco è nel menu.
// Parte al primo tocco o tasto (limite dei browser), si dissolve quando inizia un turno e rispetta il tasto muto.
(() => {
  const el = new Audio("audio/menu.m4a");
  el.loop = true; el.preload = "auto"; el.playsInline = true; el.volume = 0;
  const MAX = 0.5;
  let unlocked = false, want = false;
  const T = () => window.TaxiGame, state = () => T() && T()._debug && T()._debug.G && T()._debug.G.state;
  const muted = () => { try { return !!(T() && T().save && T().save.muted); } catch (e) { return false; } };
  const unlock = () => { unlocked = true; tick(); };
  for (const ev of ["pointerdown", "keydown", "touchstart"]) addEventListener(ev, unlock, { once: false, passive: true });
  function tick() {
    want = unlocked && state() === "menu" && !muted() && !document.hidden;
    if (want) {
      if (el.paused) { const p = el.play(); if (p && p.catch) p.catch(() => { unlocked = false; }); }
      el.volume = Math.min(MAX, el.volume + 0.03);
    } else if (!el.paused) {
      // iOS may ignore HTMLMediaElement.volume: never rely on a fade to stop.
      const next = Math.max(0, el.volume - 0.06);
      el.volume = next;
      if (next <= 0.001 || el.volume > next + 0.001 || window.TAXI_TOUCH) el.pause();
    }
  }
  window.TaxiMenuMusic = el;
  setInterval(tick, 100);
})();
