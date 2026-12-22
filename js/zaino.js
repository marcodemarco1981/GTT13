// Inventario della sola sessione libera. La ruota seleziona, non usa.
export function backpack({THREE,scene,G,T,bars,available,interact,deliver,weapon,mission,items:art}){
  // L'indice è il numero salvato in "equipped"; "at" è il posto sulla ruota (0 in alto, poi in senso orario).
  const items=[
    {name:"Mani libere",at:4,text:"Un pugno, o la parata con un tocco di Q",view:{yaw:-.7,pitch:.35}},
    {name:"Torcia",at:3,text:"Illumina la strada davanti a te",view:{yaw:-.45,pitch:.3,roll:.35}},
    {name:"Fotocamera",at:5,text:"Salva una foto senza interfaccia",view:{yaw:-.95,pitch:.28}},
    {name:"Kit medico",at:2,text:"Riporta la salute a 100",view:{yaw:-.4,pitch:.3}},
    {name:"Pellicola",at:6,text:"Da consegnare in Piazza Matteotti",view:{yaw:-.55,pitch:.2}},
    {name:"Lanciarazzi",at:0,ammo:"rockets",max:6,wide:true,text:"Colpo diretto, anche da lontano",stats:[["Danno",5],["Raggio",5],["Gittata",5]],view:{yaw:-.32,pitch:.2,roll:.12}},
    {name:"Bomba a mano",at:7,ammo:"grenades",max:6,text:"Rimbalza e scoppia dopo 2,6 secondi",stats:[["Danno",4],["Raggio",4],["Gittata",2]],view:{yaw:-.35,pitch:.15,roll:-.14}},
    {name:"Molotov",at:1,ammo:"molotov",max:6,text:"Si rompe e incendia tutto per 14 secondi",stats:[["Danno",3],["Raggio",3],["Gittata",2]],view:{yaw:-.5,pitch:.12,roll:-.2}}
  ];
  const N=items.length,byPlace=[];items.forEach((it,i)=>{byPlace[it.at]=i;});
  const app=document.getElementById("app"),touch=window.TAXI_TOUCH;
  const dock=document.createElement("div"),wheel=document.createElement("div");
  dock.id="pack-dock";wheel.id="pack-wheel";dock.hidden=wheel.hidden=true;
  dock.innerHTML=`<button type="button" aria-label="Zaino">${touch?"ZAINO":"Q · Zaino"}</button><button type="button" aria-label="Usa oggetto"></button>`;
  const [opener,useButton]=dock.children;
  // Spicchio di corona circolare con fessure parallele fra uno e l'altro.
  const wedge=(r0,r1,gap)=>{
    const h=Math.PI/N,a=r=>h-gap/r,p=(r,t)=>`${(r*Math.sin(t)).toFixed(2)} ${(-r*Math.cos(t)).toFixed(2)}`;
    return `M${p(r1,-a(r1))}A${r1} ${r1} 0 0 1 ${p(r1,a(r1))}L${p(r0,a(r0))}A${r0} ${r0} 0 0 0 ${p(r0,-a(r0))}Z`;
  };
  wheel.innerHTML=`<div class="pack-ring" role="group" aria-label="Inventario">
    ${items.map((it,i)=>{const t=it.at*2*Math.PI/N;return `<div class="pack-slot${it.stats?" weapon":""}${it.wide?" wide":""}" style="left:${(50+37*Math.sin(t)).toFixed(2)}%;top:${(50-37*Math.cos(t)).toFixed(2)}%">
      <canvas width="360" height="240" aria-hidden="true"></canvas><small></small><kbd>${touch?"":it.at+1}</kbd></div>`;}).join("")}
    <svg class="pack-wedges" viewBox="-200 -200 400 400" aria-hidden="true">
      ${items.map(it=>`<g transform="rotate(${it.at*360/N})"><path class="pack-wedge${it.stats?" weapon":""}" d="${wedge(97,192,1.6)}"/><path class="pack-edge${it.stats?" weapon":""}" d="${wedge(194.5,198.5,1.6)}"/></g>`).join("")}
      <path class="pack-needle" d="M0-93l7 11h-14z"/></svg>
    <div class="pack-center" aria-live="polite"><b></b><em></em><div class="pack-stats"></div><span></span></div></div>`;
  app.append(dock,wheel);
  const ring=wheel.firstChild,slots=[...ring.querySelectorAll(".pack-slot")],center=ring.querySelector(".pack-center");
  const wedges=[...ring.querySelectorAll(".pack-wedge")],edges=[...ring.querySelectorAll(".pack-edge")],needle=ring.querySelector(".pack-needle");
  const [title,amount,stats,note]=center.children;
  const torch=new THREE.SpotLight(0xffedc4,0,96,.4,.58,1.5);
  const hand=new THREE.Group();hand.name="Oggetto in mano";scene.add(hand);
  const models=[art.fist,art.torch,art.camera,art.kit,art.film,null,art.grenade,art.molotov];
  const pieces=models.map((make,i)=>{if(!make||!i)return null;const g=make();g.visible=false;g.scale.setScalar(i===6?.62:i===7?.78:.95);hand.add(g);return g;});
  // Icone: il modello vero, una per fotogramma per non bloccare il gioco.
  let nextIcon=0,wait=30;
  function drawIcons(){
    if(nextIcon>=N||--wait>0)return;
    const renderer=window.taxi3d?.renderer;if(!renderer)return;
    wait=3;const i=nextIcon++,it=items[i];
    let object;
    if(i===5){object=weapon.model.clone();object.visible=true;object.position.set(0,0,0);object.rotation.set(0,0,0);object.scale.setScalar(1);object.traverse(o=>{o.visible=true;});}
    else object=models[i]();
    try{slots[i].classList.toggle("drawn",art.icon(renderer,object,slots[i].firstElementChild,it.view,scene.environment));}
    catch(error){console.warn("Icona "+it.name,error);}
  }
  let wrist,elbow;const grip=new THREE.Vector3();
  function held(){
    const fig=bars.playerFig;
    hand.visible=false;fig.userData.holding=false;
    weapon.held();if(session?.equipped===5||session?.equipped>5&&weapon.empty)return;
    if(!valid()||!session.equipped||!fig.visible||fig.userData.punch>0||fig.userData.guard)return;
    wrist??=fig.getObjectByName("WristR")||fig.getObjectByName("LowerArmR");
    if(!wrist)return;
    fig.userData.holding=hand.visible=true;
    wrist.getWorldPosition(hand.position);
    const a=bars.foot.angle,i=session.equipped;
    // Nel palmo: un po' oltre il polso, lungo l'avambraccio.
    elbow??=fig.getObjectByName("LowerArmR");
    if(elbow&&i>5){elbow.getWorldPosition(grip);grip.subVectors(hand.position,grip).normalize();hand.position.addScaledVector(grip,.42);}
    else{hand.position.x+=Math.cos(a)*.22;hand.position.z+=Math.sin(a)*.22;}
    hand.rotation.y=-a;
    pieces.forEach((g,k)=>{if(g)g.visible=k===i;});
    if(i===7)art.flicker(pieces[7],performance.now()*.001);
  }
  torch.name="Torcia a piedi";
  let session,hold=0,pointer=null,hover=-1,photo=false,startX,startY;
  const valid=()=>available()&&G.onFoot&&!G.modal&&!bars.errands.dialogOpen()&&G.run?.free===session&&!!session&&!session.down;
  const counts=()=>[1,1,1,session.kits,+!!session.parcel,+(session.stage>=2),session.grenades||0,session.molotov||0];
  const missing=["","","","Esaurito","Ritirala da Nico","Compralo da Nico, 20 €","Ricarica da Nico, 20 €","Ricarica da Nico, 20 €"];
  const quantity=i=>items[i].ammo?`${session[items[i].ammo]||0} / ${items[i].max}`:i===1?(session.light?"Accesa":"Spenta"):i===3?`× ${session.kits}`:i===4?(session.parcel?"× 1":"—"):"∞";
  let spin=0;
  function highlight(i){
    const changed=i!==hover;hover=i;
    slots.forEach((s,j)=>{s.classList.toggle("selected",j===i);wedges[j].classList.toggle("selected",j===i);edges[j].classList.toggle("selected",j===i);});
    const shown=i<0?session.equipped:i,it=items[shown],n=counts()[shown];
    title.textContent=it.name;amount.textContent=n||i<0?quantity(shown):missing[shown];
    amount.classList.toggle("bad",!n);
    stats.innerHTML=it.stats?it.stats.map(([label,v])=>`<i>${label}</i><u>${[1,2,3,4,5].map(k=>`<s${k<=v?' class="on"':""}></s>`).join("")}</u>`).join(""):"";
    note.textContent=i<0?"In uso · rilascia per tenerlo":it.text;
    // L'ago gira per la via più breve verso lo spicchio.
    const want=it.at*360/N;spin+=((want-spin)%360+540)%360-180;needle.style.transform=`rotate(${spin}deg)`;
    if(changed&&i>=0&&G.packOpen)T.audio.mix?.tone?.(n?1150:420,n?980:380,.045,.035,0,0,T.audio.mix.buses.fx);
  }
  function open(){
    if(!valid())return;
    while(nextIcon<N&&window.taxi3d?.renderer){wait=0;drawIcons();}
    G.packOpen=true;wheel.hidden=false;app.classList.add("pack-open");
    const n=counts();
    slots.forEach((s,i)=>{
      s.classList.toggle("empty",!n[i]);wedges[i].classList.toggle("empty",!n[i]);
      s.classList.toggle("equipped",session.equipped===i);edges[i].classList.toggle("equipped",session.equipped===i);
      s.querySelector("small").textContent=quantity(i);
    });
    hover=-2;highlight(-1);
  }
  function close(commit=false){
    clearTimeout(hold);hold=0;pointer=null;
    if(commit&&G.packOpen&&valid()&&hover>=0&&counts()[hover]){
      session.equipped=hover;
      if(hover!==1)session.light=false;
      if(hover>=5)T.toast(hover===5?touch?"MIRA, trascina per puntare, FUOCO":"Tasto destro o B: mira · clic o F: fuoco"
        :touch?"MIRA, trascina per puntare, LANCIA":"Tasto destro o B: mira · clic o F: lancia","info",4500);
    }
    G.packOpen=false;wheel.hidden=true;app.classList.remove("pack-open");
  }
  function point(e){
    const r=ring.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const place=Math.floor((Math.atan2(x,-y)/(2*Math.PI)*N+N+.5)%N);
    const i=Math.hypot(x,y)<r.width*.2?-1:byPlace[place];
    if(i!==hover)highlight(i);
  }
  // Rotellina o frecce: si scorre fra gli oggetti disponibili.
  function cycle(step){
    const n=counts();let at=items[hover>=0?hover:session.equipped].at;
    for(let k=0;k<N;k++){at=(at+step+N)%N;if(n[byPlace[at]])return highlight(byPlace[at]);}
  }
  wheel.addEventListener("wheel",e=>{e.preventDefault();if(G.packOpen&&Math.abs(e.deltaY)>2&&performance.now()-turned>90){turned=performance.now();cycle(Math.sign(e.deltaY));}},{passive:false});
  let turned=0;
  function use(e){
    if(!valid()||G.packOpen)return;
    switch(session.equipped){
      case 0:bars.footPunch();break;
      case 1:session.light=!session.light;break;
      case 2:photo=true;break;
      case 3:
        if(!session.wounds&&session.health===100)return T.toast("Sei già in forma · kit conservato","info");
        session.health=100;session.wounds=0;session.kits--;session.equipped=0;
        T.toast("Ferite curate · passo normale","good");break;
      case 4:deliver();break;
      case 5:if(!weapon.aiming&&mission()){interact();break;}
      case 6:case 7:if(e)weapon.toggle();else weapon.shoot();break;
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
      if(/^Digit[1-8]$/.test(e.code))highlight(byPlace[Number(e.code.slice(-1))-1]);
      if(e.code==="ArrowRight"||e.code==="ArrowLeft")cycle(e.code==="ArrowRight"?1:-1);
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
    if(session)drawIcons();
    const visible=valid();
    if(!visible){if(hold||G.packOpen)close();photo=false;}
    dock.hidden=!visible;
    if(visible){
      if(!counts()[session.equipped]){
        if(session.equipped>5)T.toast((session.equipped===6?"Bombe":"Molotov")+" finite · ricarica da Nico, 20 €","bad");
        session.equipped=0;
      }
      const i=session.equipped;
      const it=items[i],label=(touch?(it.ammo?"":"USA · "):"Z · ")+(it.ammo?`${touch?"MIRA":it.name} ×${session[it.ammo]||0}${weapon.aiming?" ✓":""}`:it.name+(i===1&&session.light?" ✓":""));
      if(label!==useButton.textContent)useButton.textContent=label;
      const heading=(touch?"ZAINO":"Q · Zaino")+(session.wounds?" · Ferito":"");
      if(opener.textContent!==heading)opener.textContent=heading;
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
  return {frame,capture,held};
}
