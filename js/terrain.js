// ============================================================
// RILIEVO: Udine è in pianura, ma il colle del Castello si alza di
// una trentina di metri sopra Piazza Libertà. La stessa funzione
// serve alla grafica 3D (shader) e alla fisica (salite e discese).
// Unità di gioco: 3 px per metro.
// ============================================================
(() => {
  // Il colle: altopiano piatto (il piazzale del castello) e fianchi che scendono fino alla pianura.
  // Forma e quota dal modello del terreno a 1 m della Regione FVG (IRDAT): altopiano ovale (ai x bi),
  // altezza 30 m (90 px), piede a circa 380 px est/ovest, 310 a nord e 430 a sud (verso Piazza Libertà).
  const HILLS = [{ x: 9290, y: 6380, ai: 170, bi: 105, ao: 380, boN: 310, boS: 430, rOut: 430, h: 90 }];
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const hillT = (k, x, y) => {
    const dx = x - k.x, dy = y - k.y;
    const ri = Math.hypot(dx / k.ai, dy / k.bi), ro = Math.hypot(dx / k.ao, dy / (dy > 0 ? k.boS : k.boN));
    if (ro >= 1) return 0;
    if (ri <= 1) return 1;
    const l = (ri - 1) / ((ri - 1) + (1 - ro));
    return 1 - l; // 1 sull'altopiano, 0 al piede
  };
  function heightAt(x, y) {
    let h = 0;
    for (const k of HILLS) {
      if (Math.abs(x - k.x) >= k.rOut || Math.abs(y - k.y) >= k.rOut) continue;
      const t = hillT(k, x, y);
      h += k.h * (0.65 * t + 0.35 * t * t * (3 - 2 * t)); // quasi lineare come il colle vero, ammorbidito agli estremi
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
${HILLS.map((k) => `  { vec2 dd = p - vec2(${f(k.x)}, ${f(k.y)}); float ri = length(vec2(dd.x / ${f(k.ai)}, dd.y / ${f(k.bi)})); float ro = length(vec2(dd.x / ${f(k.ao)}, dd.y / (dd.y > 0.0 ? ${f(k.boS)} : ${f(k.boN)})));
    float t = ro >= 1.0 ? 0.0 : (ri <= 1.0 ? 1.0 : 1.0 - (ri - 1.0) / ((ri - 1.0) + (1.0 - ro))); h += ${f(k.h)} * (0.65 * t + 0.35 * t * t * (3.0 - 2.0 * t)); }`).join("\n")}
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
  // Ponticello sulla roggia davanti alla Pizzeria da Mario: lo disegna js/luoghi3d.js.
  BRIDGES.push({ name: "Ponticello di Mario", small: true, w: 17, pts: [{ x: 13553.6, y: 13478.4 }, { x: 13584.6, y: 13464.4 }], cum: [0, 34], len: 34, top: 1.35, minX: 13536.6, minY: 13447.4, maxX: 13601.6, maxY: 13495.4 });
  const ramp = (t) => { const u = Math.min(1, Math.min(t, 1 - t) / 0.4); return u * u * (3 - 2 * u); };
  // La rampa occupa il ponte da `da` ad `a`: prima e dopo la strada resta a terra.
  const deckHeight = (b, s) => b.top * ramp(Math.max(0, Math.min(1, (s - b.da) / (b.a - b.da))));
  // Dove un'altra strada taglia l'inizio della rampa (gli anelli delle rotatorie) l'impalcato sarebbe a mezzo metro da terra e chi
  // passa di traverso ci finirebbe dentro: lì la rampa comincia dopo l'incrocio.
  for (const b of BRIDGES) {
    b.da = 0; b.a = b.len; if (b.small) continue;
    let da = 0, a = b.len;
    for (const [, cls, w, , p, lvl] of (window.MAPDATA && window.MAPDATA.roads) || []) {
      if (lvl > 0 || /foot|path|cycle|steps|pedestrian/.test(cls)) continue;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const x0 = p[i], y0 = p[i + 1], dx = p[i + 2] - x0, dy = p[i + 3] - y0, l = Math.hypot(dx, dy);
        if (l < 1 || Math.max(x0, x0 + dx) < b.minX || Math.min(x0, x0 + dx) > b.maxX || Math.max(y0, y0 + dy) < b.minY || Math.min(y0, y0 + dy) > b.maxY) continue;
        for (let k = 0; k <= l; k += 4) for (let j = 0, x = x0 + dx * k / l, y = y0 + dy * k / l; j < b.pts.length - 1; j++) {
          const m = b.pts[j], n = b.pts[j + 1], ex = n.x - m.x, ey = n.y - m.y, e2 = ex * ex + ey * ey || 1, t = clamp01(((x - m.x) * ex + (y - m.y) * ey) / e2), e = Math.sqrt(e2);
          if (Math.hypot(x - m.x - ex * t, y - m.y - ey * t) > b.w / 2 || Math.abs(dx * ex + dy * ey) / (l * e) > 0.8) continue;
          const s = b.cum[j] + t * e, h = deckHeight(b, s);
          if (h <= 0.05 || h > 9) continue;
          if (s < b.len / 2) da = Math.max(da, s + w / 2 + 4); else a = Math.min(a, s - w / 2 - 4);
        }
      }
    }
    if (da < b.len * 0.3) b.da = da;
    if (b.len - a < b.len * 0.3) b.a = a;
  }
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
        best = { id: i, small: b.small, d, cx, cy, w: b.w, h: deckHeight(b, s), dhds: (deckHeight(b, s + 1) - deckHeight(b, s - 1)) / 2, tx: dx / l, ty: dy / l };
      }
    }
    return best;
  }
  // Aggiorna lo stato di un veicolo: sale sul ponte dalla rampa (non da sotto) e ne scende alla fine.
  function track(e, dt) {
    const d = deckAt(e.x, e.y,e.onBridge?e.deck?.id:undefined);
    if (e.onBridge) { if (!d) e.onBridge = false; }
    else if (d && d.h < 1.2 && Math.abs(Math.cos(e.angle)*d.tx+Math.sin(e.angle)*d.ty)>.72) e.onBridge = true;
    const target = e.onBridge && d ? d.h : 0;
    e.lift = target;
    e.deck = e.onBridge ? d : null;
  }
  // Pendenza totale sotto un veicolo: colle + rampa del ponte.
  function slopeOf(e) {
    const g = gradient(e.x, e.y);
    const m = Math.hypot(g.x, g.y); if (m > 0.36) { g.x *= 0.36 / m; g.y *= 0.36 / m; } // il colle vero è ripido: la fisica ne sente al massimo come prima
    if (e.onBridge && e.deck) { g.x += e.deck.dhds * e.deck.tx; g.y += e.deck.dhds * e.deck.ty; }
    return g;
  }
  const roadLift = (road, x, y) => { if (!road || !(road.lvl > 0)) return 0; const d = deckAt(x, y, road.lvl - 1); return d ? d.h : 0; };
  window.Terrain = { HILLS, heightAt, gradient, maxNear, overlaps, glsl, BRIDGES, ramp, deckHeight, deckAt, track, slopeOf, roadLift };
})();
