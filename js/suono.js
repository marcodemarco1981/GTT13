// Paesaggio sonoro locale. Le sorgenti continue vengono riutilizzate anche
// quando gli oggetti della simulazione cambiano o si esce dal taxi.
(() => {
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const key="gtt-mixer-1";
  const labels={music:"Radio e musica",engine:"Motore",street:"Ambiente",fx:"Effetti",voice:"Dialoghi"};
  const levels={music:.78,engine:.86,street:.85,fx:.91,voice:.95};
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    for(const k in levels)if(Number.isFinite(saved?.[k]))levels[k]=clamp(saved[k]);
  }catch{}
  function mixer(){
    const dialog=document.createElement("dialog");
    dialog.id="gtt-mixer";
    dialog.style.cssText="margin:auto;width:min(390px,91vw);max-height:85dvh;overflow:auto;background:#11202c;color:white;border:1px solid #6c8492;border-radius:16px;padding:20px;font:15px system-ui";
    dialog.innerHTML='<form method="dialog"><button class="btn btn-small" style="float:right">CHIUDI</button><h2 style="margin:0 0 18px;font:700 19px system-ui;color:#ffd378">Volumi</h2></form>';
    for(const k in labels){
      const line=document.createElement("label");
      line.style.cssText="display:grid;grid-template-columns:1fr 54px;gap:4px;padding:7px 0";
      line.innerHTML=`${labels[k]}<output style="text-align:right"></output><input aria-label="${labels[k]}" type="range" min="0" max="100" style="grid-column:span 2;width:100%;accent-color:#ffc252">`;
      const input=line.querySelector("input"),out=line.querySelector("output");
      input.value=Math.round(levels[k]*100);out.value=input.value+"%";
      input.oninput=()=>{
        out.value=input.value+"%";levels[k]=input.valueAsNumber/100;
        window.TaxiGame?.audio?.mix?.volume(k);
        try{localStorage.setItem(key,JSON.stringify(levels));}catch{}
      };
      dialog.append(line);
    }
    if(window.caches){
      const store=document.createElement("button");
      store.className="btn btn-small";store.type="button";
      store.style.marginTop="12px";
      const caption=async()=>{
        const saved=await caches.has("gtt-radio");
        store.textContent=saved?"Rimuovi radio offline":"Salva radio offline · 32 MB";
      };
      caption().catch(()=>store.hidden=true);
      store.onclick=async()=>{
        store.disabled=true;
        try{
          if(await caches.has("gtt-radio"))await caches.delete("gtt-radio");
          else{
            store.textContent="Salvataggio…";
            const paths=window.TaxiGame.audio._tracks.map(n=>"audio/"+n+".m4a");
            if(!paths.length)throw Error("Radio non disponibili");
            await (await caches.open("gtt-radio")).addAll(paths);
          }
          await caption();
        }catch{
          await caches.delete("gtt-radio").catch(()=>{});
          store.textContent="Radio non disponibili · riprova";
        }finally{store.disabled=false;}
      };
      dialog.append(store);
    }
    dialog.addEventListener("keydown",e=>e.stopPropagation());
    const credits=document.createElement("a");
    credits.href="assets/sounds/registrazioni/CREDITI.md";
    credits.target="_blank";credits.rel="noopener";
    credits.textContent="Crediti delle registrazioni";credits.style.cssText="display:block;margin-top:12px;color:#ffd378";
    dialog.append(credits);
    document.body.append(dialog);
    const btn=document.createElement("button");
    btn.className="btn btn-small";btn.textContent="Volumi audio";btn.type="button";
    btn.onclick=()=>dialog.showModal();
    document.querySelector("#screen-pause .menu-buttons")?.append(btn);
  }
  document.addEventListener("DOMContentLoaded",mixer);
  const samples="idle rpm start off brake door shut bonnet trunk slam horn birds crowd river".split(" ");
  const warmBytes=new Map();
  function fetchSample(path,signal,priority="auto"){
    return fetch(path,{signal,priority}).then(response=>{
      if(!response.ok)throw Error(response.status);
      return response.arrayBuffer();
    });
  }
  const kinds={truck:.54,bus:.61,fire:.67,sports:1.55,van:.78,ambulance:.84,city:1.17,hatch:1.11,pickup:.74,suv:.88};
  // Il Mac ha molte voci "di fantasia" (Eddy, Flo, Rocko…) dal suono robotico: Chrome le elenca, Safari no. Restano fuori.
  // Le voci scaricate in qualità migliorata, se ci sono, passano avanti.
  const ROBOT=/^(eddy|flo|grandma|grandpa|nonna|nonno|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;
  const FINE=/premium|enhanced|ottimizzat|migliorat|natural|siri/i;
  function goodVoices(synth){
    const all=synth.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().replace("_","-").startsWith("it")&&!ROBOT.test(v.name));
    const fine=all.filter(v=>FINE.test(v.name+" "+v.voiceURI)),list=fine.length?fine:all;
    return list.filter((v,i)=>list.findIndex(o=>o.name===v.name)===i);
  }
  class Soundscape{
    static async preload(){
      const tracks=window.GTT_RECORDINGS;
      const paths=["assets/sounds/idle.wav","assets/sounds/start.wav","assets/sounds/door.wav",
        ...["ignition","door-open","door-close"].map(group=>tracks?.[group]?.[0]).filter(Boolean)
          .map(file=>`assets/sounds/registrazioni/${file}.mp3`)];
      for(const path of paths){
        if(window.TaxiGame?.state!=="menu"||window.TaxiGame.audio.ctx||document.hidden)break;
        const signal=AbortSignal.timeout?.(2500);
        const request=fetchSample(path,signal,"low").catch(()=>null);
        warmBytes.set(path,request);
        if(!await request)warmBytes.delete(path);
      }
    }
    constructor(a){
      this.audio=a;
      const c=this.c=a.ctx;
      this.levels=levels;
      this.buses={};
      for(const k in labels){
        const n=this.buses[k]=c.createGain();n.gain.value=levels[k]**2;n.connect(a.master);
      }
      this.radioFilter=c.createBiquadFilter();this.radioFilter.frequency.value=18000;
      this.duck=c.createGain();this.radioFilter.connect(this.duck).connect(this.buses.music);
      this.world=c.createGain();this.world.gain.value=0;
      this.outside=c.createBiquadFilter();this.outside.frequency.value=14000;
      this.world.connect(this.outside).connect(this.buses.street);
      this.drive=c.createGain();this.drive.connect(this.buses.engine);
      const delay=c.createDelay(.4),feedback=c.createGain();
      this.echo=c.createGain();this.echo.gain.value=0;
      this.world.connect(delay);this.drive.connect(delay);
      delay.delayTime.value=.124;feedback.gain.value=.29;
      delay.connect(feedback).connect(delay);delay.connect(this.echo).connect(this.outside);
      this.buffers={};this.loops={};this.cars=[];this.pending=new Map();
      this.recordings=new Map();this.takes={};this.shots=new Set();
      this.loads=[];this.loading=0;this.pumpScheduled=false;
      this.time=0;this.next=0;this.playing=false;this.driving=false;this.lastSpeech=-30;
      this.sinceRadio=0;this.report=0;this.step=0;this.nextHorn=0;this.beat=0;
      for(const k of samples){
        const path=`assets/sounds/${k}.${["birds","river","crowd"].includes(k)?"mp3":"wav"}`;
        this.decode(path).then(b=>{
          if(!b){this.pending.delete(k);return;}
          this.buffers[k]=b;
          const once=this.pending.get(k);
          if(once&&c.currentTime-once.time<1.6&&this.playing)this.sample(...once.args);
          this.pending.delete(k);
        });
      }
      for(const group of ["ignition","door-open","door-close","horn","hit"])this.recorded(group);
    }
    decode(path,priority=false){
      return new Promise(resolve=>{
        const job={path,resolve};
        if(priority)this.loads.unshift(job);else this.loads.push(job);
        this.pump();
      });
    }
    pump(){
      if(this.pumpScheduled||this.loading>=2||!this.loads.length)return;
      this.pumpScheduled=true;
      setTimeout(()=>{
        this.pumpScheduled=false;
        const {path,resolve}=this.loads.shift();
        this.loading++;
        const controller=new AbortController();
        const timeout=setTimeout(()=>controller.abort(),4500);
        const warm=warmBytes.get(path);warmBytes.delete(path);
        (warm?warm.then(data=>data||fetchSample(path,controller.signal)):fetchSample(path,controller.signal)).then(data=>{
          clearTimeout(timeout);
          return this.c.decodeAudioData(data);
        }).then(resolve,()=>resolve(null)).finally(()=>{
          clearTimeout(timeout);this.loading--;this.pump();
        });
        this.pump();
      },0);
    }
    volume(k){
      this.set(this.buses[k].gain,levels[k]**2);
      if(k==="voice"&&!levels.voice)this.stopSpeech();
    }
    set(p,v,t=.055){if(Number.isFinite(v))p.setTargetAtTime(v,this.c.currentTime,t);}
    stopSpeech(){
      if(this.utterance)window.speechSynthesis?.cancel();
      this.utterance=null;this.speaker=null;this.set(this.duck.gain,1,.18);
    }
    talk(text,force,role){
      const synth=window.speechSynthesis;
      if(!synth||this.audio.muted||!levels.voice||!text)return;
      if(this.utterance||synth.speaking){if(!force)return;this.stopSpeech();}
      const voices=goodVoices(synth);
      if(!voices.length)return;
      const u=this.utterance=new SpeechSynthesisUtterance(text);
      const i=({driver:1,central:0,station:2,radio:3})[role]??(this.passenger||0);
      if(voices.length)u.voice=voices[i%voices.length];
      u.lang="it-IT";u.pitch=role==="driver" ? .86 : 1+.05*(i%3);
      u.rate=role==="central"?1.09:1;u.volume=.88*levels.voice**2;
      if(role==="radio")u.volume*=levels.music**2;
      this.lastSpeech=this.time;
      u.onstart=()=>{
        if(this.utterance!==u)return;
        this.speaker=role;this.set(this.duck.gain,.23,.055);this.pulse=this.c.currentTime;
        this.syllables=text.toLowerCase();
      };
      u.onboundary=e=>{
        if(this.utterance!==u)return;
        this.pulse=this.c.currentTime;
        this.syllables=text.slice(e.charIndex).toLowerCase();
      };
      u.onend=u.onerror=()=>{
        if(this.utterance===u){this.speaker=this.utterance=null;this.set(this.duck.gain,1,.28);}
      };
      synth.speak(u);
    }
    sample(k,volume=.25,rate=1,pan=0,bus="fx",delay=0){
      const c=this.c,buffer=this.buffers[k];
      if(!buffer){this.pending.set(k,{time:c.currentTime,args:[k,volume,rate,pan,bus,delay]});return;}
      if(!this.playing||this.audio.muted||this.shots.size>=18)return;
      const s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();
      s.buffer=buffer;s.playbackRate.value=rate;g.gain.value=volume;p.pan.value=clamp(pan,-1,1);
      s.connect(g).connect(p).connect(bus==="world"?this.world:this.buses[bus]);
      this.shots.add(s);s.onended=()=>{this.shots.delete(s);s.disconnect();g.disconnect();p.disconnect();};
      s.start(c.currentTime+delay);
    }
    recorded(group,priority=false){
      const files=window.GTT_RECORDINGS?.[group];
      if(!files?.length)return null;
      let bank=this.recordings.get(group);
      if(!bank){
        bank=[];
        this.recordings.set(group,bank);
        const ordered=[...files];
        if(ordered.length>1){
          const first=Math.floor(Math.random()*ordered.length);
          [ordered[0],ordered[first]]=[ordered[first],ordered[0]];
        }
        // Pubblica la prima variante appena è pronta; le altre non ritardano il suono.
        ordered.forEach((file,i)=>this.decode(`assets/sounds/registrazioni/${file}.mp3`,priority&&i===0).then(buffer=>{
          if(buffer)bank.push(buffer);
        }));
      }
      return bank;
    }
    seamless(buffer){
      // I loop sfumano fra coda e testa. Prima si toglie il silenzio che l'MP3 aggiunge ai bordi: a ogni giro faceva un vuoto.
      {
        const d=buffer.getChannelData(0),w=Math.round(buffer.sampleRate*.01);let peak=0;for(let i=0;i<d.length;i+=7)peak=Math.max(peak,Math.abs(d[i]));
        const loud=i=>{let e=0;for(let k=0;k<w;k++)e+=d[i+k]**2;return Math.sqrt(e/w)>peak*.12;};
        let a=0,b=d.length-w;const max=Math.min(d.length*.2,buffer.sampleRate*.12);
        while(a<max&&!loud(a))a+=w;while(d.length-b<max&&!loud(b))b-=w;
        if(a||b<d.length-w){const cut=this.c.createBuffer(buffer.numberOfChannels,b+w-a,buffer.sampleRate);for(let k=0;k<cut.numberOfChannels;k++)cut.getChannelData(k).set(buffer.getChannelData(k).subarray(a,b+w));buffer=cut;}
      }
      if(buffer.duration<.4)return buffer;
      const edge=Math.min(Math.round(buffer.sampleRate*.09),buffer.length>>3);
      const out=this.c.createBuffer(buffer.numberOfChannels,buffer.length-edge,buffer.sampleRate);
      for(let channel=0;channel<out.numberOfChannels;channel++){
        const from=buffer.getChannelData(channel),to=out.getChannelData(channel);
        to.set(from.subarray(edge));
        for(let i=0;i<edge;i++){
          const t=i/edge,j=to.length-edge+i;
          to[j]=to[j]*Math.cos(t*Math.PI/2)+from[i]*Math.sin(t*Math.PI/2);
        }
      }
      return out;
    }
    effect(group,volume,where,bus="fx",delay=0,rate=1){
      const bank=this.recorded(group,true);
      if(!bank?.length)return false;
      if(!this.playing||this.audio.muted||volume<=0)return true;
      const spatial=where&&this.spatial(where.x,where.y);
      if(spatial?.d>460)return true;
      const wall=where&&spatial.d>24&&window.GameMap.collideBuildings((where.x+this.x)/2,(where.y+this.y)/2,.4);
      if(this.shots.size>=18)return true;
      const index=this.takes[group]=((this.takes[group]??-1)+1)%bank.length;
      const c=this.c,s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner(),lowpass=c.createBiquadFilter();
      s.buffer=bank[index];s.playbackRate.value=rate*(.965+Math.random()*.07);
      g.gain.value=volume*(spatial?.level??1)*(wall ? .56 : 1);
      p.pan.value=spatial?.pan??0;lowpass.frequency.value=wall?780:where?this.outside.frequency.value:18000;
      s.connect(lowpass).connect(g).connect(p).connect(bus==="world"?this.world:this.buses[bus]);
      this.shots.add(s);s.onended=()=>{this.shots.delete(s);s.disconnect();lowpass.disconnect();g.disconnect();p.disconnect();};
      s.start(c.currentTime+delay);
      return true;
    }
    bed(id,group,level,rate=1,pan=0,cut=12000,bus=this.world,fallback="noise",depth=-1){
      const bank=level>0?this.recorded(group):this.recordings.get(group);
      if(bank?.length&&!bank.loop)bank.loop=this.seamless(bank[0]);
      this.loop(id,bank?.loop||fallback,level,rate,pan,cut,bus,depth);
    }
    loop(id,name,level,rate=1,pan=0,cut=12000,bus=this.world,depth=-1){
      let n=this.loops[id];
      const c=this.c;
      const buffer=typeof name==="string"?(name==="noise"?this.audio.noiseBuffer:this.buffers[name]):name;
      if(n&&level>0&&buffer&&n.s.buffer!==buffer){
        if(!n.switchAt||n.nextBuffer!==buffer){
          n.nextBuffer=buffer;n.switchAt=c.currentTime+.14;
        }else if(c.currentTime>=n.switchAt){
          this.set(n.g.gain,0,.045);
          n.s.stop(c.currentTime+.18);delete this.loops[id];n=null;
        }
      }
      if(n&&n.s.buffer===buffer)n.switchAt=0;
      if(!n){
        if(!buffer||level<=0)return;
        const spatial=id.startsWith("traffic")&&!window.TAXI_TOUCH;
        const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),p=spatial?c.createPanner():c.createStereoPanner();
        if(spatial){p.panningModel="HRTF";p.rolloffFactor=0;}
        s.buffer=buffer;s.loop=true;g.gain.value=0;
        s.connect(f).connect(g).connect(p).connect(bus);s.start(0,(id.length*.21)%buffer.duration);
        s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();p.disconnect();};
        n=this.loops[id]={s,f,g,p};
      }
      this.set(n.g.gain,level,.09);this.set(n.s.playbackRate,clamp(rate,.25,3.8));
      if(n.p.pan)this.set(n.p.pan,clamp(pan,-1,1));
      else {this.set(n.p.positionX,pan);this.set(n.p.positionZ,depth);}
      this.set(n.f.frequency,cut);
    }
    tone(freq,to,len,gain,pan=0,delay=0,bus=this.world,type="sine"){
      const c=this.c,o=c.createOscillator(),g=c.createGain(),p=c.createStereoPanner(),t=c.currentTime+delay;
      o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.009);g.gain.exponentialRampToValueAtTime(.00001,t+len);
      p.pan.value=clamp(pan,-1,1);o.connect(g).connect(p).connect(bus);o.start(t);o.stop(t+len+.01);
    }
    payment(card){
      this.card=card;
      if(card)this.tone(1780,1780,.19,.085,0,.24,this.buses.fx);
      else for(let i=0;i<4;i++)this.tone(2900-i*260,2020,.13,.047,.35,i*.085,this.buses.fx);
      for(let i=0;i<6;i++)this.audio._noise(.069,.05,"bandpass",1250,2,.5+i*.071);
    }
    state(playing){
      if(!playing){
        this.stopSpeech();this.pending.clear();
        for(const source of this.shots){source.stop();source.disconnect();}
        this.shots.clear();
        this.set(this.world.gain,0,.03);this.set(this.drive.gain,0,.03);this.set(this.echo.gain,0);
      }
      this.playing=playing;
    }
    // Attorno al motore (js/motore.js) resta solo il fruscio dell'aria, che cresce con la velocità.
    motor(speed){this.loop("turbo","noise",speed*speed*.03,.8,0,500+speed*1500,this.drive);}
    spatial(x,y){
      const dx=x-(this.x??x),dy=y-(this.y??y),d=Math.hypot(dx,dy);
      const side=dy*this.cos-dx*this.sin,front=dx*this.cos+dy*this.sin;
      const pan=side/Math.max(1,d)||0;
      return {d,pan,level:1/(1+(d/63)**2),front};
    }
    traffic(G,view,dt){
      const sources=[];
      for(const obj of [...G.traffic,...G.rivals,G.police]){
        if(!obj||obj.hidden||obj.parked)continue;
        const pos=this.spatial(obj.x,obj.y);
        if(pos.d<260)sources.push({...pos,obj});
      }
      sources.sort((a,b)=>a.d-b.d);
      const count=window.TAXI_TOUCH?3:7;
      for(let i=0;i<count;i++){
        const s=sources[i],id="traffic"+i;
        if(!s){this.loop(id,"rpm",0);this.cars[i]=null;continue;}
        const old=this.cars[i],type=view?.trafficType?.(s.obj);
        const doppler=old?.obj===s.obj?clamp(1+(old.d-s.d)/Math.max(dt,.025)/1250,.72,1.37):1;
        this.cars[i]=s;
        const wall=window.GameMap.collideBuildings((s.obj.x+this.x)/2,(s.obj.y+this.y)/2,.4);
        const volume=s.level*(wall ? .012 : .044);
        const engine=({bus:"bus",truck:"diesel",fire:"diesel",van:"diesel",sports:"sport",city:"city",hatch:"city"})[type]||"taxi-idle";
        const recorded=this.recorded(engine)?.length;
        this.bed(id,engine,volume,(recorded?1:kinds[type]||1)*(.70+(s.obj.speed||0)/118)*doppler,s.pan,wall?480:s.front<0?1020:4400,this.world,"rpm",-s.front/Math.max(1,s.d));
        if(s.obj.yield>1.5&&s.d<95&&this.nextHorn<this.time){
          this.sample("horn",.22*s.level,.85+i*.045,s.pan,"world");this.nextHorn=this.time+3;
        }
        if((type==="ambulance"||type==="fire") && s.d<145 && this.time>(this.sirenAt||0)){
          this.sirenAt=this.time+4.4;
          this.siren(type==="fire"?"fire":"ambulance",s.obj,doppler);
        }
      }
      const train=view?.rail?.debug?.cars?.[0];
      const tr=train?.parent?.visible?this.spatial(train.position.x,train.position.z):null;
      this.bed("train","rail",tr?.d<640 ? .27*(1-tr.d/640) : 0,1,tr?.pan||0,950);
      if(tr?.d<400&&this.time>(this.railAt||0)){
        this.railAt=this.time+.24;this.tone(212,67,.14,.054*(1-tr.d/400),tr.pan);
      }
      const bus=sources.find(s=>view?.trafficType?.(s.obj)==="bus"&&s.d<95&&s.obj.speed<2);
      if(bus&&this.stoppedBus!==bus.obj&&this.time>(this.nextBus||0)){
        this.effect("bus-air",.19,bus.obj,"world");this.nextBus=this.time+6;
      }
      this.stoppedBus=bus?.obj;
    }
    siren(kind,point,rate=1){
      if(this.effect("siren-"+kind,.35,point,"world",0,rate))return;
      const s=this.spatial(point.x,point.y);
      if(s.d<300)for(let k=0;k<2;k++)this.tone((660+k*220)*rate,(660+k*220)*rate,.46,.075*s.level,s.pan,k*.4,this.world,"triangle");
    }
    surface(G,M,view,dt,speed,foot){
      const r=M.nearestRoad(this.x,this.y);
      const bridge=!foot&&G.player.onBridge;
      const curb=r&&Math.abs(r.dist-r.w/2)<1.9;
      const off=!r||r.dist>r.w/2+5;
      const centre=M.pointInZTL(this.x,this.y);
      const snow=view?.weatherMode==="snow";
      const wet=view?.rain||0;
      if(!foot&&wet>.35&&speed>25&&this.time>(this.splash||0)){
        this.splash=this.time+1.6+Math.random()*4;
        if(!this.effect("splash",.24*wet))this.audio._noise(.32,.11*wet,"highpass",1540);
      }
      const type=snow?"neve":bridge?"ponte":M.nearZone(this.x,this.y,0)?"pavé":
        off?(this.park?"erba":"ghiaia"):centre?"porfido":"asfalto";
      this.ground=type;
      const [cut,spacing]=({neve:[420,4],ponte:[960,43],"pavé":[1750,3.6],erba:[900,4.7],ghiaia:[4100,2.4],porfido:[1320,2.9],asfalto:[730,0]})[type];
      if(curb&&!this.curb&&speed>18&&!foot)this.tone(126,39,.2,.13);
      this.curb=curb;
      this.bed("tires",off?"gravel-road":"tires",foot?0:Math.min(.22,speed*.0016),.84+speed*.002,0,cut+speed*2);
      this.bed("water","wet-road",foot?0:wet*Math.min(.13,speed*.0011),1,0,5400);
      this.step+=speed*dt;
      const every=foot?(speed>22?5.4:3.6):spacing;
      if(every&&this.step>every&&speed>.5){
        this.step%=every;
        this.side=-(this.side||1);
        const step=foot?.inside?"step-wood":snow?"step-snow":wet>.32?"step-wet":type==="erba"?"step-grass":type==="ghiaia"?"step-gravel":"step-stone";
        const airborne=foot&&G.run?.free?.jump;
        if(!airborne&&(!foot||!this.effect(step,speed>22?.26:.18))){
          this.tone((foot?158:105)+Math.random()*40,44,.089,foot ? .095 : .044,this.side*.17);
          this.audio._noise(.085,foot ? .072 : .035,"bandpass",cut*(.84+Math.random()*.4));
        }
        if(wet>.2)this.audio._noise(.16,.05*wet,"highpass",2200);
      }
      if(foot&&speed>22&&this.time>(this.breath||0)){
        this.breath=this.time+1.25;
        if(!this.effect("breath",.12))this.audio._noise(.38,.057,"bandpass",620);
      }
      const tunnel=view?.levels?.tunnelAt(this.x,this.y);
      this.set(this.echo.gain,tunnel ? .47 : centre ? .14 : 0,.14);
    }
    places(G,M,view,inside){
      const dist=(x,y)=>Math.hypot(x-this.x,y-this.y);
      let park=false;
      for(const [kind,poly] of M.parks){
        if(Math.abs(poly[0]-this.x)>900||Math.abs(poly[1]-this.y)>900)continue;
        if(M.pointInPoly(this.x,this.y,poly)){park=true;break;}
      }
      this.park=park;
      let stream=Infinity;
      for(const [name,kind,line] of M.waterways)for(let i=2;i<line.length;i+=2){
        if(Math.abs(line[i]-this.x)>430||Math.abs(line[i+1]-this.y)>430)continue;
        stream=Math.min(stream,M.segDist2(this.x,this.y,line[i-2],line[i-1],line[i],line[i+1]).d2);
      }
      const spot=M.locs.filter(l=>dist(l.x,l.y)<280).sort((a,b)=>dist(a.x,a.y)-dist(b.x,b.y))[0];
      const area=spot?.name||"";
      const stadium=/Stadio/.test(area),piazza=/Matteotti|Mercatovecchio|Libertà/.test(area);
      const birds=G.nightTint||inside?0:(park||/Giardino|Parco/.test(area) ? .28 : piazza ? .084 : .024)*(1-(view?.rain||0)*.8);
      this.loop("birds","birds",birds,.97);
      const boulevard=/Trieste/.test(G.player.streetName||"");
      this.bed("wind","wind",inside?0:boulevard ? .14 : park ? .11 : .04,1,0,1200+Math.sin(this.time)*240);
      if(park&&G.nightTint&&!inside&&this.time>(this.crickets||0)){
        this.crickets=this.time+1.6;
        for(let i=0;i<4;i++)this.tone(3980,4150,.095,.009,-.49,i*.14);
      }
      const market=/Mercato|Matteotti/.test(area)&&view?.marketOpen;
      this.bed("crowd",inside?"hall":market?"market":piazza?"square":"street",stadium?.46:inside?.17:piazza?.15:.07,1,0,stadium?7800:2500,this.world,"crowd");
      this.bed("river","stream",inside?0:.32*clamp(1-Math.min(Math.sqrt(stream),dist(8704,6899))/126),1,0,5000,this.world,"river");
      this.bed("station","station",/Stazione FS/.test(area)&&!inside?.16:0);
      this.bed("rain-field",view?.cockpit?"rain-cabin":"rain",view?.weatherMode==="snow"?0:.19*(view?.rain||0),1,0,6500);
      if(this.time>(this.localAt||0)){
        this.localAt=this.time+4+Math.random()*5;
        if(/Libertà|Duomo|Chiesa/.test(area)&&this.time>(this.bellAt||0)){
          this.bellAt=this.time+24;
          if(!this.effect("church",.19,null,"world"))for(const f of [440,660,887])this.tone(f,f-3,2.65,.04,-.48);
        }
        if(/Stazione FS/.test(area))this.talk("Attenzione. Treno regionale per Trieste, in partenza dal binario tre.",false,"station");
        if(/Ospedale/.test(area))this.tone(610,845,1.5,.034,.64);
        if(inside)this.effect("cups",.15,null,"world");
      }
      const bars=view?.bars?.BARS||[];
      let near=inside,range=inside?0:125;
      if(!inside)for(const bar of bars){
        const d=dist(bar.door?.x??bar.x,bar.door?.y??bar.y);
        if(d<range){near=bar;range=d;}
      }
      this.bar=near;this.barVolume=near?(inside?1:.47*(1-range/125)):0;
      this.bpm=near?94+near.name.length%9*5:110;
    }
    chatter(G,view){
      const call=G.call;
      if(call!==this.call){
        this.call=call;this.line=0;
        this.passenger=(G.run?.fares||0)+2;
        if(call?.pickup&&!call.story){
          this.tone(128,115,.32,.067,0,0,this.buses.fx);
          this.talk(`Centrale a Taxi ventiquattro, cliente a ${call.pickup.name}.`,false,"central");
        }
      }
      if(this.time-this.lastSpeech<5||this.utterance)return;
      if(call?.phase==="carrying"&&!call.story){
        const meter=Math.floor(call.rideTime/6);
        if(meter!==this.meter){this.meter=meter;this.audio.tick();}
        if(this.line===0&&call.rideTime>3){
          this.line++;this.talk("Mandi! Andiamo verso "+call.dest.name+".",false,"driver");return;
        }
        if(this.line===1&&call.rideTime>10){
          this.line++;this.talk(call.roughTime>1?"Pian, pian! Guarda che non siamo a Monza!":
            window.TaxiGame.save.rep>65?"Mi hanno parlato bene di lei. Si viaggia proprio comodi.":"Ce biele Udin! Guardi che bella luce oggi.",false,"passenger");return;
        }
        if(this.line===2&&call.rideTime>20){
          const s=this.spatial(call.dest.x,call.dest.y);
          this.line++;this.talk(s.d<320?
            "Mi lasci pure qui vicino, grazie.":s.front<0?"La destinazione è alle nostre spalle.":Math.abs(s.pan)<.3?"Ci stiamo avvicinando.":`La destinazione è sulla ${s.pan>0?"destra":"sinistra"}.`,false,"passenger");return;
        }
      }
    }
    update(G,view,dt){
      if(!this.playing||!G.player||dt<=0||G.modal)return;
      this.time+=dt;
      const p=G.player,foot=G.onFoot&&view?.foot,listener=foot||p,inside=foot?.inside;
      const dx=listener.x-this.x,dy=listener.y-this.y;
      this.x=listener.x;this.y=listener.y;
      this.cos=Math.cos(listener.angle);this.sin=Math.sin(listener.angle);
      const moved=Math.hypot(dx,dy);
      const speed=foot?(moved<8?Math.min(40,moved/dt||0):0):Math.abs(p.speed||0);
      const cabin=view?.cockpit&&!view?.windowOpen;
      const ride=G.run?.free?.ride,type=G.run?.free?.type;
      this.drivenEngine=ride==="car"?["bus","truck","fire","van","ambulance","pickup"].includes(type)?"diesel":["city","hatch"].includes(type)?"city":type==="sports"?"sport":"taxi":null;
      // Tesla, X-Trail e XPENG vanno a corrente (elenco in js/scelte.js), da taxi o prese in giro.
      const volt=ride==="car"?!!G.run.free.electric:!ride&&window.GttScelte.elettrica(window.GttScelte.taxi);if(volt)this.drivenEngine="electric";
      if(this.driving!==(!foot&&ride!=="bike") || G.run!==this.run){
        this.run=G.run;this.driving=!foot&&ride!=="bike";
        if(this.driving?volt:this.wasVolt){ // due note al posto del motorino d'avviamento
          this.wasVolt=this.driving;const [a,b]=this.driving?[587,880]:[880,587];this.tone(a,a,.16,.05,0,0,this.buses.engine);this.tone(b,b,.3,.05,0,.15,this.buses.engine);
        }else if(this.driving){
          this.wasVolt=false;
          if(!this.effect("ignition",.27,null,"engine"))this.sample("start",.26,1,0,"engine");
        }else if(!this.effect("engine-off",.23,null,"engine"))this.sample("off",.22,1,0,"engine");
        if(!this.effect("door-open",.22))this.sample("door",.22,1,-.7);
        if(!this.effect("door-close",.27,null,"fx",.48))this.sample("shut",.27,.99,-.7,"fx",.48);
        this.tone(1270,860,.061,.038,-.5,.67,this.buses.fx);
      }
      this.damage=Math.max(p.dmg||0,1-(G.run?.cond??100)/100);
      const aboard=G.call?.phase==="carrying";
      if(aboard!==!!this.aboard){
        this.aboard=aboard;
        this.sample("door",.22,1,.74);this.sample("shut",.27,.98,.74,"fx",1.33);
      }
      if((this.next-=dt)<=0){
        const elapsed=.067-this.next;this.next=.067;
        this.set(this.world.gain,inside ? .48 : cabin ? .61 : 1);
        this.set(this.outside.frequency,inside?1700:cabin?1450:16400);
        this.set(this.drive.gain,foot||ride==="bike"?0:cabin ? .74 : 1);
        this.set(this.radioFilter.frequency,foot?495:16000);
        this.set(this.audio.musicGain.gain,foot?(inside?0:.14*clamp(1-Math.hypot(p.x-foot.x,p.y-foot.y)/160)):.5,.15);
        if(this.time>=(this.zoneAt||0)){this.zoneAt=this.time+.44;this.places(G,window.GameMap,view,inside);}
        this.surface(G,window.GameMap,view,elapsed,speed,foot);
        const free=G.run?.free,fire=free?.fireAge;
        const site=free?.fireSite;
        const heat=site&&this.spatial(site.x,site.y);
        this.bed("fire","fire",heat&&free.stage>=4&&fire<38 ? .32*heat.level*(1-Math.max(0,fire-16)/22) : 0,1,heat?.pan||0,2400);
        this.bed("hose","hose",heat&&free.stage>=4&&fire>=16&&fire<38 ? .23*heat.level : 0,1,heat?.pan||0,4200);
        this.bed("bike","bike",free?.ride==="bike"&&speed>2?.24:0,.74+speed*.02,0,3150);
        this.bed("wash","hose",this.washEnd>this.time ? .19 : 0,1,0,4200);
        if(this.inAir&&!free?.jump&&foot)this.effect("land",.24);
        this.inAir=!!free?.jump;
        if(!this.down&&free?.down&&foot)this.effect("fall",.37);
        this.down=!!free?.down;
        this.traffic(G,view,elapsed);
        if(!inside)this.chatter(G,view);
        if(!foot&&p.vf< -3&&this.time>(this.reverse||0)){
          this.reverse=this.time+.78;this.tone(790,780,.23,.045,0,0,this.drive);
        }
        if(view?.signal!==this.blink){
          if((view?.signal||this.blink)&&!this.effect("blinker",.15))this.tone(view?.signal?960:690,310,.047,.085,0,0,this.buses.fx,"triangle");
          this.blink=view?.signal;
        }
        if(view?.signal&&this.time>(this.nextBlink||0)){
          this.nextBlink=this.time+.48;
          this.effect("blinker",.13);
        }
        if(!!view?.windowOpen!==!!this.glass){
          this.glass=view?.windowOpen;
          if(!this.effect("window",.18))this.tone(260,174,.53,.027,0,0,this.buses.fx,"sawtooth");
        }
        this.loop("air","noise",cabin ? .041 : 0,.9,0,690,this.drive);
      }
      if(this.bar&&this.time>this.beat){
        const k=this.beatIndex=(this.beatIndex||0)+1;
        this.beat=this.time+60/this.bpm;
        const note=[110,130.81,146.83,98][(k>>2)%4]*(1+this.bar.name.length%4*.06);
        const level=this.barVolume*levels.music**2;
        this.tone(112,38,.22,.21*level,0,0,this.world);
        this.tone(note,note,.37,.11*level,0,.08,this.world,"triangle");
        if(inside)this.tone(note*[3,4,5,6][k%4],note*4,.19,.05*level,.26,.23);
      }
    }
  }
  window.GttSoundscape=Soundscape;
})();
