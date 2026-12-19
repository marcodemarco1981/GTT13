// ============================================================
// PADEL · scena 3D della partita: campo con vetri, rete, spalti con pubblico, luci e ombre,
// due personaggi rigged (Quaternius) con corsa, camminata, attesa, colpi e esultanza.
// padel.js passa lo stato della partita a render(); qui c'è solo la grafica.
// ============================================================
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { clone } from "./vendor/three/addons/utils/SkeletonUtils.js";

const HX = 5, HY = 10, REACH = 1.45;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
const loader = new GLTFLoader();
const gltfCache = new Map();
function loadModel(name) {
  if (!gltfCache.has(name)) gltfCache.set(name, loader.loadAsync("assets/models/people/" + name + ".glb"));
  return gltfCache.get(name);
}
export function preload() { return Promise.all([loadModel("man_Casual_2"), loadModel("man_Suit")]); }

function courtTexture() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#2d7cc2"; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.05)"; g.fillRect(0, i * 102.4, 512, 102.4); }
  for (let i = 0; i < 3500; i++) { g.fillStyle = "rgba(255,255,255," + Math.random() * 0.05 + ")"; g.fillRect(Math.random() * 512, Math.random() * 1024, 2, 2); }
  g.strokeStyle = "#f6f6f6"; g.lineWidth = 7;
  const X = (x) => (x + HX) / (2 * HX) * 512, Z = (z) => (z + HY) / (2 * HY) * 1024;
  g.strokeRect(X(-HX) + 4, Z(-HY) + 4, 504, 1016);
  g.beginPath(); g.moveTo(X(-HX), Z(-6.95)); g.lineTo(X(HX), Z(-6.95)); g.moveTo(X(-HX), Z(6.95)); g.lineTo(X(HX), Z(6.95)); g.moveTo(X(0), Z(-6.95)); g.lineTo(X(0), Z(6.95)); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function gridTexture(color, repeatX, repeatY, alpha) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 64; const g = c.getContext("2d");
  g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeatX, repeatY); t.colorSpace = THREE.SRGBColorSpace; void alpha; return t;
}
function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.4, "rgba(255,255,255,.5)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

function makeRacket(color) {
  const grp = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 0.5 });
  const face = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.2, 8), frame); handle.position.y = 0.1; grp.add(handle);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 28), face); head.scale.set(1, 1, 1.25);
  head.rotation.x = Math.PI / 2; head.position.y = 0.36; grp.add(head);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 28), frame); rim.scale.set(1, 1.25, 1); rim.position.y = 0.36; grp.add(rim);
  grp.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return grp;
}

function makeCharacter(gltf, racketColor, scaleTo) {
  const root = clone(gltf.scene);
  const weapons = [];
  root.traverse((o) => { if (/pistol|gun|rifle|sword|knife|axe|weapon/i.test(o.name)) weapons.push(o); });
  weapons.forEach((o) => o.removeFromParent());
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const box = new THREE.Box3().setFromObject(root);
  const k = scaleTo / Math.max(0.01, box.max.y - box.min.y);
  root.scale.setScalar(k);
  const holder = new THREE.Group(); holder.add(root);
  const bones = {};
  root.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const racket = makeRacket(racketColor);
  if (bones["WristR"]) bones["WristR"].add(racket);
  const mixer = new THREE.AnimationMixer(root), actions = {};
  for (const clip of gltf.animations) { actions[clip.name] = mixer.clipAction(clip); }
  actions.Idle?.play();
  const ch = { holder, root, bones, racket, mixer, actions, cur: "Idle", yaw: 0, hop: 0, rest: {}, k };
  for (const n of ["UpperArmR", "LowerArmR", "UpperArmL", "LowerArmL", "Torso", "Chest", "Hips"]) if (bones[n]) ch.rest[n] = bones[n].quaternion.clone();
  return ch;
}
function playAnim(ch, name, fade = 0.18, loopOnce) {
  if (ch.cur === name || !ch.actions[name]) return;
  const next = ch.actions[name];
  for (const k in ch.actions) if (ch.actions[k] !== next && ch.actions[k].isRunning()) ch.actions[k].fadeOut(fade);
  next.reset(); next.enabled = true; next.setEffectiveWeight(1);
  if (loopOnce) { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = true; } else next.setLoop(THREE.LoopRepeat, Infinity);
  next.fadeIn(fade).play();
  ch.cur = name;
}

