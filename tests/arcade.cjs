const assert = require("node:assert/strict");
global.window=global;
require("../js/arcade.js");
const a=window.GttArcade;
const map={nearestRoad:()=>({w:24,dist:3}),pointInZTL:()=>false};
const vehicle=()=>({x:0,y:0,speed:0,angle:0,steer:0});
function scene(){
  return {roadState:a.reset(),player:vehicle(),traffic:[],peds:[],bikes:[]};
}
for(const hz of [30,60,120]){
  const dt=1/hz;
  const rates=[];
  for(const weatherMode of ["clear","rain","snow"]){
    const g=scene(),view={weatherMode,rain:Number(weatherMode==="rain")};
    for(let i=0;i<15*hz;i++)a.roadState(g,map,view,dt);
    a.handling(g,dt,false,true,100);
    rates.push(g.roadState.brake);
    const empty=g.roadState.accel;
    g.call={phase:"carrying",kind:"group"};
    a.handling(g,dt,true,false,100);
    assert.ok(g.roadState.accel<empty);
    for(let i=0;i<40*hz;i++)a.roadState(g,map,null,dt);
    assert.ok(g.roadState.front>.999);
  }
  assert.ok(rates[0]===1&&rates[0]>rates[1]&&rates[1]>rates[2]&&rates[2]>.75);
  const g=scene(),c=vehicle();
  g.traffic.push(c);c.speed=60;g.player.x=90;
  for(let i=0;i<7*hz;i++){
    c.speed=a.trafficSpeed(g,c,60,dt);
    c.x+=dt*c.speed;
    assert.ok(g.player.x-c.x>12);
  }
  assert.ok(c.speed<.1);
  g.player.lift=10;
  assert.ok(a.trafficSpeed(g,c,60,dt)>c.speed);
  const cross=scene(),car={...vehicle(),speed:40,order:1};
  cross.player.x=500;
  cross.traffic.push(car,{...vehicle(),x:40,y:40,speed:40,angle:-Math.PI/2,order:0});
  assert.ok(a.trafficSpeed(cross,car,40,dt)<40);
  console.log(hz,"Hz: frenata",rates.map(x=>x.toFixed(3)),"distanza", (90-c.x).toFixed(2));
}
