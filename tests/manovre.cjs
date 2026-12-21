const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu"]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(/Shader Error|GL_INVALID/.test(m.text()))errors.push(m.text());});
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q="+(process.env.GTT_TOUCH?"low&touch=1":"extreme"));
    await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
    await page.click("#btn-play");
    await page.waitForFunction(()=>TaxiGame._debug.G.traffic.some(c=>c.bay));
    const street=await page.evaluate(photoMode=>{
      taxi3d.setHour(23);taxi3d.setWeather("clear",true);
      const g=TaxiGame._debug.G;
      window.cityCar=g.traffic.find(c=>c.bay);
      window.otherCar=g.traffic.find(c=>c.localCar&&c!==cityCar);
      window.firstRoad=cityCar.road;
      if(photoMode){
        const c=otherCar;
        Object.assign(g.player,{x:c.x-68*Math.cos(c.angle),y:c.y-68*Math.sin(c.angle),angle:c.angle,vx:0,vy:0});
      }
      return firstRoad.name;
    },!!process.argv[2]);
    async function photo(name){
      if(!process.argv[2])return;
      await page.keyboard.press("o");
      try{
        await page.evaluate(async()=>{
          const cam=taxi3d.camera,car=cityCar,cs=Math.cos(car.angle),sn=Math.sin(car.angle);
          window.oldLook=cam.lookAt;
          cam.lookAt=()=>{
            cam.position.set(car.x+28*cs+17*sn,14,car.y+28*sn-17*cs);
            oldLook.call(cam,car.x+3*sn,3.8,car.y-3*cs);
          };
          for(let i=0;i<8;i++)await new Promise(requestAnimationFrame);
        });
        await page.screenshot({path:process.argv[2]+"/"+name+".jpg",quality:95});
      }finally{
        await page.evaluate(()=>taxi3d.camera.lookAt=oldLook);
        await page.keyboard.press("o");
      }
    }
    await page.waitForFunction(()=>otherCar.lat< -4);
    if(process.argv[2]){
      await page.waitForFunction(()=>otherCar.s>cityCar.s-5);
      await photo("sorpasso");
    }
    await page.waitForFunction(()=>otherCar.s>cityCar.s+20&&!otherCar.passing&&otherCar.lat===otherCar.lane);
    await page.waitForFunction(()=>cityCar.parked&&otherCar.road!==firstRoad);
    const checks=await page.evaluate(()=>{
      window.vehicle=taxi3d.scene.children.find(o=>o.visible&&o.userData.parked&&
        Math.hypot(o.position.x-cityCar.x,o.position.z-cityCar.y)<.1);
      window.levels=vehicle.children.find(o=>o.isLOD).levels;
      return [cityCar.speed,cityCar.signal,...levels.map(l=>l.object.material.defines.GTT_PARKED)];
    });
    assert.deepEqual(checks,[0,0,1,1]);
    await photo("sosta");
    await page.evaluate(()=>{
      const c=cityCar,a=c.angle;
      Object.assign(TaxiGame._debug.G.player,{x:c.x-25*Math.cos(a)+9*Math.sin(a),y:c.y-25*Math.sin(a)-9*Math.cos(a),angle:a,vx:0,vy:0});
      c.dwell=.15;
    });
    await page.waitForFunction(()=>cityCar.dwell< -1);
    assert.ok(await page.evaluate(()=>cityCar.parked&&vehicle.userData.parked));
    await page.evaluate(()=>Object.assign(TaxiGame._debug.G.player,{x:11158,y:5139,vx:0,vy:0}));
    await page.waitForFunction(()=>!cityCar.bay&&cityCar.speed>5);
    assert.ok(await page.evaluate(()=>!vehicle.userData.parked&&levels.every(l=>!l.object.material.defines.GTT_PARKED)));
    assert.deepEqual(errors,[]);
    console.log(street,"sorpasso, continuità del viale, fari spenti sui due livelli, attesa e ripartenza OK");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
