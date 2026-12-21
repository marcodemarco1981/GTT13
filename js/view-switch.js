(function () {
  const active = new URLSearchParams(location.search).get("view") === "3d";
  const link = document.createElement("a");
  link.className = "btn btn-small";
  link.href = active ? "index.html" : "index.html?view=3d";
  link.textContent = active ? "TORNA AL 2D" : "PROVA IL 3D";
  document.querySelector(".menu-foot").prepend(link);
  if (active) {
    import("./view3d.js?v=179").catch(error => {
      console.error("Avvio 3D:", error);
      const canvas = document.getElementById("world3d");
      if (canvas) canvas.remove();
      document.documentElement.classList.remove("view3d");
      document.getElementById("game").style.removeProperty("display");
      link.textContent = "3D NON DISPONIBILE · TORNA AL 2D";
    });
  }
})();
