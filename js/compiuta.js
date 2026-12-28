// La scritta «Missione compiuta»: esce a ogni lavoro portato a termine; chi è lontano dal taxi poi viene mandato a riprenderlo.
(function () {
  let el = null, t = 0;
  window.GttCompiuta = function () {
    const T = window.TaxiGame;
    if (!el) {
      el = document.createElement("img");
      el.src = "assets/missione.webp"; el.alt = "Missione compiuta!";
      el.style.cssText = "position:fixed;left:50%;top:38%;width:min(60vw,720px);transform:translate(-50%,-50%);z-index:40;pointer-events:none;transition:opacity .35s,transform .35s";
    }
    clearTimeout(t);
    el.style.opacity = "0"; el.style.transform = "translate(-50%,-50%) scale(1.12)";
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.opacity = "1"; el.style.transform = "translate(-50%,-50%) scale(1)"; }));
    t = setTimeout(() => {
      el.remove();
      const G = T?._debug.G;
      if (G?.state === "playing" && G.run?.free?.ride) T.toast("Ora torna a recuperare il tuo taxi.", "info", 6000);
    }, 5000);
  };
})();
