const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu"]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/Shader Error|VALIDATE_STATUS|GL_INVALID/.test(m.text()))errors.push(m.text());});
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme");
    await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
    await page.click("#btn-play");
    await page.waitForFunction(()=>taxi3d.scene.getObjectByName("Specchietto destro")?.visible);
    if(process.argv[2]){
      const frames=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame);},n);
      const key=k=>page.keyboard.press(k);
      await frames(40);
      for(const day of [true,false]){
        await page.evaluate(day=>{taxi3d.setHour(day?13:23);taxi3d.setWeather(day?"clear":"rain",true);},day);
        await key("u");await frames(48);await key("o");await frames(4);
        if(day){
          await page.mouse.wheel(0,-195);
          for(let i=0;i<6;i++)await key("ArrowRight");
        }
        await frames(6);
        await page.screenshot({path:process.argv[2]+(day?"/porte.jpg":"/pioggia.jpg"),quality:96});
        await key("o");await frames(6);
      }
    }
    await page.evaluate(()=>{
      taxi3d.setHour(13);taxi3d.setWeather("clear",true);
      const p=TaxiGame._debug.G.player;
      TaxiGame.carCrash({impact:118,x:p.x+3*Math.cos(p.angle)-4*Math.sin(p.angle),y:p.y+3*Math.sin(p.angle)+4*Math.cos(p.angle)});
    });
    await page.waitForFunction(()=>TaxiGame._debug.G.player.brokenMirrors===2,null,{timeout:5000});
    assert.deepEqual(await page.evaluate(()=>{
      const obj=n=>taxi3d.scene.getObjectByName(n);
      return [obj("Specchietto destro").visible,obj("Specchietto sinistro").visible,
        obj("Frammenti da urto").instanceMatrix.version>0,TaxiGame.run.cond<100];
    }),[false,true,true,true]);
    await page.evaluate(()=>{
      const s=TaxiStations[0];
      Object.assign(TaxiGame._debug.G.player,{x:s.x,y:s.y,vx:0,vy:0,speed:0});
    });
    await page.waitForFunction(()=>TaxiGame.run.cond===100&&taxi3d.scene.getObjectByName("Specchietto destro").visible);
    assert.deepEqual(await page.evaluate(()=>{
      const p=TaxiGame._debug.G.player;
      return [p.dmg,p.pull,p.brokenMirrors,p.impact];
    }),[0,0,0,null]);
    await page.evaluate(()=>{taxi3d.setHour(23);taxi3d.setWeather("rain",true);});
    await page.waitForFunction(()=>taxi3d.scene.getObjectByName("Insegne delle botteghe")?.count>0);
    assert.deepEqual(errors,[]);
    console.log("Urto laterale, frammenti, riparazione al distributore e insegne OK");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
