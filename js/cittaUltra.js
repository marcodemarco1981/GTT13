import * as T from "./vendor/three/three.module.js";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";

// Le variazioni grafiche non consumano i numeri casuali delle missioni.
function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
}
function texture(size, draw) {
  const c=document.createElement("canvas");
  c.width=c.height=size;
  draw(c.getContext("2d"),random(357));
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// Rametti ritagliati sul bordo della chioma, con foglie più chiare sulle punte.
function foliage(c,rnd) {
  for(let i=0;i<52;i++){
    const a=i*2.4, r=55+rnd()*178;
    c.save(); c.translate(256,256); c.rotate(a);
    c.strokeStyle="#604c32"; c.lineWidth=3;
    c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(r*.45,22,r,0); c.stroke();
    for(let j=0;j<46;j++){
      const t=rnd(), x=t*r, y=Math.sin(t*Math.PI)*(rnd()-.4)*99;
      const b=95+Math.floor(85*t+rnd()*72);
      c.fillStyle=`rgb(${b},${b+6},${b*.82})`;
      c.beginPath(); c.ellipse(x,y,6+rnd()*12,3+rnd()*6,rnd()*3,0,Math.PI*2); c.fill();
    }
    c.restore();
  }
}

function canopy(needle) {
  const rnd=random(71), planes=[], up=new T.Vector3(0,0,1);
  for(let i=0;i<44;i++){
    const y=1-2*(i+.5)/44, a=i*2.4, r=Math.sqrt(1-y*y);
    const n=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
    const center=n.clone().multiplyScalar(5.1+rnd()*4.1);
    const w=7+rnd()*4;
    if(needle) center.set(n.x*(2.45-y*1.65),y*13,n.z*(2.45-y*1.65));
    const g=new T.PlaneGeometry(needle?w*(.54-y*.28):w,needle?7:w);
    g.rotateZ(rnd()*6.28);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,n));
    g.translate(center.x,center.y,center.z);
    const pos=g.attributes.position, col=[];
    for(let j=0;j<4;j++){
      const v=new T.Vector3().fromBufferAttribute(pos,j).normalize();
      g.attributes.normal.setXYZ(j,v.x,v.y,v.z);
      const light=.94+.54*v.y+rnd()*.4;
      col.push(light,light,light);
    }
    g.setAttribute("color",new T.Float32BufferAttribute(col,3));
    planes.push(g);
  }
  return mergeGeometries(planes);
}

function treeTrunk(){
  // Le istanze originali hanno altezza unitaria; la scala verticale vale ~5 volte la larghezza.
  const parts=[new T.CylinderGeometry(.165,.36,1.04,9)];
  for(let i=0;i<6;i++){
    const limb=new T.CylinderGeometry(.034,.151,2.77,6);
    limb.translate(0,1.385,0); limb.rotateZ(.47+i%3*.15);
    limb.scale(1,1/5,1); limb.rotateY(i*2.4);
    limb.translate(0,-.045+i*.053,0); parts.push(limb);
  }
  return mergeGeometries(parts);
}

