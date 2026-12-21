import {driveCar,PARKED_MODELS} from "./cars3d.js?v=19";

// Solo la sessione corrente: nessuna scrittura nel profilo del tassista.
export function freePlay({THREE,scene,G,T,bars,taxi,fx,parkedCars,makeBike,poseBike,spawnPedFigure,active,reset,refresh}){
  // MAMM: OSM node 5939645246, Largo del Teatro 2. Scena di gioco stilizzata.
  const foot=bars.foot, dealer={x:9160,y:6810}, club={x:11076.95,y:5883.60};
  const delivery={x:8740,y:6920};
  const hud=document.createElement("div");
  hud.className="panel";
  hud.id="free-goal";
  hud.style.cssText="position:absolute;z-index:6;left:50%;top:12%;transform:translateX(-50%);padding:8px 14px;max-width:42vw;text-align:center;color:#ffdd91;font:600 14px system-ui;pointer-events:none";
  hud.hidden=true;
  document.getElementById("app").append(hud);
  const enabled=()=>active()&&G.run?.practice&&!G.run.visitLabel&&G.state==="playing"&&!foot.inside;
  let state,bike,npc,building,ring,rocket,car;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function init(){
    bike=makeBike("#df7423","#305689");
    npc=spawnPedFigure("#473861");
    npc.position.set(dealer.x,.5,dealer.y);
    building=new THREE.Group();scene.add(building);
    building.position.set(club.x,0,club.y);
    const block=(x,y,z,w,h,d,color)=>{
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));
      m.position.set(x,y,z);m.castShadow=true;building.add(m);
    };
    block(0,7,0,24,14,16,0x453850);
    block(0,14,0,26,1,18,0xe56466);
    for(const s of [-1,1]){
      block(0,5,8*s,6,10,1,0x151626);
      for(const x of [-8,8])block(x,7,8*s,4,5,1,0x789bac);
    }
    const c=document.createElement("canvas");c.width=512;c.height=96;
    const ctx=c.getContext("2d");ctx.fillStyle="#22182c";ctx.fillRect(0,0,512,96);
    ctx.fillStyle="#ff9678";ctx.font="bold 54px system-ui";ctx.textAlign="center";ctx.fillText("MAMM",256,52);
    ctx.font="24px system-ui";ctx.fillText("CICLOFOCACCERIA",256,84);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
    const sign=new THREE.Sprite(new THREE.SpriteMaterial({map}));
    sign.position.y=18;sign.scale.set(24,4.5,1);building.add(sign);
    ring=new THREE.Mesh(new THREE.RingGeometry(7,8,48),new THREE.MeshBasicMaterial({color:0xffbc47,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;scene.add(ring);
    rocket=new THREE.Mesh(new THREE.SphereGeometry(.65),new THREE.MeshBasicMaterial({color:0xffaf37}));
    scene.add(rocket);
  }
  function wanted(){
    const p=G.player;
    for(const a of G.peds){
      const d=dist(a,p);
      if(d<48){a.ox=(a.ox||0)+(a.x-p.x)*9/(d||1);a.oy=(a.oy||0)+(a.y-p.y)*9/(d||1);}
    }
    G.police={free:true,t:10,still:0,siren:0,trail:[],x:p.x-55*Math.cos(p.angle),y:p.y-55*Math.sin(p.angle),angle:p.angle};
    T.toast("Furto segnalato · accosta per ridurre la multa","bad");
  }
  function release(){
    if(!state?.ride)return;
    if(state.ride==="bike")state.bike={x:G.player.x,y:G.player.y,angle:G.player.angle};
    if(car){
      scene.remove(car);car=null;
      if(G.run?.free===state){
        const a=state.stolen,p=G.player;
        Object.assign(a,{x:p.x,z:p.y,yaw:-p.angle,dmg:p.dmg||0});
        if(!parkedCars.includes(a))parkedCars.push(a);
        state.left.set(a.id,a);
        refresh();
      }
    }
    if(G.run?.free===state)Object.assign(G.player,state.taxi);
    state.ride=null;taxi.userData.body.visible=true;
    if(G.police?.free)G.police=null;
  }
  function nearest(){
    let best=dist(foot,state.bike)<18?state.bike:null,d=best?dist(foot,best):18;
    for(const a of parkedCars){
      const l=Math.hypot(a.x-foot.x,a.z-foot.y);
      if(l<d&&!a.vx&&!a.vz){best=a;d=l;}
    }
    return best;
  }
  function steal(a){
    if(!a)return T.toast("Avvicinati a un’auto parcheggiata o alla bici arancione.","info");
    const p=G.player,cycle=a===state.bike;
    if(!cycle){
      car=driveCar(PARKED_MODELS[a.model]);if(!car)return;
      car.scale.setScalar(a.s);scene.add(car);
      state.taken.add(a.id);state.stolen=a;state.left.delete(a.id);
      // Conserva gli indici usati dalla simulazione delle altre auto.
      a.original??={x:a.x,z:a.z,yaw:a.yaw,dmg:a.dmg};
      state.pickup={x:a.x,y:a.z};a.x=a.z=-1e6;refresh();
    }
    state.taxi={...p};state.ride=cycle?"bike":"car";
    const pos=cycle?a:state.pickup;
    Object.assign(p,{x:pos.x,y:pos.y,angle:cycle?a.angle:-a.yaw,vx:0,vy:0,speed:0,vf:0,vs:0,dmg:a.dmg||0,lift:0,onBridge:false,deck:null});
    bars.enterTaxi();reset();wanted();
  }
  function interact(){
    const s=state;
    if(s.stage===0&&dist(foot,dealer)<24){
      s.stage=1;T.toast("Nico: «La scena è al MAMM Ciclofocacceria, Largo del Teatro 2. Lanciarazzi di scena: 20 €. Ci stai?»","info",6000);
    }else if(s.stage===1&&dist(foot,dealer)<24){
      if(s.cash<20)return T.toast("Fondi insufficienti · Y per una consegna","bad");
      s.cash-=20;s.stage=2;T.toast("Inventario · lanciarazzi di scena ×1","info");
    }else if(s.stage===2&&dist(foot,club)<85&&dist(foot,club)>16){
      s.stage=3;s.flight=0;s.origin={x:foot.x,y:foot.y};
    }else if(s.stage===4&&dist(foot,dealer)<24){
      s.stage=5;s.cash+=70;T.toast("Fine delle riprese · +70 €","good");
    }else T.toast("Segui l’indicazione in alto e avvicinati a piedi.","info");
  }
  addEventListener("keydown",e=>{
    if(!enabled()||!state||state!==G.run.free||e.repeat||e.metaKey||e.ctrlKey||e.altKey||!G.onFoot)return;
    if(e.code==="KeyG")steal(nearest());
    if(e.code==="KeyX")interact();
    if(e.code==="KeyY"){
      if(!state.parcel&&dist(foot,dealer)<24){state.parcel=true;T.toast("Nico: «Porta la pellicola al montatore in Piazza Matteotti.»","info");}
      else if(state.parcel&&dist(foot,delivery)<45){state.parcel=false;state.cash+=25;T.toast("Pellicola consegnata · +25 €","good");}
    }
    if(e.code==="KeyT"){
      foot.x=G.player.x;foot.y=G.player.y;bars.enterTaxi();reset();
    }
  });
  function frame(dt){
    if(state&&state!==G.run?.free){
      release();state=null;
      for(const a of parkedCars)if(a.original){Object.assign(a,a.original);delete a.original;}
      refresh();
    }
    if(!enabled()){
      hud.hidden=true;
      if(bike)for(const m of [bike,npc,building,ring,rocket,car])if(m)m.visible=false;
      if(state?.ride&&(!active()||G.state==="menu")&&G.state!=="paused")release();
      return;
    }
    if(!bike)init();
    if(!state)state=G.run.free={stage:0,cash:40,taken:new Set(),left:new Map(),bike:{x:9177,y:6808,angle:0},phase:0};
    const s=state,p=G.player,who=G.onFoot?foot:p;
    if(G.onFoot&&s.ride)release();
    const cycling=s.ride==="bike";
    if(s.ride)taxi.userData.body.visible=false;
    if(car){car.visible=true;car.position.copy(taxi.position);car.rotation.y=Math.PI/2-p.angle;}
    bike.visible=npc.visible=true;
    npc.rotation.y=-Math.atan2(who.y-dealer.y,who.x-dealer.x);
    if(cycling)s.phase+=dt*p.speed*.42;
    poseBike(bike,{...(cycling?p:s.bike),ph:s.phase});
    const u=bike.userData;
    u.rider.visible=cycling;
    for(const leg of u.legs)leg.thigh.visible=leg.shin.visible=leg.foot.visible=cycling;
    rocket.visible=s.stage===3;
    if(rocket.visible){
      const t=s.flight=Math.min(1,s.flight+dt*1.6);
      rocket.position.set(s.origin.x*(1-t)+club.x*t,5+4*t,s.origin.y*(1-t)+club.y*t);
      fx.emitSmoke(rocket.position.x,rocket.position.y,rocket.position.z,{size:1,life:.45});
      if(t===1){
        s.stage=4;T.audio.thud(1);
        fx.emitDebris(club.x,9,club.y,44,"#c76d55",0,0,80);
        fx.emitSparks(club.x,8,club.y,40,0,0,60);
        for(let i=0;i<16;i++)fx.emitSmoke(club.x,6,club.y,{size:12,spread:18,life:3});
      }
    }
    building.visible=s.stage>=2&&s.stage<4;
    const target=s.parcel?delivery:s.stage===2?club:dealer;
    ring.visible=true;ring.position.set(target.x,1.3,target.y);
    const d=Math.round(dist(who,target)),angle=Math.atan2(target.y-who.y,target.x-who.x)-who.angle;
    const arrow="↑↗→↘↓↙←↖"[(Math.round(angle*4/Math.PI)+8)%8];
    const goal=s.parcel?"Matteotti · Y consegna": ["Nico in Piazza Libertà · X parla / Y consegna","X compra · 20 €","MAMM · Largo del Teatro 2 · X spara da 17–84","Riprese","Nico · X riscuoti","Y nuova consegna"][s.stage];
    const action=G.onFoot?`${nearest()?"G ruba":"G vicino a un mezzo"} · T torna al taxi`:s.ride?"E lascia il mezzo":"E scendi";
    hud.hidden=false;
    const mobileGoal=s.parcel?"Matteotti · CONSEGNA":["Nico · Piazza Libertà","AZIONE · Compra per 20 €","MAMM · Largo del Teatro 2 · AZIONE da 17–84","Riprese","Nico · AZIONE per riscuotere","Nico · Nuova consegna"][s.stage];
    const text=window.TAXI_TOUCH
      ?`${s.cash} € · ${mobileGoal} ${arrow} ${d}`
      :`${s.cash} € · ${goal} ${arrow} ${d} · ${action}`;
    if(hud.textContent!==text)hud.textContent=text;
  }
  return {frame};
}
