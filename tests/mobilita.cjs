const assert=require("node:assert/strict");
global.window=global;
require("../js/mobilita.js");
require("../js/arcade.js");
const m=GttMobility;
global.taxi3d={quality:"extreme"};
for(const hz of [30,60,120]){
  const dt=1/hz,road={w:24,_total:400,_cum:[0,400]};
  m.reset();m.walks.add(road);
  const g={player:{x:700,y:0,speed:0,angle:0},peds:[],bikes:[],traffic:[],roadState:{slippery:0}};
  const point=(_,s)=>({x:s,y:0});
  {
    const first={x:0,y:0,angle:0,speed:45,color:1};
    const second={...first,x:-48,color:3};
    const line={...g,player:{x:60,y:0,speed:0,angle:0},traffic:[second,first]};
    const advance=()=>{
      for(const car of line.traffic){
        car.speed=GttArcade.trafficSpeed(line,car,45,dt);
        car.x+=car.speed*dt;
      }
      assert.ok(first.x-second.x>=16.99&&line.player.x-first.x>=16.99);
    };
    for(let i=0;i<hz*8;i++)advance();
    assert.equal(first.speed,0);assert.equal(second.speed,0);
    line.player.y=20;
    for(let i=0;i<hz*.6;i++)advance();
    assert.ok(first.speed>0&&second.speed===0);
    line.player.x=700;
    for(let i=0;i<hz*2;i++)advance();
    assert.ok(second.speed>0);
  }
  for(const dir of [-1,1]){
    m.shelter(road,200,dir,16);
    const b={road,dir,s:200-dir*140};
    let dwell=0;
    for(let i=0;i<10*hz;i++){
      const speed=m.busSpeed(b,dt,45);
      if(b.platform){assert.equal(speed,0);assert.equal(b.s+10*dir,200);dwell+=dt;}
      b.s+=speed*dir*dt;
    }
    assert.ok(Math.abs(dwell-3.4)<.05&&dir*(b.s-200)>20);
  }
  const pd={road,dir:-1,s:14,lat:18.5,sp:10};
  const c={road,s:89,x:89,y:-6,dir:-1,angle:Math.PI,speed:46};
  g.peds.push(pd);g.traffic.push(c);
  for(let i=0;i<hz*7;i++){
    m.pedestrian(g,pd,dt,point);
    c.speed=m.limit(g,c,46);
    c.x=c.s-=c.speed*dt;
    if(pd.crossing)assert.ok(c.s>=30);
    if(pd.crossed)break;
  }
  assert.ok(pd.crossed&&pd.lat===-18.5);
  assert.equal(m.limit(g,c,46),46);
  const a={road,x:0,y:0,angle:0,speed:40,order:0};
  const b={road,x:40,y:40,angle:-Math.PI/2,speed:40,order:1};
  g.peds=[];g.traffic=[a,b];
  assert.ok(GttArcade.trafficSpeed(g,a,40,dt)<40);
  assert.equal(GttArcade.trafficSpeed(g,b,40,dt),40);
  a.road={w:32};
  assert.equal(GttArcade.trafficSpeed(g,a,40,dt),40);
  assert.ok(GttArcade.trafficSpeed(g,b,40,dt)<40);
  const avenue={oneway:true,w:36,_cum:[0,330],_total:330,pts:[{x:0,y:0},{x:330,y:0}]};
  const pose=(_,x,dir,y)=>({x,y,angle:0});
  m.registerBay(avenue,1,()=>true);
  assert.ok(!m.bays.has(avenue));
  m.registerBay(avenue,1,()=>false);
  g.traffic=[];g.player={x:-800,y:0,angle:0,speed:0};
  m.localTraffic(g,pose);
  const [park,pass]=g.traffic;
  assert.ok(park.bay);
  const normal={road:avenue,dir:1,s:85,color:3,lat:4};
  taxi3d.trafficType=()=>"sedan";
  m.plan(g,normal);
  assert.ok(normal.localCar&&!normal.bay);
  m.plan({...g,traffic:[]},Object.assign(normal,{localCar:false}));
  assert.equal(normal.bay,park.bay);
  g.player={x:pass.x+15,y:-5,angle:0,speed:0};
  m.maneuver(g,pass,dt,50,pose);
  assert.ok(!pass.passing);
  g.player.x=-800;
  let left=false,returned=false,parked=false;
  for(let i=0;i<17*hz;i++){
    for(const v of [pass,park]){
      v.speed=m.maneuver(g,v,dt,GttArcade.trafficSpeed(g,v,v.baseSpeed,dt),pose);
      v.x=v.s+=v.speed*dt;v.y=v.lat;
    }
    if(pass.lat< -5)left=true;
    if(left&&pass.lat===pass.lane&&pass.s>park.s+20)returned=true;
    if(park.parked){
      parked=true;
      assert.equal(park.s,204);assert.equal(park.speed,0);
      if(i<hz*15)g.player={x:195,y:4,angle:0,speed:0};
      else g.player.x=-800;
    }
    if(i===hz*15)assert.ok(park.parked);
    if(Math.abs(pass.s-park.s)<16)assert.ok(Math.abs(pass.lat-park.lat)>8);
  }
  assert.ok(left&&returned&&parked&&!park.parked&&park.s>215);
  const next={...avenue,pts:[{x:330,y:0},{x:660,y:0}]};
  pass.s=331;m.continueRoad(pass,[avenue,{...next,lvl:1},next]);
  assert.equal(pass.road,next);assert.equal(pass.s,1);
  g.traffic=[];g.run={};g.player={x:256,y:24};
  const patient={road:avenue,x:199,y:22,s:199,down:3};
  g.peds=[patient];
  for(let i=0;i<hz*14;i++){
    m.rescue(g,dt,pose);
    patient.down-=dt;
    if(i===hz*5){
      assert.equal(g.rescue.s,182);assert.ok(patient.down>0);
      assert.equal(m.limit(g,{road:avenue,s:162,dir:1},44),0);
    }
    if(i===hz*11)assert.ok(g.rescue.s>182&&patient.down<0);
  }
  assert.equal(g.rescue,null);
  console.log(hz,"Hz: arrivo dei soccorsi, traffico e fine intervento OK");
  console.log(hz,"Hz: sorpasso, rientro, parcheggio, attesa e prosecuzione OK");
  console.log(hz,"Hz: fermate nei due sensi, attraversamento e precedenze OK");
}
