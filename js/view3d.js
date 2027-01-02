// La città in 3D: unica vista del gioco (la simulazione sta in js/game.js).
import { createWorks } from "./cantieri3d.js?v=1";
import * as THREE from "./vendor/three/three.module.js";
import { EffectComposer } from "./vendor/three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "./vendor/three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "./vendor/three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/three/addons/postprocessing/OutputPass.js";
import { GTAOPass } from "./vendor/three/addons/postprocessing/GTAOPass.js";
import { createBakedLight } from "./lucicalcolate.js?v=3";
import { createBuildings } from "./edifici3d.js?v=17";
import { createSurfaces } from "./surfaces3d.js?v=14";
import { cloudVolume,cascades,solar,probes } from "./atmosfera.js?v=4";
import { createLiberta, createLandmarks } from "./landmarks3d.js?v=13";
import { createWater } from "./acqua3d.js?v=2";
import { createFacades } from "./facciate3d.js?v=3";
import { createCrash } from "./urti3d.js?v=6";
import { createSuburbs, SMALL } from "./periferia3d.js?v=7";
import { createLoggiato } from "./loggiato3d.js?v=1";
import { createCyclists } from "./ciclisti3d.js?v=2";
import { vomito } from "./vomito3d.js?v=1";
import { freePlay } from "./libera.js?v=60";
import { buildRoundTaxi } from "./taxi3d.js?v=3";
import { initRail } from "./rail3d.js?v=10";
import { initLevels } from "./levels3d.js?v=12";
import { initSerata } from "./serata3d.js?v=6";
import { initBars } from "./bars3d.js?v=117";
import { createStreetLife } from "./vitaUltra.js?v=47";
import { createDirector } from "./regiaUltra.js?v=12";
import { createFittings } from "./infissi3d.js?v=5";
import { pieceMat as arredoMat } from "./pezzi3d.js?v=3";
import { ARREDO, ALBERI, FOGLIE } from "./verde3d.js?v=4";
import { createLOD } from "./lod3d.js?v=2";
import { createExtreme } from "./extreme.js?v=52";
import {drawRoom} from "./interni.js?v=39";
import {drawOutdoor,outdoorFailed} from "./esterni.js?v=4";
import { initShops } from "./shops3d.js?v=3";
import { initFx } from "./fx3d.js?v=7";
import { createExtras } from "./extras3d.js?v=2";
import { initPlaces } from "./places3d.js?v=8";
import { initShopfronts } from "./shopfronts3d.js?v=30";
import { initPedZones } from "./pedzones3d.js?v=9";
import { takeOver, freeze } from "./risparmio3d.js?v=1";
import { skateClear } from "./skate3d.js?v=2";
import { initStations } from "./stations3d.js?v=3";
import { dressPerson, updateModels, modelsReady, PERSON_K, REAL, setPeopleQuality } from "./models3d.js?v=62";
import { createCityDetails } from "./cittaUltra.js?v=11";
import { dressCar, dressHeroTaxi, buildTaxiModel, parkedGeometry, parkedDetail, PARKED_MODELS, carMaterial, carPaints, carsReady, heroReady, setCarQuality, updateCarLights, renderFleet, PARKED_COMMON, isLazy, parkedLoaded, loadLazy, CITY_CARS, PATROLS, CHASERS } from "./cars3d.js?v=36";
import { inPiazzetta, saltaArredo, varcoPiazzetta, piazzeVicine } from "./piazzetta3d.js?v=10";
import { createLuoghi, REPLACED, MARIO_CARS } from "./luoghi3d.js?v=11";
import { createWetGround } from "./bagnato3d.js?v=1";
import { AirPass } from "./aria3d.js?v=1";
import { createCarProbe } from "./riflessitaxi3d.js?v=1";

const T = window.TaxiGame, M = window.GameMap, G = T._debug.G;
// Il dispositivo determina il budget di rendering, non i profili selezionabili.
const QUALITY_SETTINGS = {
  ultra:  { pixelRatio: Math.min(devicePixelRatio, 2), shadow: 4096, shadowRange: 440, samples: 0, maxPixels: 7.2e6, post: true, bloom: 0.88, grain: 0.019,
            rain: 4200, splash: 380, reflScale: 0.5, reflEvery: 2, ripples: 1 },
  high:   { pixelRatio: Math.min(devicePixelRatio, 1.75), shadow: 2048, shadowRange: 470, samples: 2, maxPixels: 4.2e6, post: true, bloom: 1.0, grain: 0.055,
            rain: 4200, splash: 380, reflScale: 0.5, reflEvery: 2, ripples: 1 },
  medium: { pixelRatio: Math.min(devicePixelRatio, 1.25), shadow: 1024, shadowRange: 560, samples: 2, maxPixels: 2.6e6, post: true, bloom: 0.8, grain: 0.04,
            rain: 2300, splash: 180, reflScale: 0.34, reflEvery: 4, ripples: 1 },
  low:    { pixelRatio: 1, shadow: 1024, shadowRange: 620, samples: 0, maxPixels: 2.2e6, post: false, bloom: 0, grain: 0,
            rain: 900, splash: 0, reflScale: 0, reflEvery: 0, ripples: 0 },
};
// Sul telefono: profilo leggero e raggio visivo ridotto.
const MOBILE = !!window.TAXI_TOUCH;
if (MOBILE) Object.assign(QUALITY_SETTINGS.low, { pixelRatio: Math.min(devicePixelRatio, 2), maxPixels: 1.0e6, shadowRange: 430 });
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
const ultraAvailable = renderer.capabilities.maxTextureSize >= 4096 &&
  renderer.extensions.has("EXT_color_buffer_float");
QUALITY_SETTINGS.extreme={...QUALITY_SETTINGS.ultra,shadowRange:370,grain:.012,bloom:.93,maxPixels:3.7e6};
if(MOBILE)for(const name of ["ultra","extreme"]){
  Object.assign(QUALITY_SETTINGS[name],{shadow:2048,maxPixels:2.4e6});
}
const levels3d=["low","medium","high","ultra","extreme"];
const heavy=name=>name==="ultra"||name==="extreme";
const maxLevel=ultraAvailable?4:2;
let autoLimit=maxLevel;
let gpuName = "";
try {
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  if (info) gpuName = gl.getParameter(info.UNMASKED_RENDERER_WEBGL) || "";
} catch (e) { /* nessuna informazione: resta il profilo automatico */ }
const qualityParam = (new URLSearchParams(location.search).get("q") || "").toLowerCase();
const bigScreen = Math.max(innerWidth, innerHeight) > 2300;
const autoQuality = MOBILE || /swiftshader|llvmpipe|software|basic render/i.test(gpuName)
  ? "low" : (devicePixelRatio > 1.9 || bigScreen ? "medium" : "high");
const unsupported=heavy(qualityParam)&&!ultraAvailable;
const manualStart=Object.hasOwn(QUALITY_SETTINGS,qualityParam)&&!unsupported;
let profile = manualStart ? qualityParam : autoQuality;
let extreme=profile==="extreme",quality=extreme?"ultra":profile;
let infissi=null;
let detailsX;
const clouds=cloudVolume();
let irradiance,adaptation=1,baseExposure=1;
let hour=null,cycle=false;
// Tutti i profili 3D condividono la simulazione e i comandi.
const isNight=()=>hour!==null ? hour<6||hour>=18 : !!G.nightTint;
// Con ?q=... il profilo è manuale; senza parametro resta adattivo in base agli FPS.
let qualityMode = manualStart ? "manual" : "auto";
const Q = { ...QUALITY_SETTINGS[profile] };
const initialScale=()=>extreme&&innerWidth*innerHeight*devicePixelRatio**2>4e6 ? .82 : 1;
let ultraScale = initialScale();
// Il costo grafico cresce con i pixel disegnati: su schermi grandi o Retina si limita il totale.
function fitPixelRatio() {
  Q.pixelRatio = Math.min(QUALITY_SETTINGS[quality].pixelRatio, Math.sqrt(Q.maxPixels / Math.max(1, innerWidth * innerHeight)));
  if (quality === "ultra") Q.pixelRatio *= ultraScale;
}
fitPixelRatio();
renderer.info.autoReset = false;
const outputRatio=()=>extreme?Q.pixelRatio/ultraScale:Q.pixelRatio;
renderer.setPixelRatio(outputRatio());
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.domElement.id = "world3d";
Object.assign(renderer.domElement.style, {
  position: "absolute", inset: "0", width: "100%", height: "100%", zIndex: "1",
});
document.getElementById("app").prepend(renderer.domElement);
// Fallback: se il contesto WebGL si perde, avvisa senza lasciare uno schermo nero muto.
renderer.domElement.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  toast3d("Grafica interrotta. Attendo il ripristino della GPU.", "bad");
});
renderer.domElement.addEventListener("webglcontextrestored",()=>fallbackAuto(0,"Grafica ripristinata"));
const scene = new THREE.Scene();
scene.background = new THREE.Color("#b9d0e2");
scene.fog = new THREE.FogExp2("#c9d9e4", 0.0009);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.6, 1800);
let chase = true, cameraYaw = 0, cameraReady = false;
const cameraGoal = new THREE.Vector3(), cameraFocus = new THREE.Vector3();
let cameraLift = 0;
const cameraRay = new THREE.Raycaster(), occluders = [];
const camOrigin = new THREE.Vector3(), camDir = new THREE.Vector3();
let camArm = null, camArmLimit = Infinity, camArmTimer = 0, smokeAcc = 0;
// Abitacolo e cinema usano una regia alleggerita su touch.
const CAMERA_NAMES = ["INSEGUIMENTO", "RAVVICINATA", "PANORAMICA","ABITACOLO","CINEMA"];
let cameraMode = 0;
function setCamera(mode, remember) {
  cameraMode = mode; chase = mode !== 2; cameraReady = false;
  document.documentElement.classList.toggle("cam-near", mode === 1);
  if (remember) try { localStorage.setItem("taxiUdineCamera", mode); } catch {}
}
const savedView=Number(localStorage.getItem("taxiUdineCamera"));
setCamera(Number.isInteger(savedView)&&savedView>=0&&savedView<CAMERA_NAMES.length?savedView:0);
function toggleCamera() { if (window.taxi3d?.bars?.use?.view()) return; setCamera((cameraMode + 1) % CAMERA_NAMES.length, true); }
addEventListener("keydown", e => {
  if (e.code === "KeyC" && !e.repeat && !/INPUT|TEXTAREA/.test(e.target.tagName)) toggleCamera();
});
const hemi = new THREE.HemisphereLight("#eef5ff", "#a68a62", 1.35);
scene.add(hemi);
const sun = new THREE.DirectionalLight("#fff1d6", 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(Q.shadow, Q.shadow);
Object.assign(sun.shadow.camera, { left: -Q.shadowRange, right: Q.shadowRange, top: Q.shadowRange, bottom: -Q.shadowRange, near: 1, far: 1600 });
function tuneShadows() {
  const ultra = quality === "ultra";
  // Sul telefono in Bassa le ombre proiettate costano più di un terzo del disegno: si tolgono.
  sun.castShadow = !(MOBILE && quality === "low");
  sun.shadow.bias = ultra ? -0.00013 : -0.0004;
  sun.shadow.normalBias = ultra ? 0.24 : 0.6;
  sun.shadow.radius = ultra ? 2.6 : 1;
}
tuneShadows();
scene.add(sun, sun.target);
const cascade=cascades(scene,sun);
if(extreme)clouds.load();
// Riempimento freddo senza ombre: stacca le facciate in ombra e rende meno "piatta" la città.
const fill = new THREE.DirectionalLight("#9db8d8", 0.32);
scene.add(fill, fill.target);
// ---- Rilievo del terreno (colle del Castello) ----
// Ogni vertice viene sollevato nello shader con la stessa funzione usata dalla fisica,
// così strade, edifici, auto e persone seguono il colle senza toccare il resto del codice.
const Terrain = window.Terrain;
const wetGround=createWetGround({mobile:MOBILE});
const baked=createBakedLight({T:THREE,terrain:Terrain,mobile:MOBILE,renderer,changed:()=>updateGroundProps()});
{
  const decl = Terrain.glsl() + "\nfloat tDh = 0.0;\n";
  const WORLDPOS = "#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\n worldPosition.y += tDh;\n#endif";
  // Luce dell'esplosione (js/razzi3d.js): un termine unico in tutti i materiali illuminati.
  // Aggiungere una PointLight a gioco avviato obbligherebbe a ricompilare tutti gli shader.
  const blastLight = scene.userData.blastLight = { value: new THREE.Vector4(0, 0, 0, 0) };
  const patchBlast = (material, shader) => {
    const f = shader.fragmentShader, end = "#include <lights_fragment_end>";
    if (MOBILE || !material.isMeshStandardMaterial || !f.includes(end) || f.includes("uBlastLight")) return;
    shader.uniforms.uBlastLight = blastLight;
    shader.fragmentShader = "uniform vec4 uBlastLight;\n" + f.replace(end, end + `
if (uBlastLight.w > 0.0) {
  vec3 bl = uBlastLight.xyz + vViewPosition; float bd = dot(bl, bl);
  float bk = uBlastLight.w * (0.25 + 0.75 * max(dot(normal, bl) / sqrt(bd + 0.01), 0.0)) / (1.0 + bd / 1100.0) * (1.0 - smoothstep(12000.0, 32000.0, bd));
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.5, 0.19) * bk;
}`);
  };
  const patchTerrain = (material, shader) => {
    patchBlast(material, shader);
    if (material.userData.noHill) return; // modelli già alle quote vere (viadotto di D'Annunzio)
    baked.patch(material, shader);
    const wetHere = wetGround.patch(material, shader);
    const v = shader.vertexShader;
    if (material.isPointsMaterial || material.isLineBasicMaterial || material.isSpriteMaterial || !v.includes("#include <project_vertex>") || v.includes("hillH(")) return;
    const tilt = v.includes("#include <normal_vertex>") ? `
#ifndef FLAT_SHADED
  { vec2 q = tp.xz; vec2 g = vec2(hillH(q + vec2(4.0, 0.0)) - hillH(q - vec2(4.0, 0.0)), hillH(q + vec2(0.0, 4.0)) - hillH(q - vec2(0.0, 4.0))) / 8.0;
    vec3 wn = transpose(mat3(viewMatrix)) * vNormal; wn += vec3(-wn.y * g.x, 0.0, -wn.y * g.y); vNormal = normalize(mat3(viewMatrix) * wn); }
#endif` : "";
    let out = v.replace("#include <project_vertex>", `#include <project_vertex>
{ vec4 tp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  tp = instanceMatrix * tp;
#endif
  tp = modelMatrix * tp;
  tDh = hillH(tp.xz);${wetHere ? "\n  vGwHill = tDh;" : ""}
  mvPosition.xyz += mat3(viewMatrix) * vec3(0.0, tDh, 0.0);
  gl_Position = projectionMatrix * mvPosition;${tilt}
}`);
    if (out.includes("#include <worldpos_vertex>")) out = out.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n" + WORLDPOS);
    shader.vertexShader = (wetHere ? "varying float vGwHill;\n" : "") + decl + out;
  };
  const defaultCompile = function (shader) { patchTerrain(this, shader); };
  Object.defineProperty(THREE.Material.prototype, "onBeforeCompile", {
    configurable: true,
    get() { return this._terrainCompile || defaultCompile; },
    set(fn) {
      const wrapped = function (shader, renderer) { fn.call(this, shader, renderer); patchTerrain(this, shader); };
      wrapped.toString = () => fn.toString() + "/*rilievo*/";
      this._terrainCompile = wrapped;
    },
  });
  // Un oggetto sollevato dal colle non va scartato dal controllo di visibilità.
  const proto = THREE.Frustum.prototype, testSphere = proto.intersectsSphere, lifted = new THREE.Sphere();
  proto.intersectsSphere = function (s) {
    const h = Terrain.maxNear(s.center.x, s.center.z, s.radius);
    if (h <= 0) return testSphere.call(this, s);
    lifted.center.set(s.center.x, s.center.y + h / 2, s.center.z); lifted.radius = s.radius + h / 2;
    return testSphere.call(this, lifted);
  };
}
// ---- Oggetti rigidi sul colle ----
// Lo shader alza ogni vertice della quota del terreno sotto di lui: va bene per strade e prati, ma "stira"
// auto, persone e case. Qui si precompensa la matrice, così l'oggetto resta rigido:
// "suolo" si inclina con la pendenza (auto), "asse" solo lungo la marcia (bici), "dritto" resta verticale (persone).
const _rn=new THREE.Vector3(),_rq=new THREE.Quaternion(),_rc=new THREE.Vector3(),_rup=new THREE.Vector3(0,1,0);
const hillNear=(x,z)=>Terrain.overlaps(x-14,z-14,x+14,z+14);
function rigidMatrix(m,mode){
  const e=m.elements,x=e[12],z=e[14];
  if(!hillNear(x,z))return m;
  const d=6,gx=(Terrain.heightAt(x+d,z)-Terrain.heightAt(x-d,z))/(2*d),gz=(Terrain.heightAt(x,z+d)-Terrain.heightAt(x,z-d))/(2*d);
  if(Math.abs(gx)+Math.abs(gz)<.004)return m;
  if(mode==="dritto")_rq.identity();
  else{
    if(mode==="asse"){
      const l=Math.hypot(e[0],e[2])||1,fx=e[0]/l,fz=e[2]/l,s=gx*fx+gz*fz;
      _rn.set(-s*fx,1,-s*fz);
    }else _rn.set(-gx,1,-gz);
    _rq.setFromUnitVectors(_rup,_rn.normalize());
  }
  for(let c=0;c<12;c+=4){
    _rc.set(e[c],e[c+1],e[c+2]).applyQuaternion(_rq);
    e[c]=_rc.x;e[c+1]=_rc.y-gx*_rc.x-gz*_rc.z;e[c+2]=_rc.z;
  }
  return m;
}
function rigid(root,mode="suolo"){
  root.updateMatrix=function(){
    THREE.Object3D.prototype.updateMatrix.call(this);
    if(this.parent===scene)rigidMatrix(this.matrix,mode);
  };
  return root;
}
// Case sul pendio: solai, finestre e tetti orizzontali alla quota H, muri che scendono fino al terreno.
function levelInstance(m,H){
  const e=m.elements,x=e[12],z=e[14],h=Terrain.heightAt;
  let mean=0;
  for(const c of [0,8]){
    const a=h(x+e[c]/2,z+e[c+2]/2),b=h(x-e[c]/2,z-e[c+2]/2);
    e[c+1]-=a-b;mean+=(a+b)/4;
  }
  e[13]+=H-mean;
  return m;
}
const _lv=new THREE.Vector3(),_li=new THREE.Matrix4();
function levelMesh(mesh,H){
  mesh.updateMatrixWorld(true);_li.copy(mesh.matrixWorld).invert();
  const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    _lv.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
    _lv.y=_lv.y<=.05?-1:_lv.y+H-Terrain.heightAt(_lv.x,_lv.z);
    _lv.applyMatrix4(_li);p.setXYZ(i,_lv.x,_lv.y,_lv.z);
  }
  p.needsUpdate=true;
}
// Quota della casa: quella della strada più vicina, dentro i limiti del suo terreno. null = terreno piano.
function buildingLevel(b){
  if(!Terrain.overlaps(b.x0,b.y0,b.x1,b.y1))return null;
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<b.flat.length;i+=2){const h=Terrain.heightAt(b.flat[i],b.flat[i+1]);lo=Math.min(lo,h);hi=Math.max(hi,h);}
  if(hi-lo<1.2)return null;
  const r=M.nearestRoad(b.cx,b.cy);
  return r?Math.max(lo,Math.min(hi,Terrain.heightAt(r.x,r.y))):(lo+hi)/2;
}
// Divide i triangoli lunghi vicino al colle, perché seguano la curva del terreno.
// Sopra la trincea del sottopasso servono triangoli piccoli (le geometrie a terra hanno x e z nel mondo).
const COLLINETTA = (({ x, y, rOut: r }) => [x - r, y - r, x + r, y + r])(Terrain.HILLS[1]);
const finezza = (a, b, c) => {
  const tocca = (B) => Math.max(a[0], b[0], c[0]) >= B[0] && Math.min(a[0], b[0], c[0]) <= B[2] && Math.max(a[2], b[2], c[2]) >= B[1] && Math.min(a[2], b[2], c[2]) <= B[3];
  return tocca(COLLINETTA) ? 2.5 : [...Terrain.TRINCEE.map((t) => t.box), Terrain.RILEVATO.box].some(tocca) ? 4 : Infinity;
};
function tessellate(geo, maxEdge, near, pianta = (v) => v) { // pianta: il vertice come [x, quota, z] del mondo
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const names = ["position", "normal", "uv"].filter((n) => g.getAttribute(n));
  const vert = (i) => { const v = []; for (const n of names) { const a = g.getAttribute(n); for (let c = 0; c < a.itemSize; c++) v.push(a.array[i * a.itemSize + c]); } return v; };
  const mid = (a, b) => a.map((x, i) => (x + b[i]) / 2);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const out = [];
  const split = (a, b, c, d) => {
    const ab = dist(a, b), bc = dist(b, c), ca = dist(c, a), m = Math.max(ab, bc, ca);
    const fine = Math.min(maxEdge, finezza(pianta(a), pianta(b), pianta(c)));
    if (d > 14 || m <= fine || !near(a, b, c)) { out.push(a, b, c); return; }
    if (m === ab) { const n = mid(a, b); split(a, n, c, d + 1); split(n, b, c, d + 1); }
    else if (m === bc) { const n = mid(b, c); split(a, b, n, d + 1); split(a, n, c, d + 1); }
    else { const n = mid(c, a); split(a, b, n, d + 1); split(n, b, c, d + 1); }
  };
  for (let i = 0; i < g.getAttribute("position").count; i += 3) split(vert(i), vert(i + 1), vert(i + 2), 0);
  const result = new THREE.BufferGeometry();
  let at = 0;
  for (const n of names) {
    const size = g.getAttribute(n).itemSize, arr = new Float32Array(out.length * size);
    out.forEach((v, i) => { for (let c = 0; c < size; c++) arr[i * size + c] = v[at + c]; });
    at += size;
    result.setAttribute(n, new THREE.BufferAttribute(arr, size));
  }
  g.dispose();
  return result;
}
const nearHill = (a, b, c) => Terrain.overlaps(Math.min(a[0], b[0], c[0]), Math.min(a[2], b[2], c[2]), Math.max(a[0], b[0], c[0]), Math.max(a[2], b[2], c[2]));
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, envMapIntensity: 0.7, ...extra });
// Texture procedurali locali (nessun asset remoto): intonaco, coppi, terreno.
function proceduralTexture(size, draw, repX = 1, repY = 1) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repX, repY);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
// Rilievo (bump) senza asset: scala di grigi ripetibile come le texture colore.
function bumpTexture(size, draw, repX = 1, repY = 1) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repX, repY);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const plasterTex = proceduralTexture(64, (ctx, s) => {
  let seed = 7;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const v = 236 + ((seed >>> 24) % 19);
    ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, 1, 1);
  }
}, 0.032, 0.032);
const plasterBump = bumpTexture(64, (ctx, s) => {
  let seed = 21;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const v = 74 + ((seed >>> 24) % 116);
    ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, 1, 1);
  }
}, 0.032, 0.032);
const roofTex = proceduralTexture(64, (ctx, s) => {
  ctx.fillStyle = "#e6d8cc"; ctx.fillRect(0, 0, s, s);
  for (let row = 0; row < 8; row++) {
    const y = row * 8;
    for (let col = 0; col < 8; col++) {
      const x = col * 8 + (row % 2) * 4;
      const v = 218 + ((row * 13 + col * 29) % 30);
      ctx.fillStyle = `rgb(${v},${v - 8},${v - 14})`; ctx.fillRect(x, y, 7, 7);
    }
    ctx.fillStyle = "rgba(50,30,20,0.28)"; ctx.fillRect(0, y + 7, s, 1);
  }
}, 0.055, 0.055);
const roofBump = bumpTexture(64, (ctx, s) => {
  ctx.fillStyle = "#6a6a6a"; ctx.fillRect(0, 0, s, s);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const x = col * 8 + (row % 2) * 4;
    const v = 118 + ((row * 13 + col * 29) % 86);
    ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, row * 8, 7, 7);
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(x, row * 8 + 7, 7, 1);
  }
}, 0.055, 0.055);
const groundTex = proceduralTexture(128, (ctx, s) => {
  let seed = 99;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const v = 154 + ((seed >>> 24) % 34);
    ctx.fillStyle = `rgb(${v - 12},${v},${v - 28})`; ctx.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < 90; i++) {
    const x = (i * 53) % s, y = (i * 97) % s;
    ctx.fillStyle = i % 3 ? "rgba(72,96,54,0.22)" : "rgba(214,198,160,0.2)"; ctx.fillRect(x, y, 2, 2);
  }
}, M.W / 85, M.H / 85);
// Texture d'asfalto fine, locale e ripetibile, senza asset remoti.
const asphaltTexture = proceduralTexture(256, (ctx, s) => {
  let seed = 42;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 8) / 16777216; };
  for (let y = 0; y < s; y += 2) for (let x = 0; x < s; x += 2) {
    const c = 100 + ((rnd() * 34) | 0), t = rnd() < 0.04 ? 22 : 0;
    ctx.fillStyle = `rgb(${c + t},${c + t + 2},${c + t + 5})`; ctx.fillRect(x, y, 2, 2);
  }
  // macchie: toppe di asfalto più scuro/chiaro, olio, usura
  for (let i = 0; i < 9; i++) {
    const x = rnd() * s, y = rnd() * s, w = 20 + rnd() * 46, h = 12 + rnd() * 34, d = rnd() < 0.6;
    ctx.fillStyle = d ? "rgba(32,34,38,0.2)" : "rgba(160,162,166,0.12)"; ctx.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 4; i++) { const g = ctx.createRadialGradient(rnd() * s, rnd() * s, 1, rnd() * s, rnd() * s, 26); g.addColorStop(0, "rgba(18,18,22,0.28)"); g.addColorStop(1, "rgba(18,18,22,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, s, s); }
  // crepe sottili a spezzata
  ctx.strokeStyle = "rgba(24,26,30,0.55)"; ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    let x = rnd() * s, y = rnd() * s, a = rnd() * 6.28; ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 9; k++) { a += (rnd() - 0.5) * 1.3; x += Math.cos(a) * (5 + rnd() * 9); y += Math.sin(a) * (5 + rnd() * 9); ctx.lineTo(x, y); }
    ctx.stroke();
  }
});
const asphaltBump = bumpTexture(128, (ctx, s) => {
  let seed = 77;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const v = 92 + ((seed >>> 24) % 96);
    ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, 1, 1);
  }
});
// Strada bagnata (ispirata ai riflessi planari di Threejs-Punk): quando piove l'asfalto
// si scurisce, abbassa la rugosità, riflette la scena da una camera specchiata e increspa
// i riflessi con increspature procedurali in coordinate mondo.
const roadUniforms = {
  uExtreme:{value:+extreme},
  uReflTex: { value: null }, uReflMatrix: { value: new THREE.Matrix4() },
  uSnow:{value:0}, uWet: { value: 0 }, uRain: { value: 0 }, uTime: { value: 0 }, uRippleOn: { value: 1 }, uReflOn: { value: 0 }, uNight: { value: 0 },
};
const WET_ROAD_GLSL = `
  varying vec3 vWetPos;
  uniform sampler2D uReflTex; uniform mat4 uReflMatrix;
  uniform float uSnow, uWet, uRain, uTime, uRippleOn, uReflOn, uNight,uExtreme;
  float wetHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float wetNoise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(wetHash(i), wetHash(i + vec2(1.0, 0.0)), f.x),
               mix(wetHash(i + vec2(0.0, 1.0)), wetHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  // Pozzanghere: macchie morbide e statiche sull'asfalto.
  float wetPuddle(vec2 p){
    // Evita tagli rettilinei ai bordi delle celle mentre la strada si bagna.
    vec2 q = uExtreme>.5?p-vec2(9200.,6800.):mod(p,128.);
    float n = wetNoise(q * 0.085) * 0.62 + wetNoise(q * 0.21 + 7.3) * 0.38;
    if(uExtreme>.5)return smoothstep(.67-.25*uWet,.87-.16*uWet,n);
    return smoothstep(0.42, 0.74, n);
  }
  // Anelli di pioggia in coordinate mondo (celle 3x3 attorno al pixel), come in Threejs-Punk.
  vec2 wetRipple(vec2 p, float t){
    vec2 q = (uExtreme>.5?p-vec2(9200.,6800.):mod(p,64.)) * 0.55;
    vec2 base = floor(q);
    vec2 acc = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 c = base + vec2(float(i), float(j));
        float h = wetHash(c + 3.1);
        vec2 center = c + vec2(wetHash(c + 9.7), wetHash(c + 21.3));
        float phase = fract(t * (0.7 + 0.5 * h) + h * 19.0);
        vec2 d = q - center;
        float dist = length(d);
        float w = (1.0 - smoothstep(0.0, 0.16, abs(dist - phase * 0.8))) * (1.0 - phase);
        acc += (d / (dist + 0.001)) * w;
      }
    }
    return acc;
  }
`;
const WET_ROAD_REFLECTION = `
  float camDistWet = distance(cameraPosition, vWetPos);
  float puddleWet = wetPuddle(vWetPos.xz);
  if (uWet > 0.002 && uReflOn > 0.5) {
    vec4 rp = uReflMatrix * vec4(vWetPos, 1.0);
    vec2 ruv = rp.xy / max(rp.w, 0.0001);
    if(uExtreme>.5)ruv+=vec2(sin(vWetPos.x*1.7+uTime*2.),cos(vWetPos.z*2.7-uTime*3.))*.0018*uRain;
    if(camDistWet<46. && uRain*uRippleOn>0.){
      vec2 rip = wetRipple(vWetPos.xz, uTime) * uRain * uRippleOn * (1.0 - smoothstep(14.0, 46.0, camDistWet));
      ruv += rip * (0.0035 + 0.010 * puddleWet);
    }
    // Leggera sfocatura verticale: l'asfalto bagnato allunga i riflessi.
    vec3 refl = texture2D(uReflTex, ruv).rgb * 0.5;
    refl += texture2D(uReflTex, ruv + vec2(0.0, 0.0045)).rgb * 0.25;
    refl += texture2D(uReflTex, ruv - vec2(0.0, 0.0045)).rgb * 0.25;
    float insideRefl = step(0.0, ruv.x) * step(ruv.x, 1.0) * step(0.0, ruv.y) * step(ruv.y, 1.0);
    float lumRefl = dot(refl, vec3(0.2126, 0.7152, 0.0722));
    float gainRefl = 1.0 + 5.0 * smoothstep(0.55, 2.4, lumRefl);
    // Di giorno il cielo chiaro riflesso è tenue; di notte luci e insegne emergono di più.
    float dayDim = mix(0.42, 1.0, uNight);
    float strengthRefl = mix(0.18, 0.92, puddleWet) * uWet * insideRefl * dayDim;
    totalEmissiveRadiance += refl * gainRefl * strengthRefl;
  }
`;
const STREAM_Y=-1.7; // livello dell'acqua nelle rogge: lo stesso di GameMap.waterAt
const canalMat = mat("#4d8ea3", { roughness: 0.12, metalness: 0.3, envMapIntensity: 1.3 }), canalBankMat = mat("#8d8a82", { roughness: 0.95 });
canalMat.onBeforeCompile=s=>{
  s.uniforms.uFlow=roadUniforms.uTime;s.uniforms.uExtreme=roadUniforms.uExtreme;
  s.vertexShader="varying vec2 vStream;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    vStream=(modelMatrix*vec4(position,1.)).xz;`);
  s.fragmentShader="uniform float uFlow,uExtreme;varying vec2 vStream;\n"+s.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
    if(uExtreme>.5){
      vec2 wave=sin(vStream*vec2(.73,1.18)+uFlow*1.8+sin(vStream.yx*.9-uFlow));
      normal=normalize(normal+mat3(viewMatrix)*vec3(wave.x,0.,wave.y)*.17);
      diffuseColor.rgb*=.85+.22*wave.x*wave.y;
    }`);
};
const WATERWAYS = (M.waterways || []).map(([name, kind, flat]) => {
  const pts = []; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < flat.length; i += 2) { pts.push(new THREE.Vector2(flat[i], flat[i + 1])); x0 = Math.min(x0, flat[i]); x1 = Math.max(x1, flat[i]); y0 = Math.min(y0, flat[i + 1]); y1 = Math.max(y1, flat[i + 1]); }
  return { name, kind, pts, w: kind === "river" ? 40 : /cormor/i.test(name) ? 24 : /ledra|palma|udine/i.test(name) ? 12 : 9, minX: x0, maxX: x1, minY: y0, maxY: y1 };
});
const roadMat = mat("#6f757c", { map: asphaltTexture, roughness: 0.8, metalness: 0.04, bumpMap: asphaltBump, bumpScale: 0.5, envMapIntensity: 0.55 });
roadMat.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, roadUniforms);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vWetPos;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWetPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\n" + WET_ROAD_GLSL)
    .replace("#include <map_fragment>", `#include <map_fragment>
      #ifdef UDINE_SURFACE
        // Rappezzi e macchie su una scala diversa dalle crepe della fotografia.
        vec2 cell = vWetPos.xz / vec2(29., 48.);
        vec2 patchEdge = abs(fract(cell) - 0.5);
        float repairs = step(0.74, wetHash(floor(cell))) *
          (1.0 - smoothstep(0.27, 0.29, max(patchEdge.x, patchEdge.y) + wetNoise(vWetPos.xz * 1.8) * 0.03));
        float oil = smoothstep(0.76, 0.94, wetNoise(vWetPos.xz * 0.15) * 0.8 + wetNoise(vWetPos.xz) * 0.2);
        diffuseColor.rgb *= 0.9 + 0.2 * wetNoise(vWetPos.xz * 0.046) - repairs * 0.19 - oil * 0.32;
        if(uExtreme>.5){
          vec2 pos=vWetPos.xz;
          float cloud=wetNoise(pos*.004+vec2(uTime*.012,0.));
          diffuseColor.rgb*=1.-.19*smoothstep(.45,.84,cloud)*(1.-uNight);
          float closeUp=1.-smoothstep(42.,152.,distance(cameraPosition,vWetPos));
          if(closeUp>.0){
            float grit=wetNoise(pos*12.);
            vec2 tile=pos/vec2(54.,73.);
            vec2 line=abs(fract(tile+wetNoise(pos*.22)*.012+grit*.0015)-.5);
            float seam=1.-smoothstep(.0007,.0025+fwidth(line.x),min(line.x,line.y));
            diffuseColor.rgb*=1.+closeUp*((grit-.5)*.24-seam*.49*smoothstep(.36,.75,wetNoise(pos*.045)));
          }
        }
        if(uSnow>.001){
          float drift=wetNoise(vWetPos.xz*.052)*.75+.25*wetNoise(vWetPos.xz*.53);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.83,.92),uSnow*smoothstep(.22,.74,drift));
        }
      #endif
      diffuseColor.rgb *= mix(1.0, 0.56, uWet);`)
    .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.17, uWet * mix(0.4, 1.0, wetPuddle(vWetPos.xz)));")
    .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + WET_ROAD_REFLECTION);
};
const curbMat = mat("#c4c1b8", { roughness: 0.88 });
// Pavimentazioni procedurali: cortili, lastre dei marciapiedi, porfido del centro storico.
function pavingTexture(base, joint, cell, stagger, rep) {
  return proceduralTexture(128, (ctx, s) => {
    ctx.fillStyle = joint; ctx.fillRect(0, 0, s, s);
    for (let row = 0; row < s / cell; row++) for (let col = -1; col < s / cell; col++) {
      const v = ((row * 37 + (col + 3) * 53) % 17) - 8;
      ctx.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`;
      ctx.fillRect(col * cell + (row % 2) * stagger + 1, row * cell + 1, cell - 1, cell - 1);
    }
  }, rep[0], rep[1]);
}
const groundMat = mat("#ffffff", { map: pavingTexture([163, 153, 138], "#8d8476", 16, 8, [M.W / 48, M.H / 48]), roughness: 1, envMapIntensity: 0.3 });
const sidewalkMat = mat("#ffffff", { map: pavingTexture([188, 181, 169], "#948d81", 32, 16, [1, 1]), roughness: 0.95, envMapIntensity: 0.35, side: THREE.DoubleSide });
const porfidoRoadMat = mat("#ffffff", { map: pavingTexture([128, 103, 96], "#5c4d49", 8, 4, [1, 1]), roughness: 0.82, envMapIntensity: 0.45, side: THREE.DoubleSide });
const porfidoMat = mat("#ffffff", { map: pavingTexture([152, 128, 116], "#76655c", 8, 4, [1 / 24, 1 / 24]), roughness: 0.9, envMapIntensity: 0.35 });
// Fianchi del colle del Castello: prato al posto della pavimentazione, sulle due superfici di base.
function hillGrass(material,yards=null){
  material.onBeforeCompile=function(shader){
    shader.uniforms.uHillSnow=roadUniforms.uSnow;
    if(yards)Object.assign(shader.uniforms,yards);
    shader.vertexShader="varying vec2 vHillPos;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vHillPos=(modelMatrix*vec4(position,1.)).xz;`);
    shader.fragmentShader="varying vec2 vHillPos;uniform float uHillSnow;float hillLawn=0.;\n"+(yards?"uniform sampler2D uYard;uniform vec4 uYardAt;\n":"")+Terrain.glsl()+`
      float lawnHash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float lawnNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(lawnHash(i),lawnHash(i+vec2(1,0)),f.x),mix(lawnHash(i+vec2(0,1)),lawnHash(i+1.),f.x),f.y);}
      `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      {
        float hill=hillH(vHillPos);
        if(hill>1.){
          float wide=lawnNoise(vHillPos*.035),mid=lawnNoise(vHillPos*.21);
          hillLawn=smoothstep(4.,9.,hill+(mid-.5)*4.)*(1.-smoothstep(83.,87.,hill+(mid-.5)*3.));
          float near=1.-smoothstep(60.,220.,distance(cameraPosition.xz,vHillPos));
          float blade=mix(.5,lawnNoise(vHillPos*vec2(5.2,3.4))*.6+lawnNoise(vHillPos*11.)*.4,near);
          vec3 lawn=mix(vec3(.105,.185,.045),vec3(.235,.30,.085),wide*.65+mid*.35);
          lawn=mix(lawn,vec3(.31,.29,.13),smoothstep(.66,.9,wide)*.55);
          lawn*=.72+.56*blade;
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(lawn,vec3(.82,.86,.94),uHillSnow*.9),hillLawn);
        }${yards?`
        // Fuori dal centro: prato, asfalto dei cortili e ghiaia secondo la carta del suolo (js/periferia3d.js).
        else{
          vec2 at=(vHillPos-uYardAt.xy)/uYardAt.z;
          float wide=lawnNoise(vHillPos*.021),mid=lawnNoise(vHillPos*.19),grain=lawnNoise(vHillPos*2.3);
          vec2 fray=(vec2(mid,lawnNoise(vHillPos*.19+37.))-.5)*1.6/uYardAt.z;
          vec3 kind=uYardAt.w>.5&&min(at.x,at.y)>.002&&max(at.x,at.y)<.998?texture2D(uYard,at+fray).rgb:vec3(1.,0.,0.);
          float reach=distance(cameraPosition.xz,vHillPos),near=1.-smoothstep(50.,190.,reach);
          float blade=mix(.5,lawnNoise(vHillPos*vec2(5.2,3.4))*.6+lawnNoise(vHillPos*11.)*.4,near);
          vec3 lawn=mix(vec3(.125,.20,.05),vec3(.25,.315,.095),wide*.6+mid*.4);
          lawn=mix(lawn,vec3(.33,.30,.15),smoothstep(.62,.92,lawnNoise(vHillPos*.0085+9.))*.6);
          lawn*=.74+.52*blade;
          vec3 tar=vec3(.115,.118,.122)*(.82+.36*grain)*(.86+.28*mid);
          vec3 gravel=vec3(.42,.385,.33)*(.68+.64*mix(.5,lawnNoise(vHillPos*6.5),near))*(.9+.2*mid);
          float cover=clamp(kind.r+kind.g+kind.b,0.,1.);
          vec3 soil=(lawn*kind.r+tar*kind.g+gravel*kind.b)/max(.001,kind.r+kind.g+kind.b);
          soil=mix(soil,vec3(.82,.86,.94),uHillSnow*.88);
          hillLawn=smoothstep(.25,.75,cover);
          diffuseColor.rgb=mix(diffuseColor.rgb,soil,hillLawn);
        }`:""}
      }`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      if(hillLawn>0.)normal=normalize(mix(normal,nonPerturbedNormal,hillLawn));`);
  };
}
hillGrass(porfidoMat);
const polyAreaOf=flat=>{let a=0;for(let i=0;i<flat.length;i+=2){const j=(i+2)%flat.length;a+=flat[i]*flat[j+1]-flat[j]*flat[i+1];}return Math.abs(a)/2;};
const suburbs=createSuburbs({T:THREE,M,mobile:MOBILE,areaOf:polyAreaOf});
hillGrass(groundMat,suburbs.uniforms);
// Famiglie di materiali dei palazzi (js/facciate3d.js): foto in Alta, Ultra ed Extreme, invecchiamento ovunque.
const facades = createFacades({ T: THREE, renderer, mobile: MOBILE });
const roofMats = ["#b05a42", "#c07455", "#a9654a", "#8d5a4d"].map(c => facades.roof(mat(c, { map: roofTex, bumpMap: roofBump, bumpScale: 0.55 })));
const snowyRoofs=new WeakSet();
function snowCover(material){
  if(MOBILE||snowyRoofs.has(material))return;
  snowyRoofs.add(material);
  const compile=material.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.uniforms.uSnowCover=roadUniforms.uSnow;
    shader.fragmentShader="uniform float uSnowCover;\n"+shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",`#include <normal_fragment_begin>
      if(uSnowCover>.001){
        float exposed=smoothstep(.22,.88,(transpose(mat3(viewMatrix))*normal).y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.86,.94),uSnowCover*exposed);
      }`);
  };
  material.needsUpdate=true;
}
const walls = ["#dcc9a9", "#ead9bc", "#cbb69a", "#e4c7ad", "#d5b9a0", "#e9dcc6", "#e3ab83", "#d38f74", "#e6cf8f", "#bccab4", "#b4c1cc", "#dcb3ae", "#d9a58a", "#c9d4b0", "#e8c9a0", "#b9a590", "#f0e1c8", "#c7ae95", "#a9b8a0", "#e0b8b0", "#d8c070"].map(c => mat(c, { map: plasterTex, bumpMap: plasterBump, bumpScale: 0.6 }));
// Intonaci diversi: a chiazze, con colature di pioggia, scrostato con mattoni a vista.
const plasterBlotch = proceduralTexture(128, (ctx, s) => {
  let seed = 31; const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 8) / 16777216; };
  ctx.fillStyle = "#f2f2f2"; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s, rad = 6 + r() * 22, v = 200 + r() * 45 | 0; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); g.addColorStop(0, `rgba(${v},${v},${v},0.55)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); ctx.fillStyle = g; ctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2); } }
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { if (r() < 0.5) { const v = 228 + (r() * 27 | 0); ctx.fillStyle = `rgba(${v},${v},${v},0.5)`; ctx.fillRect(x, y, 1, 1); } }
}, 0.011, 0.011);
const plasterStreak = proceduralTexture(128, (ctx, s) => {
  let seed = 57; const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 8) / 16777216; };
  ctx.fillStyle = "#f4f4f4"; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 46; i++) { const x = r() * s, w = 1 + r() * 4, y0 = r() * s, len = 20 + r() * 90, v = 176 + r() * 50 | 0; const g = ctx.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, `rgba(${v},${v},${v},0)`); g.addColorStop(0.3, `rgba(${v},${v},${v},0.6)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); ctx.fillStyle = g; for (const oy of [-s, 0]) ctx.fillRect(x, y0 + oy, w, len); }
  for (let i = 0; i < 400; i++) { const v = 225 + (r() * 30 | 0); ctx.fillStyle = `rgba(${v},${v},${v},0.5)`; ctx.fillRect(r() * s, r() * s, 1, 1); }
}, 0.02, 0.0085);
const plasterPeel = proceduralTexture(128, (ctx, s) => {
  let seed = 83; const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 8) / 16777216; };
  ctx.fillStyle = "#f6f6f6"; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 9; i++) { // chiazze di muro a vista: mattoni rosati
    const cx = r() * s, cy = r() * s, w = 10 + r() * 26, h = 8 + r() * 20;
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, w, h, r() * 3, 0, 7); ctx.clip();
    for (let y = cy - h; y < cy + h; y += 4) for (let x = cx - w - 8 + ((y / 4 | 0) % 2) * 5; x < cx + w; x += 10) { const v = 150 + r() * 40 | 0; ctx.fillStyle = `rgb(${v + 40},${v - 10},${v - 25})`; ctx.fillRect(x, y, 9, 3); }
    ctx.restore();
  }
  for (let i = 0; i < 500; i++) { const v = 226 + (r() * 29 | 0); ctx.fillStyle = `rgba(${v},${v},${v},0.5)`; ctx.fillRect(r() * s, r() * s, 1, 1); }
}, 0.012, 0.012);
const glass = mat("#3f6176", { metalness: 0.55, roughness: 0.1, envMapIntensity: 1.25 });
// Vetri degli edifici separati da quelli dei veicoli: di notte si accendono.
const winGlass = mat("#2f4a5c", { metalness: 0.5, roughness: 0.08, envMapIntensity: 1.4, emissive: "#ffb066", emissiveIntensity: 0 });
const shutterMats = ["#3f6a4d", "#6e4a32", "#56707f", "#7a2f2a", "#2f4a3a", "#8a7a52"].map(c => mat(c, { roughness: 0.8 }));
const rubber = mat("#24272b", { roughness: 0.95 });
const chrome = mat("#dae1df", { metalness: 0.9, roughness: 0.2, envMapIntensity: 1.3 });
const grassMat = mat("#7a9b5e", { map: plasterTex, bumpMap: plasterBump, bumpScale: 0.4 });
const LEAFY = { map: FOGLIE, vertexColors: true, roughness: 1 };
const trunkMat = mat("#6c5e50"), leafMat = mat("#4d7447", LEAFY), leafMat2 = mat("#5f8a50", LEAFY);
const winDim = mat("#2f4a5c", { metalness: 0.5, roughness: 0.08, envMapIntensity: 1.4, emissive: "#ffb066", emissiveIntensity: 0 });
const winOff = mat("#26384a", { metalness: 0.5, roughness: 0.1, envMapIntensity: 1.4 });
// Di sera una parte delle finestre è accesa, una parte soffusa, il resto spento.
const lightWindow = (x, z, y) => { const h = ((Math.round(x) * 73856093) ^ (Math.round(z) * 19349663) ^ (Math.round(y) * 83492791)) >>> 0; const k = h % 10; return k < 4 ? winGlass : k < 6 ? winDim : winOff; };
const wallsAlt = [plasterBlotch, plasterStreak, plasterPeel].map(t => walls.map(m => mat("#" + m.color.getHexString(), { map: t, bumpMap: plasterBump, bumpScale: 0.3 })));
walls.forEach((m, i) => facades.facade(m, i % 3 === 1 ? "curato" : "intonaco"));
wallsAlt[0].forEach(m => facades.facade(m, "rovinato"));
wallsAlt[1].forEach((m, i) => facades.facade(m, i % 4 === 0 ? "pietra" : "intonaco"));
wallsAlt[2].forEach((m, i) => facades.facade(m, i % 5 === 0 ? "mattoni" : i % 5 === 2 ? "pietra" : "scrostato"));
const pickWall = seed => { const v = (seed >> 3) % 4; return v === 0 ? walls[seed % walls.length] : wallsAlt[v - 1][seed % walls.length]; };
// Dettaglio fotografico (Poly Haven, CC0, assets/textures): rilievo reale su intonaci e tegole.
// Solo con qualità media/alta: in "low" restano le texture procedurali (meno memoria su iPhone).
function loadSurfaceDetails() {
  facades.setEnabled(quality === "high" || quality === "ultra");
  if (quality !== "medium" || walls[0].normalMap) return;
  const TL = new THREE.TextureLoader(), ldr = (f, rep, srgb) => { const t = TL.load("assets/textures/" + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const apply = (list, props) => { for (const m of list) { Object.assign(m, props); m.needsUpdate = true; } };
  apply(walls, { normalMap: ldr("clay_plaster_nor_1k.jpg", 0.07), normalScale: new THREE.Vector2(0.7, 0.7) });
  apply(wallsAlt.flat(), { normalMap: ldr("beige_wall_001_nor_1k.jpg", 0.07), normalScale: new THREE.Vector2(0.6, 0.6) });
  const roofNor = ldr("clay_roof_tiles_02_nor_1k.jpg", 0.11);
  apply(roofMats, { normalMap: roofNor, normalScale: new THREE.Vector2(0.8, 0.8) });
}
loadSurfaceDetails();
// Stili dedicati alle facciate delle piazze pedonali (js/facadestyles.js).
const styleCache = new Map();
const styleWall = c => {
  const k="w"+c;
  if(!styleCache.has(k)){
    const wall=mat(c,{map:plasterBlotch,bumpMap:plasterBump,bumpScale:.3});
    styleCache.set(k,wall);facades.facade(wall,styleCache.size%3?"intonaco":"rovinato");
  }
  return styleCache.get(k);
};
const styleRoof = c => {
  const k="r"+c;
  if(!styleCache.has(k)){
    const tile=mat(c,{map:roofTex,bumpMap:roofBump,bumpScale:.55});
    styleCache.set(k,tile);facades.roof(tile);
  }
  return styleCache.get(k);
};
const styleShutter = c => {
  const k="s"+c;
  if(!styleCache.has(k)){
    const shutter=mat(c);styleCache.set(k,shutter);surfaces.register(shutter,"shutters");
  }
  return styleCache.get(k);
};
const pipeMat = mat("#6b4a36", { metalness: 0.5, roughness: 0.55 });
const modernWalls = ["#d9dcdf", "#c9ced2", "#e7e4dc", "#b9c3cc", "#a9b0b2", "#dfd6c6"].map((c, i) => mat(c, { roughness: 0.75, map: i % 2 ? plasterStreak : plasterBlotch }));
const shedWalls = ["#b9b2a5", "#a89f90", "#c9c0b0", "#9d9588", "#bfa890", "#b4a99a"].map(c => mat(c, { map: plasterTex, bumpMap: plasterBump, bumpScale: 0.4 }));
modernWalls.forEach((m, i) => facades.facade(m, i % 2 ? "cemento" : "curato", [.23, 14, 5.2]));
shedWalls.forEach((m, i) => facades.facade(m, ["rovinato", "intonaco", "scrostato", "intonaco", "mattoni", "rovinato"][i], [.075, 16, 4.6]));
const metalWalls = ["#8fa0a8", "#c9ccc6", "#7f8d78", "#b5a48c"].map(c => facades.facade(mat(c, { roughness: .6, map: plasterStreak }), "lamiera", [.23, 14, 5.2]));
const slateRoof = mat("#5d5f63", { map: roofTex, bumpMap: roofBump, bumpScale: 0.45 }), flatRoofMat = mat("#6b6e70", { roughness: 0.95 });
const trimDark = mat("#7a6a58", { roughness: 0.85 }), trimWarm = mat("#c9a87a", { roughness: 0.85 }), flowerMats = ["#d83a4a", "#e86aa0", "#e8c23a", "#f4f0e8"].map(c => mat(c, { roughness: 0.8 })), plantGreen = mat("#3f7a3a", { roughness: 0.9 }), solarMat = mat("#1e2f4a", { metalness: 0.5, roughness: 0.25 }), whiteApp = mat("#e6e8e8", { roughness: 0.6 }), parapetMat = mat("#c5c7c4", { roughness: 0.8 });
const trimMat = mat("#e9dcc5", { roughness: 0.8 }), doorMat = mat("#4e605d"), metalMat = mat("#3a454c", { metalness: 0.6, roughness: 0.45 }), stoneMat = facades.facade(mat("#b8ad9c"), "pietra");
const lampMat = mat("#d8d0b6", { emissive: "#ffe7a0", emissiveIntensity: 1.5 });
const SIGN_HEX = ["#ffe29a", "#9fe4ff", "#ffab8a", "#ff8fe0", "#8fffe0"];
const signMats = SIGN_HEX.map(c => mat(c, { emissive: c, emissiveIntensity: 0.9 }));
const tailMat = mat("#b91f18", { emissive: "#ff2618", emissiveIntensity: 0.2 });
// Cielo con gradiente, disco solare, stelle di notte (sfera lontana che segue la camera).
const SKY_VERT = "varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
const SKY_FRAG = `
uniform vec3 top; uniform vec3 mid; uniform vec3 bottom;
uniform vec3 sunDir; uniform vec3 sunColor; uniform float sunI; uniform float uNight;
uniform float uCloud, uTime, uFlash, uFair, uExtreme;
uniform highp sampler3D uVolume;
varying vec3 vP;
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float skyNoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float skyCloud(vec3 d, float t){
  vec2 p = d.xz / (max(d.y, 0.02) + 0.3) * 1.75 + vec2(t * 0.012, t * 0.004);
  float f = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { f += a * skyNoise(p); p = p * 2.07 + vec2(11.7, 5.3); a *= 0.5; }
  return f;
}
void main(){
  vec3 d = normalize(vP);
  float h = d.y;
  vec3 c = mix(bottom, mid, smoothstep(-0.02, 0.22, h));
  c = mix(c, top, smoothstep(0.15, 0.72, h));
  float clearSky = 1.0;
  if (uCloud > 0.001) {
    // Cielo coperto: nubi procedurali in movimento, più cupe di notte.
    float cl = skyCloud(d, uTime);
    float cover = smoothstep(0.36, 0.78, cl + uCloud * 0.22) * uCloud * smoothstep(-0.06, 0.24, h);
    float shade = smoothstep(0.3, 0.9, cl);
    vec3 cloudDay = mix(vec3(0.42, 0.46, 0.53), vec3(0.78, 0.81, 0.86), shade);
    vec3 cloudNight = mix(vec3(0.05, 0.06, 0.09), vec3(0.24, 0.27, 0.34), shade);
    vec3 cloudCol = mix(cloudDay, cloudNight, uNight);
    // Schiarita calda sotto le nubi all'orizzonte di giorno.
    cloudCol += vec3(0.14, 0.10, 0.06) * (1.0 - uNight) * (1.0 - smoothstep(0.0, 0.35, h)) * uCloud;
    c = mix(c, cloudCol, clamp(cover, 0.0, 0.92));
    clearSky = 1.0 - cover * 0.82;
  }
  float sd = max(dot(d, normalize(sunDir)), 0.0);
  if(uExtreme>.5&&h>.02){
    // Strati di densità a quote diverse, con luce attenuata in profondità.
    float tr=1.;
    vec3 light=mix(vec3(1.,.959,.91),sunColor,.56);
    for(int i=0;i<10;i++){
      float z=float(i)*.1;
      vec2 q=d.xz*(1.9+z*.63)/(h+.19)+vec2(.013,.006)*uTime;
      vec3 sampleAt=vec3(q*.32,z*.55);
      float n=texture(uVolume,sampleAt).r*.8+texture(uVolume,sampleAt*2.91).r*.2;
      float w=smoothstep(.54,.77,n+.1*uCloud)*smoothstep(.04,.31,h)*.33;
      vec3 lit=mix(light,vec3(.39,.47,.59),z*.8+uCloud*.18)+sunColor*pow(sd,9.)*.45;
      lit*=1.-.36*texture(uVolume,sampleAt+sunDir.xzy*.08).r;
      c=mix(c,lit*mix(1.,.12,uNight),tr*w);
      tr*=1.-w;
    }
    clearSky*=tr;
    vec3 moon=normalize(vec3(.58,.39,-.91));
    float md=length(d-moon);
    float disc=1.-smoothstep(.021,.0225,md);
    float cut=smoothstep(.017,.021,length(d-moon+vec3(.014,.007,.012)));
    c+=vec3(.76,.86,1.)*(disc*(.13+cut*1.8)+.22*exp(-md*18.))*uNight*clearSky;
    float arc=abs(dot(d,-normalize(sunDir))-.744);
    c+=vec3(.5+.5*cos(vec3(0.,2.,4.)+arc*280.))*uCloud*(1.-uCloud)*(1.-uNight)*.46*(1.-smoothstep(0.,.019,arc));
  }
  // Montagne: Alpi Carniche a nord, Prealpi Giulie a nord-est; a sud la pianura e il mare.
  {
    float az = atan(d.x, -d.z);
    float env = smoothstep(-0.2, 0.85, cos(az + 0.25));
    float ridge = env * (0.012 + 0.040 * skyNoise(vec2(az * 4.0 + 2.0, 1.7)) + 0.020 * skyNoise(vec2(az * 13.0, 5.3)) + 0.006 * skyNoise(vec2(az * 40.0, 9.1)));
    if(uExtreme>.5){
      // Profili stilizzati verso il Canin e il Matajur.
      ridge+=max(0.,.069-abs(az-.22)*.29)+max(0.,.056-abs(az-.96)*.19);
      ridge+=env*.013*skyNoise(vec2(az*113.,1.));
    }
    float far = env * (0.010 + 0.034 * skyNoise(vec2(az * 3.0 + 7.0, 4.1)) + 0.012 * skyNoise(vec2(az * 21.0, 2.2)));
    float vis = (1.0 - uCloud * 0.8) * (1.0 - uNight * 0.1);
    vec3 haze = mix(bottom, mid, 0.45);
    float low = step(-0.012, h);
    // Catena lontana: quasi dissolta nella foschia.
    c = mix(c, mix(haze, vec3(0.55, 0.64, 0.76), 0.35), (1.0 - smoothstep(far - 0.0015, far, h)) * low * 0.65 * vis);
    // Catena vicina: azzurrina, un po' più scura alla base, neve in cima.
    float body = (1.0 - smoothstep(ridge - 0.0012, ridge, h)) * low;
    float k = clamp((ridge - h) / max(ridge, 0.001), 0.0, 1.0);
    vec3 rock = mix(vec3(0.46, 0.55, 0.68), vec3(0.36, 0.45, 0.58), k);
    float snow = (1.0 - smoothstep(0.0, 0.010, ridge - h)) * smoothstep(0.035, 0.06, ridge);
    rock = mix(rock, vec3(0.94, 0.96, 1.0), snow * 0.75);
    rock = mix(rock, haze, 0.30 * (1.0 - k * 0.6));
    rock *= mix(1.0, 0.28, uNight);
    c = mix(c, rock, body * vis);
  }
  // Nuvolette sparse col bel tempo (cumuli), illuminate dal sole.
  if (uFair > 0.001) {
    float cl2 = skyCloud(d, uTime * 0.6 + 40.0);
    float cv = smoothstep(0.56, 0.80, cl2) * smoothstep(0.05, 0.26, h) * uFair * (1.0 - uCloud) * (1.0 - 0.45 * uNight);
    float sh2 = smoothstep(0.58, 0.95, cl2);
    vec3 lit = mix(vec3(1.0), sunColor, 0.45);
    vec3 shaded = mix(vec3(0.62, 0.68, 0.78), mid, 0.3);
    vec3 cc = mix(lit, shaded, sh2 * 0.8) + sunColor * pow(sd, 5.0) * 0.3 * (1.0 - sh2);
    cc = mix(cc, vec3(0.10, 0.13, 0.22), uNight * 0.85);
    c = mix(c, cc, clamp(cv, 0.0, 0.88));
  }
  c += sunColor * (pow(sd, 900.0) * 2.6 + pow(sd, 20.0) * 0.10) * sunI * clearSky;
  if (uNight > 0.01) {
    vec3 cell = floor(d * 320.0);
    float star = smoothstep(0.9982, 1.0, hash21(cell.xy + cell.z * 11.3));
    c += vec3(0.95, 0.97, 1.0) * star * uNight * smoothstep(0.03, 0.30, h) * 0.9 * (1.0 - uCloud * 0.9);
  }
  // Lampo: il cielo coperto si illumina di colpo, più forte verso l'alto.
  c += vec3(0.72, 0.80, 1.0) * uFlash * (0.55 + 0.45 * smoothstep(-0.05, 0.4, h));
  c += (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;
function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color("#3f74b8") }, mid: { value: new THREE.Color("#9cc1de") }, bottom: { value: new THREE.Color("#e7e6dc") },
      sunDir: { value: new THREE.Vector3(-0.42, 0.62, -0.36).normalize() },
      sunColor: { value: new THREE.Color("#fff2cf") }, sunI: { value: 1 }, uNight: { value: 0 },
      uCloud: { value: 0 }, uTime: { value: 0 }, uFlash: { value: 0 }, uFair: { value: 1 },
      uExtreme:roadUniforms.uExtreme,
      uVolume:{value:clouds.tex},
    },
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
  });
}
const skyMat = skyMaterial();
const sky = new THREE.Mesh(new THREE.SphereGeometry(1450, 32, 18), skyMat);
sky.renderOrder = -5; scene.add(sky);
const skyUniforms = skyMat.uniforms;
scene.background = new THREE.Color("#b9d0e2");
scene.fog.color.set("#c9d9e4");
// Ambiente PBR: il cielo procedurale diventa env map per riflessi coerenti su vetri, carrozzeria e asfalto.
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const envMat = skyMaterial();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 18), envMat));
let envRT = null;
function rebuildEnv(night) {
  for (const key of ["top", "mid", "bottom", "sunDir", "sunColor", "sunI", "uNight", "uCloud", "uFair"]) {
    const from = skyUniforms[key].value, to = envMat.uniforms[key].value;
    if (from && from.isColor) to.copy(from);
    else if (from && from.isVector3) to.copy(from);
    else envMat.uniforms[key].value = from;
  }
  const old = envRT;
  envRT = pmrem.fromScene(envScene, 0.03, 0.1, 100);
  scene.environment = envRT.texture;
  if (old) old.dispose();
}
// Tronco in dimensioni unitarie come il cubo che sostituisce: rastremato, svasato alla base.
const trunkGeometry=new THREE.LatheGeometry([[.62,-.5],[.5,-.46],[.42,-.36],[.36,0],[.29,.5]].map(([r,y])=>new THREE.Vector2(r,y)),MOBILE?7:10);
// Arco dei portici in coordinate unitarie (larghezza 1, altezza 1).
const archGeometry=(()=>{
  const sh=new THREE.Shape();
  sh.moveTo(-0.5,0);sh.lineTo(-0.43,0);sh.absellipse(0,0,0.43,0.78,Math.PI,0,true);
  sh.lineTo(0.5,0);sh.lineTo(0.5,1);sh.lineTo(-0.5,1);sh.closePath();
  const g=new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false,curveSegments:5});
  g.translate(0,0,-0.5);return g;
})();
const leafMat3=mat("#6f8f43", LEAFY),cypressMat=mat("#35573c", LEAFY);
const leafMat4=mat("#86a042", LEAFY),leafMat5=mat("#3d6a47", LEAFY),leafMat6=mat("#9a8a3c", LEAFY),faggioMat=mat("#6e3634", LEAFY),cedroMat=mat("#43694f", LEAFY),ulivoMat=mat("#8b9a78", LEAFY);
const LEAVES=[leafMat,leafMat2,leafMat3,leafMat4,leafMat5,leafMat6];
// Siepi: stessa trama delle chiome ma sempre piene, senza ritagli.
const HEDGES=["#5f8a45","#4c7440","#7f9a48","#577f4c"].map(c=>{const m=mat(c,LEAFY);m.color.multiplyScalar(1.9);snowCover(m);return m;});
snowCover(grassMat); // anche i prati dei parchi si imbiancano
for(const m of [...LEAVES,cypressMat,faggioMat,cedroMat,ulivoMat])m.color.multiplyScalar(2); // l'immagine delle foglie è grigia a metà tono
// Le chiome ondeggiano piano nel vento (più forte con la pioggia); solo vertici in alto.
const swayU={uSwayT:{value:0},uSwayK:{value:1}};
for(const m of [leafMat,leafMat2,leafMat3,leafMat4,leafMat5,leafMat6,cypressMat,faggioMat,cedroMat,ulivoMat]){
  m.onBeforeCompile=(sh)=>{
    sh.uniforms.uSwayT=swayU.uSwayT; sh.uniforms.uSwayK=swayU.uSwayK;
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uSwayT; uniform float uSwayK;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\n{ float sw=smoothstep(7.0,28.0,position.y)*uSwayK; transformed.x+=(sin(uSwayT*1.5+position.x*0.071+position.z*0.043)+0.5*sin(uSwayT*3.1+position.z*0.13))*0.5*sw; transformed.z+=cos(uSwayT*1.2+position.z*0.057+position.x*0.039)*0.42*sw; }");
  };
  m.customProgramCacheKey=()=>"sway1";
}
const groundGeometry = (() => {
  // Riquadri da 240 px, infittiti solo dove il terreno ha forma (colle, pianoro di D'Annunzio, trincee, terrapieni).
  const C = 240, hill = Terrain.HILLS[0], colle = Terrain.HILLS[1], P = Terrain.PIANORO;
  const zone = [[hill.x - hill.rOut - 24, hill.y - hill.rOut - 24, hill.x + hill.rOut + 24, hill.y + hill.rOut + 24, 10],
    [P.x - P.r1, P.y - P.r1, P.x + P.r1, P.y + P.r1, 20], [colle.x - colle.rOut, colle.y - colle.rOut, colle.x + colle.rOut, colle.y + colle.rOut, 60],
    ...[...Terrain.TRINCEE, Terrain.RILEVATO].map((t) => [...t.box, 60])]; // ultimo numero: divisioni del riquadro (tutte divisori di 60)
  const nx = Math.ceil(M.W / C), ny = Math.ceil(M.H / C), div = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x0 = M.X0 + i * C, y0 = M.Y0 + j * C;
    div.push(zone.reduce((n, z) => z[0] < x0 + C && z[2] > x0 && z[1] < y0 + C && z[3] > y0 ? Math.max(n, z[4]) : n, 1));
  }
  const n3 = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? 1 : div[j * nx + i];
  const P3 = [], UV = [], NR = [], blocchi = new Map(), visti = new Map(), coperto = [];
  let idx;
  const punto = (x, y) => {
    x = Math.min(M.W, x); y = Math.min(M.H, y);
    const k = Math.round(x * 16) + "," + Math.round(y * 16);
    let v = visti.get(k);
    if (v === undefined) {
      v = P3.length / 3; visti.set(k, v);
      P3.push(x - M.W / 2, M.H / 2 - y, 0); NR.push(0, 0, 1); UV.push(x / M.W, 1 - y / M.H);
      // Sul colle il porfido del centro copre già il terreno: qui il terreno di base si toglie.
      coperto.push(Terrain.heightAt(x + M.X0, y + M.Y0) > 0 && M.pointInZTL(x + M.X0, y + M.Y0));
    }
    return v;
  };
  const tri = (a, b, c) => { if (a !== b && b !== c && a !== c && !(coperto[a] && coperto[b] && coperto[c])) idx.push(a, b, c); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const n = div[j * nx + i], d = C / n;
    const blocco = Math.floor(i / 10) + "," + Math.floor(j / 10);
    if (!blocchi.has(blocco)) blocchi.set(blocco, []);
    idx = blocchi.get(blocco);
    // Sul lato condiviso con un riquadro più fitto si aggiungono i suoi stessi punti, così non restano fessure.
    const su = Math.max(n, n3(i, j - 1)), giu = Math.max(n, n3(i, j + 1)), sx = Math.max(n, n3(i - 1, j)), dx = Math.max(n, n3(i + 1, j));
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
      const x = i * C + u * d, y = j * C + v * d;
      if (x >= M.W || y >= M.H) continue;
      const giro = [];
      const lato = (ax, ay, bx, by, fitto) => { const m = Math.max(1, Math.round(fitto / n)); for (let q = 0; q < m; q++) giro.push(punto(ax + (bx - ax) * q / m, ay + (by - ay) * q / m)); };
      lato(x, y, x, y + d, u === 0 ? sx : n); lato(x, y + d, x + d, y + d, v === n - 1 ? giu : n);
      lato(x + d, y + d, x + d, y, u === n - 1 ? dx : n); lato(x + d, y, x, y, v === 0 ? su : n);
      if (giro.length === 4) { tri(giro[0], giro[1], giro[3]); tri(giro[1], giro[2], giro[3]); }
      else { const m = punto(x + d / 2, y + d / 2); giro.forEach((a, q) => tri(m, a, giro[(q + 1) % giro.length])); }
    }
  }
  // I blocchi condividono i vertici; ognuno ha i suoi triangoli e la sua sfera per il controllo di visibilità.
  const attributi = [["position", new THREE.Float32BufferAttribute(P3, 3)], ["normal", new THREE.Float32BufferAttribute(NR, 3)], ["uv", new THREE.Float32BufferAttribute(UV, 2)]];
  return [...blocchi.values()].filter((b) => b.length).map((b) => {
    const geo = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3();
    for (const [n, a] of attributi) geo.setAttribute(n, a);
    geo.setIndex(b);
    for (const i of b) box.expandByPoint(v.fromArray(P3, i * 3));
    geo.boundingBox = box; geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    return geo;
  });
})();
const ground = new THREE.Mesh(groundGeometry[0], groundMat);
for (const geo of groundGeometry.slice(1)) { const m = new THREE.Mesh(geo, groundMat); m.receiveShadow = true; ground.add(m); }
// Maschera locale del letto del Ledra, indipendente dalle UV ripetute della pavimentazione.
let canalMask;
function cutLedra(x,z){
  const span=2*localRadius;
  const streams=WATERWAYS.filter(w=>w.maxX>=x-localRadius&&w.minX<=x+localRadius&&w.maxY>=z-localRadius&&w.minY<=z+localRadius);
  if(!streams.length&&!canalMask)return;
  if(!canalMask){
    const c=document.createElement("canvas");c.width=c.height=MOBILE?1024:2048;
    canalMask=new THREE.CanvasTexture(c);canalMask.generateMipmaps=false;canalMask.minFilter=THREE.LinearFilter;
    groundMat.defines.LEDRA_MASK=1;
    groundMat.alphaMap=canalMask;groundMat.alphaTest=.5;groundMat.needsUpdate=true;
  }
  const c=canalMask.image,ctx=c.getContext("2d"),scale=c.width/span;
  ctx.setTransform(scale,0,0,scale,0,0);ctx.fillStyle="white";ctx.fillRect(0,0,span,span);
  ctx.lineJoin=ctx.lineCap="round";
  for(const w of streams){
    ctx.beginPath();ctx.lineWidth=w.w;
    for(const p of w.pts)ctx.lineTo(p.x-x+localRadius,p.y-z+localRadius);
    ctx.stroke();
  }
  ctx.strokeStyle="white";ctx.lineWidth=5;ctx.strokeRect(0,0,span,span);ctx.strokeStyle="black";
  canalMask.repeat.set(M.W/span,M.H/span);
  canalMask.offset.set(.5+(M.X0-x)/span,.5+(z-M.Y0-M.H)/span);canalMask.needsUpdate=true;
}
ground.rotation.x = -Math.PI / 2; ground.position.set(M.X0 + M.W / 2, -0.2, M.Y0 + M.H / 2);
ground.receiveShadow = true; scene.add(ground);
// Vignettatura leggera per un look da gioco di guida.
const gradeOverlay=document.createElement("div");gradeOverlay.className="grade-overlay";document.getElementById("app").append(gradeOverlay);
{
  const sh = new THREE.Shape(M.ztl.map(([x, y]) => new THREE.Vector2(x, -y)));
  // Il porfido del centro è un'unica forma: va suddiviso dove sale il colle (x locale = x, z = -y locale).
  const centre = new THREE.Mesh(tessellate(new THREE.ShapeGeometry(sh), 16, (a, b, c) => Terrain.overlaps(Math.min(a[0], b[0], c[0]), -Math.max(a[1], b[1], c[1]), Math.max(a[0], b[0], c[0]), -Math.min(a[1], b[1], c[1])), (v) => [v[0], 0, -v[1]]), porfidoMat);
  centre.rotation.x = -Math.PI / 2; centre.position.y = -0.12; centre.receiveShadow = true; scene.add(centre);
}
let city = new THREE.Group(); scene.add(city); // "let": durante la costruzione a fette punta al gruppo in preparazione
// Platani del parco di Piazza Primo Maggio: filari lungo il perimetro, rientrati dalla strada.
const PLATANI = (() => {
  const out = [], cx0 = 9700, cy0 = 6050;
  for (const [, flat] of M.parks) {
    const n = flat.length / 2;
    let cx = 0, cy = 0; for (let i = 0; i < n; i++) { cx += flat[i * 2] / n; cy += flat[i * 2 + 1] / n; }
    if (Math.hypot(cx - cx0, cy - cy0) > 330) continue;
    for (let i = 0; i < n - 1; i++) {
      const ax = flat[i * 2], ay = flat[i * 2 + 1], bx = flat[i * 2 + 2], by = flat[i * 2 + 3], len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.floor(len / 34));
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps, px = ax + (bx - ax) * t, py = ay + (by - ay) * t, ux = cx - px, uy = cy - py, ul = Math.hypot(ux, uy) || 1;
        const qx = px + ux / ul * 11, qy = py + uy / ul * 11;
        if (!M.pointInPoly(qx, qy, flat)) continue;
        // Solo la circonferenza esterna: niente alberi lungo i viali che dividono gli spicchi o attorno alla rotonda centrale.
        if (Math.hypot(px - 9680, py - 5990) < 110) continue;
        let inner = false;
        for (const [, other] of M.parks) { if (other === flat) continue; for (const dd of [8, 14, 20, 26]) if (M.pointInPoly(px - ux / ul * dd, py - uy / ul * dd, other)) { inner = true; break; } if (inner) break; }
        if (inner) continue;
        const nr = M.nearestRoad(qx, qy);
        if (nr && nr.dist < nr.w / 2 + 4) continue;
        out.push([Math.round(qx), Math.round(qy), 1.85]);
      }
    }
  }
  return out;
})();
// Viale Trieste: fascia centrale alberata (foto: due filari di alti alberi con un sentiero in mezzo).
// Le due carreggiate sono strade a senso unico separate: il centro è il punto di mezzo fra le loro assi.
const TRIESTE = (() => {
  const R = M.roads.filter(r => r.name === "Viale Trieste" && r.cls === "primary"), out = [], taken = new Map();
  const nearestOther = (x, y, self) => {
    let best = Infinity, bq = null;
    for (const r of R) { if (r === self) continue; const p = r.pts;
      for (let i = 0; i < p.length - 1; i++) { const dx = p[i + 1].x - p[i].x, dy = p[i + 1].y - p[i].y, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - p[i].x) * dx + (y - p[i].y) * dy) / L2)), qx = p[i].x + t * dx, qy = p[i].y + t * dy, d = Math.hypot(x - qx, y - qy); if (d < best) { best = d; bq = [qx, qy]; } } }
    return best < 90 ? { d: best, q: bq } : null;
  };
  for (const r of R) {
    const p = r.pts;
    for (let i = 0; i < p.length - 1; i++) {
      const L = Math.hypot(p[i + 1].x - p[i].x, p[i + 1].y - p[i].y), tx = (p[i + 1].x - p[i].x) / (L || 1), ty = (p[i + 1].y - p[i].y) / (L || 1);
      for (let s = 0; s < L; s += 13) {
        const x = p[i].x + tx * s, y = p[i].y + ty * s, o = nearestOther(x, y, r);
        if (!o || o.d < 48 || o.d > 70) continue;
        const mx = (x + o.q[0]) / 2, my = (y + o.q[1]) / 2,
          nr = M.nearestRoad(mx, my);
        if (nr && nr.dist < nr.w / 2 + (nr.name === "Viale Trieste" && nr.cls === "primary" ? 7 : 15)) continue;   // via laterali che attraversano lo spartitraffico
        const k = Math.round(mx / 17) + "," + Math.round(my / 17);
        if (taken.has(k)) continue; taken.set(k, 1);
        out.push({ x: mx, y: my, yaw: -Math.atan2(ty, tx), gap: o.d });
      }
    }
  }
  return out;
})();
for (const t of TRIESTE) if ((Math.round(t.x) + Math.round(t.y)) % 1 === 0) PLATANI.push([Math.round(t.x), Math.round(t.y), 1.95]);
// Parchi e giardini fitti di alberi alti e cespugli (Giardino Loris Fortuna e tutti gli altri).
// Piazza Primo Maggio resta con i soli platani sulla circonferenza.
(() => {
  const skipNear = [[9700, 6050, 330]];
  M.parks.forEach(([kind, f], pi) => {
    if (kind !== "park" && kind !== "garden") return;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, cx = 0, cy = 0; const n = f.length / 2;
    for (let i = 0; i < f.length; i += 2) { x0 = Math.min(x0, f[i]); x1 = Math.max(x1, f[i]); y0 = Math.min(y0, f[i + 1]); y1 = Math.max(y1, f[i + 1]); cx += f[i] / n; cy += f[i + 1] / n; }
    let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += f[i * 2] * f[j * 2 + 1] - f[j * 2] * f[i * 2 + 1]; } area = Math.abs(area) / 2;
    if (area < 8000 || area > 500000) return;
    if (skipNear.some(([sx, sy, r]) => Math.hypot(cx - sx, cy - sy) < r)) return;
    let seed = (pi * 2654435761 + 1234567) >>> 0; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const want = Math.min(220, Math.round(area / 450)), pts = [];
    for (let t = 0; t < want * 9 && pts.length < want; t++) {
      const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      if (!M.pointInPoly(x, y, f) || skateClear(x, y)) continue;
      const big = rnd() < 0.62, minD = big ? 19 : 11;
      if (pts.some(q => Math.hypot(q[0] - x, q[1] - y) < (q[3] ? 19 : 11) * 0.5 + minD * 0.5)) continue;
      const nr = M.nearestRoad(x, y); if (nr && nr.dist < nr.w / 2 + 8) continue;
      pts.push([Math.round(x), Math.round(y), big ? 1.5 + rnd() * 0.65 : 0.55 + rnd() * 0.3, big]);
    }
    for (const [x, y, k] of pts) PLATANI.push([x, y, k]);
  });
})();
// Alberi e cespugli sui fianchi del colle, a macchie; liberi strade, case, salita e piazzale.
(() => {
  const k = Terrain.HILLS[0], pts = [];
  let seed = 90421; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 2600 && pts.length < 150; i++) {
    const a = rnd() * Math.PI * 2, r = 100 + rnd() * 330, x = k.x + Math.cos(a) * r, y = k.y + Math.sin(a) * r, h = Terrain.heightAt(x, y);
    if (h < 12 || h > 80 || y > 6640) continue;
    if (Math.sin(x * 0.021) * Math.cos(y * 0.026) + 0.35 * Math.sin((x + y) * 0.06) < -0.15) continue; // radure
    const tree = rnd() < 0.55, gap = tree ? 24 : 12;
    if (pts.some(q => Math.hypot(q[0] - x, q[1] - y) < gap)) continue;
    if (M.collideBuildings(x, y, tree ? 15 : 7)) continue;
    const road = M.nearestRoad(x, y); if (road && road.dist < road.w / 2 + (tree ? 13 : 8)) continue;
    pts.push([Math.round(x), Math.round(y), tree ? 1.05 + rnd() * 0.6 : 0.34 + rnd() * 0.2]);
  }
  PLATANI.push(...pts);
})();
PLATANI.push(...(window.VIALI?.platani || []).filter(([x, z]) => !inPiazzetta(x, z))); // viale Palmanova e piazzale D'Annunzio (js/viali.js)
const levels = initLevels({ THREE, scene });
const rail = initRail({ THREE, scene, M });
const SHARED_GEOMETRIES = () => [...(lod?.shared || []), casing,sharedBox,facadeBox, ...Object.values(ARREDO), ...Object.values(ALBERI), archGeometry, trunkGeometry, ...suburbs.panels];
// Dati degli elementi di densità urbana ricostruiti insieme alla città.
const lampPools = [], parkedCars = [];
// Chiazze di luce colorata delle insegne neon sui marciapiedi: [x, z, colore].
const neonPools = [];
// Mesh della carreggiata da nascondere durante il render dei riflessi.
const noReflectMeshes = [];
const parkedMoving = new Set(), parkedSmoking = new Set(); let parkedDirty = true; // auto in sosta spostate o fumanti
const roadDetails = [], ROAD_DETAIL_MAX = window.TAXI_TOUCH ? 500 : 1400; // x, z, yaw, tipo (0 tombino, 1 caditoia)
const PARKED_COLORS = ["#b8483c", "#3e6fa3", "#d9d6cf", "#5c656d", "#c9a23c", "#3f7a5a", "#8a4f7a", "#e8e2d4", "#2f3b4a", "#9a5a3c", "#6a7a8a", "#a8a49a", "#1f2226", "#7a2a34", "#d8c8a0"];
const PARKED_MAX = 260;
// Auto un po' più piccole del reale: le strade risultano più larghe.
const CAR_SCALE = 0.8;
const liberta=createLiberta(M);
liberta.photographic(extreme);
scene.add(liberta.group);
const landmarks=createLandmarks(M);
landmarks.photographic(extreme);
scene.add(landmarks.group);
const extras=createExtras(M,G);
scene.add(extras.group);
const loggiatoBrick=mat("#ffffff",{map:pavingTexture([148,94,72],"#a89a87",16,8,[1/7,1/3.2]),roughness:.92});
const loggiato=createLoggiato({THREE,materials:{
  brick:loggiatoBrick,stone:mat("#cfc4ae",{roughness:.85}),plaster:mat("#d9c7a4",{map:plasterBlotch,bumpMap:plasterBump,bumpScale:.3}),
  roof:mat("#b2604a",{map:roofTex,bumpMap:roofBump,bumpScale:.55}),floor:mat("#a99f90",{map:pavingTexture([172,164,150],"#8c8374",32,16,[1/9,1/9]),roughness:.95}),
  wood:mat("#5b4029",{roughness:.85}),dark:mat("#1d2328",{roughness:.4,metalness:.3}),lamp:lampMat}});
scene.add(loggiato.group);
const edifici=createBuildings({T:THREE,scene,M,renderer,facades,terrain:Terrain,mobile:MOBILE,snow:snowCover,
  hide:(site,on)=>{if(site==="stadio"){const s=extras.group.getObjectByName("Stadio Friuli");if(s)s.visible=!on;}liberta.conceal(site,on);landmarks.conceal(site,on);},arcade:liberta.arcade[1]});
edifici.setQuality(profile);
const replacedBuildings=new Set([...edifici.solid,...liberta.replaced,...landmarks.replaced,...extras.replaced,loggiato.id,...REPLACED]);
// Rotonde: riconosce i way anulari, calcola centro/raggio e disegna un unico disco
// d'asfalto con cordolo e isola verde, eliminando le fessure tra i ribbon.
function findRoundabouts(){
  const out=[],ringWays=new Set();
  for(const [ox,oy,rr] of M.roundabouts){
    const ways=[],pts=[];
    for(const r of M.roads){
      if(r.pts.length>14) continue;
      let minD=Infinity,maxD=0,sx=0,sy=0,len=0;
      for(const p of r.pts){const d=Math.hypot(p.x-ox,p.y-oy);minD=Math.min(minD,d);maxD=Math.max(maxD,d);sx+=p.x;sy+=p.y;}
      for(let i=1;i<r.pts.length;i++) len+=Math.hypot(r.pts[i].x-r.pts[i-1].x,r.pts[i].y-r.pts[i-1].y);
      const cdist=Math.hypot(sx/r.pts.length-ox,sy/r.pts.length-oy);
      if(minD>rr*2.5+30||maxD>rr*5+50||len>rr*12+120||cdist>rr*1.6+15) continue;
      if(maxD-minD>45&&len>rr*7+60) continue;
      ways.push(r);pts.push(...r.pts);
    }
    if(!ways.length) continue;
    let ax=0,ay=0;for(const p of pts){ax+=p.x;ay+=p.y;} ax/=pts.length;ay/=pts.length;
    const ds=pts.map(p=>Math.hypot(p.x-ax,p.y-ay)).sort((a,b)=>a-b);
    const ringR=ds[ds.length>>1];
    if(!(ringR>rr*0.9&&ringR<rr*3.8)) continue;
    const w=Math.max(...ways.map(r=>r.w));
    const outer=ringR+w/2+3,island=Math.max(4,Math.min(rr,ringR-w/2-1.5));
    out.push({x:ax,y:ay,rr,ringR,w,outer,island});
    for(const r of ways) ringWays.add(r);
  }
  // Deduplica eventuali anelli quasi coincidenti.
  const clean=[];
  for(const rb of out){
    if(clean.some(o=>Math.hypot(o.x-rb.x,o.y-rb.y)<Math.min(o.outer,rb.outer)*0.35)) continue;
    clean.push(rb);
  }
  return {list:clean,ringWays};
}
const roundabouts=findRoundabouts();
function addRoundabout(rb){
  const discGeo=new THREE.CircleGeometry(rb.outer,44),uv=discGeo.getAttribute("uv");
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*rb.outer/12,uv.getY(i)*rb.outer/12);
  const disc=new THREE.Mesh(discGeo,roadMat);disc.rotation.x=-Math.PI/2;disc.position.set(rb.x,0.165,rb.y);disc.receiveShadow=true;city.add(disc);
  // Il cordolo esterno si interrompe dove entrano le strade.
  const ring=new THREE.RingGeometry(rb.outer-2.8,rb.outer,96),keep=[],mouths=M.roads.filter(r=>!r.lvl&&!roundabouts.ringWays.has(r)&&r.maxX>rb.x-rb.outer-30&&r.minX<rb.x+rb.outer+30&&r.maxY>rb.y-rb.outer-30&&r.minY<rb.y+rb.outer+30);
  for(let i=0;i<96;i++){
    const t=(i+.5)/96*Math.PI*2,x=rb.x+Math.cos(t)*(rb.outer-1),z=rb.y-Math.sin(t)*(rb.outer-1);
    if(!mouths.some(r=>r.pts.some((p,k)=>k&&M.segDist2(x,z,r.pts[k-1].x,r.pts[k-1].y,p.x,p.y).d2<(r.w/2+.5)**2)))for(let k=0;k<6;k++)keep.push(ring.index.getX(i*6+k));
  }
  ring.setIndex(keep);
  const outerCurb=new THREE.Mesh(ring,curbMat);
  outerCurb.rotation.x=-Math.PI/2;outerCurb.position.set(rb.x,0.3,rb.y);outerCurb.receiveShadow=true;city.add(outerCurb);
  if(Math.hypot(rb.x-15562,rb.y-3038)<12||Math.hypot(rb.x-7551,rb.y-7858)<125)return; // isole modellate (viale Forze Armate, piazzale XXVI Luglio)
  const island=new THREE.Mesh(new THREE.CircleGeometry(rb.island,40),grassMat);
  island.rotation.x=-Math.PI/2;island.position.set(rb.x,0.36,rb.y);island.receiveShadow=true;city.add(island);
  const islandCurb=new THREE.Mesh(new THREE.RingGeometry(rb.island,rb.island+2.1,40),curbMat);
  islandCurb.rotation.x=-Math.PI/2;islandCurb.position.set(rb.x,0.41,rb.y);islandCurb.castShadow=false;islandCurb.receiveShadow=true;city.add(islandCurb);
}
let centerX = Infinity, centerY = Infinity;
const localRadius = MOBILE ? 760 : 1050;
const plazaStart={x:9172,y:6834};
const bidoneMat=mat("#5b4433",{roughness:.7}),bidoneGrigio=mat("#5d6266",{roughness:.7}),bidoneCoperchio=mat("#8b9195",{roughness:.7}),binWheel=mat("#1c1d1f",{roughness:.9});
let plazaRoads=null;
let rebuildFrame = 0;
const sharedBox = new THREE.BoxGeometry(1, 1, 1);
// Porte, finestre e persiane: il disegno sta solo davanti e dietro; fianchi, cielo e soglia prendono il colore del telaio.
const facadeBox = (() => {
  const g = new THREE.BoxGeometry(1, 1, 1), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) if (Math.abs(n.getZ(i)) < .5) uv.setXY(i, .012, .5);
  return g;
})();
const framed = m => m === doorMat || m === winGlass || m === winDim || m === winOff;
let cityBoxes=null;
// Cornice di finestra: un anello largo 1×1, da scalare come i box. Il vetro resta incassato.
const casing=(()=>{
  const s=new THREE.Shape([[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(p=>new THREE.Vector2(...p)));
  s.holes.push(new THREE.Path([[-.37,-.38],[-.37,.38],[.37,.38],[.37,-.38]].map(p=>new THREE.Vector2(...p))));
  const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g;
})();
function box(parent, material, x, y, z, w, h, d) {
  if(cityBoxes&&parent===city){
    const part={geometry:framed(material)?facadeBox:sharedBox,material,position:new THREE.Vector3(x,y,z),scale:new THREE.Vector3(w,h,d),
      rotation:new THREE.Euler(),castShadow:true,userData:{}};
    cityBoxes.push(part);
    return part;
  }
  const mesh = new THREE.Mesh(sharedBox, material);
  mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}
function polygon(flat, height, material) {
  const shape = new THREE.Shape();
  for (let i = 0; i < flat.length; i += 2) {
    if (!i) shape.moveTo(flat[i], -flat[i + 1]);
    else shape.lineTo(flat[i], -flat[i + 1]);
  }
  shape.closePath();
  const geometry = height
    ? new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
    : new THREE.ShapeGeometry(shape);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.castShadow = !!height; mesh.receiveShadow = true; mesh.userData.flat = !height;
  city.add(mesh); return mesh;
}
// Angoli degli incroci: dove due strade si incontrano, il vivo fra i due cigli si riempie d'asfalto con un raggio.
function raccordaIncroci(strade, material, y) {
  const nodi = new Map(), vertici = [], R = 9; // 3 m
  for (const r of strade) r.pts.forEach((p, i) => {
    const k = p.x + "," + p.y; let n = nodi.get(k); if (!n) nodi.set(k, n = { p, bracci: [] });
    for (const q of [r.pts[i - 1], r.pts[i + 1]]) {
      if (!q) continue;
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      if (len > 0.5) n.bracci.push({ x: (q.x - p.x) / len, y: (q.y - p.y) / len, len, mezza: r.w / 2, ang: Math.atan2(q.y - p.y, q.x - p.x) });
    }
  });
  for (const { p, bracci } of nodi.values()) {
    if (bracci.length < 3) continue;
    bracci.sort((a, b) => a.ang - b.ang);
    bracci.forEach((u, i) => {
      const w = bracci[(i + 1) % bracci.length], apre = (w.ang - u.ang + Math.PI * 2) % (Math.PI * 2);
      if (apre < 0.6 || apre > 2.6) return;
      // Il punto in cui si incontrano i due cigli: s lungo il primo braccio, t lungo il secondo.
      const ax = -u.y * u.mezza, ay = u.x * u.mezza, bx = w.y * w.mezza, by = -w.x * w.mezza, det = u.x * -w.y - u.y * -w.x;
      const s = ((bx - ax) * -w.y - (by - ay) * -w.x) / det, t = (u.x * (by - ay) - u.y * (bx - ax)) / det;
      const d = Math.min(R / Math.tan(apre / 2), u.len - s, w.len - t);
      if (!(s > 0 && t > 0 && d > 1)) return;
      const cx = p.x + ax + u.x * s, cy = p.y + ay + u.y * s;
      let prima = [cx + u.x * d, cy + u.y * d];
      for (let k = 1; k <= 6; k++) {
        const q = k / 6, m = (1 - q) * (1 - q), n = q * q;
        const dopo = [cx + u.x * d * m + w.x * d * n, cy + u.y * d * m + w.y * d * n];
        const su = (prima[0] - cx) * (dopo[1] - cy) - (prima[1] - cy) * (dopo[0] - cx) < 0;
        const [e, f] = su ? [prima, dopo] : [dopo, prima];
        vertici.push(cx, y, cy, e[0], y, e[1], f[0], y, f[1]);
        prima = dopo;
      }
    });
  }
  if (!vertici.length) return;
  const geo = new THREE.BufferGeometry(), uv = [];
  geo.setAttribute("position", new THREE.Float32BufferAttribute(vertici, 3)); geo.computeVertexNormals();
  for (let i = 0; i < vertici.length; i += 3) uv.push(vertici[i] / 24, vertici[i + 2] / 24);
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; mesh.userData.flat = true; city.add(mesh);
}

function ribbon(points, width, material, y) {
  const vertices = [];
  const edges=points.map((p,i)=>{
    const a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)];
    const before=new THREE.Vector2(p.x-a.x,p.y-a.y);
    const after=new THREE.Vector2(b.x-p.x,b.y-p.y);
    if(before.lengthSq()<0.001) before.copy(after);
    if(after.lengthSq()<0.001) after.copy(before);
    before.normalize();after.normalize();
    const normal=new THREE.Vector2(-before.y-after.y,before.x+after.x).normalize();
    const divisor=Math.max(0.5,normal.dot(new THREE.Vector2(-after.y,after.x)));
    return {nx:normal.x*width/2/divisor,nz:normal.y*width/2/divisor};
  });
  for (let i = 1; i < points.length; i++) {
    const a=points[i-1],b=points[i],na=edges[i-1],nb=edges[i];
    vertices.push(a.x-na.nx,y,a.y-na.nz,a.x+na.nx,y,a.y+na.nz,b.x+nb.nx,y,b.y+nb.nz,
      a.x-na.nx,y,a.y-na.nz,b.x+nb.nx,y,b.y+nb.nz,b.x-nb.nx,y,b.y-nb.nz);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3)); geo.computeVertexNormals();
  const uv=[];
  for(let i=0;i<vertices.length;i+=3) uv.push(vertices[i]/24,vertices[i+2]/24);
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; mesh.userData.flat = true; city.add(mesh);
}
const markMat = mat("#e6dfc7", { side: THREE.DoubleSide });
// Via dei Prati è sterrata: ghiaia senza strisce né cordoli.
const ghiaiaMat = mat("#ffffff", { map: (() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#8d7f68"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { const v = 70 + Math.random() * 130; g.fillStyle = `rgb(${v},${v * .93 | 0},${v * .8 | 0})`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.6, 1 + Math.random() * 1.8, Math.random() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(2, 2); return t;
})(), roughness: 1, side: THREE.DoubleSide });
const parkingBlueMat = mat("#328bc4", { side: THREE.DoubleSide });
const raisedMat = mat("#ffffff", { roughness: 0.95, envMapIntensity: 0.35 });
const stationSlab=mat("#8d8f92",{roughness:.95});
const surfaces = createSurfaces({
  stationSlab,door:doorMat,
  roofs:[...roofMats,slateRoof,...liberta.tiles,...landmarks.tiles],flat:flatRoofMat,curb:curbMat,
  trim:[trimMat,trimWarm,trimDark,parapetMat,...liberta.masonry,...landmarks.masonry],
  road: roadMat, paint: markMat, raised: raisedMat, sidewalk: sidewalkMat, ground: groundMat,
  centre: porfidoMat, pedestrian: porfidoRoadMat, plinth: stoneMat,
  walls: [],preserve: new Set(),own: facades.own,
  windows: [winGlass, winDim, winOff], shutters: [...shutterMats],
}, renderer, proceduralTexture);
surfaces.setEnabled(quality === "ultra",extreme);
let raisedPavement = null;
// Riusiamo le trasformazioni dei cordoli già ritagliati agli incroci.
// Il cambio qualità non ricostruisce il quartiere né sposta le auto parcheggiate.
function updatePavement() {
  if (raisedPavement) {
    city.remove(raisedPavement);
    raisedPavement.dispose();
    raisedPavement = null;
  }
  if (quality !== "ultra") return;
  const curbs = city.children.find(o => o.isInstancedMesh && o.material === curbMat && !o.castShadow);
  if (!curbs) return;
  const slab = new THREE.InstancedMesh(sharedBox, raisedMat, curbs.count);
  const transform = new THREE.Matrix4(), pos = new THREE.Vector3(), rot = new THREE.Quaternion(), scale = new THREE.Vector3();
  const offset = new THREE.Vector3();
  let count = 0;
  for (let i = 0; i < curbs.count; i++) {
    curbs.getMatrixAt(i, transform);
    transform.decompose(pos, rot, scale);
    const side = curbs.userData.sides[i];
    if (!side) continue;
    offset.set(0, 0, side * 3.2).applyQuaternion(rot);
    pos.add(offset); pos.y = 0.29;
    scale.set(scale.x, 0.58, 5);
    slab.setMatrixAt(count++, transform.compose(pos, rot, scale));
  }
  slab.count = count;
  slab.receiveShadow = true;
  city.add(slab);
  raisedPavement = slab;
}
roadMat.side = curbMat.side = THREE.DoubleSide;
function polyArea(flat) {
  let a = 0;
  for (let i = 0; i < flat.length - 2; i += 2) {
    a += flat[i] * flat[i + 3] - flat[i + 2] * flat[i + 1];
  }
  return Math.abs(a) / 2;
}
// Contorno di un edificio come lista di punti, senza il punto di chiusura ripetuto.
function ringOf(flat) {
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]]);
  const a = pts[0], b = pts[pts.length - 1];
  if (pts.length > 1 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5) pts.pop();
  return pts;
}
// Restringe il contorno di d verso l'interno; null se il risultato si accartoccerebbe.
function insetRing(pts, flat, d) {
  const n = pts.length;
  if (n < 3 || n > 40) return null;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sign = area > 0 ? 1 : -1;
  const normals = pts.map((a, i) => {
    const b = pts[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / len * sign, (b[0] - a[0]) / len * sign];
  });
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = normals[(i + n - 1) % n], q = normals[i], k = 1 + p[0] * q[0] + p[1] * q[1];
    if (k < 0.35) return null;
    const v = [pts[i][0] + d * (p[0] + q[0]) / k, pts[i][1] + d * (p[1] + q[1]) / k];
    if (!M.pointInPoly(v[0], v[1], flat)) return null;
    out.push(v);
  }
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], c = out[i], e = out[(i + 1) % n];
    if ((b[0] - a[0]) * (e[0] - c[0]) + (b[1] - a[1]) * (e[1] - c[1]) <= 0) return null;
  }
  return out;
}
// Toglie i vertici che non cambiano la forma (spigoli di pochi decimetri): molte piante diventano veri quadrilateri.
function simplerRing(pts, tol = 1.6) {
  const q = pts.slice();
  for (;;) {
    let best = tol, at = -1;
    for (let i = 0; q.length > 4 && i < q.length; i++) {
      const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length];
      const d = Math.sqrt(M.segDist2(b[0], b[1], a[0], a[1], c[0], c[1]).d2);
      if (d < best) { best = d; at = i; }
    }
    if (at < 0) return q;
    q.splice(at, 1);
  }
}
// Tetto a padiglione per i quadrilateri (segue la pianta vera) e per le piante quasi rettangolari; a falde (mansarda) per
// le altre. Un padiglione rettangolare su una pianta a L o storta sporgerebbe nel vuoto: non usarlo mai lì.
function addRoof(b, pts, h, material) {
  const full = pts; pts = simplerRing(pts);
  const pos = [], uv = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), T2 = new THREE.Vector3(), S = new THREE.Vector3();
  const tri = (p, q, r) => {
    N.subVectors(A.fromArray(q), S.fromArray(p)).cross(B.fromArray(r).sub(S));
    if (N.y < 0) { const t = q; q = r; r = t; N.negate(); }
    N.normalize();
    T2.set(N.z, 0, -N.x);
    if (T2.lengthSq() < 1e-4) T2.set(1, 0, 0); else T2.normalize();
    B.crossVectors(N, T2);
    for (const v of [p, q, r]) { pos.push(...v); A.fromArray(v); uv.push(A.dot(T2), A.dot(B)); }
  };
  let longest = 0, angle = 0;
  pts.forEach((a, i) => {
    const c = pts[(i + 1) % pts.length], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len > longest) { longest = len; angle = Math.atan2(c[1] - a[1], c[0] - a[0]); }
  });
  const co = Math.cos(angle), si = Math.sin(angle);
  const us = pts.map(p => p[0] * co + p[1] * si), vs = pts.map(p => -p[0] * si + p[1] * co);
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  const L = u1 - u0, W = v1 - v0;
  let rise = 0;
  const turns = pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], c = pts[(i + 1) % pts.length]; return Math.sign((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0])); });
  const quad = pts.length === 4 && turns.every(t => t === turns[0]);
  const corners = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].every(([u, v]) => us.some((x, i) => Math.hypot(x - u, vs[i] - v) < 3));
  if (quad) {
    const gx = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) / 4, gz = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) / 4;
    const len = i => Math.hypot(pts[(i + 1) % 4][0] - pts[i][0], pts[(i + 1) % 4][1] - pts[i][1]);
    const s = len(0) + len(2) >= len(1) + len(3) ? 0 : 1, p = i => pts[(i + s) % 4];
    const e = [0, 1, 2, 3].map(i => { const q = p(i), l = Math.hypot(q[0] - gx, q[1] - gz) || 1; return [q[0] + (q[0] - gx) / l * 1.3, h, q[1] + (q[1] - gz) / l * 1.3]; });
    const m1 = [(p(1)[0] + p(2)[0]) / 2, (p(1)[1] + p(2)[1]) / 2], m0 = [(p(3)[0] + p(0)[0]) / 2, (p(3)[1] + p(0)[1]) / 2];
    const D = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]) || 1, w = (len(1 + s) + len((3 + s) % 4)) / 2, k = Math.min(.5, w / 2 / D);
    rise = Math.min(16, Math.min(D, w) * 0.34);
    const r1 = [m1[0] + (m0[0] - m1[0]) * k, h + rise, m1[1] + (m0[1] - m1[1]) * k], r0 = [m0[0] + (m1[0] - m0[0]) * k, h + rise, m0[1] + (m1[1] - m0[1]) * k];
    tri(e[0], e[1], r1); tri(e[0], r1, r0); tri(e[1], e[2], r1); tri(e[2], e[3], r0); tri(e[2], r0, r1); tri(e[3], e[0], r0);
  } else if (corners && polyArea(b.flat) > L * W * 0.93) {
    rise = Math.min(16, Math.min(L, W) * 0.34);
    const at = (u, v, y) => [u * co - v * si, y, u * si + v * co];
    const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    const c00 = at(u0 - 1, v0 - 1, h), c10 = at(u1 + 1, v0 - 1, h), c11 = at(u1 + 1, v1 + 1, h), c01 = at(u0 - 1, v1 + 1, h);
    const alongU = L >= W, half = Math.max(0, (alongU ? L - W : W - L) / 2);
    const r0 = alongU ? at(um - half, vm, h + rise) : at(um, vm - half, h + rise);
    const r1 = alongU ? at(um + half, vm, h + rise) : at(um, vm + half, h + rise);
    if (alongU) {
      tri(c00, c10, r1); tri(c00, r1, r0); tri(c11, c01, r0); tri(c11, r0, r1); tri(c01, c00, r0); tri(c10, c11, r1);
    } else {
      tri(c10, c11, r1); tri(c10, r1, r0); tri(c01, c00, r0); tri(c01, r0, r1); tri(c00, c10, r0); tri(c11, c01, r1);
    }
  } else {
    let inner = null, d = 0;
    for (const ring of [pts, full]) {
      for (const t of [14, 10, 7, 5, 3, 1.8]) { inner = insetRing(ring, b.flat, t); if (inner) { d = t; break; } }
      if (inner) { pts = ring; break; }
    }
    if (!inner) { const flatRoof = polygon(b.flat, 1.4, material); flatRoof.position.y = h; return 1.4; }
    rise = d * 0.7;
    pts.forEach((a, i) => {
      const j = (i + 1) % pts.length, c = pts[j], ia = inner[i], ic = inner[j];
      tri([a[0], h, a[1]], [c[0], h, c[1]], [ic[0], h + rise, ic[1]]);
      tri([a[0], h, a[1]], [ic[0], h + rise, ic[1]], [ia[0], h + rise, ia[1]]);
    });
    for (const f of THREE.ShapeUtils.triangulateShape(inner.map(p => new THREE.Vector2(p[0], p[1])), [])) {
      tri(...f.map(i => [inner[i][0], h + rise, inner[i][1]]));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = true; mesh.receiveShadow = true; city.add(mesh);
  return rise;
}
// Da che parte guarda una vetrina: il lato in cui non c'è la casa (vale anche per edifici curvi).
// Pezzi in Blender da montare vicino a chi gioca (js/infissi3d.js): k tipo, yaw verso l'esterno, c tinta.
const fit=(k,x,y,z,yaw,c="#ffffff",sx=1,sy=1)=>fittings.push({k,x,y,z,yaw,c,sx,sy,level:undefined});
const SHUTTER_HEX=["#3f6a4d","#6e4a32","#56707f","#7a2f2a","#2f4a3a","#8a7a52"],DOOR_HEX=["#5a3a26","#3c291d","#2c4638","#66291f","#434a52","#74502f"],
  FRAME_HEX=["#3a4046","#e4e2dc","#6b5140"],SHOP_HEX=["#26382e","#4c1f1d","#223244","#5c3e27","#3b3d40","#6a5a3a"],AWNING_HEX=["#8c2f2c","#2f5c42","#2e4d70","#b9772c"],BLOOM_HEX=["#d8323f","#e8659c","#f4efe6","#e0522e"];
const outward=(x,z,yaw,flat)=>M.pointInPoly(x+Math.sin(yaw)*2,z+Math.cos(yaw)*2,flat)?-1:1;
// Portico: colonne, architrave ad archi e vetrine sulla parete arretrata.
const arcades=new Map();
function addPortico(pts, inner, wallMat,id,b=null,seed=0,shops=false) {
  const columns=[];
  arcades.set(id,{columns,wall:inner.flat()});
  pts.forEach((a, i) => {
    const c = pts[(i + 1) % pts.length], dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 1) return;
    const yaw = -Math.atan2(dz, dx), n = Math.max(1, Math.round(len / 13)), step = len / n;
    const col = box(city, stoneMat, a[0] + dx * 0.6 / len, 4.5, a[1] + dz * 0.6 / len, 1.8, 9, 1.8);
    col.rotation.y = yaw;
    columns.push([col.position.x,col.position.z]);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      if (k) { const p = box(city, stoneMat, a[0] + dx * k / n, 4.5, a[1] + dz * k / n, 1.6, 9, 1.6); p.rotation.y = yaw; columns.push([p.position.x,p.position.z]); }
      const arch = new THREE.Mesh(archGeometry, wallMat);
      arch.position.set(a[0] + dx * t, 9, a[1] + dz * t); arch.rotation.y = yaw; arch.scale.set(step, 6, 1.4);
      arch.castShadow = true; arch.receiveShadow = true; city.add(arch);
    }
    const p = inner[i], q = inner[(i + 1) % inner.length], ix = q[0] - p[0], iz = q[1] - p[1], il = Math.hypot(ix, iz);
    if (il > 14) {
      // Sotto i portici una bottega ogni campata e mezza, con la propria insegna.
      const slots=Math.max(1,Math.min(7,Math.floor(il/13))),syaw=-Math.atan2(iz,ix);
      for(let k=0;k<slots;k++){
        const t=(k+.5)/slots,sx=p[0]+ix*t,sz=p[1]+iz*t,sw=Math.min(8.4,il/slots*.68);
        const shop=box(city,winGlass,sx,4.2,sz,sw,6.4,.8);shop.rotation.y=syaw;shop.castShadow=false;
        if(shops&&b)stores.push({x:sx,z:sz,yaw:syaw,sw,seed:seed*7+i*31+k*13,h:0,side:outward(sx,sz,syaw,inner.flat()),portico:true});
      }
    }
  });
}
// Griglia dei tratti stradali della zona, per non disegnare cordoli sopra le altre carreggiate.
function roadIndex(roads) {
  const grid = new Map(), CELL = 96;
  for (const r of roads) for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1], b = r.pts[i], m = r.w / 2 + 4;
    for (let gx = Math.floor((Math.min(a.x, b.x) - m) / CELL); gx <= Math.floor((Math.max(a.x, b.x) + m) / CELL); gx++)
      for (let gy = Math.floor((Math.min(a.y, b.y) - m) / CELL); gy <= Math.floor((Math.max(a.y, b.y) + m) / CELL); gy++) {
        const key = gx * 4096 + gy;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(r, a, b);
      }
  }
  return (x, y, self, margin) => {
    for (const rb of roundabouts.list) if ((x-rb.x)**2+(y-rb.y)**2 < (rb.outer+margin)**2) return true;
    const list = grid.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL));
    if (!list) return false;
    for (let i = 0; i < list.length; i += 3) {
      if (list[i] === self) continue;
      if (M.segDist2(x, y, list[i + 1].x, list[i + 1].y, list[i + 2].x, list[i + 2].y).d2 < (list[i].w / 2 + margin) ** 2) return true;
    }
    return false;
  };
}
function districtRoads(x,z){
  const roads=M.roads.filter(r=>!(r.maxX<x-localRadius||r.minX>x+localRadius||r.maxY<z-localRadius||r.minY>z+localRadius));
  return {roads,covered:roadIndex(roads.filter(r=>!roundabouts.ringWays.has(r)))};
}
// Posti auto lungo un tratto rettilineo: solo dove c'è spazio fuori dalla carreggiata, lontano da incroci, fermate,
// passaggi pedonali, case e acqua. Due posti vicini formano una piazzola continua.
const treeCells=new Map();
for(const [x,z] of M.trees){const k=Math.floor(x/60)+","+Math.floor(z/60);if(!treeCells.has(k))treeCells.set(k,[]);treeCells.get(k).push([x,z]);}
const treeNear=(x,z,d)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of treeCells.get((Math.floor(x/60)+i)+","+(Math.floor(z/60)+j))||[])if(Math.hypot(t[0]-x,t[1]-z)<d)return true;return false;};
// Posti della zona caricata: per tratto (strada → indice) e come elenco, per tenere lontani lampioni, panchine e cestini.
const citySlots=new Map(),slotSpots=[];
function findSlots(nearRoads,covered,cx,cz){
  citySlots.clear();slotSpots.length=0;
  for(const r of nearRoads){
    if(r.lvl||r.w<18||r.cls==="pedestrian"||r.cls==="living_street"||roundabouts.ringWays.has(r))continue;
    const ri=M.roads.indexOf(r);
    for(let i=1;i<r.pts.length;i++){
      const list=parkingSlots(r,ri,i,covered,cx,cz);if(!list.length)continue;
      if(!citySlots.has(r))citySlots.set(r,[]);citySlots.get(r)[i]=list;
      const a=r.pts[i-1],b=r.pts[i],len=Math.hypot(b.x-a.x,b.y-a.y),ux=(b.x-a.x)/len,uz=(b.y-a.y)/len;
      for(const {s,side} of list){const d=(r.w/2+PARK_W/2)*side;slotSpots.push([a.x+ux*s-uz*d,a.y+uz*s+ux*d,ux,uz,side]);}
    }
  }
}
const inBay=(x,z,m=1.2)=>slotSpots.find(([X,Z,ux,uz])=>{const dx=x-X,dz=z-Z;return Math.abs(dx)<20&&Math.abs(dz)<20&&Math.abs(dx*ux+dz*uz)<13+m&&Math.abs(dz*ux-dx*uz)<PARK_W/2+m;});
const PARK_W=8.6,bayMat=mat("#5d6268",{map:asphaltTexture,roughness:.86});
const lampNear=(x,z,dx,dz)=>{for(let i=0;i<lampPools.length;i+=2)if(Math.abs(lampPools[i]-x)<dx&&Math.abs(lampPools[i+1]-z)<dz)return true;return false;};
function parkingSlots(r,ri,i,covered,cx,cz){
  const a=r.pts[i-1],b=r.pts[i],dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz),out=[];
  if(len<70||r.w<18||r.lvl||/motorway|trunk/.test(r.cls))return out;
  const nx=-dz/len,nz=dx/len;
  for(const side of [-1,1])for(let s=26;s<len-30;s+=26){
    const h=((ri*73856093)^(i*19349663)^(side*83492791)^(s*2654435))>>>0,along=r._cum[i-1]+s;
    if(i===1&&r.w>=22&&s<42)continue;
    if(window.GttMobility.stops.get(r)?.some(p=>p.side===side&&Math.abs(along-p.s+side*10)<40))continue;
    const mx=a.x+dx*s/len,mz=a.y+dz*s/len;
    // al bordo dell'area caricata non si conoscono tutte le strade vicine
    if(Math.max(Math.abs(mx-cx),Math.abs(mz-cz))>localRadius-40)continue;
    if(Math.hypot(mx-liberta.plaza.x,mz-liberta.plaza.y)<150||covered(mx,mz,r,8))continue;
    const parking=window.GttParking?.rule(mx,mz,dx,dz,side,r.name);
    if(parking&&!parking.allow)continue;
    // senza una regola dalla mappa si tengono solo alcuni gruppi di posti
    if(!parking&&((ri*31+i*17+Math.floor(s/104)*7+side)>>>0)%5>2)continue;
    let ok=true;
    // i lampioni restano dove sono (le luci notturne sono precalcolate): cedono i posti auto
    if(side>0){
      const k=Math.round((s-35)/145)*145+35,px=a.x+dx*k/len+nx*(r.w/2+4),pz=a.y+dz*k/len+nz*(r.w/2+4);
      if(k>0&&k<len-20&&Math.abs(k-s)<14&&!covered(px,pz,null,2)&&!lampNear(px,pz,110,110))continue;
    }
    if(lampNear(mx+nx*(r.w/2+4)*side,mz+nz*(r.w/2+4)*side,13,13))continue;
    for(const e of [-13,-4,4,13]){
      const X=mx+dx*e/len+nx*(r.w/2+PARK_W/2)*side,Z=mz+dz*e/len+nz*(r.w/2+PARK_W/2)*side;
      if(inPiazzetta(X,Z)||covered(X,Z,r,PARK_W/2+1)||covered(X,Z,null,PARK_W/2-1)||M.collideBuildings(X,Z,PARK_W/2+1.2)||M.waterAt(X,Z,5)||M.collideZones(X,Z,4)||treeNear(X,Z,6.5)){ok=false;break;}
    }
    if(!ok)continue;
    const bx=mx+nx*(r.w/2+PARK_W+4)*side,bz=mz+nz*(r.w/2+PARK_W+4)*side;
    out.push({side,s,h,parking,back:!M.collideBuildings(bx,bz,2.5)&&!M.waterAt(bx,bz,3)&&!covered(bx,bz,r,3)});
  }
  return out;
}
// ---------- arredo urbano alle posizioni reali ----------
const benches=[],terraces=[],stores=[],fittings=[],lights=[]; // lights: teste dei semafori in scena
function clearTrees(x,z){
  if(inPiazzetta(x,z)||Math.hypot(x-15562,z-3038)<12)return true; // il cespuglio della rotonda è nel modello
  return ((x-11243)/205)**2+((z-6065)/297)**2<1||Math.hypot(x-11219,z-5377)<53;
}
// Ogni oggetto conserva le proprie parti nei batch della città.
const props=[];
// Caduta, volo e schiacciamento dell'arredo urbano (js/urti3d.js). fx nasce più avanti: si usa solo durante il gioco.
const crash=createCrash({THREE,G,T,game:T,props,lampPools,lampsChanged:()=>updateGroundProps(),
  fx:{emitDebris:(...a)=>fx.emitDebris(...a),emitSparks:(...a)=>fx.emitSparks(...a),emitSmoke:(...a)=>fx.emitSmoke(...a)}});
const _pq=new THREE.Quaternion(),_pu=new THREE.Vector3(0,1,0);
// Aggancia una parte (mesh o scheda di cityBoxes) a un oggetto: "local" è la sua posa rispetto alla base.
function attachProp(o,u,lx,ly,lz,sx,sy,sz,turn=0){
  o.userData.prop={p:u,local:new THREE.Matrix4().compose(new THREE.Vector3(lx,ly,lz),_pq.setFromAxisAngle(_pu,turn),new THREE.Vector3(sx,sy,sz))};
  return o;
}
const benchMat = mat("#8a5f3c", { roughness: 0.8 }), binMat = mat("#38604a", { roughness: 0.7 }),
  waterMat = mat("#6fb6cf", { roughness: 0.15, metalness: 0.3 }), bronzeMat = mat("#5d6b58", { metalness: 0.6, roughness: 0.5 }),
  busMat = mat("#e8862f", { roughness: 0.6 });
// Albero intero: tronco e chioma di una specie di ALBERI; k scala, sy altezza relativa, unit se si può abbattere.
function addTree(kind,x,z,k,leaf,turn,unit=null,sy=1){
  for(const [part,material] of [["_tronco_b",trunkMat],["_chioma_b",leaf]]){
    const o={geometry:ALBERI[kind+part],material,position:new THREE.Vector3(x,0,z),scale:new THREE.Vector3(k,k*sy,k),rotation:new THREE.Euler(0,turn,0),castShadow:true,userData:{}};
    cityBoxes.push(unit?attachProp(o,unit,0,0,0,k,k*sy,k,turn-(unit.yaw||0)):o);
  }
}
const signalMats = ["#4a1512", "#4a3510", "#123a20"].map(c => mat(c, { roughness: .35 })); // lampade spente: quella accesa è in signalGlow
const signalHead = mat("#1b2023", { roughness: .6 });
const signalGlow = new THREE.InstancedMesh(new THREE.CylinderGeometry(.76, .76, .3, 16).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), 160);
signalGlow.name = "Semafori accesi"; signalGlow.frustumCulled = false; signalGlow.count = 0; scene.add(signalGlow);
const LAMP = { r: [0, new THREE.Color(2.6, .28, .2)], y: [1, new THREE.Color(2.6, 1.5, .2)], g: [2, new THREE.Color(.3, 2.3, .8)] };
let glowT = 0; const glowM = new THREE.Matrix4(), glowQ = new THREE.Quaternion(), glowUp = new THREE.Vector3(0, 1, 0);
function updateSignals(dt) {
  if ((glowT -= dt) > 0) return; glowT = .2;
  let n = 0; const on = window.Semafori.active(), blink = performance.now() % 1000 < 500;
  for (const l of lights) {
    if (l.unit.state || n >= 160 || !on && !blink) continue;
    const [row, color] = LAMP[on ? window.Semafori.state(l.way) : "y"];
    glowQ.setFromAxisAngle(glowUp, l.yaw);
    glowM.makeRotationFromQuaternion(glowQ).setPosition(l.x - Math.cos(l.yaw) * 1.3, 21.4 - row * 1.9, l.z + Math.sin(l.yaw) * 1.3);
    signalGlow.setMatrixAt(n, glowM); signalGlow.setColorAt(n++, color);
  }
  signalGlow.count = n; signalGlow.instanceMatrix.needsUpdate = true; if (signalGlow.instanceColor) signalGlow.instanceColor.needsUpdate = true;
}
const shelterGlass=mat("#98c2ca",{transparent:true,opacity:.27,depthWrite:false,roughness:.18});
const busStopSign=mat("#ffffff",{map:proceduralTexture(128,(ctx,s)=>{
  ctx.fillStyle="#ef8c20";ctx.fillRect(0,0,s,s);
  ctx.fillStyle="#142b44";ctx.fillRect(6,6,116,116);
  ctx.fillStyle="#ffffed";ctx.textAlign="center";ctx.font="bold 49px Arial";ctx.fillText("BUS",64,65);
  ctx.font="bold 27px Arial";ctx.fillText("UDINE",64,101);
})});
function addFurniture(nearby, covered, nearRoads, cx, cz) {
  // Strada più vicina (per orientare gli oggetti e spostarli sul ciglio).
  const beside = (fx, fz) => {
    let best = null;
    for (const r of nearRoads) for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i];
      if (Math.min(a.x, b.x) > fx + 90 || Math.max(a.x, b.x) < fx - 90 || Math.min(a.y, b.y) > fz + 90 || Math.max(a.y, b.y) < fz - 90) continue;
      const d2 = M.segDist2(fx, fz, a.x, a.y, b.x, b.y).d2;
      if (!best || d2 < best.d2) best = { d2, r, a, b, i };
    }
    if (!best) return { x: fx, z: fz, yaw: 0 };
    const { a, b, r } = best, len = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / len, uz = (b.y - a.y) / len;
    let off = (fx - a.x) * -uz + (fz - a.y) * ux;
    const edge = r.w / 2 + 4;
    // Un oggetto segnato sulla carreggiata finisce sul marciapiede di quella strada.
    if (Math.abs(off) < edge) {
      const shift = (off >= 0 ? edge : -edge) - off;
      fx += -uz * shift; fz += ux * shift;
    }
    const along=(fx-a.x)*ux+(fz-a.y)*uz;
    return { x: fx, z: fz, yaw: -Math.atan2(uz, ux),road:r,
      s:r._cum?.[best.i-1]+Math.min(len,Math.max(0,along)),side:off<0?-1:1,offset:Math.max(edge,Math.abs(off)) };
  };
  const place = (kind, build, ready) => {
    for (const at of ready || nearby(kind)) {
      const p = ready ? at : beside(at[0], at[1]);
      if (!p) continue;
      if (saltaArredo(kind, p.x, p.z)) continue;
      if (kind === "memorial" && Math.hypot(p.x - 8613, p.z - 8073) < 3) continue; // finirebbe davanti alla vetrina di Al Marinaio
      if (M.collideBuildings(p.x, p.z, 1.5) || covered(p.x, p.z, null, kind === "bus" ? -1 : .8) || M.waterAt(p.x, p.z, 1)?.deep) continue; // niente arredi sospesi sul Ledra
      // un arredo capitato in una piazzola passa sul marciapiede dietro le auto
      const bay = kind !== "bus" && inBay(p.x, p.z);
      if (bay) {
        const [X, Z, ux, uz, side] = bay, d = ((p.z - Z) * ux - (p.x - X) * uz) * side, out = PARK_W / 2 + 3 - d;
        p.x -= uz * side * out; p.z += ux * side * out;
        if (M.collideBuildings(p.x, p.z, 1.5) || covered(p.x, p.z, null, -1) || inBay(p.x, p.z)) continue;
      }
      if(kind==="bus"&&p.side>0)p.yaw+=Math.PI;
      const cos = Math.cos(p.yaw), sin = Math.sin(p.yaw);
      const type={lamp:"lampione",bench:"panchina",bin:"cestino",bollard:"dissuasore",bikes:"rastrelliera",bus:"pensilina",signal:"semaforo",tap:"fontanella",
        memorial:"monumento",monument:"monumento",fountain:"monumento"}[kind];
      const movable=!!type&&crash.unit(type,p.x,p.z,p.yaw,{...(kind==="lamp"?{lamp:lampPools.length}:{}),...(kind==="monument"?{hx:5.5,hz:5.5}:kind==="fountain"?{hx:8.5,hz:8.5}:{})});
      const kit = (name, material = arredoMat, shadow = true) => {
        const o = { geometry: ARREDO[name], material, position: new THREE.Vector3(p.x, 0, p.z), scale: new THREE.Vector3(1, 1, 1), rotation: new THREE.Euler(0, p.yaw, 0), castShadow: shadow, userData: {} };
        cityBoxes.push(movable ? attachProp(o, movable, 0, 0, 0, 1, 1, 1) : o);
      };
      // part: coordinate locali (lungo la strada, altezza, di traverso); kit: modello intero di ARREDO.
      build((material, lx, y, lz, w, h, d, shadow = true) => {
        const m = box(city, material, p.x + lx * cos + lz * sin, y, p.z - lx * sin + lz * cos, w, h, d);
        if(movable)attachProp(m,movable,lx,y,lz,w,h,d);
        m.rotation.y = p.yaw; if (!shadow) m.castShadow = false;
      }, p, movable, kit);
    }
  };
  const solid = (geometry, material, px, y, pz) => {
    const m = new THREE.Mesh(geometry, material); m.position.set(px, y, pz); m.castShadow = true; city.add(m);
  };
  place("bus", (part,p,unit,kit) => {
    window.GttMobility.shelter(p.road,p.s,p.side,p.offset);
    kit("pensilina");
    part(shelterGlass, 1, 6, -2.4, 9.6, 8.6, 0.12, false);
    part(busStopSign,-6,15,2,3.27,3.27,.84,false);
  });
  place("lamp", (part, p, unit, kit) => {
    const old = M.pointInZTL(p.x, p.z) ? "storico" : "moderno";
    kit("lampione_" + old); kit("vetro_" + old, lampMat, false);
    lampPools.push(p.x, p.z);
  });
  findSlots(nearRoads, covered, cx, cz);
  place("bench", (part,p,unit,kit) => { benches.push({...p,y:2.55,yaw:p.yaw-Math.PI/2}); kit("panchina"); });
  for (const [kind, name] of [["bin", "cestino"], ["bollard", "dissuasore"], ["bikes", "rastrelliera"]]) place(kind, (part, p, unit, kit) => kit(name));
  place("tap", (part, p, unit, kit) => { kit("fontanella"); part(waterMat, 0, 0.62, 2, 2, 0.1, 2, false); });
  // Un palo per ogni strada che entra nell'incrocio, a destra della linea di arresto e rivolto a chi arriva (js/semafori.js).
  const posts = [];
  for (const way of window.Semafori.list) {
    if (Math.abs(way.x - cx) > localRadius || Math.abs(way.y - cz) > localRadius) continue;
    const yaw = -Math.atan2(way.dy, way.dx);
    for (const lat of [way.w / 2 + 3, way.w / 2 + 5.5, way.w / 2 + 8, -way.w / 2 - 3, -way.w / 2 - 5.5]) {
      const x = way.x - way.dy * lat, z = way.y + way.dx * lat;
      if (covered(x, z, null, .9) || M.collideBuildings(x, z, 1.5) || M.waterAt(x, z, 1)) continue;
      if (posts.some(q => Math.hypot(q.x - x, q.z - z) < 5 && Math.cos(q.yaw - yaw) > .7)) break;
      posts.push({ x, z, yaw, way }); break;
    }
  }
  place("signal", (part, p, unit, kit) => {
    kit("semaforo");
    signalMats.forEach((m, i) => part(m, -1.05, 21.4 - i * 1.9, 0, 0.1, 1.3, 1.3, false));
    p.way.unit = unit; lights.push({ x: p.x, z: p.z, yaw: p.yaw, way: p.way, unit });
  }, posts);
  place("fountain", (part, p, unit, kit) => {
    kit("fontana");
    solid(new THREE.CylinderGeometry(8.2, 8.2, 0.3, 24), waterMat, p.x, 2.2, p.z);
    solid(new THREE.CylinderGeometry(3.2, 3.2, 0.12, 16), waterMat, p.x, 9.75, p.z);
    solid(new THREE.CylinderGeometry(0.2, 0.7, 2.4, 8), waterMat, p.x, 12.4, p.z);
  });
  place("memorial", (part, p, unit, kit) => kit("stele"));
  place("monument", (part, p, unit, kit) => kit("obelisco"));
}
let cityDetails = null;
function updateCityDetails() {
  const lite=!MOBILE&&(quality==="high"||quality==="medium"); // Media e Alta: solo chiome e tronchi di Ultra
  cityDetails ??= createCityDetails({scene,city,leaves:LEAVES,cypress:cypressMat,trunk:trunkMat,
    sway:swayU,blob:blobTex,personScale:PERSON_K,grassMat,lawn:styleCache.get("lawn")});
  cityDetails.bind(quality==="ultra"?false:lite||"none");
}
// ---- Case di periferia: intonaci colorati, coppi, persiane o tapparelle, balconi, garage ----
const suburbWalls=["#f1ead9","#e9d2a2","#e8b98c","#d99a7c","#f0e2bd","#dfe3dc","#cfdccf","#f3efe6","#e3c1b4","#c9d5dd","#ecd9b4","#d8cbb8"].map(c=>mat(c,{map:plasterBlotch,bumpMap:plasterBump,bumpScale:.18,roughness:.92}));
suburbWalls.forEach((m,i)=>facades.facade(m,i%4===3?"rovinato":"curato",[.22,9.2,3.3]));
const suburbBase=["#b9ac98","#9c9488","#c7bba8"].map(c=>mat(c,{roughness:.95}));
const blindMat=mat("#d8d4c8",{roughness:.7});
const suburbDoor=["#6b4327","#3e2f24","#7a3a2a","#2f4a42"].map(c=>mat(c,{roughness:.6}));
// Modello intero (geometria già tinta) come istanza della città.
const model=(geometry,x,y,z,yaw,sx=1,sy=1,sz=1,shadow=true)=>{cityBoxes.push({geometry,material:arredoMat,position:new THREE.Vector3(x,y,z),scale:new THREE.Vector3(sx,sy,sz),rotation:new THREE.Euler(0,yaw,0),castShadow:shadow&&!MOBILE,userData:{}});};
function suburbHouse(b,seed,area){
  if(M.pointInZTL(b.cx,b.cy))return false;
  const small=SMALL.has(b.kind)||area<330,h0=suburbs.home(b);
  if(!small&&!h0)return false;
  const pts=ringOf(b.flat),real=(window.BUILDING_HEIGHTS?.[b.i]||0)*3;
  const variant=small?seed:h0.seed,wall=suburbWalls[variant%suburbWalls.length],roof=variant%13===0?slateRoof:roofMats[(variant>>>4)%roofMats.length];
  const h=small?Math.max(7,Math.min(12,real||8+seed%3)):Math.max(11,real||(variant%3===0?12:variant%3===1?21:20));
  snowCover(roof);
  const wallMesh=polygon(b.flat,h,wall);occluders.push(wallMesh);
  facades.tag(wallMesh,b.flat,h,seed,(s,len)=>{const n=small?0:Math.floor((len-3)/9.5);return n?s*n/len:-9;});
  addRoof(b,pts,h,roof);
  const place=(material,x,y,z,w,t,d,yaw,shadow=false)=>{const o=box(city,material,x,y,z,w,t,d);o.rotation.y=yaw;o.castShadow=shadow;return o;};
  if(small){
    if(area<60)return true;
    // Rimesse e box: una sola porta, sul lato più lungo.
    let bi=0,bl=0;for(let i=0;i<b.flat.length;i+=2){const j=(i+2)%b.flat.length,l=Math.hypot(b.flat[j]-b.flat[i],b.flat[j+1]-b.flat[i+1]);if(l>bl){bl=l;bi=i;}}
    const j=(bi+2)%b.flat.length,mx=(b.flat[bi]+b.flat[j])/2,mz=(b.flat[bi+1]+b.flat[j+1])/2,yaw=-Math.atan2(b.flat[j+1]-b.flat[bi+1],b.flat[j]-b.flat[bi]);
    model(suburbs.tone("garage",seed),mx,0,mz,yaw+(outward(mx,mz,yaw,b.flat)<0?Math.PI:0),Math.min(1,bl*.6/7.6),Math.min(1,(h-1)/7.8),1,false);
    return true;
  }
  const q=h0.seed,shutterM=shutterMats[q%shutterMats.length],rolling=(q>>>6)%3===0,base=suburbBase[q%3],door=suburbDoor[(q>>>8)%4];
  const turn=-Math.atan2(h0.tz,h0.tx);
  model(suburbs.tone("comignolo",q),b.cx+h0.tx*h0.ht*.3,h+3.2,b.cy+h0.tz*h0.ht*.3,turn);
  if(q%3===1)model(suburbs.tone("antenna",0),b.cx-h0.tx*h0.ht*.35,h+3,b.cy-h0.tz*h0.ht*.35,turn+(q%5),1,1,1,false);
  for(let i=0;i<b.flat.length;i+=2){
    const j=(i+2)%b.flat.length,ax=b.flat[i],az=b.flat[i+1],bx=b.flat[j],bz=b.flat[j+1],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
    if(len<5)continue;
    const ux=dx/len,uz=dz/len,yaw=-Math.atan2(dz,dx),mx=(ax+bx)/2,mz=(az+bz)/2;
    let nx=-uz,nz=ux;if(M.pointInPoly(mx+nx*1.5,mz+nz*1.5,b.flat)){nx=-nx;nz=-nz;}
    place(base,mx,1.1,mz,len,2.2,.9,yaw);
    place(trimMat,mx,h-.35,mz,len+.5,.7,1.7,yaw);
    if(len>9)place(pipeMat,ax+ux*.9+nx*.5,h/2,az+uz*.9+nz*.5,.45,h,.45,yaw);
    const along=(mx-h0.cx)*h0.nx+(mz-h0.cz)*h0.nz,front=nx*h0.nx+nz*h0.nz>.85&&along>h0.hn*.45;
    const at=s=>[ax+ux*s,az+uz*s];
    // Ascisse occupate a piano terra: portone e garage.
    const busy=[];
    if(front&&len>8){
      const s0=Math.max(3.4,Math.min(len-3.4,((h0.cx-ax)*ux+(h0.cz-az)*uz))),[px,pz]=at(s0);
      busy.push([s0,3.2]);
      place(trimMat,px,3.6,pz,4.3,7.2,.9,yaw);place(door,px+nx*.2,3.3,pz+nz*.2,3,6.4,.9,yaw);
      fit("porta_casa",px,0,pz,Math.atan2(nx,nz),DOOR_HEX[(q>>>8)%DOOR_HEX.length]);place(stoneMat,px+nx*1.4,.35,pz+nz*1.4,4.6,.7,2.6,yaw);
      if(h0.garage!==null&&len>17){
        const [gx,gz]=suburbs.at(h0,h0.garage,h0.hn),s1=Math.max(4.6,Math.min(len-4.6,(gx-ax)*ux+(gz-az)*uz));
        if(Math.abs(s1-s0)>7){const [vx,vz]=at(s1);busy.push([s1,5.4]);model(suburbs.tone("garage",q>>>10),vx,0,vz,Math.atan2(nx,nz));}
      }
    }
    const count=Math.floor((len-3)/9.5);
    for(let k=0;k<count;k++){
      const s=len*(k+.5)/count,[wx,wz]=at(s);
      for(let y=5.6,floor=0;y<h-2.6;y+=9.2,floor++){
        if(!floor&&busy.some(([c,w])=>Math.abs(c-s)<w+2.2))continue;
        const balcony=floor>0&&front&&count>2&&k===Math.floor(count/2),wt=balcony?6.2:4.2,wy=balcony?y-1:y;
        place(lightWindow(wx,wz,y),wx,wy,wz,3.1,wt,.7,yaw);
        const face=Math.atan2(nx,nz);fit("finestra",wx,wy,wz,face,"#ffffff",.97,wt/4);
        if(!rolling)for(const e of [-1,1])fit("persiana",wx+ux*e*2.6,wy,wz+uz*e*2.6,face,SHUTTER_HEX[q%SHUTTER_HEX.length],1.08,wt/4.2);
        if(rolling){place(blindMat,wx+nx*.12,wy+wt/2+.35,wz+nz*.12,3.7,.8,.8,yaw);if((q>>>(k+floor))%3===0)place(blindMat,wx+nx*.1,wy+wt*.25,wz+nz*.1,3.1,wt*.5,.72,yaw);}
        else for(const e of [-1,1])place(shutterM,wx+ux*e*2.35+nx*.3,wy,wz+uz*e*2.35+nz*.3,1.45,wt,.3,yaw);
        if(balcony){
          place(trimMat,wx+nx*2,y-4.3,wz+nz*2,9.5,.5,4.2,yaw,true);
          const rail=(cx,cz,w,turn)=>model(suburbs.tone("ringhiera",0),cx,y-5.9,cz,yaw+turn,w/6,1,1,false);
          rail(wx+nx*3.9,wz+nz*3.9,9.4,0);for(const e of [-1,1])rail(wx+ux*e*4.6+nx*2,wz+uz*e*4.6+nz*2,3.8,Math.PI/2);
        }else place(trimMat,wx+nx*.2,wy-wt/2-.2,wz+nz*.2,3.9,.35,1.1,yaw);
      }
    }
  }
  return true;
}
const MARCO_CAR={id:"marco",x:13832,z:13796,yaw:.651,model:PARKED_COMMON,color:10};
const I10_CAR={id:"i10marco",x:13833.5,z:13746.6,yaw:.346,model:PARKED_MODELS.indexOf("i10#ffffff"),color:0}; // grigia metallizzata, sulla strada davanti a casa di Marco
let lod = null;
const ZONE = 520; // lato delle zone in cui si dividono i gruppi pesanti
function* citySteps(x, z) {
  const shared=new Set(SHARED_GEOMETRIES());
  props.length=0;
  window.GttMobility.reset();
  arcades.clear();
  arcades.set(...liberta.arcade);arcades.set(loggiato.id,loggiato.arcade);
  for(const [id,a] of edifici.porticoes)arcades.set(id,a);
  benches.length=stores.length=fittings.length=lights.length=0;
  lampPools.length = 0; parkedCars.length = 0; neonPools.length = 0; noReflectMeshes.length = 0; roadDetails.length = 0; 
  for(const s of edifici.shops)if(Math.abs(s.x-x)<localRadius&&Math.abs(s.z-z)<localRadius){const a=arcades.get(s.b);stores.push({...s,side:outward(s.x,s.z,s.yaw,a?a.wall:M.buildings.find(b=>b.i===s.b).flat),portico:true});}
  occluders.length=0;
  occluders.push(...liberta.group.children,...landmarks.group.children,...extras.group.children,...loggiato.group.children,...levels.occluders,...edifici.occluders);
  for(const [,flat] of M.parks) {
    if(!flat.some((v,i)=>i%2===0 && Math.abs(v-x)<localRadius && Math.abs(flat[i+1]-z)<localRadius)) continue;
    polygon(flat,0,grassMat).position.y=0.04;
  }
  for(const rb of roundabouts.list) {
    if(Math.abs(rb.x-x)>localRadius+rb.outer||Math.abs(rb.y-z)>localRadius+rb.outer) continue;
    addRoundabout(rb);
  }
  const {roads:nearRoads,covered}=(x===plazaStart.x&&z===plazaStart.y&&plazaRoads)||districtRoads(x,z);
  const nearby = kind => ((window.FURNITURE || {})[kind] || []).filter(([fx,fz]) => Math.abs(fx-x)<localRadius && Math.abs(fz-z)<localRadius);
  const realLamps = nearby("lamp");
  yield* suburbs.paint(x,z);
  const gateway=suburbs.gates(x,z);
  yield;
  yield;
  cityBoxes=[];
  if(G.run?.free)for(const a of G.run.free.left.values()){
    if(Math.hypot(a.x-x,a.z-z)<localRadius&&parkedCars.length<PARKED_MAX)parkedCars.push(a);
  }
  addFurniture(nearby, covered, nearRoads, x, z);
  yield;
  if(Math.abs(x-M.manin.x)<localRadius&&Math.abs(z-M.manin.y)<localRadius)
    ribbon([new THREE.Vector2(9746,6588.5),new THREE.Vector2(9775,6573.5)],18,roadMat,.19);
  // Rogge e canali (Ledra, Roggia di Udine, Cormor…): sotto strade e marciapiedi, così dove li incrociano sembrano tombati.
  for (const wy of WATERWAYS) {
    if (wy.maxX < x-localRadius || wy.minX > x+localRadius || wy.maxY < z-localRadius || wy.minY > z+localRadius) continue;
    if(/ledra|milleacque/i.test(wy.name)){
      // Muri di sponda fino al fondo: un metro e mezzo per il Ledra, quattro per la Roggia Milleacque.
      const down=/milleacque/i.test(wy.name)?12:4.4,wall=down+.85;
      ribbon(wy.pts,wy.w+4,canalMat,-down);
      for(let i=1;i<wy.pts.length;i++){
        const a=wy.pts[i-1],b=wy.pts[i],dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz);
        if(!len)continue;
        const yaw=-Math.atan2(dz,dx);
        for(const s of [-1,1]){
          const off=s*(wy.w*.5+.35),cx=(a.x+b.x)/2-dz/len*off,cz=(a.y+b.y)/2+dx/len*off;
          box(city,stoneMat,cx,-wall/2,cz,len+1.6,wall,1.7).rotation.y=yaw;
          if(!covered(cx,cz,null,7))box(city,trimMat,cx,.27,cz,len+.5,.55,2.1).rotation.y=yaw;
        }
      }
      continue;
    }
    // Rogge e Cormor: letto basso con sponde in pietra a filo del prato.
    ribbon(wy.pts,wy.w+3,canalMat,STREAM_Y);
    for(let i=1;i<wy.pts.length;i++){
      const a=wy.pts[i-1],b=wy.pts[i],mx=(a.x+b.x)/2,mz=(a.y+b.y)/2;
      if(Math.abs(mx-x)>localRadius+200||Math.abs(mz-z)>localRadius+200)continue;
      const dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz);if(!len)continue;
      const yaw=-Math.atan2(dz,dx);
      for(const s of [-1,1]){
        const off=s*(wy.w*.5+.3),o=box(city,canalBankMat,mx-dz/len*off,-1.35,mz+dx/len*off,len+1.2,3,1.3);
        o.rotation.y=yaw;o.castShadow=false;
      }
    }
  }
  raccordaIncroci(M.roads.filter(r => !roundabouts.ringWays.has(r) && !(r.lvl > 0) && r.cls !== "pedestrian" && r.cls !== "living_street" && r.name !== "Via dei Prati" &&
    !(r.maxX < x - localRadius || r.minX > x + localRadius || r.maxY < z - localRadius || r.minY > z + localRadius)), roadMat, 0.2);
  let slice = 0;
  for (let ri = 0; ri < M.roads.length; ri++) {
    const r = M.roads[ri];
    if(roundabouts.ringWays.has(r) || r.lvl>0) continue;
    if (r.maxX < x-localRadius || r.minX > x+localRadius || r.maxY < z-localRadius || r.minY > z+localRadius) continue;
    if (++slice % 4 === 0) yield;
    const walking = r.cls === "pedestrian" || r.cls === "living_street";
    const linea = r.liscia || r.pts;
    if (!walking) ribbon(linea.map(p => new THREE.Vector2(p.x, p.y)), r.w + 15, sidewalkMat, 0.05);
    const sterrata = r.name === "Via dei Prati";
    ribbon(linea.map(p => new THREE.Vector2(p.x, p.y)), r.w, sterrata ? ghiaiaMat : walking ? porfidoRoadMat : roadMat, walking ? 0.16 : 0.2);
    // Tombini in carreggiata e caditoie lungo i cordoli, sparsi in modo deterministico.
    if (!walking && !sterrata && r.w >= 12) {
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i-1], b = r.pts[i], dx = b.x-a.x, dz = b.y-a.y, len = Math.hypot(dx, dz);
        if (len < 24) continue;
        const nx = -dz/len, nz = dx/len, yaw = -Math.atan2(dz, dx);
        let h = ((Math.round(a.x) * 73856093) ^ (Math.round(a.y) * 19349663)) >>> 0;
        for (let t = 8 + h % 30; t < len - 8; t += 55 + (h >>> 7) % 60) {
          h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
          const px = a.x + dx*t/len, pz = a.y + dz*t/len;
          if (covered(px, pz, r, -1)) continue;
          const side = (h >>> 9) & 1 ? 1 : -1;
          if ((h >>> 3) % 3 === 0) roadDetails.push(px + nx*side*(r.w/2 - 2.6), pz + nz*side*(r.w/2 - 2.6), yaw, 1);
          else roadDetails.push(px + nx*side*((h >>> 11) % 100 / 100) * r.w * 0.3, pz + nz*side*((h >>> 11) % 100 / 100) * r.w * 0.3, yaw + ((h >>> 13) % 7) * 0.4, 0);
        }
      }
    }
    if (walking || sterrata || r.w < 18) continue;
    // I cordoli proseguono lungo gli archi delle curve.
    for (const arco of r.archi || []) for (let k = 1; k < arco.length; k++) {
      const a = arco[k - 1], b = arco[k], dx = b.x - a.x, dz = b.y - a.y, len = Math.hypot(dx, dz);
      if (len < 0.3) continue;
      for (const side of [-1, 1]) {
        const off = (r.w / 2 + 1.4) * side, x = (a.x + b.x) / 2 - dz / len * off, z = (a.y + b.y) / 2 + dx / len * off;
        if (covered(x, z, r, 2.6) || varcoPiazzetta(x, z)) continue;
        const curb = box(city, curbMat, x, 0.36, z, len * (1 + 0.08 * side), 0.72, 1.35);
        curb.userData.side = side; curb.rotation.y = -Math.atan2(dz, dx); curb.castShadow = false;
      }
    }
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i-1], b = r.pts[i], dx=b.x-a.x, dz=b.y-a.y, len=Math.hypot(dx,dz);
      if(Math.hypot((a.x+b.x)/2-liberta.plaza.x,(a.y+b.y)/2-liberta.plaza.y)<145) continue;
      for (let s=4; s<len-8; s+=25) {
        if(s<(r.taglio?.[i-1]||0)||s+9>len-(r.taglio?.[i]||0)) continue;
        if(covered(a.x+dx*s/len,a.y+dz*s/len,r,-1)) continue;
        const mesh=box(city,markMat,a.x+dx*s/len,0.3,a.y+dz*s/len,9,0.1,0.65);
        mesh.rotation.y=-Math.atan2(dz,dx); mesh.castShadow=false;
      }
      if(len>65) {
        const yaw=-Math.atan2(dz,dx),nx=-dz/len,nz=dx/len;
        const slots=citySlots.get(r)?.[i]||[];
        // Cordoli rialzati sui lati; le intersezioni rimangono libere.
        for(const side of [-1,1]) {
          const off=(r.w/2+1.4)*side, pieces=Math.ceil((len-4)/6), size=(len-4)/pieces;
          let from=-1;
          for(let k=0;k<=pieces;k++) {
            const s=2+(k+0.5)*size;
            const ramp=(i===1&&r.w>=22&&Math.abs(s-14)<6)||
              window.GttMobility.stops.get(r)?.some(a=>a.side===side&&Math.abs(r._cum[i-1]+s-a.s)<8)||
              slots.some(a=>a.side===side&&Math.abs(a.s-s)<14);
            const free=k<pieces && !ramp && s>=(r.taglio?.[i-1]||0) && s<=len-(r.taglio?.[i]||0) && !varcoPiazzetta(a.x+dx*s/len+nx*off,a.y+dz*s/len+nz*off) && !gateway(a.x+dx*s/len+nx*(off+3.2*side),a.y+dz*s/len+nz*(off+3.2*side)) && !covered(a.x+dx*s/len+nx*off,a.y+dz*s/len+nz*off,r,2.6);
            if(free) { if(from<0) from=k; continue; }
            if(from<0) continue;
            const mid=2+(from+k)*size/2;
            const curb=box(city,curbMat,a.x+dx*mid/len+nx*off,0.36,a.y+dz*mid/len+nz*off,(k-from)*size,.72,1.35);
            curb.userData.side = side;
            curb.rotation.y=yaw; curb.castShadow=false; from=-1;
          }
        }
        for(let s=35;s<len-20;s+=145) {
          const px=a.x+dx*s/len+nx*(r.w/2+4),pz=a.y+dz*s/len+nz*(r.w/2+4);
          if(covered(px,pz,null,2)||inBay(px,pz)||inPiazzetta(px,pz)) continue;
          // Dove OpenStreetMap conosce i lampioni veri, non se ne inventano altri.
          if(realLamps.some(l=>Math.abs(l[0]-px)<110 && Math.abs(l[1]-pz)<110)) continue;
          const post=crash.unit("lampione",px,pz,yaw,{lamp:lampPools.length});
          for(const [name,material] of [["lampione_viale",arredoMat],["vetro_viale",lampMat]])
            cityBoxes.push(attachProp({geometry:ARREDO[name],material,position:new THREE.Vector3(px,0,pz),scale:new THREE.Vector3(1,1,1),rotation:new THREE.Euler(0,yaw,0),castShadow:material===arredoMat,userData:{}},post,0,0,0,1,1,1));
          lampPools.push(px-nx*4, pz-nz*4);
        }
        if(i===1 && r.w>=22) {
          if(!r.lvl&&r._total>=130&&[-1,1].every(side=>{
            const d=(r.w/2+6.5)*side;
            return !M.collideBuildings(a.x+dx*14/len+nx*d,a.y+dz*14/len+nz*d,2);
          }))window.GttMobility.walks.add(r);
          for(let lane=-r.w/2+2;lane<r.w/2-2;lane+=3.8) {
            const stripe=box(city,markMat,a.x+dx*14/len+nx*lane,0.36,a.y+dz*14/len+nz*lane,7,0.08,1.8);
            stripe.rotation.y=yaw;stripe.castShadow=false;
          }
          // Fioriere ai lati dell'attraversamento pedonale.
          for(const side of [-1,1]) {
            const along=25;
            const fx=a.x+dx*along/len+nx*(r.w/2+4.4)*side, fz=a.y+dz*along/len+nz*(r.w/2+4.4)*side;
            if(covered(fx,fz,null,3)||inBay(fx,fz,2.4)||inPiazzetta(fx,fz)) continue;
            const pot=crash.unit("fioriera",fx,fz,0);
            cityBoxes.push(attachProp({geometry:ARREDO.vaso,material:arredoMat,position:new THREE.Vector3(fx,0,fz),scale:new THREE.Vector3(1,1,1),rotation:new THREE.Euler(),castShadow:true,userData:{}},pot,0,0,0,1,1,1));
            const bush=attachProp(new THREE.Mesh(ALBERI.cespuglio_b,side>0?leafMat2:leafMat),pot,0,5.6,0,.42,.46,.42);
            bush.position.set(fx,5.6,fz);bush.scale.set(.42,.46,.42);bush.castShadow=true;city.add(bush);
          }
        }
        // Auto parcheggiate lungo i bordi delle strade larghe (deterministiche).
        if(len>70 && r.w>=21) {
          window.GttMobility.registerBay(r,i,covered,slots,r.w/2+PARK_W/2-.2);
        }
        // Piazzole a lato della strada: asfalto, strisce, cordolo e marciapiede dietro. Mai sulla carreggiata.
        for(const {side,s,h,parking,back,busy} of slots){
          const at=d=>[a.x+dx*s/len+nx*d*side,a.y+dz*s/len+nz*d*side],mid=r.w/2+PARK_W/2;
          const flat=(material,d,w,h2,l,shadow=false)=>{const [X,Z]=at(d),o=box(city,material,X,h2,Z,l,.1,w);o.rotation.y=yaw;o.castShadow=shadow;return o;};
          flat(bayMat,mid,PARK_W+.2,.17,26.1);
          const edge=flat(curbMat,r.w/2+PARK_W+.6,1.2,.36,26);edge.scale.y=.72;
          if(back)flat(sidewalkMat,r.w/2+PARK_W+3.7,5,.06,26);
          const paint=parking?.fee==="yes"?parkingBlueMat:markMat;
          for(const end of [-13,13]){
            const stripe=box(city,paint,a.x+dx*(s+end)/len+nx*mid*side,.24,a.y+dz*(s+end)/len+nz*mid*side,.55,.06,PARK_W);
            stripe.rotation.y=yaw;stripe.castShadow=false;
          }
          {const [u,v]=at(mid);if([-8,0,8].some(k=>Terrain.trinceaAt(u+k,v)>1||Terrain.trinceaAt(u,v+k)>1))continue;} // niente soste sui muri del sottopasso
          flat(paint,r.w/2+.1,.45,.24,25.4);
          if(busy||h%100>=52||G.run?.free?.taken.has(h))continue;
          const [X,Z]=at(mid-.2);
          parkedCars.push({id:h,x:X,z:Z,yaw:yaw+(side>0?0:Math.PI),model:(h>>>12)%PARKED_COMMON,color:(h>>>3)%PARKED_COLORS.length,s:(0.92+((h>>>11)%16)/100)*CAR_SCALE});
        }
      }
    }
  }
  // Il piazzale della Pizzeria da Mario.
  for(const a of MARIO_CARS)if(Math.abs(a.x-x)<localRadius&&Math.abs(a.z-z)<localRadius&&!G.run?.free?.taken.has(a.id))parkedCars.push({...a,s:CAR_SCALE});
  // Piazze modellate (js/piazzetta3d.js): auto negli stalli blu, alberi, ostacoli, luci dei lampioni.
  for(const P of piazzeVicine(x,z,localRadius)){
    for(const {h,modello,...a} of P.auto)if(!G.run?.free?.taken.has(a.id))parkedCars.push({...a,model:modello?PARKED_MODELS.indexOf(modello):(h>>>12)%PARKED_COMMON,color:(h>>>3)%PARKED_COLORS.length,s:CAR_SCALE});
    for(const [px,pz] of P.lampioni)lampPools.push(px,pz);
    // Bidoncini della raccolta: si rovesciano come i cestini.
    for(const [px,pz,yaw,tipo] of P.bidoni){
      const u=crash.unit("cestino",px,pz,yaw),c=Math.cos(yaw),s=Math.sin(yaw),mats=tipo==="umido"?[bidoneMat,bidoneMat]:[bidoneGrigio,bidoneCoperchio];
      for(const [m,lx,y,lz,w,h,d] of [[mats[0],0,1.55,0,1.5,2.7,1.6],[mats[1],0,3,.1,1.7,.26,1.85],[binWheel,0,.35,-.8,1.6,.62,.5]]){
        const o=box(city,m,px+lx*c+lz*s,y,pz-lx*s+lz*c,w,h,d);attachProp(o,u,lx,y,lz,w,h,d);o.rotation.y=yaw;
      }
    }
    for(const [px,pz,yaw,hx,hz] of season===3?[...P.ostacoli,...P.inverno]:P.ostacoli)crash.unit("monumento",px,pz,yaw,{hx,hz});
    for(const [px,pz,k,kind] of P.alberi){const rosso=kind==="rosso",hash=Math.abs((px*13+pz*7)|0);addTree(rosso?"platano2":kind,px,pz,k,rosso?faggioMat:kind==="cedro"?cedroMat:kind==="ulivo"?ulivoMat:LEAVES[hash%4],(hash%31)/5,null);}
  }
  // L'auto di Marco, nel cortile di casa sua: si può rubare come le altre.
  if(Math.abs(MARCO_CAR.x-x)<localRadius&&Math.abs(MARCO_CAR.z-z)<localRadius&&!G.run?.free?.taken.has("marco"))parkedCars.push({...MARCO_CAR,s:CAR_SCALE});
  if(Math.abs(I10_CAR.x-x)<localRadius&&Math.abs(I10_CAR.z-z)<localRadius&&!G.run?.free?.taken.has(I10_CAR.id))parkedCars.push({...I10_CAR,s:CAR_SCALE});
  // Stesso limite per rendering e collisioni: privilegia i mezzi vicini.
  if(parkedCars.length>PARKED_MAX){
    const distance2=a=>(a.x-x)**2+(a.z-z)**2;
    parkedCars.sort((a,b)=>distance2(a)-distance2(b));
    parkedCars.length=PARKED_MAX;
  }
  let sloped=null;
  const closeSloped=()=>{
    if(!sloped)return;
    for(const o of [...city.children.slice(sloped.meshes),...cityBoxes.slice(sloped.boxes)]){
      if(shared.has(o.geometry))o.level=sloped.H;else levelMesh(o,sloped.H);
    }
    for(let i=sloped.fits;i<fittings.length;i++)fittings[i].level=sloped.H;
    sloped=null;
  };
  for (const b of M.buildings) {
    closeSloped();
    if(replacedBuildings.has(b.i))continue;
    if (Math.abs(b.cx-x)>localRadius || Math.abs(b.cy-z)>localRadius) continue;
    if (++slice % 4 === 0) yield;
    const level=buildingLevel(b);
    if(level!==null)sloped={H:level,meshes:city.children.length,boxes:cityBoxes.length,fits:fittings.length};
    const seed = Math.abs(b.seed|0);
    const area = polyArea(b.flat);
    if(suburbHouse(b,seed,area))continue;
    let baseH;
    if (b.kind === 'church' || b.kind === 'government' || b.kind === 'school') baseH = 48;
    else if (b.kind === 'apartments' || b.kind === 'commercial' || b.kind === 'retail') baseH = 34;
    else if (b.kind === 'house' || b.kind === 'residential') baseH = 18;
    else baseH = 24;
    // Altezza reale da OpenStreetMap (3 px per metro); dove manca, una stima dall'uso e dall'area.
    const real = window.BUILDING_HEIGHTS && window.BUILDING_HEIGHTS[b.i];
    const h = real > 0 ? Math.max(9, Math.round(real * 3)) : Math.round(baseH + Math.min(36, Math.sqrt(area) * 0.24) + (seed % 4) * 5);
    const pts = ringOf(b.flat);
    const sty = window.TaxiFacadeStyle && window.TaxiFacadeStyle[b.i];
    // Portici nel centro storico, come in Mercatovecchio.
    const central=!sty&&M.pointInZTL(b.cx,b.cy);
    const inner = sty ? (sty.arcade ? insetRing(pts, b.flat, 6) : null) : central && (seed % 2 === 0 || /Mercatovecchio|San Giacomo|Matteotti/.test(M.nearestRoad(b.cx,b.cy)?.name||"")) ? insetRing(pts, b.flat, 6) : null;
    // Tre famiglie di edifici: moderni (alti o commerciali), capannoni bassi e case tradizionali.
    const modern = !sty && !inner && ((h >= 42 && seed % 3 !== 0) || b.kind === 'commercial' && seed % 2 === 0 || b.kind === 'industrial' || b.kind === 'warehouse' || b.kind === 'office');
    const shed = !sty && !inner && !modern && h <= 27;
    const wallMat = sty ? styleWall(sty.wall) : modern ? (b.kind === 'industrial' || b.kind === 'warehouse' ? metalWalls[seed % metalWalls.length] : modernWalls[seed % modernWalls.length]) : shed ? shedWalls[seed % shedWalls.length] : pickWall(seed);
    const roofM = sty ? styleRoof(sty.roof) : modern ? flatRoofMat : (seed % 7 === 0 || (shed && seed % 3 === 0)) ? slateRoof : roofMats[seed % roofMats.length];
    snowCover(roofM);
    const winStep = modern ? 12 : shed ? 18 : 15, rowStep = modern ? 14 : 16, ww = modern ? 5.6 : shed ? 2.4 : 3.2, wh = modern ? 5.2 : shed ? 3 : 4;
    const windowPhase = (s, len) => len > 9 ? (s - 5) / winStep + .5 : -9;
    const relief=!MOBILE&&quality!=="low",vrW=(seed>>2)%6;
    if (inner) {
      const ground = polygon(inner.flat(), 15, wallMat); occluders.push(ground); facades.tag(ground, inner.flat(), h, seed, () => -9);
      const upper = facades.tag(polygon(b.flat, h - 15, wallMat), b.flat, h, seed, windowPhase); upper.position.y = 15; occluders.push(upper);
      addPortico(pts, inner, wallMat,b.i,b,seed,!sloped);
    } else occluders.push(facades.tag(polygon(b.flat, h, wallMat), b.flat, h, seed, windowPhase));
    let rise;
    if (modern) { const flatTop = polygon(b.flat, 1.2, roofM); flatTop.position.y = h; rise = 1.8; } else rise = addRoof(b, pts, h, roofM);
    const bw=Math.max(8,b.x1-b.x0), bd=Math.max(8,b.y1-b.y0);
    if(bw>24&&bd>22&&M.pointInPoly(b.cx,b.cy,b.flat)) box(city,stoneMat,b.cx+(seed%5-2)*1.6,h+rise*0.75+2,b.cy+(seed%3-1)*1.6,3,6,3);
    if(modern && bw>20 && bd>20) { // impianti e pannelli solari sul tetto piano
      const rx=b.cx+(seed%7-3)*2.2, rz=b.cy+(seed%5-2)*2.2;
      if(M.pointInPoly(rx,rz,b.flat)) { box(city,metalMat,rx,h+3,rz,7,3.6,5); box(city,whiteApp,rx+5,h+2.4,rz+2,3.4,2.4,3.4); }
      if(seed%3===1 && M.pointInPoly(rx-9,rz,b.flat)) { const sp=box(city,solarMat,rx-9,h+2.4,rz,8,0.5,5); sp.rotation.z=0.4; }
    }
    // Finestre su tutte le facciate, con ritmo regolare e arretrate rispetto agli spigoli.
    // OSM locale: l'ultimo lato torna al primo punto senza duplicarlo.
    for(let i=0;i<b.flat.length;i+=2) {
      const j=(i+2)%b.flat.length;
      const ax=b.flat[i],az=b.flat[i+1],bx=b.flat[j],bz=b.flat[j+1];
      const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
      const yaw=-Math.atan2(dz,dx);
      const busy=[]; // tratti del piano terra già occupati da portone e vetrine
      const outYaw=yaw+(outward((ax+bx)/2,(az+bz)/2,yaw,b.flat)<0?Math.PI:0);
      // Zoccolatura in pietra alla base di ogni facciata.
      if(len>9 && !inner) {
        const high=!modern&&!shed&&seed%3===1; // zoccolo alto in pietra, a bugnato
        const plinth=box(city,stoneMat,(ax+bx)/2,high?4.4:1.8,(az+bz)/2,Math.max(2,len-0.8),high?8.8:3.6,1.5);
        plinth.rotation.y=yaw; plinth.castShadow=false;
        if(!modern&&len>16&&seed%2===0){ // pluviale in rame all'angolo
          const pp=box(city,pipeMat,ax+dx/len*1.4,h*0.47,az+dz/len*1.4,0.55,h*0.94,0.55); pp.castShadow=false;
        }
      }
      if(len>13 && inner) {
        const cornice=box(city,trimMat,(ax+bx)/2,h-1,(az+bz)/2,len,1.2,1.9);
        cornice.rotation.y=yaw;
        if(relief&&!modern&&!shed){const step=box(city,trimMat,(ax+bx)/2,h-2.1,(az+bz)/2,len,1,1.1);step.rotation.y=yaw;step.castShadow=false;}
        const band=box(city,trimMat,(ax+bx)/2,16,(az+bz)/2,len,1.2,1.6);
        band.rotation.y=yaw; band.castShadow=false;
      } else if(len>13) {
        const arched=!modern&&seed%2===1,door=box(city,doorMat,(ax+bx)/2,arched?3.6:4,(az+bz)/2,4.2,arched?7.2:8,1.7);
        fit(modern?"ingresso":arched?"portone":"portone_dritto",(ax+bx)/2,0,(az+bz)/2,outYaw,modern?FRAME_HEX[seed%3]:DOOR_HEX[(seed>>1)%DOOR_HEX.length]);
        if(!modern&&len>18)fit("lanterna",(ax+bx)/2-dx/len*4,0,(az+bz)/2-dz/len*4,outYaw);
        busy.push([len/2,4.6]); // davanti allo zoccolo, senza finestre dietro
        door.rotation.y=yaw;
        const cornice=box(city,trimMat,(ax+bx)/2,h-1,(az+bz)/2,len,1.2,1.9);
        cornice.rotation.y=yaw;
        if(relief&&!modern&&!shed){const step=box(city,trimMat,(ax+bx)/2,h-2.1,(az+bz)/2,len,1,1.1);step.rotation.y=yaw;step.castShadow=false;}
        if(len>26) { // marcapiano intermedi
          for(let fy=17;fy<h-6;fy+=17){
            const band=box(city,trimMat,(ax+bx)/2,fy,(az+bz)/2,len,0.55,0.9);
            band.rotation.y=yaw; band.castShadow=false;
          }
        }
        // Negozi con vetrina calda, tenda e insegna luminosa (più frequenti sulle vie lunghe).
        const toStreet=central&&len>16?M.nearestRoad((ax+bx)/2,(az+bz)/2):null;
        const shopping=toStreet&&!sloped&&toStreet.dist<toStreet.w/2+13;
        if(shopping){
          // Vie del centro: vetrine affiancate su tutto il fronte strada.
          const slots=Math.max(1,Math.min(6,Math.floor(len/13.5)));
          for(let k=0;k<slots;k++){
            const t=(k+.5)/slots;if(slots%2&&k===(slots-1)/2&&slots>1)continue; // qui c'è il portone
            const sx=ax+dx*t,sz=az+dz*t,sw=Math.min(8.2,len/slots*.62);
            stores.push({x:sx,z:sz,yaw,sw,seed:seed*5+i*17+k*11,h:k?0:h,side:outward(sx,sz,yaw,b.flat)});
            const shop=box(city,winGlass,sx,4,sz,sw,6,1);shop.rotation.y=yaw;
            if(k%2===0){const ox=sx-b.cx,oz=sz-b.cy,ol=Math.hypot(ox,oz)||1;neonPools.push(sx+ox/ol*6.5,sz+oz/ol*6.5,(seed+k)%signMats.length);}
          }
        }
        if(!shopping && seed%3!==0 && len>22) {
          const sw=Math.min(8,len*0.28);
          const sx=ax+dx*0.22,sz=az+dz*0.22;
          stores.push({x:sx,z:sz,yaw,sw,seed,h,side:outward(sx,sz,yaw,b.flat)});
          const shop=box(city,winGlass,sx,4,sz,sw,6,1);busy.push([len*.22,sw/2+3]);
          shop.rotation.y=yaw;
          const signIdx=seed%signMats.length;
          const sign=box(city,signMats[signIdx],sx,9.2,sz,sw*0.84,1.5,0.8);
          sign.rotation.y=yaw; sign.castShadow=false;
          {
            const ox=sx-b.cx,oz=sz-b.cy,ol=Math.hypot(ox,oz)||1;
            neonPools.push(sx+ox/ol*6.5, sz+oz/ol*6.5, signIdx);
          }
        }
        if(seed%3===1 && len>44 && (b.kind==='apartments'||b.kind==='residential'||b.kind==='commercial'||b.kind==='retail')) {
          const sw2=Math.min(7,len*0.2);
          const sx2=ax+dx*0.75,sz2=az+dz*0.75;
          stores.push({x:sx2,z:sz2,yaw,sw:sw2,seed:seed*3+7,h:0,side:outward(sx2,sz2,yaw,b.flat)});
          const shop2=box(city,winGlass,sx2,4,sz2,sw2,5.5,1); shop2.rotation.y=yaw;
          const signIdx2=(seed+1)%signMats.length;
          const sign2=box(city,signMats[signIdx2],sx2,8.6,sz2,sw2*0.82,1.4,0.8); sign2.rotation.y=yaw; sign2.castShadow=false;
          {
            const ox=sx2-b.cx,oz=sz2-b.cy,ol=Math.hypot(ox,oz)||1;
            neonPools.push(sx2+ox/ol*6.5, sz2+oz/ol*6.5, signIdx2);
          }
        }
      }
      if(!modern && !shed && !inner && seed%3===0 && len>12) { // cantonali a bugnato agli spigoli
        for(const [qx,qz] of [[ax,az],[bx,bz]]){ const qd=box(city,trimMat,qx,h*0.5,qz,2.2,h,2.2); qd.castShadow=false; }
      }
      if(modern && len>14) { // parapetto sul bordo del tetto piano
        const par=box(city,parapetMat,(ax+bx)/2,h+1.4,(az+bz)/2,len,1.6,0.9); par.rotation.y=yaw; par.castShadow=false;
      }
      const balconyKind=(b.kind==='apartments'||b.kind==='residential'||b.kind==='commercial'||b.kind==='retail');
      for(let s=5,ci=0;s<len-4;s+=winStep,ci++) for(let y=inner?23:(modern?8:7),ri=0;y<h-3;y+=rowStep,ri++) {
        if(y<10&&len>9&&!inner&&!modern&&!shed&&seed%3===1)continue; // dietro lo zoccolo alto: spuntavano solo i davanzali
        if(ri===0&&busy.some(([at,half])=>Math.abs(s-at)<half))continue;
        const wx=ax+dx*s/len,wz=az+dz*s/len;
        const win=box(city,lightWindow(wx,wz,y),wx,y,wz,ww,wh,0.6);
        win.rotation.y=yaw; win.castShadow=false;
        if(relief&&!modern&&!shed&&(vrW===2||vrW===5)){const f=box(city,vrW===2?trimMat:trimWarm,wx,y,wz,ww+1.3,wh+1.3,.9);f.geometry=casing;f.rotation.y=yaw;f.castShadow=false;}
        if(!modern){const sill=box(city,trimMat,wx,y-2.2,wz,4,0.6,1.1);
        sill.rotation.y=yaw;sill.castShadow=false;}
        const balcony=(b.kind==='apartments'||b.kind==='residential'||b.kind==='commercial'||b.kind==='retail')&&!modern&&!shed&&ri>0&&(ci+ri+seed)%3===0&&len>16;
        if(modern)fit("finestra_moderna",wx,y,wz,outYaw,FRAME_HEX[seed%3]);
        else if(shed)fit("finestra",wx,y,wz,outYaw,"#ffffff",.75,.75);
        else fit(vrW===0||vrW===3?"finestra_ricca":"finestra",wx,y,wz,outYaw);
        if(balcony)fit("balcone",wx,y,wz,outYaw);
        if(!modern&&!shed&&(balcony?(ci+seed)%2===0:vrW===2&&(ci+ri)%2===0&&len>14))fit("fioriera",wx+(balcony?Math.sin(outYaw)*1.15:0),y-2.15,wz+(balcony?Math.cos(outYaw)*1.15:0),outYaw,BLOOM_HEX[(ci+ri+seed)%4]);
        // Varianti per edificio: architravi, cornici a contrasto, fioriere, condizionatori.
        const vr=(seed>>2)%6;
        if(!modern && !shed) {
          if(vr===0||vr===3){ const lin=box(city,vr===0?trimMat:trimWarm,wx,y+2.5,wz,4.4,0.8,1); lin.rotation.y=yaw; lin.castShadow=false; }
          if(vr===1||vr===4){ for(const sd of [-1,1]){ const fr=box(city,trimDark,wx+dx/len*sd*1.95,y,wz+dz/len*sd*1.95,0.5,4.6,.9); fr.rotation.y=yaw; fr.castShadow=false; } }
          if(vr===2 && (ci+ri)%2===0 && len>14){ const fb=box(city,plantGreen,wx,y-2.7,wz,3.2,0.6,1); fb.rotation.y=yaw; fb.castShadow=false; const fl=box(city,flowerMats[(ci+ri+seed)%flowerMats.length],wx,y-2.2,wz,3,0.4,1.1); fl.rotation.y=yaw; fl.castShadow=false; }
        } else if(modern) {
          if((seed%3===0) && (ci*3+ri)%5===1){ const ac=box(city,whiteApp,wx+dx/len*3.6,y-1.4,wz+dz/len*3.6,1.8,1.2,1.3); ac.rotation.y=yaw; ac.castShadow=false; }
          if(seed%2===0){ const mu=box(city,metalMat,wx,y+3.2,wz,ww+0.6,0.4,1.0); mu.rotation.y=yaw; mu.castShadow=false; }
        }
        if((sty||seed%4!==0) && len>12 && !modern && !shed) for(const side of [-1,1]) {
          const shutter=box(city,sty?styleShutter(sty.shutter):shutterMats[seed%shutterMats.length],wx+dx/len*side*2.35,y,wz+dz/len*side*2.35,1.3,4.2,0.5);
          fit("persiana",wx+dx/len*side*2.55,y,wz+dz/len*side*2.55,outYaw,sty?sty.shutter:SHUTTER_HEX[seed%SHUTTER_HEX.length]);
          shutter.rotation.y=yaw; shutter.castShadow=false;
        }
        if(balconyKind && !modern && !shed && ri>0 && (ci+ri+seed)%3===0 && len>16) {
          const slab=box(city,trimMat,wx,y-3.1,wz,5.2,0.45,3.0);
          slab.rotation.y=yaw; slab.castShadow=false;
          const rail=box(city,metalMat,wx,y-1.3,wz,5.2,2.0,0.22);
          rail.rotation.y=yaw; rail.castShadow=false;
        }
      }
    }
    // Elementi dedicati dei palazzi di Piazza XX Settembre: timpano con colonne e torretta liberty.
    if(sty && (sty.pediment || sty.tower)) {
      if(sty.pediment) {
        let bi=0,bd=1e9; for(let i=0;i<b.flat.length-2;i+=2){ const mx=(b.flat[i]+b.flat[i+2])/2,mz=(b.flat[i+1]+b.flat[i+3])/2,d=Math.hypot(mx-sty.cx,mz-sty.cy); if(d<bd){bd=d;bi=i;} }
        const ax=b.flat[bi],az=b.flat[bi+1],bx=b.flat[bi+2],bz=b.flat[bi+3],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)||1,mx=(ax+bx)/2,mz=(az+bz)/2;
        let nx=-dz/len,nz=dx/len; if(nx*(sty.cx-mx)+nz*(sty.cy-mz)<0){nx=-nx;nz=-nz;}
        const yaw=-Math.atan2(dz,dx), tx=dx/len, tz=dz/len, cmat=styleWall("#f4f1e8"), top=h;
        for(let k=-1.5;k<=1.5;k+=1){ const col=new THREE.Mesh(new THREE.CylinderGeometry(0.9,1.0,top-18,12),cmat); col.position.set(mx+tx*k*4.2+nx*2.2,18+(top-18)/2,mz+tz*k*4.2+nz*2.2); col.castShadow=true; city.add(col); }
        const arch=box(city,cmat,mx+nx*2.2,18,mz+nz*2.2,17,1.2,3.2); arch.rotation.y=yaw;
        const bal=box(city,metalMat,mx+nx*3.6,24,mz+nz*3.6,15,1.6,0.3); bal.rotation.y=yaw;
        const sh=new THREE.Shape([new THREE.Vector2(-9,0),new THREE.Vector2(9,0),new THREE.Vector2(0,4.6)]);
        const pg=new THREE.ExtrudeGeometry(sh,{depth:2.6,bevelEnabled:false}); pg.translate(0,0,-1.3);
        const ped=new THREE.Mesh(pg,cmat); ped.position.set(mx+nx*2.2,top-0.6,mz+nz*2.2); ped.rotation.y=yaw; ped.castShadow=true; city.add(ped);
      }
      if(sty.tower) {
        let vi=0,vd=1e9; for(let i=0;i<b.flat.length;i+=2){ const d=Math.hypot(b.flat[i]-sty.cx,b.flat[i+1]-sty.cy); if(d<vd){vd=d;vi=i;} }
        const vx=b.flat[vi],vz=b.flat[vi+1],ux=b.cx-vx,uz=b.cy-vz,ul=Math.hypot(ux,uz)||1,px=vx+ux/ul*4.4,pz=vz+uz/ul*4.4;
        const body=new THREE.Mesh(new THREE.CylinderGeometry(5.4,5.6,h+6,18),styleWall(sty.wall)); body.position.set(px,(h+6)/2,pz); body.castShadow=true; city.add(body);
        const ringM=new THREE.Mesh(new THREE.CylinderGeometry(6.1,6.1,1.1,18),trimMat); ringM.position.set(px,h+3,pz); city.add(ringM);
        const cap=new THREE.Mesh(new THREE.ConeGeometry(6.2,6.4,18),slateRoof); cap.position.set(px,h+6.8,pz); cap.castShadow=true; city.add(cap);
        for(let a=0;a<6;a++){ const ang=a*Math.PI/3+0.2; for(let y=14;y<h+2;y+=15){ const wx=px+Math.cos(ang)*5.5,wz=pz+Math.sin(ang)*5.5; const w=box(city,lightWindow(wx,wz,y),wx,y,wz,2.6,4,0.6); w.rotation.y=-ang+Math.PI/2; w.castShadow=false; } }
      }
    }
  }
  closeSloped();
  yield* suburbs.gardens(x,z,covered,(geometry,material,px,py,pz,w,t,d,yaw,shadow=false,u=null)=>{
    const o={geometry:geometry==="box"?sharedBox:geometry,material,position:new THREE.Vector3(px,py,pz),scale:new THREE.Vector3(w,t,d),
      rotation:new THREE.Euler(0,yaw,0),castShadow:shadow&&!MOBILE,userData:{}};
    if(u){const c=Math.cos(yaw),s=Math.sin(yaw),dx=px-u.x,dz=pz-u.z;attachProp(o,u,dx*c-dz*s,py,dx*s+dz*c,w,t,d);}
    cityBoxes.push(o);
  },(px,pz,k,bush)=>{
    const h=Math.abs(Math.round(px*13+pz*7)),u=crash.unit(bush?"cespuglio":"alberello",px,pz,0,bush?{hx:4*k,hz:4*k}:{h:26*k});
    const turn=h%31/5;
    if(bush){cityBoxes.push(attachProp({geometry:ALBERI.cespuglio_b,material:LEAVES[h%LEAVES.length],position:new THREE.Vector3(px,k*6.5,pz),scale:new THREE.Vector3(k,k*.9,k),rotation:new THREE.Euler(0,turn,0),castShadow:false,userData:{}},u,0,k*6.5,0,k,k*.9,k,turn));return;}
    if(h%7===0)addTree("cipresso",px,pz,k,cypressMat,turn,u);
    else addTree("giovane",px,pz,k*1.3,LEAVES[(h>>3)%LEAVES.length],turn,u);
  },{piece:arredoMat,hedge:HEDGES},crash.unit);
  yield;
  const lawnMat = styleCache.get("lawn") || (styleCache.set("lawn", mat("#5e8a47", { roughness: 1 })), styleCache.get("lawn"));
  for(const t of TRIESTE) {
    if(Math.abs(t.x-x)>localRadius || Math.abs(t.y-z)>localRadius) continue;
    const w=Math.max(6,t.gap-36-5);
    const lw=box(city,lawnMat,t.x,0.5,t.y,25,0.9,w); lw.rotation.y=t.yaw; lw.castShadow=false;
    for(const sd of [-1,1]){ const ox=Math.sin(t.yaw)*(w/2+0.6)*sd, oz=Math.cos(t.yaw)*(w/2+0.6)*sd; const cb=box(city,curbMat,t.x+ox,0.6,t.y+oz,25.4,1.2,1.2); cb.rotation.y=t.yaw; cb.castShadow=false; }
  }
  yield;
  for(const [tx,tz,tk] of PLATANI) {
    if(clearTrees(tx,tz))continue;
    if(Math.abs(tx-x)>localRadius || Math.abs(tz-z)>localRadius) continue;
    if (++slice % 60 === 0) yield;
    const hash=Math.abs((tx*13+tz*7)|0), s=hash%5, leaf=LEAVES[(hash>>3)%LEAVES.length], k=tk||1.3, w=tk?0.78:1;
    if(k>.6&&!covered(tx,tz,null,1))crash.unit("albero",tx,tz,0,{hx:.75*k,hz:.75*k});
    addTree(hash&1?"platano":"platano2",tx,tz,k*w,leaf,(hash%31)/5,null,1/w);
  }
  for(const [tx,tz,kind] of M.trees) {
    if(clearTrees(tx,tz))continue;
    if(Math.abs(tx-x)>localRadius || Math.abs(tz-z)>localRadius) continue;
    if (++slice % 60 === 0) yield;
    const hash=Math.abs((tx*13+tz*7)|0), s=hash%5, type=kind?0:hash%10;
    // Vicino alle carreggiate le chiome restano basse e strette, per non coprire la visuale.
    const k=covered(tx,tz,null,13)?0.62:1;
    // Gli alberi giovani a bordo strada si abbattono; gli altri fermano il taxi.
    const young=k<1&&!covered(tx,tz,null,1)?crash.unit("alberello",tx,tz,0,{h:18}):null;
    if(!young&&!covered(tx,tz,null,1))crash.unit("albero",tx,tz,0);
    const turn=(hash%31)/5,leaf=LEAVES[(hash>>3)%LEAVES.length],tall=1+s*.04;
    if(type===1||type===2)addTree("cipresso",tx,tz,k,cypressMat,turn,young,tall);
    else if(k<1)addTree("giovane",tx,tz,.82+s*.03,leaf,turn,young,tall);
    else addTree(type<6?(hash>>5)&1?"platano":"platano2":"tiglio",tx,tz,.92+s*.03,leaf,turn,young,tall);
  }
  yield;
  // Vetrine in legno e tende: una per ogni negozio della zona.
  for(const a of stores){
    const seed=Math.abs(a.seed),out=a.yaw+(a.side<0?Math.PI:0),first=fittings.length;
    fit("vetrina",a.x,0,a.z,out,SHOP_HEX[seed%SHOP_HEX.length],a.sw/8);
    if(a.h>19&&seed%3!==0){ // portafinestra sopra il negozio (js/extreme.js), con balcone e persiane
      const at=u=>[a.x+Math.cos(out)*u,a.z-Math.sin(out)*u];
      fit("balcone",a.x,15.1,a.z,out,"#ffffff",Math.max(1.1,a.sw/6.4));
      for(const e of [-1,1]){fit("persiana",...[at(e*2.9)].map(([X,Z])=>[X,15.38,Z])[0],out,seed%2?"#2f4a3e":"#6e4338",1.1,1.45);const [X,Z]=at(e*1.9);fit("fioriera",X+Math.sin(out)*1.15,12.95,Z+Math.cos(out)*1.15,out,e>0?"#d8323f":"#e8659c",.95);}
    }
    if(!a.portico&&seed%11!==1)fit("tenda",a.x,0,a.z,out,AWNING_HEX[(seed>>1)%4],(a.sw+.6)/9);
    for(let i=first;i<fittings.length;i++)fittings[i].shop=a; // si toglie tutto insieme se lì c'è un locale vero
  }
  // Finestre e segnaletica condividono geometria/materiali: un draw call per gruppo.
  const batches=new Map(), rest=[];
  // Alberi: da lontano diventano impostori (js/lod3d.js).
  const alberi=new Map();
  for(const [nome,g] of Object.entries(ALBERI)){const m=/^(.*)_(tronco|chioma)_b$/.exec(nome);if(m)alberi.set(g,{tipo:m[2],tronco:ALBERI[m[1]+"_tronco_b"]});}
  for(const mesh of [...city.children,...cityBoxes]) {
    if(!shared.has(mesh.geometry)) { rest.push(mesh); continue; }
    const key=mesh.material.uuid+mesh.geometry.uuid+mesh.castShadow;
    if(!batches.has(key)) batches.set(key,[]);
    batches.get(key).push(mesh);
  }
  cityBoxes=null;
  city.children.length=0;
  for(const mesh of rest) city.children.push(mesh);
  const transform=new THREE.Matrix4(),rotation=new THREE.Quaternion();
  // Gruppi pesanti divisi in zone: quelle fuori dall'inquadratura (e dalle ombre) si saltano per intero.
  const heavy=[];
  for(const meshes of batches.values()){
    const g=meshes[0].geometry,tris=(g.index?g.index.count:g.attributes.position.count)/3*meshes.length;
    const perLod=alberi.has(g);
    if(!perLod&&(tris<(MOBILE?14000:24000)||meshes[0].material===curbMat)){heavy.push(meshes);continue;}
    const cells=new Map();
    for(const m of meshes){const k=Math.floor((m.position.x-x)/ZONE+.5)*64+Math.floor((m.position.z-z)/ZONE+.5);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(m);}
    heavy.push(...cells.values());
  }
  for(const meshes of heavy) {
    const first=meshes[0], batch=new THREE.InstancedMesh(first.material===trunkMat&&first.geometry===sharedBox?trunkGeometry:first.geometry,first.material,meshes.length);
    batch.castShadow=first.castShadow; batch.receiveShadow=true;
    if (first.material === curbMat && !batch.castShadow) batch.userData.sides = meshes.map(mesh => mesh.userData.side);
    meshes.forEach((mesh,i)=>{
      rotation.setFromEuler(mesh.rotation);
      transform.compose(mesh.position,rotation,mesh.scale);
      if(mesh.level!==undefined)levelInstance(transform,mesh.level);
      batch.setMatrixAt(i,transform);
      if(mesh.isObject3D)mesh.parent=null;
      const part=mesh.userData.prop;
      if(part)part.p.parts.push({batch,index:i,local:part.local});
    });
    batch.computeBoundingSphere(); city.add(batch);
    const albero=alberi.get(first.geometry);
    if(albero){
      const cx=x+Math.floor((first.position.x-x)/ZONE+.5)*ZONE,cz=z+Math.floor((first.position.z-z)/ZONE+.5)*ZONE;
      // Solo i gruppi divisi per zona: quelli sparsi per la città restano sempre visibili.
      if(meshes.every(m=>Math.abs(m.position.x-cx)<=ZONE/2+1&&Math.abs(m.position.z-cz)<=ZONE/2+1))
        batch.userData.lod={tipo:albero.tipo,base:first.geometry,tronco:albero.tronco,x:cx,z:cz};
    }
    if(first.geometry===casing)noReflectMeshes.push(batch); // nelle pozzanghere le cornici non si distinguono
    yield;
  }
  // Unisce le superfici statiche per materiale, evitando centinaia di draw call.
  const surfaces=new Map(), instanced=[];
  for(const mesh of city.children) {
    if(mesh.isInstancedMesh) { instanced.push(mesh); continue; }
    mesh.updateMatrixWorld(true);
    const key=mesh.material.uuid;
    if(!surfaces.has(key)) surfaces.set(key,[]);
    surfaces.get(key).push(mesh);
  }
  city.children.length=0;
  for(const mesh of instanced) city.children.push(mesh);
  for(const meshes of surfaces.values()) {
    const copies=meshes.map(mesh=>{
      const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      if(!mesh.userData.flat) return geo;
      const fine=tessellate(geo,16,nearHill); geo.dispose(); return fine;
    });
    const merged=new THREE.BufferGeometry();
    for(const attribute of ["position","normal","uv"]) {
      if(!copies.every(geo=>geo.getAttribute(attribute))) continue;
      const size=copies[0].getAttribute(attribute).itemSize;
      const array=new Float32Array(copies.reduce((sum,geo)=>sum+geo.getAttribute(attribute).array.length,0));
      let offset=0;
      for(const geo of copies) {const data=geo.getAttribute(attribute).array;array.set(data,offset);offset+=data.length;}
      merged.setAttribute(attribute,new THREE.BufferAttribute(array,size));
    }
    merged.computeBoundingSphere();
    const batch=new THREE.Mesh(merged,meshes[0].material);
    batch.castShadow=meshes.some(mesh=>mesh.castShadow);batch.receiveShadow=true;
    if (meshes[0].material === roadMat) noReflectMeshes.push(batch);
    meshes.forEach(mesh=>{mesh.parent=null;mesh.geometry.dispose();});
    copies.forEach(geo=>geo.dispose());city.add(batch);
    yield;
  }
}
// ===== Costruzione a fette =====
// La città nuova nasce in un gruppo non ancora in scena, qualche millisecondo a fotogramma; la vecchia resta
// visibile (con i suoi elenchi di auto, lampioni, portici ecc.) e viene sostituita in un colpo solo alla fine.
const CITY_SLICE_MS = 5;
let cityJob = null;
function cityLists() { return [lampPools, parkedCars, neonPools, noReflectMeshes, roadDetails, occluders, benches, stores, fittings, props, lights]; }
function cityMaps() { const m = window.GttMobility; return [arcades, m.stops, m.bays, m.walks]; }
// Scambia il contenuto di elenchi e mappe fra quelli "vivi" e quelli del lavoro in corso.
function swapCity(job) {
  cityLists().forEach((live, n) => {
    const other = job.lists[n], keep = live.slice();
    live.length = 0; for (const v of other) live.push(v);
    job.lists[n] = keep;
  });
  cityMaps().forEach((live, n) => {
    const other = job.maps[n], keep = [...live];
    live.clear();
    if (live instanceof Set) for (const v of other) live.add(v); else for (const [k, v] of other) live.set(k, v);
    job.maps[n] = keep;
  });
  [city, job.group] = [job.group, city];
  [cityBoxes, job.boxes] = [job.boxes, cityBoxes];
}
function disposeTree(root, shared) {
  root.traverse(o => {
    if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
}
function newCityJob(x, z) {
  return { x, z, steps: citySteps(x, z), group: new THREE.Group(), boxes: null,
    lists: cityLists().map(() => []), maps: cityMaps().map(() => []) };
}
function cancelCityJob() {
  if (!cityJob) return;
  disposeTree(cityJob.group, new Set(SHARED_GEOMETRIES()));
  cityJob = null;
}
// Esegue il lavoro per al massimo "budget" millisecondi; quando ha finito mette in scena la città nuova.
function runCityJob(job, budget) {
  const t0 = performance.now();
  let done = false;
  swapCity(job);
  try {
    do { done = job.steps.next().done; } while (!done && performance.now() - t0 < budget);
  } finally {
    swapCity(job);
  }
  if (done) commitCity(job);
}
function commitCity(job) {
  const shared = new Set(SHARED_GEOMETRIES());
  cityDetails?.restore();
  raisedPavement = null;
  for (const child of [...city.children]) { disposeTree(child, shared); city.remove(child); }
  for (const child of [...job.group.children]) city.add(child);
  swapCity(job); [city, job.group] = [job.group, city]; [cityBoxes, job.boxes] = [job.boxes, cityBoxes];
  centerX = job.x; centerY = job.z;
  cutLedra(job.x, job.z);
  parkedMoving.clear(); parkedSmoking.clear(); parkedDirty = true;
  // Mezzi lasciati dal giocatore mentre si costruiva.
  if (G.run?.free) for (const a of G.run.free.left.values())
    if (Math.hypot(a.x - job.x, a.z - job.z) < localRadius && parkedCars.length < PARKED_MAX && !parkedCars.includes(a)) parkedCars.push(a);
  suburbs.commit(job.x, job.z);
  crash.index();
  updatePavement();
  updateCityDetails();
  updateGroundProps();
  for (const child of city.children) freeze(child); // la città non si muove più
}
// Costruzione immediata: primo avvio e spostamenti istantanei (nuovo turno, teletrasporto).
function buildCity(x, z) {
  cancelCityJob();
  runCityJob(newCityJob(x, z), Infinity);
}
// Chiamata a ogni fotogramma.
function streamCity(x, z) {
  const limit = MOBILE ? 420 : 700, d = Math.hypot(x - centerX, z - centerY);
  if (!(d < limit * 1.7)) { buildCity(x, z); return; }           // salto lungo: serve subito
  if (!cityJob && d > limit * 0.8) cityJob = newCityJob(x, z);    // si parte un po' prima
  if (!cityJob) return;
  const job = cityJob;
  try { runCityJob(job, CITY_SLICE_MS); }
  catch (error) { console.error("Costruzione città:", error); cancelCityJob(); buildCity(x, z); return; }
  if (job.done || centerX === job.x && centerY === job.z) cityJob = null;
}
const trafficCarPaints = [];
const paintCache = new Map();
function carPaint(color) {
  if (!paintCache.has(color)) {
    const paint = mat(color, { roughness: 0.28, metalness: 0.28 });
    paintCache.set(color, paint); trafficCarPaints.push(paint);
  }
  return paintCache.get(color);
}
// Fonde le parti di un veicolo per materiale: una decina di draw call invece di quaranta.
function bakeCar(group) {
  group.updateMatrixWorld(true);
  const byMat = new Map();
  group.traverse(o => { if (o.isMesh) { if (!byMat.has(o.material)) byMat.set(o.material, []); byMat.get(o.material).push(o); } });
  const merged = [];
  for (const [material, meshes] of byMat) {
    const copies = meshes.map(o => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld));
    const geo = new THREE.BufferGeometry();
    for (const key of ["position", "normal", "uv"]) {
      const array = new Float32Array(copies.reduce((sum, g) => sum + g.getAttribute(key).array.length, 0));
      let offset = 0;
      for (const g of copies) { array.set(g.getAttribute(key).array, offset); offset += g.getAttribute(key).array.length; }
      geo.setAttribute(key, new THREE.BufferAttribute(array, copies[0].getAttribute(key).itemSize));
    }
    const mesh = new THREE.Mesh(geo, material); mesh.castShadow = true; mesh.receiveShadow = true; merged.push(mesh);
    meshes.forEach(o => { if (o.geometry !== sharedBox) o.geometry.dispose(); });
    copies.forEach(g => g.dispose());
  }
  group.clear(); group.add(...merged);
}
function car(color, taxi = false, type = "sedan", simple=false) {
  const group = rigid(new THREE.Group()), body=new THREE.Group(), paint=carPaint(color);
  group.add(body);
  function shell(points,width,material) {
    const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:0.25,bevelThickness:0.25});
    geo.translate(0,0,-width/2);
    const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;body.add(mesh);
  }
  let end=10.4, axle=6.5;
  if(type==="city") {
    end=8.2; axle=5.2;
    shell([[-7.8,2],[-7.8,5.8],[4,5.8],[8,4.6],[8.2,2.3]],8.4,paint);
    shell([[-7.2,5.8],[-6.4,9.6],[1.4,9.6],[4.6,5.8]],7.2,glass);
    box(body,paint,-2.5,9.9,0,8.4,0.7,7.6);
    for(const side of [-1,1]) box(body,paint,-2.6,7.7,side*3.7,0.7,3.8,0.3);
  } else if(type==="van") {
    end=10.8; axle=6.8;
    shell([[-10.6,2.2],[-10.6,6],[9,6],[10.8,4.4],[10.8,2.4]],9,paint);
    shell([[-10.6,5.8],[-10.6,12.6],[3,12.6],[3,5.8]],9,paint);
    shell([[3.4,5.8],[3.4,11],[6,11],[9,5.8]],8,glass);
    box(body,paint,4.6,11.3,0,3,0.6,8.4);
  } else if(type==="bus") {
    end=15; axle=10;
    shell([[-15,2.4],[-15,6.4],[15,6.4],[15,2.4]],10,paint);
    shell([[-14.6,6.4],[-14.6,11.6],[13.6,11.6],[14.8,6.4]],9.6,glass);
    box(body,paint,-0.4,12.4,0,29.6,1.6,10.2);
    for(let x=-14.4;x<=13;x+=5.5) box(body,paint,x,9,0,0.7,5.4,10.1);
    box(body,trimMat,0,4.9,0,30.2,0.8,10.4);
  } else {
    shell([[-10,2],[-10,4.5],[-7,5.5],[5,5.5],[10,4.5],[10.5,2.5]],8.5,paint);
    shell([[-6,5],[-3.8,8.8],[1.6,8.8],[5.3,5]],7,glass);
    box(body,paint,-1.1,9.1,0,5.8,0.6,7.3);
    for(const side of [-1,1]) {
      box(body,paint,-1,6.9,side*3.65,0.5,3.8,0.4);
      box(body,chrome,-2.5,4.9,side*4.4,1.4,0.3,0.3);
      box(body,paint,3.6,5.8,side*5,1.8,1,1.1);
      box(body,metalMat,0,2.2,side*4.4,14,0.5,0.4);
    }
  }
  box(body,chrome,end,2.7,0,0.5,0.9,8);
  box(body,chrome,-end,2.7,0,0.5,0.9,8);
  box(body,trimMat,-end-0.3,3.7,0,0.2,1,2.7);
  for(const x of [-axle,axle]) for(const z of [-4.6,4.6]) {
    const tire=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,1.5,14),rubber);
    tire.rotation.x=Math.PI/2;tire.position.set(x,2.2,z);body.add(tire);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,1.6,10),chrome);
    hub.rotation.x=Math.PI/2;hub.position.set(x,2.2,z);body.add(hub);
  }
  for(const z of [-3,3]) {
    box(body,lampMat,end+0.1,4.2,z,0.5,1.1,2);
    box(body,tailMat,-end-0.1,4.2,z,0.5,1.1,2);
  }
  if(taxi) {
    box(body,lampMat,-1,10,0,3.8,1.3,2.6);
    for(const side of [-1,1]) for(let i=0;i<9;i++) {
      box(body,i%2?trimMat:metalMat,-5+i*1.1,4,side*4.55,1.05,0.65,0.08);
    }
  }
  bakeCar(body);
  group.scale.setScalar(CAR_SCALE);
  scene.add(group);
  if(!simple){ // bus, camion e mezzi di soccorso vengono dai modelli Rgsdev; se non caricano restano le forme costruite qui
    const kind=taxi?"taxi":color==="#eef2f5"?"police":type;
    dressCar(group,kind,kind==="police"?null:color,body,carCount++);
  }
  return group;
}
let carCount=0;
let lastVf=0;
const susp={pitch:0,pv:0,roll:0,rv:0,aLong:0,omega:0,lastAngle:null};
// Segni delle gomme sull'asfalto (gli stessi della simulazione).
const fxAcc={d:0,b:0,u:0};
const skidGeo=new THREE.PlaneGeometry(1,1); skidGeo.rotateX(-Math.PI/2);
const skidMesh=new THREE.InstancedMesh(skidGeo,new THREE.MeshBasicMaterial({color:"#07080a",transparent:true,opacity:0.5,depthWrite:false}),420);
skidMesh.count=0; skidMesh.frustumCulled=false; skidMesh.renderOrder=1;
const skidDummy=new THREE.Object3D();
let skidAdded=false;
function updateSkids() {
  if(!skidAdded) { scene.add(skidMesh); skidAdded=true; }
  const n=Math.min(G.skids.length,420);
  for(let i=0;i<n;i++) {
    const k=G.skids[i];
    skidDummy.position.set((k.x1+k.x2)/2,0.66,(k.y1+k.y2)/2);
    skidDummy.rotation.set(0,-Math.atan2(k.y2-k.y1,k.x2-k.x1),0);
    skidDummy.scale.set(Math.hypot(k.x2-k.x1,k.y2-k.y1)+0.4,1,1.1);
    skidDummy.updateMatrix(); skidMesh.setMatrixAt(i,skidDummy.matrix);
  }
  skidMesh.count=n; skidMesh.instanceMatrix.needsUpdate=true;
}
let fugitiveCar=null;
function updateFugitive() {
  const q=G.fugitive;
  if(!q) { if(fugitiveCar) fugitiveCar.visible=false; return; }
  if(!fugitiveCar) fugitiveCar=car("#15161a");
  fugitiveCar.visible=true; fugitiveCar.position.set(q.x,0.5,q.y); fugitiveCar.rotation.y=-q.angle;
}
const rivalCars=[];
const TRAFFIC_COLORS=["#c9534c","#4a7cc4","#43935f","#d3cec2","#d48a3a","#8468a8","#a8524b","#4a9a96","#c6b355"];
// Ogni auto della simulazione tiene il proprio modello finché esiste; i modelli liberi si riusano.
const trafficMeshes=new Map(), freeCars=new Map();
let policeCar=null; const policeCars=new Map();
function updatePoliceCar() {
  const q=G.police;
  if(!q) { if(policeCar) policeCar.visible=false; return; }
  const model=q.model||"police"; // chi insegue (polizia, carabinieri) o la polizia locale delle multe
  if(policeCar&&policeCar!==policeCars.get(model))policeCar.visible=false;
  policeCar=policeCars.get(model);
  if(!policeCar) {
    policeCars.set(model,policeCar=car(q.model?"#eef3f5":"#eef2f5",false,q.model||"sedan"));
    policeCar.userData.flash=.32; // si accende la barra del modello
  }
  policeCar.visible=true; policeCar.position.set(q.x,0.5+(q.lift||0),q.y); policeCar.rotation.y=-q.angle;
}
// Auto annerita da un'esplosione: copie scure dei materiali, create una volta sola e condivise.
const burntMaterials=new WeakMap();
function burnt(material){
  if(!burntMaterials.has(material)){
    const b=material.clone();
    if(b.color)b.color.multiplyScalar(.13);
    if(b.emissive){b.emissive.set(0);b.emissiveMap=null;}
    b.roughness=.95;b.metalness=.1;b.envMapIntensity=.25;
    b.onBeforeCompile=material.onBeforeCompile;
    b.customProgramCacheKey=()=>material.customProgramCacheKey()+":bruciata";
    b.userData.burnt=true;burntMaterials.set(material,b);
  }
  return burntMaterials.get(material);
}
function setBurnt(root,on){
  if(!on&&!root.userData.burnt)return;
  root.userData.burnt=on;
  root.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material))return;
    if(on&&!o.material.userData.burnt){o.userData.clean=o.material;o.material=burnt(o.material);}
    else if(!on&&o.material.userData.burnt&&o.userData.clean)o.material=o.userData.clean;
  });
}
// Mezzo del traffico rubato in guida libera: il modello passa al giocatore e poi resta dove lo lascia.
function takeTraffic(c){
  const entry=trafficMeshes.get(c),i=G.traffic.indexOf(c);
  if(!entry||i<0)return null;
  trafficMeshes.delete(c);G.traffic.splice(i,1);return entry;
}
function giveTraffic(c,entry){trafficMeshes.set(c,entry);G.traffic.push(c);}
function dropTraffic(entry){
  entry.mesh.visible=false;setBurnt(entry.mesh,false);
  if(!freeCars.has(entry.key))freeCars.set(entry.key,[]);
  freeCars.get(entry.key).push(entry.mesh);
}
function updateTrafficCars() {
  beamN=0;
  const alive=new Set(G.traffic);
  for(const [c,entry] of trafficMeshes) if(!alive.has(c)) {
    entry.mesh.visible=false; setBurnt(entry.mesh,false); trafficMeshes.delete(c);
    if(!freeCars.has(entry.key)) freeCars.set(entry.key,[]);
    freeCars.get(entry.key).push(entry.mesh);
  }
  for(const c of G.traffic) {
    let entry=trafficMeshes.get(c);
    if(!entry) {
      const roll=Math.random();
      const wide=c.road.w>=21;
      const service=c.routeBus;
      const type=c.kind?c.kind:service?"bus":c.localCar?(c.bay?"city":"sedan"):roll<0.22?"sedan":roll<0.36?"city":roll<0.46?"suv":roll<0.55?"hatch":roll<0.59?"pickup":roll<0.66?"sports":roll<0.74?"van":roll<0.83&&wide?"truck":roll<0.845&&wide?"bus":roll<0.9?"city":roll<0.92?"ambulance":roll<0.93?"fire":"city";
      const color=type==="van"&&roll<0.7?"#e4e1d8":TRAFFIC_COLORS[c.color%TRAFFIC_COLORS.length];
      const patrol=!c.kind&&!service&&!c.localCar&&type==="sedan"&&Math.random()<.16?[...CHASERS,"gdf_defender"][Math.random()*5|0]:null; // qualche pattuglia in giro
      const key=patrol||type+color;
      entry={key,type,mesh:freeCars.get(key)?.pop()||car(patrol?"#eef3f5":color,false,patrol||type)};
      entry.mesh.userData.flash=type==="ambulance"||type==="fire"?.4:0; // in servizio: lampeggiante acceso
      trafficMeshes.set(c,entry);
    }
    entry.mesh.userData.dent=c.dent;
    setBurnt(entry.mesh,!!c.burnt);
    entry.mesh.userData.parked=!!(c.parked||c.abandoned);
    entry.mesh.userData.indicator=c.signal||0;
    entry.mesh.visible=!c.hide; entry.mesh.position.set(c.x,0.5+(c.lift||0),c.y); entry.mesh.rotation.y=-c.angle;
    if(!entry.mesh.userData.parked)addBeam(c.x,c.y,c.angle,c.lift);
  }
}
// Taxi 3D originale, ispirato a un SUV compatto bianco (Nissan X-Trail 2025).
// Geometria low-poly costruita a mano: nessuna foto o scansione usata come modello.
function buildTaxi() {
  const group=rigid(new THREE.Group()), body=new THREE.Group(); group.add(body);
  const paint=mat("#f5f3ed",{roughness:0.34,metalness:0.12});
  const alloy=mat("#e4e8ea",{roughness:0.32,metalness:0.2});
  const darkTrim=mat("#2a2e32",{roughness:0.72});
  const brakeMat=mat("#b91f18",{emissive:"#ff2618",emissiveIntensity:0.25});
  const headMat=mat("#fff7dc",{emissive:"#fff2c6",emissiveIntensity:1});
  const amberMat=mat("#ffcf4a",{emissive:"#ffc22e",emissiveIntensity:0.9});
  const plateMat=mat("#efeee6",{roughness:0.55});
  function shapeMesh(points,width,material,bevel=0.32) {
    const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:bevel,bevelThickness:bevel});
    geo.translate(0,0,-width/2);
    const mesh=new THREE.Mesh(geo,material);
    mesh.castShadow=true;mesh.receiveShadow=true;body.add(mesh);return mesh;
  }
  // Carrozzeria bassa: cofano alto, coda verticale da SUV.
  shapeMesh([
    [9.9,2.2],[10.7,3.2],[10.8,5.0],[10.2,6.15],[6.4,6.2],
    [-10.5,6.2],[-10.7,4.6],[-10.5,2.6],[-9.6,2.2],
  ],8.2,paint,0.35);
  // Abitacolo vetrato continuo; i montanti vengono sovrapposti dopo.
  shapeMesh([
    [-9.6,6.3],[-9.1,9.2],[-7.6,9.8],[3.0,9.8],[5.4,8.5],[6.3,6.3],
  ],7.2,glass,0.18);
  // Tetto, cornice superiore e barre portatutto in tinta carrozzeria.
  box(body,paint,-2.3,9.86,0,11.0,0.34,7.3);
  for(const side of [-1,1]) {
    box(body,paint,-2.3,9.7,side*3.65,10.9,0.3,0.32);
    box(body,darkTrim,-2.3,10.16,side*2.95,9.5,0.18,0.22);
    box(body,paint,-2.2,6.32,side*4.42,16.8,0.36,0.14);
    // Montanti A, B, C e D.
    const a=box(body,paint,5.82,7.42,side*3.82,2.65,0.44,0.3);
    a.rotation.z=Math.atan2(2.2,-0.9);
    box(body,paint,-0.9,7.85,side*3.82,0.6,3.55,0.3);
    box(body,paint,-6.3,7.85,side*3.82,0.7,3.5,0.3);
    const d=box(body,paint,-9.35,7.72,side*3.82,0.55,3.25,0.3);
    d.rotation.z=Math.atan2(2.9,0.5)-Math.PI/2;
    // Maniglie e cuciture delle portiere.
    box(body,chrome,-4.5,5.95,side*4.47,1.15,0.26,0.18);
    box(body,chrome,1.5,5.95,side*4.47,1.15,0.26,0.18);
    box(body,darkTrim,-2.6,4.1,side*4.46,0.07,3.7,0.1);
    box(body,darkTrim,3.4,4.1,side*4.46,0.07,3.7,0.1);
    // Passaruota in plastica scura.
    const arch=new THREE.Mesh(new THREE.TorusGeometry(2.55,0.34,7,14,Math.PI),darkTrim);
    arch.position.set(-6.6,2.2,side*4.28);body.add(arch);
    const arch2=arch.clone();arch2.position.x=6.6;body.add(arch2);
    // Minigonna laterale.
    box(body,darkTrim,0,1.95,side*4.32,8.4,0.5,0.3);
    // Specchietto.
    box(body,paint,4.7,7.05,side*4.78,1.05,0.62,0.42);
    box(body,glass,4.7,7.05,side*5.0,0.8,0.44,0.06);
  }
  // Cofano con nervature e tergicristalli alla base del parabrezza.
  box(body,paint,8.2,6.3,0,4.4,0.22,7.35);
  for(const side of [-1,1]) box(body,paint,8.2,6.44,side*1.85,4.2,0.08,0.2);
  // Tergicristalli animati quando piove: perno sul vetro, paletta che spazza il parabrezza.
  const wipers=[];
  for(const side of [-1,1]) {
    const tilt=new THREE.Group();
    tilt.position.set(6.24,6.6,side*1.2); tilt.rotation.z=0.39; body.add(tilt);
    const sweep=new THREE.Group(); tilt.add(sweep);
    const arm=box(sweep,darkTrim,0,1.02,0,0.08,2.05,0.1);
    arm.castShadow=false;
    const pivot=box(sweep,metalMat,0,0.05,0,0.2,0.22,0.2);
    pivot.castShadow=false;
    wipers.push(sweep);
  }
  // Fari, calandra, paraurti e protezioni frontali (sul piano frontale a x≈11,15).
  box(body,headMat,11.15,5.45,-3.05,0.3,0.8,1.9);
  box(body,headMat,11.15,5.45,3.05,0.3,0.8,1.9);
  box(body,darkTrim,11.2,4.55,0,0.16,1.3,4.5);
  for(let i=-1;i<=1;i++) box(body,alloy,11.3,4.55+i*0.42,0,0.1,0.15,4.35);
  box(body,darkTrim,11.1,2.95,0,0.5,1.2,8.2);
  box(body,alloy,11.37,2.45,0,0.22,0.28,3.9);
  box(body,headMat,11.32,3.55,-3.05,0.12,0.3,0.55);
  box(body,headMat,11.32,3.55,3.05,0.12,0.3,0.55);
  box(body,plateMat,11.38,3.2,0,0.1,0.5,1.6);
  // Fari posteriori verticali e paraurti.
  box(body,brakeMat,-11.05,5.35,-3.2,0.28,1.25,1.45);
  box(body,brakeMat,-11.05,5.35,3.2,0.28,1.25,1.45);
  box(body,darkTrim,-11.05,2.95,0,0.5,1.15,8.2);
  box(body,alloy,-11.32,2.45,0,0.22,0.26,3.7);
  box(body,plateMat,-11.35,3.2,0,0.1,0.5,1.6);
  box(body,paint,-8.05,9.98,0,1.6,0.18,6.6); // spoiler sul tetto
  // Ruote con cerchi a cinque razze.
  const wheelData=[];
  for(const x of [-6.6,6.6]) for(const z of [-4.15,4.15]) {
    const pivot=new THREE.Group();pivot.position.set(x,2.25,z);group.add(pivot);
    const wheel=new THREE.Group();pivot.add(wheel);
    const tire=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,1.65,22),rubber);
    tire.rotation.x=Math.PI/2;tire.castShadow=true;wheel.add(tire);
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,1.7,18),alloy);
    rim.rotation.x=Math.PI/2;wheel.add(rim);
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(1.12,1.12,1.76,16),metalMat);
    disc.rotation.x=Math.PI/2;wheel.add(disc);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,1.84,12),alloy);
    hub.rotation.x=Math.PI/2;wheel.add(hub);
    for(let i=0;i<5;i++) {
      const spoke=box(wheel,alloy,0,0,Math.sign(z)*0.93,0.42,2.45,0.14);
      spoke.rotation.z=i*Math.PI/5;
    }
    wheelData.push({pivot,wheel,front:x>0});
  }
  // Insegna TAXI sul tetto, con testo leggibile da entrambi i lati.
  box(body,darkTrim,-1.7,10.12,0,2.7,0.28,1.55);
  box(body,amberMat,-1.7,10.72,0,2.45,0.92,1.35);
  const signCanvas=document.createElement("canvas");
  signCanvas.width=256;signCanvas.height=96;
  const signCtx=signCanvas.getContext("2d");
  signCtx.fillStyle="#fff6d5";signCtx.fillRect(0,0,256,96);
  signCtx.fillStyle="#20242a";signCtx.font="bold 62px Arial";signCtx.textAlign="center";signCtx.textBaseline="middle";
  signCtx.fillText("TAXI",128,50);
  const signTex=new THREE.CanvasTexture(signCanvas);signTex.colorSpace=THREE.SRGBColorSpace;
  for(const side of [-1,1]) {
    const plate=new THREE.Mesh(new THREE.PlaneGeometry(2.2,0.72),
      new THREE.MeshBasicMaterial({map:signTex}));
    plate.position.set(-1.7,10.72,side*0.69);
    if(side<0) plate.rotation.y=Math.PI;
    body.add(plate);
  }
  // Scritta sulle fiancate.
  const doorCanvas=document.createElement("canvas");
  doorCanvas.width=512;doorCanvas.height=160;
  const doorCtx=doorCanvas.getContext("2d");
  doorCtx.clearRect(0,0,512,160);
  doorCtx.fillStyle="#20242a";doorCtx.font="bold 108px Arial";doorCtx.textAlign="center";doorCtx.textBaseline="middle";
  doorCtx.fillText("TAXI",256,74);
  doorCtx.fillStyle="#8a6a1e";doorCtx.font="bold 30px Arial";doorCtx.fillText("UDINE",256,140);
  const doorTex=new THREE.CanvasTexture(doorCanvas);doorTex.colorSpace=THREE.SRGBColorSpace;
  for(const side of [-1,1]) {
    const decal=new THREE.Mesh(new THREE.PlaneGeometry(4.4,1.38),
      new THREE.MeshBasicMaterial({map:doorTex,transparent:true}));
    decal.position.set(-2.4,4.85,side*4.5);
    if(side<0) decal.rotation.y=Math.PI;
    body.add(decal);
  }
  group.userData={body,wheels:wheelData,brakeMat,roll:0,wipers,paint,alloy,darkTrim};
  scene.add(group);
  // La carrozzeria arrotondata sostituisce le forme squadrate qui sopra.
  for(const child of body.children) if(!wipers.some(w=>w.parent===child)) child.visible=false;
  for(const w of wheelData) w.pivot.visible=false;
  wheelData.length=0;
  const round=buildRoundTaxi({group,body,paint,glass,trim:darkTrim,chrome,rubber,brakeMat,headMat,amberMat,signTex,doorTex});
  wheelData.push(...round.wheels);
  // Tergicristalli riappoggiati sul parabrezza nuovo.
  for(const w of wipers) { w.parent.position.x=5.55; w.parent.position.y=6.6; w.parent.rotation.z=0.86; }
  group.userData.wheelRadius=round.radius;
  // Quando il modello è caricato sostituisce la carrozzeria disegnata (che resta di riserva).
  heroReady.then(()=>{
    const hero=dressHeroTaxi({group,brakeMat,amberMat,trim:darkTrim,signTex,doorTex});
    if(!hero) return;
    hero.holder.visible=true;
    // La carrozzeria scelta sta accanto alla berlina, nello stesso gruppo: si vede una sola delle due.
    const shell=new THREE.Group();shell.visible=body.visible;group.add(shell);shell.add(hero.holder);
    const models=new Map();let shown=null;
    const choose=async()=>{
      const id=window.GttScelte.taxi;
      try{if(id!=="classico"&&!models.has(id)){const m=await buildTaxiModel(id,{tint:hero.tint,brake:brakeMat});models.set(id,m);m.group.visible=false;shell.add(m.group);}}
      catch(error){console.warn("Taxi non caricato:",id,error);}
      if(id!==window.GttScelte.taxi)return;
      if(shown)shown.group.visible=false;
      shown=models.get(id)||null;hero.holder.visible=!shown;wheelData.length=0;
      if(shown){shown.group.visible=true;wheelData.push(...shown.wheels);group.userData.wheelRadius=shown.radius*CAR_SCALE;}
      else group.userData.wheelRadius=round.radius;
    };
    body.visible=false;
    for(const w of wheelData) w.pivot.visible=false;
    wheelData.length=0;
    group.userData.tint=hero.tint;
    // Rollio e beccheggio come prima, sul nuovo corpo vettura.
    group.userData.body=shell;
    window.addEventListener("gtt-taxi",choose);choose(); // dopo aver nascosto le ruote di riserva
  });
  return group;
}
const taxi=buildTaxi();
setCarQuality(quality === "ultra", quality !== "low");
setPeopleQuality(quality !== "low");
// Fari del taxi: un faretto che illumina la strada davanti, acceso solo di notte.
let beamPower=null; // intensità dei fari messa da parte mentre si è a piedi
const taxiBeam=new THREE.SpotLight("#fff1cc",0,320,0.6,0.7,0);
taxiBeam.position.set(6,5,0); taxi.add(taxiBeam); const taxiBeamTarget=new THREE.Object3D(); taxiBeamTarget.position.set(70,0,0); taxi.add(taxiBeamTarget); taxiBeam.target=taxiBeamTarget;
// Chiazze di luce dei fari di tutte le auto in vista (decalcomanie additive sull'asfalto).
const beamGeo=new THREE.PlaneGeometry(1,1); beamGeo.rotateX(-Math.PI/2);
const twinBeam=proceduralTexture(128,(ctx,s)=>{
  for(let i=0;i<s;i++){
    const t=i/s,spread=s*(.085+.28*t);
    const fade=Math.min(1,t*9)*(1-t)**1.5;
    for(const side of [-1,1]){
      const y=s*(.5+side*(.14+.025*t));
      const g=ctx.createLinearGradient(0,y-spread,0,y+spread);
      g.addColorStop(0,"rgba(255,230,178,0)");
      g.addColorStop(.5,`rgba(255,240,204,${fade*.81})`);
      g.addColorStop(1,"rgba(255,230,178,0)");
      ctx.fillStyle=g;ctx.fillRect(i,0,1,s);
    }
  }
});
const beamMesh=new THREE.InstancedMesh(beamGeo,new THREE.MeshBasicMaterial({map:twinBeam,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.8,toneMapped:false}),90);
beamMesh.count=0; beamMesh.frustumCulled=false; beamMesh.renderOrder=4; beamMesh.visible=false; scene.add(beamMesh);
const beamDummy=new THREE.Object3D(); let beamN=0;
function addBeam(x,z,angle,lift){
  if(!beamMesh.visible||beamN>=90) return;
  const reach=28;
  beamDummy.position.set(x+Math.cos(angle)*reach,0.9+(lift||0),z+Math.sin(angle)*reach); beamDummy.rotation.set(0,-angle,0); beamDummy.scale.set(40,1,19);
  beamDummy.updateMatrix(); beamMesh.setMatrixAt(beamN++,beamDummy.matrix);
}
taxi.scale.setScalar(CAR_SCALE);
// Ombra di contatto morbida sotto il taxi.
const blobTex=proceduralTexture(64,(ctx,s)=>{
  const g=ctx.createRadialGradient(s/2,s/2,4,s/2,s/2,s/2);
  g.addColorStop(0,"rgba(0,0,0,0.78)");g.addColorStop(0.62,"rgba(0,0,0,0.5)");g.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
});
const taxiShadow=new THREE.Mesh(new THREE.PlaneGeometry(31,17),new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,opacity:0.66}));
taxiShadow.rotation.x=-Math.PI/2;taxiShadow.position.set(0,0.15,0);taxiShadow.renderOrder=2;taxi.add(taxiShadow);
// Densità urbana istanziata: chiazze di luce dei lampioni (notte), auto parcheggiate e ombre di contatto.
const poolGeo = new THREE.PlaneGeometry(26, 26); poolGeo.rotateX(-Math.PI / 2);
const poolTex = proceduralTexture(128, (ctx, s) => {
  const c = s / 2;
  const g = ctx.createRadialGradient(c, c, 2, c, c, c);
  g.addColorStop(0, "rgba(255,226,170,0.95)");
  g.addColorStop(0.32, "rgba(255,188,110,0.5)");
  g.addColorStop(0.7, "rgba(255,150,70,0.13)");
  g.addColorStop(1, "rgba(255,140,60,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
});
const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, opacity: 0.62 });
const lampPoolMesh = new THREE.InstancedMesh(poolGeo, poolMat, 900);
lampPoolMesh.name="Luce dei lampioni";
lampPoolMesh.count = 0; lampPoolMesh.frustumCulled = false; lampPoolMesh.renderOrder = 3;
lampPoolMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
lampPoolMesh.visible = false;
scene.add(lampPoolMesh);
// Chiazze colorate delle insegne neon sui marciapiedi (solo di notte, additive).
const neonTex = proceduralTexture(96, (ctx, s) => {
  const c = s / 2;
  const g = ctx.createRadialGradient(c, c, 1, c, c, c);
  g.addColorStop(0, "rgba(255,255,255,0.96)");
  g.addColorStop(0.28, "rgba(255,255,255,0.56)");
  g.addColorStop(0.62, "rgba(255,255,255,0.17)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
});
const neonPoolGeo = new THREE.PlaneGeometry(27, 27); neonPoolGeo.rotateX(-Math.PI / 2);
const neonPoolMat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, opacity: 0 });
const NEON_MAX = 900;
const neonPoolMesh = new THREE.InstancedMesh(neonPoolGeo, neonPoolMat, NEON_MAX);
neonPoolMesh.count = 0; neonPoolMesh.frustumCulled = false; neonPoolMesh.renderOrder = 3;
neonPoolMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
neonPoolMesh.visible = false;
scene.add(neonPoolMesh);
const neonColor = new THREE.Color();
const carShadowGeo = new THREE.PlaneGeometry(25, 13.5); carShadowGeo.rotateX(-Math.PI / 2);
const carShadowMesh = new THREE.InstancedMesh(carShadowGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.58 }), PARKED_MAX);
carShadowMesh.frustumCulled = false; carShadowMesh.renderOrder = 2;
carShadowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(carShadowMesh);
// Tombini e caditoie: un solo draw call ciascuno, appoggiati sull'asfalto.
const ironTex = (draw, w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(2, 2); return t; };
const manholeTex = ironTex((g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = "#2a2c2e"; g.beginPath(); g.arc(w/2, h/2, w/2 - 1, 0, 7); g.fill();
  g.strokeStyle = "#5a5d60"; g.lineWidth = 3; g.beginPath(); g.arc(w/2, h/2, w/2 - 5, 0, 7); g.stroke();
  g.lineWidth = 2; g.strokeStyle = "#3d4043";
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(w*0.18, h/2 + i*h*0.11); g.lineTo(w*0.82, h/2 + i*h*0.11); g.stroke(); }
  g.beginPath(); g.arc(w/2, h/2, w*0.12, 0, 7); g.stroke();
}, 64, 64);
const grateTex = ironTex((g, w, h) => {
  g.fillStyle = "#1d1f21"; g.fillRect(0, 0, w, h); g.fillStyle = "#4d5154";
  for (let x = 6; x < w - 4; x += 8) g.fillRect(x, 5, 4, h - 10);
  g.strokeStyle = "#5f6366"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
}, 64, 32);
const ironMat = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.5, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false });
const manholeGeo = new THREE.CircleGeometry(1.7, 16); manholeGeo.rotateX(-Math.PI / 2);
const grateGeo = new THREE.PlaneGeometry(1, 1); grateGeo.rotateX(-Math.PI / 2);
const manholeMesh = new THREE.InstancedMesh(manholeGeo, ironMat(manholeTex), ROAD_DETAIL_MAX);
const grateMesh = new THREE.InstancedMesh(grateGeo, ironMat(grateTex), ROAD_DETAIL_MAX);
for (const m of [manholeMesh, grateMesh]) { m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.renderOrder = 1; scene.add(m); }
const parkedBodyMat = mat("#ffffff", { roughness: 0.32, metalness: 0.32, envMapIntensity: 0.95 });
const parkedBody = new THREE.InstancedMesh(sharedBox, parkedBodyMat, PARKED_MAX);
const parkedCabin = new THREE.InstancedMesh(sharedBox, glass, PARKED_MAX);
const parkedWheelGeo = new THREE.CylinderGeometry(2.1, 2.1, 1.5, 8); parkedWheelGeo.rotateX(Math.PI / 2);
const parkedWheel = new THREE.InstancedMesh(parkedWheelGeo, rubber, PARKED_MAX * 4);
for (const m of [parkedBody, parkedCabin, parkedWheel]) {
  m.count = 0; m.frustumCulled = false; m.receiveShadow = true;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(m);
}
parkedBody.castShadow = true; parkedCabin.castShadow = true;
const groundDummy = new THREE.Object3D();
const parkedColor = new THREE.Color();
function placeInstance(mesh, i, x, z, yaw, ox, oy, oz, sx, sy, sz, s = 1) {
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  groundDummy.position.set(x + (ox * c + oz * sn) * s, oy * s, z + (-ox * sn + oz * c) * s);
  groundDummy.rotation.set(0, yaw, 0);
  groundDummy.scale.set(sx * s, sy * s, sz * s);
  groundDummy.updateMatrix();
  mesh.setMatrixAt(i, groundDummy.matrix);
}
function updateGroundProps() {
  {
    const nd = Math.min(roadDetails.length >> 2, ROAD_DETAIL_MAX); let nm = 0, ng = 0;
    for (let i = 0; i < nd; i++) {
      const x = roadDetails[i*4], z = roadDetails[i*4+1], yaw = roadDetails[i*4+2];
      if (roadDetails[i*4+3]) placeInstance(grateMesh, ng++, x, z, yaw, 0, 0.26, 0, 7, 1, 2.6);
      else placeInstance(manholeMesh, nm++, x, z, yaw, 0, 0.26, 0, 1, 1, 1);
    }
    manholeMesh.count = nm; grateMesh.count = ng;
    manholeMesh.instanceMatrix.needsUpdate = grateMesh.instanceMatrix.needsUpdate = true;
  }
  const np = Math.min(lampPools.length >> 1, 900);
  for (let i = 0; i < np; i++) {
    const s = baked.covers(lampPools[i * 2], lampPools[i * 2 + 1]) ? 0 : 0.86 + ((i * 37) % 23) / 100;
    groundDummy.position.set(lampPools[i * 2], 0.5, lampPools[i * 2 + 1]);
    groundDummy.rotation.set(0, 0, 0);
    groundDummy.scale.set(s, 1, s);
    groundDummy.updateMatrix();
    lampPoolMesh.setMatrixAt(i, groundDummy.matrix);
  }
  lampPoolMesh.count = np; lampPoolMesh.instanceMatrix.needsUpdate = true;
  const nn = Math.min((neonPools.length / 3) | 0, NEON_MAX);
  for (let i = 0; i < nn; i++) {
    const s = baked.covers(neonPools[i * 3], neonPools[i * 3 + 1]) ? 0 : 0.82 + ((i * 29) % 21) / 70;
    groundDummy.position.set(neonPools[i * 3], 0.47, neonPools[i * 3 + 1]);
    groundDummy.rotation.set(0, 0, 0);
    groundDummy.scale.set(s, 1, s);
    groundDummy.updateMatrix();
    neonPoolMesh.setMatrixAt(i, groundDummy.matrix);
    neonPoolMesh.setColorAt(i, neonColor.set(SIGN_HEX[neonPools[i * 3 + 2] % SIGN_HEX.length]));
  }
  neonPoolMesh.count = nn; neonPoolMesh.instanceMatrix.needsUpdate = true;
  if (neonPoolMesh.instanceColor) neonPoolMesh.instanceColor.needsUpdate = true;
  const nc = Math.min(parkedCars.length, PARKED_MAX);
  for (let i = 0; i < nc; i++) {
    const pc = parkedCars[i], s = pc.s;
    placeInstance(carShadowMesh, i, pc.x, pc.z, pc.yaw, 0, 0.27, 0, 1, 1, 1, s);
    placeInstance(parkedBody, i, pc.x, pc.z, pc.yaw, 0, 3.75, 0, 19.6, 3.7, 8.5, s);
    placeInstance(parkedCabin, i, pc.x, pc.z, pc.yaw, -1.4, 6.7, 0, 10.8, 3.0, 7.0, s);
    for (let w = 0; w < 4; w++) {
      placeInstance(parkedWheel, i * 4 + w, pc.x, pc.z, pc.yaw, w < 2 ? -6.2 : 6.2, 2.15, w % 2 ? -4.15 : 4.15, 1, 1, 1, s);
    }
    parkedBody.setColorAt(i, parkedColor.set(PARKED_COLORS[pc.color]));
  }
  carShadowMesh.count = parkedBody.count = parkedCabin.count = nc;
  parkedWheel.count = nc * 4;
  carShadowMesh.instanceMatrix.needsUpdate = true;
  parkedBody.instanceMatrix.needsUpdate = true;
  parkedCabin.instanceMatrix.needsUpdate = true;
  parkedWheel.instanceMatrix.needsUpdate = true;
  if (parkedBody.instanceColor) parkedBody.instanceColor.needsUpdate = true;
  updateParkedModels(nc);
}
// Auto in sosta con i modelli del kit: un InstancedMesh per ogni modello e colore.
const parkedModels = new Map();
const turnParked = new THREE.Matrix4().makeRotationY(Math.PI/2);
let parkedReady = false;
modelsReady.then(() => {
  parkedReady = PARKED_MODELS.every(n => isLazy(n) || parkedGeometry(n));
  if (parkedReady) updateGroundPropsCars();
});
carsReady.then(() => trafficCarPaints.push(...carPaints));
carsReady.then(async () => { for (const n of [...CITY_CARS, ...Object.keys(PATROLS).filter(isLazy)]) { await loadLazy(n); parkedDirty = true; } });
function updateGroundPropsCars() { updateParkedModels(Math.min(parkedCars.length, PARKED_MAX)); }
// In Extreme separa il lotto lontano: fuori dalla cascata vicina bastano
// le ombre di contatto. Nel retrovisore conserva anche le auto alle spalle.
const PARKED_FAR2 = 1000 * 1000;
let parkedLodX = 1e9, parkedLodZ = 1e9;
const parkedDir=new THREE.Vector3(),lastParkedDir=new THREE.Vector3();
let parkedFov=0,parkedRear=false;
const _pcm = new THREE.Matrix4(), _pce = new THREE.Euler(0, 0, 0, "YZX"), _pcq = new THREE.Quaternion(), _pcp = new THREE.Vector3(), _pcs = new THREE.Vector3();
const _wh = new THREE.Color("#ffffff"), _dk = new THREE.Color("#2e2926"), _tint = new THREE.Color();
function placeParked(mesh, idx, pc) {
  const dmg = pc.dmg || 0;
  _pce.set(pc.roll || 0, pc.yaw, pc.pitch || 0, "YZX"); _pcq.setFromEuler(_pce);
  // Le auto urtate restano un po' storte: si alzano quanto basta perché le ruote più basse non finiscano sotto l'asfalto.
  _pcp.set(pc.x, (0.25 + 2.6 * Math.abs(pc.roll || 0) + 4.5 * Math.abs(pc.pitch || 0)) * pc.s, pc.z);
  _pcs.set(pc.s * (1 - 0.1 * dmg), pc.s, pc.s);
  rigidMatrix(_pcm.compose(_pcp, _pcq, _pcs),"suolo");
  if(mesh.userData.longitudinal)_pcm.multiply(turnParked);
  mesh.setMatrixAt(idx, _pcm);
  mesh.setColorAt(idx, _tint.copy(_wh).lerp(_dk, dmg * 0.6)); // più è danneggiata, più è scura e sporca
}
function updateParkedModels(nc) { parkedDirty = true; updateParkedLOD(); }
function updateParkedLOD() {
  if (!parkedReady) return;
  const cx = camera.position.x, cz = camera.position.z;
  const ultra=quality==="ultra";
  const optimize=extreme&&!MOBILE;
  // Media e Alta: modelli con texture vicino, colori per vertice solo in lontananza.
  const sharp=!ultra&&!MOBILE&&quality!=="low",fullRange=quality==="high"?105:75;
  const rear=cameraMode===3||!!director?.photo;
  const fov=camera.aspect*Math.tan(camera.fov*Math.PI/360);
  camera.getWorldDirection(parkedDir);
  if (!parkedDirty && Math.hypot(cx - parkedLodX, cz - parkedLodZ) < (optimize?8:ultra||sharp?18:MOBILE?14:45)
      && (!optimize||(parkedDir.dot(lastParkedDir)>.995&&Math.abs(fov-parkedFov)<.05&&rear===parkedRear))) return;
  lastParkedDir.copy(parkedDir);parkedFov=fov;parkedRear=rear;
  // Il cono include gli angoli dello schermo e un margine per rilievi, curve e riflessi.
  const cone=Math.cos(Math.atan(Math.hypot(fov,fov/camera.aspect))+.37);
  const near2=MOBILE?560**2:PARKED_FAR2;
  parkedDirty = false; parkedLodX = cx; parkedLodZ = cz;
  for (const m of parkedModels.values()) m.count = 0;
  let nm = 0;
  const n = Math.min(parkedCars.length, PARKED_MAX);
  for (let i = 0; i < n; i++) {
    const pc = parkedCars[i], dx = pc.x - cx, dz = pc.z - cz, d2 = dx * dx + dz * dz;
    if (d2 > PARKED_FAR2) continue;
    if (d2 < near2) {
      const model = PARKED_MODELS[pc.model];
      if (!parkedLoaded(model)) continue;
      const distant=optimize&&d2>230**2;
      if(distant&&!rear){
        const dy=4+Terrain.heightAt(pc.x,pc.z)-camera.position.y;
        const ahead=dx*parkedDir.x+dz*parkedDir.z;
        if(ahead+Math.abs(dy*parkedDir.y)<cone*Math.sqrt(d2+dy*dy))continue;
      }
      const full=ultra ? d2<(extreme?(pc.detailed?120:105):120)**2 : d2<(sharp?fullRange:85)**2&&(sharp||MOBILE);
      const mid=sharp&&d2<520**2;
      pc.detailed=full;
      const key=full?model+":full":distant?model+":far":optimize||mid?model+":mid":model;
      let mesh = parkedModels.get(key);
      if (!mesh) {
        mesh = full||optimize||mid?parkedDetail(model,PARKED_MAX,!full):new THREE.InstancedMesh(parkedGeometry(model), carMaterial, PARKED_MAX);
        mesh.name="Sosta "+key;
        mesh.receiveShadow = true; mesh.castShadow = !distant; mesh.frustumCulled = false; mesh.count = 0;
        parkedModels.set(key, mesh); scene.add(mesh);
      }
      placeParked(mesh, mesh.count, pc);
      mesh.count++;
    } else {
      const s = pc.s;
      placeInstance(parkedBody, nm, pc.x, pc.z, pc.yaw, 0, 3.75, 0, 19.6, 3.7, 8.5, s);
      placeInstance(parkedCabin, nm, pc.x, pc.z, pc.yaw, -1.4, 6.7, 0, 10.8, 3.0, 7.0, s);
      for (let w = 0; w < 4; w++) placeInstance(parkedWheel, nm * 4 + w, pc.x, pc.z, pc.yaw, w < 2 ? -6.2 : 6.2, 2.15, w % 2 ? -4.15 : 4.15, 1, 1, 1, s);
      parkedBody.setColorAt(nm, parkedColor.set(PARKED_COLORS[pc.color]).lerp(_dk, (pc.dmg || 0) * 0.6));
      nm++;
    }
  }
  parkedBody.count = parkedCabin.count = nm; parkedWheel.count = nm * 4;
  parkedBody.visible = parkedCabin.visible = parkedWheel.visible = nm > 0;
  parkedBody.castShadow = parkedCabin.castShadow = parkedWheel.castShadow = false;
  parkedBody.frustumCulled = parkedCabin.frustumCulled = parkedWheel.frustumCulled = false;
  parkedBody.instanceMatrix.needsUpdate = parkedCabin.instanceMatrix.needsUpdate = parkedWheel.instanceMatrix.needsUpdate = true;
  if (parkedBody.instanceColor) parkedBody.instanceColor.needsUpdate = true;
  for (const m of parkedModels.values()) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
// Dinamica delle auto in sosta urtate: scivolano, girano, sbattono contro muri e altre auto, e si fermano.
function wakeParked(i) { parkedMoving.add(i); parkedDirty = true; }
function updateParkedDyn(dt) {
  dt = Math.min(dt, 0.05);
  for (const i of parkedMoving) {
    const pc = parkedCars[i];
    if (!pc) { parkedMoving.delete(i); continue; }
    const sp = Math.hypot(pc.vx, pc.vz);
    if (sp < 1.5 && Math.abs(pc.w) < 0.15) { pc.vx = pc.vz = pc.w = 0; parkedMoving.delete(i); continue; }
    const k = Math.exp(-2.6 * dt); pc.vx *= k; pc.vz *= k; pc.w *= Math.exp(-3.4 * dt);
    if (sp > 0) { const dec = Math.min(sp, 50 * dt); pc.vx -= pc.vx / sp * dec; pc.vz -= pc.vz / sp * dec; }
    pc.x += pc.vx * dt; pc.z += pc.vz * dt; pc.yaw += pc.w * dt;
    // muri
    const hit = M.collideBuildings(pc.x, pc.z, 6.5);
    if (hit) {
      pc.x += hit.nx * hit.push; pc.z += hit.ny * hit.push;
      const vn = pc.vx * hit.nx + pc.vz * hit.ny;
      if (vn < 0) {
        pc.vx -= vn * hit.nx * 1.3; pc.vz -= vn * hit.ny * 1.3; pc.w *= 0.5;
        if (-vn > 30) { pc.dmg = Math.min(1, (pc.dmg || 0) + 0.06); fx.emitSparks(pc.x - hit.nx * 6, 3, pc.z - hit.ny * 6, 6, hit.nx, hit.ny, 40); }
      }
    }
    // altre auto in sosta: urto a catena
    for (let j = 0; j < parkedCars.length; j++) {
      if (j === i) continue;
      const o = parkedCars[j], dx = o.x - pc.x, dz = o.z - pc.z;
      if (dx > 13 || dx < -13 || dz > 13 || dz < -13) continue;
      const d = Math.hypot(dx, dz);
      if (d >= 12 || d < 0.01) continue;
      const nx = dx / d, nz = dz / d, rel = (pc.vx - o.vx) * nx + (pc.vz - o.vz) * nz, ov = 12 - d;
      if (rel > 0) {
        const J = rel * 0.55; o.vx += nx * J; o.vz += nz * J; pc.vx -= nx * J * 0.6; pc.vz -= nz * J * 0.6;
        o.vx = Math.max(-90, Math.min(90, o.vx)); o.vz = Math.max(-90, Math.min(90, o.vz));
        wakeParked(j);
        if (rel > 28) {
          o.dmg = Math.min(1, (o.dmg || 0) + 0.08); pc.dmg = Math.min(1, (pc.dmg || 0) + 0.08);
          fx.emitSparks(pc.x + nx * 6, 4, pc.z + nz * 6, 8, nx, nz, 45);
          fx.emitDebris(pc.x + nx * 6, 4, pc.z + nz * 6, 4, PARKED_COLORS[o.color], nx, nz, 30);
        }
      }
      o.x += nx * ov * 0.5; o.z += nz * ov * 0.5; pc.x -= nx * ov * 0.5; pc.z -= nz * ov * 0.5;
    }
    parkedDirty = true;
  }
  for (const i of parkedSmoking) {
    const pc = parkedCars[i];
    if (!pc) { parkedSmoking.delete(i); continue; }
    pc.smoke -= dt;
    if (pc.smoke <= 0) { parkedSmoking.delete(i); continue; }
    if (Math.random() < dt * (6 + 10 * (pc.dmg || 0))) fx.emitSmoke(pc.x + Math.cos(pc.yaw) * 6 * pc.s, 6, pc.z - Math.sin(pc.yaw) * 6 * pc.s, { size: 4, grow: 2.6, life: 2, up: 11, color: pc.dmg > 0.6 ? "#262628" : "#6d6d70", opacity: 0.55 });
  }
}
// Urto del taxi contro un'auto in sosta: danni a entrambe, scintille, frammenti, fumo.
function crashParked(i, pc, nx, ny, approach, cx, cy) {
  const res = T.carCrash ? T.carCrash({ impact: approach, x: cx, y: cy }) : 0;
  if (res === null) return; // urto troppo ravvicinato al precedente
  pc.dmg = Math.min(1, (pc.dmg || 0) + Math.min(0.5, Math.max(0.04, (approach - 24) / 230)));
  const lim = (v, m) => Math.max(-m, Math.min(m, v));
  pc.roll = lim((pc.roll || 0) + (Math.random() - 0.5) * 0.12 * (1 + approach / 90), 0.09);
  pc.pitch = lim((pc.pitch || 0) + (Math.random() - 0.5) * 0.1 * (1 + approach / 90), 0.05);
  if (pc.dmg > 0.28) { pc.smoke = 8 + pc.dmg * 8; parkedSmoking.add(i); }
  parkedDirty = true;
  const n = Math.min(28, 8 + approach / 6);
  fx.emitSparks(cx, 4, cy, Math.round(n), -nx, -ny, 55);
  fx.emitDebris(cx, 4, cy, Math.round(n * 0.7), PARKED_COLORS[pc.color], -nx, -ny, 36 + approach * 0.2);
  fx.emitDebris(cx, 4, cy, Math.round(n * 0.4), T.taxiColor ? T.taxiColor() : "#e8e8e8", nx, ny, 30 + approach * 0.2);
  for (let k = 0; k < 4; k++) fx.emitSmoke(cx, 3, cy, { size: 5, grow: 3, life: 1.1, up: 8, spread: 14, color: "#b8b3aa", opacity: 0.5 });
}
// Piccioni nelle piazze: becchettano per terra, se arriva il taxi o una persona di corsa si alzano in volo e poi tornano.
const pigeons={list:[],ready:false,parts:null};
function initPigeons(){
  const sites=(M.locs||[]).filter(l=>/piazza|giardin|duomo|castello|liberta|libertà|mercato|stazione/i.test(l.name||""));
  if(!sites.length) return;
  const N=Math.min(70,sites.length*9);
  const sph=new THREE.SphereGeometry(1,10,8), bx=sharedBox;
  const mk=(geo,color,count,extra={})=>{const m=new THREE.InstancedMesh(geo,mat(color,{roughness:0.8,...extra}),count);m.frustumCulled=false;m.count=0;scene.add(m);return m;};
  pigeons.parts={
    body:mk(sph,"#7b8490",N), head:mk(sph,"#6c7480",N), beak:mk(bx,"#c4b7a6",N), tail:mk(bx,"#4a5059",N), rump:mk(bx,"#e9e9e6",N),
    neckG:mk(sph,"#3d9a78",N,{metalness:0.45,roughness:0.35}), neckP:mk(sph,"#8a4a9a",N,{metalness:0.45,roughness:0.35}),
    leg:mk(bx,"#c9566a",N*2), eye:mk(sph,"#e8821a",N*2,{roughness:0.4}), wing:mk(bx,"#8e97a3",N*2), bar:mk(bx,"#444b55",N*2),
  };
  for(let i=0;i<N;i++){
    const c=sites[i%sites.length], a=Math.random()*6.283, r=12+Math.random()*40;
    let hx=c.x+Math.cos(a)*r, hz=c.y+Math.sin(a)*r;
    for(let k=0;k<8 && (M.isOnRoad(hx,hz,4)||M.collideBuildings(hx,hz,3));k++){ const a2=Math.random()*6.283, r2=8+Math.random()*60; hx=c.x+Math.cos(a2)*r2; hz=c.y+Math.sin(a2)*r2; }
    if(M.isOnRoad(hx,hz,4)||M.collideBuildings(hx,hz,3)) continue;
    pigeons.list.push({hx,hz,x:hx,z:hz,y:0.0,yaw:Math.random()*6.283,state:"peck",t:Math.random()*3,vx:0,vz:0,vy:0,ph:Math.random()*6,k:0.95+Math.random()*0.2});
  }
  pigeons.ready=true;
}
const _m=new THREE.Matrix4(),_b=new THREE.Matrix4(),_l=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3();
function put(mesh,i,px,py,pz,sx,sy,sz,rx=0,ry=0,rz=0){ _e.set(rx,ry,rz); _q.setFromEuler(_e); _l.compose(_p.set(px,py,pz),_q,_s.set(sx,sy,sz)); _m.multiplyMatrices(_b,_l); mesh.setMatrixAt(i,_m); }
function updatePigeons(dt,t){
  if(!pigeons.ready) return;
  const fp=onFootNow()&&bars3d&&bars3d.foot&&!bars3d.foot.inside?bars3d.foot:null, px=fp?fp.x:G.player.x, pz=fp?fp.y:G.player.y, cx=camera.position.x, cz=camera.position.z, fast=!onFootNow()&&Math.abs(G.player.speed||0)>30;
  let n=0;
  for(const b of pigeons.list){
    if(Math.abs(b.x-cx)>520||Math.abs(b.z-cz)>520) { b.state="peck"; b.x=b.hx; b.z=b.hz; b.y=0; continue; }
    const d=Math.hypot(b.x-px,b.z-pz);
    if(b.state==="peck"||b.state==="walk"){
      if(d<(fast?55:22)){ const a=Math.atan2(b.z-pz,b.x-px)+(Math.random()-0.5)*1.2; b.state="fly"; b.t=4+Math.random()*3; b.vx=Math.cos(a)*30; b.vz=Math.sin(a)*30; b.vy=22+Math.random()*10; b.yaw=a; }
      else { b.t-=dt; if(b.t<=0){ if(b.state==="peck"&&Math.random()<0.4){b.state="walk";b.yaw=Math.random()*6.283;b.t=0.6+Math.random();} else {b.state="peck";b.t=1+Math.random()*3;} }
             if(b.state==="walk"){ b.x+=Math.cos(b.yaw)*4*dt; b.z+=Math.sin(b.yaw)*4*dt; } }
    } else if(b.state==="fly"){
      b.t-=dt; b.x+=b.vx*dt; b.z+=b.vz*dt; b.y=Math.max(b.y+b.vy*dt,0); b.vy-=(b.y>24?18:4)*dt; if(b.vy<-3) b.vy=-3;
      if(b.t<=0){ b.state="back"; }
    } else { // back: tornano a casa e atterrano
      const dx=b.hx-b.x, dz=b.hz-b.z, dd=Math.hypot(dx,dz);
      if(d<28) { b.state="fly"; b.t=2; b.vx=(b.x-px)/(d||1)*28; b.vz=(b.z-pz)/(d||1)*28; b.vy=14; continue; }
      b.yaw=Math.atan2(dz,dx); b.x+=dx/(dd||1)*26*dt; b.z+=dz/(dd||1)*26*dt; b.y=Math.max(0,b.y-(dd<70?14:3)*dt);
      if(dd<3){b.state="peck";b.y=0;b.t=2;}
    }
    const air=b.y>0.6, gy=Terrain.heightAt(b.x,b.z);
    const P=pigeons.parts, k=b.k;
    const peckA=(!air&&b.state==="peck")?Math.max(0,Math.sin(t*6+b.ph)):0;
    const walkBob=(!air&&b.state==="walk")?Math.sin(t*11+b.ph)*0.12:0;
    const pitch=air?Math.max(-0.5,Math.min(0.55,b.vy*0.03)):-0.45*peckA;
    _e.set(0,-b.yaw,pitch,"YZX"); _q.setFromEuler(_e);
    _b.compose(_p.set(b.x,b.y+gy+0.02,b.z),_q,_s.set(k,k,k));
    const lift=air?0.42:0.34;           // quota del corpo (le zampe arrivano a terra)
    put(P.body,n,0,lift+0.12,0,0.5,0.32,0.32);
    put(P.neckG,n,0.34,lift+0.28,0,0.2,0.17,0.19);
    put(P.neckP,n,0.3,lift+0.14,0,0.2,0.14,0.2);
    const hx=0.58+peckA*0.15+walkBob*0.3, hy=lift+0.44-peckA*0.12;
    put(P.head,n,hx,hy,0,0.19,0.18,0.17);
    put(P.beak,n,hx+0.15,hy-0.04,0,0.075,0.03,0.035,0,0,-0.12);
    put(P.tail,n,-0.62,lift+0.05,0,0.3,0.03,0.16,0,0,0.12);
    put(P.rump,n,-0.4,lift+0.2,0,0.12,0.03,0.2);
    for(let sd=0;sd<2;sd++){
      const side=sd?1:-1;
      put(P.eye,n*2+sd,hx+0.08,hy+0.05,side*0.1,0.04,0.04,0.04);
      if(air) put(P.leg,n*2+sd,-0.1,lift-0.1,side*0.1,0.001,0.001,0.001); // zampe raccolte in volo
      else put(P.leg,n*2+sd,0.04+(b.state==="walk"?Math.sin(t*11+b.ph+sd*3.14)*0.12:0),(lift-0.1)*0.5,side*0.1,0.03,lift-0.1,0.03);
      // ali: in volo battono, a terra restano chiuse lungo il corpo
      if(air){
        const flap=0.25+Math.sin(t*26+b.ph)*0.95, span=0.95, a=-side*flap, dd=side*span*0.5;
        const wx=0.05, wy=lift+0.3, wz=side*0.28;
        put(P.wing,n*2+sd,wx,wy-dd*Math.sin(a),wz+dd*Math.cos(a),0.42,0.03,span,a,0,0);
        const dd2=side*span*0.82;
        put(P.bar,n*2+sd,wx-0.14,wy-dd2*Math.sin(a),wz+dd2*Math.cos(a),0.16,0.034,span*0.3,a,0,0);
      } else { // ali chiuse ai fianchi
        put(P.wing,n*2+sd,-0.08,lift+0.17,side*0.3,0.42,0.2,0.04,0,0,0.05);
        put(P.bar,n*2+sd,-0.2,lift+0.19,side*0.33,0.13,0.06,0.03,0,0,0.05);
      }
    }
    n++;
  }
  const P=pigeons.parts;
  for(const key in P){ const m=P[key]; m.count=key==="leg"||key==="eye"||key==="wing"||key==="bar"?n*2:n; m.instanceMatrix.needsUpdate=true; }
}
const onFootNow=()=>!!G.onFoot;
// Biciclette: modellate in metri (ruota 0,34 m, ciclista alto 1,75 m) e poi scalate come le persone (PERSON_K).
const BIKE_CONTACT=.32;
const cyclists=createCyclists({THREE,scene,dressPerson,personK:PERSON_K,rigid,floorOf(b){
  // Lo shader aggiunge già il rilievo; qui contano piano stradale, piazza e impalcato.
  const deck=b.lift||0,paving=deck?0:liberta.pavingLift(b.x,b.y);
  const curb=b.road&&Math.hypot(b.ox||0,b.oy||0)>2?M.nearestRoad(b.x,b.y):null;
  const bank=curb&&curb.w>=18&&curb.dist>=curb.w/2+.3&&curb.dist<=curb.w/2+2.55;
  return deck+(bank ? .74 : paving>0 ? .35+paving : BIKE_CONTACT);
}});
// Pedoni 3D low-poly (stessi dati della simulazione).
const pedPool=[];
const pedHeadGeo=new THREE.SphereGeometry(1.25,10,8);
const pedMatCache=new Map();
function pedMaterial(color){if(!pedMatCache.has(color))pedMatCache.set(color,mat(color,{roughness:0.8}));return pedMatCache.get(color);}
let pedCount=0;
function spawnPedFigure(color,model){
  const g=rigid(new THREE.Group(),"dritto");
  const body=new THREE.Mesh(sharedBox,pedMaterial(color));body.position.y=7.2;body.scale.set(2.9,5.4,1.9);body.castShadow=true;g.add(body);
  const legs=new THREE.Mesh(sharedBox,mat("#2f3847"));legs.position.y=2.6;legs.scale.set(2.3,4.4,1.7);legs.castShadow=true;g.add(legs);
  const head=new THREE.Mesh(pedHeadGeo,mat("#d9a889"));head.position.y=11.2;head.castShadow=true;g.add(head);
  g.scale.setScalar(PERSON_K);scene.add(g);
  const variant=model??(pedCount++)*5+1;
  g.userData.streetWalker=true;
  // Sui marciapiedi scegli abiti da città al posto del modello da spiaggia.
  // Un passante su tre è una figura Microsoft: anziani, il ragazzo pelato con la barba e qualche altro.
  const real=[1,0,2,3,6,4,5,7,8],n=pedCount;
  dressPerson(g,model===undefined&&n%3===0?REAL+real[(n/3-1)%real.length]:variant%14===1 ? 2 : variant);return g;
}
const gateMeshes=[];
const arrowShape=new THREE.Shape([
  [-10,-3],[1,-3],[1,-8],[13,0],[1,8],[1,3],[-10,3],
].map(([x,y])=>new THREE.Vector2(x,y)));
const arrowGeometry=new THREE.ShapeGeometry(arrowShape);
arrowGeometry.rotateX(-Math.PI/2);
const arrows=new THREE.InstancedMesh(arrowGeometry,new THREE.MeshBasicMaterial({
  color:"#ffd93b",side:THREE.DoubleSide,depthWrite:false,transparent:true,opacity:0.72,
}),80);
const arrowBorders=new THREE.InstancedMesh(arrowGeometry,new THREE.MeshBasicMaterial({
  color:"#55400b",side:THREE.DoubleSide,depthWrite:false,transparent:true,opacity:0.4,
}),80);
arrows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
arrowBorders.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
arrows.count=arrowBorders.count=0;
arrows.frustumCulled=arrowBorders.frustumCulled=false;
arrows.renderOrder=11;arrowBorders.renderOrder=10;
scene.add(arrowBorders,arrows);
const arrowTransform=new THREE.Object3D();
function updateArrows(poly,p) {
  if(!poly || poly.length<2){arrows.count=arrowBorders.count=0;return;}
  // Parti dal segmento più vicino, poi distribuisci le frecce a distanza uniforme.
  let nearest=Infinity,start=0,startT=0;
  for(let i=1;i<poly.length;i++) {
    const a=poly[i-1],b=poly[i],dx=b.x-a.x,dz=b.y-a.y,len2=dx*dx+dz*dz;
    const t=len2?THREE.MathUtils.clamp(((p.x-a.x)*dx+(p.y-a.y)*dz)/len2,0,1):0;
    const d=Math.hypot(p.x-a.x-dx*t,p.y-a.y-dz*t);
    if(d<nearest){nearest=d;start=i;startT=t;}
  }
  let next=20,count=0,travel=0,onDeck=!!p.onBridge;
  for(let i=start;i<poly.length && count<80 && travel<850;i++) {
    const a=poly[i-1],b=poly[i],dx=b.x-a.x,dz=b.y-a.y,len=Math.hypot(dx,dz);
    if(len<0.01)continue;
    const offset=i===start?startT*len:0;
    const available=len-offset;
    while(next<=available && count<80 && travel+next<850) {
      const t=(offset+next)/len;
      const ax=a.x+dx*t,az=a.y+dz*t,dk=Terrain.deckAt(ax,az);
      if(onDeck){if(!dk)onDeck=false;}else if(dk&&dk.h<2.5)onDeck=true;
      const lift=onDeck&&dk?dk.h:0;
      arrowTransform.position.set(ax,1.1+lift,az);
      arrowTransform.rotation.set(0,-Math.atan2(dz,dx),0);
      arrowTransform.scale.set(0.62,1,0.62);arrowTransform.updateMatrix();
      arrowBorders.setMatrixAt(count,arrowTransform.matrix);
      arrowTransform.position.y=1.2+lift;arrowTransform.scale.set(0.5,1,0.5);arrowTransform.updateMatrix();
      arrows.setMatrixAt(count++,arrowTransform.matrix);
      next+=38;
    }
    next-=available;travel+=available;
  }
  arrows.count=arrowBorders.count=count;
  arrows.instanceMatrix.needsUpdate=arrowBorders.instanceMatrix.needsUpdate=true;
}
const marker=new THREE.Mesh(new THREE.RingGeometry(43,50,64),new THREE.MeshBasicMaterial({color:"#ffd447",side:THREE.DoubleSide,depthTest:false}));
marker.rotation.x=-Math.PI/2; marker.renderOrder=11; scene.add(marker);
let practicePoints=[],practiceIndex=0,practiceLap=0,lapStarted=0;
const practiceInfo=document.createElement("div");practiceInfo.className="practice-info hidden";
document.getElementById("app").append(practiceInfo);
let circuit=null;
function practiceRoute(){
  if(circuit)return circuit;
  const names=["Piazzale Oberdan","Piazza Primo Maggio","Piazza della Libertà","Piazza San Cristoforo","Piazzale Oberdan"];
  const stops=names.map(name=>M.locs.find(l=>l.name===name)).filter(Boolean);
  const points=[];
  for(let i=1;i<stops.length;i++) {
    const leg=M.aStar(stops[i-1].node,stops[i].node,false);
    if(leg) points.push(...leg.poly);
  }
  circuit=[];
  for(const point of points) {
    const last=circuit[circuit.length-1];
    if(!last || Math.hypot(last.x-point.x,last.y-point.y)>45) circuit.push(point);
  }
  return circuit;
}
function startPractice() {
  T.startShift("mattina");
  G.run.practice=true;
  G.run.shift={...G.run.shift,rivals:0,traffic:8};
  G.run.nextCallAt=Infinity;G.call=null;G.rivals=[];
  practicePoints=practiceRoute();
  practiceIndex=0;practiceLap=1;lapStarted=0;cameraReady=false;
  G.route={poly:practicePoints};
  G.run.restart=startPractice;
  document.getElementById("toasts").replaceChildren();
}
const practiceButton=document.createElement("button");
practiceButton.className="btn";practiceButton.textContent="CIRCUITO · GUIDA LIBERA";
practiceButton.onclick=startPractice;
document.querySelector(".menu-buttons").append(practiceButton);
const plazaButton=document.createElement("button");
plazaButton.className="btn";plazaButton.textContent="VISITA PIAZZA LIBERTÀ";
// La visita apre in panoramica: uscendo si torna all'inseguimento.
let plazaCamera=false;
function startPlazaVisit() {
  startPractice();
  G.run.visit=true;
  G.run.restart=startPlazaVisit;
  const p=G.player;
  p.x=plazaStart.x;p.y=plazaStart.y;p.vx=p.vy=p.speed=0;
  p.inZtl=M.pointInZTL(p.x,p.y);
  p.angle=Math.atan2(6875-p.y,9123-p.x);
  G.camera.x=p.x;G.camera.y=p.y;
  practiceIndex=practicePoints.reduce((best,q,i)=>Math.hypot(q.x-p.x,q.y-p.y)<Math.hypot(practicePoints[best].x-p.x,practicePoints[best].y-p.y)?i:best,0);
  G.route=null;
  if(chase&&!extreme){setCamera(2);plazaCamera=true;}
  cameraReady=false;
}
plazaButton.onclick=startPlazaVisit;
document.querySelector(".menu-buttons").append(plazaButton);
// Modalità a piedi + locali di Udine (Osteria Senza Nome, Bar Torriani, Dai Croati).
let serata;
const fx = initFx({ THREE, scene });
const waterFx = createWater({ T: THREE, scene, M, mobile: MOBILE, time: roadUniforms.uTime, puff: (...a) => fx.emitSmoke(...a), bank: canalBankMat, gravel: mat("#b9ab90", { roughness: 1 }) });
T.hooks.onSplash = (x, y, where, power, vx, vy) => waterFx.splash(x, y, where, power, vx, vy);
const shops = initShops({ THREE, scene, M, G, T, camera });
const places = initPlaces({ THREE, scene, M, G, camera });
const luoghi = createLuoghi({ scene, mobile: MOBILE, occluders, ready: () => { parkedDirty = true; updateGroundPropsCars(); } });
initPedZones({ THREE, scene, terraces });
initStations({ THREE, scene,slab:stationSlab });
const shopfronts = initShopfronts({ THREE, scene, M, G, camera, avoid: () => places.entries });
const bars3d = initBars({
  THREE, scene, camera, renderer, mat, box, sharedBox, proceduralTexture, plasterTex, blobTex, M, G, T,
  occluders, parkedCars,arcades,loggiaLift:liberta.lift,
  getChase: () => chase,
  toggleChase: toggleCamera,
  startPractice,
  resetCamera: () => { cameraReady = false; },
  aiming: () => !!window.taxi3d?.weapon?.aiming,
  rigid,
  footSolid: (x,z,r)=>crash.solid(x,z,r,true),
  fx,
});
// Locali reali (js/venues.js): quando il negozio 3D viene costruito diventa anche un locale in cui entrare.
shopfronts.onBuilt = (venue, group, W) => { const old=[...group.children]; bars3d.addVenue(venue, group, W); edifici.front(venue.name, group, W, old); };
for (const venue of shopfronts.venues) if (venue.group) bars3d.addVenue(venue, venue.group, venue.W);
serata = initSerata({ THREE, scene, M, G, T, foot: bars3d.foot });
const nausea=vomito({T:THREE,scene,G,spawnPedFigure});
const free=freePlay({THREE,scene,G,T,bars:bars3d,taxi,fx,parkedCars,cyclists,rigid,takeTraffic,giveTraffic,dropTraffic,spawnPedFigure,vehicle:car,
  fallbackCar:a=>{
    const root=new THREE.Group(),body=car(PARKED_COLORS[a.color],false,"sedan",true);
    body.rotation.y=-Math.PI/2;body.scale.setScalar(1);
    root.userData.procedural=true;root.add(body);return root;
  },
  active:()=>!director?.photo,reset:()=>{cameraReady=false;setCamera(0);},
  refresh:()=>{parkedDirty=true;updateGroundProps();},
  dom:renderer.domElement,occluders,blastParked,windowsNear,heatParked,flammable:crash.flammable,char:crash.char,crush:crash.ash});
// Danni che restano e operai che riparano (js/cantieri3d.js).
const works=createWorks({THREE,scene,G,game:T,crash,weapon:free.weapon,vehicle:car,person:spawnPedFigure,fx,personK:PERSON_K});
G.scars=works.note;
// Esplosione vicino alle auto in sosta: spinta, danni e fumo.
// Finestre vicine al punto colpito, per i vetri rotti (js/razzi3d.js).
function windowsNear(x,y,z,radius,max){
  const found=[],m=new THREE.Matrix4();
  for(const mesh of city.children){
    if(!mesh.isInstancedMesh||!(mesh.material===winGlass||mesh.material===winDim||mesh.material===winOff))continue;
    const a=mesh.instanceMatrix.array;
    for(let i=0;i<mesh.count;i++){
      const o=i*16,d=Math.hypot(a[o+12]-x,a[o+13]-y,a[o+14]-z);
      if(d>radius)continue;
      mesh.getMatrixAt(i,m);
      const w={d,position:new THREE.Vector3(),quaternion:new THREE.Quaternion(),scale:new THREE.Vector3()};
      m.decompose(w.position,w.quaternion,w.scale);
      if(w.scale.x<9)found.push(w);
    }
  }
  return found.sort((a,b)=>a.d-b.d).slice(0,max);
}
// Auto in sosta dentro un incendio: si anneriscono, fumano e dopo un po' scoppiano (una volta sola).
function heatParked(x,z,radius,dt){
  const ready=[];
  parkedCars.forEach((pc,i)=>{
    if(Math.hypot(pc.x-x,pc.z-z)>radius)return;
    pc.heat=(pc.heat||0)+dt;pc.dmg=Math.min(1,(pc.dmg||0)+.13*dt);pc.smoke=Math.max(pc.smoke||0,9);
    parkedSmoking.add(i);parkedDirty=true;
    if(pc.heat>5.5&&!pc.blown){pc.blown=true;ready.push(pc);}
  });
  return ready;
}
function blastParked(x,z,radius){
  crash.blast(x,z,radius*.9);
  parkedCars.forEach((pc,i)=>{
    const dx=pc.x-x,dz=pc.z-z,d=Math.hypot(dx,dz);if(d>radius||pc.scudo)return;
    const f=1-d/radius,push=50+190*f,k=d||1;
    pc.vx=(pc.vx||0)+dx/k*push;pc.vz=(pc.vz||0)+dz/k*push;pc.w=(pc.w||0)+(Math.random()-.5)*9*f;
    pc.dmg=Math.min(1,(pc.dmg||0)+.25+.9*f);
    pc.roll=Math.max(-.09,Math.min(.09,(pc.roll||0)+(Math.random()-.5)*.4*f));
    pc.pitch=Math.max(-.05,Math.min(.05,(pc.pitch||0)+(Math.random()-.5)*.28*f));
    pc.smoke=10+14*f;parkedSmoking.add(i);wakeParked(i);
  });
}
// Auto in sosta: ogni auto è un rettangolo (stesso ingombro del modello). Il taxi ci sbatte contro:
// l'auto viene spinta (scivola e gira), si danneggia, e dall'urto nascono scintille, frammenti e fumo.
function parkedSolid(x, y, r) {
  let best = null, bestPush = 0, bi = -1;
  for (let i = 0; i < parkedCars.length; i++) {
    const pc = parkedCars[i], dx = x - pc.x, dz = y - pc.z;
    if (dx > 20 || dx < -20 || dz > 20 || dz < -20) continue;
    const c = Math.cos(pc.yaw), sn = Math.sin(pc.yaw);
    const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
    const hl = 9.8 * pc.s, hw = 4.25 * pc.s;
    const qx = Math.max(-hl, Math.min(hl, lx)), qz = Math.max(-hw, Math.min(hw, lz));
    let nlx = lx - qx, nlz = lz - qz, d = Math.hypot(nlx, nlz), push;
    if (d > 1e-6) { if (d >= r) continue; push = r - d; nlx /= d; nlz /= d; }
    else {
      const ox = hl - Math.abs(lx), oz = hw - Math.abs(lz);
      if (ox < oz) { nlx = lx >= 0 ? 1 : -1; nlz = 0; push = r + ox; } else { nlx = 0; nlz = lz >= 0 ? 1 : -1; push = r + oz; }
    }
    if (push > bestPush) { bestPush = push; bi = i; best = { nx: nlx * c + nlz * sn, ny: -nlx * sn + nlz * c, push }; }
  }
  if (!best) return null;
  const pc = parkedCars[bi], pl = G.player, nx = best.nx, ny = best.ny;
  const vn = pl.vx * nx + pl.vy * ny;                        // < 0: il taxi va verso l'auto
  const away = -((pc.vx || 0) * nx + (pc.vz || 0) * ny);      // velocità con cui l'auto si allontana
  const approach = -vn - away;
  if (approach > 0 && G.state === "playing") {
    const J = approach * 0.5;
    pc.vx = (pc.vx || 0) - nx * J; pc.vz = (pc.vz || 0) - ny * J; pc.w = pc.w || 0;
    const rx = x - pc.x - nx * r, rz = y - pc.z - ny * r;     // punto di contatto rispetto al centro dell'auto
    pc.w = Math.max(-3.2, Math.min(3.2, pc.w + J * (rx * ny - rz * nx) * 0.012));
    const sp = Math.hypot(pc.vx, pc.vz); if (sp > 90) { pc.vx *= 90 / sp; pc.vz *= 90 / sp; }
    wakeParked(bi);
    if (approach > 30) crashParked(bi, pc, nx, ny, approach, x - nx * r, y - ny * r);
  }
  // Separazione: il taxi arretra un po' e l'auto avanza un po'.
  pc.x -= nx * best.push * 0.4; pc.z -= ny * best.push * 0.4; parkedDirty = true;
  return { nx, ny, push: best.push * 0.6, k: 0.65 };
}
{ const bars = T.hooks.collideExtra; T.hooks.collideExtra = (x, y, r) => bars(x, y, r) || rail.solid(x, y, r) || parkedSolid(x, y, r) || crash.solid(x, y, r); }
let looseSeen=-1;
for(const s of window.TaxiStations||[]){
  const a=s.ang*Math.PI/180,k=s.scale||1,c=Math.cos(a),n=Math.sin(a),at=(u,v,hx,hz)=>crash.fixed(s.x+(u*c-v*n)*k,s.y+(u*n+v*c)*k,-a,hx*k,hz*k);
  for(const u of [-28,28])for(const v of [-11,11])at(u,v,1.1,1.1);
  for(const u of [-14,14])for(const v of [-7,7])at(u,v,1.6,1.4);
  at(-42,-24,11,7);at(44,24,1.2,1.2);
}
// ===== Fase 2: post-processing (bloom, grade, vignettatura, grana, aberrazione, speed blur) =====
const GradeShader = {
  uniforms: {
    tAir:{value:null},uAir:{value:new THREE.Vector4()},uSunEye:{value:new THREE.Vector3()},
    uFocus:{value:0},tHistory:{value:null},uHistory:{value:0},
    uReproject:{value:new THREE.Matrix4()},
    uInvProj:{value:new THREE.Matrix4()},uProj:{value:new THREE.Matrix4()},uUp:{value:new THREE.Vector3()},
    uCab:{value:0},uCar:{value:new THREE.Vector3()},uDelta:{value:new THREE.Vector3()},
    uLamp:{value:new THREE.Vector4()},uFilm:{value:0},uAperture:{value:1},
    tCity:{value:null},uCity:{value:new THREE.Vector2()},uViewWorld:{value:new THREE.Matrix4()},uExterior:{value:0},
    uTraffic:{value:Array.from({length:4},()=>new THREE.Vector4())},
    uFlowCar:{value:Array.from({length:4},()=>new THREE.Vector3())},
    tOcclusion: { value: null }, tSceneDepth: { value: null }, uSunScreen: { value: new THREE.Vector3() },
    tDiffuse: { value: null }, uTime: { value: 0 }, uSpeed: { value: 0 },
    uGrain: { value: 0.03 }, uVignette: { value: 0.4 }, uAberr: { value: 0.0012 }, uNight: { value: 0 }, uRain: { value: 0 },
    uDrops: { value: 0 }, uWipe: { value: -1 }, uWipeRate: { value: 6 }, uAspect: { value: 1.6 }, uFlash: { value: 0 }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }, uFxaa: { value: 1 },
  },
  vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader: `
    #ifdef ULTRA_LIGHT
      uniform sampler2D tOcclusion;
      uniform highp sampler2D tSceneDepth;
      uniform sampler2D tHistory;
      uniform float uHistory,uFocus;
      uniform mat4 uReproject;
      uniform mat4 uInvProj,uProj;
      uniform vec3 uUp,uCar,uDelta;
      uniform float uCab;
      uniform vec4 uLamp,uTraffic[4];
      uniform vec3 uFlowCar[4];
      uniform float uFilm,uAperture;
      uniform sampler2D tCity;
      uniform vec2 uCity;
      uniform mat4 uViewWorld;
      uniform float uExterior;
      uniform vec3 uSunScreen;
    #endif
    uniform sampler2D tDiffuse; uniform float uTime, uSpeed, uGrain, uVignette, uAberr, uNight, uRain;
    uniform float uDrops, uWipe, uWipeRate, uAspect, uFlash, uFxaa;
    uniform vec2 uTexel;
    varying vec2 vUv;
    float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    // FXAA leggero: sfuma solo i bordi ad alto contrasto lungo la loro direzione.
    vec3 fxaa(vec2 uv){
      vec3 rgbM = texture2D(tDiffuse, uv).rgb;
      if (uFxaa < 0.5) return rgbM;
      vec3 rgbNW = texture2D(tDiffuse, uv + vec2(-1.0, -1.0) * uTexel).rgb;
      vec3 rgbNE = texture2D(tDiffuse, uv + vec2(1.0, -1.0) * uTexel).rgb;
      vec3 rgbSW = texture2D(tDiffuse, uv + vec2(-1.0, 1.0) * uTexel).rgb;
      vec3 rgbSE = texture2D(tDiffuse, uv + vec2(1.0, 1.0) * uTexel).rgb;
      float lM = luma(rgbM), lNW = luma(rgbNW), lNE = luma(rgbNE), lSW = luma(rgbSW), lSE = luma(rgbSE);
      float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
      if (lMax - lMin < max(0.04, lMax * 0.12)) return rgbM;
      vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
      float red = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
      float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
      dir = clamp(dir * rcp, vec2(-6.0), vec2(6.0)) * uTexel;
      vec3 a = 0.5 * (texture2D(tDiffuse, uv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tDiffuse, uv + dir * (2.0 / 3.0 - 0.5)).rgb);
      vec3 b = a * 0.5 + 0.25 * (texture2D(tDiffuse, uv + dir * -0.5).rgb + texture2D(tDiffuse, uv + dir * 0.5).rgb);
      float lB = luma(b);
      return (lB < lMin || lB > lMax) ? a : b;
    }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float dropHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    #ifdef EXTREME
    uniform sampler2D tAir;uniform vec4 uAir;uniform vec3 uSunEye;
    // Ricompone l'aria (un terzo della risoluzione) senza sbavare oltre i bordi degli oggetti.
    float airAt(vec2 uv,float depth){
      vec2 px=1./vec2(textureSize(tAir,0));float sum=0.,all=0.;
      for(int j=0;j<3;j++)for(int i=0;i<3;i++){
        vec2 a=texture2D(tAir,uv+(vec2(float(i),float(j))-1.)*px).xy;
        float w=1./(.02+abs(a.y-depth)/(depth+1.));
        sum+=a.x*w;all+=w;
      }
      return sum/all;
    }
    vec3 eyeAt(ivec2 at,ivec2 last){
      vec4 e=uInvProj*vec4((vec2(at)+.5)/vec2(last+1)*2.-1.,texelFetch(tSceneDepth,at,0).x*2.-1.,1.);
      return e.xyz/e.w;
    }
    #endif
    void main(){
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      vec3 col;
      if (uSpeed > 0.01) {
        // Speed blur radiale, solo verso i bordi dello schermo.
        float amt = uSpeed * 0.055 * smoothstep(0.02, 0.24, r2);
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 5; i++) {
          float t = float(i) / 4.0;
          acc += texture2D(tDiffuse, 0.5 + c * (1.0 - amt * t)).rgb;
        }
        col = acc / 5.0;
      } else {
        col = fxaa(vUv);
      }
      // Aberrazione cromatica leggera ai bordi.
      float edge = smoothstep(0.04, 0.3, r2);
      if (edge > 0.001) {
        float ab = uAberr * (0.25 + r2 * 3.0) * (1.0 + 0.7 * uRain);
        col.r = mix(col.r, texture2D(tDiffuse, 0.5 + c * (1.0 + ab)).r, 0.85 * edge);
        col.b = mix(col.b, texture2D(tDiffuse, 0.5 + c * (1.0 - ab)).b, 0.85 * edge);
      }
      #ifdef ULTRA_LIGHT
        if(uFocus>0.){
          float depth=texture2D(tSceneDepth,vUv).x;
          float dist=1080./(1800.-depth*1799.4);
          float coc=clamp(abs(dist-uFocus)/max(dist,1.)-.28,0.,1.);
          coc*=uAperture;
          if(coc>.01){
            vec3 blur=col;
            for(int i=1;i<=16;i++){
              float a=float(i)*2.39996;
              blur+=texture2D(tDiffuse,vUv+vec2(cos(a),sin(a))*sqrt(float(i))*uTexel*coc*2.7).rgb;
            }
            col=mix(col,blur/17.,smoothstep(.0,.44,coc));
          }
        }
        // Contatto più forte nelle ombre; preserva le sorgenti luminose.
        float shade = 1.0 - clamp(texture2D(tOcclusion, vUv).r, 0.0, 1.0);
        #ifdef EXTREME
          col *= 1.0 - shade * 0.82 * (1.0 - smoothstep(0.7, 2.6, luma(col)));
        #else
          col *= 1.0 - shade * 0.64 * (1.0 - smoothstep(0.55, 2.0, luma(col)));
        #endif
        #ifdef EXTREME
          vec4 eye=uInvProj*vec4(vUv*2.-1.,texture2D(tSceneDepth,vUv).x*2.-1.,1.);
          vec3 pos=eye.xyz/eye.w;
          // La scena è più piccola dell'immagine finale: con dFdx due pixel vicini possono leggere lo stesso
          // punto di profondità e dare una normale sbagliata (righe nei riflessi). Si usano i punti veri.
          vec3 normalEye;
          {
            ivec2 last=textureSize(tSceneDepth,0)-1,at=min(ivec2(vUv*vec2(last+1)),last);
            vec3 p0=eyeAt(at,last),px=eyeAt(min(at+ivec2(1,0),last),last)-p0,mx=p0-eyeAt(max(at-ivec2(1,0),ivec2(0)),last);
            vec3 py=eyeAt(min(at+ivec2(0,1),last),last)-p0,my=p0-eyeAt(max(at-ivec2(0,1),ivec2(0)),last);
            vec3 side=at.x<last.x&&(at.x==0||abs(px.z)<abs(mx.z))?px:mx,rise=at.y<last.y&&(at.y==0||abs(py.z)<abs(my.z))?py:my;
            normalEye=normalize(cross(side,rise));
          }
          if(uExterior>.5&&pos.z> -155.){
            vec3 world=(uViewWorld*vec4(pos,1.)).xyz;
            vec4 bounce=texture2D(tCity,(world.xz-uCity)/640.);
            float close=1.-smoothstep(80.,155.,-pos.z);
            float weight=close*(1.-smoothstep(12.,56.,world.y));
            col*=1.-weight*bounce.a*.145;
            col+=weight*bounce.rgb*sqrt(max(vec3(0.),col))*(.092-.06*uNight);
          }
          if(uAir.w>0.){
            float toSun=max(0.,dot(normalize(pos),uSunEye));
            float air=airAt(vUv,length(pos))*uAir.w;
            col=col*(1.-.22*air)+uAir.rgb*air*(.16+.34*pow(toSun,3.)+.9*pow(toSun,14.));
          }
          if(uLamp.w>0.){
            // Integrazione nel tratto del raggio visibile attorno al lampione.
            float rayLength=length(pos);
            vec3 ray=pos/rayLength;
            float reach=dot(ray,uLamp.xyz),scatter=0.;
            if(reach> -9.&&reach<rayLength+9.)for(int j=0;j<7;j++){
              float s=reach+3.*(float(j)-3.);
              vec3 beam=ray*s-uLamp.xyz;
              float height=-dot(beam,uUp);
              vec3 radial=beam+uUp*height;
              if(s>0.&&s<rayLength&&height>0.&&height<24.)
                scatter+=exp(-dot(radial,radial)/(1.5+height*height*.34))/(1.+.11*height);
            }
            col+=vec3(1.,.72,.38)*scatter*uLamp.w*.062;
          }
          // Rimbalzo diffuso a corto raggio, attenuato alle discontinuità di profondità.
          if(shade>.035&&pos.z> -105.){
            vec2 tap=clamp(vUv+normalEye.xy*uTexel*12.,.001,.999);
            float dz=abs(texture2D(tSceneDepth,tap).x-texture2D(tSceneDepth,vUv).x);
            col+=min(texture2D(tDiffuse,tap).rgb,vec3(.8))*shade*.18*exp(-dz*340.);
          }
          float facing=dot(normalEye,uUp);
          bool vehicle=false;
          if(pos.z> -95.&&uExterior>.5&&abs(facing)<.93){
            vehicle=length(pos-uCar)<9.2&&abs(dot(pos-uCar,uUp))<2.6;
            for(int i=0;i<4;i++){
              vec3 dp=pos-uTraffic[i].xyz;
              if(dot(dp,dp)<uTraffic[i].w&&abs(dot(dp,uUp))<2.45)vehicle=true;
            }
          }
          if(vehicle||(uRain>.12&&facing>.91&&pos.z> -115.&&vUv.y<.65)){
            vec3 dir=reflect(normalize(pos),normalEye);
            vec4 sourceClip=uProj*vec4(pos,1.),dirClip=uProj*vec4(dir,0.);
            float before=0.,shift=dropHash(gl_FragCoord.xy+floor(fract(uTime)*60.)*3.7);
            for(int j=1;j<=12;j++){
              float at=float(j)-.5*shift,stepLen=.53*at*at;
              vec4 hit=sourceClip+dirClip*stepLen;
              vec3 ndc=hit.xyz/hit.w*.5+.5;
              if(hit.w<=0.||any(greaterThan(abs(ndc.xy-.5),vec2(.495))))break;
              float diff=ndc.z-texture2D(tSceneDepth,ndc.xy).r;
              if(diff>0.&&diff*hit.w*hit.w<2.8){
                // Affina il punto d'incontro: senza, il riflesso si spezza a fasce.
                float lo=before,hi=stepLen;
                for(int k=0;k<4;k++){
                  float mid=.5*(lo+hi);
                  vec4 h=sourceClip+dirClip*mid;
                  vec3 q=h.xyz/h.w*.5+.5;
                  if(q.z>texture2D(tSceneDepth,q.xy).r){hi=mid;ndc=q;}else lo=mid;
                }
                float strength=vehicle?.09+.18*pow(1.-abs(dot(normalEye,normalize(pos))),2.):.22*uRain;
                col=mix(col,texture2D(tDiffuse,ndc.xy).rgb,strength*(1.-sqrt(hi/.53)/14.));
                break;
              }
              before=stepLen;
            }
          }
        #endif
        // Raggi in spazio schermo: solo le aperture sul cielo lasciano filtrare luce.
        if (uSunScreen.z > 0.001) {
          vec2 ray = uSunScreen.xy - vUv;
          float glow = max(0.0, 1.0 - length(ray * vec2(uAspect, 1.0)));
          if (glow > 0.0) {
            float light = 0.0, jitter = dropHash(gl_FragCoord.xy);
            for (int i = 0; i < 12; ++i) {
              float s = (float(i) + jitter) / 12.0;
              light += step(0.99998, texture2D(tSceneDepth, vUv + ray * s).x) * (1.0 - s);
            }
            col += vec3(1.0, 0.69, 0.39) * light * glow * glow * uSunScreen.z * 0.036;
          }
        }
      #endif
      // Gocce sul parabrezza (vista guida): due griglie di gocce che rifrangono la scena.
      // Il tergicristallo spazza la fascia centrale: ogni goccia rinasce piano dopo il passaggio.
      if (uDrops > 0.01) {
        vec2 asp = vec2(vUv.x * uAspect, vUv.y);
        float mask = 0.0, spec = 0.0, rimL = 0.0, rimD = 0.0;
        vec2 refr = vec2(0.0);
        vec2 suv = vec2((vUv.x - 0.07) / 0.86, (vUv.y - 0.05) / 0.74);
        for (int i = 0; i < 2; i++) {
          float fi = float(i);
          float scale = i == 0 ? 13.0 : 22.0;
          vec2 g = asp * scale;
          vec2 id = floor(g);
          vec2 f = fract(g) - 0.5;
          float present = step(dropHash(id + fi * 17.3), uDrops * (i == 0 ? 0.6 : 0.46));
          if(present==0.)continue;
          vec2 off = (vec2(dropHash(id + 3.1 + fi * 5.0), dropHash(id + 7.7 + fi * 3.0)) - 0.5) * 0.42;
          vec2 d = f - off;
          float r = (i == 0 ? 0.2 : 0.14) * (0.55 + 0.45 * dropHash(id + 11.3 + fi));
          r *= 0.6 + 0.4 * uDrops;
          float dist = length(d);
          float m = (1.0 - smoothstep(r * 0.42, r, dist)) * present;
          if(m==0.)continue;
          #ifdef EXTREME
          if(uCab>.5&&uWipe>=0.){
            for(int j=0;j<2;j++){
              vec2 arm=(vUv-vec2(.36+.41*float(j),.25))*vec2(uAspect,1.);
              float sweep=(atan(arm.y,arm.x)-.12)/1.93;
              if(sweep>=0.&&sweep<=1.&&length(arm)<.57){
                float age=mod(uWipe-sweep+2.,2.);
                age=min(age,mod(uWipe+sweep,2.));
                m*=smoothstep(.0,.85,age);
              }
            }
          }else
          #endif
          if (m > 0.001 && uWipe >= 0.0 && suv.x > 0.0 && suv.x < 1.0 && suv.y > 0.0 && suv.y < 1.0) {
            float sPos = suv.x, el;
            if (uWipe < 1.0) el = (sPos <= uWipe) ? uWipe - sPos : uWipe + sPos;
            else el = (sPos >= 2.0 - uWipe) ? uWipe + sPos - 2.0 : uWipe - sPos;
            float secs = el * 3.14159265 / max(0.6, uWipeRate);
            m *= 1.0 - 0.82 * exp(-secs / 0.85);
          }
          vec2 dn = d / max(r, 0.0001);
          float ln = length(dn);
          float edge = smoothstep(0.55, 0.9, ln) * (1.0 - smoothstep(0.92, 1.04, ln));
          refr += dn * m * (i == 0 ? 1.0 : 0.7);
          mask = max(mask, m);
          // Menisco: bordo basso luminoso (luce del cielo rifratta), bordo alto in ombra.
          rimL += edge * m * clamp(-dn.y * 1.1 + 0.12, 0.0, 1.0);
          rimD += edge * m * clamp(dn.y * 1.1 + 0.1, 0.0, 1.0);
          // Riflesso speculare in alto a sinistra.
          spec += m * (1.0 - smoothstep(0.0, 0.34, length(dn - vec2(-0.32, 0.34))));
        }
        if (mask > 0.002) {
          vec2 ruv = clamp(vUv - refr * vec2(0.03 / max(uAspect, 0.5), 0.03), 0.002, 0.998);
          vec3 lens = texture2D(tDiffuse, ruv).rgb;
          vec3 refrCol = texture2D(tDiffuse, clamp(vUv + refr * vec2(0.016 / max(uAspect, 0.5), 0.016), 0.002, 0.998)).rgb;
          float mm = clamp(mask, 0.0, 1.0);
          col = mix(col, lens * 1.05 + refrCol * 0.1, mm * 0.86);
          col += vec3(0.6, 0.7, 0.85) * rimL * 0.13;
          col *= 1.0 - clamp(rimD, 0.0, 1.0) * 0.28;
          col += vec3(0.82, 0.9, 1.0) * spec * 0.38 * (0.4 + 0.6 * uDrops);
        }
      }
      // Color grading: più saturo e caldo di giorno, più freddo e lunare di notte;
      // con la pioggia contrasto e tinta fredda da strada bagnata (stile neon noir).
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, 1.1 - 0.04 * uNight + 0.16 * uRain);
      col = mix(col, vec3(l), 0.12 * uRain);
      #ifdef ULTRA_LIGHT
        // Conserva il dettaglio nelle ombre bagnate e limita la curva alle basse luci HDR.
        col = max(col, vec3(0.0));
        float warmth = smoothstep(0.12, 0.82, l) * (1.0 - uRain) * (1.0 - uNight);
        col *= mix(vec3(0.97, 1.0, 1.055), vec3(1.055, 1.01, 0.955), warmth);
        #ifdef EXTREME
          col *= mix(0.80 + 0.22 * smoothstep(0.0, 0.5, l), 0.92 + 0.11 * smoothstep(0.0, 0.6, l), uNight);
        #else
          col *= 0.92 + 0.11 * smoothstep(0.0, 0.6, l);
        #endif
      #else
      col = (col - 0.5) * (1.0 + 0.1 * uRain) + 0.5;
      // Curva a S leggera e toni separati: luci calde, ombre fredde (meno di notte e con la pioggia).
      float lc = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, col * col * (3.0 - 2.0 * min(col, vec3(1.0))), 0.22);
      col += (vec3(0.018, 0.010, -0.012) * smoothstep(0.35, 1.0, lc) + vec3(-0.012, 0.0, 0.020) * (1.0 - smoothstep(0.0, 0.35, lc))) * (1.0 - 0.5 * uNight) * (1.0 - 0.6 * uRain);
      col *= mix(mix(vec3(1.025, 1.0, 0.975), vec3(0.97, 0.995, 1.05), uNight), vec3(0.95, 1.0, 1.07), uRain * 0.6);
      #endif
      // Lampo: schiarisce tutta la scena, più al centro.
      col += vec3(0.62, 0.72, 0.96) * uFlash * (0.35 + 0.45 * (1.0 - smoothstep(0.0, 0.5, r2)));
      // Vignettatura e grana cinematografica.
      col *= 1.0 - uVignette * smoothstep(0.1, 0.6, r2 * (1.0 + 0.18 * uNight));
      float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime * 7.31) * 91.7) - 0.5;
      float lum = max(max(col.r, col.g), col.b);
      col += g * uGrain * (0.12 + lum * 0.85) * (0.8 + 0.5 * uNight);
      #ifdef ULTRA_LIGHT
        if(uHistory>.0){
          vec2 prev=vUv;
          float weight=uHistory;
          #ifdef EXTREME
            vec3 lastPos=pos;
            if(length(pos-uCar)<9.8&&abs(dot(pos-uCar,uUp))<3.6)lastPos+=uDelta;
            else for(int j=0;j<4;j++){
              vec3 dp=pos-uTraffic[j].xyz;
              if(dot(dp,dp)<uTraffic[j].w&&abs(dot(dp,uUp))<3.1){lastPos+=uFlowCar[j];break;}
            }
            vec4 clip=uReproject*uProj*vec4(lastPos,1.);
            prev=.5+.5*clip.xy/max(.0001,clip.w);
            if(clip.w<=0.||any(greaterThan(abs(prev-.5),vec2(.499))))weight=0.;
            weight*=1.-smoothstep(.032,.13,length(prev-vUv));
            vec2 motion=prev-vUv;
            if(uSpeed>.09&&length(motion)>.003&&length(motion)<.075){
              vec2 offset=motion*.13;
              col=mix(col,.5*(texture2D(tDiffuse,vUv+offset).rgb+texture2D(tDiffuse,vUv-offset).rgb),min(.32,uSpeed));
            }
          #endif
          vec3 old=texture2D(tHistory,prev).rgb;
          float diff=length(old-col);
          #ifdef EXTREME
            old=clamp(old,col-.085,col+.085);
          #endif
          col=mix(col,old,weight*(1.-smoothstep(.12,.48,diff)));
        }
        #ifdef EXTREME
          if(uFilm>0.){
            float y=luma(col);
            if(uFilm<1.5)col=vec3(y);
            else if(uFilm<2.5)col=mix(col,vec3(1.23,1.,.76)*y,.64);
            else col=vec3(.85,1.02,1.15)*col+vec3(.02,.031,.045);
          }
          if(uCab>.5&&uWipe>=0.&&uDrops>.01){
            float angle=.12+1.93*(1.-abs(uWipe-1.));
            vec2 blade=vec2(cos(angle),sin(angle));
            for(int j=0;j<2;j++){
              vec2 arm=(vUv-vec2(.36+.41*float(j),.25))*vec2(uAspect,1.);
              float along=clamp(dot(arm,blade),0.,.57);
              col=mix(col,vec3(.013,.016,.02),1.-smoothstep(.004,.007,length(arm-along*blade)));
            }
          }
        #endif
      #endif
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
};
const DAY = {
  hemi: "#eef5ff", hemiI: 1.08, sun: "#fff1d6", sunI: 2.85, fill: "#9db8d8", fillI: 0.22,
  exposure: 1.02, env: 0.5, win: 0, lamp: 0, sign: 0.85, tail: 0.2,
  skyTop: "#4d82bf", skyMid: "#9fc1de", skyBot: "#e3e8e4", sunColor: "#fff2cf", sunI_sky: 1.0, sunDir: new THREE.Vector3(-0.42, 0.62, -0.36).normalize(),
  fog: "#c9d9e4", fogDensity: 0.0009, bg: "#b9d0e2",
  bloom: 0.32, threshold: 1.45, radius: 0.5,
};
const NIGHT = {
  hemi: "#6f86b8", hemiI: 0.64, sun: "#dfe8ff", sunI: 0.58, fill: "#7f9bd6", fillI: 0.2,
  exposure: 1.22, env: 0.55, win: 0.55, lamp: 2.6, sign: 2.3, tail: 0.55,
  skyTop: "#0b142c", skyMid: "#1d2f55", skyBot: "#a8674a", sunColor: "#dfe8ff", sunI_sky: 0.55, sunDir: new THREE.Vector3(0.38, 0.52, 0.42).normalize(),
  fog: "#2c3854", fogDensity: 0.0016, bg: "#2c3854",
  bloom: 0.8, threshold: 0.66, radius: 0.62,
};
// Luce del giorno per turno: mattina calda con sole basso a est, pomeriggio dorato da ovest.
const DAY_VARIANTS = {
  mattina: { sun: "#ffd9b0", sunI: 2.5, sunColor: "#ffd3a2", skyTop: "#4b7dbd", skyMid: "#b3c6d8", skyBot: "#f0d3b2", fog: "#dacfc2", bg: "#d3cabf",
    sunDir: new THREE.Vector3(0.66, 0.40, -0.30).normalize() },
  punta: { sun: "#ffe4bd", sunI: 2.7, sunColor: "#ffe2b4", skyTop: "#4a80c0", skyMid: "#a9c3da", skyBot: "#ecdcc2", fog: "#d4d8d6", bg: "#c6d3dc",
    sunDir: new THREE.Vector3(-0.58, 0.46, -0.28).normalize() },
};
const ULTRA_SKY = {
  mattina: { sun: "#ffdbac", sunI: 3.05, skyTop: "#396db1", skyBot: "#ffd1a0", fog: "#edd6be",
    fogDensity: 0.00108, sunDir: new THREE.Vector3(0.71, 0.31, -0.32).normalize() },
  punta: { sun: "#ffb471", sunI: 3.3, sunColor: "#ffc47c", skyMid: "#bfa9ac", skyBot: "#ff9860",
    fog: "#efb193", sunDir: new THREE.Vector3(-0.74, 0.23, -0.25).normalize() },
  notte: { skyTop: "#070e23", skyBot: "#714051", fog: "#243251", lamp: 3.4, win: 0.76, sunI: 0.46 },
};
const LIGHT_OFFSET = new THREE.Vector3(-0.505, 0.746, -0.433);
const lightDir = LIGHT_OFFSET.clone();
let lastShiftId = null;
let composer = null, renderPass = null, bloomPass = null, gradePass = null;
let aoPass = null, airPass = null;
const projectedSun = new THREE.Vector3();
let lastNight = null;
function applyDayNight(night) {
  lastNight = night;
  // Luci, cielo, materiali, bloom e grading passano da applyLook (meteo incluso).
  applyLook();
  rebuildEnv(night);
}
function initPost() {
  if (composer || !Q.post) return;
  try {
    const target = new THREE.WebGLRenderTarget(Math.max(1, Math.floor(innerWidth * Q.pixelRatio)), Math.max(1, Math.floor(innerHeight * Q.pixelRatio)), {
      type: THREE.HalfFloatType, samples: Q.samples,
    });
    composer = new EffectComposer(renderer, target);
    composer.setPixelRatio(Q.pixelRatio);
    composer.setSize(innerWidth, innerHeight);
    renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    if (quality === "ultra") {
      // RenderPass scrive nel readBuffer. GTAO e bloom non scambiano i buffer;
      // grade e OutputPass li scambiano due volte, riportandoli all'ordine iniziale.
      const source = composer.readBuffer;
      source.depthTexture = new THREE.DepthTexture(source.width, source.height);
      aoPass = new GTAOPass(scene, camera, 1, 1, { depthTexture: source.depthTexture },
        { samples: 9, radius: 5.4, thickness: 3.2, distanceExponent: 1.7 },
        { samples: 6, radius: 3, depthPhi: 1.2 });
      aoPass.output = GTAOPass.OUTPUT.Off; // composizione direttamente nel grading
      aoPass.needsSwap = false;
      const setAOSize = aoPass.setSize.bind(aoPass);
      aoPass.setSize = (w, h) => setAOSize(Math.ceil(w / 2), Math.ceil(h / 2));
      composer.addPass(aoPass);
      if(extreme){airPass=new AirPass(camera,sun);composer.addPass(airPass);}
    }
    bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.42, 0.55, 0.88);
    // Rete di sicurezza: un solo punto non valido nella scena, sfocato dall'alone, annerirebbe tutto lo schermo.
    { const m = bloomPass.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace("vec4 texel = texture2D( tDiffuse, vUv );", "vec4 texel = texture2D( tDiffuse, vUv ); if ( any( isnan( texel ) ) || any( isinf( texel ) ) ) texel = vec4( 0. ); texel.rgb = min( texel.rgb, vec3( 4.0 ) );"); m.needsUpdate = true; }
    // Il bagliore è già sfocato: calcolarlo a metà risoluzione non si nota e costa un quarto.
    const fullBloomSize = bloomPass.setSize.bind(bloomPass);
    bloomPass.setSize = (w, h) => fullBloomSize(Math.ceil(w / 2), Math.ceil(h / 2));
    composer.addPass(bloomPass);
    gradePass = new ShaderPass(GradeShader);
    if (aoPass) {
      gradePass.material.defines.ULTRA_LIGHT = 1;
      if(extreme)gradePass.material.defines.EXTREME=1;
      gradePass.uniforms.tOcclusion.value = aoPass.pdRenderTarget.texture;
      gradePass.uniforms.tSceneDepth.value = composer.readBuffer.depthTexture;
      if(airPass)gradePass.uniforms.tAir.value=airPass.target.texture;
      gradePass.uniforms.uAberr.value = 0.00042;
    }
    gradePass.uniforms.uGrain.value = Q.grain;
    gradePass.uniforms.uTexel.value.set(1 / Math.max(1, innerWidth * Q.pixelRatio), 1 / Math.max(1, innerHeight * Q.pixelRatio));
    composer.addPass(gradePass);
    composer.addPass(new OutputPass());
    if (gradeOverlay) gradeOverlay.style.display = "none";
    applyDayNight(isNight());
  } catch (err) {
    // GPU/driver senza supporto ai render target HDR: si continua senza post-processing.
    console.warn("Post-processing non disponibile:", err);
    disposePost();
    Q.post = false;
    if(quality==="ultra"){
      queueMicrotask(()=>{if(quality==="ultra"&&!Q.post)fallbackAuto(0,"Effetti HDR non disponibili");});
      return;
    }
    toast3d("Post-processing non disponibile: uso il rendering diretto.", "info");
  }
}
let carProbe=null;
let historyRT=null,stable=0;
const lastView=new THREE.Matrix4();
const previousVP=new THREE.Matrix4();
const previousCar=new THREE.Vector3();
const previousTraffic=new WeakMap();
const motionPoint=new THREE.Vector3();
function disposePost() {
  historyRT?.dispose();historyRT=null;stable=0;
  // r187: i pass sono di proprietà dell'applicazione.
  aoPass?.gtaoMaterial.dispose();
  aoPass?.blendMaterial.dispose();
  for (const pass of composer?.passes || []) pass.dispose();
  aoPass = null; airPass = null;
  if (composer) composer.dispose();
  composer = null; renderPass = null; bloomPass = null; gradePass = null;
  if (gradeOverlay) gradeOverlay.style.display = "";
}
// Da ubriachi si vede doppio e la scena ondeggia.
const ghost=document.createElement("canvas");
ghost.className="drunk-ghost";
renderer.domElement.after(ghost);
const ghostCtx=ghost.getContext("2d");
let drunk=false;
function updateDrunkView() {
  const level=(G.state==="playing"||G.state==="paused")?Math.min(1,G.tipsy||0):0;
  if(level<=0.06) {
    if(drunk) { drunk=false; ghost.style.display="none"; renderer.domElement.style.transform=""; }
    return;
  }
  drunk=true;
  // La copia va fatta subito dopo il render, finché il disegno è ancora disponibile.
  const src=renderer.domElement, w=Math.ceil(src.width/2), h=Math.ceil(src.height/2);
  if(ghost.width!==w || ghost.height!==h) { ghost.width=w; ghost.height=h; }
  ghostCtx.drawImage(src,0,0,w,h);
  const t=performance.now()*0.001, k=0.35+0.65*level;
  const dx=Math.sin(t*1.3)*34*k, dy=Math.cos(t*1.7)*12*k;
  const roll=Math.sin(t*0.9)*2.2*k, zoom=1+0.07*k;
  ghost.style.display="block";
  ghost.style.opacity=String(0.3+0.2*level);
  src.style.transform=`scale(${zoom}) rotate(${roll}deg)`;
  ghost.style.transform=`translate(${dx}px,${dy}px) scale(${zoom+0.02*Math.sin(t*2.1)*k}) rotate(${-roll*0.6}deg)`;
}
// Dalla vista panoramica dall'alto la foschia coprirebbe solo la città.
const onRoof=()=>cameraMode===2;
function renderWorld(target) {
  if (composer) {
    renderPass.scene = target;
    if (aoPass) {
      // L'interno ha già luci calde proprie: niente alone della pioggia o gocce.
      const indoors = target !== scene;
      const streetBloom = bloomPass.strength;
      const weather = gradePass.uniforms;
      weather.uFilm.value=director?.filter||0;
      weather.uAperture.value=director?.aperture??1;
      if (indoors) {
        bloomPass.strength = 0.26;
        weather.uDrops.value = 0;
        weather.uRain.value = 0;
        weather.uNight.value = 0;
      } else {
        weather.uRain.value = rainAmt;
        weather.uNight.value = isNight() ? 1 : 0;
      }
      const u = gradePass.uniforms.uSunScreen.value;
      u.set(0, 0, 0);
      if (target === scene && !isNight() && rainAmt < 0.8) {
        camera.updateMatrixWorld();
        projectedSun.copy(lightDir).multiplyScalar(900).add(camera.position).project(camera);
        const edge = Math.max(Math.abs(projectedSun.x), Math.abs(projectedSun.y));
        if (projectedSun.z < 1 && edge < 1.15) {
          u.set(projectedSun.x * 0.5 + 0.5, projectedSun.y * 0.5 + 0.5,
            (1 - rainAmt / 0.8) * THREE.MathUtils.smoothstep(1.15 - edge, 0, 0.25));
        }
      }
      camera.updateMatrixWorld();
      if(extreme){
        if(airPass){
          const day=1-roadUniforms.uNight.value,k=indoors||onRoof()?0:day*(1-.75*rainAmt);
          airPass.wanted=k>.02;
          weather.uAir.value.set(sun.color.r,sun.color.g,sun.color.b,k).multiplyScalar(1);
          weather.uAir.value.w=airPass.active&&k>.02?k*(weatherMode==="wet"?1.25:1):0;
          weather.uSunEye.value.copy(lightDir).transformDirection(camera.matrixWorldInverse);
        }
        weather.uExterior.value=+!indoors;
        if(!indoors){
          irradiance??=probes(M);
          const shelter=irradiance.sample(camera.position.x,camera.position.z);
          weather.uCity.value.copy(irradiance.origin);weather.tCity.value=irradiance.tex;
          weather.uViewWorld.value.copy(camera.matrixWorld);
          adaptation+=(1+.14*shelter-adaptation)*.045;
        }
        renderer.toneMappingExposure=baseExposure*(indoors?1:adaptation);
        // Scena e GTAO a risoluzione adattiva; ricostruzione e storia a risoluzione di uscita.
        const out=renderer.domElement;
        if(composer.writeBuffer.width!==out.width||composer.writeBuffer.height!==out.height)
          composer.writeBuffer.setSize(out.width,out.height);
        weather.uCab.value=+!!window.taxi3d?.cockpit;
        weather.uUp.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
        const car=weather.uCar.value.copy(taxi.position);
        car.y+=3+Terrain.heightAt(car.x,car.z);
        weather.uDelta.value.copy(previousCar).applyMatrix4(camera.matrixWorldInverse);
        previousCar.copy(car);car.applyMatrix4(camera.matrixWorldInverse);
        weather.uDelta.value.sub(car);
        if(indoors||weather.uCab.value)car.setScalar(1e5);
        const lamp=weather.uLamp.value;lamp.w=0;
        if(!indoors&&(isNight()||weatherMode==="fog")){
          let best=95**2;
          for(let j=0;j<lampPools.length;j+=2){
            const x=lampPools[j],z=lampPools[j+1];
            const d=(x-camera.position.x)**2+(z-camera.position.z)**2;
            if(d>=best)continue;
            motionPoint.set(x,Terrain.heightAt(x,z)+18,z).applyMatrix4(camera.matrixWorldInverse);
            if(motionPoint.z> -3)continue;
            lamp.set(motionPoint.x,motionPoint.y,motionPoint.z,weatherMode==="fog"?1:.23+.71*rainAmt);
            best=d;
          }
        }
        const nearby=indoors?[]:G.traffic.filter(c=>Math.hypot(c.x-camera.position.x,c.y-camera.position.z)<115);
        nearby.sort((a,b)=>Math.hypot(a.x-camera.position.x,a.y-camera.position.z)-Math.hypot(b.x-camera.position.x,b.y-camera.position.z));
        for(let j=0;j<4;j++){
          const c=nearby[j],center=weather.uTraffic.value[j],delta=weather.uFlowCar.value[j];
          center.w=0;if(!c)continue;
          motionPoint.set(c.x,3+(c.lift||0)+Terrain.heightAt(c.x,c.y),c.y);
          let last=previousTraffic.get(c);
          if(!last){last=motionPoint.clone();previousTraffic.set(c,last);}
          delta.copy(last).applyMatrix4(camera.matrixWorldInverse);
          last.copy(motionPoint);
          motionPoint.applyMatrix4(camera.matrixWorldInverse);delta.sub(motionPoint);
          if(delta.lengthSq()<80)center.set(motionPoint.x,motionPoint.y,motionPoint.z,75);
        }
      }
      const {width,height}=composer.writeBuffer;
      const still=!indoors && camera.matrixWorld.equals(lastView) && !rainAmt;
      lastView.copy(camera.matrixWorld);
      if(historyRT && (historyRT.width!==width||historyRT.height!==height)){
        historyRT.dispose();historyRT=null;stable=0;
      }
      const movingAA=extreme&&!indoors&&!director?.photo;
      stable=(still||movingAA)?stable+1:0;
      weather.uHistory.value=0;
      weather.uFocus.value=director?.focus||0;
      if(stable>1){
        if(!historyRT){
          historyRT=new THREE.WebGLRenderTarget(width,height,{type:THREE.HalfFloatType,depthBuffer:false});
          renderer.initRenderTarget(historyRT);
        }
        // Alterna i due buffer HDR: il risultato precedente è già pronto per
        // la riproiezione. Il readBuffer con profondità resta legato al GTAO.
        if(extreme){
          const previous=composer.writeBuffer;
          composer.renderTarget1=composer.writeBuffer=historyRT;
          historyRT=previous;
        }
        weather.tHistory.value=historyRT.texture;
        weather.uHistory.value=stable>2 ? (still ? .58 : .34-.21*rainAmt) : 0;
        camera.setViewOffset(width,height,stable%2 ? .24 : -.24,stable%4<2 ? .24 : -.24,width,height);
        if(extreme){
          weather.uReproject.value.copy(previousVP).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
          previousVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        }
      }
      try {
        weather.uProj.value.copy(camera.projectionMatrix);
        weather.uInvProj.value.copy(camera.projectionMatrixInverse);
        composer.render();
        if(!extreme&&stable>1)renderer.copyTextureToTexture(composer.writeBuffer.texture,historyRT.texture);
      } finally {
        weather.uHistory.value=0;
        if(stable>1)camera.clearViewOffset();
        bloomPass.strength = streetBloom;
      }
      return;
    }
    composer.render();
  } else {
    renderer.render(target, camera);
  }
}
// ===== Meteo e atmosfera (ispirata a Threejs-Punk): pioggia, strada bagnata, riflessi =====
// La pioggia è un sistema di streak istanziate sul GPU, gli schizzi sono punti procedurali,
// l'asfalto bagnato usa un riflesso planare a metà risoluzione con increspature in spazio mondo.
const RAIN_LAYER = 2;
camera.layers.enable(RAIN_LAYER);
const RAIN_MAX = 4200, SPLASH_MAX = 380, REFLECT_Y = 0.2;
const RAIN_FOG = { day: new THREE.Color("#8794a3"), night: new THREE.Color("#141c2c") };
let weatherMode = "auto";
{
  const wp = (new URLSearchParams(location.search).get("weather") || "").toLowerCase();
  if (["rain","clear","snow","fog","sunset"].includes(wp)) weatherMode = wp;
}
// Acqua a terra: segue la pioggia, resta quando smette e asciuga in circa un minuto e mezzo.
let wetAmt = 0;
let rainAmt = weatherMode === "rain" ? 1 : 0, lookRain = -1, envCloud = 0, wiperT = 0;
let wiperDir = 1, dropAmt = 0, lookFlash = 0;
// Temporale: lampi a raffica con tuono ritardato quando la pioggia è forte.
const lightning = { next: 9 + Math.random() * 12, t: -1, seq: [], flash: 0 };
function audioReady() { return !!(T.audio && T.audio.ready); }
function triggerLightning() {
  lightning.t = 0;
  const strength = 0.65 + Math.random() * 0.35;
  lightning.seq = [
    { at: 0, dur: 0.07, amp: 1.0 },
    { at: 0.12, dur: 0.09, amp: 0.5 },
    { at: 0.3, dur: 0.2, amp: 0.85 * strength },
  ];
  if (audioReady() && typeof T.audio.thunder === "function") {
    try { T.audio.thunder(strength, 0.6 + Math.random() * 1.8); } catch (e) { /* audio non disponibile */ }
  }
  return strength;
}

// --- Pioggia: streak instanziate che seguono la camera e cadono in coordinate mondo ---
const rainGeo = new THREE.InstancedBufferGeometry();
{
  const base = new THREE.PlaneGeometry(1, 1);
  rainGeo.index = base.index;
  rainGeo.setAttribute("position", base.getAttribute("position"));
  rainGeo.setAttribute("uv", base.getAttribute("uv"));
  const drops = new Float32Array(RAIN_MAX * 4);
  let seed = 1337;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return ((seed >>> 8) & 0xffffff) / 0x1000000; };
  for (let i = 0; i < drops.length; i++) drops[i] = rnd();
  rainGeo.setAttribute("aDrop", new THREE.InstancedBufferAttribute(drops, 4));
  rainGeo.instanceCount = RAIN_MAX;
}
const rainMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: {
    uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(96, 46, 96) },
    uWind: { value: new THREE.Vector2(3.4, 1.2) }, uLen: { value: 1.45 }, uWidth: { value: 0.028 },
    uOpacity: { value: 0 }, uColor: { value: new THREE.Color(0.62, 0.72, 0.9) },
  },
  vertexShader: `
    attribute vec4 aDrop;
    uniform float uTime, uLen, uWidth;
    uniform vec3 uCenter, uBox; uniform vec2 uWind;
    varying float vFade; varying float vAlong;
    void main(){
      float sp = 0.72 + 0.56 * aDrop.w;
      vec3 vel = vec3(uWind.x, -28.0, uWind.y);
      vec3 p = aDrop.xyz * uBox + vel * uTime * sp;
      vec3 rel = mod(p - uCenter, uBox) + uCenter - uBox * 0.5;
      vec4 mv = viewMatrix * vec4(rel, 1.0);
      vec3 dirV = normalize((viewMatrix * vec4(vel, 0.0)).xyz);
      vec3 side = normalize(cross(dirV, normalize(-mv.xyz)));
      float along = uv.y;
      mv.xyz += dirV * along * uLen * sp + side * position.x * uWidth * (0.7 + 0.6 * aDrop.w);
      gl_Position = projectionMatrix * mv;
      float dist = length(mv.xyz);
      // Le gocce troppo vicine diventerebbero strisce enormi: sfumano prima del bordo schermo.
      vFade = smoothstep(5.0, 14.0, dist) * (1.0 - smoothstep(46.0, 78.0, dist));
      vAlong = along;
    }`,
  fragmentShader: `
    uniform vec3 uColor; uniform float uOpacity;
    varying float vFade; varying float vAlong;
    void main(){
      float a = uOpacity * vFade * sin(vAlong * 3.14159265);
      if (a < 0.004) discard;
      gl_FragColor = vec4(uColor, a);
    }`,
});
const rainMesh = new THREE.Mesh(rainGeo, rainMat);
rainMesh.frustumCulled = false; rainMesh.renderOrder = 20; rainMesh.layers.set(RAIN_LAYER);
rainMesh.visible = false; scene.add(rainMesh);

// --- Schizzi a terra: anelli che si allargano e svaniscono, senza lavoro sulla CPU ---
const splashGeo = new THREE.BufferGeometry();
{
  const seeds = new Float32Array(SPLASH_MAX * 3);
  let seed = 4242;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return ((seed >>> 8) & 0xffffff) / 0x1000000; };
  for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
  splashGeo.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
}
const splashMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uArea: { value: new THREE.Vector2(64, 64) },
    uScale: { value: 600 }, uOpacity: { value: 0 }, uColor: { value: new THREE.Color(0.7, 0.8, 0.95) },
  },
  vertexShader: `
    uniform float uTime, uScale; uniform vec3 uCenter; uniform vec2 uArea;
    varying float vLife;
    void main(){
      float life = fract(uTime * (1.05 + position.y * 0.5) + position.x * 17.0 + position.z * 9.0);
      vec2 p = position.xz * uArea + vec2(position.x * 11.0, position.y * 6.0) * uTime;
      vec2 rel = mod(p - uCenter.xz, uArea) + uCenter.xz - uArea * 0.5;
      vec4 mv = viewMatrix * vec4(rel.x, 0.42, rel.y, 1.0);
      gl_Position = projectionMatrix * mv;
      float dist = max(1.0, -mv.z);
      gl_PointSize = clamp(uScale * (0.08 + life * 0.34) / dist, 1.0, 14.0);
      vLife = life;
    }`,
  fragmentShader: `
    uniform vec3 uColor; uniform float uOpacity;
    varying float vLife;
    void main(){
      vec2 pc = gl_PointCoord * 2.0 - 1.0;
      float d = length(pc);
      float ring = smoothstep(0.52, 0.82, d) * (1.0 - smoothstep(0.84, 1.0, d));
      float core = (1.0 - smoothstep(0.0, 0.35, d)) * (1.0 - smoothstep(0.15, 0.45, vLife));
      float a = (ring * (1.0 - vLife) + core * 0.8) * uOpacity;
      if (a < 0.004) discard;
      gl_FragColor = vec4(uColor, a);
    }`,
});
const splashPoints = new THREE.Points(splashGeo, splashMat);
splashPoints.frustumCulled = false; splashPoints.renderOrder = 19; splashPoints.layers.set(RAIN_LAYER);
splashPoints.visible = false; scene.add(splashPoints);

// --- Riflesso planare della strada: camera specchiata + clip obliquo in un target a metà risoluzione ---
const refl = { rt: null, cam: null, matrix: new THREE.Matrix4(), frame: 0, w: 0, h: 0, failed: false };
const _rf = {
  pos: new THREE.Vector3(), view: new THREE.Vector3(), target: new THREE.Vector3(), look: new THREE.Vector3(),
  rot: new THREE.Matrix4(), up: new THREE.Vector3(), plane: new THREE.Plane(), clip: new THREE.Vector4(), q: new THREE.Vector4(),
  point: new THREE.Vector3(0, REFLECT_Y, 0), normal: new THREE.Vector3(0, 1, 0),
};
function ensureReflection() {
  if (!Q.reflScale || refl.failed) return false;
  const pr = Q.pixelRatio;
  const scale=extreme&&ultraScale<.9?.375:Q.reflScale;
  const w = Math.max(64, Math.floor(innerWidth * pr * scale));
  const h = Math.max(64, Math.floor(innerHeight * pr * scale));
  try {
    if (!refl.rt) {
      refl.rt = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
        depthBuffer: true, stencilBuffer: false, generateMipmaps: false,
      });
      refl.cam = new THREE.PerspectiveCamera();
      refl.cam.layers.set(0);
      roadUniforms.uReflTex.value = refl.rt.texture;
    } else if (w !== refl.w || h !== refl.h) {
      refl.rt.setSize(w, h);
    }
    if(refl.w!==w||refl.h!==h)refl.valid=false;
    refl.w = w; refl.h = h;
    return true;
  } catch (err) {
    refl.failed = true; Q.reflScale = 0;
    console.warn("Riflessi strada non disponibili:", err);
    return false;
  }
}
function resizeReflection() {
  if (!Q.reflScale || refl.failed) return;
  ensureReflection();
}
function disableReflection(reason) {
  refl.failed = true; Q.reflScale = 0; roadUniforms.uReflOn.value = 0;
  if (refl.rt) { refl.rt.dispose(); refl.rt = null; roadUniforms.uReflTex.value = null; }
  console.warn("Riflessi strada disattivati:", reason);
  toast3d("Riflessi su strada non disponibili: continuo senza.", "info");
}
function renderReflection(inside) {
  refl.updated=false;
  if (inside || !refl.rt || refl.failed || !Q.reflScale || Math.max(rainAmt, extreme || weatherMode === "wet" ? wetAmt : 0) < 0.02) {
    refl.valid=false;roadUniforms.uReflOn.value = 0;return;
  }
  roadUniforms.uReflOn.value = 1;
  refl.frame++;
  const distance=camera.position.distanceToSquared(_rf.pos);
  const turn=refl.rotation?camera.quaternion.angleTo(refl.rotation):Infinity;
  const interval=extreme&&!director?.photo&&ultraScale<.9?(distance<1&&turn<.02?5:3):extreme&&!director?.photo?(distance<.05&&turn<.002?4:2):Q.reflEvery;
  if(refl.valid&&!director?.photo&&distance<225&&turn<.14&&refl.frame%interval!==0)return;
  refl.rotation??=new THREE.Quaternion();
  refl.rotation.copy(camera.quaternion);refl.updated=refl.valid=true;
  placeAll();
  camera.updateMatrixWorld();
  const f = _rf, vc = refl.cam;
  f.pos.setFromMatrixPosition(camera.matrixWorld);
  f.view.subVectors(f.point, f.pos).reflect(f.normal).negate().add(f.point);
  f.rot.extractRotation(camera.matrixWorld);
  f.look.set(0, 0, -1).applyMatrix4(f.rot).add(f.pos);
  f.target.subVectors(f.point, f.look).reflect(f.normal).negate().add(f.point);
  vc.position.copy(f.view);
  f.up.set(0, 1, 0).applyMatrix4(f.rot).reflect(f.normal);
  vc.up.copy(f.up);
  vc.lookAt(f.target);
  vc.near = camera.near;
  vc.far = Math.min(camera.far, extreme&&ultraScale<.9&&!director?.photo?365:560);
  vc.fov = camera.fov; vc.aspect = camera.aspect;
  vc.updateProjectionMatrix();
  vc.updateMatrixWorld();
  // Piano di clipping obliquo (Lengyel): ritaglia tutto ciò che sta sotto la strada.
  f.plane.setFromNormalAndCoplanarPoint(f.normal, f.point);
  f.plane.applyMatrix4(vc.matrixWorldInverse);
  f.clip.set(f.plane.normal.x, f.plane.normal.y, f.plane.normal.z, f.plane.constant);
  const pm = vc.projectionMatrix, e = pm.elements;
  f.q.x = (Math.sign(f.clip.x) + e[8]) / e[0];
  f.q.y = (Math.sign(f.clip.y) + e[9]) / e[5];
  f.q.z = -1.0;
  f.q.w = (1.0 + e[10]) / e[14];
  f.clip.multiplyScalar(2.0 / f.clip.dot(f.q));
  e[2] = f.clip.x; e[6] = f.clip.y; e[10] = f.clip.z + 1.0; e[14] = f.clip.w;
  vc.projectionMatrixInverse.copy(pm).invert();
  // Matrice mondo -> UV del riflesso (stessa convenzione del Reflector di Three.js).
  refl.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  refl.matrix.multiply(pm);
  refl.matrix.multiply(vc.matrixWorldInverse);
  roadUniforms.uReflMatrix.value.copy(refl.matrix);
  const prevRT = renderer.getRenderTarget();
  const prevAutoClear = renderer.autoClear;
  const prevShadow = renderer.shadowMap.autoUpdate;
  const volume=skyUniforms.uExtreme.value;
  if(extreme&&!director?.photo)skyUniforms.uExtreme.value=0;
  for (const m of noReflectMeshes) { m.userData.visto = m.visible; m.visible = false; }
  renderer.shadowMap.autoUpdate = false;
  let renderErr = null;
  // Nessun materiale può leggere l'immagine riflessa mentre la si disegna: la scheda grafica scarterebbe l'oggetto.
  const gw = wetGround.uniforms, dry = gw.uGwWet.value;
  gw.uGwTex.value = null; gw.uGwWet.value = 0;
  try {
    renderer.setRenderTarget(refl.rt);
    renderer.autoClear = true;
    renderer.clear();
    renderer.render(scene, vc);
  } catch (err) { renderErr = err; }
  renderer.setRenderTarget(prevRT);
  renderer.autoClear = prevAutoClear;
  renderer.shadowMap.autoUpdate = prevShadow;
  skyUniforms.uExtreme.value=volume;
  gw.uGwTex.value = refl.rt.texture; gw.uGwWet.value = dry;
  for (const m of noReflectMeshes) if (m.parent) m.visible = m.userData.visto !== false;
  if (renderErr) disableReflection(renderErr);
}

// --- Aspetto: luci, cielo, foschia, emissivi, bloom e grading cambiano con pioggia e notte ---
function currentShiftId() {
  return (G.state === "menu" || !G.run || G.run.visit) ? "" : (G.run.shift?.id || "");
}
const _wetSun=new THREE.Color("#ffc98f");
// Senza turno (visita e giro libero) il sole di Extreme è più basso: le facciate prendono luce di taglio.
const FREE_SKY={sun:"#ffe3bd",sunI:3.0,sunColor:"#ffe0b2",skyTop:"#3f76ba",skyBot:"#f0dfc8",sunDir:new THREE.Vector3(-.60,.44,-.40).normalize()};
function applyLook() {
  const night = isNight(), r = rainAmt, fl = lightning.flash;
  const ultra = quality === "ultra";
  const variant = night ? null : DAY_VARIANTS[currentShiftId()];
  const base = night ? NIGHT : variant ? Object.assign({}, DAY, variant) : DAY;
  const P = ultra ? { ...base, ...(ULTRA_SKY[weatherMode==="sunset"?"punta":night ? "notte" : currentShiftId()]||(extreme?FREE_SKY:null)) } : base;
  lookRain = r;
  lightDir.copy(ultra || variant ? P.sunDir : LIGHT_OFFSET);
  hemi.color.set(ultra ? (night ? "#a4bbef" : "#dfedff") : "#eef5ff");
  hemi.groundColor.set(ultra ? (night ? "#bd8768" : "#e4ad85") : "#a68a62");
  fill.color.set(ultra ? P.fill : "#9db8d8");
  sun.color.set(night ? NIGHT.sun : P.sun);
  skyUniforms.uFair.value = night ? 0.7 : 1;
  hemi.intensity = P.hemiI * (1 + 0.06 * r) * (1 + 1.8 * fl);
  sun.intensity = P.sunI * (1 - 0.66 * r) + 0.9 * fl;
  fill.intensity = P.fillI * (1 + 0.9 * r) * (1 + 1.6 * fl);
  renderer.toneMappingExposure = baseExposure = P.exposure * (1 - 0.06 * r) * (1 + 0.12 * fl);
  const fogRain = night ? RAIN_FOG.night : RAIN_FOG.day;
  scene.fog.color.set(P.fog).lerp(fogRain, 0.62 * r);
  scene.fog.density = P.fogDensity * (1 + 1.25 * r);
  if(ultra && weatherMode==="auto" && currentShiftId()==="mattina")scene.fog.density*=1.6;
  scene.background.set(P.bg).lerp(fogRain, 0.55 * r);
  skyUniforms.top.value.set(P.skyTop); skyUniforms.mid.value.set(P.skyMid); skyUniforms.bottom.value.set(P.skyBot);
  skyUniforms.sunDir.value.copy(P.sunDir); skyUniforms.sunColor.value.set(P.sunColor); skyUniforms.sunI.value = P.sunI_sky;
  skyUniforms.uNight.value = night ? 1 : 0;
  skyUniforms.uCloud.value = r;
  if(weatherMode==="sunset"){
    skyUniforms.top.value.set("#433f84");skyUniforms.mid.value.set("#ed8874");
    skyUniforms.uNight.value=.16;skyUniforms.sunI.value=1.35;
    sun.color.set("#ffad68");sun.intensity=2.15;
    hemi.intensity=1.14;hemi.groundColor.set("#f2a376");
  }
  if(weatherMode==="snow"||weatherMode==="fog"){
    const snow=weatherMode==="snow";
    scene.fog.density=snow ? .0042 : .009;
    scene.fog.color.set(night?0x344259:0xc2ced8);
    skyUniforms.uCloud.value=snow ? .93 : .72;
    skyUniforms.bottom.value.copy(scene.fog.color);
    sun.intensity*=.4;
  }
  if(extreme&&!MOBILE&&!night){
    // Più distacco fra sole e ombra: meno luce diffusa, sole più forte, stessa esposizione media.
    const dry=1-.55*r;
    hemi.intensity*=1-.40*dry;fill.intensity*=1-.35*dry;
    if(!["snow","fog"].includes(weatherMode))sun.intensity*=1+.26*dry;
    if(weatherMode==="wet"){skyUniforms.uCloud.value=.34;scene.fog.density*=1.35;sun.color.lerp(_wetSun,.45);}
  }
  skyUniforms.uFlash.value = fl;
  winGlass.emissiveIntensity = P.win * (1 + 0.22 * r);
  winDim.emissiveIntensity = P.win * 0.4 * (1 + 0.22 * r);
  lampMat.emissiveIntensity = P.lamp * (1 + 0.5 * r);
  for (const sm of signMats) sm.emissiveIntensity = P.sign * (1 + 0.38 * r);
  tailMat.emissiveIntensity = P.tail * (1 + 0.45 * r);
  poolMat.opacity = night ? (extreme?.34:.62) * (1 + 0.18 * r) : 0;
  lampPoolMesh.visible = night;
  beamMesh.visible = night || (ultra && r > .25);
  beamMesh.material.opacity = ultra ? (night ? .41 : .36*r) : .5;
  beamPower=null;
  taxiBeam.intensity = ultra ? (night ? 4.6 : r * 1.4) : night ? 2.6 : 0;
  if(ultra && ["snow","fog"].includes(weatherMode))taxiBeam.intensity=night?4:2.1;
  taxiBeam.angle = ultra ? 0.46 : 0.6;
  taxiBeam.penumbra = ultra ? 0.88 : 0.7;
  if(extreme&&night){
    taxiBeam.angle=.39;taxiBeam.penumbra=.69;taxiBeam.intensity=3.6;
  }
  neonPoolMat.opacity = night ? 0.62 * (1 + 0.22 * r) : 0;
  neonPoolMesh.visible = night;
  // Carrozzeria bagnata: vernice e vetri più lucidi, riflettono meglio l'ambiente.
  const wet = taxi.userData;
  if (wet.paint) {
    wet.paint.roughness = 0.34 - 0.21 * r;
    wet.paint.metalness = 0.12 + 0.1 * r;
    wet.paint.envMapIntensity = 0.7 + 0.85 * r;
    if (wet.alloy) wet.alloy.roughness = 0.32 - 0.14 * r;
    if (wet.darkTrim) wet.darkTrim.roughness = 0.72 - 0.34 * r;
  }
  glass.envMapIntensity = 1.25 + 0.35 * r;
  parkedBodyMat.roughness = 0.32 - 0.18 * r;
  parkedBodyMat.envMapIntensity = 0.95 + 0.5 * r;
  for (const p of trafficCarPaints) {
    p.roughness = ultra ? .245 - .095*r : 0.28 - 0.16 * r;
    p.envMapIntensity = ultra ? 1.08 + .48*r : 0.7 + 0.6 * r;
  }
  scene.environmentIntensity = P.env * (1 - 0.12 * r) * (ultra && !night ? extreme ? .92 : 1.12 : 1);
  if (bloomPass) {
    bloomPass.strength = P.bloom * Q.bloom * (1 + 0.42 * r + 0.6 * fl);
    bloomPass.threshold = P.threshold * (1 - 0.24 * r);
    bloomPass.radius = P.radius;
    if(extreme&&night){bloomPass.strength*=.63;bloomPass.threshold=Math.max(.82,bloomPass.threshold);}
  }
  if (gradePass) {
    const u = gradePass.uniforms;
    u.uNight.value = night ? 1 : 0;
    u.uRain.value = r;
    u.uVignette.value = (night ? 0.46 : 0.38) + 0.1 * r;
    u.uFlash.value = fl;
  }
}

// --- Selettore meteo nella pausa e modalità automatica legata al turno ---
const WEATHER_LABELS = { auto: "Automatico", clear: "Sereno", rain: "Pioggia", snow:"Neve",fog:"Nebbia",sunset:"Tramonto",wet:"Dopo la pioggia" };
function weatherTarget() {
  if (weatherMode === "rain") return 1;
  if (weatherMode !== "auto") return 0;
  if (G.state === "menu" || !G.run) return 0;
  if (G.run.visit) return 0;
  const id = G.run.shift?.id;
  return id === "movida" ? 1 : id === "punta" ? 0.45 : 0;
}
function weatherNowLabel() {
  const target = weatherTarget();
  if (weatherMode !== "auto") return WEATHER_LABELS[weatherMode];
  return target > 0.75 ? "Pioggia" : target > 0.2 ? "Pioggerella" : target > 0.02 ? "In arrivo" : "Sereno";
}
const weatherPicker = document.createElement("div");
weatherPicker.className = "quality-picker weather-picker";
weatherPicker.innerHTML = `
  <span class="quality-title">METEO</span>
  <div class="quality-btns">
    <button type="button" class="btn btn-small q-btn" data-weather="auto">AUTO</button>
    <button type="button" class="btn btn-small q-btn" data-weather="clear">SERENO</button>
    <button type="button" class="btn btn-small q-btn" data-weather="rain">PIOGGIA</button>
    <button type="button" class="btn btn-small q-btn" data-weather="wet">DOPO LA PIOGGIA</button>
    <button type="button" class="btn btn-small q-btn" data-weather="fog">NEBBIA</button>
    <button type="button" class="btn btn-small q-btn" data-weather="snow">NEVE</button>
    <button type="button" class="btn btn-small q-btn" data-weather="sunset">TRAMONTO</button>
  </div>
  <span class="weather-now"></span>`;
{
  const pauseBox = document.querySelector("#screen-pause .menu-buttons");
  if (pauseBox) pauseBox.append(weatherPicker);
}
for (const b of weatherPicker.querySelectorAll("[data-weather]")) {
  b.addEventListener("click", () => {
    try { T.ensureAudio?.(); T.audio?.click?.(); } catch (e) { /* audio non disponibile */ }
    setWeather(b.dataset.weather);
  });
}
function updateWeatherUI() {
  for (const b of weatherPicker.querySelectorAll("[data-weather]")) {
    b.classList.toggle("active", b.dataset.weather === weatherMode);
  }
  const now = weatherPicker.querySelector(".weather-now");
  if (now) now.textContent = "Meteo: " + weatherNowLabel() + (weatherMode === "auto" ? " · automatico" : " · manuale");
}
function setWeather(mode, instant = false) {
  if (!Object.hasOwn(WEATHER_LABELS,mode)) return false;
  weatherMode = mode;
  updateWeatherUI();
  if (instant) { rainAmt = weatherTarget(); wetAmt = mode === "wet" ? .92 : rainAmt; }
  applyLook();
  envCloud=rainAmt;
  rebuildEnv(isNight());
  return true;
}
updateWeatherUI();

// --- Applicazione del profilo qualità al meteo e aggiornamento per frame ---
function applyWeatherQuality() {
  rainGeo.instanceCount = Math.max(1, Math.min(RAIN_MAX, Q.rain | 0));
  splashGeo.setDrawRange(0, Math.max(0, Math.min(SPLASH_MAX, Q.splash | 0)));
  roadUniforms.uRippleOn.value = Q.ripples ? 1 : 0;
  splashMat.uniforms.uScale.value = innerHeight * Q.pixelRatio * 0.9;
  if (Q.reflScale > 0 && !refl.failed) ensureReflection();
  else roadUniforms.uReflOn.value = 0;
}
function updateWeatherFrame(dt, inside) {
  const target = weatherTarget();
  if (Math.abs(rainAmt - target) > 0.0005) {
    rainAmt += (target - rainAmt) * Math.min(1, dt * 0.75);
    if (Math.abs(rainAmt - target) < 0.002) rainAmt = target;
    updateWeatherUI();
  }
  if (rainAmt !== lookRain) applyLook();
  if (Math.abs(rainAmt - envCloud) > 0.3 || (rainAmt === 0 && envCloud !== 0) || (rainAmt === 1 && envCloud !== 1)) {
    envCloud = rainAmt; rebuildEnv(isNight());
  }
  const t = (performance.now() * 0.001) % 1000;
  const night = isNight();
  const onFootNow = G.onFoot && G.state !== "menu";
  wetAmt = Math.max(rainAmt, weatherMode === "wet" ? Math.min(.92, wetAmt + dt * .5) : wetAmt - dt / 90, 0);
  // In Extreme tutto il suolo bagnato passa da js/bagnato3d.js; negli altri profili resta l'asfalto di prima.
  const allGround = extreme && !inside && !MOBILE;
  roadUniforms.uWet.value = allGround ? 0 : weatherMode === "wet" ? wetAmt : rainAmt;
  const gw = wetGround.uniforms;
  gw.uGwWet.value = allGround ? wetAmt : 0; gw.uGwRain.value = rainAmt; gw.uGwTime.value = t;
  gw.uGwOn.value = roadUniforms.uReflOn.value; gw.uGwTex.value = roadUniforms.uReflTex.value; gw.uGwMat.value = roadUniforms.uReflMatrix.value;
  roadUniforms.uRain.value = rainAmt;
  roadUniforms.uTime.value = t;
  const dusk=hour!==null?1-THREE.MathUtils.smoothstep(Math.sin((hour-6)*Math.PI/12),-.15,.16):+night;
  roadUniforms.uNight.value=dusk;
  edifici.update(camera.position.x,camera.position.z,dusk,season===3);
  baked.update(extreme&&!inside,camera.position.x,camera.position.z,dusk,dt);
  if(hour!==null){
    winGlass.emissiveIntensity=ULTRA_SKY.notte.win*dusk*(1+.22*rainAmt);
    winDim.emissiveIntensity=.4*winGlass.emissiveIntensity;
    lampMat.emissiveIntensity=THREE.MathUtils.lerp(DAY.lamp,ULTRA_SKY.notte.lamp,dusk)*(1+.5*rainAmt);
    poolMat.opacity=.34*dusk*(1+.18*rainAmt);
    lampPoolMesh.visible=neonPoolMesh.visible=dusk>.005;
  }
  skyUniforms.uTime.value = t;
  swayU.uSwayT.value = t; swayU.uSwayK.value = 1 + 1.6 * rainAmt;
  // Neon: insegne pulsanti con sfarfallio occasionale, chiazze colorate sui marciapiedi.
  {
    const sign=THREE.MathUtils.lerp(DAY.sign,NIGHT.sign,dusk);
    for (let i = 0; i < signMats.length; i++) {
      const pulse = 1 + 0.13 * Math.sin(t * (1.15 + i * 0.21) + i * 1.7);
      const flicker = (night && i === 3 && Math.sin(t * 27.0) > 0.9) ? 0.55 : 1;
      signMats[i].emissiveIntensity = sign * (1 + 0.38 * rainAmt) * pulse * flicker * (1+.12*dusk);
    }
    neonPoolMat.opacity = dusk * 0.62 * (1 + 0.22 * rainAmt) * (1 + 0.1 * Math.sin(t * 1.6));
  }
  const showRain = rainAmt > 0.01 && !inside;
  rainMesh.visible = showRain;
  splashPoints.visible = showRain && Q.splash > 0 && rainAmt > 0.2;
  if (showRain) {
    // In vista panoramica il volume di pioggia resta centrato sul taxi, non sulla camera alta.
    const cx = (!chase && !onFootNow) ? G.player.x : camera.position.x;
    const cz = (!chase && !onFootNow) ? G.player.y : camera.position.z;
    rainMat.uniforms.uTime.value = t;
    rainMat.uniforms.uCenter.value.set(cx, 21, cz);
    rainMat.uniforms.uOpacity.value = rainAmt * (night ? 0.44 : 0.36);
    splashMat.uniforms.uTime.value = t;
    splashMat.uniforms.uCenter.value.set(cx, 0, cz);
    splashMat.uniforms.uOpacity.value = rainAmt * (night ? 0.3 : 0.22);
  }
  // Tergicristalli: spazzano il parabrezza finché piove, altrimenti tornano a riposo.
  const wipersOn = rainAmt > 0.08 && !inside;
  const wipers = taxi.userData.wipers;
  if (wipers) {
    if (wipersOn) {
      wiperT += dt * (4.4 + 1.6 * rainAmt);
      for (let i = 0; i < wipers.length; i++) wipers[i].rotation.x = Math.sin(wiperT + i * 0.4) * 0.62;
      // Scatto del tergicristallo a ogni inversione di corsa.
      const dirNow = Math.cos(wiperT) >= 0 ? 1 : -1;
      if (dirNow !== wiperDir) {
        wiperDir = dirNow;
        if (G.state === "playing" && audioReady() && typeof T.audio.wiper === "function") {
          try { T.audio.wiper(); } catch (e) { /* audio non disponibile */ }
        }
      }
    } else {
      for (const w of wipers) w.rotation.x += (0 - w.rotation.x) * Math.min(1, dt * 6);
    }
  }
  // Gocce sul parabrezza davanti alla camera in vista guida, spazzate dai tergicristalli.
  if (gradePass) {
    const gu = gradePass.uniforms;
    const dropTarget = (wipersOn && !onFootNow && chase && G.state === "playing") ? rainAmt : 0;
    dropAmt += (dropTarget - dropAmt) * Math.min(1, dt * 3.5);
    if (dropAmt < 0.002) dropAmt = 0;
    gu.uDrops.value = dropAmt;
    gu.uWipe.value = (wipersOn && !onFootNow) ? ((wiperT / Math.PI) % 2 + 2) % 2 : -1;
    gu.uWipeRate.value = 4.4 + 1.6 * rainAmt;
    gu.uAspect.value = camera.aspect;
  }
  // Temporale: lampi e tuoni solo con pioggia forte, mai al coperto o in pausa.
  const stormy = rainAmt > 0.55 && !inside && G.state === "playing";
  if (stormy && lightning.t < 0) {
    lightning.next -= dt;
    if (lightning.next <= 0) triggerLightning();
  } else if (!stormy && lightning.t < 0) {
    lightning.next = Math.max(lightning.next, 4);
  }
  if (!stormy) {
    lightning.t = -1; lightning.seq = []; lightning.flash = 0;
    lightning.next = Math.max(lightning.next, 4);
  }
  if (lightning.t >= 0) {
    lightning.t += dt;
    let f = 0;
    for (let i = 0; i < lightning.seq.length; i++) {
      const p = lightning.seq[i];
      if (lightning.t >= p.at && lightning.t < p.at + p.dur) {
        const k = 1 - (lightning.t - p.at) / p.dur;
        f = Math.max(f, p.amp * (0.35 + 0.65 * k));
      }
    }
    lightning.flash = f;
    if (lightning.t > 0.75) {
      lightning.t = -1; lightning.seq = []; lightning.flash = 0;
      lightning.next = 11 + Math.random() * 15;
    }
  } else if (lightning.flash !== 0) {
    lightning.flash = 0;
  }
  if (lightning.flash !== lookFlash) {
    lookFlash = lightning.flash;
    applyLook();
  }
  // Audio pioggia sintetizzato: scroscio, rimbombo e gocce, attenuato dentro i locali.
  if (audioReady() && typeof T.audio.rainUpdate === "function") {
    try { T.audio.rainUpdate(dt, rainAmt, inside, G.state === "playing"); } catch (e) { /* audio non disponibile */ }
  }
  {
    const snowy=weatherMode==="snow";
    const snow=roadUniforms.uSnow;
    snow.value=THREE.MathUtils.damp(snow.value,snowy?1:0,snowy ? .22 : 1.6,dt);
    if(night||weatherMode==="sunset"){
      const rise=THREE.MathUtils.smoothstep(G.run?.elapsed??30,0,24);
      winGlass.emissiveIntensity=.24+.57*rise;
      winDim.emissiveIntensity=.06+.32*rise*(.92+.08*Math.sin(t*.38));
    }
  }
  renderReflection(inside);
}
applyWeatherQuality();
// ===== Qualità adattiva, selettore nella pausa e contatore FPS =====
const QUALITY_LABELS = { extreme:"Extreme",ultra: "Ultra", high: "Alta", medium: "Media", low: "Bassa" };
const perf = { fps: 60, last: performance.now(), warmup: performance.now() + 4500, window: 0, frames:0, times: [], stalls: 0, bad: 0, good: 0, chipAt: 0 };
function toast3d(text, cls) {
  const box = document.getElementById("toasts");
  if (!box) return;
  const d = document.createElement("div");
  d.className = "toast " + (cls || "");
  d.textContent = text;
  box.appendChild(d);
  while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(() => { d.classList.add("out"); setTimeout(() => d.remove(), 420); }, 3200);
}
function perfReset() {
  perf.window = 0; perf.frames=0; perf.bad = 0; perf.good = 0; perf.slow=0;
  perf.warmup = performance.now() + 3000;
  perf.last = performance.now();
}
// Selettore qualità nel menu di pausa (la vista 3D esiste solo qui).
const qualityPicker = document.createElement("div");
qualityPicker.className = "quality-picker";
qualityPicker.innerHTML = `
  <span class="quality-title">QUALITÀ 3D</span>
  <div class="quality-btns">
    <button type="button" class="btn btn-small q-btn" data-quality="auto">AUTO</button>
    <button type="button" class="btn btn-small q-btn" data-quality="extreme">EXTREME</button>
    <button type="button" class="btn btn-small q-btn" data-quality="ultra">ULTRA</button>
    <button type="button" class="btn btn-small q-btn" data-quality="high">ALTA</button>
    <button type="button" class="btn btn-small q-btn" data-quality="medium">MEDIA</button>
    <button type="button" class="btn btn-small q-btn" data-quality="low">BASSA</button>
  </div>
  <span class="quality-now"></span>`;
const pauseButtons = document.querySelector("#screen-pause .menu-buttons");
const seasons=["primavera","estate","autunno","inverno"];
let season=1;
try{const id=seasons.indexOf(localStorage.getItem("gttSeason"));if(id>=0)season=id;}catch{}
function setSeason(name){
  if(!seasons.includes(name))return false;
  const era=season;season=seasons.indexOf(name);
  if((era===3)!==(season===3)&&piazzeVicine(centerX,centerY,700).some(p=>p.inverno.length))centerX=centerY=Infinity; // l'albero di Natale è solido solo d'inverno
  try{localStorage.setItem("gttSeason",name);}catch{}
  updateQualityUI();return true;
}
const seasonButton=document.createElement("button");
seasonButton.className="btn btn-small";seasonButton.type="button";seasonButton.id="extreme-season";
seasonButton.onclick=()=>setSeason(seasons[(season+1)%4]);
qualityPicker.append(seasonButton);
const timeButton=document.createElement("button");
timeButton.className="btn btn-small";timeButton.type="button";timeButton.id="extreme-time";
const times=[null,"ciclo",5.9,9,13,17.9,22];
function setHour(value){
  if(!(value===null||value==="ciclo"||Number.isFinite(value)))return false;
  cycle=value==="ciclo";
  hour=cycle?(G.nightTint?21:8):value===null?null:((value%24)+24)%24;
  applyDayNight(isNight());updateQualityUI();return true;
}
timeButton.onclick=()=>setHour(times[(times.indexOf(cycle?"ciclo":hour)+1)%times.length]);
const extremeButtons=document.createElement("div");
extremeButtons.className="quality-btns";extremeButtons.append(seasonButton,timeButton);
let gpuCity=false,cityActive=false;
const cityButton=document.createElement("button");
cityButton.type="button";cityButton.id="extreme-gpu";cityButton.className="btn btn-small";
cityButton.title="Anteprima diurna con meteo sereno. Gli altri effetti usano WebGL.";
cityButton.onclick=()=>{gpuCity=!gpuCity;updateQualityUI();};
if(ultraAvailable&&navigator.gpu)extremeButtons.append(cityButton);
qualityPicker.append(extremeButtons);
if (pauseButtons) pauseButtons.append(qualityPicker);
for (const b of qualityPicker.querySelectorAll("[data-quality]")) {
  b.addEventListener("click", () => {
    try { T.ensureAudio?.(); T.audio?.click?.(); } catch (e) { /* audio non disponibile */ }
    const target = b.dataset.quality;
    if (target === "auto") setAutoQuality(); else setQuality(target);
  });
}
function updateQualityUI() {
  for (const b of qualityPicker.querySelectorAll("[data-quality]")) {
    b.classList.toggle("active", b.dataset.quality === (qualityMode === "auto" ? "auto" : profile));
  }
  const now = qualityPicker.querySelector(".quality-now");
  if (now) now.textContent = "Profilo attivo: " + QUALITY_LABELS[profile] + (qualityMode === "auto" ? " · automatico" : " · manuale");
  seasonButton.textContent="Stagione: "+seasons[season]+" ›";
  cityButton.style.display=extreme?"inline-block":"none";
  cityButton.disabled=outdoorFailed();
  cityButton.setAttribute("aria-pressed",String(gpuCity&&!cityButton.disabled));
  cityButton.textContent=cityButton.disabled?"WebGPU non disponibile":!gpuCity?"WebGPU città: OFF":cityActive?"WebGPU città: ON":"WebGPU città: attesa";
  timeButton.textContent="Ora: "+(cycle?"ciclo":hour===null?"turno":`${Math.floor(hour)}:${String(Math.round(hour%1*60)).padStart(2,"0")}`)+" ›";
}
updateQualityUI();
// Contatore FPS/draw call: F3 oppure ?fps=1.
const perfChip = document.createElement("div");
perfChip.className = "perf-chip hidden";
document.getElementById("app").append(perfChip);
let showPerf = new URLSearchParams(location.search).get("fps") === "1";
function updatePerfChip() {
  perfChip.classList.toggle("hidden", !showPerf);
  if (!showPerf) return;
  const r = renderer.info.render;
  perfChip.textContent = Math.round(perf.fps) + " FPS · " + (qualityMode === "auto" ? "AUTO " : "") + QUALITY_LABELS[profile] +
    (quality === "ultra" ? ` · ${renderer.domElement.width}×${renderer.domElement.height}` : "") +
    " · " + r.calls + " DC · " + Math.round(r.triangles / 1000) + "k TRI";
}
addEventListener("keydown", (e) => {
  if (e.code === "F3") { e.preventDefault(); showPerf = !showPerf; updatePerfChip(); }
});
function perfFrame(now) {
  const delta = Math.min(0.5, Math.max(0.0001, (now - perf.last) / 1000));
  perf.last = now;
  if (document.hidden || G.state!=="playing" || G.modal || renderer.getContext().isContextLost()) {
    perf.frames=perf.window=perf.bad=perf.good=perf.slow=0;perf.idle=true;
    return;
  }
  // All'inizio della partita e a ogni cambio di camera si preparano effetti nuovi: si misura dopo.
  if(perf.idle||perf.camera!==cameraMode){perf.idle=false;perf.camera=cameraMode;perfReset();}
  // La media dei reciproci sovrastima gli FPS quando si perdono fotogrammi.
  perf.fps = 1/(.92/perf.fps+.08*delta);
  if (now < perf.warmup) return;
  // Gli scatti di caricamento non sono un gioco lento: i fotogrammi lunghissimi contano solo se sono tutti di fila.
  if (delta > .12) { if (++perf.stalls < 8) return; } else perf.stalls = 0;
  perf.window += delta;
  perf.frames++;perf.times.push(delta);
  if (perf.window < 1.6) return;
  // Media senza il 10% di fotogrammi peggiori: uno scatto non deve abbassare la qualità, un ritmo lento sì.
  const times=perf.times.sort((a,b)=>a-b),kept=Math.max(1,Math.ceil(times.length*.9));
  let spent=0;for(let i=0;i<kept;i++)spent+=times[i];
  const measured=kept/spent;perf.times=[];
  perf.frames=perf.window=0;
  const idx=levels3d.indexOf(profile);
  if (quality === "ultra") {
    // Prima si riduce la risoluzione interna; il profilo si abbassa solo se non basta.
    const roomy=ultraScale>(extreme?.62:.73);
    perf.slow=measured<40&&!(extreme&&roomy)?(perf.slow||0)+1:0;
    if(perf.slow>=2){
      fallbackAuto(idx-1,"FPS bassi",measured<25?"low":autoQuality);
      return;
    }
    // Ridimensiona solo su Retina/grandi finestre, dopo più finestre di misura.
    const pixels = innerWidth * innerHeight * QUALITY_SETTINGS.ultra.pixelRatio ** 2;
    const floor = Math.min(1, Math.max(extreme?.6:0.72, Math.sqrt((extreme?1.45e6:3.6e6) / Math.min(pixels, Q.maxPixels))));
    perf.bad = measured < (extreme?51:49) ? perf.bad + 1 : 0;
    perf.good = measured > 58 ? perf.good + 1 : 0;
    const next = Math.max(floor, Math.min(1, ultraScale + (extreme&&measured<44 ? -0.15 : perf.bad >= 2 ? -0.1 : perf.good >= 6 ? 0.05 : 0)));
    if (ultraScale !== next) { ultraScale = next; resize(); perfReset(); if(extreme)perf.warmup-=1800; }
    if(!extreme&&qualityMode==="auto"&&autoLimit>idx&&ultraScale===1&&perf.good>=7)
      applyQuality("extreme");
    return;
  }
  if (qualityMode !== "auto") { perf.bad = perf.good = 0; return; }
  if (measured < 40 && idx > 0) {
    perf.good = 0;
    if (++perf.bad >= 2) {
      perf.bad = 0;
      autoLimit=idx-1;
      const next = levels3d[autoLimit];
      if (applyQuality(next)) {
        perfReset();
        toast3d("Qualità 3D ridotta a " + QUALITY_LABELS[next] + " per mantenere la fluidità.", "info");
      }
    }
  } else if (measured > 56 && idx < autoLimit) {
    perf.bad = 0;
    if (++perf.good >= 7) {
      perf.good = 0;
      const next = levels3d[idx + 1];
      if (applyQuality(next)) {
        perfReset();
        toast3d("Qualità 3D aumentata a " + QUALITY_LABELS[next] + ".", "good");
      }
    }
  } else {
    perf.bad = perf.good = 0;
  }
}
// Al cambio di qualità gli shader vanno ricompilati: si fa in sottofondo, con il gioco fermo
// e un avviso a schermo, invece di bloccare la pagina al primo fotogramma.
var preparing=false,prepareTurn=0,prepareVeil=null;
function prepareShaders(){
  if(!renderer.extensions.has("KHR_parallel_shader_compile")||renderer.getContext().isContextLost())return;
  const turn=++prepareTurn;preparing=true;
  if(!prepareVeil){
    prepareVeil=document.createElement("div");
    prepareVeil.setAttribute("role","status");
    prepareVeil.textContent="Preparo la grafica…";
    prepareVeil.style.cssText="position:fixed;inset:0;z-index:1900;display:flex;align-items:center;justify-content:center;background:rgba(20,16,13,.92);color:#ffd447;font:700 18px system-ui,sans-serif";
    document.body.append(prepareVeil);
  }
  const done=()=>{
    if(turn!==prepareTurn||!preparing)return;
    preparing=false;prepareVeil?.remove();prepareVeil=null;perfReset();
  };
  setTimeout(done,20000);
  const target=renderer.getRenderTarget();
  try{
    // Le varianti dipendono da dove si disegna: con gli effetti la scena va in un buffer HDR.
    renderer.setRenderTarget(composer?composer.readBuffer:null);
    renderer.compileAsync(scene,camera).then(done,done);
  }catch{done();}
  finally{renderer.setRenderTarget(target);}
}
function applyQuality(name) {
  if (!Object.hasOwn(QUALITY_SETTINGS,name) || name === profile) return false;
  profile=name;extreme=name==="extreme";quality=extreme?"ultra":name;
  roadUniforms.uExtreme.value=+extreme;
  liberta.photographic(extreme);
  landmarks.photographic(extreme);
  edifici.setQuality(name);
  updateWeatherUI();
  ultraScale = initialScale();
  perfReset();
  tuneShadows();
  loadSurfaceDetails();
  if(extreme)clouds.load();
  surfaces.setEnabled(quality === "ultra",extreme);
  setCarQuality(quality === "ultra", quality !== "low");
  setPeopleQuality(quality !== "low");
  parkedDirty=true;
  updatePavement();
  updateCityDetails();
  Object.assign(Q, QUALITY_SETTINGS[name]);
  fitPixelRatio();
  renderer.setPixelRatio(outputRatio());
  renderer.setSize(innerWidth, innerHeight);
  if (sun.shadow.mapSize.x !== Q.shadow) {
    sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  Object.assign(sun.shadow.camera, { left: -Q.shadowRange, right: Q.shadowRange, top: Q.shadowRange, bottom: -Q.shadowRange });
  sun.shadow.camera.updateProjectionMatrix();
  disposePost();
  if (Q.post) initPost();
  else applyDayNight(isNight());
  applyWeatherQuality();
  applyLook();
  updateQualityUI();
  prepareShaders();
  return true;
}
function fallbackAuto(limit,reason,start=autoQuality){
  qualityMode="auto";
  autoLimit=Math.min(limit,maxLevel);
  applyQuality(levels3d[Math.min(levels3d.indexOf(start),autoLimit)]);
  perfReset();
  updateQualityUI();
  toast3d(`${reason} · AUTO: ${QUALITY_LABELS[profile]}`,"info");
}
function setQuality(name, manual = true) {
  if (!Object.hasOwn(QUALITY_SETTINGS,name)) return false;
  if(heavy(name)&&!ultraAvailable){
    fallbackAuto(2,"GPU non compatibile con "+QUALITY_LABELS[name]);
    return false;
  }
  if (manual) qualityMode = "manual";
  const changed = applyQuality(name);
  updateQualityUI();
  return changed;
}
function setAutoQuality() {
  qualityMode = "auto";
  autoLimit=maxLevel;
  perfReset();
  applyQuality(autoQuality);
  updateQualityUI();
  return true;
}
function resize() {
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  fitPixelRatio(); renderer.setPixelRatio(outputRatio()); renderer.setSize(innerWidth,innerHeight);
  if (composer) { composer.setPixelRatio(Q.pixelRatio); composer.setSize(innerWidth, innerHeight); if (gradePass) gradePass.uniforms.uTexel.value.set(1 / Math.max(1, innerWidth * Q.pixelRatio), 1 / Math.max(1, innerHeight * Q.pixelRatio)); }
  resizeReflection();
  splashMat.uniforms.uScale.value = innerHeight * Q.pixelRatio * 0.9;
}
addEventListener("resize",resize); resize();
let life,director;
initPost();
if(unsupported)toast3d("GPU non compatibile con "+QUALITY_LABELS[qualityParam]+" · AUTO: "+QUALITY_LABELS[profile],"info");
const timer=new THREE.Timer(); timer.connect(document);
// Valore che insegue un bersaglio in movimento, con la soluzione esatta: il ritardo resta uguale anche se i fotogrammi
// durano ora 16 ora 33 ms. Con il semplice lerp l'auto tremava rispetto alla camera ogni volta che il ritmo cambiava.
const _step=new THREE.Vector3();
function chaseTo(value,goal,before,k,dt){
  if(!(dt>0))return;
  const e=Math.exp(-k*dt);_step.subVectors(goal,before).divideScalar(dt*k);
  if(_step.lengthSq()*k*k>640000)_step.set(0,0,0); // salto, non movimento
  value.sub(before).add(_step).multiplyScalar(e).add(goal).sub(_step);
}
const placeAll=takeOver(scene);
const focusBefore=new THREE.Vector3(),goalBefore=new THREE.Vector3();
renderer.setAnimationLoop(stamp=>{
  if(preparing)return;
  renderer.info.reset();
  perfFrame(performance.now());
  timer.update(stamp); // stesso orologio della simulazione (js/game.js): due tempi diversi facevano vibrare l'auto
  const dt=director?.photo?0:Math.min(0.05,Math.max(0,timer.getDelta()))*(G.packOpen ? .18 : 1);
  bars3d.frame(dt);
  serata.update(dt);
  rail.update(dt,G.player.x,G.player.y,()=>T.audio&&T.audio.bell&&T.audio.bell());
  if(plazaCamera && !G.run?.visit) { plazaCamera=false; if(!chase) setCamera(Number(localStorage.getItem("taxiUdineCamera")) === 1 ? 1 : 0); }
  const onFoot=G.onFoot && G.state!=="menu";
  const inside=!!bars3d.inside();
  const p=G.player, x=G.camera.x, z=G.camera.y;
  const practice=G.run?.practice && G.state!=="menu";
  // A piedi (o dentro un locale) i suggerimenti di guida lasciano spazio a quelli pedonali.
  const showPractice=practice && !onFoot && !(MOBILE&&G.run.visit&&!G.run.visitLabel);
  document.documentElement.classList.toggle("practice-mode",!!practice);
  practiceInfo.classList.toggle("hidden",!showPractice);
  const visiting=practice && G.run.visit;
  if(showPractice) {
    if(visiting) practiceInfo.textContent=G.run.mission ? "MISSIONE · TURNO IN PAUSA · P MENU" : G.run.visitLabel || "VISITA LIBERA · C CAMBIA CAMERA · P MENU";
    else if(practicePoints.length) {
      const point=practicePoints[practiceIndex];
      if(G.state==="playing" && Math.hypot(point.x-p.x,point.y-p.y)<52) {
        practiceIndex++;
        if(practiceIndex===practicePoints.length) {practiceIndex=0;practiceLap++;lapStarted=G.run.elapsed;}
        G.route={poly:[{x:p.x,y:p.y},...practicePoints.slice(practiceIndex)]};
      }
      practiceInfo.textContent=`GIRO ${practiceLap} · ${Math.floor(G.run.elapsed-lapStarted)} s · PASSAGGIO ${practiceIndex+1}/${practicePoints.length}`;
    }
  }
  // Ricostruisce la zona solo se ci si allontana molto: evita ricariche continue durante la guida.
  streamCity(x,z);
  taxi.position.set(p.x,0.35+(p.lift||0)+(p.onBridge?0:liberta.pavingLift(p.x,p.y))-(p.sink||0),p.y); taxi.rotation.y=-p.angle;
  waterFx.frame(G.state==="paused"?0:Math.min(dt,.05),isNight(),renderer.domElement.height);waterFx.cull(camera.position.x,camera.position.z);
  taxi.userData.paint.color.set(T.taxiColor());
  if(taxi.userData.tint) taxi.userData.tint.set(T.taxiColor());
  const dmgT=p.dmg||0;
  if(dmgT>0.01) { taxi.userData.paint.color.lerp(_dk,dmgT*0.55); if(taxi.userData.tint) taxi.userData.tint.lerp(_dk,dmgT*0.55); }
  const moving=!onFoot && (G.state==="playing" || G.state==="menu");
  if(moving) taxi.userData.roll+=(p.vf||0)*dt/(taxi.userData.wheelRadius||2.2);
  taxi.userData.wheels.forEach(({pivot,wheel,front})=>{
    pivot.rotation.y=front?-(p.fis?p.fis.d||0:p.steer*0.42):0;
    wheel.rotation.z=-taxi.userData.roll;
  });
  const taxiBody=taxi.userData.body;
  free.frame(dt);
  nausea(dt);
  // Sospensioni morbide: la scocca è su molle poco smorzate. Il muso affonda in frenata, si alza in
  // accelerazione, e in curva si inclina verso l'esterno; dopo ogni spinta oscilla una volta e si assesta.
  if(dt>0 && G.state==="playing" && !onFoot) {
    const dtc=Math.min(dt,0.05), vfNow=p.vf||0, cl=THREE.MathUtils.clamp;
    if(susp.lastAngle===null) susp.lastAngle=p.angle;
    susp.aLong+=(cl((vfNow-lastVf)/dtc,-260,200)-susp.aLong)*Math.min(1,dtc*10); lastVf=vfNow;
    let dA=p.angle-susp.lastAngle; dA=Math.atan2(Math.sin(dA),Math.cos(dA)); susp.lastAngle=p.angle;
    susp.omega+=(cl(dA/dtc,-3.5,3.5)-susp.omega)*Math.min(1,dtc*10);
    const pitchT=cl(susp.aLong*.00032,-.027,.018), rollT=cl(-(vfNow*susp.omega)*.00026,-.048,.048);
    const K=54, C=12;
    susp.pv+=(-K*(susp.pitch-pitchT)-C*susp.pv)*dtc; susp.pitch+=susp.pv*dtc;
    susp.rv+=(-K*(susp.roll-rollT)-C*susp.rv)*dtc; susp.roll+=susp.rv*dtc;
  } else {
    const k=1-Math.exp(-6*Math.max(dt,0));
    susp.pitch*=1-k; susp.roll*=1-k; susp.pv=susp.rv=0; susp.aLong=susp.omega=0; susp.lastAngle=null;
  }
  if(p.fis&&!onFoot){susp.pitch=p.fis.be;susp.roll=p.fis.ro;} // guida realistica: assetto vero, dalle quattro molle
  taxiBody.rotation.z=susp.pitch; taxiBody.rotation.x=susp.roll; taxiBody.position.y=p.fis?p.fis.z*2.4:0;
  if(p.plunge){const s=p.plunge.t;taxiBody.rotation.z-=.16*Math.exp(-s*.9)*Math.min(1,s*6)+.05;taxiBody.rotation.x+=Math.sin(s*2.3)*.05;} // muso in acqua
  // Danni: carrozzeria accartocciata e storta, fumo dal cofano, ogni tanto qualche scintilla.
  taxiBody.scale.x=1-0.06*dmgT; taxiBody.rotation.y=(p.pull||0)*dmgT*0.045;
  if(dmgT>0.4 && !onFoot && G.state==="playing") {
    smokeAcc+=dt*(4+14*dmgT);
    while(smokeAcc>1) {
      smokeAcc-=1;
      fx.emitSmoke(p.x+Math.cos(p.angle)*8.5,7+(p.lift||0),p.y+Math.sin(p.angle)*8.5,{size:3.6,grow:2.8,life:1.6,up:12,spread:4,color:dmgT>0.7?"#202022":"#8c8c90",opacity:0.55});
    }
    if(dmgT>0.8 && Math.random()<dt*2) fx.emitSparks(p.x+Math.cos(p.angle)*9,4+(p.lift||0),p.y+Math.sin(p.angle)*9,4,0,0,30);
  }
  // Fumo dalle gomme (derapata, frenata forte) e polvere fuori strada; scintille quando parte la spinta in uscita di derapata.
  if(!onFoot && G.state==="playing") {
    const ca=Math.cos(p.angle), sa=Math.sin(p.angle), y0=1.4+(p.lift||0);
    const emit=(key,rate,fn)=>{ fxAcc[key]+=dt*rate; while(fxAcc[key]>1){ fxAcc[key]-=1; fn(); } };
    if(p.fxDrift) emit("d",46,()=>{ const sd=Math.random()<0.5?-1:1; fx.emitSmoke(p.x-ca*7-sa*sd*4,y0,p.y-sa*7+ca*sd*4,{size:2.8,grow:3.4,life:0.9,up:5,spread:9,color:"#d9d9dc",opacity:0.5}); });
    if(p.fxBrake) emit("b",26,()=>{ const sd=Math.random()<0.5?-1:1; fx.emitSmoke(p.x+ca*6-sa*sd*4,y0,p.y+sa*6+ca*sd*4,{size:2.4,grow:3,life:0.8,up:4,spread:7,color:"#e2e2e4",opacity:0.42}); });
    if(p.fxDust) emit("u",22,()=>{ const sd=Math.random()<0.5?-1:1; fx.emitSmoke(p.x-ca*7-sa*sd*4,y0,p.y-sa*7+ca*sd*4,{size:2.6,grow:3.6,life:1.0,up:6,spread:10,color:"#a69172",opacity:0.4}); });
    if(p.boostT>0.45) fx.emitSparks(p.x-ca*9,3+(p.lift||0),p.y-sa*9,3,-ca,-sa,40);
  }
  updateSkids();
  taxi.userData.brakeMat.emissiveIntensity=T._debug.input?.down?2:0.25;
  const rivals=G.rivals.filter(r=>!r.hidden);
  while(gateMeshes.length<G.gates.length) {
    const material=new THREE.MeshBasicMaterial({color:"#ff4b3e"});
    gateMeshes.push(box(scene,material,0,1,0,2,1,1));
  }
  gateMeshes.forEach((mesh,i)=>{
    const gate=G.gates[i]; mesh.visible=!!gate;
    if(gate){mesh.position.set(gate.x,1,gate.y);mesh.scale.set(2,1,gate.hw*2);
      mesh.rotation.y=-gate.angle;mesh.material.color.set(gate.red?"#ff4b3e":"#4be07a");}
  });
  updateTrafficCars();
  const cycling=G.run?.free?.ride==="bike";
  // A piedi i fari restano "accesi" a intensità zero: togliere una luce fa ricompilare tutti i materiali (blocco di mezzo secondo).
  const beamOn=!onFoot&&!cycling;
  if(beamOn){if(beamPower!==null){taxiBeam.intensity=beamPower;beamPower=null;}}
  else{if(taxiBeam.intensity>0)beamPower=taxiBeam.intensity;taxiBeam.intensity=0;}
  const hull=window.GttMobility.own(G),far=cycling?0:Math.max(0,hull[0]-12); // mezzi lunghi: ombra e camera più ampie
  taxiShadow.scale.set(cycling?.37:hull[0]/10.4,cycling?.19:hull[1]/4.4,1);
  if(beamOn) addBeam(p.x,p.y,p.angle,p.lift);
  updatePoliceCar();
  // I rivali hanno la stessa livrea blu del 2D, con insegna e scacchi da taxi.
  while(rivalCars.length<rivals.length) rivalCars.push(car("#2f6fd6",true));
  rivalCars.forEach((mesh,i)=>{const c=rivals[i];mesh.visible=!!c;if(c){Terrain.track(c,dt);mesh.position.set(c.x,0.5+(c.lift||0),c.y);mesh.rotation.y=-c.angle;addBeam(c.x,c.y,c.angle,c.lift);}});
  if(beamMesh.visible){beamMesh.count=beamN;beamMesh.instanceMatrix.needsUpdate=true;}
  while(pedPool.length<G.peds.length) pedPool.push(spawnPedFigure(G.peds[pedPool.length]?.c||"#d98b52"));
  pedPool.forEach((fig,i)=>{
    const pd=G.peds[i]; fig.visible=!!pd;
    fig.scale.setScalar(PERSON_K*(.91+(i*7%11)*.016));
    fig.userData.umbrella=rainAmt>=.22+(i%5)*.09;
    if(pd){
      if(!(pd.down>0)&&!(pd.fright>0)&&pd.sp<15)if(fig.userData.senior){if(pd.sp>5.5)pd.sp=4.4+pd.sp%1;}else if(pd.sp<6)pd.sp=8+pd.sp; // gli anziani vanno piano
      fig.position.set(pd.x,0.35,pd.y);
      const delta=-pd.angle-fig.rotation.y;
      fig.rotation.y=fig.userData.ped===pd&&Math.cos(delta)>0 ? fig.rotation.y+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-15*dt)) : -pd.angle;
      fig.userData.ped=pd;fig.userData.down=pd.down>0;fig.rotation.z=0;
      const u=fig.userData;
      // Gesti di chi parla: a turno, con pause, e un saluto a chi si ferma con il giocatore.
      if(pd.hello>0)pd.hello-=dt;
      const say=pd.chat&&pd.pause>0?Math.max(0,Math.sin(performance.now()*.0011+pd.chat.t0+(pd.chat.first?0:Math.PI))):pd.talkTo&&pd.pause>0?.8:0;
      u.greet=pd.calling>0||pd.film>0?0:pd.hello>0?1.25+.35*Math.sin(performance.now()*.016):say>.15?.2+.34*say*Math.abs(Math.sin(performance.now()*.0047+i)):0;
      u.chatting=!!(pd.chat||pd.talkTo)&&pd.pause>0;
      if(!life?.root.visible){
        u.look=pd.crossing&&!pd.crossing.walking?.92*Math.sin(pd.crossing.wait*6):0;
        u.react=pd.react>0?1:0;
        u.activity=pd.film>0?"read":pd.calling>0?"call":!u.umbrella&&!u.chatting&&!(pd.down>0)&&pd.pause>1&&i%3!==0?["","read","call","smoke"][i%4]:"";
      }
    }
  });
  if(!onFoot) {
    camera.position.y-=cameraLift;
    const bl=p.lift||0;
    const snap=!cameraReady || camera.position.distanceTo(taxi.position)>900;
    const yawDelta=Math.atan2(Math.sin(p.angle-cameraYaw),Math.cos(p.angle-cameraYaw));
    const lookIn=p.steer*0.2*Math.min(1,p.speed/70);
    cameraYaw=snap?p.angle:cameraYaw+Math.atan2(Math.sin(yawDelta+lookIn),Math.cos(yawDelta+lookIn))*(1-Math.exp(-(p.fis?3.1:4.2)*dt));
    const forward=new THREE.Vector3(Math.cos(cameraYaw),0,Math.sin(cameraYaw));
    const focusGoal=new THREE.Vector3(p.x,5+bl,p.y).addScaledVector(forward,cameraMode===0?13:cameraMode===1?10:0);
    if(snap) cameraFocus.copy(focusGoal);
    else chaseTo(cameraFocus,focusGoal,focusBefore,12,dt);
    focusBefore.copy(focusGoal);
    if(cameraMode===4 && !director?.photo){
      const arc=cameraYaw+Math.sin((G.run?.elapsed||0)*.32)*.92;
      cameraGoal.set(p.x-36*Math.cos(arc),bl+10+4*Math.cos(arc),p.y-36*Math.sin(arc));
    }else if(cameraMode===1) {
      cameraGoal.set(p.x,9+bl+far*.75+Math.min(p.speed/120,1.5),p.y).addScaledVector(forward,-16-far*1.7-Math.min(p.speed*0.02,3));
    } else if(chase) {
      cameraGoal.set(p.x,15+bl+far*.7+Math.min(p.speed/60,3),p.y).addScaledVector(forward,-30-far*1.7-Math.min(p.speed*0.025,5));
    } else cameraGoal.set(p.x+170,260+bl,p.y-210);
    // Sotto un sovrappasso la camera resta sotto la soletta.
    if(cameraMode!==2 && levels.tunnelAt(p.x,p.y)) cameraGoal.y=Math.min(cameraGoal.y,13.5+bl);
    // Anti-muro: la camera si avvicina subito al taxi quando una facciata sta per coprirlo e si riallontana piano.
    if(chase) {
      const origin=camOrigin.set(p.x,8+bl+far*.6,p.y), toGoal=camDir.copy(cameraGoal).sub(origin), wanted=toGoal.length();
      toGoal.divideScalar(wanted||1);
      camArmTimer-=dt;
      if(camArmTimer<=0 || snap) {
        camArmTimer=0.05;
        cameraRay.set(origin,toGoal); cameraRay.far=wanted+3;
        const hit=cameraRay.intersectObjects(occluders,false)[0];
        camArmLimit=hit?Math.max(3,hit.distance-4):Infinity;
      }
      const armTarget=Math.min(wanted,camArmLimit);
      if(camArm===null || snap) camArm=armTarget;
      else camArm+=(armTarget-camArm)*(1-Math.exp(-(armTarget<camArm?24:1.5)*dt));
      camArm=Math.min(camArm,wanted);
      if(camArm<wanted-0.01) cameraGoal.copy(origin).addScaledVector(toGoal,camArm);
    } else camArm=null;
    if(snap) camera.position.copy(cameraGoal);
    else chaseTo(camera.position,cameraGoal,goalBefore,10,dt);
    goalBefore.copy(cameraGoal);
    // Scossa negli urti.
    const jolt=Math.min(6,G.camera.shake||0);
    if(jolt>0.2 && G.state==="playing") { camera.position.x+=(Math.random()-0.5)*jolt*0.5; camera.position.y+=(Math.random()-0.5)*jolt*0.35; camera.position.z+=(Math.random()-0.5)*jolt*0.5; }
    camera.fov=(chase?58+Math.min(p.speed/65,5):55)+(p.boostT||0)*6;
    camera.updateProjectionMatrix();
    // Quota del terreno sotto il taxi: la camera sale e scende con il colle.
    // In salita e in discesa camera e punto guardato seguono ciascuno il proprio terreno: l'inquadratura si inclina con la strada.
    const under=Terrain.heightAt(p.x,p.y),behind=Terrain.heightAt(camera.position.x,camera.position.z);
    cameraLift=cameraMode===2||!chase?under:Math.max(under*.2+behind*.8,behind-3);
    camera.position.y+=cameraLift;
    camera.lookAt(cameraFocus.x,cameraFocus.y+(cameraMode===2||!chase?under:Terrain.heightAt(cameraFocus.x,cameraFocus.z)),cameraFocus.z); cameraReady=true;
  } else {
    // A piedi o dentro un locale: camera in terza persona / panoramica dell'interno.
    bars3d.updateCamera(dt); cameraLift=0;free.shot(camera);
  }
  const sunLift=Terrain.heightAt(x,z);
  director??=createDirector(renderer,scene,camera,taxi,T,()=>{cameraReady=false;});
  life??=createStreetLife(scene,benches,terraces,stores,fx,M);
  life.root.visible=!inside;
  if(life&&!life.root.visible)life.hide();
  if(cycle&&G.state==="playing")hour=(hour+dt/10)%24;
  const night=isNight();
  const open=life?.root.visible?life.frame(dt,G,weatherMode,rainAmt,pedPool,night):0;
  const shot=director.frame(dt,cameraMode,(onFoot?cameraLift:Terrain.heightAt(p.x,p.y))+(p.lift||0)-(p.sink||0)*.62,!onFoot&&!G.run?.free?.ride&&G.state!=="menu");
  if(window.taxi3d)Object.assign(window.taxi3d,{cockpit:!!shot?.cockpit,signal:shot?.signal||0,windowOpen:!!shot?.windowOpen});
  {
    const keys=T._debug.input,reverse=moving && keys.down && keys.reverse && !keys.up;
    updateCarLights(taxi.userData.roll*(taxi.userData.wheelRadius||2.2)/(1.71*CAR_SCALE),
      night,rainAmt,moving && (keys.handbrake || (keys.down && !reverse)),reverse,
      {...shot,steer:p.fis?(p.fis.d||0)/.36:p.steer,damage:dmgT,open,tint:taxi.userData.tint,G,dt:G.state==="playing"?dt:0,fx,roadMap:M});
    const bounce=(p.fxDust && p.speed>5 ? .045 : 0)*Math.sin(p.x*.68+p.y*.46);
    taxiBody.position.y=THREE.MathUtils.damp(taxiBody.position.y,bounce,19,dt);
  }
  sun.position.set(x+lightDir.x*870,sunLift+lightDir.y*870,z+lightDir.z*870); sun.target.position.set(x,sunLift,z);
  fill.position.set(x+300,420+sunLift,z+260); fill.target.position.set(x,sunLift,z);
  sky.position.set(camera.position.x,0,camera.position.z);
  updateParkedDyn(dt);
  if(!pigeons.tried && M.locs && M.locs.length) { pigeons.tried=true; initPigeons(); }
  updatePigeons(dt,performance.now()*0.001);
  cyclists.update(G.bikes||[],dt,quality==="ultra");
  updateParkedLOD();
  lod ??= createLOD({ renderer, lato: ZONE });
  lod.update(city, camera, quality !== "ultra" && !extreme);
  updateSignals(dt);works.frame(dt);bars3d.events.frame(G.state==="playing"?dt:0);
  renderFleet(scene,camera,dt,parkedModels.values());
  shops.update();
  places.update();
  luoghi.update(camera.position.x,camera.position.z,!!G.nightTint);
  shopfronts.update(dt);
  crash.step(dt,parkedMoving.size?[...parkedMoving].map(i=>parkedCars[i]).filter(Boolean):[]);
  if(detailsX){if(detailsX.rebuilds!==looseSeen){looseSeen=detailsX.rebuilds;crash.resetLoose();}crash.loose(detailsX.loose);}
  fx.update(dt);
  extras.update();
  const sid=currentShiftId();
  if(night!==lastNight || sid!==lastShiftId){ lastShiftId=sid; applyDayNight(night); }
  updateWeatherFrame(dt, inside);
  taxiBeam.castShadow=extreme&&(beamPower??taxiBeam.intensity)>1;
  if(taxiBeam.castShadow){
    taxiBeam.shadow.normalBias=.19;taxiBeam.shadow.bias=-.0002;
    taxiBeam.shadow.camera.near=4;
  }
  if(hour!==null){
    solar(hour,skyUniforms,lightDir,sun,hemi,scene,rainAmt);
    sun.position.copy(sun.target.position).addScaledVector(lightDir,870);
  }
  const shadowBusy=cascade(extreme&&!inside,refl.updated,night&&!director?.photo);
  if(taxiBeam.castShadow){
    const shadow=taxiBeam.shadow;
    shadow.autoUpdate=false;if(!beamOn&&shadow.map)refl.beamAt=performance.now();
    const moved=!shadow.map||Math.hypot(p.x-(refl.beamX??Infinity),p.y-(refl.beamZ??Infinity))>2||
      Math.abs(p.angle-refl.beamYaw)>.025;
    const age=performance.now()-refl.beamAt;
    if(moved||director?.photo||!refl.beamAt||age>100||(age>67&&!shadowBusy&&!refl.updated)){
      shadow.needsUpdate=true;
      refl.beamX=p.x;refl.beamZ=p.y;refl.beamYaw=p.angle;refl.beamAt=performance.now();
    }
  }else refl.beamAt=0;
  if(extreme&&!inside)clouds.step(dt);
  surfaces.wetness(extreme?0:rainAmt,roadUniforms.uSnow.value);
  if (composer) {
    const speedN=(G.state==="playing"&&!onFoot)?THREE.MathUtils.clamp(p.speed/330,0,1):0;
    const u=gradePass.uniforms;
    u.uSpeed.value+=(speedN-u.uSpeed.value)*Math.min(1,dt*5);
    u.uTime.value=(performance.now()*0.001)%1000;
  }
  updateArrows(onFoot?null:(G.route?.poly),p);
  const c=G.call, target=onFoot?null:visiting?null:practice?practicePoints[practiceIndex]:c&&(c.phase==="carrying"?c.dest:(c.phase==="pickup"||c.phase==="calling")?c.pickup:null);
  marker.visible=!!target;
  if(target){marker.position.set(target.x,1,target.y);marker.material.color.set(practice||c.phase==="carrying"?"#6fe08a":"#ffd447");}
  updateFugitive();
  updateModels(dt);
  cyclists.after();
  free.held();
  if(!inside)cityDetails?.frame(dt,pedPool,camera,rainAmt,night);
  infissi??=createFittings({scene,level:levelInstance,mobile:MOBILE,shadows:!MOBILE&&quality!=="low",bars:bars3d.BARS});
  {const w=G.onFoot?bars3d.foot:p;infissi.frame(fittings,w.x,w.y,inside,night);}
  detailsX??=createExtreme(scene,stores,M,bars3d,roadDetails);
  if(quality==="ultra")cityDetails?.season(season);
  detailsX.frame(dt,G,season,rainAmt,inside,night,pedPool,shot?.cockpit);
  if(director?.photo){marker.visible=false;arrows.count=arrowBorders.count=0;}
  placeAll();
  if(!MOBILE){
    carProbe??=createCarProbe({renderer,scene,pmrem});
    carProbe.frame(extreme&&chase&&!inside&&!onFoot&&!shot?.cockpit&&!director?.photo&&G.state!=="menu",taxi,Terrain.heightAt(p.x,p.y),night?.8:.62+.3*wetAmt,noReflectMeshes);
  }
  const showBody=taxiBody.visible;
  if(shot?.cockpit)taxiBody.visible=false;
  try{
    const useGPU=drawRoom(extreme&&bars3d.inside()?.room?bars3d.barScene:null,camera,renderer.domElement);
    const eligible=gpuCity&&extreme&&!inside&&!night&&!shot?.cockpit&&!director?.photo&&!G.tipsy&&
      !(G.run?.free?.stage>=2||G.run?.free?.armed||G.run?.free?.light||G.onFoot&&G.run?.free?.equipped===2)&&
      !shot?.doors&&!shot?.hood&&!shot?.trunk&&!shot?.wash&&!shot?.windowOpen&&
      rainAmt<.01&&(weatherMode==="clear"||weatherMode==="auto");
    const active=drawOutdoor(eligible,scene,camera,renderer.domElement,sky,taxi);
    if(cityActive!==active||cityButton.disabled!==outdoorFailed()){
      stable=0;cityActive=active;updateQualityUI();
    }
    // Dentro i locali niente bagliore della città di notte: lampade e bottiglie brucerebbero.
    const glowSave=inside&&bloomPass?[bloomPass.strength,bloomPass.threshold,bloomPass.radius]:null;
    if(glowSave){bloomPass.strength=Math.min(glowSave[0],.3);bloomPass.threshold=Math.max(glowSave[1],1.3);}
    if(!useGPU&&!active&&!director?.drawPhoto())renderWorld(inside?bars3d.barScene:scene);
    if(glowSave)[bloomPass.strength,bloomPass.threshold,bloomPass.radius]=glowSave;
    if(extreme&&shot?.cockpit)detailsX.cabin(renderer,p,night,rainAmt);
  }finally{taxiBody.visible=showBody;}
  director?.capture();
  free.capture(renderer.domElement);
  updateDrunkView();
  // Il contatore si aggiorna dopo il render: include tutte le pass del frame.
  if (showPerf) {
    const nowPerf = performance.now();
    if (nowPerf - perf.chipAt > 300) { perf.chipAt = nowPerf; updatePerfChip(); }
  }
});
document.documentElement.classList.add("view3d");
G.render3d=true;
window.taxi3d={get preparing(){return preparing;},report:free.report,works,edifici,arcades,baked,crash,props,weapon:free.weapon,mezzo:free.mezzo,renderer,scene,camera,taxi,parkedCars,trieste:TRIESTE,pigeons,shops,places,extras,toggleCamera,startPractice,roundabouts:roundabouts.list,landmarks,
  props,
  trafficType:obj=>trafficMeshes.get(obj)?.type,
  modelsReady, rail, levels, get serata(){return serata;}, bars:bars3d, errands:bars3d.errands, barScene:bars3d.barScene, foot:bars3d.foot, startOnFoot:bars3d.startOnFoot, enterTaxi:bars3d.enterTaxi,
  brasil:bars3d.brasil, startBarNight:bars3d.startBarNight, enterBar:bars3d.enterBar, exitBar:bars3d.exitBar, interact:bars3d.footInteract,
  get insideBar(){return !!bars3d.inside();}, get barSave(){return bars3d.barSave;}, get barTip(){return bars3d.tipsy();},
  get hour(){return hour;},setHour,get cloudBackend(){return clouds.tex.name;},
  get cityBackend(){return cityActive?"WebGPU":"WebGL";},
  cityEnabled:true,
  get clockState(){return {hour,cycle};},
  get marketOpen(){return !isNight()||season===3;},
  restoreTime(state){hour=state.hour;cycle=state.cycle;applyDayNight(isNight());updateQualityUI();},
  get quality(){return profile;},get season(){return seasons[season];},setSeason,setQuality, setAutoQuality, get qualityMode(){return qualityMode;}, get fps(){return perf.fps;},
  get autoQuality(){return autoQuality;}, get gpu(){return gpuName;}, get composer(){return composer;}, get post(){return !!composer;},
  get weatherMode(){return weatherMode;}, setWeather, get rain(){return rainAmt;},get wet(){return wetAmt;},get cameraMode(){return cameraMode;},get carProbe(){return !!carProbe?.active;},
  get reflection(){return !!refl.rt && !refl.failed;}, get rainVisible(){return rainMesh.visible;},
  get lightning(){return lightning.flash;}, triggerLightning, get drops(){return dropAmt;}};

// Una sola operazione per intervallo libero. Il menu funziona anche se
// il giocatore entra subito: ogni chiamante conserva il suo percorso normale.
function prepareMenu(){
  const steps=[
    ()=>window.GttSoundscape?.preload(),
    ()=>practiceRoute(),
    ()=>modelsReady.then(()=>{if(G.state==="menu"&&!renderer.getContext().isContextLost())bars3d.warm(renderWorld);}),
    ()=>{plazaRoads=districtRoads(plazaStart.x,plazaStart.y);},
    ()=>{
      const actors=free.prepare();
      if(!renderer.extensions.has("KHR_parallel_shader_compile")||renderer.getContext().isContextLost())return;
      for(const actor of actors){
        actor.visible=true;
        try{renderer.compileAsync(actor,camera,scene).catch(()=>{});}
        finally{actor.visible=false;}
      }
    }
  ];
  function next(){
    if(!steps.length||G.state!=="menu"||document.hidden)return;
    steps.shift()();
    schedule();
  }
  function schedule(){
    if(!steps.length)return;
    if(window.requestIdleCallback)requestIdleCallback(next,{timeout:420});
    else setTimeout(next,85);
  }
  requestAnimationFrame(schedule);
}
prepareMenu();
