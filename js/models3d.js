// ============================================================
// MODELLI 3D (CC0): persone Quaternius. Le auto sono in cars3d.js.
// Le figure e le auto fatte di primitive restano come contenitori:
// quando i modelli sono caricati vengono "vestite", e il resto del
// gioco continua a spostarle come prima. Animazioni e ruote si
// deducono dal movimento del contenitore.
// ============================================================
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { carsReady } from "./cars3d.js?v=5";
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
  let skinColor = null;
  for (const o of skinned) { const m = o.material; if (m && /skin|face|head/i.test(m.name || "") && !skinColor) skinColor = m.color.clone(); }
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
  return { root, skinColor, clips: gltf.animations, scale: PERSON_HEIGHT / Math.max(0.01, box.max.y - box.min.y) };
}

function putPerson({ group, variant, skin }) {
  const model = people.get(PEOPLE[variant % PEOPLE.length]);
  if (!model) return;
  for (const child of group.children) child.visible = false;
  const holder = new THREE.Group(), body = clone(model.root);
  body.scale.multiplyScalar(model.scale);
  holder.rotation.y = Math.PI / 2; // i modelli guardano +z, il gioco +x
  // Tonalità della pelle personalizzata: si ricolorano solo i vertici del colore pelle del modello.
  if (skin && model.skinColor) {
    const sm = body.getObjectByProperty("isSkinnedMesh", true);
    if (sm) {
      const geo = sm.geometry.clone(), col = geo.getAttribute("color"), from = model.skinColor, to = new THREE.Color(skin);
      for (let i = 0; i < col.count; i++) {
        const dr = col.getX(i) - from.r, dg = col.getY(i) - from.g, db = col.getZ(i) - from.b;
        if (dr * dr + dg * dg + db * db < 0.004) col.setXYZ(i, to.r, to.g, to.b);
      }
      geo.setAttribute("color", col); sm.geometry = geo;
    }
  }
  holder.add(body); group.add(holder);
  const mixer = new THREE.AnimationMixer(body), actions = {};
  for (const clip of model.clips) actions[clip.name] = mixer.clipAction(clip);
  if (actions.Death) { actions.Death.setLoop(THREE.LoopOnce, 1); actions.Death.clampWhenFinished = true; }
  actions.Idle.play();
  mixer.update(Math.random() * 2);
  const bone = (n) => body.getObjectByName(n);
  figures.push({ group, holder, mixer, actions, current: "Idle", last: group.position.clone(), speed: 0,
    arms: { ur: bone("UpperArmR"), lr: bone("LowerArmR"), ul: bone("UpperArmL"), ll: bone("LowerArmL"), chest: bone("Chest") } });
}
export function dressPerson(group, variant, skin) {
  const job = { group, variant, skin };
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
    const want = f.group.userData.down ? "Death" : f.speed > 20 ? "Run" : f.speed > 3 ? "Walk" : (f.group.userData.pose || "Idle");
    // Il pugno: gesto rapido in avanti con un affondo del corpo.
    const punch = f.group.userData.punch || 0;
    if (punch > 0) f.group.userData.punch = punch - dt;
    // Pugno: carica indietro, colpo diretto con affondo e torsione del busto, ritorno. Il gesto è sulle ossa del braccio.
    const PD = 0.5, u = punch > 0 ? 1 - punch / PD : -1;
    let lunge = 0, up = 0, fore = 0, twist = 0, guard = 0;
    if (u >= 0) {
      const ease = (x) => x * x * (3 - 2 * x);
      if (u < 0.3) { const a = ease(u / 0.3); up = -0.8 * a; fore = 1.7 * a; twist = -0.45 * a; guard = a; lunge = -1.2 * a; }
      else if (u < 0.5) { const a = ease((u - 0.3) / 0.2); up = -0.8 + 2.4 * a; fore = 1.7 - 1.6 * a; twist = -0.45 + 0.95 * a; guard = 1; lunge = -1.2 + 6.2 * a; }
      else { const a = ease((u - 0.5) / 0.5); up = 1.6 * (1 - a); fore = 0.1 * (1 - a); twist = 0.5 * (1 - a); guard = 1 - a; lunge = 5 * (1 - a); }
    }
    f.holder.position.x += (lunge - f.holder.position.x) * Math.min(1, dt * 30);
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
    if (u >= 0 && f.arms.ur) {
      f.group.updateWorldMatrix(true, false);
      f.group.getWorldQuaternion(_gq);
      _lat.set(0, 0, 1).applyQuaternion(_gq); _up.set(0, 1, 0);
      swing(f.arms.ur, _lat, up); swing(f.arms.lr, _lat, fore);
      swing(f.arms.ul, _lat, 0.45 * guard); swing(f.arms.ll, _lat, 1.9 * guard);
      if (f.arms.chest) swing(f.arms.chest, _up, twist);
    }
  }
}
const _gq = new THREE.Quaternion(), _lat = new THREE.Vector3(), _up = new THREE.Vector3(), _pq = new THREE.Quaternion(), _rq = new THREE.Quaternion();
// Ruota un osso di `angle` attorno a un asse espresso nel mondo (poi convertito nello spazio del genitore).
function swing(bone, axis, angle) {
  if (!bone || !angle) return;
  bone.parent.getWorldQuaternion(_pq);
  _rq.setFromAxisAngle(axis, angle);
  bone.quaternion.premultiply(_pq.clone().invert().multiply(_rq).multiply(_pq)); // pq⁻¹ · R · pq · locale
}

// Se il caricamento fallisce restano le figure e le auto di primitive.
export const modelsReady = (async () => {
  const base = new URL("../assets/models/", import.meta.url).href;
  const persons = Promise.all(PEOPLE.map(async n => people.set(n, preparePerson(await loader.loadAsync(base + "people/" + n + ".glb")))))
    .then(() => pendingFigures.splice(0).forEach(putPerson));
  const results = await Promise.allSettled([persons, carsReady]);
  for (const r of results) if (r.status === "rejected") console.warn("Modelli 3D non caricati:", r.reason);
})();
