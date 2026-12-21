const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu","--use-angle=metal"]});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=new Set();
    p.on("pageerror",e=>errors.add(e.message));
    p.on("console",m=>{
      if(m.type()==="error"||/ValidationError|Write range|Esterni WebGPU/.test(m.text()))errors.add(m.text().slice(0,320));
    });
    const frames=n=>p.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame);},n);
    const check=async name=>{
      await frames(8);
      assert.deepEqual(await p.evaluate(()=>[taxi3d.cityBackend,!!document.querySelector("#citta-webgpu:not([hidden])"),taxi3d.renderer.getContext().getError()]),[name,name==="WebGPU",0]);
      assert.deepEqual([...errors],[]);
    };
    await p.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme");
    await p.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
    await p.evaluate(()=>taxi3d.modelsReady);
    await p.click("#btn-play");
    await p.evaluate(()=>{taxi3d.setWeather("clear",true);taxi3d.setHour(13);});
    const toggle=async()=>{
      await p.keyboard.press("p");await p.click("#extreme-gpu");await p.keyboard.press("p");
    };
    await toggle();
    await p.waitForFunction(()=>taxi3d.cityBackend==="WebGPU");
    await p.keyboard.down("w");await frames(25);await p.keyboard.up("w");
    await check("WebGPU");
    await p.waitForFunction(()=>TaxiGame.run.elapsed>8);
    if(process.env.GTT_SHOT){
      await p.screenshot({path:process.env.GTT_SHOT});
    }
    await p.evaluate(()=>taxi3d.setHour(22));await check("WebGL");
    await p.evaluate(()=>taxi3d.setHour(13));await check("WebGPU");
    await p.evaluate(()=>taxi3d.setWeather("rain",true));await check("WebGL");
    await p.evaluate(()=>taxi3d.setWeather("clear",true));await check("WebGPU");
    await toggle();await check("WebGL");
    console.log("Città: guida WebGPU e ritorno a WebGL verificati.");
    const url=p.url();
    await p.context().close();
    const isolated=await browser.newPage({serviceWorkers:"block"});
    await isolated.route("**/strada4k-color.jpg",r=>r.abort());
    await isolated.route("**/lastre-normal.jpg",r=>r.abort());
    await isolated.route("**/duomo.jpg",r=>r.abort());
    await isolated.route("**/castello.jpg",r=>r.abort());
    await isolated.goto(url);
    await isolated.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
    await isolated.waitForFunction(()=>{
      const maps=new Set();
      window.taxi3d?.scene.traverse(o=>{
        const m=o.material;
        if(m?.defines?.UDINE_SURFACE)maps.add(m.map?.image?.src?.split("/").pop());
      });
      return ["asfalto-color.jpg","facciata4k-color.jpg","lastre-color.jpg","porfido-color.jpg"].every(n=>maps.has(n));
    });
    assert.ok(await isolated.evaluate(()=>taxi3d.landmarks.group.children.some(o=>o.visible&&o.userData.layer==="oldFront")));
    assert.ok(await isolated.evaluate(()=>taxi3d.landmarks.group.children.some(o=>o.visible&&o.userData.layer==="castleFallback")));
    console.log("Texture: asfalto, Duomo e Castello di riserva, facciate 4K e pavimentazioni verificate.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
