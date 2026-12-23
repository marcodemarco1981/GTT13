// Guida libera: salvataggio, elenco delle missioni (nello stradario, tasto M) e riquadro dell'obiettivo.
const KEY="taxiUdineLibera";
export function loadFree(){
  try{const d=JSON.parse(localStorage.getItem(KEY)||"null");if(d?.v===1)return d;}catch{}
  return null;
}
// Missione compiuta durante un turno: si aggiorna solo l'elenco delle missioni fatte.
export function storeDone(done){
  try{localStorage.setItem(KEY,JSON.stringify({v:1,...loadFree(),done}));}catch{}
}
export function createMissions({G,game,hud}){
  const mobile=!!window.TAXI_TOUCH,esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const far=d=>{const m=d/3;return m<950?Math.max(1,Math.round(m/5)*5)+" m":(m/1000).toFixed(1).replace(".",",")+" km";};
  // ---------- salvataggio ----------
  let last="",wait=0;
  function save(data){const t=JSON.stringify({v:1,...data});if(t===last)return;last=t;try{localStorage.setItem(KEY,t);}catch{}}
  function erase(){last="";try{localStorage.removeItem(KEY);}catch{}}
  // ---------- riquadro ----------
  hud.innerHTML='<i aria-hidden="true"><svg viewBox="-12 -12 24 24"><path d="M0-10 8 8 0 4-8 8z"/></svg></i><div><b></b><span></span></div><em></em><small></small><p></p>';
  hud.setAttribute("role","button");hud.setAttribute("aria-label","Apri l’elenco delle missioni");hud.tabIndex=-1;
  hud.addEventListener("click",()=>game.openMap());
  const [arrow,body,dist,cash,keys]=hud.children,[title,line]=body.children,svg=arrow.firstChild;
  const put=(el,t)=>{if(el.textContent!==t)el.textContent=t;};
  function draw({goal,who,money,hints,pay}){
    hud.hidden=false;put(title,goal.title);put(line,goal.text);put(cash,pay?"+"+pay+" crediti":(Number.isInteger(money)?money:money.toFixed(2).replace(".",","))+" €");
    const t=goal.target;arrow.hidden=dist.hidden=!t;
    if(t){
      const d=Math.hypot(t.x-who.x,t.y-who.y);put(dist,far(d));
      svg.style.transform=`rotate(${((Math.atan2(t.y-who.y,t.x-who.x)-who.angle)*180/Math.PI).toFixed(0)}deg)`;
    }
    const k=mobile?"":hints.map(([key,text])=>key+" "+text).join("   ");put(keys,k);keys.hidden=!k;
  }
  // ---------- elenco nello stradario ----------
  let list=()=>[],pick=()=>{},wipe=()=>{},quit=()=>{},sure=false;
  game.hooks.missions=box=>{
    if(!G.run?.free)return false;
    const p=G.onFoot?window.taxi3d.bars.foot:G.player;
    box.classList.add("missions");
    if(G.run.mission){
      const m=list().find(m=>m.id===G.run.mission);
      box.innerHTML="<b>Missione in corso · turno in pausa</b><button type=\"button\" class=\"on\" data-id=\"\"><strong>"+esc(m.title)+"</strong><em>+"+G.run.pay+" crediti</em><span>"+esc(m.text)+"</span></button>"+
        '<button type="button" class="wipe" data-quit="1">'+(sure?"Sicuro? Tocca ancora: perdi il compenso":"Abbandona la missione")+"</button>";
      return true;
    }
    box.innerHTML="<b>Missioni</b>"+list().map(m=>`<button type="button" data-id="${m.id}" class="${m.on?"on":""}" ${m.locked?"disabled":""}>
      <strong>${esc(m.title)}</strong><em>${m.locked?"🔒":m.active?"in corso":m.done?"✓ fatta"+(m.done>1?" ×"+m.done:""):"nuova"}</em>
      <span>${esc(m.locked||m.text)}</span><small>${m.locked?"":(m.at?far(Math.hypot(m.at.x-p.x,m.at.y-p.y))+" · ":"")+"+"+m.pay+" €"}</small></button>`).join("")+
      `<button type="button" class="wipe" data-wipe="1">${sure?"Sicuro? Tocca ancora per azzerare soldi e missioni":"Ricomincia da zero"}</button>`;
    return true;
  };
  document.getElementById("map-call").addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b||!G.run?.free)return;
    if(G.run.mission){if(!b.dataset.quit)return;if(!sure){sure=true;game.fillMapPanel();return;}sure=false;game.closeMap();quit();return;}
    if(b.dataset.wipe){if(!sure){sure=true;game.fillMapPanel();return;}sure=false;wipe();game.closeMap();return;}
    sure=false;pick(b.dataset.id);game.fillMapPanel();
  });
  return {save,erase,draw,far,connect(o){list=o.list;pick=o.pick;wipe=o.wipe;quit=o.quit;last="";},tick(dt,data){if((wait-=dt)<=0){wait=2;save(data());}}};
}
