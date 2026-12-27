// Edifici simbolo di Udine modellati in Blender (sorgenti fuori dal gioco, vedi README). Gli stessi in ogni qualità;
// il telefono carica le versioni leggere (_l.glb, fatte da leggeri.py).
// I file contengono solo la geometria, in metri e con uv in metri: colore e texture vengono dal nome del materiale,
// per esempio "Intonaco#efdcc2" o "Foto:duomo". Le foto dei muri sono quelle già caricate da js/facciate3d.js.
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { PORTICI } from "./portici-data.js?v=1";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
// x,z: punto centrale della facciata; nx,nz: verso cui guarda; b: edificio OSM; old: sagoma precedente da nascondere.
// always: sostituisce la sagoma precedente in ogni qualità (resta solo su telefono); all: ingombro anche per gli edifici in also.
// Senza old l'edificio generico non viene costruito affatto (solid); skin: davanti a un isolato che resta; also: altri edifici OSM sostituiti.
const SITES={
  lionello:{x:9121.97,z:6877.76,nx:.42394,nz:-.90569,b:3121,old:"lionello"},
  giovanni:{x:9214,z:6748,nx:-.59,nz:.8074,b:3057,old:"giovanni"},
  torre:{x:9244.5,z:6744.5,nx:-.5647,nz:.8253,b:3050,old:"torre"},
  giacomo:{x:8571.5,z:6936.5,nx:.9452,nz:-.3265,b:3127,old:"giacomo"},
  duomo:{x:9487,z:7183.5,nx:-.7429,nz:.6694,b:3126,old:"duomo"},
  stazione:{x:10810.5,z:9163.5,nx:-.3197,nz:-.9475,b:1601,old:"stazione"},
  teatro:{x:11164,z:6173.7,nx:-.9429,nz:.333,b:3616,old:"teatro"},
  campanile:{x:9523,z:7036,nx:-.9578,nz:.2873,b:3046,h:130},
  grazie:{x:9884.5,z:5589.9,nx:-.8803,nz:.4744,b:4012,h:62},
  ossario:{x:7432.5,z:7711.5,nx:.5973,nz:.802,b:3122,h:62},
  palamostre:{x:7680.1,z:4368.2,nx:.3489,nz:.9371,b:5579,h:28},
  ina:{x:8908,z:7469.5,nx:.4888,nz:.8724,b:3016,h:64},
  veneziana:{x:9032.5,z:7486,nx:-.8053,nz:.5928,skin:true,also:[3231]},
  // sul colle: y è la quota del piano terra, il rilievo sotto l'edificio non lo piega
  castello:{x:9304.5,z:6529.5,nx:.5233,nz:.8522,b:2987,y:89,old:"castello"},
  smaria:{x:9392,z:6420,nx:-.8682,nz:.4961,b:3125,y:89.5,h:24,also:[3045,2947]},
  contadinanza:{x:9280,z:6259.5,nx:.815,nz:.5795,b:2946,y:88,h:27},
  bollani:{x:9189,z:6707,nx:-.61,nz:.7924,b:2986,y:5.2,h:30},
  // seconda serie: palazzi, porte, stadio e case del centro
  aronco:{x:9014,z:6941.5,nx:-.7226,nz:-.6912,b:3133,also:[3186],h:58,all:true,old:"aronco",always:true},
  manin:{x:9772.93,z:6574.56,nx:.888,nz:-.46,b:3623,old:"manin",always:true},
  // piazzale Cella: torre, corpo basso giallo e palazzo bianco
  cella:{x:7740,z:9740,nx:1,nz:0,b:1086,also:[1121],h:20},
  // lato est: Hotel San Giorgio, Da Pozzo, palazzo chiaro, case rosa, Hotel Quo Vadis
  cellaest:{x:7853,z:9906,nx:-1,nz:0,b:1001,h:28},
  // la piazzetta in mezzo: pavimento, aiuole, spartitraffico, lampioni (js/piazzetta3d.js per alberi, auto e ostacoli)
  cellapiazza:{x:7853,z:9906,nx:-1,nz:0,skin:true},
  // piazza Garibaldi: scuola Manzoni e la piazza col monumento
  manzoni:{x:8793,z:8027,nx:-1,nz:0,b:9617,h:36},
  garibaldi:{x:8793,z:8027,nx:-1,nz:0,skin:true},
  // largo Bardelli (via Zanon e via Poscolle): Cinema Centrale, farmacia, Al Gelso e torre; isola con l'ulivo
  bardelli:{x:8484,z:7407,nx:0,nz:-1,b:9692,also:[9664,9658],h:27,all:true},
  bardellipiazza:{x:8484,z:7407,nx:0,nz:-1,skin:true},
  // via Rialto: palazzo arancione e case di fondo; lastre e tavolini
  rialto:{x:8899,z:7022,nx:.67312,nz:.73953,b:3190,also:[9703,9702],h:42,all:true},
  natale:{x:8936,z:7041,nx:0,nz:1,skin:true,inverno:true}, // albero di Natale di via Rialto
  rialtovia:{x:8899,z:7022,nx:.67312,nz:.73953,skin:true},
  // largo Ospedale Vecchio, San Francesco, piazza Venerio
  ospedale:{x:9148,z:7944,nx:-.868243,nz:.496139,b:9618,h:40},
  ospedalevia:{x:9148,z:7944,nx:-.868243,nz:.496139,skin:true},
  sanfrancesco:{x:9130,z:7702,nx:-.881785,nz:.471652,b:3130,also:[3053],h:85},
  venerio:{x:9474,z:7606,nx:-.65019,nz:-.759772,b:9691,also:[3220,3221,3223],h:56},
  // rotonda di viale Forze Armate con la chiesa; via Riccardo di Giusto; traversa privata di via Adria
  forzearmate:{x:15366,z:2876,nx:.907959,nz:-.419058,b:11399,also:[12614],h:40},
  giusto:{x:15832,z:3436,nx:-.97968,nz:.200565,b:12262,also:[12261],h:30,all:true},
  // piazzale XXVI Luglio: Monumento alla Resistenza al centro della rotonda dell'ossario, con l'aiuola fiorita
  resistenza:{x:7551,z:7858,nx:0,nz:1,skin:true,also:[3227]},
  // piazzale D'Annunzio: aiuole vere, alberi, Hotel Cristallo (1590), edicola (2017), palazzo d'angolo, balaustra del cavalcavia
  dannunzio:{x:11420,z:8800,nx:0,nz:1,skin:true,also:[1590,2017]},
  // autostazione: torre verde (1587), blocco col passaggio dei pullman (1588), pensilina (2126), palazzina arancio (1502)
  autostazione:{x:10900,z:8880,nx:0,nz:-1,skin:true,also:[1587,1588,2126,1502]},
  adria:{x:12493,z:18030,nx:.321903,nz:.946773,b:26048,also:[26043,26045,26046,26047,26049,26050,26248,26053],h:20,all:true},
  aquileia:{x:11271,z:8664,nx:.3939,nz:.9191,b:1963,also:[2117],h:61},
  antonini:{x:8700,z:5803,nx:-.9933,nz:.1155,b:3054,h:48},
  belgrado:{x:10299,z:6902.5,nx:-.7197,nz:.6943,b:4016,h:44},
  patriarcale:{x:10162,z:6740,nx:-.7795,nz:.6264,b:9718,h:49},
  stadio:{x:890,z:836,nx:-.9565,nz:.2917,b:7570,also:[7568],h:56,all:true,old:"stadio",always:true},
  sangiacomo:{x:8690,z:6880,nx:0,nz:1,b:9696,also:[9661,9655,3013,9706,3196],h:42,all:true},
  mercatovecchio:{x:8920,z:6600,nx:0,nz:1,b:3184,also:[3185,3183,3181,3179,3178,3177,3174,3173,3171,3205,3204,3206,3203,3198,3197,9704,3195,3193,3192],h:44,all:true}
};
// tipo -> foto dei muri, metri coperti, rilievo, ruvidità
const WALLS={Mattoni:["mattoni",2.17,.9],Intonaco:["intonaco",5,.5],Rovinato:["rovinato",6.3,.8],Pietra:["pietra",3.2,.35],Cemento:["cemento",4.7,.7],Coppi:["coppi",4.2,.9],Lamiera:["lamiera",2.3,.6]};
const OWN={Marmo:["marmo",2.4,.66,[.73,.695,.62]],Piombo:["piombo",2.4,.5,[.166,.197,.216]],Rame:["piombo",2.4,.6,[.166,.197,.216]],Legno:["legno",1.6,.75,[.107,.039,.015]],Pavimento:["pavimento",4.4,.42,[1,1,1]],Prato:["prato",3.5,.95,[1,1,1]],Porfido:["../ultra/porfido-color",1.3,.92,[.25,.17,.145]],Lastre:["../ultra/lastre-color",2.6,.75,[.411,.379,.33]],Asfalto:["../ultra/asfalto-color",4,.95,[.18,.185,.2]]};
const PLAIN={Vetro:["#1d2a33",.12,.35],VetroAcceso:["#333c42",.16,.3],Scuro:["#15171a",.6,0],Ferro:["#23262a",.5,.6],Bianco:["#f0f0ec",.6,0],Insegna:["#888888",.45,0]};
const BASE={Coppi:"#b2654c",Lamiera:"#8a9298",Piombo:"#6b7478",Rame:"#86c0a4",Legno:"#6b4a32",Mattoni:"#b07a5e",Marmo:"#e2ddd0",Pavimento:"#ffffff",Prato:"#ffffff"};
// La Loggia del Lionello ha uv e nomi propri: foto (CC BY-SA, vedi assets/textures/LICENSE.txt) e fasce di pietra.
const LIONELLO={Fronte:["../ultra/lionello-fronte",.86],FronteVetro:["../ultra/lionello-fronte",.18],Fianco:["../ultra/lionello-fianco",.86],FiancoVetro:["../ultra/lionello-fianco",.18],Fasce:["fasce",.84],FasceFianco:["fascefianco",.84],Marmo:["marmo",.7],Piombo:["piombo",.5],Legno:["legno",.8],Pavimento:["pavimento",.42]};

