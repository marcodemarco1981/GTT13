import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
// I carri armati chiamati per troppi incidenti (run.carri): arrivano per strada, puntano, sparano. Il punto mirato si
// vede a terra prima del colpo: ci si salva muovendosi. Dopo tre centri si è fermati. Coordinate della simulazione x,y.
export function carri({T,root,G,game,solids,down}){
  const M=window.GameMap,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),QUANTI=3,MIRA=1.6,PORTATA=320,SCOPPIO=30;
  const tanks=[],fires=[];let model=null,loading=false,colpi=0;
  const ball=new T.SphereGeometry(1,14,10),ringGeo=new T.RingGeometry(SCOPPIO-4,SCOPPIO,32);
  function load(){
    if(loading)return;loading=true;
    new GLTFLoader().load(new URL("../assets/models/mezzi/carro.glb",import.meta.url).href,g=>{
      g.scene.traverse(o=>{if(o.isMesh)o.userData.noReflect=true;});model=g.scene;
    },undefined,()=>{loading=false;});
  }
  function sees(a,p){
    const d=dist(a,p);
    for(let t=20;t<d-10;t+=12)if(M.collideBuildings(a.x+(p.x-a.x)*t/d,a.y+(p.y-a.y)*t/d,.5))return false;
    return true;
  }
  function spawn(p){
    for(let k=0;k<60;k++){
      const i=Math.random()*M.N|0,o={x:M.nodeX[i],y:M.nodeY[i]},d=dist(o,p);
      if(d<380||d>850||tanks.some(t=>dist(t,o)<120))continue;
      const mesh=model.clone(true),g=new T.Group();mesh.scale.setScalar(3);g.add(mesh);root.add(g);g.name="Carro armato";
      const ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xff3b22,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false}));
      ring.rotation.x=-Math.PI/2;ring.visible=false;root.add(ring);
      return tanks.push({x:o.x,y:o.y,angle:Math.atan2(p.y-o.y,p.x-o.x),g,turret:mesh.getObjectByName("torretta"),ring,way:[],plan:0,reload:3+Math.random()*3,aim:0,shell:0,mark:null});
    }
  }
  function boom(at){
    const flash=new T.Mesh(ball,new T.MeshBasicMaterial({color:0xffb23a,transparent:true,depthWrite:false}));
    const smoke=new T.Mesh(ball,new T.MeshBasicMaterial({color:0x4a4540,transparent:true,depthWrite:false}));
    for(const m of [flash,smoke]){m.position.set(at.x,5,at.y);root.add(m);}
    fires.push({flash,smoke,t:0});
    if(!game.audio.mix?.effect("blast",.8,at))game.audio.crash();
  }
  function clear(){
    for(const t of tanks){root.remove(t.g,t.ring);solids.delete(t.g);t.ring.material.dispose();}
    for(const f of fires){root.remove(f.flash,f.smoke);f.flash.material.dispose();f.smoke.material.dispose();}
    tanks.length=fires.length=0;colpi=0;
  }
  function frame(dt,s,p){
    if(!G.run?.carri||!G.police?.free){if(tanks.length||fires.length)clear();return;}
    load();if(!model||!(dt>0))return;
    if(tanks.length<QUANTI)spawn(p);
    for(let i=fires.length-1;i>=0;i--){
      const f=fires[i];f.t+=dt;
      f.flash.scale.setScalar(6+f.t*70);f.flash.material.opacity=Math.max(0,1-f.t*2.6);
      f.smoke.scale.setScalar(8+f.t*22);f.smoke.position.y=5+f.t*16;f.smoke.material.opacity=Math.max(0,.6-f.t*.3);
      if(f.t>2){root.remove(f.flash,f.smoke);f.flash.material.dispose();f.smoke.material.dispose();fires.splice(i,1);}
    }
    for(const t of tanks){
      const d=dist(t,p),view=d<PORTATA&&sees(t,p);
      // ---- avanti per strada, fermandosi a tiro ----
      if((t.plan-=dt)<=0){
        t.plan=3+Math.random();
        t.way=M.aStar(M.nearestNode(t.x,t.y),M.nearestNode(p.x,p.y),false)?.poly?.slice()||[];
        if(t.way.length>1&&dist(t,t.way[1])<dist(t.way[0],t.way[1]))t.way.shift();
        t.way.push({x:p.x,y:p.y});
      }
      while(t.way.length&&dist(t,t.way[0])<8)t.way.shift();
      const next=t.way[0],stop=view&&d<150||d<60||tanks.some(o=>o!==t&&dist(o,t)<46&&dist(o,p)<d);
      if(next&&!stop){
        const want=Math.atan2(next.y-t.y,next.x-t.x),turn=Math.atan2(Math.sin(want-t.angle),Math.cos(want-t.angle));
        t.angle+=Math.max(-1.1*dt,Math.min(1.1*dt,turn));
        const v=34*Math.max(.1,1-Math.abs(turn))*dt;t.x+=Math.cos(t.angle)*v;t.y+=Math.sin(t.angle)*v;
      }
      t.g.position.set(t.x,.5,t.y);t.g.rotation.y=-t.angle;
      solids.set(t.g,{x:t.x,y:t.y,angle:t.angle,lift:0,type:"fire"});
      if(t.turret)t.turret.rotation.y=view?-(Math.atan2(p.y-t.y,p.x-t.x)-t.angle):0;
      // ---- mira, colpo, scoppio ----
      if(t.shell>0){
        if((t.shell-=dt)<=0){
          boom(t.mark);t.ring.visible=false;
          if(dist(p,t.mark)<SCOPPIO){
            colpi++;G.camera.shake=Math.max(G.camera.shake,12);
            if(!G.onFoot){Object.assign(G.player,{vx:G.player.vx*.35,vy:G.player.vy*.35});G.player.dmg=Math.min(1,(G.player.dmg||0)+.2);}
            if(colpi>=3){clear();return down(s);}
            game.toast("Centrato! Ancora "+(3-colpi)+(colpi===2?" colpo.":" colpi."),"bad",2400);
          }
        }
        continue;
      }
      if(t.aim>0){
        t.ring.material.opacity=.45+.4*Math.sin(t.aim*18);
        if(!view){t.aim=0;t.ring.visible=false;t.reload=2;}
        else if((t.aim-=dt)<=0){t.shell=.35;if(!game.audio.mix?.effect("blast",.45,t))game.audio.thud(1);}
      }else if((t.reload-=dt)<=0&&view){
        // Si mira dove si sarà, non dove si è.
        const lead=G.onFoot?0:1.1;
        t.mark={x:p.x+(G.player.vx||0)*lead,y:p.y+(G.player.vy||0)*lead};
        t.ring.position.set(t.mark.x,1.6,t.mark.y);t.ring.visible=true;t.aim=MIRA;t.reload=3.5+Math.random()*2.5;
      }
    }
  }
  return {frame,clear};
}
