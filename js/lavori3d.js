// Lavori di Nongio dopo la baracca (guida libera): "Passaggio scottante" (seminare i vigili e portarlo in stazione)
// e "Un'auto per Nongio" (rubarne una e consegnarla in Via dei Prati). Nessun file: solo regole e testi.
import {PARK} from "./nongio3d.js?v=13";
export function createJobs({G,game,bars,nongio,report,done,start,giveCar,only=()=>null}){
  const M=window.GameMap,foot=bars.foot,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mobile=!!window.TAXI_TOUCH;
  const station=M.locs.find(l=>/^Stazione/.test(l.name))||M.locs[0],yard=(()=>{const n=M.nearestRoad(15446,15070);return {x:n.x,y:n.y};})();
  const say=t=>{game.toast("Nongio: «"+t+"»","info",5600);game.audio.say?.(t,true);};
  let owner=null,him=null,job=null;
  const fresh=()=>{owner=G.run.free;job=null;him={x:PARK.x,y:PARK.y,a:0,stuck:0,board:false};};
  const next=()=>only()?(only()==="fuga"?"fuga":["auto","baracca"].includes(only())?"auto":null):!done.auto?"auto":!done.fuga?"fuga":start()==="fuga"?"fuga":"auto";
  function interact(){
    if(!him||job||!next()||nongio.busy()||!G.onFoot||dist(foot,him)>24)return false;
    job={id:next(),stage:1};start(job.id);
    say(job.id==="fuga"?"I vigili mi cercano. Portami in stazione, ma prima seminali.":"Mi serve un’auto pulita. Rubane una e portamela in Via dei Prati: c’è una baracca da bruciare, e scappiamo con quella.");
    return true;
  }
  function fail(why){if(!job)return;job=null;Object.assign(him,{x:PARK.x,y:PARK.y,board:false});game.toast("Lavoro fallito · "+why,"bad",4200);}
  function win(id,cash,text){const free=G.run.free;free.cash+=cash;done[id]=(done[id]||0)+1;job=null;window.GttCompiuta();say(text+(only()?"":" Ecco "+cash+" €."));Object.assign(him,{x:PARK.x,y:PARK.y,board:false,away:12});}
  function frame(dt,seen){
    if(owner!==G.run.free)fresh();
    if(!next()||nongio.busy()){nongio.show(null);return;}
    const p=G.player,free=G.run.free,who=G.onFoot?foot:p,car=!G.onFoot&&free.ride!=="bike";
    him.away=Math.max(0,(him.away||0)-dt);
    if(!job){if(dist(who,him)<60)him.a=Math.atan2(who.y-him.y,who.x-him.x);}
    else if(job.id==="fuga"){
      if(!him.board){
        if(car&&dist(p,him)<36&&(p.speed||0)<10){
          him.board=true;
          if(job.stage===1){job.stage=2;job.t=1.5;say("Vai, vai! Eccoli!");}
        }else if(nongio.walk(him,who,G.onFoot?9:14,dt))him.a=Math.atan2(who.y-him.y,who.x-him.x);
        if(G.onFoot&&(him.stuck>2.5||dist(foot,him)>150)){him.stuck=0;him.x=foot.x-Math.cos(foot.angle)*16;him.y=foot.y-Math.sin(foot.angle)*16;}
      }else{
        him.x=p.x;him.y=p.y;
        if(G.onFoot){him.board=false;nongio.beside(him);}
      }
      if(job.stage===2&&(job.t-=dt)<=0){job.stage=3;report(3,{x:p.x,y:p.y,angle:p.angle},true,{x:p.x,y:p.y,angle:p.angle,wanted:true});}
      if(job.stage===3&&him.board&&dist(p,station)<70&&(p.speed||0)<6){
        if(G.police?.free){if((job.warn=(job.warn||0)-dt)<=0){job.warn=6;say("Non qui, ci sono addosso! Prima seminali.");}}
        else win("fuga",150,"Grande. Il treno parte fra poco.");
      }
    }else{
      const big=window.GttMobility.heavy(G);
      if(big&&!job.big){job.big=true;say("Quello non lo piazzo a nessuno. Mi serve un’auto.");}
      if(free.ride==="car"&&!big&&!job.told){job.told=true;say("Quella va bene. Portala in Via dei Prati.");}
      if(free.ride==="car"&&!big&&dist(p,yard)<55&&(p.speed||0)<6){
        if(G.police?.free&&seen){if((job.warn=(job.warn||0)-dt)<=0){job.warn=6;say("Hai i vigili dietro! Seminali e torna.");}}
        else{const pay=Math.max(40,Math.round(170*(1-(p.dmg||0))/5)*5);free.cash+=pay;job=null;nongio.begin();if(!only())game.toast("Auto consegnata · +"+pay+" €","good",4200);}
      }
    }
    nongio.show(him.board||him.away>0||job?.id==="auto"&&dist(who,yard)<400?job?.id==="auto"?{x:yard.x+9,y:yard.y+13,a:Math.atan2(who.y-yard.y,who.x-yard.x)}:null:him);
  }
  function goal(id){
    if(nongio.busy()&&id!=="fuga"){const g=nongio.goal();if(g)return g;}
    const on=job?.id===id;
    if(!on)return {target:PARK,title:id==="fuga"?"Passaggio scottante":"Un’auto per Nongio",text:"Incontra Nongio in Parco Cairoli",key:"parla"};
    if(id==="fuga")return {title:"Passaggio scottante",target:!him.board?(G.onFoot?G.player:him):station,text:!him.board?"Sali in auto con Nongio":G.police?.free?"Semina i vigili":"Porta Nongio in stazione"};
    return {title:"Un’auto per Nongio",target:G.run.free.ride==="car"?yard:null,text:G.run.free.ride==="car"?"Consegna l’auto in Via dei Prati":"Ruba un’auto qualsiasi"};
  }
  return {interact,frame,goal,fail,active:()=>job?.id||null,next};
}
