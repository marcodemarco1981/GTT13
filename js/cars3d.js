// ============================================================
// AUTO (modelli CC0 di mint.gg): scocca unica, cerchi animati sul taxi Ultra.
// Versione completa da vicino, versione semplificata (colori per vertice)
// da lontano e per le auto in sosta. Il muso dei modelli guarda +z.
// ============================================================
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
import { detailTaxi } from "./autoUltra.js?v=12";
import { fleetFrame, measureCar } from "./flottaUltra.js?v=8";

const MOBILE = !!window.TAXI_TOUCH;
const KINDS = {
  sedan: ["beige-sedan-car", "red-sedan-car", "black-sedan-car", "compact-suv"],
  city: ["blue-hatchback-car", "blue-city-car"], van: ["compact-cargo-van"],
  taxi: ["white-taxi-sedan"],
};
const HERO = "beige-sedan-car";
const LENGTH = { "blue-hatchback-car": 18, "blue-city-car": 17, "compact-suv": 21, "compact-cargo-van": 23 };
export const PARKED_MODELS = ["beige-sedan-car", "blue-city-car", "compact-suv", "red-sedan-car", "blue-hatchback-car", "black-sedan-car",
  // Al posto dei modelli piu' semplici, le auto di chi gioca in tinte diverse: si caricano in sottofondo (CITY_CARS).
  "yaris#b3201f", "pandina#e8e6df", "clio#2f62ad", "i10#8fb4cf", "stilo#9aa0a5", "troc#1f4f86", "volvo850#23272b", "mini#2e6b45",
  "yaris#3d4349", "pandina#d98a1f", "clio#dcdcd8", "stilo#7a1f24", "i10#e0a526", "q3#c9ccd0", "superb#39434f", "superb#dcdcd6", "p911#c8ccd0", "cayenne#1c2026",
  "e9#b5201c", "integra#d9b021", "m5#23365c", "q3b#8d949a", "x5b#20242a", "courier#e9e9e6", "yu7#2f6b4a", "abarth#a3182c", "m5#c9ccd0", "courier#3d5f8f",
  "sandero#dcdcd8", "sandero#2f62ad", "giulia#a3182c", "giulia#23272b", "giulietta#9aa0a5", "giulietta#7a1f24", "smart#dcdcd6", "omoda9#3d4349", "discovery#c9ccd0", "rrs#20242a", "g900#3b4038", "w190#ffffff", "gle63#7d8288", "vclass#ffffff",
  "marco#566171", // l'auto di Marco: una sola, davanti a casa sua (js/view3d.js)
  // Le auto portate da chi gioca, nel piazzale della Pizzeria da Mario (js/luoghi3d.js): si caricano quando ci si avvicina.
  "wrangler#ffffff", "x5#ffffff", "glb#ffffff", "q3#ffffff", "rs6#ffffff", "modely#ffffff", "xpeng#ffffff", "volvo850#ffffff", "troc#ffffff", "clio#ffffff", "mini#ffffff", "pandina#ffffff", "yaris#ffffff", "i10#ffffff", "stilo#ffffff",
  "uno#ffffff", "xtrail#ffffff", "p205#ffffff", "p911cab#ffffff",
  "police#ffffff",
  "smart#ffffff"]; // la pattuglia ferma in largo Ospedale Vecchio (js/piazzetta3d.js)
