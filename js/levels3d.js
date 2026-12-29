// ============================================================
// PONTI, CAVALCAVIA E SOTTOPASSI in 3D.
// Ponti: carreggiata sopraelevata con rampe, parapetti e pilastri.
// Sottopassi: la strada resta a terra, coperta da un sovrappasso.
// ============================================================
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
export function initLevels({ THREE, scene, shadows = true }) {
  const T = window.Terrain, L = window.LEVELS || { bridges: [], tunnels: [] };
  const group = new THREE.Group(); scene.add(group);
  const std = (color, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough, envMapIntensity: 0.5 });
  const concrete = std("#b5b0a4"), asphalt = std("#555b62", 0.8), parapet = std("#a39e93"), paint = std("#e6dfc7"), pillar = std("#9b978c"), steel = new THREE.MeshStandardMaterial({ color: "#b9bfc3", roughness: 0.42, metalness: 0.65, envMapIntensity: 0.8 }), tunnelConcrete = std("#b5b0a4");
  const box = new THREE.BoxGeometry(1, 1, 1);
  const structures = [];   // una voce per ponte/sottopasso: così la visibilità scarta quelle lontane
  let lists = new Map();
  const begin = () => { lists = new Map(); structures.push(lists); };
  const slot = (mat) => { if (!lists.has(mat)) lists.set(mat, []); return lists.get(mat); };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), vx = new THREE.Vector3(), vy = new THREE.Vector3(), vz = new THREE.Vector3(), vp = new THREE.Vector3(), vs = new THREE.Vector3();
  // Parallelepipedo orientato lungo (dx, dh, dz); lat = spostamento laterale, up = spostamento verticale.
  function piece(mat, cx, cy, cz, dx, dh, dz, length, thick, width, lat, up) {
    vx.set(dx, dh, dz).normalize();
    vz.set(0, 1, 0).cross(vx).multiplyScalar(-1).normalize();   // laterale, orizzontale
    vy.crossVectors(vz, vx).normalize();
    m4.makeBasis(vx, vy, vz); q.setFromRotationMatrix(m4);
    vp.set(cx, cy, cz).addScaledVector(vz, lat).addScaledVector(vy, up);
    vs.set(length, thick, width);
    slot(mat).push(new THREE.Matrix4().compose(vp, q, vs));
  }
  // Campiona una polilinea ogni ~10 px, con la quota data da `heightAt(s)`.
  function samples(pts, cum, len, heightAt, step = 10) {
    const out = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], sl = cum[k + 1] - cum[k], n = Math.max(1, Math.ceil(sl / step));
      for (let i = (k ? 1 : 0); i <= n; i++) { const t = i / n; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, h: heightAt(cum[k] + sl * t) }); }
    }
    return out;
  }

  // ---- ponti ----
  const roofs = [];
  // Il cavalcavia che parte dal pianoro ha quote assolute: i suoi materiali non seguono il terreno degli shader.
  const fissi = new Map(), fisso = (m) => { if (!fissi.has(m)) { const c = m.clone(); c.userData.noHill = true; c.customProgramCacheKey = () => "noHill"; fissi.set(m, c); } return fissi.get(m); };
  const tutti = { concrete, asphalt, parapet, paint, steel, pillar };
  T.BRIDGES.forEach((b) => {
    if (b.piatto) return; // impalcati in piano: li disegna il modello sottopasso_stadio.glb
    if (b.small) return;
    begin();
    const M = b.alto ? Object.fromEntries(Object.entries(tutti).map(([k, m]) => [k, fisso(m)])) : tutti;
    const P = samples(b.pts, b.cum, b.len, (s) => (b.alto ? T.quotaPonte(b, s) : T.deckHeight(b, s)));
    let sinceDash = 0, sincePier = 40;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], c = P[i + 1], dx = c.x - a.x, dz = c.y - a.y, dh = c.h - a.h, run = Math.hypot(dx, dz);
      if (run < 0.01) continue;
      const len3 = Math.hypot(run, dh) + 0.8, cx = (a.x + c.x) / 2, cz = (a.y + c.y) / 2, h = (a.h + c.h) / 2;
      const flat = a.h < 0.05 && c.h < 0.05; // tratto a raso prima della rampa: solo asfalto, chi incrocia passa libero
      // Sopra viale XXIII Marzo il ponte è il viadotto di pietra (assets/models/viadotto.glb): qui resta solo l'asfalto.
      const pietra = /Ermacora/.test(b.name) && i * b.len / (P.length - 1) < 102;
      if (!flat && !pietra) piece(M.concrete, cx, h, cz, dx, dh, dz, len3, 2.4, b.w + 5, 0, -1.35);
      piece(M.asphalt, cx, h, cz, dx, dh, dz, len3, 0.4, b.w, 0, 0.05);
      if (!flat && !pietra) for (const side of [-1, 1]) {
        piece(M.parapet, cx, h, cz, dx, dh, dz, len3, 1.0, 1.1, side * (b.w / 2 + 1.7), 1.0);
        if (h > 3) piece(M.parapet, cx, h, cz, dx, dh, dz, len3, 0.5, 1.4, side * (b.w / 2 + 1.7), 2.3);
        // Guardrail d'acciaio davanti al parapetto: lama a due onde e montanti ogni 2 metri circa.
        for (const [up, thick, out] of [[2.28, 0.34, 0.5], [1.94, 0.34, 0.68], [1.6, 0.34, 0.5]]) piece(M.steel, cx, h, cz, dx, dh, dz, len3, thick, 0.16, side * (b.w / 2 + out), up);
        const posts = Math.max(1, Math.round(run / 6));
        for (let k = 0; k < posts; k++) { const u = (k + 0.5) / posts - 0.5; piece(M.steel, cx + dx * u, h + dh * u, cz + dz * u, dx, dh, dz, 0.3, 2.4, 0.34, side * (b.w / 2 + 0.86), 1.2); }
      }
      sinceDash += run; sincePier += run;
      if (sinceDash >= 25 && !flat) { sinceDash = 0; piece(M.paint, cx, h, cz, dx, dh, dz, 9, 0.12, 0.65, 0, 0.3); }
      // niente piloni sui binari
      const suiBinari = b.alto && (window.RAIL || []).some((r) => { for (let k = 0; k + 3 < r.p.length; k += 2) { const ax = r.p[k], ay = r.p[k + 1], ex = r.p[k + 2] - ax, ey = r.p[k + 3] - ay, t = Math.max(0, Math.min(1, ((cx - ax) * ex + (cz - ay) * ey) / (ex * ex + ey * ey || 1))); if (Math.hypot(cx - ax - ex * t, cz - ay - ey * t) < 17) return true; } return false; });
      if (h > 3.5 && sincePier >= 70 && !suiBinari && !(/Ermacora/.test(b.name) && i * b.len / (P.length - 1) < 120)) {
        sincePier = 0;
        for (const side of [-1, 1]) {
          vz.set(0, 1, 0).cross(vx.set(dx, 0, dz).normalize()).multiplyScalar(-1).normalize();
          const px = cx + vz.x * side * b.w * 0.27, pz = cz + vz.z * side * b.w * 0.27, ph = h - 2.4;
          slot(M.pillar).push(new THREE.Matrix4().compose(new THREE.Vector3(px, ph / 2, pz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(dz, dx)), new THREE.Vector3(3.4, ph, 3.4)));
        }
      }
    }
  });

  // ---- sottopassi: pareti, soletta e parapetti del sovrappasso ----
  const CLEAR = 18, tunnelLines = [];
  L.tunnels.forEach((t) => {
    // Le strade in trincea hanno galleria e muri nei modelli assets/models/sottopasso*.glb.
    if (T.TRINCEE.some((x) => x.nome === t.n)) { const pts = []; for (let i = 0; i < t.p.length; i += 2) pts.push({ x: t.p[i], y: t.p[i + 1] }); tunnelLines.push({ pts, w: t.w }); return; }
    begin();
    const pts = [], cum = [0];
    for (let i = 0; i < t.p.length; i += 2) { pts.push({ x: t.p[i], y: t.p[i + 1] }); if (i) cum.push(cum[cum.length - 1] + Math.hypot(t.p[i] - t.p[i - 2], t.p[i + 1] - t.p[i - 1])); }
    tunnelLines.push({ pts, w: t.w });
    const P = samples(pts, cum, cum[cum.length - 1], () => 0);
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], c = P[i + 1], dx = c.x - a.x, dz = c.y - a.y, run = Math.hypot(dx, dz);
      if (run < 0.01) continue;
      const cx = (a.x + c.x) / 2, cz = (a.y + c.y) / 2, len3 = run + 0.8;
      piece(tunnelConcrete, cx, 0, cz, dx, 0, dz, len3, 3.4, t.w + 9, 0, CLEAR + 1.7);
      for (const side of [-1, 1]) {
        piece(tunnelConcrete, cx, 0, cz, dx, 0, dz, len3, CLEAR, 2.4, side * (t.w / 2 + 1.8), CLEAR / 2);
        piece(parapet, cx, 0, cz, dx, 0, dz, len3, 1.6, 1.0, side * (t.w / 2 + 3.6), CLEAR + 4.2);
      }
    }
  });

  // Viadotto e sottopasso hanno quote assolute: la collina degli shader non li deve spostare.
  for (const [nome, x, z] of [["viadotto", 11550, 8860], ["sottopasso", 11450, 9100], ["sottopasso_marsala", 9500, 9700], ["sottopasso_stadio", 1800, 600], ["terrapieno_pertini", 6615, 3150]]) new GLTFLoader().load(new URL("../assets/models/" + nome + ".glb", import.meta.url).href, (g) => {
    g.scene.position.set(x, 0, z); g.scene.scale.setScalar(3);
    g.scene.traverse((o) => { if (o.isMesh) { o.material.userData.noHill = true; o.material.customProgramCacheKey = () => "noHill"; o.material.side = THREE.DoubleSide; o.castShadow = shadows; o.receiveShadow = true; o.frustumCulled = false; } });
    group.add(g.scene);
  });

  const occluders = [];
  for (const struct of structures) for (const [mat, items] of struct) {
    const mesh = new THREE.InstancedMesh(box, mat, items.length);
    items.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    mesh.castShadow = shadows; mesh.receiveShadow = true;
    group.add(mesh);
    if (mat === concrete || mat === fissi.get(concrete)) occluders.push(mesh);
  }
  // Il punto è sotto un sovrappasso? (la camera deve restare sotto la soletta)
  function tunnelAt(x, y) {
    for (const t of tunnelLines) for (let k = 0; k < t.pts.length - 1; k++) {
      const a = t.pts[k], b = t.pts[k + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
      if (Math.hypot(x - a.x - dx * u, y - a.y - dy * u) < t.w / 2 + 2) return true;
    }
    return false;
  }
  return { group, occluders, tunnelAt, count: T.BRIDGES.length + L.tunnels.length };
}
