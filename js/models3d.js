// ============================================================
// MODELLI 3D (CC0): persone Quaternius. Le auto sono in cars3d.js.
// Le figure e le auto fatte di primitive restano come contenitori:
// quando i modelli sono caricati vengono "vestite", e il resto del
// gioco continua a spostarle come prima. Animazioni e ruote si
// deducono dal movimento del contenitore.
// ============================================================
import * as THREE from "./vendor/three/three.module.js";
import { accessoriesReady, outfitOf, wear } from "./accessori3d.js?v=1";
import { lighter } from "./risparmio3d.js?v=1";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { carsReady } from "./cars3d.js?v=36";
import { clone } from "./vendor/three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";

const PEOPLE = ["man_Suit", "man_Beach", "man_Casual_Hoodie", "man_Casual_2", "man_Punk", "man_Adventurer", "man_Worker", "man_Farmer",
  "woman_Casual", "woman_Suit", "woman_Formal", "woman_Punk", "woman_Adventurer", "woman_Worker"];
// Figure Microsoft Rocketbox (MIT), alleggerite da persone_web_blender.py: stesse ossa e stessi nomi di movimento, ma con la loro immagine. Si chiedono con REAL + indice.
export const REAL = 1000;
const REAL_PEOPLE = ["man_Barba", "woman_Nonna", "man_Nonno", "woman_Nonna2", "man_Nonno2", "woman_Casual", "man_Casual_2", "man_Adventurer", "man_Casual_Hoodie", "man_Mattia"];
export const MATTIA = REAL + 9; // pelato, barba, occhiali scuri, camicia blu e azzurra: solo lui, non fra i passanti
export const SENIORS = [1, 2, 3, 4].map(i => REAL + i);
const nameOf = variant => variant >= REAL ? "R_" + REAL_PEOPLE[(variant - REAL) % REAL_PEOPLE.length] : PEOPLE[variant % PEOPLE.length];
const PERSON_HEIGHT = 13.6;
// All'aperto le persone sono ridotte rispetto a questa altezza (auto e città sono in scala più piccola: così la statura è credibile).
export const PERSON_K = 0.55;

