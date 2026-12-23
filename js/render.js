/* ============================================================
   TAXI UDINE — Mappe disegnate su canvas: minimappa e stradario.
   La città si gioca solo in 3D (js/view3d.js).
   ============================================================ */
(function () {
  "use strict";
  const M = window.GameMap;
  const minimapCanvas = document.getElementById("minimap");
  const mctx = minimapCanvas.getContext("2d");
  const bigmapCanvas = document.getElementById("bigmap");
  const bctx = bigmapCanvas.getContext("2d");
  mctx.imageSmoothingEnabled = false; bctx.imageSmoothingEnabled = false;
  function makeCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  // ---------------- mappa pre-renderizzata (stradario) ----------------
  let mapCanvas = null;
  const MM_W = 900, MM_H = Math.round((900 * M.H) / M.W);
  function buildMapCanvas() {
    mapCanvas = makeCanvas(MM_W, MM_H);
    const x = mapCanvas.getContext("2d");
    const sx = MM_W / M.W, sy = MM_H / M.H;
    x.fillStyle = "#191411"; x.fillRect(0, 0, MM_W, MM_H);
    x.translate(-M.X0 * sx, -M.Y0 * sy); // il mondo parte da (X0,Y0), negativi a ovest e a nord
    // parchi / acque
    for (const [kind, flat] of M.parks) {
      x.beginPath(); x.moveTo(flat[0] * sx, flat[1] * sy);
      for (let i = 2; i < flat.length; i += 2) x.lineTo(flat[i] * sx, flat[i + 1] * sy);
      x.closePath(); x.fillStyle = "#22341f"; x.fill();
    }
    for (const flat of M.waters) {
      x.beginPath(); x.moveTo(flat[0] * sx, flat[1] * sy);
      for (let i = 2; i < flat.length; i += 2) x.lineTo(flat[i] * sx, flat[i + 1] * sy);
      x.closePath(); x.fillStyle = "#1d374a"; x.fill();
    }
    x.strokeStyle = "#1d374a"; x.lineCap = "round"; x.lineJoin = "round";
    for (const [name, kind, flat] of M.waterways || []) {
      x.lineWidth = Math.max(1.5, (/cormor/i.test(name) ? 18 : /ledra|palma|udine/i.test(name) ? 9 : 6) * sx);
      x.beginPath(); x.moveTo(flat[0] * sx, flat[1] * sy);
      for (let i = 2; i < flat.length; i += 2) x.lineTo(flat[i] * sx, flat[i + 1] * sy);
      x.stroke();
    }
    // ZTL
    x.beginPath(); x.moveTo(M.ztl[0][0] * sx, M.ztl[0][1] * sy);
    for (let i = 1; i < M.ztl.length; i++) x.lineTo(M.ztl[i][0] * sx, M.ztl[i][1] * sy);
    x.closePath(); x.fillStyle = "rgba(255,179,71,0.13)"; x.fill();
    x.strokeStyle = "rgba(255,179,71,0.45)"; x.lineWidth = 1; x.setLineDash([4, 4]); x.stroke(); x.setLineDash([]);
    // strade
    x.lineCap = "round"; x.lineJoin = "round";
    for (const pass of [0, 1]) {
      for (const r of M.roads) {
        const major = r.cls === "trunk" || r.cls === "primary" || r.cls === "secondary" || r.cls === "tertiary";
        if ((pass === 1) !== major) continue;
        x.beginPath(); x.moveTo(r.pts[0].x * sx, r.pts[0].y * sy);
        for (let i = 1; i < r.pts.length; i++) x.lineTo(r.pts[i].x * sx, r.pts[i].y * sy);
        x.strokeStyle = major ? "#8a7f8d" : r.cls === "pedestrian" ? "#6c5a46" : "#57505c";
        x.lineWidth = major ? 1.7 : 1.0; x.stroke();
      }
    }
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  let animT = 0;
  const MM_SPAN = 4200; // px di mondo coperti dalla larghezza della minimappa

  function drawMinimap(g) {
    animT = g.animT || performance.now() / 1000;
    const w = minimapCanvas.width, h = minimapCanvas.height;
    const spanX = MM_SPAN, spanY = (MM_SPAN * h) / w;
    const p = g.onFoot && g.walker ? g.walker : g.player;
    const cx = clamp(p.x, M.X0 + spanX / 2, M.X1 - spanX / 2), cy = clamp(p.y, M.Y0 + spanY / 2, M.Y1 - spanY / 2);
    const kx = w / spanX, ky = h / spanY;
    const mx = (wx) => (wx - cx) * kx + w / 2;
    const my = (wy) => (wy - cy) * ky + h / 2;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.fillStyle = "#17120f"; mctx.fillRect(0, 0, w, h);
    // ritaglio della mappa pre-renderizzata
    const mmx = MM_W / M.W, mmy = MM_H / M.H;
    const rx = (cx - spanX / 2 - M.X0) * mmx, ry = (cy - spanY / 2 - M.Y0) * mmy;
    mctx.drawImage(mapCanvas, rx, ry, spanX * mmx, spanY * mmy, 0, 0, w, h);
    // varchi ZTL
    if (g.gates) {
      for (const gt of g.gates) {
        const x = mx(gt.x), y = my(gt.y);
        if (x < 2 || x > w - 2 || y < 2 || y > h - 2) continue;
        mctx.fillStyle = gt.red ? "#ff4b3e" : "#4be07a";
        mctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
      }
    }
    // percorso
    if (g.route && g.route.poly && g.route.poly.length > 1) {
      mctx.beginPath();
      for (let i = 0; i < g.route.poly.length; i++) {
        const x = mx(g.route.poly[i].x), y = my(g.route.poly[i].y);
        if (i === 0) mctx.moveTo(x, y); else mctx.lineTo(x, y);
      }
      mctx.strokeStyle = "rgba(255,205,90,0.9)"; mctx.lineWidth = 2; mctx.lineJoin = "round"; mctx.stroke();
    }
    // rivali (puntini rossi, bloccati sul bordo della minimappa se sono fuori campo)
    if (g.rivals) for (const r of g.rivals) {
      if (r.hidden) continue;
      const x = clamp(mx(r.x), 4, w - 4), y = clamp(my(r.y), 4, h - 4);
      mctx.fillStyle = "#150f0c"; mctx.fillRect(Math.round(x) - 3.5, Math.round(y) - 3.5, 7, 7);
      mctx.fillStyle = "#ff5a4f"; mctx.fillRect(Math.round(x) - 2.5, Math.round(y) - 2.5, 5, 5);
    }
    // destinazione (verde, solo col passeggero a bordo) e cliente (giallo)
    const sq = (wx, wy, col, s = 5) => {
      let x = clamp(mx(wx), 4, w - 4), y = clamp(my(wy), 4, h - 4);
      mctx.fillStyle = "#150f0c"; mctx.fillRect(Math.round(x) - s / 2 - 1, Math.round(y) - s / 2 - 1, s + 2, s + 2);
      mctx.fillStyle = col; mctx.fillRect(Math.round(x) - s / 2, Math.round(y) - s / 2, s, s);
    };
    // preavviso radar: prossima chiamata (quadrato giallo cavo e pulsante)
    if (g.previewPickup && g.call && g.call.phase === "carrying") {
      const x = clamp(mx(g.previewPickup.x), 5, w - 5), y = clamp(my(g.previewPickup.y), 5, h - 5);
      const pulse = Math.floor(animT * 4) % 2;
      const s = 9 + pulse * 3;
      mctx.strokeStyle = "#ffd447"; mctx.lineWidth = 2;
      mctx.strokeRect(Math.round(x - s / 2) + 0.5, Math.round(y - s / 2) + 0.5, s, s);
      mctx.fillStyle = "rgba(255,212,71,0.35)"; mctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
    }
    for (const m of g.pins || []) {
      const x = clamp(mx(m.x), 6, w - 6), y = clamp(my(m.y), 6, h - 6), r = m.on ? 5.5 : 4;
      mctx.fillStyle = "#150f0c"; mctx.beginPath(); mctx.arc(x, y, r + 1.4, 0, 6.3); mctx.fill();
      mctx.fillStyle = m.on ? "#ffd447" : "#d58cff"; mctx.beginPath(); mctx.arc(x, y, r, 0, 6.3); mctx.fill();
    }
    if (g.sideTarget) sq(g.sideTarget.x, g.sideTarget.y, "#ffd447", 7);
    if (g.call) {
      if (g.call.dest && g.call.phase === "carrying") sq(g.call.dest.x, g.call.dest.y, "#4fd873", 6);
      if (g.call.pickup && (g.call.phase === "pickup" || g.call.phase === "calling")) {
        const s = 6 + (Math.floor(animT * 4) % 2) * 2;
        sq(g.call.pickup.x, g.call.pickup.y, "#ffd447", s);
      }
    }
    // persone con un incarico
    for (const n of g.npcs || []) {
      const x = mx(n.x), y = my(n.y);
      if (x < 3 || x > w - 3 || y < 3 || y > h - 3) continue;
      mctx.fillStyle = "#150f0c"; mctx.beginPath(); mctx.arc(x, y, 4, 0, 6.3); mctx.fill();
      mctx.fillStyle = "#d58cff"; mctx.beginPath(); mctx.arc(x, y, 3, 0, 6.3); mctx.fill();
    }
    // giocatore
    const px = mx(p.x), py = my(p.y);
    mctx.save(); mctx.translate(px, py); mctx.rotate(p.angle);
    mctx.fillStyle = "#ffffff"; mctx.strokeStyle = "#120c0a"; mctx.lineWidth = 1.5;
    mctx.beginPath(); mctx.moveTo(7, 0); mctx.lineTo(-5, -4.5); mctx.lineTo(-2.5, 0); mctx.lineTo(-5, 4.5); mctx.closePath(); mctx.fill(); mctx.stroke();
    mctx.restore();
  }

  // ---------------- stradario (mappa grande) ----------------
  function drawBigMap(g) {
    animT = g.animT || performance.now() / 1000;
    const w = bigmapCanvas.width, h = bigmapCanvas.height;
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.imageSmoothingEnabled = false;
    bctx.fillStyle = "#191411"; bctx.fillRect(0, 0, w, h);
    bctx.drawImage(mapCanvas, 0, 0, w, h);
    const bx = (wx) => ((wx - M.X0) / M.W) * w, by = (wy) => ((wy - M.Y0) / M.H) * h;
    // Sosta reale a Udine: zone blu SSM, parcometri/aree e sosta su strada OSM.
    const S = window.SOSTA_UDINE;
    if (S && window.SOSTA_VIEW !== false) {
      bctx.save();
      bctx.lineCap = "round"; bctx.lineJoin = "round";
      for (const z of S.zones) {
        const fee = z[0], col = S.tariffColors[fee] || "#00aef0";
        bctx.globalAlpha = fee === "0.60" ? 0.78 : 0.9;
        bctx.strokeStyle = col; bctx.lineWidth = fee === "1.20" ? 3.4 : fee === "1.50" ? 2.9 : fee === "1.00" ? 2.6 : 2.2;
        bctx.beginPath();
        for (let i = 1; i < z.length; i += 2) { const x = bx(z[i]), y = by(z[i + 1]); if (i === 1) bctx.moveTo(x, y); else bctx.lineTo(x, y); }
        bctx.stroke();
      }
      if (S.fills) for (const f of S.fills) {
        const col = S.tariffColors[f[0]] || "#00aef0";
        bctx.globalAlpha = 0.28; bctx.fillStyle = col;
        bctx.beginPath();
        for (const ring of f[1]) {
          for (let i = 0; i < ring.length; i += 2) { const x = bx(ring[i]), y = by(ring[i + 1]); if (i === 0) bctx.moveTo(x, y); else bctx.lineTo(x, y); }
          bctx.closePath();
        }
        bctx.fill("evenodd");
      }
      bctx.globalAlpha = 1;
      for (const o of S.osm) {
        bctx.strokeStyle = "rgba(120,235,150,0.85)"; bctx.lineWidth = 1.6; bctx.setLineDash([3, 2]);
        bctx.beginPath();
        for (let i = 0; i < o.pts.length; i += 2) { const x = bx(o.pts[i]), y = by(o.pts[i + 1]); if (i === 0) bctx.moveTo(x, y); else bctx.lineTo(x, y); }
        bctx.stroke();
      }
      bctx.setLineDash([]);
      bctx.restore();
    }
    // varchi
    if (g.gates) {
      for (const gt of g.gates) {
        const x = bx(gt.x), y = by(gt.y);
        bctx.fillStyle = "#150f0c"; bctx.fillRect(Math.round(x) - 4, Math.round(y) - 4, 8, 8);
        bctx.fillStyle = gt.red ? "#ff4b3e" : "#4be07a"; bctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
      }
    }
    // percorso
    if (g.route && g.route.poly && g.route.poly.length > 1) {
      bctx.beginPath();
      for (let i = 0; i < g.route.poly.length; i++) { const x = bx(g.route.poly[i].x), y = by(g.route.poly[i].y); if (i === 0) bctx.moveTo(x, y); else bctx.lineTo(x, y); }
      bctx.strokeStyle = "rgba(255,196,80,0.4)"; bctx.lineWidth = 6; bctx.lineJoin = "round"; bctx.stroke();
      bctx.strokeStyle = "#ffd447"; bctx.lineWidth = 2.2; bctx.stroke();
    }
    // etichette luoghi
    bctx.textAlign = "center"; bctx.textBaseline = "middle";
    bctx.font = "bold 10px 'SF Mono', Menlo, Consolas, monospace";
    for (const l of M.locs) {
      const x = bx(l.x), y = by(l.y);
      const isPick = g.call && g.call.pickup && g.call.pickup.id === l.id && (g.call.phase === "pickup" || g.call.phase === "calling");
      const isDest = g.call && g.call.dest && g.call.dest.id === l.id && g.call.phase === "carrying";
      const isPrev = g.previewPickup && g.call && g.call.phase === "carrying" && g.previewPickup.id === l.id;
      if (!isPick && !isDest && !isPrev) {
        bctx.fillStyle = "rgba(20,14,11,0.72)"; bctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
        bctx.fillStyle = "#d9c7a3"; bctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
        bctx.lineWidth = 3; bctx.strokeStyle = "rgba(18,12,10,0.8)"; bctx.strokeText(l.name, x, y - 10);
        bctx.fillStyle = "rgba(255,243,214,0.8)"; bctx.fillText(l.name, x, y - 10);
      }
    }
    // Parcometri e aree di sosta sopra le etichette dei luoghi, così restano leggibili.
    if (S && window.SOSTA_VIEW !== false) {
      bctx.save();
      // Parcometri della zona blu: punto del colore della tariffa.
      for (const m of S.meters) {
        if (m.kind !== "blue") continue;
        const x = bx(m.x), y = by(m.y);
        if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;
        bctx.fillStyle = "#150f0c"; bctx.beginPath(); bctx.arc(x, y, 3.6, 0, 6.3); bctx.fill();
        bctx.fillStyle = S.tariffColors[m.fee.toFixed(2)] || "#00aef0"; bctx.beginPath(); bctx.arc(x, y, 2.4, 0, 6.3); bctx.fill();
      }
      // Aree di sosta: un simbolo P per ciascuna area (media dei parcometri dell'area).
      const areas = new Map();
      for (const m of S.meters) if (m.kind === "area") {
        const a = areas.get(m.areaName) || { x: 0, y: 0, n: 0 }; a.x += m.x; a.y += m.y; a.n++; areas.set(m.areaName, a);
      }
      bctx.textAlign = "center"; bctx.textBaseline = "middle";
      for (const [name, a] of areas) {
        const x = bx(a.x / a.n), y = by(a.y / a.n);
        bctx.fillStyle = "#12324a"; bctx.fillRect(Math.round(x) - 8, Math.round(y) - 8, 16, 16);
        bctx.fillStyle = "#2ba8e0"; bctx.fillRect(Math.round(x) - 7, Math.round(y) - 7, 14, 14);
        bctx.strokeStyle = "#ffffff"; bctx.lineWidth = 1.5; bctx.strokeRect(Math.round(x) - 7.5, Math.round(y) - 7.5, 15, 15);
        bctx.fillStyle = "#ffffff"; bctx.font = "bold 11px Arial, sans-serif"; bctx.fillText("P", x, y + 0.5);
        const label = S.areas[name]?.name || name;
        bctx.font = "bold 9px 'SF Mono', Menlo, Consolas, monospace";
        bctx.lineWidth = 3; bctx.strokeStyle = "rgba(18,12,10,0.92)"; bctx.strokeText(label, x, y + 18);
        bctx.fillStyle = "#c9f2ff"; bctx.fillText(label, x, y + 18);
      }
      bctx.restore();
    }
    // evidenzia cliente e destinazione
    const marker = (l, col, label, size) => {
      if (!l) return;
      const x = bx(l.x), y = by(l.y);
      bctx.fillStyle = "#150f0c"; bctx.fillRect(Math.round(x) - size / 2 - 1, Math.round(y) - size / 2 - 1, size + 2, size + 2);
      bctx.fillStyle = col; bctx.fillRect(Math.round(x) - size / 2, Math.round(y) - size / 2, size, size);
      bctx.font = "bold 12px 'SF Mono', Menlo, Consolas, monospace";
      bctx.lineWidth = 4; bctx.strokeStyle = "rgba(18,12,10,0.9)"; bctx.strokeText(label + " · " + l.name, x, y + 16);
      bctx.fillStyle = col; bctx.fillText(label + " · " + l.name, x, y + 16);
    };
    for (const m of g.pins || []) marker({ x: m.x, y: m.y, name: m.label }, m.on ? "#ffd447" : "#d58cff", m.on ? "OBIETTIVO" : "MISSIONE", m.on ? 13 : 10);
    if (g.call) {
      if (g.call.pickup && (g.call.phase === "pickup" || g.call.phase === "calling")) marker(g.call.pickup, "#ffd447", "CLIENTE", 9);
      if (g.call.dest && g.call.phase === "carrying") marker(g.call.dest, "#6fe08a", "DESTINAZIONE", 9);
      if (g.previewPickup && g.call.phase === "carrying") {
        const l = g.previewPickup, x = bx(l.x), y = by(l.y);
        const s = 14 + (Math.floor(animT * 4) % 2) * 4;
        bctx.strokeStyle = "#ffd447"; bctx.lineWidth = 2; bctx.setLineDash([4, 3]);
        bctx.strokeRect(Math.round(x - s / 2) + 0.5, Math.round(y - s / 2) + 0.5, s, s);
        bctx.setLineDash([]);
        bctx.font = "bold 11px 'SF Mono', Menlo, Consolas, monospace";
        bctx.lineWidth = 4; bctx.strokeStyle = "rgba(18,12,10,0.9)"; bctx.strokeText("PROSSIMA · " + l.name, x, y + 22);
        bctx.fillStyle = "#ffd447"; bctx.fillText("PROSSIMA · " + l.name, x, y + 22);
      }
    }
    // rivali
    if (g.rivals) for (const r of g.rivals) { if (r.hidden) continue; bctx.fillStyle = "#ff5a4f"; bctx.beginPath(); bctx.arc(bx(r.x), by(r.y), 4, 0, 6.3); bctx.fill(); bctx.strokeStyle = "#150f0c"; bctx.lineWidth = 1.5; bctx.stroke(); }
    // giocatore
    const p = g.onFoot && g.walker ? g.walker : g.player, px = bx(p.x), py = by(p.y);
    bctx.save(); bctx.translate(px, py); bctx.rotate(p.angle);
    bctx.fillStyle = "#ffffff"; bctx.strokeStyle = "#120c0a"; bctx.lineWidth = 2;
    bctx.beginPath(); bctx.moveTo(11, 0); bctx.lineTo(-8, -7); bctx.lineTo(-4, 0); bctx.lineTo(-8, 7); bctx.closePath(); bctx.fill(); bctx.stroke();
    bctx.restore();
  }

  function init() { buildMapCanvas(); }

  window.Renderer = { init, drawMinimap, drawBigMap };
})();
