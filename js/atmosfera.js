import * as T from "./vendor/three/three.module.js";

// Volume periodico: stessa funzione per il percorso WebGPU e per la CPU.
export function cloudVolume(){
  const tex=new T.Data3DTexture(new Uint8Array(1),1,1,1);
  tex.format=T.RedFormat;tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;
  tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  let started=false,refresh,busy=false,time=0,next=0;
  async function load(){
    if(started)return;
    started=true;
    const n=64**3,data=new Uint8Array(n);
    let device,storage,read;
    try{
      const adapter=await navigator.gpu?.requestAdapter();
      if(!adapter)throw Error("CPU");
      device=await adapter.requestDevice();
      const module=device.createShaderModule({code:`
        @group(0) @binding(0) var<storage,read_write> density:array<f32>;
        @group(0) @binding(1) var<uniform> phase:f32;
        @compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3<u32>){
          let p=vec3<f32>(id)*.09817477;
          density[id.x+64u*(id.y+64u*id.z)]=128.+48.*sin(p.x+sin(p.z*2.+phase))+39.*cos(p.y*2.+p.z-phase*.71)
            +32.*sin(p.z*3.+p.y+p.x*2.)+18.*cos(p.x*7.+p.y*5.+sin(p.z*8.))+10.*sin(p.x*15.+p.y*14.+p.z*11.);
        }`});
      const pipe=await device.createComputePipelineAsync({layout:"auto",compute:{module,entryPoint:"main"}});
      storage=device.createBuffer({size:n*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});
      read=device.createBuffer({size:n*4,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
      const uniform=device.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
      const group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[
        {binding:0,resource:{buffer:storage}},{binding:1,resource:{buffer:uniform}}]});
      async function compute(){
      device.queue.writeBuffer(uniform,0,new Float32Array([time*.065]));
      const enc=device.createCommandEncoder(),pass=enc.beginComputePass();
      pass.setPipeline(pipe);
      pass.setBindGroup(0,group);
      pass.dispatchWorkgroups(16,16,16);pass.end();enc.copyBufferToBuffer(storage,0,read,0,n*4);
      device.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
      const a=new Float32Array(read.getMappedRange());
      for(let i=0;i<n;i++)data[i]=Math.max(0,Math.min(255,a[i]));
      read.unmap();
      }
      await compute();tex.name="WebGPU";refresh=compute;
      device.lost.then(()=>{refresh=null;tex.name="CPU";});
    }catch{
      const {sin,cos}=Math;
      for(let i=0;i<n;i++){
        const x=(i%64)*.09817477,y=((i>>6)%64)*.09817477,z=(i>>12)*.09817477;
        data[i]=Math.max(0,Math.min(255,128+48*sin(x+sin(z*2))+39*cos(y*2+z)+32*sin(z*3+y+x*2)+18*cos(x*7+y*5+sin(z*8))+10*sin(x*15+y*14+z*11)));
      }
      tex.name="CPU";
    }finally{if(!refresh){storage?.destroy();read?.destroy();device?.destroy();}}
    tex.dispose();tex.image={data,width:64,height:64,depth:64};tex.needsUpdate=true;
  }
  return {tex,load,step(dt){
    time+=dt;
    if(!refresh||busy||time<next||dt===0)return;
    next=time+.36;busy=true;
    refresh().then(()=>{tex.needsUpdate=true;}).catch(()=>{refresh=null;tex.name="CPU";})
      .finally(()=>{busy=false;});
  }};
}

// Le due luci solari sono coassiali. La seconda copre l'area vicina;
// le intensità si sommano a uno nella zona di transizione.
export function cascades(scene,sun){
  const near=new T.DirectionalLight();
  near.castShadow=true;near.visible=false;
  near.shadow.mapSize.set(2048,2048);
  Object.assign(near.shadow.camera,{left:-102,right:102,top:102,bottom:-102,near:1,far:1600});
  near.shadow.camera.updateProjectionMatrix();
  Object.assign(near.shadow,{normalBias:.11,bias:-.00005,radius:1.75});
  scene.add(near,near.target);
  let tick=0;
  const last=new T.Vector3(Infinity,Infinity,Infinity);
  const key="directionalLightShadow = directionalLightShadows[ i ];";
  T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace(key,`${key}
    #if NUM_DIR_LIGHT_SHADOWS == 2
      #if UNROLLED_LOOP_INDEX == 1
        directLight.color *= 1.-smoothstep(.37,.48,max(abs(vDirectionalShadowCoord[1].x-.5),abs(vDirectionalShadowCoord[1].y-.5)));
      #else
        directLight.color *= smoothstep(.37,.48,max(abs(vDirectionalShadowCoord[1].x-.5),abs(vDirectionalShadowCoord[1].y-.5)));
      #endif
      // La mappa che qui non conta, e i lati in controluce, non vanno né letti né illuminati.
      directLight.visible=directLight.color.r+directLight.color.g+directLight.color.b>0.&&dot(geometryNormal,directLight.direction)>0.;
    #endif`).replaceAll("RE_Direct( directLight,","if( directLight.visible ) RE_Direct( directLight,");
  let lastNear=-Infinity;
  const nearPosition=new T.Vector3();
  return (enabled,reflecting,night=false)=>{
    // La mappa lontana copre un'area molto più ampia. Dopo un salto
    // di camera o una variazione della luce va rigenerata subito.
    sun.shadow.autoUpdate=!enabled;
    if(enabled&&(!near.visible||!sun.shadow.map||(++tick>=(night?5:3)&&!reflecting)||last.distanceToSquared(sun.position)>100)){
      tick=0;
      sun.shadow.needsUpdate=true;
      last.copy(sun.position);
    }
    if(!enabled&&near.visible){near.shadow.dispose();near.shadow.map=null;}
    near.visible=enabled;
    if(enabled){
      near.color.copy(sun.color);near.intensity=sun.intensity;
      near.position.copy(sun.position);near.target.position.copy(sun.target.position);
      // Con poca luce distribuisci i tre aggiornamenti su fotogrammi diversi.
      // Ripristina subito l'ombra quando il centro o la direzione si spostano.
      near.shadow.autoUpdate=!night;
      if(night){
        const now=performance.now(),elapsed=now-lastNear;
        if(!near.shadow.map||nearPosition.distanceToSquared(sun.position)>2.25||
           elapsed>43||(elapsed>=26&&!reflecting&&!sun.shadow.needsUpdate)){
          near.shadow.needsUpdate=true;
          nearPosition.copy(sun.position);lastNear=now;
        }
      }
    }
    return enabled&&(sun.shadow.needsUpdate||near.shadow.needsUpdate);
  };
}

