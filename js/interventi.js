import {PATROLS,SERVICE} from "./cars3d.js?v=36";
import {pursuit} from "./inseguimento3d.js?v=20";
import {carri} from "./carri3d.js?v=1";
// Stato della sola guida libera. Le coordinate della simulazione sono x,y.
export function interventi({THREE:T,scene,G,T:game,bars,vehicle,spawnPedFigure,site,confiscate,save}){
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const root=new T.Group();scene.add(root);
  const box=new T.BoxGeometry(),paint=new Map();
  function part(parent,color,x,y,z,w,h,d,lit=false){
    const key=color+":"+lit;
    if(!paint.has(key))paint.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color}));
    const o=new T.Mesh(box,paint.get(key));
    o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
  }
  const solids=G.services=new Map(); // mezzi di servizio in strada: solidi per chi è a piedi
  function unit(kind){
    const beam=PATROLS[kind],car=vehicle(kind==="fire"?"#c93219":beam?"#eef3f5":"#f5f8ee",false,kind);
    root.add(car);car.name="Intervento · "+kind;
    car.userData.flash=.48; // si accende la barra del modello (js/cars3d.js)
    return (p,time)=>{
      car.visible=!!p;if(!p){solids.delete(car);return;}
      p=window.GttMobility.avoid(G,p);solids.set(car,{x:p.x,y:p.y,angle:p.angle,lift:p.lift||0,type:beam?"police":kind});
      car.position.set(p.x,.5+(p.lift||0),p.y);car.rotation.y=-p.angle;
    };
  }
  const hunt=pursuit({T,root,G,game,unit,part,confiscate,save});
  // Chi vede un reato: uno chiama i vigili (qualche secondo per fermarlo), altri filmano, gli altri scappano.
  // Senza testimoni non arriva nessuno. Esplosioni, incendi e missioni passano da "blast" e avvisano sempre.
  let call=null;
  function arrive(points,where,blast){
    const q=G.police?.free?G.police:hunt.start(where,blast);
    G.police=q;q.stars=Math.min(5,q.stars+points);q.still=0;q.unseen=0;return q;
  }
  function report(points,where,theft=false,blast=null){
    const s=G.run?.free;if(!s)return;
    let witness,films=0;
    for(const a of G.peds){
      const d=distance(a,where);
      if(a.down>0||d>95)continue;
      if(!witness&&!a.crossing&&!call){
        witness=a;a.paid=false;a.pause=5.4;a.calling=5;a.sp=10;a.talkTo={x:where.x,y:where.y};
      }else if(films<2&&d>16&&!a.crossing&&Math.random()<.4){
        films++;a.pause=6.5;a.film=6;a.sp=10;a.chat=null;a.talkTo={x:where.x,y:where.y};
      }else{
        a.pause=0;a.sp=26;a.fright=3;
        if((a.x-where.x)*Math.cos(a.angle)+(a.y-where.y)*Math.sin(a.angle)<0)a.dir*=-1;
      }
    }
    if(blast){
      const q=arrive(points,where,blast);if(films)q.filmed=true;
      if(q.age<(q.quiet||0))return;
      q.quiet=q.age+7;
      game.audio.mix?.effect("radio",.21,where,"world");
      game.audio.mix?.talk(blast.wanted?"Centrale alle pattuglie, ricercato in fuga su un taxi.":blast.fire?"Centrale alle pattuglie, segnalato un incendio doloso.":"Centrale alle pattuglie, segnalata un'esplosione.",false,"central");
      game.toast(blast.wanted?"Vi hanno riconosciuti · seminali!":(blast.fire?"Incendio segnalato":"Esplosione segnalata")+" · arrivano le pattuglie","bad");
      return;
    }
    if(G.police?.free){arrive(points,where,null);game.toast("Un altro reato: +"+points+" ★","bad");return;}
    if(call){call.points=Math.min(5,call.points+points);return;}
    // Pubblico e folla dei locali: qualcuno chiama sempre, ma non si sa chi.
    const mass=!witness&&!theft&&(G.fright&&G.fright.run===G.run&&G.animT-G.fright.at<1.5||bars.crowd?.groups.some(c=>c.root.visible&&c.all.some(e=>!e.absent&&e.state!=="gone"&&Math.hypot(e.P.position.x-where.x,e.P.position.z-where.y)<60)));
    if(!witness&&!theft&&!mass){game.toast("Nessuno ti ha visto","info");return;}
    const at={x:where.x,y:where.y,angle:where.angle||0};
    call={w:witness,t:witness?5:6,points,at,films,run:G.run};G.witness=witness||null;
    game.toast(witness?"Un testimone chiama i vigili"+(films?" e c’è chi filma":"")+" · fermalo o allontanati":mass?"Qualcuno nella folla chiama i vigili · allontanati":"La vittima del furto chiama i vigili · allontanati","bad");
  }
  function calling(dt){
    const c=call;if(!c)return;
    if(c.run!==G.run||!G.run?.free){call=G.witness=null;return;}
    if(c.w){
      if(c.w.down>0||c.w.paid||!G.peds.includes(c.w)){
        c.w.calling=0;call=G.witness=null;
        game.toast(c.w.paid?"Il testimone mette via il telefono":"La telefonata si interrompe","good");return;
      }
      c.w.calling=Math.max(c.w.calling||0,.4);c.w.pause=Math.max(c.w.pause,.6);
    }
    if((c.t-=dt)>0)return;
    call=G.witness=null;
    const q=arrive(c.points,c.at,null);q.filmed=c.films>0;
    game.audio.mix?.effect("radio",.21,c.at,"world");
    game.audio.mix?.talk("Centrale alle pattuglie, "+(c.w?"richiesta di intervento.":"segnalato un furto."),false,"central");
    game.toast("Le pattuglie stanno arrivando · fermati o seminali"+(q.filmed?" · ti hanno filmato: ci vorrà di più":""),"bad");
  }
  // Percorso locale sul perimetro di Largo del Teatro.
  const route=GameMap.roads[GameMap.nearestRoad(site.x+8,site.y-4).ri];
  function along(s){
    s=(s+route._total)%route._total;
    let i=1;while(route._cum[i]<s)i++;
    const a=route.pts[i-1],b=route.pts[i],angle=Math.atan2(b.y-a.y,b.x-a.x);
    const l=s-route._cum[i-1];
    return {x:a.x+Math.cos(angle)*l,y:a.y+Math.sin(angle)*l,angle};
  }
  let rescue;
  function dispatch(){
    const vehicles=["fire","ambulance","ps_giulietta"].map(unit);
    const dome=new T.SphereGeometry(.5,16,8,0,Math.PI*2,0,Math.PI*.56);
    const vest=new T.CylinderGeometry(.46,.51,1,16);
    const brim=new T.CylinderGeometry(.5,.5,1,16);
    const staff=["#de8122","#de8122","#daefff","#214893","#52624f","#b4867a","#65425b"].map((color,i)=>{
      const fig=spawnPedFigure(color);root.add(fig);
      if(i<4){
        const coat=i<2?0x203045:i===2?0xf66e26:0x214893;
        const helmet=i<2?0xf3b22e:i===2?0xffffff:0x202c44;
        part(fig,coat,0,8.1,0,2.87,3.8,3.43).geometry=vest;
        for(const y of [7,9.3])part(fig,0xeaf594,0,y,0,2.96,.29,3.49,true).geometry=brim;
        part(fig,helmet,0,12.05,0,3.13,2.45,3.04).geometry=dome;
        part(fig,helmet,.24,12,0,3.82,.19,3.22).geometry=brim;
        if(i<2)part(fig,0xf2bc45,-1.45,8.4,0,1.14,3.1,1.34).geometry=brim;
      }
      return fig;
    });
    const hose=new T.Group();root.add(hose);
    const sprays=[];
    for(const x of [11097,11103]){
      const trajectory=u=>new T.Vector3(x+(11084-x)*u,4+10*u+Math.sin(u*Math.PI)*4,5894-14*u);
      for(let i=0;i<18;i++){
        const a=trajectory(i/18),b=trajectory((i+1)/18),mid=a.clone().lerp(b,.5);
        const jet=part(hose,i%2?0x9bdcff:0xe9faff,mid.x,mid.y,mid.z,.37,.37,a.distanceTo(b)+.05,true);
        jet.lookAt(b);sprays.push(jet);
      }
    }
    const tape=new T.Group();root.add(tape);
    for(const i of [-1,1]){
      part(tape,0xe77824,11111,2,5887+i*14,1,4,1);
      part(tape,0xf5edce,11111,3,5887+i*14,1.1,.8,1.1);
    }
    for(let i=0;i<14;i++)part(tape,i%2?0xf13724:0xffffff,11111,3,5874+2*i,.16,.52,2);
    return (age,near)=>{
      const active=near&&age<52;
      vehicles.forEach((move,i)=>{
        const t=age-i*2-4;
        const pos=active&&t>=0?along(150-i*26-Math.max(0,7-t)*13+Math.max(0,age-43-i)*24):null;
        move(pos,t);
      });
      tape.visible=active&&age>15&&age<43;
      hose.visible=active&&age>=16&&age<38;
      if(hose.visible)sprays.forEach((m,i)=>m.scale.x=m.scale.y=.23+.08*Math.cos(age*26-i*2));
      staff.forEach((fig,i)=>{
        fig.visible=active&&age>11+i&&age<43;if(!fig.visible)return;
        const a=along(150-Math.min(i,2)*26),u=T.MathUtils.smoothstep(age-i,11,15)*(1-T.MathUtils.smoothstep(age,39,43));
        const x=[11097,11103,11114,11111,11116,11119,11117][i],y=[5894,5894,5916,5881,5889,5883,5876][i];
        fig.position.set(a.x+(x-a.x)*u,.35,a.y+(y-a.y)*u);
        fig.rotation.y=-Math.atan2(site.y-y,site.x-x);fig.userData.brace=i<2?.83:0;
      });
    };
  }
  // Il contatore di incidenti ha passato una soglia: le volanti arrivano anche senza testimoni.
  function allarme(p){
    const run=G.run;if(!run?.chiama)return;
    run.chiama=false;
    const q=G.police?.free?G.police:hunt.start(p,{x:p.x,y:p.y,angle:p.angle||0,grace:2});
    G.police=q;q.stars=Math.max(q.stars,run.allarme);q.still=0;q.unseen=0;
  }
  const tanks=carri({T,root,G,game,solids,down:s=>hunt.abbattuto(s)});
  function frame(dt,s,p){
    root.visible=!!s;
    if(!s){if(!G.police?.free){hunt.clear();tanks.clear();}return;}
    allarme(p);
    if(!s.shift)calling(dt);
    hunt.chase(dt,s,p);
    tanks.frame(dt,s,p);
    if(s.shift)return;
    if(s.stage<4){rescue?.(0,false);return;}
    const old=s.fireAge;s.fireAge+=dt;
    const near=distance(p,site)<460;
    if(near&&s.fireAge<52)rescue??=dispatch();
    rescue?.(s.fireAge,near);
    for(const [at,kind] of [[4,"fire"],[6,"ambulance"],[8,"police"]]){
      if(near&&old<at&&s.fireAge>=at)game.audio.mix?.siren(kind,site);
    }
    if(near&&old<16&&s.fireAge>=16)game.toast("Vigili del fuoco · strada chiusa","info");
    if(near&&old<38&&s.fireAge>=38)game.toast("Incendio spento · verifica dell’edificio","good");
  }
  return {frame,report,hidden:hunt.hidden};
}
