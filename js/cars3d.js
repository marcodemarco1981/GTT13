// ============================================================
// AUTO (modelli CC0 di mint.gg): un pezzo unico con texture, ruote fisse.
// Versione completa da vicino, versione semplificata (colori per vertice)
// da lontano e per le auto in sosta. Il muso dei modelli guarda +z.
// ============================================================
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";

const MOBILE = !!window.TAXI_TOUCH;
const KINDS = {
  sedan: ["beige-sedan-car", "red-sedan-car", "black-sedan-car", "compact-suv"],
  city: ["blue-hatchback-car", "blue-city-car"], van: ["compact-cargo-van"],
  police: ["european-police-car"], taxi: ["white-taxi-sedan"],
};
const HERO = "beige-sedan-car";
const LENGTH = { "blue-hatchback-car": 18, "blue-city-car": 17, "compact-suv": 21, "compact-cargo-van": 23 };
export const PARKED_MODELS = ["beige-sedan-car", "blue-city-car", "compact-suv", "red-sedan-car", "blue-hatchback-car", "black-sedan-car"];
export const carMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.2 });
export const carPaints = [carMaterial];
const loader = new GLTFLoader(), cars = new Map(), pending = [];

// Riduce le texture per non riempire la memoria video (soprattutto sul telefono).
function shrink(texture, size) {
  const img = texture && texture.image;
  if (!img || img.width <= size) return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d").drawImage(img, 0, 0, size, size);
  texture.image = canvas; texture.needsUpdate = true;
}
// Semplificazione a griglia: i vertici nella stessa cella diventano uno solo.
function simplify(geometry, image, cell) {
  const pos = geometry.getAttribute("position"), uv = geometry.getAttribute("uv"), index = geometry.index;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, 256, 256);
  const pixels = ctx.getImageData(0, 0, 256, 256).data, ids = new Map(), map = new Int32Array(pos.count), sums = [], c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const key = Math.round(x / cell) + "," + Math.round(y / cell) + "," + Math.round(z / cell);
    let id = ids.get(key);
    if (id === undefined) { id = sums.length; ids.set(key, id); sums.push([0, 0, 0, 0, 0, 0, 0]); }
    map[i] = id;
    const k = (Math.min(255, Math.floor((uv.getY(i) % 1 + 1) % 1 * 256)) * 256 + Math.min(255, Math.floor((uv.getX(i) % 1 + 1) % 1 * 256))) * 4;
    c.setRGB(pixels[k] / 255, pixels[k + 1] / 255, pixels[k + 2] / 255, THREE.SRGBColorSpace);
    const s = sums[id];
    s[0] += x; s[1] += y; s[2] += z; s[3] += c.r; s[4] += c.g; s[5] += c.b; s[6]++;
  }
  const out = [], seen = new Set();
  const total = index ? index.count : pos.count;
  for (let i = 0; i < total; i += 3) {
    const a = map[index ? index.getX(i) : i], b = map[index ? index.getX(i + 1) : i + 1], d = map[index ? index.getX(i + 2) : i + 2];
    if (a === b || b === d || a === d) continue;
    const key = [a, b, d].sort((p, q) => p - q).join();
    if (!seen.has(key)) { seen.add(key); out.push(a, b, d); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(sums.flatMap(s => [s[0] / s[6], s[1] / s[6], s[2] / s[6]]), 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(sums.flatMap(s => [s[3] / s[6], s[4] / s[6], s[5] / s[6]]), 3));
  geo.setIndex(out);
  geo.computeVertexNormals();
  return geo;
}
async function load(name, base) {
  const gltf = await loader.loadAsync(base + name + ".glb");
  gltf.scene.updateMatrixWorld(true);
  let mesh = null;
  gltf.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), material = mesh.material;
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  // Centrata, con le ruote a terra e già in scala di gioco.
  const k = (LENGTH[name] || 22) / (box.max.z - box.min.z);
  geometry.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2).scale(k, k, k);
  const size = name === HERO ? 1024 : MOBILE ? 256 : 512;
  for (const key of ["map", "normalMap", "roughnessMap", "metalnessMap"]) shrink(material[key], size);
  const length = LENGTH[name] || 22;
  cars.set(name, { geometry, material, low: simplify(geometry, material.map.image, length / (MOBILE ? 30 : 36)), length });
  carPaints.push(material);
}
// Ridipinge la sola vernice chiara: vetri scuri, gomme e cerchi restano com'erano.
function paintable(material, geometry, length) {
  const pos = geometry.getAttribute("position"), ends = [0, 0], n = [0, 0];
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < length * 0.008) { const s = pos.getZ(i) > 0 ? 1 : 0; ends[s] += pos.getZ(i); n[s]++; }
  const tint = { value: new THREE.Color("#ffffff") };
  const wheels = { value: new THREE.Vector4(ends[0] / (n[0] || 1), ends[1] / (n[1] || 1), length * 0.072, length * 0.062) };
  const copy = material.clone();
  copy.onBeforeCompile = shader => {
    shader.uniforms.uTint = tint; shader.uniforms.uWheels = wheels;
    shader.vertexShader = "varying vec3 vCar;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vCar = position;");
    shader.fragmentShader = "uniform vec3 uTint; uniform vec4 uWheels; varying vec3 vCar;\n" + shader.fragmentShader.replace("#include <map_fragment>",
      `#include <map_fragment>
      float hi = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b), lo = min(min(diffuseColor.r, diffuseColor.g), diffuseColor.b);
      float mask = smoothstep(0.1, 0.24, hi) * (1.0 - smoothstep(0.25, 0.45, (hi - lo) / max(hi, 0.001)));
      float d = min(length(vec2(vCar.z - uWheels.x, vCar.y - uWheels.z)), length(vec2(vCar.z - uWheels.y, vCar.y - uWheels.z)));
      mask *= smoothstep(uWheels.w * 0.92, uWheels.w * 1.05, d);
      diffuseColor.rgb = mix(diffuseColor.rgb, uTint * hi * 1.3, mask);`);
  };
  copy.customProgramCacheKey = () => "car-paint";
  carPaints.push(copy);
  return { material: copy, tint: tint.value };
}
const shadowed = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const tinted = new Map();
function put({ group, kind, color, hide, variant }) {
  const names = KINDS[kind];
  if (!names) return;
  const name = names[variant % names.length], car = cars.get(name);
  if (!car) return;
  hide.visible = false;
  let near = car.material, far = carMaterial, farGeometry = car.low;
  // I taxi rivali restano blu, per riconoscerli.
  if (kind === "taxi") {
    if (!tinted.has(name)) {
      const p = paintable(car.material, car.geometry, car.length);
      p.tint.set("#2f6fd6");
      const geo = car.low.clone(), colors = geo.getAttribute("color"), blue = new THREE.Color("#2f6fd6");
      for (let i = 0; i < colors.count; i++) {
        const hi = Math.max(colors.getX(i), colors.getY(i), colors.getZ(i));
        if (hi > 0.25) colors.setXYZ(i, blue.r * hi * 1.3, blue.g * hi * 1.3, blue.b * hi * 1.3);
      }
      tinted.set(name, { material: p.material, geo });
    }
    near = tinted.get(name).material; farGeometry = tinted.get(name).geo;
  }
  const lod = new THREE.LOD();
  lod.addLevel(shadowed(new THREE.Mesh(car.geometry, near)), 0);
  lod.addLevel(shadowed(new THREE.Mesh(farGeometry, far)), MOBILE ? 80 : 150);
  lod.rotation.y = Math.PI / 2; lod.position.y = -0.5;
  group.add(lod);
}
export function dressCar(group, kind, color, hide, variant = 0) {
  const job = { group, kind, color, hide, variant };
  if (cars.size) put(job); else pending.push(job);
}
// Geometria leggera per le auto in sosta, rivolta verso +x.
export function parkedGeometry(name) {
  return cars.has(name) ? cars.get(name).low.clone().rotateY(Math.PI / 2) : null;
}
export const carsReady = (async () => {
  const base = new URL("../assets/models/reali/", import.meta.url).href;
  const results = await Promise.allSettled([...new Set(Object.values(KINDS).flat())].map(n => load(n, base)));
  for (const r of results) if (r.status === "rejected") console.warn("Auto non caricata:", r.reason);
  pending.splice(0).forEach(put);
})();

