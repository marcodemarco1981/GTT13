import {driveCar,PARKED_MODELS,modelOf,SERVICE,serviceMaterial,flashPhase} from "./cars3d.js?v=36";
import {backpack} from "./zaino.js?v=4";
import {filmSet} from "./set3d.js?v=5";
import {interventi} from "./interventi.js?v=28";
import {createItems} from "./oggetti3d.js?v=1";
import {createNongio,PARK} from "./nongio3d.js?v=13";
import {createJobs} from "./lavori3d.js?v=7";
import {createShiftJobs} from "./turni3d.js?v=3";
import {createMissions,loadFree} from "./missioni3d.js?v=3";
import {razzi,ROCKETS,THROWN} from "./razzi3d.js?v=12";

// Soldi, scorte e missioni si salvano a parte (js/missioni3d.js): nessuna scrittura nel profilo del tassista.
export function freePlay({THREE,scene,G,T,bars,taxi,fx,parkedCars,cyclists,rigid,takeTraffic,giveTraffic,dropTraffic,spawnPedFigure,vehicle,fallbackCar,active,reset,refresh,dom,occluders,blastParked,windowsNear,heatParked,flammable,char,crush}){
  // Set cinematografico fittizio, separato dalla geometria della città.
  const foot=bars.foot, dealer={x:9160,y:6810}, club={x:11076.95,y:5883.60};
  const delivery={x:8740,y:6920};
  const hud=document.createElement("div");
  hud.className="panel";
  hud.id="free-goal";
  hud.hidden=true;
  document.getElementById("app").append(hud);
  const enabled=()=>active()&&G.run?.practice&&!G.run.visitLabel&&G.state==="playing"&&!foot.inside&&!foot.riding;
  const missions=createMissions({G,game:T,hud});
  // done: quante volte è stata completata ogni missione; track: quella indicata in alto e sulle mappe.
  const done={},progress={track:"film"};
  const only=()=>G.run?.mission||null;   // missione unica durante un turno (js/turni3d.js)
  const track=id=>{if(id&&(!only()||id===only()))progress.track=id;return progress.track;};
  let state,bike,npc,set,ring,car,me,entry;
  const runners=[];
  const items=createItems(THREE);
  const weapon=razzi({items,heatParked,flammable,char,crush,
    onFire(where){const alone=nongio.remote(where);nongio.onFire(where);if(state&&!alone)response.report(1,{x:where.x,y:where.y,angle:foot.angle},true,{x:foot.x,y:foot.y,angle:foot.angle,fire:true});},THREE,scene,dom,G,game:T,bars,fx,parkedCars,blastParked,windowsNear,occluders,taxi,available:enabled,
    extraTargets:()=>[...(set?.root.visible?[set.root]:[]),...nongio.target()],
    onBlast(where,power=1){
      const s=state;if(!s)return;
      if(s.stage===2&&dist(where,club)<30){s.stage=4;s.fireSite=club;set?.hit(dist(foot,club));}
      {const w=G.onFoot?foot:G.player;response.report(power>=3?5:2,{x:where.x,y:where.y,angle:foot.angle},true,{x:w.x,y:w.y,angle:w.angle,grace:power>=3?16:3});}
    }});
  const nongio=createNongio({T:THREE,scene,G,game:T,bars,spawnPedFigure,weapon,fx,done,start:track,only});
  const mission=()=>state?.stage===2&&dist(foot,club)<85&&dist(foot,club)>16;
  const pack=backpack({THREE,scene,G,T,bars,available:enabled,interact,deliver,weapon,mission,items});
  const response=interventi({THREE,scene,G,T,bars,vehicle,spawnPedFigure,site:club,confiscate,save(arrest,fine){
    jobs.fail("arrestato");const s=state;if(!s?.mission)return;
    const run=G.run.parent;run.fines=G.run.fines=Math.round((run.fines+fine)*100)/100;
    if(arrest)s.over={ok:false,why:"ti hanno arrestato"};
  }});
  const jobs=createJobs({only,G,game:T,bars,nongio,done,start:track,report:(...a)=>response.report(...a),giveCar(){release(true);reset();}});
  const shifts=createShiftJobs({G,game:T,bars,offer:{film:{title:"Il film di Nico",pay:70},pellicola:{title:"La pellicola",pay:25},baracca:{title:"La baracca sul lago",pay:120},fuga:{title:"Passaggio scottante",pay:150},auto:{title:"Un’auto per Nongio",pay:170}}});
  const status=document.createElement("div");
  status.id="free-status";status.hidden=true;
  status.innerHTML='<span></span><label>Salute <progress max="100"></progress></label><label>Fiato <progress max="100"></progress></label>';
  hud.after(status);
  const [hp,energy]=status.querySelectorAll("progress");
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function init(){
    bike=cyclists.build("trekking","#df7423");cyclists.extra.add(bike);
    me=cyclists.person(3,false);cyclists.mount(bike,me);
    npc=spawnPedFigure("#473861",2);dressNico();
    npc.position.set(dealer.x,.5,dealer.y);
    ring=new THREE.Mesh(new THREE.RingGeometry(7,8,48),new THREE.MeshBasicMaterial({color:0xffbc47,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;scene.add(ring);
  }
  // Nico: felpa, berretto da regista, occhiali scuri e ciak, agganciati alle ossa del modello.
  const gear=new THREE.Group();gear.name="Nico · oggetti di scena";gear.visible=false;scene.add(gear);
  const cap=new THREE.Group(),slate=new THREE.Group();gear.add(cap,slate);
  function dressNico(){
    const M=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
    const put=(to,geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!window.TAXI_TOUCH;to.add(m);return m;};
    const red=M(0xb3202c),dark=M(0x15181c,.25,.3),white=M(0xf2efe6);
    put(cap,new THREE.SphereGeometry(.62,18,9,0,Math.PI*2,0,Math.PI*.5),red,0,.62,0).scale.set(1.04,.82,.98);
    const brim=put(cap,new THREE.CylinderGeometry(.5,.5,.06,18),red,.5,.64,0);brim.scale.set(1,1,.86);
    put(cap,new THREE.SphereGeometry(.07,8,6),red,0,1.13,0);
    for(const s of [-1,1])put(cap,new THREE.BoxGeometry(.07,.17,.26),dark,.56,.4,s*.17);
    put(cap,new THREE.BoxGeometry(.05,.05,.12),dark,.57,.43,0);
    put(slate,new THREE.BoxGeometry(.07,.95,1.25),dark,0,-.1,0);
    put(slate,new THREE.BoxGeometry(.075,.05,1.05),white,.005,.02,0);
    put(slate,new THREE.BoxGeometry(.075,.05,1.05),white,.005,-.24,0);
    const clap=new THREE.Group();clap.position.set(0,.42,-.6);clap.rotation.x=-.3;slate.add(clap);
    for(let i=0;i<6;i++)put(clap,new THREE.BoxGeometry(.09,.17,.21),i%2?dark:white,0,0,.105+i*.21);
  }
  let head,wrist;
  const turn=new THREE.Quaternion(),fix=new THREE.Quaternion(),bodyTurn=new THREE.Quaternion(),rest=new THREE.Quaternion(),euler=new THREE.Euler();
  let restKnown=false;
  function wearGear(){
    if(!head){head=npc?.getObjectByName("Head");wrist=npc?.getObjectByName("WristL");}
    gear.visible=!!head&&!!npc?.visible;
    if(!gear.visible)return;
    npc.updateWorldMatrix(true,true);
    npc.getWorldQuaternion(bodyTurn);head.getWorldQuaternion(turn);
    // Orientamento dell'osso a riposo rispetto al corpo: il berretto segue solo i movimenti della testa.
    if(!restKnown){rest.copy(bodyTurn).invert().multiply(turn).invert();restKnown=true;}
    cap.quaternion.copy(turn).multiply(rest);
    head.getWorldPosition(cap.position);
    if(wrist){
      wrist.getWorldPosition(slate.position);
      slate.quaternion.copy(bodyTurn).multiply(fix.setFromEuler(euler.set(0,.25,0)));
      slate.position.y-=.35;
    }
  }
  function prepare(){
    if(!bike){
      init();
      for(const model of [bike,npc,ring])model.visible=false;
    }
    return [bike,npc];
  }
  function confiscate(){
    const s=state;
    if(s.ride==="bike"){
      s.seized=true;s.bikes.splice(s.bikes.indexOf(s.mount),1);
      cyclists.dismount(s.mount.mesh);
      if(s.mount.mesh===bike)bike.visible=false;else{cyclists.extra.delete(s.mount.mesh);cyclists.put(s.mount.mesh);}
    }
    release(true);
    if(G.onFoot)bars.enterTaxi();
    Object.assign(G.player,{speed:0,vx:0,vy:0,vf:0,vs:0});
    reset();
  }
  function release(seized=false){
    if(!state?.ride)return;
    if(state.ride==="bike"){
      const {x,y,angle,lift,onBridge,deck}=G.player;
      Object.assign(state.mount,{x,y,angle,lift,onBridge,deck,speed:0});
      if(state.mount.mesh.userData.seat===me)cyclists.dismount(state.mount.mesh);
      state.mount=null;
    }
    if(entry){
      // Mezzo preso dal traffico: torna nella simulazione, vuoto e fermo.
      const c=state.stolenTraffic,p=G.player;
      if(!seized&&G.run?.free===state){
        Object.assign(c,{x:p.x,y:p.y,angle:p.angle,speed:0,abandoned:true,dmg:p.dmg||0,halt:0,localCar:false,lift:0});
        giveTraffic(c,entry);
      }else dropTraffic(entry);
      entry=null;car=null;
    }
    if(car){
      scene.remove(car);
      if(car.userData.procedural)car.traverse(obj=>obj.geometry?.dispose());
      car=null;
      if(!seized&&G.run?.free===state){
        const a=state.stolen,p=G.player;
        Object.assign(a,{x:p.x,z:p.y,yaw:-p.angle,dmg:p.dmg||0});
        if(!parkedCars.includes(a))parkedCars.push(a);
        state.left.set(a.id,a);
        refresh();
      }
    }
    if(G.run?.free===state)Object.assign(G.player,state.taxi);
    state.ride=null;taxi.userData.body.visible=true;
  }
  let bloccata=false;
  function nearest(){
    // Prima i mezzi fermi a portata di mano, poi quelli in movimento che si possono fermare con un cenno.
    let best=null,d=20;
    const solo=nongio.locked(foot);bloccata=false;
    // Vicino al laghetto, durante il lavoro, si riprende solo l'auto della fuga.
    const see=(kind,obj,l,moving=false)=>{if(l>=d)return;if(solo&&(kind==="parked"||kind==="traffic")&&obj!==state.stolen&&obj!==state.stolenTraffic){bloccata=true;return;}best={kind,obj,moving};d=l;};
    for(const a of state.bikes)see("bike",a,dist(foot,a));
    for(const a of parkedCars)if(!a.vx&&!a.vz)see("parked",a,Math.hypot(a.x-foot.x,a.z-foot.y));
    const still=c=>!((c.speed||0)>1.5)||c.halt>0;
    // Per i mezzi conta la distanza dalla carrozzeria: un bus si prende anche dal muso o dalla coda.
    const near=c=>window.GttMobility.gapTo(foot,c)+6;
    for(const b of G.bikes)if(!(b.down>0)&&still(b))see("cyclist",b,dist(foot,b));
    for(const c of G.traffic)if(!((c.lift||0)>6)&&still(c))see("traffic",c,near(c));
    if(best)return best;
    d=62;
    for(const b of G.bikes)if(!(b.down>0)&&!still(b))see("cyclist",b,dist(foot,b),true);
    for(const c of G.traffic)if(!((c.lift||0)>6)&&!still(c))see("traffic",c,near(c),true);
    return best;
  }
  // Nome del mezzo: [con articolo, "fermato", pulsante touch]
  const NAMES={bus:["l’autobus","Autobus fermato","RUBA BUS"],truck:["il camion","Camion fermato","RUBA CAMION"],van:["il furgone","Furgone fermato","RUBA FURGONE"],fire:["il camion dei pompieri","Pompieri fermati","RUBA CAMION"],ambulance:["l’ambulanza","Ambulanza fermata","RUBA MEZZO"]};
  const vehicleName=a=>a.kind==="traffic"&&NAMES[window.taxi3d?.trafficType?.(a.obj)]||["l’auto","Auto fermata","RUBA AUTO"];
  // Tipo di un'auto in sosta: decide prestazioni e motore come per quelle del traffico.
  const PARKED_TYPES={"blue-city-car":"city","blue-hatchback-car":"hatch","compact-suv":"suv",sports2:"sports",yaris:"hatch",i10:"city",stilo:"sedan",troc:"suv",volvo850:"sedan",xpeng:"sedan",glb:"suv",mini:"hatch",q3:"suv",wrangler:"suv",clio:"hatch",modely:"sports",x5:"suv",rs6:"sports",pandina:"city",p911:"sports",p911cab:"sports",smart:"city",cayenne:"suv",superb:"sedan",uno:"city",xtrail:"suv",p205:"hatch",e9:"sports",integra:"sports",m5:"sports",q3b:"suv",x5b:"suv",courier:"van",yu7:"suv",abarth:"hatch",giulia:"sedan",giulietta:"hatch",sandero:"hatch",discovery:"suv",omoda9:"suv",rrs:"suv",g900:"suv",w190:"sedan",sprinter:"van",vclass:"van",gle63:"suv"};
  const PARKED_NAMES={"smart": "Smart", "yaris": "Toyota Yaris", "i10": "Hyundai i10", "stilo": "Fiat Stilo", "troc": "Volkswagen T-Roc", "volvo850": "Volvo 850", "xpeng": "XPENG L03", "glb": "Mercedes GLB", "mini": "MINI Cooper", "q3": "Audi Q3", "wrangler": "Jeep Wrangler", "clio": "Renault Clio", "modely": "Tesla Model Y", "x5": "BMW X5 M", "rs6": "Audi RS6", "pandina": "Fiat Pandina", "p911": "Porsche 911", "p911cab": "Porsche 911 Turbo S Cabrio", "cayenne": "Porsche Cayenne", "superb": "Skoda Superb RS", "uno": "Fiat Uno", "xtrail": "Nissan X-Trail", "p205": "Peugeot 205 GTI", "e9": "BMW 3.0 CSL", "integra": "Acura Integra Type R", "m5": "BMW M5", "q3b": "Audi Q3", "x5b": "BMW X5", "courier": "Ford Transit Courier", "yu7": "Xiaomi YU7", "abarth": "Abarth 595", "giulia": "Alfa Romeo Giulia", "giulietta": "Alfa Romeo Giulietta", "sandero": "Dacia Sandero", "discovery": "Land Rover Discovery", "omoda9": "Omoda 9", "rrs": "Range Rover Sport", "g900": "Mercedes G Brabus", "w190": "Mercedes 190", "sprinter": "Mercedes Sprinter", "vclass": "Mercedes Classe V", "gle63": "Mercedes GLE 63 Coupé", "marco": "L’auto di Marco"};
  const PERF_DI=n=>window.GttAssetti.auto[n]?n:null; // il modello preciso, se ha il suo assetto (js/assetti.js)
  const parkedType=model=>{const n=(PARKED_MODELS[model]||"").split("#")[0];return PARKED_TYPES[n]||(window.GttMobility.PERF[n]?n:"sedan");};
  // Chi viene derubato scappa a piedi e poi sparisce.
  function flee(r,x,y,angle){
    const a=Math.atan2(y-foot.y,x-foot.x),side=[a,a+.7,a-.7,a+1.4,a-1.4].find(t=>!GameMap.collideBuildings(x+Math.cos(t)*30,y+Math.sin(t)*30,3))??a;
    cyclists.walk(r,x,y,side);runners.push({r,x,y,a:side,t:9});
    T.audio.mix?.effect("gasp",.2,{x,y},"voice");
    T.audio.say(["Ehi! È mia!","Al ladro!","Ma è impazzito?","Chiamo i vigili!"][Math.random()*4|0],true);
  }
  function runAway(dt){
    for(let i=runners.length-1;i>=0;i--){
      const w=runners[i];w.t-=dt;
      if(w.t<=0||!enabled()){cyclists.recycle(w.r);runners.splice(i,1);continue;}
      const nx=w.x+Math.cos(w.a)*25*dt,ny=w.y+Math.sin(w.a)*25*dt,hit=GameMap.collideBuildings(nx,ny,2.4);
      if(hit){w.a=Math.atan2(hit.ny,hit.nx)+(i%2?1:-1)*1.1;continue;}
      w.x=nx;w.y=ny;w.r.figure.position.set(nx,.35,ny);w.r.figure.rotation.y=-w.a;
    }
  }
  let stolenEmpty=false;
  function steal(a){
    stolenEmpty=!!a?.obj?.abandoned;
    if(!a&&bloccata)return T.toast("Nongio: «Lascia stare le altre, scappiamo con la nostra.»","info");
    if(!a)return T.toast(window.TAXI_TOUCH?"Avvicinati a un’auto o a una bici: comparirà il pulsante per fermarla o prenderla.":"Avvicinati a un’auto o a una bici: G ferma chi passa, poi G per prenderla.","info");
    const p=G.player,{kind}=a;
    if(a.moving){
      a.obj.halt=8;
      bars.facePoint(a.obj);bars.playerFig.userData.greet=1.7;setTimeout(()=>{bars.playerFig.userData.greet=0;},900);
      T.audio.say("Fermo!",true);
      return T.toast((kind==="cyclist"?"Ciclista fermato":vehicleName(a)[1])+" · avvicinati e "+(window.TAXI_TOUCH?"tocca "+(kind==="cyclist"?"PRENDI BICI":vehicleName(a)[2]):"premi G"),"info");
    }
    if(kind==="cyclist"){
      const b=a.obj,mesh=cyclists.take(b);if(!mesh)return;
      G.bikes.splice(G.bikes.indexOf(b),1);
      const r=cyclists.dismount(mesh);if(r)flee(r,b.x-Math.sin(b.angle)*4,b.y+Math.cos(b.angle)*4,b.angle);
      cyclists.extra.add(mesh);
      const item={x:b.x,y:b.y,angle:b.angle,lift:b.lift||0,onBridge:(b.lift||0)>0,mesh};
      state.bikes.push(item);a={kind:"bike",obj:item};
      // Restano in giro al massimo quattro bici rubate, oltre a quella arancione.
      if(state.bikes.length>5){const old=state.bikes.splice(1,1)[0];cyclists.extra.delete(old.mesh);cyclists.put(old.mesh);}
    }
    const cycle=a.kind==="bike";
    state.type=null;state.auto=null;state.electric=false;
    if(kind==="traffic"){
      const c=a.obj;entry=takeTraffic(c);if(!entry)return;
      state.type=entry.type;state.auto=PERF_DI(entry.key.startsWith(entry.type+"#")?modelOf(entry.type,entry.key.slice(entry.type.length)):entry.key);state.electric=window.GttScelte.elettrica(state.auto);
      car=entry.mesh;state.stolenTraffic=c;
      if(!c.abandoned)flee(cyclists.rider(),c.x+Math.sin(c.angle)*7,c.y-Math.cos(c.angle)*7,c.angle);
      // Dal bus scendono di corsa anche i passeggeri; la linea resta senza questa corsa.
      if(entry.type==="bus"){
        if(!c.abandoned)for(const [i,off] of [13,2,-10].entries()){
          const px=c.x+Math.cos(c.angle)*off-Math.sin(c.angle)*8,py=c.y+Math.sin(c.angle)*off+Math.cos(c.angle)*8,a=c.angle+Math.PI/2+(i-1)*.5,r=cyclists.rider();
          cyclists.walk(r,px,py,a);runners.push({r,x:px,y:py,a,t:8+i});
        }
        Object.assign(c,{routeBus:false,stopIn:null,platform:null,departure:0});
      }
      state.pickup={x:c.x,y:c.y,angle:c.angle,lift:c.lift||0,onBridge:(c.lift||0)>0,dmg:c.burnt?.8:c.dmg||0};
    }
    a=a.obj;
    if(kind==="parked"){
      car=driveCar(PARKED_MODELS[a.model])||fallbackCar(a);
      rigid(car);car.scale.setScalar(a.s);scene.add(car);
      state.type=parkedType(a.model);state.auto=PERF_DI((PARKED_MODELS[a.model]||"").split("#")[0]);state.electric=window.GttScelte.elettrica(state.auto);
      state.taken.add(a.id);state.stolen=a;state.left.delete(a.id);
      // Conserva gli indici usati dalla simulazione delle altre auto.
      a.original??={x:a.x,z:a.z,yaw:a.yaw,dmg:a.dmg};
      state.pickup={x:a.x,y:a.z,angle:-a.yaw,dmg:a.dmg||0};a.x=a.z=-1e6;refresh();
    }
    state.taxi={...p};state.ride=cycle?"bike":"car";
    if(cycle){state.mount=a;cyclists.mount(a.mesh,me);}
    const pos=cycle?a:state.pickup;
    Object.assign(p,{x:pos.x,y:pos.y,angle:pos.angle,vx:0,vy:0,speed:0,vf:0,vs:0,dmg:pos.dmg||0,
      lift:pos.lift||0,onBridge:!!pos.onBridge,deck:pos.deck||null});
    // enterTaxi vuole il giocatore accanto al mezzo.
    foot.x=p.x;foot.y=p.y;
    const how=!cycle&&(window.GttMobility.assetto(state.auto)||window.GttMobility.PERF[state.type]);
    if(how)T.toast((PARKED_NAMES[state.auto]||how.name||window.GttMobility.PERF[state.type]?.name)+" · "+how.note,"info",3600);
    bars.enterTaxi();reset();// Un mezzo occupato ha una vittima che telefona; per uno parcheggiato serve un testimone.
    response.report(kind==="bike"||kind==="cyclist"?1:2,p,(kind==="traffic"||kind==="cyclist")&&!stolenEmpty);
  }
  function interact(){
    const s=state;
    if(s.over)return T.toast("Torna al taxi per riprendere il turno","info");
    if(nongio.interact()||jobs.interact())return;
    if(s.mission==="pellicola")return deliver();
    if(s.mission&&s.mission!=="film")return T.toast("Segui l’indicazione in alto e avvicinati a piedi.","info");
    if(s.stage===0&&dist(foot,dealer)<24){
      s.stage=1;track("film");T.toast("Nico: «Giriamo da DA SAVIANO, in Largo del Teatro. Lanciarazzi di scena: "+(s.mission?"te lo presto":"20 €")+". Ci stai?»","info",6000);
    }else if(s.stage===1&&dist(foot,dealer)<24){
      if(!s.mission){if(s.cash<20)return T.toast("Fondi insufficienti · Y per una consegna","bad");s.cash-=20;}
      s.stage=2;s.rockets=ROCKETS;s.grenades=s.molotov=THROWN;s.equipped=5;s.light=false;
      T.toast(`Lanciarazzi, bombe e molotov · ${ROCKETS} l’uno · `+(window.TAXI_TOUCH?"MIRA, trascina, FUOCO":"tasto destro o B: mira · clic o F: fuoco"),"info",6000);
    }else if(mission()){
      if(!s.rockets)return T.toast("Razzi finiti · ricarica da Nico","bad");
      s.rockets--;weapon.launch();
      s.stage=3;s.flight=0;s.origin={x:foot.x,y:foot.y};
      bars.facePoint(club);T.audio._noise(.46,.19,"bandpass",870);
    }else if(s.stage===4&&dist(foot,dealer)<24){
      s.stage=5;done.film=(done.film||0)+1;s.cash+=70;window.GttCompiuta();T.toast("Fine delle riprese"+(s.mission?"":" · +70 €"),"good");
    }else if(s.stage>=2&&(s.rockets<ROCKETS||s.grenades<THROWN||s.molotov<THROWN)&&dist(foot,dealer)<24){
      if(!s.mission){if(s.cash<20)return T.toast("Fondi insufficienti · Y per una consegna","bad");s.cash-=20;}
      s.rockets=ROCKETS;s.grenades=s.molotov=THROWN;T.toast("Ricaricato · razzi, bombe e molotov"+(s.mission?"":" · −20 €"),"good");
    }else T.toast("Segui l’indicazione in alto e avvicinati a piedi.","info");
  }
  function deliver(){
    if(state.mission&&(state.mission!=="pellicola"||state.over))return;
    if(!state.parcel&&dist(foot,dealer)<24){state.parcel=true;track("pellicola");T.toast("Nico: «Porta la pellicola al montatore in Piazza Matteotti.»","info");}
    else if(state.parcel&&dist(foot,delivery)<45){state.parcel=false;state.cash+=25;done.pellicola=(done.pellicola||0)+1;window.GttCompiuta();T.toast("Pellicola consegnata"+(state.mission?"":" · +25 €"),"good");}
    else T.toast(state.parcel?"Consegna la pellicola in Piazza Matteotti":"Ritira la pellicola da Nico","info");
  }
  addEventListener("keydown",e=>{
    if(!enabled()||!state||state.down||state!==G.run.free||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
    if(!G.onFoot){if(e.code==="KeyG")alarm();return;}
    if(e.code==="KeyG")steal(nearest());
    if(e.code==="KeyX")interact();
    if(e.code==="KeyY")deliver();
    if(e.code==="KeyT"){
      foot.x=G.player.x;foot.y=G.player.y;bars.enterTaxi();reset();
    }
  });
  // Lampeggianti e sirena dei mezzi di servizio rubati: G passa da spenti a lampeggianti, poi anche sirena, poi di nuovo spenti.
  const beacons=new THREE.Group(),glow=new THREE.PointLight(0x3a7bff,0,95,1.6);beacons.add(glow);beacons.visible=false;scene.add(beacons);
  const serviceKind=()=>{
    const s=state;if(!s||s.ride!=="car")return "";
    const names=entry?[entry.key,entry.type]:[(PARKED_MODELS[s.stolen?.model]||"").split("#")[0]];return names.find(k=>SERVICE[k])||"";
  };
  let wailAt=0;
  function alarm(){
    const k=serviceKind();if(!k||G.onFoot)return false;
    state.alarm=((state.alarm||0)+1)%3;wailAt=0;
    T.toast(["Lampeggianti e sirena spenti","Lampeggianti accesi · ancora "+(window.TAXI_TOUCH?"SIRENA":"G")+" per la sirena","Sirena accesa"][state.alarm],"info",1800);
    return true;
  }
  // Il mezzo rubato al traffico è già nella flotta (userData.flash); quello preso da un parcheggio ha un modello suo.
  function flashOwn(phase,on){
    if(!state)return;state.flashing=on;
    if(entry){entry.mesh.userData.flash=on?.48:0;return;}
    car?.traverse?.(o=>{if(o.isMesh&&o.geometry.attributes.partId){o.userData.calm??=o.material;o.material=on?serviceMaterial(phase,false):o.userData.calm;}});
  }
  function beaconsFrame(){
    const k=enabled()&&!G.onFoot?serviceKind():"",on=!!k&&state.alarm>0;
    if(state&&!k)state.alarm=0;
    beacons.visible=on;glow.intensity=0;
    if(state?.flashing!==on||on)flashOwn(on?flashPhase():0,on);
    if(!on)return;
    const b=SERVICE[k],p=G.player,t=performance.now()*.001,left=flashPhase()===1;
    beacons.position.copy(taxi.position);beacons.rotation.set(0,-p.angle,0);
    glow.position.set(b[0],b[1]+1.5,left?-b[2]:b[2]);glow.intensity=window.TAXI_TOUCH?0:260;
    if(state.alarm===2&&t>wailAt&&G.state==="playing"){wailAt=t+4.4;T.audio.mix?.siren(k==="fire"||k==="ambulance"?k:"police",p);}
  }
  let step=0;
  function frame(dt){
    beaconsFrame();
    step=dt;pack.frame();weapon.frame(dt);shifts.frame(dt);
    if(!enabled())nongio.frame(0,false);
    if((foot.inside||foot.riding)&&state)response.hidden(dt);
    if(!enabled())gear.visible=false;
    if(state&&state!==G.run?.free){
      release();
      for(const b of state.bikes)if(b.mesh!==bike){cyclists.extra.delete(b.mesh);cyclists.put(b.mesh);}
      if(state.mission){for(const k in done)delete done[k];ended=null;}else shifts.forget();
      state=null;G.pins=null;
      for(const a of parkedCars)if(a.original){Object.assign(a,a.original);delete a.original;}
      refresh();
    }
    if(!enabled()){
      document.documentElement.classList.remove("filming");
      hud.hidden=true;
      status.hidden=true;
      // Nei turni niente guida libera, ma l'inseguimento per gli incidenti vale lo stesso.
      const run=G.run;
      if(active()&&run&&!run.practice&&!run.visit&&!run.visitLabel&&G.state==="playing")response.frame(dt,run.turno??={shift:true},G.onFoot?foot:G.player);
      else response.frame(0,null);
      set?.frame(0,null,0);
      if(bike)for(const m of [bike,npc,ring,car,...(state?.bikes||[]).map(b=>b.mesh)])if(m)m.visible=false;
      runAway(0);
      if(state?.ride&&(!active()||G.state==="menu")&&G.state!=="paused")release();
      return;
    }
    if(!bike)init();
    if(!state){
      const d=loadFree()||{};for(const k in done)delete done[k];Object.assign(done,d.done);progress.track=d.track||"film";
      const film=done.film?5:d.film===2?2:0;
      state=G.run.free={stage:film,cash:d.cash??40,kits:d.kits??1,wounds:0,health:100,stamina:100,rest:0,jump:0,down:0,fireAge:film===5?999:0,equipped:0,
        rockets:d.rockets??0,grenades:d.grenades??3,molotov:d.molotov??3,parcel:!!d.parcel,taken:new Set(),left:new Map(),bike:{x:9177,y:6808,angle:0,mesh:bike},bikes:[],mount:null,phase:0};
      if(only()){
        // Durante un turno: niente soldi, armi solo quelle che servono alla missione.
        const id=progress.track=only();ended=null;
        Object.assign(state,{mission:id,stage:0,cash:0,kits:1,rockets:0,grenades:0,molotov:0,parcel:false,fireAge:0,equipped:0,base:done[id]||0,known:false,over:null});
      }else if(loadFree())T.toast("Bentornato · "+state.cash+" €, missioni e scorte come le avevi lasciate","good",4200);
    }
    const s=state,p=G.player;
    nongio.frame(dt,true);jobs.frame(dt,!!G.police?.seen);if(!s.mission)missions.tick(dt,snapshot);
    if(!s.bikes.length&&!s.seized&&!s.placed){s.placed=true;s.bikes.push(s.bike);cyclists.dismount(bike);}
    runAway(dt);
    if(G.onFoot&&s.ride)release();
    if(s.assault){s.assault=false;response.report(1,foot);}
    response.frame(dt,s,G.onFoot?foot:p);
    const who=G.onFoot?foot:p;
    status.hidden=!G.onFoot&&!G.police?.free;
    const stars=G.police?.stars||0;
    const label=stars?"★".repeat(stars)+"☆".repeat(5-stars)+(G.police.grace>0?" · in arrivo":G.police.unseen>1?" · nascosto "+Math.ceil(G.police.t)+" s":" · ti vedono"):s.down?"A terra":s.crouch?"Accovacciato":"";
    if(status.firstChild.textContent!==label)status.firstChild.textContent=label;
    hp.value=s.health;energy.value=s.stamina;
    const cycling=s.ride==="bike";
    if(s.ride)taxi.userData.body.visible=false;
    if(car){car.visible=true;car.position.copy(taxi.position);car.rotation.y=(entry?0:Math.PI/2)-p.angle;}
    npc.visible=!s.mission||s.mission==="film"||s.mission==="pellicola";
    npc.rotation.y=-Math.atan2(who.y-dealer.y,who.x-dealer.x);
    if(cycling)s.phase+=dt*p.speed*.5;
    for(const b of s.bikes){
      const mine=cycling&&b===s.mount;
      b.mesh.visible=true;
      if(mine)cyclists.pose(b.mesh,{x:p.x,y:p.y,angle:p.angle,lift:p.lift,speed:p.speed,ph:b.ph=s.phase},dt);
      else cyclists.pose(b.mesh,{x:b.x,y:b.y,angle:b.angle,lift:b.lift,speed:0,ph:b.ph||0},dt);
    }
    if(s.stage>=2){
      set??=filmSet(THREE,scene,club,fx,T.audio);
      // I campioni sono messi in coda prima che il giocatore raggiunga il set.
      if(T.audio.mix&&!s.blastAudio){
        s.blastAudio=true;
        for(const name of ["rubble","glass","blast-far","blast"])T.audio.mix.recorded(name,true);
        T.audio.mix.recorded("fire");T.audio.mix.recorded("hose");
      }
    }
    if(s.stage!==3)weapon.scripted();
    else{
      const t=s.flight=Math.min(1,s.flight+dt*1.6);
      const to=new THREE.Vector3(club.x+7.17-s.origin.x,5,club.y-3.55-s.origin.y);
      weapon.scripted(s.origin.x+to.x*t,5+to.y*t,s.origin.y+to.z*t,to.clone().normalize(),dt);
      if(t===1){
        s.stage=4;s.fireSite=club;set.hit(dist(who,club));
      }
    }
    set?.frame(dt,s,dist(who,club));
    document.documentElement.classList.toggle("filming",G.onFoot&&(s.stage===3||s.stage===4&&!!set?.filming));
    // Finita una missione si passa alla prima ancora da fare.
    const total=Object.values(done).reduce((a,b)=>a+b,0);
    if(!s.mission&&ended!==null&&total>ended&&progress.track!=="pellicola")progress.track=IDS.find(id=>id!=="pellicola"&&!offer(id).locked&&!offer(id).done)||progress.track;
    ended=total;
    if(s.mission){
      if(!s.over&&(done[s.mission]||0)>s.base)s.over={ok:true};
      // Con i vigili che ti vedono al volante del tuo taxi, la targa la riconoscono.
      if(G.police?.free&&G.police.seen&&!G.onFoot&&!s.ride)s.known=true;
      if(s.over&&!s.over.ok&&!G.onFoot&&!s.ride||s.over?.ok&&!G.police?.free&&!G.onFoot&&!s.ride){hud.hidden=true;ring.visible=false;shifts.resume(s,s.over.ok,s.over.why);return;}
    }
    if(!s.mission&&offer(progress.track).locked)progress.track="film";
    const goal=s.over?back():aim(progress.track),target=goal.target;
    ring.visible=!!target;if(target)ring.position.set(target.x,1.3,target.y);
    const near=G.onFoot?nearest():null,hints=[];
    if(goal.key&&G.onFoot&&target&&dist(who,target)<24)hints.push(["X",goal.key]);
    if(progress.track==="pellicola"&&G.onFoot&&target&&dist(who,target)<40)hints.push(["Y",s.parcel?"consegna":"ritira"]);
    if(near)hints.push(["G",near.moving?near.kind==="cyclist"?"ferma il ciclista":"ferma "+vehicleName(near)[0]:near.kind==="cyclist"||near.kind==="bike"?"prendi la bici":"ruba "+vehicleName(near)[0]]);
    if(G.onFoot&&(s.over||dist(foot,p)>60&&!near))hints.push(["T","torna al taxi"]);
    if(!G.onFoot&&s.ride&&p.speed<4)hints.push(["E","lascia il mezzo"]);
    if(!G.onFoot&&serviceKind())hints.push(["G",["accendi i lampeggianti","accendi la sirena","spegni tutto"][s.alarm||0]]);
    missions.draw({goal,who,money:s.cash,hints,pay:s.mission&&G.run.pay});
    // Segnaposto sulle mappe e percorso sulla strada quando si guida.
    if((pinT-=dt)<=0){
      pinT=.6;
      G.pins=IDS.filter(id=>!s.mission||id===s.mission&&!s.over).map(id=>({id,o:offer(id),g:aim(id)})).filter(m=>(s.mission||!m.o.locked)&&m.g.target&&(m.id===progress.track||!m.o.done)).map(m=>({x:m.g.target.x,y:m.g.target.y,label:m.o.title,on:m.id===progress.track})).sort((a,b)=>a.on-b.on);
      const r=!G.onFoot&&target&&dist(p,target)>45?GameMap.routeTo(p.x,p.y,GameMap.nearestNode(target.x,target.y),G.route?.free?G.route.nodes:null):null;
      G.route=r?{poly:[...r.poly,{x:target.x,y:target.y}],nodes:r.nodes,free:true}:null;
    }
  }
  let pinT=0,ended=null;
  const IDS=["film","pellicola","auto","fuga"];
  const snapshot=()=>{const s=state;return {cash:s.cash,kits:s.kits,rockets:s.rockets,grenades:s.grenades,molotov:s.molotov,parcel:!!s.parcel,film:s.stage>=2?2:0,done:{...done},track:progress.track};};
  // Missione finita durante un turno: prima si seminano i vigili, poi si torna al taxi.
  function back(){
    const s=state,ok=s.over.ok;
    return {title:ok?"Missione compiuta":"Missione fallita",target:s.ride?s.taxi:G.onFoot?G.player:null,
      text:G.police?.free?"Semina le pattuglie, poi torna al taxi":s.ride?"Lascia il mezzo e torna al taxi":"Torna al taxi: il turno riprende"};
  }
  // Obiettivo di una missione: titolo, frase breve, punto da raggiungere.
  function aim(id){
    const s=state;
    if(id==="film")return {title:"Il film di Nico",target:s.stage===2?club:dealer,key:s.stage===2?"":s.stage>=5?"ricarica · 20 €":["parla",s.mission?"prendi il lanciarazzi":"compra · 20 €","","","riscuoti"][s.stage],
      text:["Incontra Nico in Piazza Libertà",s.mission?"Fatti dare il lanciarazzi di scena":"Compra il lanciarazzi di scena · 20 €",s.rockets?"Colpisci DA SAVIANO, in Largo del Teatro":"Razzi finiti: ricarica da Nico","Riprese in corso","Torna da Nico a riscuotere","Da Nico ricarichi razzi, bombe e molotov"][s.stage]};
    if(id==="pellicola")return {title:"La pellicola",target:s.parcel?delivery:dealer,text:s.parcel?"Consegnala in Piazza Matteotti":"Ritirala da Nico in Piazza Libertà"};
    if(id==="baracca")return jobs.goal("auto");
    return jobs.goal(id);
  }
  function offer(id){
    const s=state,busy=jobs.active();
    return {film:{title:"Il film di Nico",text:"Un’esplosione da girare in Largo del Teatro",pay:70,done:done.film,active:s.stage>0&&s.stage<5},
      pellicola:{title:"La pellicola",text:"Da Piazza Libertà a Piazza Matteotti, tutte le volte che vuoi",pay:25,done:done.pellicola,active:!!s.parcel},
      baracca:{title:"La baracca sul lago",text:"Una notte di fuoco con Nongio",pay:120,done:done.baracca,active:!!nongio.goal()},
      fuga:{title:"Passaggio scottante",text:"Semina i vigili e porta Nongio in stazione",pay:150,done:done.fuga,active:busy==="fuga",locked:done.auto?"":"Prima: Un’auto per Nongio"},
      auto:{title:"Un’auto per Nongio",text:"Rubane una, brucia la baracca sul lago e scappa",pay:290,done:done.auto,active:busy==="auto"||nongio.busy()}}[id];
  }
  missions.connect({
    list:()=>IDS.map(id=>({id,...offer(id),at:aim(id).target,on:progress.track===id})),
    pick(id){
      track(id);pinT=0;
    },
    quit(){const s=state;if(!s?.mission)return;if(!s.over?.ok)s.over={ok:false,why:"abbandonata"};if(s.ride||G.onFoot)T.toast("Torna al taxi per riprendere il turno","info");},
    wipe(){missions.erase();for(const k in done)delete done[k];progress.track="film";nongio.replay();
      Object.assign(state,{stage:0,cash:40,kits:1,rockets:0,grenades:3,molotov:3,parcel:false,equipped:0,fireAge:0});T.toast("Si ricomincia da zero","info");}
  });
  for(const ev of ["pagehide","visibilitychange"])addEventListener(ev,()=>{if(state&&!state.mission&&state===G.run?.free)missions.save(snapshot());});
  // Etichetta del pulsante touch: compare solo con un mezzo a portata.
  function mezzo(){
    if(enabled()&&state&&!G.onFoot&&serviceKind())return ["LAMPEGGIANTI","SIRENA","SPEGNI"][state.alarm||0];
    if(!enabled()||!state||!G.onFoot||state.down)return "";
    const n=nearest();if(!n)return "";
    return n.moving?"FERMA":n.kind==="bike"||n.kind==="cyclist"?"PRENDI BICI":vehicleName(n)[2];
  }
  return {report:(...a)=>state&&response.report(...a),nongio,mezzo,frame,prepare,held(){pack.held();if(enabled()&&npc)wearGear();else gear.visible=false;},capture:pack.capture,weapon,shot(camera){if(state&&G.onFoot){nongio.look(camera,step);weapon.shot(camera);set?.shot(camera,state);}}};
}