const loader = new GLTFLoader();
const people = new Map();
const figures = [], pendingFigures = [];
const personMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
// Telefono e Bassa: solo i colori di ogni persona (maglia, pantaloni, capelli, pelle), senza trame né volto.
function simpleOutfit(data){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide});
  m.onBeforeCompile=shader=>{
    for(const [k,v] of [["uCloth",data.cloth],["uPants",data.pants],["uHair",data.hair],["uSkin",data.skin]])shader.uniforms[k]={value:v||WHITE};
    shader.vertexShader="attribute float surfaceId;varying vec2 vPart;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvPart=vec2(position.y,surfaceId);");
    shader.fragmentShader="varying vec2 vPart;uniform vec3 uCloth,uPants,uHair,uSkin;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      if(vPart.y<.5){
        diffuseColor.rgb*=vPart.x>.13&&vPart.x<1.?mix(vec3(1.),uPants,1.-smoothstep(.95,1.,vPart.x)):vec3(1.);
        diffuseColor.rgb*=mix(vec3(1.),uCloth,smoothstep(.98,1.08,vPart.x)*(1.-smoothstep(1.43,1.53,vPart.x)));
      }else if(vPart.y<1.5)diffuseColor.rgb*=uSkin;else if(vPart.y<2.5)diffuseColor.rgb*=uHair;`);
  };
  m.customProgramCacheKey=()=>"persona-semplice";
  return m;
}
const desktop = !window.TAXI_TOUCH;
let detailed = false;
let strideClip,loadingStride=false;
// CMU 02_01: rotazioni relative al passo medio, in radianti. Il mixer
// originale controlla gli appoggi, il busto segue la stessa fase del passo.
function capturedStep(f,sit){
  if(!loadingStride){
    loadingStride=true;
    fetch("assets/models/people/passo.json").then(r=>r.json()).then(frames=>{
      if(frames.length===35&&frames.every(a=>a.length===10&&a.every(Number.isFinite)))strideClip=frames;
    }).catch(()=>{});
  }
  if(!strideClip)return;
  const action=f.actions.Walk;
  const amount=action?.getEffectiveWeight()*(1-sit)*THREE.MathUtils.smoothstep(f.speed,1,6);
  if(!action?.isRunning()||!(amount>.01))return;
  const t=(action.time/action.getClip().duration%1)*strideClip.length;
  const a=strideClip[Math.floor(t)],b=strideClip[(Math.floor(t)+1)%strideClip.length];
  const sample=i=>THREE.MathUtils.lerp(a[i],b[i],t%1)*amount;
  f.arms.chest?.rotateZ((sample(0)+sample(2))*.64);
  f.arms.chest?.rotateY(sample(1)*.52+sample(3));
  f.head?.rotateZ(sample(4)-sample(0)*.35);
  f.head?.rotateY(sample(5)-sample(1)*.31);
  if(f.group.userData.activity||f.group.userData.guard||f.group.userData.greet)return;
  _lat.set(0,0,1).applyQuaternion(_gq);
  swing(f.arms.ul,_lat,-sample(6)*.32);
  swing(f.arms.ur,_lat,-sample(7)*.32);
  swing(f.arms.ll,_lat,-sample(8)*.26);
  swing(f.arms.lr,_lat,sample(9)*.26);
}
const WHITE=new THREE.Color(0xffffff);
const fabric = new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.83,envMapIntensity:.65});
// Coordinate di riposo: i dettagli restano solidali con il viso durante lo skinning.
fabric.onBeforeCompile = function(shader) {
  shader.vertexShader = "uniform float uFace; attribute float surfaceId; varying vec4 vSuit;\n"+shader.vertexShader.replace(
    "#include <begin_vertex>", `#include <begin_vertex>
    vSuit=vec4(position,surfaceId);
    float wind=sin(4.1*uFace+position.y*14.)+.4*sin(8.*uFace+position.z*9.);
    if(surfaceId>1.5&&surfaceId<2.5)transformed.x+=wind*.007*smoothstep(1.7,1.81,position.y);
    if(surfaceId<.5)transformed.z+=wind*.006*(1.-smoothstep(.0,.17,abs(position.y-1.08)));`);
  shader.fragmentShader = "varying vec4 vSuit;\n"+shader.fragmentShader.replace(
    "#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
    vec3 rest=vSuit.xyz;
    float part=vSuit.w;
    if(part>4.5){ // accessori: colori propri
      roughnessFactor=.7;
    }else if(part>.5 && part<1.5){
      roughnessFactor=.59;
      diffuseColor.rgb*=vec3(1.05,.95,.9)*uSkin;
      if(uBeard>.5 && uPortrait>.5 && rest.y>1.55 && rest.z>.02){
        float hairline=1.589+8.*rest.x*rest.x;
        float grain=fract(sin(dot(floor(rest.xy*750.),vec2(19.73,42.01)))*24131.);
        float beard=smoothstep(.04,.1,rest.z)*(1.-smoothstep(hairline-.011,hairline+.008,rest.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.032,.019),beard*(.68+.26*grain));
      }
      if(rest.y>1.55 && rest.z>.119){
        vec2 face=vec2(abs(rest.x),rest.y);
        float cheek=1.-smoothstep(.009,.046,length(face-vec2(.058,1.658)));
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.73,.71),cheek);
        float lip=abs(rest.y-1.621-(3.+3.*sin(uFace*.73)-11.*uMood.y)*rest.x*rest.x);
        float aa=clamp(fwidth(rest.y),.001,.012);
        float smile=(1.-smoothstep(.002,.003+aa,lip/(1.+uMood.x*4.)))*(1.-smoothstep(.024,.033,face.x));
        if(uPortrait<.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.041,.03),smile*.9);
        float socket=length((face-vec2(.045,1.692))*vec2(.8,1.25));
        diffuseColor.rgb*=.79+.21*smoothstep(.011,.033,socket);
        float stubble=fract(sin(dot(floor(rest.xy*860.),vec2(12.9898,78.233)))*4375.);
        diffuseColor.rgb*=1.+(stubble-.5)*.045*(1.-smoothstep(.0008,.003,aa));
        float nose=length((face-vec2(.006,1.652))*vec2(.68,1.5));
        diffuseColor.rgb*=.7+.3*smoothstep(.002,.012,nose);
      }
    }else if(part>1.5 && part<2.5){
      roughnessFactor=.39;
      float strand=rest.x+.19*rest.y+.05*sin(25.*rest.y+7.*rest.z);
      float strandFade=1.-smoothstep(.0012,.004,fwidth(strand));
      diffuseColor.rgb*=.91+.1*sin(119.*strand)+strandFade*(.12*sin(1370.*strand)+.07*sin(718.*strand));
      diffuseColor.rgb*=uHair;
      if(uSenior>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.38,.36),.79);
    }else if(part>2.5){
      roughnessFactor=.28;
      float glint=length(vec2(abs(rest.x)-.048,rest.y-1.695));
      diffuseColor.rgb+=vec3(.63)*(1.-smoothstep(.001,.004,glint));
      float blink=smoothstep(.945,.999,cos(1.48*uFace));
      if(uPortrait<.5&&blink>0. && abs(rest.y-1.695)>.018*(1.-blink))discard;
    }else{
      float fold=sin(rest.y*82.+sin(rest.x*24.+rest.z*27.)*2.);
      float seams=pow(abs(sin(rest.y*8.6+rest.z*2.)),8.);
      diffuseColor.rgb*=.93+(.018+.035*seams)*fold;
      if(rest.y>.13&&rest.y<1.)diffuseColor.rgb*=mix(vec3(1.),uPants,1.-smoothstep(.95,1.,rest.y));
      if(rest.y>.98 && rest.y<1.53 && abs(rest.x)<.72) {
        float strength=smoothstep(.98,1.08,rest.y)*(1.-smoothstep(1.43,1.53,rest.y));
        diffuseColor.rgb*=mix(vec3(1.),uCloth,strength);
        float weave=sin(rest.y*960.)*sin((rest.x+rest.z)*720.);
        float closeUp=1.-smoothstep(.001,.0035,fwidth(rest.y)+fwidth(rest.x));
        diffuseColor.rgb*=1.+.085*weave*strength*closeUp;
        float seam=abs(abs(rest.x)-.134+.012*sin(rest.y*28.));
        diffuseColor.rgb*=1.-.19*strength*(1.-smoothstep(.001,.005,seam))*closeUp;
      }
      diffuseColor.rgb*=.78+.22*smoothstep(.04,1.1,rest.y);
    }`);
  shader.uniforms.uCloth={value:this.userData.cloth};
  shader.uniforms.uFace=this.userData.clock;
  shader.uniforms.uPants={value:this.userData.pants||WHITE};shader.uniforms.uHair={value:this.userData.hair||WHITE};shader.uniforms.uSkin={value:this.userData.skin||WHITE};
  shader.uniforms.uSenior={value:this.userData.senior?1:0};
  shader.uniforms.uMood=this.userData.mood;
  shader.uniforms.uPortrait=this.userData.portrait;
  shader.uniforms.uBeard={value:this.userData.beard?1:0};
  shader.fragmentShader="uniform vec3 uCloth,uPants,uHair,uSkin;uniform float uFace,uSenior,uPortrait,uBeard;uniform vec2 uMood;\n"+shader.fragmentShader;
};
// Ogni persona riceve una combinazione propria di maglia, pantaloni, capelli e carnagione.
const PANTS=[0xffffff,0x6f86ad,0x8d7a5e,0x55595f,0xb7a98a,0x7f8f72,0x9a5e4a],HAIR=[0xffffff,0x5d4632,0x2b221d,0xb08a52,0x8a4a2a,0x8d8a86],SKINS=[0xffffff,0xf6e4d6,0xe2c0a2,0xc79a76,0x9b6f50,0xffeadf];
const clothes=[0xffffff,0xaccff4,0xffba87,0x92e4cc,0xe3b5f3,0xf1dfae,0xf08a7a,0x7fa6d9,0xd9d36a,0x8fbf7a,0x9b8bd0,0x6b7480].map(hex=>{
  const m=fabric.clone();
  m.userData.cloth=new THREE.Color(hex);
  m.userData.senior=hex===0xf1dfae;
  m.userData.clock={value:(hex%101)*.056};
  m.onBeforeCompile=fabric.onBeforeCompile;
  return m;
});
export function setPeopleQuality(value) {
  detailed=desktop && value;
  for(const f of figures)if(f.mesh&&!f.real)f.mesh.material=detailed?f.outfit:f.simple;
}

