// Verifica l'isolamento delle geometrie dei veicoli riutilizzati dopo un urto.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu"]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme");
    await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
    await page.evaluate(()=>taxi3d.modelsReady);
    await page.click("#btn-play");
    const result=await page.evaluate(async()=>{
      const {Group}=await import("/js/vendor/three/three.module.js");
      const moduleUrl=performance.getEntriesByType("resource").find(r=>r.name.includes("/js/cars3d.js?")).name;
      const {dressCar}=await import(moduleUrl);
      const {scene,camera}=taxi3d;
      const frame=()=>new Promise(requestAnimationFrame);
      const vehicles=[];
      for(const kind of ["sedan","sports","van","bus","ambulance","hatch","truck","suv","fire","pickup","city"]){
        const group=new Group();
        group.position.copy(camera.position);group.position.y=.5;
        group.position.x+=vehicles.length*2;
        scene.add(group);
        dressCar(group,kind,"#705533",{},0);
        const holder=group.children[0];
        const mesh=holder.isLOD?holder.levels[0].object:holder.children[0];
        vehicles.push({group,mesh,original:mesh.geometry});
        group.userData.dent={forward:1,side:0,depth:1.2};
      }
      await frame();await frame();
      const changed=vehicles.filter(({mesh,original})=>{
        const a=mesh.geometry.attributes.position.array,b=original.attributes.position.array;
        return a.every(Number.isFinite)&&a.some((x,i)=>Math.abs(x-b[i])>.01);
      }).length;
      const hubs=scene.getObjectByName("Mozzi").count;
      for(const {group} of vehicles)delete group.userData.dent;
      await frame();await frame();
      return [changed,vehicles.length,hubs,vehicles.every(({mesh,original})=>mesh.geometry===original)];
    });
    assert.equal(result[0],result[1]);
    assert.ok(result[2]>=result[1]*4);
    assert.ok(result[3]);
    assert.deepEqual(errors,[]);
    console.log("Flotta:",result[0],"tipi verificati, mozzi e ripristino geometrie OK.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
