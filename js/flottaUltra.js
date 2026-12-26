// Dettagli condivisi dai veicoli vicini. Le coordinate dei modelli GLB
// sono +Z avanti, X trasversale, Y verticale. In scena il muso è verso +X.
import * as T from "./vendor/three/three.module.js";

const fits=new WeakMap(), kits=new WeakMap();
const radii={
  "beige-sedan-car":1.7,"red-sedan-car":1.72,"black-sedan-car":1.7,
  "compact-suv":1.87,"blue-hatchback-car":1.48,"blue-city-car":1.45,
  "compact-cargo-van":2.04,"white-taxi-sedan":1.72,
};
export function measureCar(geometry,name) {
  if(fits.has(geometry))return fits.get(geometry);
  const {position:p,partId}=geometry.attributes;
  const contacts=[];
  let side=0,top=0;
  for(let i=0;i<p.count;i++){
    if(p.getY(i)<.17)contacts.push(p.getZ(i));
    if(partId ? partId.getX(i)===2 || partId.getX(i)===3 : p.getY(i)<1.36){
      side=Math.max(side,Math.abs(p.getX(i)));
      top=Math.max(top,p.getY(i));
    }
  }
  contacts.sort((a,b)=>a-b);
  const groups=[];
  for(const z of contacts){
    if(!groups.length||z-groups.at(-1)[1]>1.9)groups.push([z,z]);
    else groups.at(-1)[1]=z;
  }
  geometry.computeBoundingBox();
  const box=geometry.boundingBox, radius=radii[name]||top*.5;
  const fit={axles:groups.map(([l,r])=>(l+r)*.5),side,radius,
    length:box.max.z-box.min.z, height:box.max.y,extra:!!partId};
  fit.style=partId ? (fit.length>23?2:1) : name.length%3;
  fit.name=name;
  fit.plates=[-1,1].map(s=>{
    const height=partId?fit.height*.2:Math.min(s>0?2.45:3.26,fit.height*.37);
    let depth=0;
    if(!partId){
      for(let i=0;i<p.count;i++){
        if(Math.abs(p.getX(i))<1.28 && Math.abs(p.getY(i)-height)<.39)
          depth=Math.max(depth,s*p.getZ(i));
      }
    }
    return {height,depth:s*((depth>fit.length*.43?depth:fit.length*.5)+.055)};
  });
  // Mezzi di servizio: la posizione degli stop si legge dai fanali del modello, che ha già le sue targhe.
  if(partId){
    let n=0,x=0,y=0,z=0;
    for(let i=0;i<p.count;i++)if(partId.getX(i)===5&&p.getX(i)>0){n++;x+=p.getX(i);y+=p.getY(i);z=Math.min(z,p.getZ(i));}
    fit.stop=n?{side:x/n,height:y/n,z:z-.04}:null;
  }
  fits.set(geometry,fit);return fit;
}

function bitmap(w,h,draw){
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  draw(canvas.getContext("2d"));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
function rim(c,style){
  c.translate(128,128);
  const circle=(r,color)=>{
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  };
  circle(128,"#171920");circle(122,"#363941");circle(119,"#191b20");
  for(let j=0;j<72;j++){
    c.rotate(Math.PI/36);c.fillStyle="#383a40";c.fillRect(117,-1,10,2);
    c.fillStyle="#101216";c.fillRect(112,1,7,2);
  }
  c.fillStyle="#73767a";c.font="bold 9px Arial";c.textAlign="center";
  c.fillText("RADIAL",0,-103);c.fillText("205 / 55",0,110);
  circle(97,"#4f5860");circle(92,"#d1d6dc");circle(87,"#10141c");
  circle(71,"#656a70");circle(47,"#252934");
  for(let i=0;i<32;i++){
    c.rotate(Math.PI/16);c.fillStyle="#262830";c.fillRect(59,-2,5,4);
  }
  const spokes=[7,5,10][style];
  for(let i=0;i<spokes;i++){
    c.rotate(Math.PI*2/spokes);
    c.fillStyle=style===1?"#666d78":"#929ea9";c.beginPath();c.moveTo(12,-10);c.lineTo(91,style===1?-20:-13);
    c.lineTo(91,4);c.lineTo(12,9);c.fill();
    c.fillStyle="#edf3ff";c.fillRect(20,-8,70,6);
  }
  if(style===2)circle(54,"#8d939b");
  circle(25,"#b5bdc6");circle(13,"#263343");
  for(let i=0;i<5;i++){c.rotate(Math.PI*.4);c.fillStyle="#14181d";c.fillRect(16,-2,6,5);}
}

// La geometria originale è condivisa: duplica solo il livello vicino colpito.
function damage(v,hit){
  if(v.hit===hit)return;
  const mesh=v.mesh||v.lod.levels[0].object;
  if(v.hit){mesh.geometry.dispose();mesh.geometry=v.original;}
  v.hit=hit;
  if(!hit)return;
  v.original=mesh.geometry;
  const geo=mesh.geometry=v.original.clone(),p=geo.attributes.position;
  const {forward,side,depth}=hit;
  const scale=Math.min(v.fit.length*.48/Math.max(.01,Math.abs(forward)),v.fit.side/Math.max(.01,Math.abs(side)));
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r2=(x+side*scale)**2+(z-forward*scale)**2+(y-3.1)**2;
    const d=depth*Math.exp(-r2/11)*T.MathUtils.smoothstep(y,1.45,2.6);
    p.setXYZ(i,x+side*d,y+.14*d*Math.sin(y*4),z-forward*d);
  }
  geo.computeVertexNormals();
}