export const PARKED_COMMON = PARKED_MODELS.indexOf("marco#566171");   // tipo#colore: modelli di assets/models/mezzi
export const carMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.2, side: THREE.DoubleSide });
export const carPaints = [carMaterial];
let ultra = false, finish = false, details = null, makeDetails = null;
const lightLevel = { value: 0 };
const vehicles = [];
const movingMaterial = new THREE.MeshStandardMaterial({vertexColors:true,metalness:.25,roughness:.29,side:THREE.DoubleSide});
// Le parti dei mezzi di servizio vengono fuse in una sola mesh; conserva
// il materiale d'origine per distinguere cristalli, pneumatici ed elementi luminosi.
movingMaterial.onBeforeCompile=function(shader){
  shader.uniforms.uCarLights=lightLevel;shader.uniforms.uBrake={value:this.userData?.brake?1:0};shader.uniforms.uFlash={value:this.userData?.flash||0};
  shader.vertexShader="attribute float partId; varying float vPart; varying vec3 vPanel;\n"+shader.vertexShader.replace(
    "#include <begin_vertex>","#include <begin_vertex>\nvPart=partId;vPanel=position;");
  shader.fragmentShader="uniform float uCarLights,uBrake,uFlash; varying float vPart; varying vec3 vPanel;\n"+shader.fragmentShader.replace(
    "#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
    if(vPart<.5){
      diffuseColor.rgb*=.72+.28*smoothstep(1.,5.,vPanel.y);
      float trim=1.-smoothstep(.055,.105,abs(vPanel.y-1.82));
      diffuseColor.rgb*=1.-trim*.52;
      roughnessFactor=.22;metalnessFactor=.29;
    }else if(vPart<1.5){
      diffuseColor.rgb=vec3(.014,.036,.059)*(.5+smoothstep(3.,9.,vPanel.y));
      roughnessFactor=.085;metalnessFactor=.38;
      diffuseColor.rgb+=vec3(.032,.043,.053)*smoothstep(.68,.75,fract(vPanel.z*.063+vPanel.y*.16));
    }else if(vPart<2.5){
      diffuseColor.rgb=vec3(.014);roughnessFactor=.85;metalnessFactor=0.;
    }else if(vPart<3.5){
      diffuseColor.rgb=vec3(.23,.25,.29);roughnessFactor=.34;metalnessFactor=.68;
    }else if(vPart<5.5){
      bool front=vPart<4.5;
      diffuseColor.rgb=front?vec3(.38,.47,.54):vec3(.34,.004,.002);
      float led=.44+.56*smoothstep(.35,.47,fract(vPanel.y*3.));
      totalEmissiveRadiance+=(front?vec3(.94,.97,1.):vec3(1.,.017,.005))*led*(.17+uCarLights*(front?2.45:.83)+(front?0.:uBrake*2.2));
    }else if(vPart<6.5){
      roughnessFactor=.16;totalEmissiveRadiance+=diffuseColor.rgb*(.25+uCarLights*.65);
    }else{
      // Lampeggianti: si accende la barra del modello, una metà alla volta.
      float on=uFlash<.5?0.:(uFlash<1.5?step(vPanel.x,0.):step(0.,vPanel.x));
      diffuseColor.rgb=vec3(.012,.05,.26);roughnessFactor=.12;metalnessFactor=0.;
      totalEmissiveRadiance+=vec3(.10,.42,3.6)*on;
    }`);
};
// Copie dello stesso materiale con stop accesi o una metà dei lampeggianti accesa: cambia solo un numero, il programma è lo stesso.
const lit=new Map();
export function serviceMaterial(flash,brake){
  const k=flash+(brake?3:0);if(!k)return movingMaterial;
  if(!lit.has(k)){const m=movingMaterial.clone();m.onBeforeCompile=movingMaterial.onBeforeCompile;m.userData={flash,brake};lit.set(k,m);}
  return lit.get(k);
}
export const flashPhase=(period=.48)=>performance.now()*.001%period<period/2?1:2;
const stopOn=new WeakMap();
function braking(material){
  if(!material.userData.traffic)return material;
  if(!stopOn.has(material)){
    const m=material.clone();m.defines={...material.defines};m.onBeforeCompile=material.onBeforeCompile;m.customProgramCacheKey=material.customProgramCacheKey;
    m.userData={traffic:true,brake:true};stopOn.set(material,m);carPaints.push(m);
  }
  return stopOn.get(material);
}
const parkedLow=carMaterial.clone();
parkedLow.defines={...carMaterial.defines,GTT_PARKED:1};
export function renderFleet(scene,camera,dt,parked=[]) {
  for(const v of vehicles){
    if(!v.group.visible)continue;
    if(v.mesh){
      const f=v.group.userData.flash,want=f||ultra&&v.stop>0?serviceMaterial(f?flashPhase(f):0,ultra&&v.stop>0):ultra?movingMaterial:carMaterial;
      if(v.mesh.material!==want)v.mesh.material=want;
      continue;
    }
    if(!v.lod)continue;
    const stopped=!!v.group.userData.parked,stop=!stopped&&ultra&&v.stop>0;
    if(stopped===!!v.stopped&&stop===!!v.stopOn)continue;
    v.stopped=stopped;v.stopOn=stop;
    for(const level of v.lod.levels){
      const low=level.object.geometry===v.car.low;
      level.object.material=low?(stopped?parkedLow:carMaterial):(stopped?parkedMaterial(v.car):stop?braking(v.running):v.running);
    }
  }
  if(!MOBILE)fleetFrame(scene,camera,dt,ultra,vehicles,parked);
}
function track(group,geometry,name,mesh,lod,car,running){
  if(MOBILE){
    vehicles.push({group,mesh,lod,car,running});
    return;
  }
  vehicles.push({group,own:!!EXTRA[name]?.lazy,fit:measureCar(geometry,name),mesh,lod,car,running,angle:0,speed:0,stop:0,last:null});
  if(mesh && ultra)mesh.material=movingMaterial;
  if(lod && ultra)lod.levels[1].distance=205;
}
// Solo sulle auto vicine.
const lampMasks = new Map();
function lampMask(name) {
  if (!lampMasks.has(name)) {
    const t = new THREE.TextureLoader().load(new URL("../assets/models/reali/fanali/fanali-" + name + ".png", import.meta.url).href);
    t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; lampMasks.set(name, t);
  }
  return lampMasks.get(name);
}
function trafficFinish(material, length, name) {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = function(shader, renderer) {
    compile.call(this,shader,renderer);
    if (!this.defines.GTT_TRAFFIC) return;
    shader.uniforms.uCarLights = lightLevel; shader.uniforms.uBrake = { value: this.userData.brake ? 1 : 0 }; shader.uniforms.uLampMask = { value: lampMask(name) };
    shader.vertexShader = "varying vec3 vVehicle;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      `#include <begin_vertex>\nvVehicle = position / ${length.toFixed(1)};`);
    shader.fragmentShader = "varying vec3 vVehicle; uniform float uCarLights,uBrake; uniform sampler2D uLampMask;\n" + shader.fragmentShader.replace(
      "#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
      float topGlass = smoothstep(.20,.245,vVehicle.y) * (1.-smoothstep(.06,.22,dot(diffuseColor.rgb,vec3(.333))));
      float rubber = 1.-smoothstep(.065,.14,vVehicle.y);
      roughnessFactor = mix(mix(clamp(roughnessFactor,.18,.38),.105,topGlass),.72,rubber);
      metalnessFactor = mix(.29,.12,topGlass)*(1.-rubber);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.32,.54,.73),topGlass);
      float shoulder=smoothstep(.145,.18,abs(vVehicle.x))*(1.-smoothstep(.17,.22,abs(vVehicle.z)));
      float molding=shoulder*(1.-smoothstep(.0012,.0038,abs(vVehicle.y-.213)));
      float seam=shoulder*(1.-smoothstep(.0005,.0018,abs(vVehicle.z+.008)))*smoothstep(.066,.09,vVehicle.y);
      diffuseColor.rgb*=1.-.53*seam;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.44,.47),molding);
      metalnessFactor=mix(metalnessFactor,.88,molding);
      diffuseColor.rgb+=topGlass*vec3(.021,.045,.072)*smoothstep(.225,.285,vVehicle.y);
      diffuseColor.rgb *= .78+.22*smoothstep(.06,.23,vVehicle.y);
      roughnessFactor=mix(roughnessFactor,.205,.48*(1.-topGlass)*(1.-rubber));
      metalnessFactor+=.09*(1.-rubber);
      #ifndef GTT_PARKED
        vec2 driver=vec2(vVehicle.z-.056,vVehicle.y-.266);
        vec2 seat=vec2(min(abs(vVehicle.z+.011),abs(vVehicle.z+.174)),vVehicle.y-.258);
        float leather=1.-smoothstep(.88,1.,length(seat/vec2(.026,.034)));
        float stitching=1.-smoothstep(.0008,.002,abs(seat.x-.016));
        diffuseColor.rgb=mix(diffuseColor.rgb,${length>21?"vec3(.042,.051,.065)":length<19?"vec3(.105,.081,.069)":"vec3(.073,.055,.041)"}+.045*stitching,leather*topGlass*shoulder);
        float profile=1.-smoothstep(.83,1.,length(driver/vec2(.029,.039)));
        float jacket=1.-smoothstep(.9,1.,length((driver+vec2(.012,.065))/vec2(.055,.042)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.022,.03),topGlass*max(profile,jacket)*shoulder);
        float belt=1.-smoothstep(.002,.005,abs(driver.x+.026+driver.y*.54));
        diffuseColor.rgb*=1.-.41*belt*shoulder*topGlass;
      #endif
      // I fanali sono quelli disegnati sulla carrozzeria: la maschera dice dove (R davanti, G dietro).
      vec2 lampMask=texture2D(uLampMask,vMapUv).rg;
      float glassy=.35+.9*clamp(dot(diffuseColor.rgb,vec3(.4)),0.,1.);
      #ifdef GTT_PARKED
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.006,.006)*(.5+glassy),lampMask.g*.86);
        totalEmissiveRadiance=vec3(0.);
      #else
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.004,.004)*(.4+glassy),lampMask.g*.86);
        totalEmissiveRadiance+=vec3(1.,.026,.012)*lampMask.g*glassy*(.06+uCarLights*.9+uBrake*2.4)+vec3(1.,.94,.83)*lampMask.r*glassy*(.05+uCarLights*2.2);
      #endif`);
  };
  material.customProgramCacheKey = () => key + ":traffic:" + length;
  material.userData.traffic = true;
  if (ultra || finish) material.defines.GTT_TRAFFIC = 1;
}
// "sharp": vetri, fari e cromature definiti anche in Media e Alta, senza gli altri extra di Ultra.
export function setCarQuality(enabled, sharp = enabled) {
  ultra = enabled; finish = sharp;
  // Le parti mobili del taxi sono comandi di gioco in ogni profilo.
  if (makeDetails && !details) details = makeDetails();
  details?.enable(true);
  for(const v of vehicles){
    if(v.mesh)v.mesh.material=enabled?movingMaterial:carMaterial;
    if(v.lod)v.lod.levels[1].distance=enabled?205:150;
    v.last=null;v.speed=v.stop=0;
  }
  for (const mat of carPaints) if (mat.userData.traffic) {
    if (enabled || sharp) mat.defines.GTT_TRAFFIC = 1;
    else delete mat.defines.GTT_TRAFFIC;
    mat.needsUpdate = true;
  }
}
export function updateCarLights(roll, night, rain, brake, reverse, motion) {
  lightLevel.value = night ? 1 : rain * .8;
  details?.frame(roll,night,rain,brake,reverse,motion);
}
const loader = new GLTFLoader(), cars = new Map(), pending = new Map(), settled = new Set();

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
    const k = (Math.min(255, Math.floor((uv.getY(i) % 1 + 1) % 1 * 256)) * 256 + Math.min(255, Math.floor((uv.getX(i) % 1 + 1) % 1 * 256))) * 4;
    const key = Math.round(x / cell) + "," + Math.round(y / cell) + "," + Math.round(z / cell);
    let id = ids.get(key);
    if (id === undefined) { id = sums.length; ids.set(key, id); sums.push([0, 0, 0, 0, 0, 0, 0]); }
    map[i] = id;
    c.setRGB(pixels[k] / 255, pixels[k + 1] / 255, pixels[k + 2] / 255, THREE.SRGBColorSpace);
    const s = sums[id];
    s[0] += x; s[1] += y; s[2] += z; s[3] += c.r; s[4] += c.g; s[5] += c.b; s[6]++;
  }
  const out = [], seen = new Set(), corners=[];
  const total = index ? index.count : pos.count;
  for (let i = 0; i < total; i += 3) {
    const a = map[index ? index.getX(i) : i], b = map[index ? index.getX(i + 1) : i + 1], d = map[index ? index.getX(i + 2) : i + 2];
    if (a === b || b === d || a === d) continue;
    const key = [a, b, d].sort((p, q) => p - q).join();
    if (!seen.has(key)) {
      seen.add(key); out.push(a, b, d);
      if(!MOBILE)for(let j=i;j<i+3;j++)corners.push(index?index.getX(j):j);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(sums.flatMap(s => [s[0] / s[6], s[1] / s[6], s[2] / s[6]]), 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(sums.flatMap(s => [s[3] / s[6], s[4] / s[6], s[5] / s[6]]), 3));
  geo.setIndex(out);
  geo.computeVertexNormals();
  if(MOBILE)return {low:geo};
  // Le facce condividono la posizione semplificata, ma ciascun angolo
  // mantiene le sue UV e la sua normale, anche sui bordi dei vetri.
  const textured=new THREE.BufferGeometry(),positions=[],normals=[],coords=[],indices=[];
  const idsByCorner=new Map(),normal=geometry.attributes.normal;
  for(const src of corners){
    if(!idsByCorner.has(src)){
      idsByCorner.set(src,idsByCorner.size);
      const s=sums[map[src]];
      positions.push(s[0]/s[6],s[1]/s[6],s[2]/s[6]);
      normals.push(normal.getX(src),normal.getY(src),normal.getZ(src));
      coords.push(uv.getX(src),uv.getY(src));
    }
    indices.push(idsByCorner.get(src));
  }
  textured.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  textured.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));
  textured.setAttribute("uv",new THREE.Float32BufferAttribute(coords,2));
  textured.setIndex(indices);
  return {low:geo,textured};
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
  for (const key of ["map", "normalMap", "roughnessMap", "metalnessMap"]) shrink(material[key], key === "map" ? Math.max(size, MOBILE ? 512 : 1024) : size);
  if (material.map) material.map.anisotropy = MOBILE ? 2 : 8;
  const length = LENGTH[name] || 22;
  if (!MOBILE) trafficFinish(material, length, name);
  cars.set(name, { geometry, material, ...simplify(geometry, material.map.image, length / (MOBILE ? 30 : 36)), length });
  carPaints.push(material);
}
// Ridipinge la sola vernice chiara: vetri scuri, gomme e cerchi restano com'erano.
function paintable(material, geometry, length) {
  const pos = geometry.getAttribute("position"), ends = [0, 0], n = [0, 0];
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < length * 0.008) { const s = pos.getZ(i) > 0 ? 1 : 0; ends[s] += pos.getZ(i); n[s]++; }
  const tint = { value: new THREE.Color("#ffffff") };
  const wheels = { value: new THREE.Vector4(ends[0] / (n[0] || 1), ends[1] / (n[1] || 1), length * 0.072, length * 0.062) };
  const copy = material.clone();
  delete copy.userData.traffic;
  delete copy.defines.GTT_TRAFFIC;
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
  if (EXTRA[kind]) {
    const geo = extraGeometry(kind, color);
    if (!geo) return;
    hide.visible = false;
    const m = shadowed(new THREE.Mesh(geo, carMaterial));
    const holder = new THREE.Group(); holder.rotation.y = Math.PI / 2 * (EXTRA[kind].flip ? -1 : 1); holder.position.y = -0.5; holder.add(m);
    const skin = livery(kind); if (skin) holder.add(skin);
    group.add(holder);
    track(group,geo,kind,m,null);
    return;
  }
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
      if (!MOBILE) trafficFinish(p.material, car.length, name);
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
  const light=car.textured?new THREE.Mesh(car.textured,near):new THREE.Mesh(farGeometry,far);
  lod.addLevel(shadowed(light), MOBILE ? 80 : 150,.08);
  lod.rotation.y = Math.PI / 2; lod.position.y = -0.5;
  group.add(lod);
  track(group,car.geometry,name,null,lod,car,near);
}
export function dressCar(group, kind, color, hide, variant = 0) {
  kind = modelOf(kind, color);
  const job = { group, kind, color, hide, variant };
  const names=KINDS[kind],asset=names?names[variant%names.length]:EXTRA[kind]?kind:null;
  if(!asset)return;
  if(settled.has(asset))put(job);
  else{
    if(!pending.has(asset))pending.set(asset,[]);
    pending.get(asset).push(job);
    if(EXTRA[asset]?.lazy)loadLazy(asset);
  }
}
// Geometria leggera per le auto in sosta, rivolta verso +x.
export function parkedGeometry(name) {
  const [kind, color] = name.split("#");
  if (color) return extras.has(kind) ? extraGeometry(kind, "#" + color, true).clone().rotateY(Math.PI / 2) : null;
  return cars.has(name) ? cars.get(name).low.clone().rotateY(Math.PI / 2) : null;
}
export function showroomCar(){
  const car=cars.get(HERO);
  if(!car)return;
  const material=car.material.clone(),source=material.map.image;
  const canvas=document.createElement("canvas");
  canvas.width=source.width;canvas.height=source.height;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=material.map.colorSpace;map.flipY=material.map.flipY;
  material.map=map;delete material.defines.GTT_TRAFFIC;
  const mesh=new THREE.Mesh(car.geometry,material);
  mesh.userData.repaint=hex=>{
    ctx.drawImage(source,0,0);
    const image=ctx.getImageData(0,0,canvas.width,canvas.height),a=image.data;
    const c=new THREE.Color(hex).convertLinearToSRGB();
    for(let i=0;i<a.length;i+=4){
      const hi=Math.max(a[i],a[i+1],a[i+2]),lo=Math.min(a[i],a[i+1],a[i+2]);
      if(hi<104||lo<hi*.74||hi>244)continue;
      const blend=THREE.MathUtils.smoothstep(hi,104,155);
      a[i]+=(hi*c.r-a[i])*blend;a[i+1]+=(hi*c.g-a[i+1])*blend;a[i+2]+=(hi*c.b-a[i+2])*blend;
    }
    ctx.putImageData(image,0,0);map.needsUpdate=true;
  };
  return mesh;
}
export function driveCar(name){
  const [kind,color]=name.split("#");
  if(color){
    const geo=extraGeometry(kind,"#"+color);if(!geo)return null;
    const mesh=shadowed(new THREE.Mesh(geo,MOBILE?carMaterial:movingMaterial));mesh.rotation.y=Math.PI/2;return mesh;
  }
  const car=cars.get(name);
  if(!car)return null;
  const mesh=shadowed(new THREE.Mesh(car.geometry,car.material));
  mesh.rotation.y=Math.PI/2;
  return mesh;
}
function parkedMaterial(car){
  // Condivide la geometria a piena risoluzione e le mappe del traffico.
  if(!car.parked){
    const parked=car.parked=car.material.clone();
    parked.defines={...car.material.defines,GTT_PARKED:1};
    parked.emissive.set(0);parked.emissiveMap=null;parked.emissiveIntensity=0;
    parked.onBeforeCompile=car.material.onBeforeCompile;
    parked.customProgramCacheKey=()=>car.material.customProgramCacheKey()+":parked";
    carPaints.push(parked);
  }
  return car.parked;
}
const parkedOwn=movingMaterial.clone();
parkedOwn.onBeforeCompile=shader=>{movingMaterial.onBeforeCompile.call(parkedOwn,shader);shader.uniforms.uCarLights={value:-.17};};
parkedOwn.customProgramCacheKey=()=>"mezzi-in-sosta";
export function parkedDetail(name,max,reduced=false){
  const [kind,color]=name.split("#");
  if(color){
    const geo=extraGeometry(kind,"#"+color,reduced),mesh=new THREE.InstancedMesh(geo,parkedOwn,max);
    mesh.userData.longitudinal=true;
    if(!reduced&&kind!=="marco"&&kind!=="police"&&!EXTRA[kind].lazy)mesh.userData.fit=measureCar(geo,kind); // chi ha già ruote e fari propri non riceve quelli generici
    return mesh;
  }
  const car=cars.get(name);
  const mesh=new THREE.InstancedMesh(reduced?car.textured:car.geometry,parkedMaterial(car),max);
  mesh.userData.longitudinal=true;
  if(!reduced)mesh.userData.fit=measureCar(car.geometry,name);
  return mesh;
}
// Mezzi costruiti in Blender per il gioco (sorgenti: GTT-Prova-Blender/mezzi): materiali per nome, colori per vertice,
// un solo draw call a veicolo. len = lunghezza di gioco; più modelli per tipo: si sceglie dal colore, sempre lo stesso.
const EXTRA = {
  bus: { file: "bus", len: 45 }, ambulance: { file: "ambulanza", len: 26 }, fire: { file: "pompieri", len: 35 }, police: { file: "polizia", len: 21.5 },
  truck: { file: "furgonato", len: 34, paint: true }, truck2: { file: "ribaltabile", len: 33, paint: true }, truck3: { file: "cisterna", len: 41, paint: true },
  marco: { file: "auto_marco", len: 21.3 }, // l'auto di Marco, colori già nel modello
  wrangler: { file: "N_wrangler", len: 20.3, lazy: true, paint: [1,1,1] },
  x5: { file: "N_x5", len: 23.4, lazy: true, paint: [1,1,1] },
  glb: { file: "N_glb", len: 22.0, lazy: true, paint: [.25,.27,.305] },
  q3: { file: "N_q3", len: 21.3, lazy: true, paint: [.02,.11,.41] },
  rs6: { file: "N_rs6", len: 23.6, lazy: true, paint: [.04,.13,.19] },
  modely: { file: "N_modely", len: 22.5, lazy: true, paint: [.58,.01,.01] },
  xpeng: { file: "N_xpeng", len: 22.0, lazy: true },
  volvo850: { file: "N_volvo850", len: 22.2, lazy: true, paint: [.01,.05,.03] },
  troc: { file: "N_troc", len: 20.0, lazy: true, paint: [.9,.91,.94] },
  clio: { file: "N_clio", len: 19.1, lazy: true, paint: [.81,.14,.01] },
  mini: { file: "N_mini", len: 18.1, lazy: true, paint: [.68,.01,.01] },
  pandina: { file: "N_pandina", len: 17.5, lazy: true, paint: [.99,.52,.01] },
  yaris: { file: "N_yaris", len: 18.6, lazy: true, paint: [.9,.91,.94] },
  i10: { file: "N_i10", len: 17.4, lazy: true, paint: [.26,.27,.3] },
  p911: { file: "N_p911", len: 21.2, lazy: true, paint: [.76,.06,.01] },
  cayenne: { file: "N_cayenne", len: 23.3, lazy: true, paint: [.12,.16,.19] },
  superb: { file: "N_superb", len: 23.0, lazy: true, paint: [.18,.51,.02] },
  e9: { file: "N_e9", len: 21.9, lazy: true, paint: [1,0,0] },
  integra: { file: "N_integra", len: 20.6, lazy: true, paint: [.913,.509,.045] },
  m5: { file: "N_m5", len: 23.5, lazy: true, paint: [.337,0,0] },
  q3b: { file: "N_q3b", len: 21.1, lazy: true, paint: [0,.017,.141] },
  x5b: { file: "N_x5b", len: 23.3, lazy: true, paint: [.852,.852,.852] },
  courier: { file: "N_courier", len: 20.5, lazy: true, paint: [1,1,1] },
  yu7: { file: "N_yu7", len: 23.6, lazy: true, paint: [0,.275,.05] },
  abarth: { file: "N_abarth", len: 17.3, lazy: true, paint: [.445,.005,.033] },
  smart: { file: "N_smart", len: 12.7, lazy: true, paint: [.86,.86,.85] },
  // Le auto del 27 dicembre; la corriera e l'ambulanza Vito hanno il loro mestiere.
  giulia: { file: "N_giulia", len: 21.9, lazy: true, paint: [.40,.008,.012] },
  giulietta: { file: "N_giulietta", len: 20.5, lazy: true, paint: [.36,.37,.39] },
  sandero: { file: "N_sandero", len: 19.3, lazy: true, paint: [.02,.24,.36] },
  discovery: { file: "N_discovery", len: 23.5, lazy: true, paint: [.8,.8,.81] },
  omoda9: { file: "N_omoda9", len: 22.6, lazy: true, paint: [.62,.59,.52] },
  rrs: { file: "N_rrs", len: 23.0, lazy: true, paint: [.04,.085,.20] },
  g900: { file: "N_g900", len: 23.0, lazy: true, paint: [.1,.105,.08] },
  w190: { file: "N_w190", len: 20.9, lazy: true },
  sprinter: { file: "N_sprinter", len: 32.8, lazy: true, paint: [.64,.64,.64] },
  vclass: { file: "N_vclass", len: 24.3, lazy: true },
  gle63: { file: "N_gle63", len: 23.3, lazy: true, paint: [.10,.005,.005] },
  vitoamb: { file: "N_vitoamb", len: 26.4, lazy: true },
  ena: { file: "N_ena", len: 45, lazy: true },
  // Queste quattro stanno solo da Mario, con i loro colori.
  uno: { file: "N_uno", len: 17.2, lazy: true }, xtrail: { file: "N_xtrail", len: 22.1, lazy: true },
  p205: { file: "N_p205", len: 17.5, lazy: true }, p911cab: { file: "N_p911cab", len: 21.4, lazy: true },
  // Forze dell'ordine: la carrozzeria ha la sua immagine (liveries), il resto e' come le altre auto.
  ps_giulia: { file: "N_ps_giulia", len: 21.9, lazy: true }, ps_giulietta: { file: "N_ps_giulietta", len: 20.5, lazy: true },
  cc_giulia: { file: "N_cc_giulia", len: 21.9, lazy: true }, cc_giulietta: { file: "N_cc_giulietta", len: 20.5, lazy: true },
  gdf_defender: { file: "N_gdf_defender", len: 18.7, lazy: true },
  stilo: { file: "N_stilo", len: 21.4, lazy: true, paint: [.87,.89,.9] },
};
const MODELS = { truck: ["truck", "truck2", "truck3"], sports: ["rs6", "modely", "p911", "m5", "integra", "e9"], sedan: ["sedan", "giulia", "sedan", "sandero", "giulietta", "w190", "sedan"], van: ["van", "sprinter", "vclass"], bus: ["bus", "ena"], ambulance: ["vitoamb"], suv: ["q3", "troc", "discovery", "cayenne", "omoda9", "glb", "yu7", "rrs", "x5b", "gle63", "q3b", "g900"], hatch: ["yaris", "clio", "stilo", "mini", "superb", "abarth", "courier"], pickup: ["wrangler", "x5"] };
export const CITY_CARS = ["yaris", "pandina", "clio", "i10", "stilo", "troc", "volvo850", "mini", "q3", "superb", "p911", "cayenne",
  "e9", "integra", "m5", "q3b", "x5b", "courier", "yu7", "abarth",
  "sandero", "giulia", "giulietta", "smart", "omoda9", "discovery", "rrs", "g900", "w190", "gle63", "vclass", "sprinter", "ena", "vitoamb"];
