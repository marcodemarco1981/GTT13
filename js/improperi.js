// Gli improperi: voce del sistema e scritta sopra chi li dice. Situazioni: s passante che si scansa, i investito,
// a autista urtato, k auto in sosta toccata, h gente urtata a piedi.
(function () {
  const FRASI = {
  "s": [
    "Mandi, sta atent!",
    "Attento!",
    "Ma guarda dove vai, dio cane!",
    "Oh, piano!",
    "Diocan!",
    "Vai a fanculo!",
    "Atu le patent o le tesere dal circolo?",
    "Rallenta, coglione!",
    "Ma dove vai, cudumar?"
  ],
  "i": [
    "Ahi!",
    "Ma sei matto?",
    "Aiuto!",
    "Orcocan, la mia schiena!",
    "Sei proprio un coglione!",
    "Ma chi ti ha dato la patente?",
    "Bastardo!",
    "Mi hai rotto anche gli occhiali!"
  ],
  "a": [
    "Chiamo i vigili!",
    "Ma dove guardi!",
    "Sveglia!",
    "Ma sei in balla o cosa?",
    "Coglione, la macchina nuova!",
    "Fio di troia, il paraurti!",
    "Torna a scuola guida, coglione!",
    "Paghi tutto, eh, paghi tutto!"
  ],
  "k": [
    "Oh, quella è la mia!",
    "Ma sei orbo?",
    "Ho visto tutto, stronzo!",
    "La finisci di giocare agli autoscontri?"
  ],
  "h": [
    "Oh, ma ci vedi?",
    "E levati dal cazzo!",
    "Permesso si dice, sai?",
    "Ce robis!",
    "Vuoi botte?"
  ]
};
  const ultima = {}, attesa = {}, urla = [];
  let detto = 0, prima = null;
  function grida(cat, x, y) {
    const T = window.TaxiGame, W = window.taxi3d, lista = FRASI[cat], ora = performance.now();
    if (!T || !lista || ora - detto < 250 || urla.some(u => u.fine - ora > 1000 && Math.hypot(u.x - x, u.y - y) < 20)) return;
    if (W && Math.hypot(W.camera.position.x - x, W.camera.position.z - y) > 350) return;
    let n = Math.random() * lista.length | 0;
    if (n === ultima[cat]) n = (n + 1) % lista.length;
    ultima[cat] = n; detto = ora; T.say(lista[n]);
    const el = document.createElement("div");
    el.textContent = lista[n];
    el.style.cssText = "position:fixed;z-index:30;pointer-events:none;transform:translate(-50%,-100%);white-space:nowrap;background:rgba(12,14,18,.86);color:#f2f2ea;font:700 15px system-ui,sans-serif;padding:5px 10px;border-radius:8px;display:none";
    document.body.appendChild(el);
    urla.push({ el, x, y, fine: ora + 2400 });
    if (urla.length > 3) urla.shift().el.remove();
  }
  // Distanza da un'auto in sosta, vista come un rettangolo.
  function toccata(W, x, y, r) {
    return W.parkedCars.find(a => {
      const dx = x - a.x, dz = y - a.z;
      if (Math.abs(dx) > 40 || Math.abs(dz) > 40) return false;
      const c = Math.cos(a.yaw), s = Math.sin(a.yaw);
      return Math.abs(dx * c - dz * s) < 9.8 * a.s + r && Math.abs(dx * s + dz * c) < 4.25 * a.s + r;
    });
  }
  function frame() {
    requestAnimationFrame(frame);
    const T = window.TaxiGame, W = window.taxi3d, G = T?._debug.G, ora = performance.now();
    for (let i = urla.length - 1; i >= 0; i--) if (ora > urla[i].fine || G?.state !== "playing") urla.splice(i, 1)[0].el.remove();
    if (!W || G?.state !== "playing") { prima = null; return; }
    if (urla.length) {
      const box = W.renderer.domElement.getBoundingClientRect(), v = W.camera.position.clone();
      for (const u of urla) {
        v.set(u.x, 12 + (window.Terrain?.heightAt(u.x, u.y) || 0), u.y).project(W.camera);
        const si = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
        u.el.style.display = si ? "block" : "none";
        if (si) { u.el.style.left = box.left + (v.x + 1) / 2 * box.width + "px"; u.el.style.top = box.top + (1 - v.y) / 2 * box.height + "px"; }
      }
    }
    // Urti leggeri: a piedi contro gente e auto, oppure il mezzo che sfiora un'auto in sosta.
    const chi = G.onFoot ? W.foot : G.player, qui = { x: chi.x, y: chi.y, piedi: G.onFoot };
    const mosso = prima && prima.piedi === qui.piedi ? Math.hypot(qui.x - prima.x, qui.y - prima.y) : 0;
    prima = qui;
    if (mosso < 0.05 || mosso > 30) return;
    if (qui.piedi) for (const pd of G.peds) if (!(pd.down > 0) && !(attesa.gente > ora) && Math.hypot(pd.x - qui.x, pd.y - qui.y) < 5) { attesa.gente = ora + 3000; grida("h", pd.x, pd.y); }
    if (!(attesa.sosta > ora)) { const a = toccata(W, qui.x, qui.y, qui.piedi ? 2.6 : 5); if (a) { attesa.sosta = ora + 3000; grida("k", a.x, a.z); } }
  }
  window.GttImproperi = { grida, FRASI };
  requestAnimationFrame(frame);
})();
