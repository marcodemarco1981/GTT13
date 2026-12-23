// Cose da usare a piedi con E: panchine, fontanelle, cestini, siepi per nascondersi, e l'autobus da passeggero.
// js/bars3d.js chiede il bersaglio, mostra il suggerimento e cede il controllo del personaggio finché "active" è vero.
export function createUse({THREE:T,scene,G,game,foot,fig,near,toast,person,personK,veil,rigid}){
  const M=window.GameMap,Q=window.GttMobility,mobile=!!window.TAXI_TOUCH;
  const free=()=>G.run?.free,used=new Map();
  let act=null,ride=null,owner=null,orbit=0,outside=false;
  const LABEL={panchina:"Siediti",fontanella:"Bevi",cestino:"Fruga nel cestino",pensilina:"Fermata",siepe:"Nasconditi"};
  const REACH={panchina:7,fontanella:7,cestino:5.5,pensilina:15,siepe:7};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*(3-2*k);
  const eur=v=>v.toFixed(2).replace(".",",")+" €";
  // ---------- soldi: contanti in guida libera, crediti durante il turno ----------
  function pay(euro,credits){
    const s=free();
    if(!s)return game.spendCredits(credits);
    if(s.cash<euro)return false;
    s.cash=Math.round((s.cash-euro)*100)/100;return true;
  }
  function earn(euro){const s=free();if(s)s.cash=Math.round((s.cash+euro)*100)/100;else{game.save.credits+=1;game.writeSave();}return s?"+"+eur(euro):"+1 credito";}
  function heal(health,stamina,sober=0){
    const s=free();if(s){s.health=Math.min(100,s.health+health);s.stamina=Math.min(100,s.stamina+stamina);if(s.health>=90)s.wounds=0;}
    foot.booze=Math.max(0,foot.booze-sober);
  }
  // ---------- bersagli ----------
  function target(){
    if(act||ride)return null;
    let best=null;
    for(const a of near(foot.x,foot.y,16)){
      if(a.state||a.burning||!LABEL[a.kind])continue;
      if(a.kind==="siepe"&&!(G.police?.free))continue;
      const c=Math.cos(a.yaw),s=Math.sin(a.yaw),dx=foot.x-a.x,dz=foot.y-a.z,lx=Math.abs(dx*c-dz*s)-a.hx,lz=Math.abs(dx*s+dz*c)-a.hz;
      const d=Math.hypot(Math.max(0,lx),Math.max(0,lz));
      if(d<REACH[a.kind]&&(!best||d<best.d))best={d,prop:a,kind:a.kind,label:LABEL[a.kind]};
    }
    return best;
  }
  const stop=()=>{const t=target();return t?.kind==="pensilina"?t.prop:null;};
  // ---------- gesti ----------
  function start(kind,prop,time,then){
    act={kind,prop,t:0,time,then,x:foot.x,y:foot.y};
    if(kind!=="panchina")foot.angle=Math.atan2(prop.z-foot.y,prop.x-foot.x);
  }
  const FINDS=[
    ()=>"Trovi "+earn(1+Math.round(Math.random()*4)*.5)+" in monete",
    ()=>"Trovi "+earn(2)+" in monete",
    ()=>{heal(8,20);return "Una bottiglietta ancora chiusa: la bevi";},
    ()=>"Un giornale di ieri: «Taxi in corsa per il centro, residenti perplessi»",
    ()=>"Un giornale di ieri: «Largo del Teatro, si gira un film d'azione»",
    ()=>"Uno scontrino e una mappa vecchia. Niente di utile",
    ()=>"Solo carta e un ombrello rotto"
  ];
  function use(t){
    const a=t.prop,key=a.id;
    if(owner!==G.run){owner=G.run;used.clear();}
    if(t.kind==="panchina"){
      // Si siede di lato: al centro può esserci già qualcuno.
      const c=Math.cos(a.yaw),s=Math.sin(a.yaw),lx=((foot.x-a.x)*c-(foot.y-a.z)*s)<0?-2.35:2.35;
      start("panchina",a,Infinity);Object.assign(act,{sx:a.x+lx*c,sz:a.z-lx*s,fx:s,fz:c});
      foot.angle=Math.atan2(c,s);
      toast(mobile?"Ti siedi · muoviti per alzarti":"Ti siedi · recuperi fiato e lucidità · muoviti per alzarti","info");return true;
    }
    if(t.kind==="siepe"){
      if(G.police?.free&&G.police.seen){toast("Ti stanno guardando: prima esci dalla loro vista","bad");return true;}
      start("siepe",a,Infinity);foot.hiding=true;toast("Nascosto dietro la siepe · muoviti per uscire","info");return true;
    }
    if(t.kind==="fontanella"){
      start("fontanella",a,1.5,()=>{
        const again=(used.get(key)||0)>G.animT;used.set(key,G.animT+25);
        if(again)return toast("Hai già bevuto: aspetta un momento","info");
        const tipsy=foot.booze>.06;heal(18,45,.25);toast("Acqua fresca"+(free()?" · salute +18":"")+(tipsy?" · un po' più lucido":""),"good");
      });
      game.audio.mix?.effect("stream",.2,{x:a.x,y:a.z},"world");return true;
    }
    if(t.kind==="cestino"){
      start("cestino",a,1.7,()=>{
        if(used.has(key))return toast("Hai già guardato qui","info");
        used.set(key,1);toast(FINDS[Math.random()*FINDS.length|0](),"info");
      });
      game.audio.mix?.effect("cups",.12,{x:a.x,y:a.z},"world");return true;
    }
    toast(mobile?"Tocca il numero della destinazione":"Scegli la destinazione con i tasti 1–5","info");return true;
  }
  const moving=k=>k.KeyW||k.ArrowUp||k.KeyS||k.ArrowDown;
  function gesture(dt,keys,playing){
    const a=act,u=fig.userData;
    if(playing)a.t+=dt;
    fig.visible=true;
    if(a.prop.state||free()?.down||a.t>.4&&moving(keys)){finish(false);return;}
    if(a.kind==="panchina"){
      foot.x=a.sx;foot.y=a.sz;u.sit=1;u.ground=.6;
      fig.position.set(a.sx-a.fx*.35,.92,a.sz-a.fz*.35);fig.rotation.set(0,-foot.angle,0);
      if(playing){
        heal(3*dt,30*dt,.02*dt);
        if((a.chat=(a.chat??7)-dt)<=0){a.chat=12+Math.random()*10;const p=G.peds.find(p=>Math.hypot(p.x-foot.x,p.y-foot.y)<30&&window.GttPassanti.calm(p));if(p){p.hello=1.4;p.pause=Math.max(p.pause,1.5);game.say(["Mandi!","Bella giornata, eh?","Si sta bene qui."][Math.random()*3|0]);}}
      }
      return;
    }
    const down=a.kind==="siepe"?Math.min(1,a.t*4):Math.sin(Math.PI*clamp(a.t/a.time,0,1));
    u.crouch=down>.5;u.pose=a.kind==="siepe"?null:"Interact";
    fig.scale.set(personK,personK*(1-.3*down),personK);
    fig.position.set(foot.x,.1,foot.y);fig.rotation.set(0,-foot.angle,-.26*down);
    if(a.t>=a.time)finish(true);
  }
  function finish(done){
    const a=act;act=null;if(!a)return;
    foot.hiding=false;Object.assign(fig.userData,{sit:0,crouch:false,pose:null});fig.scale.setScalar(personK);
    if(a.kind==="panchina"){foot.x=a.sx+a.fx*4;foot.y=a.sz+a.fz*4;}
    if(done)a.then?.();
  }
  // ============================================================
  // AUTOBUS
  // ============================================================
  const FARE=1.5,CRUISE=88;
  const PLACES=["Stazione FS","Piazza Primo Maggio","Teatro Nuovo","Piazzale Osoppo","Stadio Friuli","Ospedale S. M. della Misericordia","Piazzale Cella","Città Fiera"];
  const SHORT={"Ospedale S. M. della Misericordia":"Ospedale","Stazione FS":"Stazione","Piazza Primo Maggio":"P.zza Primo Maggio"};
  const stopNear=(x,y,max=520)=>{let b=null,d=max;for(const [sx,sy] of window.FURNITURE?.bus||[]){const l=Math.hypot(sx-x,sy-y);if(l<d){d=l;b={x:sx,y:sy};}}return b;};
  let menuAt=null,menuList=[];
  function menu(){
    if(ride)return ride.phase==="viaggio"?[{label:"Salta all'arrivo",use:()=>{skip();return "";}}]:[];
    const s=stop();if(!s)return [];
    if(menuAt===s.id&&menuList.t>performance.now())return menuList;
    menuAt=s.id;const out=[],p=G.player;
    if(Math.hypot(p.x-s.x,p.y-s.z)>420){const to=stopNear(p.x,p.y);if(to&&Math.hypot(to.x-s.x,to.y-s.z)>200)out.push({label:"Vicino al taxi",to});}
    for(const n of PLACES){
      if(out.length>4)break;
      const l=M.locs.find(l=>l.name===n);if(!l||Math.hypot(l.x-s.x,l.y-s.z)<650)continue;
      const to=stopNear(l.x,l.y,650);if(to)out.push({label:SHORT[n]||n,to});
    }
    menuList=out.map(o=>({label:o.label,use:()=>call(s,o)}));menuList.t=performance.now()+1500;
    return menuList;
  }
  // Punto e verso a distanza s lungo una polilinea.
  function track(pts){
    const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y));
    let hint=1;
    return {total:cum.at(-1),pts,cum,at(s){
      s=clamp(s,0,cum.at(-1));if(cum[hint-1]>s)hint=1;while(hint<cum.length-1&&cum[hint]<s)hint++;
      const a=pts[hint-1],b=pts[hint],k=(s-cum[hint-1])/((cum[hint]-cum[hint-1])||1);
      return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k};
    }};
  }
  // Mezzeria → corsia di destra, con gli angoli arrotondati.
  function lanePath(poly){
    const base=track(poly),out=[];
    for(let s=0;s<=base.total;s+=9){
      const a=base.at(s-7),b=base.at(s+7),p=base.at(s),l=Math.hypot(b.x-a.x,b.y-a.y)||1,r=M.nearestRoad(p.x,p.y),lane=Math.min(7,(r?.w||20)*.24);
      out.push({x:p.x-(b.y-a.y)/l*lane,y:p.y+(b.x-a.x)/l*lane});
    }
    for(let n=0;n<3;n++)for(let i=1;i<out.length-1;i++){out[i].x=(out[i-1].x+2*out[i].x+out[i+1].x)/4;out[i].y=(out[i-1].y+2*out[i].y+out[i+1].y)/4;}
    return out.length>1?track(out):null;
  }
  const roadPoint=(r,s,dir,lat)=>{
    s=clamp(s,0,r._total);let i=1;while(i<r.pts.length-1&&r._cum[i]<s)i++;
    const a=r.pts[i-1],b=r.pts[i],L=(r._cum[i]-r._cum[i-1])||1,k=(s-r._cum[i-1])/L,tx=(b.x-a.x)/L*dir,ty=(b.y-a.y)/L*dir;
    return {x:a.x+(b.x-a.x)*k-ty*lat,y:a.y+(b.y-a.y)*k+tx*lat,angle:Math.atan2(ty,tx)};
  };
  // Posizione s lungo una strada del punto più vicino.
  function locate(x,y){
    const n=M.nearestRoad(x,y);if(!n)return null;
    const r=M.roads[n.ri];return {r,s:r._cum[n.si]+Math.hypot(n.x-r.pts[n.si].x,n.y-r.pts[n.si].y),lat:(y-n.y)*Math.cos(n.angle)-(x-n.x)*Math.sin(n.angle),angle:n.angle};
  }
  function call(shelter,dest){
    if(ride||act)return "";
    const at=locate(shelter.x,shelter.z);if(!at||!at.r._cum)return "Da qui oggi non passa";
    const paid=pay(FARE,1);
    const dir=at.r.oneway||at.lat>=0?1:-1,lane=at.r.w*.24,end=clamp(at.s-10*dir,24,at.r._total-24),room=dir>0?end-24:at.r._total-24-end,back=Math.min(330,room);
    const pts=[];for(let d=back;d>=0;d-=8)pts.push(roadPoint(at.r,end-d*dir,dir,lane));
    pts.push(roadPoint(at.r,end+3*dir,dir,lane));
    const path=track(pts),p=path.at(0),q=path.at(4),angle=back>16?Math.atan2(q.y-p.y,q.x-p.x):pts.at(-1).angle;
    const c={road:at.r,s:end-back*dir,dir,lane,lat:lane,x:p.x,y:p.y,angle,baseSpeed:CRUISE,speed:0,color:2,yield:0,scale:1,dead:false,routeBus:true,cityService:true,lift:0};
    G.traffic=G.traffic.filter(o=>Math.hypot(o.x-p.x,o.y-p.y)>50);G.traffic.push(c);
    ride={c,path,s:0,phase:"arrivo",t:0,dest,run:G.run,from:shelter,stuck:0,control:paid?0:Math.random()<.5?9+Math.random()*10:0,paid};c.line=ride;ride.step=step;
    return (paid?"Biglietto "+(free()?eur(FARE):"1 credito"):"Non hai soldi: sali senza biglietto, occhio al controllore")+" · l'autobus per "+dest.label.toLowerCase().replace(/^p\.zza primo maggio/,"Piazza Primo Maggio")+" sta arrivando";
  }
  // Movimento del bus lungo il percorso (chiamato da updateTraffic in js/game.js al posto della simulazione normale).
  function step(c,dt){
    const r=ride;if(!r||c!==r.c){c.dead=true;return;}
    if(r.phase==="salita"||r.phase==="ferma"){c.speed=0;return;}
    let sp=window.GttArcade.trafficSpeed(G,c,CRUISE,dt);
    if(r.stuck>7){sp=Math.max(sp,Math.min(CRUISE*.6,c.speed+30*dt));if((r.push=(r.push||4)-dt)<=0){r.stuck=0;r.push=4;}}
    const a=r.path.at(r.s+10),b=r.path.at(r.s+48),h=Math.atan2(b.y-a.y,b.x-a.x),bend=Math.abs(Math.atan2(Math.sin(h-c.angle),Math.cos(h-c.angle)));
    sp=Math.min(sp,Math.max(22,CRUISE*(1-.72*Math.min(1,bend))),Math.sqrt(70*Math.max(0,r.path.total-r.s)));
    c.atRed=false;if(!(r.stuck>7))sp=window.Semafori.limit(c,22.5,sp);
    sp=Q.walker(G,c,dt,sp);
    r.stuck=sp<2&&!c.atRed&&r.path.total-r.s>4?r.stuck+dt:r.stuck>7?r.stuck:0;
    c.speed=sp;r.s=Math.min(r.path.total,r.s+sp*dt);
    const p=r.path.at(r.s),f=r.path.at(r.s+11),k=r.path.at(r.s-11),x=c.x,y=c.y;
    c.x=p.x;c.y=p.y;
    if(Math.hypot(f.x-k.x,f.y-k.y)>3){const w=Math.atan2(f.y-k.y,f.x-k.x);c.angle+=Math.atan2(Math.sin(w-c.angle),Math.cos(w-c.angle))*Math.min(1,dt*7);}
    c.road=M.roads[M.nearestRoad(c.x,c.y)?.ri]||c.road;
  }
  // Il bus torna alla simulazione normale, sulla strada in cui si trova.
  function letGo(c){
    c.line=null;c.hide=false;const at=locate(c.x,c.y);if(!at||!at.r._cum){c.dead=true;return;}
    const dir=at.r.oneway||Math.cos(at.angle-c.angle)>=0?1:-1;
    Object.assign(c,{road:at.r,s:at.s,dir,lat:at.lat*dir,lane:at.r.w*.24,baseSpeed:43,stopIn:null,platform:null,departure:0});
  }
  function board(){
    const r=ride,c=r.c,to=r.dest.to,way=M.routeTo(c.x,c.y,M.nearestNode(to.x,to.y));
    let path=null;
    if(way){
      const poly=way.poly.slice(1);                       // si parte dal primo nodo, a schermo scuro
      let cut=poly.length,d=70;for(let i=1;i<poly.length;i++){const l=Math.hypot(poly[i].x-to.x,poly[i].y-to.y);if(l<d){d=l;cut=i+1;}}
      if(cut>1)path=lanePath(poly.slice(0,cut));
    }
    if(!path||path.total<120){toast("Corsa sospesa"+(r.paid?": ti rimborsano il biglietto":""),"bad");const s=free();if(s&&r.paid)s.cash+=FARE;letGo(c);ride=null;return;}
    Object.assign(r,{path,s:14,phase:"viaggio",t:0,stuck:0});
    const p=path.at(14),q=path.at(26);Object.assign(c,{x:p.x,y:p.y,angle:Math.atan2(q.y-p.y,q.x-p.x),speed:0,stopIn:null,platform:null});
    G.traffic=G.traffic.filter(o=>o===c||Math.hypot(o.x-p.x,o.y-p.y)>45);
    foot.riding=true;orbit=0;outside=false;fig.visible=false;c.hide=true;cabin();
    game.audio.mix?.effect("bus-air",.24,null);
  }
  function skip(){if(ride?.phase==="viaggio"&&!ride.skip){ride.skip=true;veil(1,300);setTimeout(()=>{if(ride?.skip){ride.s=ride.path.total;ride.c.speed=0;const p=ride.path.at(ride.s);ride.c.x=p.x;ride.c.y=p.y;const k=ride.path.at(ride.s-14);ride.c.angle=Math.atan2(p.y-k.y,p.x-k.x);foot.x=p.x;foot.y=p.y;}},330);}}
  function leave(){ // scende dal lato destro, sul marciapiede
    const r=ride,c=r.c,n=M.nearestRoad(c.x,c.y),lat=Math.max(9,(n?.w||20)*.5+5-Math.min(7,(n?.w||20)*.24));
    foot.x=c.x+Math.cos(c.angle)*12-Math.sin(c.angle)*lat;foot.y=c.y+Math.sin(c.angle)*12+Math.cos(c.angle)*lat;
    for(let i=0;i<3;i++){const h=M.collideBuildings(foot.x,foot.y,2.4);if(!h)break;foot.x+=h.nx*h.push;foot.y+=h.ny*h.push;}
    foot.angle=c.angle;foot.riding=false;fig.visible=true;if(room)room.visible=false;
    c.hide=false;c.speed=0;ride=null;letGo(c);c.halt=3;
    foot.camReset?.();veil(0,380);
    game.audio.mix?.effect("bus-air",.24,c,"world");
    toast((n?.name?"Sei sceso in "+n.name:"Sei sceso")+(Math.hypot(G.player.x-foot.x,G.player.y-foot.y)>420?" · per tornare al taxi riprendi l'autobus"+(free()?" o premi T":""):""),"info");
  }
  function abort(){
    finish(false);
    if(ride){const c=ride.c;ride=null;foot.riding=false;c.hide=false;letGo(c);if(room)room.visible=false;veil(0,0);}
  }
  // ---------- interno ----------
  let room=null;
  function cabin(){
    if(!room){
      room=new T.Group();room.name="Interno dell'autobus";rigid?.(room);scene.add(room);
      const cube=new T.BoxGeometry(),M3=(c,r=.8,e=0)=>new T.MeshStandardMaterial({color:c,roughness:r,emissive:c,emissiveIntensity:e});
      const wall=M3(0xd9dde0,.8,.16),floor=M3(0x4a5056,.95,.05),dark=M3(0x50575e,.7,.12),seat=M3(0x1d5fae,.85,.12),pole=M3(0xf2b61d,.4,.15),lamp=new T.MeshBasicMaterial({color:0xfff6df});
      const add=(m,x,y,z,w,h,d)=>{const o=new T.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();o.matrixAutoUpdate=false;room.add(o);};
      add(floor,0,2.2,0,43,.3,8.7);add(wall,0,11.5,0,43,.3,8.7);add(wall,-21.4,6.9,0,.3,9.2,8.7);
      add(lamp,0,11.3,0,36,.08,.7);
      for(const s of [-1,1]){
        add(wall,0,3.75,s*4.3,43,3,.24);add(wall,0,10.9,s*4.3,43,1.1,.24);
        for(let x=-21;x<=21.1;x+=7)add(dark,x,7.8,s*4.3,.42,5.4,.3);
        add(pole,0,10.2,s*2.1,38,.16,.16);
        for(let x=-17;x<=10;x+=5.2){add(seat,x,4.6,s*2.75,2.1,.5,2.5);add(seat,x-1.1,6.3,s*2.75,.4,3.4,2.5);add(dark,x,3.4,s*2.75,.5,2.2,.5);}
        for(let x=-14;x<=14;x+=9.4)add(pole,x,6.8,s*1.3,.17,9,.17);
      }
      // davanti: parabrezza aperto, cruscotto, paratia dell'autista
      add(dark,21,3.8,0,1,3.2,8.6);add(wall,21.3,10.9,0,.4,1.2,8.6);add(dark,16.2,5.4,-2.6,.3,6.2,3.2);add(seat,18,6,-2.4,.5,4,2.4);
      const folk=mobile?1:3;
      room.userData.folk=Array.from({length:folk+1},(_,i)=>{
        const g=person(["#8a4f7d","#3f7d6a","#b5793b","#243247"][i]);g.scale.setScalar(.5);
        const [x,z]=i===folk?[18.9,-2.4]:[[4.2,-2.75],[-6.2,2.75],[-11.4,-2.75]][i];
        g.position.set(x,2.95,z);g.userData.seated=true;g.userData.rider=true;g.userData.ground=0;room.add(g);return g;
      });
    }
    room.visible=true;
  }
  const eye=new T.Vector3(),look=new T.Vector3();
  function camera(cam,dt){
    const c=ride.c,y0=c.lift||0,g=window.Terrain?.heightAt(c.x,c.y)||0,cs=Math.cos(c.angle),sn=Math.sin(c.angle);
    if(outside){
      const a=c.angle+orbit;eye.set(c.x-Math.cos(a)*62,24+y0+g,c.y-Math.sin(a)*62);
      cam.position.lerp(eye,ride.snap?1:1-Math.exp(-6*dt));ride.snap=false;cam.fov=56;cam.updateProjectionMatrix();cam.lookAt(c.x+cs*8,8+y0+g,c.y+sn*8);return;
    }
    // posto a destra, vicino al finestrino
    const lx=9.6,lz=2.5,sway=Math.sin(G.animT*1.7)*.05*Math.min(1,c.speed/50),a=c.angle+.62+orbit;
    cam.position.set(c.x+cs*lx-sn*lz,8.35+y0+g+sway,c.y+sn*lx+cs*lz);
    cam.fov=68;cam.updateProjectionMatrix();
    cam.lookAt(look.set(cam.position.x+Math.cos(a)*20,cam.position.y-1.1+sway*3,cam.position.z+Math.sin(a)*20));
  }
  function view(){if(!foot.riding)return false;outside=!outside;orbit=0;ride.snap=true;ride.c.hide=!outside;if(room)room.visible=!outside;return true;}
  function travel(dt,playing){
    const r=ride,c=r.c;
    if(G.run!==r.run||!G.traffic.includes(c)){if(foot.riding){foot.riding=false;fig.visible=true;}c.hide=false;if(room)room.visible=false;ride=null;veil(0,0);return;}
    if(!playing)return;
    r.t+=dt;
    if(r.phase==="arrivo"){
      if(r.path.total-r.s<1.5||r.t>40){r.phase="salita";r.t=0;c.stopIn=-.001;c.platform=null;c.speed=0;}
    }else if(r.phase==="salita"){
      c.stopIn=Math.max(-1.7,-r.t);
      const d=Q.gapTo(foot,c);
      if(!r.dark&&r.t>.9&&d<26){r.dark=true;r.t=1;veil(1,320);act=null;}
      if(r.dark&&r.t>1.4){r.dark=false;board();foot.x=c.x;foot.y=c.y;veil(0,450);}
      else if(!r.dark&&r.t>14){toast("L'autobus è ripartito senza di te","bad");ride=null;letGo(c);}
    }else if(r.phase==="viaggio"){
      foot.x=c.x;foot.y=c.y;foot.angle=c.angle;
      room.position.set(c.x,.5+(c.lift||0),c.y);room.rotation.y=-c.angle;
      if(r.path.total-r.s<1.5||r.off&&c.speed<4){r.phase="ferma";r.t=0;c.speed=0;veil(1,r.skip?0:320);}
      if(r.control&&r.t>r.control&&!r.skip&&!r.off){r.control=0;r.off=true;toast("Controllore! Senza biglietto: ti fa scendere qui","bad");}
      if(r.off)r.path.total=Math.min(r.path.total,r.s+c.speed*c.speed/70+2);
    }else if(r.t>.6)leave();
  }
  function getOff(){if(ride?.phase==="viaggio"&&!ride.off){ride.off=true;toast("Prenoti la fermata: l'autobus accosta","info");}return true;}
  function prompt(){
    if(!foot.riding||!ride)return "";
    const left=Math.max(0,ride.path.total-ride.s),sec=Math.round(left/70);
    return "Autobus · "+ride.dest.label+" · "+(sec>1?sec+" s":"in arrivo")+(mobile?"":"   |   E scendi   ·   C vista   ·   1 salta all'arrivo   ·   trascina per guardare");
  }
  // Fotogramma: restituisce true quando il personaggio è impegnato (seduto, nascosto, a bordo).
  function frame(dt,keys,playing){
    if(ride)travel(dt,playing);
    if(foot.riding){fig.visible=false;return true;}
    if(act){gesture(dt,keys,playing);return true;}
    return false;
  }
  return {target,stop,use,menu,frame,camera,view,getOff,prompt,abort,drag(d){orbit+=d;},get riding(){return !!foot.riding;},get ride(){return ride;},get act(){return act;}};
}
