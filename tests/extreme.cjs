// Server locale attivo sulla porta 8791; Playwright Core e Chrome per i test.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const url=(process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme";
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu",...(process.platform==="darwin"?["--use-angle=metal"]:[])]});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    if(process.env.GTT_CPU)await page.addInitScript(()=>Object.defineProperty(navigator,"gpu",{value:undefined}));
    page.on("pageerror",e=>errors.push(e.message));
    page.on("requestfailed",r=>console.warn("Risorsa non caricata:",r.url(),r.failure()));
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
    const hdReady=()=>page.waitForFunction(()=>{
      const loaded=new Set();
      taxi3d.scene.traverseVisible(o=>{
        const m=o.material;
        if(m?.map?.image?.width){
          const src=m.map.image.src;
          loaded.add(src?.startsWith("blob:")?m.map.name:src?.split("/").pop());
        }
      });
      return ["torre.jpg","giacomo.jpg","campanile.jpg","duomo.jpg","castello.jpg","coppi-color.jpg"].every(n=>loaded.has(n));
    });
    await hdReady();
    await page.evaluate(()=>{for(let i=0;i<3;i++)taxi3d.toggleCamera();});
    await frames(7);
    assert.equal(await page.evaluate(()=>taxi3d.renderer.getContext().getError()),0);
    await page.evaluate(()=>{for(let i=0;i<2;i++)taxi3d.toggleCamera();});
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
    if(process.env.GTT_CPU)assert.equal(await page.evaluate(()=>taxi3d.cloudBackend),"CPU");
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
      const active=await page.evaluate(()=>[...new Set(taxi3d.landmarks.group.children
        .filter(o=>o.visible&&o.userData.layer).map(o=>o.userData.layer))].sort());
      assert.deepEqual(active,q==="extreme"?["castleFront","newFront","palace","station"]:["classic","oldFront"]);
    }
    await page.evaluate(async()=>{await navigator.serviceWorker.register("sw.js");await navigator.serviceWorker.ready;});
    await page.reload();await play();
    await page.waitForFunction(async()=>!!(await caches.match("assets/textures/ultra/facciata4k-color.jpg")));
    await page.waitForFunction(async()=>!!(await caches.match("js/vendor/three/three.tsl.js")));
    await page.waitForFunction(async()=>!!(await caches.match("assets/textures/ultra/lionello-fianco.jpg")));
    await page.waitForFunction(async()=>!!(await caches.match("assets/textures/ultra/coppi-color.jpg")));
    await page.waitForFunction(async()=>!!(await caches.match("assets/models/people/passo.json")));
    await page.context().setOffline(true);await page.reload();await play();
    await hdReady();
    assert.equal(await page.evaluate(()=>taxi3d.season),"autunno");
    await key("e");await frames(4);
    await page.evaluate(()=>{TaxiGame.save.credits=40;TaxiGame.run.cond=50;});
    async function enter(place,id){
      await page.evaluate(name=>{
        const {x,y}=GameMap.locs.find(l=>l.name===name);
        Object.assign(taxi3d.bars.foot,{x,y});
      },place);
      await key("n");await frames(6);
      assert.equal(await page.evaluate(()=>taxi3d.bars.foot.inside?.id),"room:"+id);
    }
    await enter("Via Percoto","garage");await key("2");await key("2");await key("5");
    assert.deepEqual(await page.evaluate(()=>[TaxiGame.save.livery,TaxiGame.save.credits,TaxiGame.run.cond]),["oro",5,100]);
    await key("e");await enter("Eurospar Udine Est","market");await key("2");await key("1");
    assert.deepEqual(await page.evaluate(()=>[TaxiGame.save.credits,TaxiGame.run.snack.bonus]),[3,5]);
    await key("e");await enter("Casa di Marco · Via Lauzacco 11","casa");
    await page.evaluate(()=>{taxi3d.bars.foot.booze=TaxiGame._debug.G.tipsy=.6;});
    await key("1");assert.equal(await page.evaluate(()=>taxi3d.bars.foot.booze),0);
    await key("e");
    assert.deepEqual(await page.evaluate(()=>{
      const {G,M,startCall,pickUp,deliver}=TaxiGame._debug;
      const results=[];
      let event;
      for(let i=0;i<2;i++){
        startCall();
        const c=G.call;
        if(!i){
          // La verifica dell'evento richiede una tappa da cui sia possibile
          // ripartire, anche se la corsa casuale finisce in una strada a senso unico.
          const end=M.locs.find(l=>l.name==="Piazzale Oberdan");
          if(!end)throw Error("Tappa di prova assente");
          c.stops[c.stops.length-1]=end;
          if(c.stops.length===1)c.dest=end;
          event=M.locs.find(l=>l!==c.pickup&&Math.hypot(l.x-end.x,l.y-end.y)>160&&M.routeTo(end.x,end.y,l.node));
          if(!event)throw Error("Evento di prova irraggiungibile");
          G.cityEvent={phase:999,loc:event,label:"Evento di prova"};
        }else if(!c.story&&c.pickup!==event)throw Error("Chiamata evento mancante");
        pickUp();
        while(c.phase==="carrying")deliver();
        results.push(Math.round(c.total-c.ride-c.tip-c.bonus));
      }
      return results;
    }),[5,0]);
    await page.evaluate(()=>{
      taxi3d.setHour(22);
      const {x,y}=GameMap.locs.find(l=>l.name==="Piazza Primo Maggio");
      Object.assign(taxi3d.bars.foot,{x,y});
    });
    await page.waitForFunction(()=>taxi3d.scene.getObjectByName("Artista · Corallo")?.isSkinnedMesh);
    const pose=()=>page.evaluate(()=>{
      const actor=taxi3d.scene.getObjectByName("Artista · Corallo");
      return [actor.skeleton.bones.length,actor.skeleton.bones[0].quaternion.toArray()];
    });
    const before=await pose();await frames(12);
    assert.equal(before[0],21);assert.notDeepEqual(await pose(),before);
    assert.equal(await page.evaluate(()=>taxi3d.renderer.getContext().getError()),0);
    assert.deepEqual(errors,[]);
    console.log("Extreme: comandi, interni, meteo, profili e offline verificati.");
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
