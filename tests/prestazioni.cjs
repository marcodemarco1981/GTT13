// Eseguire senza altri test grafici: la GPU è condivisa anche in Chrome headless.
const {chromium}=require("playwright-core");
const {execFileSync}=require("node:child_process");
const gpu=()=>process.platform==="darwin"?Number(execFileSync("ioreg",["-r","-c","IOAccelerator","-d","1"],{encoding:"utf8",maxBuffer:8e6}).match(/"Device Utilization %"=(\d+)/)?.[1]):null;
(async()=>{
  console.log("GPU prima di Chrome (%)",gpu());
  const browser=await chromium.launch({channel:"chrome",args:["--use-angle=metal","--enable-gpu"]});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:2});
    page.on("pageerror",e=>{console.error(e);process.exitCode=1;});
    await page.addInitScript(()=>{let seed=731;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);});
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme");
    await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
    await page.click("#btn-play");
    await page.evaluate(()=>{taxi3d.setHour(13);taxi3d.setWeather("clear",true);});
    for(const mode of ["giorno","guida","pioggia-notte"]){
      if(mode==="guida")await page.keyboard.down("ArrowUp");
      if(mode==="pioggia-notte"){
        await page.keyboard.up("ArrowUp");
        await page.evaluate(()=>{TaxiGame.startShift("mattina");taxi3d.setHour(23);taxi3d.setWeather("rain",true);});
      }
      console.log(mode,await page.evaluate(async long=>{
        const frame=()=>new Promise(requestAnimationFrame),t=taxi3d,r=t.renderer;
        const warm=await frame();
        while((await frame())-warm<(long?7200:3000)){}
        const start=await frame(),times=[],triangles=[],calls=[];
        let last=start;
        while(last-start<(long?10000:5000)){
          const now=await frame();times.push(now-last);last=now;
          triangles.push(r.info.render.triangles);calls.push(r.info.render.calls);
        }
        const q=(a,p=.5)=>a.sort((x,y)=>x-y)[Math.floor(a.length*p)];
        const batches=[];
        t.scene.traverseVisible(o=>{
          if(!o.isInstancedMesh||!o.count)return;
          const geo=o.geometry;
          batches.push([Math.round((geo.index||geo.attributes.position).count*o.count/3),o.count,o.name||o.material.name||geo.type]);
        });
        return {fps:+(1000*times.length/(last-start)).toFixed(1),ms:+q(times).toFixed(1),p95:+q(times,.95).toFixed(1),
          triangles:q(triangles),calls:q(calls),output:r.domElement.width,internal:Math.round(t.composer.readBuffer.width),
          largest:batches.sort((a,b)=>b[0]-a[0]).slice(0,6),error:r.getContext().getError()};
      },process.argv.includes("--long")));
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