// Varianti anatomiche condivise: i nuovi dettagli seguono lo stesso scheletro.
const shapes=new WeakMap();
function portrait(base,style,female){
  if(!shapes.has(base))shapes.set(base,new Map());
  const cache=shapes.get(base);
  if(cache.has(style))return cache.get(style);
  const src=base.attributes,p=src.position;
  const parts=[base];
  // Solo i vertici della pelle, in un elenco compatto: la ricerca del più vicino si ripete decine di volte.
  let n1=0;for(let i=0;i<p.count;i++)if(src.surfaceId.getX(i)===1)n1++;
  const near=new Float32Array(n1*3),ids=new Uint32Array(n1);
  for(let i=0,k=0;i<p.count;i++)if(src.surfaceId.getX(i)===1){near[k*3]=p.getX(i);near[k*3+1]=p.getY(i);near[k*3+2]=p.getZ(i);ids[k++]=i;}
  function detail(x,y,z,w,h,d,color,skin=false){
    let best=Infinity,index=0;
    for(let i=0;i<n1;i++){
      const a=x-near[i*3],b=y-near[i*3+1],c=z-near[i*3+2],dist=a*a+b*b+c*c;
      if(dist<best){best=dist;index=ids[i];}
    }
    const shape=new THREE.SphereGeometry(1,10,7).scale(w,h,d).translate(x,y,z);
    shape.deleteAttribute("uv");
    const n=shape.attributes.position.count;
    for(const k of ["skinIndex","skinWeight","surfaceId","color"]){
      const a=src[k],arr=new a.array.constructor(n*a.itemSize);
      for(let j=0;j<n;j++){
        if(k==="color"&&!skin)arr.set(a.normalized?color.map(c=>c*65535):color,j*3);
        else if(k!=="surfaceId"||skin)arr.set(a.array.subarray(index*a.itemSize,(index+1)*a.itemSize),j*a.itemSize);
      }
      shape.setAttribute(k,new THREE.BufferAttribute(arr,a.itemSize,a.normalized));
    }
    parts.push(shape);
  }
  const black=[.025,.018,.012],iris=style%2?[.06,.14,.12]:[.11,.055,.025];
  for(const s of [-1,1]){
    const eyeY=female?1.69:1.694;
    detail(.046*s,eyeY,.157,.021,.0105,.007,[.73,.69,.61]);
    detail(.046*s,eyeY,.164,.009,.0095,.003,iris);
    detail(.046*s,eyeY,.166,.0048,.006,.002,black);
    detail(.043*s,eyeY+.003,.168,.0019,.002,.001,[.94,.97,1]);
    detail(.046*s,eyeY+.008,.162,.021,.0021,.002,black);
    detail(.046*s,eyeY-.01,.157,.021,.004,.006,null,true);
    detail(.104*s,1.659,.046,.017,.031,.018,null,true);
    if((style===1||style===3)&&!base.userData.glasses){
      for(let j=0;j<14;j++){
        const a=j*Math.PI/7;
        detail(s*.047+.036*Math.cos(a),1.694+.029*Math.sin(a),.177,.009,.005,.004,black);
      }
    }
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)
      detail(s*(.803+j*.024+.008*Math.sin(i)),1.406-j*.002,.01+i*.024,.017,.011,.011,null,true);
  }
  if(style%2&&!base.userData.glasses)detail(0,1.7,.177,.012,.004,.004,black);
  detail(0,1.659,.165,.010,.023,.011,null,true);
  for(const s of [-1,1]){
    detail(s*.008,1.647,.17,.007,.006,.005,null,true);
    detail(s*.007,1.643,.173,.003,.0016,.001,[.102,.045,.026]);
  }
  const lips=female?[.39,.082,.062]:[.27,.086,.057];
  detail(0,1.615,.155,.031,.003,.005,[.046,.012,.009]);
  detail(0,1.618,.156,.031,.0033,.005,lips);
  detail(0,1.612,.156,.028,.0035,.005,lips.map(c=>c*1.35));
  const geo=mergeGeometries(parts),v=geo.attributes.position;
  const targets=Array.from({length:6},()=>new THREE.BufferAttribute(new Float32Array(v.count*3),3));
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    if(y>1.55&&z>.1&&Math.abs(x)<.096){
      const jaw=Math.exp(-((y-1.604)**2/.001+x*x/.003));
      targets[0].setY(i,-.017*jaw*(1-THREE.MathUtils.smoothstep(y,1.612,1.618)));
      const corner=Math.exp(-((y-1.615)**2/.00013+(Math.abs(x)-.026)**2/.00012));
      targets[4].setXYZ(i,.003*Math.sign(x)*corner,.008*corner,0);
      const brow=Math.exp(-((y-1.71)**2/.00006+x*x/.003));
      targets[5].setY(i,.013*brow);
      const lips=Math.exp(-((y-1.606)**2/.00032+x*x/.0016));
      targets[3].setXYZ(i,-x*.68*lips,0,.012*lips);
      const eyes=Math.abs(x)>.025&&Math.abs(x)<.069&&y>1.672&&y<1.713&&z<.174;
      if(eyes)targets[1].setY(i,((female?1.69:1.694)-y)*.96);
    }
    if(Math.abs(x)>.8){
      const curl=THREE.MathUtils.smoothstep(Math.abs(x),.8,.862);
      targets[2].setXYZ(i,-.052*Math.sign(x)*curl*curl,-.046*curl,.006*curl);
    }
    const width=[.91,1.09,1.16,.98][style];
    if(y>.88&&y<1.55&&Math.abs(x)<.3)v.setX(i,x*(1+(width-1)*Math.sin(Math.PI*(y-.88)/.67)));
  }
  geo.morphTargetsRelative=true;geo.morphAttributes.position=targets;
  cache.set(style,geo);return geo;
}

// Smussa le normali solo tra vertici coincidenti dello stesso materiale.
function smoothPart(geo) {
  const {position:p,normal:n}=geo.attributes, sums=new Map(), keys=[];
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*10000)).join(":");
    keys.push(key);
    if(!sums.has(key))sums.set(key,new THREE.Vector3());
    sums.get(key).add(_vec.fromBufferAttribute(n,i));
  }
  for(let i=0;i<p.count;i++){
    const avg=sums.get(keys[i]).normalize();
    _vec.fromBufferAttribute(n,i);
    if(avg.dot(_vec)>.45)_vec.lerp(avg,.85).normalize();
    n.setXYZ(i,_vec.x,_vec.y,_vec.z);
  }
}
const _vec=new THREE.Vector3();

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
    // Formati compatti: con decine di persone diverse si risparmia un terzo della memoria.
    const joints = new Uint8Array(n * 4), weights = new Uint16Array(n * 4), colors = new Uint16Array(n * 3), c = o.material.color, U = 65535;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) { joints[i * 4 + k] = src.getAttribute("skinIndex").getComponent(i, k); weights[i * 4 + k] = Math.round(src.getAttribute("skinWeight").getComponent(i, k) * U); }
      colors[i * 3] = Math.min(1, c.r) * U; colors[i * 3 + 1] = Math.min(1, c.g) * U; colors[i * 3 + 2] = Math.min(1, c.b) * U;
    }
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(joints, 4));
    geo.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4, true));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3, true));
    const name=o.material.name;
    const id=/skin/i.test(name)?1:/hair|moustache/i.test(name)?2:/^eye$/i.test(name)?3:0;
    geo.setAttribute("surfaceId",new THREE.BufferAttribute(new Uint8Array(n).fill(id),1));
    if(id<3)smoothPart(geo);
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

