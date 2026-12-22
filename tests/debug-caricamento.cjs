const {chromium,webkit,devices}=require("playwright-core");
const assert=require("node:assert/strict");

(async()=>{
  const engine=process.env.GTT_WEBKIT?webkit:chromium;
  const browser=await engine.launch(engine===chromium?{channel:"chrome"}:{});
  try{
    const page=await browser.newPage({...devices["iPhone 13 landscape"],serviceWorkers:"block"});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("console",message=>{if(/Shader Error|GL_INVALID/.test(message.text()))errors.push(message.text())});
    let active=0,peak=0,faults=0;
    await page.route(/\/assets\/sounds\/(?:registrazioni\/)?[^/]+\.(mp3|wav)$/,async route=>{
      active++;peak=Math.max(peak,active);
      try{
        await new Promise(resolve=>setTimeout(resolve,240));
        if(route.request().url().endsWith("/ignition-1.mp3"))await route.abort("failed");
        else await route.continue();
      }finally{active--}
    });
    await page.route(/\/assets\/models\/(?:people\/man_Adventurer|reali\/beige-sedan-car)\.glb$/,async route=>{
      faults++;await route.abort("failed");
    });
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=low");
    await page.waitForFunction(()=>window.taxi3d&&TaxiGame.audio);
    await page.getByText("VISITA PIAZZA LIBERTÀ",{exact:true}).tap();
    await page.waitForFunction(()=>TaxiGame.run?.free);
    const bikeFloor=(x,y)=>page.evaluate(([x,y])=>{
      const bike=taxi3d.scene.children.find(o=>o.name==="Bicicletta"&&o.visible&&Math.abs(o.position.x-x)<.01&&Math.abs(o.position.z-y)<.01);
      return bike&&bike.position.y-.03*bike.scale.y;
    },[x,y]);
    assert.ok(await bikeFloor(9177,6808)>=.49,"la bici in piazza deve poggiare sulle lastre");
    await page.evaluate(()=>{window.g=TaxiGame._debug.G;window.free=g.run.free;Object.assign(free.bike,{x:9184,y:6808,lift:7,onBridge:true});});
    await page.waitForFunction(()=>taxi3d.scene.children.some(o=>o.name==="Bicicletta"&&o.position.x===9184));
    assert.ok(await bikeFloor(9184,6808)>7.19,"la posa conserva la quota dell'impalcato");
    await page.evaluate(()=>Object.assign(free.bike,{x:9177,lift:0,onBridge:false}));
    await page.locator("[aria-label='Scendi dal taxi']").tap();
    await page.waitForFunction(()=>g.onFoot);
    await page.evaluate(()=>{
      const a=taxi3d.parkedCars.filter(a=>a.model===0).sort((a,b)=>Math.hypot(a.x-9160,a.z-6810)-Math.hypot(b.x-9160,b.z-6810))[0];
      Object.assign(taxi3d.foot,{x:a.x+5,y:a.z});window.chosen=a.id;
    });
    await page.keyboard.press("g");
    await page.waitForFunction(()=>free.ride==="car"&&free.stolen.id===chosen);
    await page.keyboard.press("e");
    await page.waitForFunction(()=>g.onFoot&&!free.ride);
    await page.waitForFunction(()=>taxi3d.bars.playerFig.getObjectByName("WristR"));
    await page.waitForFunction(()=>TaxiGame.audio.mix?.recordings.get("ignition")?.length);
    assert.ok(await page.evaluate(()=>TaxiGame.audio.mix.buffers.horn?.duration>0));
    assert.ok(peak<=2,`richieste audio concorrenti: ${peak}`);
    assert.ok(faults>=2,`risorse grafiche mancanti simulate: ${faults}`);
    const surface=/\/assets\/textures\/ultra\/strada4k-color\.jpg$/;
    await page.route(surface,async route=>{
      await new Promise(resolve=>setTimeout(resolve,750));
      await route.continue().catch(()=>{});
    });
    const textureRequested=page.waitForRequest(surface);
    await page.evaluate(()=>taxi3d.setQuality("extreme"));
    await textureRequested;
    await page.evaluate(()=>taxi3d.setQuality("low"));
    await page.waitForFunction(()=>taxi3d.quality==="low"&&g.run.free===free);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),"quota bici, risorse assenti, azioni durante il caricamento e limite audio OK");
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
