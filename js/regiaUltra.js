import * as T from "./vendor/three/three.module.js";

// In Extreme i due specchi laterali hanno inquadrature indipendenti.
export function createDirector(renderer,scene,camera,taxi,game,resetCamera){
  const G=game._debug.G, app=document.getElementById("app");
  const hud=document.createElement("canvas"),ctx=hud.getContext("2d");
  hud.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;display:none";
  app.append(hud);
  const rules=document.createElement("style");
  rules.textContent=`#app.gtt-photo > :not(#world3d){visibility:hidden!important}
    #app.gtt-photo #world3d{z-index:9999!important;cursor:grab}
    #app.gtt-cab :is(.street-banner,#hint-bar,.city-event){display:none!important}
    #app.gtt-cab #hud-leftcol{transform:scale(.75);transform-origin:top left}
    #app.gtt-cab #hud-right{transform:scale(.72);transform-origin:top right}
    #app.gtt-cab #toasts{top:auto;bottom:2%;left:auto;right:1%;width:32vw;transform:none}
    #app.gtt-cab .toast:nth-last-child(n+2){display:none}
    #app.gtt-cab .toast{font-size:13px}
    #app.gtt-cab .view-camera{left:36%}`;
  document.head.append(rules);
  const mirror=new T.PerspectiveCamera(36,4,.65,350);
  const rt=new T.WebGLRenderTarget(384,96);
  const pixels=new Uint8Array(384*96*4),image=new ImageData(new Uint8ClampedArray(pixels.buffer),384,96);
  const rear=document.createElement("canvas");rear.width=384;rear.height=96;
  const rctx=rear.getContext("2d");
  const sides=[rear.cloneNode(),rear.cloneNode()];
  let sideIndex=0;
  const isExtreme=()=>window.taxi3d?.quality==="extreme";
  let photo=false,save=false,az=0,alt=.31,distance=31,clock=0,next=0,signal=0,lastCab=false;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let filter=0,aperture=1,savedTime;
  const controls={windowOpen:false,hood:false,trunk:false,wash:0,doors:false};
  let run;
  function exit(){
    photo=save=false;app.classList.remove("gtt-photo");resetCamera();
    if(savedTime!==undefined){window.taxi3d.restoreTime(savedTime);savedTime=undefined;}
    if(G.state==="paused")game.resumeGame();
  }
  addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||/INPUT|TEXTAREA/.test(e.target.tagName))return;
    if(photo){
      e.preventDefault();e.stopImmediatePropagation();
      if(isExtreme()&&!e.repeat){
        if(e.code==="KeyF")filter=(filter+1)%4;
        if(e.code==="KeyA")aperture=(aperture+1)%4;
        if(e.code==="KeyT"){
          savedTime??=window.taxi3d.clockState;
          window.taxi3d.setHour((window.taxi3d.hour??(G.nightTint?22:8))+2);
        }
      }
      if(e.code==="Escape"||e.code==="KeyO")exit();
      else if(e.code==="Enter")save=true;
      else if(e.code==="ArrowLeft")az-=.08;
      else if(e.code==="ArrowRight")az+=.08;
      else if(e.code==="ArrowUp")alt=Math.min(1.34,alt+.05);
      else if(e.code==="ArrowDown")alt=Math.max(-.04,alt-.05);
      return;
    }
    if(e.repeat||(!isExtreme()&&window.taxi3d?.quality!=="ultra")||G.onFoot||G.state!=="playing"||G.modal)return;
    const part={KeyV:"windowOpen",KeyB:"trunk",KeyH:"hood",KeyU:isExtreme()?"doors":null}[e.code];
    if(part){
      if(part!=="windowOpen"&&G.player.speed>3){game.toast("Ferma il taxi per aprire il vano.","info");return;}
      controls[part]=!controls[part];
      if(part!=="windowOpen")game.audio.mix?.sample(controls[part]?part==="hood"?"bonnet":part==="doors"?"door":"trunk":"slam");
    }
    if(e.code==="KeyI"){
      const p=G.player;
      if(p.speed>3||!window.TaxiStations?.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<65)){
        game.toast("Per il lavaggio fermati al distributore.","info");return;
      }
      controls.wash=4;
      for(let i=0;i<5;i++)game.audio._noise(1,.18,"bandpass",2500,1,.75*i);
      game.toast("Lavaggio in corso · 4 secondi","info");
    }
    if(e.code==="KeyO"){
      e.preventDefault();e.stopImmediatePropagation();
      game.pauseGame();photo=true;app.classList.add("gtt-photo");
      az=pYaw()+.66;alt=.31;distance=31;filter=0;aperture=1;
    }
    const key={KeyJ:-1,KeyK:2,KeyL:1}[e.code];
    if(key)signal=signal===key?0:key;
  },true);
  function pYaw(){return G.player.angle;}
  addEventListener("pointermove",e=>{
    if(!photo||!(e.buttons&1))return;
    az-=e.movementX*.006;alt=T.MathUtils.clamp(alt+e.movementY*.005,-.04,1.34);
  });
  addEventListener("wheel",e=>{
    if(photo){e.preventDefault();distance=T.MathUtils.clamp(distance+e.deltaY*.04,15,106);}
  },{passive:false});
  function rearView(p,y,cockpit,side=0){
    const yaw=p.angle-side*.41;
    mirror.position.set(p.x-side*3.6*Math.sin(p.angle),y+5.25,p.y+side*3.6*Math.cos(p.angle));
    mirror.aspect=side?1.64:4;mirror.updateProjectionMatrix();
    mirror.lookAt(mirror.position.x-42*Math.cos(yaw),y+3,mirror.position.z-42*Math.sin(yaw));
    const prev=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate,visible=taxi.userData.body.visible;
    try{
      taxi.userData.body.visible=false;
      renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rt);
      renderer.render(scene,mirror);
      if(cockpit){
        renderer.readRenderTargetPixels(rt,0,0,384,96,pixels);
        for(let i=0;i<pixels.length;i+=4){
          for(let k=i;k<i+3;k++)pixels[k]=Math.sqrt(255*pixels[k]);
          pixels[i+3]=255;
        }
        (side?sides[side<0?0:1].getContext("2d"):rctx).putImageData(image,0,0);
      }
    }finally{
      renderer.setRenderTarget(prev);renderer.shadowMap.autoUpdate=shadows;taxi.userData.body.visible=visible;
    }
  }
  function dashboard(p,blink){
    if(hud.width!==innerWidth||hud.height!==innerHeight){hud.width=innerWidth;hud.height=innerHeight;}
    const w=hud.width,h=hud.height,k=Math.min(w/1280,h/720);
    ctx.clearRect(0,0,w,h);
    function glass(x,y,width,height,start,len,source=rear){
      ctx.save();ctx.translate(x+width,y+height);ctx.scale(-1,-1);
      ctx.beginPath();ctx.roundRect(-6,-6,width+12,height+12,12);ctx.fillStyle="#101319";ctx.fill();
      ctx.beginPath();ctx.roundRect(0,0,width,height,9);ctx.clip();ctx.drawImage(source,start,0,len,96,0,0,width,height);ctx.restore();
    }
    glass(.49*w,h*.041,248*k,61*k,76,232);
    if(isExtreme()){
      glass(-7,h*.59,113*k,70*k,0,384,sides[0]);glass(w-106*k,h*.59,113*k,70*k,0,384,sides[1]);
    }else{
      glass(-7,h*.59,113*k,70*k,232,152);glass(w-106*k,h*.59,113*k,70*k,0,152);
    }
    const dash=ctx.createLinearGradient(0,.74*h,0,h);
    dash.addColorStop(0,"#49535d");dash.addColorStop(.21,"#21262d");dash.addColorStop(1,"#070b10");
    ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,h*.79);ctx.bezierCurveTo(.29*w,.73*h,.7*w,.78*h,w,.82*h);
    ctx.lineTo(w,h);ctx.fillStyle=dash;if(!isExtreme())ctx.fill();
    ctx.save();ctx.translate(.42*w,h-8*k);ctx.scale(k,k);
    ctx.fillStyle="#090d13";ctx.beginPath();ctx.roundRect(-155,-128,310,134,48);ctx.fill();
    ctx.textAlign="center";ctx.font="bold 38px monospace";ctx.fillStyle="#eaf7ff";
    ctx.fillText(Math.round(p.speed*.42),0,-67);
    ctx.font="bold 13px monospace";ctx.fillStyle="#8ac4d6";ctx.fillText("km/h",0,-46);
    for(const s of [-1,1]){
      ctx.lineWidth=5;ctx.beginPath();ctx.arc(s*96,-72,35,2.4,6.99);ctx.strokeStyle="#33414f";ctx.stroke();
      ctx.beginPath();ctx.arc(s*96,-72,35,2.4,2.4+Math.min(4.59,p.speed*.014+(s>0 ? .48 : 0)));
      ctx.strokeStyle=s>0?"#fab74d":"#73cbf5";ctx.stroke();
      if(blink===2||blink===s){ctx.fillStyle="#56fca5";ctx.fillText(s>0?"▶":"◀",s*96,-68);}
    }
    const audio=game.audio,mix=audio.mix;
    const shift=mix?Math.max(0,1-Math.abs((audio.ctx.currentTime-(mix.gearTime??-2))-.2)*5):0;
    ctx.fillText(p.vf< -2?"R":`D${1+(mix?.gear||0)}`,0,-24);
    ctx.fillStyle="#101e25";ctx.fillRect(201,-140,232,34);
    ctx.fillStyle="#ffcf72";ctx.fillText("R · "+(audio.stationName|| (audio._hasFile?"Radio 1":"Radio Taxi")),317,-118);
    ctx.fillStyle="#596573";ctx.fillRect(221,-31+shift*12,15,45);
    ctx.fillStyle="#171b22";ctx.beginPath();ctx.arc(229,-32+shift*12,21,0,Math.PI*2);ctx.fill();
    if(isExtreme()){ctx.restore();return;}
    ctx.translate(0,10);ctx.rotate(p.steer*1.35);
    for(const [color,width] of [["#111419",27],["#384047",16],["#21272d",12]]){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(0,0,161,0,Math.PI*2);ctx.stroke();
      ctx.beginPath();ctx.moveTo(-159,-18);ctx.lineTo(0,0);ctx.lineTo(159,-18);ctx.stroke();
    }
    ctx.fillStyle="#303940";ctx.beginPath();ctx.arc(0,0,45,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#eee";ctx.fillText("GTT",0,-15);ctx.restore();
    ctx.save();ctx.translate(.42*w,h+2*k);ctx.scale(k,k);
    for(const s of [-1,1]){
      const a=s*1.09+p.steer*1.35,q=s>0?shift:0;
      const x=161*Math.sin(a)*(1-q)+229*q,y=-161*Math.cos(a)*(1-q)-30*q;
      ctx.lineCap="round";ctx.lineWidth=44;ctx.strokeStyle="#344555";
      ctx.beginPath();ctx.moveTo(s*216,68);ctx.lineTo(x,y+21);ctx.stroke();
      ctx.save();ctx.translate(x,y);ctx.rotate(a);
      ctx.fillStyle="#ba7955";ctx.beginPath();ctx.roundRect(-26,-18,52,54,15);ctx.fill();
      for(let j=0;j<4;j++){ctx.fillStyle="#e0a37a";ctx.beginPath();ctx.roundRect(-25+j*13,-23,12,27,6);ctx.fill();}
      ctx.restore();
    }
    ctx.restore();
  }
  function frame(dt,mode,y,enabled){
    const p=G.player;
    if(run!==G.run){run=G.run;Object.assign(controls,{windowOpen:false,hood:false,trunk:false,wash:0,doors:false});}
    if(G.state==="playing"){
      if(p.speed>5) {controls.hood=controls.trunk=false;controls.wash=0;}
      if(p.speed>3||!isExtreme()||!enabled)controls.doors=false;
      controls.wash=Math.max(0,controls.wash-dt);
    }
    if(photo&&(!enabled||G.state!=="paused"))exit();
    const cockpit=enabled&&mode===3&&!photo;
    app.classList.toggle("gtt-cab",cockpit);
    hud.style.display=cockpit?"block":"none";
    if(!enabled){signal=0;lastCab=false;return;}
    clock+=dt;
    const blink=clock%.74<.38?signal:0;
    if(clock>=next || (cockpit&&!lastCab)){
      if(cockpit&&isExtreme()){
        if(!lastCab)for(const side of [-1,1])rearView(p,y,true,side);
        rearView(p,y,true,[0,-1,1][sideIndex++%3]);next=clock+.036;
      }else{rearView(p,y,cockpit);next=clock+(cockpit ? .085 : .32);}
    }
    lastCab=cockpit;
    if(photo){
      const d=distance*Math.cos(alt);
      camera.position.set(p.x-d*Math.cos(az),y+3+distance*Math.sin(alt),p.y-d*Math.sin(az));
      camera.lookAt(p.x,y+3,p.y);camera.fov=43;camera.updateProjectionMatrix();
    }else if(cockpit){
      const c=Math.cos(p.angle),s=Math.sin(p.angle);
      camera.position.set(p.x+1.4*c+1.37*s,y+4.92,p.y+1.4*s-1.37*c);
      camera.lookAt(p.x+75*c,y+1.35,p.y+75*s);camera.fov=70;camera.updateProjectionMatrix();
      dashboard(p,blink);
    }
    if(!photo&&!reduced.matches&&mode!==2){
      const rough=p.fxDust ? .14 : .022;
      camera.position.y+=rough*Math.min(1,p.speed/75)*Math.sin(clock*49);
    }
    return {...controls,cockpit,signal:blink,reflection:rt.texture};
  }
  function capture(){
    if(!save)return;
    save=false;
    renderer.domElement.toBlob(blob=>{
      if(!blob)return;
      const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`Udine-${Date.now()}.png`;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);
    });
  }
  return {frame,capture,get photo(){return photo;},get focus(){return photo?distance:0;},
    get filter(){return photo?filter:0;},get aperture(){return photo?[0,1,1.8,2.7][aperture]:1;}};
}
