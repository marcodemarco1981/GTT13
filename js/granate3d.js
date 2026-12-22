// Bombe a mano e molotov: traiettoria mostrata prima del lancio, rimbalzi, spoletta, e fuoco che si propaga.
// Le quote sono "piane" (senza il colle), come in razzi3d.js: "ground" aggiunge il rilievo dove serve.
export const THROWN=6;
const GRAVITY=62,SPEED=94,FUSE=2.6,BURN=14;
export function granate({T,scene,G,game,fx,foot,items,quad,glowMap,ground,cast,normalOf,touched,explode,scorch,wreckWall,parkedCars,heatParked,flammable,char,crush,smoking,onFire}){
  const mobile=!!window.TAXI_TOUCH,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V(0,1,0);
  const FLYING=3,make={6:items.grenade,7:items.molotov};
  const pool=[6,7].flatMap(kind=>Array.from({length:FLYING},()=>{
    const g=make[kind]();g.visible=false;g.name=kind===6?"Bomba a mano":"Molotov";g.scale.setScalar(kind===6?.72:.85);scene.add(g);
    return {kind,g,on:false,pos:V(),vel:V(),axis:V(1,0,0),spin:0,angle:0,age:0,rest:false,puff:0};
  }));
  const a=V(),b=V(),n=V(),q=new T.Quaternion(),o=new T.Object3D();
  // ---------- traiettoria ----------
  const DOTS=26,dots=new T.InstancedMesh(new T.SphereGeometry(.24,8,6),new T.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:.8,depthWrite:false,depthTest:false,toneMapped:false}),DOTS);
  dots.name="Traiettoria";dots.frustumCulled=false;dots.visible=false;dots.renderOrder=7;scene.add(dots);
  const mark=new T.Mesh(new T.RingGeometry(.82,1,40),new T.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.85,depthWrite:false,depthTest:false,side:T.DoubleSide,toneMapped:false}));
  mark.name="Punto di arrivo";mark.visible=false;mark.renderOrder=7;scene.add(mark);
  let previewAt=0;
  function preview(from,vel,kind,dt){
    if(!from){dots.visible=mark.visible=false;previewAt=0;return;}
    if((previewAt-=dt)>0)return;previewAt=.07;
    const p=from.clone(),v=vel.clone(),h=.075,points=[];let end=null,normal=UP;
    const chord=p.clone();
    for(let i=0;i<44&&!end;i++){
      const y0=p.y;v.y-=GRAVITY*h;p.addScaledVector(v,h);
      if(p.y<.3){p.lerp(a.copy(p).addScaledVector(v,-h),(.3-p.y)/Math.max(.01,y0-p.y));p.y=.3;end=p.clone();}
      points.push(p.clone());
      // Un solo raggio ogni quattro passi: basta per fermare l'arco sui muri.
      if(i%4===3||end){
        b.copy(p).sub(chord);const l=b.length(),hit=l>.1&&cast(chord,b.divideScalar(l),l);
        if(hit){end=hit.point.clone();normal=normalOf(hit);while(points.length&&points.at(-1).distanceTo(chord)>hit.distance)points.pop();points.push(end);}
        chord.copy(p);
      }
    }
    let k=0;
    for(let i=0;i<points.length&&k<DOTS;i+=Math.max(1,Math.ceil(points.length/DOTS))){
      o.position.copy(points[i]);o.scale.setScalar(.65+.55*i/points.length);o.updateMatrix();dots.setMatrixAt(k++,o.matrix);
    }
    dots.count=k;dots.instanceMatrix.needsUpdate=true;dots.visible=true;
    mark.visible=!!end;
    if(end){mark.position.copy(end).addScaledVector(normal,.25);mark.lookAt(a.copy(mark.position).add(normal));mark.scale.setScalar(kind===6?5:7);}
  }
  // ---------- lancio ----------
  const velocity=(angle,pitch)=>{const p=Math.min(1.25,pitch+.3);return V(Math.cos(angle)*Math.cos(p),Math.sin(p),Math.sin(angle)*Math.cos(p)).multiplyScalar(SPEED);};
  function launch(kind,from,vel){
    const m=pool.find(m=>m.kind===kind&&!m.on);if(!m)return false;
    Object.assign(m,{on:true,age:0,rest:false,angle:0,spin:kind===6?9:7,puff:0});
    m.pos.copy(from);m.vel.copy(vel);m.axis.set(-vel.z,0,vel.x).normalize();m.g.visible=true;
    game.audio._noise?.(.22,.1,"bandpass",620);
    return true;
  }
  function burst(m,normal){
    m.on=false;m.g.visible=false;
    if(m.kind===7)return ignite(m.pos,normal);
    explode(m.pos,m.pos.y<2.5?UP.clone():normal,.85);
    // Vicino a una facciata i danni si vedono anche sul muro.
    const wall=GameMap.collideBuildings(m.pos.x,m.pos.z,11);
    if(wall&&m.pos.y<12){const d=11-wall.push;if(d>0)wreckWall(V(m.pos.x-wall.nx*d,m.pos.y+4,m.pos.z-wall.ny*d),V(wall.nx,0,wall.ny));}
  }
  function fly(m,dt){
    m.age+=dt;
    if(m.kind===6&&m.age>FUSE)return burst(m,null);
    if(m.age>9){m.on=false;m.g.visible=false;return;}
    if(!m.rest){
      m.vel.y-=GRAVITY*dt;b.copy(m.vel);const l=b.length()*dt;b.normalize();
      const hit=l>.02?cast(m.pos,b,l+.35):null;let normal=null;
      if(hit){normal=normalOf(hit);m.pos.copy(hit.point).addScaledVector(normal,.4);}
      else m.pos.addScaledVector(m.vel,dt);
      if(m.pos.y<.55){m.pos.y=.55;normal=UP;}
      const body=!normal&&touched(m.pos,m.age);
      if(m.kind===7&&(normal||body&&m.age>.12))return burst(m,normal);
      if(body&&m.age>.12&&!m.bumped){m.bumped=true;m.vel.x*=-.3;m.vel.z*=-.3;m.vel.y=Math.abs(m.vel.y)*.3+5;}
      if(!body)m.bumped=false;
      if(normal){
        const s=m.vel.dot(normal),hard=Math.abs(s);
        m.vel.addScaledVector(normal,-1.42*s).multiplyScalar(normal.y>.7?.66:.8);m.spin*=.75;
        if(hard>12&&!game.audio.mix?.effect("hit",Math.min(.16,hard*.002),{x:m.pos.x,y:m.pos.z}))game.audio.thud?.(.12);
        if(normal.y>.7&&Math.abs(m.vel.y)<7){m.vel.y=0;if(Math.hypot(m.vel.x,m.vel.z)<4)m.rest=true;}
      }
      m.angle+=m.spin*dt;
    }
    m.g.position.copy(m.pos);m.g.quaternion.setFromAxisAngle(m.axis,m.angle);
    if(m.kind===7){
      items.flicker(m.g,m.age);
      if((m.puff-=dt)<=0){m.puff=.05;fx.emitSmoke(m.pos.x,m.pos.y,m.pos.z,{size:.7,grow:3,life:.6,up:3,spread:1.5,color:"#3a3432",opacity:.45});fx.emitSparks(m.pos.x,m.pos.y,m.pos.z,1,0,0,9);}
    }else if(m.age>FUSE-1&&(m.puff-=dt)<=0){m.puff=.09;fx.emitSmoke(m.pos.x,m.pos.y+.6,m.pos.z,{size:.35,grow:3,life:.5,up:4,spread:1,color:"#cfcac0",opacity:.5});}
  }
  // ---------- fuoco ----------
  const TONGUES=mobile?4:8,flame=()=>{const m=quad(4);m.uniforms.flame.value=1;m.uniforms.cool.value=.3;m.name="Fiamma";return m;};
  const fires=Array.from({length:mobile?2:4},()=>{
    const glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glowMap,color:0xff7a28,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
    glow.rotation.x=-Math.PI/2;glow.visible=false;glow.renderOrder=2;scene.add(glow);
    return {on:false,x:0,z:0,age:0,life:BURN,r:0,tick:0,smoke:0,sound:0,wall:null,glow,tongues:Array.from({length:TONGUES},(_,i)=>({m:flame(),a:i*2.4,d:Math.sqrt((i+.35)/TONGUES),k:.8+(i*7%5)*.12}))};
  });
  // Fiamme singole: su siepi, staccionate, cespugli e sul muro colpito.
  const singles=Array.from({length:mobile?4:14},()=>({m:flame(),on:false,prop:null,x:0,y:0,z:0,h:5,t:0,life:0,spread:0,hot:0})),ashes=[];
  let fireAt=0,time=0;
  function single(x,y,z,h,life,prop=null){
    const s=singles.find(s=>!s.on);if(!s)return false;
    Object.assign(s,{on:true,prop,x,y,z,h,life,t:0,spread:1.6+Math.random()*2.2});if(prop)prop.burning=true;return true;
  }
  function ignite(p,normal){
    const side=normal&&Math.abs(normal.y)<.6?normal:null,x=p.x+(side?side.x*3:0),z=p.z+(side?side.z*3:0);
    // Sopra un fuoco già acceso si ravviva quello, senza sprecarne un altro.
    let f=fires.find(f=>f.on&&Math.hypot(f.x-x,f.z-z)<7);
    if(f)f.age=Math.min(f.age,1.2);
    else{
      f=fires.find(f=>!f.on)||fires[fireAt++%fires.length];
      const rain=/rain|storm/.test(window.taxi3d?.weatherMode||"");
      Object.assign(f,{on:true,x,z,age:0,life:rain?BURN*.55:BURN,tick:0,smoke:0,sound:0});
      for(const t of f.tongues)t.m.uniforms.seed.value=Math.random()*20;
    }
    scorch(V(x,.32,z),UP,26);
    if(side){scorch(p,side,15);single(p.x+side.x*1.2,p.y,p.z+side.z*1.2,7,5.5);}
    const where={x,y:z};
    if(!game.audio.mix?.effect("glass",.5,where))game.audio._noise(.25,.3,"highpass",2600);
    game.audio._noise?.(.7,.28,"lowpass",520,.9,.04);
    fx.emitDebris(x,Math.max(1,p.y),z,mobile?6:14,"#7d9a58",0,0,26,true);fx.emitSparks(x,Math.max(1.5,p.y),z,mobile?12:34,0,0,46);
    for(let i=0;i<(mobile?3:6);i++)fx.emitSmoke(x,3,z,{size:4,grow:3,life:1.6,up:12,spread:14,color:"#2b2725",opacity:.6,wind:true});
    scare(x,z,95);onFire(where);
  }
  function scare(x,z,r){
    for(const pd of G.peds){
      if(pd.down>0||Math.hypot(pd.x-x,pd.y-z)>r)continue;
      pd.pause=0;pd.chat=null;pd.sp=27+Math.random()*4;pd.fright=4;pd.react=1;
      if((pd.x-x)*Math.cos(pd.angle)+(pd.y-z)*Math.sin(pd.angle)<0)pd.dir*=-1;
    }
    window.taxi3d?.bars?.crowd.blast?.(x,z,0,r);
  }
  function harm(f,dt){
    const {x,z,r}=f,p=G.player,s=G.run?.free;
    // Chi cammina nel fuoco si scotta; il taxi e le auto si rovinano finché restano lì.
    if(s&&!s.down&&G.onFoot&&!foot.inside&&!(s.jump>0)&&Math.hypot(foot.x-x,foot.y-z)<r*.85){
      s.health=Math.max(0,s.health-9);s.wounds=1;game.flash?.("red",160);
      if(!s.health){s.down=3;s.crouch=false;game.toast("Ustionato · a terra","bad");}
    }
    if(Math.hypot(p.x-x,p.y-z)<r+4)p.dmg=Math.min(1,(p.dmg||0)+.05);
    for(const car of heatParked(x,z,r+5,dt))explode(V(car.x,2.4,car.z),UP.clone(),.8);
    for(const c of [...G.traffic,...G.rivals]){
      const dx=x-c.x,dz=z-c.y,d=Math.hypot(dx,dz);
      if(d<r+4){c.heat=(c.heat||0)+dt;if(c.heat>1.4&&!c.burnt){c.burnt=true;c.blast=Math.max(c.blast||0,9);c.stun=Math.max(c.stun||0,9);if(!smoking.includes(c))smoking.push(c);}}
      else if(d<r+34&&dx*Math.cos(c.angle)+dz*Math.sin(c.angle)>0)c.halt=Math.max(c.halt||0,.7);   // le altre auto si fermano prima
    }
    for(const pd of G.peds)if(!(pd.down>0)&&!(pd.fright>1)&&Math.hypot(pd.x-x,pd.y-z)<r+16){scare(x,z,r+20);break;}
    if(f.age>.8&&f.age<f.life-2)for(const a of flammable(x,z,r+1))if(Math.random()<.3)single(a.x,0,a.z,Math.min(11,a.h*.9+2.5),6,a);
  }
  function tongue(m,x,y,z,w,h,alpha){
    m.visible=alpha>.01;if(!m.visible)return;
    m.scale.set(w,h,1);m.position.set(x,y+h*.42+ground(x,z),z);m.uniforms.time.value=time;m.uniforms.alpha.value=alpha;
  }
  const step=T.MathUtils.smoothstep;
  function frame(dt){
    time+=dt;
    for(const m of pool)if(m.on)fly(m,dt);
    for(const f of fires){
      if(!f.on)continue;
      f.age+=dt;
      if(f.age>f.life){f.on=false;f.glow.visible=false;for(const t of f.tongues)t.m.visible=false;continue;}
      const grow=1-Math.exp(-f.age*3.2),fade=1-step(f.age,f.life-3.5,f.life);f.r=11.5*grow*(.55+.45*fade);
      for(const t of f.tongues){
        const w=(7.5*t.k)*(.45+.55*grow)*(.5+.5*fade),h=w*(1.35+.22*Math.sin(time*7+t.a*3)),d=f.r*.72*t.d,spin=t.a+Math.sin(time*.8+t.a)*.12;
        tongue(t.m,f.x+Math.cos(spin)*d,.1,f.z+Math.sin(spin)*d,w,h*(1.25-.5*t.d),fade*Math.min(1,f.age*5));
      }
      f.glow.visible=true;f.glow.position.set(f.x,.5,f.z);f.glow.scale.setScalar(f.r*4.2);f.glow.material.opacity=(.42+.09*Math.sin(time*19)+.05*Math.sin(time*37))*fade;
      if((f.smoke-=dt)<=0){f.smoke=mobile?.32:.16;const s=Math.random()*6.28,d=Math.random()*f.r*.6;fx.emitSmoke(f.x+Math.cos(s)*d,7,f.z+Math.sin(s)*d,{size:4,grow:3.4,life:2.6,up:14,spread:5,color:Math.random()<.6?"#221f1e":"#3d3835",opacity:.5*fade,wind:true});
        if(!mobile||Math.random()<.4)fx.emitSparks(f.x+Math.cos(s)*d,3,f.z+Math.sin(s)*d,1,0,0,16);}
      if((f.sound-=dt)<=0){f.sound=2.4;if(Math.hypot(foot.x-f.x,foot.y-f.z)<160)game.audio.mix?.effect("fire",.26*fade,{x:f.x,y:f.z},"world");}
      if((f.tick-=dt)<=0){f.tick=.4;harm(f,.4);}
    }
    for(const s of singles){
      if(!s.on)continue;
      s.t+=dt;const fade=Math.min(1,s.t*2.5)*(1-step(s.t,s.life-1.6,s.life));
      tongue(s.m,s.x,s.y,s.z,s.h*.72,s.h*(1.05+.12*Math.sin(time*9+s.x)),fade);
      if(Math.random()<dt*(mobile?1.5:4))fx.emitSmoke(s.x,s.y+s.h*.8,s.z,{size:2.4,grow:3,life:1.8,up:11,spread:4,color:"#2b2725",opacity:.42,wind:true});
      // La fiamma passa alla siepe o alla staccionata accanto.
      if(s.prop&&s.t>s.spread){s.spread=Infinity;const next=flammable(s.x,s.z,8.5)[0];if(next)single(next.x,0,next.z,Math.min(11,next.h*.9+2.5),6,next);}
      if(s.t>s.life){s.on=false;s.m.visible=false;if(s.prop){char(s.prop);scorch(V(s.x,.32,s.z),UP,9);ashes.push({prop:s.prop,t:1.6});}}
    }
    for(let i=ashes.length-1;i>=0;i--)if((ashes[i].t-=dt)<=0){crush(ashes[i].prop);ashes.splice(i,1);}
  }
  function clear(){
    preview(null);ashes.length=0;
    for(const m of pool){m.on=false;m.g.visible=false;}
    for(const f of fires){f.on=false;f.glow.visible=false;for(const t of f.tongues)t.m.visible=false;}
    for(const s of singles){s.on=false;s.m.visible=false;}
  }
  // Prepara gli shader: un fotogramma con le fiamme minuscole.
  function warm(on,x,z){for(const m of [fires[0].tongues[0].m,singles[0].m]){m.visible=on;m.scale.setScalar(.001);m.position.set(x,3,z);}for(const m of [pool[0].g,pool[FLYING].g]){m.visible=on;m.position.set(x,-6,z);}}
  // Il fuoco più vicino alla camera illumina la scena (Ultra ed Extreme).
  function light(x,z){let best=null,d=260;for(const f of fires)if(f.on){const l=Math.hypot(f.x-x,f.z-z);if(l<d){d=l;best=f;}}return best&&{x:best.x,z:best.z,power:1.5*(.8+.2*Math.sin(time*23)+.12*Math.sin(time*41))*Math.min(1,(best.life-best.age)/3)};}
  return {preview,launch,velocity,frame,clear,warm,light,flame:(x,y,z,h,life)=>single(x,y,z,h,life),get burning(){return fires.filter(f=>f.on).length+singles.filter(s=>s.on).length;},get flying(){return pool.filter(m=>m.on).length;}};
}
