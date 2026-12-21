import * as THREE from "./vendor/three/three.module.js";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";

// Coordinate locali della berlina beige: +Z davanti, X trasversale.
// Le maschere seguono la superficie della scocca anche durante il rollio.
const finish = `
  float lateral = abs(vCar.x);
  float height = vCar.y;
  float along = vCar.z;
  float tire = 1.0 - smoothstep(1.70, 1.82, d);
  float glass = smoothstep(4.65, 5.12, height) * (1.0 - smoothstep(0.06, 0.37, hi));
  float enamel = mask * (1.0 - tire) * (1.0 - glass);
  // Mantieni il vetro curvo della scocca; apri solo la porzione abbassata.
  if(uWindow>.005 && glass>.42 && lateral>2.7 && along>.3 && along<4.2
     && height>6.36-uWindow*1.82 && height<6.36)discard;
  if(uPanels.x>.04 && along>5.5 && height>3.74 && lateral<3.36)discard;
  if(uPanels.y>.04 && along< -6.3 && height>4.33 && lateral<3.36)discard;
  if(uMotion.x>.01 && vCar.x< -3. && along> -4.18 && along<-.28 && height>1.55 && height<6.12)discard;
  if(uDoors>.02&&lateral>3.&&abs(along)<4.15&&abs(along)>.22&&height>1.55&&height<6.17)discard;
  diffuseColor.rgb *= 1.0 - 0.21 * enamel;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012,0.029,0.046), glass * 0.92);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.013), tire * 0.96);
  if(uClimate.x>.5){
    // Lunotto termico, guarnizioni e riflesso radente sui cristalli.
    float pane=smoothstep(3.35,4.2,-along)*(1.-smoothstep(2.55,3.15,lateral))
      *smoothstep(4.94,5.13,height)*(1.-smoothstep(6.26,6.48,height));
    float wires=1.-smoothstep(.015,.05,abs(fract(height*7.)-.5));
    float fresnel=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
    vec3 tintGlass=mix(vec3(.016,.039,.061),vec3(.23,.36,.48),fresnel);
    diffuseColor.rgb=mix(diffuseColor.rgb,tintGlass+wires*vec3(.068,.034,.013),pane*.92);
    glass=max(glass,pane);enamel*=1.-pane;
    float seam=min(abs(along+.2),abs(abs(along)-4.14));
    float panelLine=(1.-smoothstep(.012,.036,seam))*smoothstep(3.45,3.85,lateral)
      *smoothstep(1.33,1.68,height)*(1.-smoothstep(4.49,4.65,height));
    diffuseColor.rgb*=1.-.78*panelLine;
    float chrome=smoothstep(3.78,4.,lateral)*(1.-smoothstep(.033,.065,abs(height-4.58)))
      *(1.-smoothstep(4.15,4.64,abs(along)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.62,.65),chrome);
    metalnessFactor=mix(metalnessFactor,.88,chrome);
    if(along>9.7&&lateral<2.22&&abs(height-3.54)<.46){
      float rib=step(.73,fract(height*8.));
      diffuseColor.rgb=mix(vec3(.009,.011,.014),vec3(.28,.31,.33),rib);
      metalnessFactor=.65;
    }
  }
  float grime=sin(along*53.+sin(height*29.))*sin(height*46.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.14,.075),uPanels.z*enamel*(1.-smoothstep(1.,3.6,height+grime*.43))*.7);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94),uPanels.w*clamp(.65+grime,0.,1.));
  if(uMotion.y>.06){
    float scratch=abs(height-2.94-.08*along-.054*sin(12.*along));
    float wear=(1.-smoothstep(.012,.085,scratch))*step(abs(along-uHit.x),uMotion.y*9.+.8)*step(0.,-vCar.x*uHit.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.36,.33),wear*enamel);
    bool sideHit=abs(uHit.x)<4.4;
    vec2 delta=vec2(sideHit?along-uHit.x:vCar.x+1.3*uHit.y,height-5.47);
    float dist=length(delta);
    float crack=abs(sin(5.*atan(delta.y,delta.x)+.26*sin(dist*13.)));
    float region=sideHit?step(2.7,-vCar.x*uHit.y):step(3.2,along*sign(uHit.x));
    float extent=max(0.,uMotion.y-.18)*3.1;
    float rays=1.-smoothstep(.012,.036,crack*max(.12,dist));
    float arcs=1.-smoothstep(.012,.032,abs(fract(dist*3.+crack*.125)-.5));
    diffuseColor.rgb+=glass*region*vec3(.55,.64,.68)*max(rays,arcs*.52)*(1.-smoothstep(extent,extent+.08,dist))*step(.19,uMotion.y);
  }
  if(glass>.2 && along< -3. && uMotion.w>0.){
    vec2 refl=clamp(vec2(.5+vCar.x*.102,.48+(height-5.51)*.23),.01,.99);
    diffuseColor.rgb+=texture2D(uRear,refl).rgb*glass*.24;
  }
  if(abs(along)>8.35 && lateral>3.32 && lateral<3.96 && abs(height-(along>0.?3.51:4.15))<.21
      && (abs(uMotion.z)>1.5 || uMotion.z*vCar.x<0.))totalEmissiveRadiance+=vec3(4.,1.24,.006);
  roughnessFactor = mix(0.36, 0.245 - 0.09*uLights.w, enamel);
  roughnessFactor = mix(roughnessFactor, 0.095, glass);
  roughnessFactor = mix(roughnessFactor, 0.78, tire);
  if(uClimate.x>.5 && tire<.5){
    vec2 uv=vec2(vCar.x+height*.81,along+height*.38)*7.;
    vec2 cell=floor(uv);
    float grain=fract(sin(dot(mod(cell,93.),vec2(12.9898,78.233)))*4375.5);
    float bead=(1.-smoothstep(.08,.22,length(fract(uv)-.25-grain*.52)))*uLights.w;
    float frost=uClimate.y*smoothstep(6.08,6.65,height+grain*.14);
    diffuseColor.rgb=mix(diffuseColor.rgb+bead*.23,vec3(.82,.88,.95),frost);
    roughnessFactor=mix(roughnessFactor*(1.-bead*.73),.84,frost);
  }
  metalnessFactor = mix(0.18, 0.34, enamel) * (1.0-tire);
  // Bande sottili sulle portiere; lasciano visibile il colore del garage.
  if (lateral > 3.94 && along > -4.18 && along < 4.65) {
    float trim = 1.0-smoothstep(0.07,0.10,abs(height-1.6));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.025), trim);
    float strip = 1.0-smoothstep(0.12,0.145,abs(height-2.27));
    float check = mod(floor((along+5.)*4.) + step(2.27,height),2.);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.94,0.54,0.035),vec3(0.018),check),strip);
  }
  if (along < -8.40) {
    float x = lateral-2.92;
    float y = height-4.09-0.16*x;
    float lens = 1.0-smoothstep(0.94,1.04,pow(abs(x/1.01),4.)+pow(abs(y/0.395),4.));
    float led = 1.0-smoothstep(0.055,0.093,abs(abs(y)-0.165));
    float white = (1.-smoothstep(-0.49,-0.45,x)) * (1.-smoothstep(.07,.1,abs(y)));
    diffuseColor.rgb = mix(diffuseColor.rgb,mix(vec3(.29,.004,.007),vec3(.62),white),lens);
    if(uLights.x>=0.)totalEmissiveRadiance += lens*(vec3(1.,.012,.003)*(.045+led*(.34+uLights.x*.64+uLights.y*3.4))
      + vec3(1.,.98,.85)*white*uLights.z*2.2);
    if (height < 1.68) diffuseColor.rgb *= 1.0 - .88*smoothstep(8.42,9.42,-along);
  }
  if (along > 8.18) {
    float x = lateral-2.94;
    float y = height-3.49-0.115*x;
    float lens = 1.-smoothstep(.94,1.05,pow(abs(x/1.02),4.)+pow(abs(y/.35),4.));
    float led = 1.-smoothstep(.035,.075,abs(y+.17));
    float projector = 1.-smoothstep(.12,.22,length(vec2(x-.12,y)));
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.07,.10,.13),lens*.78);
    if(uLights.x>=0.)totalEmissiveRadiance += vec3(.91,.97,1.)*lens*(led*(.85+uLights.x*1.6)+projector*(.25+uLights.x*5.));
  }
`;

