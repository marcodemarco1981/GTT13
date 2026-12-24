// Missione "La baracca sul lago" (guida libera): Nongio aspetta in Parco Cairoli, sale in auto, si va al laghetto
// e insieme si dà fuoco a una baracca abbandonata. Baracca e personaggio sono inventati: i locali veri non si toccano.
// Tappe: 0 da incontrare · 1 ti segue a piedi · 2 in auto · 3 molotov · 4 brucia e poi esplode · 5 allontanarsi · 6 finita.
import {createMushroom} from "./fungo3d.js?v=8";
export const PARK={x:10220,y:5933};
const CABIN={x:15446,y:15070,ry:-Math.PI/2,hw:18,hd:9},NEED=3,BURN=17,ALARM=10.5,REWARD=120;

export function createNongio({T,scene,G,game,bars,spawnPedFigure,weapon,fx,done,start,only=()=>null}){
  const M=window.GameMap,foot=bars.foot,mobile=!!window.TAXI_TOUCH,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const near=M.nearestRoad(CABIN.x,CABIN.y),stop={x:near.x,y:near.y};
  let him=null,cabin=null,s=null,cloud=null;

  // ---------- baracca ----------
  function build(){
    const root=new T.Group();root.name="Baracca abbandonata";root.position.set(CABIN.x,0,CABIN.y);root.rotation.y=CABIN.ry;
    const cube=new T.BoxGeometry(),paint=[];let seed=77;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const M3=(color,extra)=>{const m=new T.MeshStandardMaterial({color,roughness:.92,...extra});paint.push({m,from:m.color.clone()});return m;};
    const wood=["#8a6a4a","#7b5d40","#94755a"].map(c=>M3(c)),dark=M3("#3c2f25"),tin=M3("#7d6a5c",{metalness:.25,roughness:.7});
    const walls=new T.Group(),roof=new T.Group();root.add(walls,roof);
    const put=(to,m,x,y,z,w,h,d)=>{const o=new T.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=!mobile;o.receiveShadow=true;to.add(o);return o;};
    put(walls,dark,0,5.4,0,34.6,10.6,16.6);put(walls,dark,0,.5,0,37,1,19);
    // Assi verticali un po' storte, qualcuna mancante.
    for(const side of [-1,1]){
      for(let i=0;i<14;i++)if(rnd()>.07)put(walls,wood[i%3],-16.9+i*2.6,5.5,side*8.6,2.35,10.4+rnd()*.7,.4).rotation.z=(rnd()-.5)*.025;
      for(let i=0;i<7;i++)if(rnd()>.07)put(walls,wood[(i+1)%3],side*17.6,5.5,-7.8+i*2.6,.4,10.4+rnd()*.7,2.35);
    }
    put(walls,dark,-3,4.4,8.95,4.6,8,.3);for(const a of [.5,-.5])put(walls,wood[2],-3,4.8,9.2,6.6,.9,.25).rotation.z=a;       // porta sbarrata
    for(const x of [-11,8]){put(walls,dark,x,6.2,8.95,5,4,.3);for(const y of [5.2,7.1])put(walls,wood[1],x,y,9.2,6,.8,.25).rotation.z=(rnd()-.5)*.16;}
    for(const side of [-1,1]){const p=put(roof,tin,0,13.1,side*4.9,39,.45,11.6);p.rotation.x=side*.42;}
    // Timpani sotto il tetto.
    const tri=new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-8.8,0),new T.Vector2(8.8,0),new T.Vector2(0,4.3)]),{depth:.5,bevelEnabled:false});
    for(const side of [-1,1]){const o=new T.Mesh(tri,wood[1]);o.rotation.y=Math.PI/2;o.position.set(side*17.4-.25,10.5,0);o.castShadow=!mobile;roof.add(o);}
    const c=document.createElement("canvas");c.width=512;c.height=96;const g=c.getContext("2d");
    g.fillStyle="#5b4632";g.fillRect(0,0,512,96);g.fillStyle="#d9c7a0";g.font="bold 58px Georgia";g.textAlign="center";g.fillText("LA BARACCA",256,68);
    for(let i=0;i<60;i++){g.fillStyle="rgba(60,44,30,.5)";g.fillRect(rnd()*512,rnd()*96,rnd()*34,2);}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const board=new T.MeshStandardMaterial({map:t,roughness:.9});paint.push({m:board,from:board.color.clone()});
    put(walls,board,2,10.6,9.4,15,2.8,.3).rotation.z=-.05;
    root.visible=false;scene.add(root);
    // Solida solo da quando esiste, cioè alla prima partita in guida libera.
    const solid=bars.addBlock(CABIN);
    // Dopo lo scoppio: cratere annerito e assi sparse.
    const crater=new T.Group();crater.visible=false;root.add(crater);const burnt=new T.MeshStandardMaterial({color:"#17120f",roughness:1});
    const pit=new T.Mesh(new T.CircleGeometry(30,40).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:"#1a1512",roughness:1,transparent:true,opacity:.93,polygonOffset:true,polygonOffsetFactor:-2}));pit.position.y=.34;pit.receiveShadow=true;crater.add(pit);
    for(let i=0;i<(mobile?16:38);i++){const a=rnd()*6.283,d=9+rnd()*34,o=put(crater,burnt,Math.cos(a)*d,.6+rnd()*.5,Math.sin(a)*d,3+rnd()*7,.4,1+rnd());o.rotation.set((rnd()-.5)*.3,rnd()*6,(rnd()-.5)*.35);}
    for(let i=0;i<14;i++){const a=i/14*6.283+rnd()*.2,o=put(crater,burnt,Math.cos(a)*19,.5,Math.sin(a)*19,6+rnd()*4,1.6+rnd()*1.6,4);o.rotation.y=-a;}
    const black=new T.Color("#15110f");
    return {root,gone:false,crater,blow(on){this.gone=on;walls.visible=roof.visible=!on;crater.visible=on;crater.position.y=0;solid(!on);},char(k){
      for(const p of paint)p.m.color.copy(p.from).lerp(black,k);
      const fall=T.MathUtils.smoothstep(k,.62,1);roof.position.y=-6.4*fall;roof.rotation.z=.13*fall;roof.rotation.x=-.1*fall;walls.scale.y=1-.36*fall;
    }};
  }
  // Coordinate della baracca → mondo.
  const at=(x,z)=>{const c=Math.cos(CABIN.ry),n=Math.sin(CABIN.ry);return {x:CABIN.x+x*c+z*n,y:CABIN.y-x*n+z*c};};

  // ---------- Nongio ----------
  function init(){
    him=spawnPedFigure("#5a3b2c",7);him.visible=false;cabin=build();cloud=createMushroom({T,scene});
  }
  function fresh(){
    s={stage:0,x:PARK.x,y:PARK.y,a:0,hits:0,mine:0,throwT:2,t:0,flame:0,stuck:0,told:false};
    // Già fatta in una partita precedente: si ritrova il cratere e Nongio è libero per altri lavori.
    const over=only()?only()!=="baracca":done.baracca&&start()!=="baracca",boom=over&&done.baracca;
    cabin.char(boom?1:0);cabin.blow(!!boom);cloud.stop();if(over)Object.assign(s,{stage:6,gone:true});return s;
  }
  // Cammina verso un punto scansando i muri; true quando è arrivato.
  const walk=(to,stop,dt,fast)=>walkOf(s,to,stop,dt,fast),beside=()=>besideOf(s);
  function walkOf(s,to,stop,dt,fast=26){
    const d=dist(s,to);
    if(d<stop){return true;}
    const v=d>stop+26?fast:14,a=Math.atan2(to.y-s.y,to.x-s.x);let nx=s.x+Math.cos(a)*v*dt,ny=s.y+Math.sin(a)*v*dt;
    const hit=M.collideBuildings(nx,ny,2.4);
    if(hit){nx+=hit.nx*hit.push-hit.ny*v*dt*.9;ny+=hit.ny*hit.push+hit.nx*v*dt*.9;s.stuck+=dt;}else s.stuck=Math.max(0,s.stuck-dt*.5);
    s.a=Math.atan2(ny-s.y,nx-s.x);s.x=nx;s.y=ny;return false;
  }
  const say=t=>{game.toast("Nongio: «"+t+"»","info",6000);game.audio.say?.(t,true);};
  function besideOf(s){ // scende accanto al mezzo
    const p=G.player,side=[1,-1].find(k=>!M.collideBuildings(p.x-Math.sin(p.angle)*9*k,p.y+Math.cos(p.angle)*9*k,3))||1;
    s.x=p.x-Math.sin(p.angle)*9*side;s.y=p.y+Math.cos(p.angle)*9*side;
  }
  function interact(){
    if(!s||!G.onFoot||dist(foot,s)>24)return false;
    const free=G.run.free;
    if(s.stage===0){
      s.stage=1;start("baracca");say("Sono Nongio. Al laghetto c’è una vecchia baracca abbandonata: portami là, stanotte le diamo fuoco.");
      return true;
    }
    if(s.stage===3&&!free.molotov){free.molotov=6;free.equipped=7;say("Tieni, ne ho ancora.");return true;}
    if(s.stage<6){say(s.stage<3?"Andiamo, prendi l’auto.":s.stage===3?"Mira alla baracca e lancia!":"Via, via!");return true;}
    return false;
  }
  // Molotov caduta (di chiunque): conta se è sulla baracca.
  function onFire(where){
    if(!s||s.stage!==3)return;
    const c=Math.cos(CABIN.ry),n=Math.sin(CABIN.ry),dx=where.x-CABIN.x,dz=where.y-CABIN.y;
    if(Math.abs(dx*c-dz*n)>CABIN.hw+9||Math.abs(dx*n+dz*c)>CABIN.hd+9)return;
    s.hits++;if(!s.lobbed)s.mine++;s.lobbed=false;
    if(s.hits>=NEED&&s.mine){
      s.stage=4;s.t=0;say("Guarda come brucia!");
      bars.crowd.blast?.(CABIN.x,CABIN.y,0,260);
    }else if(s.hits===1)say("Così! Ancora!");
  }
  function lob(){
    const from=new T.Vector3(s.x+Math.cos(s.a)*2,8,s.y+Math.sin(s.a)*2),to=at((Math.random()-.5)*22,CABIN.hd),t=.95;
    // Parabola che arriva sulla parete a quota 5.
    if(weapon.throws.launch(7,from,new T.Vector3((to.x-from.x)/t,(5-from.y+31*t*t)/t,(to.y-from.z)/t))){s.lobbed=true;him.userData.punch=.5;}
  }
  // Lo scoppio: botto forte del motore dei razzi, più fungo, scossa, onde nel lago e danni a chi è rimasto vicino.
  function detonate(who){
    const {x,y}=CABIN,d=dist(who,CABIN),free=G.run.free;
    cabin.blow(true);cloud.start(x,y);weapon.boom(x,3,y,3);weapon.quake(3.2/(1+d*.004));
    game.audio._noise?.(5.5,.55/(1+d*.004),"lowpass",105,.7,Math.min(1.2,d/600));game.audio._noise?.(2.4,.3/(1+d*.004),"bandpass",320,.6,.1);
    fx.emitDebris(x,6,y,mobile?40:120,"#2a201a",0,0,120,true);
    bars.crowd.blast?.(x,y,75,520);
    for(const l of M.lakes||[])for(let i=0;i<l.flat.length;i+=4){const px=l.flat[i]*.86+(l.cx??l.flat[i])*.14,py=l.flat[i+1]*.86+(l.cz??l.flat[i+1])*.14,w=M.waterAt(px,py);if(w&&Math.hypot(px-x,py-y)<110)game.hooks.onSplash?.(px,py,w,.6,px-x,py-y);}
    if(G.onFoot&&d<85&&!free.down){
      free.health=Math.max(0,Math.round(free.health-110*(1-d/85)));free.wounds=1;
      if(d<55){free.down=3;free.crouch=false;}
      game.toast(free.down?"Troppo vicino: l’onda d’urto ti ha buttato a terra":"L’onda d’urto ti ha investito","bad");
    }
  }
  function frame(dt,enabled){
    if(cloud&&G.state!=="paused"){if(enabled||G.state==="playing")cloud.frame(dt);else cloud.stop();}
    if(!enabled){if(him)him.visible=cabin.root.visible=false;return;}
    if(!him)init();
    if(!s||s.owner!==G.run.free){fresh();s.owner=G.run.free;}
    const p=G.player,who=G.onFoot?foot:p,free=G.run.free,car=!G.onFoot&&free.ride!=="bike";
    if(s.warm>0&&--s.warm===0){cabin.crater.traverse(o=>{o.frustumCulled=true;});if(!cabin.gone)cabin.crater.visible=false;}
    cabin.root.visible=Math.hypot(CABIN.x-G.camera.x,CABIN.y-G.camera.y)<1300;
    if(s.stage===0&&!s.called&&(s.wait=(s.wait||0)+dt)>9){s.called=true;game.toast("📱 Messaggio: «Sono Nongio. Ti aspetto in Parco Cairoli, ho un lavoro per stanotte.»","info",7000);}
    if(s.stage===0)s.a=dist(who,s)<60?Math.atan2(who.y-s.y,who.x-s.x):s.a;
    else if(s.stage===1){
      if(car&&dist(p,s)<34&&(p.speed||0)<10){s.stage=2;say("Bella macchina. Al laghetto, in Via dei Prati.");}
      else{
        if(walk(who,G.onFoot?9:14,dt))s.a=Math.atan2(who.y-s.y,who.x-s.x);
        // Rimasto indietro o incastrato: riappare poco dietro di te.
        if(G.onFoot&&(s.stuck>2.5||dist(foot,s)>150)){s.stuck=0;s.x=foot.x-Math.cos(foot.angle)*16;s.y=foot.y-Math.sin(foot.angle)*16;}
        if(!G.onFoot&&!car&&!s.told){s.told=true;say("In bici in due? Trova un’auto.");}
      }
    }else if(s.stage===2){
      s.x=p.x;s.y=p.y;
      if(G.onFoot){beside();s.stage=dist(foot,stop)<150?3:1;}
      else if(!p.plunge&&dist(p,stop)<60&&(p.speed||0)<6){beside();s.stage=3;}
      if(s.stage===3){
        free.molotov=6;free.equipped=7;free.light=false;cloud.prepare(CABIN.x,CABIN.y);
        cabin.crater.visible=true;cabin.crater.position.y=-60;cabin.crater.traverse(o=>{o.frustumCulled=false;});s.warm=4; // shader del cratere pronti prima del botto
        say(mobile?"Ci siamo. Scendi: MIRA, trascina e FUOCO sulla baracca.":"Ci siamo. Scendi: tasto destro o B per mirare, clic o F per lanciare.");
      }
    }else if(s.stage===3){
      const place=at(-7,CABIN.hd+30);
      if(dist(who,CABIN)<190&&walk(place,2.5,dt)){
        s.a=Math.atan2(CABIN.y-s.y,CABIN.x-s.x);
        // Aspetta il tuo primo lancio, poi tira anche lui.
        if(s.mine&&s.hits<NEED+1&&(s.throwT-=dt)<=0){s.throwT=2.7;lob();}
      }
    }else if(s.stage===4){
      const before=s.t;s.t+=dt;const k=Math.min(1,s.t/BURN);cabin.char(k);
      if((s.flame-=dt)<=0&&k<.93){
        s.flame=mobile?.75:.36;
        const x=(Math.random()*2-1)*CABIN.hw,side=Math.random()<.65?1:-1,w=at(x,side*(CABIN.hd-.5)),high=Math.random()<.5&&k<.6;
        weapon.throws.flame(w.x,high?9:.3,w.y,7+7*Math.random(),3+Math.random()*2);
        const c=at((Math.random()-.5)*26,0);
        fx.emitSmoke(c.x,14-6*k,c.y,{size:7,grow:3.6,life:3.2,up:19,spread:7,color:"#25211f",opacity:.6,wind:true});fx.emitSparks(c.x,12-5*k,c.y,mobile?3:8,0,0,30);
      }
      if(Math.floor(before/2.4)!==Math.floor(s.t/2.4))game.audio.mix?.effect("fire",.4,{x:CABIN.x,y:CABIN.y},"world");
      if(before<BURN*.66&&s.t>=BURN*.66&&!game.audio.mix?.effect("rubble",.5,{x:CABIN.x,y:CABIN.y}))game.audio.thud?.(1);
      if(before<ALARM&&s.t>=ALARM)say("Le bombole del gas! Corri, corri!");
      // Dopo l'allarme il fischio del gas cresce e le fiamme si alzano.
      if(s.t>ALARM&&(s.hiss=(s.hiss||0)-dt)<=0){
        s.hiss=.45;const u=(s.t-ALARM)/(BURN-ALARM),v=at((Math.random()-.5)*16,0);
        game.audio._noise?.(.5,.05+.16*u*Math.min(1,120/Math.max(1,dist(who,CABIN))),"highpass",2600+1800*u);
        weapon.throws.flame(v.x,7,v.y,13+9*u,1.2);fx.emitSparks(v.x,9,v.y,mobile?8:22,0,0,70);
      }
      if(s.t>=BURN){s.stage=5;s.quiet=3.2;detonate(who);}
    }
    if(s.stage>=4&&s.stage<6&&!s.board){
      const go=car&&dist(p,s)<46&&(p.speed||0)<14;
      if(go){s.board=true;if(s.stage===5)say("Via, via, via!");}
      else if(s.stage===5)walk(who,G.onFoot?11:14,dt);
      else if(s.t>ALARM){if(walk(at(-10,CABIN.hd+170),6,dt,34))s.a=Math.atan2(CABIN.y-s.y,CABIN.x-s.x);}
      else s.a=Math.atan2(CABIN.y-s.y,CABIN.x-s.x);
    }
    if(s.quiet>0&&(s.quiet-=dt)<=0)say(s.board?"Hai visto che botto?!":"Madonna che botto! Torna all’auto, via da qui!");
    if(s.board){s.x=p.x;s.y=p.y;if(G.onFoot){beside();s.board=false;}}
    if(s.stage===5&&dist(who,CABIN)>420){
      s.stage=6;done.baracca=(done.baracca||0)+1;free.cash+=REWARD;const riding=s.board;s.board=false;s.gone=true;
      game.toast((riding?"Nongio: «Lasciami qui. Tu non mi hai mai visto.»":"Nongio se l’è cavata da solo.")+(only()?"":" · +"+REWARD+" €"),"good",6000);
    }
    if(s.stage===6)return;
    him.visible=!s.gone&&s.stage!==2&&!s.board&&Math.hypot(s.x-G.camera.x,s.y-G.camera.y)<600;
    him.position.set(s.x,.35,s.y);him.rotation.y=-s.a;
  }
  // Indicazione in alto: null quando la missione non è in corso.
  function goal(){
    if(!s||s.stage<1||s.stage>5)return null;
    const left=Math.max(0,NEED-s.hits),x=mobile?"AZIONE":"X";
    return {target:s.stage===1?(G.onFoot?G.player:s):s.stage===2?stop:s.stage===5?(G.onFoot?G.player:{x:near.x+(near.x-CABIN.x)*8,y:near.y+(near.y-CABIN.y)*8}):CABIN,
      title:"La baracca sul lago",text:["","Sali in auto con Nongio","Porta Nongio al laghetto, in Via dei Prati",
        G.run.free.molotov?"Lancia le molotov sulla baracca: ancora "+Math.max(1,left):"Molotov finite: "+x+" vicino a Nongio",s.t>ALARM?"SCAPPA! Sta per esplodere":"La baracca brucia","Allontanati dal laghetto"][s.stage]};
  }
  return {look:(camera,dt)=>cloud?.look(camera,dt),frame,interact,onFire,goal,target:()=>cabin?.root.visible&&!cabin.gone?[cabin.root]:[],get stage(){return s?.stage??0;},get state(){return s;},
    // Il laghetto è fuori mano: finché la baracca non esplode nessuno chiama i vigili.
    remote:w=>!!s&&(s.stage===3||s.stage===4)&&Math.hypot(w.x-CABIN.x,w.y-CABIN.y)<150,
    busy:()=>!s||s.stage<6,walk:walkOf,beside:besideOf,replay(){if(s)s.owner=null;},
    // Fuori dalla sua missione lo muovono i lavori successivi (js/lavori3d.js).
    show(o){if(!him||s?.stage!==6)return;him.visible=!!o&&Math.hypot(o.x-G.camera.x,o.y-G.camera.y)<600;if(o){him.position.set(o.x,.35,o.y);him.rotation.y=-o.a;}}};
}
