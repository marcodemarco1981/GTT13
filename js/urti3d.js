// Urti con l'arredo urbano. Ogni oggetto ha un tipo: sotto una certa velocità è solido e ferma il taxi,
// poi cade, e ad alta velocità viene scaraventato via. Quello che è a terra si schiaccia passandoci sopra.
// Gli oggetti sono istanze nei batch della città: qui si aggiornano solo le matrici di quelli in movimento.
// Misure in unità di gioco (3 = 1 m); velocità: 100 = circa 108 km/h sul tachimetro.
const FAR=1e9;
export const KINDS={
  // hx, hz: mezzo ingombro; h: altezza; cade: velocità che lo abbatte; vola: velocità che lo lancia;
  // freno: velocità persa; danno: impatto sulla carrozzeria (0 = nessuno).
  lampione:{hx:.5,hz:.5,h:22,cade:58,vola:125,freno:.26,danno:60,power:.2,color:"#565e64",suono:"hit"},
  semaforo:{hx:.7,hz:.7,h:21,cade:52,vola:115,freno:.24,danno:60,power:.22,color:"#3a4146",suono:"hit"},
  palina:{hx:.4,hz:.4,h:15,cade:30,vola:85,freno:.1,danno:30,power:.35,color:"#d98a33",suono:"hit"},
  pensilina:{hx:6,hz:2.6,h:12,cade:64,vola:140,freno:.38,danno:85,power:.16,color:"#a8d3dc",suono:"glass"},
  panchina:{hx:3.5,hz:1.2,h:5,cade:20,vola:60,freno:.12,danno:34,power:.55,color:"#8a5f3c",suono:"hit"},
  cestino:{hx:.95,hz:.95,h:4.2,cade:7,vola:34,freno:.03,danno:0,power:.85,color:"#38604a",suono:"hit"},
  dissuasore:{hx:.45,hz:.45,h:3.6,cade:44,vola:95,freno:.16,danno:45,power:.42,color:"#5b6267",suono:"hit"},
  rastrelliera:{hx:4.6,hz:1.6,h:2.6,cade:26,vola:70,freno:.12,danno:30,power:.5,color:"#8b9298",suono:"hit"},
  fontanella:{hx:.9,hz:.9,h:4,cade:62,vola:135,freno:.3,danno:70,power:.25,color:"#b8ad9c",suono:"rubble"},
  fioriera:{hx:2.2,hz:2.2,h:3,cade:42,vola:105,freno:.24,danno:52,power:.35,color:"#a89a80",suono:"rubble"},
  siepe:{hx:3,hz:1.1,h:4.4,cade:16,vola:74,freno:.1,danno:0,power:.4,color:"#4f7a38",suono:null},
  rete:{hx:3,hz:.2,h:4,cade:10,vola:58,freno:.05,danno:0,power:.5,color:"#5a6a60",suono:"hit"},
  staccionata:{hx:3,hz:.3,h:4,cade:14,vola:52,freno:.07,danno:18,power:.6,color:"#8a6240",suono:"hit"},
  muretto:{hx:3,hz:.4,h:4.2,cade:66,vola:150,freno:.42,danno:80,power:.22,color:"#cbbfa8",suono:"rubble"},
  cancello:{hx:3,hz:.3,h:4,cade:24,vola:80,freno:.1,danno:26,power:.45,color:"#3b4247",suono:"hit",varco:true},
  pilastro:{hx:.6,hz:.6,h:5.4,cade:60,vola:130,freno:.3,danno:70,power:.25,color:"#cfc4b0",suono:"rubble"},
  alberello:{hx:.6,hz:.6,h:16,cade:92,vola:FAR,freno:.42,danno:90,power:.1,color:"#4c6f38",suono:"rubble"},
  cespuglio:{hx:.8,hz:.8,h:2.4,cade:9,vola:48,freno:.03,danno:0,power:.5,color:"#5b7f3f",suono:null},
  albero:{hx:.8,hz:.8,h:26,cade:FAR,vola:FAR,freno:0,danno:0,power:0,color:"#6d5a44",suono:"rubble"},
  monumento:{hx:3,hz:3,h:10,cade:FAR,vola:FAR,freno:0,danno:0,power:0,color:"#b8ad9c",suono:"rubble"}
};
export function createCrash({THREE:T,G,game,fx,props,lampPools,lampsChanged}){
  const CELL=40,grid=new Map(),active=new Set(),flying=[],memory=new Map();
  const key=(x,z)=>Math.floor(x/CELL)*8192+Math.floor(z/CELL);
  const body=new T.Matrix4(),part=new T.Matrix4(),shift=new T.Matrix4(),quat=new T.Quaternion(),turn=new T.Quaternion(),one=new T.Vector3(1,1,1),scale=new T.Vector3(),pos=new T.Vector3(),UP=new T.Vector3(0,1,0);
  let run=null,soundAt=0;
  const mobile=!!window.TAXI_TOUCH;
  // Crea la scheda di un oggetto; le parti si aggiungono quando i batch vengono costruiti.
  function unit(kind,x,z,yaw,more={}){
    const k=KINDS[kind];
    const a={kind,x,z,yaw,parts:[],hx:k.hx,hz:k.hz,h:k.h,state:0,theta:0,id:kind+Math.round(x*2)+","+Math.round(z*2),...more};
    props.push(a);return a;
  }
  // Volumi fissi fuori dalla costruzione a zone (distributori, chioschi): solidi e basta.
  const statics=[];
  function fixed(x,z,yaw,hx,hz){const a={kind:"monumento",x,z,yaw,parts:[],hx,hz,h:10,state:0,theta:0};statics.push(a);const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(a);}
  const id=a=>a.id; // posizione d'origine: resta valida anche dopo il volo
  function write(a,flat=1){
    // Caduta: ruota attorno alla base. Volo: ruota attorno al baricentro.
    quat.setFromAxisAngle(a.axis,a.theta);turn.setFromAxisAngle(UP,a.yaw);
    const c=a.state===2||a.thrown?a.h*.42:0;
    pos.set(a.x,(a.y||0)+c,a.z);scale.set(1,1,1);
    body.compose(pos,quat,one);if(c)body.multiply(shift.makeTranslation(0,-c,0));
    body.multiply(part.makeRotationFromQuaternion(turn));
    if(flat!==1){ // schiacciato: si appiattisce in verticale, nel mondo
      const e=body.elements;for(const i of [1,5,9])e[i]*=flat;e[13]=.12+(e[13])*flat;
    }
    for(const {batch,index,local} of a.parts){
      batch.setMatrixAt(index,flat===0?part.makeScale(0,0,0):part.multiplyMatrices(body,local));
      batch.instanceMatrix.needsUpdate=true;
    }
  }
  function remember(a){memory.set(id(a),{x:a.x,z:a.z,y:a.y||0,theta:a.theta,axis:a.axis.clone(),state:a.state,flat:a.flat,thrown:a.thrown});}
  // Nuova zona in scena: indice spaziale, e ciò che è già stato abbattuto resta a terra.
  function index(){
    grid.clear();active.clear();
    for(const a of statics){const k=key(a.x,a.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(a);}
    for(const a of props){
      const k=key(a.x,a.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(a);
      const m=memory.get(id(a));
      if(m){a.home={x:a.x,z:a.z};a.pool=a.lamp!=null?[lampPools[a.lamp],lampPools[a.lamp+1]]:null;Object.assign(a,m,{axis:m.axis.clone(),state:3});write(a,m.flat??1);if(a.lamp!=null)lampPools[a.lamp]=lampPools[a.lamp+1]=1e6;}
    }
  }
  function* around(x,z,r=12){
    const n=Math.ceil(r/CELL);
    for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const l=grid.get(key(x+i*CELL,z+j*CELL));if(l)yield* l;}
  }
  function sound(k,x,z,loud){
    const now=performance.now();if(now-soundAt<70)return;soundAt=now;
    if(!k.suono||!game.audio.mix?.effect(k.suono,Math.min(.5,.14+loud*.003),{x,y:z}))game.audio.thud(Math.min(.8,.2+loud*.004));
  }
  function knock(a,vx,vz,speed,force=false){
    const k=KINDS[a.kind];if(a.state||k.cade===FAR)return false;
    a.home={x:a.x,z:a.z};a.pool=a.lamp!=null?[lampPools[a.lamp],lampPools[a.lamp+1]]:null;
    G.scars?.(a.x,a.z,a.id);
    const l=Math.hypot(vx,vz)||1,dx=vx/l,dz=vz/l;
    a.axis=new T.Vector3(dz,0,-dx).normalize();           // l'oggetto cade nel verso dell'urto
    if(speed>=k.vola||force){
      a.state=2;a.thrown=true;
      const p=k.power*(.8+Math.random()*.4);
      a.vx=vx*p+(Math.random()-.5)*14;a.vz=vz*p+(Math.random()-.5)*14;a.vy=Math.min(74,speed*(.2+k.power*.55));a.y=0;
      a.spin=(2+Math.random()*3)*Math.min(3,speed/60)/(1+a.h*.06);
    }else{a.state=1;a.omega=Math.min(4.5,speed*.05/(1+a.h*.05));}
    active.add(a);
    if(a.lamp!=null){lampPools[a.lamp]=lampPools[a.lamp+1]=1e6;lampsChanged();}
    const n=Math.min(mobile?6:16,3+speed/14);
    if(k.color)fx.emitDebris(a.x,1.5,a.z,Math.round(n),k.color,dx,dz,26+speed*.25,k.suono!=="glass");
    if(["hit"].includes(k.suono))fx.emitSparks(a.x,2,a.z,mobile?3:7,dx,dz,30);
    if(k.suono==="rubble")fx.emitSmoke(a.x,1.5,a.z,{size:3,grow:3,life:1,up:6,spread:9,color:"#b9ad9a",opacity:.45});
    sound(k,a.x,a.z,speed);
    return true;
  }
  // Sagoma del veicolo contro l'ingombro dell'oggetto, nel riferimento del veicolo.
  function touches(a,x,z,c,s,hl,hw){
    const dx=a.x-x,dz=a.z-z;if(Math.abs(dx)>hl+9||Math.abs(dz)>hl+9)return false;
    const rc=Math.cos(a.yaw)*c-Math.sin(a.yaw)*s,rs=Math.sin(a.yaw)*c+Math.cos(a.yaw)*s;
    const ex=Math.abs(a.hx*rc)+Math.abs(a.hz*rs),ez=Math.abs(a.hx*rs)+Math.abs(a.hz*rc);
    return Math.abs(dx*c+dz*s)<hl+ex&&Math.abs(dz*c-dx*s)<hw+ez;
  }
  function crush(a,speed){
    const k=KINDS[a.kind];
    a.flat=a.flat===undefined||a.flat===1?.34:0;
    write(a,a.flat);remember(a);
    fx.emitDebris(a.x,1,a.z,mobile?4:9,k.color,0,0,22+speed*.1,true);sound(k,a.x,a.z,24);
    G.camera.shake=Math.max(G.camera.shake,1.2);
  }
  function step(dt,movers=[]){
    if(G.run!==run){run=G.run;memory.clear();active.clear();}
    if(G.state!=="playing"||!dt)return;
    dt=Math.min(dt,.05);
    const p=G.player,cycling=G.run?.free?.ride==="bike",[len]=window.GttMobility.own(G),reach=Math.max(9.4,len-1);
    if(!G.onFoot&&!(p.lift>2)&&p.speed>4){
      const c=Math.cos(p.angle),s=Math.sin(p.angle);let lost=0,hard=null;
      for(const a of around(p.x,p.y,reach+8)){
        if(a.state===2||a.flat===0)continue;
        const k=KINDS[a.kind];
        if(!touches(a,p.x,p.y,c,s,cycling?2:reach,cycling?.8:a.state?3.6:4.1))continue;
        if(a.state===3){if(!cycling&&p.speed>8&&!(a.coolUntil>performance.now())){a.coolUntil=performance.now()+900;crush(a,p.speed);}continue;}
        if(a.state===1)continue;
        const speed=cycling?p.speed*.35:p.speed;
        if(speed<k.cade)continue;
        knock(a,p.vx,p.vy,speed);lost=Math.max(lost,k.freno);if(k.danno&&(!hard||k.danno>hard.k.danno))hard={k,a};
      }
      if(lost){const f=1-lost*Math.min(1,.55+40/Math.max(40,p.speed));p.vx*=f;p.vy*=f;p.speed*=f;G.camera.shake=Math.max(G.camera.shake,1+lost*9);}
      if(hard&&p.speed>30)game.carCrash?.({impact:Math.min(150,hard.k.danno*(.5+p.speed/160)),x:hard.a.x,y:hard.a.z,what:hard.a.kind});
    }
    // Le auto spinte via travolgono a loro volta quello che incontrano.
    for(const m of movers){
      const sp=Math.hypot(m.vx||0,m.vz||0);if(sp<18)continue;
      const c=Math.cos(m.yaw),s=-Math.sin(m.yaw);
      for(const a of around(m.x,m.z)){if(!a.state&&sp>=KINDS[a.kind].cade*.8&&touches(a,m.x,m.z,c,s,9.4,4))knock(a,m.vx,m.vz,sp);}
    }
    for(const a of active){
      if(a.state===1){
        a.omega+=dt*(5+17*Math.sin(Math.min(1.5,a.theta)))/(1+a.h*.03);a.theta+=a.omega*dt;
        const end=Math.PI/2-Math.min(.25,a.hz/Math.max(2,a.h));
        if(a.theta>=end){
          a.theta=end;
          if(a.omega>1.1&&!a.bounced){a.bounced=true;a.omega*=-.22;}
          else{a.state=3;active.delete(a);if(a.h>10){fx.emitSmoke(a.x+a.axis.z*-a.h*.5,1,a.z+a.axis.x*a.h*.5,{size:4,grow:3,life:1,up:4,spread:14,color:"#b5ab9c",opacity:.4});sound(KINDS[a.kind],a.x,a.z,50);}remember(a);}
        }
      }else{
        a.vy-=97*dt;a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.theta+=a.spin*dt;
        const wall=GameMap.collideBuildings(a.x,a.z,1);
        if(wall&&a.y<14){a.x+=wall.nx*wall.push;a.z+=wall.ny*wall.push;const vn=a.vx*wall.nx+a.vz*wall.ny;if(vn<0){a.vx-=vn*wall.nx*1.35;a.vz-=vn*wall.ny*1.35;}}
        const low=-a.h*.42+Math.min(a.hx,a.hz)+.1;
        if(a.y<low){
          a.y=low;
          if(Math.abs(a.vy)>14)sound(KINDS[a.kind],a.x,a.z,30);
          a.vy*=-.3;a.vx*=.5;a.vz*=.5;a.spin*=.5;
          if(a.vy<4&&Math.hypot(a.vx,a.vz)<6){
            a.theta=Math.PI/2*Math.max(1,Math.round(a.theta/(Math.PI/2))|1);a.state=3;active.delete(a);remember(a);
            const k=key(a.x,a.z);if(!grid.has(k))grid.set(k,[]);if(!grid.get(k).includes(a))grid.get(k).push(a);
          }
        }
      }
      write(a);
    }
    fly(dt);
  }
  // Solidità a bassa velocità. "walker": a piedi tutto ciò che è in piedi fa da ostacolo, tranne i cancelli.
  function solid(x,z,r,walker=false){
    const speed=walker?0:G.player.speed;let best=null;
    for(const a of around(x,z,walker?6:12)){
      const k=KINDS[a.kind];
      if(a.state||(!walker&&speed>=k.cade)||walker&&(k.varco||a.kind==="cespuglio"))continue;
      const dx=x-a.x,dz=z-a.z;if(Math.abs(dx)>14||Math.abs(dz)>14)continue;
      const c=Math.cos(a.yaw),s=Math.sin(a.yaw),lx=dx*c-dz*s,lz=dx*s+dz*c;
      const qx=Math.max(-a.hx,Math.min(a.hx,lx)),qz=Math.max(-a.hz,Math.min(a.hz,lz));
      let nx=lx-qx,nz=lz-qz,d=Math.hypot(nx,nz),push;
      if(d>1e-5){if(d>=r)continue;push=r-d;nx/=d;nz/=d;}
      else{const ox=a.hx-Math.abs(lx),oz=a.hz-Math.abs(lz);if(ox<oz){nx=lx<0?-1:1;nz=0;push=r+ox;}else{nx=0;nz=lz<0?-1:1;push=r+oz;}}
      if(!best||push>best.push)best={nx:nx*c+nz*s,ny:-nx*s+nz*c,push,k:.85};
    }
    return best;
  }
  function blast(x,z,radius){
    for(const a of around(x,z,radius)){
      const dx=a.x-x,dz=a.z-z,d=Math.hypot(dx,dz);if(d>radius||a.state||a.scudo)continue;
      const f=1-d/radius;knock(a,dx/(d||1)*150*f,dz/(d||1)*150*f,170*f,f>.45);
    }
  }
  // Per il fuoco delle molotov: oggetti che bruciano, crollo e cenere.
  const BURNS=new Set(["siepe","staccionata","cespuglio","alberello","panchina","cestino"]);
  function flammable(x,z,r){const out=[];for(const a of around(x,z,r))if(!a.state&&!a.burning&&BURNS.has(a.kind)&&Math.hypot(a.x-x,a.z-z)<r)out.push(a);return out;}
  function char(a){const t=Math.random()*6.28;a.burning=false;knock(a,Math.cos(t)*9,Math.sin(t)*9,Math.min(20,KINDS[a.kind].cade));}
  function ash(a){if(a.state===3&&a.flat===undefined)crush(a,0);}
  // Coni, transenne e cartelli dei cantieri: istanze singole, senza scheda.
  const m4=new T.Matrix4();
  function loose(batches){
    const p=G.player;if(G.state!=="playing"||G.onFoot||p.lift>2||p.speed<9)return;
    const c=Math.cos(p.angle),s=Math.sin(p.angle);
    for(const mesh of batches){
      const e=mesh.instanceMatrix.array;
      for(let i=0;i<mesh.count;i++){
        const o=i*16,dx=e[o+12]-p.x,dz=e[o+14]-p.y;
        if(dx*dx+dz*dz>150||e[o+13]<.9&&Math.hypot(e[o+4],e[o+5],e[o+6])<.5)continue;
        if(Math.abs(dx*c+dz*s)>10||Math.abs(dz*c-dx*s)>4.6||flying.some(f=>f.mesh===mesh&&f.i===i))continue;
        const f={mesh,i,pos:new T.Vector3(),quat:new T.Quaternion(),scale:new T.Vector3(),v:new T.Vector3(p.vx*.7+(Math.random()-.5)*24,Math.min(60,10+p.speed*.35),p.vy*.7+(Math.random()-.5)*24),axis:new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),w:4+Math.random()*6,t:0};
        mesh.getMatrixAt(i,m4);m4.decompose(f.pos,f.quat,f.scale);flying.push(f);
        sound({suono:"hit"},f.pos.x,f.pos.z,p.speed*.5);
      }
    }
  }
  function fly(dt){
    for(let n=flying.length-1;n>=0;n--){
      const f=flying[n];f.t+=dt;
      if(f.i>=f.mesh.count||f.t>7){flying.splice(n,1);continue;}
      f.v.y-=97*dt;f.pos.addScaledVector(f.v,dt);
      const low=Math.min(f.scale.x,f.scale.y,f.scale.z)*.5+.25;
      if(f.pos.y<low){f.pos.y=low;f.v.y*=-.32;f.v.x*=.55;f.v.z*=.55;f.w*=.5;}
      else f.quat.premultiply(turn.setFromAxisAngle(f.axis,f.w*dt));
      f.mesh.setMatrixAt(f.i,m4.compose(f.pos,f.quat,f.scale));f.mesh.instanceMatrix.needsUpdate=true;
    }
  }
  const resetLoose=()=>{flying.length=0;};
  // Oggetti in piedi attorno a un punto, per js/usa3d.js.
  function near(x,z,r){const out=[];for(const a of around(x,z,r))if(!out.includes(a)&&Math.abs(a.x-x)<r&&Math.abs(a.z-z)<r)out.push(a);return out;}
  // Rimesso al suo posto dagli operai (js/cantieri3d.js).
  function restore(name){
    memory.delete(name);
    const a=props.find(p=>p.id===name);if(!a||!a.state)return;
    active.delete(a);Object.assign(a,{x:a.home.x,z:a.home.z,y:0,theta:0,state:0,thrown:false,bounced:false,burning:false,flat:undefined,vx:0,vz:0,vy:0});
    write(a,1);
    if(a.lamp!=null&&a.pool){[lampPools[a.lamp],lampPools[a.lamp+1]]=a.pool;lampsChanged();}
  }
  return {near,restore,unit,fixed,flammable,char,ash,index,step,solid,blast,loose,resetLoose,get moving(){return active.size+flying.length;}};
}
