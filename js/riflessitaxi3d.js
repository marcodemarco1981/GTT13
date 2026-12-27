// Riflessi veri sul taxi (solo Extreme): una faccia per volta della scena attorno all'auto, poi filtrata per la rugosità.
import * as T from "./vendor/three/three.module.js";

export function createCarProbe({renderer,scene,pmrem}){
  let cube=null,rig=null,ready=null,face=0,tick=0,on=false;
  const seen=new Map(),lastAt=new T.Vector3(Infinity,0,0);
  function build(){
    // 256 come l'ambiente generale: stessa misura, quindi nessuno shader da ricompilare.
    cube=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType});
    rig=new T.CubeCamera(.5,240,cube);rig.coordinateSystem=renderer.coordinateSystem;rig.updateCoordinateSystem();
    for(const c of rig.children)c.layers.set(0);
  }
  function dress(taxi,strength){
    taxi.traverse(o=>{
      for(const m of [].concat(o.material||[])){
        if(!m.isMeshStandardMaterial||m.roughness>.62||m.envMap===ready.texture)continue;
        if(!seen.has(m)){seen.set(m,[m.envMap,m.envMapIntensity]);m.needsUpdate=true;}
        m.envMap=ready.texture;
      }
    });
    for(const m of seen.keys())m.envMapIntensity=strength;
  }
  function off(){
    if(!on)return;on=false;
    for(const [m,[map,k]] of seen){m.envMap=map;m.envMapIntensity=k;m.needsUpdate=true;}
    seen.clear();face=0;lastAt.x=Infinity;
  }
  return {
    get active(){return on;},
    frame(enabled,taxi,lift,strength,hidden){
      if(!enabled){off();return;}
      if(!cube)build();
      const jump=lastAt.distanceToSquared(taxi.position)>2500,count=ready&&!jump?1:6;
      tick++;
      // Da fermi basta rinfrescare di rado: passano solo auto e persone.
      if(count===1&&(tick%3||face===0&&lastAt.distanceToSquared(taxi.position)<4&&tick%90))return;
      if(face===0||jump){face=0;rig.position.set(taxi.position.x,taxi.position.y+lift+4.6,taxi.position.z);rig.updateMatrixWorld(true);lastAt.copy(taxi.position);}
      const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate,show=taxi.visible,was=hidden.map(m=>m.visible);
      taxi.visible=false;for(const m of hidden)m.visible=false;
      renderer.shadowMap.autoUpdate=false;
      try{
        for(let i=0;i<count;i++){renderer.setRenderTarget(cube,face);renderer.clear();renderer.render(scene,rig.children[face]);face=(face+1)%6;}
        if(face===0)ready=pmrem.fromCubemap(cube.texture,ready);
      }finally{
        renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=shadows;taxi.visible=show;hidden.forEach((m,i)=>{m.visible=was[i];});
      }
      if(ready){on=true;dress(taxi,strength);}
    }
  };
}
