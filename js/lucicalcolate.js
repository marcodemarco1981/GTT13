// Luce notturna precalcolata (solo Extreme, computer): vetrine, finestre, insegne e lampioni illuminano davvero
// muri, portici e strada, con ombre e rimbalzi. I dati escono da tools/luci, divisi in riquadri di 72 metri.
// Una griglia 3D dà colore e direzione della luce a qualsiasi oggetto, anche mobile; una mappa più fine serve il terreno.
// Le texture coprono una finestra di 6x6 riquadri attorno alla telecamera e si ripetono all'infinito: quando ci si
// sposta si sostituiscono solo i riquadri usciti dalla finestra, senza ricaricare gli altri.
export function createBakedLight({T,terrain,mobile,renderer,changed}){
  // Stessi valori di tools/luci/calcola-luci.mjs.
  const TILE=216,W=6,N=60,NY=26,CELL=3.6,Y0=-2,G=256,SPAN=TILE*W,DIR="assets/textures/luce/";
  const FADE0=400,FADE1=510; // la finestra arriva almeno a 518 unità dalla telecamera
  const tex3=(data,nx,ny,nz,rgbe)=>{
    const t=new T.Data3DTexture(data,nx,ny,nz);
    t.format=rgbe?T.RGBFormat:T.RGBAFormat;t.type=rgbe?T.UnsignedInt5999Type:T.UnsignedByteType;
    t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapR=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;
    t.unpackAlignment=4;t.needsUpdate=true;return t;
  };
  const tex2=(data,n)=>{
    const t=new T.DataTexture(data,n,n,T.RGBFormat,T.UnsignedInt5999Type);
    t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=T.RepeatWrapping;t.unpackAlignment=4;t.needsUpdate=true;return t;
  };
  const empty=tex3(new Uint8Array(4),1,1,1,false),flat=tex2(new Uint32Array(1),1);
  // uBake: telecamera x, z, peso (0 = spento), non usato. L'alfa della direzione vale 0 dove la luce non è calcolata.
  const u={uBake:{value:new T.Vector4()},tBakeColor:{value:empty},tBakeDir:{value:empty},tBakeGround:{value:flat}};
  let tiles=null,index=null,weight=0,failed=false,on=false,blank=null,ready=false,cx=null,cz=null;
  // slots: riquadro assegnato a ogni posto della finestra; full: posti che sulla scheda grafica contengono luce.
  const slots=new Array(W*W).fill(null),full=new Array(W*W).fill(false),queue=[];
  const wrap=i=>((i%W)+W)%W,place=s=>wrap(s.tx)+W*wrap(s.tz),at=new T.Vector3(),at2=new T.Vector2();
  const known=(x,z)=>!!tiles&&tiles.has(x+"_"+z);
  const maps=["tBakeColor","tBakeDir","tBakeGround"];

  function allocate(){
    u.tBakeColor.value=tex3(new Uint32Array(N*W*NY*N*W),N*W,NY,N*W,true);
    u.tBakeDir.value=tex3(new Uint8Array(N*W*NY*N*W*4),N*W,NY,N*W,false);
    u.tBakeGround.value=tex2(new Uint32Array(G*W*G*W),G*W);
    for(const k of maps)renderer.initTexture(u[k].value);
    blank={color:new Uint32Array(N*NY*N),dir:new Uint8Array(N*NY*N*4),ground:new Uint32Array(G*G)};
    ready=true;
  }
  function free(){
    for(const k of maps)u[k].value.dispose();
    u.tBakeColor.value=u.tBakeDir.value=empty;u.tBakeGround.value=flat;
    slots.fill(null);full.fill(false);queue.length=0;ready=false;cx=null;
  }
  // Un riquadro vicino a una zona senza dati sfuma invece di finire di netto.
  function edge(tx,tz){
    const miss=[];for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)if((i||j)&&!known(tx+i,tz+j))miss.push([i*TILE,j*TILE]);
    const a=new Uint8Array(N*N);
    for(let z=0;z<N;z++)for(let x=0;x<N;x++){
      const px=(x+.5)*CELL,pz=(z+.5)*CELL;let d=1e9;
      for(const [mx,mz] of miss)d=Math.min(d,Math.hypot(Math.max(mx-px,0,px-mx-TILE),Math.max(mz-pz,0,pz-mz-TILE)));
      const k=Math.min(1,Math.max(0,(d-6)/80));a[z*N+x]=255*k*k*(3-2*k);
    }
    return a;
  }
  // Scaricamento e decodifica in un processo separato: sul ciclo del gioco farebbero scattare l'immagine.
  function work({N,NY,G}){
    onmessage=async({data:{id,url,alpha}})=>{
      try{
        const r=await fetch(url);if(!r.ok)throw Error("luce "+r.status);
        const b=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),n=N*NY*N,g=G*G,o=n*7;
        if(b.length!==o+g*4)throw Error("luce: dimensione inattesa");
        const undo=(from,len,row)=>{for(let i=1;i<len;i++)if(i%row)b[from+i]+=b[from+i-1];};
        for(let q=0;q<7;q++)undo(n*q,n,N);
        for(let q=0;q<4;q++)undo(o+g*q,g,G);
        const color=new Uint32Array(n),dir=new Uint8Array(n*4),ground=new Uint32Array(g);
        for(let i=0;i<n;i++){
          color[i]=(b[i+n*3]<<27|b[i+n*2]<<21|b[i+n]<<12|b[i]<<3)>>>0;
          for(let q=0;q<3;q++)dir[i*4+q]=Math.round(b[i+n*(4+q)]*255/31);
          dir[i*4+3]=alpha[(i/(N*NY)|0)*N+i%N];
        }
        for(let i=0;i<g;i++)ground[i]=(b[o+i+g*3]<<27|b[o+i+g*2]<<20|b[o+i+g]<<11|b[o+i]<<2)>>>0;
        postMessage({id,color,dir,ground},[color.buffer,dir.buffer,ground.buffer]);
      }catch(e){postMessage({id,error:String(e)});}
    };
  }
  let worker=null,jobs=0;const waiting=new Map();
  function decode(tx,tz){
    if(!worker){
      worker=new Worker(URL.createObjectURL(new Blob(["("+work+")("+JSON.stringify({N,NY,G})+")"],{type:"text/javascript"})));
      worker.onmessage=({data})=>{const w=waiting.get(data.id);waiting.delete(data.id);data.error?w[1](Error(data.error)):w[0](data);};
      worker.onerror=e=>{for(const w of waiting.values())w[1](Error(e.message||"processo luce"));waiting.clear();};
    }
    return new Promise((ok,no)=>{const id=++jobs;waiting.set(id,[ok,no]);
      worker.postMessage({id,url:new URL(DIR+tx+"_"+tz+".luce",document.baseURI).href,alpha:edge(tx,tz)});});
  }
  function upload(s,d){
    const c=tex3(d.color,N,NY,N,true),e=tex3(d.dir,N,NY,N,false),g=tex2(d.ground,G),x=wrap(s.tx),z=wrap(s.tz);
    renderer.copyTextureToTexture(c,u.tBakeColor.value,null,at.set(x*N,0,z*N));
    renderer.copyTextureToTexture(e,u.tBakeDir.value,null,at);
    renderer.copyTextureToTexture(g,u.tBakeGround.value,null,at2.set(x*G,z*G));
    c.dispose();e.dispose();g.dispose();
  }
  function stream(x,z){
    // la finestra si sposta solo oltre un margine, così avanti e indietro sul confine non la fa oscillare
    if(cx===null||Math.abs(x/TILE-cx)>.6)cx=Math.round(x/TILE);
    if(cz===null||Math.abs(z/TILE-cz)>.6)cz=Math.round(z/TILE);
    for(let j=0;j<W;j++)for(let i=0;i<W;i++){
      const tx=cx-W/2+i,tz=cz-W/2+j,key=tx+"_"+tz,k=wrap(tx)+W*wrap(tz);
      if(slots[k]?.key===key)continue;
      const slot=slots[k]={key,tx,tz,state:known(tx,tz)?"attesa":"vuoto"};
      if(full[k])queue.unshift({slot,data:blank}); // via la luce del riquadro precedente
      if(slot.state==="vuoto")continue;
      decode(tx,tz).then(data=>{if(slots[k]===slot)queue.push({slot,data,light:true});})
        .catch(e=>{slot.state="errore";console.warn("Luce precalcolata, riquadro "+key+":",e);});
    }
    // un caricamento per fotogramma: nessuno scatto
    for(let q;(q=queue.shift());){
      const k=place(q.slot);
      if(slots[k]!==q.slot)continue;
      upload(q.slot,q.data);full[k]=!!q.light;if(q.light)q.slot.state="pronto";
      break;
    }
    // se manca un riquadro vicino (primo avvio, teletrasporto) la luce aspetta e poi entra in dissolvenza
    let some=false;
    for(const s of slots){
      const d=Math.max(Math.abs((s.tx+.5)*TILE-x),Math.abs((s.tz+.5)*TILE-z))-TILE/2;
      if(d>300)continue;
      if(s.state==="attesa"||s.state==="vuoto"&&full[place(s)])return false;
      if(s.state==="pronto")some=true;
    }
    return some;
  }
  const DECL=`
uniform vec4 uBake;uniform highp sampler3D tBakeColor;uniform highp sampler3D tBakeDir;uniform highp sampler2D tBakeGround;
${terrain.glsl().replaceAll("hillH","bakeHill")}
vec3 bakeFrom(vec3 flux,vec3 d,vec3 n){
  float f=clamp(length(d),.001,.97),q=.5+.5*dot(n,d/f),p=1.+2.*f,a=(1.-f)/(1.+f);
  return flux*.25*(a+(1.-a)*(p+1.)*pow(max(q,0.),p));
}
`;
  function patch(material,shader){
    const f=shader.fragmentShader,end="#include <lights_fragment_end>";
    const leaf=material.isMeshLambertMaterial;
    if(mobile||!(leaf||material.isMeshStandardMaterial)||!f.includes(end)||f.includes("uBake;"))return;
    Object.assign(shader.uniforms,u);
    shader.fragmentShader=DECL+f.replace(end,end+`
if(uBake.z>0.){
  mat3 toWorld=transpose(mat3(viewMatrix));
  vec3 bw=cameraPosition-toWorld*vViewPosition;vec2 away=abs(bw.xz-uBake.xy);
  float k=uBake.z*(1.-smoothstep(${FADE0}.,${FADE1}.,max(away.x,away.y)))*(1.-smoothstep(72.,88.,bw.y));
  if(k>0.){
    vec3 bn=toWorld*normal,bg=toWorld*nonPerturbedNormal,cell=bw+bg*2.1;
    cell=vec3(cell.x/${SPAN}.,(cell.y+${(CELL/2-Y0).toFixed(2)})/${(NY*CELL).toFixed(1)},cell.z/${SPAN}.);
    vec4 bd=textureLod(tBakeDir,cell,0.);k*=bd.a;
    if(k>0.){
      vec3 flux=textureLod(tBakeColor,cell,0.).rgb;bd.xyz=bd.xyz*2.-1.;
      ${leaf?"vec3 lit=flux*.16;":`vec3 lit=bakeFrom(flux,bd.xyz,bn);
      float up=smoothstep(.7,.9,bg.y);
      if(up>0.){
        // Terreno e pavimenti: ombre e aloni nitidi dalla mappa fine; il rilievo della pietra continua a modularli.
        up*=1.-smoothstep(2.2,4.5,bw.y-bakeHill(bw.xz));
        float relief=clamp(dot(lit,vec3(1.))/max(dot(bakeFrom(flux,bd.xyz,vec3(0.,1.,0.)),vec3(1.)),1e-4),.25,1.9);
        lit=mix(lit,textureLod(tBakeGround,bw.xz/${SPAN}.,0.).rgb*relief,up);
      }`}
      // La luce diffusa uniforme di prima lascia il posto a quella vera.
      reflectedLight.indirectDiffuse*=1.-.5*k;
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*lit*(.3183*k${leaf?"":"*(1.-.6*metalnessFactor)"});
      ${leaf?"":`float gloss=1.-roughnessFactor,bdl=max(length(bd.xyz),.01);vec3 bv=normalize(toWorld*vViewPosition);
      reflectedLight.indirectSpecular+=flux*(.32*k*bdl*pow(clamp(dot(reflect(-bv,bn),bd.xyz/bdl),0.,1.),mix(3.,70.,gloss*gloss))
        *mix(.3,3.,gloss)*mix(1.,7.,up*smoothstep(.62,.42,roughnessFactor)) // pietra bagnata
        *(.04+.4*metalnessFactor+.8*gloss*pow(1.-clamp(dot(bv,bn),0.,1.),5.)));`}
    }
  }
}`);
  }
  return {patch,uniforms:u,
    // enabled: Extreme, all'aperto; dusk: 0 di giorno, 1 di notte
    update(enabled,x,z,dusk,dt){
      if(mobile||failed)return;
      const want=enabled&&dusk>.01;
      if(want&&!index)index=fetch(DIR+"zone.json").then(r=>r.ok?r.json():Promise.reject(Error("zone "+r.status)))
        .then(l=>{tiles=new Set(l);}).catch(e=>{failed=true;console.warn("Luce precalcolata non disponibile:",e);});
      let goal=0;
      if(want&&tiles){
        let near=false;const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE);
        for(let j=-3;j<4&&!near;j++)for(let i=-3;i<4&&!near;i++)near=known(tx+i,tz+j);
        if(near&&!ready)allocate();
        if(ready){
          if(near&&stream(x,z))goal=dusk;
          if(!near&&weight===0)free();
        }
      }
      weight=dt>0?weight+Math.sign(goal-weight)*Math.min(Math.abs(goal-weight),dt*1.2):goal;
      u.uBake.value.set(x,z,weight,0);
      const now=weight>.5;if(now!==on){on=now;changed?.();}
    },
    get active(){return on;},
    get slots(){return slots;},
    // le chiazze disegnate a terra spariscono dove c'è la luce vera
    covers:(x,z)=>on&&known(Math.floor(x/TILE),Math.floor(z/TILE))
  };
}
