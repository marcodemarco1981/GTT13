// ============================================================
// LUOGHI DELLA STORIA: la Pizzeria "Al Quadrifoglio" (da Mario) in Via Treppo
// e la casa di Marco, amico del tassista, in Via Lauzacco 11.
// Si appoggiano sulla facciata dell'edificio più vicino (nessun edificio viene tolto).
// ============================================================
export function initPlaces({ THREE, scene, M, G, camera, singleCar }) {
  let marcoCar = null;
  const world = (lat, lon) => {
    const mlon = 111320 * Math.cos(46.068 * Math.PI / 180);
    return { x: Math.round((lon - 13.196) * mlon * 3), y: Math.round((46.084 - lat) * 110540 * 3) };
  };
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1), cylGeo = new THREE.CylinderGeometry(1, 1, 1, 12), sphGeo = new THREE.SphereGeometry(1, 12, 10);
  const put = (p, geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  const box = (p, m, x, y, z, w, h, d) => put(p, boxGeo, m, x, y, z, w, h, d);
  const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const sprite = (p, map, w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m; };

  // Gruppo orientato sulla facciata più vicina al punto: +z locale = verso la strada.
  function facade(AT, name) {
    let best = null;
    for (const b of M.buildings) {
      if (Math.hypot(b.cx - AT.x, b.cy - AT.y) > 260) continue;
      const f = b.flat, n = f.length;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
        const r = M.segDist2(AT.x, AT.y, f[j], f[j + 1], f[i], f[i + 1]);
        if (!best || r.d2 < best.d2) best = { d2: r.d2, qx: r.qx, qy: r.qy, ax: f[j], ay: f[j + 1], bx: f[i], by: f[i + 1], flat: f };
      }
    }
    if (!best) return null;
    const len = Math.hypot(best.bx - best.ax, best.by - best.ay) || 1;
    let nx = -(best.by - best.ay) / len, ny = (best.bx - best.ax) / len;
    if (M.pointInPoly(best.qx + nx * 4, best.qy + ny * 4, best.flat)) { nx = -nx; ny = -ny; }
    const g = new THREE.Group(); g.name = name;
    g.position.set(best.qx + nx * 0.5, 0, best.qy + ny * 0.5);
    g.rotation.y = Math.atan2(nx, ny);
    return { g, len };
  }
  const nightMats = [];
  const entries = [];

  // ====================== PIZZERIE (Al Quadrifoglio, Da Mario) ======================
  function pizzeria(AT, name, o) {
    {
    const F = facade(AT, name);
    if (F) {
      const { g } = F, W = Math.max(24, Math.min(F.len - 4, 40));
      const green = std(o.sign), cream = std("#f3ead3"), red = std(o.awning), wood = std("#7a4a28"), dark = std("#2a2420");
      const glass = std("#3a4f55", { metalness: 0.3, roughness: 0.15, emissive: "#ffcf7a", emissiveIntensity: 0.25 }); nightMats.push(glass);
      // zoccolo, vetrine e porta in legno
      box(g, dark, 0, 0.6, 0.4, W, 1.2, 0.9);
      box(g, glass, -W * 0.25, 5.6, 0.3, W * 0.38, 8.2, 0.4);
      box(g, glass, W * 0.28, 5.6, 0.3, W * 0.3, 8.2, 0.4);
      box(g, wood, 0, 5.0, 0.6, 5.5, 9.6, 0.5);
      box(g, glass, 0, 6.8, 0.9, 3.2, 4.4, 0.2);
      box(g, cream, 0, 10.4, 0.6, W, 0.7, 0.7);
      // tenda a strisce rosse e bianche
      const stripes = tex(256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#f6f0e2" : o.awning; c.fillRect(i * w / 16, 0, w / 16 + 1, h); } });
      const awn = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 0.5, 6), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.8 }));
      awn.position.set(0, 10.8, 3.2); awn.rotation.x = 0.28; awn.castShadow = true; g.add(awn);
      box(g, red, 0, 9.6, 5.9, W + 2, 0.9, 0.3);
      // insegna verde con quadrifoglio
      box(g, green, 0, 14.6, 0.9, W + 2, 4.4, 1.6);
      const clover = (c, x, y, r) => { c.fillStyle = "#7ed957"; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.arc(x + dx * r * 0.62, y + dy * r * 0.62, r * 0.62, 0, 7); c.fill(); } c.strokeStyle = "#7ed957"; c.lineWidth = r * 0.22; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 0.5, y + r * 1.6); c.stroke(); };
      const signTex = tex(1024, 240, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        if (o.clover) { clover(c, 92, h * 0.5, 52); clover(c, w - 92, h * 0.5, 52); }
        c.fillStyle = "#f3ead3"; c.textAlign = "center"; c.textBaseline = "middle";
        c.font = "bold " + (o.clover ? 78 : 100) + "px Georgia, serif"; c.fillText(o.title, w / 2, o.sub ? h * 0.38 : h * 0.5);
        if (o.sub) { c.fillStyle = "#ffd96b"; c.font = "italic bold 56px Georgia, serif"; c.fillText(o.sub, w / 2, h * 0.8); }
      });
      sprite(g, signTex, Math.min(W * 0.95, 38), Math.min(W * 0.95, 38) * 240 / 1024, 0, 14.6, 1.75);
      // lavagna con le pizze e insegna "APERTO"
      const board = tex(128, 192, (c, w, h) => {
        c.fillStyle = "#26302c"; c.fillRect(0, 0, w, h); c.fillStyle = "#f3ead3"; c.textAlign = "center"; c.font = "bold 22px Georgia"; c.fillText("MENU", w / 2, 28);
        c.font = "17px Georgia"; ["Margherita 7", "Diavola 8", "Frico 10", "4 Formaggi 9"].forEach((t, i) => c.fillText(t, w / 2, 62 + i * 28));
        c.fillStyle = "#c4262e"; c.fillText("forno a legna", w / 2, 178);
      });
      sprite(g, board, 4.4, 6.6, W * 0.5 - 2, 3.5, 6.4);
      const open = std("#ff4b3e", { emissive: "#ff2a1a", emissiveIntensity: 0.5 }); nightMats.push(open);
      box(g, open, -W * 0.25, 8.4, 0.75, 6, 1.1, 0.15);
      sprite(g, tex(192, 40, (c, w, h) => { c.fillStyle = "#fff"; c.font = "bold 28px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("APERTO", w / 2, h / 2); }), 5.6, 1.1, -W * 0.25, 8.4, 0.86);
      // tavolini fuori con ombrellone e sedie
      const tableMat = std("#e8dcc0"), chairMat = std("#7a4a28");
      for (const x of [-W * 0.32, W * 0.32]) {
        put(g, cylGeo, tableMat, x, 3.2, 9, 2.2, 0.35, 2.2);
        put(g, cylGeo, dark, x, 1.6, 9, 0.35, 3.2, 0.35);
        put(g, sphGeo, red, x, 9.6, 9, 4.6, 1.2, 4.6);
        put(g, cylGeo, dark, x, 5.5, 9, 0.25, 8, 0.25);
        for (const [dx, dz] of [[-2.6, 0], [2.6, 0], [0, -2.6], [0, 2.6]]) box(g, chairMat, x + dx, 1.8, 9 + dz, 1.3, 2.6, 1.3);
      }
      // totem sul marciapiede
      put(g, cylGeo, dark, -W / 2 - 4, 7, 8, 0.4, 14, 0.4);
      box(g, green, -W / 2 - 4, 15, 8, 6.4, 6.4, 0.8);
      const totemTex = tex(128, 128, (c, w, h) => { if (o.clover) clover(c, w / 2, h * 0.36, 30); else { c.fillStyle = "#f3ead3"; c.font = "bold 34px Georgia"; c.textAlign = "center"; c.fillText("PIZZA", w / 2, h * 0.4); } c.fillStyle = "#f3ead3"; c.font = "bold 20px Georgia"; c.textAlign = "center"; c.fillText(o.totem, w / 2, h * 0.84); });
      sprite(g, totemTex, 6, 6, -W / 2 - 4, 15, 8.45);
      sprite(g, totemTex, 6, 6, -W / 2 - 4, 15, 7.55, Math.PI);
      scene.add(g); entries.push(g);
    }
    }
  }
  pizzeria(world(46.06518, 13.24272), "Pizzeria Al Quadrifoglio", { sign: "#1f6b3a", awning: "#c4262e", title: "PIZZERIA AL QUADRIFOGLIO", sub: "", clover: true, totem: "Al Quadrifoglio" });
  pizzeria(world(46.0436256, 13.2547015), "Pizzeria da Mario", { sign: "#8a1c1c", awning: "#2f7a3c", title: "PIZZERIA DA MARIO", sub: "Via Baldasseria Bassa", clover: false, totem: "Da Mario" });

  // ====================== CASA DI MARCO · VIA LAUZACCO 11 ======================
  {
    const AT = world(46.0425466, 13.2558565);
    const F = facade(AT, "Casa di Marco");
    if (F) {
      const { g } = F;
      const wall = std("#e9d9b6"), roofMat = std("#9a4a34"), wood = std("#6b4226"), dark = std("#2a2420"), stone = std("#9c9a93"), hedge = std("#3f7a3a");
      const warm = std("#ffd9a0", { emissive: "#ffb84d", emissiveIntensity: 0.15 }); nightMats.push(warm);
      // portoncino, soglia e porticato
      box(g, stone, 0, 0.5, 2.6, 16, 1.0, 5.4);
      box(g, wood, 0, 5.2, 0.7, 4.6, 9.6, 0.5);
      box(g, warm, 0, 7.6, 0.98, 2.4, 3.2, 0.2);
      box(g, wall, 0, 11.0, 3.6, 12, 0.7, 6.6);
      box(g, roofMat, 0, 11.8, 3.6, 13, 0.7, 7.4);
      for (const x of [-5.4, 5.4]) put(g, cylGeo, wall, x, 5.8, 6.2, 0.6, 10.6, 0.6);
      // finestre ai lati della porta con persiane
      for (const x of [-9.5, 9.5]) { box(g, warm, x, 6.8, 0.55, 5.2, 5.4, 0.3); box(g, hedge, x - 3.3, 6.8, 0.8, 1.2, 5.6, 0.3); box(g, hedge, x + 3.3, 6.8, 0.8, 1.2, 5.6, 0.3); }
      // targa col numero civico e campanello "MARCO"
      sprite(g, tex(128, 64, (c, w, h) => { c.fillStyle = "#1c4fa0"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "bold 22px Arial"; c.textAlign = "center"; c.fillText("VIA LAUZACCO", w / 2, 24); c.font = "bold 30px Arial"; c.fillText("11", w / 2, 54); }), 4.4, 2.2, 4.4, 8.6, 1.0);
      sprite(g, tex(128, 48, (c, w, h) => { c.fillStyle = "#f3ead3"; c.fillRect(0, 0, w, h); c.strokeStyle = "#6b4226"; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = "#2a2420"; c.font = "bold 26px Georgia"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("MARCO", w / 2, h / 2); }), 3.4, 1.3, -4.4, 6.6, 1.0);
      // insegna in alto, leggibile dalla strada
      box(g, wood, 0, 17.4, 2.4, 22, 5.2, 0.8);
      sprite(g, tex(1024, 240, (c, w, h) => {
        c.fillStyle = "#f3ead3"; c.textAlign = "center"; c.textBaseline = "middle";
        c.font = "bold 130px Georgia, serif"; c.fillText("Casa di Marco", w / 2, h * 0.5);
      }), 21, 4.9, 0, 17.4, 2.85);
      // siepe, cancelletto, cassetta delle lettere e bici appoggiata
      for (const x of [-11, 11]) box(g, hedge, x, 2, 8.5, 8, 4, 3);
      box(g, dark, 0, 2.2, 10.5, 7, 0.5, 0.5);
      for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) box(g, dark, x, 1.4, 10.5, 0.3, 2.8, 0.3);
      box(g, red(), 13.5, 4.2, 10.5, 1.8, 1.2, 1.2); box(g, dark, 13.5, 2.0, 10.5, 0.4, 4, 0.4);
      // un vaso con le piante sulla soglia
      put(g, cylGeo, std("#a8553a"), -6.8, 1.6, 4.5, 1.1, 1.8, 1.1); put(g, sphGeo, std("#4f8f3d"), -6.8, 3.6, 4.5, 1.6, 1.6, 1.6);
      scene.add(g); entries.push(g);
      // L'auto di Marco (GTT-Prova-Blender/mezzi/auto_marco.py), nel primo posto libero accanto al cancelletto, fuori dalla carreggiata.
      const ry = g.rotation.y, cs = Math.cos(ry), sn = Math.sin(ry), at = (u, v) => [g.position.x + u * cs + v * sn, g.position.z - u * sn + v * cs];
      search: for (const turn of [Math.PI / 2, 0]) for (const v of [9.5, 13, 17, 21]) for (const u of [27, -27, 31, -31, 36, -36, 42, -42]) {
        const [x, z] = at(u, v), a = ry + turn, dx = Math.sin(a), dz = Math.cos(a);
        if ([-7, 0, 7].some(k => { const X = x + dx * k, Z = z + dz * k, r = M.nearestRoad(X, Z); return M.collideBuildings(X, Z, 5) || r && r.dist < r.w / 2 + 5; })) continue;
        marcoCar = { x, z, yaw: a };
        singleCar?.("marco").then(m => { if (!m) return; const c = new THREE.Group(); c.name = "Auto di Marco"; c.position.set(x, 0, z); c.rotation.y = a; c.add(m); scene.add(c); entries.push(c); });
        break search;
      }
    }
  }

  // ====================== BAR TABACCHERIA MANHATTAN (Viale Palmanova 89) ======================
  {
    const F = facade(world(46.0532316, 13.2467589), "Bar Tabaccheria Manhattan");
    if (F) {
      const { g } = F, W = Math.max(22, Math.min(F.len - 4, 34));
      const navy = std("#17283f"), cream = std("#efe6cf"), dark = std("#2a2420"), brass = std("#c9a24a", { metalness: 0.5, roughness: 0.4 });
      const glass = std("#3a4f58", { metalness: 0.3, roughness: 0.15, emissive: "#ffcf7a", emissiveIntensity: 0.25 }); nightMats.push(glass);
      box(g, dark, 0, 0.6, 0.4, W, 1.2, 0.9);
      box(g, glass, -W * 0.27, 5.8, 0.3, W * 0.42, 8.6, 0.4);
      box(g, glass, W * 0.3, 5.8, 0.3, W * 0.28, 8.6, 0.4);
      box(g, glass, 0, 5.2, 0.7, 5.2, 9.2, 0.4);
      box(g, brass, 0, 5.2, 0.95, 0.4, 9.4, 0.3);
      box(g, cream, 0, 10.6, 0.6, W, 0.7, 0.7);
      // insegna blu notte
      box(g, navy, 0, 14.4, 0.9, W + 1.6, 4.6, 1.6);
      sprite(g, tex(1024, 220, (c, w, h) => {
        c.fillStyle = "#f3ead3"; c.textAlign = "center"; c.textBaseline = "middle";
        c.font = "bold 78px Georgia, serif"; c.fillText("BAR TABACCHERIA", w / 2, h * 0.34);
        c.fillStyle = "#ffd447"; c.font = "bold 92px Georgia, serif"; c.fillText("MANHATTAN", w / 2, h * 0.74);
      }), Math.min(W * 0.95, 33), Math.min(W * 0.95, 33) * 220 / 1024, 0, 14.4, 1.75);
      // targa blu con la "T" dei tabacchi, bene in vista
      const T = tex(128, 128, (c, w, h) => { c.fillStyle = "#0d4aa2"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "bold 100px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("T", w / 2, h * 0.54); c.strokeStyle = "#fff"; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); });
      put(g, cylGeo, dark, W / 2 + 3, 9, 6, 0.35, 18, 0.35);
      box(g, std("#0d4aa2"), W / 2 + 3, 19, 6, 6.4, 6.4, 0.7);
      sprite(g, T, 6, 6, W / 2 + 3, 19, 6.4); sprite(g, T, 6, 6, W / 2 + 3, 19, 5.6, Math.PI);
      // vetrofanie e distributore, tendina verde scuro, tavolino con due sedie
      box(g, std("#2f5d3a"), 0, 10.0, 3.4, W, 0.5, 5.6).rotation.x = 0.25;
      sprite(g, tex(128, 64, (c, w, h) => { c.fillStyle = "#c4262e"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "bold 30px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("CAFFÈ", w / 2, h / 2); }), 5.4, 2.7, -W * 0.27, 8.6, 0.6);
      box(g, std("#3a3f46"), -W / 2 - 1.8, 4.4, 2.4, 2.6, 7.2, 1.6); // distributore automatico
      const tableMat = std("#e8dcc0"), chairMat = std("#2a2420");
      put(g, cylGeo, tableMat, -W * 0.28, 3.2, 8.5, 1.9, 0.35, 1.9); put(g, cylGeo, dark, -W * 0.28, 1.6, 8.5, 0.3, 3.2, 0.3);
      for (const dx of [-2.4, 2.4]) box(g, chairMat, -W * 0.28 + dx, 1.8, 8.5, 1.3, 2.6, 1.3);
      scene.add(g); entries.push(g);
    }
  }

  // ====================== VIA ROMA: NEGOZI ETNICI (pakistani, bengalesi, nordafricani) ======================
  {
    const SHOPS = [
      ["Halal Macelleria Lahore", "#1f6b3a", "macelleria halal"], ["Dhaka Market", "#b3262e", "alimentari bengalese"], ["Alimentari Casablanca", "#c4262e", "frutta · spezie · tè"],
      ["Kebab Istanbul", "#c97a14", "kebab · falafel"], ["Phone Center Karachi", "#1c4fa0", "telefonia · money transfer"], ["Money Transfer Sylhet", "#0f6a8a", "invii di denaro"],
      ["Pasticceria Marrakech", "#7a3f8a", "dolci e tè alla menta"], ["Spezie Islamabad", "#a8531a", "spezie · riso · lenticchie"], ["Barbiere Tangeri", "#2a2f3a", "taglio · barba"],
      ["Ristorante Shalimar", "#8a1c1c", "cucina pakistana"], ["Bazar Chittagong", "#2f7a3c", "abiti · tessuti · sari"], ["Frutta e Verdura Al Amal", "#4a8a2a", "fresco ogni giorno"],
      ["Caffè Tunisi", "#17283f", "caffè · tè · narghilè"], ["Internet Point Rabat", "#2a5fa8", "internet · stampe"], ["Gioielli Peshawar", "#6a4a14", "oro · argento"],
    ];
    const segs = (window.MAPDATA ? window.MAPDATA.roads : []).filter(r => r[0] === "Via Roma" && r[1] === "secondary").sort((a, b) => a[4][0] - b[4][0]);
    const pts = []; for (const r of segs) for (let i = 0; i < r[4].length; i += 2) { const q = [r[4][i], r[4][i + 1]]; const l = pts[pts.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.5) pts.push(q); }
    const placed = [];
    let acc = 0, n = 0, side = 1;
    for (let i = 1; i < pts.length && n < 70; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len;
      for (let t = 12 - acc; t < len; t += 34) {
        for (const sd of [1, -1]) {
          const AT = { x: ax + ux * t - uy * sd * 26, y: ay + uy * t + ux * sd * 26 };
          if (placed.some(q => Math.hypot(q.x - AT.x, q.y - AT.y) < 24)) continue;
          const F = facade(AT, "Negozio · Via Roma");
          if (!F) continue;
          const gx = F.g.position.x, gz = F.g.position.z;
          if (placed.some(q => Math.hypot(q.x - gx, q.y - gz) < 22)) continue;
          // la facciata deve stare davvero sulla strada (non a un isolato di distanza)
          const rd = M.nearestRoad(gx, gz); if (!rd || Math.hypot(rd.x - gx, rd.y - gz) > 40) continue;
          placed.push({ x: gx, y: gz });
          const [name, color, sub] = SHOPS[n % SHOPS.length]; n++;
          const g = F.g, W = Math.max(14, Math.min(F.len - 3, 22));
          g.name = name;
          const dark = std("#2a2420"), sm = std(color), cream = std("#efe6cf");
          const glass = std("#3a4f58", { metalness: 0.3, roughness: 0.15, emissive: "#ffcf7a", emissiveIntensity: 0.25 }); nightMats.push(glass);
          box(g, dark, 0, 0.6, 0.4, W, 1.2, 0.9);
          box(g, glass, 0, 5.4, 0.3, W - 2, 8.0, 0.4);
          box(g, cream, 0, 10.3, 0.6, W, 0.6, 0.7);
          box(g, sm, 0, 13.2, 0.9, W + 1, 3.6, 1.4);
          sprite(g, tex(512, 128, (c, w, h) => { c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 46px Arial"; c.fillText(name, w / 2, h * 0.36, w - 20); c.fillStyle = "#ffe9a8"; c.font = "26px Arial"; c.fillText(sub, w / 2, h * 0.74, w - 20); }), W * 0.95, W * 0.95 / 4, 0, 13.2, 1.65);
          const aw = box(g, sm, 0, 9.6, 2.0, W, 0.3, 3); aw.rotation.x = 0.15;
          if (/Frutta|Alimentari|Dhaka|Spezie|Market/.test(name)) { // cassette di merce fuori
            const cr = ["#d93b30", "#f08a1a", "#67b231", "#f2c523"].map(c => std(c));
            box(g, std("#7a4a28"), -W * 0.25, 1.6, 4.4, W * 0.4, 3.2, 2.6);
            for (let k = 0; k < 4; k++) box(g, cr[k], -W * 0.25 - 2.4 + k * 1.6, 3.6, 4.4, 1.3, 1.0, 1.8);
          }
          scene.add(g); entries.push(g);
        }
      }
      acc = (acc + len) % 34;
    }
  }
  function red() { return std("#c4262e"); }

  let lastNight = null;
  function update() {
    for (const g of entries) {
      const show = Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z) < 900;
      if (g.visible !== show) g.visible = show;
    }
    const night = !!G.nightTint;
    if (night !== lastNight) { lastNight = night; for (const m of nightMats) m.emissiveIntensity = night ? 1.1 : 0.25; }
  }
  return { update, entries, marcoCar };
}
