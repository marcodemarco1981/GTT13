// Server locale attivo sulla porta 8791; Playwright Core e Chrome per i test.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const url=(process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme";
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu",...(process.platform==="darwin"?["--use-angle=metal"]:[])]});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,800));});
    const frames=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame);},n);
    const key=k=>page.keyboard.press(k);
    async function play(){
      await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint,null,{timeout:45000});
      await page.evaluate(()=>taxi3d.modelsReady);
      await page.click("#btn-play");
      await frames(8);
      assert.equal(await page.evaluate(()=>taxi3d.quality),"extreme");
    }
    await page.goto(url);await play();
    console.log("Nuvole:",await page.evaluate(()=>taxi3d.cloudBackend));
    await key("p");await page.click("#extreme-time");await page.click("#extreme-season");await key("p");
    await frames(4);
    assert.ok(await page.evaluate(()=>taxi3d.hour>8&&taxi3d.season==="autunno"));
    await key("u");await frames(8);
    assert.ok(await page.evaluate(()=>{
      let a=0;taxi3d.taxi.traverse(o=>{a=Math.max(a,o.material?.userData?.doors?.value||0);});return a>.02;
    }));
    await key("u");await key("e");await frames(4);await key("n");await frames(4);
    assert.equal(await page.evaluate(()=>taxi3d.bars.foot.inside?.id),"room:radio");
    const z=await page.evaluate(()=>taxi3d.camera.position.z);
    await page.keyboard.down("w");await frames(8);await page.keyboard.up("w");
    assert.ok(await page.evaluate(()=>taxi3d.camera.position.z)<z);
    await key("f");await key("e");await key("e");await frames(3);
    assert.equal(await page.evaluate(()=>TaxiGame.onFoot),false);
    for(const mode of ["rain","snow","clear"]){
      await page.evaluate(m=>taxi3d.setWeather(m,true),mode);await frames(9);
    }
    for(const q of ["ultra","extreme","medium","extreme"]){
      await page.evaluate(q=>taxi3d.setQuality(q),q);await frames(6);
      assert.deepEqual(await page.evaluate(()=>[taxi3d.quality,taxi3d.renderer.getContext().getError()]),[q,0]);
    }
    await page.evaluate(async()=>{await navigator.serviceWorker.register("sw.js");await navigator.serviceWorker.ready;});
    await page.reload();await play();
    await page.waitForFunction(async()=>!!(await caches.match("assets/textures/ultra/facciata4k-color.jpg")));
    await page.context().setOffline(true);await page.reload();await play();
    assert.equal(await page.evaluate(()=>taxi3d.season),"autunno");
    assert.deepEqual(errors,[]);
    console.log("Extreme: comandi, interni, meteo, profili e offline verificati.");
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
