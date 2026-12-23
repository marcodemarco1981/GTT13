// Fatti che capitano per strada, uno alla volta: auto in panne da spingere, scippo, portafoglio perso, tamponamento.
// Si annunciano a voce, si raggiungono con la freccia in alto e si risolvono a piedi. js/bars3d.js mostra bersaglio e scelte.
export function createEvents({THREE:T,scene,G,game,foot,keys,toast,person,personK,report,fx}){
  const M=window.GameMap,Q=window.GttMobility,mobile=!!window.TAXI_TOUCH;
  let run=null,wait=40,ev=null,last="",figs=null,bag=null,beacon=null;
  const free=()=>G.run?.free,me=()=>G.onFoot?foot:G.player,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),pick=l=>l[Math.random()*l.length|0];
  const chip=document.createElement("div");chip.className="errand-chip hidden";document.getElementById("app").append(chip);
  const say=(who,t,kind="info")=>{game.say(t,true);toast(who+": «"+t+"»",kind);};
  function reward(euro,rep,text){
    const s=free();if(s)s.cash=Math.round((s.cash+euro)*100)/100;else if(euro)game.earn(euro);
    game.changeRep(rep);
    toast(text+(euro?" · +"+euro+" €":"")+(!s&&rep?" · reputazione "+(rep>0?"+":"")+rep:""),rep<0?"info":"good");
  }
  const point=(r,s,dir,lat)=>{
    s=Math.max(0,Math.min(r._total,s));let i=1;while(i<r.pts.length-1&&r._cum[i]<s)i++;
    const a=r.pts[i-1],b=r.pts[i],L=(r._cum[i]-r._cum[i-1])||1,k=(s-r._cum[i-1])/L,tx=(b.x-a.x)/L*dir,ty=(b.y-a.y)/L*dir;
    return {x:a.x+(b.x-a.x)*k-ty*lat,y:a.y+(b.y-a.y)*k+tx*lat,angle:Math.atan2(ty,tx)};
  };
  // Tratto di strada vicino, libero e abbastanza lungo.
  function road(min,max,width=19,space=60){
    const o=me(),list=[];
    for(const r of M.roads){
      if(r.lvl||!r._cum||r.w<width||r._total<space*2+40||/pedestrian|footway|path|cycle|steps|service|track|motorway|trunk/.test(r.cls))continue;
      for(let s=space;s<=r._total-space;s+=45){
        const q=point(r,s,1,0),d=dist(q,o);if(d<min||d>max)continue;
        if(window.GttMobility.stops.get(r)?.some(b=>Math.abs(b.s-s)<60)||M.waterAt(q.x,q.y))continue;
        list.push({r,s});
      }
    }
    return list.length?pick(list):null;
  }
  // Punto sul marciapiede accanto alla strada, fuori dagli edifici.
  function walk(r,s,dir=1){
    for(const lat of [r.w/2+5,r.w/2+3,-r.w/2-5,-r.w/2-3]){const q=point(r,s,dir,lat);if(!M.collideBuildings(q.x,q.y,2.5))return {...q,lat};}
    return null;
  }
  function build(){
    figs=[["#7a4a8c",4],["#35607a",2],["#3a3f46",0]].map(([c,m])=>{const g=person(c,m);g.scale.setScalar(personK);g.visible=false;scene.add(g);return g;});
    bag=new T.Group();
    const body=new T.Mesh(new T.BoxGeometry(1.5,.95,.5),new T.MeshStandardMaterial({color:0x6b3a1f,roughness:.6})),band=new T.Mesh(new T.BoxGeometry(1.56,.16,.56),new T.MeshStandardMaterial({color:0xd8b25a,roughness:.35,metalness:.4}));
    bag.add(body,band);bag.visible=false;scene.add(bag);
    beacon=new T.Mesh(new T.CylinderGeometry(1.3,1.9,28,12,1,true),new T.MeshBasicMaterial({color:0xffb84a,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}));
    beacon.name="Fatto di strada";beacon.visible=false;scene.add(beacon);
  }
  const stand=(i,x,y,a,pose=null)=>{const g=figs[i];g.visible=true;g.position.set(x,.35,y);g.rotation.y=-a;g.userData.pose=pose;return g;};
  // Auto ferma in strada, dentro la simulazione del traffico: chi arriva la vede.
  function stopped(r,s,dir,lat,kind,color,turn=0){
    const q=point(r,s,dir,lat),c={road:r,s,dir,lane:r.w*.24,lat,x:q.x,y:q.y,angle:q.angle+turn,baseSpeed:46,speed:0,color,yield:0,scale:1,dead:false,abandoned:true,event:true,kind,lift:0};
    G.traffic=G.traffic.filter(o=>dist(o,q)>42);G.traffic.push(c);return c;
  }
  const letGo=c=>{if(!c)return;c.event=false;if(G.traffic.includes(c)){c.abandoned=false;c.signal=0;c.lat=c.sideLat??c.lat;}};
  const alive=c=>G.traffic.includes(c);
  // ============================================================
  const KINDS={
    guasto:{
      name:"Auto in panne",hear:r=>"C'è un'auto ferma in mezzo a "+r+", nessuno la aiuta.",
      begin(){
        const at=road(150,430,20,110);if(!at)return null;
        const dir=at.r.oneway||Math.random()<.5?1:-1,c=stopped(at.r,at.s,dir,at.r.w*.24,"hatch",Math.random()*9|0);
        return {c,r:at.r,dir,goal:58,done:0,life:170};
      },
      where:e=>({x:e.c.x,y:e.c.y}),
      text:e=>e.asked?(e.pushing?"Continua a spingere · "+Math.max(1,Math.ceil((e.goal-e.done)/3))+" m":"Mettiti dietro l'auto e tieni premuto avanti"):"Aiuta chi è rimasto in panne",
      target:e=>!e.asked&&e.who&&dist(foot,e.who)<14?{label:"Chiedi se serve una mano"}:null,
      use(e){e.asked=true;e.life=e.t+150;say("Conducente","Si è spenta e non riparte! Mi aiuta a spingerla di lato?");},
      frame(e,dt){
        const c=e.c;if(!alive(c))return end();
        const cs=Math.cos(c.angle),sn=Math.sin(c.angle);
        const ox=c.x+sn*8.4+cs*3,oy=c.y-cs*8.4+sn*3;stand(0,ox,oy,Math.atan2(c.y-oy,c.x-ox)+(e.asked?.6:0),e.asked?null:"Wave");e.who={x:ox,y:oy};
        c.signal=(performance.now()%900<450)?1:-1;
        if((e.smoke=(e.smoke||0)-dt)<=0){e.smoke=.35;fx.emitSmoke(c.x+cs*8,5.4,c.y+sn*8,{size:1.4,grow:2.4,life:1.3,up:7,spread:2,color:"#d9d9d6",opacity:.4});}
        e.pushing=false;
        if(e.asked&&G.onFoot){
          const dx=foot.x-c.x,dy=foot.y-c.y,a=dx*cs+dy*sn,b=dy*cs-dx*sn;
          if(a<-9&&a>-17&&Math.abs(b)<6&&(keys.KeyW||keys.ArrowUp)&&Math.cos(foot.angle-c.angle)>.5){
            e.pushing=true;e.v=Math.min(9,(e.v||0)+6*dt);
          }
        }
        if(!e.pushing)e.v=Math.max(0,(e.v||0)-9*dt);
        if(e.v>0){
          e.done+=e.v*dt;c.s+=c.dir*e.v*dt;{const lat=Math.min(e.r.w/2+3.4,c.lat+e.v*dt*.22),t=point(e.r,c.s,c.dir,lat);if(!M.collideBuildings(t.x,t.y,6))c.lat=lat;}
          const q=point(e.r,c.s,c.dir,c.lat);c.x=q.x;c.y=q.y;c.angle=q.angle;
          if(e.pushing){foot.x=c.x-Math.cos(c.angle)*12.4+sn*0;foot.y=c.y-Math.sin(c.angle)*12.4;foot.walked+=e.v*dt;const s=free();if(s)s.stamina=Math.max(12,s.stamina-3*dt);}
        }
        if(e.done>=e.goal){say("Conducente","È ripartita! Lei mi ha salvato la giornata.");reward(8,4,"Auto rimessa in moto");c.sideLat=c.lat;end();}
      },
      late:()=>"L'auto in panne è ripartita da sola",
      stop(e){letGo(e.c);}
    },
    scippo:{
      name:"Scippo!",hear:r=>"Uno sta tenendo d'occhio le borse in "+r+"… mi sembra un ladro.",
      begin(){
        const at=road(80,360,14,40);if(!at)return null;
        const v=walk(at.r,at.s);if(!v)return null;
        // Via di fuga: verso un incrocio lontano dalla vittima e dal giocatore.
        const o=me();let way=null;
        for(let i=0;i<14&&!way;i++){
          const a=Math.random()*6.28,d=750+Math.random()*350,n=M.nearestNode(v.x+Math.cos(a)*d,v.y+Math.sin(a)*d),w=M.routeTo(v.x,v.y,n);
          if(!w||w.poly.length<4)continue;
          const p=w.poly[Math.min(3,w.poly.length-1)];if(dist(p,o)<dist(v,o)-20&&i<9)continue;
          way=w.poly;
        }
        if(!way)return null;
        say("Una voce","Al ladro! Mi ha preso la borsa!","bad");game.audio.mix?.effect("gasp",.25,v,"voice");
        return {v,way,i:1,x:v.x,y:v.y,a:0,life:75,phase:"fuga"};
      },
      where:e=>e.phase==="fuga"?{x:e.x,y:e.y}:e.phase==="borsa"?{x:e.x,y:e.y}:e.v,
      text:e=>e.phase==="fuga"?"Insegui chi ha rubato la borsa":e.phase==="borsa"?"Raccogli la borsa":"Riporta la borsa a chi l'ha persa",
      target:e=>e.phase==="borsa"&&dist(foot,e)<11?{label:"Raccogli la borsa"}:e.phase==="resa"&&dist(foot,e.v)<15?{label:"Restituisci la borsa"}:null,
      use(e){
        if(e.phase==="borsa"){e.phase="resa";e.life=e.t+140;bag.visible=false;toast("Borsa recuperata: riportala, oppure premi "+(mobile?"TIENI":"1")+" per tenerla","info");}
        else{say("La vittima","La mia borsa! Non so come ringraziarla.");reward(12,6,"Borsa restituita");end();}
      },
      menu:e=>e.phase==="resa"&&dist(foot,e.v)>40?[{label:"Tieni la borsa",use(){reward(25,-6,"Ti sei tenuto la borsa");if(Math.random()<.5)report(1,foot);end();return "";}}]:[],
      frame(e,dt){
        stand(0,e.v.x,e.v.y,Math.atan2(e.y-e.v.y,e.x-e.v.x),e.phase==="fuga"||e.phase==="resa"&&dist(foot,e.v)<60?"Wave":null);
        const g=figs[2];
        if(e.phase==="fuga"){
          const t=e.way[e.i];if(!t)return end("La persona in fuga è riuscita a scappare");
          const dx=t.x-e.x,dy=t.y-e.y,l=Math.hypot(dx,dy),v=G.onFoot?25.5:33;
          if(l<6)e.i++;else{e.x+=dx/l*v*dt;e.y+=dy/l*v*dt;const w=Math.atan2(dy,dx);e.a+=Math.atan2(Math.sin(w-e.a),Math.cos(w-e.a))*Math.min(1,dt*8);}
          stand(2,e.x,e.y,e.a);bag.visible=true;bag.position.set(e.x-Math.sin(e.a)*1.7,4.6,e.y+Math.cos(e.a)*1.7);bag.rotation.y=-e.a;
          const o=me(),d=dist(e,o);
          if(d>520)return end("La persona in fuga è riuscita a scappare");
          if(G.onFoot?d<7.5||foot.strike>0&&d<15:d<15&&Math.abs(G.player.speed)>8){
            e.phase="borsa";e.life=e.t+90;e.down=4;bag.position.set(e.x,.75,e.y);
            game.audio.mix?.effect("fall",.3,e);say("Chi scappava","Va bene, va bene! Tenga!");
            if(!G.onFoot)toast("Hai tagliato la strada: scendi e raccogli la borsa","good");
          }
        }else{
          e.down=(e.down||0)-dt;
          if(e.down>0){g.visible=true;g.userData.down=true;}
          else if(e.down>-7){g.userData.down=false;e.rx=(e.rx??e.x)+Math.cos(e.a)*27*dt;e.ry=(e.ry??e.y)+Math.sin(e.a)*27*dt;if(M.collideBuildings(e.rx,e.ry,2))e.down=-9;else stand(2,e.rx,e.ry,e.a);}
          else g.visible=false;
        }
      },
      late:e=>e.phase==="fuga"?"La persona in fuga è riuscita a scappare":"Hai lasciato perdere la borsa",
      stop(){figs[2].userData.down=false;}
    },
    portafoglio:{
      name:"Portafoglio",hear:r=>"Un signore ha perso il portafoglio dalle parti di "+r+".",
      begin(){
        const at=road(60,210,16,30);if(!at)return null;const p=walk(at.r,at.s);if(!p)return null;
        let o=null;for(let i=0;i<20&&!o;i++){const b=road(180,520,16,30);if(b)o=walk(b.r,b.s);if(o&&dist(o,p)<110)o=null;}
        if(!o)return null;
        return {x:p.x,y:p.y,o,sum:20+Math.round(Math.random()*8)*5,life:130,phase:"terra"};
      },
      where:e=>e.phase==="terra"?{x:e.x,y:e.y}:e.o,
      text:e=>e.phase==="terra"?"Qualcosa luccica sul marciapiede":"Riporta il portafoglio in "+(M.nearestRoad(e.o.x,e.o.y)?.name||"zona")+" · dentro ci sono "+e.sum+" €",
      target:e=>e.phase==="terra"&&dist(foot,e)<9?{label:"Raccogli il portafoglio"}:e.phase==="preso"&&dist(foot,e.o)<15?{label:"Restituisci il portafoglio"}:null,
      use(e){
        if(e.phase==="terra"){e.phase="preso";e.life=e.t+190;bag.visible=false;toast("Un portafoglio con "+e.sum+" € e un indirizzo. Lo riporti o te lo tieni?","info");}
        else{say("Il proprietario","C'è ancora tutto! Persone così non se ne trovano più.");reward(10,8,"Portafoglio restituito");end();}
      },
      menu:e=>e.phase==="preso"&&dist(foot,e.o)>30?[{label:"Tieni i "+e.sum+" €",use(){reward(e.sum,-8,"Ti sei tenuto i soldi");if(Math.random()<.35)report(1,foot);end();return "";}}]:[],
      frame(e){
        if(e.phase==="terra"){bag.visible=true;bag.scale.setScalar(.62);bag.position.set(e.x,.62,e.y);bag.rotation.y=.6;}
        else stand(1,e.o.x,e.o.y,Math.atan2(foot.y-e.o.y,foot.x-e.o.x),dist(foot,e.o)<70?"Wave":null);
      },
      late:e=>e.phase==="terra"?"":"Il proprietario non aspetta più: il portafoglio va ai vigili",
      stop(){}
    },
    tamponamento:{
      name:"Tamponamento",hear:r=>"Hanno tamponato in "+r+", si stanno urlando addosso.",
      begin(){
        const at=road(170,460,26,90);if(!at)return null;
        const dir=at.r.oneway||Math.random()<.5?1:-1,lat=at.r.w/2+1.2,a=stopped(at.r,at.s,dir,lat,"sedan",2,.16),b=stopped(at.r,at.s-dir*20.5,dir,lat-.8,"city",5,-.1);
        if(!alive(a))G.traffic.push(a);
        a.dent={forward:-1,side:.1,depth:1.2};b.dent={forward:1,side:-.1,depth:1.4};a.sideLat=b.sideLat=at.r.w*.24;
        fx.emitDebris?.(b.x+Math.cos(b.angle)*10,1.5,b.y+Math.sin(b.angle)*10,8,"#c9d4da",0,0,18,true);
        const s=Math.random()<.5;
        return {a,b,r:at.r,guilty:s,life:160};
      },
      where:e=>({x:e.b.x,y:e.b.y}),
      text:e=>e.asked?"Chi ha ragione? Scegli "+(mobile?"una risposta":"1, 2 o 3"):"Due conducenti litigano: vai a sentire",
      target:e=>!e.asked&&e.mid&&dist(foot,e.mid)<16?{label:"Cosa è successo?"}:null,
      use(e){
        e.asked=true;e.life=e.t+60;
        say("Conducente davanti",e.guilty?"Ho frenato per un piccione e questo mi è venuto addosso! …Sì, forse ho frenato un po' forte.":"Ero fermo al semaforo, fermo! E mi arriva da dietro guardando il telefono!");
      },
      menu(e){
        if(!e.asked||!e.mid||dist(foot,e.mid)>24)return [];
        const close=(text,euro,rep)=>()=>{say("I conducenti",text);if(rep||euro)reward(euro,rep,"Lite "+(rep>0?"risolta":"peggiorata"));e.calm=1;end();return "";};
        return [{label:"Ragione a chi è davanti",use:close(e.guilty?"Ma se ha inchiodato per un piccione! Lei non capisce niente.":"Giusto. Va bene, pago io…",e.guilty?0:5,e.guilty?-2:4)},
          {label:"Ragione a chi è dietro",use:close(e.guilty?"Eh… in effetti ho inchiodato. Facciamo a metà.":"Ma stava guardando il telefono! Roba da matti.",e.guilty?5:0,e.guilty?4:-2)},
          {label:"Fate la constatazione",use:close("Ha ragione, inutile urlare. Dove si firma?",3,3)}];
      },
      frame(e){
        if(!alive(e.a)||!alive(e.b))return end();
        for(const c of [e.a,e.b])c.signal=(performance.now()%900<450)?1:-1;
        const c=e.b,sn=Math.sin(c.angle),cs=Math.cos(c.angle),x=c.x+cs*10-sn*8,y=c.y+sn*10+cs*8,h=M.collideBuildings(x,y,3);
        e.mid={x:x+(h?h.nx*h.push:0),y:y+(h?h.ny*h.push:0)};
        const t=performance.now()*.004;
        for(const i of [0,1]){
          const k=i?-1:1,g=stand(i,e.mid.x+cs*3*k,e.mid.y+sn*3*k,c.angle+(i?0:Math.PI),null);
          g.userData.greet=Math.max(0,Math.sin(t+i*Math.PI))*.9;
          if(e.asked&&dist(foot,e.mid)<24)g.rotation.y=-Math.atan2(foot.y-g.position.z,foot.x-g.position.x);
        }
      },
      late:()=>"I due conducenti se ne sono andati, ancora offesi",
      stop(e){for(const g of figs)g.userData.greet=0;letGo(e.a);letGo(e.b);}
    }
  };
  const IDS=Object.keys(KINDS);
  function start(id,quiet=false){
    if(!figs)build();
    const data=KINDS[id].begin();if(!data)return false;
    ev={id,t:0,k:KINDS[id],...data};last=id;bag.scale.setScalar(1);
    const w=ev.k.where(ev),r=M.nearestRoad(w.x,w.y);ev.road=r?.name||"una via qui vicino";
    if(!quiet&&id!=="scippo")toast(ev.k.name+" in "+ev.road+(G.onFoot?"":" · se vuoi, fermati e scendi"),"info");
    return true;
  }
  function end(text){
    const e=ev;if(!e)return;ev=null;
    e.k.stop(e);if(text)toast(text,"info");
    for(const g of figs){g.visible=false;g.userData.pose=null;}bag.visible=beacon.visible=false;chip.classList.add("hidden");
    wait=65+Math.random()*60;
  }
  // Può succedere qualcosa adesso? Mai durante corse, chiamate, inseguimenti, missioni o altri incarichi.
  function quiet(){
    const r=G.run;return r&&!r.mission&&!r.errand&&!r.visitLabel&&!r.visit&&!G.police&&!G.call&&!foot.inside&&!foot.riding&&!r.free?.ride&&!r.free?.over&&window.GttArcade.cityEnabled();
  }
  function frame(dt){
    if(G.run!==run){if(ev)end();run=G.run;wait=40;last="";}
    if(!run||G.state==="menu"){if(ev)end();return;}
    if(G.state!=="playing"||!dt){chip.classList.add("hidden");return;}
    if(!ev){
      if(quiet()&&(wait-=dt)<=0){wait=12;const l=IDS.filter(i=>i!==last);start(pick(l));}
      return;
    }
    ev.t+=dt;ev.k.frame(ev,dt);
    if(!ev)return;
    const w=ev.k.where(ev),o=me(),d=dist(w,o);
    if(ev.t>ev.life||d>900||run.mission){end(ev.k.late(ev));return;}
    beacon.visible=d>16;beacon.position.set(w.x,14,w.y);
    // In corsa con un cliente l'indicazione sparisce, ma il fatto resta lì.
    const show=!G.call&&!foot.inside&&!foot.riding&&d<560;
    chip.classList.toggle("hidden",!show);
    if(show){
      const rel=Math.atan2(w.y-o.y,w.x-o.x)-o.angle,arrow=["↑","↗","→","↘","↓","↙","←","↖"][((Math.round(rel/(Math.PI/4))%8)+8)%8],text=arrow+" "+ev.k.text(ev)+" · "+Math.max(1,Math.round(d/3))+" m";
      if(chip.textContent!==text)chip.textContent=text;
    }
  }
  function target(){if(!ev||!G.onFoot)return null;const t=ev.k.target(ev);return t&&{label:t.label,run:()=>{ev.k.use(ev);return true;}};}
  const menu=()=>ev&&G.onFoot&&ev.k.menu?.(ev)||[];
  // Novità raccontata da un passante: se la strada è tranquilla il fatto succede davvero.
  function rumour(){
    if(ev)return ev.k.hear(ev.road);
    if(!quiet())return null;
    for(const id of IDS.filter(i=>i!==last&&i!=="scippo").sort(()=>Math.random()-.5))if(start(id,true))return ev.k.hear(ev.road);
    return null;
  }
  return {frame,target,menu,rumour,start,end,get event(){return ev;}};
}
