// ============================================================
// PIAZZE PEDONALI RIALZATE: due gradini di pietra lungo il perimetro
// (Piazza Matteotti e Piazza XX Settembre, js/pedzones.js).
// Il rialzo è reso dai gradini lungo il bordo: l'interno resta a quota
// del suolo, così pedoni e folla non cambiano quota.
// ============================================================
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
export function initPedZones({ THREE, scene, terraces=[] }) {
  const group = new THREE.Group(); group.name = "Piazze pedonali rialzate"; scene.add(group);
  const stone = new THREE.MeshStandardMaterial({ color: "#c9bfae", roughness: 0.88 });
  const stoneTop = new THREE.MeshStandardMaterial({ color: "#d6cdbd", roughness: 0.8 });
  const area = (f) => { let a = 0; for (let i = 0; i < f.length; i += 2) { const j = (i + 2) % f.length; a += f[i] * f[j + 1] - f[j] * f[i + 1]; } return a / 2; };
  // Contorno spostato di "d" verso l'esterno (negativo = verso l'interno), con angoli a spigolo.
  const offset = (pts, d) => {
    const sgn = area(pts.flat()) > 0 ? 1 : -1, n = pts.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
      const n1 = norm(a, b, sgn), n2 = norm(b, c, sgn);
      let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
      const k = Math.min(2.2, 1 / Math.max(0.45, mx * n1[0] + my * n1[1]));
      out.push([b[0] + mx * d * k, b[1] + my * d * k]);
    }
    return out;
  };
  const norm = (a, b, sgn) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [sgn * dy / l, -sgn * dx / l]; };
  const ring = (outer, inner, h, mat, topMat) => {
    const sh = new THREE.Shape(outer.map((p) => new THREE.Vector2(p[0], -p[1])));
    sh.holes.push(new THREE.Path(inner.map((p) => new THREE.Vector2(p[0], -p[1]))));
    const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, [topMat || mat, mat]); m.receiveShadow = true; m.castShadow = false; group.add(m);
    return m;
  };
  const iron = new THREE.MeshStandardMaterial({ color: "#2a2e31", roughness: 0.55, metalness: 0.5 });
  const globeMat = new THREE.MeshStandardMaterial({ color: "#e9f0e0", emissive: "#ffe7a8", emissiveIntensity: 0.25, roughness: 0.3 });
  const white = new THREE.MeshStandardMaterial({ color: "#eeeae0", roughness: 0.7 });
  const orange = new THREE.MeshStandardMaterial({ color: "#e8742a", roughness: 0.7 });
  const marble = new THREE.MeshStandardMaterial({ color: "#d8d4c8", roughness: 0.7 });
  const water = new THREE.MeshStandardMaterial({ color: "#6fa8b8", roughness: 0.15, metalness: 0.1 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
  const lathe = (prof, mat, x, y, z) => add(new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 20), mat, x, y, z);
  function lamp(x, y) {
    add(new THREE.CylinderGeometry(0.55, 0.8, 1.6, 10), iron, x, 0.8, y);
    add(new THREE.CylinderGeometry(0.28, 0.4, 14.2, 10), iron, x, 8.5, y);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(3.4, 0.22, 0.22), iron, x + s * 1.7, 15.3, y); add(new THREE.SphereGeometry(1.0, 10, 8), globeMat, x + s * 3.3, 14.6, y); }
  }
  function bollard(x, y) { add(new THREE.CylinderGeometry(0.75, 0.85, 3.1, 10), white, x, 1.55, y); add(new THREE.CylinderGeometry(0.78, 0.78, 0.7, 10), orange, x, 1.7, y); }
  function stoneBollard(x, y) { add(new THREE.CylinderGeometry(0.75, 0.85, 2.0, 8), marble, x, 1.0, y); add(new THREE.SphereGeometry(0.76, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), marble, x, 2.0, y); }
  function fountain(x, y) {
    lathe([[0, 0], [5.4, 0], [5.4, 1.0], [5.0, 1.0], [5.0, 2.0], [4.4, 2.0], [4.4, 2.5], [0, 2.5]], stone, x, 0, y);
    add(new THREE.CylinderGeometry(4.2, 4.2, 0.15, 20), water, x, 2.45, y);
    lathe([[0, 2.5], [1.1, 2.5], [0.7, 5.0], [0.55, 7.0], [1.6, 7.6], [3.2, 8.4], [3.4, 9.2], [3.0, 9.2], [2.9, 8.7], [0, 8.4]], marble, x, 0, y);
    add(new THREE.CylinderGeometry(2.8, 2.8, 0.12, 16), water, x, 9.1, y);
    lathe([[0, 8.4], [0.5, 8.4], [0.4, 11.0], [0.9, 11.6], [0.2, 12.4], [0, 12.6]], marble, x, 0, y);
  }
  function column(x, y) {
    add(new THREE.BoxGeometry(11, 0.9, 11), stone, x, 0.45, y); add(new THREE.BoxGeometry(9, 0.9, 9), stone, x, 1.35, y);
    add(new THREE.BoxGeometry(6, 5.2, 6), marble, x, 4.4, y);
    lathe([[0, 7], [1.7, 7], [1.5, 7.8], [1.1, 8.4], [1.1, 24], [1.7, 24.5], [1.7, 25.5], [0, 25.5]], marble, x, 0, y);
    add(new THREE.BoxGeometry(2.4, 0.6, 2.4), marble, x, 25.8, y);
    add(new THREE.CylinderGeometry(0.5, 0.8, 3.4, 8), white, x, 27.8, y); add(new THREE.SphereGeometry(0.55, 8, 6), white, x, 29.9, y);
  }
  for (const z of window.TaxiPedZones || []) {
    const pts = []; for (let i = 0; i < z.flat.length; i += 2) pts.push([z.flat[i], z.flat[i + 1]]);
    const o2 = offset(pts, 4.6), o1 = offset(pts, 2.4), o0 = pts;
    ring(o2, o1, 0.7, stone, stoneTop);   // primo gradino (più basso)
    ring(o1, o0, 1.5, stone, stoneTop);   // secondo gradino (più alto, contro la piazza)
    // Lampioni di ghisa a due bracci: uno ogni ~45 px lungo il bordo, un po' dentro la piazza.
    const c = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]);
    let acc = 30;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 12 - 0; d < l; d += 45) {
        const t = d / l, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, k = 7 / Math.hypot(c[0] - x, c[1] - y);
        lamp(x + (c[0] - x) * k, y + (c[1] - y) * k);
      }
    }
    if (z.name === "Piazza Matteotti") {
      // Dissuasori bianchi con fascia arancione agli spigoli d'accesso.
      for (const q of offset(pts, 8)) { bollard(q[0] - 2.2, q[1]); bollard(q[0] + 2.2, q[1]); }
    }
  }
  // Sedia da caffè: seduta e schienale intrecciati, telaio in tubo. Guarda verso -x (il tavolo).
  const chairs = [], cups = [];
  const block = (w, h, d, x, y, z, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z).toNonIndexed();
  const rod = (r, h, x, y, z, rz = 0, rx = 0) => new THREE.CylinderGeometry(r, r, h, 6).rotateZ(rz).rotateX(rx).translate(x, y, z).toNonIndexed();
  const weave = mergeGeometries([
    ...[-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map((x) => block(0.2, 0.1, 1.44, x, 2.12, 0)),
    ...[2.6, 2.86, 3.12, 3.38, 3.64].map((y) => block(0.1, 0.18, 1.4, 0.78 + (y - 2.1) * 0.16, y, 0, -0.16)),
  ]);
  const frame = mergeGeometries([
    ...[-0.7, 0.7].flatMap((z) => [rod(0.07, 2.1, -0.66, 1.05, z), rod(0.07, 3.9, 0.93, 1.94, z, -0.14), rod(0.06, 1.5, 0.05, 2.02, z, Math.PI / 2),
      rod(0.06, 1.35, 0.12, 2.78, z, Math.PI / 2), rod(0.06, 0.8, -0.56, 2.42, z)]),
    rod(0.07, 1.4, 1.02, 3.84, 0, 0, Math.PI / 2),
  ]);
  const cup = new THREE.LatheGeometry([[0, 0.05], [0.42, 0.05], [0.46, 0.09], [0.16, 0.1], [0.2, 0.36], [0.17, 0.36], [0.14, 0.14], [0, 0.14]].map(([r, h]) => new THREE.Vector2(r, h)), 14);
  // Dehors di Piazza Matteotti: ombrelloni bianchi con tavolini e sedie lungo i due lati delle case (foto).
  function dehor(x, y, yaw, k) {
    const cloth = new THREE.MeshStandardMaterial({ color: "#f3f0e6", roughness: 0.85, side: THREE.DoubleSide });
    add(new THREE.CylinderGeometry(0.2, 0.2, 9, 6), iron, x, 4.5, y);
    const um = add(new THREE.ConeGeometry(6, 2.2, 8, 1, true), cloth, x, 9.6, y); um.rotation.y = k;
    add(new THREE.CylinderGeometry(2.1, 2.1, 0.2, 14), white, x + 0.01, 3.3, y);       // piano del tavolino
    add(new THREE.CylinderGeometry(0.2, 0.2, 3.2, 6), iron, x + 0.01, 1.6, y);
    for (let i = 0; i < 3; i++) {
      const a = yaw + i * 2.1 + k, cx = x + Math.cos(a) * 3.2, cz = y + Math.sin(a) * 3.2;
      if(i===0 || (i===1 && k>2))terraces.push({x:cx,z:cz,y:2.25,yaw:Math.PI-a});
      chairs.push([cx, cz, -a]);
      if (i < 2) cups.push([x + Math.cos(a + 0.35) * 1.25, y + Math.sin(a + 0.35) * 1.25]);
    }
  }
  const M0 = (window.TaxiPedZones || []).find((z) => z.name === "Piazza Matteotti");
  if (M0) {
    const f = M0.flat, P = []; for (let i = 0; i < f.length; i += 2) P.push([f[i], f[i + 1]]);
    const c = P.reduce((a, q) => [a[0] + q[0] / P.length, a[1] + q[1] / P.length], [0, 0]);
    // Lati delle case: nord-ovest (verso Via Paolo Sarpi) e sud-est (verso le case sotto il portico).
    const sides = [[[8620, 6882], [8737, 6824]], [[8666, 7008], [8798, 6925]]];
    sides.forEach(([A, B], si) => {
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.floor(L / 17), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, px = A[0] + (B[0] - A[0]) * t, py = A[1] + (B[1] - A[1]) * t;
        let nx = -uy, ny = ux; if (nx * (c[0] - px) + ny * (c[1] - py) < 0) { nx = -nx; ny = -ny; }
        const x = px + nx * 14, y = py + ny * 14;
        if (Math.hypot(x - 8704, y - 6899) < 18 || Math.hypot(x - 8736, y - 6850) < 16) continue;   // lascia liberi fontana e colonna
        if ((i + si) % 5 === 4) continue;                                                           // qualche vuoto fra i gruppi
        dehor(x, y, Math.atan2(uy, ux), i * 0.7);
      }
    });
  }
  if (chairs.length) {
    const rattan = new THREE.MeshStandardMaterial({ color: "#a9794a", roughness: 0.78 }), porcelain = new THREE.MeshStandardMaterial({ color: "#f6f3ea", roughness: 0.25 });
    const o = new THREE.Object3D();
    const many = (geometry, material, list, place) => {
      const m = new THREE.InstancedMesh(geometry, material, list.length); m.castShadow = m.receiveShadow = true;
      list.forEach((q, i) => { place(q); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
      m.computeBoundingSphere(); group.add(m);
    };
    const seat = ([x, z, yaw]) => { o.position.set(x, 0, z); o.rotation.set(0, yaw, 0); };
    many(weave, rattan, chairs, seat); many(frame, iron, chairs, seat);
    many(cup, porcelain, cups, ([x, z]) => { o.position.set(x, 3.38, z); o.rotation.set(0, 0, 0); });
  }
  const F = window.TaxiPedFurniture;
  if (F) {
    fountain(F.fountain.x, F.fountain.y);
    column(F.column.x, F.column.y);
    // Pilastrini di pietra con catena lungo il lato di Piazza XX Settembre sulla strada.
    const [A, B] = F.chainEdge, L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(L / 11), post = [];
    const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, ox = uy * 5.5, oy = -ux * 5.5;   // verso la strada
    for (let i = 0; i <= n; i++) post.push([A[0] + (B[0] - A[0]) * i / n + ox, A[1] + (B[1] - A[1]) * i / n + oy]);
    post.forEach((q) => stoneBollard(q[0], q[1]));
    const chainPts = []; for (let i = 0; i < post.length - 1; i++) for (let s = 0; s <= 6; s++) { const t = s / 6, sag = Math.sin(t * Math.PI) * 0.9; chainPts.push(new THREE.Vector3(post[i][0] + (post[i + 1][0] - post[i][0]) * t, 2.0 - sag, post[i][1] + (post[i + 1][1] - post[i][1]) * t)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chainPts), chainPts.length * 2, 0.12, 5, false), iron); group.add(tube);
  }
  return { group };
}
