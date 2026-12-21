const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  try{
    const page=await browser.newPage();
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html");
    await page.evaluate(async()=>{
      await navigator.serviceWorker.register("sw.js");
      await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(()=>navigator.serviceWorker.controller);
    await page.context().setOffline(true);
    await page.reload();
    const ranges=await page.evaluate(async()=>{
      const results=[];
      for(const range of ["bytes=0-1","bytes=100-199","bytes=-5","bytes=999999999-"]){
        const r=await fetch("audio/menu.m4a",{headers:{Range:range}});
        results.push([r.status,(await r.arrayBuffer()).byteLength]);
      }
      return results;
    });
    assert.deepEqual(ranges,[[206,2],[206,100],[206,5],[416,0]]);
    await page.keyboard.press("Shift");
    await page.waitForFunction(()=>TaxiMenuMusic.loop&&TaxiMenuMusic.currentTime>.2&&TaxiMenuMusic.volume>0);
    await page.click("#btn-play");
    await page.waitForFunction(()=>TaxiMenuMusic.paused&&TaxiMenuMusic.volume===0);
    console.log("Menu: lettura parziale offline, riproduzione e dissolvenza verificate.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
