// Alberi e arredo urbano modellati in Blender (GTT-Prova-Blender/alberi e /arredo): caricati una volta, prima di costruire la città.
// ARREDO[nome] e ALBERI[nome] sono geometrie condivise: la città le usa come istanze (cityBoxes in js/view3d.js).
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { TextureLoader, SRGBColorSpace } from "./vendor/three/three.module.js";
const loader=new GLTFLoader();
async function pieces(path){
  let error;
  for(let i=0;i<3;i++)try{
    const g=await loader.loadAsync("assets/models/"+path),out={};
    g.scene.traverse(o=>{if(o.isMesh)out[o.name]=o.geometry;});return out;
  }catch(e){error=e;await new Promise(r=>setTimeout(r,500));}
  throw error;
}
const [arredo,alberi,dehors,kit,casa,leaves]=await Promise.all([pieces("arredo/arredo.glb"),pieces("alberi/alberi.glb"),pieces("dehors/dehors.glb"),pieces("facciate/kit.glb"),pieces("casa/casa.glb"),
  new TextureLoader().loadAsync("assets/textures/ultra/foglie.webp").catch(()=>null)]);
if(leaves){leaves.colorSpace=SRGBColorSpace;leaves.flipY=false;leaves.anisotropy=4;}
export const ARREDO=arredo,ALBERI=alberi,DEHORS=dehors,KIT=kit,CASA=casa,FOGLIE=leaves;
// Altezza del tronco: serve all'erba e alle foglie che cadono (js/cittaUltra.js).
for(const [k,h] of Object.entries({platano:13,platano2:14.5,tiglio:11,giovane:9,cipresso:5}))alberi[k+"_tronco_b"].userData.trunk=h;
// Dalla versione a volumi (Bassa e telefono) a quella con le foglie.
export const RICCHI=new Map(Object.keys(alberi).filter(k=>k.endsWith("_b")).map(k=>[alberi[k],alberi[k.slice(0,-2)]]));
