// Lanciarazzi della guida libera: arma in spalla, mira, missili ed esplosioni in città.
// I calcoli usano la quota "piana" (senza il colle): i materiali di Three la alzano nello shader,
// mentre sprite e ShaderMaterial la aggiungono qui con Terrain.heightAt.
import {granate,THROWN} from "./granate3d.js?v=3";
import {GLTFLoader} from "./vendor/three/addons/loaders/GLTFLoader.js";
export {THROWN};
export const ROCKETS=6;
const RELOAD=1,MAX_FLYING=3,RANGE=900;

export function razzi({THREE:T,scene,dom,G,game,bars,fx,parkedCars,blastParked,windowsNear,occluders,taxi,extraTargets,onBlast,onFire,available,items,heatParked,flammable,char,crush}){
  const mobile=!!window.TAXI_TOUCH,foot=bars.foot,fig=bars.playerFig;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const ground=(x,z)=>window.Terrain?window.Terrain.heightAt(x,z):0;
  const free=()=>G.run?.free;
  const ready=()=>available()&&G.onFoot&&!G.modal&&!G.packOpen&&!bars.errands.dialogOpen()&&!!free()&&!free().down&&free().equipped>=5;
  // 5 lanciarazzi, 6 bombe a mano, 7 molotov.
  const AMMO={5:"rockets",6:"grenades",7:"molotov"},EMPTY={5:"Razzi finiti",6:"Bombe finite",7:"Molotov finite"};
  let swing=0;
  const V=()=>new T.Vector3(),tmp=V(),tmp2=V();
  let aiming=false,holding=false,pitch=0,aimT=0,reload=0,shake=0,kick=0,step=0,time=0,armReach=Infinity,rayAt=0;

  // ---------------- modelli ----------------
  const mats={
    olive:new T.MeshStandardMaterial({color:0x4d5a38,roughness:.62,metalness:.25}),
    dark:new T.MeshStandardMaterial({color:0x23262a,roughness:.5,metalness:.45,side:T.DoubleSide}),
    wood:new T.MeshStandardMaterial({color:0x5f4326,roughness:.85}),
    steel:new T.MeshStandardMaterial({color:0x8a9094,roughness:.35,metalness:.75}),
    mark:new T.MeshStandardMaterial({color:0xe9a13a,roughness:.6}),
    glass:new T.MeshStandardMaterial({color:0x6fb7ff,roughness:.1,metalness:.2,emissive:0x1b4d80,emissiveIntensity:.5})
  };
  const box=new T.BoxGeometry();
  // Solidi di rivoluzione lungo +x: profilo [x, raggio].
  function lathe(parent,mat,profile){
    const g=new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),mobile?12:20);
    g.rotateZ(-Math.PI/2);
    const m=new T.Mesh(g,mat);parent.add(m);return m;
  }
  function block(parent,mat,x,y,z,w,h,d,tilt=0){
    const m=new T.Mesh(box,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=tilt;parent.add(m);return m;
  }
  function warhead(parent){
    lathe(parent,mats.olive,[[0,0],[0,.16],[.35,.19],[.7,.4],[1.15,.43],[1.8,.24],[2.2,.09],[2.3,0]]);
    lathe(parent,mats.mark,[[.98,.44],[1.1,.445]]);
    lathe(parent,mats.steel,[[2.18,.1],[2.42,.05],[2.44,0]]);
  }
  const weapon=new T.Group(),loaded=new T.Group();
  weapon.name="Lanciarazzi in spalla";weapon.visible=false;scene.add(weapon);
  lathe(weapon,mats.olive,[[-1.7,.24],[-1.7,.29],[2.5,.29],[2.5,.24]]);
  lathe(weapon,mats.dark,[[-2.9,.52],[-2.86,.56],[-2.2,.33],[-1.7,.3]]);
  lathe(weapon,mats.dark,[[-2.9,.5],[-2.2,.24],[-2.2,0]]);
  lathe(weapon,mats.wood,[[-.95,.3],[-.9,.37],[.45,.37],[.5,.3]]);
  for(const x of [-1.68,.72,2.36])lathe(weapon,mats.dark,[[x,.3],[x,.35],[x+.13,.35],[x+.13,.3]]);
  lathe(weapon,mats.mark,[[2.1,.297],[2.22,.297]]);
  block(weapon,mats.dark,.95,-.62,0,.26,.75,.22,.22);           // impugnatura
  block(weapon,mats.dark,1.28,-.42,0,.5,.07,.12);               // ponticello
  block(weapon,mats.steel,1.2,-.5,0,.06,.2,.07,-.2);            // grilletto
  block(weapon,mats.wood,2,-.55,0,.24,.62,.24,-.08);            // impugnatura anteriore
  block(weapon,mats.dark,1.05,.42,-.12,.7,.12,.14);             // ottica
  const scope=lathe(weapon,mats.dark,[[.65,0],[.65,.14],[1.5,.14],[1.5,0]]);scope.position.set(0,.6,-.12);
  const lens=lathe(weapon,mats.glass,[[1.5,.11],[1.52,.1],[1.52,0]]);lens.position.copy(scope.position);
  block(weapon,mats.dark,2.42,.44,0,.06,.3,.06);                // mirino anteriore
  warhead(loaded);loaded.position.x=2.45;weapon.add(loaded);
  weapon.traverse(o=>{if(o.isMesh)o.castShadow=!mobile;});
  // Il modello vero («Bazooka Rocket Launcher» di Kamal Kashyap, CC BY 4.0) prende il posto del tubo appena è caricato.
  new GLTFLoader().load("assets/models/lanciarazzi.glb",g=>{
    const tubo=g.scene.getObjectByName("SM_Lanciarazzi"),testata=g.scene.getObjectByName("SM_Testata");
    if(!tubo||!testata)return;
    for(const o of [...weapon.children])if(o!==loaded)weapon.remove(o);
    loaded.clear();loaded.position.x=0;
    for(const [o,in_] of [[tubo,weapon],[testata,loaded]]){o.scale.multiplyScalar(6);o.traverse(m=>{if(!m.isMesh)return;m.castShadow=!mobile;const n=m.material.name;m.material=/wood/.test(n)?mats.wood:/rocket/.test(n)?mats.olive:mats.dark;});in_.add(o);}
  });

  function radial(stops,size=128){
    const c=document.createElement("canvas");c.width=c.height=size;
    const g=c.getContext("2d"),r=g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
    for(const [at,color] of stops)r.addColorStop(at,color);
    g.fillStyle=r;g.fillRect(0,0,size,size);return c;
  }
  const glowMap=new T.CanvasTexture(radial([[0,"rgba(255,246,214,1)"],[.25,"rgba(255,176,70,.75)"],[1,"rgba(255,90,20,0)"]]));
  glowMap.colorSpace=T.SRGBColorSpace;
  const glowMat=()=>new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  const flameMat=new T.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  function missile(){
    const g=new T.Group();g.name="Missile";
    const head=new T.Group();warhead(head);head.position.x=.1;g.add(head);
    lathe(g,mats.steel,[[-1.7,0],[-1.7,.2],[-1.5,.15],[.15,.15],[.15,0]]);
    for(let i=0;i<4;i++){
      const pivot=new T.Group();pivot.rotation.x=i*Math.PI/2;g.add(pivot);
      block(pivot,mats.dark,-1.35,.4,0,.62,.55,.05,-.25);
    }
    const flame=lathe(g,flameMat,[[-4.2,0],[-3,.16],[-2.1,.27],[-1.7,.12]]);
    flame.name="Fiamma";g.scale.setScalar(1.25);
    g.visible=false;scene.add(g);
    const glow=new T.Sprite(glowMat());glow.visible=false;scene.add(glow);
    return {g,flame,glow,on:false,pos:new T.Vector3(),dir:new T.Vector3(),normal:null,left:0,speed:0,age:0,puff:0};
  }
  const missiles=Array.from({length:MAX_FLYING},missile);
  const X=new T.Vector3(1,0,0);
  // Usato anche dal volo sceneggiato della missione.
  function pose(m,x,y,z,dir,dt){
    m.g.visible=m.glow.visible=true;
    m.g.position.set(x,y,z);m.g.quaternion.setFromUnitVectors(X,dir);
    m.flame.scale.set(.85+.4*Math.random(),.8+.4*Math.random(),.8+.4*Math.random());
    m.glow.position.set(x-dir.x*2.6,y-dir.y*2.6+ground(x,z),z-dir.z*2.6);
    m.glow.scale.setScalar(4.4+Math.random()*1.4);
    m.puff-=dt;
    if(m.puff<=0){
      m.puff=mobile?.055:.032;
      fx.emitSmoke(x-dir.x*3.5,y-dir.y*3.5,z-dir.z*3.5,{size:1.1,grow:3.4,life:.75,up:1.5,spread:1.5,color:"#d5d2cc",opacity:.5});
    }
  }
  const hideMissile=m=>{m.on=false;m.g.visible=m.glow.visible=false;};
  const actor=missile();

  // ---------------- esplosioni ----------------
  const plane=new T.PlaneGeometry(1,1),SETS=mobile?2:4,PUFFS=mobile?2:5;
  const fireBase=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time:{value:0},seed:{value:0},alpha:{value:1},cool:{value:0},flame:{value:0}},
    vertexShader:`varying vec2 v;
      void main(){v=uv;vec4 p=modelViewMatrix[3];
        vec2 size=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
        p.xy+=position.xy*size;gl_Position=projectionMatrix*p;
        // Profondità avanzata di mezzo raggio: il muro colpito non taglia la palla di fuoco.
        vec4 near=projectionMatrix*vec4(p.xyz*max(.15,1.-.55*size.y/length(p.xyz)),1.);
        gl_Position.z=near.z/near.w*gl_Position.w;}`,
    fragmentShader:`varying vec2 v;uniform float time,seed,alpha,cool,flame;
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        vec2 uv=v*2.-1.;
        vec2 q=uv*2.6+vec2(seed,seed*.7-time*mix(1.2,4.2,flame));
        float n=noise(q)*.52+noise(q*2.3)*.3+noise(q*5.1)*.18;
        float ball=length(uv),tongue=length(vec2(uv.x*(1.25+v.y),v.y*1.2));
        float a=1.-mix(ball,tongue,flame)+(n-.55)*1.2;
        float fade=smoothstep(.02,.34,a)*(1.-smoothstep(.76,1.,max(abs(uv.x),abs(uv.y))));
        float heat=clamp(a+.5-cool*1.3,0.,1.);
        vec3 col=mix(vec3(.045,.036,.034)*(.5+n),vec3(1.9,.22,.012),smoothstep(.1,.42,heat));
        col=mix(col,vec3(3.4,1.75,.4),smoothstep(.45,.92,heat));
        gl_FragColor=vec4(col,alpha*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const quad=order=>{
    const m=new T.Mesh(plane,fireBase.clone());m.uniforms=m.material.uniforms;
    m.uniforms.seed.value=Math.random()*20;m.renderOrder=order;m.visible=false;m.frustumCulled=false;scene.add(m);return m;
  };
  const ringMap=new T.CanvasTexture(radial([[0,"rgba(255,255,255,0)"],[.7,"rgba(255,226,180,0)"],[.9,"rgba(255,236,206,.8)"],[1,"rgba(255,255,255,0)"]]));
  const blasts=Array.from({length:SETS},()=>{
    const ring=new T.Mesh(plane,new T.MeshBasicMaterial({map:ringMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.visible=false;ring.renderOrder=3;scene.add(ring);
    const flash=new T.Sprite(glowMat());flash.visible=false;flash.renderOrder=6;scene.add(flash);
    const flame=quad(4);flame.uniforms.flame.value=1;
    return {age:Infinity,x:0,y:0,z:0,ring,flash,flame,puffs:Array.from({length:PUFFS},()=>({m:quad(5),dx:0,dy:0,dz:0,k:1}))};
  });
  // ---------------- Ultra ed Extreme: scoppio volumetrico, luce e braci ----------------
  const enhanced=()=>window.taxi3d?.quality==="ultra"||window.taxi3d?.quality==="extreme";
  const dark=()=>{const h=window.taxi3d?.hour;return h==null?!!G.nightTint:h<6||h>=18;};
  const STEPS=mobile?10:26,EMBERS=mobile?60:220;
  let volumes=null,embers=null,volumeAt=0,emberAt=0;
  function noiseVolume(){
    const N=32,data=new Uint8Array(N**3),fade=t=>t*t*(3-2*t);
    const octaves=[[4,.55],[8,.3],[16,.15]].map(([n,w])=>({n,w,v:Float32Array.from({length:n**3},Math.random)}));
    const mix=(a,b,t)=>a+(b-a)*t;
    let i=0;
    for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      let sum=0;
      for(const {n,w,v} of octaves){
        const at=c=>{const f=c*n/N,i0=Math.floor(f);return [i0,(i0+1)%n,fade(f-i0)];};
        const [x0,x1,fx0]=at(x),[y0,y1,fy]=at(y),[z0,z1,fz]=at(z),g=(a,b,c)=>v[a+n*(b+n*c)];
        sum+=w*mix(mix(mix(g(x0,y0,z0),g(x1,y0,z0),fx0),mix(g(x0,y1,z0),g(x1,y1,z0),fx0),fy),
          mix(mix(g(x0,y0,z1),g(x1,y0,z1),fx0),mix(g(x0,y1,z1),g(x1,y1,z1),fx0),fy),fz);
      }
      data[i++]=Math.max(0,Math.min(255,(sum-.5)*1.7*255+127));
    }
    const t=new T.Data3DTexture(data,N,N,N);
    t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;
    t.unpackAlignment=1;t.needsUpdate=true;return t;
  }
  function prepareEnhanced(){
    const base=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{noiseMap:{value:null},radius:{value:1},time:{value:0},cool:{value:0},erode:{value:0},steps:{value:STEPS},day:{value:1},off:{value:V()}},
      vertexShader:`uniform float radius;varying vec3 ray,mid;
        void main(){
          mid=modelViewMatrix[3].xyz;vec3 p=mid+vec3(position.xy*2.6*radius,0.);ray=p;
          gl_Position=projectionMatrix*vec4(p,1.);
          vec4 near=projectionMatrix*vec4(p*max(.12,1.-radius/length(mid)),1.);
          gl_Position.z=near.z/near.w*gl_Position.w;}`,
      fragmentShader:`precision highp sampler3D;
        uniform sampler3D noiseMap;uniform float radius,time,cool,erode,steps,day;uniform vec3 off;varying vec3 ray,mid;
        void main(){
          vec3 d=normalize(ray);float b=dot(d,mid),h=b*b-dot(mid,mid)+radius*radius;
          if(h<=0.)discard;
          h=sqrt(h);float t0=max(b-h,.5),t1=b+h;if(t1<=t0)discard;
          float st=(t1-t0)/steps,t=t0+st*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
          mat3 world=transpose(mat3(viewMatrix));vec4 acc=vec4(0.);
          for(int i=0;i<${STEPS};i++){
            if(float(i)>=steps||acc.a>.97)break;
            vec3 p=world*(d*t-mid)/radius;float r=length(p);
            float n=texture(noiseMap,p*.3+off-vec3(0.,time*.05,0.)).r*.66+texture(noiseMap,p*.82+off.zxy-vec3(0.,time*.16,0.)).r*.34;
            float body=.8-r+(n-.5)*1.25-erode;
            float dens=smoothstep(.0,.26,body)*(1.-smoothstep(.86,1.,r));
            if(dens>.002){
              float heat=clamp(body*.75+(n-.5)*2.1+.34-cool,0.,1.);
              vec3 col=mix(vec3(.035,.031,.03),vec3(.27,.25,.235),clamp(.4+.45*p.y+(n-.5)*1.3,0.,1.))*day;
              col=mix(col,vec3(1.25,.13,.006),smoothstep(.06,.34,heat));col=mix(col,vec3(2.3,.72,.05),smoothstep(.34,.66,heat));col=mix(col,vec3(3.,2.,.65),smoothstep(.7,1.,heat));col*=mix(1.,.45+.55*day,smoothstep(.1,.4,heat));
              float a=1.-exp(-dens*st/radius*26.);
              acc+=vec4(col,1.)*a*(1.-acc.a);
            }
            t+=st;
          }
          if(acc.a<.004)discard;
          gl_FragColor=vec4(acc.rgb/acc.a,min(1.,acc.a*1.03));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const noiseMap=noiseVolume();
    volumes=Array.from({length:mobile?1:3},()=>{
      const m=new T.Mesh(plane,base.clone());m.material.uniforms.noiseMap.value=noiseMap;
      m.name="Scoppio volumetrico";m.frustumCulled=false;m.renderOrder=5;m.visible=false;scene.add(m);
      return {m,u:m.material.uniforms,age:Infinity,x:0,y:0,z:0,warm:2};
    });
    const position=new T.BufferAttribute(new Float32Array(EMBERS*3).fill(-1e4),3),color=new T.BufferAttribute(new Float32Array(EMBERS*3),3);
    const geometry=new T.BufferGeometry();geometry.setAttribute("position",position);geometry.setAttribute("color",color);
    const points=new T.Points(geometry,new T.PointsMaterial({map:glowMap,size:1.15,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
    points.name="Braci";points.frustumCulled=false;points.renderOrder=6;scene.add(points);
    embers={points,position,color,list:Array.from({length:EMBERS},()=>({life:0,max:1,x:0,y:0,z:0,vx:0,vy:0,vz:0}))};
  }
  function bigBlast(x,y,z,nx,nz){
    const v=volumes[volumeAt++%volumes.length];
    Object.assign(v,{age:0,x:x+nx*8,y:y+3,z:z+nz*8});v.u.off.value.set(Math.random(),Math.random(),Math.random());
    for(let i=0;i<(mobile?24:85);i++){
      const e=embers.list[emberAt++%EMBERS],a=Math.random()*6.28,s=12+Math.random()*48;
      Object.assign(e,{x:x+nx*3,y:y+2,z:z+nz*3,vx:Math.cos(a)*s+nx*26,vz:Math.sin(a)*s+nz*26,vy:14+Math.random()*48});
      e.life=e.max=1.4+Math.random()*2.2;
    }
  }
  function updateEnhanced(dt){
    if(!volumes)return;
    for(const v of volumes){
      if(v.warm>0){v.warm--;v.m.visible=v.warm>0;v.u.radius.value=.01;v.m.position.set(foot.x,3,foot.y);if(v.age===Infinity)continue;}
      if(v.age===Infinity)continue;
      v.age+=dt;const a=v.age;
      if(a>6.5){v.age=Infinity;v.m.visible=false;continue;}
      v.m.visible=true;
      v.u.radius.value=6+17*(1-Math.exp(-a*6.5))+a*2.1;
      v.m.position.set(v.x+a*1.6,v.y+a*5.2+ground(v.x,v.z),v.z);
      v.u.time.value=a;v.u.cool.value=Math.max(0,a-.15)*.74;
      v.u.erode.value=T.MathUtils.smoothstep(a,2,6.5)*1.15;
      // Solo lo scoppio più recente usa tutti i campioni.
      v.u.steps.value=a<1.3?STEPS:Math.ceil(STEPS*.55);v.u.day.value=dark()?.3:1;
    }
    let live=false;
    embers.list.forEach((e,i)=>{
      if(e.life<=0)return;
      live=true;e.life-=dt;
      e.vy-=34*dt;const k=Math.exp(-1.1*dt);e.vx*=k;e.vz*=k;
      e.x+=e.vx*dt;e.y=Math.max(.4,e.y+e.vy*dt);e.z+=e.vz*dt;if(e.y<.5)e.vy=Math.abs(e.vy)*.25;
      const q=Math.max(0,e.life/e.max)*(.7+.3*Math.sin(e.life*31+i));
      embers.position.setXYZ(i,e.x,e.life>0?e.y+ground(e.x,e.z):-1e4,e.z);embers.color.setXYZ(i,2.2*q,.95*q*q,.25*q*q*q);
    });
    embers.points.visible=live;
    if(live)embers.position.needsUpdate=embers.color.needsUpdate=true;
  }
  const glare=V();
  function updateLight(){
    const light=scene.userData.blastLight,camera=scene.userData.aimCamera;
    if(!light)return;
    let best=null,power=0;
    if(camera&&enhanced()&&free())for(const b of blasts){
      if(b.age>5)continue;
      const w=9*Math.exp(-b.age*3)+(b.floor?1.5*(1-T.MathUtils.smoothstep(b.age,2.8,5))*(.8+.2*Math.sin(time*23)+.12*Math.sin(time*41)):0);
      if(w>power){power=w;best=b;}
    }
    const pyre=camera&&enhanced()&&free()?throws.light(camera.position.x,camera.position.z):null;
    if(pyre&&pyre.power>power){power=pyre.power;best={x:pyre.x,y:0,z:pyre.z,nx:0,nz:0};}
    if(!best){light.value.w=0;return;}
    camera.updateMatrixWorld();
    glare.set(best.x+best.nx*10,best.y+6+ground(best.x,best.z),best.z+best.nz*10).applyMatrix4(camera.matrixWorldInverse);
    light.value.set(glare.x,glare.y,glare.z,dark()?power*.35:power);
  }
  const show=(b,on)=>{b.ring.visible=b.flash.visible=b.flame.visible=on;for(const p of b.puffs)p.m.visible=on;};
  // Bruciature: poche, riusate a rotazione.
  const scorchMap=(()=>{
    const c=radial([[0,"rgba(12,9,8,.95)"],[.38,"rgba(18,14,12,.8)"],[.7,"rgba(28,22,18,.32)"],[1,"rgba(30,24,20,0)"]],256),g=c.getContext("2d");
    for(let i=0;i<46;i++){
      const a=i*2.4,r=50+Math.random()*70;
      g.strokeStyle=`rgba(14,10,8,${.12+Math.random()*.3})`;g.lineWidth=1+Math.random()*4;
      g.beginPath();g.moveTo(128+Math.cos(a)*24,128+Math.sin(a)*24);g.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r);g.stroke();
    }
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
  })();
  const scorches=Array.from({length:mobile?6:14},()=>{
    const m=new T.Mesh(plane,new T.MeshBasicMaterial({map:scorchMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
    m.name="Bruciatura";m.visible=false;m.renderOrder=1;scene.add(m);return {m,life:0};
  });
  // Intonaco staccato con mattoni a vista e crepe; vetri rotti sulle finestre vicine.
  const canvasMap=(size,draw)=>{const c=document.createElement("canvas");c.width=c.height=size;draw(c.getContext("2d"),size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
  const jagged=(g,cx,cy,r,spread,n)=>{g.beginPath();for(let i=0;i<n;i++){const a=i/n*Math.PI*2,k=r*(1-spread+Math.random()*spread*2);g.lineTo(cx+Math.cos(a)*k,cy+Math.sin(a)*k);}g.closePath();};
  const breachMap=canvasMap(512,(g,s)=>{
    const c=s/2;
    g.strokeStyle="rgba(38,30,25,.75)";
    for(let i=0;i<15;i++){
      let a=i*.42+Math.random()*.3,x=c+Math.cos(a)*105,y=c+Math.sin(a)*105;g.lineWidth=2.6;
      g.beginPath();g.moveTo(x,y);
      for(let k=0;k<7+Math.random()*4;k++){a+=(Math.random()-.5)*.7;x+=Math.cos(a)*15;y+=Math.sin(a)*15;g.lineTo(x,y);}
      g.stroke();
    }
    jagged(g,c,c,150,.17,44);g.fillStyle="#d8c9b2";g.fill();                 // bordo dell'intonaco spezzato
    g.save();jagged(g,c+3,c+4,137,.16,44);g.clip();
    g.fillStyle="#6d6259";g.fillRect(0,0,s,s);
    for(let y=70,row=0;y<s-60;y+=17,row++)for(let x=60+(row%2)*20;x<s-50;x+=40){
      const v=Math.random()*42;g.fillStyle=`rgb(${128+v},${62+v*.55},${44+v*.4})`;g.fillRect(x+1.5,y+1.5,37,14);
      g.fillStyle="rgba(20,10,6,.3)";g.fillRect(x+1.5,y+13,37,2.5);
    }
    const r=g.createRadialGradient(c,c,8,c,c,140);r.addColorStop(0,"rgba(8,6,5,.95)");r.addColorStop(.42,"rgba(16,11,9,.66)");r.addColorStop(1,"rgba(24,17,13,.12)");
    g.fillStyle=r;g.fillRect(0,0,s,s);
    g.restore();
  });
  const shardMap=canvasMap(256,(g,s)=>{
    g.fillStyle="#0b0e12";g.fillRect(0,0,s,s);
    for(let i=0;i<17;i++){                                                    // schegge rimaste nel telaio
      const side=i%4,a=Math.random()*s,w=18+Math.random()*34,h=26+Math.random()*62;
      g.save();g.translate(s/2,s/2);g.rotate(side*Math.PI/2);g.translate(-s/2,-s/2);
      const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"rgba(150,186,205,.95)");q.addColorStop(1,"rgba(214,234,243,.85)");
      g.fillStyle=q;g.beginPath();g.moveTo(a-w/2,0);g.lineTo(a+w/2,0);g.lineTo(a+(Math.random()-.5)*w,h);g.closePath();g.fill();
      g.strokeStyle="rgba(245,252,255,.9)";g.lineWidth=1.5;g.stroke();g.restore();
    }
    g.strokeStyle="#4b4138";g.lineWidth=17;g.strokeRect(0,0,s,s);
  });
  const decals=(map,n,name,extra)=>Array.from({length:n},()=>{
    const m=new T.Mesh(plane,new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,...extra}));
    m.name=name;m.visible=false;m.renderOrder=2;m.receiveShadow=true;scene.add(m);return {m,life:0};
  });
  const breaches=decals(breachMap,mobile?3:8,"Intonaco staccato"),panes=decals(shardMap,mobile?8:26,"Vetro rotto",{roughness:.4});
  let breachAt=0,paneAt=0;
  const facing=new T.Vector3();
  function wreckWall(p,normal){
    const s=breaches[breachAt++%breaches.length];
    s.life=600;G.scars?.(p.x,p.z);s.m.visible=true;s.m.material.opacity=1;
    s.m.position.copy(p).addScaledVector(normal,.36);s.m.lookAt(facing.copy(s.m.position).add(normal));
    s.m.rotateZ((Math.random()-.5)*.3);s.m.scale.setScalar(12+Math.random()*3);
    for(const w of windowsNear(p.x,p.y,p.z,21,mobile?4:9)){
      const out=facing.set(0,0,1).applyQuaternion(w.quaternion);
      const side=Math.sign(out.dot(normal));if(Math.abs(out.dot(normal))<.7)continue;
      const q=panes[paneAt++%panes.length];
      q.life=600;q.m.visible=true;q.m.material.opacity=1;
      q.m.position.copy(w.position).addScaledVector(out,side*(w.scale.z*.5+.09));
      q.m.lookAt(tmp.copy(q.m.position).addScaledVector(out,side));q.m.scale.set(w.scale.x,w.scale.y,1);
      for(let i=0;i<(mobile?2:4);i++)fx.emitSparks(q.m.position.x,q.m.position.y,q.m.position.z,1,normal.x,normal.z,22);
    }
  }
  let blastAt=0,scorchAt=0;
  function scorch(p,normal,size){
    const s=scorches[scorchAt++%scorches.length];
    s.life=600;G.scars?.(p.x,p.z);s.m.visible=true;s.m.material.opacity=1;
    s.m.position.copy(p).addScaledVector(normal,.3);
    s.m.lookAt(tmp.copy(s.m.position).add(normal));
    s.m.rotateZ(Math.random()*6.28);s.m.scale.setScalar(size);
  }
  const smoking=[];
  function explode(p,normal,power=1){
    const BLAST=46*power;
    const s=free(),{x,y,z}=p,b=blasts[blastAt++%SETS],where={x,y:z};
    const rich=enhanced();if(rich&&!volumes)prepareEnhanced();
    Object.assign(b,{age:0,x,y,z,rich,floor:y<9,nx:normal?.x||0,nz:normal?.z||0});
    for(const q of b.puffs){
      const a=Math.random()*6.28,r=Math.random()*5;
      q.dx=Math.cos(a)*r+(normal?normal.x*7:0);q.dz=Math.sin(a)*r+(normal?normal.z*7:0);q.dy=Math.random()*6;q.k=.75+Math.random()*.5;
    }
    if(normal)scorch(p,normal,normal.y>.7?19:21);
    if(normal&&Math.abs(normal.y)<.35)wreckWall(p,normal);
    if(y<9&&!(normal?.y>.7))scorch(tmp2.set(x+(normal?.x||0)*3,.32,z+(normal?.z||0)*3),new T.Vector3(0,1,0),16);
    const me=Math.hypot(foot.x-x,foot.y-z),k=1/(1+me*.011);
    const mix=game.audio.mix;
    if(!mix?.effect(me>140?"blast-far":"blast",.8,where)){
      game.audio.thud(k*1.4);game.audio._noise(.4,.5*k,"bandpass",1000*k,1);game.audio._noise(1.5,.65*k,"lowpass",245,.85,.04);
    }
    mix?.effect("rubble",.3,where,"fx",.2);
    if(normal&&Math.abs(normal.y)<.7)mix?.effect("glass",.28,where,"fx",.07);
    const nx=normal?.x||0,nz=normal?.z||0;
    fx.emitDebris(x,y,z,mobile?14:rich?70:30,"#8a6b55",nx,nz,60);
    fx.emitSparks(x,y,z,mobile?16:40,nx,nz,78);
    for(let i=0;i<(mobile?4:rich?6:9);i++)fx.emitSmoke(x+nx*4,y+2+i%3*2,z+nz*4,{size:7,grow:3.4,up:13,spread:24,life:2.9,opacity:.72,color:i%2?"#2f2b2a":"#575150",wind:true});
    if(rich)bigBlast(x,y,z,nx,nz);
    if(!reduced.matches&&document.getElementById("blast-shake")?.checked!==false)shake=Math.max(shake,Math.min(1.5,1.9*k));
    // --- effetti sulla città ---
    const low=y<26;
    if(low){
      blastParked(x,z,BLAST);
      for(const c of [...G.traffic,...G.rivals]){
        const dx=c.x-x,dz=c.y-z,d=Math.hypot(dx,dz);
        if(d>BLAST*.8)continue;
        const f=1-d/(BLAST*.8),a=Math.atan2(-dz,-dx)-c.angle;
        c.blast=Math.max(c.blast||0,4+8*f);c.stun=Math.max(c.stun||0,4+8*f);
        if(c.lat!==undefined&&!c.localCar)c.lat+=Math.sign(dz*Math.cos(c.angle)-dx*Math.sin(c.angle)||1)*5*f;
        c.dent={forward:Math.cos(a),side:Math.sin(a),depth:Math.min(1.55,(c.dent?.depth||0)+f)};
        if(f>.25){c.burnt=true;if(!smoking.includes(c))smoking.push(c);}
      }
      for(const pd of G.peds){
        const dx=pd.x-x,dz=pd.y-z,d=Math.hypot(dx,dz)||1;
        if(d<30*power){pd.down=4+Math.random()*2;pd.ox=(pd.ox||0)+dx/d*8;pd.oy=(pd.oy||0)+dz/d*8;}
      }
      for(const c of G.bikes||[])if(Math.hypot(c.x-x,c.y-z)<30)c.down=4;
      const p=G.player,dT=Math.hypot(p.x-x,p.y-z);
      if(dT<BLAST*.7)p.dmg=Math.min(1,(p.dmg||0)+.5*(1-dT/(BLAST*.7)));
      if(me<26&&s&&!s.down&&G.onFoot&&!foot.inside){
        s.health=Math.max(0,Math.round(s.health-75*(1-me/26)));s.wounds=1;
        if(!s.health){s.down=3;s.crouch=false;}
        game.flash?.("red",260);
        game.toast(s.down?"Troppo vicino · a terra":"Troppo vicino all’esplosione","bad");
      }
    }
    // Chi è in giro scappa sempre dal botto.
    for(const pd of G.peds){
      if(pd.down>0||Math.hypot(pd.x-x,pd.y-z)>190)continue;
      pd.pause=0;pd.sp=27+Math.random()*5;pd.fright=5;
      if((pd.x-x)*Math.cos(pd.angle)+(pd.y-z)*Math.sin(pd.angle)<0)pd.dir*=-1;
    }
    bars.crowd.blast?.(x,z,low?30*power:0,130);
    onBlast(where,power);
  }

  // ---------------- mira ----------------
  const cross=document.createElement("div");
  cross.id="rocket-sight";cross.hidden=true;cross.setAttribute("aria-hidden","true");
  cross.innerHTML="<i></i><b></b><span></span>";
  document.getElementById("app").append(cross);
  const ammo=cross.lastChild;
  function start(hold=false){
    if(aiming||!ready())return;
    aiming=true;holding=hold;pitch=0;armReach=Infinity;
    const v=scene.userData.aimCamera;
    if(v){v.getWorldDirection(tmp);foot.angle=Math.atan2(tmp.z,tmp.x);}
    bars.recentre();
    free().crouch=false;
    if(!mobile)Promise.resolve(dom.requestPointerLock?.()).catch(()=>{});
  }
  function stop(){
    if(!aiming)return;
    aiming=holding=false;
    if(document.pointerLockElement===dom)document.exitPointerLock();
  }
  const toggle=()=>aiming?stop():start();
  function turn(dx,dy,k){
    foot.angle+=dx*k;pitch=Math.max(-.5,Math.min(.95,pitch-dy*k));
  }
  let finger=null,lastX=0,lastY=0;
  dom.addEventListener("contextmenu",e=>{if(ready())e.preventDefault();});
  if(!mobile){
    // Eventi mouse: con il destro già premuto, il sinistro non genera un nuovo pointerdown.
    dom.addEventListener("mousedown",e=>{
      if(e.button===2&&ready()){e.preventDefault();start(true);}
      else if(e.button===0&&aiming){e.preventDefault();fire();}
    });
    addEventListener("mouseup",e=>{if(e.button===2&&holding)stop();});
    addEventListener("mousemove",e=>{if(aiming)turn(e.movementX,e.movementY,.0023);});
    document.addEventListener("pointerlockchange",()=>{if(!document.pointerLockElement&&aiming)stop();});
  }else{
    dom.addEventListener("pointerdown",e=>{if(aiming&&finger===null){finger=e.pointerId;lastX=e.clientX;lastY=e.clientY;}});
    addEventListener("pointermove",e=>{
      if(e.pointerId!==finger||!aiming)return;
      turn(e.clientX-lastX,e.clientY-lastY,.0052);lastX=e.clientX;lastY=e.clientY;
    });
    for(const type of ["pointerup","pointercancel"])addEventListener(type,e=>{if(e.pointerId===finger)finger=null;});
  }
  addEventListener("keydown",e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||"")||!ready())return;
    if(e.code!=="KeyB"&&e.code!=="KeyF")return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    if(e.code==="KeyB")toggle();else shoot();
  },true);
  addEventListener("blur",stop);

  // ---------------- tiro ----------------
  const ray=new T.Raycaster(),head=V(),dir=V(),muzzle=V(),camFlat=V(),mate=V();
  const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
  function cast(from,to,far){
    ray.set(from,to);ray.near=0;ray.far=far;ray.camera=scene.userData.aimCamera;
    const list=[...occluders,...bars.BARS.map(b=>b.group),...extraTargets()].filter(o=>o&&!o.isSprite);
    return ray.intersectObjects(list,true).find(h=>h.face&&!h.object.isSprite&&!h.object.isPoints&&seen(h.object)&&
      !(h.object.material?.transparent&&h.object.material.opacity<.6)&&!h.object.material?.isShaderMaterial);
  }
  function aimDir(out){return out.set(Math.cos(foot.angle)*Math.cos(pitch),Math.sin(pitch),Math.sin(foot.angle)*Math.cos(pitch));}
  function headAt(out){return out.set(foot.x,7+(fig.userData.ground||0),foot.y);}
  function normalOf(hit){
    const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    if(n.dot(ray.ray.direction)>0)n.negate();
    return n;
  }
  function shoot(){if(!aiming)start();else fire();}
  function fire(){
    const s=free();
    if(!aiming||!ready()||reload>0||aimT<.7)return;
    if(!(s[AMMO[s.equipped]]>0)){reload=.4;game.toast(EMPTY[s.equipped]+" · ricarica da Nico, 20 €","bad");return;}
    if(s.equipped>5){
      if(!throws.launch(s.equipped,palm,throws.velocity(foot.angle,pitch)))return;
      s[AMMO[s.equipped]]--;reload=.95;swing=1;navigator.vibrate?.(25);return;
    }
    const m=missiles.find(m=>!m.on);if(!m)return;
    headAt(head);aimDir(dir);
    // Punto mirato dal centro dello schermo.
    const skip=Math.max(0,tmp.copy(head).sub(camFlat).dot(dir));
    const from=camFlat.clone().addScaledVector(dir,skip);
    let far=cast(from,dir,RANGE)?.distance??RANGE;
    if(dir.y<-.001)far=Math.min(far,(.3-from.y)/dir.y);
    mate.copy(from).addScaledVector(dir,Math.max(6,far));
    // La bocca non deve trovarsi dentro un muro.
    tmp.copy(muzzle).sub(head);const gap=tmp.length();
    if(cast(head,tmp.normalize(),gap+1)){reload=.4;game.toast("Troppo vicino al muro","info");return;}
    m.dir.copy(mate).sub(muzzle).normalize();
    const hit=cast(muzzle,m.dir,RANGE);
    m.left=hit?hit.distance:RANGE;m.normal=hit?normalOf(hit):null;
    if(m.dir.y<-.001){
      const t=(.3-muzzle.y)/m.dir.y;
      if(t<m.left){m.left=Math.max(1,t);m.normal=new T.Vector3(0,1,0);}
    }
    m.on=true;m.pos.copy(muzzle);m.speed=120;m.age=0;m.puff=0;
    s.rockets--;reload=RELOAD;kick=1;shake=Math.max(shake,reduced.matches?0:.22);
    game.audio._noise(.5,.24,"bandpass",820);game.audio._noise(.9,.13,"highpass",1900,.8,.05);game.audio.thud?.(.35);
    for(let i=0;i<(mobile?3:6);i++)fx.emitSmoke(muzzle.x-m.dir.x*(6+i),muzzle.y-m.dir.y*6,muzzle.z-m.dir.z*(6+i),{size:2,grow:3.6,life:.9,up:3,spread:9,color:"#cfcac2",opacity:.55});
    navigator.vibrate?.(40);
  }
  // Mezzi e persone lungo la traiettoria.
  function touched(p,age){
    if(p.y>8.5)return false;
    const near=(x,z,r)=>Math.hypot(p.x-x,p.z-z)<r;
    for(const c of parkedCars)if(near(c.x,c.z,7))return true;
    for(const c of G.traffic)if(near(c.x,c.y,8))return true;
    for(const c of G.rivals)if(!c.hidden&&near(c.x,c.y,8))return true;
    if(p.y<7)for(const c of G.peds)if(!(c.down>0)&&near(c.x,c.y,2.2))return true;
    return age>.04&&taxi.visible&&near(G.player.x,G.player.y,7);
  }
  function fly(m,dt){
    m.age+=dt;m.speed=Math.min(330,m.speed+520*dt);
    let go=m.speed*dt;
    while(go>0){
      const l=Math.min(4,go,m.left);
      m.pos.addScaledVector(m.dir,l);m.left-=l;go-=l;
      if(m.left<=.01){hideMissile(m);explode(m.pos,m.normal);return;}
      if(touched(m.pos,m.age)){hideMissile(m);explode(m.pos,null);return;}
    }
    pose(m,m.pos.x,m.pos.y,m.pos.z,m.dir,dt);
  }

  const palm=V();
  const throws=granate({T,scene,G,game,fx,foot,items,quad,glowMap,ground,cast,normalOf,touched,explode,scorch,wreckWall,parkedCars,heatParked,flammable,char,crush,smoking,onFire});
  // ---------------- fotogramma ----------------
  let warm=2,dirty=false;
  function frame(dt){
    step=dt;time+=dt;
    const s=free();
    if(!s){if(dirty)clear();return;}
    if(!available()&&G.state==="playing"){stop();}
    if(aiming&&!ready())stop();
    aimT=T.MathUtils.damp(aimT,aiming?1:0,11,dt);if(aimT<.002)aimT=0;
    reload=Math.max(0,reload-dt);kick=T.MathUtils.damp(kick,0,7,dt);shake=T.MathUtils.damp(shake,0,4.2,dt);
    cross.hidden=!aiming;
    document.documentElement.classList.toggle("rocket-aim",aiming);
    if(aiming){
      const left=s[AMMO[s.equipped]]||0,text="●".repeat(left)+"○".repeat(Math.max(0,(s.equipped===5?ROCKETS:THROWN)-left));
      if(ammo.textContent!==text)ammo.textContent=text;
      cross.classList.toggle("loading",reload>0||!s[AMMO[s.equipped]]);
      cross.classList.toggle("throwing",s.equipped>5);
    }
    if(s.equipped>=5)s.armed=true;
    const armed=s.stage>=2||s.armed;
    if(armed)dirty=true;
    swing=Math.max(0,swing-dt*2.6);
    throws.preview(aiming&&s.equipped>5&&aimT>.6&&reload<.3&&s[AMMO[s.equipped]]>0?palm:null,throws.velocity(foot.angle,pitch),s.equipped,dt);
    // Prepara gli shader quando si riceve l'arma, non al primo colpo.
    if(armed&&warm>0){
      warm--;throws.warm(warm>0,foot.x,foot.y);
      for(const b of blasts){show(b,warm>0);for(const m of [b.ring,b.flame,...b.puffs.map(p=>p.m)])m.scale.setScalar(.001);
        b.flash.scale.setScalar(.001);
        for(const m of [b.ring,b.flash,b.flame,...b.puffs.map(p=>p.m)])m.position.set(foot.x,3,foot.y);}
    }
    if(armed&&!volumes&&enhanced())prepareEnhanced();
    if(G.state!=="playing")return;
    updateEnhanced(dt);throws.frame(dt);
    for(const m of missiles)if(m.on)fly(m,dt);
    for(const b of blasts){
      if(b.age===Infinity)continue;
      b.age+=dt;const a=b.age,h=ground(b.x,b.z);
      if(a>5.5){b.age=Infinity;show(b,false);continue;}
      b.flash.visible=a<.3;
      if(b.rich&&a>.14)b.flash.visible=false;
      if(b.flash.visible){b.flash.position.set(b.x,b.y+3+h,b.z);b.flash.scale.setScalar((mobile?52:74)*(1-a/.3)+8);b.flash.material.opacity=(1-a/.3)*(dark()?.5:1);}
      b.ring.visible=b.floor&&a<.55;
      if(b.ring.visible){b.ring.position.set(b.x,1,b.z);b.ring.scale.setScalar(12+a*165);b.ring.material.opacity=.75*(1-a/.55);}
      const grow=1-Math.exp(-a*7);
      for(const q of b.puffs){
        q.m.visible=a<1.7&&!b.rich;if(!q.m.visible)continue;
        q.m.position.set(b.x+q.dx*(1+grow),b.y+3+q.dy+a*9+h,b.z+q.dz*(1+grow));
        q.m.scale.setScalar((9+25*grow)*q.k);
        const u=q.m.uniforms;u.time.value=time;u.cool.value=a*.95;u.alpha.value=1-T.MathUtils.smoothstep(a,.9,1.7);
      }
      b.flame.visible=b.floor&&a>(b.rich?1.5:.35);
      if(b.flame.visible){
        const f=T.MathUtils.smoothstep(a,b.rich?1.5:.35,b.rich?2.2:.8)*(1-T.MathUtils.smoothstep(a,3.6,5.5)),u=b.flame.uniforms;
        b.flame.scale.set(9*f+.01,11*f+.01,1);b.flame.position.set(b.x,b.y+5.5*f+h,b.z);
        u.time.value=time;u.alpha.value=f;
      }
    }
    for(const q of [...breaches,...panes])if(q.life>0){
      q.life-=dt;q.m.material.opacity=Math.min(1,q.life/10);if(q.life<=0)q.m.visible=false;
    }
    for(const q of scorches)if(q.life>0){
      q.life-=dt;q.m.material.opacity=Math.min(1,q.life/12);if(q.life<=0)q.m.visible=false;
    }
    for(let i=smoking.length-1;i>=0;i--){
      const c=smoking[i];
      if(!(c.blast>0)||!(G.traffic.includes(c)||G.rivals.includes(c))){smoking.splice(i,1);continue;}
      if(G.rivals.includes(c))c.blast-=dt;
      if(Math.random()<dt*9)fx.emitSmoke(c.x+Math.cos(c.angle)*6,6+(c.lift||0),c.y+Math.sin(c.angle)*6,{size:3.6,grow:2.7,life:1.8,up:11,color:"#2a2a2c",opacity:.55});
    }
  }
  function clear(){
    throws.clear();
    if(volumes){
      for(const v of volumes){v.age=Infinity;v.m.visible=false;}
      for(const e of embers.list)e.life=0;
      embers.position.array.fill(-1e4);embers.position.needsUpdate=true;embers.points.visible=false;
    }
    dirty=false;stop();aimT=0;smoking.length=0;
    cross.hidden=true;document.documentElement.classList.remove("rocket-aim");
    weapon.visible=false;for(const m of [...missiles,actor])hideMissile(m);
    for(const b of blasts){b.age=Infinity;show(b,false);}
    for(const s of [...scorches,...breaches,...panes]){s.life=0;s.m.visible=false;}
  }

  // ---------------- camera ----------------
  const goal=V(),look=new T.Matrix4(),quat=new T.Quaternion(),UP=new T.Vector3(0,1,0);
  function shot(camera){
    scene.userData.aimCamera=camera;
    if(!G.onFoot||foot.inside)return;
    const h=ground(foot.x,foot.y);
    if(aimT>0){
      headAt(head);aimDir(dir);
      const a=foot.angle;
      goal.copy(head).addScaledVector(dir,-11);
      goal.x-=Math.sin(a)*3.6;goal.z+=Math.cos(a)*3.6;goal.y=Math.max(1.4,goal.y+1.5);
      // Muri e tende accorciano il braccio della camera.
      tmp2.copy(goal).sub(head);const full=tmp2.length();tmp2.divideScalar(full);
      if((rayAt-=step)<=0){rayAt=.06;const hit=cast(head,tmp2,full+1.5);armReach=hit?Math.max(2.2,hit.distance-1.5):Infinity;}
      goal.copy(head).addScaledVector(tmp2,Math.min(full,armReach));
      camFlat.copy(goal);goal.y+=h;
      look.lookAt(goal,tmp.copy(goal).add(dir),UP);quat.setFromRotationMatrix(look);
      const k=aimT>.985?1:aimT;
      camera.position.lerp(goal,k);camera.quaternion.slerp(quat,k);
      camera.fov=55-8*aimT;camera.updateProjectionMatrix();
      fig.visible=armReach>5;
    }
    if(shake>.01&&G.state==="playing"){
      camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake*.7;camera.position.z+=(Math.random()-.5)*shake;
      camera.rotateZ((Math.random()-.5)*shake*.02);
    }
  }

  // ---------------- arma in spalla: le mani raggiungono le impugnature ----------------
  let bones;
  const A=V(),W=V(),Tg=V(),pq=new T.Quaternion(),rq=new T.Quaternion(),id=new T.Quaternion();
  function reach(upper,lower,wrist,target,w){
    if(!upper||!lower||!wrist||w<=0)return;
    for(let it=0;it<6;it++)for(const b of [lower,upper]){
      b.getWorldPosition(A);wrist.getWorldPosition(W).sub(A).normalize();
      Tg.copy(target).sub(A).normalize();
      rq.setFromUnitVectors(W,Tg);if(w<1)rq.slerp(id,1-w);
      b.parent.getWorldQuaternion(pq);
      b.quaternion.premultiply(pq.clone().invert().multiply(rq).multiply(pq));
    }
  }
  function held(){
    updateLight();
    weapon.visible=false;
    const s=free();
    if(!s||s.equipped<5||!available()||!G.onFoot||s.down||!fig.visible||fig.userData.guard||fig.userData.punch>0)return;
    if(!bones?.sr){
      const get=n=>fig.getObjectByName(n);
      bones={sr:get("UpperArmR"),er:get("LowerArmR"),wr:get("WristR"),sl:get("UpperArmL"),el:get("LowerArmL"),wl:get("WristL"),chest:get("Chest")};
      if(!bones.sr)return;
    }
    fig.updateWorldMatrix(true,true);
    if(s.equipped>5)return throwPose();
    const a=foot.angle,tilt=T.MathUtils.lerp(.42,pitch,aimT);
    bones.sr.getWorldPosition(weapon.position);
    weapon.rotation.set(0,-a,tilt,"YZX");
    weapon.position.y+=.62;
    const back=kick*.9;
    dir.set(Math.cos(a)*Math.cos(tilt),Math.sin(tilt),Math.sin(a)*Math.cos(tilt));
    weapon.position.addScaledVector(dir,.15-back);
    weapon.visible=true;loaded.visible=s.rockets>0&&reload<.35;
    if(loaded.visible)loaded.position.x=2.45-Math.max(0,reload)*1.6;
    weapon.updateWorldMatrix(true,true);
    weapon.localToWorld(muzzle.set(3.6,0,0));
    reach(bones.sr,bones.er,bones.wr,weapon.localToWorld(mate.set(.9,-.75,0)),1);
    reach(bones.sl,bones.el,bones.wl,weapon.localToWorld(mate.set(1.95,-.7,-.05)),aimT);
  }
  // Braccio caricato dietro la testa, poi disteso in avanti al lancio; il sinistro indica il bersaglio.
  function throwPose(){
    const a=foot.angle,f=V().set(Math.cos(a),0,Math.sin(a)),r=V().set(-Math.sin(a),0,Math.cos(a));
    const out=swing>0?Math.sin(Math.min(1,(1-swing)*1.7)*Math.PI/2):0,w=Math.max(aimT,Math.min(1,swing*3));
    if(w>0){
      bones.sr.getWorldPosition(mate);
      mate.addScaledVector(f,-.75+2.35*out).addScaledVector(r,.4-.45*out);mate.y+=1.05-.75*out;
      reach(bones.sr,bones.er,bones.wr,mate,w);
      bones.sl.getWorldPosition(mate);mate.addScaledVector(f,1.35-1.3*out).addScaledVector(r,-.15);mate.y+=.35+pitch*.8-.9*out;
      reach(bones.sl,bones.el,bones.wl,mate,w*.9);
    }
    fig.updateWorldMatrix(true,true);bones.wr.getWorldPosition(palm);palm.y+=.35;
  }
  function scripted(x,y,z,direction,dt){
    if(!direction)return hideMissile(actor);
    pose(actor,x,y,z,direction,dt);
  }
  // Riparazione degli operai: i segni vicini svaniscono in pochi secondi.
  function repair(x,z,r){for(const q of [...scorches,...breaches,...panes])if(q.life>4&&Math.hypot(q.m.position.x-x,q.m.position.z-z)<r)q.life=4;}
  // Scoppio chiesto da una missione, con forza a scelta; quake: scossa della camera.
  const boom=(x,y,z,power)=>explode(new T.Vector3(x,y,z),new T.Vector3(0,1,0),power);
  const quake=k=>{if(!reduced.matches&&document.getElementById("blast-shake")?.checked!==false)shake=Math.max(shake,k);};
  return {repair,boom,quake,frame,shot,held,shoot,toggle,clear,scripted,launch(){reload=RELOAD;kick=1;},get aiming(){return aiming;},get flying(){return missiles.filter(m=>m.on).length;},throws,model:weapon,
    get empty(){return reload>.42||!(free()?.[AMMO[free().equipped]]>0);}};
}
