// Accessori dei passanti (cappelli, sciarpe, borse…), modellati in Blender nella posa dei personaggi
// (GTT-Prova-Blender/persone). Si fondono nella mesh della persona agganciati a un osso: resta un solo disegno.
import * as THREE from "./vendor/three/three.module.js";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
let parts=null;
export const accessoriesReady=new GLTFLoader().loadAsync(new URL("../assets/models/people/accessori.glb",import.meta.url).href).then(g=>{
  parts={};g.scene.traverse(o=>{if(o.isMesh)parts[o.name]=o.geometry.index?o.geometry.toNonIndexed():o.geometry;});
}).catch(e=>console.warn("Accessori delle persone non caricati:",e));
const WOOL=["#8c2f2c","#2f4a6b","#3f5f45","#c9a24a","#4a4f55","#d9d2c0"],LEATHER=["#6b4327","#2b2523","#8a3a32","#3f4a3a"],CLOTH=["#d9cfb4","#3f6f8f","#a8452f","#4f7a4a","#e2b34a","#7a5a8a"],STRAW=["#d9c08a","#5a4a3c","#3a3f45"];
// Modelli che hanno già qualcosa in testa o sulla schiena, oppure una cresta.
const HATTED=new Set(["man_Farmer","man_Worker","woman_Worker","man_Punk","woman_Punk"]),PACKED=new Set(["man_Adventurer","woman_Adventurer"]);
// Scelta stabile per ogni passante: circa due su tre portano qualcosa.
export function outfitOf(model,n){
  const r=k=>((n*7919+k*104729)%9973)/9973,pick=(l,k)=>l[Math.floor(r(k)*l.length)],female=model.startsWith("woman"),suit=/Suit|Formal/.test(model),out=[];
  if(!HATTED.has(model)){
    const h=r(1);
    if(h<.12&&!suit)out.push(["Head_cappellino",pick(CLOTH,2)]);else if(h<.2)out.push(["Head_berretto",pick(WOOL,3)]);
    else if(h<.27)out.push(["Head_borsalino",pick(STRAW,4)]);else if(h<.33&&female)out.push(["Head_basco",pick(WOOL,5)]);else if(h<.38&&!suit)out.push(["Head_cuffie",pick(CLOTH,6)]);
  }
  const g=r(7);if(g<.14)out.push(["Head_occhiali","#ffffff"]);else if(g<.26)out.push(["Head_sole","#ffffff"]);
  if(r(8)<.16)out.push(["Chest_sciarpa",pick(WOOL,9)]);
  const b=r(10);
  if(!PACKED.has(model)){
    if(b<.14&&!suit)out.push(["Chest_zaino",pick(CLOTH,11)]);else if(b<.28)out.push(["Torso_tracolla",pick(LEATHER,12)]);
    else if(b<.42)out.push(suit&&!female?["WristL_valigetta",pick(LEATHER,13)]:female&&b<.35?["WristL_borsetta",pick(LEATHER,14)]:["WristL_spesa",pick(CLOTH,15)]);
  }
  return out;
}
const paint=new THREE.Color();
// Nuova geometria: persona più accessori, ciascuno rigido sul suo osso.
export function wear(base,bones,list){
  if(!parts||!list.length)return base;
  const src=base.attributes,n0=src.position.count,use=list.map(([k,c])=>({g:parts[k],bone:bones.findIndex(b=>b.name===k.split("_")[0]),c})).filter(o=>o.g&&o.bone>=0);
  const add=use.reduce((s,o)=>s+o.g.attributes.position.count,0),geo=new THREE.BufferGeometry(),arr={};
  for(const k in src){const a=src[k],A=new a.array.constructor((n0+add)*a.itemSize);A.set(a.array);arr[k]=A;geo.setAttribute(k,new THREE.BufferAttribute(A,a.itemSize,a.normalized));}
  // I capelli si raccolgono sotto il cappello.
  if(list.some(([k])=>/cappellino|berretto|borsalino|basco/.test(k))&&arr.surfaceId){
    const p=arr.position;
    for(let i=0;i<n0;i++)if(arr.surfaceId[i]===2&&p[i*3+1]>1.69){
      const x=p[i*3],y=p[i*3+1]-1.70,z=p[i*3+2]+.02,l=Math.hypot(x/.108,Math.max(0,y)/.105,z/.125);
      if(l>1){p[i*3]=x/l;p[i*3+1]=1.70+(y>0?y/l:y);p[i*3+2]=z/l-.02;}
    }
  }
  const index=new Uint32Array(base.index.count+add);index.set(base.index.array);let at=n0,ix=base.index.count;
  for(const {g,bone,c} of use){
    const a=g.attributes,n=a.position.count;paint.set(c);
    for(let i=0;i<n;i++){
      const j=at+i,t=a.uv.getX(i)>.5;
      arr.position.set([a.position.getX(i),a.position.getY(i),a.position.getZ(i)],j*3);arr.normal.set([a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i)],j*3);
      geo.attributes.color.setXYZ(j,a.color.getX(i)*(t?paint.r:1),a.color.getY(i)*(t?paint.g:1),a.color.getZ(i)*(t?paint.b:1));
      arr.skinIndex[j*4]=bone;geo.attributes.skinWeight.setX(j,1);if(arr.surfaceId)arr.surfaceId[j]=5;index[ix++]=j;
    }
    at+=n;
  }
  geo.setIndex(new THREE.BufferAttribute(index,1));geo.userData.glasses=list.some(([k])=>/occhiali|sole/.test(k));return geo;
}
