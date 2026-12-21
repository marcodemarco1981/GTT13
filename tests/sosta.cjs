const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu"]});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme");
    await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint&&window.SOSTA_UDINE);
    const data=await page.evaluate(()=>{
      const s=SOSTA_UDINE,g=TaxiGame._debug.G;
      const blue=s.meters.filter(m=>m.kind==="blue"),area=s.meters.filter(m=>m.kind==="area");
      const fees={};for(const m of blue)fees[m.fee.toFixed(2)]=(fees[m.fee.toFixed(2)]||0)+1;
      return {meters:s.meters.length,blue:blue.length,area:area.length,fees,zones:s.zones.length,
        zoneFees:[...new Set(s.zones.map(z=>z[0]))].sort(),areas:Object.keys(s.areas).length,osm:s.osm.length,
        inside:s.meters.filter(m=>m.x>g.roadState?0:-99999&&m.x>GameMap.X0&&m.x<GameMap.X1&&m.y>GameMap.Y0&&m.y<GameMap.Y1).length,
        hours:s.hours,attr:s.attribution};
    });
    assert.deepEqual(data.fees,{"0.60":84,"1.00":30,"1.20":8,"1.50":30});
    assert.equal(data.meters,164);assert.equal(data.blue,152);assert.equal(data.area,12);
    assert.equal(data.zones,121);assert.equal(data.areas,5);assert.equal(data.osm,16);
    assert.equal(data.inside,164);assert.deepEqual(data.zoneFees,["0.60","1.00","1.20","1.50"]);
    assert.match(data.hours,/08:00/);assert.match(data.attr,/Sistema Sosta/);assert.match(data.attr,/OpenStreetMap/);
    await page.click("#btn-play");
    await page.waitForFunction(()=>TaxiGame._debug.G.run&&GttMobility.bays.size>0);
    await page.evaluate(()=>{
      const g=TaxiGame._debug.G;
      // Posiziona il taxi in Piazza Libertà, vicino alle zone blu del centro.
      Object.assign(g.player,{x:9160,y:6810,angle:0,vx:0,vy:0});g.state="playing";
    });
    await page.keyboard.press("m");
    await page.waitForFunction(()=>TaxiGame._debug.G.state==="map");
    await page.waitForTimeout(250);
    const probe=async()=>page.evaluate(()=>{
      const c=document.getElementById("bigmap"),x=c.getContext("2d"),S=SOSTA_UDINE,g=TaxiGame._debug.G;
      const bx=wx=>((wx-GameMap.X0)/GameMap.W)*c.width,by=wy=>((wy-GameMap.Y0)/GameMap.H)*c.height;
      const m=S.meters.find(m=>m.id==="1");
      const px=Math.round(bx(m.x)),py=Math.round(by(m.y)),d=x.getImageData(px,py,1,1).data;
      const zones=[[],[]];for(const z of S.zones){const col=S.tariffColors[z[0]];const sx=Math.round(bx(z[1])),sy=Math.round(by(z[2]));const v=x.getImageData(sx,sy,1,1).data;zones[0].push(v.join(","))}
      return {blue:[...d.slice(0,3)],panel:document.getElementById("map-parking").textContent,
        pressed:document.getElementById("map-sosta-toggle").getAttribute("aria-pressed"),view:window.SOSTA_VIEW};
    });
    const on=await probe();
    // Vicino al parcometro PK 1 (Via Poscolle) il pixel è del colore della zona 1,50 €/h.
    assert.ok(on.blue[2]>on.blue[0]+40&&on.blue[2]>100,"pixel del parcometro blu: "+on.blue);
    assert.match(on.panel,/Via Savorgnana|Piazza del Duomo/);assert.match(on.panel,/1,50 €\/h/);
    assert.match(on.panel,/Ex Park Vascello|Area Teatro|Ex Macello|Area Chiusaforte|Area Colugna/);
    assert.match(on.panel,/Sosta su strada \(OSM\)/);assert.match(on.panel,/Zone blu:/);
    assert.equal(on.pressed,"true");assert.equal(on.view,true);
    if(process.argv[2])await page.screenshot({path:process.argv[2],quality:95});
    await page.click("#map-sosta-toggle");
    await page.waitForTimeout(200);
    const off=await probe();
    assert.ok(!(off.blue[2]>off.blue[0]+40&&off.blue[2]>100),"sosta nascosta ma punto ancora blu: "+off.blue);
    assert.equal(off.panel,"");assert.equal(off.pressed,"false");assert.equal(off.view,false);
    await page.click("#map-sosta-toggle");
    await page.waitForTimeout(200);
    assert.equal((await probe()).view,true);
    await page.keyboard.press("m");
    await page.waitForFunction(()=>TaxiGame._debug.G.state==="playing");
    assert.deepEqual(errors,[]);
    console.log("Dati SSM/OSM:",data.meters,"parcometri,",data.zones,"tratti di zona,",data.areas,"aree; overlay e pannello dello stradario OK");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