function vegetation(sway, leaves, cypress, trunk) {
  const map=texture(512,foliage);
  const broad=canopy(false), cone=canopy(true), swaps=new Map();
  const colors=[0x567947,0x6a854e,0x8c9c56,0x798c47,0x42664e,0x978751,0x41644d];
  [...leaves,cypress].forEach((base,i)=>{
    const material=new T.MeshLambertMaterial({map,alphaTest:.39,side:T.DoubleSide,
      vertexColors:true,color:colors[i],emissive:colors[i],emissiveIntensity:.095});
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,sway);
      shader.vertexShader="uniform float uSwayT,uSwayK;\n"+shader.vertexShader.replace(
        "#include <begin_vertex>",`#include <begin_vertex>
        vec3 origin=instanceMatrix[3].xyz;
        float phase=dot(origin.xz,vec2(.079,.058))+uSwayT*1.65;
        float strength=(.12+.20*uv.y)*uSwayK;
        float gust=sin(dot(origin.xz,vec2(.032,.015))-uSwayT*1.24);
        strength*=.87+.28*gust;
        transformed.y+=.045*uv.y*uSwayK*sin(phase*4.2+position.x*5.);
        transformed.xz+=strength*vec2(sin(phase)+.28*sin(3.9*phase+position.y),cos(phase*.83+position.z*.21));`);
    };
    swaps.set(base,{geometry:base===cypress?cone:broad,material});
  });
  const bark=texture(512,(c,rnd)=>{
    c.fillStyle="#76644e";c.fillRect(0,0,512,512);
    for(let i=0;i<3800;i++){
      const x=rnd()*512,y=rnd()*540-14;
      c.fillStyle=["#ad9c78","#605448","#423b33","#8d846a","#c8ba99"][i%5];
      c.globalAlpha=.19+rnd()*.27;
      c.beginPath();c.ellipse(x,y,1+rnd()*9,3+rnd()*28,rnd()*.32-.16,0,Math.PI*2);c.fill();
    }
  });
  bark.wrapT=T.RepeatWrapping;bark.repeat.y=2;
  swaps.set(trunk,{geometry:treeTrunk(),material:new T.MeshStandardMaterial({color:0xcacbc6,map:bark,bumpMap:bark,bumpScale:.15,roughness:1})});
  return swaps;
}

