import * as T from "./vendor/three/three.module.js";
import {dressPerson,PERSON_K} from "./models3d.js?v=42";
import {dressCar} from "./cars3d.js?v=22";
import {company} from "./palco.js?v=1";

// Elementi locali: i lotti vengono riempiti solo nei dintorni del giocatore.
// Non aggiungiamo ostacoli alle strade o alle aree delle missioni.
export function createExtreme(scene,stores,map,bars,roadDetails){
  const root=new T.Group(),interior=new T.Group();
  root.name="Extreme · Udine";scene.add(root);bars.barScene.add(interior);
  const temp=new T.Object3D(),color=new T.Color(),cube=new T.BoxGeometry();
  function batch(parent,geometry,n,material=new T.MeshStandardMaterial({roughness:.72})){
    const m=new T.InstancedMesh(geometry,material,n);
    m.count=0;m.frustumCulled=false;m.receiveShadow=true;parent.add(m);
    return m;
  }
  function put(m,tint,x,y,z,w,h,d,yaw=0,roll=0,pitch=0){
    if(m.count>=m.instanceMatrix.count)return;
    temp.position.set(x,y,z);temp.rotation.set(pitch,yaw,roll,"YXZ");temp.scale.set(w,h,d);
    temp.updateMatrix();m.setMatrixAt(m.count,temp.matrix);m.setColorAt(m.count++,color.set(tint));
  }
  function sync(...meshes){
    for(const m of meshes){
      m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  }
  const hard=batch(root,cube,8200),plants=batch(root,new T.IcosahedronGeometry(.5,0),1850);
  // Frutta del mercato: sfere lisce, con picciolo e foglia.
  const fruit=batch(root,new T.SphereGeometry(.5,14,10),260,new T.MeshStandardMaterial({roughness:.42}));
  const lights=batch(root,new T.SphereGeometry(.5,7,5),700,new T.MeshBasicMaterial({toneMapped:false}));
  const iron=batch(root,new T.TorusGeometry(1.65,.072,5,28).rotateX(Math.PI/2),180,new T.MeshStandardMaterial({metalness:.69,roughness:.41}));
  const litter=batch(root,new T.CircleGeometry(.5,5).rotateX(-Math.PI/2),1800);
  const cones=batch(root,new T.CylinderGeometry(.13,.96,2.52,10),80);
  const holes=batch(root,new T.CircleGeometry(.5,11).rotateX(-Math.PI/2),70);
  const roadworks=batch(root,cube,750);
  const tracks=batch(root,cube,700,new T.MeshStandardMaterial({transparent:true,opacity:.46,depthWrite:false}));
  const moving=batch(root,cube,480),beacons=batch(root,cube,124,new T.MeshBasicMaterial());
  const ruts=[],past=new WeakMap(),crowd=[];
  const show=company(root);
  const events=["Stadio Friuli","Piazza Primo Maggio","Ospedale S. M. della Misericordia"].map(n=>map.locs.find(l=>l.name===n));
  const ambulance=new T.Group();ambulance.scale.setScalar(.8);root.add(ambulance);
  const ambulanceBase=new T.Group();ambulance.add(ambulanceBase);
  dressCar(ambulance,"ambulance",null,ambulanceBase);
  const stadium=events[0];
  let stand;
  for(let r=25;r<112&&!stand;r+=8)for(let i=0;i<16&&!stand;i++){
    const x=stadium.x+r*Math.cos(i*.393),z=stadium.y+r*Math.sin(i*.393);
    const road=map.nearestRoad(x,z);
    if(road&&road.dist>road.w/2+13&&!map.collideBuildings(x,z,24))stand={x,z};
  }
  // Porta Aquileia: il fornice segue l'asse del tratto meridionale di Via Aquileia.
  const gate=new T.Group();gate.name="Porta Aquileia";root.add(gate);
  gate.position.set(11270,0,8629);gate.rotation.y=Math.atan2(10,14);
  const stone=batch(gate,cube,350);
  for(const s of [-1,1]){
    put(stone,0x927157,s*14,13,0,7,26,18);
    for(let i=0;i<13;i++)put(stone,i%2?0xc6ad8c:0xddc5a5,s*11.3,1+i*2,0,2.1,1.92,18.5);
  }
  for(let i=0;i<23;i++){
    const a=(i+.5)*Math.PI/23;
    put(stone,i%2?0xe8cba7:0xd9b78c,11.63*Math.cos(a),15+11.63*Math.sin(a),0,1.77,3.04,18.6,0,a-Math.PI/2);
  }
  put(stone,0xa57453,0,35,0,35,18,18);
  for(let j=0;j<7;j++)for(const s of [-1,1]){
    const x=(j-3)*5;
    put(stone,0xcfa77a,x,44,s*9,3.9,1.4,1.1);
    if(j%2){
      put(stone,0xebd2a7,x,35,s*9,4.6,8.5,.7);
      put(stone,0x343233,x,35,s*9.38,3,7,.2);
      put(stone,0xd3be9e,x,35,s*9.55,.37,7,.3);
    }
  }
  for(let j=0;j<11;j++)put(stone,0x8b432e,0,45+.58*j,0,38-j*2.9,.7,21-j*1.72);
  stone.castShadow=true;sync(stone);
  const brushes=batch(root,new T.CylinderGeometry(1,1,.48,18),24);
  let eventRun,beat=-1;
  const crew=[];
  ambulance.name="Ambulanza di soccorso";
  function street(G,x,z,night){
    moving.count=beacons.count=tracks.count=brushes.count=0;
    gate.visible=Math.hypot(x-gate.position.x,z-gate.position.z)<390;
    const snow=window.taxi3d.weatherMode==="snow";
    if(eventRun!==G.run||!snow){eventRun=G.run;ruts.length=0;}
    if(snow)for(const car of [G.player,...G.traffic]){
      if(car.speed<1||car.lift>1)continue;
      const prev=past.get(car),d=prev&&Math.hypot(car.x-prev.x,car.y-prev.y);
      if(prev&&d<2)continue;
      if(d&&d<12)ruts.push({x:(car.x+prev.x)/2,z:(car.y+prev.y)/2,a:car.angle,d,t});
      past.set(car,{x:car.x,y:car.y});
    }
    while(ruts.length>340||ruts.length&&t-ruts[0].t>14)ruts.shift();
    for(const a of ruts)for(const s of [-3,3])put(tracks,0x405066,a.x-s*Math.sin(a.a),.274,a.z+s*Math.cos(a.a),a.d+.43,.015,1.05,-a.a);
    if(snow)for(const c of window.taxi3d.parkedCars){
      if(Math.hypot(x-c.x,z-c.z)>155)continue;
      put(moving,0xe4ecf1,c.x,6.83*c.s,c.z,7.6*c.s,.32,6*c.s,c.yaw);
    }
    for(const c of G.traffic){
      if(Math.hypot(c.x-x,c.y-z)>185)continue;
      const type=window.taxi3d.trafficType(c);
      const local=(m,col,u,y,v,w,h,d)=>put(m,col,c.x+u*Math.cos(c.angle)-v*Math.sin(c.angle),y+(c.lift||0),c.y+u*Math.sin(c.angle)+v*Math.cos(c.angle),w,h,d,-c.angle);
      if(type==="bus"){
        const f=c.platform?-c.stopIn:0;
        const open=T.MathUtils.clamp(Math.min(f,3.4-f)*3,0,1);
        local(moving,0x141d29,10,4.96,4.22,4.82,7.83,.48);
        local(moving,0xffbc38,10,1.14,4.58,4.75,.22,.85);
        local(moving,0xc0c8ce,10,1.55,4.42,4.43,.2,.4);
        for(const s of [-1,1]){
          const a=10+s*(1.12+open*1.67);
          local(moving,0x172837,a,5,4.63,2.24,7.56,.21);
          local(moving,0x3c596a,a,5.57,4.76,1.87,5.74,.07);
          local(moving,0xf6be47,a-s*.91,4.82,4.83,.095,6.69,.09);
          local(moving,0xf2bc4c,-4,4.45,s*4.32,21,.28,.14);
        }
      }
      if(type==="truck"){
        local(moving,0x48835d,-3,5,0,13,7.5,8.5);
        for(let i=0;i<5;i++)local(moving,0xacc3ae,-9+i*2.7,5,0,.24,7.7,8.8);
        local(beacons,t%1<.46?0xff940e:0x603917,4,9,0,1,.62,2.3);
      }
      if(type==="van"){
        for(const s of [-1,1])local(moving,0xe29d18,-2,4.48,3.98*s,9,1.09,.21);
        if(c.color%2===0){
          for(const s of [-1,1]){
            local(brushes,0x313431,7,.59,s*3.84,1.83,1,1.83);
            for(let j=0;j<6;j++){
              const a=t*7*s+j*Math.PI/3;
              local(moving,0x866c42,7+1.81*Math.cos(a),.44,s*3.84+1.81*Math.sin(a),.55,.4,.55);
            }
          }
          local(beacons,t%.7<.33?0xff9700:0xa7590a,2,7.8,0,1,.66,1);
        }else if(c.speed<2){
          for(let j=0;j<3;j++)local(moving,0xb38b5b,-10,1+j*1.71,2.3,2.7,1.66,2.35);
        }
      }
      if(type==="ambulance"||type==="fire")local(beacons,t%.4<.2?0x379bff:0x183553,3,8.6,0,1,.5,4);
    }
    for(const g of crowd)g.visible=false;
    ambulance.visible=false;
    const aid=G.rescue;
    for(const g of crew)g.visible=false;
    if(aid){
      const {age:u,x:ax,y:az,angle:a,patient}=aid;
      const cs=Math.cos(a),sn=Math.sin(a);
      ambulance.position.set(ax,.5,az);ambulance.rotation.y=-a;ambulance.visible=true;
      put(beacons,t%.4<.2?0x279eff:0x1b3661,ax,8.7,az,1,.62,4,-a);
      if(u>2.6&&u<9){
        if(!crew.length)for(const model of [7,10]){
          const g=new T.Group();g.name="Soccorritore";g.userData.streetWalker=true;
          dressPerson(g,model);g.scale.setScalar(PERSON_K);crew.push(g);root.add(g);
        }
        const reach=T.MathUtils.smoothstep(u,2.6,4.7)*(1-T.MathUtils.smoothstep(u,6.9,9));
        const side=Math.sign((patient.y-az)*cs-(patient.x-ax)*sn)||1;
        const target=aid.target??={x:patient.x,y:patient.y};
        for(let i=0;i<2;i++){
          const g=crew[i],s=i?1:-1;
          const bx=ax+cs*s*3-sn*5*side,bz=az+sn*s*3+cs*5*side;
          const px=target.x+s*cs*3+sn*side*2.7,pz=target.y+s*sn*3-cs*side*2.7;
          const gx=T.MathUtils.lerp(bx,px,reach),gz=T.MathUtils.lerp(bz,pz,reach);
          const yaw=reach>.98?Math.atan2(target.y-gz,target.x-gx):Math.atan2(pz-bz,px-bx)+(u>6.9?Math.PI:0);
          g.visible=true;g.position.set(gx,.36,gz);g.rotation.y=-yaw;
          g.userData.brace=.57*T.MathUtils.smoothstep(reach,.88,1);
          put(moving,0xde531e,gx,4.62,gz,1.91,1.91,2.62,-yaw);
          put(moving,0xd7e3dd,gx,4.54,gz,1.98,.32,2.7,-yaw);
        }
        for(const s of [-1,1]){
          const cx=ax-13*cs-sn*s*4,cz=az-13*sn+cs*s*4;
          put(moving,0xf57b32,cx,1.43,cz,1.12,2.26,1.12,-a);
          put(moving,0xf3edda,cx,1.7,cz,1.15,.42,1.15,-a);
        }
      }
      const mix=window.TaxiGame.audio.mix;
      if(mix&&u<2.4&&u>=(aid.siren||0)){
        aid.siren=u+4.4;
        mix.siren("ambulance",{x:ax,y:az});
      }
    }
    const event=events.findIndex(l=>l&&Math.hypot(l.x-x,l.y-z)<210);
    const stage=event===1&&(night||G.run?.shift.id==="movida");
    const performing=show(stage,t,events[1].x+28,events[1].y-28);
    if(event>=0){
      const l=events[event],px=event===0&&stand?stand.x:l.x+28,pz=event===0&&stand?stand.z-18:l.y-28;
      if(event===2&&!aid){
        ambulance.rotation.y=0;
        ambulance.visible=true;ambulance.position.set(px,.5,pz);
        put(beacons,t%.6<.3?0x2d98ff:0x152048,px+6,8.7,pz,1,.62,4);
      }else if(event!==2&&(!event||night||G.run?.shift.id==="movida")){
        if(event){
          const step=Math.floor(t*4),mix=window.TaxiGame.audio.mix;
          if(mix&&beat!==step&&G.state==="playing"){
            beat=step;
            const level=.13/(1+((x-px)**2+(z-pz)**2)/2200);
            const note=[220,330,440,392,262,330,294,247][step%8];
            mix.tone(note,note,.22,level,0,0,mix.buses.street,"triangle");
            if(step%2===0)mix.tone(138,48,.15,level*1.6,0,0,mix.buses.street);
          }
          put(moving,0x2a2533,px,1.35,pz,45,2.7,17);
          put(moving,0x1c192b,px,13,pz-8,45,23,.5);
          for(let j=0;j<14;j++){
            const h=7+6*Math.sin(t*5+j*1.72);
            put(beacons,j%2?0xff597b:0x49bfea,px-19.5+j*3,9+h*.5,pz-7.5,1.3,h,.4);
          }
        }
        for(let i=0;i<(event&&!performing?21:18);i++){
          if(!crowd[i]){
            const g=new T.Group();g.userData.streetWalker=true;dressPerson(g,i%14);root.add(g);crowd.push(g);
          }
          const performer=i>=18;
          const g=crowd[i],u=px+(performer?(i-19)*11:(i%6-2.5)*5.7+Math.sin(i*173)*1.6),v=pz+(performer?0:12+Math.floor(i/6)*6+Math.cos(i*13)*2),cheer=Math.max(0,Math.sin(t*3+i*2));
          g.visible=true;g.position.set(u,(performer?2.73:.26)+cheer*.64,v);g.rotation.y=(performer?-1.57:1.57)+.27*Math.sin(i+t);
          if(performer)g.userData.dance=.55+.45*Math.sin(t*6+i);
          g.scale.setScalar(PERSON_K);g.userData.cheer=cheer*1.4;
          if(!event)for(let k=-2;k<=2;k++)put(moving,k%2?0x252326:0xffffff,u+k*.86,7*PERSON_K+cheer*.64,v,1,.75,.9);
        }
      }
    }
    sync(moving,beacons,tracks,brushes);
  }
  const glow=new T.PointLight(0xffc184,0,45,1.8);
  const red=new T.PointLight(0xff2510,0,15,2);
  const mobile=!!window.TAXI_TOUCH;
  if(!mobile)root.add(glow,red);
  const signs=document.createElement("canvas");signs.width=1024;signs.height=512;
  const ctx=signs.getContext("2d");
  const labels=batch(root,new T.PlaneGeometry(),32,new T.MeshStandardMaterial({roughness:.62}));
  const shopNames=["PANIFICIO","LIBRERIA","CAFFÈ","OTTICA","FIORI","SARTORIA","GELATERIA","BOTTEGA",
    "CALZATURE","PASTICCERIA","GIOIELLI","ENOTECA","PROFUMERIA","ABBIGLIAMENTO","CARTOLERIA","GASTRONOMIA"];
  const shopCanvas=document.createElement("canvas");
  shopCanvas.width=512;shopCanvas.height=2048;
  const ink=shopCanvas.getContext("2d");
  shopNames.forEach((name,i)=>{
    const y=i*128;
    ink.fillStyle=["#48342d","#203945","#782f26","#204536","#5b2745","#8a5a1e","#2b2b30"][i%7];
    ink.fillRect(0,y,512,128);ink.strokeStyle="#c6a674";ink.lineWidth=3;
    ink.strokeRect(11,y+10,490,108);ink.fillStyle="#fff1d2";
    ink.font="bold 65px Georgia";ink.textAlign="center";ink.fillText(name,256,y+86,453);
  });
  const lettering=new T.CanvasTexture(shopCanvas);lettering.colorSpace=T.SRGBColorSpace;lettering.anisotropy=4;
  const signs3d=batch(root,new T.PlaneGeometry(),84,new T.MeshStandardMaterial({
    map:lettering,emissiveMap:lettering,emissive:0xffffff,roughness:.48}));
  signs3d.name="Insegne delle botteghe";
  signs3d.material.userData.shopAtlas=true;
  const rows=new T.InstancedBufferAttribute(new Float32Array(84),1);
  signs3d.geometry.setAttribute("shopRow",rows);
  signs3d.material.onBeforeCompile=s=>{
    s.vertexShader="attribute float shopRow;\n"+s.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
      vMapUv.y=1.-(shopRow+.02+.96*(1.-uv.y))/16.;
      vEmissiveMapUv=vMapUv;`);
  };
  const atlas=new T.CanvasTexture(signs);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  labels.material.map=atlas;
  labels.material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
      vMapUv=vec2(uv.x,1.-(float(gl_InstanceID)+1.-uv.y)/32.);`);
  };
  const counter=batch(interior,cube,240);
  const bottles=batch(interior,new T.CylinderGeometry(.41,.44,1,10),160,new T.MeshStandardMaterial({metalness:.18,roughness:.21}));
  // Le mensole aggiuntive non servono più: le bottiglie sono quelle di js/arredi3d.js.
  for(let i=0;i<0;i++){
    put(counter,0x513121,0,9+i*4,-16,26,.36,2);
    put(counter,0xffcf80,0,8.75+i*4,-15.08,25,.1,.13);
    for(let j=0;j<17;j++){
      const x=j*1.48-12,y=9.19+i*4,h=1.6+.27*((j*13+i)%4);
      put(bottles,[0x315e44,0x8e4333,0xab7e40,0x396767][(j+3*i)%4],x,y+h/2,-16,1,h,1);
      put(bottles,0xe4c583,x,y+h+.28,-16,.46,.64,.46);
      put(counter,0xffebcc,x,y+.83,-15.57,.61,.72,.03);
    }
  }
  sync(counter,bottles);
  let t=0,lastX=Infinity,lastZ=Infinity,lastSeason,lastNight,nearest;
  let rebuilds=0;
  function rebuild(x,z,season,night){
    lastX=x;lastZ=z;lastSeason=season;lastNight=night;
    signs3d.count=0;rows.needsUpdate=true;
    signs3d.material.emissiveIntensity=night?.84:.08;
    hard.count=plants.count=fruit.count=lights.count=iron.count=litter.count=labels.count=0;
    cones.count=holes.count=roadworks.count=0;
    const fronts=stores.filter(a=>Math.abs(a.x-x)<205&&Math.abs(a.z-z)<205);
    const dist=a=>(a.x-x)**2+(a.z-z)**2;
    fronts.sort((a,b)=>dist(a)-dist(b));nearest=fronts.find(a=>!a.alley);
    ctx.fillStyle="#ede4cd";ctx.fillRect(0,0,1024,512);
    for(const a of fronts.slice(0,mobile?12:84)){
      const yaw=a.yaw+(a.side<0?Math.PI:0),cs=Math.cos(yaw),sn=Math.sin(yaw);
      const part=(m,col,u,y,v,w,h,d)=>put(m,col,a.x+u*cs+v*sn,y,a.z-u*sn+v*cs,w,h,d,yaw);
      const w=a.sw,seed=Math.abs(a.seed);
      if(a.alley){
        // Portoni in legno, battenti, citofono e lanterna sui vicoli del centro.
        for(const s of [-1,1]){
          part(hard,0xc0ad92,s*2.35,4,.87,.52,8.2,.56);
          part(hard,seed%2?0x4a382f:0x26433e,s*1.03,4,.86,2,7.9,.25);
          for(let j=0;j<3;j++)part(hard,seed%2?0x614639:0x36554c,s*1.03,1.42+2.55*j,1.02,1.62,2.1,.14);
          part(hard,0xb49052,s*.42,3.8,1.19,.17,.81,.19);
        }
        part(hard,0xceb997,0,8.42,1,5.7,.73,1);
        part(hard,0x564f45,3.2,4.6,.93,.67,1.35,.27);
        for(let i=0;i<4;i++)part(hard,0xddd4b7,3.2,4.2+i*.24,1.1,.45,.12,.08);
        part(hard,0x282729,0,10.4,1.44,.2,.24,2.8);
        part(hard,0x282729,0,10.1,2.6,1.43,.31,1.43);
        part(night?lights:hard,night?0xffce73:0xe6d4ad,0,9.54,2.6,1,1,1);
        continue;
      }
      const closed=seed%11===1||night&&seed%4===1;
      if(closed){
        for(let i=0;i<15;i++)part(hard,i%2?0x586165:0x727d7e,0,1.22+i*.39,.95,w-.28,.35,.17);
        part(hard,0x31383c,0,1.05,1.06,1.45,.24,.14);
      }else{
        for(let j=-4;j<=4;j++)part(hard,j%2?0xf2e5cf:seed%2?0x803635:0x36524b,j*(w+2)/9,7.65,2.52,(w+2)/9,.89,.16);
      }
      for(const s of [-1,1]){
        part(hard,0x463c35,s*w*.5,4,.86,.27,6.6,.24);
        part(hard,0xe7d2ab,s*w*.5,7.26,1,.49,.42,.49);
      }
      part(hard,0xa59a85,0,.7,1,w+.8,.37,1.1);
      // Scaffali arretrati nella cornice della vetrina.
      if(!closed&&!night){
        for(let j=0;j<2;j++){
          part(hard,0x71503d,0,2.1+j*1.8,.72,w*.89,.13,.43);
          for(let k=0;k<6;k++){
            const h=.52+((seed+k*7+j)%5)*.11;
            part(hard,[0xb78a58,0x546d72,0x7d4838,0xe2be81][(seed+k+j)%4],(k-2.5)*w*.14,2.19+j*1.8+h*.5,.76,w*.085,h,.29);
          }
        }
      }
      rows.setX(signs3d.count,Math.floor(seed)%shopNames.length);
      part(signs3d,0xffffff,0,9.24,1.04,w*.91,1.56,1);
      if(labels.count<32){
        const n=labels.count,street=map.nearestRoad(a.x,a.z)?.name||"Udine";
        ctx.fillStyle="#264159";ctx.font="bold 13px Georgia";ctx.textAlign="center";
        ctx.save();ctx.translate(512,n*16+12);ctx.scale(7,1);ctx.fillText(street.toUpperCase()+"  ·  "+(1+seed%98),0,0,138);ctx.restore();
        part(labels,0xffffff,w*.52+2.86,7,1.09,5.25,1.23,1);
      }
      if(a.h>19&&seed%3!==0){
        for(const s of [-1,1]){
          part(hard,0x443b35,s*1.04,15.38,.54,2.06,6.18,.24);
          part(hard,night&&seed%5===0?0xffce88:0x445661,s*1.04,15.42,.69,1.79,5.75,.08);
          part(hard,0x514539,s*1.04,16.7,.76,1.87,.15,.13);
          part(hard,seed%2?0x31443c:0x674139,s*2.88,15.38,.62,1.43,6.16,.22);
        }
        part(hard,0xd3c2a8,0,12,1.6,w+1,.52,3.8);
        for(let j=0;j<=10;j++)part(hard,0x383538,(j/10-.5)*w,13.55,3.3,.105,3,.105);
        for(const y of [12.6,15])part(hard,0x383538,0,y,3.3,w+.28,.17,.19);
        for(const s of [-1,1]){
          part(hard,0x383538,s*w*.5,15,1.8,.15,.17,3.1);
          part(hard,0x994c36,s*2,14.4,3.59,2.6,.72,.75);
          for(let j=0;j<7;j++){
            const u=s*2+(j-3)*.33;
            part(plants,season===3?0x546449:0x44622b,u,14.98,3.56,.85,.85,.88);
            if(season!==3)part(plants,season===2?0xe29225:j%2?0xec3655:0xffe6dc,u,15.28+(j%3)*.11,3.78,.41,.42,.4);
          }
        }
      }
      if(a.h>20&&seed%3===0){
        part(hard,0xd6d2c4,1,18,1.1,3.6,2.32,1.4);
        for(let j=0;j<8;j++)part(hard,0x4c5458,.8,17.26+.2*j,1.83,2.53,.1,.11);
      }
      if(season===3||night){
        for(let j=0;j<12;j++)part(lights,season===3&&j%3===0?0xff6642:0xffda88,(j-5.5)*.76,8.1-.55*Math.sin(j*Math.PI/11),2.75,.26,.31,.26);
      }
    }
    atlas.needsUpdate=true;
    for(let i=0;i<roadDetails.length;i+=4){
      const px=roadDetails[i],pz=roadDetails[i+1],angle=roadDetails[i+2];
      if(Math.hypot(x-px,z-pz)>148)continue;
      const seed=Math.abs(Math.round(px*17+pz*23));
      const cs=Math.cos(angle),sn=Math.sin(angle);
      if(!roadDetails[i+3]&&seed%5===0){
        put(holes,0x353639,px+3*cs,.226,pz-3*sn,3.9,1,2.25,angle);
        put(holes,0x535151,px+3*cs,.231,pz-3*sn,2.97,1,1.62,angle);
      }
      if(roadDetails[i+3]){
        const road=map.nearestRoad(px,pz);
        const side=Math.sign((px-road.x)*sn+(pz-road.y)*cs)||1;
        const at=(m,col,u,y,v,w,h,d,tilt=0)=>put(m,col,px+cs*u+side*sn*v,y,pz-sn*u+side*cs*v,w,h,d,angle,0,tilt);
        // Scivolo e piastrelle tattili in corrispondenza del cordolo.
        at(roadworks,0xbfb8a7,0,.36,5.1,7,.27,5,-side*.065);
        for(let j=-3;j<=3;j++)at(roadworks,0xe1b858,j,.66,6,.71,.13,1.7);
        if(seed%8===0){
          for(let j=-2;j<=2;j++){
            at(cones,0xfa681c,j*5,1.51,1.3,1,1,1);
            at(roadworks,0xffeee0,j*5,1.58,1.3,1,.38,1);
            at(roadworks,0x293038,j*5,.35,1.3,2,.19,2);
          }
          for(const u of [-5,5])at(roadworks,0x494442,u,2.25,5,.3,4,.34);
          for(let j=-4;j<=4;j++)at(roadworks,j%2?0xf9f3dd:0xb53325,j*1.36,3.64,5,1.38,1.45,.29);
        }else if(seed%6===1){
          at(roadworks,0x64666a,0,6,6,.34,12,.34);
          at(roadworks,0x252e34,0,10,6,1.6,4.7,1.33);
          for(let j=0;j<3;j++)at(lights,[0xfa3118,0x976f25,0x246842][j],0,11.4-j*1.43,6,2.1,1,.98);
        }
      }
      if(!roadDetails[i+3])put(iron,0x605e58,px,.29,pz,1,1,1);
      else for(let j=-5;j<=5;j++)put(hard,0x484441,px+Math.cos(angle)*j*.56,.31,pz-Math.sin(angle)*j*.56,.13,.09,2.26,angle);
    }
    if(season!==1){
      for(const [tx,tz] of map.trees){
        if(Math.abs(x-tx)>140||Math.abs(z-tz)>140)continue;
        const count=season===2?46:17;
        for(let i=0;i<count&&litter.count<1800;i++){
          const a=i*2.399+tx,r=2+(i*19+Math.abs(tx))%11;
          put(litter,season===2?[0xb35321,0xe7ab3f,0x985121][i%3]:season===3?0xe7eff5:0xffd5dd,
            tx+Math.cos(a)*r,.47+.01*(i%4),tz+Math.sin(a)*r,.58,.1,.31,a);
        }
        if(litter.count>=1800)break;
      }
    }
    const f=window.TaxiPedFurniture?.fountain;
    if(f&&Math.hypot(f.x-x,f.y-z)<230&&(!night||season===3)){
      for(let j=0;j<4;j++){
        const px=f.x-21+j*14,pz=f.y+22;
        put(hard,0x865333,px,2,pz,11,3.5,4.7);
        for(const s of [-1,1])put(hard,0x674832,px+5*s,4.7,pz,.28,9,.28);
        for(let i=-5;i<=5;i++)put(hard,i%2?0xffebcb:season===3?0x34604c:0xb14530,px+i*1.1,9,pz,1.11,.32,7,0,0,-.14);
        // Quattro cassette per banco, ognuna con un solo tipo di frutta, inclinate verso il cliente.
        const goods=[[0xe8871e,.92,.88],[0xb3271f,.9,.86],[0x86a637,.88,.9],[0xe9c02f,.8,1.12],[0x5d2a55,.74,.86],[0xd8542b,.94,.84]];
        for(let c=0;c<4;c++){
          const cx=px-3.95+c*2.64,[tint,w,h]=goods[(c+j*2)%goods.length];
          put(hard,0xb98a54,cx,3.86,pz,2.5,.14,4);
          for(const s of [-1,1]){
            put(hard,0xc79a63,cx+s*1.22,4.12,pz,.1,.62,4);
            put(hard,0xc79a63,cx,4.12,pz+s*1.97,2.5,.62,.1);
          }
          for(let i=0;i<12;i++){
            const u=i%3,v=Math.floor(i/3),k=.94+((i*7+c*5+j)%5)*.03;
            put(fruit,tint,cx-.76+u*.76+(v%2?.08:-.06),4.36+((i*5+c)%3)*.05,pz-1.38+v*.92,w*k,h*k,w*k,i*1.7);
            if(tint!==0xe9c02f)put(hard,0x4a5a2a,cx-.76+u*.76+(v%2?.08:-.06),4.36+h*k*.5,pz-1.38+v*.92,.06,.16,.06,i,.3);
          }
          put(hard,0xf4efdf,cx,4.55,pz+2.05,1.1,.55,.06);
          put(hard,0x2a2a2a,cx,4.58,pz+2.09,.7,.09,.04);
        }
      }
    }
    sync(hard,plants,fruit,lights,iron,litter,labels,signs3d,holes,cones,roadworks);
    rebuilds++;
  }
  const fall=new T.ShaderMaterial({
    uniforms:{clock:{value:0},origin:{value:new T.Vector3()},tint:{value:new T.Color()},radius:{value:1}},
    vertexShader:`uniform float clock,radius;uniform vec3 origin;
      void main(){
        float i=float(gl_InstanceID);
        vec3 q=vec3(i*41.54+clock*3.,i*1.3-clock*(1.+mod(i,3.)),i*78.24);
        q=mod(q-origin*vec3(1.,0.,1.),vec3(220.,45.,220.))-vec3(110.,0.,110.);
        q.x+=sin(clock+i);
        vec4 eye=viewMatrix*vec4(q+origin,1.);
        eye.xy+=position.xy*radius*(.75+.25*sin(i+clock));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`uniform vec3 tint;void main(){gl_FragColor=vec4(tint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const flakes=new T.InstancedMesh(new T.CircleGeometry(.14,5),fall,2400);
  flakes.frustumCulled=false;root.add(flakes);
  const spray=batch(root,new T.OctahedronGeometry(.14),220,new T.MeshBasicMaterial({transparent:true,opacity:.54,depthWrite:false}));
  const wardrobe=batch(root,cube,130);
  function frame(dt,G,season,rain,inside,night,peds,cockpit){
    t+=dt;root.visible=!inside;interior.visible=inside&&!bars.foot.inside?.room;
    if(inside)return;
    const p=G.player,v=G.onFoot?bars.foot:p,x=v.x,z=v.y;
    street(G,x,z,night);
    if(lastSeason!==season||lastNight!==night||Math.hypot(lastX-x,lastZ-z)>48)rebuild(x,z,season,night);
    const hill=window.Terrain.heightAt;
    // Spegni la luce prima di spostarla alla prossima vetrina.
    const changing=glow.userData.front!==nearest;
    if(changing&&glow.intensity<1){
      glow.userData.front=nearest;
      if(nearest)glow.position.set(nearest.x+Math.sin(nearest.yaw)*nearest.side*3,6+hill(nearest.x,nearest.z),nearest.z+Math.cos(nearest.yaw)*nearest.side*3);
    }
    glow.intensity=T.MathUtils.damp(glow.intensity,!changing&&nearest&&night?103:0,14,dt);
    red.position.set(p.x-11.6*Math.cos(p.angle),1.65+hill(p.x,p.y)+(p.lift||0),p.y-11.6*Math.sin(p.angle));
    red.intensity=T.MathUtils.damp(red.intensity,(night||rain>.15)&&!G.onFoot&&!G.run?.free?.ride?3+24*(p.brakeP||0):0,23,dt);
    spray.count=wardrobe.count=0;
    flakes.count=mobile?[100,0,110,280][season]:[820,0,940,2400][season];flakes.visible=flakes.count>0;
    fall.uniforms.origin.value.set(x,hill(x,z),z);
    fall.uniforms.clock.value=t;fall.uniforms.radius.value=season===2?1.7:1;
    fall.uniforms.tint.value.set([0xffd6e7,0xffffff,0xdf882d,0xe3edf7][season]);
    if(rain>.14)for(const car of [p,...G.traffic]){
      if(spray.count>=spray.instanceMatrix.count)break;
      if(!(car.speed>19)||Math.hypot(car.x-x,car.y-z)>130||car===p&&(cockpit||G.onFoot))continue;
      const sn=Math.sin(car.angle),cs=Math.cos(car.angle);
      const force=T.MathUtils.smoothstep(car.speed,19,145),dir=car.vf<0?-1:1;
      for(let i=0;i<(mobile?6:32);i++){
        const k=(i*.382+t*2.4)%1,u=(i%4<2?-5:5)-dir*k*car.speed*.13,w=(i%2?1:-1)*(3.16+k*(1+force*2.7));
        const size=(.32+force)*rain*(1-k*k);
        put(spray,night?0x839fb7:0xc0e2f5,car.x+cs*u-sn*w,.46+(car.lift||0)+k*(1-k)*(2+8*force)*rain,car.y+sn*u+cs*w,size,size*2,size,-car.angle,dir*(1.15-k*2));
      }
    }
    for(const g of peds){
      const pd=g.userData.ped;
      if(!g.visible||!pd||pd.down>0||Math.hypot(pd.x-x,pd.y-z)>90)continue;
      const s=g.scale.x;
      if(season===3||season===2){
        put(wardrobe,season===3?0x9f3241:0x94662a,pd.x,10.56*s+.28,pd.y,2.65*s,.8*s,3.34*s,-pd.angle);
      }
    }
    sync(spray,wardrobe);
  }
  let dashboard;
  return {loose:[cones,roadworks],get rebuilds(){return rebuilds;},frame,hide(){root.visible=interior.visible=false;lastX=Infinity;ruts.length=0;},
    cabin(renderer,p,night,rain){dashboard??=makeCockpit();dashboard(renderer,p,night,rain);}};
}

// Il cruscotto è disegnato su un secondo piano prospettico; la camera di
// guida può così continuare a usare il near plane della città.
function makeCockpit(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.01,8);
  const rig=new T.Group(),wheel=new T.Group();
  scene.add(rig);rig.add(wheel);
  const cube=new T.BoxGeometry(),leather=new T.MeshStandardMaterial({color:0x242936,roughness:.57});
  const c=document.createElement("canvas");c.width=c.height=512;
  const pen=c.getContext("2d"),grain=pen.createImageData(512,512);
  let seed=812;
  for(let i=0;i<grain.data.length;i+=4){
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    const v=160+(seed>>>24)*.36;
    grain.data.set([v,v,v,255],i);
  }
  pen.putImageData(grain,0,0);
  const texture=new T.CanvasTexture(c);texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.repeat.set(5,1);texture.anisotropy=4;
  leather.map=texture;leather.bumpMap=texture;leather.bumpScale=.0006;
  const satin=new T.MeshStandardMaterial({color:0xa8a9af,metalness:.42,roughness:.32});
  function part(parent,mat,x,y,z,w,h,d,geo=cube){
    const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m;
  }
  const ring=new T.TorusGeometry(.46,.036,10,64);
  part(wheel,leather,0,0,0,1,1,1,ring);
  part(wheel,satin,0,0,0,1,1,1,new T.TorusGeometry(.425,.006,6,64));
  part(wheel,leather,0,0,0,.88,.12,.05);
  const stitching=new T.InstancedMesh(new T.BoxGeometry(.012,.003,.003),new T.MeshStandardMaterial({color:0xcfa77a}),120);
  const stitch=new T.Object3D();
  for(let i=0;i<120;i++){
    const a=i*Math.PI/60;
    stitch.position.set(Math.sin(a)*.441,Math.cos(a)*.441,.031);
    stitch.rotation.z=-a;stitch.updateMatrix();stitching.setMatrixAt(i,stitch.matrix);
  }
  wheel.add(stitching);
  part(wheel,leather,0,.45,.033,.026,.057,.015);
  const palm=new T.MeshStandardMaterial({color:0xc28464});
  for(const s of [-1,1]){
    part(wheel,satin,s*.31,.07,0,.28,.014,.057).rotation.z=s*.16;
    const hand=new T.Group();wheel.add(hand);hand.position.set(s*.405,.21,.03);hand.rotation.z=-s*1.06;
    for(let i=0;i<4;i++)part(hand,palm,(i-1.5)*.033,.005,0,.022,.063,.039,new T.SphereGeometry(1,10,8));
    part(hand,palm,0,-.046,-.017,.078,.073,.04,new T.SphereGeometry(1,12,8));
  }
  const sun=new T.DirectionalLight(0xffedcd,2.1);sun.position.set(-2,3,1);
  scene.add(sun,new T.HemisphereLight(0xcbe5ff,0x715949,1.45));
  const panel=part(rig,leather,0,-.99,-2.36,6,.94,.33);
  const strip=new T.MeshBasicMaterial({color:0x42c9ee});
  const glow=new T.PointLight(0x54b8ff,0,2.4);
  glow.position.set(.2,-.37,-1.7);scene.add(glow);
  for(const s of [-1,1])part(rig,strip,s*1.06,-.6,-2.105,1.36,.008,.01);
  panel.rotation.x=-.19;
  for(const s of [-1,1]){
    const pillar=part(rig,leather,s*1.7,.1,-2,.12,2.9,.13);
    pillar.rotation.z=s*.29;
  }
  for(let j=0;j<8;j++)part(rig,j===0?satin:leather,.8,-.645-j*.019,-2.11,.62,.011,.09);
  for(const s of [-1,1]){
    const vent=part(rig,satin,s*1.41,-.712,-2.08,.32,.172,.037);
    part(rig,leather,vent.position.x,-.712,-2.058,.301,.152,.023);
    for(let i=0;i<5;i++)part(rig,satin,vent.position.x,-.765+i*.026,-2.042,.28,.006,.02);
    part(rig,leather,vent.position.x,-.712,-2.025,.045,.057,.02);
  }
  return (renderer,p,night,rain)=>{
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    const scale=Math.min(1,camera.aspect/(16/9));
    wheel.scale.setScalar(scale);wheel.position.set(-.08*camera.aspect*1.91,-.97,-1.88);
    wheel.rotation.set(-.19,0,-p.steer*1.35);
    sun.intensity=night?.28:2.1-rain;
    glow.intensity=night?.33:.03;
    strip.color.set(night?0x42c9ee:0x455b67);
    const clear=renderer.autoClear;
    try{renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);}
    finally{renderer.autoClear=clear;}
  };
}