// Persona con la propria immagine: resta com'è, alta quanto nella realtà.
function prepareReal(gltf, name) {
  const root = gltf.scene, mesh = root.getObjectByProperty("isSkinnedMesh", true), map = mesh.material.map;
  map.anisotropy = desktop ? 4 : 1;
  mesh.material = new THREE.MeshStandardMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, roughness: .82, envMapIntensity: .65 });
  mesh.castShadow = true; mesh.frustumCulled = false;
  root.updateMatrixWorld(true);
  const old = /Nonn/.test(name); // velocità dei passi registrati, in unità di gioco al secondo
  return { root, real: true, clips: gltf.animations, scale: PERSON_HEIGHT / 1.82, pace: old ? [3.9, 17.7] : [6.1, 17.7] };
}

// Corporatura robusta: allarga i vertici attorno all'osso che li muove, così il corpo resta animato e proporzionato.
// Testa, mani e piedi non cambiano. "dress" ricolora il vestito (il colore più frequente sul busto).
const FULL = { Hips: 1.82, Abdomen: 1.95, Torso: 1.7, Chest: 1.6, UpperLeg: 1.62, LowerLeg: 1.32, UpperArm: 1.7, LowerArm: 1.35, Shoulder: 1.25 };
function fullFigure(sm, dress, skinColor) {
  const geo = sm.geometry.clone(), pos = geo.getAttribute("position"), idx = geo.getAttribute("skinIndex"), wt = geo.getAttribute("skinWeight"), col = geo.getAttribute("color");
  const back = sm.bindMatrix.clone().invert(), m = new THREE.Matrix4();
  const bones = sm.skeleton.bones.map((b, i) => {
    const key = Object.keys(FULL).find(k => b.name.startsWith(k)), p = new THREE.Vector3().setFromMatrixPosition(m.copy(sm.skeleton.boneInverses[i]).invert().premultiply(back));
    return { k: key ? FULL[key] : 1, limb: /Arm/.test(b.name), body: /^(Hips|Abdomen|Torso|Chest)/.test(b.name), p };
  });
  // L'asse verticale del modello è quello lungo cui testa e bacino sono più lontani.
  const hip = sm.skeleton.bones.findIndex(b => b.name === "Hips"), top = sm.skeleton.bones.findIndex(b => b.name === "Head");
  const axis = hip >= 0 && top >= 0 ? bones[top].p.clone().sub(bones[hip].p) : new THREE.Vector3(0, 1, 0), up = ["x", "y", "z"].reduce((a, b) => Math.abs(axis[b]) > Math.abs(axis[a]) ? b : a);
  const v = new THREE.Vector3(), out = new THREE.Vector3(), tally = new Map(), same = (i, c) => (col.getX(i) - c.r) ** 2 + (col.getY(i) - c.g) ** 2 + (col.getZ(i) - c.b) ** 2 < .004;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); out.set(0, 0, 0); let sum = 0, core = 0;
    for (let k = 0; k < 4; k++) {
      const w = wt.getComponent(i, k), b = bones[idx.getComponent(i, k)]; if (!w || !b) continue;
      for (const a of ["x", "y", "z"]) out[a] += w * (a === up && !b.limb ? v[a] : b.p[a] + (v[a] - b.p[a]) * (b.limb && a === "x" ? 1 : b.k));
      sum += w; if (b.body) core += w;
    }
    if (sum) pos.setXYZ(i, out.x / sum, out.y / sum, out.z / sum);
    if (core > .6 && !(skinColor && same(i, skinColor))) { const key = [col.getX(i), col.getY(i), col.getZ(i)].map(n => n.toFixed(3)).join(); tally.set(key, (tally.get(key) || 0) + 1); }
  }
  if (dress && tally.size) {
    const [r, g, b] = [...tally].sort((a, c) => c[1] - a[1])[0][0].split(",").map(Number), from = { r, g, b }, to = new THREE.Color(dress);
    for (let i = 0; i < col.count; i++) if (same(i, from)) col.setXYZ(i, to.r, to.g, to.b);
  }
  geo.computeVertexNormals(); geo.computeBoundingSphere(); sm.geometry = geo;
}