// Il taxi del giocatore: berlina ridipinta, con insegna, scritte e stop.
export function dressHeroTaxi({ group, brakeMat, amberMat, trim, signTex, doorTex }) {
  const car = cars.get(HERO);
  if (!car) return null;
  const paint = paintable(car.material, car.geometry, car.length);
  const holder = new THREE.Group();
  const body = shadowed(new THREE.Mesh(car.geometry, paint.material));
  body.rotation.y = Math.PI / 2;
  holder.add(body); group.add(holder);
  holder.updateMatrixWorld(true);
  // Le misure si prendono sul modello con dei raggi (coordinate: x avanti, z di lato).
  const probe = new THREE.Mesh(car.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  probe.rotation.y = Math.PI / 2; probe.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const hit = (from, dir) => { ray.set(new THREE.Vector3(...from), new THREE.Vector3(...dir)); return ray.intersectObject(probe)[0]?.point; };
  const roof = hit([-1.5, 40, 0], [0, -1, 0]).y;
  const add = (geometry, material, x, y, z) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); holder.add(m); return m; };
  add(new THREE.BoxGeometry(2.4, 0.35, 1.7), trim, -1.5, roof + 0.1, 0);
  add(new THREE.BoxGeometry(2.1, 1.1, 1.4), amberMat, -1.5, roof + 0.8, 0);
  for (const s of [-1, 1]) {
    const word = add(new THREE.PlaneGeometry(2.0, 0.75), new THREE.MeshBasicMaterial({ map: signTex }), -1.5, roof + 0.8, s * 0.71);
    const side = hit([-1.5, roof * 0.46, s * 30], [0, 0, -s]);
    const door = add(new THREE.PlaneGeometry(4.0, 1.25), new THREE.MeshBasicMaterial({ map: doorTex, transparent: true }), -1.5, roof * 0.46, side.z + s * 0.08);
    if (s < 0) word.rotation.y = door.rotation.y = Math.PI;
    const tail = hit([-40, roof * 0.55, s * 2.5], [1, 0, 0]);
    if (tail) add(new THREE.BoxGeometry(0.16, 0.32, 1.0), brakeMat, tail.x + 0.02, tail.y, tail.z);
  }
  return { holder, tint: paint.tint };
}
