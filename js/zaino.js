// Inventario della sola sessione libera. La ruota seleziona, non usa.
export function backpack({THREE,scene,G,T,bars,available,interact,deliver}){
  const items=[
    ["Mani libere","M6 12V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v9a7 7 0 0 1-13 4l-3-6q1-3 4 0z"],
    ["Torcia","M7 3h10v5l-2 4v9H9v-9L7 8zM7 7h10M9 12h6M12 15v2"],
    ["Fotocamera","M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0"],
    ["Kit medico","M3 7h18v14H3zM8 7V3h8v4M9 14h6m-3-3v6"],
    ["Pellicola","M2 4h20v16H2zM6 4v16M18 4v16M2 9h4m12 0h4M2 15h4m12 0h4"],
    ["Lanciarazzi","M3 12l14-8 4 7-14 8zM6 10l4 7m4-11 4 7m-6 3 3 5 3-2-3-5"]
  ];
  const app=document.getElementById("app"),touch=window.TAXI_TOUCH;
  const dock=document.createElement("div"),wheel=document.createElement("div");
  dock.id="pack-dock";wheel.id="pack-wheel";dock.hidden=wheel.hidden=true;
  dock.innerHTML=`<button type="button" aria-label="Zaino">${touch?"ZAINO":"Q · Zaino"}</button><button type="button" aria-label="Usa oggetto"></button>`;
  const [opener,useButton]=dock.children;
  wheel.innerHTML=`<div class="pack-ring" role="group" aria-label="Inventario">
    ${items.map(([name,path],i)=>`<div class="pack-slot" style="--angle:${i*60}deg">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${name}<small></small></div>`).join("")}
    <div class="pack-center" aria-live="polite"></div></div>`;
  app.append(dock,wheel);
  const ring=wheel.firstChild,center=ring.lastElementChild,slots=[...ring.querySelectorAll(".pack-slot")];
  const torch=new THREE.SpotLight(0xffedc4,0,96,.4,.58,1.5);
  torch.name="Torcia a piedi";
  let session,hold=0,pointer=null,hover=-1,photo=false,startX,startY;
  const valid=()=>available()&&G.onFoot&&!G.modal&&!bars.errands.dialogOpen()&&G.run?.free===session&&!!session;
  const counts=()=>[1,1,1,session.kits,+!!session.parcel,+(session.stage===2)];
  function highlight(i){
    hover=i;
    slots.forEach((s,j)=>s.classList.toggle("selected",j===i));
    center.textContent=i<0?"Annulla":counts()[i]?items[i][0]:["","","","Esaurito","Ritira da Nico","Serve la missione"][i];
  }
  function open(){
    if(!valid())return;
    G.packOpen=true;wheel.hidden=false;app.classList.add("pack-open");
    const n=counts();
    slots.forEach((s,i)=>{
      s.classList.toggle("empty",!n[i]);s.classList.toggle("equipped",session.equipped===i);
      s.querySelector("small").textContent=i===0?"Sempre":`× ${n[i]}`;
    });
    highlight(-1);
  }
  function close(commit=false){
    clearTimeout(hold);hold=0;pointer=null;
    if(commit&&G.packOpen&&valid()&&hover>=0&&counts()[hover]){
      session.equipped=hover;
      if(hover!==1)session.light=false;
    }
    G.packOpen=false;wheel.hidden=true;app.classList.remove("pack-open");
  }
  function point(e){
    const r=ring.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const i=Math.hypot(x,y)<r.width*.154?-1:Math.floor((Math.atan2(x,-y)*3/Math.PI+6.5)%6);
    if(i!==hover)highlight(i);
  }
  function use(){
    if(!valid()||G.packOpen)return;
    switch(session.equipped){
      case 0:bars.footPunch();break;
      case 1:session.light=!session.light;break;
      case 2:photo=true;break;
      case 3:
        if(!session.wounds)return T.toast("Sei già in forma · kit conservato","info");
        session.wounds=0;session.kits--;session.equipped=0;
        T.toast("Ferite curate · passo normale","good");break;
      case 4:deliver();break;
      case 5:interact();break;
    }
  }
  useButton.onclick=use;
  opener.onpointerdown=e=>{
    if(!valid()||pointer!==null)return;
    e.preventDefault();pointer=e.pointerId;startX=e.clientX;startY=e.clientY;
    opener.setPointerCapture(pointer);open();
  };
  opener.onpointermove=e=>{
    if(e.pointerId===pointer&&Math.hypot(e.clientX-startX,e.clientY-startY)>6)point(e);
  };
  opener.onpointerup=e=>{if(e.pointerId===pointer)close(true)};
  opener.onlostpointercapture=opener.onpointercancel=e=>{if(e.pointerId===pointer)close()};
  addEventListener("pointermove",e=>{if(G.packOpen&&pointer===null)point(e)});
  addEventListener("keydown",e=>{
    if(!valid()||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA/.test(e.target.tagName))return;
    if(G.packOpen){
      e.preventDefault();e.stopImmediatePropagation();
      if(e.code==="Escape")close();
      if(/^Digit[1-6]$/.test(e.code))highlight(Number(e.code.slice(-1))-1);
      return;
    }
    if(e.code==="KeyQ"&&e.isTrusted){
      e.preventDefault();e.stopImmediatePropagation();
      if(!hold&&!e.repeat)hold=setTimeout(open,190);
    }
    if(e.code==="KeyZ"&&!e.repeat)use();
  },true);
  addEventListener("keyup",e=>{
    if(e.code!=="KeyQ"||!hold)return;
    if(!G.packOpen&&valid())bars.guard();
    close(true);
  },true);
  addEventListener("blur",()=>close());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)close()});
  function frame(){
    if(session!==G.run?.free){close();session=G.run?.free;photo=false;}
    const visible=valid();
    if(!visible){if(hold||G.packOpen)close();photo=false;}
    dock.hidden=!visible;
    if(visible){
      if(!counts()[session.equipped])session.equipped=0;
      const i=session.equipped;
      const label=(touch?"USA":"Z")+" · "+items[i][0]+(i===1&&session.light?" ✓":"");
      if(label!==useButton.textContent)useButton.textContent=label;
      const title=(touch?"ZAINO":"Q · Zaino")+(session.wounds?" · Ferito":"");
      if(opener.textContent!==title)opener.textContent=title;
    }
    if(!visible||!session.light){if(torch.parent)scene.remove(torch,torch.target);return;}
    if(!torch.parent)scene.add(torch,torch.target);
    const {x,y,angle}=bars.foot,h=window.Terrain.heightAt(x,y);
    const dx=Math.cos(angle),dy=Math.sin(angle);
    torch.intensity=850;torch.position.set(x+dx*3,h+4.8,y+dy*3);
    torch.target.position.set(x+dx*30,h+1,y+dy*30);
  }
  function capture(canvas){
    if(!photo)return;
    photo=false;
    canvas.toBlob(blob=>{
      if(!blob)return;
      const link=document.createElement("a");
      link.href=URL.createObjectURL(blob);link.download=`Udine-piedi-${Date.now()}.png`;link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),10000);
    });
  }
  return {frame,capture};
}
