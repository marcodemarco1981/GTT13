// Percorso opzionale: la scena e la simulazione restano quelle di WebGL.
let renderer, pending, failed=false, skyMaterial;
const gpuIndices=new WeakMap();
export function outdoorFailed(){return failed;}
function stop(error){
  if(failed)return;
  failed=true;
  console.warn("Esterni WebGPU: ritorno a WebGL",error);
  const old=renderer;renderer=null;
  if(old){old.domElement.remove();old.dispose();}
}

async function start(canvas,sky){
  const m=await import("./vendor/three/three.webgpu.min.js");
  const r=new m.WebGPURenderer({antialias:true});
  await r.init();
  if(!r.backend.isWebGPUBackend){r.dispose();throw Error("WebGPU non disponibile");}
  r.onDeviceLost=stop;
  r.backend.device.addEventListener("uncapturederror",event=>stop(event.error),{once:true});
  r.toneMapping=m.ACESFilmicToneMapping;
  const {positionLocal,modelWorldMatrix,modelWorldMatrixInverse,vec4,vec2,
    max,length,clamp,smoothstep,mix,uniform,positionWorld,cameraPosition}=m.TSL;
  // Come Terrain.heightAt: posizione dopo skinning e istanze, quota in spazio mondo.
  const k=window.Terrain.HILLS[0];
  const delta=modelWorldMatrix.mul(vec4(positionLocal,1)).xz.sub(vec2(k.x,k.y));
  const ri=length(delta.div(vec2(k.ai,k.bi)));
  const ro=length(delta.div(vec2(k.ao,delta.y.greaterThan(0).select(k.boS,k.boN))));
  const t=clamp(ro.oneMinus().div(max(ri.sub(ro),.00001)),0,1);
  const height=mix(t,smoothstep(0,1,t),.35).mul(k.h);
  const lifted=positionLocal.add(modelWorldMatrixInverse.mul(vec4(0,height,0,0)).xyz);
  const convert=r.library.fromMaterial.bind(r.library);
  const {positionGeometry,materialColor,abs,vec3,step,pow}=m.TSL;
  const tint=uniform(new m.Color());
  r.userDataTaxiTint=tint;
  r.library.fromMaterial=material=>{
    const node=convert(material);
    if(node&&!material.isSpriteMaterial&&!material.isPointsMaterial&&!material.isLineBasicMaterial&&!material.isNodeMaterial)
      node.positionNode=lifted;
    const span=material.userData.pavementSpan;
    if(node&&material.userData.shopAtlas){
      const uv=m.TSL.uv(),row=m.TSL.attribute("shopRow","float");
      const tile=vec2(uv.x,row.add(.02).add(uv.y.oneMinus().mul(.96)).div(16).oneMinus());
      const setup=node.setup;
      node.setup=function(builder){
        builder.context.getUV=()=>tile;
        return setup.call(this,builder);
      };
    }
    if(node&&material.userData.facade){
      // Muri dei palazzi: stessa proiezione in coordinate di mappa del materiale WebGL, e colore della foto neutralizzato.
      const c=material.userData.facade.mean.value,n=m.TSL.normalWorldGeometry||m.TSL.normalWorld,side=m.TSL.normalize(vec2(n.z.negate(),n.x));
      if(material.map)node.colorNode=m.TSL.vec4(materialColor.rgb.div(vec3(c.r,c.g,c.b)),1);
      if(!material.userData.facade.roof){
        const uv=vec2(m.TSL.dot(positionWorld.xz,side),positionWorld.y),setup=node.setup;
        node.setup=function(builder){builder.context.getUV=()=>uv;return setup.call(this,builder);};
      }
    }
    if(node&&span&&material.defines?.UDINE_SURFACE){
      // Stessa scala per colore, rilievo, rugosità e vernice, anche sui box istanziati.
      const uv=positionWorld.xz.div(span);
      const setup=node.setup;
      node.setup=function(builder){
        builder.context.getUV=()=>uv;
        return setup.call(this,builder);
      };
    }
    if(node&&material.userData.doors){
      // I vetri e le lenti della berlina sono maschere del materiale WebGL.
      const p=positionGeometry,base=materialColor.rgb;
      const hi=max(base.r,max(base.g,base.b)),lo=m.TSL.min(base.r,m.TSL.min(base.g,base.b));
      const paint=smoothstep(.1,.24,hi).mul(smoothstep(.25,.45,hi.sub(lo).div(max(hi,.001))).oneMinus());
      const rear=smoothstep(3.35,4.2,p.z.negate()).mul(smoothstep(2.55,3.15,abs(p.x)).oneMinus())
        .mul(smoothstep(4.94,5.13,p.y)).mul(smoothstep(6.26,6.48,p.y).oneMinus());
      const glass=max(rear,smoothstep(4.65,5.12,p.y).mul(smoothstep(.06,.37,hi).oneMinus()));
      const body=mix(mix(base,tint.mul(hi),paint),vec3(.012,.029,.046),glass.mul(.92));
      const x=abs(p.x).sub(2.92),y=p.y.sub(4.09).sub(x.mul(.16));
      const lens=step(8.4,p.z.negate()).mul(smoothstep(.94,1.04,
        pow(abs(x.div(1.01)),4).add(pow(abs(y.div(.395)),4))).oneMinus());
      node.colorNode=mix(body,vec3(.29,.004,.007),lens);
      const led=smoothstep(.055,.093,abs(abs(y).sub(.165))).oneMinus();
      node.emissiveNode=vec3(1,.012,.003).mul(lens).mul(led.mul(.34).add(.045));
    }
    return node;
  };
  const altitude=positionWorld.sub(cameraPosition).normalize().y;
  const {bottom,mid,top}=sky.material.uniforms;
  skyMaterial=new m.MeshBasicNodeMaterial({side:m.BackSide,depthWrite:false,fog:false});
  skyMaterial.colorNode=mix(mix(uniform(bottom.value),uniform(mid.value),smoothstep(-.1,.15,altitude)),
    uniform(top.value),smoothstep(.15,.85,altitude));
  const el=r.domElement;
  el.id="citta-webgpu";el.hidden=true;
  el.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none";
  canvas.after(el);renderer=r;
}

