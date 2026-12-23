// Arcade+: risposta immediata dei comandi, variazioni graduali del fondo.
(() => {
  // La simulazione dipende dalla vista 3D, mai dal profilo grafico.
  const cityEnabled=()=>!!window.taxi3d?.cityEnabled;
  const limit=x=>Math.max(0,Math.min(1,x));
  const approach=(a,b,rate,dt)=>a+(b-a)*(-Math.expm1(-rate*dt));
  function roadState(G,map,view,dt){
    const r=G.roadState,p=G.player;
    const rain=limit(view?.rain||0),snow=view?.weatherMode==="snow";
    r.wet=approach(r.wet,rain,rain>r.wet ? 1.4 : .16,dt);
    r.snow=approach(r.snow,snow?1:0,snow ? .48 : .22,dt);
    r.slippery=limit(r.snow+.55*r.wet);
    if(G.onFoot)return;
    // nearestRoad restituisce un oggetto condiviso: leggilo subito per ogni ruota.
    const cx=Math.cos(p.angle),cy=Math.sin(p.angle);
    const stone=!p.onBridge&&map.pointInZTL(p.x,p.y);
    let front=0,rear=0,edges=0;
    for(const axle of [1,-1])for(const side of [-1,1]){
      const road=map.nearestRoad(p.x+axle*5.2*cx-side*3.2*cy,p.y+axle*5.2*cy+side*3.2*cx);
      const edge=p.onBridge?0:road?limit((road.dist-road.w*.5)/4):1;
      edges+=edge;
      const grip=1-.19*edge-(stone ? .035 : 0)-r.wet*(stone ? .19 : .125)-.26*r.snow;
      if(axle>0)front+=grip*.5;else rear+=grip*.5;
    }
    r.front=approach(r.front,Math.max(.63,front),16,dt);
    r.rear=approach(r.rear,Math.max(.63,rear),16,dt);
    r.surface=r.snow>.4?"neve":p.onBridge?"ponte":edges>=2?"sterrato":stone?"porfido":"asfalto";
  }
  function handling(G,dt,gas,brake,velocity){
    const a=G.roadState,p=G.player,c=G.call;
    const load=c?.phase==="carrying" ? (c.kind==="group" ? .075 : .03) : 0;
    const speed=limit(Math.abs(velocity)/115);
    a.pitch=approach(a.pitch,brake?-speed:gas?1:0,9,dt);
    const grip=(a.front+a.rear)*.5,corner=speed*speed*Math.abs(p.steer);
    a.accel=(1-load)*(1-.55*(1-grip))*(1-.09*speed);
    a.brake=1-(1-grip)*.71-load*.5;
    a.turn=1-corner*(.038+.27*(1-a.front)+.046*Math.max(0,a.pitch));
    a.lateral=Math.max(.56,a.rear*(1-.12*corner+.07*Math.min(0,a.pitch))-load*.5);
    a.inertia=.09+limit((1-grip)*2.1+corner*.26)*.25+load;
  }
  function trafficSpeed(G,c,cruise,dt){
    if(cruise===0)return 0; // passaggio a livello o fermata autobus
    const wet=G.roadState.slippery,v=c.speed||0,margin=17+v*(.26+.2*wet);
    const city=cityEnabled();
    const tx=Math.cos(c.angle),ty=Math.sin(c.angle);
    let target=cruise*(1-.13*wet);
    let queued=false,clearance=Infinity;
    function check(o,kind){
      const dx=o.x-c.x,dy=o.y-c.y;
      if(Math.abs(dx)>115||Math.abs(dy)>115||Math.abs((o.lift||0)-(c.lift||0))>5)return;
      const ahead=dx*tx+dy*ty,side=dy*tx-dx*ty;
      if(ahead<=0||ahead>110)return;
      const small=kind==="bike"||kind==="ped";
      const along=Math.cos(o.angle-c.angle),across=Math.sin(o.angle-c.angle);
      const speed=small?(o.pause>0?0:o.sp):o.speed;
      if(Math.abs(side)<(small?5:6.7)){
        if(along<-.6&&kind==="car")return;
        const lead=Math.max(0,along*speed);
        const extra=city?(kind==="taxi"||!small?window.GttMobility.size(c)[0]-10.4+(kind==="taxi"?window.GttMobility.own(G):window.GttMobility.size(o))[0]-10.4:c.cityService?9:0):0; // mezzi più lunghi di un'auto
        if(city&&!small&&along>.82&&!c.parked&&!c.leaving){
          const gap=ahead-extra-17;
          // A stopped queue restarts one driver at a time. Never advance
          // through the rear of a stopped leader during a long frame.
          clearance=Math.min(clearance,Math.max(0,gap)/dt+lead);
          if(lead<1&&gap<1.5)queued=true;
        }
        target=Math.min(target,Math.max(0,lead+(ahead-extra-(small?12:margin))*1.45),Math.max(0,(ahead-12-extra)*3));
      }else if(Math.abs(across)>.55&&side*across<0&&speed>3){
        const eta=-side/(across*speed),crossing=ahead+along*speed*eta;
        if(eta>1.65||crossing<7||Math.abs(crossing/Math.max(12,v)-eta)>.62)return;
        // A parità di arrivo passa prima l'auto già presente da più tempo.
        if(kind==="car"){
          if(city){
            // Stessa quota e tempi simili: prima la strada maggiore, poi la destra.
            const width=o.road.w-c.road.w;
            if(Math.abs(width)>=6?width<0:side<0)return;
          }else if(o.order>c.order)return;
        }
        target=Math.min(target,Math.max(0,(crossing-16)*.76));
      }
    }
    if(!c.dodge)check(G.player,"taxi");
    if(G.crew&&!c.dodge)check(G.crew,"car");
    for(const other of G.traffic)if(other!==c)check(other,"car");
    for(const bike of G.bikes)if(!bike.down)check(bike,"bike");
    for(const ped of G.peds)if(!(ped.down>0))check(ped,"ped");
    if(city){
      if(queued&&v<2){
        c.queueWait=.32+((c.color||0)%5)*.07;
        return 0;
      }
      if(c.queueWait>0){
        c.queueWait=Math.max(0,c.queueWait-dt);
        return 0;
      }
    }
    return Math.min(clearance,Math.max(v-(target<5?116:74)*dt,Math.min(v+34*dt,target)));
  }
  window.GttArcade={
    reset:()=>({front:1,rear:1,wet:0,snow:0,slippery:0,pitch:0,turn:1,accel:1,brake:1,lateral:1,inertia:0}),
    roadState,handling,trafficSpeed,cityEnabled
  };
})();
