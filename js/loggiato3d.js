// Loggiato lungo la Salita al Castello: un portico ad archi che sale a gradoni. Ogni campata è orizzontale,
// con il suo tetto a capanna più alto della precedente, e una scalinata interna che segue il pendio.
// Sostituisce il volume generico dell'edificio OSM 2733. Le quote reali sono calcolate qui: dalla y si toglie
// il rilievo, che lo shader somma di nuovo a ogni vertice.
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
export const LOGGIATO=2733;
const PATH=[[9260,6720],[9303,6697],[9319,6683],[9409,6584],[9437,6527]];
export function createLoggiato({THREE:T,materials}){
  const h=(x,z)=>window.Terrain.heightAt(x,z),HALF=6.2,EAVE=14.5;
  const group=new T.Group();group.name="Loggiato della Salita al Castello";
  const parts=new Map(),columns=[],back=[],outer=[];
  const place=new T.Matrix4(),v=new T.Vector3();
  function add(kind,g){
    g=g.index?g.toNonIndexed():g;g.applyMatrix4(place);
    if(!parts.has(kind))parts.set(kind,[]);parts.get(kind).push(g);
  }
  const box=(kind,w,t,d,x,y,z)=>add(kind,new T.BoxGeometry(w,t,d).translate(x,y,z));
  let previous=null,index=0;
  for(let s=0;s<PATH.length-1;s++){
    const [ax,az]=PATH[s],[bx,bz]=PATH[s+1],len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len;
    const n=Math.max(1,Math.round(len/13)),L=len/n;
    for(let i=0;i<n;i++,index++){
      const cx=ax+dx*L*(i+.5),cz=az+dz*L*(i+.5),at=(u,w=0)=>h(cx+dx*u-dz*w,cz+dz*u+dx*w);
      const low=Math.min(at(-L/2),at(L/2),at(-L/2,-HALF),at(L/2,-HALF)),high=Math.max(at(-L/2),at(L/2));
      const H=high-.4;                                       // quota della campata
      // Assi locali: x lungo la salita, z verso valle; il lato strada è z negativo.
      place.set(dx,0,-dz,cx, 0,1,0,H, dz,0,dx,cz, 0,0,0,1);
      const base=low-H-2.5,r=(L-2.6)/2,spring=7.6;
      // Fronte: un pannello con l'arco a tutto sesto, aperto fino a terra.
      const face=new T.Shape([[-L/2,base],[-L/2,EAVE],[L/2,EAVE],[L/2,base],[r,base],[r,spring]].map(([x,y])=>new T.Vector2(x,y)));
      face.absarc(0,spring,r,0,Math.PI,false);face.lineTo(-r,base);face.closePath();
      add("brick",new T.ExtrudeGeometry(face,{depth:1.5,bevelEnabled:false,curveSegments:14}).translate(0,0,-HALF-.75));
      // Ghiera in pietra, capitelli, zoccoli, cornice.
      const ring=new T.Shape();ring.absarc(0,spring,r+.75,0,Math.PI,false);ring.absarc(0,spring,r,Math.PI,0,true);
      add("stone",new T.ExtrudeGeometry(ring,{depth:.25,bevelEnabled:false,curveSegments:14}).translate(0,0,-HALF-1));
      for(const e of [-1,1]){
        box("stone",1.75,.6,2,e*(L/2-.65),spring-.3,-HALF);
        const foot=at(e*L/2,-HALF)-H;box("stone",1.9,1.7,2.1,e*(L/2-.65),foot+.5,-HALF);
        columns.push([cx+dx*e*(L/2-.6)+dz*HALF,cz+dz*e*(L/2-.6)-dx*HALF]);
      }
      box("stone",L,.55,2,0,EAVE-.25,-HALF);
      // Muro a valle con finestrella ad arco.
      box("plaster",L,EAVE-base,1.1,0,(EAVE+base)/2,HALF);
      if(index%2){box("dark",2,3,1.3,0,8.4,HALF);box("stone",2.8,.4,1.6,0,6.7,HALF);}
      // Gradini: quattro per campata, ciascuno alla quota del terreno sotto di sé.
      const steps=Math.max(3,Math.ceil((at(L/2)-at(-L/2))/1.1));
      for(let k=0;k<steps;k++){
        const u=-L/2+(k+.5)*L/steps,y=at(u+L/steps/2)-H+.12;
        // Il gradino segue la leggera pendenza laterale, così il prato non affiora.
        for(const [kind,w,t,x,top] of [["floor",L/steps+.05,5,u,y],["stone",.28,.16,u-L/steps/2+.14,y+.11]]){
          const g=new T.BoxGeometry(w,t,HALF*2,1,1,6).translate(x,top-t/2,0),q=g.attributes.position;
          for(let j=0;j<q.count;j++)q.setY(j,q.getY(j)+at(u,q.getZ(j))-at(u));
          add(kind,g);
        }
      }
      // Tetto a capanna, travi a vista e lanterna.
      const gable=new T.Shape([[-HALF-1.7,EAVE-.1],[0,EAVE+4.6],[HALF+1.7,EAVE-.1],[HALF+1.7,EAVE+.45],[0,EAVE+5.2],[-HALF-1.7,EAVE+.45]].map(([z,y])=>new T.Vector2(z,y)));
      add("roof",new T.ExtrudeGeometry(gable,{depth:L+.9,bevelEnabled:false}).rotateY(-Math.PI/2).translate(L/2+.45,0,0));
      const pediment=new T.Shape([[-HALF-.6,EAVE],[0,EAVE+4.5],[HALF+.6,EAVE]].map(([z,y])=>new T.Vector2(z,y)));
      for(const e of [-1,1])add("plaster",new T.ExtrudeGeometry(pediment,{depth:.5,bevelEnabled:false}).rotateY(-Math.PI/2).translate(e*(L/2-.3)+.25,0,0));
      for(let k=0;k<3;k++)box("wood",.55,.6,HALF*2,-L/3+k*L/3,EAVE-.8,0);
      box("wood",L,.5,.5,0,EAVE+4,0);
      if(index%2===0){box("dark",.1,2,.1,0,EAVE-2,0);box("lamp",.8,1.1,.8,0,EAVE-3.4,0);}
      // Salto di quota: il muretto chiude lo spazio fra il tetto più basso e quello più alto.
      if(previous!==null&&H-previous>.6)box("plaster",.7,H-previous+1.6,HALF*2+.6,-L/2+.2,EAVE-(H-previous)/2-.6,0);
      previous=H;
      back.push([cx-dx*L/2-dz*HALF,cz-dz*L/2+dx*HALF],[cx+dx*L/2-dz*HALF,cz+dz*L/2+dx*HALF]);
      outer.push([cx-dx*L/2-dz*(HALF+1.5),cz-dz*L/2+dx*(HALF+1.5)],[cx+dx*L/2-dz*(HALF+1.5),cz+dz*L/2+dx*(HALF+1.5)]);
    }
  }
  for(const [kind,list] of parts){
    const g=mergeGeometries(list),p=g.attributes.position;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);p.setY(i,v.y-h(v.x,v.z));}
    g.computeBoundingSphere();
    const m=new T.Mesh(g,materials[kind]);m.castShadow=kind!=="lamp";m.receiveShadow=true;m.name="Loggiato · "+kind;group.add(m);
    list.forEach(q=>q.dispose());
  }
  // A piedi si può camminare sotto gli archi: restano solidi i pilastri e il muro a valle.
  return {group,id:LOGGIATO,arcade:{columns,wall:[...back,...outer.reverse()].flat()}};
}
