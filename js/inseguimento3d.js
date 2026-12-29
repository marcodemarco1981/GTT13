import {CHASERS} from "./cars3d.js?v=36";
import {FINE as SHIFT_FINE} from "./turni3d.js?v=3";
// Polizia e carabinieri inseguono, la guardia di finanza sta ai posti di blocco (la polizia locale fa solo le multe dei turni).
// Guida libera: livello da 1 a 5 stelle secondo il danno, più pattuglie, posti di blocco che si possono
// sfondare, e la possibilità di seminarli restando fuori vista. Le coordinate della simulazione sono x,y.
export function pursuit({T,root,G,game,unit,part,confiscate,save}){
  const M=window.GameMap,distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mobile=!!window.TAXI_TOUCH;
  const FINE=[0,10,40,90,180,350],UNITS=[0,1,2,3,4,6],patrols=[],barriers=[];
  let hint=false,corps=Math.random()*4|0;
  // Vista libera fra pattuglia e giocatore: un campione ogni 14 unità, i muri la interrompono.
  function sees(a,p){
    const d=distance(a,p),reach=G.onFoot?150:260;if(d>reach||G.onFoot&&G.walker?.hiding&&d>16)return false;
    for(let t=14;t<d-8;t+=14)if(M.collideBuildings(a.x+(p.x-a.x)*t/d,a.y+(p.y-a.y)*t/d,.5))return false;
    return true;
  }
  function wet(a,b){
    const d=distance(a,b);if(d>900)return false;
    for(let t=0;t<=d;t+=4)if(M.waterAt(a.x+(b.x-a.x)*t/(d||1),a.y+(b.y-a.y)*t/(d||1)))return true;
    return false;
  }
  // Percorso per strada fino al punto più vicino a chi scappa, sulla stessa riva quando c'è; altrimenti ci si ferma al ciglio.
  function around(a,b){
    const near=o=>{const n=M.nearestNode(o.x,o.y),m={x:M.nodeX[n],y:M.nodeY[n]};if(!wet(o,m))return n;
      let best=n,far=1e9;for(let i=0;i<M.N;i++){const d=Math.hypot(M.nodeX[i]-o.x,M.nodeY[i]-o.y);if(d<Math.min(far,420)&&!wet(o,{x:M.nodeX[i],y:M.nodeY[i]})){far=d;best=i;}}return best;};
    const way=M.aStar(near(a),near(b),false)?.poly||[];
    // Se il primo nodo è alle spalle si parte dal secondo.
    if(way.length>1&&distance(a,way[1])<distance(way[0],way[1])&&!wet(a,way[1]))way.shift();
    return way.length?way:[{x:a.x,y:a.y}]; // nessuna strada: resta sul ciglio
  }
  function start(where,blast){
    const angle=where.angle||0,back=blast?.grace>5?620:blast?260:65,from=blast||where;
    return {free:true,model:CHASERS[corps=(corps+1)%4],t:0,stars:0,still:0,siren:0,trail:[],age:0,unseen:0,seen:true,look:0,blocks:[],blockT:5,units:[],grace:blast?.grace||0,
      x:from.x-back*Math.cos(from.angle??angle),y:from.y-back*Math.sin(from.angle??angle),angle:from.angle??angle};
  }
  const need=q=>(7+q.stars*3+(q.filmed?5:0))*window.GttScelte.d.fuga;            // secondi fuori vista per far perdere le tracce
  function barrier(i){
    if(barriers[i])return barriers[i];
    const g=new T.Group();g.name="Posto di blocco";root.add(g);
    const fence=new T.Group();g.add(fence);
    for(let k=-3;k<=3;k++)part(fence,k%2?0xf9eedc:0xed3b25,0,2.4,k*1.8,.75,1.8,1.8);
    for(const k of [-5,5])part(fence,0x353639,0,1.45,k,1.2,3,1);
    return barriers[i]={g,fence,cars:[unit("gdf_defender"),unit(i%2?"ps_giulia":"cc_giulia")],vy:0,spin:0};
  }
  function clear(){for(const u of patrols)u?.(null);for(const b of barriers){b.g.visible=false;for(const c of b.cars)c(null);}}
  const calma=()=>{if(G.run)Object.assign(G.run,{peso:0,carri:false,allarme:0,chiama:false});};
  function lose(q,text){G.police=null;clear();calma();game.toast(text,"good",4200);}
  // Nascosto in un locale: il tempo per far perdere le tracce corre lo stesso, se non ti hanno visto entrare.
  function hidden(dt){
    const q=G.police;if(!q?.free)return;
    q.unseen+=dt*(q.seen?.6:1.6);if(q.unseen>need(q))lose(q,"Ti sei nascosto bene · le pattuglie se ne vanno");
  }
  function chase(dt,s,p){
    const q=G.police;
    if(!q?.free){clear();return;}
    if(!(dt>0))return;
    q.age+=dt;q.siren-=dt;q.t=Math.max(0,need(q)-q.unseen);
    if(q.siren<=0){q.siren=q.seen?4.4:7;game.audio.mix?.siren("police",q);}
    const speed=G.player.speed||0,moving=G.onFoot?distance(q.last||p,p)>dt*3:speed>6;
    q.last={x:p.x,y:p.y};
    // Vantaggio iniziale: la pattuglia è ancora per strada.
    if(q.grace>0){q.grace-=dt;q.unseen=0;q.seen=false;return;}
    // ---- vista ----
    if((q.look-=dt)<=0){
      q.look=.25;q.seen=sees(q,p)||q.units.some(u=>sees(u,p));
      if(q.seen&&q.unseen>4)game.toast("Ti hanno ritrovato!","bad",2200);
    }
    if(q.seen){q.unseen=0;q.spot={x:p.x,y:p.y};}
    else{
      q.unseen+=dt;
      if(!hint&&q.unseen>1){hint=true;game.toast("Non ti vedono più: resta nascosto finché le stelle non si spengono.","info",5200);}
      if(q.unseen>need(q))return lose(q,"Li hai seminati!");
    }
    // Le volanti non scavalcano l'acqua: se fra loro e la meta c'è un canale scoperto fanno il giro per strada.
    if(q.detour&&(!q.detour.length||(q.detourT-=dt)<=0))q.detour=null;
    if(!q.detour&&(q.wetT=(q.wetT||0)-dt)<=0){
      q.wetT=.2;const to=q.trail[0]||p;
      if(!(q.lift>1)&&distance(q,to)>3&&wet(q,to)){q.detour=around(q,p);q.detourT=6;q.trail.length=0;}
    }
    // ---- pattuglia di testa: segue la tua scia; se ti perde la segue solo fino all'ultimo punto visto ----
    if(q.seen||q.unseen<1.2)q.trail.push({x:p.x,y:p.y,angle:p.angle,lift:p.lift||0,time:q.age});
    while(q.trail.length>1&&q.trail[1].time<q.age-.85&&q.seen)q.trail.shift();
    if(!q.trail.length)q.trail.push({x:q.x,y:q.y,angle:q.angle,time:q.age});
    const back=q.detour?.[0]||q.trail[0],dx=back.x-q.x,dy=back.y-q.y,d=Math.hypot(dx,dy),gap=G.onFoot?24:6.6+window.GttMobility.own(G)[0]+(window.GttMobility.heavy(G)?4:0);
    // Un filo più lente del taxi a tavoletta: le curve e i vicoli fanno la differenza.
    const pace=window.GttScelte.d.pattuglie*(q.seen?62+q.stars*11:46)*(d>220?1.25:1),k=Math.min(q.detour?d:q.seen?Math.max(0,d-gap):d,dt*pace)/(d||1);
    q.x+=dx*k;q.y+=dy*k;
    q.lift=(q.lift||0)+((back.lift||0)-(q.lift||0))*Math.min(1,k*1.6+.02); // sui cavalcavia segue la strada, non il terreno sotto
    if(d>1.5)q.angle+=Math.atan2(Math.sin(Math.atan2(dy,dx)-q.angle),Math.cos(Math.atan2(dy,dx)-q.angle))*Math.min(1,dt*7);
    if(q.detour){if(d<4)q.detour.shift();if(!q.detour.length){q.detour=null;q.trail.length=0;}}
    else if(!q.seen&&d<6&&q.trail.length>1)q.trail.shift();
    else if(!q.seen&&d<6){ // arrivata all'ultimo punto: gira nei dintorni
      const r=M.nearestRoad(q.x+(Math.random()-.5)*160,q.y+(Math.random()-.5)*160);if(r)q.trail=[{x:r.x,y:r.y,angle:r.angle,time:q.age}];
    }
    (q.path??=[]).push({x:q.x,y:q.y,angle:q.angle,lift:q.lift});if(q.path.length>260)q.path.shift();
    // ---- le altre in colonna, sfalsate ----
    const count=UNITS[q.stars];q.units.length=0;
    for(let i=0;i<Math.max(count,patrols.length);i++){
      if(i>=count){patrols[i]?.(null);continue;}
      const h=q.path[Math.max(0,q.path.length-1-i*24)],side=i?(i%2?1:-1)*5:0;
      const u={x:h.x-27*i*Math.cos(h.angle)*.4-side*Math.sin(h.angle),y:h.y-27*i*Math.sin(h.angle)*.4+side*Math.cos(h.angle),angle:h.angle,lift:h.lift};
      q.units.push(u);
      // Una vettura nuova per fotogramma, per non fermare il gioco.
      if(i&&q.age>i*.4){patrols[i]??=unit(CHASERS[i%4]);patrols[i](u,q.age);}
    }
    // ---- posti di blocco ----
    if(q.stars>=3&&!G.onFoot&&q.seen&&(q.blockT-=dt)<=0){
      q.blockT=.5; // se qui non c'è posto si riprova subito
      const r=M.nearestRoad(p.x+215*Math.cos(p.angle),p.y+215*Math.sin(p.angle));
      if(r&&r.dist<26&&r.w>=18&&distance(p,r)>140&&!q.blocks.some(b=>distance(b,r)<120)){
        q.blockT=q.stars>=5?9:14;if(q.blocks.length>1)q.blocks.shift();
        const used=q.blocks.map(b=>b.slot),slot=used.includes(0)?1:0,b={x:r.x,y:r.y,angle:r.angle,w:r.w,slot,broken:false,age:0};
        q.blocks.push(b);const m=barrier(slot);m.fence.position.set(0,0,0);m.fence.rotation.set(0,0,0);
        game.toast("Posto di blocco più avanti · deviane o sfondalo","bad",3200);
      }
    }
    q.block=q.blocks.find(b=>!b.broken);
    for(let i=0;i<barriers.length;i++){
      const m=barriers[i],b=q.blocks.find(b=>b.slot===i);
      if(!b){m.g.visible=false;for(const c of m.cars)c(null);continue;}
      b.age+=dt;m.g.visible=true;m.g.position.set(b.x,.4,b.y);m.g.rotation.y=-b.angle;
      for(const j of [0,1]){const o=(j?1:-1)*(b.w*.5+1);m.cars[j]({x:b.x-Math.sin(b.angle)*o,y:b.y+Math.cos(b.angle)*o,angle:b.angle+(j?1.95:-1.2)},q.age);}
      if(b.broken){b.fly+=dt;m.fence.position.set(b.dir*46*b.fly,Math.max(0,22*b.fly-34*b.fly*b.fly),6*b.fly);m.fence.rotation.z=-b.dir*Math.min(1.5,b.fly*4);continue;}
      if(G.onFoot)continue;
      const big=window.GttMobility.heavy(G),far=big?window.GttMobility.own(G)[0]-1.4:9;
      const c=Math.cos(b.angle),n=Math.sin(b.angle),u=(p.x-b.x)*c+(p.y-b.y)*n,v=-(p.x-b.x)*n+(p.y-b.y)*c;
      if(Math.abs(u)<far&&Math.abs(v)<b.w*.5){
        if(speed>(big?42:72)){ // sfondato: ammaccature e un po' di velocità persa
          b.broken=true;b.fly=0;b.dir=(p.vx*c+p.vy*n)>=0?1:-1;p.vx*=.62;p.vy*=.62;p.dmg=Math.min(1,(p.dmg||0)+.18);
          game.audio.thud?.(1);G.camera.shake=Math.max(G.camera.shake,6);game.toast("Posto di blocco sfondato!","good",2200);
        }else{const back=(u>=0?far:-far)-u;p.x+=back*c;p.y+=back*n;Object.assign(p,{vx:0,vy:0,speed:0,vf:0,vs:0});b.held=true;}
      }
    }
    // ---- presa: fermo due secondi con una pattuglia addosso ----
    const long=G.onFoot?0:Math.max(0,window.GttMobility.own(G)[0]-10.4);
    const close=distance(p,q)<34+long||q.blocks.some(b=>!b.broken&&distance(p,b)<16+long);
    q.still=!moving&&close&&q.seen?q.still+dt:Math.max(0,q.still-dt*2);
    if(q.still>=2)caught(q,s);
  }
  function caught(q,s,carri=false){
    calma();
    if(s.shift){G.police=null;clear();game.fermato(carri);return;}
    const stars=q.stars,fine=s.mission?window.GttScelte.multa(SHIFT_FINE[stars]):Math.min(s.cash,window.GttScelte.multa(FINE[stars])),arrest=stars>=3,seized=arrest&&s.ride;
    if(!s.mission)s.cash-=fine;G.police=null;clear();
    let more="";
    if(arrest){confiscate();if(s.rockets||s.grenades||s.molotov){s.rockets=s.grenades=s.molotov=0;if(s.equipped>4)s.equipped=0;more=" · armi sequestrate";}}
    save?.(arrest,fine);
    game.toast(`${carri?"I carri armati ti hanno fermato · ":""}${arrest?"Arresto"+(seized?" · mezzo confiscato":"")+more:"Verbale"} · −${fine} €`,"bad",5200);
  }
  return {start,chase,hidden,clear,abbattuto(s){if(G.police?.free)caught(G.police,s,true);}};
}
