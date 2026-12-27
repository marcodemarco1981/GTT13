// Acqua: spruzzi, schiuma e cerchi quando qualcosa finisce in un canale, più i laghetti (GameMap.lakes).
// Dove c'è acqua lo decide GameMap.waterAt; qui si disegna soltanto. Pool fissi, nessun oggetto creato in gioco.
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";

export function createWater({T,scene,M,mobile,time,puff,bank,gravel}){
  const lift=(x,z)=>window.Terrain?Terrain.heightAt(x,z):0;
  // ---- gocce ----
  const N=mobile?170:640,pos=new Float32Array(N*3),size=new Float32Array(N),drops=Array.from({length:N},()=>({life:0,vx:0,vy:0,vz:0,floor:0}));
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.BufferAttribute(pos,3));geo.setAttribute("aSize",new T.BufferAttribute(size,1));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uLight:{value:1},uScale:{value:600}},
    vertexShader:`attribute float aSize;uniform float uScale;varying float vOn;
      void main(){vec4 v=modelViewMatrix*vec4(position,1.);vOn=step(.01,aSize);gl_PointSize=clamp(aSize*uScale/max(1.,-v.z),0.,13.);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform float uLight;varying float vOn;
      void main(){vec2 p=gl_PointCoord-.5;float a=smoothstep(.5,.3,length(p))*vOn;if(a<.02)discard;
        gl_FragColor=vec4(mix(vec3(.62,.80,.86),vec3(.97),smoothstep(.1,-.3,p.y+p.x*.4))*uLight,a*.78);}`});
  const cloud=new T.Points(geo,mat);cloud.name="Spruzzi";cloud.frustumCulled=false;cloud.renderOrder=20;cloud.visible=false;scene.add(cloud);
  let at=0,alive=0;
  function drop(x,y,z,vx,vy,vz,s,floor){
    const i=at++%N,d=drops[i];d.life=2.2;d.vx=vx;d.vy=vy;d.vz=vz;d.floor=floor;
    pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;size[i]=s;
  }
  // ---- schiuma e colonna d'acqua ----
  // Le stesse tavole della versione Unreal: 8x8 fotogrammi di uno spruzzo simulato a gocce, e la schiuma vista dall'alto.
  const tavola=f=>{const t=new T.TextureLoader().load("./assets/textures/acqua/"+f);t.colorSpace=T.SRGBColorSpace;t.anisotropy=mobile?1:4;return t;};
  const ringMap=tavola("schiuma.webp"),jetMap=tavola("spruzzo.webp");
  const rings=Array.from({length:mobile?6:14},()=>{
    const m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:ringMap,transparent:true,depthWrite:false,opacity:0}));
    m.visible=false;m.renderOrder=3;scene.add(m);return {m,life:0,max:1,to:10};
  });
  let ringAt=0;
  function ring(x,y,z,to,life){const r=rings[ringAt++%rings.length];r.life=r.max=life;r.to=to;r.m.position.set(x,y+.12,z);r.m.rotation.y=Math.random()*6.283;r.m.scale.setScalar(1);r.m.visible=true;}
  // Cartelli ritti che girano verso la telecamera attorno alla verticale; due fotogrammi sfumati fra loro.
  const jetGeo=new T.PlaneGeometry(1,1).translate(0,.465,0);
  const jets=Array.from({length:mobile?4:9},()=>{
    const u={uMap:{value:jetMap},uF:{value:0},uA:{value:1},uLight:{value:1},uFlip:{value:1}};
    const m=new T.Mesh(jetGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,
      vertexShader:`varying vec2 vU;uniform float uFlip;void main(){vU=uv;vec3 c=modelMatrix[3].xyz,d=cameraPosition-c;d.y=0.;d=normalize(d);vec3 r=vec3(d.z,0.,-d.x)*uFlip;
        float s=length(modelMatrix[1].xyz);gl_Position=projectionMatrix*viewMatrix*vec4(c+r*position.x*s+vec3(0.,position.y*s,0.),1.);}`,
      fragmentShader:`uniform sampler2D uMap;uniform float uF,uA,uLight;varying vec2 vU;
        vec4 q(float f){f=min(f,63.);vec2 c=vec2(mod(f,8.),floor(f/8.)),u=clamp(vU,.006,.994);return texture2D(uMap,vec2((c.x+u.x)/8.,1.-(c.y+1.-u.y)/8.));}
        void main(){float f=floor(uF);vec4 t=mix(q(f),q(f+1.),uF-f);float a=t.a*uA;if(a<.01)discard;gl_FragColor=vec4(t.rgb*uLight,a);
          #include <colorspace_fragment>
        }`}));
    m.visible=false;m.frustumCulled=false;m.renderOrder=19;scene.add(m);return {m,u,t:0,wait:0,max:1,a:1};
  });
  let jetAt=0;
  function jet(x,y,z,size,life,wait,a){const j=jets[jetAt++%jets.length];j.t=0;j.max=life;j.wait=wait;j.a=a;j.u.uFlip.value=Math.random()<.5?-1:1;j.m.position.set(x,y,z);j.m.scale.setScalar(size);j.m.visible=false;alive=Math.max(alive,life+wait+.2);}
  // w: risultato di waterAt; power 0..1; (vx,vz): direzione del tuffo.
  function splash(x,z,w,power,vx=0,vz=0){
    const y=w.level+lift(x,z),n=Math.round((mobile?50:300)*(.06+.94*power)),speed=Math.hypot(vx,vz)||1,k=Math.min(26,speed*.22);
    for(let i=0;i<n;i++){
      const a=Math.random()*6.283,crown=i%3!==0,out=(crown?10+22*Math.random():4*Math.random())*(.35+.65*power),up=(crown?20+26*Math.random():34+34*Math.random())*(.4+.6*power);
      drop(x+Math.cos(a)*2.5*power,y+.2,z+Math.sin(a)*2.5*power,Math.cos(a)*out+vx/speed*k,up,Math.sin(a)*out+vz/speed*k,(.07+Math.random()*Math.random()*.26)*(.6+.5*power),y);
    }
    // Il corpo dello spruzzo: una colonna e tre ricadute attorno, poi un velo di nebbiolina.
    if(power>.1){
      const h=Math.sqrt(power);jet(x,y,z,38*power,1.9*h,0,1);
      if(power>.3)for(let i=0;i<(mobile?1:3);i++){const a=Math.random()*6.283,r=4*power;jet(x+Math.cos(a)*r,y,z+Math.sin(a)*r,(20+8*Math.random())*power,(1.2+.5*Math.random())*h,.1+.08*i,.7);}
      for(let i=0,m=Math.round((mobile?2:5)*power);i<m;i++){const a=Math.random()*6.283,r=power*5*Math.random();puff(x+Math.cos(a)*r,w.level+2+Math.random()*5*power,z+Math.sin(a)*r,{size:3+4*power,grow:2.2,life:.9+.5*power,up:7+9*power*Math.random(),spread:7+9*power,color:"#e9f5f9",opacity:.13});}
    }
    ring(x,y,z,9+24*power,1.4+2.4*power);if(power>.5)ring(x,y,z,22,3.2);
    alive=Math.max(alive,2.4);
  }
  function frame(dt,night,height){
    mat.uniforms.uLight.value=night?.42:1;mat.uniforms.uScale.value=height*.9;
    for(const r of rings)if(r.life>0){
      r.life-=dt;if(r.life<=0){r.m.visible=false;continue;}
      const t=1-r.life/r.max;r.m.scale.setScalar(1+(r.to-1)*(1-(1-t)*(1-t)));r.m.material.opacity=(night?.3:.95)*Math.min(1,t*14)*(1-t);r.m.material.color.setScalar(night?.5:1);
    }
    if(alive<=0){if(cloud.visible){cloud.visible=false;for(const j of jets)j.m.visible=false;}return;}
    alive-=dt;cloud.visible=true;
    for(const j of jets)if(j.t<j.max){j.wait-=dt;if(j.wait>0)continue;j.t+=dt;j.m.visible=j.t<j.max;j.u.uF.value=j.t/j.max*63;j.u.uA.value=j.a;j.u.uLight.value=night?.42:1;}
    for(let i=0;i<N;i++){
      const d=drops[i];if(d.life<=0)continue;
      d.life-=dt;d.vy-=78*dt;
      pos[i*3]+=d.vx*dt;pos[i*3+1]+=d.vy*dt;pos[i*3+2]+=d.vz*dt;
      if(d.life<=0||d.vy<0&&pos[i*3+1]<d.floor){d.life=0;size[i]=0;}
    }
    geo.attributes.position.needsUpdate=geo.attributes.aSize.needsUpdate=true;
  }
  // ---- laghetti ----
  // Acqua ferma: increspature piccole e irregolari, non la corrente dei canali.
  const still=new T.MeshStandardMaterial({color:"#3b6f73",roughness:.16,metalness:.2,envMapIntensity:1.1});
  still.onBeforeCompile=s=>{
    s.uniforms.uFlow=time;
    s.vertexShader="varying vec2 vPond;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vPond=(modelMatrix*vec4(position,1.)).xz;");
    s.fragmentShader="uniform float uFlow;varying vec2 vPond;\n"+s.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      { vec2 p=vPond,w=vec2(0.);float a=.5;
        for(int i=0;i<4;i++){p=mat2(.8,-.6,.6,.8)*p*1.7+vec2(3.1,1.7);w+=a*sin(p.yx*.42+uFlow*(.5+.3*float(i))+sin(p*.31));a*=.62;}
        normal=normalize(normal+mat3(viewMatrix)*vec3(w.x,0.,w.y)*.035);
        diffuseColor.rgb*=.93+.09*w.x*w.y; }`);
  };
  const flat=(pts,y)=>{const g=new T.ShapeGeometry(new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z))));g.rotateX(-Math.PI/2);g.translate(0,y,0);return g;};
  for(const lake of M.lakes||[]){
    const pts=[];let cx=0,cz=0;
    for(let i=0;i<lake.flat.length;i+=2){pts.push([lake.flat[i],lake.flat[i+1]]);cx+=lake.flat[i];cz+=lake.flat[i+1];}
    cx/=pts.length;cz/=pts.length;
    const root=new T.Group();root.name=lake.name;
    const shore=pts.map(([x,z])=>{const d=Math.hypot(x-cx,z-cz);return [x+(x-cx)/d*3.4,z+(z-cz)/d*3.4];});
    const add=(g,m)=>{const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;root.add(mesh);return mesh;};
    add(flat(shore,.3),bank);add(flat(pts,.42),still);
    if(lake.path){ // vialetto in ghiaia dalla strada alla porta
      const [ax,az,bx,bz]=lake.path,l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l*7,nz=(bx-ax)/l*7;
      add(flat([[ax+nx,az+nz],[bx+nx,bz+nz],[bx-nx,bz-nz],[ax-nx,az-nz]],.26),gravel);
    }
    // sassi di riva e canne, sempre uguali
    let s=lake.flat[0]|0;const rnd=()=>(s=Math.imul(s,1103515245)+12345>>>0)/4294967296;
    const stones=[],reeds=[];
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length];
      for(let k=0;k<3;k++){
        const u=(k+rnd()*.7)/3,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u,r=.7+rnd()*1.1;
        const g=new T.IcosahedronGeometry(r,0);g.scale(1.3,.7,1);g.rotateY(rnd()*6);g.translate(x+(x-cx)*.02,.4,z+(z-cz)*.02);stones.push(g);
      }
      if(i%4<2)for(let k=0;k<(mobile?4:9);k++){
        const u=rnd(),h=4+rnd()*4.5,g=new T.ConeGeometry(.16,h,4);g.rotateZ((rnd()-.5)*.22);
        g.translate(a[0]+(b[0]-a[0])*u-(a[0]-cx)*(.02+rnd()*.05),h/2+.3,a[1]+(b[1]-a[1])*u-(a[1]-cz)*(.02+rnd()*.05));reeds.push(g);
      }
    }
    const rock=add(mergeGeometries(stones),new T.MeshStandardMaterial({color:"#8d8a80",roughness:.95,flatShading:true}));rock.castShadow=true;
    add(mergeGeometries(reeds),new T.MeshStandardMaterial({color:"#6f8a3f",roughness:.9})).castShadow=!mobile;
    scene.add(root);lake.root=root;lake.cx=cx;lake.cz=cz;
  }
  const cull=(x,z)=>{for(const l of M.lakes||[])if(l.root)l.root.visible=Math.hypot(l.cx-x,l.cz-z)<1500;};
  return {splash,ring,frame,cull};
}
