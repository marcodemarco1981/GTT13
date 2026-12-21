const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu"]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q="+(process.env.GTT_TOUCH?"low&touch=1":"extreme"));
    await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
    await page.click("#btn-play");
    await page.waitForFunction(()=>GttMobility.bays.size>0&&TaxiGame._debug.G.run);
    const road=await page.evaluate(()=>{
      window.g=TaxiGame._debug.G;
      const r=[...GttMobility.bays.keys()].find(r=>r._cum[1]>265);
      const a=r.pts[0],b=r.pts[1],cs=(b.x-a.x)/r._cum[1],sn=(b.y-a.y)/r._cum[1];
      const pos=(d,l)=>({x:a.x+cs*d-sn*l,y:a.y+sn*d+cs*l,angle:Math.atan2(sn,cs)});
      Object.assign(g.player,pos(57,3),{speed:0,vx:0,vy:0});
      g.traffic=[];g.trafficSpawnT=20;
      window.patient={road:r,s:164,dir:1,lat:22,sp:9,down:3,pause:0,c:"#66b07a",...pos(164,22)};
      g.peds=[patient];
      return r.name;
    });
    await page.waitForFunction(()=>g.rescue?.age>4.9);
    assert.deepEqual(await page.evaluate(()=>[
      taxi3d.scene.getObjectByName("Ambulanza di soccorso").visible,
      taxi3d.scene.getObjectsByProperty("name","Soccorritore").filter(o=>o.visible).length,
      patient.down>0,g.rescue.s
    ]),[true,2,true,147]);
    await page.waitForFunction(()=>!g.rescue);
    assert.ok(await page.evaluate(()=>patient.down<=0&&taxi3d.scene.getObjectsByProperty("name","Soccorritore").every(o=>!o.visible)));
    assert.deepEqual(errors,[]);
    console.log(road,"ambulanza, due soccorritori e ripresa del pedone OK");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
