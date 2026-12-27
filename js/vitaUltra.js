import * as T from "./vendor/three/three.module.js";
import {dressPerson,PERSON_K} from "./models3d.js?v=62";
import {GLTFLoader} from "./vendor/three/addons/loaders/GLTFLoader.js";

// Gli elementi di scena non entrano nella simulazione né nei salvataggi.
export function createStreetLife(scene,benches,terraces,shops,fx,map){
  const root=new T.Group();
  root.name="Vita di strada";scene.add(root);
  const people=[];
  function person(i){
    if(!people[i]){
      const g=new T.Group(); g.userData.streetWalker=true;g.userData.seated=i<10||i===16||i===17;
      dressPerson(g,i===16?3:i===17?8:(i*5+3)%14);
      root.add(g); people[i]=g;
    }
    return people[i];
  }
  const dummy=new T.Object3D();
  function batch(geo,material,n){
    const m=new T.InstancedMesh(geo,material,n);
    m.frustumCulled=false;root.add(m);return m;
  }
  function put(m,x,y,z,yaw,w,h,d,roll=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,yaw,roll,"YXZ");
    dummy.updateMatrix();m.setMatrixAt(m.count++,dummy.matrix);
  }
  const wings=batch(new T.ConeGeometry(1,1,3).rotateZ(Math.PI/2),new T.MeshBasicMaterial({color:0x263344}),32);
  const leaves=batch(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({color:0xac6c28,side:T.DoubleSide}),36);
  const cube=new T.BoxGeometry(),surface=(color,opacity=1)=>new T.MeshStandardMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1});
  const doors=batch(cube,surface(0x7394a2,.64),44),metal=batch(cube,surface(0x596168),24);
  const animals=batch(cube,surface(0x8e532e),38),black=batch(cube,surface(0x282528),22);
  const paper=batch(cube,surface(0xf0e3c9),12),tracks=batch(cube,surface(0x647288,.49),100);
  const runoff=batch(cube,surface(0x9ec8da,.47),48);
  const marks=[];
  // Cane al passo accanto a chi lo porta a spasso, gatto che si lava seduto: modelli con le ossa (crediti in assets/models/animali).
  const pets={};
  function pet(name,x,z,yaw,dt,speed){
    let a=pets[name];
    if(!a){
      a=pets[name]={group:new T.Group()};a.group.visible=false;root.add(a.group);
      new GLTFLoader().loadAsync(new URL("../assets/models/animali/"+name+".glb",import.meta.url).href).then(g=>{
        g.scene.scale.setScalar(name==="cane"?4.7:.082);
        g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});
        a.group.add(g.scene);a.mixer=new T.AnimationMixer(g.scene);a.play=a.mixer.clipAction(g.animations[0]);a.play.play();
      }).catch(e=>console.warn("Animale non caricato:",name,e));
    }
    a.group.visible=true;a.group.position.set(x,.38,z);a.group.rotation.y=yaw;
    if(a.mixer){a.play.timeScale=name==="cane"?(speed<1?0:Math.min(2.4,Math.max(.6,speed/3.4))):1;a.mixer.update(dt);}
  }
  function street(G,viewer,rain,night,peds,dt){
    const all=[doors,metal,animals,black,paper,tracks,runoff];
    for(const m of all)m.count=0;
    let shoppers=0;
    for(const a of fronts.slice(0,16)){
      const sn=Math.sin(a.yaw),cs=Math.cos(a.yaw),nx=sn*a.side,nz=cs*a.side;
      const phase=(t+a.seed%13)%16;
      const near=Math.hypot(viewer.x-a.x,viewer.y-a.z)<13;
      const open=near?1:1-T.MathUtils.smoothstep(Math.abs(phase-8),.9,1.8);
      const shut=night&&a.seed%4!==1;
      a.closed=T.MathUtils.damp(a.closed||0,+shut,2,dt);
      const height=5.96*a.closed;
      if(height>.05)put(metal,a.x+nx*.83,7-height/2,a.z+nz*.83,a.yaw,a.sw,height,.22);
      if(shut)continue;
      for(const s of [-1,1]){
        const slide=s*a.sw*(.16+.2*open);
        put(doors,a.x+nx*.65+cs*slide,3.8,a.z+nz*.65-sn*slide,a.yaw,a.sw*.31,5.8,.12);
      }
      if(shoppers<3&&Math.abs(phase-8)<2.6){
        const g=person(18+shoppers++),d=Math.abs(phase-8)*4;
        g.visible=d>1;g.scale.setScalar(.48);
        g.position.set(a.x+nx*d,.32,a.z+nz*d);g.rotation.y=a.yaw+(phase>8?-1:1)*a.side*Math.PI/2;
      }
    }
    let buses=0;
    for(const b of G.traffic){
      if(buses>=2||!(b.stopIn<0&&b.stopIn> -3.4)||window.taxi3d.trafficType(b)!=="bus"||Math.hypot(b.x-viewer.x,b.y-viewer.y)>240)continue;
      const sn=Math.sin(b.angle),cs=Math.cos(b.angle),f=-b.stopIn;
      const open=Math.min(1,f*3,(3.4-f)*3);
      if(!b.platform)for(const s of [-1,1]){
        const a=15.4+s*(.88+open*1.7);
        if(open>0)put(doors,b.x+cs*a-sn*4.05,4.6+(b.lift||0),b.y+sn*a+cs*4.05,-b.angle,1.72,6.2,.16);
      }
      const slot=buses++;
      if(b.platform){
        // Chi scende si sposta verso la pensilina prima dell'imbarco.
        const curb=Math.max(6,b.platform.offset-b.lat-2.7);
        for(let i=0;i<2;i++){
          const g=person(21+slot*2+i);
          const progress=T.MathUtils.smoothstep(f,i?1.64:.28,i?3.12:1.75);
          const outside=i?1-progress:progress;
          const d=4+(curb-4)*outside,a=15.4+(i?-3:3)*outside;
          g.visible=d>4.83;g.scale.setScalar(.52);
          g.userData.ground=.42;
          g.position.set(b.x+cs*a-sn*d,.44,b.y+sn*a+cs*d);
          g.rotation.y=-b.angle+(i?1:-1)*Math.atan2(curb-4,3);
        }
      }else{
        const g=person(21+slot),d=4+Math.abs(f-1.7)*5;
        g.userData.ground=0;
        g.visible=d>4.7;g.scale.setScalar(.52);g.position.set(b.x+cs*15.4-sn*d,.44,b.y+sn*15.4+cs*d);
        g.rotation.y=-b.angle+(f<1.7?1:-1)*Math.PI/2;
      }
    }
    for(const k in pets)pets[k].group.visible=false;
    let dog=false;
    for(const g of peds){
      const pd=g.userData.ped;
      if(!g.visible||!pd||pd.down||Math.hypot(pd.x-viewer.x,pd.y-viewer.y)>160)continue;
      if(!dog&&!g.userData.umbrella&&!map.pointInZTL(pd.x,pd.y)&&Math.hypot(pd.x-8250,pd.y-6750)>2700){ // cani solo in periferia
        dog=true;const a=pd.angle+.48,d=4.4;
        pet("cane",pd.x+d*Math.cos(a),pd.y+d*Math.sin(a),-pd.angle,dt,pd.pause>0?0:pd.sp*(pd.go??1));
        put(black,pd.x+d*.5*Math.cos(a),2.55,pd.y+d*.5*Math.sin(a),-a,d*.95,.05,.05,-.36);
      }
      if(snow.visible&&(!pd.print||Math.hypot(pd.x-pd.print.x,pd.y-pd.print.y)>2.35)){
        const side=pd.print?.side===1?-1:1;
        marks.push(pd.print={x:pd.x,y:pd.y,angle:pd.angle,side,t});
      }
    }
    while(marks.length&&(marks.length>100||t-marks[0].t>11||!snow.visible))marks.shift();
    for(const m of marks)put(tracks,m.x-.47*m.side*Math.sin(m.angle),.69,m.y+.47*m.side*Math.cos(m.angle),-m.angle,1.15,.016,.42);
    if(fronts.length){
      const a=fronts[0],x=a.x+Math.sin(a.yaw)*a.side*4,z=a.z+Math.cos(a.yaw)*a.side*4;
      pet("gatto",x,z,a.yaw+.6,dt,0);
    }
    const r=map.nearestRoad(viewer.x,viewer.y);
    if(r){
      const cs=Math.cos(r.angle),sn=Math.sin(r.angle);
      for(let j=0;j<4;j++){
        const a=(t*4+j*47)%120-60,d=r.w*.53*(j%2?1:-1);
        put(paper,r.x+a*cs-d*sn,.54+.73*Math.max(0,Math.sin(t*2+j)),r.y+a*sn+d*cs,t+j,.42,.03,.3,.44*Math.sin(j+t*4));
      }
      if(rain>.14)for(const s of [-1,1])for(let j=0;j<24;j++){
        const a=(j*4+t*11)%96-48,d=s*r.w*.47;
        put(runoff,r.x+a*cs-d*sn,.33,r.y+a*sn+d*cs,-r.angle,3.38,.022,rain*(.72+.24*Math.cos(t+j)));
      }
    }
    for(const m of all)if(m.count)m.instanceMatrix.needsUpdate=true;
  }
  const flakes=new Float32Array(2800*3),snowGeo=new T.BufferGeometry();
  snowGeo.setAttribute("position",new T.BufferAttribute(flakes,3));
  const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xf5fbff,size:.24,transparent:true,opacity:.83,depthWrite:false}));
  snow.frustumCulled=false;root.add(snow);
  // max(…,0.): ai bordi, con l’antialiasing hardware, strength può uscire sotto zero e pow darebbe un valore non valido (schermo nero col bloom).
  const haze=new T.ShaderMaterial({
    side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{density:{value:0},mistTime:{value:0},mist:{value:0}},
    // Bordi sfumati secondo l'angolo di vista: da dietro il fascio non diventa un disco attorno al taxi.
    vertexShader:`varying float strength;varying vec3 vN,vV;
      void main(){
        strength=uv.y;
        #include <begin_vertex>
        #include <project_vertex>
        vV=-mvPosition.xyz;
        #ifdef USE_INSTANCING
          vN=normalMatrix*mat3(instanceMatrix)*normal;
        #else
          vN=normalMatrix*normal;
        #endif
      }`,
    fragmentShader:`varying float strength;varying vec3 vN,vV;uniform float density,mistTime,mist;
      void main(){
        float edge=smoothstep(.12,.9,abs(dot(normalize(vN),normalize(vV))));
        float bank=sin(strength*14.+mistTime*.8)*sin(strength*8.-mistTime*.44);
        gl_FragColor=vec4(1.,.91,.73,density*edge*pow(max(strength,0.),2.4)*(1.+mist*.21*bank));
      }`
  });
  const beams=batch(new T.CylinderGeometry(.63,12,65,24,1,true).rotateZ(Math.PI/2),haze,2);
  const cloth=new T.PlaneGeometry(1,1,12,2).translate(0,-.5,0);
  const fabric=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.92});
  fabric.onBeforeCompile=s=>{
    s.vertexShader="varying vec2 vCloth;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvCloth=uv;");
    s.fragmentShader="varying vec2 vCloth;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      diffuseColor.rgb=mix(vec3(.39,.036,.022),vec3(.96,.84,.6),step(.5,fract(vCloth.x*7.)));
      diffuseColor.rgb*=.72+.28*vCloth.y;`);
  };
  const shades=batch(cloth,fabric,36);
  const flagGeo=new T.PlaneGeometry(1,1,16,2).translate(.5,0,0);
  const tricolore=new T.MeshBasicMaterial({side:T.DoubleSide});
  tricolore.onBeforeCompile=s=>{
    s.vertexShader="varying float vFlag;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvFlag=uv.x;");
    s.fragmentShader="varying float vFlag;\n"+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      diffuseColor.rgb=vFlag<.333?vec3(.01,.26,.12):vFlag<.667?vec3(.87):vec3(.6,.015,.025);`);
  };
  const flags=batch(flagGeo,tricolore,12);
  const pole=batch(new T.CylinderGeometry(.065,.065,1,6),new T.MeshStandardMaterial({color:0x75797c}),12);
  function flutter(geo,t,flag){
    const {position,uv}=geo.attributes;
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      position.setZ(i,(flag?u:.24*(1-v))*Math.sin(11*u-4*t+v)*.19);
    }
    position.needsUpdate=true;
    if(!flag)geo.computeVertexNormals();
  }
  let t=0,lastCall,wasInside=false,door=0,emit=0,horn=0,lastSpeed=0,brace=0;
  addEventListener("taxi-horn",()=>{horn=1.2;});
  const nearby=(a,b,r)=>(a.x-b.x)**2+(a.z-b.y)**2<r*r;
  const seats=[],fronts=[];
  let refresh=0;
  function frame(dt,G,weather,rain,peds,night){
    const p=G.player,c=G.call, speed=Math.abs(p.speed||0),cold=weather==="snow"||weather==="fog";
    t+=dt;horn=Math.max(0,horn-dt);
    haze.uniforms.density=weather==="fog" ? .23 : cold ? .15 : night ? .05+.06*rain : 0;
    haze.uniforms.mistTime.value=t;
    haze.uniforms.mist.value=weather==="fog"&&window.taxi3d?.quality==="extreme"?1:0;
    beams.count=0;
    if(!G.onFoot&&G.run?.free?.ride!=="bike"&&haze.uniforms.density>0){
      for(const side of [-2.4,2.4])put(beams,p.x+41*Math.cos(p.angle)-side*Math.sin(p.angle),
        2.45+(p.lift||0),p.y+41*Math.sin(p.angle)+side*Math.cos(p.angle),-p.angle,1,.53,1,-.016);
      beams.instanceMatrix.needsUpdate=true;
    }
    for(const g of people)if(g)g.visible=false;
    for(const m of [wings,leaves,shades,flags,pole])m.count=0;
    snow.visible=weather==="snow";
    if(snow.visible){
      for(let i=0;i<flakes.length;i+=3){
        flakes[i]=p.x+T.MathUtils.euclideanModulo(i*32.373+t*3-p.x,178)-89+Math.sin(i+t);
        flakes[i+1]=T.MathUtils.euclideanModulo(i*23.193-t*(6+i%7),87);
        flakes[i+2]=p.y+T.MathUtils.euclideanModulo(i*47.731-p.y,178)-89+Math.cos(i+t*.8);
      }
      snowGeo.attributes.position.needsUpdate=true;
    }
    if(!night && rain<.5 && !snow.visible){
      for(let i=0;i<12;i++){
        const a=t*.135+i*.095,r=85+i%4*10;
        for(const s of [-1,1]){
          const flap=.54*Math.sin(t*7+i);
          put(wings,Math.floor(p.x/500)*500+250+r*Math.cos(a)+s*Math.cos(a)*1.3,
            94+Math.sin(a*4)*9+i%3*3+flap,Math.floor(p.y/500)*500+250+r*Math.sin(a)+s*Math.sin(a)*1.3,
            -a,2.7,.095,.55,s*flap);
        }
      }
      if(speed>24&&!G.onFoot)for(let i=0;i<26;i++){
        const f=(t*1.35+i*.618)%1,s=i%2?1:-1,k=5+f*(12+i%9),l=s*(3+f*10);
        put(leaves,p.x-k*Math.cos(p.angle)-l*Math.sin(p.angle),.5+(p.lift||0)+Math.sin(f*Math.PI)*(1+i%4),
          p.y-k*Math.sin(p.angle)+l*Math.cos(p.angle),i+f*8,.42,.23,1,f*12);
      }
    }
    if(!G.onFoot && G.state==="playing" && (cold || rain>.15)){
      emit+=dt*(cold?5:Math.min(38,speed*.3)*rain);
      while(emit>=1){
        emit--;
        const d=cold?9:5,l=cold?2:(Math.random()<.5?3:-3);
        fx.emitSmoke(p.x-d*Math.cos(p.angle)-l*Math.sin(p.angle),.95+(p.lift||0),p.y-d*Math.sin(p.angle)+l*Math.cos(p.angle),
          {size:cold?1.2:1.9,grow:2.6,life:cold?1.3:.52,up:cold?3:6,spread:3,color:"#d7e5ef",opacity:cold ? .24 : .36});
      }
    }
    const viewer=G.onFoot && window.taxi3d?.foot || p;
    if((refresh-=dt)<=0 || !root.visible){
      refresh=.4;seats.length=fronts.length=0;
      for(const list of [terraces,benches])for(const a of list)if(nearby(a,viewer,190))seats.push(a);
      for(const a of shops)if(nearby(a,viewer,230))fronts.push(a);
    }
    for(let i=0;i<Math.min(10,seats.length);i++){
      const a=seats[i],g=person(i);
      g.visible=true;g.userData.seated=true;
      g.position.set(a.x,a.y-1.82,a.z);g.rotation.y=a.yaw;g.scale.setScalar(.52);
      g.userData.cheer=.44*Math.max(0,Math.sin(t*1.45+i));
    }
    flutter(cloth,t,false);flutter(flagGeo,t,true);
    for(const a of fronts){
      const sn=Math.sin(a.yaw),cs=Math.cos(a.yaw);
      if(a.seed%5===1 && flags.count<12){
        const x=a.x+cs*3,z=a.z-sn*3;
        put(pole,x,10,z,a.yaw,1,6,1);
        put(flags,x,11.56,z,a.yaw-Math.PI/2,4.7,2.8,4);
      }
    }
    street(G,viewer,rain,night,peds,dt);
    let companions=0;
    for(let i=0;i<peds.length;i++){
      const g=peds[i],pd=g.userData.ped;
      if(!g.visible||!pd)continue;
      const d=Math.hypot(pd.x-p.x,pd.y-p.y);
      g.userData.look=pd.crossing&&!pd.crossing.walking ? .92*Math.sin(pd.crossing.wait*6):pd.pause>0&&pd.pause<1.6 ? .81*Math.sin(pd.pause*4) : 0;
      g.userData.ground=pd.down?0:.28;
      if(!g.userData.chatting&&!(pd.hello>0))g.userData.greet=0;
      g.userData.guard=0;
      g.userData.react=pd.react>0?1:!G.onFoot && d<70 && (horn>0 || (speed>50 && d<34))?
        T.MathUtils.clamp(Math.sin(Math.atan2(p.y-pd.y,p.x-pd.x)-pd.angle),-1,1):0;
      g.userData.activity=pd.film>0?"read":pd.calling>0?"call":!g.userData.chatting && !g.userData.umbrella && !pd.down && pd.pause>0 && i%3!==0 ? ["","read","call","smoke"][i%4]:"";
      if(i%6!==1||g.userData.chatting||companions>=5||d>180||pd.down||pd.crossing)continue;
      const x=pd.x-Math.sin(pd.angle)*3.25,z=pd.y+Math.cos(pd.angle)*3.25;
      if(map.collideBuildings(x,z,1)||Math.hypot(x-p.x,z-p.y)<9)continue;
      const mate=person(10+companions++);mate.visible=true;
      mate.position.set(x,.35,z);mate.rotation.y=g.rotation.y;mate.scale.setScalar(PERSON_K*.95);
      mate.userData.greet=0;
      mate.userData.guard=0;
      if(pd.pause>0&&!g.userData.chatting&&!g.userData.umbrella&&!g.userData.activity){
        const hello=Math.min(1,pd.pause*3);
        g.rotation.y-=hello*Math.PI/2;mate.rotation.y+=hello*Math.PI/2;
        g.userData.greet=hello*(1.12+.32*Math.sin(t*5));
        mate.userData.greet=hello*(1.12-.32*Math.sin(t*5));
        if(pd.pause>2.5&&pd.pause<4.5){
          const hug=Math.sin((pd.pause-2.5)*Math.PI*.5);
          mate.position.lerp(g.position,.48*hug);mate.userData.guard=g.userData.guard=hug;
        }else mate.userData.guard=g.userData.guard=0;
      }
    }
    const carrying=c?.phase==="carrying";
    if(carrying && !wasInside && lastCall===c && !G.onFoot)door=1.5;
    if(!carrying && wasInside && !G.onFoot && G.state==="playing" && lastCall?.dest &&
      Math.hypot(lastCall.dest.x-p.x,lastCall.dest.y-p.y)<55)door=1.5;
    wasInside=carrying;lastCall=c;door=Math.max(0,door-dt*(speed>30?2:1));
    const body=window.taxi3d?.taxi.userData.body;
    if(body&&!G.onFoot){
      brace=T.MathUtils.damp(brace,lastSpeed-speed>dt*100 ? .62 : 0,9,dt);lastSpeed=speed;
      for(const i of [16,17]){
        const g=person(i),driver=i===16;
        if(g.parent!==body)body.add(g);
        g.visible=driver||(carrying&&(door<.4||speed>=25));
        if(!driver&&window.taxi3d?.quality==="extreme"&&door>0&&speed<25)
          g.visible=carrying?door<=.36:door>=1.14;
        g.position.set(driver?1.26:-2.34,1.55,driver?-1.67:1.75);
        g.scale.setScalar(.45);g.rotation.y=0;
        g.userData.role=driver?"driver":"passenger";
        g.userData.look=driver?-.42*p.steer+.64*Math.pow(Math.max(0,Math.sin(t*.85)),16):-.64+.37*Math.sin(t*.9);
        g.userData.brace=driver?brace*.29:brace;
      }
    }
    if(c && ["pickup","calling"].includes(c.phase) && Math.hypot(c.pickup.x-p.x,c.pickup.y-p.y)<300){
      const g=person(15);g.visible=true;g.scale.setScalar(PERSON_K);
      g.userData.brace=0;g.userData.ground=.38;g.userData.greet=0;
      g.position.set(c.pickup.x,.4,c.pickup.y);g.rotation.y=-Math.atan2(p.y-g.position.z,p.x-g.position.x);g.userData.pose="Wave";
    }
    if(door>0 && speed<25){
      const f=carrying?door/1.5:1-door/1.5,l=3.2+f*6;
      const g=person(15);g.visible=f>.24;g.scale.setScalar(.45+.1*f);
      g.userData.brace=.66*(1-f);
      if(window.taxi3d?.quality==="extreme"){
        const bend=1-T.MathUtils.smoothstep(f,.21,.65);
        g.userData.brace=bend*.94;
        g.userData.ground=.38+bend*.84+(p.lift||0);
        g.userData.greet=.8*Math.sin(f*Math.PI);
      }else{g.userData.ground=.38;g.userData.greet=0;}
      g.position.set(p.x-2*Math.cos(p.angle)-l*Math.sin(p.angle),.4+(p.lift||0),p.y-2*Math.sin(p.angle)+l*Math.cos(p.angle));
      g.rotation.y=-p.angle+(carrying?1:-1)*Math.PI/2;
      if(window.taxi3d?.quality==="extreme")g.rotation.y+=T.MathUtils.smoothstep(.6-f,0,.4)*(carrying?-1:1)*1.12;
      g.userData.pose="Interact";
    }
    for(const m of [wings,leaves,shades,flags,pole])if(m.count)m.instanceMatrix.needsUpdate=true;
    return Math.min(1,Math.sin(Math.PI*door/1.5)*1.6);
  }
  return {root,frame,hide(){for(const i of [16,17])if(people[i])people[i].visible=false;}};
}