// Pattuglie: lampeggianti [avanti, alto, di lato, lungo, spesso, largo] nelle misure di gioco.
const GIULIA = [-1.84, 6.77, 1.18, 1.15, .42, 2.3], GIULIETTA = [-1.35, 6.89, 1.18, 1.2, .44, 2.3];
export const PATROLS = { ps_giulia: GIULIA, ps_giulietta: GIULIETTA, cc_giulia: GIULIA, cc_giulietta: GIULIETTA, gdf_defender: [-.5, 9.25, 2.4, .8, .8, .8], police: [-.73, 7.35, 1.77, 1.35, .6, 2.2] };
// Lampeggianti dei mezzi di soccorso, nelle stesse misure.
export const SERVICE = { ...PATROLS, fire: [12.1, 12.65, 2.85, 2, .85, 2.8], ambulance: [.46, 11.9, 2.1, 1.3, .6, 2.5] };
export const CHASERS = ["ps_giulia", "cc_giulia", "ps_giulietta", "cc_giulietta"];
const liveries = new Map();
function livery(kind) {
  const l = liveries.get(kind); if (!l) return null;
  return shadowed(new THREE.Mesh(l.geo, l.material));
}
export const modelOf = (kind, color) => { const l = MODELS[kind]; return l ? l[(parseInt(String(color).slice(1), 16) || 0) % 41 % l.length] : kind; };
const extras = new Map(), extraPaint = new Map();
const lights = new Map(), PARKED_OWN = new Set(PARKED_MODELS.filter(n => n.includes("#")).map(n => n.split("#")[0]));
async function loadExtra(kind, base) {
  const { file } = EXTRA[kind];
  // Il telefono usa solo la versione leggera; sul computer serve per le auto in sosta non vicine.
  extras.set(kind, await readExtra(kind, base + file + (MOBILE ? "_l" : "") + ".glb"));
  if (!MOBILE && PARKED_OWN.has(kind)) lights.set(kind, await readExtra(kind, base + file + "_l.glb"));
}
async function readExtra(kind, url) {
  const def = EXTRA[kind], gltf = await loader.loadAsync(url);
  gltf.scene.updateMatrixWorld(true);
  const geos = [], tally = new Map(); let skin = null;
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.map) { skin = { geo: o.geometry.clone().applyMatrix4(o.matrixWorld), map: o.material.map }; return; }
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = g.getAttribute("position").count, c = o.material.color, near = Array.isArray(def.paint) && Math.hypot(...["r", "g", "b"].map((k, i) => Math.sqrt(c[k]) - Math.sqrt(def.paint[i]))) < 0.1, body = near && !/light/.test(o.material.name || "") || /^paint/.test(o.material.name || "");
    const col = new Float32Array(n * 3), flag = new Float32Array(n);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; flag[i] = body ? 1 : 0; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("body", new THREE.BufferAttribute(flag, 1));
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "color", "body"].includes(k)) g.deleteAttribute(k);
    {
      const id=({windows:1,tires:2,wheels:3,headlights:4,"rear lights":5})[o.material.name] ??
        (/flashers/.test(o.material.name)?7:/amber/.test(o.material.name)?6:0);
      g.setAttribute("partId",new THREE.BufferAttribute(new Float32Array(n).fill(id),1));
    }
    geos.push(g.index ? g.toNonIndexed() : g);
  });
  const geo = mergeGeometries(geos);
  geo.computeBoundingBox();
  const box = geo.boundingBox; if (skin) { skin.geo.computeBoundingBox(); box.union(skin.geo.boundingBox); }
  const k = def.len / (box.max.z - box.min.z), mid = [-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2];
  geo.translate(...mid).scale(k, k, k);
  if (skin && !liveries.has(kind)) {
    skin.geo.translate(...mid).scale(k, k, k); skin.map.anisotropy = MOBILE ? 2 : 8;
    liveries.set(kind, { geo: skin.geo, material: new THREE.MeshStandardMaterial({ map: skin.map, metalness: .22, roughness: .3, side: THREE.DoubleSide }) });
  }
  return geo;
}
function extraGeometry(kind, color, low = false) {
  const geo = low && lights.get(kind) || extras.get(kind);
  if (!geo || !color || !EXTRA[kind].paint || color.toLowerCase() === "#ffffff" && EXTRA[kind].lazy) return geo; // bianco pieno: i colori del modello
  const key = kind + color + low;
  if (!extraPaint.has(key)) {
    // Le varianti di colore condividono forma e normali: cambia solo il colore.
    const g = new THREE.BufferGeometry(); for (const k of Object.keys(geo.attributes)) g.setAttribute(k, k === "color" ? geo.attributes[k].clone() : geo.attributes[k]); g.boundingBox = geo.boundingBox; g.boundingSphere = geo.boundingSphere;
    const c = g.getAttribute("color"), f = g.getAttribute("body"), t = new THREE.Color(color);
    if (EXTRA[kind].lazy) { for (let i = 0; i < c.count; i++) if (f.getX(i) > 0.5) c.setXYZ(i, t.r, t.g, t.b); extraPaint.set(key, g); return g; }
    for (let i = 0; i < c.count; i++) if (f.getX(i) > 0.5) { const hi = Math.max(c.getX(i), c.getY(i), c.getZ(i), 0.35); c.setXYZ(i, t.r * hi * 1.15, t.g * hi * 1.15, t.b * hi * 1.15); }
    extraPaint.set(key, g);
  }
  return extraPaint.get(key);
}
// Modelli caricati solo quando servono.
export const isLazy = name => !!EXTRA[name.split("#")[0]]?.lazy;
export const parkedLoaded = name => !isLazy(name) || extras.has(name.split("#")[0]);
const asking = new Map();
export const loadLazy = kind => { if (!asking.has(kind)) asking.set(kind, loadVehicle(kind, true)); return asking.get(kind); };
async function loadVehicle(name,extra=false){
  const base=new URL(extra?"../assets/models/mezzi/":"../assets/models/reali/",import.meta.url).href;
  try{
    await (extra?loadExtra(name,base):load(name,base));
    for(const job of pending.get(name)||[])put(job);
  }catch(error){
    console.warn("Veicolo non caricato:",name,error);
  }finally{
    pending.delete(name);settled.add(name);
  }
}
export const heroReady=loadVehicle(HERO);
export const carsReady=Promise.all([heroReady,
  ...[...new Set(Object.values(KINDS).flat())].filter(n=>n!==HERO).map(n=>loadVehicle(n)),
  ...Object.keys(EXTRA).filter(n=>!EXTRA[n].lazy).map(n=>loadVehicle(n,true))
]);

