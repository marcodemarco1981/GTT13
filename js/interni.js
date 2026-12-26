import * as T from "./vendor/three/three.module.js";
import {dressPerson,PERSON_K} from "./models3d.js?v=56";
import {heroReady,showroomCar,buildTaxiModel} from "./cars3d.js?v=31";

// Le sale autonome usano materiali standard condivisi dai due renderer.
let gpu,starting=false,failed=false;
export function drawRoom(roomScene,camera,canvas){
  if(gpu)gpu.domElement.hidden=true;
  if(!roomScene||failed||!navigator.gpu)return false;
  function fallback(error){
    failed=true;
    if(gpu){gpu.domElement.remove();gpu.dispose();gpu=null;}
    console.warn("Interni: ritorno a WebGL",error);
  }
  if(!starting){
    starting=true;
    import("./vendor/three/three.webgpu.min.js").then(async m=>{
      const r=new m.WebGPURenderer({antialias:true});
      await r.init();
      if(!r.backend.isWebGPUBackend){r.dispose();failed=true;return;}
      r.onDeviceLost=fallback;
      r.toneMapping=T.ACESFilmicToneMapping;
      r.domElement.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none";
      r.domElement.hidden=true;canvas.after(r.domElement);gpu=r;
    }).catch(fallback);
  }
  if(!gpu)return false;
  try{
    const el=gpu.domElement;
    if(el.width!==canvas.width||el.height!==canvas.height)gpu.setSize(canvas.width,canvas.height,false);
    gpu.render(roomScene,camera);el.hidden=false;return true;
  }catch(e){fallback(e);return false;}
}

export function entrances(map){
  const places=[
    ["Piazzale Oberdan","Centrale taxi","radio"],["Via Percoto","Garage personale","garage"],
    ["Piazzale Osoppo","Hotel · reception","hotel"],["Stazione FS","Sala partenze","treni"],
    ["Eurospar Udine Est","Supermercato","market"],["Centro Commerciale Panorama","Supermercato","market"],
    ["Casa di Marco · Via Lauzacco 11","Casa di Marco","casa"],["Tabacchi Fratelli Radio Marelli","Tabaccheria","tabacchi"]
  ].map(([location,name,type])=>({...map.locs.find(l=>l.name===location),name,type}));
  Object.assign(places.find(p=>p.type==="casa"),{x:13819.6,y:13797.6}); // il portoncino nel cortile
  for(const s of window.TaxiStations)places.push({...s,name:s.name+" · Officina",type:"garage"});
  return places;
}