// Irraggiamento diffuso delle facciate: una griglia locale di 640 unità,
// aggiornata solo quando si cambia quartiere. Alfa = occlusione del cielo.
export function probes(map){
  const N=128,grid=new Float32Array(N*N*4),bytes=new Uint8Array(grid.length);
  const tex=new T.DataTexture(bytes,N,N,T.RGBAFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;
  const origin=new T.Vector2(Infinity,Infinity);
  function bake(x,z){
    origin.set(Math.round(x/5)*5-320,Math.round(z/5)*5-320);
    grid.fill(0);
    for(const b of map.buildings){
      if(Math.abs(b.cx-x)>550||Math.abs(b.cy-z)>550)continue;
      const tone=Math.abs(b.seed|0)%3,height=window.BUILDING_HEIGHTS?.[b.i]||12;
      const f=b.flat;
      for(let j=0,k=f.length-2;j<f.length;k=j,j+=2){
        const dx=f[j]-f[k],dz=f[j+1]-f[k+1],len=Math.hypot(dx,dz);
        const count=Math.ceil(len/9);
        for(let l=0;l<count;l++){
          const a=(l+.5)/count;
          const u=(f[k]+a*dx-origin.x)/5,v=(f[k+1]+a*dz-origin.y)/5;
          if(u< -8||u>N+8||v< -8||v>N+8)continue;
          for(let i=Math.max(0,Math.floor(v)-7);i<Math.min(N,v+7);i++){
            for(let h=Math.max(0,Math.floor(u)-7);h<Math.min(N,u+7);h++){
              const r2=(i-v)**2+(h-u)**2;
              if(r2>49)continue;
              const w=(1-r2/49)**2*len/count*Math.min(20,height)*.00096;
              const p=(i*N+h)*4;
              grid[p]+=w*(tone===0 ? .73 : 1);grid[p+1]+=w*(tone===1 ? .59 : .84);
              grid[p+2]+=w*(tone===0?1:.54);grid[p+3]+=w;
            }
          }
        }
      }
    }
    for(let i=0;i<bytes.length;i++)bytes[i]=Math.round(255*Math.min(1,grid[i]));
    tex.needsUpdate=true;
  }
  return {tex,origin,sample(x,z){
    if(Math.hypot(origin.x+320-x,origin.y+320-z)>125)bake(x,z);
    return bytes[4*(Math.floor((z-origin.y)/5)*128+Math.floor((x-origin.x)/5))+3]/255;
  }};
}

export function solar(hour,sky,lightDir,sun,hemi,scene,rain){
  const a=(hour-6)*Math.PI/12,h=Math.sin(a);
  const day=T.MathUtils.smoothstep(h,-.19,.25),gold=1-T.MathUtils.smoothstep(Math.abs(h),.01,.36);
  const blend=(v,n,d,g)=>v.set(n).lerp(new T.Color(d),day).lerp(new T.Color(g),gold*.82);
  lightDir.set(Math.cos(a),Math.max(.115,Math.abs(h)*.84),.32*h).normalize();
  sky.sunDir.value.copy(lightDir);sky.uNight.value=1-day;sky.sunI.value=day*(1-rain*.8);
  blend(sky.top.value,0x070e23,0x396db1,0x594579);
  blend(sky.mid.value,0x1d2f55,0x9fc1de,0xd97569);
  blend(sky.bottom.value,0x553751,0xf5ebda,0xffaf63);
  blend(scene.fog.color,0x243251,0xd4e1f4,0xe89c7c);
  scene.fog.color.lerp(new T.Color(0x78838e),rain*.46);
  blend(sun.color,0xb6ceff,0xfff1d6,0xff974b);
  sky.sunColor.value.copy(sun.color);
  sun.intensity=(.45+day*2.55)*(1-.66*rain);
  hemi.intensity=.57+day*.65;
}
