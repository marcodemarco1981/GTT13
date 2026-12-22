// Prestazioni senza toccare l'immagine. Three.js ricalcola la posizione di ogni oggetto a ogni disegno, anche se è nascosto o
// non si è mai mosso: qui si fa una volta per fotogramma e solo per ciò che serve.
//  · nascosti: saltati (quando ricompaiono si aggiornano da soli, perché la catena dei genitori forza i figli)
//  · fermi per sempre (città, edifici dedicati): calcolati una volta, vedi freeze()
//  · persone lontane o fuori campo: js/models3d.js mette userData.still nei fotogrammi in cui la posa non cambia
import { Object3D } from "./vendor/three/three.module.js";
const plain = Object3D.prototype.updateMatrixWorld;
export function refresh(o) {
  if (o._frozen === true) return;
  if (o._seen === true) { if ((o.visible === false && o.isBone !== true) || o.userData.still === true) return; } else o._seen = true;
  if (o.isSkinnedMesh !== true && o.updateMatrixWorld !== plain) { o.updateMatrixWorld(true); return; } // camere e simili
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
  o.matrixWorldNeedsUpdate = false;
  if (o.isSkinnedMesh === true) o.bindMatrixInverse.copy(o.matrixWorld).invert();
  const c = o.children; for (let i = 0, n = c.length; i < n; i++) refresh(c[i]);
}
export function freeze(o) { if (!o) return; o.updateWorldMatrix(true, false); plain.call(o, true); o._frozen = true; }
// Un solo passaggio per fotogramma: la scena non si aggiorna più da sola a ogni disegno (scena, ombre, riflessi, specchietto).
export function takeOver(scene) { scene.matrixWorldAutoUpdate = false; scene.matrixAutoUpdate = false; scene.updateMatrix(); return () => { const c = scene.children; for (let i = 0, n = c.length; i < n; i++) refresh(c[i]); }; }

// Versione leggera di una persona per quando è lontana: stessi vertici, ossa e colori, meno triangoli.
// I vertici della stessa cella, tinta e superficie si fondono; i triangoli degeneri spariscono.
const light = new WeakMap();
export function lighter(geo, cell) {
  let c = light.get(geo); if (!c) light.set(geo, c = {}); if (c[cell]) return c[cell];
  const p = geo.attributes.position, col = geo.attributes.color, id = geo.attributes.surfaceId, idx = geo.index, n = idx ? idx.count : p.count, map = new Map(), to = new Uint32Array(p.count), q = (v) => Math.round(v / cell) + 512;
  for (let i = 0; i < p.count; i++) {
    const tint = col ? ((col.getX(i) * 15) | 0) * 256 + ((col.getY(i) * 15) | 0) * 16 + ((col.getZ(i) * 15) | 0) : 0, key = q(p.getX(i)) + "," + q(p.getY(i)) + "," + q(p.getZ(i)) + "," + tint + "," + (id ? id.getX(i) : 0);
    const k = map.get(key); if (k === undefined) { map.set(key, i); to[i] = i; } else to[i] = k;
  }
  const out = [], seen = new Set();
  for (let t = 0; t < n; t += 3) {
    const a = to[idx ? idx.getX(t) : t], b = to[idx ? idx.getX(t + 1) : t + 1], d = to[idx ? idx.getX(t + 2) : t + 2];
    if (a === b || b === d || a === d) continue; const s = [a, b, d].sort((x, y) => x - y).join(); if (seen.has(s)) continue; seen.add(s); out.push(a, b, d);
  }
  const g = geo.clone(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); // stessi dati sulla scheda grafica
  g.setIndex(out); g.boundingSphere = geo.boundingSphere?.clone() || null; g.userData.light = true; return c[cell] = g;
}
