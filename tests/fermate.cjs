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
    await page.waitForFunction(()=>window.bus=TaxiGame._debug.G.traffic.find(c=>c.routeBus));
    const stop=await page.evaluate(()=>{
      const a=GttMobility.nextStop(bus);
      return {road:bus.road.name,s:a.s,walks:GttMobility.walks.size};
    });
    assert.ok(stop.walks);
    await page.waitForFunction(()=>bus.platform);
    assert.deepEqual(await page.evaluate(()=>[taxi3d.trafficType(bus),bus.s+10*bus.dir,bus.speed]),["bus",stop.s,0]);
    if(process.argv[2]){
      // Avvicina il taxi alla fermata e inquadra la fiancata dalla strada.
      await page.evaluate(()=>{
        taxi3d.setHour(13);
        const c=Math.cos(bus.angle),s=Math.sin(bus.angle);
        Object.assign(TaxiGame._debug.G.player,{x:bus.x-62*c,y:bus.y-62*s,angle:bus.angle,vx:0,vy:0});
      });
      await page.waitForFunction(()=>bus.stopIn< -1.08);
      await page.keyboard.press("o");
      await page.evaluate(async()=>{
        const cam=taxi3d.camera,c=Math.cos(bus.angle),s=Math.sin(bus.angle);
        window.originalLook=cam.lookAt;
        cam.lookAt=()=>{
          cam.position.set(bus.x+30*c-23*s,13,bus.y+30*s+23*c);
          originalLook.call(cam,bus.x+4*c-3*s,5.6,bus.y+4*s+3*c);
        };
        for(let i=0;i<7;i++)await new Promise(requestAnimationFrame);
      });
      await page.screenshot({path:process.argv[2],quality:95});
      await page.evaluate(()=>taxi3d.camera.lookAt=originalLook);
      await page.keyboard.press("o");
    }
    await page.waitForFunction(()=>!bus.platform&&bus.speed>15);
    const light=await page.evaluate(async()=>{
      const values=[];
      taxi3d.setWeather("clear",true);
      for(const h of [16,17.7,18,18.3,20]){
        taxi3d.setHour(h);
        for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
        values.push(taxi3d.scene.getObjectByName("Luce dei lampioni").material.opacity);
      }
      return values;
    });
    assert.ok(light.every((x,i)=>!i||x>light[i-1]));
    if(process.env.GTT_TOUCH){
      for(const q of ["medium","low"]){
        await page.evaluate(name=>taxi3d.setQuality(name),q);
        assert.ok(await page.evaluate(name=>taxi3d.quality===name&&GttMobility.walks.size&&GttMobility.stops.size,q));
      }
    }else{
      await page.evaluate(()=>taxi3d.setQuality("ultra"));
      assert.ok(await page.evaluate(()=>GttMobility.walks.size&&GttMobility.stops.size));
      await page.evaluate(()=>taxi3d.setQuality("extreme"));
    }
    await page.waitForFunction(()=>GttMobility.walks.size&&GttMobility.stops.size);
    assert.deepEqual(errors,[]);
    console.log("Fermata e ripartenza",stop,"lampioni",light,process.env.GTT_TOUCH?"Touch OK":"Ultra → Extreme OK");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
