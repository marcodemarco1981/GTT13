(function () {
  const active = new URLSearchParams(location.search).get("view") === "3d";
  const link = document.createElement("a");
  link.className = "btn btn-small";
  link.href = active ? "index.html" : "index.html?view=3d";
  link.textContent = active ? "TORNA AL 2D" : "PROVA IL 3D";
  document.querySelector(".menu-foot").prepend(link);
  if (active) {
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
    painted().then(() => import("./view3d.js?v=224")).then(painted).then(painted).then(closeBoot).catch(error => {
      closeBoot();
      console.error("Avvio 3D:", error);
      const canvas = document.getElementById("world3d");
      if (canvas) canvas.remove();
      document.documentElement.classList.remove("view3d");
      document.getElementById("game").style.removeProperty("display");
      link.textContent = "3D NON DISPONIBILE · TORNA AL 2D";
    });
  }
})();