function coat(base, lights,motion,rear,panels,hit) {
  const paint = new THREE.MeshPhysicalMaterial();
  THREE.MeshStandardMaterial.prototype.copy.call(paint, base);
  paint.defines = { STANDARD: "", PHYSICAL: "" };
  paint.clearcoat = 0.64;
  paint.clearcoatRoughness = 0.14;
  const climate=paint.userData.climate={value:new THREE.Vector2()};
  const doors=paint.userData.doors={value:0};
  paint.onBeforeCompile = function (shader, renderer) {
    base.onBeforeCompile(shader, renderer);
    shader.uniforms.uLights = lights;
    shader.uniforms.uClimate=climate;
    shader.uniforms.uDoors=doors;
    shader.uniforms.uWindow=paint.userData.window;
    shader.uniforms.uMotion=motion;shader.uniforms.uRear=rear;
    shader.uniforms.uPanels=panels;shader.uniforms.uHit=hit;
    shader.vertexShader="uniform vec4 uMotion;uniform vec2 uHit,uClimate;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      if(uClimate.x>.5&&uMotion.y>.01){
        vec3 offset=position-vec3(-3.95*uHit.y,3.34,uHit.x);
        float crush=uMotion.y*exp(-dot(offset,offset)*.083)*smoothstep(1.7,2.4,position.y);
        transformed.x+=uHit.y*crush*(1.15+.12*sin(position.z*9.));
        transformed.y-=crush*.38;
        transformed.z-=sign(uHit.x)*crush*.64;
      }
      if(position.y<.46)transformed.y+=.095*(1.-smoothstep(.0,.46,position.y));`);
    shader.fragmentShader = "uniform float uDoors,uWindow; uniform vec4 uLights,uMotion,uPanels;uniform vec2 uHit,uClimate; uniform sampler2D uRear;\n" + shader.fragmentShader
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + finish)
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
        material.clearcoat *= (1.0-tire);
        material.clearcoatRoughness = max(0.065, material.clearcoatRoughness - uLights.w*0.055);`);
  };
  paint.customProgramCacheKey = () => "udine-taxi-coat";
  return paint;
}

