const {chromium,webkit,devices}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const engine=process.env.GTT_WEBKIT?webkit:chromium;
  const browser=await engine.launch(engine===chromium?{channel:"chrome"}:{});
  try{
    for(const mode of ["ultra","extreme","unsupported"]){
      const page=await browser.newPage(devices["iPhone 13 landscape"]);
      page.setDefaultTimeout(22000);
      const errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",m=>{if(/Shader Error|GL_INVALID/.test(m.text()))errors.push(m.text())});
      await page.addInitScript(unsupported=>{
        if(unsupported){
          const gl=WebGL2RenderingContext.prototype,previous=gl.getParameter;
          gl.getParameter=function(id){return id===this.MAX_TEXTURE_SIZE?2048:previous.call(this,id)};
        }
        const raf=requestAnimationFrame.bind(window);
        window.requestAnimationFrame=cb=>raf(t=>window.throttle?setTimeout(()=>cb(performance.now()),65):cb(t));
      },mode==="unsupported");
      await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q="+(mode==="unsupported"?"extreme":mode));
      await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
      const status=()=>page.evaluate(()=>[taxi3d.qualityMode,taxi3d.quality]);
      if(mode==="unsupported"){
        assert.deepEqual(await status(),["auto","low"]);
        await page.evaluate(()=>taxi3d.setQuality("ultra"));
        assert.deepEqual(await status(),["auto","low"]);
      }else{
        assert.deepEqual(await status(),["manual",mode]);
        await page.getByText("VISITA PIAZZA LIBERTÀ",{exact:true}).tap();
        await page.waitForFunction(()=>TaxiGame.run?.free);
        await page.locator("[aria-label='Scendi dal taxi']").tap();
        await page.waitForFunction(()=>TaxiGame.onFoot);
        await page.evaluate(()=>Object.assign(taxi3d.foot,{x:9162,y:6812}));
        const action=page.locator(".t-mission [aria-label^='Parla']");
        await action.tap();await action.tap();
        await page.locator(".t-mission [aria-label^='Ritira']").tap();
        await page.evaluate(()=>{window.original=TaxiGame.run.free;window.throttle=true});
        await page.waitForFunction(()=>taxi3d.qualityMode==="auto");
        assert.deepEqual(await status(),["auto","low"]);
        assert.ok(await page.evaluate(()=>TaxiGame.run.free===original&&TaxiGame.state==="playing"&&TaxiGame.onFoot));
        assert.deepEqual(await page.evaluate(()=>[original.stage,original.cash,original.parcel,original.equipped,original.kits]),[2,20,true,5,1]);
        await page.evaluate(()=>{window.throttle=false;Object.assign(taxi3d.foot,{x:8775,y:6920})});
        await page.locator(".t-mission [aria-label^='Ritira']").tap();
        assert.equal(await page.evaluate(()=>original.cash),45);
      }
      assert.deepEqual(errors,[]);
      console.log(engine.name(),mode,"→ AUTO OK");
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