function lawnMaterial(){
  const map=texture(512,(c,rnd)=>{
    c.fillStyle="#768e50";c.fillRect(0,0,512,512);
    for(let i=0;i<36000;i++){
      const x=rnd()*512,y=rnd()*512;
      c.fillStyle=["#41532f","#687339","#b6b362","#364d28","#a1af68"][i%5];
      c.globalAlpha=.2+rnd()*.5;
      c.fillRect(x,y,1+rnd()*2,1+rnd()*6);
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  const material=new T.MeshStandardMaterial({map,roughness:1,envMapIntensity:.35});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
      vec4 lawnPos=vec4(position,1.);
      #ifdef USE_INSTANCING
        lawnPos=instanceMatrix*lawnPos;
      #endif
      vMapUv=(modelMatrix*lawnPos).xz/43.;`);
    shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
      vec2 p=vMapUv;
      float patchiness=sin(p.x*3.1+sin(p.y*8.))*cos(p.y*4.8)+.5*sin(p.x*16.+p.y*9.);
      diffuseColor.rgb*=vec3(.95,.94,.98)+vec3(.22,.14,.075)*patchiness;`);
  };
  return material;
}

function colored(g,shade){
  const a=[];
  for(let i=0;i<g.attributes.position.count;i++)a.push(shade,shade,shade);
  g.setAttribute("color",new T.Float32BufferAttribute(a,3));
  return g;
}
function umbrella(){
  const parts=[colored(new T.CylinderGeometry(.045,.045,5.6,6).translate(0,2.7,0),.08)];
  for(let i=0;i<10;i++){
    const panel=new T.SphereGeometry(3.23,3,4,i*Math.PI/5,Math.PI/5,0,Math.PI*.465);
    panel.scale(1,.43,1);panel.translate(0,3.98,0);
    parts.push(colored(panel,i%2?.66:1));
  }
  return mergeGeometries(parts);
}

function batch(group,name,geometry,material,max) {
  const m=new T.InstancedMesh(geometry,material,max);
  m.name=name;m.count=0;m.frustumCulled=false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(m);return m;
}

export function createCityDetails({scene,city,leaves,cypress,trunk,sway,blob,personScale,grassMat,lawn}) {
  const group=new T.Group();group.name="Udine Ultra";scene.add(group);
  const swaps=vegetation(sway,leaves,cypress,trunk);
  const turf=lawnMaterial();
  const originals=new Map(), trunks=[];
  const dummy=new T.Object3D(), point=new T.Vector3(), color=new T.Color();
  const umbrellas=batch(group,"Ombrelli",umbrella(),new T.MeshStandardMaterial({
    side:T.DoubleSide,roughness:.48,vertexColors:true}),48);
  umbrellas.castShadow=true;
  const bagBody=new T.BoxGeometry(.78,1.44,1.58).translate(0,-1.27,0);
  const handle=new T.TorusGeometry(.36,.055,5,12,Math.PI).rotateY(Math.PI/2).translate(0,-.49,0);
  const bags=batch(group,"Borse",mergeGeometries([bagBody.toNonIndexed(),handle.toNonIndexed()]),
    new T.MeshStandardMaterial({roughness:.83}),48);
  bags.castShadow=true;
  const shadows=batch(group,"Ombre pedoni",new T.PlaneGeometry(4.6,3.1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:blob,transparent:true,opacity:.66,depthWrite:false}),48);
  const drifting=batch(group,"Foglie al vento",new T.CircleGeometry(.33,6).scale(1,.48,1),
    new T.MeshLambertMaterial({side:T.DoubleSide,color:0xdfa33c}),96);
  const grass=batch(group,"Erba ai piedi degli alberi",tuft(),new T.MeshLambertMaterial({
    side:T.DoubleSide,vertexColors:true}),500);
  grass.receiveShadow=true;
  const fountain=window.TaxiPedFurniture?.fountain;
  const drops=batch(group,"Fontana di Piazza Matteotti",new T.OctahedronGeometry(.065),
    new T.MeshBasicMaterial({color:0xb8edff,transparent:true,opacity:.68,depthWrite:false}),144);
  const palette=[0xef5b38,0x317294,0xf5b52e,0x75394f,0x246256,0x292f48];
  const hands=new WeakMap();
  let time=0;
  function restore(){
    for(const [mesh,old] of originals){
      mesh.geometry=old.geometry;mesh.material=old.material;
      if(mesh.isInstancedMesh)mesh.computeBoundingSphere();
    }
    originals.clear();trunks.length=0;grass.count=0;group.visible=false;
  }
  // "lite": solo chiome e tronchi, per Media e Alta.
  function bind(lite=false){
    restore();group.visible=true;
    for(const mesh of city.children){
      if(!lite && (mesh.material===grassMat || mesh.material===lawn)){
        originals.set(mesh,{geometry:mesh.geometry,material:mesh.material});
        mesh.material=turf;continue;
      }
      const detail=swaps.get(mesh.material);
      if(!detail || !mesh.isInstancedMesh)continue;
      originals.set(mesh,{geometry:mesh.geometry,material:mesh.material});
      if(mesh.material===trunk){
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,dummy.matrix);
          const e=dummy.matrix.elements;
          trunks.push({x:e[12],z:e[14],h:e[13]*2});
        }
      }
      mesh.geometry=detail.geometry;mesh.material=detail.material;mesh.computeBoundingSphere();
    }
  }
  function frame(dt,peds,camera,rain,night) {
    time+=dt;
    shadows.count=umbrellas.count=bags.count=drifting.count=grass.count=drops.count=0;
    dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);
    for(let i=0;i<peds.length;i++){
      const fig=peds[i];
      if(!fig.visible || fig.userData.down || fig.position.distanceToSquared(camera.position)>320**2)continue;
      const s=fig.scale.y/personScale;
      dummy.position.copy(fig.position);dummy.position.y=.66;
      dummy.rotation.set(0,fig.rotation.y,0);dummy.scale.setScalar(s);dummy.updateMatrix();
      shadows.setMatrixAt(shadows.count++,dummy.matrix);
      if(!fig.userData.umbrella && i%3!==0)continue;
      let hand=hands.get(fig);
      if(!hand){hand=fig.getObjectByName("WristR");if(hand)hands.set(fig,hand);}
      if(!hand)continue;
      hand.getWorldPosition(point);
      dummy.position.copy(point);
      if(!fig.userData.umbrella){
        dummy.rotation.set(.05,fig.rotation.y,.09*Math.sin(time*5+i));
        dummy.scale.setScalar(s);dummy.updateMatrix();
        bags.setColorAt(bags.count,color.setHex(palette[(i+2)%palette.length]));
        bags.setMatrixAt(bags.count++,dummy.matrix);
        continue;
      }
      dummy.rotation.set(.065*Math.sin(time*1.3+i),fig.rotation.y,-.055);
      dummy.scale.setScalar(s);dummy.updateMatrix();
      umbrellas.setColorAt(umbrellas.count,color.setHex(palette[i%palette.length]));
      umbrellas.setMatrixAt(umbrellas.count++,dummy.matrix);
    }
    if(umbrellas.count)umbrellas.instanceColor.needsUpdate=true;
    if(bags.count)bags.instanceColor.needsUpdate=true;
    for(const tree of trunks){
      const d2=(tree.x-camera.position.x)**2+(tree.z-camera.position.z)**2;
      if(d2>220**2)continue;
      const seed=tree.x*.78+tree.z*.35;
      if(grass.count<500){
        dummy.position.set(tree.x,.24,tree.z);dummy.rotation.set(0,seed,0);
        dummy.scale.setScalar(Math.min(1.45,tree.h/15));
        if(window.taxi3d?.quality==="extreme"){
          const car=window.TaxiGame._debug.G.player;
          const pressure=1-T.MathUtils.smoothstep(Math.hypot(tree.x-car.x,tree.z-car.y),3,12);
          dummy.scale.y*=1-.77*pressure;
          dummy.rotation.z=.1*Math.sin(seed+time*(1.9+rain))+.27*pressure;
        }
        dummy.updateMatrix();
        grass.setMatrixAt(grass.count++,dummy.matrix);
      }
      if(night||rain>.15||d2>135**2||tree.h<11||drifting.count>=96)continue;
      const phase=(time*.12+seed)%1, t=phase-Math.floor(phase);
      dummy.position.set(tree.x+Math.sin(seed)*6+9*t+Math.sin(t*15),tree.h*(1-t)+.3,tree.z+Math.cos(seed)*6+Math.cos(t*18));
      dummy.rotation.set(seed+time*2.6,t*8,seed+time*1.7);
      dummy.scale.setScalar(Math.min(1,t*9,(1-t)*12));dummy.updateMatrix();
      drifting.setMatrixAt(drifting.count++,dummy.matrix);
    }
    if(fountain && Math.hypot(camera.position.x-fountain.x,camera.position.z-fountain.y)<210){
      for(let i=0;i<144;i++){
        const a=i%8*Math.PI/4, t=(i*.618+time*1.07)%1, r=3.38+t*.72;
        dummy.position.set(fountain.x+Math.cos(a)*r,9.2-6.66*t*t,fountain.y+Math.sin(a)*r);
        dummy.rotation.set(0,-a,.09/(.12+t));dummy.scale.set(1,1+t*5,1);dummy.updateMatrix();
        drops.setMatrixAt(drops.count++,dummy.matrix);
      }
    }
    for(const m of group.children){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true;}
  }
  let current=1;
  const palettes=[
    [0x72a651,0xb7bd63,0xe6a8ad,0x9aca63,0x619956,0xf4c6c5],
    [0x567947,0x6a854e,0x8c9c56,0x798c47,0x42664e,0x978751],
    [0xb44a20,0xce7d2f,0xdaa63d,0xc45c1f,0x868332,0x9c4929],
    [0xb3b4ad,0xc1c7ce,0x99978c,0x91968e,0x85887e,0xb5b6b0]
  ];
  function season(n){
    if(current===n)return;
    current=n;
    leaves.forEach((base,i)=>{
      const m=swaps.get(base).material;
      m.color.set(palettes[n][i]);m.emissive.copy(m.color);
      m.alphaTest=n===3 ? .74 : .39;
    });
    turf.color.set([0xc3ffae,0xffffff,0xffd18c,0xdbe7f8][n]);
    turf.emissive.set(n===3?0x727d87:0);
    grass.material.color.set([0xe5ffdd,0xffffff,0xffbd63,0xd1d4de][n]);
    drifting.material.color.set([0xffc7cf,0xdfa33c,0xd45919,0xf3fcff][n]);
  }
  return {bind,restore,frame,season};
}

function tuft(){
  const rnd=random(135),positions=[],colors=[];
  for(let i=0;i<155;i++){
    const a=rnd()*6.28,r=1.1+rnd()*2.75,x=r*Math.sin(a),z=r*Math.cos(a);
    positions.push(x-.115,0,z-.07,x+.115,0,z+.07,x+.16+rnd()*.42,.95+rnd()*1.04,z+.29);
    colors.push(.038,.085,.014,.06,.12,.02,.22+rnd()*.18,.36+rnd()*.14,.065);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  return g;
}
