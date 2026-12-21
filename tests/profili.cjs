const {chromium,devices}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    for(const device of ["Mac","iPhone 13 landscape","iPad Pro 11","Tablet"]){
      const touch=device!=="Mac";
      const page=await browser.newPage(devices[device]||{viewport:{width:1280,height:800},hasTouch:touch,isMobile:touch});
      page.setDefaultTimeout(15000);
      const errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",m=>{if(/Shader Error|GL_INVALID/.test(m.text()))errors.push(m.text())});
      const act=locator=>touch?locator.tap():locator.click();
      const cmd=(key,label)=>touch?act(page.locator(`[aria-label="${label}"]`)):page.keyboard.press(key);
      async function tool(key,name){
        if(!touch)return page.keyboard.press(key);
        await act(page.locator(".t-top button:last-child"));
        await act(page.getByRole("button",{name,exact:true}));
      }
      await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d"+(touch?"":"&q=low"));
      await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
      assert.equal(await page.evaluate(()=>TAXI_TOUCH),touch);
      await act(page.getByText("VISITA PIAZZA LIBERTÀ",{exact:true}));
      await page.waitForFunction(()=>TaxiGame.run?.free);
      await page.evaluate(()=>{
        taxi3d.setSeason("inverno");taxi3d.setHour(22);taxi3d.setWeather("snow");
        window.initialFree=TaxiGame.run.free;
      });
      for(const q of ["low","medium","high","ultra","extreme","auto"]){
        console.log(device,q);
        if(touch)await page.locator("[aria-label='Scendi dal taxi']").waitFor({state:"visible"});
        await cmd("p","Pausa");
        await page.waitForFunction(()=>TaxiGame.state==="paused");
        await act(page.locator(`[data-quality="${q}"]`));
        await act(page.locator("#pause-resume"));
        await page.waitForFunction(()=>TaxiGame.state==="playing");
        assert.deepEqual(await page.evaluate(()=>[
          taxi3d.qualityMode==="auto"?"auto":taxi3d.quality,taxi3d.season,taxi3d.hour,taxi3d.weatherMode,
          GttArcade.cityEnabled(),GttMobility.walks.size>0,GttMobility.stops.size>0,
          TaxiGame.run.free===initialFree,taxi3d.parkedCars.length>0,taxi3d.renderer.getContext().getError()
        ]),[q,"inverno",22,"snow",true,true,true,true,true,0]);
        await tool("u","Portiere");
        await page.waitForFunction(()=>{
          let open=false;taxi3d.taxi.traverse(o=>{if(o.material?.userData?.doors?.value>.5)open=true});return open;
        });
        await tool("u","Portiere");
        await cmd("e","Scendi dal taxi");
        await page.locator("#pack-dock").waitFor({state:"visible"});
        await page.evaluate(()=>Object.assign(taxi3d.foot,{x:9162,y:6812}));
        await cmd("y","Ritira o consegna la pellicola");
        assert.ok(await page.evaluate(()=>TaxiGame.run.free.parcel));
        await page.evaluate(()=>Object.assign(taxi3d.foot,{x:8775,y:6920}));
        await cmd("y","Ritira o consegna la pellicola");
        assert.equal(await page.evaluate(()=>TaxiGame.run.free.parcel),false);
        await tool("t","Recupera taxi");
        await page.waitForFunction(()=>!TaxiGame.onFoot);
        assert.deepEqual(errors,[]);
      }
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