function putPerson({ group, variant, skin }) {
  const model = people.get(nameOf(variant));
  if (!model) return;
  if (model.real) { skin = null; group.userData.senior = SENIORS.includes(variant); }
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
  // I passanti portano cappelli, sciarpe, borse: scelti una volta per tutte.
  if (group.userData.streetWalker && !model.real) {
    const sm = body.getObjectByProperty("isSkinnedMesh", true);
    if (sm) sm.geometry = wear(sm.geometry, sm.skeleton.bones, outfitOf(PEOPLE[variant % PEOPLE.length], figures.length).filter(([k]) => !group.userData.seated || !k.startsWith("Wrist")));
  }
  if (group.userData.full && !model.real) { const sm = body.getObjectByProperty("isSkinnedMesh", true); if (sm) fullFigure(sm, group.userData.full, model.skinColor); }
  holder.add(body); group.add(holder);
  const mixer = new THREE.AnimationMixer(body), actions = {};
  for (const clip of model.clips) actions[clip.name] = mixer.clipAction(clip);
  if (actions.Death) { actions.Death.setLoop(THREE.LoopOnce, 1); actions.Death.clampWhenFinished = true; }
  actions.Idle.play();
  mixer.update(Math.random() * 2);
  const bone = (n) => body.getObjectByName(n);
  const mesh=body.getObjectByProperty("isSkinnedMesh",true);
  const source=clothes[group.userData.streetWalker||group.userData.rider ? (figures.length*5+2)%clothes.length : 0];
  const outfit=source.clone();
  outfit.onBeforeCompile=source.onBeforeCompile;
  outfit.userData={...source.userData,mood:{value:new THREE.Vector2()},portrait:{value:0}};
  if(group.userData.streetWalker||group.userData.rider){
    const n=figures.length*7+3;
    outfit.userData.pants=new THREE.Color(PANTS[n%PANTS.length]);outfit.userData.hair=new THREE.Color(HAIR[(n>>1)%HAIR.length]);outfit.userData.skin=new THREE.Color(SKINS[(n>>2)%SKINS.length]);
  }
  outfit.userData.beard=figures.length%4===2&&nameOf(variant).startsWith("man");
  if(model.real)outfit.userData.senior=false; // il passo da anziano è già nel movimento
  const simple=model.real?null:simpleOutfit(outfit.userData);
  if(mesh&&!model.real)mesh.material=detailed?outfit:simple;
  const phase=figures.length*2.39996;
  const legs=group.userData.seated||group.userData.canSit||group.userData.hip?["UpperLegL","UpperLegR","LowerLegL","LowerLegR"].map(bone):[];
  const feet=legs.length||group.userData.streetWalker?["FootL","FootR"].map(bone).filter(Boolean).map(node=>({node,base:node.position.clone()})):[];
  const animated=["Head","Chest","UpperArmR","LowerArmR","UpperArmL","LowerArmL"].map(bone).concat(legs).filter(Boolean)
    .map(node=>({node,base:node.quaternion.clone()}));
  figures.push({ group, holder, mesh, original:mesh?.geometry,style:figures.length%4,female:nameOf(variant).includes("woman"),real:!!model.real,pace:model.pace,outfit,simple, animated, mixer, actions, current: "Idle", last: new THREE.Vector3(), speed: 0,
    phase,time:phase,previous:false,root:bone("Root"),trunk:group.userData.hip&&bone("Body")?{node:bone("Body"),base:bone("Body").position.clone()}:null,head:bone("Head"),turn:0,yaw:0,carry:0,legs,feet,wrist:bone("WristR"),gesture:0,react:0,
    arms: { ur: bone("UpperArmR"), lr: bone("LowerArmR"), ul: bone("UpperArmL"), ll: bone("LowerArmL"), chest: bone("Chest") } });
}
export function dressPerson(group, variant, skin) {
  const job = { group, variant, skin };
  if (people.has(nameOf(variant))) putPerson(job);
  else if(variant>=REAL){pendingFigures.push(job);loadReal(nameOf(variant));}
  else if(!peopleSettled)pendingFigures.push(job);
}

