// Motore del taxi: un solo quattro cilindri, calcolato all'avvio senza file. Ogni ciclo è una serie di scoppi con piccole
// differenze fra i cilindri, passata nelle risonanze dello scarico. Pochi giri di riferimento, in tiro e in rilascio,
// si sfumano uno nell'altro: così l'altezza segue i giri senza stonature né buchi nel ciclo.
(() => {
  const RATE=32000,IDLE=950;
  let REFS=[950,1500,2300,3500,5000];
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  // Ciclo perfetto: numero intero di giri e filtri già a regime (si gira due volte e si tiene la seconda).
  function render(rpm,load,seed=1){
    const cycle=RATE*120/rpm,cycles=Math.max(8,Math.round(1.5*RATE/cycle)),n=Math.round(cycles*cycle),out=new Float32Array(n),x=new Float32Array(n),grit=new Float32Array(n);
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const CYL=[1,.84,1.1,.92],step=n/(cycles*4);
    for(let k=0;k<cycles*4;k++){
      const at=(k+(rnd()-.5)*(load?.035:.06))*step,amp=CYL[k%4]*(1+(rnd()-.5)*(load?.16:.3)),rise=.00042*RATE,len=Math.min(n,.03*RATE);
      for(let i=0;i<len;i++){
        const j=((Math.round(at)+i)%n+n)%n,t=i/rise;
        x[j]+=amp*t*Math.exp(1-t);grit[j]+=amp*Math.exp(-i/(.0045*RATE))*(rnd()*2-1);
      }
    }
    // Fruscio meccanico continuo: riempie lo spazio fra uno scoppio e l'altro.
    const hum=new Float32Array(n);for(let i=0;i<n;i++)hum[i]=rnd()*2-1;
    // Risonanze: collettore, marmitta, cassa. [frequenza, larghezza, livello in rilascio, in tiro]
    const RES=[[88,1.6,.42,.42],[176,2.6,.75,.8],[330,3,1.15,1.3],[620,1.6,.75,1.35],[1250,1.6,.3,.85],[2400,1.4,.08,.3]];
    const run=(src,f,q,g)=>{
      const w=2*Math.PI*f/RATE,al=Math.sin(w)/(2*q),a0=1+al,b=al/a0,a1=-2*Math.cos(w)/a0,a2=(1-al)/a0;let x1=0,x2=0,y1=0,y2=0;
      for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++){const v=src[i],y=b*(v-x2)-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=y;if(pass)out[i]+=y*g;}
    };
    for(const [f,q,a,b] of RES)run(x,f,q,load?b:a);
    run(hum,150,.7,.5);run(hum,480,.6,.24);run(hum,1500,.6,.07);run(grit,420,.8,load?.42:.22);run(grit,1700,.9,load?.2:.07);
    let e=0;for(let i=0;i<n;i++)e+=out[i]*out[i];e=.16/Math.sqrt(e/n||1);
    const drive=load?1.7:1.1;e=e||1;let r=0;
    for(let i=0;i<n;i++){out[i]=Math.tanh(out[i]*e*drive*2);r+=out[i]*out[i];}
    r=.1/Math.sqrt(r/n||1);let mean=0;for(let i=0;i<n;i++)mean+=out[i]/n;for(let i=0;i<n;i++)out[i]=(out[i]-mean)*r;
    return out;
  }
  // Auto elettrica: tre giri di due secondi che si ripetono senza scatti (solo frequenze intere). Li usa anche Unreal (strumenti/suoni.js).
  // sibilo: motore e inverter; corpo: rotolamento e ingranaggi; avas: l'avviso per i pedoni alle basse velocità.
  function renderElettrico(kind,rate=RATE){
    const n=rate*2,out=new Float32Array(n),PI2=2*Math.PI;
    const NOTE={sibilo:[[640,1],[643,.55],[1280,.34],[1600,.26],[1607,.16],[2560,.09],[3200,.05]],corpo:[[62,1],[93,.8],[124,.55],[187,.4],[310,.22],[437,.12]],avas:[[196,.8],[294,1],[297,.5],[392,.45],[588,.16]]}[kind];
    let seed=11;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(const [i,[f,a]] of NOTE.entries())for(let k=0;k<n;k++){const t=k/rate;out[k]+=a*Math.sin(PI2*f*t+i*1.7+(kind==="sibilo"?.35*Math.sin(PI2*5*t):0));}
    if(kind==="corpo"){ // rotolamento: rumore morbido, circolare
      const w=new Float32Array(n);let y=0;for(let k=0;k<n;k++)w[k]=rnd()*2-1;for(let p=0;p<2;p++)for(let k=0;k<n;k++){y+=.06*(w[k]-y);if(p)out[k]+=y*5;}
    }
    if(kind==="avas")for(let k=0;k<n;k++)out[k]*=.8+.2*Math.sin(PI2*2*k/rate);
    let r=0;for(let k=0;k<n;k++)r+=out[k]*out[k];r=.1/Math.sqrt(r/n);for(let k=0;k<n;k++)out[k]*=r;
    return out;
  }
  class Engine{
    constructor(ctx,to){
      if(window.TAXI_TOUCH)REFS=[950,1900,3700]; // sul telefono meno strati
      this.c=ctx;this.rpm=IDLE;this.gear=0;this.held=1;this.cut=0;this.load=0;this.last=0;this.voices=[];
      this.low=ctx.createBiquadFilter();this.low.type="lowpass";this.low.frequency.value=900;this.low.Q.value=.4;
      this.out=ctx.createGain();this.out.gain.value=0;this.low.connect(this.out).connect(to);this.bus=to;
      // Un ciclo per volta, per non fermare il gioco.
      const jobs=REFS.flatMap((r,i)=>[0,1].map(l=>[r,l,i]));
      const next=()=>{
        const job=jobs.shift();if(!job)return;
        const [ref,load,i]=job,data=render(ref,load,7+i*13+load),b=ctx.createBuffer(1,data.length,RATE);b.getChannelData(0).set(data);
        const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(this.low);s.start();
        this.voices.push({s,g,ref,load,i});setTimeout(next,12);
      };
      setTimeout(next,0);
    }
    electric(v,throttle,on){
      const c=this.c,t=c.currentTime,set=(p,x,k)=>p.setTargetAtTime(x,t,k);
      if(on&&!this.volt){
        this.volt={};
        for(const kind of ["sibilo","corpo","avas"]){
          const data=renderElettrico(kind),b=c.createBuffer(1,data.length,RATE),s=c.createBufferSource(),g=c.createGain();b.getChannelData(0).set(data);
          s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(this.bus);s.start();this.volt[kind]={s,g};
        }
      }
      if(!this.volt)return;
      const m=clamp(v*7),frena=!throttle&&v>.07,q=this.volt,L=this.load;
      set(q.sibilo.g.gain,on?m*(.10+.30*L+(frena?.13:0))*(1-.25*v):0,.07);set(q.sibilo.s.playbackRate,.32+2.1*Math.min(1.2,v),.05);
      set(q.corpo.g.gain,on?m*(.12+.32*v+.12*L):0,.08);set(q.corpo.s.playbackRate,.7+1.1*Math.min(1.2,v),.06);
      set(q.avas.g.gain,on?.13*clamp(1-v/.26)*(.45+.55*m):0,.12);set(q.avas.s.playbackRate,.9+1.5*Math.min(.3,v),.08);
    }
    // v: velocità 0..1 rispetto alla massima. kind: taxi, city, diesel, sport, electric.
    update(v,throttle,on,{kind="taxi",damage=0,fis=null}={}){
      const c=this.c,t=c.currentTime,dt=clamp(t-this.last,0,.1);this.last=t;if(!(dt>0))return;
      const volt=kind==="electric";this.electric(v,throttle,on&&volt);
      if(volt)on=false; // il quattro cilindri tace
      // Tre rapporti lunghi: l'auto del gioco accelera in fretta e cinque cambiate al secondo suonavano finte.
      const TOP=[.36,.72,1.5],at=g=>5200*v/TOP[g];
      this.held+=dt;this.cut=Math.max(0,this.cut-dt);
      if(fis){this.gear=fis.marcia-1;this.cut=fis.cambio>0?.05:0;} // guida realistica: marce e giri veri
      else if(this.gear>2)this.gear=2;
      if(!fis&&this.held>.45){
        if(this.gear<2&&at(this.gear)>(throttle?4700:3000)){this.gear++;this.held=0;this.cut=.16;}
        else if(this.gear>0&&at(this.gear-1)<(throttle?3300:2100)){this.gear--;this.held=0;}
      }
      const slip=throttle?IDLE+950*(1-clamp(v/.2)):IDLE,goal=clamp(fis?fis.giri*.78+180:Math.max(at(this.gear),slip),IDLE,5600);
      this.rpm+=(goal-this.rpm)*(1-Math.exp(-dt*(goal>this.rpm?8:6)));
      this.load+=((throttle&&!this.cut?1:0)-this.load)*(1-Math.exp(-dt*(throttle?12:7)));
      const wobble=1+.006*Math.sin(t*5.3)+.004*Math.sin(t*12.7),tune=kind==="diesel"?.78:kind==="sport"?1.2:kind==="city"?1.12:1,rpm=this.rpm*wobble*tune;
      let i=0;while(i<REFS.length-2&&rpm>REFS[i+1])i++;
      const mix=clamp(Math.log(rpm/REFS[i])/Math.log(REFS[i+1]/REFS[i]));
      const set=(p,x,k)=>p.setTargetAtTime(x,t,k);
      for(const n of this.voices){
        const near=n.i===i?Math.cos(mix*Math.PI/2):n.i===i+1?Math.sin(mix*Math.PI/2):0;
        set(n.g.gain,near*(n.load?Math.sin(this.load*Math.PI/2):Math.cos(this.load*Math.PI/2)),.03);
        set(n.s.playbackRate,clamp(rpm/n.ref,.4,2.5),.025);
      }
      // Motore rovinato: ogni tanto perde un colpo.
      const miss=damage>.45&&Math.sin(t*7.1)*Math.sin(t*11.3)>.6?.45:1,r=(this.rpm-IDLE)/4750;
      set(this.low.frequency,(kind==="diesel"?650:kind==="sport"?1250:850)+r*1900+this.load*1500,.06);
      set(this.out.gain,on?(.15+.1*r+.11*this.load)*miss:0,on?.05:.03);
    }
  }
  window.GttEngine=Engine;window.GttEngine.render=render;window.GttEngine.renderElettrico=renderElettrico;
})();