export async function createStage(host) {
  const [beach, suit] = await preload();
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "padel-gl";
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#150b28"); scene.fog = new THREE.Fog("#150b28", 38, 90);

  // luci
  scene.add(new THREE.HemisphereLight("#d8e6ff", "#2a2a46", 1.05));
  const sun = new THREE.DirectionalLight("#fff1d6", 1.9); sun.position.set(5, 18, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 14, bottom: -14, near: 1, far: 50 }); sun.shadow.bias = -0.0004;
  scene.add(sun);

  // terreno e campo
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: "#1d2535", roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.2; ground.receiveShadow = true; scene.add(ground);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(HX * 2 + 4, 0.1, HY * 2 + 4), new THREE.MeshStandardMaterial({ color: "#394461", roughness: 0.9 }));
  apron.position.y = -0.09; apron.receiveShadow = true; scene.add(apron);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HY * 2), new THREE.MeshStandardMaterial({ map: courtTexture(), roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.015; floor.receiveShadow = true; scene.add(floor);

  // vetri, fence, montanti
  const glassMat = new THREE.MeshStandardMaterial({ color: "#bfe4ff", transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false });
  const metal = new THREE.MeshStandardMaterial({ color: "#aab4c0", roughness: 0.4, metalness: 0.6 });
  const pane = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat); m.position.set(x, y, z); scene.add(m); return m; };
  for (const sx of [-1, 1]) pane(0.06, 3, HY * 2, sx * HX, 1.5, 0);
  pane(HX * 2, 3, 0.06, 0, 1.5, -HY);
  const fenceMat = new THREE.MeshBasicMaterial({ map: gridTexture("#9fb0c4", 10, 1), transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(HY * 2, 1), fenceMat); f.rotation.y = Math.PI / 2; f.position.set(sx * HX, 3.5, 0); scene.add(f); }
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, 1), fenceMat); f.position.set(0, 3.5, -HY); scene.add(f); }
  const post = (x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 8), metal); m.position.set(x, 2, z); m.castShadow = true; scene.add(m); };
  for (let i = 0; i <= 7; i++) { post(-HX, -HY + i * 2.5); post(HX, -HY + i * 2.5); }
  for (let i = 1; i < 4; i++) post(-HX + i * 2.5, -HY);
  for (const [x, y, w, d, z] of [[0, 3, HX * 2, 0.08, -HY], [0, 4, HX * 2, 0.06, -HY]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), metal); r.position.set(x, y, z); scene.add(r); }
  for (const sx of [-1, 1]) for (const y of [3, 4]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, HY * 2), metal); r.position.set(sx * HX, y, 0); scene.add(r); }

  // rete
  const netTex = gridTexture("#e8eef6", 20, 1.6);
  const net = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, 0.92), new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
  net.position.set(0, 0.46, 0); scene.add(net);
  const band = new THREE.Mesh(new THREE.BoxGeometry(HX * 2 + 0.1, 0.07, 0.04), new THREE.MeshStandardMaterial({ color: "#f4f4f4" })); band.position.set(0, 0.92, 0); band.castShadow = true; scene.add(band);
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.05, 8), metal); p.position.set(sx * (HX + 0.05), 0.52, 0); p.castShadow = true; scene.add(p); }

  // fari e tribune con pubblico
  const poleMat = new THREE.MeshStandardMaterial({ color: "#4a5160", roughness: 0.6 }), headMat = new THREE.MeshBasicMaterial({ color: "#fff6d6" });
  const glow = glowTexture();
  const glows = [];
  for (const sx of [-1, 1]) for (const sz of [-1]) {
    const px = sx * (HX + 2.2), pz = sz * (HY + 2.2);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 9, 8), poleMat); p.position.set(px, 4.5, pz); p.castShadow = true; scene.add(p);
    const h = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 0.5), headMat); h.position.set(px, 9.1, pz); scene.add(h);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#fff0c8", transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(7, 7, 1); s.position.set(px, 9.1, pz); scene.add(s); glows.push(s);
  }
  const specs = [];
  const bodyGeo = new THREE.BoxGeometry(0.5, 0.75, 0.34), headGeo = new THREE.SphereGeometry(0.19, 10, 8);
  const rows = [];
  for (let tier = 0; tier < 4; tier++) {
    const z = -HY - 3.2 - tier * 1.3, y = 0.2 + tier * 0.85;
    const step = new THREE.Mesh(new THREE.BoxGeometry(24, 0.85, 1.3), new THREE.MeshStandardMaterial({ color: "#2b2540", roughness: 1 })); step.position.set(0, y - 0.42 + 0.4, z); step.receiveShadow = true; scene.add(step);
    for (let i = -10; i <= 10; i++) rows.push({ x: i * 1.1 + (tier % 2) * 0.5, y: y + 0.4, z, ph: Math.random() * 6 });
  }
  for (const sx of [-1, 1]) for (let tier = 0; tier < 2; tier++) {
    const x = sx * (HX + 3.4 + tier * 1.3), y = 0.2 + tier * 0.85;
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 16), new THREE.MeshStandardMaterial({ color: "#2b2540", roughness: 1 })); step.position.set(x, y - 0.02, 0); scene.add(step);
    for (let i = -6; i <= 6; i++) rows.push({ x, y: y + 0.4, z: i * 1.2 + tier * 0.4, ph: Math.random() * 6, side: true });
  }
  const bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), rows.length);
  const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), rows.length);
  const col = new THREE.Color(), skins = ["#f0c8a8", "#d9a784", "#b97f5a", "#8b5a3c", "#f5d5b8"];
  rows.forEach((r, i) => { col.setHSL(Math.random(), 0.45, 0.4); bodies.setColorAt(i, col); col.set(skins[i % skins.length]); heads.setColorAt(i, col); });
  scene.add(bodies, heads);
  const dummy = new THREE.Object3D();
  function animateCrowd(t, cheer) {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i], hop = Math.max(0, Math.sin(t * (cheer ? 9 : 2.2) + r.ph)) * (cheer ? 0.28 : 0.03);
      dummy.position.set(r.x, r.y + hop, r.z); dummy.rotation.set(0, r.side ? (r.x > 0 ? -Math.PI / 2 : Math.PI / 2) : 0, 0); dummy.updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
      dummy.position.set(r.x, r.y + 0.6 + hop, r.z); dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
    }
    bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
  }

  // personaggi
  const me = makeCharacter(beach, "#e84a8a", 1.78), opp = makeCharacter(suit, "#3fa8e8", 1.78);
  me.holder.position.set(0, 0, 8.6); opp.holder.position.set(0, 0, -8.6);
  scene.add(me.holder, opp.holder);

  // palla, scia, ombra, indicatori
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshStandardMaterial({ color: "#d6f23a", emissive: "#8aa20a", emissiveIntensity: 0.6, roughness: 0.6 }));
  ball.castShadow = true; scene.add(ball);
  const ballGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#d6f23a", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); ballGlow.scale.set(0.9, 0.9, 1); scene.add(ballGlow);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.4, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; scene.add(blob);
  const trail = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: "#d6f23a", transparent: true, opacity: 0.3, depthWrite: false })); scene.add(m); trail.push(m); }
  const ringGeo = new THREE.RingGeometry(REACH - 0.07, REACH, 48);
  const reach = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); reach.rotation.x = -Math.PI / 2; reach.position.y = 0.05; scene.add(reach);
  const land = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.32, 28), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })); land.rotation.x = -Math.PI / 2; land.position.y = 0.05; scene.add(land);
  const fxPool = []; for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: "#fff", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; scene.add(s); fxPool.push(s); }

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  let t = 0, cheer = 0, W = 1, H = 1;
  function resize(w, h) {
    W = w; H = h; renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const aspect = w / h, hf = ((aspect < 1 ? 40 : 54) * Math.PI) / 180;
    camera.fov = clamp((2 * Math.atan(Math.tan(hf / 2) / aspect) * 180) / Math.PI, 40, 78); camera.updateProjectionMatrix();
    camera.userData.dist = 1;
  }

  function control(ch, p, ballObj, dt, side) {
    const sp = Math.hypot(p.vx, p.vy);
    // direzione del volto: verso il movimento se corre, altrimenti verso la palla / la rete
    let want = side > 0 ? Math.PI : 0;
    if (sp > 2.0) want = Math.atan2(p.vx, p.vy);
    else if (ballObj) want = Math.atan2(ballObj.x - p.x, ballObj.y - p.y);
    ch.yaw = lerpAngle(ch.yaw, want, Math.min(1, dt * (sp > 2 ? 10 : 6)));
    ch.holder.rotation.y = ch.yaw;
    ch.holder.position.set(p.x, ch.hop, p.y);
    const dead = ch.dead;
    if (!dead) {
      const name = sp < 0.5 ? "Idle" : sp < 3.4 ? "Walk" : "Run";
      playAnim(ch, name);
      if (ch.actions[ch.cur]) ch.actions[ch.cur].timeScale = ch.cur === "Run" ? clamp(sp / 5, 0.8, 1.5) : ch.cur === "Walk" ? clamp(sp / 2.2, 0.7, 1.4) : 1;
    }
  }
  // sovrappone il gesto della racchetta all'animazione
  const qa = new THREE.Quaternion(), ea = new THREE.Euler();
  function offset(bone, ch, name, x, y, z) { if (!bone) return; ea.set(x, y, z); qa.setFromEuler(ea); bone.quaternion.multiply(qa); }
  function swing(ch, p) {
    const B = ch.bones;
    const ph = p.swing > 0 ? 1 - p.swing / 0.34 : -1;
    const side = p.side || 1;
    if (ph < 0) {
      // posizione di attesa: racchetta davanti, gomito piegato
      offset(B["UpperArmR"], ch, "UpperArmR", -0.55, 0.25, -0.55); offset(B["LowerArmR"], ch, "LowerArmR", -1.15, 0, 0); offset(B.UpperArmL, ch, "UpperArmL", -0.25, 0, 0.25);
      return;
    }
    const kind = p.kind;
    const e = Math.sin(ph * Math.PI), k = ph < 0.4 ? ph / 0.4 : 1 - (ph - 0.4) / 0.6;
    if (kind === "smash") { offset(B["UpperArmR"], ch, "UpperArmR", lerp(-2.6, -0.6, ph), 0, -0.4); offset(B["LowerArmR"], ch, "LowerArmR", lerp(-1.4, -0.1, ph), 0, 0); ch.hop = Math.sin(ph * Math.PI) * 0.35; }
    else if (kind === "lob") { offset(B["UpperArmR"], ch, "UpperArmR", lerp(0.4, -1.8, ph), 0, -0.5); offset(B["LowerArmR"], ch, "LowerArmR", -0.5 * (1 - e), 0, 0); }
    else { offset(B["UpperArmR"], ch, "UpperArmR", -0.35, lerp(1.0 * side, -1.1 * side, ph), -0.7 + e * 0.2); offset(B["LowerArmR"], ch, "LowerArmR", -0.4 + 0.3 * e, 0, 0); }
    if (B.Torso) { ea.set(0, lerp(-0.5, 0.6, ph) * side, 0); qa.setFromEuler(ea); B.Torso.quaternion.multiply(qa); }
    void k;
  }

  function render(S, dt, view) {
    t += dt;
    const b = S.ball;
    me.hop = 0; opp.hop = 0;
    control(me, S.mp, b && b.y > 0 ? b : null, dt, 1);
    control(opp, S.op, b && b.y < 0 ? b : null, dt, -1);
    const winner = S.over ? (S.me > S.opp ? "me" : "opp") : S.dead > 0 ? S.lastPoint : null;
    for (const [ch, who] of [[me, "me"], [opp, "opp"]]) {
      if (winner && S.over) { if (who === winner) { ch.dead = true; playAnim(ch, "Wave", 0.25); } else { ch.dead = true; playAnim(ch, "Death", 0.25, true); } }
      else if (winner === who) { ch.dead = true; playAnim(ch, "Wave", 0.2); }
      else if (ch.dead && !S.over) { ch.dead = false; ch.cur = ""; }
    }
    me.mixer.update(dt); opp.mixer.update(dt);
    if (!me.dead) swing(me, S.mp);
    if (!opp.dead) swing(opp, S.op);
    // racchetta: il gesto sposta anche l'altezza della palla colpita
    cheer = winner === "me" ? Math.min(1, cheer + dt * 3) : Math.max(0, cheer - dt * 1.5);
    animateCrowd(t, cheer > 0.3);
    for (const g of glows) g.material.opacity = 0.6 + Math.sin(t * 40) * 0.01;
    // palla
    if (b) {
      ball.visible = ballGlow.visible = blob.visible = true;
      ball.position.set(b.x, b.z + 0.11, b.y); ballGlow.position.copy(ball.position);
      blob.position.set(b.x, 0.03, b.y); const bs = clamp(1 - b.z * 0.12, 0.4, 1); blob.scale.set(bs, bs, bs); blob.material.opacity = 0.42 * bs;
      trail.forEach((m, i) => { const tr = b.trail[b.trail.length - 1 - i * 1]; if (tr && i < b.trail.length) { m.visible = true; m.position.set(tr.x, tr.z + 0.11, tr.y); m.scale.setScalar(1 - i * 0.09); m.material.opacity = 0.32 - i * 0.03; } else m.visible = false; });
    } else { ball.visible = ballGlow.visible = blob.visible = false; trail.forEach((m) => (m.visible = false)); }
    reach.position.set(S.mp.x, 0.05, S.mp.y);
    reach.material.color.set(view.inReach ? "#7dff8a" : "#ffffff"); reach.material.opacity = view.inReach ? 0.75 : 0.22;
    if (view.landing) { land.visible = true; land.position.set(view.landing.x, 0.05, view.landing.y); } else land.visible = false;
    // effetti
    fxPool.forEach((s, i) => {
      const f = S.fx[i];
      if (!f) { s.visible = false; return; }
      s.visible = true; s.position.set(f.x, f.z + 0.1, f.y);
      if (f.ring) { s.scale.setScalar((0.5 - f.t) * 6 + 0.3); s.material.opacity = f.t * 1.2; s.material.color.set("#bfe4ff"); }
      else if (f.glass) { s.scale.setScalar(1.6 * (1.3 - f.t)); s.material.opacity = f.t * 2; s.material.color.set("#ffffff"); }
      else { s.scale.setScalar(0.28); s.material.opacity = f.t * 2; s.material.color.set("#ffe27a"); }
    });
    // camera dietro al giocatore
    const d = camera.userData.dist || 1, shake = S.shake > 0 ? S.shake : 0;
    const cx = S.mp.x * 0.28 + (shake ? (Math.random() - 0.5) * shake * 0.5 : 0);
    camera.position.set(cx, 8.8 * d, 17.8 * d + (shake ? (Math.random() - 0.5) * shake * 0.4 : 0));
    camera.lookAt(cx * 0.3, 0.3, 3.0);
    renderer.render(scene, camera);
  }
  function dispose() {
    renderer.dispose(); renderer.domElement.remove();
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { if (x.map) x.map.dispose(); x.dispose(); }); });
  }
  return { render, resize, dispose, canvas: renderer.domElement, debug: { me, opp, camera, scene, THREE } };
}
