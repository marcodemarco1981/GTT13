/* ============================================================
   TAXI UDINE — Renderer 2D (canvas 640x360, pixel art procedurale)
   Tile statici in cache, sprite delle auto, zone, varchi ZTL,
   percorso, minimappa e stradario.
   ============================================================ */
(function () {
  "use strict";
  const M = window.GameMap;
  const VW = 640, VH = 360, TILE = 512;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const minimapCanvas = document.getElementById("minimap");
  const mctx = minimapCanvas.getContext("2d");
  const bigmapCanvas = document.getElementById("bigmap");
  const bctx = bigmapCanvas.getContext("2d");
  mctx.imageSmoothingEnabled = false; bctx.imageSmoothingEnabled = false;

  // ---------------- palette ----------------
  const P = {
    ground: "#b8a380",
    groundAlt: "#b09a76",
    grass: "#7ea25a", grassDark: "#5f8446", forest: "#4f7a48", pitch: "#8fae6b", cemetery: "#9aa37e",
    water: "#5a9cb8", waterLight: "#86c5d9",
    curb: "#dccbaa", asphalt: "#47434c", asphaltMain: "#423e47", stone: "#c9aa79", stoneDark: "rgba(116,86,52,0.5)",
    line: "rgba(243,228,186,0.6)",
    roof: ["#c67a58", "#d4936a", "#ddb07f", "#b96550", "#cfa07a", "#a85d4b", "#e0c196", "#bf8a62"],
    roofEdge: "#5a3c30",
    carGlass: "#26323d", carGlassHi: "#8fc6de",
  };
  const ROAD_ORDER = { pedestrian: 0, living_street: 1, unclassified: 2, residential: 3, tertiary_link: 4, tertiary: 5, secondary_link: 6, secondary: 7, primary_link: 8, primary: 9, trunk_link: 10, trunk: 11 };

  // ---------------- sprite auto ----------------
  function makeCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  function makeCarSprite(body, light, dark, opts = {}) {
    const c = makeCanvas(22, 12), x = c.getContext("2d");
    // ruote
    x.fillStyle = "#17141a";
    x.fillRect(4, 1, 4, 2); x.fillRect(4, 9, 4, 2); x.fillRect(13, 1, 4, 2); x.fillRect(13, 9, 4, 2);
    // carrozzeria
    x.fillStyle = "#241d1c"; x.fillRect(2, 2, 18, 8);
    x.fillStyle = body; x.fillRect(3, 3, 16, 6);
    x.fillStyle = light; x.fillRect(4, 3, 12, 1);
    x.fillStyle = dark; x.fillRect(3, 8, 16, 1);
    // cofano e bagagliaio
    x.fillStyle = light; x.fillRect(15, 4, 3, 1);
    x.fillStyle = dark; x.fillRect(3, 4, 1, 3);
    // abitacolo
    x.fillStyle = body; x.fillRect(6, 3, 7, 6);
    x.fillStyle = light; x.fillRect(6, 3, 6, 1);
    // parabrezza e lunotto
    x.fillStyle = P.carGlass; x.fillRect(13, 3, 2, 6); x.fillRect(5, 4, 1, 4);
    x.fillStyle = P.carGlassHi; x.fillRect(13, 4, 1, 1);
    // fari / stop
    x.fillStyle = "#ffe58a"; x.fillRect(19, 3, 1, 1); x.fillRect(19, 8, 1, 1);
    x.fillStyle = "#ff4b3e"; x.fillRect(2, 3, 1, 1); x.fillRect(2, 8, 1, 1);
    if (opts.taxi) {
      // insegna TAXI sul tetto
      x.fillStyle = "#241d1c"; x.fillRect(8, 0, 6, 3);
      x.fillStyle = "#ffd447"; x.fillRect(9, 1, 4, 1);
      // scacchiera laterale
      x.fillStyle = "#241d1c";
      for (let i = 4; i < 16; i += 2) x.fillRect(i, 8, 1, 1);
    }
    return c;
  }

  function makeTreeSprite(r) {
    const s = Math.ceil(r * 2 + 6);
    const c = makeCanvas(s, s), x = c.getContext("2d");
    const cx = s / 2, cy = s / 2;
    x.fillStyle = "rgba(20,14,10,0.28)";
    x.beginPath(); x.arc(cx + 2, cy + 2.5, r, 0, 6.3); x.fill();
    x.fillStyle = "#3f6b3a"; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill();
    x.fillStyle = "#5d8f4c"; x.beginPath(); x.arc(cx - 1, cy - 1.3, r * 0.72, 0, 6.3); x.fill();
    x.fillStyle = "#86b55f";
    x.fillRect(Math.round(cx - r * 0.45), Math.round(cy - r * 0.55), 2, 2);
    x.fillRect(Math.round(cx + r * 0.1), Math.round(cy - r * 0.1), 1, 1);
    return c;
  }

  const SPR = {};
  function buildSprites() {
    SPR.player = makeCarSprite("#f4f1e8", "#ffffff", "#c9c2b0", { taxi: true });
    SPR.rival = makeCarSprite("#3f7fd0", "#74b0f2", "#27538f", { taxi: true });
    const cols = [
      ["#d9514a", "#ff8a7a", "#98332f"], ["#4f86d6", "#86b6f5", "#2f579c"], ["#46a06b", "#7fd6a0", "#2b6a45"],
      ["#cfc9bc", "#f5f1e6", "#8f897c"], ["#e0913c", "#ffbd6e", "#9c5d1f"], ["#8d70b8", "#b79de0", "#5a4680"],
      ["#b8574f", "#e68a7e", "#77332f"], ["#50a8a3", "#8bdcd6", "#2f6d69"], ["#d6c15a", "#f5e58a", "#8f7f2f"],
    ];
    SPR.cars = cols.map((c) => makeCarSprite(c[0], c[1], c[2]));
    SPR.tree = [makeTreeSprite(9), makeTreeSprite(7), makeTreeSprite(11)];
  }

  // ---------------- tile statici ----------------
  const tileCache = new Map();
  const tileOrder = [];
  function getTile(tx, ty) {
    const key = tx + "," + ty;
    let c = tileCache.get(key);
    if (c) return c;
    c = makeCanvas(TILE, TILE);
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    drawStaticRegion(x, tx * TILE, ty * TILE, TILE);
    tileCache.set(key, c);
    tileOrder.push(key);
    if (tileOrder.length > 70) { tileCache.delete(tileOrder.shift()); }
    return c;
  }

  function drawRoadPath(x, r, ox, oy) {
    x.beginPath();
    const p = r.pts;
    x.moveTo(p[0].x - ox, p[0].y - oy);
    for (let i = 1; i < p.length; i++) x.lineTo(p[i].x - ox, p[i].y - oy);
    x.lineJoin = "round"; x.lineCap = "round";
  }

  function drawStaticRegion(x, wx, wy, size) {
    const x0 = wx, y0 = wy, x1 = wx + size, y1 = wy + size;
    x.save();
    x.beginPath(); x.rect(0, 0, size, size); x.clip();
    x.translate(-wx, -wy);
    // terreno
    x.fillStyle = P.ground; x.fillRect(x0, y0, size, size);
    // parchi
    for (const [kind, flat] of M.parks) {
      // bbox veloce
      let px0 = Infinity, py0 = Infinity, px1 = -Infinity, py1 = -Infinity;
      for (let i = 0; i < flat.length; i += 2) { const px = flat[i], py = flat[i + 1]; if (px < px0) px0 = px; if (px > px1) px1 = px; if (py < py0) py0 = py; if (py > py1) py1 = py; }
      if (px1 < x0 || px0 > x1 || py1 < y0 || py0 > y1) continue;
      x.beginPath(); x.moveTo(flat[0], flat[1]);
      for (let i = 2; i < flat.length; i += 2) x.lineTo(flat[i], flat[i + 1]);
      x.closePath();
      x.fillStyle = kind === "forest" ? P.forest : kind === "pitch" ? P.pitch : kind === "cemetery" ? P.cemetery : kind === "playground" ? "#c7b38c" : kind === "grass" ? "#86a862" : P.grass;
      x.fill();
      x.strokeStyle = "rgba(50,74,40,0.5)"; x.lineWidth = 1.5; x.stroke();
    }
    // rogge e canali
    x.strokeStyle = P.water; x.lineCap = "round"; x.lineJoin = "round";
    for (const [name, kind, flat] of M.waterways || []) {
      let inside = false;
      for (let i = 0; i < flat.length; i += 2) { if (flat[i] >= x0 - 30 && flat[i] <= x1 + 30 && flat[i + 1] >= y0 - 30 && flat[i + 1] <= y1 + 30) { inside = true; break; } }
      if (!inside) continue;
      x.lineWidth = /cormor/i.test(name) ? 18 : /ledra|palma|udine/i.test(name) ? 9 : 6;
      x.beginPath(); x.moveTo(flat[0], flat[1]);
      for (let i = 2; i < flat.length; i += 2) x.lineTo(flat[i], flat[i + 1]);
      x.stroke();
    }
    // acque
    x.fillStyle = P.water; x.strokeStyle = P.waterLight; x.lineWidth = 2;
    for (const flat of M.waters) {
      let inside = false;
      for (let i = 0; i < flat.length; i += 2) { if (flat[i] >= x0 - 20 && flat[i] <= x1 + 20 && flat[i + 1] >= y0 - 20 && flat[i + 1] <= y1 + 20) { inside = true; break; } }
      if (!inside) continue;
      x.beginPath(); x.moveTo(flat[0], flat[1]);
      for (let i = 2; i < flat.length; i += 2) x.lineTo(flat[i], flat[i + 1]);
      x.closePath(); x.fill(); x.stroke();
    }
    // strade visibili nel tile
    const vis = [];
    for (const r of M.roads) {
      if (r.maxX < x0 - 34 || r.minX > x1 + 34 || r.maxY < y0 - 34 || r.minY > y1 + 34) continue;
      vis.push(r);
    }
    // 1) marciapiedi / cordoli
    x.strokeStyle = P.curb;
    for (const r of vis) { drawRoadPath(x, r, 0, 0); x.lineWidth = r.w + 7; x.stroke(); }
    // 2) asfalto o pietra, dalla classe minore alla maggiore
    vis.sort((a, b) => (ROAD_ORDER[a.cls] || 0) - (ROAD_ORDER[b.cls] || 0));
    for (const r of vis) {
      drawRoadPath(x, r, 0, 0);
      if (r.cls === "pedestrian" || r.cls === "living_street") x.strokeStyle = P.stone;
      else if (r.cls === "primary" || r.cls === "trunk" || r.cls === "primary_link" || r.cls === "trunk_link") x.strokeStyle = P.asphaltMain;
      else x.strokeStyle = P.asphalt;
      x.lineWidth = r.w; x.stroke();
    }
    // 3) segnaletica e acciottolato
    for (const r of vis) {
      drawRoadPath(x, r, 0, 0);
      if (r.cls === "pedestrian" || r.cls === "living_street") {
        x.setLineDash([2, 5]); x.lineWidth = r.w - 5; x.strokeStyle = P.stoneDark; x.stroke(); x.setLineDash([]);
      } else if (r.cls === "primary" || r.cls === "secondary" || r.cls === "tertiary" || r.cls === "trunk") {
        x.setLineDash([10, 10]); x.lineWidth = 1.6; x.strokeStyle = P.line; x.stroke(); x.setLineDash([]);
        if (r.cls === "trunk" || r.cls === "primary") {
          // bordo continuo sottile
          x.setLineDash([]); x.lineWidth = 1; x.strokeStyle = "rgba(243,228,186,0.18)"; x.stroke();
        }
      } else if (r.cls !== "primary_link" && r.cls !== "secondary_link" && r.cls !== "tertiary_link" && r.cls !== "trunk_link") {
        x.setLineDash([4, 12]); x.lineWidth = 1; x.strokeStyle = "rgba(243,228,186,0.22)"; x.stroke(); x.setLineDash([]);
      }
    }
    // 4) rotonde: aiuola verde
    for (const [rx, ry, rr] of M.roundabouts) {
      if (rx + rr < x0 - 20 || rx - rr > x1 + 20 || ry + rr < y0 - 20 || ry - rr > y1 + 20) continue;
      x.beginPath(); x.arc(rx, ry, rr + 4, 0, 6.3); x.fillStyle = P.curb; x.fill();
      x.beginPath(); x.arc(rx, ry, rr, 0, 6.3); x.fillStyle = "#79a458"; x.fill();
      x.strokeStyle = "#557d43"; x.lineWidth = 1.5; x.stroke();
      x.beginPath(); x.arc(rx - rr * 0.2, ry - rr * 0.2, rr * 0.45, 0, 6.3); x.fillStyle = "#8cb765"; x.fill();
    }
    // 5) edifici
    for (const b of M.buildings) {
      if (b.x1 < x0 - 6 || b.x0 > x1 + 6 || b.y1 < y0 - 6 || b.y0 > y1 + 6) continue;
      const f = b.flat;
      x.beginPath(); x.moveTo(f[0], f[1]);
      for (let i = 2; i < f.length; i += 2) x.lineTo(f[i], f[i + 1]);
      x.closePath();
      x.fillStyle = P.roof[b.seed % P.roof.length]; x.fill();
      x.strokeStyle = P.roofEdge; x.lineWidth = 1.3; x.stroke();
      const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
      if (bw * bh > 700 && bw > 14 && bh > 14) {
        // abbaino / terrazza sul tetto
        const k = 0.55;
        x.save();
        x.translate(b.cx, b.cy); x.scale(k, k); x.translate(-b.cx, -b.cy);
        x.beginPath(); x.moveTo(f[0], f[1]);
        for (let i = 2; i < f.length; i += 2) x.lineTo(f[i], f[i + 1]);
        x.closePath();
        x.fillStyle = "rgba(255,238,205,0.22)"; x.fill();
        x.strokeStyle = "rgba(90,60,48,0.35)"; x.lineWidth = 1.2; x.stroke();
        x.restore();
        // comignolo
        const cx = b.x0 + bw * (0.25 + 0.12 * (b.seed % 5));
        const cy = b.y0 + bh * (0.3 + 0.1 * (b.seed % 3));
        x.fillStyle = "rgba(70,44,36,0.55)"; x.fillRect(Math.round(cx), Math.round(cy), 3, 3);
      }
    }
    // 6) alberi
    for (const [tx, ty, v] of M.trees) {
      if (tx < x0 - 16 || tx > x1 + 16 || ty < y0 - 16 || ty > y1 + 16) continue;
      const sp = SPR.tree[v % 3];
      x.drawImage(sp, tx - sp.width / 2, ty - sp.height / 2);
    }
    x.restore();
  }

  // ---------------- etichette strade ----------------
  const streetLabels = [];
  function buildStreetLabels() {
    const prio = { trunk: 6, primary: 5, secondary: 4, tertiary: 3, residential: 2, unclassified: 2, pedestrian: 1, living_street: 1 };
    for (const r of M.roads) {
      if (!r.name || r.len < 150) continue;
      if (!(r.cls in prio)) continue;
      if (r.cls === "residential" && r.len < 260) continue;
      if (r.cls === "pedestrian" && r.len < 200) continue;
      // punto a meta' strada
      let half = r.len / 2, acc = 0, mx = 0, my = 0, ang = 0;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const a = r.pts[i], b = r.pts[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y);
        if (acc + d >= half) { const t = (half - acc) / d; mx = a.x + (b.x - a.x) * t; my = a.y + (b.y - a.y) * t; ang = Math.atan2(b.y - a.y, b.x - a.x); break; }
        acc += d;
      }
      if (mx > M.X0 + 40 && my > M.Y0 + 40 && mx < M.X1 - 40 && my < M.Y1 - 40) streetLabels.push({ name: r.name, x: mx, y: my, ang, prio: prio[r.cls], len: r.len });
    }
    streetLabels.sort((a, b) => b.prio - a.prio || b.len - a.len);
  }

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

  // ---------------- utility coordinate ----------------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  let cam = { x: 0, y: 0, z: 1, sx: 0, sy: 0 };
  let animT = 0;

  function drawCarSprite(sprite, wx, wy, ang, scale = 1) {
    const sx = (wx - cam.x) * cam.z + VW / 2 + cam.sx;
    const sy = (wy - cam.y) * cam.z + VH / 2 + cam.sy;
    if (sx < -40 || sx > VW + 40 || sy < -40 || sy > VH + 40) return;
    // ombra
    ctx.save();
    ctx.translate(sx + 1.5, sy + 2);
    ctx.rotate(ang);
    ctx.fillStyle = "rgba(12,9,8,0.34)";
    ctx.fillRect(-9 * scale, -4 * scale, 19 * scale, 8.5 * scale);
    ctx.restore();
    ctx.save();
    ctx.translate(sx, sy); ctx.rotate(ang); ctx.scale(scale, scale);
    ctx.drawImage(sprite, -11, -6);
    ctx.restore();
  }

  function drawWorldText(text, wx, wy, color, size = 10, align = "center", dy = 0) {
    const sx = (wx - cam.x) * cam.z + VW / 2 + cam.sx;
    const sy = (wy - cam.y) * cam.z + VH / 2 + cam.sy + dy;
    ctx.font = "bold " + size + "px 'SF Mono', Menlo, Consolas, monospace";
    ctx.textAlign = align; ctx.textBaseline = "middle";
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(18,12,10,0.85)"; ctx.lineJoin = "round";
    ctx.strokeText(text, sx, sy);
    ctx.fillStyle = color; ctx.fillText(text, sx, sy);
  }

  function drawPin(wx, wy, title, name, color, icon) {
    const sx = (wx - cam.x) * cam.z + VW / 2 + cam.sx;
    const sy = (wy - cam.y) * cam.z + VH / 2 + cam.sy;
    const bob = Math.sin(animT * 5) * 2.5;
    ctx.font = "bold 8px 'SF Mono', Menlo, Consolas, monospace";
    const wTitle = ctx.measureText(title).width;
    ctx.font = "bold 9px 'SF Mono', Menlo, Consolas, monospace";
    const wName = ctx.measureText(name).width;
    const w = Math.max(wTitle + 14, wName + 12) + 6, h = 27;
    let bx = Math.round(sx - w / 2), by = Math.round(sy - 62 + bob);
    bx = clamp(bx, 4, VW - w - 4); by = clamp(by, 4, VH - 40);
    // riquadro
    ctx.fillStyle = "rgba(22,15,12,0.92)"; ctx.fillRect(bx, by, w, h);
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, h - 1);
    // freccia giu'
    ctx.fillStyle = "rgba(22,15,12,0.92)";
    ctx.beginPath(); ctx.moveTo(sx - 5, by + h); ctx.lineTo(sx + 5, by + h); ctx.lineTo(sx, by + h + 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(sx - 5, by + h); ctx.lineTo(sx, by + h + 6); ctx.lineTo(sx + 5, by + h); ctx.stroke();
    // testi
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = "bold 8px 'SF Mono', Menlo, Consolas, monospace"; ctx.fillStyle = color;
    ctx.fillText(title, bx + 6, by + 8);
    ctx.font = "bold 9px 'SF Mono', Menlo, Consolas, monospace"; ctx.fillStyle = "#fff3d6";
    ctx.fillText(name, bx + 6, by + 19);
  }

  // ---------------- disegno zona obiettivo ----------------
  function drawZone(wx, wy, color, fill, radius, title, name) {
    const sx = (wx - cam.x) * cam.z + VW / 2 + cam.sx;
    const sy = (wy - cam.y) * cam.z + VH / 2 + cam.sy;
    if (sx < -120 || sx > VW + 120 || sy < -120 || sy > VH + 120) return;
    const R = radius * cam.z;
    const pulse = 0.5 + 0.5 * Math.sin(animT * 5);
    // alone interno
    ctx.beginPath(); ctx.arc(sx, sy, R, 0, 6.3); ctx.fillStyle = fill; ctx.fill();
    // anello principale
    ctx.beginPath(); ctx.arc(sx, sy, R, 0, 6.3); ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke();
    // anello che si espande
    const ex = (animT * 0.9) % 1;
    ctx.beginPath(); ctx.arc(sx, sy, R * (0.7 + ex * 0.6), 0, 6.3); ctx.globalAlpha = 0.55 * (1 - ex); ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.stroke(); ctx.globalAlpha = 1;
    // rombo centrale
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI / 4);
    const d = 6 + pulse * 1.5; ctx.fillStyle = color; ctx.fillRect(-d / 2, -d / 2, d, d);
    ctx.restore();
    if (title) drawPin(wx, wy, title, name, color);
  }

  // ---------------- render principale ----------------
  function render(g) {
    animT = g.animT || 0;
    const p = g.player;
    cam.x = g.camera.x; cam.y = g.camera.y; cam.z = g.camera.zoom;
    const sh = g.camera.shake || 0;
    cam.sx = sh > 0.05 ? (Math.random() * 2 - 1) * sh : 0;
    cam.sy = sh > 0.05 ? (Math.random() * 2 - 1) * sh : 0;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#2a2420"; ctx.fillRect(0, 0, VW, VH);

    // ---- tile statici ----
    const halfW = VW / 2 / cam.z, halfH = VH / 2 / cam.z;
    const wx0 = cam.x - halfW - Math.abs(cam.sx) / cam.z - 2, wx1 = cam.x + halfW + Math.abs(cam.sx) / cam.z + 2;
    const wy0 = cam.y - halfH - Math.abs(cam.sy) / cam.z - 2, wy1 = cam.y + halfH + Math.abs(cam.sy) / cam.z + 2;
    const tx0 = Math.floor(wx0 / TILE), tx1 = Math.floor(wx1 / TILE), ty0 = Math.floor(wy0 / TILE), ty1 = Math.floor(wy1 / TILE);
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        if ((tx + 1) * TILE <= M.X0 || (ty + 1) * TILE <= M.Y0 || tx * TILE >= M.X1 || ty * TILE >= M.Y1) continue;
        const tile = getTile(tx, ty);
        const sx = (tx * TILE - cam.x) * cam.z + VW / 2 + cam.sx;
        const sy = (ty * TILE - cam.y) * cam.z + VH / 2 + cam.sy;
        ctx.drawImage(tile, Math.round(sx), Math.round(sy), Math.ceil(TILE * cam.z), Math.ceil(TILE * cam.z));
      }
    }

    // ---- etichette strade ----
    if (g.showLabels) {
      ctx.save();
      const used = [];
      let drawn = 0;
      ctx.font = "bold 9px 'SF Mono', Menlo, Consolas, monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const L of streetLabels) {
        if (drawn >= 16) break;
        if (L.x < wx0 - 40 || L.x > wx1 + 40 || L.y < wy0 - 20 || L.y > wy1 + 20) continue;
        let clash = false;
        for (const u of used) { if (Math.abs(u.x - L.x) < 150 && Math.abs(u.y - L.y) < 44) { clash = true; break; } }
        if (clash) continue;
        used.push(L);
        const sx = (L.x - cam.x) * cam.z + VW / 2 + cam.sx, sy = (L.y - cam.y) * cam.z + VH / 2 + cam.sy;
        ctx.save(); ctx.translate(sx, sy);
        let a = L.ang; if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
        ctx.rotate(a);
        ctx.lineWidth = 3; ctx.strokeStyle = "rgba(20,14,12,0.55)";
        ctx.strokeText(L.name, 0, 0);
        ctx.fillStyle = "rgba(255,243,214,0.62)";
        ctx.fillText(L.name, 0, 0);
        ctx.restore();
        drawn++;
      }
      ctx.restore();
    }

    // ---- scia del percorso ----
    if (g.route && g.route.poly && g.route.poly.length > 1) {
      const poly = g.route.poly;
      ctx.save();
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < poly.length; i++) {
          const sx = (poly[i].x - cam.x) * cam.z + VW / 2 + cam.sx, sy = (poly[i].y - cam.y) * cam.z + VH / 2 + cam.sy;
          if (!started) { ctx.moveTo(sx, sy); started = true; } else ctx.lineTo(sx, sy);
        }
        ctx.setLineDash([10, 9]); ctx.lineDashOffset = -animT * 32;
        ctx.lineWidth = pass === 0 ? 5 : 2;
        ctx.strokeStyle = pass === 0 ? "rgba(255,190,70,0.28)" : "rgba(255,224,140,0.82)";
        ctx.stroke();
      }
      ctx.restore();
    }

    // ---- tracce di gomma ----
    if (g.skids && g.skids.length) {
      ctx.save(); ctx.lineCap = "round";
      for (const s of g.skids) {
        const a = s.a;
        ctx.strokeStyle = "rgba(24,20,22," + a.toFixed(3) + ")"; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo((s.x1 - cam.x) * cam.z + VW / 2 + cam.sx, (s.y1 - cam.y) * cam.z + VH / 2 + cam.sy);
        ctx.lineTo((s.x2 - cam.x) * cam.z + VW / 2 + cam.sx, (s.y2 - cam.y) * cam.z + VH / 2 + cam.sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ---- varchi ZTL ----
    if (g.gates) {
      for (const gt of g.gates) {
        if (gt.x < wx0 - 60 || gt.x > wx1 + 60 || gt.y < wy0 - 60 || gt.y > wy1 + 60) continue;
        const sx = (gt.x - cam.x) * cam.z + VW / 2 + cam.sx, sy = (gt.y - cam.y) * cam.z + VH / 2 + cam.sy;
        const col = gt.red ? "#ff4b3e" : "#4be07a";
        const glow = gt.red ? "rgba(255,75,62," : "rgba(75,224,122,";
        const pulse = 0.55 + 0.45 * Math.sin(animT * (gt.red ? 9 : 4) + gt.id);
        const nx = -Math.sin(gt.angle), ny = Math.cos(gt.angle);
        const half = gt.hw + 5;
        const ax = sx + nx * half * cam.z, ay = sy + ny * half * cam.z;
        const bx = sx - nx * half * cam.z, by = sy - ny * half * cam.z;
        // barra luminosa attraverso la strada
        ctx.lineCap = "round";
        ctx.strokeStyle = glow + (0.2 * pulse).toFixed(2) + ")"; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        // paline
        for (const [qx, qy] of [[ax, ay], [bx, by]]) {
          ctx.fillStyle = "#1c1512"; ctx.fillRect(qx - 2.5, qy - 2.5, 5, 5);
          ctx.fillStyle = col; ctx.fillRect(qx - 1.5, qy - 1.5, 3, 3);
        }
        // telecamera
        const cx2 = ax - nx * 9 * cam.z, cy2 = ay - ny * 9 * cam.z;
        ctx.fillStyle = "#1c1512"; ctx.fillRect(cx2 - 3, cy2 - 3, 6, 6);
        ctx.fillStyle = "#f2e6c8"; ctx.fillRect(cx2 - 1, cy2 - 1, 2, 2);
      }
    }

    // ---- zone obiettivo ----
    if (g.call && g.call.pickup && (g.call.phase === "pickup" || g.call.phase === "calling")) {
      drawZone(g.call.pickup.x, g.call.pickup.y, "#ffd447", "rgba(255,212,71,0.13)", 50, "CLIENTE", g.call.pickup.name);
    }
    if (g.call && g.call.dest && g.call.phase === "carrying") {
      drawZone(g.call.dest.x, g.call.dest.y, "#6fe08a", "rgba(111,224,138,0.14)", 50, "DESTINAZIONE", g.call.dest.name);
    }

    // ---- pedoni ambientali ----
    if (g.peds) {
      for (const pd of g.peds) {
        if (pd.x < wx0 - 10 || pd.x > wx1 + 10 || pd.y < wy0 - 10 || pd.y > wy1 + 10) continue;
        const sx = (pd.x - cam.x) * cam.z + VW / 2 + cam.sx, sy = (pd.y - cam.y) * cam.z + VH / 2 + cam.sy;
        ctx.fillStyle = "rgba(15,10,8,0.3)"; ctx.fillRect(Math.round(sx) - 1, Math.round(sy) + 1, 4, 2);
        ctx.fillStyle = "#e9b98f"; ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 4, 3, 2);
        ctx.fillStyle = pd.c; ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 2, 3, 3);
        ctx.fillStyle = "#2a2320"; ctx.fillRect(Math.round(sx) - 1, Math.round(sy) + 1, 1, 1); ctx.fillRect(Math.round(sx) + 1, Math.round(sy) + 1, 1, 1);
      }
    }

    // ---- traffico ----
    if (g.traffic) {
      for (const c of g.traffic) drawCarSprite(SPR.cars[c.color % SPR.cars.length], c.x, c.y, c.angle, c.scale || 1);
    }
    // L'auto di una missione, con freccia viola.
    if (g.fugitive) {
      const q = g.fugitive;
      drawCarSprite(SPR.rival, q.x, q.y, q.angle, 1);
      const sx = (q.x - cam.x) * cam.z + VW / 2 + cam.sx, sy = (q.y - cam.y) * cam.z + VH / 2 + cam.sy;
      ctx.fillStyle = "#b06bff"; ctx.beginPath(); ctx.moveTo(sx, sy - 16); ctx.lineTo(sx - 6, sy - 27); ctx.lineTo(sx + 6, sy - 27); ctx.closePath(); ctx.fill();
    }
    // ---- rivali ----
    if (g.rivals) {
      for (const r of g.rivals) {
        if (r.hidden) continue;
        drawCarSprite(SPR.rival, r.x, r.y, r.angle, 1);
        const sx = (r.x - cam.x) * cam.z + VW / 2 + cam.sx, sy = (r.y - cam.y) * cam.z + VH / 2 + cam.sy;
        if (sx > -20 && sx < VW + 20 && sy > -20 && sy < VH + 20) {
          const bob = Math.sin(animT * 7 + r.id) * 2;
          ctx.fillStyle = "#ff5a4f"; ctx.strokeStyle = "#1c1210"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(sx, sy - 16 + bob); ctx.lineTo(sx - 5, sy - 25 + bob); ctx.lineTo(sx + 5, sy - 25 + bob); ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
      }
    }

    // ---- volante dei vigili ----
    if (g.police) {
      drawCarSprite(SPR.police || (SPR.police = makeCarSprite("#eef2f5", "#ffffff", "#2b5fd9")), g.police.x, g.police.y, g.police.angle, 1);
      drawWorldText("●", g.police.x, g.police.y, Math.floor(animT * 6) % 2 ? "#4a8bff" : "#ff4b3e", 11, "center", -12);
    }

    // ---- giocatore ----
    if (p) {
      if (p.blink && Math.floor(animT * 12) % 2 === 0) { /* lampeggio invulnerabilita' */ }
      const color = window.TaxiGame?.taxiColor() || "#f4f1e8";
      if (SPR.playerColor !== color) {
        SPR.player = makeCarSprite(color, color, "#c9c2b0", { taxi: true });
        SPR.playerColor = color;
      }
      drawCarSprite(SPR.player, p.x, p.y, p.angle, 1);
      // freccia guida attorno all'auto
      if (g.call && g.call.phase !== "idle" && g.call.phase !== "delivered" && g.guidePoint) {
        const dx = g.guidePoint.x - p.x, dy = g.guidePoint.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 46) {
          const a = Math.atan2(dy, dx);
          const sx = (p.x - cam.x) * cam.z + VW / 2 + cam.sx + Math.cos(a) * 34 * cam.z;
          const sy = (p.y - cam.y) * cam.z + VH / 2 + cam.sy + Math.sin(a) * 34 * cam.z;
          const bob = Math.sin(animT * 8) * 2;
          ctx.save(); ctx.translate(sx + Math.cos(a) * bob, sy + Math.sin(a) * bob); ctx.rotate(a);
          ctx.fillStyle = "#ffd447"; ctx.strokeStyle = "#241a0c"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -5.5); ctx.lineTo(-1.5, 0); ctx.lineTo(-4, 5.5); ctx.closePath();
          ctx.fill(); ctx.stroke(); ctx.restore();
        }
      }
    }

    // ---- particelle ----
    if (g.particles) {
      for (const pt of g.particles) {
        const sx = (pt.x - cam.x) * cam.z + VW / 2 + cam.sx, sy = (pt.y - cam.y) * cam.z + VH / 2 + cam.sy;
        if (sx < -20 || sx > VW + 20 || sy < -20 || sy > VH + 20) continue;
        const a = Math.max(0, pt.life / pt.maxLife);
        if (pt.kind === "spark") {
          ctx.fillStyle = pt.color || "#ffe38a"; ctx.globalAlpha = a;
          ctx.fillRect(Math.round(sx), Math.round(sy), pt.size, pt.size);
        } else if (pt.kind === "ring") {
          ctx.globalAlpha = a * 0.8; ctx.strokeStyle = pt.color || "#fff"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(sx, sy, pt.size * (1.6 - a), 0, 6.3); ctx.stroke();
        } else {
          ctx.fillStyle = pt.color || "rgba(230,220,205,0.5)"; ctx.globalAlpha = a * 0.7;
          const s = Math.round(pt.size * (1.6 - a * 0.6));
          ctx.fillRect(Math.round(sx - s / 2), Math.round(sy - s / 2), s, s);
        }
      }
      ctx.globalAlpha = 1;
    }

    // ---- testi fluttuanti ----
    if (g.pops) {
      for (const pop of g.pops) {
        const k = pop.t / pop.life;
        drawWorldText(pop.text, pop.x, pop.y, pop.color, pop.size || 11, "center", -26 * k);
      }
    }

    // ---- vignettatura leggera ----
    const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.42, VW / 2, VH / 2, VH * 0.95);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(10,6,4,0.34)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);

    // ---- stato "fuori strada" / derapata: striscia a bordo? ----
    if (g.nightTint) {
      ctx.fillStyle = "rgba(18,16,46,0.16)"; ctx.fillRect(0, 0, VW, VH);
    }
  }

  // ---------------- minimappa ----------------
  const MM_SPAN = 4200; // px di mondo coperti dalla larghezza della minimappa
  function drawMinimap(g) {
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

  function init() {
    buildSprites();
    buildStreetLabels();
    buildMapCanvas();
  }

  function resize() {
    const pad = 0;
    const vw = window.innerWidth, vh = window.innerHeight;
    const scale = Math.min(vw / VW, vh / VH);
    canvas.style.width = Math.round(VW * scale) + "px";
    canvas.style.height = Math.round(VH * scale) + "px";
  }

  window.Renderer = { init, resize, render, drawMinimap, drawBigMap, VW, VH };
})();
