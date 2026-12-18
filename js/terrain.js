// ============================================================
// RILIEVO: Udine è in pianura, ma il colle del Castello si alza di
// una ventina di metri sopra Piazza Libertà. La stessa funzione
// serve alla grafica 3D (shader) e alla fisica (salite e discese).
// Unità di gioco: 3 px per metro.
// ============================================================
(() => {
  // Il colle: cima piatta (il piazzale del castello) e fianchi morbidi.
  const HILLS = [{ x: 9290, y: 6390, rIn: 110, rOut: 410, h: 62 }];
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  function heightAt(x, y) {
    let h = 0;
    for (const k of HILLS) {
      const d = Math.hypot(x - k.x, y - k.y);
      if (d >= k.rOut) continue;
      const t = 1 - clamp01((d - k.rIn) / (k.rOut - k.rIn));
      h += k.h * t * t * (3 - 2 * t);
    }
    return h;
  }
  // Pendenza (metri di quota per metro di strada) lungo x e y.
  function gradient(x, y) {
    const e = 4;
    return { x: (heightAt(x + e, y) - heightAt(x - e, y)) / (2 * e), y: (heightAt(x, y + e) - heightAt(x, y - e)) / (2 * e) };
  }
  // Quota massima possibile in un cerchio: serve a non scartare per errore gli oggetti in vista.
  function maxNear(x, y, r) {
    let h = 0;
    for (const k of HILLS) if (Math.hypot(x - k.x, y - k.y) - r < k.rOut) h += k.h;
    return h;
  }
  function overlaps(minX, minY, maxX, maxY) {
    return HILLS.some((k) => maxX > k.x - k.rOut && minX < k.x + k.rOut && maxY > k.y - k.rOut && minY < k.y + k.rOut);
  }
  const f = (n) => n.toFixed(3);
  const glsl = () => `float hillH(vec2 p) {
  float h = 0.0;
${HILLS.map((k) => `  { float d = length(p - vec2(${f(k.x)}, ${f(k.y)})); float t = 1.0 - clamp((d - ${f(k.rIn)}) / ${f(k.rOut - k.rIn)}, 0.0, 1.0); h += ${f(k.h)} * t * t * (3.0 - 2.0 * t); }`).join("\n")}
  return h;
}`;
  // ---- Ponti e cavalcavia ----
  // Il piano stradale sale con una rampa dolce, resta in quota al centro e riscende.
  // Non è nella quota del terreno (altrimenti solleverebbe anche la strada sotto):
  // chi viaggia sul ponte ha uno stato "onBridge" e una quota "lift".
  const BRIDGES = ((window.LEVELS && window.LEVELS.bridges) || []).filter((b) => b.found).map((b) => {
    const pts = [], cum = [0];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < b.p.length; i += 2) {
      pts.push({ x: b.p[i], y: b.p[i + 1] });
      if (i) cum.push(cum[cum.length - 1] + Math.hypot(b.p[i] - b.p[i - 2], b.p[i + 1] - b.p[i - 1]));
      minX = Math.min(minX, b.p[i]); maxX = Math.max(maxX, b.p[i]); minY = Math.min(minY, b.p[i + 1]); maxY = Math.max(maxY, b.p[i + 1]);
    }
    const len = cum[cum.length - 1];
    return { name: b.n, w: b.w, pts, cum, len, top: Math.min(21, 0.045 * len), minX: minX - b.w, minY: minY - b.w, maxX: maxX + b.w, maxY: maxY + b.w };
  });
  const ramp = (t) => { const u = Math.min(1, Math.min(t, 1 - t) / 0.4); return u * u * (3 - 2 * u); };
  const deckHeight = (b, s) => b.top * ramp(Math.max(0, Math.min(1, s / b.len)));
  // Punto del ponte più vicino a (x, y), se è dentro la carreggiata. `only`: indice del solo ponte da guardare.
  function deckAt(x, y, only) {
    let best = null;
    for (let i = 0; i < BRIDGES.length; i++) {
      if (only !== undefined && only !== i) continue;
      const b = BRIDGES[i];
      if (x < b.minX || x > b.maxX || y < b.minY || y > b.maxY) continue;
      for (let k = 0; k < b.pts.length - 1; k++) {
        const a = b.pts[k], c = b.pts[k + 1], dx = c.x - a.x, dy = c.y - a.y, l2 = dx * dx + dy * dy || 1;
        const t = clamp01(((x - a.x) * dx + (y - a.y) * dy) / l2);
        const cx = a.x + dx * t, cy = a.y + dy * t, d = Math.hypot(x - cx, y - cy);
        if (d > b.w / 2 + 1 || (best && d >= best.d)) continue;
        const l = Math.sqrt(l2), s = b.cum[k] + t * l;
        best = { id: i, d, cx, cy, w: b.w, h: deckHeight(b, s), dhds: (deckHeight(b, s + 1) - deckHeight(b, s - 1)) / 2, tx: dx / l, ty: dy / l };
      }
    }
    return best;
  }
  // Aggiorna lo stato di un veicolo: sale sul ponte dalla rampa (non da sotto) e ne scende alla fine.
  function track(e, dt) {
    const d = deckAt(e.x, e.y);
    if (e.onBridge) { if (!d) e.onBridge = false; }
    else if (d && d.h < 2.5) e.onBridge = true;
    const target = e.onBridge && d ? d.h : 0;
    e.lift = e.lift === undefined ? target : e.lift + (target - e.lift) * Math.min(1, dt * 12);
    e.deck = e.onBridge ? d : null;
  }
  // Pendenza totale sotto un veicolo: colle + rampa del ponte.
  function slopeOf(e) {
    const g = gradient(e.x, e.y);
    if (e.onBridge && e.deck) { g.x += e.deck.dhds * e.deck.tx; g.y += e.deck.dhds * e.deck.ty; }
    return g;
  }
  const roadLift = (road, x, y) => { if (!road || !(road.lvl > 0)) return 0; const d = deckAt(x, y, road.lvl - 1); return d ? d.h : 0; };
  window.Terrain = { HILLS, heightAt, gradient, maxNear, overlaps, glsl, BRIDGES, ramp, deckHeight, deckAt, track, slopeOf, roadLift };
})();
