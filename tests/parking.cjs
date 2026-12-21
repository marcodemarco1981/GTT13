const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const context={window:{GTT_PARKING_DATA:{roads:[
  {name:"Test",pts:[[0,0],[100,0]],sides:{right:{allow:true,fee:"yes"},left:{allow:false}}},
  {name:"Parallela",pts:[[0,8],[100,8]],sides:{right:{allow:false}}}
]}}};
vm.runInNewContext(fs.readFileSync("js/parking.js","utf8"),context);
const rule=context.window.GttParking.rule;
assert.equal(rule(50,0,1,0,1,"Test").allow,true);
assert.equal(rule(50,0,-1,0,-1,"Test").allow,true);
assert.equal(rule(50,0,1,0,-1,"Test").allow,false);
assert.equal(rule(50,0,0,1,1,"Test"),null);
assert.equal(rule(150,0,1,0,1,"Test"),null);
assert.equal(rule(50,30,1,0,1,"Test"),null);
assert.equal(rule(50,8,1,0,1,"Parallela").allow,false);
const road={w:24,minX:0,maxX:100,minY:0,maxY:0,pts:[{x:0,y:0},{x:100,y:0}]};
const area={pts:[[0,-1],[94,-1],[94,20],[0,20],[0,-1]]};
const lines=context.window.GttParking.curbLines(area,[road],x=>x>50&&x<62);
assert.equal(lines.length,2);
assert.ok(lines.flat().every(p=>p.x>=22&&p.y>6&&p.y<12));
assert.ok(lines[0].at(-1).x<=50&&lines[1][0].x>=62);
assert.equal(context.window.GttParking.curbLines(area,[{...road,lvl:1}],()=>false).length,0);
global.window=global;
require("../js/parking-data.js");
const roads=GTT_PARKING_DATA.roads;
const curbs=GTT_PARKING_DATA.curbs;
assert.equal(curbs.length,48);
assert.equal(curbs.filter(a=>a.fee==="yes").length,3);
for(const a of curbs){
  assert.ok(["yes","no"].includes(a.fee));
  assert.deepEqual(a.pts[0],a.pts.at(-1));
  assert.ok(a.pts.length>=4&&a.pts.flat().every(Number.isFinite));
}
assert.ok(roads.length>300);
assert.ok(roads.some(r=>Object.values(r.sides).some(s=>s.allow)));
assert.ok(roads.some(r=>Object.values(r.sides).some(s=>!s.allow)));
console.log("Sosta: direzione OSM, lati invertiti, incroci e strade parallele OK;",roads.length,"tratti");
