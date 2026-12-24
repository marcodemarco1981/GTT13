// Pezzi modellati in Blender usati da soli, senza istanze: la tinta si scrive nei vertici, così un gruppo intero
// (facciata di un locale, tavolino con sedie) diventa un solo disegno. Nomi: DEHORS, ARREDO, KIT in js/verde3d.js.
import * as THREE from "./vendor/three/three.module.js";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
import { DEHORS, ARREDO, KIT, CASA } from "./verde3d.js?v=2";
import { pieceMaterial } from "./infissi3d.js?v=3";
export const pieceMat = pieceMaterial();
const cache = new Map(), paint = new THREE.Color();
export function piece(name, tint = "#ffffff") {
  const key = name + tint;
  if (!cache.has(key)) {
    const g = (DEHORS[name] || KIT[name] || ARREDO[name] || CASA[name]).clone(), c = g.attributes.color, uv = g.attributes.uv, out = new Float32Array(c.count * 3);
    paint.set(tint);
    for (let i = 0; i < c.count; i++) { const t = uv.getX(i) > .5; out[i * 3] = c.getX(i) * (t ? paint.r : 1); out[i * 3 + 1] = c.getY(i) * (t ? paint.g : 1); out[i * 3 + 2] = c.getZ(i) * (t ? paint.b : 1); }
    g.setAttribute("color", new THREE.BufferAttribute(out, 3));
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
    cache.set(key, g);
  }
  return cache.get(key);
}
const spot = new THREE.Object3D();
// Insieme di pezzi fuso in una sola mesh: [nome, tinta, x, y, z, giro, scala | [sx, sy, sz]].
export function cluster(list) {
  const geos = list.map(([name, tint, x, y, z, ry = 0, s = 1]) => {
    spot.position.set(x, y, z); spot.rotation.set(0, ry, 0); Array.isArray(s) ? spot.scale.set(...s) : spot.scale.setScalar(s); spot.updateMatrix();
    return piece(name, tint).clone().applyMatrix4(spot.matrix);
  });
  const m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], pieceMat); m.castShadow = m.receiveShadow = true; return m;
}
// Tavolino con sedie rivolte al centro.
export function tableSet(x, z, chairs = 2, turn = .6, umbrella = null) {
  const out = [["tavolino", "#ffffff", x, 0, z, turn]];
  for (let i = 0; i < chairs; i++) { const a = turn + i / chairs * Math.PI * 2; out.push(["sedia", "#ffffff", x + Math.cos(a) * 2.7, 0, z + Math.sin(a) * 2.7, -a]); }
  if (umbrella) out.push(["ombrellone", umbrella, x + 1.7, 0, z - 1.7]);
  return out;
}
// Fronte di un locale largo W: campate vetrate, porta, insegna, faretti e tenda. Restituisce le mesh; il testo dell'insegna
// si appoggia a 12,05 di altezza e 1,0 di sporgenza. door: posto della porta (0…numero di campate).
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
export function storefront(W, o) {
  const n = Math.max(1, Math.round((W - 5) / 6)), bw = (W - 5) / n, door = Math.min(n, o.door ?? Math.floor(n / 2)), list = [], panes = [];
  const bay = o.style === "osteria" ? "campata_osteria" : "campata_bar";
  let x = -W / 2;
  const doorAt = -W / 2 + door * bw + 2.5, bays = [];
  for (let i = 0; i <= n; i++) {
    if (i === door) x += 5;
    if (i === n) break;
    list.push([bay, o.paint, x + bw / 2, 0, 0, 0, [bw / 6, 1, 1]]); panes.push([x + bw / 2, 6.3, .42, bw - .7 * bw / 6, 7.9, .26]); bays.push(x + bw / 2); x += bw;
  }
  list.push(["porta_locale", o.paint, doorAt, 0, 0]); panes.push([doorAt, 6.1, .42, 4.3, 7.8, .2]);
  list.push(["insegna", o.fascia || o.paint, 0, 0, 0, 0, [W, 1, 1]]);
  if (o.lamps !== false) for (let i = 0, k = Math.max(2, Math.round(W / 8)); i < k; i++) list.push(["faretto", "#ffffff", -W / 2 + (i + .5) * W / k, 0, 0]);
  if (o.awning) { const L = W * (o.awningWidth || 1), k = Math.max(1, Math.round(L / 9)); for (let i = 0; i < k; i++) list.push(["tenda", o.awning, -L / 2 + (i + .5) * L / k, 1.95, .1, 0, [L / k / 9, 1, o.awningDepth || 1]]); }
  if (o.lanterns) for (const s of [-1, 1]) list.push(["lanterna", "#ffffff", s * (W / 2 - .3), .4, .7]);
  const meshes = [cluster(list)];
  const add = (mat, [px, y, z, w, h, d], shadow) => { const m = new THREE.Mesh(boxGeo, mat); m.position.set(px, y, z); m.scale.set(w, h, d); m.castShadow = !!shadow; m.receiveShadow = true; meshes.push(m); return m; };
  add(o.back, [0, 5.4, .16, W - .3, 10.6, .3], true);
  for (const q of panes) add(o.glass, q);
  return { meshes, doorAt, bays, bw };
}