function makeKit(scene) {
  const root=new T.Group();root.name="Dettagli traffico";scene.add(root);
  function instances(name,geometry,mat,max){
    const obj=new T.InstancedMesh(geometry,mat,max);
    obj.name=name;obj.count=0;obj.frustumCulled=false;obj.receiveShadow=true;
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(obj);return obj;
  }
  const wheels=[0,1,2].map(style=>instances("Cerchi "+style,new T.CircleGeometry(1,32),new T.MeshStandardMaterial({
    map:bitmap(256,256,c=>rim(c,style)),roughness:.43,metalness:.37}),768));
  const brakes=instances("Stop",new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:new T.Color(3.2,.015,.006)}),256);
  const plates=instances("Targhe",new T.PlaneGeometry(2.42,.54),new T.MeshStandardMaterial({
    map:bitmap(256,2048,c=>{
      for(let id=0;id<32;id++){
        c.save();c.translate(0,id*64+4);
        c.fillStyle="#1b2531";c.fillRect(0,0,256,56);
        c.fillStyle="#efeee8";c.fillRect(3,3,250,50);
        c.fillStyle="#214896";c.fillRect(3,3,24,50);c.fillRect(229,3,24,50);
        c.fillStyle="#141b27";c.font="bold 42px Arial";c.textAlign="center";
        c.fillText(`${["GT","UD","FV","GA"][id%4]} ${(318+id*173)%900+100} ${["TS","GO","PN","UD"][id>>3]}`,128,43,188);
        c.restore();
      }
    }),roughness:.44}),256);
  const plateId=new T.InstancedBufferAttribute(new Float32Array(256),1);
  plates.geometry.setAttribute("plateId",plateId);
  plates.material.onBeforeCompile=shader=>{
    shader.vertexShader="attribute float plateId;\n"+shader.vertexShader.replace(
      "#include <uv_vertex>","#include <uv_vertex>\nvMapUv.y=(plateId+.0625+vMapUv.y*.875)/32.;");
  };
  const local=new T.Object3D(),world=new T.Matrix4(),cam=new T.Vector3(),here=new T.Vector3();
  function put(mesh,matrix){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    local.updateMatrix();world.multiplyMatrices(matrix,local.matrix);
    mesh.setMatrixAt(mesh.count++,world);
  }
  const indicators=instances("Frecce",new T.BoxGeometry(.23,.25,.55),new T.MeshBasicMaterial({color:new T.Color(4,1.15,.01)}),128);
  const alloy=new T.MeshStandardMaterial({color:0xbac1c9,metalness:.76,roughness:.27});
  const rings=instances("Bordi torniti",new T.TorusGeometry(.704,.036,6,36),alloy,384);
  const hubs=instances("Mozzi",new T.CylinderGeometry(.16,.19,.105,12).rotateX(Math.PI/2),alloy,384);
  const bolts=instances("Bulloni ruota",new T.CylinderGeometry(.039,.042,.054,6).rotateX(Math.PI/2),alloy,960);
  const bead=instances("Spalla pneumatico",new T.TorusGeometry(.91,.065,5,28),
    new T.MeshStandardMaterial({color:0x212327,roughness:.83}),384);
  const calipers=instances("Pinze freni",new T.BoxGeometry(.15,.37,.045),new T.MeshStandardMaterial({color:0x9c3025}),384);
  const handles=instances("Maniglie",new T.BoxGeometry(1,.14,.18),alloy,384);
  let extreme=false;
  function details(matrix,fit,angle,braking,id,turn=0,hit,indicator=0){
    const {axles,side,radius,length,height,extra}=fit;
    if(radius<=0)return;
    const close=extreme&&here.setFromMatrixPosition(matrix).distanceToSquared(cam)<78**2;
    for(const s of [-1,1]){
      local.scale.setScalar(radius*.97);
      local.rotation.set(0,s>0?0:Math.PI,-angle*s);
      for(const axle of axles){
        local.rotation.y=(s>0?0:Math.PI)+(axle>0?turn:0);
        local.position.set(axle,radius,s*(side+.035));put(wheels[fit.style],matrix);
        if(close){
          local.position.z+=s*.025;
          put(rings,matrix);put(hubs,matrix);
          put(bead,matrix);
          for(let k=0;k<5;k++){
            const a=k*Math.PI*.4-angle*s;
            local.position.set(axle+.216*radius*Math.cos(a)*s,radius*(1+.216*Math.sin(a)),s*(side+.085));
            put(bolts,matrix);
          }
          local.position.set(axle,radius,s*(side+.06));
          local.rotation.z=0;
          local.position.x+=radius*.45;
          local.position.z+=s*.025;
          put(calipers,matrix);
          local.rotation.z=-angle*s;
        }
      }
      if(close&&!extra){
        local.rotation.set(0,0,0);local.scale.setScalar(1);
        for(const x of (fit.name.includes("van")?[.12]:[.015,-.176])){
          local.position.set(length*x,length*.184,s*(side-.08));put(handles,matrix);
        }
      }
      if((indicator?indicator===s:turn*s<-.08) && performance.now()%740<380){
        local.rotation.set(0,0,0);local.scale.setScalar(1);
        for(const end of [-1,1]){
          local.position.set(end*length*(extra?.5:.463),Math.min(4,height*.5),s*side*.8);
          put(indicators,matrix);
        }
      }
      if(!extra&&plates.count<plates.instanceMatrix.count){
        const plate=fit.plates[s>0?1:0];
        plateId.setX(plates.count,id%32);
        const dent=hit&&hit.forward*s>.8 ? hit.depth*Math.exp(-((hit.side*length*.48)**2+(plate.height-3.1)**2)/11) : 0;
        local.position.set(plate.depth-s*dent,plate.height,0);
        local.scale.set(1,1,1);local.rotation.set(0,s*Math.PI/2,0);put(plates,matrix);
      }
      if(braking){
        const h=extra?height*(length>26?.2:.33)+.1:Math.min(height*.52,4.35);
        if(fit.stop){local.position.set(fit.stop.z,fit.stop.height,s*fit.stop.side);local.scale.set(.12,.24,.7);local.rotation.set(0,0,0);}
        else{local.position.set(-length*(extra?.5:.478),h,s*side*.68);
        local.scale.set(.15,.23,side*.33);local.rotation.set(0,s*.24,0);}put(brakes,matrix);
      }
    }
  }
  const base=new T.Matrix4(),offset=new T.Matrix4().makeTranslation(0,-.5,0);
  function update(camera,dt,vehicles,parked) {
    extreme=window.taxi3d?.quality==="extreme";
    root.visible=true;
    for(const m of root.children)m.count=0;
    camera.getWorldPosition(cam);
    for(const v of vehicles){
      damage(v,extreme&&v.group.visible?v.group.userData.dent:undefined);
      if(!v.group.visible || v.group.parent!==scene) {v.last=null;continue;}
      const {group,fit}=v;
      group.updateMatrixWorld(true);
      here.setFromMatrixPosition(group.matrixWorld);
      const d=v.last?here.distanceTo(v.last):0;
      const speed=dt>0&&d<12?d/dt:0;
      const yaw=group.rotation.y,dy=yaw-(v.yaw??yaw);
      v.turn=d>0 && d<12 && dt>0?T.MathUtils.damp(v.turn||0,T.MathUtils.clamp(Math.atan2(Math.sin(dy),Math.cos(dy))*.25/dt,-.35,.35),9,dt):0;
      v.yaw=yaw;
      if(!v.last)v.last=here.clone();
      if(dt>0){
        if(d>0&&d<12)v.angle+=d/(fit.radius*group.scale.x);
        v.stop=speed<v.speed-25*dt && v.speed>5 && d<12 ? .29 : Math.max(0,v.stop-dt);
        v.speed=T.MathUtils.damp(v.speed,speed,14,dt);
        v.last.copy(here);
      }
      if(v.own||here.distanceToSquared(cam)>150**2)continue; // own: ruote e fari sono già nel modello
      base.multiplyMatrices(group.matrixWorld,offset);
      const parked=group.userData.parked;
      details(base,fit,v.angle,!parked&&v.stop>0,group.id,parked?0:v.turn,v.hit,group.userData.indicator);
    }
    for(const mesh of parked){
      if(!mesh.userData.fit)continue;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,base);
        // L'istanza parcheggiata contiene già la rotazione del modello importato.
        base.multiply(parkedInverse);
        details(base,mesh.userData.fit,0,false,Math.abs(Math.round(base.elements[12]*5+base.elements[14]*7)));
      }
    }
    plateId.needsUpdate=true;
    for(const m of root.children){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true;}
  }
  return {root,update};
}
const parkedInverse=new T.Matrix4().makeRotationY(-Math.PI/2);
export function fleetFrame(scene,camera,dt,enabled,vehicles,parked){
  if(!enabled){
    const kit=kits.get(scene);
    if(kit?.root.visible){
      kit.root.visible=false;
      for(const v of vehicles)if(v.hit)damage(v,undefined);
    }
    return;
  }
  if(!kits.has(scene))kits.set(scene,makeKit(scene));
  kits.get(scene).update(camera,dt,vehicles,parked);
}
