// Alberi lontani: tronco e chioma diventano due immagini incrociate (impostori, ricavate dall'albero vero).
// La città segna i suoi gruppi con userData.lod = {tipo:"tronco"|"chioma", base, tronco, x, z}.
import * as THREE from "./vendor/three/three.module.js";

export const LOD_ALBERI = 300; // distanza in px (3 px = 1 m) dal bordo della zona

export function createLOD({ renderer, lato }) {
  const shared = [], forme = new Map(), aspetti = new Map();
  // Due quadri incrociati grandi quanto tronco e chioma; normali in su, così prendono il sole come una chioma.
  function forma(tronco, chioma) {
    const k = tronco.uuid + chioma.uuid;
    if (forme.has(k)) return forme.get(k);
    const box = new THREE.Box3();
    for (const g of [tronco, chioma]) { g.computeBoundingBox(); box.union(g.boundingBox); }
    const r = Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z), a = box.min.y, b = box.max.y;
    const pos = [], uv = [], nor = [], idx = [];
    for (const [ux, uz] of [[1, 0], [0, 1]]) {
      const n = pos.length / 3;
      for (const [s, y] of [[-1, a], [1, a], [1, b], [-1, b]]) { pos.push(ux * r * s, y, uz * r * s); uv.push((s + 1) / 2, y === a ? 0 : 1); nor.push(0, 1, 0); }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 2, n + 1, n, n + 3, n + 2); // le due facce
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    shared.push(g);
    const f = { g, r, a, b };
    forme.set(k, f);
    return f;
  }
  // Fotografa l'albero di lato, a luce piena, con i colori e le trame che ha adesso.
  function aspetto(f, parti) {
    const k = parti.map((p) => p.geometry.uuid + p.material.uuid).join();
    if (aspetti.has(k)) return aspetti.get(k);
    const rt = new THREE.WebGLRenderTarget(128, 128, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const scena = new THREE.Scene(), usa = [];
    for (const { geometry, material: m } of parti) {
      const piatto = new THREE.MeshBasicMaterial({ map: m.map, color: m.color, alphaTest: m.alphaTest, vertexColors: m.vertexColors, side: THREE.DoubleSide });
      usa.push(piatto); scena.add(new THREE.Mesh(geometry, piatto));
    }
    const occhio = new THREE.OrthographicCamera(-f.r, f.r, f.b, f.a, 0.1, f.r * 4);
    occhio.position.z = f.r * 2;
    const prima = renderer.getRenderTarget(), colore = renderer.getClearColor(new THREE.Color()), alfa = renderer.getClearAlpha();
    renderer.setRenderTarget(rt); renderer.setClearColor(parti[parti.length - 1].material.color, 0); renderer.clear(); renderer.render(scena, occhio);
    renderer.setRenderTarget(prima); renderer.setClearColor(colore, alfa);
    for (const m of usa) m.dispose();
    const mat = new THREE.MeshLambertMaterial({ map: rt.texture, alphaTest: 0.35, color: 0xd8d8d8 });
    aspetti.set(k, mat);
    return mat;
  }
  let ultima = null, lx = 0, lz = 0, acceso = false;
  function update(city, camera, attivo) {
    const x = camera.position.x, z = camera.position.z;
    if (city === ultima && attivo === acceso && Math.hypot(x - lx, z - lz) < 30) return;
    ultima = city; acceso = attivo; lx = x; lz = z;
    for (const m of [...city.children]) {
      const l = m.userData.lod;
      if (!l) continue;
      const d = attivo ? Math.hypot(Math.max(0, Math.abs(x - l.x) - lato / 2), Math.max(0, Math.abs(z - l.z) - lato / 2)) : 0;
      const lontano = d > LOD_ALBERI;
      m.visible = !lontano;
      if (l.tipo !== "chioma") continue;
      if (lontano && !l.far) {
        const tronco = city.children.find((t) => t.userData.lod?.tipo === "tronco" && t.userData.lod.x === l.x && t.userData.lod.z === l.z && t.userData.lod.base === l.tronco);
        if (!tronco) continue;
        const f = forma(l.tronco, l.base);
        l.far = new THREE.InstancedMesh(f.g, aspetto(f, [tronco, m]), m.count);
        l.far.instanceMatrix.copyArray(m.instanceMatrix.array);
        l.far.name = "Alberi lontani"; l.far.computeBoundingSphere(); l.far.matrixAutoUpdate = false;
        city.add(l.far);
      }
      if (l.far) l.far.visible = lontano;
    }
  }
  return { update, shared };
}
