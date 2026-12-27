// Luoghi rifatti dal vero in Blender: piazzale della Pizzeria da Mario e casa di Marco in Via Lauzacco.
// Gli stessi modelli della versione Unreal (GTT-Prova-Unreal/strumenti: mario_blender.py, marco_blender.py, web_blender.py). Si caricano quando ci si avvicina.
import * as T from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { loadLazy, PARKED_MODELS } from "./cars3d.js?v=36";

// Edifici generici sostituiti (indici di MAPDATA.buildings); i muretti aggiunti da map.js si disegnano qui.
export const REPLACED = [27478, 27479, 27480, ...window.GameMap.walls];
const SITES = [
  { file: "piazzale", x: 13601, z: 13389 },
  { file: "casa_marco", x: 13820, z: 13800 },
];
// [modello, x, z, direzione]: gli stalli del piazzale.
const PARK = [["wrangler", 13552.6, 13391.2, -5.858], ["x5", 13555.9, 13398.6, -2.717], ["glb", 13559.3, 13405.9, -2.717], ["q3", 13562.6, 13413.3, -5.858], ["rs6", 13565.9, 13420.7, -2.717], ["modely", 13569.3, 13428.1, -2.717], ["xpeng", 13572.6, 13435.5, -5.858], ["volvo850", 13576.0, 13442.8, -2.717], ["troc", 13579.3, 13450.2, -2.717], ["clio", 13591.7, 13477.7, -5.858], ["mini", 13595.1, 13485.1, -2.717], ["pandina", 13598.4, 13492.5, -2.717], ["yaris", 13601.7, 13499.9, -5.858], ["i10", 13605.1, 13507.3, -2.717], ["stilo", 13608.4, 13514.6, -2.717],
  ["uno", 13549.3, 13383.8, -2.717], ["xtrail", 13611.7, 13522.0, -5.859], ["p205", 13619.7, 13476.0, -1.147], ["p911cab", 13629.4, 13497.4, -1.147]]; // le ultime due lungo il marciapiede
export const MARIO_CARS = PARK.map(([n, x, z, yaw], i) => ({ id: "mario" + i, x, z, yaw, model: PARKED_MODELS.indexOf(n + "#ffffff"), color: 0 }));

export function createLuoghi({ scene, mobile, ready, occluders }) {
  const base = new URL("../assets/", import.meta.url).href, images = new T.TextureLoader(), nights = [], seen = new Map();
  const texture = (name) => { const t = images.load(base + "textures/casa/" + name + ".jpg"); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = mobile ? 2 : 8; return t; };
  const MAPS = { cartello: "cartello", civico: "civico", passo: "passo", intonaco: "intonaco", coppi: "coppi", sassi: "sassi", vecchio: "vecchio", ghiaia: "ghiaia", prato: "prato" };
  const asfalto = (file, colore) => { const t = images.load(base + "textures/ultra/asfalto-" + file + ".jpg"); if (colore) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = mobile ? 2 : 8; return t; };
  function material(name, site) {
    const key = site + name.replace(/[._]?\d+$/, "");
    if (seen.has(key)) return seen.get(key);
    const kind = key.slice(site.length), m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    if (kind === "luce") { m.emissive.set("#ffc873"); nights.push(m); }
    else if (site === "piazzale" && kind === "cartello") m.map = texture("parcheggio");
    else if (kind === "asfalto") { m.map = asfalto("color", true); m.color.set("#a4a7ab"); m.normalMap = asfalto("normal"); m.normalScale.setScalar(.7); m.vertexColors = false; }
    else if (MAPS[kind]) m.map = texture(MAPS[kind]);
    seen.set(key, m);
    return m;
  }
  async function load(site) {
    site.state = 1;
    try {
      const gltf = await new GLTFLoader().loadAsync(base + "models/luoghi/" + site.file + ".glb"), g = gltf.scene;
      g.traverse((o) => { if (o.isMesh) { if (/^(intonaco|vecchio|sassi)/.test(o.material.name)) (site.walls ??= []).push(o); o.material = material(o.material.name, site.file); o.castShadow = o.receiveShadow = true; } });
      g.name = "Luogo " + site.file; g.scale.setScalar(3); g.position.set(site.x, 0, site.z); scene.add(g); site.walls ??= []; site.group = g;
    } catch (error) { console.warn("Luogo non caricato:", site.file, error); site.state = 0; site.wait = performance.now() + 20000; }
  }
  let cars = false, last = null;
  function update(x, z, night) {
    for (const s of SITES) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < 1500 && !s.state && !(s.wait > performance.now())) load(s);
      if (s.group) s.group.visible = d < 1300;
      // La visuale si ferma sui muri; l'elenco riparte da zero a ogni ricostruzione della città.
      if (s.group && d < 300) for (const m of s.walls) if (!occluders.includes(m)) occluders.push(m);
    }
    if (!cars && Math.hypot(13620 - x, 13440 - z) < 1100) { cars = true; Promise.all(PARK.map(([n]) => loadLazy(n))).then(ready); }
    if (night !== last) { last = night; for (const m of nights) m.emissiveIntensity = night ? 1.6 : 0; }
  }
  return { update };
}
