const {chromium,webkit,devices}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const engine=process.env.GTT_WEBKIT?webkit:chromium;
  const browser=await engine.launch(engine===chromium?{channel:"chrome"}:{});
  try{
    for(const mobile of [false,true]){
      const page=await browser.newPage(mobile?devices["iPhone 13 landscape"]:{viewport:{width:1080,height:640}});
      const errors=[];
      page.setDefaultTimeout(15000);
      page.on("pageerror",e=>{errors.push(e.message);console.error(e.message)});
      page.on("console",m=>{if(/Shader Error|GL_INVALID/.test(m.text()))errors.push(m.text())});
      const shot=name=>process.argv[2]&&page.screenshot({path:`${process.argv[2]}/${mobile?"touch":"mac"}-${name}.jpg`,scale:"css"});
      const key=k=>page.keyboard.press(k);
      const move=(k,text)=>mobile?page.locator(`.t-moves [aria-label="${text}"]`).tap():key(k);
      const foot=(x,y)=>page.evaluate(([x,y])=>Object.assign(taxi3d.foot,{x,y,angle:Math.PI}),[x,y]);
      await page.goto("http://127.0.0.1:8791/index.html?view=3d&q="+(mobile?"low":"extreme"));
      await page.getByText("VISITA PIAZZA LIBERTÀ",{exact:true}).click();
      await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint&&TaxiGame.run?.free);
      await page.evaluate(()=>{window.g=TaxiGame._debug.G;window.s=g.run.free});
      await key("e");await page.waitForFunction(()=>g.onFoot);
      await move("v","Abbassati");await page.waitForFunction(()=>s.crouch);
      await move("Space","Salta");await page.waitForFunction(()=>s.jump>0&&s.stamina<100&&!s.crouch);
      await page.waitForFunction(()=>s.jump===0);
      await foot(9162,6812);await key("x");await key("x");
      await page.waitForFunction(()=>taxi3d.scene.getObjectByName("Oggetto in mano").visible);
      await shot("stato");
      await foot(11121,5885);await key("x");await page.waitForFunction(()=>s.stage===4);
      await page.evaluate(()=>{s.fireAge=19});
      await page.waitForFunction(()=>taxi3d.scene.getObjectByName("Intervento · fire")?.visible);
      if(process.argv[2]){
        await page.waitForFunction(()=>!document.querySelector("#toasts .toast"));
        await shot("soccorso");
      }
      await page.evaluate(()=>{s.fireAge=39});
      await page.waitForFunction(()=>!taxi3d.scene.getObjectByName("Fuoco volumetrico").visible);
      await page.evaluate(()=>{s.fireAge=53;taxi3d.setQuality("medium")});
      await page.waitForFunction(()=>!taxi3d.scene.getObjectByName("Intervento · fire").visible);
      await foot(9178,6809);await key("g");await page.waitForFunction(()=>s.ride==="bike"&&g.police.stars===1);
      await key("e");await page.waitForFunction(()=>g.onFoot&&!s.ride&&g.police.stars===1);
      await page.evaluate(()=>{const a=taxi3d.parkedCars.find(a=>!a.vx&&!a.vz);Object.assign(taxi3d.foot,{x:a.x+9,y:a.z})});
      await key("g");await page.waitForFunction(()=>s.ride==="car"&&g.police.stars===3);
      await page.waitForFunction(()=>!g.police&&!s.ride);
      assert.deepEqual(await page.evaluate(()=>[s.cash,s.left.size,s.stage,g.run.free===s]),[5,0,4,true]);
      await key("e");await page.waitForFunction(()=>g.onFoot);
      await page.evaluate(()=>{Object.assign(taxi3d.foot,taxi3d.bars.TAB.door);s.cash=40;window.before=TaxiGame.save.credits});
      await key("e");
      await page.getByText(/Un pacchetto di sigarette/).click();
      await page.waitForFunction(()=>s.health<100);
      assert.equal(await page.evaluate(()=>TaxiGame.save.credits),await page.evaluate(()=>before));
      await page.waitForFunction(()=>s.down>0);
      await page.waitForFunction(()=>s.health===60&&!s.down);
      assert.deepEqual(errors,[]);
      console.log(mobile?"Touch":"Mac","salto, postura, oggetto, incendio, intervento e confisca OK");
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