// Un'unica geometria condivisa dalle quattro ruote. Il lato esterno è +Z.
function makeWheel() {
  const parts = [];
  function add(geo, color) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute("uv");
    const c = new THREE.Color(color), data = new Float32Array(g.attributes.position.count * 3);
    for (let i=0; i<data.length; i+=3) c.toArray(data,i);
    g.setAttribute("color", new THREE.BufferAttribute(data,3));
    parts.push(g);
  }
  const ring = (r,t,z,c) => add(new THREE.TorusGeometry(r,t,8,56).translate(0,0,z),c);
  const disc = (r,z,c) => add(new THREE.CylinderGeometry(r,r,.055,48).rotateX(Math.PI/2).translate(0,0,z),c);
  ring(1.49,.215,-.139,0x23252a);
  for(let i=0;i<48;i++)for(const s of [-1,1]){
    add(new THREE.BoxGeometry(.145,.065,.185).rotateY(.34*s)
      .translate(0,1.683,-.158+s*.105).rotateZ(i*Math.PI/24),0x212327);
  }
  ring(1.49,.022,.079,0x424347);
  ring(1.32,.055,.049,0xbec4c9);
  disc(1.32,.006,0x171b22);
  disc(1.02,.042,0x61646a);
  ring(.93,.018,.074,0x989ba0);
  ring(.73,.014,.063,0xa5abb2);
  ring(1.23,.032,.107,0xd1d7de);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    add(new THREE.CircleGeometry(.033,6).translate(0,.84,.069).rotateZ(a),0x21242a);
    add(new THREE.CircleGeometry(.027,6).translate(0,.65,.069).rotateZ(a+.07),0x22262b);
  }
  for(let i=0;i<5;i++){
    const a=2*Math.PI*i/5;
    for(const s of [-1,1]) add(new THREE.BoxGeometry(.115,1.1,.084)
      .rotateZ(s*.17).translate(-s*.16,.79,.128).rotateZ(a),0xd2d7da);
    add(new THREE.CylinderGeometry(.056,.06,.062,6).rotateX(Math.PI/2).translate(0,.245,.201).rotateZ(a),0x343a42);
  }
  disc(.35,.174,0xafb3b7);
  disc(.15,.207,0x282e37);
  ring(.145,.013,.221,0xd2d8de);
  return mergeGeometries(parts);
}

