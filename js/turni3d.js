// Missioni dentro i turni: fra una corsa e l'altra arriva una telefonata. Se si accetta, il turno (tempo, incasso, chiamate)
// resta in pausa in "parent" e al suo posto gira una corsa di guida libera con una sola missione (run.mission).
// Finita la missione si torna al taxi e il turno riprende. Le missioni pagano in crediti officina, non nell'incasso.
import {loadFree,storeDone} from "./missioni3d.js?v=3";
const PLAN={mattina:["pellicola"],punta:["film","auto"],movida:["auto","fuga"]};
const CALLS={
  pellicola:["Nico","Sono Nico, regista. Ho una pellicola da portare in Piazza Matteotti, subito. Vieni in Piazza Libertà?"],
  film:["Nico","Sono Nico. Stanotte giro l’esplosione di Da Saviano e mi serve uno che sappia usare un lanciarazzi. Ci stai?"],
  auto:["Nongio","Sono Nongio. Mi serve un’auto, e non chiedermi di chi. Me la porti?"],
  baracca:["Nongio","Sono Nongio. Al laghetto c’è una baracca da far sparire. Porta il taxi, alle molotov penso io."],
  fuga:["Nongio","I vigili mi cercano. Devo prendere un treno: portami in stazione e seminali."],
};
export const FINE=[0,5,10,15,20,25];
export function createShiftJobs({G,game,bars,offer}){
  const mobile=!!window.TAXI_TOUCH,box=document.createElement("div");
  box.className="npc-dialog panel hidden";box.id="job-offer";box.setAttribute("role","dialog");box.setAttribute("aria-label","Chiamata per una missione");
  box.innerHTML='<b></b><p></p><small></small><button type="button" class="btn btn-small btn-primary"></button><button type="button" class="btn btn-small"></button>';
  document.getElementById("app").append(box);
  const [who,text,info,yes,no]=box.children;
  yes.textContent=mobile?"Accetta":"1 · Accetta";no.textContent=mobile?"Non ora":"2 · Non ora";
  let ring=null,known=null;
  const done=()=>known??={...(loadFree()?.done||{})};
  const pay=id=>{const p=offer[id].pay;return done()[id]?Math.round(p/2):p;};
  // Prima le missioni mai fatte del turno, poi si alternano.
  function choose(run){
    const list=PLAN[run.shift.id]||[];if(!list.length)return null;
    return list.find(id=>!done()[id])||list[(run.missionTurn||0)%list.length];
  }
  function close(){ring=null;box.classList.add("hidden");}
  function decline(run){run.missionAt=run.fares+2;run.nextCallAt=run.elapsed+.6;close();}
  function accept(){
    const {run,id}=ring;close();
    game.audio.click?.();
    G.call=null;G.rivals.length=0;G.route=null;G.guidePoint=null;G.previewPickup=null;G.police=null;
    G.run={shift:run.shift,idx:run.idx,timeLeft:run.timeLeft,elapsed:0,income:run.income,fines:run.fines,fares:run.fares,lost:run.lost,collisions:0,ztlFines:0,wrongStops:0,
      cond:run.cond,nextCallAt:Infinity,nextPickup:null,stopT:0,collideCd:0,wrongCd:0,targetHit:true,finished:false,practice:true,visit:true,mission:id,parent:run,pay:pay(id)};
    game.toast("Turno in pausa · il tempo è fermo fino alla fine della missione","info",4200);
  }
  addEventListener("keydown",e=>{
    if(!ring||G.state!=="playing"||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==="Digit1"||e.code==="Numpad1")accept();else if(e.code==="Digit2"||e.code==="Numpad2")decline(ring.run);
  });
  yes.onclick=()=>{if(ring&&G.state==="playing")accept();};no.onclick=()=>{if(ring&&G.state==="playing")decline(ring.run);};
  function frame(dt){
    const run=G.run;
    if(ring&&(run!==ring.run||run.finished||G.call||G.onFoot))close();
    if(!run||run.practice||run.finished||G.state!=="playing")return;
    if(ring){run.nextCallAt=run.elapsed+1;if((ring.t-=dt)<=0)decline(run);return;}
    if(G.call||G.onFoot||G.sideTarget||G.police||G.modal||run.errand||run.fares<(run.missionAt??2)||run.timeLeft<12)return;
    const id=choose(run);if(!id)return;
    ring={run,id,t:16};const [name,line]=CALLS[id];
    who.textContent="📞 "+name+" · "+offer[id].title;text.textContent="«"+line+"»";
    info.textContent="Il turno va in pausa · "+(id==="auto"?"fino a ":"")+pay(id)+" crediti officina";
    box.classList.remove("hidden");
    game.audio.mix?.effect("radio",.21,G.player,"world");game.audio.say?.(name+": "+line,true);
  }
  // Fine della missione: riprende il turno di prima.
  function resume(state,ok,why=""){
    const m=G.run,run=m.parent;if(!run)return;
    const cash=ok?(done()[m.mission]?Math.round(state.cash/2):state.cash):0;
    if(ok){known={...done(),[m.mission]:(done()[m.mission]||0)+1};storeDone(known);game.save.credits+=cash;run.missionTurn=(run.missionTurn||0)+1;game.writeSave();}
    if(m.cond!=null)run.cond=m.cond;
    run.missionAt=run.fares+(ok?3:2);run.nextCallAt=run.elapsed+2.5;
    G.run=run;G.call=null;G.route=null;G.police=null;G.pins=null;G.rivals.length=0;
    if(state.known)game.changeRep(-4);
    if(ok)window.GttCompiuta();game.toast((ok?"Missione compiuta · +"+cash+" crediti officina":"Missione fallita"+(why?" · "+why:""))+(state.known?" · hanno riconosciuto il taxi, reputazione −4":"")+" · il turno riprende",ok?"good":"bad",6500);
    if(ok)game.audio.cash?.();
  }
  // La guida libera può aver segnato altre missioni: si rilegge il salvataggio.
  return {frame,resume,pay,forget(){known=null;}};
}
