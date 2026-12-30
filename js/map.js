/* ============================================================
   TAXI UDINE — Dati e geometria della mappa (da js/mapdata.js)
   Indici spaziali per strade/edifici, grafo stradale, A*,
   collisioni con gli edifici, zona ZTL.
   ============================================================ */
(function () {
  "use strict";
  const D = window.MAPDATA;
  // Il mondo va da (X0,Y0) a (X1,Y1): X0 e Y0 sono negativi (ovest e nord dell'origine storica); W,H sono le dimensioni.
  const X0 = D.world.x0 || 0, Y0 = D.world.y0 || 0, W = D.world.w, H = D.world.h, X1 = X0 + W, Y1 = Y0 + H;
  const CELL = 256;

  // ---------------- strade ----------------
  // Traversa privata di via Adria: manca in OpenStreetMap. Senza traffico (living_street), l'asfalto è nel modello (js/edifici3d.js).
  D.roads.push(["Via Adria", "living_street", 18, 0, [12518, 18099, 12506, 18068, 12493, 18030, 12479, 17990, 12465, 17950, 12452, 17911, 12443, 17884, 12437, 17858], 0]);
  // Curve morbide, solo nel disegno (traffico e urti restano sui punti di OpenStreetMap): l'angolo diventa un arco.
  // Restano fermi i capi e i punti in comune fra più strade, così gli incroci non si staccano.
  const SCOSTA = 3.6; // 1,2 m: quanto l'arco può scostarsi dall'angolo
  const usi = new Map();
  for (const r of D.roads) for (let i = 0; i < r[4].length; i += 2) { const k = r[4][i] + "," + r[4][i + 1]; usi.set(k, (usi.get(k) || 0) + 1); }
  const raccorda = (pts) => {
    const liscia = [pts[0]], taglio = pts.map(() => 0), archi = [];
    for (let i = 1; i < pts.length - 1; i++) {
      const { x, y } = pts[i];
      const ax = pts[i - 1].x - x, ay = pts[i - 1].y - y, bx = pts[i + 1].x - x, by = pts[i + 1].y - y;
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      const gira = la && lb ? Math.PI - Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)))) : 0;
      if (usi.get(x + "," + y) > 1 || gira < 0.14 || gira > 2.4) { liscia.push(pts[i]); continue; }
      const ux = ax / la, uy = ay / la, vx = bx / lb, vy = by / lb;
      const t = Math.min(la * 0.45, lb * 0.45, 36, SCOSTA * 4 / (Math.hypot(ux + vx, uy + vy) || 1e-9));
      const passi = Math.min(8, Math.max(3, Math.ceil(gira / 0.12))), arco = [];
      for (let k = 0; k <= passi; k++) {
        const q = k / passi, p = (1 - q) * (1 - q), m = 2 * q * (1 - q), n = q * q;
        arco.push({ x: p * (x + ux * t) + m * x + n * (x + vx * t), y: p * (y + uy * t) + m * y + n * (y + vy * t) });
      }
      taglio[i] = t; liscia.push(...arco); archi.push(arco);
    }
    if (pts.length > 1) liscia.push(pts[pts.length - 1]);
    return { liscia, taglio, archi };
  };
  const roads = D.roads.map(([name, cls, w, oneway, flat, lvl], ri) => {
    const pts = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, len = 0;
    for (let i = 0; i < flat.length; i += 2) {
      const x = flat[i], y = flat[i + 1];
      pts.push({ x, y });
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (i >= 2) len += Math.hypot(x - flat[i - 2], y - flat[i - 1]);
    }
    return { ri, name, cls, w, oneway: !!oneway, lvl: lvl || 0, pts, minX, minY, maxX, maxY, len, ...(lvl ? {} : raccorda(pts)) };
  });

  // griglia dei segmenti stradali
  const segGrid = new Map();
  const gkey = (gx, gy) => gx * 4096 + gy;
  roads.forEach((r, ri) => {
    for (let si = 0; si < r.pts.length - 1; si++) {
      const a = r.pts[si], b = r.pts[si + 1];
      const sx0 = Math.min(a.x, b.x) - 26, sx1 = Math.max(a.x, b.x) + 26;
      const sy0 = Math.min(a.y, b.y) - 26, sy1 = Math.max(a.y, b.y) + 26;
      for (let gy = Math.floor(sy0 / CELL); gy <= Math.floor(sy1 / CELL); gy++) {
        for (let gx = Math.floor(sx0 / CELL); gx <= Math.floor(sx1 / CELL); gx++) {
          const k = gkey(gx, gy);
          let arr = segGrid.get(k);
          if (!arr) { arr = []; segGrid.set(k, arr); }
          arr.push(ri, si);
        }
      }
    }
  });

  function segDist2(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    const qx = ax + t * dx, qy = ay + t * dy;
    return { d2: (px - qx) * (px - qx) + (py - qy) * (py - qy), qx, qy, t };
  }

  const _nr = { dist: 0, ri: -1, si: -1, x: 0, y: 0, name: "", cls: "", w: 0, angle: 0 };
  function nearestRoad(px, py) {
    const cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
    let best = Infinity, bri = -1, bsi = -1, bx = 0, by = 0;
    for (let ring = 0; ring <= 5; ring++) {
      for (let gy = cy - ring; gy <= cy + ring; gy++) {
        for (let gx = cx - ring; gx <= cx + ring; gx++) {
          if (ring > 0 && Math.abs(gx - cx) !== ring && Math.abs(gy - cy) !== ring) continue;
          const arr = segGrid.get(gkey(gx, gy));
          if (!arr) continue;
          for (let i = 0; i < arr.length; i += 2) {
            const r = roads[arr[i]], si = arr[i + 1];
            const a = r.pts[si], b = r.pts[si + 1];
            const res = segDist2(px, py, a.x, a.y, b.x, b.y);
            if (res.d2 < best) { best = res.d2; bri = r.ri; bsi = si; bx = a.x; by = a.y; }
          }
        }
      }
      if (bri >= 0 && Math.sqrt(best) <= ring * CELL) break;
    }
    if (bri < 0) return null;
    const r = roads[bri]; const a = r.pts[bsi], b = r.pts[bsi + 1];
    const res = segDist2(px, py, a.x, a.y, b.x, b.y);
    _nr.dist = Math.sqrt(res.d2); _nr.ri = bri; _nr.si = bsi; _nr.x = res.qx; _nr.y = res.qy;
    _nr.name = r.name; _nr.cls = r.cls; _nr.w = r.w; _nr.angle = Math.atan2(b.y - a.y, b.x - a.x);
    return _nr;
  }
  function isOnRoad(px, py, margin = 3) {
    const nr = nearestRoad(px, py);
    return !!nr && nr.dist <= nr.w * 0.5 + margin;
  }

  // ---------------- edifici ----------------
  // Muretti, pilastri e arco davanti a casa di Marco: solidi come gli edifici, li disegna js/luoghi3d.js.
  // I primi tre: muri e spalla destra dell'Arco Bollani, a cavallo della salita (js/edifici3d.js; la spalla sinistra è l'edificio 2986).
  const walls = [[9172.4, 6692.7, 9180.0, 6698.5, 9183.1, 6694.5, 9175.5, 6688.6], [9181.7, 6692.3, 9183.8, 6693.9, 9204.8, 6666.5, 9202.8, 6665.0], [9193.7, 6711.7, 9200.3, 6716.9, 9205.5, 6710.2, 9198.8, 6705.1], [13811.0, 13764.6, 13828.5, 13760.6, 13828.8, 13761.8, 13811.3, 13765.9], [13827.4, 13764.0, 13831.4, 13771.7, 13832.3, 13771.3, 13828.3, 13763.6], [13835.7, 13780.3, 13842.3, 13793.0, 13843.3, 13792.5, 13836.7, 13779.8], [13842.8, 13760.4, 13839.3, 13761.9, 13840.0, 13763.5, 13843.5, 13761.9]].map((flat) => D.buildings.push(["muro", 1, flat]) - 1);
  const buildings = D.buildings.map(([kind, seed, flat], i) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let k = 0; k < flat.length; k += 2) {
      const x = flat[k], y = flat[k + 1];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return { i, kind, seed, flat, n: flat.length / 2, x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  });
  // Porta Manin: due spalle ai lati della carreggiata. L'edificio OSM
  // descrive anche il piano superiore che attraversa la via.
  const manin={x:9760.5,y:6581,yaw:Math.atan2(14,27),half:9,depth:14};
  const bldGrid = new Map();
  buildings.forEach((b, i) => {
    if (i === 3227 || i === 1588 || i === 2126) return; // Monumento alla Resistenza, blocco e pensilina dell'autostazione: ci si passa sotto, gli ostacoli sono in js/piazzetta3d.js
    for (let gy = Math.floor(b.y0 / CELL); gy <= Math.floor(b.y1 / CELL); gy++) {
      for (let gx = Math.floor(b.x0 / CELL); gx <= Math.floor(b.x1 / CELL); gx++) {
        const k = gkey(gx, gy);
        let arr = bldGrid.get(k);
        if (!arr) { arr = []; bldGrid.set(k, arr); }
        arr.push(i);
      }
    }
  });

  function pointInPoly(x, y, flat) {
    let inside = false;
    const n = flat.length;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
      const xi = flat[i], yi = flat[i + 1], xj = flat[j], yj = flat[j + 1];
      if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi)) inside = !inside;
    }
    return inside;
  }

  // cerchio (x,y,r) contro edifici: ritorna {nx, ny, push} per spingere fuori, oppure null
  function collideBuildings(x, y, r, arcades=null) {
    if (x - r < X0 || y - r < Y0 || x + r > X1 || y + r > Y1) {
      // bordi del mondo
      let nx = 0, ny = 0, push = 0;
      if (x - r < X0) { nx = 1; push = r - (x - X0); }
      else if (x + r > X1) { nx = -1; push = x + r - X1; }
      if (y - r < Y0) { ny = 1; push = Math.max(push, r - (y - Y0)); }
      else if (y + r > Y1) { ny = -1; push = Math.max(push, y + r - Y1); }
      return { nx, ny, push };
    }
    let bestPush = 0, bnx = 0, bny = 0;
    const seen = collideBuildings._seen || (collideBuildings._seen = new Set());
    seen.clear();
    for (let gy = Math.floor((y - r) / CELL); gy <= Math.floor((y + r) / CELL); gy++) {
      for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++) {
        const arr = bldGrid.get(gkey(gx, gy));
        if (!arr) continue;
        for (let ai = 0; ai < arr.length; ai++) {
          const bi = arr[ai];
          if (seen.has(bi)) continue;
          seen.add(bi);
          const b = buildings[bi];
          if(b.i===3623){
            const {yaw,half,depth}=manin,c=Math.cos(yaw),s=Math.sin(yaw);
            const u=(x-manin.x)*s+(y-manin.y)*c,v=(x-manin.x)*c-(y-manin.y)*s;
            const du=Math.abs(u)-(half+15)/2,au=Math.abs(du)-(15-half)/2,av=Math.abs(v)-depth;
            const d=Math.hypot(Math.max(0,au),Math.max(0,av))+Math.min(0,Math.max(au,av));
            if(r-d>bestPush){
              const nx=Math.sign(u)*Math.sign(du)*(d>0?Math.max(0,au)/d:+(au>=av));
              const nz=Math.sign(v)*(d>0?Math.max(0,av)/d:+(av>au));
              bestPush=r-d;bnx=nx*s+nz*c;bny=nx*c-nz*s;
            }
            continue;
          }
          if (x < b.x0 - r || x > b.x1 + r || y < b.y0 - r || y > b.y1 + r) continue;
          const arcade=arcades?.get(b.i);
          if(arcade)for(const [cx,cy] of arcade.columns){
            const d=Math.hypot(x-cx,y-cy),overlap=r+1-d;
            if(overlap>bestPush){
              bestPush=overlap;bnx=d?(x-cx)/d:1;bny=d?(y-cy)/d:0;
            }
          }
          // balaustre e ringhiere: segmenti sottili
          if(arcade?.rails)for(const [ax,ay,bx,by] of arcade.rails){
            const s=segDist2(x,y,ax,ay,bx,by),d=Math.sqrt(s.d2),overlap=r+.8-d;
            if(overlap>bestPush){bestPush=overlap;bnx=d>1e-6?(x-s.qx)/d:1;bny=d>1e-6?(y-s.qy)/d:0;}
          }
          const f = arcade?.wall||b.flat, n = f.length;
          const inside = pointInPoly(x, y, f);
          // punto piu' vicino sul bordo
          let qd2 = Infinity, qx = 0, qy = 0;
          for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
            const res = segDist2(x, y, f[j], f[j + 1], f[i], f[i + 1]);
            if (res.d2 < qd2) { qd2 = res.d2; qx = res.qx; qy = res.qy; }
          }
          const d = Math.sqrt(qd2);
          if (!inside && d >= r) continue;
          let nx, ny, push;
          if (inside) {
            if (d > 1e-6) { nx = (qx - x) / d; ny = (qy - y) / d; push = r + d + 0.01; }
            else { nx = 0; ny = -1; push = r; }
          } else {
            if (d < 1e-6) continue;
            nx = (x - qx) / d; ny = (y - qy) / d; push = r - d + 0.01;
          }
          if (push > bestPush) { bestPush = push; bnx = nx; bny = ny; }
        }
      }
    }
    return bestPush > 0 ? { nx: bnx, ny: bny, push: bestPush } : null;
  }

  // ---------------- grafo stradale ----------------
  const N = D.graph.pts.length;
  const nodeX = new Int32Array(N), nodeY = new Int32Array(N);
  const keyToId = new Map();
  for (let i = 0; i < N; i++) {
    nodeX[i] = D.graph.pts[i][0]; nodeY[i] = D.graph.pts[i][1];
    keyToId.set(nodeX[i] + "," + nodeY[i], i);
  }
  // Piazze pedonali rialzate (js/pedzones.js): vietate alle auto.
  const zones = (window.TaxiPedZones || []).map((z) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < z.flat.length; i += 2) { x0 = Math.min(x0, z.flat[i]); x1 = Math.max(x1, z.flat[i]); y0 = Math.min(y0, z.flat[i + 1]); y1 = Math.max(y1, z.flat[i + 1]); }
    return { name: z.name, flat: z.flat, x0, y0, x1, y1 };
  });
  function nearZone(x, y, m) {
    for (const z of zones) {
      if (x < z.x0 - m || x > z.x1 + m || y < z.y0 - m || y > z.y1 + m) continue;
      if (pointInPoly(x, y, z.flat)) return true;
      const f = z.flat;
      for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if (segDist2(x, y, f[j], f[j + 1], f[i], f[i + 1]).d2 <= m * m) return true;
    }
    return false;
  }
  // cerchio (x,y,r) contro le piazze: come collideBuildings, ritorna {nx, ny, push} per spingere fuori
  function collideZones(x, y, r) {
    let best = null;
    for (const z of zones) {
      if (x < z.x0 - r || x > z.x1 + r || y < z.y0 - r || y > z.y1 + r) continue;
      const f = z.flat, inside = pointInPoly(x, y, f);
      let qd2 = Infinity, qx = 0, qy = 0;
      for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) {
        const res = segDist2(x, y, f[j], f[j + 1], f[i], f[i + 1]);
        if (res.d2 < qd2) { qd2 = res.d2; qx = res.qx; qy = res.qy; }
      }
      const d = Math.sqrt(qd2);
      if (!inside && d >= r) continue;
      const push = inside ? d + r : r - d;
      let nx = inside ? qx - x : x - qx, ny = inside ? qy - y : y - qy; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (!best || push > best.push) best = { nx, ny, push };
    }
    return best;
  }
  const adj = new Array(N), adjDir = new Array(N);
  for (let i = 0; i < N; i++) { adj[i] = []; adjDir[i] = []; }
  if (D.graph.edges) {
    // topologia OSM: archi [a, b, sensoUnico, classe] (0 = strada normale, 1 = zona residenziale, 2 = pedonale)
    // le vie pedonali restano percorribili (servono per arrivare nei vicoli del centro) ma il router le evita finche' puo'
    const CLS_FACTOR = [1, 1.15, 3.0];
    for (const e of D.graph.edges) {
      const a = e[0], b = e[1], ow = e[2], code = e[3] || 0;
      if (nearZone(nodeX[a], nodeY[a], 6) && nearZone(nodeX[b], nodeY[b], 6)) continue; // dentro le piazze pedonali rialzate il taxi non passa
      const d = Math.hypot(nodeX[b] - nodeX[a], nodeY[b] - nodeY[a]) * (CLS_FACTOR[code] || 1);
      const e1 = { to: b, d }, e2 = { to: a, d };
      adj[a].push(e1); adj[b].push(e2);
      adjDir[a].push(e1);
      if (!ow) adjDir[b].push(e2);
    }
  }
  roads.forEach((r, ri) => {
    if (D.graph.edges) return;
    let prev = -1, prevP = null;
    for (let si = 0; si < r.pts.length; si++) {
      const p = r.pts[si];
      const id = keyToId.get(p.x + "," + p.y);
      if (id === undefined) { prev = -1; prevP = null; continue; }
      if (prev >= 0 && prev !== id) {
        const d = Math.hypot(p.x - prevP.x, p.y - prevP.y);
        const segA = prevP, segB = p;
        const e1 = { to: id, d, ri, si: si - 1, ax: segA.x, ay: segA.y, bx: segB.x, by: segB.y, w: r.w, name: r.name, cls: r.cls };
        const e2 = { to: prev, d, ri, si: si - 1, ax: segB.x, ay: segB.y, bx: segA.x, by: segA.y, w: r.w, name: r.name, cls: r.cls };
        adjDir[prev].push(e1);
        adj[prev].push(e1);
        if (!r.oneway) { adjDir[id].push(e2); adj[id].push(e2); }
      }
      prev = id; prevP = p;
    }
  });

  function nearestNode(x, y) {
    let best = Infinity, bi = 0;
    for (let i = 0; i < N; i++) {
      const dx = nodeX[i] - x, dy = nodeY[i] - y;
      const d = dx * dx + dy * dy;
      if (d < best) { best = d; bi = i; }
    }
    return bi;
  }

  // A* — ritorna {nodes, poly, dist} o null
  function aStar(from, to, directed = true) {
    if (from === to) return { nodes: [from], poly: [{ x: nodeX[from], y: nodeY[from] }], dist: 0 };
    const g = new Float64Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const heapN = [], heapF = [];
    const push = (n, f) => {
      let i = heapN.length; heapN.push(n); heapF.push(f);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapF[p] <= f) break;
        heapN[i] = heapN[p]; heapF[i] = heapF[p]; i = p;
      }
      heapN[i] = n; heapF[i] = f;
    };
    const pop = () => {
      const top = heapN[0];
      const ln = heapN.pop(), lf = heapF.pop();
      const len = heapN.length;
      if (len > 0) {
        let i = 0;
        while (true) {
          let c = i * 2 + 1; if (c >= len) break;
          if (c + 1 < len && heapF[c + 1] < heapF[c]) c++;
          if (heapF[c] >= lf) break;
          heapN[i] = heapN[c]; heapF[i] = heapF[c]; i = c;
        }
        heapN[i] = ln; heapF[i] = lf;
      }
      return top;
    };
    const h = (n) => Math.hypot(nodeX[to] - nodeX[n], nodeY[to] - nodeY[n]);
    g[from] = 0; push(from, h(from));
    const graph = directed ? adjDir : adj;
    while (heapN.length) {
      const cur = pop();
      if (closed[cur]) continue;
      closed[cur] = 1;
      if (cur === to) break;
      const gc = g[cur];
      const edges = graph[cur];
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i], nb = e.to;
        if (closed[nb]) continue;
        const ng = gc + e.d;
        if (ng < g[nb]) { g[nb] = ng; came[nb] = cur; push(nb, ng + h(nb) * 1.001); }
      }
    }
    if (!closed[to]) return null;
    const nodes = [];
    for (let c = to; c !== -1; c = came[c]) nodes.push(c);
    nodes.reverse();
    return { nodes, poly: nodes.map((n) => ({ x: nodeX[n], y: nodeY[n] })), dist: g[to] };
  }

  // Dijkstra da un nodo: distanze minime verso tutti i nodi (grafo diretto o no)
  function dijkstra(from, directed = true) {
    const dist = new Float64Array(N).fill(Infinity);
    const prev = new Int32Array(N).fill(-1);
    const heapN = [], heapF = [];
    const push = (n, f) => {
      let i = heapN.length; heapN.push(n); heapF.push(f);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapF[p] <= f) break;
        heapN[i] = heapN[p]; heapF[i] = heapF[p]; i = p;
      }
      heapN[i] = n; heapF[i] = f;
    };
    const pop = () => {
      const top = heapN[0];
      const ln = heapN.pop(), lf = heapF.pop();
      const len = heapN.length;
      if (len > 0) {
        let i = 0;
        while (true) {
          let c = i * 2 + 1; if (c >= len) break;
          if (c + 1 < len && heapF[c + 1] < heapF[c]) c++;
          if (heapF[c] >= lf) break;
          heapN[i] = heapN[c]; heapF[i] = heapF[c]; i = c;
        }
        heapN[i] = ln; heapF[i] = lf;
      }
      return top;
    };
    const graph = directed ? adjDir : adj;
    const done = new Uint8Array(N);
    dist[from] = 0; push(from, 0);
    while (heapN.length) {
      const cur = pop();
      if (done[cur]) continue;
      done[cur] = 1;
      const dc = dist[cur];
      const edges = graph[cur];
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i], nb = e.to, nd = dc + e.d;
        if (nd < dist[nb]) { dist[nb] = nd; prev[nb] = cur; push(nb, nd); }
      }
    }
    return { dist, prev };
  }

  // Percorso più conveniente da un punto qualsiasi (anche fuori strada) a un nodo:
  // sceglie il nodo d'ingresso che minimizza distanza dal taxi + strada fino a destinazione,
  // così il percorso non torna mai indietro a cercare un incrocio rimasto alle spalle.
  const routeRadius=120;
  function routeTo(x, y, targetNode, hintNodes) {
    const dj = dijkstra(targetNode, false);
    let best = -1, bestCost = Infinity;
    const R = routeRadius;
    for (let i = 0; i < N; i++) {
      const dd = dj.dist[i];
      if (dd === Infinity) continue;
      const dx = nodeX[i] - x, dy = nodeY[i] - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > R) continue;
      const cost = d + dd;
      if (cost < bestCost) { bestCost = cost; best = i; }
    }
    // isteresi: se il percorso precedente passa ancora vicino al taxi ed è quasi altrettanto buono, mantienilo
    if (hintNodes && hintNodes.length && best >= 0) {
      let hb = -1, hc = Infinity;
      for (let k = 0; k < hintNodes.length; k++) {
        const i = hintNodes[k], dd = dj.dist[i];
        if (dd === undefined || dd === Infinity) continue;
        const dx = nodeX[i] - x, dy = nodeY[i] - y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > R) continue;
        const cost = d + dd;
        if (cost < hc) { hc = cost; hb = i; }
      }
      if (hb >= 0 && hc <= bestCost * 1.07) { best = hb; bestCost = hc; }
    }
    if (best < 0) return null;
    const poly = [{ x, y }];
    const nodes = [];
    let cur = best, guard = 0;
    while (cur !== -1 && guard++ < 20000) {
      poly.push({ x: nodeX[cur], y: nodeY[cur] });
      nodes.push(cur);
      if (cur === targetNode) break;
      const nx = dj.prev[cur];
      if (nx === cur || nx === -1) break;
      cur = nx;
    }
    return { poly, dist: bestCost, nodes };
  }

  // distanza di un percorso (polilinea)
  function polyLength(poly, fromIdx = 0) {
    let d = 0;
    for (let i = fromIdx + 1; i < poly.length; i++) d += Math.hypot(poly[i].x - poly[i - 1].x, poly[i].y - poly[i - 1].y);
    return d;
  }

  // ---------------- ZTL ----------------
  const ztlFlat = new Int16Array(D.ztl.length * 2);
  D.ztl.forEach((p, i) => { ztlFlat[i * 2] = p[0]; ztlFlat[i * 2 + 1] = p[1]; });
  function pointInZTL(x, y) { return pointInPoly(x, y, ztlFlat); }

  // ---------------- luoghi ----------------
  const locs = D.locations.map((l) => {
    // se il punto di sosta cade dentro un edificio, lo sposta di pochi pixel sulla strada libera più vicina
    let x = l.x, y = l.y;
    if (collideBuildings(x, y, 8)) {
      let found = false;
      for (let rad = 3; rad <= 30 && !found; rad += 3) {
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const px = l.x + Math.cos(a) * rad, py = l.y + Math.sin(a) * rad;
          if (!collideBuildings(px, py, 8) && isOnRoad(px, py)) { x = px; y = py; found = true; break; }
        }
      }
      if (!found) {
        for (let rad = 3; rad <= 30 && !found; rad += 3) {
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2;
            const px = l.x + Math.cos(a) * rad, py = l.y + Math.sin(a) * rad;
            if (!collideBuildings(px, py, 8)) { x = px; y = py; found = true; break; }
          }
        }
      }
    }
    const node = nearestNode(x, y);
    return { id: l.id, name: l.name, x, y, node, nx: nodeX[node], ny: nodeY[node] };
  });

  // numeri casuali deterministici
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Indirizzi casuali sulle strade con nome (Via X, 12): rendono diverse le corse oltre ai luoghi fissi.
  const ADDR_CLS = new Set(["primary", "secondary", "tertiary", "residential", "unclassified"]);
  const addrRoads = roads.filter((r) => r.name && ADDR_CLS.has(r.cls) && r.lvl === 0 && r.len > 70);
  let addrSerial = 0;
  function randomAddress(cx, cy, minD, maxD, tries = 60) {
    for (let t = 0; t < tries; t++) {
      const r = addrRoads[(Math.random() * addrRoads.length) | 0];
      if (r.maxX < cx - maxD || r.minX > cx + maxD || r.maxY < cy - maxD || r.minY > cy + maxD) continue;
      const si = (Math.random() * (r.pts.length - 1)) | 0, a = r.pts[si], b = r.pts[si + 1], u = 0.15 + Math.random() * 0.7;
      const sl = Math.hypot(b.x - a.x, b.y - a.y); if (sl < 20) continue;
      const x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, d = Math.hypot(x - cx, y - cy);
      if (d < minD || d > maxD) continue;
      if (nearZone(x, y, 10) || collideBuildings(x, y, 6)) continue;
      const node = nearestNode(x, y);
      if (Math.hypot(nodeX[node] - x, nodeY[node] - y) > routeRadius) continue;
      const num = 1 + ((Math.abs(Math.round(x * 7 + y * 13)) % 90));
      return { id: 10000 + (addrSerial++ % 100000), dyn: true, name: r.name + " " + num, x, y, node, nx: nodeX[node], ny: nodeY[node] };
    }
    return null;
  }

  // ---------------- acqua ----------------
  // Restituisce il corso d'acqua o il laghetto sotto il punto, oppure null (anche dove la strada lo copre).
  // deep: Ledra, Roggia Milleacque (quattro metri sotto il ciglio) e laghetti, dove si affonda; level: quota della superficie nella vista 3D; angle: direzione della corrente.
  const streams = [];
  for (const [name, kind, flat] of D.waterways || []) {
    const deep = /ledra|milleacque/i.test(name), w = kind === "river" ? 40 : /cormor/i.test(name) ? 24 : /ledra|palma|udine/i.test(name) ? 12 : 9;
    for (let i = 2; i < flat.length; i += 2) streams.push({ name: name || "roggia", deep, level: /milleacque/i.test(name) ? -12 : deep ? -4.4 : -1.7, w, ax: flat[i - 2], ay: flat[i - 1], bx: flat[i], by: flat[i + 1] });
  }
  const WCELL = 200, wetGrid = new Map(), wkey = (x, y) => x * 4099 + y;
  for (const s of streams) for (let gx = Math.floor((Math.min(s.ax, s.bx) - 20) / WCELL); gx <= Math.floor((Math.max(s.ax, s.bx) + 20) / WCELL); gx++)
    for (let gy = Math.floor((Math.min(s.ay, s.by) - 20) / WCELL); gy <= Math.floor((Math.max(s.ay, s.by) + 20) / WCELL); gy++) {
      const k = wkey(gx, gy); if (!wetGrid.has(k)) wetGrid.set(k, []); wetGrid.get(k).push(s);
    }
  function roadCovers(x, y, pad) {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    for (let gy = cy - 1; gy <= cy + 1; gy++) for (let gx = cx - 1; gx <= cx + 1; gx++) {
      const arr = segGrid.get(gkey(gx, gy)); if (!arr) continue;
      for (let i = 0; i < arr.length; i += 2) {
        const r = roads[arr[i]], a = r.pts[arr[i + 1]], b = r.pts[arr[i + 1] + 1], lim = r.w / 2 + pad;
        if (segDist2(x, y, a.x, a.y, b.x, b.y).d2 < lim * lim) return true;
      }
    }
    return false;
  }
  // Zone rifatte dal vero (js/luoghi3d.js): qui niente recinti, siepi e giardini generici.
  const REBUILT = [[13680,13797,13779,13758,13811,13757,13846,13749,13874,13741,13946,13899,13914,13917,13876,13862,13862,13852,13833,13846,13812,13855,13790,13856,13730,13841,13697,13849], [13587,13360,13655,13510,13606,13532,13538,13382],
    [12395,18100,12345,18060,12340,17850,12370,17735,12550,17715,12610,17850,12605,17955,12585,18030,12480,18072], [15770,3340,15995,3320,15995,3650,15770,3655], [15220,2770,15530,2850,15530,3030,15320,3095,15220,3000]];
  const rebuilt = (x, y) => x > 12340 && x < 15995 && y > 2770 && y < 18100 && REBUILT.some((f) => pointInPoly(x, y, f));
  function waterAt(x, y, pad = 7) {
    if (window.Terrain?.deckAt(x, y)?.small) return null; // ponticello di Mario
    let hit = null, best = Infinity;
    for (const s of wetGrid.get(wkey(Math.floor(x / WCELL), Math.floor(y / WCELL))) || []) {
      const r = segDist2(x, y, s.ax, s.ay, s.bx, s.by);
      if (r.d2 < s.w * s.w / 4 && r.d2 < best) { best = r.d2; hit = { name: s.name, deep: s.deep, level: s.level, x: r.qx, y: r.qy, angle: Math.atan2(s.by - s.ay, s.bx - s.ax) }; }
    }
    if (hit) return roadCovers(x, y, pad) ? null : hit;
    for (const l of D.lakes || []) if (Math.abs(l.flat[0] - x) < 400 && Math.abs(l.flat[1] - y) < 400 && pointInPoly(x, y, l.flat)) return { name: l.name, deep: true, lake: true, level: 0.42, x, y, angle: null };
    return null;
  }

  window.GameMap = {
    manin,
    D, W, H, X0, Y0, X1, Y1, roads, buildings, trees: D.trees, roundabouts: D.roundabouts, parks: D.parks, walls, rebuilt, waters: D.waters.concat((D.lakes || []).map((l) => l.flat)), lakes: D.lakes || [], waterAt, waterways: D.waterways || [],
    ztl: D.ztl, gates: D.gates, locs, randomAddress,
    nodeX, nodeY, N,
    nearestRoad, isOnRoad, nearestNode, aStar, dijkstra, routeTo, polyLength,
    collideBuildings, collideZones, nearZone, zones, pointInPoly, pointInZTL, polyLength,
    segDist2, mulberry32,
  };
})();
