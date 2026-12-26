// Periferia: che cosa c'è attorno alle case fuori dal centro. Tre parti:
// 1) carta del suolo (prato, asfalto dei cortili, ghiaia) letta dallo shader del terreno;
// 2) giardini con siepi, muretti, cancelli, vialetti, alberi; 3) misure delle case (lato strada, garage).
// Tutto è deterministico: stessa casa, stesso giardino. Le recinzioni sono decorative, senza collisioni.
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
import { piece } from "./pezzi3d.js?v=1";

const HOMES=new Set(["house","detached","semidetached_house","terrace","residential","bungalow"]);
export const SMALL=new Set(["hut","shed","garage","garages","carport","service","tomb","roof","greenhouse"]);
const WORKS=new Set(["industrial","warehouse","commercial","retail","office","supermarket","hospital","school","university","train_station","hangar","public","civic","government"]);

export function createSuburbs({T,M,mobile,areaOf}){
  const SPAN=mobile?1500:2100,SIZE=mobile?1024:2048,REACH=mobile?600:860;
  const uniforms={uYard:{value:null},uYardAt:{value:new T.Vector4(0,0,SPAN,0)}};
  const info=new Map();
  const hash=n=>{n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=Math.imul(n^(n>>>12),0x297a2d39);return (n^(n>>>15))>>>0;};
  // Casa unifamiliare fuori dal centro: orientamento, lato strada, garage, giardino. Il risultato resta in memoria.
  function home(b){
    if(info.has(b.i))return info.get(b.i);
    let result=null;
    const area=areaOf(b.flat),tall=(window.BUILDING_HEIGHTS?.[b.i]||0)*3;
    if(!M.pointInZTL(b.cx,b.cy)&&!SMALL.has(b.kind)&&!WORKS.has(b.kind)&&area>330&&area<3000&&tall<34&&(HOMES.has(b.kind)||b.kind==="yes")){
      let best=0,ux=1,uz=0;
      for(let i=0;i<b.flat.length;i+=2){
        const j=(i+2)%b.flat.length,dx=b.flat[j]-b.flat[i],dz=b.flat[j+1]-b.flat[i+1],l=Math.hypot(dx,dz);
        if(l>best){best=l;ux=dx/l;uz=dz/l;}
      }
      let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
      for(let i=0;i<b.flat.length;i+=2){
        const x=b.flat[i],z=b.flat[i+1],u=x*ux+z*uz,v=-x*uz+z*ux;
        u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
      }
      const cu=(u0+u1)/2,cv=(v0+v1)/2,cx=cu*ux-cv*uz,cz=cu*uz+cv*ux,road=M.nearestRoad(cx,cz);
      if(road&&road.dist<260){
        const rx=road.x-cx,rz=road.y-cz,edge=road.dist-road.w/2-8.5;
        // Il lato strada diventa l'asse "n"; "t" corre lungo la facciata.
        const sides=[[ux,uz,(u1-u0)/2,(v1-v0)/2],[-ux,-uz,(u1-u0)/2,(v1-v0)/2],[-uz,ux,(v1-v0)/2,(u1-u0)/2],[uz,-ux,(v1-v0)/2,(u1-u0)/2]];
        const [nx,nz,hn,ht]=sides.reduce((a,s)=>s[0]*rx+s[1]*rz>a[0]*rx+a[1]*rz?s:a);
        const seed=hash(b.i*7919+(b.seed|0)),front=Math.min(24,(nx*rx+nz*rz)-hn-road.w/2-9);
        result={b,seed,cx,cz,nx,nz,tx:-nz,tz:nx,hn,ht,front,side:7+seed%6,rear:11+(seed>>>3)%13,
          open:front>4&&edge>hn*.4,garage:ht>9&&(seed>>>5)%3!==0?((seed>>>7)&1?1:-1)*(ht-5.4):null,style:(seed>>>9)%5};
        result.gate=result.garage??(((seed>>>11)&1?1:-1)*ht*.35);
      }
    }
    info.set(b.i,result);return result;
  }
  const at=(h,t,n)=>[h.cx+h.tx*t+h.nx*n,h.cz+h.tz*t+h.nz*n];

  // ---------- carta del suolo ----------
  // Rosso = prato, verde = asfalto, blu = ghiaia; nero = lastre (la pavimentazione di sempre).
  let live=null,draft=null;
  const sheet=()=>{const c=document.createElement("canvas");c.width=c.height=SIZE;return c;};
  function* paint(x,z){
    draft??=sheet();
    const c=draft.getContext("2d"),k=SIZE/SPAN;let n=0;
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle="#ff0000";c.fillRect(0,0,SIZE,SIZE);
    c.setTransform(k,0,0,k,-(x-SPAN/2)*k,-(z-SPAN/2)*k);c.lineJoin="round";c.lineCap="round";
    const near=b=>Math.abs(b.cx-x)<SPAN/2+60&&Math.abs(b.cy-z)<SPAN/2+60;
    const outline=b=>{c.beginPath();for(let i=0;i<b.flat.length;i+=2)c.lineTo(b.flat[i],b.flat[i+1]);c.closePath();};
    // Piazzali e luoghi pubblici restano lastricati.
    for(const l of M.locs||[])if(/piazz|largo|stazione|ospedale|stadio|terminal|centro/i.test(l.name||"")&&Math.hypot(l.x-x,l.y-z)<SPAN){
      c.fillStyle="#000";c.beginPath();c.arc(l.x,l.y,75,0,7);c.fill();
    }
    const list=[];
    for(const b of M.buildings)if(near(b))list.push(b);
    yield;
    for(const b of list){
      if(++n%90===0)yield;
      if(SMALL.has(b.kind)||home(b))continue;
      const area=areaOf(b.flat),downtown=Math.hypot(b.cx-9300,b.cy-6400)<2300;
      outline(b);
      if(WORKS.has(b.kind)||area>3000){c.strokeStyle=downtown?"#000":"#00ff00";c.lineWidth=downtown?34:46;}
      else if(b.kind==="apartments"){c.strokeStyle="#00ff00";c.lineWidth=22;}
      else{c.strokeStyle=downtown?"#000":"#0000ff";c.lineWidth=downtown?22:9;}
      c.stroke();
    }
    for(const b of list){
      if(++n%90===0)yield;
      const h=home(b);if(!h)continue;
      outline(b);c.strokeStyle="#000";c.lineWidth=5.5;c.stroke();              // marciapiede di casa
      if(!h.open)continue;
      const paved=["#00ff00","#0000ff","#000"][h.seed%3],[ax,az]=at(h,h.gate,h.hn-1),[bx,bz]=at(h,h.gate,h.hn+h.front+7);
      c.strokeStyle=paved;c.lineWidth=h.garage!==null?9:4.5;c.beginPath();c.moveTo(ax,az);c.lineTo(bx,bz);c.stroke();
      if(h.garage!==null){ // vialetto pedonale fino al portone
        const [px,pz]=at(h,0,h.hn),[qx,qz]=at(h,0,h.hn+3.2),[rx,rz]=at(h,h.gate,h.hn+3.2);
        c.lineWidth=3.6;c.beginPath();c.moveTo(px,pz);c.lineTo(qx,qz);c.lineTo(rx,rz);c.stroke();
      }
    }
    draft.dataset.x=x;draft.dataset.z=z;
  }
  // Da chiamare quando la zona nuova entra in scena.
  function commit(x,z){
    if(!draft||+draft.dataset.x!==x||+draft.dataset.z!==z)return;
    [live,draft]=[draft,live];
    if(!uniforms.uYard.value){
      const t=new T.CanvasTexture(live);t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;t.flipY=false;uniforms.uYard.value=t;
    }
    const t=uniforms.uYard.value;t.image=live;t.needsUpdate=true;
    uniforms.uYardAt.value.set(x-SPAN/2,z-SPAN/2,SPAN,1);
  }

  // ---------- pannelli di recinzione, 6 unità l'uno ----------
  // Modelli di CASA (GTT-Prova-Blender/casa), già tinti: un elenco di colori per tipo.
  const LEN=6,WALL=["#cbbfa8","#b9ac98","#d8c9a8","#c7a98c"],IRON=["#2f3438","#3d5a4a","#4a3a30","#e2e0da"],WOOD=["#8a6240","#6e4a32","#a08058","#7a8a7a"];
  const of=(name,list)=>list.map(c=>piece(name,c));
  const panels={
    muretto:of("muretto",WALL),ringhiera:of("ringhiera",IRON),rete:of("rete",["#6a7a70","#8b9298"]),legno:of("legno",WOOD),cancello:of("cancello",IRON),pilastro:of("pilastro",WALL),
    cassetta:of("cassetta",["#a82c30","#3a4046"]),garage:of("garage",["#7d5a3c","#8d9499","#3f5a49","#e2ded4"]),comignolo:of("comignolo",["#d8cbb8","#c8a184","#b9ac98"]),antenna:of("antenna",["#ffffff"]),
    // Siepe: volume mosso con la trama delle foglie (stessa immagine degli alberi).
    siepe:[(()=>{
      const g=new T.BoxGeometry(LEN+.5,4.4,2.3,4,2,1).toNonIndexed(),p=g.attributes.position,uv=g.attributes.uv,c=new Float32Array(p.count*3);let seed=5;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=Math.sin(x*3.1+y*5.3+z*7.7)*.3,edge=y>1.5?.82:1;
        p.setXYZ(i,x,y+(y>0?n:0),z*edge+(z>0?n:-n)*.7);const k=.62+.34*(y/2.2+.4);c.set([k,k,k],i*3);
      }
      for(let i=0;i<p.count;i+=3){const cx=.42+.14*rnd(),cy=.44+.12*rnd(),a=rnd()*6.28;for(let k=0;k<3;k++)uv.setXY(i+k,(1+cx+.15*Math.cos(a+k*2.094))/3,cy+.15*Math.sin(a+k*2.094));}
      g.setAttribute("color",new T.BufferAttribute(c,3));g.computeVertexNormals();return g.translate(0,2.2,0);
    })()]
  };
  const tone=(name,k)=>panels[name][k%panels[name].length];
  // STILI: muretto + ringhiera, siepe, rete + siepe, legno, muretto + siepe.
  const STYLES=[["muretto","ringhiera"],["siepe"],["rete"],["legno"],["muretto","siepe"]];
  const homesNear=(x,z,r)=>M.buildings.filter(b=>!M.rebuilt(b.cx,b.cy)&&Math.abs(b.cx-x)<r&&Math.abs(b.cy-z)<r&&home(b)?.open).map(b=>home(b));
  // Passi carrai: punti in cui il cordolo si interrompe.
  function gates(x,z){
    const cells=new Map(),key=(a,b)=>Math.floor(a/24)*8192+Math.floor(b/24);
    for(const h of homesNear(x,z,REACH)){
      const [gx,gz]=at(h,h.gate,h.hn+h.front+9.5),k=key(gx,gz);
      if(!cells.has(k))cells.set(k,[]);cells.get(k).push([gx,gz]);
    }
    return (px,pz)=>{
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const g of cells.get(key(px+i*24,pz+j*24))||[])
        if(Math.hypot(g[0]-px,g[1]-pz)<7.5)return true;
      return false;
    };
  }
  // put(geometria, materiale, x,y,z, larghezza,altezza,profondità, yaw); plant(x,z,scala,cespuglio)
  function* gardens(x,z,covered,put,plant,mats,unit){
    const cells=new Map(),key=(a,b)=>Math.floor(a/40)*8192+Math.floor(b/40);
    const list=homesNear(x,z,REACH);
    for(const h of list){const k=key(h.cx,h.cz);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(h);}
    // Un punto già dentro al giardino di un vicino con indice minore non riceve una seconda recinzione.
    const taken=(px,pz,me)=>{
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const o of cells.get(key(px+i*40,pz+j*40))||[]){
        if(o===me)continue;
        const dx=px-o.cx,dz=pz-o.cz,t=dx*o.tx+dz*o.tz,n=dx*o.nx+dz*o.nz,pad=o.b.i<me.b.i?2:-3;
        if(Math.abs(t)<o.ht+o.side+pad&&n<o.hn+o.front+pad&&n>-o.hn-o.rear-pad)return true;
      }
      return false;
    };
    const free=(px,pz,r)=>!M.rebuilt(px,pz)&&!covered(px,pz,null,8.5)&&!M.collideBuildings(px,pz,r)&&Terrain.heightAt(px,pz)<=0;
    let n=0;
    for(const h of list){
      if(++n%5===0)yield;
      const style=STYLES[h.style],color=h.seed%4,T1=h.ht+h.side,N1=h.hn+h.front,N0=-h.hn-h.rear;
      const wide=h.garage!==null?5.2:3;
      const line=(t0,n0,t1,n1,front)=>{
        const len=Math.hypot(t1-t0,n1-n0),count=Math.max(1,Math.round(len/LEN)),dt=(t1-t0)/len,dn=(n1-n0)/len;
        const dx=h.tx*dt+h.nx*dn,dz=h.tz*dt+h.nz*dn,yaw=-Math.atan2(dz,dx),scale=len/count/LEN;
        for(let i=0;i<count;i++){
          const s=(i+.5)*len/count,t=t0+dt*s,v=n0+dn*s;
          if(front&&Math.abs(t-h.gate)<wide+LEN*scale*.5-.6)continue;
          const [px,pz]=at(h,t,v);
          if(!free(px,pz,1.2)||taken(px,pz,h))continue;
          const u=unit({muretto:"muretto",siepe:"siepe",rete:"rete",legno:"staccionata"}[style[0]],px,pz,yaw,{hx:LEN*scale/2});
          for(const part of front||h.style!==0?style:["muretto","ringhiera"]){
            const raised=style.length>1&&part==="siepe";
            put(tone(part,color),part==="siepe"?mats.hedge[color%mats.hedge.length]:mats.piece,px,raised?.9:0,pz,scale,1,raised?.72:1,yaw,part==="siepe",u);
          }
        }
      };
      line(-T1,N1,T1,N1,true);line(T1,N1,T1,N0,false);line(T1,N0,-T1,N0,false);line(-T1,N0,-T1,N1,false);
      // Cancello: pilastri, anta scorrevole socchiusa, cassetta postale.
      const yaw=-Math.atan2(h.tz,h.tx),[gx,gz]=at(h,h.gate,N1);
      if(free(gx,gz,1.2)&&!taken(gx,gz,h)){
        for(const e of [-1,1]){
          const [px,pz]=at(h,h.gate+e*wide,N1),u=unit("pilastro",px,pz,yaw);
          put(tone("pilastro",color),mats.piece,px,0,pz,1,1,1,yaw,true,u);
          if(e<0)put(tone("cassetta",color),mats.piece,px+h.nx*.55,0,pz+h.nz*.55,1,1,1,Math.atan2(h.nx,h.nz),false,u);
        }
        const slide=(h.seed>>>13)%3?wide*1.5:0,[px,pz]=at(h,h.gate+slide,N1-.7),g=unit("cancello",px,pz,yaw,{hx:wide});
        put(tone("cancello",color),mats.piece,px,0,pz,wide/3,1,1,yaw,false,g);
      }
      // Verde: alberi negli angoli, cespugli lungo i lati, un'aiuola davanti a casa.
      const spots=[[-T1+4,N0+4],[T1-4,N0+4],[0,N0+5],[-T1+4,N1-4.5],[T1-4,N1-4.5]],trees=1+h.seed%3;
      for(let i=0,made=0;i<5&&made<trees;i++){
        const [t,v]=spots[(i+h.seed)%5];if(Math.abs(t-h.gate)<wide+4&&v>0)continue;
        const [px,pz]=at(h,t,v);
        if(!free(px,pz,4)||taken(px,pz,h))continue;
        plant(px,pz,.5+((h.seed>>>(i+4))%5)*.08,false);made++;
      }
      for(let i=0;i<4;i++){
        const t=-h.ht+(i+.5)*h.ht/2;if(Math.abs(t)<3.4||Math.abs(t-h.gate)<wide+1.5)continue;
        const [px,pz]=at(h,t,h.hn+2.4);if(h.front>8&&free(px,pz,1.4))plant(px,pz,.15+((h.seed>>>i)%4)*.025,true);
      }
    }
  }
  return {uniforms,home,paint,commit,gates,gardens,panels:Object.values(panels).flat(),tone,at,REACH};
}
