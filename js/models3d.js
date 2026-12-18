// ============================================================
// MODELLI 3D (CC0): persone Quaternius. Le auto sono in cars3d.js.
// Le figure e le auto fatte di primitive restano come contenitori:
// quando i modelli sono caricati vengono "vestite", e il resto del
// gioco continua a spostarle come prima. Animazioni e ruote si
// deducono dal movimento del contenitore.
// ============================================================
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { carsReady } from "./cars3d.js?v=2";
import { clone } from "./vendor/three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";

const PEOPLE = ["man_Suit", "man_Beach", "man_Casual_Hoodie", "man_Casual_2", "man_Punk", "man_Adventurer", "man_Worker", "man_Farmer",
  "woman_Casual", "woman_Suit", "woman_Formal", "woman_Punk", "woman_Adventurer", "woman_Worker"];
const PERSON_HEIGHT = 13.6;
// All'aperto le persone sono ridotte rispetto a questa altezza (auto e città sono in scala più piccola: così la statura è credibile).
export const PERSON_K = 0.55;

const loader = new GLTFLoader();
const people = new Map();
const figures = [], pendingFigures = [];
const personMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });

// Unisce le parti di un personaggio in un'unica mesh con colori per vertice: 1 draw call a persona.
function preparePerson(gltf) {
  const root = gltf.scene, skinned = [];
  root.updateMatrixWorld(true);
  // Siamo a Udine: nessuno gira armato. Si tolgono prima i gruppi arma con tutto il contenuto.
  const weapons = [];
  root.traverse(o => { if (/pistol|gun|rifle|sword|knife|axe|weapon/i.test(o.name)) weapons.push(o); });
  weapons.forEach(o => o.removeFromParent());
  root.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); else if (o.isMesh) o.castShadow = true; });
  const parts = skinned.map(o => {
    const src = o.geometry, geo = new THREE.BufferGeometry(), n = src.getAttribute("position").count;
    geo.setAttribute("position", src.getAttribute("position").clone());
    geo.setAttribute("normal", src.getAttribute("normal").clone());
    const joints = new Uint16Array(n * 4), weights = new Float32Array(n * 4), colors = new Float32Array(n * 3), c = o.material.color;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) { joints[i * 4 + k] = src.getAttribute("skinIndex").getComponent(i, k); weights[i * 4 + k] = src.getAttribute("skinWeight").getComponent(i, k); }
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(joints, 4));
    geo.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.setIndex(src.index.clone());
    return geo;
  });
  const first = skinned[0];
  const mesh = new THREE.SkinnedMesh(mergeGeometries(parts), personMaterial);
  first.parent.add(mesh);
  mesh.position.copy(first.position); mesh.quaternion.copy(first.quaternion); mesh.scale.copy(first.scale);
  mesh.bind(first.skeleton, first.bindMatrix);
  mesh.castShadow = true; mesh.frustumCulled = false;
  skinned.forEach(o => o.removeFromParent());
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  return { root, clips: gltf.animations, scale: PERSON_HEIGHT / Math.max(0.01, box.max.y - box.min.y) };
}

function putPerson({ group, variant }) {
  const model = people.get(PEOPLE[variant % PEOPLE.length]);
  if (!model) return;
  for (const child of group.children) child.visible = false;
  const holder = new THREE.Group(), body = clone(model.root);
  body.scale.multiplyScalar(model.scale);
  holder.rotation.y = Math.PI / 2; // i modelli guardano +z, il gioco +x
  holder.add(body); group.add(holder);
  const mixer = new THREE.AnimationMixer(body), actions = {};
  for (const clip of model.clips) actions[clip.name] = mixer.clipAction(clip);
  if (actions.Death) { actions.Death.setLoop(THREE.LoopOnce, 1); actions.Death.clampWhenFinished = true; }
  actions.Idle.play();
  mixer.update(Math.random() * 2);
  figures.push({ group, holder, mixer, actions, current: "Idle", last: group.position.clone(), speed: 0 });
}
export function dressPerson(group, variant) {
  const job = { group, variant };
  if (people.size) putPerson(job); else pendingFigures.push(job);
}

function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
export function updateModels(dt) {
  if (!(dt > 0)) return;
  for (const f of figures) {
    const moved = Math.hypot(f.group.position.x - f.last.x, f.group.position.z - f.last.z);
    f.last.copy(f.group.position);
    if (!shown(f.group)) continue;
    // I salti (spawn, teletrasporti, riuso della figura) non sono passi.
    const speed = moved < 12 ? moved / dt : 0;
    f.speed += (speed - f.speed) * Math.min(1, dt * 10);
    const want = f.group.userData.down ? "Death" : f.group.userData.punch > 0 ? "Interact" : f.speed > 20 ? "Run" : f.speed > 3 ? "Walk" : (f.group.userData.pose || "Idle");
    // Il pugno: gesto rapido in avanti con un affondo del corpo.
    const punch = f.group.userData.punch || 0;
    if (punch > 0) f.group.userData.punch = punch - dt;
    f.holder.position.x += ((punch > 0 ? Math.sin(Math.min(1, punch / 0.45) * Math.PI) * 3 : 0) - f.holder.position.x);
    if (want !== f.current && f.actions[want]) {
      f.actions[want].reset().fadeIn(0.18).play();
      f.actions[f.current].fadeOut(0.18);
      f.current = want;
    }
    if (f.actions.Interact) f.actions.Interact.timeScale = 2.6;
    if (f.actions.Walk) f.actions.Walk.timeScale = Math.min(1.6, Math.max(0.6, f.speed / 10));
    if (f.actions.Run) f.actions.Run.timeScale = Math.min(1.5, Math.max(0.8, f.speed / 27));
    // Niente saltelli né inclinazioni da pupazzo: il passo lo fa lo scheletro.
    f.holder.position.y = 0.1 - f.group.position.y;
    f.mixer.update(dt);
  }
}

// Se il caricamento fallisce restano le figure e le auto di primitive.
export const modelsReady = (async () => {
  const base = new URL("../assets/models/", import.meta.url).href;
  const persons = Promise.all(PEOPLE.map(async n => people.set(n, preparePerson(await loader.loadAsync(base + "people/" + n + ".glb")))))
    .then(() => pendingFigures.splice(0).forEach(putPerson));
  const results = await Promise.allSettled([persons, carsReady]);
  for (const r of results) if (r.status === "rejected") console.warn("Modelli 3D non caricati:", r.reason);
})();
