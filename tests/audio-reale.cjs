const {chromium,webkit,devices}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const engine=process.env.GTT_WEBKIT?webkit:chromium;
  const browser=await engine.launch(engine===chromium?{channel:"chrome"}:{});
  try{
    const context=await browser.newContext(process.env.GTT_DEVICE?devices[process.env.GTT_DEVICE]:{});
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(20000);
    page.on("pageerror",e=>errors.push(e.message));
    const url=(process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=low";
    await page.goto(url);
    await page.waitForFunction(()=>window.taxi3d&&window.GTT_RECORDINGS);
    const arm=async()=>{
      const start=page.getByText("VISITA PIAZZA LIBERTÀ",{exact:true});
      if(process.env.GTT_DEVICE)await start.tap();else await start.click();
      await page.waitForFunction(()=>TaxiGame.audio.mix?.playing&&TaxiGame.audio.ctx.state==="running"&&TaxiGame.run?.free);
    };
    await arm();
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    const files=await page.evaluate(async()=>{
      const ready=await navigator.serviceWorker.ready;
      const files=Object.values(GTT_RECORDINGS).flat();
      if(!ready.active)throw Error("Service worker inattivo");
      for(const file of files)if(!await caches.match(`assets/sounds/registrazioni/${file}.mp3`))throw Error(`File non in cache: ${file}`);
      return files.length;
    });
    assert.ok(files>=80&&files<=120,`${files} campioni`);
    if(engine===chromium){
      await context.setOffline(true);
      await page.reload();await arm();
    }
    await page.evaluate(()=>{
      const mix=TaxiGame.audio.mix;
      window.cues=[];
      const effect=mix.effect.bind(mix);
      mix.effect=(name,...args)=>{const played=effect(name,...args);if(played)cues.push(name);return played;};
      const analyser=mix.c.createAnalyser();
      TaxiGame.audio.master.connect(analyser);
      window.audioPeak=()=>{const a=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(a);return a.reduce((x,y)=>Math.max(x,Math.abs(y)),0);};
    });
    await page.waitForFunction(()=>audioPeak()>.0001);
    await page.keyboard.press("e");
    const walk=async(x,y)=>page.evaluate(([x,y])=>Object.assign(taxi3d.foot,{x,y}),[x,y]);
    await page.waitForFunction(()=>TaxiGame.onFoot);
    await walk(9162,6812);await page.keyboard.press("x");await page.keyboard.press("x");
    await page.waitForFunction(()=>["blast","glass","rubble"].every(id=>TaxiGame.audio.mix.recordings.get(id)?.length));
    await walk(11112,5884);await page.keyboard.press("x");
    await page.waitForFunction(()=>TaxiGame.run.free.stage===4&&cues.includes("blast")&&cues.includes("glass")&&cues.includes("rubble"));
    await page.waitForFunction(()=>TaxiGame.audio.mix.loops.fire&&TaxiGame.audio.mix.recordings.get("fire")?.length);
    await page.waitForFunction(()=>TaxiGame.audio.mix.loops.fire.s.buffer===TaxiGame.audio.mix.recordings.get("fire").loop);
    await page.evaluate(()=>TaxiGame.toggleMute());
    await page.waitForFunction(()=>audioPeak()<.0001);
    await page.evaluate(()=>TaxiGame.toggleMute());
    await page.waitForFunction(()=>audioPeak()>.0001);
    await page.keyboard.press("p");
    await page.waitForFunction(()=>!TaxiGame.audio.mix.playing&&TaxiGame.audio.mix.shots.size===0);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),files,engine===chromium?"campioni offline":"campioni in cache",
      "· decodifica, esplosione, fiamme, mute e pausa OK");
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
