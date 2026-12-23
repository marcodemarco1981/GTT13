// Le distanze s sono quelle di pointAtRoad, sempre misurate dal primo punto.
(()=>{
  const stops=new Map(),walks=new Set(),bays=new Map();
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
  function occupied(G,c,lat,back,front){
    const yaw=c.roadAngle??c.angle,tx=Math.cos(yaw),ty=Math.sin(yaw);
    const test=o=>{
      if(o===c||Math.abs((o.lift||0)-(c.lift||0))>4)return false;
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
  window.GttMobility={reset,shelter,walks,stops,bays,registerBay,localTraffic,plan,maneuver,continueRoad,nextStop,serviceOrigin,busSpeed,pedestrian,limit,rescue};
})();
