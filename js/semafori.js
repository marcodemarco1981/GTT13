// Semafori veri: dai punti di OpenStreetMap (furniture.js) si ricavano gli incroci, le linee di arresto di ogni
// strada che entra e due fasi alternate. Usati dal traffico, dalle bici, dalle multe e dalla vista 3D (che disegna i pali).
(() => {
  "use strict";
  const JOIN=115,CELL=200,grid=new Map(),list=[];
  const key=(x,y)=>Math.floor(x/CELL)*8192+Math.floor(y/CELL);
  let ready=false,clock=0,on=true;
  try{on=localStorage.getItem("gttSemafori")!=="0";}catch{}
  function build(){
    ready=true;
    const M=window.GameMap,groups=[];
    for(const [x,y] of (window.FURNITURE||{}).signal||[]){
      let g=groups.find(g=>Math.hypot(g.x-x,g.y-y)<JOIN);
      if(!g)groups.push(g={x,y,n:[]});
      g.n.push([x,y]);g.x=g.n.reduce((s,q)=>s+q[0],0)/g.n.length;g.y=g.n.reduce((s,q)=>s+q[1],0)/g.n.length;
    }
    groups.forEach((g,i)=>{
      const R=Math.max(34,Math.max(...g.n.map(q=>Math.hypot(q[0]-g.x,q[1]-g.y)))+8),ways=[];
      for(const r of M.roads){
        if(r.lvl||/pedestrian|footway|path|cycle|steps|track/.test(r.cls))continue;
        for(let k=1;k<r.pts.length;k++){
          const a=r.pts[k-1],b=r.pts[k],L=Math.hypot(b.x-a.x,b.y-a.y);if(L<.5)continue;
          const ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,m=(g.x-a.x)*ux+(g.y-a.y)*uy,h2=R*R-((a.x-g.x+ux*m)**2+(a.y-g.y+uy*m)**2);
          if(h2<=0)continue;
          const h=Math.sqrt(h2);
          // Entrata nel cerchio nel verso della strada; uscita = entrata per chi viene in senso opposto.
          if(m-h>=0&&m-h<=L)ways.push({x:a.x+ux*(m-h),y:a.y+uy*(m-h),dx:ux,dy:uy,w:r.w,oneway:!!r.oneway});
          if(!r.oneway&&m+h>=0&&m+h<=L)ways.push({x:a.x+ux*(m+h),y:a.y+uy*(m+h),dx:-ux,dy:-uy,w:r.w,oneway:false});
        }
      }
      if(!ways.length)return;
      const main=ways.reduce((a,b)=>b.w>a.w?b:a),cross=ways.some(w=>Math.abs(w.dx*main.dx+w.dy*main.dy)<.7);
      for(const w of ways){
        w.phase=Math.abs(w.dx*main.dx+w.dy*main.dy)>=.7?0:1;w.cross=cross;w.shift=i*7.3;w.unit=null;
        list.push(w);const c=key(w.x,w.y);if(!grid.has(c))grid.set(c,[]);grid.get(c).push(w);
      }
    });
  }
  const active=()=>on&&window.GttArcade.cityEnabled();
  // Incrocio: 13 s verde, 2,5 giallo, 1 tutto rosso per la via principale, poi 10 s per l'altra. Solo pedonale: 17 verde, 8 rosso.
  function state(w){
    if(!w.cross){const t=(clock+w.shift)%27.5;return t<17?"g":t<19.5?"y":"r";}
    const t=(clock+w.shift)%30;
    return w.phase===0?(t<13?"g":t<15.5?"y":"r"):t<16.5?"r":t<26.5?"g":t<29?"y":"r";
  }
  function* near(x,y){
    if(!ready)build();
    const cx=Math.floor(x/CELL),cy=Math.floor(y/CELL);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grid.get((cx+i)*8192+cy+j);if(l)yield* l;}
  }
  // Distanza lungo la corsia dalla linea di arresto (positiva = ancora da superare); null se non riguarda questo mezzo.
  function ahead(w,x,y,angle){
    if(Math.cos(angle)*w.dx+Math.sin(angle)*w.dy<.7)return null;
    const ax=x-w.x,ay=y-w.y,lat=ay*w.dx-ax*w.dy;
    if(lat>w.w/2+3||lat<(w.oneway?-w.w/2-3:-3))return null;
    return -(ax*w.dx+ay*w.dy);
  }
  // Velocità massima per chi arriva: si ferma prima della linea; sul giallo passa solo chi non fa in tempo a frenare.
  function limit(o,half,speed){
    if(!active()||(o.lift||0)>4)return speed;
    for(const w of near(o.x,o.y)){
      if(w.unit?.state)continue; // palo abbattuto: incrocio senza semaforo
      const s=state(w);if(s==="g")continue;
      const d=ahead(w,o.x,o.y,o.angle);if(d===null)continue;
      const gap=d-half-2;
      if(gap<-4||gap>100)continue;
      if(s==="y"&&gap<(o.speed||0)**2/190)continue;
      o.atRed=gap<30;
      speed=Math.min(speed,gap<=.3?0:Math.sqrt(120*gap));
    }
    return speed;
  }
  // Il giocatore ha appena superato una linea con il rosso?
  function ran(x0,y0,p){
    if(!active()||(p.lift||0)>4)return null;
    for(const w of near(p.x,p.y)){
      if(w.unit?.state||state(w)!=="r")continue;
      const b=ahead(w,p.x,p.y,p.angle),a=ahead(w,x0,y0,p.angle);
      if(a!==null&&b!==null&&a>0&&b<=0&&a-b<30)return w;
    }
    return null;
  }
  window.Semafori={near,state,limit,ran,active,tick(dt){clock+=dt;},get list(){if(!ready)build();return list;},get clock(){return clock;},
    get on(){return on;},set on(v){on=!!v;try{localStorage.setItem("gttSemafori",on?"1":"0");}catch{}}};
})();
