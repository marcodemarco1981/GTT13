// Avvio della città 3D con schermata di caricamento; se non parte spiega cosa fare.
(function () {
  {
    // Schermata di caricamento: la città 3D si costruisce in un blocco di alcuni secondi.
    // La barra anima solo "transform", così continua a muoversi anche mentre la pagina è occupata.
    const boot = document.createElement("div");
    boot.id = "boot3d";
    boot.setAttribute("role", "status");
    boot.innerHTML = '<style>#boot3d{position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#14100d;color:#ffd447;font:700 18px system-ui,sans-serif;text-align:center;padding:24px;transition:opacity .35s}#boot3d i{display:block;width:min(260px,70vw);height:8px;border-radius:4px;background:#3a3026;overflow:hidden}#boot3d i::after{content:"";display:block;width:40%;height:100%;background:#ffd447;animation:boot3d 1.1s ease-in-out infinite alternate;will-change:transform}@keyframes boot3d{from{transform:translateX(0)}to{transform:translateX(150%)}}#boot3d small{color:#d9c7a3;font-weight:400;font-size:13px}</style><div>GTT · Preparo Udine in 3D…</div><i></i><small>La prima volta può richiedere qualche secondo.</small>';
    document.body.append(boot);
    performance.mark("boot-shown");
    // due fotogrammi per far disegnare la schermata prima del blocco (con riserva se la scheda è nascosta)
    const painted = () => new Promise(done => { requestAnimationFrame(() => requestAnimationFrame(done)); setTimeout(done, 250); });
    const closeBoot = () => { performance.mark("boot-closed"); boot.style.opacity = "0"; boot.style.pointerEvents = "none"; setTimeout(() => boot.remove(), 400); };
    painted().then(() => import("./view3d.js?v=249")).then(painted).then(painted).then(closeBoot).catch(error => {
      console.error("Avvio 3D:", error);
      // Senza 3D non si gioca: si spiega il motivo e si offre di riprovare, anche con la grafica più leggera.
      let gl = null; try { gl = document.createElement("canvas").getContext("webgl2"); } catch { /* non disponibile */ }
      boot.setAttribute("role", "alert");
      boot.innerHTML = "<div>" + (gl ? "Il gioco non è riuscito a partire" : "Questo browser non riesce a mostrare la grafica 3D") + "</div><small>" +
        (gl ? "Controlla la connessione e riprova. Se succede ancora, prova la grafica leggera." : "Aggiorna il browser o attiva l’accelerazione grafica nelle sue impostazioni, poi riprova.") + "</small>";
      const button = (text, go) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = text; b.onclick = go; boot.append(b); };
      boot.style.cssText = "position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:#14100d;color:#ffd447;font:700 18px system-ui,sans-serif;text-align:center;padding:24px";
      button("Riprova", () => location.reload());
      if (gl) button("Prova con la grafica leggera", () => { location.search = "?q=low"; });
    });
  }
})();
