// ============================================================
// TAXI DEL GIOCATORE: carrozzeria arrotondata, costruita per sezioni.
// Coordinate del gioco: x avanti, y alto, z di lato.
// ============================================================
import * as THREE from "./vendor/three/three.module.js";

// Profilo in punti [x, fondo, cima, mezza larghezza], interpolato con una spline.
function profile(keys, x) {
  let i = 0;
  while (i < keys.length - 2 && x > keys[i + 1][0]) i++;
  const p1 = keys[i], p2 = keys[i + 1], p0 = keys[i - 1] || p1, p3 = keys[i + 2] || p2;
  const t = Math.min(1, Math.max(0, (x - p1[0]) / (p2[0] - p1[0])));
  return [1, 2, 3].map(k => {
    const m1 = (p2[k] - p0[k]) / Math.max(1e-6, p2[0] - p0[0]) * (p2[0] - p1[0]);
    const m2 = (p3[k] - p1[k]) / Math.max(1e-6, p3[0] - p1[0]) * (p2[0] - p1[0]);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2;
  });
}
// Guscio liscio: sezioni a rettangolo arrotondato lungo x. taper stringe la parte alta.
function loft(keys, { steps = 72, around = 40, round = 4, taper = 0, arches = [] } = {}) {
  const pos = [], index = [], x0 = keys[0][0], x1 = keys[keys.length - 1][0];
  for (let s = 0; s <= steps; s++) {
    // Sezioni più fitte vicino ai musi, dove la forma cambia in fretta.
    const x = x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(Math.PI * s / steps)) * 0.5 + (x1 - x0) * (s / steps) * 0.5;
    let [bottom, top, half] = profile(keys, x);
    for (const [ax, ay, r] of arches) {
      const d = x - ax;
      if (Math.abs(d) < r) bottom = Math.max(bottom, Math.min(top - 0.4, ay + Math.sqrt(r * r - d * d)));
    }
    const mid = (bottom + top) / 2, hh = (top - bottom) / 2;
    for (let a = 0; a < around; a++) {
      const th = a / around * Math.PI * 2, c = Math.cos(th), si = Math.sin(th);
      const u = Math.sign(c) * Math.abs(c) ** (2 / round), v = Math.sign(si) * Math.abs(si) ** (2 / round);
      pos.push(x, mid + hh * v, half * u * (1 - taper * Math.max(0, v)));
    }
  }
  for (let s = 0; s < steps; s++) for (let a = 0; a < around; a++) {
    const p = s * around + a, q = s * around + (a + 1) % around;
    index.push(p, p + around, q, q, p + around, q + around);
  }
  for (const [ring, flip] of [[0, false], [steps, true]]) {
    const centre = pos.length / 3, base = ring * around;
    let y = 0;
    for (let a = 0; a < around; a++) y += pos[(base + a) * 3 + 1];
    pos.push(pos[base * 3], y / around, 0);
    for (let a = 0; a < around; a++) {
      const p = base + a, q = base + (a + 1) % around;
      if (flip) index.push(centre, q, p); else index.push(centre, p, q);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// Fianco del guscio alla quota y: serve a far aderire montanti e tetto ai vetri.
function side(keys, x, y, round, taper) {
  const [bottom, top, half] = profile(keys, x);
  const v = Math.min(0.985, Math.max(-0.985, (y - (bottom + top) / 2) / ((top - bottom) / 2)));
  return half * (1 - Math.abs(v) ** round) ** (1 / round) * (1 - taper * Math.max(0, v));
}
export function buildRoundTaxi({ group, body, paint, glass, trim, chrome, rubber, brakeMat, headMat, amberMat, signTex, doorTex }) {
  const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const ball = new THREE.SphereGeometry(1, 20, 14);
  const blob = (material, x, y, z, sx, sy, sz, parent = body) => { const m = add(parent, ball, material, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const tube = (points, radius, material) => add(body, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 24, radius, 8), material);

  // Carrozzeria bassa, con i passaruota scavati.
  add(body, loft([
    [-11.2, 3.0, 5.3, 3.2], [-10.7, 2.2, 6.2, 4.4], [-9.0, 1.7, 6.5, 4.95], [-4.0, 1.6, 6.35, 5.1],
    [3.0, 1.6, 6.3, 5.1], [7.0, 1.7, 5.95, 5.0], [9.8, 1.9, 5.3, 4.6], [11.2, 2.7, 4.3, 3.2],
  ], { taper: 0.1, arches: [[-6.9, 2.25, 2.75], [6.9, 2.25, 2.75]] }), paint);
  // Abitacolo vetrato e tetto.
  const cabin = [[-8.8, 5.8, 6.4, 3.9], [-7.0, 5.8, 8.9, 4.35], [-4.0, 5.8, 9.75, 4.5], [0.0, 5.8, 9.8, 4.55], [2.2, 5.8, 9.1, 4.5], [5.6, 5.6, 6.2, 3.9]];
  add(body, loft(cabin, { round: 3.4, taper: 0.24 }), glass);
  // Il tetto ricalca la sommità dell'abitacolo.
  const roof = [-6.6, -5.3, -4.0, -2.7, -1.5, -0.6, 0.2, 1.0, 1.8].map(x => {
    const top = profile(cabin, x)[1];
    return [x, top - 0.6, top + 0.2, side(cabin, x, top - 0.6, 3.4, 0.24) + 0.05];
  });
  add(body, loft(roof, { round: 3.4, steps: 40 }), paint);
  // Montanti, appoggiati sul fianco dei vetri.
  const pillar = (s, from, to, radius) => tube([0, 0.25, 0.5, 0.75, 1].map(t => {
    const x = from[0] + (to[0] - from[0]) * t, top = profile(cabin, x)[1];
    const y = Math.min(from[1] + (to[1] - from[1]) * t, top - 0.3);
    return [x, y, s * (side(cabin, x, y, 3.4, 0.24) - 0.04)];
  }), radius, paint);
  for (const s of [-1, 1]) {
    pillar(s, [5.0, 6.3], [1.6, 9.2], 0.2);
    pillar(s, [-1.3, 6.3], [-1.3, 9.4], 0.25);
    pillar(s, [-8.2, 6.3], [-6.0, 9.0], 0.36);
    tube([[6.0, 6.2, s * 4.5], [-1.0, 6.45, s * 4.75], [-8.6, 6.4, s * 4.2]], 0.13, chrome);
    // Maniglie, specchietti, parafanghi e minigonna.
    blob(chrome, -3.4, 5.3, s * 5.02, 0.7, 0.17, 0.14); blob(chrome, 1.6, 5.3, s * 5.04, 0.7, 0.17, 0.14);
    blob(paint, 4.6, 6.7, s * 5.25, 0.75, 0.55, 0.62);
    blob(trim, 4.8, 6.25, s * 4.85, 0.25, 0.18, 0.55);
    for (const x of [-6.9, 6.9]) add(body, new THREE.TorusGeometry(2.75, 0.3, 10, 28, Math.PI), trim, x, 2.25, s * 4.78);
    tube([[-4.1, 1.95, s * 4.75], [4.1, 1.95, s * 4.75]], 0.36, trim);
    // Fari.
    blob(headMat, 10.55, 4.35, s * 2.75, 0.5, 0.48, 1.05);
    blob(brakeMat, -10.95, 4.9, s * 3.0, 0.4, 0.85, 0.75);
  }
  // Paraurti, calandra e targhe.
  for (const [x, y] of [[10.75, 2.75], [-10.75, 2.75]]) {
    const bumper = add(body, new THREE.CapsuleGeometry(0.62, 6.6, 6, 14), trim, x, y, 0);
    bumper.rotation.x = Math.PI / 2;
  }
  blob(trim, 11.0, 3.95, 0, 0.3, 0.5, 1.55);
  blob(chrome, 11.22, 3.95, 0, 0.12, 0.1, 1.4);
  const plateMat = new THREE.MeshStandardMaterial({ color: "#efeee6", roughness: 0.55 });
  blob(plateMat, -11.28, 3.75, 0, 0.1, 0.34, 1.0);
  blob(plateMat, 11.4, 2.85, 0, 0.1, 0.3, 0.95);

  // Insegna sul tetto e scritte sulle portiere.
  add(body, new THREE.CylinderGeometry(1.15, 1.35, 0.3, 20), trim, -1.6, 10.02, 0).scale.z = 0.62;
  const sign = add(body, new THREE.CapsuleGeometry(0.55, 1.5, 6, 16), amberMat, -1.6, 10.68, 0);
  sign.rotation.z = Math.PI / 2; sign.scale.z = 1.25;
  for (const s of [-1, 1]) {
    const word = add(body, new THREE.PlaneGeometry(2.1, 0.72), new THREE.MeshBasicMaterial({ map: signTex }), -1.6, 10.68, s * 0.72);
    const door = add(body, new THREE.PlaneGeometry(4.4, 1.38), new THREE.MeshBasicMaterial({ map: doorTex, transparent: true }), -1.5, 4.15, s * 5.13);
    if (s < 0) { word.rotation.y = Math.PI; door.rotation.y = Math.PI; }
    word.castShadow = door.castShadow = false;
  }

  // Ruote: gomma bombata, cerchio a cinque razze.
  const tyre = new THREE.TorusGeometry(1.66, 0.62, 16, 36), rim = new THREE.CylinderGeometry(1.28, 1.28, 0.9, 28),
    hub = new THREE.CylinderGeometry(0.42, 0.42, 1.55, 16), ring = new THREE.TorusGeometry(1.24, 0.13, 8, 32);
  const darkRim = new THREE.MeshStandardMaterial({ color: "#4a5258", metalness: 0.6, roughness: 0.4 });
  const wheels = [];
  for (const x of [-6.9, 6.9]) for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 2.28, s * 4.45); group.add(pivot);
    const wheel = new THREE.Group(); pivot.add(wheel);
    add(wheel, tyre, rubber).scale.z = 1.25;
    add(wheel, rim, darkRim).rotation.x = Math.PI / 2;
    add(wheel, ring, chrome, 0, 0, s * 0.56);
    add(wheel, hub, chrome).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const arm = new THREE.Group(); arm.rotation.z = i * Math.PI * 2 / 5; wheel.add(arm);
      add(arm, ball, chrome, 0, 0.72, s * 0.55).scale.set(0.2, 0.62, 0.16);
    }
    wheels.push({ pivot, wheel, front: x > 0 });
  }
  return { wheels, radius: 2.28 };
}
