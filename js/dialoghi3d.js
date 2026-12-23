// Dialoghi con i passanti (a piedi, E): carattere, indicazioni, novità di quartiere e piccole richieste.
// Le risposte si scelgono con i tasti 1–4 (o i pulsanti del telefono), come le bancarelle.
export function createTalk({G,game,foot,fig,toast,events}){
  const M=window.GameMap,pick=l=>l[Math.random()*l.length|0];
  const MOODS={
    gentile:["Mandi! Come posso aiutarla?","Buongiorno! Bella giornata, vero?","Oh, il tassista! Mi dica pure."],
    chiacchierone:["Ah, finalmente qualcuno con cui parlare!","Mandi mandi! Ha sentito l'ultima?","Si fermi un attimo, le racconto."],
    fretta:["Sì? Ho due minuti.","Mi dica, ma in fretta: perdo l'autobus.","Sono di corsa, dica."],
    brontolone:["Cosa c'è adesso?","Ancora un tassista… cosa vuole?","Se cerca parcheggio, auguri."]
  };
  const BYE={gentile:["Mandi, buona strada!","Si figuri!"],chiacchierone:["Torni quando vuole, eh!","E non le ho detto di mia cugina…"],fretta:["Devo andare!","Arrivederci."],brontolone:["Bah.","Era ora."]};
  const NEWS=["In centro oggi non si trova un parcheggio nemmeno a piangere.","I semafori con la telecamera? Li hanno messi apposta, dicono.","Dietro l'università la sera ballano allo skate park.",
    "Se rompe qualcosa, passa la squadra con il furgone arancione. Prima o poi.","Alla fontanella l'acqua è sempre fresca. E gratis!","Il controllore sull'autobus c'è un giorno sì e uno no."];
  const free=()=>G.run?.free,here=()=>G.peds.find(p=>p.talkTo===foot&&p.pause>0&&Math.hypot(p.x-foot.x,p.y-foot.y)<17);
  function say(pd,text,time=9){
    pd.pause=time;pd.talkTo=foot;pd.chat=null;pd.hello=1.4;
    game.say(text,true);toast("Passante: «"+text+"»","info");
  }
  function bye(pd,text){say(pd,text||pick(BYE[pd.mood]),2.2);pd.done=true;return "";}
  // ---------- direzioni rispetto a dove si guarda ----------
  const SIDES=["dritto davanti a lei","a destra","alle sue spalle","a sinistra"];
  const side=t=>{const a=Math.atan2(t.y-foot.y,t.x-foot.x)-foot.angle;return ((Math.round(a/(Math.PI/2))%4)+4)%4;};
  const far=d=>d<2850?Math.max(50,Math.round(d/150)*50)+" metri":(d/3000).toFixed(1).replace(".",",")+" chilometri";
  const road=t=>{const r=M.nearestRoad(t.x,t.y);return r?.name;};
  function directions(pd){
    const goal=(G.pins||[]).find(p=>p.on),list=[];
    if(goal)list.push({n:road(goal)||"Il posto che cerca",x:goal.x,y:goal.y});
    const l=M.locs.map(l=>({n:l.name,x:l.x,y:l.y,d:Math.hypot(l.x-foot.x,l.y-foot.y)})).filter(l=>l.d>170&&!/Casa di/.test(l.n)).sort((a,b)=>a.d-b.d);
    list.push(...l.slice(0,goal?1:2));
    say(pd,list.map(t=>t.n+": "+SIDES[side(t)]+", "+far(Math.hypot(t.x-foot.x,t.y-foot.y))).join(". ")+".");return "";
  }
  function news(pd){
    pd.told=true;
    const e=events()?.rumour();
    say(pd,e?"Ha saputo? "+e:pick(NEWS));return "";
  }
  // ---------- piccole richieste ----------
  function need(pd){
    if(pd.need!==undefined)return pd.need;
    const r=Math.random();
    if(r<.22)return pd.need={kind:"euro",ask:"Senta, non avrebbe un euro per il parchimetro?"};
    if(r<.42)return pd.need={kind:"foto",ask:"Le dispiace farmi una foto? Con la città dietro."};
    if(r<.68){
      const l=M.locs.filter(l=>{const d=Math.hypot(l.x-foot.x,l.y-foot.y);return d>240&&d<2600&&!/Casa di/.test(l.name);});
      if(l.length)return pd.need={kind:"strada",to:pick(l)};
    }
    return pd.need=null;
  }
  const thanks=(euro,rep,text)=>{const s=free();if(s)s.cash=Math.round((s.cash+euro)*100)/100;else if(euro)game.earn(euro);game.changeRep(rep);toast(text+(euro?" · +"+euro+" €":"")+(!s&&rep?" · reputazione +"+rep:""),"good");};
  function open(pd){
    pd.mood??=pick(Object.keys(MOODS));
    if(pd.fright>0||pd.hurt){pd.fright=2.5;pd.sp=26;toast("Passante: «Stia lontano da me!»","bad");game.say("Stia lontano da me!",true);return true;}
    if(pd.done){say(pd,pick(BYE[pd.mood]),2);return true;}
    pd.quiz=null;
    say(pd,pick(MOODS[pd.mood]));
    fig.userData.greet=1.3;setTimeout(()=>{fig.userData.greet=0;},800);
    return true;
  }
  function menu(){
    const pd=here();if(!pd||pd.done)return [];
    pd.mood??="gentile";
    if(pd.quiz){ // "Dov'è…?": si risponde guardandosi intorno
      const t=pd.quiz;
      return ["Avanti","A destra","Indietro","A sinistra"].map((label,i)=>({label,use(){
        const ok=side(t)===i;pd.quiz=null;pd.need=null;
        if(ok){bye(pd,"Perfetto, la ringrazio!");thanks(2,2,"Indicazione giusta");}
        else{bye(pd,"Mah… sul telefono vedo che è "+SIDES[side(t)].replace("lei","me")+".");game.changeRep(-1);}
        return "";
      }}));
    }
    const out=[{label:"Indicazioni",use:()=>directions(pd)}];
    if(!pd.told)out.push({label:"Novità?",use:()=>news(pd)});
    const n=need(pd);
    if(n&&!pd.asked)out.push({label:"Le serve qualcosa?",use(){
      pd.asked=true;say(pd,n.kind==="strada"?"Sì! Saprebbe dirmi da che parte è "+n.to.name+"?":n.ask,14);
      if(n.kind==="strada")pd.quiz=n.to;return "";
    }});
    else if(n&&pd.asked)out.push(n.kind==="euro"?{label:"Dagli 1 €",use(){
      const s=free();if(s?s.cash<1:!game.spendCredits(1)){bye(pd,"Non fa niente, grazie lo stesso.");return "";}
      if(s)s.cash-=1;pd.need=null;bye(pd,"Lei è un angelo. Mandi!");thanks(0,3,"Un gesto gentile");return "";
    }}:{label:"Scatta la foto",use(){
      pd.need=null;game.audio.mix?.effect("blinker",.2);const f=document.createElement("div");f.style.cssText="position:fixed;inset:0;background:#fff;opacity:.85;pointer-events:none;transition:opacity .5s;z-index:30";
      document.body.append(f);requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.opacity=0;}));setTimeout(()=>f.remove(),650);
      bye(pd,"Che bella! Tenga, per il disturbo.");thanks(1,2,"Foto scattata");return "";
    }});
    out.push({label:"Saluta",use:()=>bye(pd)});
    return out;
  }
  return {open,menu,here};
}
