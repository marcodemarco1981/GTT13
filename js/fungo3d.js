// Fungo dell'esplosione della baracca (js/nongio3d.js): sfere bitorzolute istanziate che girano su sé stesse come un
// vero fungo, con calore che si spegne nel tempo. Un solo oggetto riusato, nessuna luce aggiunta a gioco avviato.
export function createMushroom({T,scene}){
  const mobile=!!window.TAXI_TOUCH,CAP=mobile?46:120,CORE=mobile?10:24,STEM=mobile?24:60,DUST=mobile?22:54,N=CAP+CORE+STEM+DUST,LIFE=30;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const geo=new T.IcosahedronGeometry(1,mobile?2:3),heat=new T.InstancedBufferAttribute(new Float32Array(N),1),time={value:0};
  geo.setAttribute("aHeat",heat);
  const mat=new T.MeshStandardMaterial({color:"#ffffff",roughness:1,transparent:true});
  mat.onBeforeCompile=s=>{
    s.uniforms.uBoil=time;
    s.vertexShader="attribute float aHeat;varying float vHeat;varying vec3 vLump;uniform float uBoil;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vHeat=aHeat;vLump=position*2.6+vec3(float(gl_InstanceID)*1.7);
      transformed*=1.+.13*sin(vLump.x*1.9+uBoil)*sin(vLump.y*2.3-uBoil*.7)+.07*sin(vLump.z*4.1+vLump.x*3.);`);
    s.fragmentShader=`varying float vHeat;varying vec3 vLump;uniform float uBoil;
      float mHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float mNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
        return mix(mix(mix(mHash(i),mHash(i+vec3(1,0,0)),f.x),mix(mHash(i+vec3(0,1,0)),mHash(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(mHash(i+vec3(0,0,1)),mHash(i+vec3(1,0,1)),f.x),mix(mHash(i+vec3(0,1,1)),mHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      { vec3 q=vLump*1.15+vec3(0.,-uBoil*.35,uBoil*.2);float seam=mNoise(q)*.6+mNoise(q*2.7)*.28+mNoise(q*6.1)*.12;seam=smoothstep(.2,.8,seam);float h=clamp(vHeat*(.55+.9*seam),0.,1.3);
        diffuseColor.rgb*=.72+.4*seam;
        totalEmissiveRadiance+=mix(mix(vec3(.45,.03,.0),vec3(1.5,.36,.04),smoothstep(.12,.5,h)),vec3(1.55,1.15,.6),smoothstep(.55,1.1,h))*smoothstep(.02,.3,h); }`);
  };
  const mesh=new T.InstancedMesh(geo,mat,N);mesh.name="Fungo";mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=5;
  const smoke=new T.Color("#6b625c"),dust=new T.Color("#8f7d66"),c=new T.Color();
  let seed=9;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const lump=Array.from({length:N},(_,i)=>({a:i*2.39996+rnd()*.5,b:rnd()*6.283,k:.75+rnd()*.5,u:rnd()}));
  for(let i=0;i<N;i++)mesh.setColorAt(i,c.copy(i<N-DUST?smoke:dust).multiplyScalar(.8+rnd()*.35));
  scene.add(mesh);
  const soft=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uK:{value:1}},
    vertexShader:`varying float vF;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vF=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float uK;varying float vF;void main(){float a=pow(max(vF,0.),2.2)*uK;gl_FragColor=vec4(mix(vec3(1.,.45,.12),vec3(1.,.93,.75),vF)*1.6*a,a);}`});
  // Palla di fuoco, onda d'urto a terra, anello di condensa.
  const glow=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false,side:T.DoubleSide});
  const ball=new T.Mesh(new T.SphereGeometry(1,28,18),soft),wave=new T.Mesh(new T.RingGeometry(.86,1,72).rotateX(-Math.PI/2),glow(0xffd9a8,.7)),
    halo=new T.Mesh(new T.TorusGeometry(1,.035,8,72).rotateX(Math.PI/2),glow(0xcfd8e6,.4)),extra=[ball,wave,halo];
  for(const m of extra){m.visible=false;m.frustumCulled=false;m.renderOrder=6;scene.add(m);}
  const veil=document.createElement("div");
  veil.style.cssText="position:absolute;inset:0;z-index:5;pointer-events:none;opacity:0;background:#fff3dc";veil.hidden=true;document.getElementById("app").append(veil);

  const o=new T.Object3D(),at={x:0,y:0,z:0};let age=-1,warm=0;
  const ease=(t,k)=>1-Math.exp(-t/k),step=T.MathUtils.smoothstep;
  function put(i,x,y,z,s,h){o.position.set(x,y,z);o.scale.setScalar(Math.max(.001,s));o.rotation.set(lump[i].b,lump[i].a,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);heat.array[i]=h;}
  function start(x,z){Object.assign(at,{x,z});age=0;}
  // Un paio di fotogrammi invisibili per preparare gli shader prima del botto.
  function prepare(x,z){if(age>=0)return;Object.assign(at,{x,z});for(let i=0;i<N;i++)put(i,x,-30,z,.001,0);warm=3;}
  function stop(){age=-1;warm=0;mesh.visible=false;veil.hidden=true;for(const m of extra)m.visible=false;}
  function frame(dt){
    if(warm>0){warm--;mesh.visible=true;for(const m of extra){m.visible=true;m.scale.setScalar(.001);m.position.set(at.x,-30,at.z);}if(!warm&&age<0)stop();return;}
    if(age<0)return;
    age+=dt;const t=age;if(t>LIFE)return stop();
    time.value=t*1.4;
    const {x,z}=at,H=14+158*ease(t,4),R=14+66*ease(t,3.9),fade=1-step(t,LIFE-9,LIFE),hot=Math.exp(-t/3.4),roll=t*1.5*Math.exp(-t/14);
    let i=0;
    for(let k=0;k<CAP;k++,i++){ // cappello: un toro che si arrotola verso l'esterno
      const l=lump[i],b=l.b-roll*2.2,ring=R*(.56+.4*Math.cos(b)),y=H+R*.36*Math.sin(b)+(Math.cos(b)<0?R*.12:0);
      put(i,x+Math.cos(l.a+t*.03)*ring,y,z+Math.sin(l.a+t*.03)*ring,R*.25*l.k*Math.min(1,t*5),hot*(1.25-.35*Math.sin(b))+.16*Math.exp(-t/9)*(1-Math.sin(b)));
    }
    for(let k=0;k<CORE;k++,i++){const l=lump[i],r=R*.42*Math.sqrt(l.u);put(i,x+Math.cos(l.a)*r,H+R*.26*(1-l.u)+R*.08,z+Math.sin(l.a)*r,R*.32*l.k*Math.min(1,t*5),hot);}
    for(let k=0;k<STEM;k++,i++){ // gambo: sale di continuo, largo in basso e sotto il cappello
      const l=lump[i],u=(l.u+t*.075)%1,w=(9+15*ease(t,5))*(.62+1.5*Math.pow(1-u,5)+.5*Math.pow(u,4));
      put(i,x+Math.cos(l.a+u*3)*w*.62,4+u*(H-R*.1),z+Math.sin(l.a+u*3)*w*.62,w*.72*l.k*Math.min(1,t*4)*Math.min(1,u*9+.35),Math.exp(-t/4.5)*(1.1-.6*u)+.12*(1-u)*Math.exp(-t/12));
    }
    for(let k=0;k<DUST;k++,i++){ // polvere che corre a terra
      const l=lump[i],r=(20+150*ease(t,2.6))*(.72+.34*l.u),s=(7+15*ease(t,3))*l.k*(1-step(t,9,20));
      put(i,x+Math.cos(l.a)*r,s*.35,z+Math.sin(l.a)*r,s*Math.min(1,t*4),.5*Math.exp(-t/.7));
    }
    mesh.visible=true;mesh.instanceMatrix.needsUpdate=heat.needsUpdate=true;mat.opacity=fade;
    ball.visible=t<1.5;ball.position.set(x,10+26*t,z);ball.scale.setScalar(14+66*ease(t,.45));soft.uniforms.uK.value=Math.max(0,1-t/1.5)**2;
    wave.visible=t<3;wave.position.set(x,1.4,z);wave.scale.setScalar(10+175*t);wave.material.opacity=.65*Math.max(0,1-t/3);
    halo.visible=t>.8&&t<7;halo.position.set(x,H*.66,z);halo.scale.setScalar(R*(.7+.13*t));halo.material.opacity=.34*step(t,.8,2)*(1-step(t,3.5,7));
    // Un solo lampo che si spegne; più tenue con "riduci movimento".
    const f=(reduced.matches?.3:.92)*(t<.12?1:Math.exp(-(t-.12)/.55));veil.hidden=f<.01;veil.style.opacity=f.toFixed(3);
  }
  // A piedi la camera guarda in basso: finché il fungo cresce e lo si ha davanti, l'inquadratura si alza da sola.
  let tilt=0;const dir=new T.Vector3();
  function look(camera,dt){
    let want=0;
    if(age>.4&&age<15){
      camera.getWorldDirection(dir);const dx=at.x-camera.position.x,dz=at.z-camera.position.z,d=Math.hypot(dx,dz)||1,front=(dir.x*dx+dir.z*dz)/(d*(Math.hypot(dir.x,dir.z)||1));
      if(front>.75){const top=Math.atan2((14+158*ease(age,4))*1.36-camera.position.y,d),half=T.MathUtils.degToRad(camera.fov/2);want=T.MathUtils.clamp(top-half*.84-Math.asin(dir.y),0,.6);}
    }
    tilt=T.MathUtils.damp(tilt,want,2.6,dt);if(tilt>.002)camera.rotateX(tilt);
  }
  return {look,start,prepare,frame,stop,get on(){return age>=0;}};
}
