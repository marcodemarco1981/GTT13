// Danni che restano: tutto ciò che si abbatte, brucia o si rompe forma un "danno". Passato un po' di tempo arriva
// un furgone con due operai che ripara; se il giocatore è lontano la riparazione avviene fuori scena.
export function createWorks({THREE:T,scene,G,game,crash,weapon,vehicle,person,fx,personK}){
  const M=window.GameMap,sites=[],NEAR=48,WAIT=45,mobile=!!window.TAXI_TOUCH;
  let run=null,job=null,van=null,crew=null,cones=null;
  const viewer=()=>G.onFoot&&G.walker?G.walker:G.player;
  // Chiamata da js/urti3d.js (oggetto abbattuto) e js/razzi3d.js (muri, vetri, bruciature).
  function note(x,z,prop=null){
    let s=sites.find(s=>Math.hypot(s.x-x,s.z-z)<NEAR);
    if(!s){
      if(sites.length>=14)mend(sites.shift());
      sites.push(s={x,z,age:0,away:0,props:new Set()});
    }
    s.age=0;if(prop)s.props.add(prop);
  }
  function mend(s){
    for(const id of s.props)crash.restore(id);
    weapon.repair?.(s.x,s.z,NEAR+14);
  }
  function build(){
    van=vehicle("#ef9a24",false,"van");van.name="Furgone degli operai";scene.add(van);
    crew=[0,1].map(i=>{const g=person(i?"#e8d21d":"#f07a1c",i?4:3);g.name="Operaio";g.scale.setScalar(personK);scene.add(g);return g;});
    cones=new T.Group();cones.name="Coni del cantiere";
    const red=new T.MeshStandardMaterial({color:0xf15a22,roughness:.7}),white=new T.MeshStandardMaterial({color:0xf4f1ea,roughness:.7});
    for(let i=0;i<5;i++){
      const g=new T.Group(),a=i*Math.PI*2/5;
      const c=new T.Mesh(new T.ConeGeometry(.75,2.3,12),red),b=new T.Mesh(new T.CylinderGeometry(.46,.6,.42,12),white),f=new T.Mesh(new T.BoxGeometry(1.7,.16,1.7),red);
      c.position.y=1.3;b.position.y=1.05;f.position.y=.12;g.add(c,b,f);g.position.set(Math.cos(a)*8,.35,Math.sin(a)*8);cones.add(g);
    }
    scene.add(cones);hide();
  }
  function hide(){if(van)for(const o of [van,cones,...crew])o.visible=false;G.crew=null;}
  function stop(done){if(done===false&&job)mend(job.s);job=null;hide();}
  // Punto a bordo strada, fuori dalla corsia, senza auto in sosta davanti.
  function spot(s){
    const r=M.nearestRoad(s.x,s.z);if(!r||r.dist>110)return null;
    const c=Math.cos(r.angle),n=Math.sin(r.angle),side=(s.z-r.y)*c-(s.x-r.x)*n<0&&!M.roads[r.ri].oneway?-1:1,d={x:c*side,y:n*side};
    for(const k of [13,-13,26,-26,0]){
      const lat=r.w/2+2.6,x=r.x+d.x*k-d.y*lat,y=r.y+d.y*k+d.x*lat;
      if(M.collideBuildings(x,y,5)||window.taxi3d?.parkedCars?.some(p=>Math.hypot(p.x-x,p.z-y)<21))continue;
      return {x,y,d,w:r.w,angle:Math.atan2(d.y,d.x)};
    }
    return null;
  }
  function begin(s){
    const at=spot(s);if(!at)return false;
    if(!van){build();} // la prima squadra si prepara qui
    job={s,at,t:0,phase:"arriva",run:170,beat:0};
    crew.forEach((g,i)=>{
      const a=Math.atan2(at.y-s.z,at.x-s.x)+(i?1.1:-1.1);let x=s.x+Math.cos(a)*4.6,z=s.z+Math.sin(a)*4.6;
      const h=M.collideBuildings(x,z,2);if(h){x+=h.nx*h.push;z+=h.ny*h.push;}
      g.userData.spot={x,z};
    });
    return true;
  }
  const blocked=(x,y,d)=>[...(G.onFoot?[]:[G.player]),...G.traffic,...(G.onFoot?[G.walker]:[])].some(o=>{
    const a=(o.x-x)*d.x+(o.y-y)*d.y;return a>4&&a<32&&Math.abs((o.y-y)*d.x-(o.x-x)*d.y)<8;});
  // Il taxi lasciato fermo in corsia si aggira passando più al centro.
  function around(run,lat){
    if(!G.onFoot)return lat;
    const {at}=job,dx=G.player.x-at.x,dy=G.player.y-at.y,along=-(dx*at.d.x+dy*at.d.y),side=-dx*at.d.y+dy*at.d.x;
    const k=Math.max(0,1-Math.max(0,Math.abs(along-run)-16)/26);
    return Math.abs(side-lat)<11&&k?lat+(Math.min(lat,side-11)-lat)*k*k*(3-2*k):lat;
  }
  function place(run){
    const {at}=job,back=Math.min(1,run/60),lat=around(run,-back*(at.w*.26+2.6)); // rientra in corsia allontanandosi
    const x=at.x-at.d.x*run-at.d.y*lat,y=at.y-at.d.y*run+at.d.x*lat;
    van.visible=true;van.position.set(x,.5,y);van.rotation.y=-at.angle;
    G.crew=job.van={x,y,angle:at.angle,speed:0,lift:0};
  }
  function frame(dt){
    if(G.run!==run){run=G.run;sites.length=0;stop();}
    if(G.state!=="playing"||!dt||!G.run)return;
    const v=viewer(),calm=!G.police&&!(G.run.free?.stage===3||G.run.free?.stage===4&&G.run.free.fireAge<60);
    for(let i=sites.length-1;i>=0;i--){
      const s=sites[i];s.age+=dt;
      const d=Math.hypot(s.x-v.x,s.z-v.y);
      if(d>620&&s.age>WAIT&&job?.s!==s&&(s.away+=dt)>12){mend(s);sites.splice(i,1);}
    }
    if(!job){
      if(calm){
        const s=sites.filter(s=>s.age>WAIT&&!(s.wait>s.age)).sort((a,b)=>Math.hypot(a.x-v.x,a.z-v.y)-Math.hypot(b.x-v.x,b.z-v.y))[0];
        if(s&&Math.hypot(s.x-v.x,s.z-v.y)<600&&!begin(s))s.wait=s.age+40;
      }
      return;
    }
    const j=job,s=j.s;j.t+=dt;
    if(Math.hypot(s.x-v.x,s.z-v.y)>900||j.phase!=="lavora"&&j.t>40){if(!s.done)mend(s);sites.splice(sites.indexOf(s)>>>0,1);stop();return;}
    if(j.phase==="arriva"){
      const x=j.van?.x,y=j.van?.y;
      if(x===undefined||!blocked(x,y,j.at.d))j.run=Math.max(0,j.run-dt*Math.max(6,Math.min(52,Math.sqrt(90*j.run))));
      place(j.run);
      if(j.run<.2){
        j.phase="lavora";j.t=0;cones.visible=true;cones.position.set(s.x,0,s.z);
        game.audio.mix?.effect("door-close",.2,j.van,"world");
      }
    }else if(j.phase==="lavora"){
      place(0);
      const work=16,k=Math.min(1,j.t/2.4),out=Math.min(1,Math.max(0,(j.t-work)/2.4)),e=Math.max(0,Math.min(1,k-out));
      crew.forEach((g,i)=>{
        const q=g.userData.spot,x=j.van.x+(q.x-j.van.x)*e,z=j.van.y+(q.z-j.van.y)*e;
        g.visible=e>.12;g.position.set(x,.35,z);
        g.rotation.y=-(e<1?Math.atan2((q.z-j.van.y)*(out?-1:1),(q.x-j.van.x)*(out?-1:1)):Math.atan2(s.z-q.z,s.x-q.x));
        g.userData.pose=e>=1?"Interact":null;
      });
      if(e>=1&&(j.beat-=dt)<=0){
        j.beat=.55+Math.random()*.6;
        if(!game.audio.mix?.effect("hit",.12,{x:s.x,y:s.z},"world"))game.audio.thud?.(.1);
        if(!mobile)fx.emitSparks(s.x,2.4,s.z,2,0,0,10);
      }
      if(!s.done&&j.t>work*.72){s.done=true;mend(s);fx.emitSmoke(s.x,1.5,s.z,{size:4,grow:3,life:1.2,up:5,spread:9,color:"#c9c0b2",opacity:.4});}
      if(out>=1){j.phase="riparte";j.t=0;j.run=0;cones.visible=false;for(const g of crew)g.visible=false;}
    }else{
      const x=j.van.x,y=j.van.y;
      if(!blocked(x,y,j.at.d))j.run-=dt*Math.min(50,8-j.run*.5);
      place(j.run<0?j.run:0);
      // allontanandosi in avanti torna in corsia
      if(j.run<0){const back=Math.min(1,-j.run/60),lat=around(j.run,-back*(j.at.w*.26+2.6));van.position.x=j.van.x=j.at.x-j.at.d.x*j.run-j.at.d.y*lat;van.position.z=j.van.y=j.at.y-j.at.d.y*j.run+j.at.d.x*lat;}
      if(j.run<-170){const i=sites.indexOf(s);if(i>=0)sites.splice(i,1);stop();}
    }
  }
  return {note,frame,sites,get job(){return job;}};
}
