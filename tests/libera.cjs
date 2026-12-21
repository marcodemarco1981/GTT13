const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu"]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme");
    await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
    await page.getByText("VISITA PIAZZA LIBERTÀ",{exact:true}).click();
    await page.waitForFunction(()=>{window.g=TaxiGame._debug.G;return !!g.run?.free});
    const key=k=>page.keyboard.press(k);
    const foot=(x,y)=>page.evaluate(([x,y])=>{Object.assign(taxi3d.bars.foot,{x,y});},[x,y]);
    const saved=await page.evaluate(()=>[TaxiGame.save.rep,TaxiGame.save.credits]);
    await key("e");await page.waitForFunction(()=>g.onFoot);
    await foot(9162,6812);await key("x");await key("x");
    assert.equal(await page.evaluate(()=>g.run.free.stage),2);
    // Il vecchio bersaglio a Matteotti non attiva più il lancio.
    await foot(8775,6920);await key("x");
    assert.equal(await page.evaluate(()=>g.run.free.stage),2);
    await foot(11112,5884);await key("x");
    await page.waitForFunction(()=>g.run.free.stage===4);
    await foot(9162,6812);await key("x");await key("y");
    await foot(8775,6920);await key("y");
    assert.equal(await page.evaluate(()=>g.run.free.cash),115);
    await foot(9178,6809);await key("g");
    await page.waitForFunction(()=>g.run.free.ride==="bike"&&g.police?.free&&!g.onFoot);
    await page.keyboard.down("w");await page.waitForFunction(()=>g.player.speed>2);
    await page.keyboard.up("w");await key("e");
    await page.waitForFunction(()=>g.onFoot&&!g.run.free.ride);
    await page.evaluate(()=>{
      const a=taxi3d.parkedCars.find(a=>!a.vx&&!a.vz);
      Object.assign(taxi3d.bars.foot,{x:a.x+9,y:a.z});
    });
    await key("g");
    await page.waitForFunction(()=>g.run.free.ride==="car"&&!g.onFoot);
    await key("e");await page.waitForFunction(()=>g.onFoot&&!g.run.free.ride);
    assert.ok(await page.evaluate(()=>g.run.free.left.size===1&&taxi3d.parkedCars.includes(g.run.free.stolen)));
    await key("t");await page.waitForFunction(()=>!g.onFoot);
    assert.deepEqual(await page.evaluate(()=>[TaxiGame.save.rep,TaxiGame.save.credits]),saved);
    assert.deepEqual(errors,[]);
    console.log("Due incarichi, bici, auto, segnalazione e ritorno al taxi verificati.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
