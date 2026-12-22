// Arredo degli interni dei locali: bottiglie, bicchieri, tavoli con clienti seduti, finestre sulla via, lavagna, macchina del caffè.
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
export function createDecor({THREE:T,mat,box,createPersonFigure}){
  const mobile=!!window.TAXI_TOUCH,V=(x,y)=>new T.Vector2(x,y);
  const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!["position","normal"].includes(k))g.deleteAttribute(k);
    const col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([col.r,col.g,col.b],i*3);g.setAttribute("color",new T.BufferAttribute(a,3));return g;};
  // Quattro forme di bottiglia: vino, spumante, liquore basso, distillato alto. Etichetta e capsula per vertice.
  const lathe=p=>new T.LatheGeometry(p.map(([r,y])=>V(r,y)),mobile?8:12);
  const SHAPES=[
    {p:[[0,0],[.52,0],[.54,.1],[.54,2.3],[.44,2.75],[.19,3.15],[.18,4],[.22,4.02],[.22,4.2],[0,4.2]],label:[.555,.7,1.25],cap:[.2,3.5,.72]},
    {p:[[0,0],[.6,0],[.62,.1],[.62,1.9],[.5,2.6],[.24,3.3],[.2,3.95],[.28,4],[.26,4.35],[0,4.4]],label:[.635,.6,1.1],cap:[.27,3.35,1.05]},
    {p:[[0,0],[.68,0],[.7,.1],[.7,1.7],[.55,2],[.22,2.2],[.2,2.75],[.27,2.77],[.27,3.1],[0,3.1]],label:[.715,.4,1.05],cap:[.28,2.72,.4]},
    {p:[[0,0],[.46,0],[.48,.1],[.48,2.9],[.3,3.2],[.2,3.35],[.2,3.8],[.25,3.82],[.25,4.15],[0,4.15]],label:[.495,.8,1.6],cap:[.26,3.75,.42]}
  ];
  const glassColor=[["#1f3a26","#17301f","#3a1f16"],["#16301c","#2c3a1c"],["#7a4316","#8f5a1c","#5e2b16"],["#cfdcdc","#b9ccc8","#7f9ea0"]];
  const labels=["#efe6cf","#e6d6a8","#d8cdb8","#b8342c","#1f4a5e","#f4f0e4"],caps=["#8f2a2a","#c9a04a","#23262a","#2f5a3a"];
  const bottleMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:.08,envMapIntensity:.8});
  const bottleGeo=new Map();
  function bottleGeometry(n){
    const s=n%4,c=Math.floor(n/4)%glassColor[s].length,l=Math.floor(n/7)%labels.length,k=Math.floor(n/3)%caps.length,key=[s,c,l,k].join();
    if(!bottleGeo.has(key)){
      const d=SHAPES[s],[lr,ly,lh]=d.label,[cr,cy,ch]=d.cap;
      bottleGeo.set(key,mergeGeometries([paint(lathe(d.p),glassColor[s][c]),paint(new T.CylinderGeometry(lr,lr,lh,mobile?8:12,1,true).translate(0,ly+lh/2,0),labels[l]),
        paint(new T.CylinderGeometry(lr+.005,lr+.005,.12,mobile?8:12,1,true).translate(0,ly+lh*.72,0),"#8a6a34"),paint(new T.CylinderGeometry(cr,cr,ch,8).translate(0,cy+ch/2,0),caps[k])]));
    }
    return bottleGeo.get(key);
  }
  // Raccoglie le bottiglie di un locale e le disegna a gruppi di forma uguale.
  function shelf(){
    const groups=new Map();
    return {
      add(x,y,z,n,s=1){const g=bottleGeometry(n%84);if(!groups.has(g))groups.set(g,[]);groups.get(g).push([x,y,z,s,n]);},
      build(parent){
        const o=new T.Object3D();
        for(const [g,list] of groups){
          const m=new T.InstancedMesh(g,bottleMat,list.length);
          list.forEach(([x,y,z,s,n],i)=>{o.position.set(x,y,z);o.rotation.y=(n%9-4)*.09;o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix);});
          m.computeBoundingSphere();parent.add(m);
        }
      }
    };
  }
  // Bicchieri trasparenti con la bevanda dentro. Origine sul piano d'appoggio.
  const clear=new T.MeshStandardMaterial({color:"#eef6f8",transparent:true,opacity:.15,roughness:.04,metalness:.1,side:T.DoubleSide,depthWrite:false});
  const GLASS={
    calice:{shell:[[0,.02],[.5,.02],[.5,.07],[.07,.1],[.06,1],[.3,1.15],[.55,1.6],[.56,2],[.44,2.55]],fill:[[0,1.12],[.28,1.16],[.5,1.55],[.52,1.8],[0,1.8]]},
    tumbler:{shell:[[0,.05],[.5,.05],[.62,1.7],[.58,1.7],[.47,.14]],fill:[[0,.14],[.46,.14],[.55,1.25],[0,1.25]]},
    boccale:{shell:[[0,.05],[.58,.05],[.66,.3],[.66,2.1],[.6,2.1],[.6,.25]],fill:[[0,.22],[.58,.22],[.59,1.75],[0,1.75]]}
  };
  const shells=Object.fromEntries(Object.entries(GLASS).map(([k,d])=>[k,lathe(d.shell)])),fills=Object.fromEntries(Object.entries(GLASS).map(([k,d])=>[k,lathe(d.fill)]));
  const liquid=new Map();
  function glass(color){
    const kind=/7a1f2b|e9e2cf/.test(color)?"calice":/e0a53a|c98a3a|d7a14a/.test(color)?"boccale":"tumbler";
    if(!liquid.has(color))liquid.set(color,new T.MeshStandardMaterial({color,roughness:.12,emissive:color,emissiveIntensity:.18}));
    const g=new T.Group(),shell=new T.Mesh(shells[kind],clear);shell.renderOrder=2;
    g.add(new T.Mesh(fills[kind],liquid.get(color)),shell);
    if(kind==="boccale"){const foam=new T.Mesh(new T.CylinderGeometry(.6,.59,.3,12),foamMat);foam.position.y=1.88;g.add(foam);}
    return g;
  }
  const foamMat=new T.MeshStandardMaterial({color:"#fbf6e6",roughness:.9});

  // Pannelli di legno per il banco e i muri: doghe con venature.
  function panelMap(base,dark){
    const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");let s=91;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
    for(let i=0;i<8;i++){
      const v=r()*16-8;x.fillStyle=`rgb(${base[0]+v},${base[1]+v*.8},${base[2]+v*.6})`;x.fillRect(i*32,0,32,256);
      for(let k=0;k<26;k++){x.fillStyle=`rgba(${dark},${.05+r()*.12})`;x.fillRect(i*32+r()*32,0,1+r()*1.5,256);}
      x.fillStyle="rgba(10,5,2,.6)";x.fillRect(i*32,0,2,256);x.fillStyle="rgba(255,230,190,.14)";x.fillRect(i*32+2,0,1,256);
    }
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
  }
  const panels=panelMap([134,88,54],"40,20,8");
  // La via fuori dalla finestra, di giorno o di sera.
  function street(night,seed){
    const c=document.createElement("canvas");c.width=512;c.height=384;const x=c.getContext("2d");let s=seed*977+13;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
    const sky=x.createLinearGradient(0,0,0,250);sky.addColorStop(0,night?"#141a34":"#8fc0e4");sky.addColorStop(1,night?"#4a3a55":"#e6eef0");x.fillStyle=sky;x.fillRect(0,0,512,384);
    let px=-20;const walls=["#d9b98c","#c98f6b","#e3d3b0","#b8c0b0","#d8a27a","#cfc3ae"];
    while(px<512){
      const w=80+r()*70,h=150+r()*95,y=292-h;
      x.fillStyle=walls[r()*6|0];x.globalAlpha=1;x.fillRect(px,y,w,h);if(night){x.fillStyle="rgba(14,16,40,.62)";x.fillRect(px,y,w,h);}
      x.fillStyle=night?"#3a2230":"#a5543c";x.fillRect(px-3,y-9,w+6,10);
      for(let wy=y+18;wy<250;wy+=42)for(let wx=px+13;wx<px+w-20;wx+=31){
        x.fillStyle=night?(r()<.5?"#ffce7a":"#20263c"):"#40586a";x.fillRect(wx,wy,15,22);x.fillStyle=night?"#241c22":"#4f6a4d";x.fillRect(wx-5,wy,4,22);x.fillRect(wx+16,wy,4,22);
      }
      px+=w;
    }
    x.fillStyle=night?"#2b2832":"#a89a90";x.fillRect(0,290,512,94);
    for(let i=0;i<60;i++){x.fillStyle=night?"rgba(0,0,0,.2)":"rgba(80,60,50,.22)";x.fillRect((i%12)*44+(i/12|0)%2*20,292+(i/12|0)*19,42,1);}
    for(let i=0;i<4;i++){const q=40+r()*430,hh=52+r()*12;x.fillStyle=["#2f3d52","#7a3a34","#4d5a3c","#8a7048"][i];x.fillRect(q,318-hh*.72,16,hh*.45);x.fillStyle=night?"#6a5044":"#d9a889";x.beginPath();x.arc(q+8,318-hh*.8,6,0,7);x.fill();x.fillStyle="#22252c";x.fillRect(q+2,318-hh*.28,5,hh*.34);x.fillRect(q+9,318-hh*.28,5,hh*.34);}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
  }
  function window3(g,side,z,seed){
    const pane=new T.Mesh(new T.PlaneGeometry(11,11),new T.MeshBasicMaterial({color:"#c9ccd0"}));
    pane.position.set(side*30.45,16.5,z);pane.rotation.y=-side*Math.PI/2;g.add(pane);
    const frame=mat("#e9dfca",{roughness:.7});
    for(const [dz,dy,w,h] of [[0,5.8,12.6,.8],[0,-5.8,13.6,.9],[-6,0,.8,12],[6,0,.8,12],[0,0,.4,11],[0,1.8,11,.4]])box(g,frame,side*30.25,16.5+dy,z+dz,.7,h,w);
    const cloth=mat("#b98a5e",{roughness:.95,side:T.DoubleSide});
    for(const e of [-1,1])for(let i=0;i<4;i++)box(g,cloth,side*(29.7-(i%2)*.25),16,z+e*(6.7-i*.62),.3,13.6,.62);
    box(g,mat("#6b4a2c"),side*29.7,23.2,z,.4,.4,16);
    return {pane,seed};
  }
  function blackboard(g,bar,side,z){
    const c=document.createElement("canvas");c.width=384;c.height=512;const x=c.getContext("2d");
    x.fillStyle="#23302a";x.fillRect(0,0,384,512);for(let i=0;i<40;i++){x.fillStyle="rgba(255,255,255,.025)";x.fillRect(Math.random()*384,Math.random()*512,120,8);}
    x.fillStyle="#f4efdf";x.textAlign="center";x.font="italic bold 40px Georgia";x.fillText("Oggi",192,62);x.fillRect(110,78,164,2);
    x.font="25px Georgia";
    (bar.menu||[]).slice(0,6).forEach((m,i)=>{x.textAlign="left";x.fillStyle=i%3?"#f4efdf":"#ffd98a";const n=m.label.length>20?m.label.slice(0,19)+"…":m.label;x.fillText(n,28,132+i*58);x.textAlign="right";x.fillText("€ "+m.price.toFixed(2).replace(".",","),358,158+i*58);});
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    box(g,mat("#6b4a2c"),side*30.4,17,z,.4,14.6,11);
    const m=new T.Mesh(new T.PlaneGeometry(10,13.4),new T.MeshStandardMaterial({map:t,roughness:.95,emissive:"#ffffff",emissiveMap:t,emissiveIntensity:.22}));m.position.set(side*30.12,17,z);m.rotation.y=-side*Math.PI/2;g.add(m);
  }
  function espresso(g,x,y,z){
    const steel=mat("#b9c0c4",{metalness:.55,roughness:.42}),dark=mat("#1d2023",{roughness:.4});
    box(g,steel,x,y+1.9,z,6.2,2.6,3);box(g,steel,x,y+3.9,z-.2,6.4,1.1,3.3);box(g,dark,x,y+.4,z+.2,6,.6,3.2);box(g,mat("#8f2a22",{roughness:.3}),x,y+3.9,z+1.5,6.4,.35,.08);
    for(const dx of [-1.6,1.6]){
      const head=new T.Mesh(new T.CylinderGeometry(.55,.55,.6,12),steel);head.position.set(x+dx,y+2.5,z+1.8);g.add(head);
      const handle=box(g,dark,x+dx,y+2.2,z+2.9,.3,.3,1.6);handle.rotation.x=.12;
      for(const e of [-.3,.3]){const cup=new T.Mesh(cupGeo,cupMat);cup.position.set(x+dx+e*1.2,y+.72,z+1.7);g.add(cup);}
    }
    for(let i=0;i<10;i++){const cup=new T.Mesh(cupGeo,cupMat);cup.position.set(x-2.5+i%5*1.25,y+4.48,z-.9+(i/5|0)*1.2);g.add(cup);}
  }
  const cupGeo=lathe([[0,0],[.26,0],[.42,.55],[.38,.55],[.22,.07],[0,.07]]),cupMat=mat("#f7f4ea",{roughness:.25});
  const chairGeo=(()=>{
    const p=[new T.BoxGeometry(2.6,.32,2.6).translate(0,3.1,0),new T.BoxGeometry(.28,.7,2.4).translate(1.25,6.2,0),new T.BoxGeometry(.24,.5,2.4).translate(1.2,4.9,0)];
    for(const x of [-1.1,1.15])for(const z of [-1.1,1.1])p.push(new T.BoxGeometry(.28,x>0?6.6:3.1,.28).translate(x,x>0?3.3:1.55,z));
    return mergeGeometries(p.map(q=>q.toNonIndexed()));
  })();
  // Tavolo con sedie, clienti e qualcosa da bere.
  function table(g,x,z,seed,out,{furniture=true,cloth=null}={}){
    const top=6.35;
    if(furniture){
      const wood=mat(cloth||["#7a5230","#8a6238","#5f3f26"][seed%3],{roughness:.55});
      const m=new T.Mesh(new T.CylinderGeometry(3,3,.38,24),wood);m.position.set(x,top,z);m.castShadow=true;g.add(m);
      box(g,mat("#2b2522"),x,3.2,z,.55,6.3,.55);const b=new T.Mesh(new T.CylinderGeometry(1.5,1.7,.3,16),mat("#2b2522"));b.position.set(x,.2,z);g.add(b);
    }
    const seats=[[0,1],[Math.PI,1],[Math.PI/2,0]],people=[];
    seats.forEach(([a,must],i)=>{
      const cx=x+Math.cos(a)*4.1,cz=z+Math.sin(a)*4.1;
      if(furniture){const c=new T.Mesh(chairGeo,chairMat);c.position.set(cx,0,cz);c.rotation.y=-a;c.castShadow=true;g.add(c);}
      if(!must||mobile&&i)return;
      const fig=createPersonFigure({model:(seed*5+i*3+1)%14,canSit:true});
      fig.position.set(cx,.1,cz);fig.rotation.y=-a+Math.PI;fig.userData.sit=1;fig.userData.rider=true;g.add(fig);
      const gl=glass(["#7a1f2b","#ff8a2a","#e0a53a","#e9e2cf"][(seed+i)%4]);gl.scale.setScalar(.72);gl.position.set(x+Math.cos(a)*1.7,top+.2,z+Math.sin(a)*1.7+.5);g.add(gl);
      people.push({fig,phase:seed*1.3+i*2.4,gl,home:gl.position.clone()});
    });
    if(!mobile){const plate=new T.Mesh(new T.CylinderGeometry(1,.8,.14,18),cupMat);plate.position.set(x,top+.26,z);g.add(plate);
      for(let i=0;i<4;i++){const s=new T.Mesh(new T.SphereGeometry(.24,8,6),mat(["#6b7a2c","#c9a25a","#a8382c"][i%3]));s.position.set(x+Math.cos(i*1.6)*.45,top+.45,z+Math.sin(i*1.6)*.45);g.add(s);}}
    out.push(...people);
  }
  const chairMat=mat("#6a4427",{roughness:.65});
  function plant(g,x,z){
    const pot=new T.Mesh(new T.CylinderGeometry(1.7,1.25,3,14),mat("#a8573a",{roughness:.85}));pot.position.set(x,1.5,z);g.add(pot);
    const leaf=mat("#3f7040",{roughness:.8,side:T.DoubleSide});
    for(let i=0;i<13;i++){const m=new T.Mesh(leafGeo,leaf);m.position.set(x,2.9,z);m.rotation.set(0,i*2.4,.35+(i%4)*.24,"YXZ");m.scale.setScalar(.8+(i%3)*.22);g.add(m);}
  }
  const leafGeo=(()=>{const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(1,2.6,0,6);s.quadraticCurveTo(-1,2.6,0,0);const g=new T.ShapeGeometry(s,5),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setZ(i,-y*y*.035);}g.computeVertexNormals();return g;})();
  function furnish(g,bar,seats){
    const seed=[...bar.id].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7),people=[],views=[];
    const free=!seats.length;
    for(const [i,q] of (free?[[-20.5,13.5],[21,14],[-21,2.5],[21.5,3]]:seats).slice(0,mobile?2:4).entries())table(g,q[0],q[1],seed+i*11,people,{furniture:free});
    if(bar.name!=="Al Fagiano")views.push(window3(g,-1,-8,seed)); // lì la parete è del fagiano
    if(!bar.venue||free)views.push(window3(g,1,-9,seed+5));else blackboard(g,bar,1,-9);
    if(!bar.venue)blackboard(g,bar,1,6.5);
    if(bar.id!=="torriani"&&bar.kind!=="kebab"&&bar.id!=="love")espresso(g,14.2,11.15,-2.2);
    plant(g,-27.5,-14.5);plant(g,27.5,-15);
    let lit=null;
    return {people,
      // Fuori dalle finestre: giorno o sera secondo l'ora di gioco.
      light(night){if(lit===night)return;lit=night;for(const v of views){v.pane.material.map?.dispose();v.pane.material.map=street(night,v.seed);v.pane.material.color.set(night?"#b8b0b8":"#ffffff");v.pane.material.needsUpdate=true;}},
      // Chi è seduto chiacchiera a turno e ogni tanto beve.
      frame(dt,t){
        for(const q of people){
          const u=q.fig.userData,k=(t*.21+q.phase*.37)%1,sip=k>.82?Math.sin((k-.82)/.18*Math.PI):0,talk=Math.max(0,Math.sin(t*.7+q.phase));
          u.sit=1;u.cheer=sip*.95;u.greet=sip?0:talk>.35?.16+.26*talk*Math.abs(Math.sin(t*3.1+q.phase)):0;u.look=.3*Math.sin(t*.45+q.phase);
          q.gl.visible=sip<.12;
        }
      }};
  }
  return {shelf,glass,furnish,panels,espresso};
}