export function createBuildings({T,scene,M,renderer,facades,terrain,mobile,snow,hide,arcade}){
  const root=new T.Group();root.name="Edifici di Udine";scene.add(root);
  const solid=Object.values(SITES).flatMap(s=>[...(s.old&&!s.always||s.skin?[]:[s.b]),...(s.also||[])]),occluders=[];
  const loaded=new Map(),materials=new Map(),walls=[],lit=[],textures=new Map(),loader=new GLTFLoader();
  let detailed=false,dressed=false,dusk=-1;
  for(const s of Object.values(SITES))if(s.h)for(const id of s.all?[s.b,...s.also]:[s.b]){
    // Prisma semplice per la telecamera: i raggi non devono scorrere tutti i triangoli del modello.
    const f=M.buildings.find(b=>b.i===id).flat,shape=new T.Shape();for(let i=0;i<f.length;i+=2)shape[i?"lineTo":"moveTo"](f[i],-f[i+1]);
    const g=new T.ExtrudeGeometry(shape,{depth:s.h+(s.y||0),bevelEnabled:false});g.rotateX(-Math.PI/2);
    const o=new T.Mesh(g,new T.MeshBasicMaterial());o.name="Ingombro";occluders.push(o);
  }
  function texture(name,mirror=false,size=0){
    const k=name+mirror+size;
    if(!textures.has(k)){
      const t=new T.TextureLoader().load("assets/textures/edifici/"+name+".jpg");t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
      t.wrapS=t.wrapT=mirror?T.MirroredRepeatWrapping:T.RepeatWrapping;if(size)t.repeat.setScalar(1/size);textures.set(k,t);
    }
    return textures.get(k);
  }
  // Un materiale per tipo: la tinta sta nei vertici, così un edificio intero costa una decina di disegni.
  const parse=name=>{
    let [type,hex]=name.replace(/\.\d+$/,"").split("#");
    const color=new T.Color(hex?"#"+hex:BASE[type]||PLAIN[type]?.[0]||(type.startsWith("Loggia_")||type.startsWith("Foto:")?"#ffffff":"#d8d2c4"));
    if(type==="Rame")type="Piombo";
    if(["Scuro","Ferro","Bianco","Insegna"].includes(type))type="Tinta";
    if(type==="Loggia_Scuro"||type==="Loggia_Ferro"){type="Tinta";color.set("#1b1d20");}
    if(type==="Loggia_Piombo"){type="Piombo";color.set(BASE.Piombo);}
    return {type,color};
  };
  function material(type){
    if(materials.has(type))return materials.get(type);
    const m=new T.MeshStandardMaterial({color:"#ffffff",roughness:.85,envMapIntensity:.5,vertexColors:true});m.name=type;
    if(type.startsWith("Loggia_")){
      const k=type.slice(7),l=LIONELLO[k];
      m.map=texture(l[0],k.startsWith("Fasce"));m.roughness=l[1];if(l[0].startsWith("../"))m.map.flipY=false;
      if(/Fronte|Fianco|Fasce/.test(k))m.color.setRGB(1.12,1.16,1.17); // meno rosa: le foto sono scattate in ombra
      if(k==="Marmo")m.color.setRGB(1.05,1.05,1.04);
    }else if(type.startsWith("Foto:")){m.color.set("#fbf7ef");m.map=texture("../ultra/"+type.slice(5));m.map.flipY=false;}
    else if(WALLS[type]){walls.push({m,set:WALLS[type]});if(type==="Coppi")m.roughness=.9;}
    else if(OWN[type]&&mobile)m.roughness=OWN[type][2]; // sul telefono solo la tinta
    else if(OWN[type]){const [file,size,rough,mean]=OWN[type];m.map=texture(file,false,size);m.roughness=rough;m.color.setRGB(1/mean[0],1/mean[1],1/mean[2]);
      if(type==="Porfido"||type==="Lastre"||type==="Asfalto"){m.normalMap=texture(file.replace("color","normal"),false,size);m.normalMap.colorSpace=T.NoColorSpace;m.normalScale.setScalar(.6);}}
    else if(type==="Vetro"||type==="VetroAcceso"){
      m.roughness=.14;m.metalness=.35;m.envMapIntensity=1.1;
      if(type==="VetroAcceso"){m.emissive.set("#ffb066");m.emissiveIntensity=.5*Math.max(0,dusk);lit.push([m,.5]);}
    }else m.roughness=.6;
    if(!/Vetro|Tinta/.test(type))snow?.(m);
    materials.set(type,m);return m;
  }
  function dress(){
    // Le foto dei muri arrivano dopo, e solo nelle qualità alte.
    if(facades.active===dressed&&walls.every(w=>w.done===dressed))return;
    dressed=facades.active;
    for(const w of walls){
      if(w.done===dressed)continue;
      const s=dressed&&facades.photo(w.set[0]);
      if(s){w.m.map=facades.scaled(s.map,w.set[1]);w.m.normalMap=facades.scaled(s.normalMap,w.set[1]);w.m.normalScale.setScalar(w.set[2]);w.m.color.setRGB(1/s.mean[0],1/s.mean[1],1/s.mean[2]);}
      else{w.m.map=w.m.normalMap=null;w.m.color.set("#ffffff");}
      w.m.needsUpdate=true;w.done=dressed;
    }
  }
  const world=(s,a,d)=>[s.x+3*(a*s.nz-d*s.nx),s.z+3*(-a*s.nx-d*s.nz)]; // a lungo la facciata, d verso l'interno (metri)
  async function load(id){
    const s=SITES[id],group=new T.Group(),m=new T.Matrix4().makeRotationY(Math.atan2(s.nx,s.nz)).scale(new T.Vector3(3,3,3)).setPosition(s.x,0,s.z);
    loaded.set(id,null);group.name=id;
    try{
      const gltf=await loader.loadAsync("assets/models/edifici/"+id+(mobile?"_l":"")+".glb");gltf.scene.updateMatrixWorld(true);
      const base=s.y??terrain.heightAt(s.x,s.z);
      const parts=new Map();
      gltf.scene.traverse(o=>{
        if(!o.isMesh)return;
        const {type,color}=parse(o.material.name),g=o.geometry.applyMatrix4(o.matrixWorld).applyMatrix4(m),p=g.attributes.position,n=p.count;
        // Lo shader alza ogni vertice con il colle: qui si toglie, così l'edificio resta dritto.
        for(let i=0;i<n;i++){const h=terrain.heightAt(p.getX(i),p.getZ(i));if(h||base)p.setY(i,p.getY(i)+base-h);}
        const old=g.attributes.color,c=new Float32Array(n*3);
        for(let i=0;i<n;i++){c[i*3]=color.r*(old?old.getX(i):1);c[i*3+1]=color.g*(old?old.getY(i):1);c[i*3+2]=color.b*(old?old.getZ(i):1);}
        g.setAttribute("color",new T.BufferAttribute(c,3));
        for(const k of Object.keys(g.attributes))if(!["position","normal","uv","color"].includes(k))g.deleteAttribute(k);
        if(!parts.has(type))parts.set(type,[]);parts.get(type).push(g);
      });
      for(const [type,list] of parts){
        const g=list.length>1?mergeGeometries(list):list[0];g.computeBoundingSphere();
        const q=new T.Mesh(g,material(type));q.castShadow=!type.startsWith("Vetro");q.receiveShadow=true;q.matrixAutoUpdate=false;group.add(q);
      }
      root.add(group);loaded.set(id,group);dress();show();
    }catch(e){console.warn("Edificio "+id+" non disponibile:",e);setTimeout(()=>loaded.delete(id),30000);}
  }
  // Balaustre della Loggia: si entra solo dalla scalinata centrale.
  const rails=[];
  {
    const s=SITES.lionello,W=34.86,D=18.65,seg=(a,b,c,d)=>rails.push([...world(s,a,b),...world(s,c,d)]),y=-D/2+.42,e=W/2-.42;
    seg(-W/2,y,-W/10,y);seg(W/10,y,W/2,y);seg(-e,y,-e,D/2);seg(e,y,e,D/2);
  }
  // Facciate dei locali modellate in Blender: larghezza del modello in unità del mondo. Prendono il posto di quelle di shopfronts3d.js.
  const FRONTS={"Al Marinaio":{file:"marinaio-fuori",w:33.9}};
  const NEL_MODELLO=new Set(["Da Pozzo"]); // la facciata del locale fa già parte dell'edificio
  async function front(name,group,W,old){
    if(NEL_MODELLO.has(name)){for(const o of old)o.visible=false;return;}
    const f=FRONTS[name];if(!f)return;
    try{
      const gltf=await loader.loadAsync("assets/models/locali/"+f.file+".glb"),parts=new Map(),m=new T.Matrix4().makeScale(3*W/f.w,3,3).setPosition(0,0,1.7);gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(o=>{
        if(!o.isMesh)return;const {type,color}=parse(o.material.name),g=o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(m),n=g.attributes.position.count,c=new Float32Array(n*3);
        for(let i=0;i<n;i++)c.set([color.r,color.g,color.b],i*3);g.setAttribute("color",new T.BufferAttribute(c,3));
        for(const k of Object.keys(g.attributes))if(!["position","normal","uv","color"].includes(k))g.deleteAttribute(k);
        if(!parts.has(type))parts.set(type,[]);parts.get(type).push(g);
      });
      for(const [type,list] of parts){const q=new T.Mesh(list.length>1?mergeGeometries(list):list[0],material(type));q.castShadow=!type.startsWith("Vetro");q.receiveShadow=true;group.add(q);}
      for(const o of old)o.visible=false;dress();
    }catch(e){console.warn("Facciata "+name+" non disponibile:",e);}
  }
  function show(){
    for(const [id,s] of Object.entries(SITES)){
      const g=loaded.get(id),on=!!g&&(!s.old||s.always||detailed);if(g)g.userData.on=on;if(g)g.visible=on;if(s.old)hide(s.old,on);
      if(id==="lionello")arcade.rails=on?rails:null;
    }
  }
  // Portici percorribili e botteghe delle case modellate: view3d.js li aggiunge a ogni ricostruzione della zona.
  const porticoes=Object.entries(PORTICI).filter(e=>e[1][1]).map(([id,[c,wall]])=>[+id,{columns:c.flatMap((v,i)=>i%2?[]:[[v,c[i+1]]]),wall}]);
  const shops=Object.entries(PORTICI).flatMap(([id,[,,s]])=>s.flatMap((v,i)=>i%4?[]:[{x:v,z:s[i+1],yaw:s[i+2],sw:s[i+3],seed:+id*7+i*13,h:0,b:+id}]));
  return {root,front,solid,occluders,porticoes,shops,sites:SITES,
    setQuality(){detailed=true;show();} /* stessi edifici in ogni qualità */,
    update(x,z,k,inverno){
      const far=mobile?.6:1;
      // Sul telefono gli edifici lontani lasciano la memoria.
      if(mobile)for(const [id,g] of loaded)if(g&&Math.hypot(SITES[id].x-x,SITES[id].z-z)>2600){root.remove(g);g.traverse(o=>o.geometry?.dispose());loaded.delete(id);if(SITES[id].old)hide(SITES[id].old,false);}
      for(const [id,s] of Object.entries(SITES))if(!loaded.has(id)&&(detailed||!s.old||s.always)&&Math.hypot(s.x-x,s.z-z)<2100*far){load(id);break;}
      for(const [id,g] of loaded)if(g)g.visible=g.userData.on&&(!SITES[id].inverno||inverno)&&Math.hypot(SITES[id].x-x,SITES[id].z-z)<(mobile?820:1700);
      dress();
      if(Math.abs(k-dusk)>.004){dusk=k;for(const [m,e] of lit)m.emissiveIntensity=e*k;}
    },
    get ready(){return [...loaded].filter(e=>e[1]).map(e=>e[0]);}
  };
}