function label(text, plate) {
  const canvas = document.createElement("canvas");
  canvas.width=512; canvas.height=plate?112:160;
  const c=canvas.getContext("2d"), h=canvas.height;
  c.fillStyle="#10141c"; c.fillRect(0,0,512,h);
  c.fillStyle=plate?"#f6f7f5":"#ffcb36"; c.fillRect(7,7,498,h-14);
  c.textAlign="center"; c.textBaseline="middle";
  if(plate){
    c.fillStyle="#1844a4"; c.fillRect(7,7,52,h-14); c.fillRect(453,7,52,h-14);
    c.fillStyle="#fff"; c.font="bold 33px Arial"; c.fillText("I",33,65); c.fillText("UD",479,65);
  }
  c.fillStyle="#10141c"; c.font=`bold ${plate?84:132}px Arial`; c.fillText(text,256,h*.54,380);
  const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:plate ? .19 : .54});
}

export function detailTaxi(holder, body, oldParts) {
  const motion={value:new THREE.Vector4(0,0,0,0)},rear={value:null};
  const panels={value:new THREE.Vector4()},hit={value:new THREE.Vector2(2,1)};
  const base=body.material, lights={value:new THREE.Vector4()}, paint=coat(base,lights,motion,rear,panels,hit);
  const kit=new THREE.Group(); kit.name="GTT Ultra"; holder.add(kit);
  const wheels=new THREE.InstancedMesh(makeWheel(),new THREE.MeshStandardMaterial({
    vertexColors:true,metalness:.52,roughness:.36,envMapIntensity:1.3,
  }),4);
  wheels.receiveShadow=true; wheels.frustumCulled=false; kit.add(wheels);
  const dummy=new THREE.Object3D();
  const plate=label("GT 024 UD",true), sign=label("TAXI",false);
  const trim=new THREE.MeshStandardMaterial({color:0x15191e,roughness:.32});
  function part(geo,mat,x,y,z,yaw=0) {
    const o=new THREE.Mesh(geo,mat); o.position.set(x,y,z);o.rotation.y=yaw;kit.add(o);
    return o;
  }
  const roof=oldParts[0].position.y;
  part(new THREE.BoxGeometry(1.34,.22,3.54),trim,-1.5,roof,0);
  part(new THREE.BoxGeometry(1.1,1.05,3.28),trim,-1.5,roof+.61,0);
  for(const s of [-1,1]){
    part(new THREE.PlaneGeometry(3.21,.98),sign,-1.5+s*.56,roof+.61,0,s*Math.PI/2);
    part(new THREE.PlaneGeometry(2.68,.59),plate,s*(s>0?11.04:10.76),s>0?2.45:3.88,0,s*Math.PI/2);
  }
  const stop=new THREE.MeshBasicMaterial({color:0xff1608});
  const door=new THREE.Group(),panel=new THREE.MeshStandardMaterial({roughness:.27,metalness:.27});
  kit.add(door);door.position.set(-.28,1.55,4.08);
  const well=part(new THREE.BoxGeometry(3.96,4.63,.18),trim,-2.23,3.83,3.18);
  const decals=holder.children.filter(o=>Math.abs(o.position.z)>3&&o.material?.transparent);
  for(const [w,h,x,y,mat] of [[3.91,2.95,-1.96,1.48,panel],[3.86,1.64,-1.96,3.76,trim],[.78,.13,-3.35,2.57,trim]]){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.24),mat);door.add(m);
    m.position.set(x,y,y>3?-.25:mat===trim ? .17 : 0);
    if(y>3)m.rotation.x=-.26;
  }
  part(new THREE.BoxGeometry(.09,.105,1.95),stop,-10.73,4.52,0);
  const glass=new THREE.MeshPhysicalMaterial({color:0x57758c,transparent:true,opacity:.37,depthWrite:false,roughness:.09,clearcoat:1,clearcoatRoughness:.06,side:THREE.DoubleSide});
  for(const m of door.children)if(m.position.y>3)m.material=glass;
  paint.userData.window={value:0};
  const mirrors=[],lids=[];
  const salon=new THREE.Group(),extraDoors=[];
  kit.add(salon);
  const cover=document.createElement("canvas");cover.width=cover.height=512;
  const pen=cover.getContext("2d");
  pen.fillStyle="#393436";pen.fillRect(0,0,512,512);
  for(let x=0;x<512;x+=8)for(let y=0;y<512;y+=8){
    pen.fillStyle="#18181c";pen.fillRect(x+(y%16?4:0),y,3,3);
  }
  for(const x of [0,414]){
    const gradient=pen.createLinearGradient(x,0,x+98,0);
    gradient.addColorStop(0,"#221f20");gradient.addColorStop(.5,"#5d5050");gradient.addColorStop(1,"#282427");
    pen.fillStyle=gradient;pen.fillRect(x,0,98,512);
    pen.fillStyle="#d2ac7a";
    for(let i=0;i<512;i+=12)pen.fillRect(x+(x?10:86),i,2,7);
  }
  const upholstery=new THREE.CanvasTexture(cover);upholstery.colorSpace=THREE.SRGBColorSpace;
  const fabric=new THREE.MeshStandardMaterial({map:upholstery,roughness:.78});
  const steel=new THREE.MeshStandardMaterial({color:0xbabbb9,metalness:.67,roughness:.31});
  function block(parent,mat,x,y,z,w,h,d){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);parent.add(m);return m;
  }
  block(salon,trim,0,1.58,0,8.4,.15,7.65);
  block(salon,trim,3.8,3.6,0,1.32,1.52,7.25);
  block(salon,trim,1,2.1,0,4,.98,.85);
  block(salon,steel,1.81,2.99,0,.24,.89,.24);
  block(salon,trim,1.81,3.44,0,.42,.29,.33);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.79,.095,9,36),trim);
  wheel.position.set(2.75,4.18,-1.7);wheel.rotation.y=1.28;salon.add(wheel);
  block(wheel,steel,0,0,0,1.48,.13,.09);
  block(wheel,trim,0,0,0,.61,.41,.19);
  // Consolle, bracciolo, specchio centrale e pedaliera, visibili dalle porte aperte.
  block(salon,fabric,.24,2.77,0,1.42,.34,.78);
  block(salon,trim,3.98,5.87,0,.12,.43,1.58);
  block(salon,steel,4.07,6.12,0,.19,.36,.15);
  for(const z of [-2.03,-1.34])block(salon,steel,3.22,1.95,z,.09,.48,.32).rotation.z=.28;
  for(const s of [-1,1]){
    block(salon,trim,1.33,1.72,s*1.93,3.6,.06,2.46);
    block(salon,steel,1.33,1.73,s*3.68,3.73,.08,.23);
  }
  const red=new THREE.MeshStandardMaterial({color:0xac2214,metalness:.27,roughness:.39});
  const calipers=new THREE.InstancedMesh(new THREE.BoxGeometry(.265,.74,.072),red,4);
  calipers.frustumCulled=false;salon.add(calipers);
  const mirrorGlass=new THREE.MeshStandardMaterial({color:0x96a6b0,metalness:.87,roughness:.085});
  for(const s of [-1,1]){
    block(salon,steel,3.14,4.12,s*1.72,.05,.11,2.52);
    block(salon,trim,3.09,4.25,s*1.69,.13,.49,.93);
    for(let i=0;i<4;i++)block(salon,steel,3.01,4.1+i*.091,s*1.69,.044,.024,.84);
  }
  for(const s of [-1,1])for(const x of [-2,1.43]){
    block(salon,fabric,x,2.39,1.86*s,2.46,.75,2.81);
    block(salon,fabric,x-1.19,3.58,1.86*s,.48,2.81,2.77).rotation.z=.15;
    block(salon,fabric,x-1.4,5.39,1.86*s,.59,.78,1.5);
    for(const k of [-1,1])block(salon,steel,x-1.36,5,1.86*s+.38*k,.073,.43,.073);
    block(salon,red,x-.39,2.85,.54*s,.31,.13,.21);
    block(salon,trim,x-1.53,3.75,1.86*s,.13,3.35,.2).rotation.x=.64*s;
    const pivot=x<0&&s>0?door:new THREE.Group();
    if(pivot!==door){
      kit.add(pivot);extraDoors.push(pivot);
      pivot.position.set(x<0?-.24:4.14,1.55,s*4.08);
      block(pivot,panel,-1.95,1.46,0,3.9,2.94,.24);
      block(pivot,steel,-3.3,2.42,s*.2,.71,.13,.14);
      block(pivot,glass,-1.95,3.76,-s*.27,3.84,1.65,.05).rotation.x=-s*.28;
    }
    block(pivot,trim,-1.94,1.57,-s*.17,3.63,2.4,.22);
    block(pivot,fabric,-1.94,1.62,-s*.3,3.19,.89,.075);
    block(pivot,trim,-1.89,1.18,-s*.43,2.37,.19,.38);
    block(pivot,steel,-1.18,2.14,-s*.37,.69,.085,.12);
    block(pivot,trim,-1.95,4.58,-s*.51,3.92,.1,.13);
    for(const k of [-3.84,-.06])block(pivot,trim,k,3.76,-s*.27,.11,1.74,.12).rotation.x=-s*.28;
  }
  for(const s of [-1,1]){
    const mirror=part(new THREE.BoxGeometry(.83,.47,.95),trim,3.55,4.93,4.49*s);
    mirror.name=s<0?"Specchietto sinistro":"Specchietto destro";
    block(mirror,mirrorGlass,-.421,0,0,.025,.375,.84);
    mirrors.push(mirror);
    const lid=new THREE.Group();kit.add(lid);lid.position.set(s>0?5.5:-6.3,s>0?4.37:4.91,0);
    const len=s>0?4.4:3.85;
    const top=new THREE.Mesh(new THREE.BoxGeometry(len,.18,6.65),panel);
    lid.add(top);top.position.x=s*len/2;lids.push(lid);lid.visible=false;
    const bay=part(new THREE.BoxGeometry(len,.28,6.6),trim,lid.position.x+top.position.x,lid.position.y-.29,0);
    lid.userData.bay=bay;bay.visible=false;
  }
  const bag=part(new THREE.BoxGeometry(1.7,1.65,2.34),new THREE.MeshStandardMaterial({color:0x935425}),-8,5,0);
  const payment=part(new THREE.BoxGeometry(.85,.09,.59),new THREE.MeshStandardMaterial({color:0xa0cc95}),0,0,0);
  const terminal=part(new THREE.BoxGeometry(1.04,.42,.71),trim,0,0,0);
  const shards=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.2),new THREE.MeshStandardMaterial({color:0xb9e8fc,metalness:.7,roughness:.14}),18);
  shards.frustumCulled=false;kit.add(shards);
  const allDoors=[door,...extraDoors];
  let dirt=0,impact,delay=0,windowPos=0,run,aboard=false,luggage=0,elapsed=0,pay=0;
  return {
    enable(value){
      body.material=value?paint:base;
      kit.visible=value;
      if(!value)for(const decal of decals)decal.visible=true;
      for(const part of oldParts)part.visible=!value;
    },
    frame(roll,night,rain,brake,reverse,state={}){
      if(!kit.visible)return;
      const {steer=0,damage=0,signal=0,reflection=null,tint}=state;
      const {G,dt,roadMap,fx}=state,p=G.player;
      salon.visible=window.taxi3d?.quality==="extreme";
      const angle=paint.userData.doors.value=salon.visible?THREE.MathUtils.damp(paint.userData.doors.value,+!!state.doors,7,dt):0;
      const open=Math.max(state.open||0,angle);
      wheel.rotation.z=-steer*1.35;
      if(run!==G.run){run=G.run;dirt=delay=windowPos=luggage=pay=0;impact=p.impact;aboard=false;}
      elapsed+=dt;
      const carrying=G.call?.phase==="carrying";
      if(aboard&&G.call?.phase==="delivered"){
        pay=1.38;
        payment.material.color.set(G.run.fares%2?0x569dcc:0xa0cc95);
      }
      pay=Math.max(0,pay-dt);
      const tap=Math.sin(Math.PI*pay/1.38);
      payment.visible=pay>0;terminal.visible=pay>0&&!!(G.run?.fares%2);
      payment.position.set(-1.9+1.6*tap,4.87+.51*(1-tap),2.02+tap*1.25);
      terminal.position.set(-.37,4.58,3.22);
      if(carrying!==aboard&&p.speed<12&&G.call&&/Stazione|Aeroporto|Hotel/i.test(G.call.pickup.name+" "+G.call.dest.name)){
        luggage=2.3;window.TaxiGame.audio.mix?.sample("trunk");
      }
      aboard=carrying;luggage=Math.max(0,luggage-dt);
      bag.visible=luggage>.33&&luggage<2;
      const travel=THREE.MathUtils.smoothstep(luggage,.33,2);
      const slide=aboard?travel:1-travel;
      bag.position.set(-8.1-4.8*slide,5.35-3.85*slide+Math.sin(slide*Math.PI)*2.8,1);
      dirt=THREE.MathUtils.clamp(dirt+dt*(p.speed*(p.fxDust ? .00034 : .000038)-rain*.02-(state.wash ? .52 : 0)),0,1);
      if(state.wash&&dt){
        const a=elapsed*9;
        fx.emitSmoke(p.x+7*Math.cos(a),3+Math.random()*3,p.y+5*Math.sin(a),{size:2,grow:2,life:.55,up:2,spread:3,color:"#f3fbff",opacity:.78});
      }
      const hood=THREE.MathUtils.damp(panels.value.x,+!!state.hood,7,dt);
      const trunk=THREE.MathUtils.damp(panels.value.y,+(!!state.trunk||luggage>.32),8,dt);
      panels.value.set(hood,trunk,dirt,Math.min(1,state.wash||0));
      for(let j=0;j<2;j++){
        const lid=lids[j],a=j?hood:trunk;
        lid.visible=lid.userData.bay.visible=a>.04;lid.rotation.z=a*(j?1.13:-1.22);
      }
      windowPos=THREE.MathUtils.damp(windowPos,+!!state.windowOpen,6,dt);
      paint.userData.window.value=windowPos;
      for(const mirror of mirrors){
        const side=Math.sign(mirror.position.z);
        mirror.visible=!salon.visible||!damage||!(p.brokenMirrors&(side>0?2:1));
        mirror.rotation.z=(p.fxDust ? .09 : .009)*Math.sin(elapsed*59);
      }
      if(!damage)p.brokenMirrors=0;
      if(p.impact&&impact!==p.impact){
        impact=p.impact;delay=salon.visible?0:.72;
        const dx=impact.x-p.x,dz=impact.y-p.y;
        const side=Math.sign(dz*Math.cos(p.angle)-dx*Math.sin(p.angle))||1;
        hit.value.set(THREE.MathUtils.clamp((dx*Math.cos(p.angle)+dz*Math.sin(p.angle))/.8,-8,8),side);
        if(salon.visible&&!G.run?.free?.ride&&impact.power>=.1&&fx){
          const mirror=mirrors[side>0?1:0];
          if(mirror.visible&&hit.value.x>-.8&&hit.value.x<7.6&&impact.power>=.16){
            fx.dropMirror(mirror,p,side);
            mirror.visible=false;p.brokenMirrors=(p.brokenMirrors||0)|(side>0?2:1);
          }
          fx.breakGlass(impact.x,4.4+(p.lift||0),impact.y,p,side);
        }
      }
      delay=Math.max(0,delay-dt);shards.visible=delay>0;
      if(delay>0){
        const t=.72-delay;
        for(let j=0;j<18;j++){
          dummy.position.set(hit.value.x+Math.sin(j*21)*t*8,Math.max(.16,3+(j%8)*t-20*t*t),hit.value.y*(4+t*(j%7+2)));
          dummy.rotation.set(j+t*8,j*3,t*17);dummy.scale.set(j===0?2.9:1,.45,1);
          dummy.updateMatrix();shards.setMatrixAt(j,dummy.matrix);
        }
        shards.instanceMatrix.needsUpdate=true;
      }
      motion.value.set(open,damage,signal,reflection?1:0);rear.value=reflection;
      door.visible=open>.01;well.visible=door.visible&&!salon.visible;
      for(const decal of decals)decal.visible=decal.position.z>0?!door.visible:angle<=.02;
      if(tint)panel.color.copy(tint);
      door.rotation.y=open*1.04;
      for(const d of extraDoors)d.visible=angle>.02;
      for(const d of allDoors){
        if(!d.visible)continue;
        const side=Math.sign(d.position.z),opening=d===door?open:angle;
        const dent=salon.visible&&side===hit.value.y?damage*Math.max(0,1-Math.abs(hit.value.x-d.position.x+1.95)/3.2):0;
        d.rotation.y=side*opening*(1.04-.33*dent);
        d.rotation.z=.12*dent*opening;
      }
      const light=G.onFoot?-1:night?1:rain*.8;
      sign.emissiveIntensity=night ? .32-.11*rain : .54;
      lights.value.set(light,+brake,+reverse,rain);
      const climate=paint.userData.climate.value;
      climate.x=+(window.taxi3d?.quality==="extreme");
      climate.y=THREE.MathUtils.damp(climate.y,climate.x&&window.taxi3d?.weatherMode==="snow" ? .95 : 0,.42,dt);
      stop.color.setRGB(brake?3.5:.12,.004,.002);
      paint.envMapIntensity=1.12+rain*.38;
      let i=0;
      for(const x of [-6.24,6.74])for(const side of [-1,1]){
        const r=roadMap.nearestRoad(p.x+.8*(x*Math.cos(p.angle)-side*4*Math.sin(p.angle)),p.y+.8*(x*Math.sin(p.angle)+side*4*Math.cos(p.angle)));
        const suspension=(r&&!p.onBridge ? .19*Math.exp(-(((r.dist-r.w/2)/2)**2)) : 0)+(p.fxDust ? .12 : .009)*Math.sin(roll*1.7+i*2);
        dummy.scale.set(1,1,1);dummy.position.set(x,1.71+suspension,side*4.375);
        dummy.rotation.set(0,(side>0?0:Math.PI)-(x>0?steer*.36:0),-roll*side);
        dummy.updateMatrix(); wheels.setMatrixAt(i++,dummy.matrix);
        if(salon.visible){
          dummy.rotation.z=0;
          dummy.translateX(-.83*side);dummy.translateZ(.086);
          dummy.updateMatrix();calipers.setMatrixAt(i-1,dummy.matrix);
        }
      }
      wheels.instanceMatrix.needsUpdate=true;
      if(salon.visible)calipers.instanceMatrix.needsUpdate=true;
    },
  };
}