export function drawOutdoor(active,scene,camera,canvas,sky,taxi){
  if(!active||failed){
    if(renderer)renderer.domElement.hidden=true;
    return false;
  }
  pending??=start(canvas,sky).catch(stop);
  if(!renderer)return false;
  const env=scene.environment,original=sky.material,hidden=[];
  const padded=new Map();
  const indices=new Map();
  try{
    if(taxi.userData.tint)renderer.userDataTaxiTint.value.copy(taxi.userData.tint);
    const el=renderer.domElement;
    if(el.width!==canvas.width||el.height!==canvas.height)renderer.setSize(canvas.width,canvas.height,false);
    // Il PMREM è un render target del contesto WebGL.
    scene.environment=null;
    sky.material=skyMaterial;
    scene.traverseVisible(o=>{
      if(o.material?.isShaderMaterial){hidden.push(o);o.visible=false;}
      // WebGL arrotonda la texture delle ossa; WebGPU alloca 16 float per osso.
      const s=o.skeleton;
      // Il backend può promuovere gli indici a 32 bit. Conserva il formato
      // originale per gli attributi float degli shader WebGL.
      const g=o.geometry,idx=g?.attributes.skinIndex;
      if(idx&&!indices.has(g)){
        indices.set(g,idx);
        if(!gpuIndices.has(idx))gpuIndices.set(idx,idx.clone());
        g.attributes.skinIndex=gpuIndices.get(idx);
      }
      if(s&&s.boneMatrices.length>s.bones.length*16){
        padded.set(s,s.boneMatrices);
        s.boneMatrices=s.boneMatrices.subarray(0,s.bones.length*16);
      }
    });
    renderer.render(scene,camera);
    el.hidden=false;
    return true;
  }catch(e){stop(e);return false;}
  finally{
    for(const o of hidden)o.visible=true;
    for(const [s,array] of padded)s.boneMatrices=array;
    for(const [g,idx] of indices)g.attributes.skinIndex=idx;
    sky.material=original;scene.environment=env;
  }
}
