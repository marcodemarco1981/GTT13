// Stessa inquadratura e luce per confrontare i due livelli di dettaglio.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--enable-gpu"]});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.text().includes("Shader Error"))errors.push(m.text());});
    await page.goto((process.env.GTT_URL||"http://127.0.0.1:8791/")+"index.html?view=3d&q=extreme");
    await page.waitForFunction(()=>window.taxi3d?.taxi.userData.tint);
    await page.click("#btn-play");
    const {samples,image}=await page.evaluate(async()=>{
      const T=await import("/js/vendor/three/three.module.js");
      const cars=await import(performance.getEntriesByType("resource").find(r=>r.name.includes("/js/cars3d.js?")).name);
      await cars.carsReady;
      const r=taxi3d.renderer,scene=new T.Scene(),camera=new T.OrthographicCamera(-14,14,7,-7,.1,500);
      camera.position.set(13,9,36);camera.lookAt(0,3,0);
      const sun=new T.DirectionalLight(0xfff2db,2.4),sky=new T.HemisphereLight(0xe4f0ff,0xd8c6b0,1.8);
      sun.position.set(5,12,8);scene.add(sun,sky);
      const w=320,h=160,target=new T.WebGLRenderTarget(w,h);
      target.texture.colorSpace=T.SRGBColorSpace;
      const canvas=document.createElement("canvas");canvas.width=w*4;canvas.height=h*cars.PARKED_MODELS.length;
      const ctx=canvas.getContext("2d"),buf=new Uint8Array(w*h*4),samples=[];
      r.setRenderTarget(target);
      for(const [row,name] of cars.PARKED_MODELS.entries()){
        const low=cars.parkedDetail(name,1,true),high=cars.parkedDetail(name,1);
        for(const m of [low,high]){
          m.setMatrixAt(0,new T.Matrix4().makeRotationY(Math.PI/2));
          m.setColorAt(0,new T.Color(0xffffff));
        }
        const colors=[];
        for(let i=0;i<4;i++){
          const night=i>=2,m=i%2?high:low;
          sky.intensity=night?.56:1.8;sun.intensity=night?.36:2.4;
          cars.updateCarLights(0,night,0,false,false,{G:TaxiGame._debug.G,roadMap:GameMap,dt:0});
          scene.add(m);r.render(scene,camera);scene.remove(m);
          r.readRenderTargetPixels(target,0,0,w,h,buf);
          const img=ctx.createImageData(w,h),rgb=[0,0,0];let n=0;
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const j=((h-y-1)*w+x)*4,k=(y*w+x)*4;
            img.data.set(buf.subarray(j,j+4),k);
            if(x>119&&x<194&&y>77&&y<92&&buf[j+3]){
              n++;for(let c=0;c<3;c++)rgb[c]+=buf[j+c];
            }
          }
          ctx.putImageData(img,i*w,row*h);colors.push(rgb.map(v=>Math.round(v/n)));
        }
        samples.push({name,colors});
      }
      r.setRenderTarget(null);target.dispose();
      return {samples,image:canvas.toDataURL("image/png")};
    });
    if(process.argv[2])require("fs").writeFileSync(process.argv[2],Buffer.from(image.split(",")[1],"base64"));
    console.log(JSON.stringify(samples));
    assert.deepEqual(errors,[]);
    for(const {colors,name} of samples)for(const i of [0,2]){
      const delta=colors[i].map((v,c)=>v-colors[i+1][c]);
      assert.ok(delta.every(v=>Number.isFinite(v)&&Math.abs(v)<=5),name+" · scarto RGB "+delta);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