// Taxi a scelta (js/scelte.js): scocca T_* e ruota TR_* staccate, così le ruote girano. Misure in metri, k = unità di gioco per metro.
const TAXI_SPEC = {
  xtrail: { k: 4.722, r: 0.372, av: 1.393, di: -1.322, la: 0.766, roof: 1.643, paint: [.9,.91,.92] },
  modely: { k: 4.737, r: 0.38, av: 1.466, di: -1.417, la: 0.81, roof: 1.621, paint: [.58,.01,.01] },
  stilo: { k: 4.735, r: 0.317, av: 1.365, di: -1.235, la: 0.762, roof: 1.486, paint: [.87,.89,.9] },
  pandina: { k: 4.730, r: 0.296, av: 1.081, di: -1.218, la: 0.71, roof: 1.558, paint: [.99,.52,.01] }
};
const taxiParts = new Map();
function loadTaxiParts(kind) {
  if (!taxiParts.has(kind)) {
    const def = TAXI_SPEC[kind], read = async (name, paint) => {
      const gltf = await loader.loadAsync(new URL("../assets/models/mezzi/" + name + "_" + kind + (MOBILE ? "_l" : "") + ".glb", import.meta.url).href), geos = [];
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(o => {
        if (!o.isMesh) return;
        const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = g.getAttribute("position").count, c = o.material.color, name = o.material.name || "";
        const mine = paint && !/light/.test(name) && Math.hypot(...["r", "g", "b"].map((k, i) => Math.sqrt(c[k]) - Math.sqrt(def.paint[i]))) < .1;
        const col = new Float32Array(n * 3), part = new Float32Array(n).fill(mine ? 1 : /^windows/.test(name) ? 2 : /^rear/.test(name) ? 3 : /^head/.test(name) ? 4 : 0);
        for (let i = 0; i < n; i++) c.toArray(col, i * 3);
        for (const k of Object.keys(g.attributes)) if (!["position", "normal"].includes(k)) g.deleteAttribute(k);
        g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("part", new THREE.BufferAttribute(part, 1));
        geos.push(g.index ? g.toNonIndexed() : g);
      });
      return mergeGeometries(geos).scale(def.k, def.k, def.k);
    };
    taxiParts.set(kind, Promise.all([read("T", true), read("TR", false)]).catch(error => { taxiParts.delete(kind); throw error; }));
  }
  return taxiParts.get(kind);
}
// tint: colore della livrea (con i danni), brake: materiale degli stop del taxi. Il muso è verso +x.
export async function buildTaxiModel(kind, { tint, brake, signTex, fixed = false }) {
  const def = TAXI_SPEC[kind], [bodyGeo, wheelGeo] = await loadTaxiParts(kind), k = def.k, group = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .22, roughness: .3, side: THREE.DoubleSide });
  paint.onBeforeCompile = shader => {
    shader.uniforms.uTaxi = { value: tint }; shader.uniforms.uNight = lightLevel; shader.uniforms.uStop = { get value() { return brake ? brake.emissiveIntensity : 0; } };
    shader.vertexShader = "attribute float part; varying float vPart;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvPart=part;");
    shader.fragmentShader = "uniform vec3 uTaxi; uniform float uNight; uniform float uStop; varying float vPart;\n" + shader.fragmentShader.replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
      if(vPart>.5&&vPart<1.5)diffuseColor.rgb=uTaxi*.94;
      else if(vPart<2.5&&vPart>1.5){roughnessFactor=.08;metalnessFactor=.35;}
      else if(vPart>2.5&&vPart<3.5)totalEmissiveRadiance+=vec3(1.,.02,.008)*(.1+uNight*.5+max(0.,uStop-.3)*.9);
      else if(vPart>3.5)totalEmissiveRadiance+=vec3(1.,.95,.85)*(.08+uNight*1.6);`);
  };
  paint.customProgramCacheKey = () => "taxi-a-scelta";
  // fixed: colore scritto nei vertici, per l'officina (che può usare WebGPU, dove lo shader qui sopra non vale).
  const shape = fixed ? bodyGeo.clone() : bodyGeo, flat = fixed && new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .22, roughness: .3, side: THREE.DoubleSide });
  const repaint = color => { const c = shape.getAttribute("color"), p = shape.getAttribute("part"); for (let i = 0; i < c.count; i++) if (p.getX(i) === 1) c.setXYZ(i, color.r, color.g, color.b); c.needsUpdate = true; };
  if (fixed) repaint(tint);
  const body = shadowed(new THREE.Mesh(shape, flat || paint)); body.rotation.y = Math.PI / 2; group.add(body);
  const rubber = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .35, roughness: .5, side: THREE.DoubleSide }), wheels = [];
  for (const front of [true, false]) for (const side of [-1, 1]) {
    const pivot = new THREE.Group(), wheel = new THREE.Group(), mesh = shadowed(new THREE.Mesh(wheelGeo, rubber));
    pivot.position.set((front ? def.av : def.di) * k, def.r * k, side * def.la * k); mesh.rotation.y = -side * Math.PI / 2;
    wheel.add(mesh); pivot.add(wheel); group.add(pivot); wheels.push({ pivot, wheel, front });
  }
  // Insegna sul tetto, leggibile da davanti e da dietro.
  const sign = new THREE.Group(), y = def.roof * k; sign.position.set(-.12 * k, y, 0); group.add(sign);
  const base = new THREE.Mesh(new THREE.BoxGeometry(.75, .2, 2.4), new THREE.MeshStandardMaterial({ color: "#121316", roughness: .5 })); base.position.y = .08;
  const lamp = shadowed(new THREE.Mesh(new THREE.BoxGeometry(.62, .92, 2.95), new THREE.MeshStandardMaterial({ color: "#ffc21c", emissive: "#ff9a00", emissiveIntensity: .35, roughness: .4 }))); lamp.position.y = .62;
  sign.add(base, lamp);
  for (const s of [-1, 1]) { const word = new THREE.Mesh(new THREE.PlaneGeometry(2.7, .84), new THREE.MeshBasicMaterial({ map: signTex || taxiWord() })); word.position.set(s * .32, .62, 0); word.rotation.y = s * Math.PI / 2; sign.add(word); }
  return { group, wheels, radius: def.r * k, repaint };
}
let wordTex = null;
function taxiWord() {
  if (wordTex) return wordTex;
  const c = document.createElement("canvas"); c.width = 384; c.height = 120; const x = c.getContext("2d");
  x.fillStyle = "#ffc21c"; x.fillRect(0, 0, 384, 120); x.fillStyle = "#16130c"; x.font = "bold 104px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("TAXI", 192, 66);
  wordTex = new THREE.CanvasTexture(c); wordTex.colorSpace = THREE.SRGBColorSpace; wordTex.anisotropy = MOBILE ? 2 : 8; return wordTex;
}

// Il taxi del giocatore: berlina ridipinta, con insegna, scritte e stop.
export function dressHeroTaxi({ group, brakeMat, amberMat, trim, signTex, doorTex }) {
  const car = cars.get(HERO);
  if (!car) return null;
  const paint = paintable(car.material, car.geometry, car.length); paint.material.lampMask = lampMask(HERO);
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
  const doors = new Set();
  const add = (geometry, material, x, y, z) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); holder.add(m); return m; };
  add(new THREE.BoxGeometry(2.4, 0.35, 1.7), trim, -1.5, roof + 0.1, 0);
  add(new THREE.BoxGeometry(2.1, 1.1, 1.4), amberMat, -1.5, roof + 0.8, 0);
  for (const s of [-1, 1]) {
    const word = add(new THREE.PlaneGeometry(2.0, 0.75), new THREE.MeshBasicMaterial({ map: signTex }), -1.5, roof + 0.8, s * 0.71);
    const side = hit([-1.5, roof * 0.46, s * 30], [0, 0, -s]);
    const door = add(new THREE.PlaneGeometry(4.0, 1.25), new THREE.MeshBasicMaterial({ map: doorTex, transparent: true }), -1.5, roof * 0.46, side.z + s * 0.08);
    doors.add(door);
    if (s < 0) word.rotation.y = door.rotation.y = Math.PI;
  }
  const originals = holder.children.filter(o => o !== body && !doors.has(o));
  makeDetails = () => detailTaxi(holder, body, originals);
  setCarQuality(ultra);
  return { holder, tint: paint.tint };
}
