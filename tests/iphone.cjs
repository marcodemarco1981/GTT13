const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto("http://127.0.0.1:8791/index.html?view=3d&touch=1&q=low");
    await page.waitForFunction(()=>window.taxi3d?.taxi);
    await page.locator("#screen-menu").tap({position:{x:10,y:10}});
    await page.getByText("VISITA PIAZZA LIBERTÀ",{exact:true}).tap();
    await page.waitForFunction(()=>TaxiGame._debug.G.run?.free);
    assert.ok(Math.abs(await page.evaluate(()=>taxi3d.taxi.position.y)-.5)<.001);
    await page.waitForFunction(()=>TaxiMenuMusic.paused);
    const shot=name=>process.argv[2]&&page.screenshot({path:require("node:path").join(process.argv[2],name+".png")});
    await page.locator("[aria-label='Cambia visuale']").tap();
    await page.waitForFunction(()=>TaxiGame.audio._files.radio1?.currentTime>0&&!TaxiGame.audio._files.radio1.paused);
    await shot("iphone-taxi");
    const radio=page.locator("[aria-label='Cambia stazione']");
    await radio.tap();
    await page.waitForFunction(()=>TaxiGame.audio._files.radio1.paused&&!TaxiGame.audio._files.radio2?.paused&&TaxiGame.audio._files.radio2?.currentTime>0);
    await radio.tap();
    await page.waitForFunction(()=>Object.values(TaxiGame.audio._files).every(el=>el.paused)&&TaxiMenuMusic.paused);
    await radio.tap();
    await page.waitForFunction(()=>!TaxiGame.audio._files.radio1.paused);
    const speed=await page.locator(".speed-panel").boundingBox();
    assert.ok(speed.x>180&&speed.x+speed.width<844-180);
    assert.ok(speed.y>=0&&speed.y+speed.height<=390);
    await page.locator(".t-right:not(.walk) [aria-label='Scendi dal taxi']").tap();
    await page.waitForFunction(()=>TaxiGame.onFoot);
    const buttons=page.locator(".walk .t-btn");
    await page.waitForFunction(()=>!document.querySelector(".walk").classList.contains("hidden"));
    const boxes=await buttons.evaluateAll(bs=>bs.map(b=>{const r=b.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
    assert.equal(boxes.length,4);
    for(const b of boxes){assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=844&&b.y+b.h<=390);}
    assert.ok(Math.abs(boxes[0].y-boxes[1].y)<1);
    assert.ok(Math.abs(boxes[2].y-boxes[3].y)<1);
    // Fixture placement; the mission transitions are triggered by actual taps.
    await page.evaluate(()=>Object.assign(taxi3d.bars.foot,{x:9162,y:6812}));
    const action=page.locator(".t-mission [aria-label^='Parla']");
    await action.tap();await action.tap();
    assert.equal(await page.evaluate(()=>TaxiGame._debug.G.run.free.stage),2);
    await page.evaluate(()=>Object.assign(taxi3d.bars.foot,{x:11112,y:5884}));
    await action.tap();
    await page.waitForFunction(()=>TaxiGame._debug.G.run.free.stage===4);
    await page.evaluate(()=>Object.assign(taxi3d.bars.foot,{x:9162,y:6812}));
    await action.tap();
    assert.equal(await page.evaluate(()=>TaxiGame._debug.G.run.free.cash),90);
    await page.locator("[aria-label='Cambia stazione']").tap();
    assert.equal(await page.evaluate(()=>TaxiMenuMusic.paused),true);
    await shot("iphone-controls");
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>innerWidth===390&&innerHeight===844);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await shot("iphone-portrait");
    assert.deepEqual(errors,[]);
    console.log("iPhone emulato: missione via touch, premio, griglia comandi e stop musica menu OK");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
