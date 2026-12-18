// Stadio Friuli (Bluenergy Stadium) e centro commerciale Città Fiera: modelli originali e stilizzati,
// collocati sulle sagome OpenStreetMap (le sagome restano anche come collisioni).
import * as THREE from "./vendor/three/three.module.js";

export function createExtras(M, G) {
  const root = new THREE.Group();
  root.name = "Stadio Friuli e Città Fiera";
  const replaced = new Set();
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const tex = (w, h, draw) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const lamps = []; // materiali che si accendono di notte

  // ====================== STADIO FRIULI ======================
  const stands = M.buildings.filter((b) => (b.kind === "grandstand" || b.k === "grandstand") && b.cx > 300 && b.cx < 1500 && b.cy > 300 && b.cy < 1500);
  if (stands.length) {
    for (const b of stands) replaced.add(b.i);
    const xs = [], zs = [];
    for (const b of stands) for (let i = 0; i < b.flat.length; i += 2) { xs.push(b.flat[i]); zs.push(b.flat[i + 1]); }
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, A = (x1 - x0) / 2, B = (z1 - z0) / 2; // semiassi dell'ovale
    const S = new THREE.Group(); S.name = "Stadio Friuli"; S.position.set(cx, 0, cz); root.add(S);
    const HO = 20; // altezza della tribuna
    const wallMat = std("#dcdcdc", { side: THREE.DoubleSide });
    const seatTex = tex(256, 64, (g, w, h) => {
      g.fillStyle = "#f2f2f2"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#202225" : "#f2f2f2"; g.fillRect(i * 16, 0, 16, h); }
      g.fillStyle = "rgba(0,0,0,0.18)"; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1.5);
    });
    seatTex.wrapS = seatTex.wrapT = THREE.RepeatWrapping; seatTex.repeat.set(5, 1);
    const seatMat = std("#ffffff", { map: seatTex, side: THREE.DoubleSide });
    const add = (geo, mat, x, y, z, sx, sy, sz, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = rx; m.castShadow = true; m.receiveShadow = true; S.add(m); return m; };
    // muro esterno
    add(new THREE.CylinderGeometry(1, 1, 1, 72, 1, true), wallMat, 0, HO / 2, 0, A, HO, B);
    // fascia nera in alto
    add(new THREE.CylinderGeometry(1.002, 1.002, 1, 72, 1, true), std("#26282c", { side: THREE.DoubleSide }), 0, HO - 1.8, 0, A, 3.6, B);
    // gradinata: cono aperto (alto fuori, basso dentro)
    add(new THREE.CylinderGeometry(0.96, 0.62, 1, 72, 1, true), seatMat, 0, HO / 2 + 1.5, 0, A, HO - 3, B);
    // piano di bordo in cima
    add(new THREE.RingGeometry(0.93, 1, 72), std("#cfcfcf", { side: THREE.DoubleSide }), 0, HO + 0.05, 0, A, B, 1, -Math.PI / 2);
    // copertura (anello leggero) con bordo
    const roof = add(new THREE.RingGeometry(0.8, 1.07, 72), std("#eef0f2", { side: THREE.DoubleSide }), 0, HO + 7, 0, A, B, 1, -Math.PI / 2);
    roof.castShadow = true;
    add(new THREE.CylinderGeometry(1.07, 1.07, 1, 72, 1, true), std("#c9d1d8", { side: THREE.DoubleSide }), 0, HO + 7.6, 0, A, 1.6, B);
    // pilastri della copertura
    const pillar = new THREE.CylinderGeometry(0.7, 0.7, HO + 7, 6), pMat = std("#b9bec4");
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; add(pillar, pMat, Math.cos(a) * A * 1.0, (HO + 7) / 2, Math.sin(a) * B * 1.0, 1, 1, 1); }
    // prato e area di gioco
    const grassTex = tex(256, 512, (g, w, h) => {
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#4f8f3d" : "#5a9c46"; g.fillRect(0, i * h / 16, w, h / 16 + 1); }
      g.strokeStyle = "#f4f4f4"; g.lineWidth = 3;
      g.strokeRect(14, 14, w - 28, h - 28); g.beginPath(); g.moveTo(14, h / 2); g.lineTo(w - 14, h / 2); g.stroke();
      g.beginPath(); g.arc(w / 2, h / 2, 34, 0, Math.PI * 2); g.stroke();
      g.strokeRect(w / 2 - 60, 14, 120, 70); g.strokeRect(w / 2 - 60, h - 84, 120, 70);
      g.strokeRect(w / 2 - 28, 14, 56, 26); g.strokeRect(w / 2 - 28, h - 40, 56, 26);
    });
    const apron = add(new THREE.CircleGeometry(1, 64), std("#5d7f4a"), 0, 2.6, 0, A * 0.63, B * 0.63, 1, -Math.PI / 2); apron.castShadow = false;
    const pitchW = Math.min(A * 1.0, 205), pitchL = Math.min(B * 1.1, 320);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(pitchW, pitchL), std("#ffffff", { map: grassTex }));
    pitch.rotation.x = -Math.PI / 2; pitch.position.y = 2.75; pitch.receiveShadow = true; S.add(pitch);
    // porte
    const goalMat = std("#f5f5f5");
    for (const sz of [-1, 1]) {
      const gx = new THREE.Mesh(new THREE.BoxGeometry(8, 0.5, 0.5), goalMat); gx.position.set(0, 5.4, sz * (pitchL / 2 - 1)); S.add(gx);
      for (const sx of [-4, 4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.7, 0.5), goalMat); p.position.set(sx, 4.1, sz * (pitchL / 2 - 1)); S.add(p); }
    }
    // torri faro
    const towerMat = std("#8d9399");
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const tx = sx * A * 0.8, tz = sz * B * 0.8;
      add(new THREE.CylinderGeometry(1.1, 1.8, 1, 8), towerMat, tx, 25, tz, 1, 50, 1);
      const lamp = std("#fff6d8", { emissive: "#ffe9a8", emissiveIntensity: 0.1 }); lamps.push(lamp);
      const bank = add(new THREE.BoxGeometry(1, 1, 1), lamp, tx, 52, tz, 14, 8, 2.6);
      bank.lookAt(S.position.x, 20, S.position.z); bank.rotation.x = 0; bank.rotation.z = 0;
      bank.rotation.y = Math.atan2(-sx, -sz) + (sx * sz > 0 ? 0 : 0);
    }
    // insegna sul lato ovest e sul lato est
    const signTex = tex(1024, 160, (g, w, h) => {
      g.fillStyle = "#1c1d20"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#f4f4f4"; g.font = "bold 84px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("STADIO FRIULI", w / 2, h * 0.38);
      g.fillStyle = "#d8b24a"; g.font = "bold 40px Arial, sans-serif"; g.fillText("BLUENERGY STADIUM · UDINESE", w / 2, h * 0.8);
    });
    for (const dir of [-1, 1]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(150, 23.5), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
      sign.position.set(dir * (A + 0.6), 9, 0); sign.rotation.y = dir * Math.PI / 2; S.add(sign);
    }
    // entrata sulla tribuna ovest: due torri scale
    for (const z of [-B * 0.4, B * 0.4]) add(new THREE.BoxGeometry(1, 1, 1), std("#bfc3c7"), -A - 4, 13, z, 12, 26, 16);
  }

  // ====================== CITTÀ FIERA ======================
  const mall = M.buildings.filter((b) => (b.kind === "retail" || b.k === "retail") && b.cx < -2500 && b.cx > -5000 && b.cy > -1600 && b.cy < 100)
    .sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0];
  if (mall && mall.x1 - mall.x0 > 600) {
    replaced.add(mall.i);
    const flat = Array.from(mall.flat), n = flat.length / 2, H = 14;
    const shape = new THREE.Shape();
    shape.moveTo(flat[0], -flat[1]);
    for (let i = 1; i < n; i++) shape.lineTo(flat[i * 2], -flat[i * 2 + 1]);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const wallTex = tex(64, 64, (g, w, h) => { g.fillStyle = "#e4e7ea"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(60,70,80,0.1)"; g.fillRect(0, 30, w, 2); });
    const roofMat = std("#9aa1a8"), wallMat = std("#e4e7ea");
    const mesh = new THREE.Mesh(geo, [roofMat, wallMat]); mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.name = "Città Fiera"; root.add(mesh);
    // fascia azzurra e arancione lungo la facciata
    const bandBlue = std("#1d5fa7"), bandOrange = std("#f08a1c");
    const pip = (x, z) => M.pointInPoly(x, z, flat);
    const edges = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = flat[i * 2], az = flat[i * 2 + 1], bx = flat[j * 2], bz = flat[j * 2 + 1], len = Math.hypot(bx - ax, bz - az);
      if (len < 8) continue;
      const ang = Math.atan2(bz - az, bx - ax);
      let nx = Math.sin(ang), nz = -Math.cos(ang); const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (pip(mx + nx * 3, mz + nz * 3)) { nx = -nx; nz = -nz; }
      edges.push({ ax, az, bx, bz, len, ang, nx, nz, mx, mz });
      const band = new THREE.Mesh(new THREE.BoxGeometry(len, 2.2, 0.7), bandBlue);
      band.position.set(mx + nx * 0.4, H - 2.2, mz + nz * 0.4); band.rotation.y = -ang; root.add(band);
      const band2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.7, 0.8), bandOrange);
      band2.position.set(mx + nx * 0.45, H - 3.8, mz + nz * 0.45); band2.rotation.y = -ang; root.add(band2);
    }
    // insegne giganti sulle facciate più lunghe
    const signTex = tex(1024, 192, (g, w, h) => {
      g.fillStyle = "#1d5fa7"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#f08a1c"; g.fillRect(0, h - 26, w, 26);
      g.fillStyle = "#ffffff"; g.font = "bold 112px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("CITTÀ FIERA", w / 2, h * 0.46);
    });
    const long = edges.filter((e) => e.len > 120).sort((a, b) => b.len - a.len).slice(0, 4);
    for (const e of long) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(130, 24.4), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
      sign.position.set(e.mx + e.nx * 1.2, H + 6.5, e.mz + e.nz * 1.2); sign.rotation.y = Math.atan2(e.nx, e.nz); root.add(sign);
      // ingresso vetrato con pensilina
      const glass = std("#3f6f86", { metalness: 0.4, roughness: 0.15, emissive: "#ffe6b0", emissiveIntensity: 0.1 }); lamps.push(glass);
      const door = new THREE.Mesh(new THREE.BoxGeometry(70, 9, 1), glass); door.position.set(e.mx + e.nx * 0.8, 5, e.mz + e.nz * 0.8); door.rotation.y = -e.ang; root.add(door);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(80, 0.8, 12), bandBlue); canopy.position.set(e.mx + e.nx * 6, 10.5, e.mz + e.nz * 6); canopy.rotation.y = -e.ang; canopy.castShadow = true; root.add(canopy);
    }
    // impianti sul tetto
    const hvac = std("#7d848b");
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0, tries = 0; k < 34 && tries < 400; tries++) {
      const x = mall.x0 + rnd() * (mall.x1 - mall.x0), z = mall.y0 + rnd() * (mall.y1 - mall.y0);
      if (!pip(x, z) || !pip(x + 12, z + 12) || !pip(x - 12, z - 12)) continue;
      const b = new THREE.Mesh(new THREE.BoxGeometry(8 + rnd() * 14, 3 + rnd() * 3, 8 + rnd() * 10), hvac); b.position.set(x, H + 1.8, z); b.castShadow = true; root.add(b); k++;
    }
  }

  function update() {
    const night = !!G.nightTint;
    for (const m of lamps) m.emissiveIntensity = night ? 1.1 : 0.1;
  }
  return { group: root, replaced, update };
}
