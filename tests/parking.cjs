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
global.window=global;
require("../js/parking-data.js");
const roads=GTT_PARKING_DATA.roads;
assert.ok(roads.length>300);
assert.ok(roads.some(r=>Object.values(r.sides).some(s=>s.allow)));
assert.ok(roads.some(r=>Object.values(r.sides).some(s=>!s.allow)));
console.log("Sosta: direzione OSM, lati invertiti, incroci e strade parallele OK;",roads.length,"tratti");