export function room(place){
  const group=new T.Group(),blocks=[],mats=new Map(),cube=new T.BoxGeometry();
  function box(c,x,y,z,w,h,d,solid=false){
    if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}));
    const m=new T.Mesh(cube,mats.get(c));group.add(m);m.scale.set(w,h,d);m.position.set(x,y,z);
    if(solid)blocks.push([x,z,w/2+1.6,d/2+1.6]);
    return m;
  }
  const type=place.type,wood=0x875338,dark=0x233440,white=0xe9dfca;
  box(0x9a8f7e,0,-.5,0,66,1,58);
  for(let i=-5;i<=5;i++){
    box(0x62584f,i*6,.01,0,.06,.02,56);
    box(0x62584f,0,.01,i*5,64,.02,.06);
  }
  for(const s of [-1,1]){
    box(white,s*32,14,0,1,28,58);
    box(s<0?0x365568:white,0,14,s*28,64,28,1);
    box(wood,s*31.4,2,0,.3,4,56);
    box(0x665342,0,2,s*27.4,64,4,.3);
    const l=new T.PointLight(s<0?0xffdda6:0xbce0ff,360,62,1.58);
    l.position.set(13*s,21,-4);group.add(l);
  }
  box(white,0,28,0,64,1,56);
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const u=-18+i*12;
      box(dark,s*31.24,15,u,.31,13,10);
      box(type==="hotel"?0xa9814d:0x567582,s*30.99,15,u,.25,12,9.3);
      for(const h of [11,14,17,20])box(white,s*30.8,h,u,.15,.25,9);
      box(wood,s*30.74,15,u,.15,12,.34);
      box(wood,s*30.6,8.3,u,.95,.56,10.4);
    }
    for(const z of [-14,3,20]){
      box(dark,s*15,27.15,z,12,.78,3);
      const lamp=box(0xffefc6,s*15,26.67,z,11,.22,2.4);
      lamp.material.emissive.set(0xffefc6);
    }
    box(wood,s*25,1.77,20,4,3.54,4,true);
    for(let j=0;j<8;j++){
      const leaf=box(j%2?0x37603a:0x68884a,s*25,5.3,20,.63,6,1.54);
      leaf.rotation.set(.57*Math.sin(j),j,.58*Math.cos(j));
    }
  }
  const screen=document.createElement("canvas");screen.width=768;screen.height=256;
  const texture=new T.CanvasTexture(screen);texture.colorSpace=T.SRGBColorSpace;
  const tv=new T.Mesh(new T.PlaneGeometry(34,11.33),new T.MeshBasicMaterial({map:texture}));
  tv.position.set(0,18,-27.35);group.add(tv);
  let alt=false,title=place.name;
  function channel(){
    const c=screen.getContext("2d");
    c.fillStyle=alt?"#843a24":"#142635";c.fillRect(0,0,768,256);
    c.fillStyle="#ffca68";c.font="bold 44px sans-serif";c.fillText(title,30,66,700);
    c.fillStyle="#fff";c.font="32px monospace";
    const lines=alt?["UDINE  ·  INFO CITTÀ","Mercato    Piazza Matteotti","Teatro     Via Trento"]:
      ({treni:["Venezia S.L.     08:15    3","Trieste C.le     08:42    1","Tarvisio         09:11    5"],
        garage:["Officina   ·   Banco 1","1–4   Scegli la livrea","5     Ripara il taxi"],
        radio:["GTT    ·    RADIO TAXI","Zona 1    Centro storico","Zona 2    Stazione FS"],
        casa:["TV FRIULI    ·    Sport","Udine     2  :  1     Trieste","Secondo tempo"],
        hotel:["Benvenuti a Udine","Reception   24 h","Colazione   7:00 – 10:00"],
        market:["Merenda per il cliente","1  Acqua   1 cr   +3 €","2  Panino  2 cr   +5 €"]
      }[type]||["Servizi","Giornali e riviste","Biglietti urbani"]);
    lines.forEach((l,i)=>c.fillText(l,32,124+i*49,700));texture.needsUpdate=true;
  }
  channel();
  for(const s of [-1,1]){
    box(dark,s*17.4,18,-27.33,.81,12.6,.33);
    box(dark,0,18+6*s,-27.33,35,.76,.33);
  }
  function seat(x,z){
    box(dark,x,3,z,6,6,6,true);box(0x9f4f3e,x,7,z+2.7,6,6,.9);
    box(0xcb8561,x,6.1,z,6,.65,5.6);
  }
  if(type==="garage"){
    for(const s of [-1,1]){
      box(0x265179,9*s,9,-7,2,18,3,true);box(0xecac35,6*s,3,-7,6,1,15,true);
      for(let j=0;j<4;j++){
        const tire=new T.Mesh(new T.TorusGeometry(2.6,.96,10,26),mats.get(dark)||new T.MeshStandardMaterial({color:0x161b1f}));
        tire.rotation.x=Math.PI/2;tire.position.set(s*24,1+2*j,-16);group.add(tire);
      }
      blocks.push([s*24,-16,5,5]);
    }
    box(0xa32e29,0,4,-21,23,8,6,true);
    for(let i=0;i<5;i++)box(0xaaa18a,0,1.1+i*1.5,-17.9,21,.23,.3);
  }else if(type==="market"||type==="tabacchi"){
    for(const x of [-18,18]){
      box(dark,x,5,-4,7,10,30,true);
      for(let j=0;j<4;j++)for(let i=0;i<13;i++)box([0xdaac57,0xe47549,0x437865,white][(i+j)%4],x,1.5+j*3,-17+i*2.15,7.5,2.38,1.95);
      for(let j=0;j<5;j++)box(white,x,3*j+.12,-4,8.1,.22,30);
      for(let j=0;j<4;j++)for(let i=0;i<13;i++){
        box(0xe4ddca,x-Math.sign(x)*3.81,1.6+j*3,-17+i*2.15,.19,.68,1.28);
      }
    }
    if(type==="tabacchi"){
      box(wood,0,3,-19,20,6,5,true);box(white,0,6.26,-19,21,.5,6);
      for(let i=-5;i<6;i++)box(i%2?0x8d362c:0x326982,i*1.72,7.45,-19,1.45,2,1.25);
    }
  }else if(type==="casa"||type==="treni"){
    for(const x of [-19,-12,12,19])for(const z of type==="casa"?[6]:[-11,4])seat(x,z);
    if(type==="casa"){
      box(wood,15,2,-6,16,4,8,true);box(white,-18,3,-16,16,6,16,true);
      box(0xb05943,-18,6.3,-13,16,1,10);
      for(const x of [-22,-14])box(0xffedcd,x,6.7,-21,6,1.6,3.5);
      box(0xa8593a,14,.08,0,23,.09,21);
      box(white,17,4.32,-5,4,.54,3);box(dark,14,4.29,-6,1.4,.51,3.2);
    }else{
      box(0x235578,0,6,-22,13,12,5,true);
      box(dark,0,8,-19.36,9,5,.3);box(0xe1b342,0,4,-18.96,4,.65,1);
    }
  }else{
    box(wood,0,4,-9,41,8,6,true);box(white,0,8,-9,42,.65,7);
    for(const x of [-14,0,14]){
      box(dark,x,10,-10,.6,4,.7);box(dark,x,12,-10,7,4,.6);
      box(0x669daa,x,12,-9.6,6.5,3.55,.2);seat(x,-17);
    }
    if(type==="hotel")for(let i=0;i<6;i++)box(0xc49242,-21,9+i*2.2,-26,5,1.5,1);
  }
  // Raggruppa le parti immobili: una chiamata di disegno per finitura.
  for(const mat of mats.values()){
    const parts=group.children.filter(o=>o.geometry===cube&&o.material===mat);
    if(parts.length<2)continue;
    const batch=new T.InstancedMesh(cube,mat,parts.length);
    parts.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);group.remove(o);});
    group.add(batch);
  }
  let mechanic,time=0,preview,paint,sign,other,otherId;const coat=new T.Color();
  if(type==="garage"){
    blocks.push([0,-6,6,12]);
  heroReady.then(()=>{
      preview=showroomCar();
      if(!preview)return;
      preview.position.set(0,3.54,-6);
      preview.scale.setScalar(.91);group.add(preview);
      sign=box(0xe5b633,0,10.22,-6,3,.99,1.34);
    });
    mechanic=new T.Group();mechanic.scale.setScalar(PERSON_K);
    mechanic.position.set(13,.1,-5);mechanic.rotation.y=Math.PI;
    group.add(mechanic);dressPerson(mechanic,7);blocks.push([13,-5,3,3]);
  }
  let x=0,z=19,yaw=0;
  function walk(keys,dt){
    time+=dt;
    if(mechanic){
      if(preview&&paint!==window.TaxiGame.taxiColor()){
        paint=window.TaxiGame.taxiColor();
        preview.userData.repaint(paint);coat.set(paint);other?.repaint(coat);
      }
      // Sul ponte c'è il modello scelto.
      if(preview&&otherId!==window.GttScelte.taxi){
        const id=otherId=window.GttScelte.taxi;if(other){group.remove(other.group);other=null;}
        preview.visible=id==="classico";if(sign)sign.visible=preview.visible;
        if(id!=="classico")buildTaxiModel(id,{tint:coat,fixed:true}).then(m=>{if(otherId!==id)return;other=m;m.group.position.copy(preview.position);m.group.scale.copy(preview.scale);m.group.rotation.y=-Math.PI/2;group.add(m.group);}).catch(()=>{preview.visible=true;});
      }
      mechanic.userData.brace=.34+.21*Math.sin(time*2);
      mechanic.userData.greet=.6+.45*Math.sin(time*4);
    }
    yaw+=((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0))*dt*2;
    const d=((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0))*dt*15;
    const clear=(a,b)=>Math.abs(a)<29&&Math.abs(b)<25&&!blocks.some(([u,v,w,h])=>Math.abs(a-u)<w&&Math.abs(b-v)<h);
    if(clear(x+d*Math.sin(yaw),z))x+=d*Math.sin(yaw);
    if(clear(x,z-d*Math.cos(yaw)))z-=d*Math.cos(yaw);
  }
  return {group,walk,reset(name){x=0;z=19;yaw=0;title=name;alt=false;channel();},switch(){alt=!alt;channel();},camera(cam){
    cam.position.set(x,11,z);cam.lookAt(x+Math.sin(yaw)*20,10,z-Math.cos(yaw)*20);
    cam.fov=72;cam.updateProjectionMatrix();
  }};
}
