const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu"]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme");
    await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint&&TaxiGame.audio._tracks.length===2);
    await page.click("#btn-play");
    const tune=async name=>{
      await page.waitForFunction(name=>{
        const a=TaxiGame.audio,el=a._files[name];
        return a._fileName===name&&!el.paused&&el.currentTime>1&&!el.seeking;
      },name);
      return page.evaluate(name=>TaxiGame.audio._files[name].currentTime,name);
    };
    const start=await tune("radio1");
    await page.keyboard.press("r");await tune("radio2");
    await page.keyboard.press("r");
    await page.waitForFunction(()=>TaxiGame.audio._station===""&&!TaxiGame.audio._fileName);
    await page.keyboard.press("r");
    assert.ok(await tune("radio1")>=start-.1);
    assert.equal(await page.locator(".view-camera,.speed-panel #street-name").count(),0);
    assert.equal(await page.locator("#street-name").isVisible(),true);
    assert.ok(await page.evaluate(()=>{
      const m=GameMap,{x,y,yaw}=m.manin;
      for(let d=-18;d<=18;d++)if(m.collideBuildings(x+d*Math.cos(yaw),y-d*Math.sin(yaw),4.3))return false;
      const s=TaxiStations.find(s=>s.street==="Viale Trieste");
      return !!m.collideBuildings(x+10*Math.sin(yaw),y+10*Math.cos(yaw),3)&&m.nearestRoad(s.x,s.y).dist>45;
    }));
    await page.evaluate(()=>taxi3d.setHour(23));
    await page.waitForFunction(()=>taxi3d.parkedCars.length);
    await page.evaluate(()=>{
      const {x,z}=taxi3d.parkedCars[0],g=TaxiGame._debug.G;
      Object.assign(g.player,{x:x+16,y:z});Object.assign(g.camera,{x:x+16,y:z});
    });
    await page.waitForFunction(()=>taxi3d.scene.children.some(o=>o.userData.fit&&o.count));
    assert.ok(await page.evaluate(()=>taxi3d.scene.children.filter(o=>o.userData.fit).every(o=>o.material.emissiveIntensity===0)));
    await page.waitForFunction(()=>taxi3d.renderer.info.programs.some(program=>{
      const gl=taxi3d.renderer.getContext();
      return gl.getAttachedShaders(program.program)?.some(s=>{
        const code=gl.getShaderSource(s);
        return code.includes("#define GTT_PARKED 1")&&code.includes("totalEmissiveRadiance=vec3(0.)");
      });
    }));
    await page.evaluate(()=>{
      const g=TaxiGame._debug.G;
      const a=window.prop=taxi3d.props.find(a=>a.parts.length&&a.threshold===13&&Math.hypot(a.x-g.player.x,a.z-g.player.y)<580);
      if(!a)throw Error("Nessun arredo mobile vicino");
      Object.assign(g.player,{x:a.x-6,y:a.z,vx:72,vy:0,speed:72,angle:0});
      window.startX=a.x;
    });
    await page.waitForFunction(()=>prop.flying&&Math.abs(prop.x-startX)>1);
    await page.waitForFunction(()=>prop.rest);
    assert.deepEqual(errors,[]);
    console.log("Radio, card, arco, distributore e materiali delle auto in sosta verificati.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
