// Gli zombie sotto i casermoni di viale Forze Armate: vagano, e a chi passa a piedi vanno dietro, piano.
// Le stesse regole di Zombi.cpp nella versione Unreal. I modelli si caricano solo quando ci si avvicina.
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { clone } from "./vendor/three/addons/utils/SkeletonUtils.js";

export const ZOMBI = { x: 16450, y: 2588, r: 45 };
const COUNT = window.TAXI_TOUCH ? 6 : 10, SCALE = 4.2; // px per metro: la statura degli altri pedoni
const NEAR = 460, WALK = 2.6, CHASE = 7, SIGHT = 45;

export function initZombi({ THREE, scene, M, G, T, foot, toast, guard }) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const all = []; let loading = false, warned = false, voice = 3, t = 0;
  const free = (x, y, pad = 2) => !M.collideBuildings(x, y, pad);
  const spot = () => {
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.283, d = ZOMBI.r * Math.sqrt(Math.random()), x = ZOMBI.x + Math.cos(a) * d, y = ZOMBI.y + Math.sin(a) * d;
      if (free(x, y, 3)) return { x, y };
    }
    return { x: ZOMBI.x, y: ZOMBI.y };
  };
  async function load() {
    loading = true;
    const loader = new GLTFLoader();
    const models = (await Promise.all([0, 1, 2, 3].map(k => loader.loadAsync(`assets/models/mostri/ZO_${k}.glb`).catch(() => null)))).filter(Boolean);
    if (!models.length) return;
    for (let i = 0; i < COUNT; i++) {
      const src = models[i % models.length], body = clone(src.scene), P = new THREE.Group(), tilt = new THREE.Group();
      body.scale.multiplyScalar(SCALE); body.rotation.y = Math.PI / 2; // il modello guarda +z, il gioco +x
      body.traverse(o => { if (o.isMesh) { o.castShadow = !window.TAXI_TOUCH; o.frustumCulled = false; } });
      tilt.add(body); P.add(tilt); root.add(P);
      const mixer = new THREE.AnimationMixer(body), clip = src.animations[0];
      if (clip) { const a = mixer.clipAction(clip); a.play(); a.time = Math.random() * clip.duration; }
      const p = spot();
      all.push({ P, tilt, mixer, x: p.x, y: p.y, goal: p, a: Math.random() * 6.283, v: 0, down: 0, wait: Math.random() * 2, bite: 0, hits: 0, k: .85 + Math.random() * .3 });
    }
  }
  function fall(z, x, y) {
    if (z.down > 0) return;
    const d = Math.hypot(z.x - x, z.y - y) || 1, nx = z.x + (z.x - x) / d * 2, ny = z.y + (z.y - y) / d * 2;
    z.down = 7; z.hits = 0; z.v = 0;
    if (free(nx, ny)) { z.x = nx; z.y = ny; }
    T.audio.mix?.effect("fall", .2);
  }
  function bite(z) {
    if (guard()) { toast("Parata!", "good"); if (!T.audio.mix?.effect("guard", .26)) T.audio.thud?.(.3); return; }
    const s = G.run?.free;
    if (s && (s.down || s.jump > .15 && s.jump < .53)) return;
    G.camera.shake = Math.max(G.camera.shake, 5); T.flash?.("red", 220);
    if (!T.audio.mix?.effect("hit", .33)) T.audio.thud?.(.7);
    T.audio.mix?.effect("ouch", .14, null, "voice");
    const d = Math.hypot(foot.x - z.x, foot.y - z.y) || 1, nx = foot.x + (foot.x - z.x) / d * 4, ny = foot.y + (foot.y - z.y) / d * 4;
    if (free(nx, ny)) { foot.x = nx; foot.y = ny; }
    if (!s) return; // nei turni fanno perdere tempo e non salute
    s.wounds = 1; s.health = Math.max(0, Math.round(s.health - 9 * (window.GttScelte?.d.danni || 1)));
    if (!s.health) { s.down = 3; s.crouch = false; toast("A terra · riprendi fiato", "bad"); }
    else if (s.health <= 40 && s.kits) toast("Ferito · usa il kit nello zaino", "bad");
  }
  function update(dt) {
    const me = G.onFoot ? foot : G.player, dist = Math.hypot(me.x - ZOMBI.x, me.y - ZOMBI.y), on = dist < NEAR && !foot.inside;
    if (on && !loading) load();
    root.visible = on; if (!on) { if (dist > NEAR) warned = false; return; }
    if (G.state !== "playing" || !all.length) return;
    t += dt;
    if (!warned && dist < 126) { warned = true; toast(G.onFoot ? "Quelli non sembrano inquilini. Non farti raggiungere." : "Sotto i casermoni si muove qualcosa. Meglio non scendere.", "bad"); }
    const s = G.run?.free, speed = Math.abs(G.player.speed || 0), ca = Math.cos(G.player.angle), sa = Math.sin(G.player.angle); let hunted = false;
    for (const z of all) {
      z.bite -= dt; z.wait -= dt; if (z.down > 0) z.down -= dt;
      const dx = me.x - z.x, dy = me.y - z.y, d = Math.hypot(dx, dy) || 1;
      if (!G.onFoot && z.down <= 0 && speed > 20 && !((G.player.lift || 0) > 6) && Math.abs(dx * ca + dy * sa) < 12 && Math.abs(dx * sa - dy * ca) < 6) { // investito
        fall(z, me.x - ca * 4, me.y - sa * 4); if (!T.audio.mix?.effect("hit", .3)) T.audio.thud?.(.7);
      }
      const chase = G.onFoot && !s?.down && d < SIGHT && Math.hypot(z.x - ZOMBI.x, z.y - ZOMBI.y) < ZOMBI.r + 27; hunted ||= chase;
      if (chase) z.goal = me;
      else if (z.goal === me || Math.hypot(z.x - z.goal.x, z.y - z.goal.y) < 2 || z.wait < -14) { z.goal = spot(); z.wait = Math.random() * 2.5; }
      const gx = z.goal.x - z.x, gy = z.goal.y - z.y, go = z.down <= 0 && z.wait <= 0 && !(chase && d < 4.2), want = go ? (chase ? CHASE : WALK) * z.k : 0;
      z.v += (want - z.v) * Math.min(1, dt * 4);
      if (z.down <= 0 && Math.hypot(gx, gy) > .5) { const w = Math.atan2(gy, gx) - z.a; z.a += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 2.4); }
      if (z.v > .15) {
        let nx = z.x + Math.cos(z.a) * z.v * dt, ny = z.y + Math.sin(z.a) * z.v * dt;
        for (const o of all) if (o !== z && o.down <= 0) { const ox = nx - o.x, oy = ny - o.y, l = Math.hypot(ox, oy); if (l < 3.6 && l > .05) { nx += ox / l * (3.6 - l) * .5; ny += oy / l * (3.6 - l) * .5; } }
        if (free(nx, ny)) { z.x = nx; z.y = ny; } else if (!chase) z.goal = spot();
      }
      if (chase && d < 5.6 && z.down <= 0 && z.bite <= 0 && z.wait <= 0) { z.bite = 2.2; bite(z); }
      const lie = z.down > 0 ? Math.min(1, (7 - z.down) * 3.2, z.down * .9) : 0;
      z.P.position.set(z.x, .06 + .5 * lie, z.y); z.P.rotation.y = -z.a; z.tilt.rotation.z = 1.46 * lie;
      z.mixer.update(dt * (z.down > 0 ? .05 : Math.min(2, Math.max(.35, z.v / WALK))));
    }
    if (dist < 150 && (voice -= dt) <= 0) {
      voice = (3 + Math.random() * 4) * (hunted ? .6 : 1);
      const z = all[Math.random() * all.length | 0]; groan(Math.max(.05, 1 - Math.hypot(me.x - z.x, me.y - z.y) / 150), me, z);
    }
  }
  // Il lamento: due voci basse che scendono, filtrate come una gola.
  function groan(level, me, z) {
    const mix = T.audio.mix, c = mix?.c; if (!c || !mix.playing || T.audio.muted) return;
    const now = c.currentTime, len = 1.1 + Math.random() * .8, f = 62 + Math.random() * 34, out = c.createGain(), band = c.createBiquadFilter(), pan = c.createStereoPanner(), wob = c.createOscillator(), depth = c.createGain();
    band.type = "bandpass"; band.Q.value = 2.4; band.frequency.setValueAtTime(320, now); band.frequency.linearRampToValueAtTime(620, now + len * .35); band.frequency.linearRampToValueAtTime(260, now + len);
    out.gain.setValueAtTime(.0001, now); out.gain.linearRampToValueAtTime(.32 * level, now + .25); out.gain.linearRampToValueAtTime(.0001, now + len);
    pan.pan.value = Math.max(-1, Math.min(1, (z.x - me.x) / 60)); wob.frequency.value = 17 + Math.random() * 8; depth.gain.value = 9; wob.connect(depth);
    const voices = [1, 1.51].map(k => { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f * k * 1.25, now); o.frequency.linearRampToValueAtTime(f * k * .8, now + len); depth.connect(o.frequency); o.connect(band); return o; });
    band.connect(out).connect(pan).connect(mix.world);
    for (const o of [...voices, wob]) { o.start(now); o.stop(now + len); }
    wob.onended = () => { for (const n of [...voices, wob, depth, band, out, pan]) n.disconnect(); };
  }
  function punch(x, y, angle) {
    if (!root.visible) return false;
    const ca = Math.cos(angle), sa = Math.sin(angle); let hit = null, best = 9;
    for (const z of all) { const dx = z.x - x, dy = z.y - y, d = Math.hypot(dx, dy); if (z.down <= 0 && d < best && dx * ca + dy * sa > d * .25) { best = d; hit = z; } }
    if (!hit) return false;
    hit.wait = 1.1; if (free(hit.x + ca * 1.5, hit.y + sa * 1.5)) { hit.x += ca * 1.5; hit.y += sa * 1.5; }
    if (++hit.hits >= 2) fall(hit, x, y);
    return "defense"; // difendersi da loro non e' un'aggressione
  }
  function blast(x, y, near, far) { if (root.visible) for (const z of all) if (Math.hypot(z.x - x, z.y - y) < Math.max(near, far * .35)) fall(z, x, y); }
  return { update, punch, blast, all, root };
}
