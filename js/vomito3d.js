// Il tassista che vomita accanto al taxi (missione di Mattia, js/story.js): G.vomito = {x, y, angle, t} nelle coordinate
// della simulazione. La figura sta piegata, con i conati; a terra resta la chiazza per un po'.
export function vomito({T,scene,G,spawnPedFigure}){
  const drop=new T.SphereGeometry(.22,6,5),disc=new T.CircleGeometry(1,14);
  const liquid=new T.MeshBasicMaterial({color:0xa8a83a}),stain=new T.MeshBasicMaterial({color:0x8d8a2c,transparent:true,opacity:.85,depthWrite:false});
  let fig=null,puddle=null,drops=[],age=0,left=0;
  return function frame(dt){
    const v=G.vomito;
    if(left>0&&(left-=dt)<=0&&puddle)puddle.visible=false;
    if(!v){if(fig)fig.visible=false;for(const d of drops)d.m.visible=false;age=0;return;}
    if(!fig){
      fig=spawnPedFigure("#2d4f8f",1);fig.name="Tassista che vomita";
      puddle=new T.Group();puddle.name="Chiazza";scene.add(puddle);
      for(const [x,z,r] of [[0,0,1.7],[1.5,.6,.9],[-1,1,.7],[.6,-1.3,.6],[2.6,-.4,.35]]){const m=new T.Mesh(disc,stain);m.rotation.x=-Math.PI/2;m.scale.setScalar(r);m.position.set(x,0,z);puddle.add(m);}
    }
    const dx=Math.cos(v.angle),dz=Math.sin(v.angle);
    if(age===0){puddle.position.set(v.x+dx*3,.75,v.y+dz*3);puddle.visible=false;}
    age+=dt;left=40;
    fig.visible=true;fig.position.set(v.x,.5,v.y);fig.rotation.y=-v.angle;
    const heave=Math.max(0,Math.sin(age*6.5));
    fig.userData.brace=.85+.3*heave;
    // Ai conati escono le gocce; a terra la chiazza si allarga.
    if(age>.5&&heave>.6&&drops.filter(d=>d.m.visible).length<40){
      let d=drops.find(d=>!d.m.visible);
      if(!d){d={m:new T.Mesh(drop,liquid)};scene.add(d.m);drops.push(d);}
      d.m.visible=true;d.m.position.set(v.x+dx*1.6+(Math.random()-.5)*.4,4.4,v.y+dz*1.6+(Math.random()-.5)*.4);
      d.vx=dx*(2+Math.random()*2);d.vz=dz*(2+Math.random()*2);d.vy=Math.random()*1.5;
    }
    for(const d of drops){
      if(!d.m.visible)continue;
      d.vy-=14*dt;d.m.position.x+=d.vx*dt;d.m.position.y+=d.vy*dt;d.m.position.z+=d.vz*dt;
      if(d.m.position.y<.75){d.m.visible=false;puddle.visible=true;}
    }
    puddle.scale.setScalar(Math.min(1,Math.max(.2,(age-.8)/2)));
  };
}
