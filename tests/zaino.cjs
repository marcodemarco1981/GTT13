const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const path=require("node:path");
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    for(const mobile of [false,true]){
      const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1100,height:650},hasTouch:mobile,isMobile:mobile});
      page.setDefaultTimeout(12000);
      const errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",m=>{if(/Shader Error|GL_INVALID/.test(m.text()))errors.push(m.text())});
      await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q="+(mobile?"low&touch=1":"extreme"));
      await page.getByText("VISITA PIAZZA LIBERTÀ",{exact:true}).click();
      await page.waitForFunction(()=>TaxiGame.run?.free);
      const key=k=>page.keyboard.press(k);
      const shot=name=>process.argv[2]&&page.screenshot({path:path.join(process.argv[2],(mobile?"touch-":"desktop-")+name+".jpg"),quality:90});
      const foot=(x,y)=>page.evaluate(([x,y])=>Object.assign(taxi3d.foot,{x,y,angle:Math.PI}),[x,y]);
      const use=()=>mobile?page.locator("#pack-dock button:last-child").tap():key("z");
      const cdp=await page.context().newCDPSession(page);
      const touch=(type,p)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:p?[p]:[]});
      async function choose(index){
        if(mobile){
          const b=await page.locator("#pack-dock button:first-child").boundingBox();
          await touch("touchStart",{x:b.x+b.width/2,y:b.y+b.height/2});
        }else await page.keyboard.down("q");
        await page.waitForFunction(()=>TaxiGame._debug.G.packOpen);
        const box=await page.locator(index<0?".pack-center":`.pack-slot:nth-child(${index+1})`).boundingBox();
        const x=box.x+box.width/2,y=box.y+box.height/2;
        if(mobile)await touch("touchMove",{x,y});else await page.mouse.move(x,y);
        if(index===1)await shot("ruota");
        if(mobile)await touch("touchEnd");else await page.keyboard.up("q");
        await page.waitForFunction(()=>!TaxiGame._debug.G.packOpen);
      }
      await key("e");await page.waitForFunction(()=>TaxiGame.onFoot&&!document.querySelector("#pack-dock").hidden);
      await key("q");assert.equal(await page.evaluate(()=>TaxiGame._debug.G.packOpen),false);
      await choose(1);
      assert.equal(await page.evaluate(()=>TaxiGame.run.free.equipped),1);
      await use();await page.waitForFunction(()=>!!taxi3d.scene.getObjectByName("Torcia a piedi"));
      await choose(-1);await choose(5);
      assert.equal(await page.evaluate(()=>TaxiGame.run.free.equipped),1);
      await choose(2);
      const dl=page.waitForEvent("download");await use();assert.match((await dl).suggestedFilename(),/^Udine-piedi/);
      await choose(3);await use();
      assert.equal(await page.evaluate(()=>TaxiGame.run.free.kits),1);
      await page.evaluate(()=>{TaxiGame.run.free.wounds=1});await use();
      assert.deepEqual(await page.evaluate(()=>[TaxiGame.run.free.kits,TaxiGame.run.free.wounds]),[0,0]);
      await foot(9162,6812);await key("y");await choose(4);await foot(8775,6920);await use();
      assert.equal(await page.evaluate(()=>TaxiGame.run.free.cash),65);
      await foot(9162,6812);await key("x");await key("x");
      await page.evaluate(()=>taxi3d.setHour(19));
      await foot(11112,5884);await choose(5);await use();
      await page.waitForFunction(()=>TaxiGame.run.free.stage===4);
      await page.waitForTimeout(300);await shot("impatto");
      await page.waitForTimeout(1450);await shot("danni");
      await foot(9162,6812);await key("x");
      await page.waitForFunction(()=>TaxiGame.run.free.stage===5);
      await foot(11112,5884);
      await page.waitForFunction(()=>taxi3d.scene.getObjectByName("MAMM Ciclofocacceria").visible);
      assert.ok(await page.evaluate(()=>taxi3d.scene.getObjectByName("Facciata danneggiata").children.some(c=>c.visible&&c.isPointLight&&c.intensity>0)));
      assert.deepEqual(errors,[]);
      console.log(mobile?"Touch":"Desktop","ruota, equipaggiamento, uso, annullamento, set persistente OK");
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
