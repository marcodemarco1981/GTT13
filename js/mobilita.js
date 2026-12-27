// Le distanze s sono quelle di pointAtRoad, sempre misurate dal primo punto.
(()=>{
  const stops=new Map(),walks=new Set(),bays=new Map();
  // Ingombro dei mezzi: mezza lunghezza e mezza larghezza. Un bus è lungo il doppio di un'auto: un cerchio non basta.
  const CAR=[10.4,4.4],SIZES={bus:[22.5,4.7],truck:[19,5],fire:[17.5,5.2],ambulance:[13,4.7],van:[11.5,4.5],pickup:[11.7,4.5]};
  const sizeOf=type=>SIZES[type]||CAR;
  const size=c=>sizeOf(window.taxi3d?.trafficType?.(c));
  // Mezzo guidato dal giocatore: il taxi, oppure quello rubato (js/libera.js scrive free.type).
  const own=G=>G.run?.free?.ride==="car"?sizeOf(G.run.free.type):CAR;
  const heavy=G=>own(G)[0]>16;
  // Come va ogni mezzo rispetto al taxi (1 = uguale): punta, ripresa, sterzo, freni, tenuta, danni subiti. Si regola qui.
  const PERF={
    taxi:{max:1,acc:1,turn:1,brake:1,grip:1,hurt:1},
    sedan:{max:1.04,acc:1,turn:1,brake:1,grip:1,hurt:1,name:"Berlina",note:"equilibrata"},
    city:{max:.86,acc:.9,turn:1.18,brake:1.05,grip:1,hurt:1.2,name:"Citycar",note:"lenta ma agilissima"},
    hatch:{max:.94,acc:1.02,turn:1.1,brake:1.04,grip:1.04,hurt:1.1,name:"Utilitaria",note:"agile e pronta"},
    suv:{max:1,acc:.9,turn:.9,brake:.92,grip:.95,hurt:.75,name:"SUV",note:"robusto, meno agile"},
    sports:{max:1.34,acc:1.5,turn:1.1,brake:1.4,grip:1.15,hurt:1.25,name:"Sportiva",note:"velocissima, ma delicata"},
    marco:{max:1.08,acc:1.08,turn:.98,brake:1.05,grip:1.05,hurt:.85,name:"L’auto di Marco",note:"comoda e veloce: riportagliela intera"},
    pickup:{max:.95,acc:.86,turn:.86,brake:.88,grip:.88,hurt:.65,name:"Pickup",note:"robusto, tende a scivolare"},
    van:{max:.84,acc:.72,turn:.82,brake:.84,grip:.9,hurt:.8,name:"Furgone",note:"lento a ripartire"},
    ambulance:{max:1.06,acc:.86,turn:.82,brake:.95,grip:.92,hurt:.75,name:"Ambulanza",note:"veloce ma alta e pesante"},
    truck:{max:.66,acc:.42,turn:.58,brake:.7,grip:.95,hurt:.4,name:"Camion",note:"lento, pesante, quasi indistruttibile"},
    bus:{max:.68,acc:.4,turn:.58,brake:.72,grip:.95,hurt:.4,name:"Autobus",note:"lento, pesante e lungo 15 metri: allarga le curve"},
    fire:{max:.8,acc:.52,turn:.6,brake:.76,grip:.95,hurt:.35,name:"Camion dei pompieri",note:"pesante ma veloce"}
  };
  // Tachimetro: unico punto in cui la velocità di gioco diventa km/h.
  const kmh=v=>Math.round(Math.abs(v||0)*1.08);
  // Le auto vere hanno il loro assetto (js/assetti.js): da lì vengono anche i numeri della guida facile.
  const assetti=new Map();
  function assetto(nome){
    const a=nome&&window.GttAssetti.auto[nome];if(!a)return null;
    if(!assetti.has(nome)){
      const pot=a.cv/a.massa*1000,q=190*(pot/110)**.8/262; // il taxi vale circa 262 cavalli di gioco per tonnellata
      assetti.set(nome,{max:Math.min(1.5,Math.max(.6,(a.punta/205)**.75)),acc:Math.min(2.3,Math.max(.42,q**.85)),turn:a.sterzo,brake:.55+.45*a.tenuta,grip:a.tenuta,hurt:Math.min(1.35,Math.max(.4,(1400/a.massa)**.6)),assetto:a,
        note:(a.davanti===1?"trazione anteriore":a.davanti===0?"trazione posteriore":"trazione integrale")+" · "+a.cv+" CV"+(a.motore==="e"?" elettrici":"")+" · "+a.massa+" kg"});
    }
    return assetti.get(nome);
  }
  const perf=G=>G.run?.free?.ride==="car"&&(assetto(G.run.free.auto)||PERF[G.run.free.type])||window.GttScelte.perf; // il taxi: secondo il modello scelto
  // Punti lungo il mezzo del giocatore, per gli urti di quelli lunghi.
  const spine=G=>{const l=own(G)[0]-4.2;return [l,l/2,0,-l/2,-l];};
  // Spinta per far uscire un cerchio (x,y,r) dal rettangolo di un mezzo; null se non si toccano.
  function push(x,y,r,o,angle,[hl,hw]){
    const dx=x-o.x,dy=y-o.y;if(Math.abs(dx)>hl+hw+r||Math.abs(dy)>hl+hw+r)return null;
    const c=Math.cos(angle),s=Math.sin(angle),a=dx*c+dy*s,b=dy*c-dx*s;
    const ex=a-Math.max(-hl,Math.min(hl,a)),ey=b-Math.max(-hw,Math.min(hw,b)),d=Math.hypot(ex,ey);
    let nx,ny,out;
    if(d>1e-5){if(d>=r)return null;nx=ex/d;ny=ey/d;out=r-d;}
    else if(hw-Math.abs(b)<=hl-Math.abs(a)){nx=0;ny=b<0?-1:1;out=r+hw-Math.abs(b);}
    else{nx=a<0?-1:1;ny=0;out=r+hl-Math.abs(a);}
    return {nx:nx*c-ny*s,ny:nx*s+ny*c,push:out};
  }
  // Distanza di un punto dalla carrozzeria (0 = a contatto).
  function gapTo(p,o,sz=size(o)){
    const c=Math.cos(o.angle),s=Math.sin(o.angle),dx=p.x-o.x,dy=p.y-o.y;
    return Math.hypot(Math.max(0,Math.abs(dx*c+dy*s)-sz[0]),Math.max(0,Math.abs(dy*c-dx*s)-sz[1]));
  }
  // Urto fra il mezzo del giocatore e uno del traffico, quando almeno uno dei due è lungo.
  function clash(G,c){
    const sz=size(c),mine=own(G),p=G.player;
    if(sz[0]<16&&mine[0]<16)return undefined; // due auto: resta il cerchio di sempre
    if(Math.hypot(c.x-p.x,c.y-p.y)>sz[0]+mine[0]+6)return null;
    let best=null;
    for(const off of mine[0]>16?spine(G):[6,0,-6]){
      const h=push(p.x+Math.cos(p.angle)*off,p.y+Math.sin(p.angle)*off,4.2,c,c.angle,sz);
      if(h&&(!best||h.push>best.push))best=h;
    }
    return best;
  }
  // Mezzo fermo sulla strada (il taxi lasciato lì, il furgone degli operai, l'ambulanza): chi arriva si ferma prima della
  // carrozzeria, comunque sia messo di traverso; se c'è spazio dopo un po' lo aggira rallentando.
  function barrier(G,c,dt,speed){
    const list=[];
    if(G.onFoot||Math.abs(G.player.speed||0)<5)list.push([G.player,own(G)]);
    if(G.crew)list.push([G.crew,sizeOf("van")]);
    if(G.rescue)list.push([G.rescue,sizeOf("ambulance")]);
    let near=false;
    for(const [o,[hl,hw]] of list){
      if(Math.abs((o.lift||0)-(c.lift||0))>5)continue;
      const dx=o.x-c.x,dy=o.y-c.y;if(Math.abs(dx)>140||Math.abs(dy)>140)continue;
      const cs=Math.cos(c.roadAngle??c.angle),sn=Math.sin(c.roadAngle??c.angle),t=o.angle-Math.atan2(sn,cs),[cl,cw]=size(c);
      const ex=Math.abs(Math.cos(t))*hl+Math.abs(Math.sin(t))*hw,ey=Math.abs(Math.sin(t))*hl+Math.abs(Math.cos(t))*hw;
      const ahead=dx*cs+dy*sn,side=dy*cs-dx*sn,free=ey+cw+.6;
      if(ahead>-(ex+cl)&&ahead<ex+cl+70&&Math.abs(c.lat+side-c.lane)<free+2)near=true; // il posto in corsia è ancora occupato
      if(ahead<=-ex*.5||Math.abs(side)>=free-1)continue;
      const gap=ahead-ex-cl-11; // margine per poter sterzare e aggirare
      if(gap>90||gap<-ex-cl)continue;
      if(gap<14&&(c.speed||0)<6&&!c.dodge&&!c.line&&!c.localCar&&(c.waitBlock=(c.waitBlock||0)+dt)>2.2){
        // passa dal lato del centro strada, se la corsia opposta è libera
        const to=c.lat+side-free-1.2;
        if(to>-(c.road.w/2-cw+1)&&!occupied(G,{...c,x:c.x,y:c.y},to,12,cl+ex*2+75,o))c.dodge={lat:to};
        else c.waitBlock=.8;
      }
      const tight=gap+10; // finché non è uscito di lato avanza solo nello spazio che resta
      speed=c.dodge?Math.min(speed,tight<=0?0:Math.min(16,Math.sqrt(40*tight))):gap<=0?0:Math.min(speed,Math.sqrt(150*gap),gap/dt);
    }
    if(!near){c.dodge=null;c.waitBlock=0;}
    return speed;
  }
  // Allontana dal taxi parcheggiato i mezzi che seguono un percorso già scritto (pattuglie, soccorsi).
  function avoid(G,p){
    if(!G.onFoot)return p;
    const o=G.player;if(Math.abs(p.x-o.x)>32||Math.abs(p.y-o.y)>32)return p;
    let best=null;for(const k of [9,0,-9]){const h=push(p.x+Math.cos(p.angle)*k,p.y+Math.sin(p.angle)*k,5.4,o,o.angle,own(G));if(h&&(!best||h.push>best.push))best=h;}
    return best?{...p,x:p.x+best.nx*best.push,y:p.y+best.ny*best.push}:p;
  }
  // Chi guida si ferma davanti al giocatore a piedi, in qualunque modalità di guida.
  function walker(G,c,dt,speed){
    const w=G.walker;c.waitsFoot=false;
    if(!G.onFoot||!w||w.inside||w.riding||speed<=0||(c.lift||0)>5)return speed;
    const dx=w.x-c.x,dy=w.y-c.y;if(Math.abs(dx)>130||Math.abs(dy)>130)return speed;
    const cs=Math.cos(c.angle),sn=Math.sin(c.angle),[hl,hw]=size(c),ahead=dx*cs+dy*sn;
    if(ahead<=0||Math.abs(dy*cs-dx*sn)>hw+3)return speed;
    const gap=ahead-hl-5;
    if(gap>90)return speed;
    c.waitsFoot=gap<4;
    return gap<=0?0:Math.min(speed,Math.sqrt(150*gap),gap/dt);
  }
  // Quanto due carrozzerie sono una dentro l'altra (0 = staccate): rettangoli orientati, appena più stretti del vero.
  function inside(a,[al,aw],b,[bl,bw]){
    const dx=b.x-a.x,dy=b.y-a.y;if(Math.hypot(dx,dy)>al+bl+aw+bw)return 0;
    const ac=Math.cos(a.angle),as=Math.sin(a.angle),bc=Math.cos(b.angle),bs=Math.sin(b.angle);let least=Infinity;
    for(const [x,y] of [[ac,as],[-as,ac],[bc,bs],[-bs,bc]]){
      const d=Math.abs(ac*x+as*y)*(al-.5)+Math.abs(ac*y-as*x)*(aw-.5)+Math.abs(bc*x+bs*y)*(bl-.5)+Math.abs(bc*y-bs*x)*(bw-.5)-Math.abs(dx*x+dy*y);
      if(d<=0)return 0;least=Math.min(least,d);
    }
    return least;
  }
  function overlap(G,c,at=c){
    const mine=size(c),level=o=>Math.abs((o.lift||0)-(c.lift||0))<4;let worst=0;
    for(const o of G.traffic)if(o!==c&&level(o))worst=Math.max(worst,inside(at,mine,o,size(o)));
    if(G.onFoot&&level(G.player))worst=Math.max(worst,inside(at,mine,G.player,own(G)));
    if(G.crew)worst=Math.max(worst,inside(at,mine,G.crew,sizeOf("van")));
    if(G.rescue)worst=Math.max(worst,inside(at,mine,G.rescue,sizeOf("ambulance")));
    for(const o of G.services?.values()||[])worst=Math.max(worst,inside(at,mine,o,sizeOf(o.type)));
    return worst;
  }
  // Ultimo controllo prima di muoversi: se il passo porta dentro un altro mezzo resta dov'era. Dopo un po' di attesa fa
  // retromarcia, se dietro è libero, e aspetta: così l'altro passa, oppure c'è lo spazio per girargli attorno.
  function settle(G,c,before,dt,point){
    if(c.parked||c.abandoned||c.line)return false;
    const now=overlap(G,c);
    if(now>0&&now>overlap(G,c,before)-.01){
      Object.assign(c,before);c.speed=0;c.jam=(c.jam||0)+dt;c.jammed=true;return true;
    }
    c.jammed=false;c.jam=Math.max(0,(c.jam||0)-dt*.4);return false;
  }
  function backing(G,c,dt,point){
    if(c.rest>0){c.rest-=dt;return true;}
    if(!(c.back>0)){
      if(!c.jammed||!(c.jam>2.4+(c.order||0)%5*.8))return false;
      c.back=16;c.jam=0;
    }
    const step=Math.min(c.back,9*dt),s=c.s-c.dir*step;
    const at=s>1&&s<c.road._total-1?point(c.road,s,c.dir,c.lat):null;
    if(!at||overlap(G,c,{...at})>overlap(G,c)||G.peds.some(o=>!(o.down>0)&&Math.hypot(o.x-at.x,o.y-at.y)<size(c)[0]+2&&(o.x-at.x)*Math.cos(at.angle)+(o.y-at.y)*Math.sin(at.angle)<0)){c.back=0;c.rest=1+Math.random()*2;c.jammed=false;return true;}
    c.s=s;c.back-=step;c.x=at.x;c.y=at.y;c.angle=at.angle;c.gx=c.gy=c.ga=0;c.speed=0;
    if(c.back<=.01){c.back=0;c.rest=1.5+Math.random()*2;c.jammed=false;c.waitBlock=3;}
    return true;
  }
  // Strade strette: quando arriva qualcuno di fronte ci si accosta al bordo destro, quanto basta per passare in due.
  function meeting(G,c){
    if(c.road.oneway||c.lane>=4.7)return false;
    const cs=Math.cos(c.angle),sn=Math.sin(c.angle);
    return G.traffic.some(o=>{
      const dx=o.x-c.x,dy=o.y-c.y,a=dx*cs+dy*sn;
      return o!==c&&a>-24&&a<120&&Math.abs(dy*cs-dx*sn)<14&&Math.cos(o.angle-c.angle)<-.6;
    });
  }
  function reset(){stops.clear();walks.clear();bays.clear();}
  // Sosta breve del traffico: un posto libero sul lato destro di una strada a senso unico, fuori dalla carreggiata.
  function registerBay(r,i,covered,slots,lat){
    if(!r.oneway||r.lvl||r.w<36||!r._cum)return;
    const start=r._cum[i-1],end=r._cum[i],a=r.pts[i-1],b=r.pts[i];
    if(end-start<266)return;
    const tx=(b.x-a.x)/(end-start),ty=(b.y-a.y)/(end-start);
    for(const slot of slots){
      const s=start+slot.s;
      if(slot.side!==1||slot.s<204||s>end-55||stops.get(r)?.some(p=>Math.abs(p.s-s)<100))continue;
      let clear=true;
      for(let d=-128;d<=48;d+=11)if(covered(a.x+(slot.s+d)*tx,a.y+(slot.s+d)*ty,r,5)){clear=false;break;}
      if(!clear)continue;
      // si entra di muso: liberi anche i posti subito prima e subito dopo
      for(const o of slots)if(o.side===1&&Math.abs(o.s-slot.s)<56)o.busy=true;
      if(!bays.has(r))bays.set(r,[]);
      bays.get(r).push({s,start,end,lat});
      break;
    }
  }
  function localTraffic(G,point){
    if(G.traffic.some(c=>c.localCar))return;
    for(const [road,list] of bays)for(const bay of list){
      const pair=[];
      for(const follow of [false,true]){
        const s=bay.s-(follow?165:112),lane=4,pos=point(road,s,1,lane);
        const distance=Math.hypot(pos.x-G.player.x,pos.y-G.player.y);
        if(distance<630||distance>1600||G.traffic.some(o=>Math.hypot(o.x-pos.x,o.y-pos.y)<65))break;
        pair.push({...pos,road,s,dir:1,lane,lat:lane,localCar:true,
          baseSpeed:follow?61:27,speed:follow?48:27,color:follow?1:4,yield:0,scale:1,dead:false,
          bay:follow?null:bay});
      }
      if(pair.length===2){G.traffic.push(...pair);return;}
    }
  }
  // Anche le berline già in viaggio possono usare un tratto appena caricato.
  function plan(G,c){
    if(c.localCar||c.dir!==1||Math.abs(c.lat-4)>.3)return;
    const list=bays.get(c.road);
    if(!list||!["city","sedan"].includes(window.taxi3d.trafficType(c)))return;
    const b=list.find(b=>b.s-c.s>75&&b.s-c.s<158);
    if(!b)return;
    c.localCar=true;c.lane=4;
    if(c.color%3===0&&!G.traffic.some(o=>o.bay&&o.road===c.road&&o.bay.s===b.s))c.bay=b;
  }
  // OSM divide lo stesso viale in più tratti. Conserva corsia e velocità
  // solo se il nodo è condiviso, la quota coincide e la direzione è ammessa.
  const links=new WeakMap();
  function continueRoad(c,roads){
    const r=c.road;
    if(!links.has(r)){
      const end=r.pts.at(-1),prev=r.pts.at(-2);
      const yaw=Math.atan2(end.y-prev.y,end.x-prev.x);
      let next=null,best=.74;
      for(const q of roads){
        if(q===r||!q.oneway||q.lvl!==r.lvl||q.w<Math.max(18,r.w-6)||q._total<8)continue;
        const [a,b]=q.pts;
        if(a.x!==end.x||a.y!==end.y)continue;
        const dot=Math.cos(Math.atan2(b.y-a.y,b.x-a.x)-yaw);
        const score=dot+(q.name===r.name ? .12 : 0);
        if(dot>.72&&score>best){best=score;next=q;}
      }
      links.set(r,next);
    }
    const next=links.get(r);
    if(!next)return;
    c.road=next;c.s-=r._total;
    c.lane=c.localCar?4:next.w*.24;
    c.bay=null;c.leaving=false;
    if(c.passing)c.returning=true;
  }
  // Agli incroci: strade che toccano la fine di quella percorsa, anche a metà (incroci a T). Chi arriva sceglie dove
  // svoltare, rallenta e prosegue; l'inversione resta solo in fondo ai vicoli ciechi.
  let nodes=null;
  const nodeKey=p=>p.x+","+p.y,open=r=>!!r._cum&&!/pedestrian|footway|path|cycle|steps|service|track/.test(r.cls);
  function junctions(){
    nodes=new Map();
    for(const r of window.GameMap.roads)if(open(r))r.pts.forEach((p,i)=>{const k=nodeKey(p);if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push({r,i});});
  }
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function choose(c){
    if(!nodes)junctions();
    const r=c.road,n=r.pts.length,e=c.dir>0?r.pts[n-1]:r.pts[0],b=c.dir>0?r.pts[n-2]:r.pts[1],h=Math.atan2(e.y-b.y,e.x-b.x),long=size(c)[0]>16;
    const list=[];let sum=0;
    for(const {r:q,i} of nodes.get(nodeKey(e))||[])for(const dir of [1,-1]){
      if(q===r||q.oneway&&dir<0)continue;
      const to=q.pts[i+dir];if(!to||(dir>0?q._total-q._cum[i]:q._cum[i])<14)continue;
      const turn=wrap(Math.atan2(to.y-e.y,to.x-e.x)-h);if(Math.abs(turn)>(long?1.8:2.3))continue;
      const w=(.15+Math.max(0,Math.cos(turn)))*(q.w>=21?1:long?.1:.45)*((q.lvl||0)===(r.lvl||0)?1:.5)+.01;
      list.push({q,i,dir,turn,w});sum+=w;
    }
    let k=Math.random()*sum;return list.find(o=>(k-=o.w)<=0)||list[0]||null;
  }
  // Rallenta prima della svolta scelta.
  function bend(c,speed){
    if(c.parked||c.line)return speed;
    const left=c.dir>0?c.road._total-c.s:c.s;if(left>85)return speed;
    if(c.exit===undefined||c.exitFrom!==c.road||c.exitDir!==c.dir){c.exit=choose(c);c.exitFrom=c.road;c.exitDir=c.dir;}
    const t=c.exit?Math.abs(c.exit.turn):3.1;if(t<.35)return speed;
    const v=c.exit?Math.max(15,40-17*t):9;return Math.min(speed,Math.sqrt(v*v+90*Math.max(0,left-6)));
  }
  // Fine della strada raggiunta: true se il mezzo ha proseguito.
  function turnInto(c){
    const e=c.exitFrom===c.road&&c.exitDir===c.dir&&c.exit!==undefined?c.exit:choose(c);c.exit=undefined;
    if(!e)return false;
    const {q,i,dir}=e,p=q.pts[i],to=q.pts[i+dir],l=Math.hypot(to.x-p.x,to.y-p.y)||1;
    const room=(dir>0?q._total-q._cum[i]:q._cum[i])-4,along=((c.x-p.x)*(to.x-p.x)+(c.y-p.y)*(to.y-p.y))/l;
    c.road=q;c.dir=dir;c.s=q._cum[i]+dir*Math.max(.5,Math.min(room,along));
    c.lane=c.lat=q.w*.24;c.dodge=null;c.swing=0;c.waitBlock=0;
    if(c.localCar)Object.assign(c,{localCar:false,bay:null,passing:null,returning:false,leaving:false,signal:0,roadAngle:undefined});
    if(c.routeBus)Object.assign(c,{stopIn:null,platform:null,departure:0});
    return true;
  }
  // Curve morbide: quando la direzione della strada cambia di colpo, la differenza si riassorbe avanzando.
  function smooth(c,pos,dt){
    const step=(c.speed||0)*dt;
    if(c.rawAngle!==undefined&&(Math.abs(wrap(pos.angle-c.rawAngle))>.03||c.rawRoad!==c.road)){
      const x=c.x+Math.cos(c.angle)*step-pos.x,y=c.y+Math.sin(c.angle)*step-pos.y;
      if(Math.hypot(x,y)<30){c.gx=x;c.gy=y;c.ga=wrap(c.angle-pos.angle);}else c.gx=c.gy=c.ga=0;
    }
    c.rawAngle=pos.angle;c.rawRoad=c.road;
    if(c.gx||c.gy||c.ga){
      const k=Math.exp(-step/9),k2=Math.exp(-step/8);c.gx*=k;c.gy*=k;c.ga*=k2;
      if(Math.abs(c.gx)+Math.abs(c.gy)<.02&&Math.abs(c.ga)<.004)c.gx=c.gy=c.ga=0;
      return {x:pos.x+c.gx,y:pos.y+c.gy,angle:pos.angle+c.ga};
    }
    return pos;
  }
  function occupied(G,c,lat,back,front,skip=null){
    const yaw=c.roadAngle??c.angle,tx=Math.cos(yaw),ty=Math.sin(yaw);
    const test=o=>{
      if(o===c||o===skip||o.road===c.road&&o.s===c.s||Math.abs((o.lift||0)-(c.lift||0))>4)return false;
      const dx=o.x-c.x,dy=o.y-c.y,d=dx*tx+dy*ty;
      if(d< -back||d>front)return false;
      return Math.abs(c.lat+dy*tx-dx*ty-lat)<8;
    };
    return test(G.player)||G.traffic.some(test)||G.bikes.some(test)||G.peds.some(test)||
      G.rivals?.some(test);
  }
  function maneuver(G,c,dt,speed,point){
    const lane=c.lane;
    c.signal=0;
    if(c.bay){
      const b=c.bay,gap=b.s-c.s;
      if(c.parked){
        c.dwell-=dt;
        if(c.dwell>0||occupied(G,c,lane,74,32))return 0;
        c.parked=false;c.leaving=true;
      }
      if(c.leaving){
        c.signal=-1;
        if(gap> -18&&occupied(G,c,lane,35,27))return 0;
        const u=Math.min(1,-gap/34);
        c.lat=b.lat+(lane-b.lat)*u*u*(3-2*u);
        if(u>=1){c.bay=null;c.leaving=false;c.signal=0;}
        return Math.min(speed,19);
      }
      if(gap<78)c.signal=1;
      if(gap>=48)speed=Math.min(speed,Math.sqrt(21*21+68*(gap-48)));
      if(gap<48){
        if(gap>39){
          const spot=point(c.road,b.s,1,b.lat);
          if(occupied(G,c,b.lat,9,65)||window.taxi3d.parkedCars?.some(o=>Math.hypot(o.x-spot.x,o.z-spot.y)<19)){
            c.bay=null;c.signal=0;return speed;
          }
        }else if(occupied(G,c,b.lat,6,Math.min(32,gap+16))){
          return 0;
        }
        const u=Math.min(1,1-gap/42);
        if(u>0)c.lat=lane+(b.lat-lane)*u*u*(3-2*u);
        if(gap<.15){
          c.s=b.s;c.lat=b.lat;c.parked=true;c.dwell=9;c.signal=0;
          return 0;
        }
        speed=Math.min(speed,21,Math.sqrt(40*gap),(gap-.05)/dt);
      }
      return speed;
    }
    const left=lane-9.2;
    if(!c.passing){
      const space=bays.get(c.road)?.find(b=>c.s>b.start+28&&c.s<b.s-72);
      if(!space||speed<22||c.road.w<36)return speed;
      const slow=G.traffic.find(o=>o!==c&&o.road===c.road&&o.dir===c.dir&&o.s-c.s>31&&
        o.s-c.s<64&&Math.abs(o.lat-lane)<4&&o.speed>8&&o.speed+14<c.baseSpeed&&!o.passing);
      if(!slow||occupied(G,c,left,62,132))return speed;
      c.passing=slow;
    }
    if(!c.returning&&(c.s-c.passing.s>25||c.passing.parked||!G.traffic.includes(c.passing))&&
       !occupied(G,c,lane,23,34))c.returning=true;
    const aim=c.returning?lane:left;
    if(Math.abs(aim-c.lat)>.01){
      c.signal=c.returning?1:-1;
      if(!occupied(G,c,aim,20,23))c.lat+=Math.sign(aim-c.lat)*Math.min(Math.abs(aim-c.lat),11*dt);
      else speed=Math.min(speed,18);
    }else if(c.returning){
      c.lat=lane;c.passing=null;c.returning=false;
    }
    return speed;
  }
  function shelter(road,s,side,offset){
    if(!road?._cum||!Number.isFinite(s)||road.lvl||road.w<21||offset>road.w/2+17||s<26||s>road._total-26)return;
    if(road.oneway&&side<0)return;
    if(!stops.has(road))stops.set(road,[]);
    stops.get(road).push({s,side,offset});
  }
  function nextStop(c){
    let best=null,dist=Infinity;
    for(const a of stops.get(c.road)||[]){
      const gap=(a.s-c.s)*c.dir-10;
      if(a.side===c.dir&&gap>0&&gap<dist){best=a;dist=gap;}
    }
    return best;
  }
  function serviceOrigin(G,point){
    for(const [road,list] of stops){
      for(const stop of list){
        const dir=stop.side,s=stop.s-dir*150;
        if(s<15||s>road._total-15)continue;
        const lane=road.w*.24,pos=point(road,s,dir,lane);
        const d=Math.hypot(pos.x-G.player.x,pos.y-G.player.y);
        if(d<660||d>1850||G.traffic.some(c=>Math.hypot(c.x-pos.x,c.y-pos.y)<65))continue;
        return {...pos,road,s,dir,lane,lat:lane,baseSpeed:43,speed:0,color:2,
          yield:0,scale:1,dead:false,routeBus:true};
      }
    }
  }
  function busSpeed(c,dt,cruise){
    if(c.abandoned)return 0; // rubato e lasciato: niente fermate né passeggeri
    if(c.stopIn<0){
      c.stopIn-=dt;
      if(c.stopIn> -3.4)return 0;
      c.departure=.001;c.stopIn=null;c.platform=null;
    }
    if(c.departure){
      c.departure+=dt;
      if(c.departure<1.6)return Math.min(cruise,24*c.departure);
      c.departure=0;
    }
    const a=nextStop(c);
    if(!a)return cruise;
    const gap=(a.s-c.s)*c.dir-10;
    if(gap<.15){
      c.s=a.s-10*c.dir;c.platform=a;c.stopIn=-.001;
      return 0;
    }
    return Math.min(cruise,Math.sqrt(70*gap),(gap-.05)/dt);
  }
  function blocked(p,road,pos,speed=p.speed||0){
    if(Math.abs(p.lift||0)>4)return false;
    const dx=pos.x-p.x,dy=pos.y-p.y;
    const a=dx*Math.cos(p.angle)+dy*Math.sin(p.angle);
    if(Math.abs(dy*Math.cos(p.angle)-dx*Math.sin(p.angle))>road.w*.5+6)return false;
    const clearance=p.cityService?21:12;
    return a> -clearance&&a<clearance+Math.max(0,speed)*1.5;
  }
  function pedestrian(G,pd,dt,point){
    if(!pd.crossing){
      if(!walks.has(pd.road)||pd.crossed||pd.sp>15||pd.pause>0)return false;
      const gap=(14-pd.s)*pd.dir;
      if(gap<0||gap>pd.sp*dt)return false;
      pd.s=14;pd.crossing={from:pd.lat,wait:0,walking:false};
    }
    const a=pd.crossing;
    if(!a.walking){
      a.wait+=dt;
      const center=point(pd.road,14,1,0);
      if(a.wait>7){pd.crossing=null;pd.crossed=true;return false;}
      if(a.wait<.65||blocked(G.player,pd.road,center)||
        G.traffic.some(c=>blocked(c,pd.road,center))||
        G.bikes.some(c=>!c.down&&blocked(c,pd.road,center,c.sp)))return true;
      a.walking=true;
    }
    pd.lat-=Math.sign(a.from)*Math.max(10,pd.sp)*dt;
    if(pd.lat*Math.sign(a.from)<=-Math.abs(a.from)){
      pd.lat=-a.from;pd.crossing=null;pd.crossed=true;
    }
    return true;
  }
  function limit(G,c,speed){
    const aid=G.rescue;
    if(aid&&aid.road===c.road&&c.dir===aid.dir){
      const gap=(aid.s-c.s)*c.dir;
      if(gap>0&&gap<105)speed=Math.min(speed,Math.sqrt(100*Math.max(0,gap-(c.cityService?33:24))));
    }
    for(const pd of G.peds){
      if(!pd.crossing||pd.road!==c.road||pd.down>0)continue;
      const d=(14-c.s)*c.dir;
      if(d<=0||d>110)continue;
      // Non inchiodare sotto le strisce: il pedone attende il passaggio.
      if(!pd.crossing.walking&&d<(c.cityService?23:14)+c.speed*c.speed/150)continue;
      speed=Math.min(speed,Math.sqrt(110*Math.max(0,d-(c.cityService?26:17))));
    }
    return speed;
  }
  function rescue(G,dt,point){
    let a=G.rescue;
    if(a&&(a.run!==G.run||!G.peds.includes(a.patient)||a.age>=13)){
      G.rescue=null;return;
    }
    if(!a){
      const patient=G.peds.find(p=>p.down>1.5&&p.road&&!p.road.lvl&&Math.hypot(p.x-G.player.x,p.y-G.player.y)<130);
      if(!patient)return;
      const road=patient.road,dir=road.oneway||patient.s>=45?1:-1;
      const stop=Math.max(11,Math.min(road._total-11,patient.s-dir*17));
      let start=Math.max(11,Math.min(road._total-11,stop-dir*77));
      const end=Math.max(11,Math.min(road._total-11,stop+dir*94));
      // Cerca un punto d'ingresso libero prima di creare il mezzo.
      while(true){
        const pos=point(road,start,dir,road.w*.2);
        const occupied=o=>Math.abs(o.lift||0)<4&&Math.hypot(o.x-pos.x,o.y-pos.y)<21;
        if(!occupied(G.player)&&!G.traffic.some(occupied))break;
        if(start===stop)return;
        start+=dir*Math.min(6,Math.abs(stop-start));
      }
      a=G.rescue={run:G.run,patient,road,dir,start,stop,end,s:start,age:0};
    }
    a.age+=dt;
    const u=a.age;
    const ease=v=>v*v*(3-2*v);
    if(u<2.6){
      const next=a.start+(a.stop-a.start)*ease(u/2.6);
      const pos=point(a.road,next,a.dir,a.road.w*.2);
      const blocked=o=>Math.abs(o.lift||0)<4&&Math.hypot(o.x-pos.x,o.y-pos.y)<19;
      if(blocked(G.player)||G.traffic.some(blocked)){
        a.stop=a.s;a.age=2.6;
      }else a.s=next;
    }else if(u>9){
      const desired=a.stop+(a.end-a.stop)*ease(Math.min(1,(u-9)/4));
      const next=a.s+a.dir*Math.min(42*dt,Math.abs(desired-a.s));
      const pos=point(a.road,next,a.dir,a.road.w*.2);
      const blocking=o=>Math.abs(o.lift||0)<4&&Math.hypot(o.x-pos.x,o.y-pos.y)<19&&
        Math.hypot(o.x-pos.x,o.y-pos.y)<Math.hypot(o.x-a.x,o.y-a.y);
      if(!blocking(G.player)&&!G.traffic.some(blocking))a.s=next;
    }else a.s=a.stop;
    Object.assign(a,point(a.road,a.s,a.dir,a.road.w*.2));
    if(a.age<6.8)a.patient.down=Math.max(a.patient.down,.45);
  }
  window.GttMobility={settle,backing,meeting,PERF,perf,assetto,kmh,size,sizeOf,own,heavy,spine,push,gapTo,clash,walker,barrier,avoid,reset,shelter,walks,stops,bays,registerBay,localTraffic,plan,maneuver,continueRoad,bend,turnInto,smooth,nextStop,serviceOrigin,busSpeed,pedestrian,limit,rescue};
})();
