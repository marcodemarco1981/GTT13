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
  const HILLS = [{ x: 9290, y: 6380, ai: 170, bi: 105, ao: 380, boN: 310, boS: 430, rOut: 430, h: 90 },
    // La collinetta al centro di piazza Primo Maggio (rilievo LiDAR FVG: alta 4 m, cima piatta di 20).
    { x: 9561, y: 5866, ai: 30, bi: 30, ao: 76, boN: 76, boS: 76, rOut: 76, h: 12 }];
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  // Il pianoro di piazzale D'Annunzio: la città a nord di viale XXIII Marzo sta circa cinque metri e mezzo sopra il viale,
  // che passa in trincea sotto il cavalcavia. Scende dolcemente verso nord, est e ovest, e in pochi metri sul viale.
  const PIANORO = { x: 11490, y: 8760, r0: 70, r1: 260, h: 17, w0: 36, w1: 130,
    viale: [[11250, 8990], [11389, 8936], [11450, 8914], [11550, 8871], [11593, 8851], [11643, 8823], [11721, 8775], [11807, 8720], [11868, 8675], [11900, 8650], [11925, 8621]] };
  const sm = (t) => { const u = clamp01(t); return u * u * (3 - 2 * u); };
  function pianoroAt(x, y) {
    const P = PIANORO, r = Math.hypot(x - P.x, y - P.y);
    if (r >= P.r1) return 0;
    let d = 1e9, lato = 0;
    for (let i = 0; i < P.viale.length - 1; i++) {
      const [ax, ay] = P.viale[i], [bx, by] = P.viale[i + 1], dx = bx - ax, dy = by - ay, t = clamp01(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), q = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      if (q < d) { d = q; lato = dx * (y - ay) - dy * (x - ax) < 0 ? 1 : -1; }
    }
    if (lato < 0) return 0;
    const largo = P.w0 + (P.w1 - P.w0) * sm((Math.abs(x - 11575) - 45) / 70);
    return P.h * sm((d - 14) / largo) * (1 - Math.max(0, r - P.r0) / (P.r1 - P.r0));
  }
  const hillT = (k, x, y) => {
    const dx = x - k.x, dy = y - k.y;
    const ri = Math.hypot(dx / k.ai, dy / k.bi), ro = Math.hypot(dx / k.ao, dy / (dy > 0 ? k.boS : k.boN));
    if (ro >= 1) return 0;
    if (ri <= 1) return 1;
    const l = (ri - 1) / ((ri - 1) + (1 - ro));
    return 1 - l; // 1 sull'altopiano, 0 al piede
  };
  // Le trincee dei sottopassi: la strada scende fra due muri, passa sotto la ferrovia e risale.
  // Ogni ramo ha il suo profilo [distanza lungo il ramo, frazione di profondità]; `gallerie` sono i tratti coperti del primo ramo.
  const TRINCEE = [
    { nome: "Viale Palmanova", fondo: 15, largo: 14.5, orlo: 16.8, box: [11360, 8910, 11550, 9335], gallerie: [[116, 223]],
      rami: [{ pts: [[11389, 8935], [11427, 9045], [11464, 9145], [11519, 9311]], profilo: [[22, 0], [116, 1], [223, 1], [330, 0]] }] },
    // In fondo a via Marsala: via della Cernaia entra proprio all'imbocco, e a nord la strada si divide in due.
    // Quote dal rilievo LiDAR della Regione FVG (1 m): la strada scende di 2 m, i binari stanno su un rilevato di 3.
    { nome: "Via Bernardo De Rubeis", fondo: 6, rilevato: 9, largo: 18, orlo: 20.5, box: [9370, 9400, 9710, 9990], gallerie: [[178, 291], [313, 374]],
      rami: [{ pts: [[9617, 9960], [9559, 9811], [9549, 9788], [9509, 9682], [9500, 9661], [9478, 9604], [9470, 9585], [9404, 9443]], profilo: [[0, 0], [160, 1], [405, 1], [545, 0]] },
        { pts: [[9470, 9585], [9471, 9570], [9444, 9494], [9441, 9480], [9444, 9464], [9457, 9446], [9470, 9439]], profilo: [[0, 1], [145, 0]] },
        { pts: [[9559, 9811], [9693, 9761]], profilo: [[0, 1], [130, 0]] }] },
    // Viale Pasolini dietro l'università, verso lo stadio: 5,6 m sotto la rotonda di piazzale Fred Pittino (rilievo LiDAR FVG).
    // Un ramo per carreggiata; la rotonda la scavalca su due impalcati (BRIDGES "Fred Pittino").
    { nome: "Viale Pier Paolo Pasolini", fondo: 17, largo: 19, orlo: 20.3, box: [930, 140, 2370, 830], gallerie: [],
      rami: [{ pts: [[954, 166], [1190, 299], [1513, 472], [1582, 507], [1637, 530], [1844, 593], [2032, 652], [2152, 705], [2213, 734], [2345, 803]], profilo: [[25, 0], [275, 0.2], [545, 0.55], [785, 0.92], [905, 1], [1025, 1], [1165, 0.75], [1305, 0.4], [1455, 0]] },
        { pts: [[1003, 225], [1505, 492], [1561, 520], [1586, 531], [1614, 542], [2026, 673], [2152, 705]], profilo: [[0, 0], [220, 0.2], [490, 0.55], [730, 0.92], [850, 1], [970, 1], [1110, 0.75], [1250, 0.4], [1400, 0]] }] },
  ];
  // Distanza lungo il ramo (s) e di lato (d).
  function ramoDove(r, x, y) {
    let d = 1e9, s = 0, c = 0;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, ay] = r.pts[i], [bx, by] = r.pts[i + 1], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), t = clamp01(((x - ax) * dx + (y - ay) * dy) / (l * l)), q = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      if (q < d) { d = q; s = c + t * l; }
      c += l;
    }
    return { s, d };
  }
  const frazione = (p, s) => { if (s <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (s <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (s - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[p.length - 1][1]; };
  function trinceaAt(x, y) {
    let h = 0;
    for (const T of TRINCEE) {
      const B = T.box;
      if (x < B[0] || x > B[2] || y < B[1] || y > B[3]) continue;
      for (const r of T.rami) { const { s, d } = ramoDove(r, x, y); h = Math.max(h, T.fondo * frazione(r.profilo, s) * clamp01((T.orlo - d) / (T.orlo - T.largo))); }
    }
    return h;
  }
  // Il terrapieno a nord-est del cavalcavia Pertini (rilievo LiDAR FVG): l'impalcato arriva a quasi 6 m e scende a terra in 100 m.
  const RILEVATO = { pts: [[6501, 3243], [6592, 3164], [6728, 3047]], h: 17, largo: 14, orlo: 17, lungo: 290, box: [6470, 3020, 6760, 3275] };
  function rilevatoAt(x, y) {
    const R = RILEVATO, B = R.box;
    if (x < B[0] || x > B[2] || y < B[1] || y > B[3]) return 0;
    const [ax, ay] = R.pts[0], [bx, by] = R.pts[1], avanti = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / Math.hypot(bx - ax, by - ay);
    const { s, d } = ramoDove(R, x, y);
    const t = clamp01(s / R.lungo);
    return R.h * (1 - t * t * (3 - 2 * t)) * clamp01((R.orlo - d) / (R.orlo - R.largo)) * clamp01((avanti + 4) / 4);
  }
  function heightAt(x, y) {
    let h = 0;
    for (const k of HILLS) {
      if (Math.abs(x - k.x) >= k.rOut || Math.abs(y - k.y) >= k.rOut) continue;
      const t = hillT(k, x, y);
      h += k.h * (0.65 * t + 0.35 * t * t * (3 - 2 * t)); // quasi lineare come il colle vero, ammorbidito agli estremi
    }
    return h + pianoroAt(x, y) + rilevatoAt(x, y) - trinceaAt(x, y);
  }
  // Pendenza (metri di quota per metro di strada) lungo x e y.
  function gradient(x, y) {
    const e = 4;
    return { x: (heightAt(x + e, y) - heightAt(x - e, y)) / (2 * e), y: (heightAt(x, y + e) - heightAt(x, y - e)) / (2 * e) };
  }
  // Quota massima possibile in un cerchio: serve a non scartare per errore gli oggetti in vista.
  function maxNear(x, y, r) {
    // Chiamata migliaia di volte a fotogramma: distanze al quadrato, niente Math.hypot.
    let h = 0, dx, dy, d;
    for (let i = 0; i < HILLS.length; i++) { const k = HILLS[i]; dx = x - k.x; dy = y - k.y; d = k.rOut + r; if (dx * dx + dy * dy < d * d) h += k.h; }
    dx = x - PIANORO.x; dy = y - PIANORO.y; d = PIANORO.r1 + r; if (dx * dx + dy * dy < d * d) h += PIANORO.h;
    dx = x - 6615; dy = y - 3150; d = 220 + r; if (dx * dx + dy * dy < d * d) h += RILEVATO.h;
    return h;
  }
  function overlaps(minX, minY, maxX, maxY) {
    return (maxX > RILEVATO.box[0] && minX < RILEVATO.box[2] && maxY > RILEVATO.box[1] && minY < RILEVATO.box[3]) || TRINCEE.some((T) => maxX > T.box[0] && minX < T.box[2] && maxY > T.box[1] && minY < T.box[3]) || (maxX > PIANORO.x - PIANORO.r1 && minX < PIANORO.x + PIANORO.r1 && maxY > PIANORO.y - PIANORO.r1 && minY < PIANORO.y + PIANORO.r1) || HILLS.some((k) => maxX > k.x - k.rOut && minX < k.x + k.rOut && maxY > k.y - k.rOut && minY < k.y + k.rOut);
  }
  const f = (n) => n.toFixed(3);
  const glslPianoro = () => {
    const P = PIANORO;
    return `  { float r = length(p - vec2(${f(P.x)}, ${f(P.y)})); if (r < ${f(P.r1)}) { float d = 1e9; float lato = 0.0; vec2 a; vec2 v; float q;
${P.viale.slice(1).map((b, i) => { const a = P.viale[i]; return `    a = vec2(${f(a[0])}, ${f(a[1])}); v = vec2(${f(b[0] - a[0])}, ${f(b[1] - a[1])}); q = length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0)); if (q < d) { d = q; lato = v.x * (p.y - a.y) - v.y * (p.x - a.x) < 0.0 ? 1.0 : 0.0; }`; }).join("\n")}
    float largo = mix(${f(P.w0)}, ${f(P.w1)}, smoothstep(45.0, 115.0, abs(p.x - 11575.0)));
    h += lato * ${f(P.h)} * smoothstep(14.0, 14.0 + largo, d) * (1.0 - max(0.0, r - ${f(P.r0)}) / ${f(P.r1 - P.r0)}); } }`;
  };
  const glslTrincea = () => TRINCEE.map((T) => `  if (p.x > ${f(T.box[0])} && p.x < ${f(T.box[2])} && p.y > ${f(T.box[1])} && p.y < ${f(T.box[3])}) { float scava = 0.0;
${T.rami.map((r) => { let c = 0; const P = r.profilo;
    return `    { float d = 1e9; float s = 0.0; vec2 a; vec2 v; float t; float q;
${r.pts.slice(1).map((b, i) => { const a = r.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c0 = c; c += l; return `      a = vec2(${f(a[0])}, ${f(a[1])}); v = vec2(${f(b[0] - a[0])}, ${f(b[1] - a[1])}); t = clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0); q = length(p - a - v * t); if (q < d) { d = q; s = ${f(c0)} + t * ${f(l)}; }`; }).join("\n")}
      float k = s <= ${f(P[0][0])} ? ${f(P[0][1])} : ${P.slice(1).map((q, i) => `s <= ${f(q[0])} ? mix(${f(P[i][1])}, ${f(q[1])}, (s - ${f(P[i][0])}) / ${f(q[0] - P[i][0])}) : `).join("")}${f(P[P.length - 1][1])};
      scava = max(scava, ${f(T.fondo)} * k * clamp((${f(T.orlo)} - d) / ${f(T.orlo - T.largo)}, 0.0, 1.0)); }`; }).join("\n")}
    h -= scava; }`).join("\n");
  const glslRilevato = () => { const R = RILEVATO, B = R.box, [ax, ay] = R.pts[0], [bx, by] = R.pts[1], l = Math.hypot(bx - ax, by - ay); let c = 0;
    return `  if (p.x > ${f(B[0])} && p.x < ${f(B[2])} && p.y > ${f(B[1])} && p.y < ${f(B[3])}) { float d = 1e9; float s = 0.0; vec2 a; vec2 v; float t; float q;
${R.pts.slice(1).map((n, i) => { const m = R.pts[i], len = Math.hypot(n[0] - m[0], n[1] - m[1]), c0 = c; c += len; return `    a = vec2(${f(m[0])}, ${f(m[1])}); v = vec2(${f(n[0] - m[0])}, ${f(n[1] - m[1])}); t = clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0); q = length(p - a - v * t); if (q < d) { d = q; s = ${f(c0)} + t * ${f(len)}; }`; }).join("\n")}
    float k = clamp(s / ${f(R.lungo)}, 0.0, 1.0); float avanti = dot(p - vec2(${f(ax)}, ${f(ay)}), vec2(${f((bx - ax) / l)}, ${f((by - ay) / l)}));
    h += ${f(R.h)} * (1.0 - k * k * (3.0 - 2.0 * k)) * clamp((${f(R.orlo)} - d) / ${f(R.orlo - R.largo)}, 0.0, 1.0) * clamp((avanti + 4.0) / 4.0, 0.0, 1.0); }`; };
  const glsl = () => `float hillH(vec2 p) {
  float h = 0.0;
${glslPianoro()}
${glslTrincea()}
${glslRilevato()}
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
  // La rotonda di piazzale Fred Pittino resta a quota zero: due impalcati sopra la trincea di viale Pasolini.
  for (const [n, q] of [["ovest", [1784,513,1769,523,1753,540,1742,558,1736,572,1732,594,1732,608,1734,620,1743,646,1750,659]], ["est", [1880,510,1899,522,1915,537,1926,554,1930,562,1934,573,1938,594,1936,621,1933,633,1923,654,1917,664,1905,676,1897,683]]]) {
    const pts = [], cum = [0];
    for (let i = 0; i < q.length; i += 2) { pts.push({ x: q[i], y: q[i + 1] }); if (i) cum.push(cum[cum.length - 1] + Math.hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1])); }
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    BRIDGES.push({ name: "Rotonda Fred Pittino " + n, strada: "Piazzale Fred Pittino", piatto: true, alto: true, w: 30, pts, cum, len: cum[cum.length - 1], top: 0, minX: Math.min(...xs) - 30, minY: Math.min(...ys) - 30, maxX: Math.max(...xs) + 30, maxY: Math.max(...ys) + 30 });
  }
  const ramp = (t) => { const u = Math.min(1, Math.min(t, 1 - t) / 0.4); return u * u * (3 - 2 * u); };
  // La rampa occupa il ponte da `da` ad `a`: prima e dopo la strada resta a terra.
  const deckHeight = (b, s) => {
    if (!b.alto) return b.top * ramp(Math.max(0, Math.min(1, (s - b.da) / (b.a - b.da))));
    // Il cavalcavia di D'Annunzio parte dal pianoro in piano e scende solo verso sud: la quota resa è quella sopra il terreno.
    let k = 0; while (k < b.pts.length - 2 && b.cum[k + 1] < s) k++;
    const a = b.pts[k], c = b.pts[k + 1], t = clamp01((s - b.cum[k]) / (b.cum[k + 1] - b.cum[k] || 1));
    return Math.max(0, quotaPonte(b, s) - heightAt(a.x + (c.x - a.x) * t, a.y + (c.y - a.y) * t));
  };
  // Quota assoluta del piano stradale.
  // Dopo il viadotto sale di un altro metro: sotto passano i binari e il treno.
  const quotaPonte = (b, s) => (b.piatto ? 0 : b.quota ? b.quota(s) : b.alto ? (b.top + 3 * sm((s - 105) / 80)) * (s < b.len / 2 ? 1 : ramp(clamp01(s / b.len))) : deckHeight(b, s));
  for (const b of BRIDGES) if (/Ermacora/.test(b.name)) { b.alto = true; b.top = heightAt(b.pts[0].x, b.pts[0].y); }
  // Il Pertini sale da sud-ovest a 7 m e al capo nord-est resta in quota, sopra il terrapieno.
  for (const b of BRIDGES) if (/Pertini/.test(b.name)) { b.alto = true; b.quota = (s) => 21 * sm(s / (0.4 * b.len)) - (21 - RILEVATO.h) * sm((s - 0.6 * b.len) / (0.4 * b.len)); b.top = 21; }
  // Dove un'altra strada taglia l'inizio della rampa (gli anelli delle rotatorie) l'impalcato sarebbe a mezzo metro da terra e chi
  // passa di traverso ci finirebbe dentro: lì la rampa comincia dopo l'incrocio.
  for (const b of BRIDGES) {
    b.da = 0; b.a = b.len; if (b.small || b.alto) continue;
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
        best = { id: i, small: b.small, d, cx, cy, w: b.w, h: b.alto ? Math.max(0, quotaPonte(b, s) - heightAt(x, y)) : deckHeight(b, s), dhds: (deckHeight(b, s + 1) - deckHeight(b, s - 1)) / 2, tx: dx / l, ty: dy / l };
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
    if (e.onBridge && e.deck && BRIDGES[e.deck.id].piatto) return { x: 0, y: 0 }; // impalcato in piano sopra lo scavo
    if (e.onBridge && e.deck) { g.x += e.deck.dhds * e.deck.tx; g.y += e.deck.dhds * e.deck.ty; }
    return g;
  }
  const roadLift = (road, x, y) => {
    if (road && !(road.lvl > 0) && x > 1700 && x < 1970 && y > 480 && y < 720 && road.name === "Piazzale Fred Pittino") { const i = BRIDGES.findIndex((b, k) => b.piatto && deckAt(x, y, k)); return i < 0 ? 0 : deckAt(x, y, i).h; }
    if (!road || !(road.lvl > 0)) return 0; const d = deckAt(x, y, road.lvl - 1); return d ? d.h : 0; };
  window.Terrain = { HILLS, PIANORO, RILEVATO, TRINCEE, ramoDove, frazione, trinceaAt, quotaPonte, heightAt, gradient, maxNear, overlaps, glsl, BRIDGES, ramp, deckHeight, deckAt, track, slopeOf, roadLift };
})();
