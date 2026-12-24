// Porte, finestre, persiane, balconi, vetrine e tende modellati in Blender (assets/models/facciate/kit.glb).
// La città tiene ovunque le forme semplici; attorno a chi gioca, su quelle, si montano i pezzi veri: un disegno per tipo.
// Il colore è nei vertici; uv.x = 1 dove vale la tinta dell'esemplare, uv.y = tipo di superficie
// (0 pietra, 1 vernice, 2 ferro, 3 ottone, 4 vetro, diviso 4). Sorgente: GTT-Prova-Blender/facciate/kit.py.
import * as T from "./vendor/three/three.module.js";
import { KIT } from "./verde3d.js?v=2";
const MAX={finestra:1400,finestra_ricca:900,finestra_moderna:1000,persiana:2600,balcone:220,portone:120,portone_dritto:120,ingresso:120,porta_casa:90,vetrina:110,tenda:110,fioriera:260,lanterna:120};
const SHADOW=new Set(["balcone","tenda","porta_casa","portone","portone_dritto","ingresso","vetrina","lanterna"]);
// Un locale vero (BARS di js/bars3d.js) occupa questo tratto di facciata? Lì niente negozi né infissi generici.
export function takenBy(bars,x,z,half=1){
  return bars.some(b=>{
    const dx=x-b.x,dz=z-b.y,s=Math.sin(b.ry),c=Math.cos(b.ry);
    return Math.abs(dx*c-dz*s)<b.hw+half&&Math.abs(dx*s+dz*c)<11;
  });
}
// Materiale dei pezzi con colore nei vertici: anche per l'arredo urbano (js/verde3d.js).
export function pieceMaterial(night={value:0}){
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    s.uniforms.uNight=night;
    s.vertexShader="varying vec2 vKit;\n"+s.vertexShader.replace("#include <color_vertex>",`vKit=uv;
      vColor=vec4(color.rgb,1.);
      #ifdef USE_INSTANCING_COLOR
        vColor.rgb*=mix(vec3(1.),instanceColor.rgb,step(.5,uv.x));
      #endif`);
    s.fragmentShader="varying vec2 vKit;uniform float uNight;\n"+s.fragmentShader
      .replace("#include <roughnessmap_fragment>",`float kind=floor(vKit.y*4.+.5);
        float roughnessFactor=kind<.5?.88:kind<1.5?.52:kind<2.5?.55:kind<3.5?.32:.1;`)
      .replace("#include <metalnessmap_fragment>","float metalnessFactor=kind<1.5?0.:kind<2.5?.35:kind<3.5?.85:.4;")
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        if(floor(vKit.y*4.+.5)>3.5&&vColor.r>.3)totalEmissiveRadiance+=vec3(1.,.72,.36)*1.6*uNight;`);
  };
  return material;
}
export function createFittings({scene,level,mobile,shadows,bars}){
  const root=new T.Group();root.name="Infissi";root.visible=false;scene.add(root);
  const reach=mobile?125:215,night={value:0},sets={};
  const material=pieceMaterial(night);
  for(const name in MAX){
    const m=new T.InstancedMesh(KIT[name],material,Math.round(MAX[name]*(mobile?.5:1)));
    m.name=name;m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=shadows&&SHADOW.has(name);
    m.setColorAt(0,new T.Color(1,1,1));sets[name]=m;root.add(m);
  }
  let lastX=Infinity,lastZ=0,lastList=null,lastCount=-1,lastBars=-1;
  const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),c=new T.Color(),near=[];
  function rebuild(list,x,z){
    near.length=0;
    for(const f of list){const dx=f.x-x,dz=f.z-z,d=dx*dx+dz*dz;if(d<reach*reach&&!(f.y<16&&(f.shop?takenBy(bars,f.shop.x,f.shop.z,f.shop.sw/2):takenBy(bars,f.x,f.z,1.5)))){f.d=d;near.push(f);}}
    near.sort((a,b)=>a.d-b.d); // se un tipo è al completo restano i più vicini
    for(const k in sets)sets[k].count=0;
    for(const f of near){
      const m=sets[f.k];if(!m||m.count>=m.instanceMatrix.count)continue;
      m4.compose(p.set(f.x,f.y,f.z),q.setFromEuler(e.set(0,f.yaw,0)),s.set(f.sx,f.sy,1));
      if(f.level!==undefined)level(m4,f.level);
      m.setMatrixAt(m.count,m4);m.setColorAt(m.count++,c.set(f.c));
    }
    for(const k in sets){const m=sets[k];m.visible=m.count>0;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;}
  }
  return {root,frame(list,x,z,inside,dark){
    root.visible=!inside;night.value=dark?1:0;
    if(inside||lastX!==Infinity&&lastList===list[0]&&lastCount===list.length&&lastBars===bars.length&&Math.hypot(x-lastX,z-lastZ)<34)return;
    lastX=x;lastZ=z;lastList=list[0];lastCount=list.length;lastBars=bars.length;rebuild(list,x,z);
  }};
}
