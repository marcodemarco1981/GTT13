// ============================================================
// MODELLI 3D (CC0): persone Quaternius. Le auto sono in cars3d.js.
// Le figure e le auto fatte di primitive restano come contenitori:
// quando i modelli sono caricati vengono "vestite", e il resto del
// gioco continua a spostarle come prima. Animazioni e ruote si
// deducono dal movimento del contenitore.
// ============================================================
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { carsReady } from "./cars3d.js?v=13";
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
const desktop = !window.TAXI_TOUCH;
let detailed = false;
const fabric = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83,envMapIntensity:.65});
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
    if(part>.5 && part<1.5){
      roughnessFactor=.59;
      diffuseColor.rgb*=vec3(1.05,.95,.9);
      if(rest.y>1.55 && rest.z>.119){
        vec2 face=vec2(abs(rest.x),rest.y);
        float cheek=1.-smoothstep(.009,.046,length(face-vec2(.058,1.658)));
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.73,.71),cheek);
        float lip=abs(rest.y-1.621-(3.+3.*sin(uFace*.73)-11.*uMood.y)*rest.x*rest.x);
        float aa=clamp(fwidth(rest.y),.001,.012);
        float smile=(1.-smoothstep(.002,.003+aa,lip/(1.+uMood.x*4.)))*(1.-smoothstep(.024,.033,face.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.041,.03),smile*.9);
        float nose=length((face-vec2(.006,1.652))*vec2(.68,1.5));
        diffuseColor.rgb*=.7+.3*smoothstep(.002,.012,nose);
      }
    }else if(part>1.5 && part<2.5){
      roughnessFactor=.39;
      diffuseColor.rgb*=.88+.12*sin(119.*rest.x+19.*rest.y);
      if(uSenior>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.38,.36),.79);
    }else if(part>2.5){
      roughnessFactor=.28;
      float glint=length(vec2(abs(rest.x)-.048,rest.y-1.695));
      diffuseColor.rgb+=vec3(.63)*(1.-smoothstep(.001,.004,glint));
      float blink=smoothstep(.945,.999,cos(1.48*uFace));
      if(blink>0. && abs(rest.y-1.695)>.018*(1.-blink))discard;
    }else{
      float fold=sin(rest.y*82.+sin(rest.x*24.+rest.z*27.)*2.);
      float seams=pow(abs(sin(rest.y*8.6+rest.z*2.)),8.);
      diffuseColor.rgb*=.93+(.018+.035*seams)*fold;
      if(rest.y>.98 && rest.y<1.53 && abs(rest.x)<.72) {
        float strength=smoothstep(.98,1.08,rest.y)*(1.-smoothstep(1.43,1.53,rest.y));
        diffuseColor.rgb*=mix(vec3(1.),uCloth,strength);
      }
      diffuseColor.rgb*=.78+.22*smoothstep(.04,1.1,rest.y);
    }`);
  shader.uniforms.uCloth={value:this.userData.cloth};
  shader.uniforms.uFace=this.userData.clock;
  shader.uniforms.uSenior={value:this.userData.senior?1:0};
  shader.uniforms.uMood=this.userData.mood;
  shader.fragmentShader="uniform vec3 uCloth;uniform float uFace,uSenior;uniform vec2 uMood;\n"+shader.fragmentShader;
};
const clothes=[0xffffff,0xaccff4,0xffba87,0x92e4cc,0xe3b5f3,0xf1dfae].map(hex=>{
  const m=fabric.clone();
  m.userData.cloth=new THREE.Color(hex);
  m.userData.senior=hex===0xf1dfae;
  m.userData.clock={value:(hex%101)*.056};
  m.onBeforeCompile=fabric.onBeforeCompile;
  return m;
});
export function setPeopleQuality(value) {
  detailed=desktop && value;
  for(const f of figures)if(f.mesh)f.mesh.material=detailed?f.outfit:personMaterial;
}

// Varianti anatomiche condivise: i nuovi dettagli seguono lo stesso scheletro.
const shapes=new WeakMap();
function portrait(base,style){
  if(!shapes.has(base))shapes.set(base,new Map());
  const cache=shapes.get(base);
  if(cache.has(style))return cache.get(style);
  const src=base.attributes,p=src.position;
  const parts=[base];
  function detail(x,y,z,w,h,d,color,skin=false){
    let best=Infinity,index=0;
    for(let i=0;i<p.count;i++){
      if(src.surfaceId.getX(i)!==1)continue;
      const dist=(x-p.getX(i))**2+(y-p.getY(i))**2+(z-p.getZ(i))**2;
      if(dist<best){best=dist;index=i;}
    }
    const shape=new THREE.SphereGeometry(1,10,7).scale(w,h,d).translate(x,y,z);
    shape.deleteAttribute("uv");
    const n=shape.attributes.position.count;
    for(const k of ["skinIndex","skinWeight","surfaceId","color"]){
      const a=src[k],arr=new a.array.constructor(n*a.itemSize);
      for(let j=0;j<n;j++){
        if(k==="color"&&!skin)arr.set(color,j*3);
        else if(k!=="surfaceId"||skin)arr.set(a.array.subarray(index*a.itemSize,(index+1)*a.itemSize),j*a.itemSize);
      }
      shape.setAttribute(k,new THREE.BufferAttribute(arr,a.itemSize));
    }
    parts.push(shape);
  }
  const black=[.025,.018,.012],iris=style%2?[.06,.14,.12]:[.11,.055,.025];
  for(const s of [-1,1]){
    detail(.047*s,1.695,.155,.014,.016,.009,iris);
    detail(.047*s,1.695,.163,.007,.01,.004,black);
    detail(.043*s,1.701,.167,.003,.003,.002,[.94,.97,1]);
    detail(.104*s,1.659,.046,.017,.031,.018,null,true);
    if(style===1||style===3){
      for(let j=0;j<14;j++){
        const a=j*Math.PI/7;
        detail(s*.047+.036*Math.cos(a),1.694+.029*Math.sin(a),.177,.009,.005,.004,black);
      }
    }
    if(style===2)detail(.019*s,1.635,.171,.023,.007,.008,black);
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)
      detail(s*(.803+j*.024+.008*Math.sin(i)),1.406-j*.002,.01+i*.024,.017,.011,.011,null,true);
    detail(.047*s,1.728,.151,.032,.006,.007,black);
    if(style===2)for(let j=0;j<8;j++)detail(s*(.012+j*.01),1.578+j*.004,.146-j*.004,.015,.022,.012,black);
  }
  if(style%2)detail(0,1.7,.177,.012,.004,.004,black);
  detail(0,1.654,.171,.012,.017,.009,null,true);
  detail(0,1.608,.166,.035,.009,.006,[.11,.03,.021]);
  for(let i=-3;i<=3;i++)detail(i*.007,1.611,.172,.0036,.003,.002,[.89,.83,.76]);
  const geo=mergeGeometries(parts),v=geo.attributes.position;
  const targets=Array.from({length:4},()=>new THREE.BufferAttribute(new Float32Array(v.count*3),3));
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
    if(y>1.55&&z>.1&&Math.abs(x)<.096){
      targets[0].setY(i,-.021*Math.exp(-((y-1.6)**2/.0018+x*x/.003)));
      const lips=Math.exp(-((y-1.606)**2/.00032+x*x/.0016));
      targets[3].setXYZ(i,-x*.68*lips,0,.012*lips);
      const eyes=Math.abs(x)>.025&&Math.abs(x)<.069&&y>1.672&&y<1.713&&z<.174;
      if(eyes)targets[1].setY(i,(1.695-y)*.94);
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
    const joints = new Uint16Array(n * 4), weights = new Float32Array(n * 4), colors = new Float32Array(n * 3), c = o.material.color;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) { joints[i * 4 + k] = src.getAttribute("skinIndex").getComponent(i, k); weights[i * 4 + k] = src.getAttribute("skinWeight").getComponent(i, k); }
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(joints, 4));
    geo.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    if(desktop){
      const name=o.material.name;
      const id=/skin/i.test(name)?1:/hair|moustache/i.test(name)?2:/^eye$/i.test(name)?3:0;
      geo.setAttribute("surfaceId",new THREE.BufferAttribute(new Uint8Array(n).fill(id),1));
      if(id<3)smoothPart(geo);
    }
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
  const mesh=body.getObjectByProperty("isSkinnedMesh",true);
  const source=clothes[group.userData.streetWalker ? (figures.length*5+2)%clothes.length : 0];
  const outfit=source.clone();
  outfit.onBeforeCompile=source.onBeforeCompile;
  outfit.userData={...source.userData,mood:{value:new THREE.Vector2()}};
  if(mesh && detailed)mesh.material=outfit;
  const phase=figures.length*2.39996;
  const legs=group.userData.seated||group.userData.canSit?["UpperLegL","UpperLegR","LowerLegL","LowerLegR"].map(bone):[];
  const feet=legs.length||group.userData.streetWalker?["FootL","FootR"].map(bone).filter(Boolean).map(node=>({node,base:node.position.clone()})):[];
  const animated=["Head","Chest","UpperArmR","LowerArmR","UpperArmL","LowerArmL"].map(bone).concat(legs).filter(Boolean)
    .map(node=>({node,base:node.quaternion.clone()}));
  figures.push({ group, holder, mesh, original:mesh?.geometry,style:figures.length%4,outfit, animated, mixer, actions, current: "Idle", last: new THREE.Vector3(), speed: 0,
    phase,time:phase,previous:false,head:bone("Head"),turn:0,yaw:0,carry:0,legs,feet,wrist:bone("WristR"),gesture:0,react:0,
    arms: { ur: bone("UpperArmR"), lr: bone("LowerArmR"), ul: bone("UpperArmL"), ll: bone("LowerArmL"), chest: bone("Chest") } });
}
export function dressPerson(group, variant, skin) {
  const job = { group, variant, skin };
  if (people.size) putPerson(job); else pendingFigures.push(job);
}

function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
const _world=new THREE.Vector3(), _direction=new THREE.Vector3();
const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function updateModels(dt) {
  if (!(dt > 0)) return;
  if(detailed)for(const m of clothes)m.userData.clock.value+=dt;
  for (const f of figures) {
    if (!shown(f.group)){f.previous=false;continue;}
    // Anche i passanti mossi dal gruppo padre devono camminare.
    f.group.getWorldPosition(_world);
    const hero=detailed&&window.taxi3d?.quality==="extreme"&&
      (window.taxi3d.insideBar||Math.hypot(_world.x-window.TaxiGame._debug.G.player.x,_world.z-window.TaxiGame._debug.G.player.y)<100);
    if(f.mesh&&hero!==f.hero){
      f.hero=hero;
      f.mesh.geometry=hero?portrait(f.original,f.style):f.original;
      f.mesh.updateMorphTargets();
    }
    const moved = Math.hypot(_world.x-f.last.x,_world.z-f.last.z);
    f.last.copy(_world);
    const jump=!f.previous || moved>Math.max(4,dt*110);
    f.previous=true;
    f.time+=dt;
    // I salti (spawn, teletrasporti, riuso della figura) non sono passi.
    const sit=f.sit=THREE.MathUtils.damp(f.sit||0,f.group.userData.seated?1:f.group.userData.sit||0,9,dt);
    const speed = jump || sit>.4 ? 0 : moved/dt;
    f.speed=jump?0:THREE.MathUtils.damp(f.speed,speed,14,dt);
    const want = f.group.userData.down ? "Death" : f.speed > (f.current==="Run"?17:21) ? "Run" :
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
    f.actions.Idle.timeScale=.92+.13*Math.cos(f.phase);
    // Niente saltelli né inclinazioni da pupazzo: il passo lo fa lo scheletro.
    f.holder.position.y = THREE.MathUtils.lerp(0.1-f.group.position.y+(f.group.userData.ground||0),-3.2,sit);
    // Ripristina la posa del mixer prima di sommare gesti e sguardi:
    // Three può saltare la scrittura di un osso se due keyframe sono identici.
    for(const {node,base} of f.animated)node.quaternion.copy(base);
    for(const {node,base} of f.feet)node.position.copy(base);
    f.mixer.update(dt);
    for(const {node,base} of f.feet)base.copy(node.position);
    for(const {node,base} of f.animated)base.copy(node.quaternion);
    f.group.getWorldQuaternion(_gq);
    _direction.set(1,0,0).applyQuaternion(_gq);
    const yaw=Math.atan2(-_direction.z,_direction.x);
    const natural=detailed && !f.group.userData.down && u<0;
    // Impulsi smorzati sovrapposti alla caduta, con limiti per ciascun arto.
    if(detailed&&f.group.userData.down){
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
        const w=f.mesh.morphTargetInfluences;
        const letter=talking?mix.syllables?.[Math.floor((mix.c.currentTime-mix.pulse)*13)]:"";
        const rounded=/[oòóuù]/.test(letter||"");
        w[0]=letter?(/[mpb ]/.test(letter)?0:rounded?.55:/[aàèe]/.test(letter)?.95:.31):mouth;
        w[3]=rounded?1:0;
        w[1]=Math.pow(Math.max(0,Math.cos(t*1.83+f.phase)),220);
        w[2]=Math.min(1,Math.max(f.carry,data.guard||0,+(punch>0),data.cheer||0));
      }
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
          f.wrist.add(f.prop);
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
    f.carry=THREE.MathUtils.damp(f.carry,f.group.userData.umbrella?1:0,14,dt);
    if (f.carry>.005 && !f.group.userData.down && f.arms.ur) {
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