function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
const _world=new THREE.Vector3(), _direction=new THREE.Vector3();
const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a));
const _view=new THREE.Frustum(),_vp=new THREE.Matrix4(),_ball=new THREE.Sphere(new THREE.Vector3(),9);
let turn=0,built=false;
// Ogni quanti fotogrammi si aggiorna una persona: sempre vicino, uno sì e uno no da lontano, uno su quattro fuori campo.
function pace(f,d2){
  const u=f.group.userData;
  if(d2<4900||window.taxi3d.insideBar||u.canSit||u.role||u.rider&&!u.hip||u.punch>0||!f.previous)return 1;
  _ball.center.copy(_world);_ball.center.y+=4;
  return !_view.intersectsSphere(_ball)?4:d2>28900?2:1;
}
let sculpted=false;
// Oltre queste distanze (al quadrato) le persone usano meno triangoli; sul telefono si comincia prima.
const MID2=desktop?25600:4900,FAR2=desktop?90000:19600;
// Pugno a una persona qualsiasi in scena (pubblico, chi siede sulle panchine, personaggi): cade e dopo un po' si rialza.
// Passanti e folla dei locali hanno la loro logica e si provano prima.
export function strike(x,z,angle,reach=17){
  const ca=Math.cos(angle),sa=Math.sin(angle);let hit=null,best=reach;
  for(const f of figures){
    const u=f.group.userData;
    if(f.knock>0||u.down||u.untouchable||u.rider||u.role||!shown(f.group))continue;
    f.group.getWorldPosition(_world);const dx=_world.x-x,dz=_world.z-z,d=Math.hypot(dx,dz);
    if(d<best&&(dx*ca+dz*sa>d*.05||d<6)){best=d;hit=f;}
  }
  if(!hit)return null;
  hit.knock=3.6;hit.group.userData.knocked=true;hit.group.getWorldPosition(_world);
  return {x:_world.x,z:_world.z};
}
export function updateModels(frameDt) {
  if (!(frameDt > 0)) return;
  if(detailed)for(const m of clothes)m.userData.clock.value+=frameDt;
  turn++;built=sculpted=false;
  const eye=window.taxi3d?.camera;
  if(eye){eye.updateMatrixWorld();_view.setFromProjectionMatrix(_vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));}
  for (let n=0;n<figures.length;n++) {
    const f=figures[n];
    if (!shown(f.group)){f.previous=false;f.debt=0;f.group.userData.still=false;continue;}
    if(eye){
      f.group.getWorldPosition(_world);const d2=_world.distanceToSquared(eye.position),every=pace(f,d2);
      if(every>1&&(turn+n)%every){f.debt=Math.min(.15,(f.debt||0)+frameDt);f.group.userData.still=true;continue;}
      f.group.userData.still=false;
      // Lontano bastano meno triangoli; una riduzione nuova al massimo per fotogramma.
      if(f.mesh&&!f.hero&&!f.real){
        const cell=d2>FAR2?.055:d2>MID2?.03:0,had=f.mesh.geometry.userData.light?f.cell:0;
        if(cell!==had&&!(cell&&had&&Math.abs(d2-FAR2)<FAR2*.1)&&!(!cell&&d2>MID2*.88)&&!built){
          f.cell=cell;f.mesh.geometry=cell?lighter(f.original,cell):f.original;built=!!cell;
        }
      }
      // Le ossa non si disegnano: si nascondono al motore grafico, salvo quando reggono un oggetto.
      if(f.root&&(turn+n)%30===0){let loaded=false;f.root.traverse(o=>{if(!o.isBone)loaded=true;});f.root.visible=loaded;}
    }
    const dt=frameDt+(f.debt||0);f.debt=0;
    if(f.knock>0)f.knock-=dt;
    f.group.userData.knocked=f.knock>0;
    // Anche i passanti mossi dal gruppo padre devono camminare.
    f.group.getWorldPosition(_world);
    const focus=window.taxi3d?.camera.position;
    const hero=!f.real&&detailed&&window.taxi3d?.quality==="extreme"&&
      (window.taxi3d.insideBar||_world.distanceToSquared(focus)<(f.hero?115:100)**2);
    // Un volto dettagliato nuovo al massimo per fotogramma: entrando in un locale pieno niente blocco.
    const fresh=f.mesh&&hero&&!f.hero&&!shapes.get(f.original)?.has(f.style);
    if(f.mesh&&!f.real&&hero!==f.hero&&!(fresh&&sculpted)){
      if(fresh)sculpted=true;
      f.hero=hero;
      f.outfit.userData.portrait.value=+hero;
      f.mesh.geometry=hero?portrait(f.original,f.style,f.female):f.original;
      f.mesh.updateMorphTargets();
    }
    const moved = Math.hypot(_world.x-f.last.x,_world.z-f.last.z);
    f.last.copy(_world);
    const jump=!f.previous || moved>Math.max(4,dt*110);
    f.previous=true;
    f.time+=dt;
    // I salti (spawn, teletrasporti, riuso della figura) non sono passi.
    const sit=f.sit=THREE.MathUtils.damp(f.sit||0,f.knock>0?0:f.group.userData.seated?1:f.group.userData.sit||0,9,dt);
    const speed = jump || sit>.4 || f.group.userData.rider ? 0 : moved/dt;
    f.speed=jump||f.group.userData.rider?0:THREE.MathUtils.damp(f.speed,speed,14,dt);
    const want = (f.knock>0||f.group.userData.down) ? "Death" : f.speed > (f.current==="Run"?17:21) ? "Run" :
      f.speed > (f.current==="Walk"?1.5:2.8) ? "Walk" : (f.group.userData.pose || "Idle");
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
    // Da terra ci si rialza ripercorrendo la caduta al contrario, non di scatto.
    if(f.current==="Death"&&want!=="Death"&&f.actions.Death){
      const fall=f.actions.Death;
      if(!f.rising){f.rising=true;fall.paused=false;fall.enabled=true;fall.time=fall.getClip().duration;fall.timeScale=-1.35;fall.play();}
      if(fall.time>.06*fall.getClip().duration&&!jump){f.holder.position.y=.1-f.group.position.y+(f.group.userData.ground||0);f.mixer.update(dt);continue;}
      f.rising=false;fall.timeScale=1;fall.paused=false;
    }else if(want==="Death"){f.rising=false;if(f.actions.Death)f.actions.Death.timeScale=1;}
    if (want !== f.current && f.actions[want]) {
      const next=f.actions[want], old=f.actions[f.current];
      const gait=want==="Walk" || want==="Run";
      const phase=gait && (f.current==="Walk" || f.current==="Run") ?
        old.time/old.getClip().duration : f.phase%1;
      next.reset();
      if(gait)next.time=phase*next.getClip().duration;
      const fade=want==="Death" ? .09 : gait ? .16 : .24;
      next.fadeIn(fade).play();
      old.fadeOut(fade);
      f.current = want;
    }
    if (f.actions.Interact) f.actions.Interact.timeScale = 2.6;
    const senior=detailed&&f.outfit.userData.senior;
    const stride=THREE.MathUtils.clamp(f.group.matrixWorld.getMaxScaleOnAxis()/PERSON_K,.84,1.6)*(senior ? .88 : 1);
    if (f.actions.Walk) f.actions.Walk.timeScale = THREE.MathUtils.clamp(f.speed/(9.5*stride),.54,1.65);
    if (f.actions.Run) f.actions.Run.timeScale = THREE.MathUtils.clamp(f.speed/(25*stride),.68,1.65);
    if(f.pace){ // passi registrati a velocità vera
      if(f.actions.Walk)f.actions.Walk.timeScale=THREE.MathUtils.clamp(f.speed/(f.pace[0]*stride),.5,2.1);
      if(f.actions.Run)f.actions.Run.timeScale=THREE.MathUtils.clamp(f.speed/(f.pace[1]*stride),.7,1.9);
    }
    f.actions.Idle.timeScale=.92+.13*Math.cos(f.phase);
    // Niente saltelli né inclinazioni da pupazzo: il passo lo fa lo scheletro.
    f.holder.position.y = THREE.MathUtils.lerp(0.1-f.group.position.y+(f.group.userData.ground||0),-3.2,sit);
    // Ripristina la posa del mixer prima di sommare gesti e sguardi:
    // Three può saltare la scrittura di un osso se due keyframe sono identici.
    for(const {node,base} of f.animated)node.quaternion.copy(base);
    for(const {node,base} of f.feet)node.position.copy(base);
    f.trunk?.node.position.copy(f.trunk.base);
    f.mixer.update(dt);
    for(const {node,base} of f.feet)base.copy(node.position);
    f.trunk?.base.copy(f.trunk.node.position);
    for(const {node,base} of f.animated)base.copy(node.quaternion);
    f.group.getWorldQuaternion(_gq);
    _direction.set(1,0,0).applyQuaternion(_gq);
    const yaw=Math.atan2(-_direction.z,_direction.x);
    const natural=(detailed||f.group.userData.canSit||f.group.userData.greet||f.group.userData.brace||f.group.userData.drink||f.group.userData.hip) && !(f.knock>0||f.group.userData.down) && u<0;
    // Impulsi smorzati sovrapposti alla caduta, con limiti per ciascun arto.
    if(detailed&&(f.knock>0||f.group.userData.down)){
      if(!f.fall)f.fall=[f.arms.ur,f.arms.ul,f.arms.lr,f.arms.ll,f.head,f.arms.chest].map((node,i)=>({
        node,angle:0,v:(i%2?-1:1)*(i<4?7:2.4)*(.85+.3*Math.cos(f.phase+i)),limit:i<4 ? .81 : .27
      }));
      for(const joint of f.fall){
        const h=Math.min(.04,dt);
        joint.v-=(joint.angle*42+joint.v*5.7)*h;
        joint.angle+=joint.v*h;
        if(Math.abs(joint.angle)>joint.limit){joint.angle=Math.sign(joint.angle)*joint.limit;joint.v*=-.27;}
        joint.node?.rotateZ(joint.angle);
      }
    }else f.fall=null;
    if(f.prop)f.prop.visible=false;
    f.turn=jump||!natural?0:THREE.MathUtils.damp(f.turn,THREE.MathUtils.clamp(shortest(yaw-f.yaw)/dt,-3,3),8,dt);
    f.yaw=yaw;
    if(natural){
      const pose=f.group.userData;
      if(pose.canSit){
        _lat.set(0,0,1).applyQuaternion(_gq);
        const bend=pose.crouch ? .79 : pose.airborne ? .58 : 0;
        if(bend){
          for(let i=0;i<2;i++){
            swing(f.legs[i],_lat,bend);
            swing(f.legs[i+2],_lat,-bend*1.65);
          }
        }
        if(pose.holding&&!pose.guard){
          swing(f.arms.ur,_lat,.42);swing(f.arms.lr,_lat,1.12);
        }
        if(f.speed>20)f.arms.chest?.rotateX(.14);
      }
      // Braccio piegato di chi tiene un bicchiere; ogni tanto un sorso.
      if(pose.drink&&f.speed<3){
        const sip=Math.pow(Math.max(0,Math.sin(f.time*.55+f.phase)),14);
        _lat.set(0,0,1).applyQuaternion(_gq);swing(f.arms.ul,_lat,.34+.5*sip);swing(f.arms.ll,_lat,1.02+.62*sip);
      }
      const idle=want==="Idle", t=f.time;
      const glance=Math.sin(t*.86)*Math.pow(.5+.5*Math.cos(t*1.67),3);
      const lean=THREE.MathUtils.clamp(f.speed/25,0,1);
      f.head?.rotateY(glance*(idle ? .48 : .15)+f.turn*.09);
      f.head?.rotateX(.038*Math.sin(t*1.85)+.055*lean);
      f.arms.chest?.rotateY(.045*Math.sin(t*1.6)+.06*f.turn);
      f.arms.chest?.rotateX(.025*Math.sin(t*2.1)+.09*lean);
      if(senior){
        f.arms.chest?.rotateX(.14);
        f.head?.rotateX(-.07);
        f.arms.chest?.rotateZ(.034*Math.sin(t*4.3));
      }
      f.arms.chest?.rotateZ(-.055*f.turn*lean);
      const data=f.group.userData;
      if(!sit&&(data.ped||data.canSit)&&f.speed>1){
        const origin=f.group.getWorldPosition(_world);
        const slope=window.Terrain.gradient(origin.x,origin.z);
        const uphill=slope.x*_direction.x+slope.y*_direction.z;
        f.arms.chest?.rotateX(THREE.MathUtils.clamp(uphill*.7,-.14,.24));
        for(const foot of f.feet){
          const v=foot.node.getWorldPosition(_vec);
          const curb=window.GameMap.nearestRoad(v.x,v.z);
          const raised=curb&&curb.dist>curb.w*.5&&curb.dist<curb.w*.5+7;
          const delta=THREE.MathUtils.clamp((v.x-origin.x)*slope.x+(v.z-origin.z)*slope.y,-.35,.35);
          v.y+=delta+(raised ? .21 : 0);
          foot.node.position.copy(foot.node.parent.worldToLocal(v));
        }
      }
      const mix=window.TaxiGame?.audio.mix;
      const talking=data.role&&mix?.speaker===data.role;
      const mouth=talking?(.32+.68*Math.abs(Math.sin(t*17)))*Math.exp(-Math.min(.9,mix.c.currentTime-mix.pulse)):0;
      f.outfit.userData.mood.value.set(mouth,Math.abs(data.react||0)+(+!!data.guard)*.8);
      if(f.hero){
        capturedStep(f,sit);
        const w=f.mesh.morphTargetInfluences;
        const letter=talking?mix.syllables?.[Math.floor((mix.c.currentTime-mix.pulse)*13)]:"";
        const rounded=/[oòóuù]/.test(letter||"");
        w[0]=letter?(/[mpb ]/.test(letter)?0:rounded?.55:/[aàèe]/.test(letter)?.95:.31):mouth;
        w[3]=rounded?1:0;
        w[1]=Math.pow(Math.max(0,Math.cos(t*1.83+f.phase)),220);
        w[2]=Math.min(1,Math.max(f.carry,data.guard||0,+(punch>0),data.cheer||0));
        const smile=data.greet||data.cheer ? 1 : data.guard||data.react ? -.68 : .22+.15*Math.sin(t*.73);
        const brows=talking ? .38+.31*Math.sin(t*7) : data.react ? 1 : data.guard ? -.5 : 0;
        w[4]=THREE.MathUtils.damp(w[4]||0,smile,8,dt);
        w[5]=THREE.MathUtils.damp(w[5]||0,brows,11,dt);
      }
      const emphasis=talking?mouth*(.5+.5*Math.sin(5*t+f.phase)):0;
      f.nod=THREE.MathUtils.damp(f.nod||0,emphasis,12,dt);
      f.head?.rotateX(.14*f.nod);
      f.arms.chest?.rotateX(.047*f.nod);
      f.head?.rotateY((data.look||0)+ (talking ? .12*Math.sin(5*t) : 0));
      f.arms.chest?.rotateX(data.brace||0);
      f.react=THREE.MathUtils.damp(f.react,data.react||0,10,dt);
      f.head?.rotateY(-.83*f.react);
      f.arms.chest?.rotateY(-.23*f.react);
      _lat.set(0,0,1).applyQuaternion(_gq);
      if(data.guard||data.greet||data.dance||data.brace||data.role==="driver"){
        const guard=data.guard||0,beat=data.dance||0;
        const reach=data.role==="driver" ? .93 : data.brace||0;
        swing(f.arms.ur,_lat,reach+guard*.63+(data.greet||0)+beat*.62);
        swing(f.arms.ul,_lat,reach+guard*.84+beat*.4);
        swing(f.arms.lr,_lat,guard*1.72+beat);
        swing(f.arms.ll,_lat,guard*1.47+beat*.7);
        f.arms.chest?.rotateZ(.17*beat-.31*guard);
      }
      if(f.legs.length&&sit>.01){
        // I piedi Quaternius sono figli di Root. Trasla i due effettori
        // della stessa distanza percorsa dal rispettivo ginocchio.
        for(let i=0;i<2;i++){
          const knee=f.legs[i+2],foot=f.feet[i]?.node;
          if(!knee||!foot)continue;
          knee.getWorldPosition(_vec);
          swing(f.legs[i],_lat,1.34*sit);
          swing(knee,_lat,-1.34*sit);
          knee.getWorldPosition(_world).sub(_vec);
          foot.getWorldPosition(_vec).add(_world);
          foot.position.copy(foot.parent.worldToLocal(_vec));
        }
        swing(f.arms.ll,_lat,1.14*sit);
        swing(f.arms.lr,_lat,1.02*sit);
      }
      const action=idle && data.activity;
      f.gesture=THREE.MathUtils.damp(f.gesture,action?1:0,9,dt);
      if(action)f.task=action;
      if(f.gesture>.03 && f.wrist){
        const smoking=f.task==="smoke",reading=f.task==="read";
        const amt=f.gesture*(smoking ? .32+.68*Math.max(0,Math.sin(t*1.9)):1);
        swing(f.arms.ur,_lat,(reading ? .6:.34)*amt);
        swing(f.arms.lr,_lat,(reading?1.48:2.28)*amt);
        f.head?.rotateX((reading ? .32:.08)*amt);
        f.head?.rotateZ(reading?0:-.14*amt);
        if(!f.prop){
          f.prop=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
          f.wrist.add(f.prop);if(f.root)f.root.visible=true;
        }
        f.prop.visible=f.gesture>.43;
        f.prop.scale.set(smoking ? .012:.073,smoking ? .012:.14,smoking ? .091:.014);
        f.prop.material.color.setHex(smoking?0xf9dfbf:0x18202d);
        f.prop.material.emissive.setHex(reading?0x285574:0x000000);
      }
      if(f.group.userData.cheer){
        const cheers=f.group.userData.cheer;
        _lat.set(0,0,1).applyQuaternion(_gq);
        swing(f.arms.ur,_lat,.98*cheers);
        swing(f.arms.lr,_lat,.75*cheers);
        f.head?.rotateX(-.14*cheers);
      }
    }
    if(natural&&f.trunk&&f.speed<3)hipPose(f,f.group.userData.hip);
    f.carry=THREE.MathUtils.damp(f.carry,f.group.userData.umbrella?1:0,14,dt);
    if (f.carry>.005 && !(f.knock>0||f.group.userData.down) && f.arms.ur) {
      _lat.set(0,0,1).applyQuaternion(_gq);
      swing(f.arms.ur,_lat,.2*f.carry); swing(f.arms.lr,_lat,1.22*f.carry);
    }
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
// Posa di ballerini e skater (js/skate3d.js): ginocchia piegate col bacino che scende davvero, gambe larghe, braccia, busto.
// ur/ul braccia in avanti, lr/ll gomiti, sr/sl braccia di lato, lean busto avanti, nod testa, look sguardo.
const _fwd=new THREE.Vector3(),_top=new THREE.Vector3(),_a=new THREE.Vector3(),_b=new THREE.Vector3();
function hipPose(f,h){
  _lat.set(0,0,1).applyQuaternion(_gq);_fwd.set(1,0,0).applyQuaternion(_gq);_top.set(0,1,0).applyQuaternion(_gq);
  const [ul,ur,ll,lr]=f.legs;
  if(ul&&ur&&ll&&lr&&(h.knees||h.wide)){
    const k=h.knees||0,w=h.wide||0,len=2*ul.getWorldPosition(_a).distanceTo(ll.getWorldPosition(_b));
    swing(ul,_lat,k);swing(ur,_lat,k);swing(ll,_lat,-2*k);swing(lr,_lat,-2*k);
    // Da che parte sta la gamba sinistra: dipende dal modello, si legge dalle ossa.
    const side=Math.sign(_a.sub(ur.getWorldPosition(_b)).dot(_lat))||1;
    swing(ul,_fwd,-side*w);swing(ur,_fwd,side*w);
    // Sulla tavola i piedi stanno in riga: la gamba ruota di quanto il piede si sposta.
    if(h.line)for(let i=0;i<2;i++){
      const foot=f.feet[i]?.node;if(!foot)continue;
      f.group.getWorldPosition(_b);const d=foot.getWorldPosition(_a).sub(_b).dot(_fwd)+len*.07;
      swing(f.legs[i],_lat,-Math.atan2(d,len));foot.getWorldPosition(_a).addScaledVector(_fwd,-d);foot.position.copy(foot.parent.worldToLocal(_a));
    }
    const node=f.trunk.node;node.getWorldPosition(_a).addScaledVector(_top,-len*(1-Math.cos(k)*Math.cos(w)));node.position.copy(node.parent.worldToLocal(_a));
    for(let i=0;i<2;i++){const foot=f.feet[i]?.node;if(!foot)continue;foot.getWorldPosition(_a).addScaledVector(_lat,(i?-side:side)*len*Math.cos(k)*Math.sin(w));foot.position.copy(foot.parent.worldToLocal(_a));}
  }
  const c=f.arms.chest;
  if(h.lean)swing(c,_lat,-h.lean);if(h.twist)swing(c,_top,h.twist);
  if(h.sr||h.sl){const side=f.arms.ul&&f.arms.ur?Math.sign(f.arms.ul.getWorldPosition(_a).sub(f.arms.ur.getWorldPosition(_b)).dot(_lat))||1:1;swing(f.arms.ur,_fwd,side*(h.sr||0));swing(f.arms.ul,_fwd,-side*(h.sl||0));}
  swing(f.arms.ur,_lat,h.ur||0);swing(f.arms.lr,_lat,h.lr||0);
  if(!f.group.userData.drink){swing(f.arms.ul,_lat,h.ul||0);swing(f.arms.ll,_lat,h.ll||0);}
  if(h.nod)swing(f.head,_lat,-h.nod);if(h.look)swing(f.head,_top,h.look);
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
let peopleSettled=false;
const asked=new Map();
// Le figure vere si caricano dopo le altre, alla prima richiesta; chi le aspetta resta senza corpo solo per un attimo.
function loadReal(name){
  if(!asked.has(name))asked.set(name,modelsReady.then(()=>loader.loadAsync(new URL("../assets/models/people/"+name+(desktop?"":"_l")+".glb",import.meta.url).href)).then(g=>{
    people.set(name,prepareReal(g,name));
  }).catch(e=>console.warn("Persona non caricata:",name,e)).then(()=>{
    for(let j=pendingFigures.length-1;j>=0;j--)if(nameOf(pendingFigures[j].variant)===name){
      const job=pendingFigures.splice(j,1)[0];
      if(people.has(name))putPerson(job);else dressPerson(job.group,job.variant%PEOPLE.length,job.skin);
    }
  }));
  return asked.get(name);
}
export const modelsReady = (async () => {
  const base = new URL("../assets/models/", import.meta.url).href;
  await accessoriesReady;
  const assets=PEOPLE.map(async (name,i)=>{
    people.set(name,preparePerson(await loader.loadAsync(base+"people/"+name+".glb")));
    for(let j=pendingFigures.length-1;j>=0;j--){
      if(pendingFigures[j].variant>=REAL||pendingFigures[j].variant%PEOPLE.length!==i)continue;
      putPerson(pendingFigures.splice(j,1)[0]);
    }
  });
  const results=await Promise.allSettled(assets);
  for(const result of results)if(result.status==="rejected")console.warn("Modello persona non caricato:",result.reason);
  peopleSettled=true;
  for(let j=pendingFigures.length-1;j>=0;j--)if(pendingFigures[j].variant<REAL)pendingFigures.splice(j,1);
  await carsReady;
})();
