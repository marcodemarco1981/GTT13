// Modelli originali e stilizzati; sagome e collocazione dal dataset OSM locale.
import * as THREE from "./vendor/three/three.module.js";

// Proiezione in scala metrica sulle facce dei volumi già uniti in spazio mondo.
// Conserva le UV dipinte di insegne, orologi e facciate fotografiche.
// Nomi dei luoghi che hanno anche un modello dettagliato (js/edifici3d.js): restano mesh separate, per poterle nascondere.
const SITE={"Loggia del Lionello":"lionello","Loggia di San Giovanni":"giovanni","Torre dell'Orologio":"torre",
  "Duomo di Udine":"duomo","Teatro Nuovo Giovanni da Udine":"teatro","Stazione FS di Udine":"stazione","Castello di Udine":"castello","Palazzo d'Aronco":"aronco","Porta Manin":"manin"};
function siteOf(o){
  if(window.TAXI_TOUCH)return "";
  for(;o;o=o.parent)if(SITE[o.name])return SITE[o.name];
  return "";
}
function projectStone(group,materials){
  for(const o of group.children){
    if(!materials.includes(o.material))continue;
    const {position:p,normal:n}=o.geometry.attributes;
    const uv=new THREE.BufferAttribute(new Float32Array(p.count*2),2);
    for(let i=0;i<p.count;i++){
      const top=Math.abs(n.getY(i))>.72;
      const u=top?p.getX(i):p.getX(i)*n.getZ(i)-p.getZ(i)*n.getX(i);
      uv.setXY(i,u,top?p.getZ(i):p.getY(i));
    }
    o.geometry.setAttribute("uv",uv);
  }
  return materials;
}

export function createLiberta(M) {
  const root=new THREE.Group();
  root.name="Piazza della Libertà · architetture dedicate";
  const stone=color=>new THREE.MeshStandardMaterial({color,roughness:0.88});
  const ivory=stone("#e4d7bf"), pink=stone("#bd8b83"), dark=stone("#243a40");
  const roof=stone("#77746d"), gold=stone("#c5a35b"), bronze=stone("#514e42");
  const boxGeo=new THREE.BoxGeometry(1,1,1);
  const cylinderGeo=new THREE.CylinderGeometry(1,1,1,12);
  function mesh(parent,geo,material,x,y,z,sx=1,sy=1,sz=1) {
    const o=new THREE.Mesh(geo,material);
    o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;
    parent.add(o);return o;
  }
  const box=(parent,material,x,y,z,w,h,d)=>mesh(parent,boxGeo,material,x,y,z,w,h,d);
  function canvasTexture(draw,w=512,h=512) {
    const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=4;return texture;
  }
  const bands=canvasTexture((ctx,w,h)=>{
    for(let i=0;i<12;i++){
      ctx.fillStyle=i%2?"#c79c94":"#e7decb";
      ctx.fillRect(0,i*h/12,w,h/12+1);
      ctx.strokeStyle="#846f5b22";ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(0,i*h/12);ctx.lineTo(w,i*h/12);ctx.stroke();
    }
    for(let i=0;i<130;i++){
      const x=(i*127)%w,y=(i*73)%h;
      ctx.strokeStyle="#fff6e922";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+65,y+7);ctx.stroke();
    }
  });
  const bandStone=new THREE.MeshStandardMaterial({map:bands,roughness:0.9});
  const plaza=M.locs.find(l=>l.name==="Piazza della Libertà");
  function nearest(x,z) {
    return M.buildings.reduce((a,b)=>Math.hypot(b.cx-x,b.cy-z)<Math.hypot(a.cx-x,a.cy-z)?b:a);
  }
  const lionello=nearest(9123,6875),tower=nearest(9251,6735),giovanni=nearest(9263,6765);
  const replaced=new Set([lionello.i,tower.i,giovanni.i]);
  function footprint(b) {
    let length=0,angle=0;
    for(let i=0;i<b.flat.length;i+=2){
      const j=(i+2)%b.flat.length,dx=b.flat[j]-b.flat[i],dz=b.flat[j+1]-b.flat[i+1];
      if(Math.hypot(dx,dz)>length){length=Math.hypot(dx,dz);angle=Math.atan2(dz,dx);}
    }
    // Il lato anteriore (-Z locale) guarda la piazza.
    if(-(plaza.x-b.cx)*Math.sin(angle)+(plaza.y-b.cy)*Math.cos(angle)>0) angle+=Math.PI;
    const co=Math.cos(angle),si=Math.sin(angle),xs=[],zs=[];
    for(let i=0;i<b.flat.length;i+=2){
      const x=b.flat[i]-b.cx,z=b.flat[i+1]-b.cy;
      xs.push(x*co+z*si);zs.push(-x*si+z*co);
    }
    const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
    const mx=(minX+maxX)/2,mz=(minZ+maxZ)/2;
    const group=new THREE.Group();
    // Arretra il modello dentro l'impronta OSM (shrinking del 5% nel bake)
    // così portici e cornici non sporgono sulla carreggiata.
    const inset=3.6;
    group.position.set(b.cx+mx*co-mz*si-Math.sin(angle)*inset,0,b.cy+mx*si+mz*co+Math.cos(angle)*inset);
    group.rotation.y=-angle;root.add(group);
    return {group,w:maxX-minX,d:maxZ-minZ};
  }
  function archGeometry(radius,rise,thickness) {
    const s=new THREE.Shape();
    s.moveTo(-radius,0);
    s.quadraticCurveTo(-radius,rise*0.55,0,rise);
    s.quadraticCurveTo(radius,rise*0.55,radius,0);
    s.lineTo(radius-thickness,0);
    s.quadraticCurveTo(radius-thickness,rise*0.5,0,rise-thickness);
    s.quadraticCurveTo(-radius+thickness,rise*0.5,-radius+thickness,0);
    s.closePath();
    return new THREE.ExtrudeGeometry(s,{depth:1.6,bevelEnabled:false,curveSegments:12});
  }
  function arcade(group,w,d,count,columnHeight) {
    const spacing=w/count,arch=archGeometry(spacing/2-0.7,spacing*0.64,0.9);
    for(let i=0;i<=count;i++){
      const x=-w/2+i*spacing;
      mesh(group,cylinderGeo,ivory,x,columnHeight/2+2,-d/2,0.85,columnHeight,0.85);
      box(group,pink,x,2,-d/2,2.4,1.2,2.4);
      box(group,ivory,x,columnHeight+2,-d/2,2.5,1.2,2.5);
      if(i<count)mesh(group,arch,ivory,x+spacing/2,columnHeight+2,-d/2-0.8);
    }
  }
  function window(group,x,y,z,w,h) {
    box(group,ivory,x,y,z,w+1.6,h+1.6,1);
    box(group,dark,x,y,z-0.6,w,h,0.4);
    box(group,ivory,x,y,z-0.9,0.45,h,0.5);
    const arch=archGeometry(w/2,h*0.3,0.6);
    mesh(group,arch,ivory,x,y+h/2,z-1.1);
  }
  const L=footprint(lionello);
  L.group.name="Loggia del Lionello";
  // Portico aperto e piano superiore a fasce, dieci arcate sulla facciata.
  box(L.group,ivory,0,1.4,0,L.w,2.8,L.d);
  box(L.group,bandStone,0,34,0,L.w,23,L.d);
  box(L.group,ivory,0,23,0,L.w+2,1.8,L.d+2);
  box(L.group,ivory,0,46,0,L.w+3,1.5,L.d+3);
  box(L.group,roof,0,48,0,L.w+4,2.5,L.d+4);
  box(L.group,ivory,0,12,L.d/2-1,L.w,21,2);
  arcade(L.group,L.w,L.d,10,13);
  const wood=stone("#623823");
  const tiles=canvasTexture((ctx,w,h)=>{
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      ctx.fillStyle=(i+j)%2?"#a25647":"#dcc9b6";
      ctx.fillRect(i*w/8,j*h/8,w/8,h/8);
      ctx.strokeStyle="#786259";ctx.strokeRect(i*w/8,j*h/8,w/8,h/8);
    }
  });
  tiles.wrapS=tiles.wrapT=THREE.RepeatWrapping;tiles.repeat.set(L.w/24,L.d/24);
  const floor=new THREE.MeshStandardMaterial({map:tiles,roughness:.48});
  box(L.group,floor,0,2.81,0,L.w,.05,L.d);
  for(let i=0;i<15;i++)box(L.group,wood,(i-7)*L.w/15,21.8,0,.8,1.42,L.d);
  for(let j=0;j<7;j++)box(L.group,pink,0,4+j*2.7,L.d/2-2,L.w,1.28,.32);
  box(L.group,wood,0,11,L.d/2-2.25,12,16,.55);
  for(let i=-1;i<=1;i++)box(L.group,ivory,i*6,11,L.d/2-2.58,.44,16,.45);
  for(const s of [-1,1]){
    const wing=new THREE.Group();L.group.add(wing);
    wing.rotation.y=-s*Math.PI/2;
    arcade(wing,L.d,L.w,5,13);
  }
  const co=Math.cos(L.group.rotation.y),si=Math.sin(L.group.rotation.y);
  const point=(x,z)=>[L.group.position.x+x*co+z*si,L.group.position.z-x*si+z*co];
  const columns=[];
  for(let i=0;i<=10;i++)columns.push(point((i/10-.5)*L.w,-L.d/2));
  for(const s of [-1,1])for(let i=1;i<5;i++)columns.push(point(s*L.w/2,(i/5-.5)*L.d));
  const wall=[point(-L.w/2,L.d/2-2.7),point(L.w/2,L.d/2-2.7),point(L.w/2,L.d/2),point(-L.w/2,L.d/2)].flat();
  function lift(x,z){
    const u=x-L.group.position.x,v=z-L.group.position.z;
    const edge=Math.min(L.w/2-Math.abs(u*co-v*si),L.d/2-Math.abs(u*si+v*co));
    return 2.8*THREE.MathUtils.smoothstep(edge,-3,.2);
  }
  for(let i=0;i<30;i++){
    const x=(i-14.5)*L.w/30;
    box(L.group,i%2?ivory:pink,x,44.9,-L.d/2-.65,L.w/34,1.3,1.3);
    if(i%3===0)mesh(L.group,cylinderGeo,ivory,x,48,-L.d/2,.67,4,.67);
  }
  const firstWindow=L.group.children.length;
  for(const center of [-L.w*0.31,0,L.w*0.31]){
    const count=center===0?5:3;
    for(let i=0;i<count;i++)window(L.group,center+(i-(count-1)/2)*4.1,34,-L.d/2,3.2,9);
  }
  for(const item of L.group.children.slice(firstWindow))item.userData.drawn=true;
  box(L.group,ivory,0,28,-L.d/2-2.7,24,1.4,6);
  for(let i=-11;i<=11;i+=2)box(L.group,ivory,i,30,-L.d/2-5,0.6,4,0.6);
  box(L.group,ivory,0,32,-L.d/2-5,24,0.6,0.8);
  // Scalinata arretrata dentro l'impronta, per non invadere il percorso guidabile.
  for(let i=0;i<4;i++)box(L.group,ivory,0,0.35+i*0.5,-L.d/2+4-i,21,0.7,7-i);
  const titleTexture=canvasTexture(ctx=>{
    ctx.clearRect(0,0,512,128);ctx.fillStyle="#615c50";ctx.font="bold 60px Georgia";
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("UTINUM",256,64);
  },512,128);
  const title=new THREE.Mesh(new THREE.PlaneGeometry(25,6),new THREE.MeshBasicMaterial({map:titleTexture,transparent:true}));
  title.rotation.y=Math.PI;title.position.set(0,42,-L.d/2-0.8);L.group.add(title);
  title.userData.drawn=true;
  const front=stone(0xffffff),side=stone(0xf4eee7);
  const face=mesh(L.group,new THREE.PlaneGeometry(L.w,20.7),front,0,34.1,-L.d/2-.17);
  face.rotation.y=Math.PI;
  for(const sign of [-1,1]){
    const flank=mesh(L.group,new THREE.PlaneGeometry(L.d,21.3),side,sign*(L.w/2+.17),34.45,0);
    flank.rotation.y=sign*Math.PI/2;
  }

  const S=footprint(giovanni);
  S.group.name="Loggia di San Giovanni";
  const sh=30;
  box(S.group,ivory,0,1,0,S.w,2,S.d);
  box(S.group,ivory,0,sh,0,S.w,9,S.d);
  box(S.group,roof,0,35,0,S.w+3,2,S.d+2);
  box(S.group,ivory,0,14,S.d/2-1,S.w,26,2);
  arcade(S.group,S.w,S.d,12,16);
  for(const y of [26,32.8,34.4])box(S.group,pink,0,y,-S.d/2-.49,S.w+1,.52,1);
  for(let i=0;i<=12;i++){
    const x=(i/12-.5)*S.w;
    box(S.group,ivory,x,29.4,-S.d/2-.44,1.4,6.2,1.2);
    if(i<12){
      box(S.group,pink,x+S.w/24,29.45,-S.d/2-.14,S.w/12-2.6,4.2,.45);
      box(S.group,ivory,x+S.w/24,29.45,-S.d/2-.32,S.w/12-3.3,3.55,.29);
    }
  }
  const A=footprint(tower);A.group.name="Torre dell'Orologio";
  box(A.group,ivory,0,38,0,A.w,76,A.d);
  for(const y of [5,25,53,70,77])box(A.group,pink,0,y,0,A.w+2,1.7,A.d+2);
  box(A.group,ivory,0,80,0,A.w+4,4,A.d+4);
  const dial=canvasTexture((ctx,w,h)=>{
    ctx.fillStyle="#234762";ctx.fillRect(0,0,w,h);
    ctx.translate(w/2,h/2);
    for(const [radius,color,line]of [[235,"#d4b366",13],[210,"#eee2b8",3],[145,"#c5a566",4]]){
      ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();
    }
    const numerals=["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];
    ctx.font="bold 33px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#f3df9e";
    for(let i=0;i<12;i++){const a=i*Math.PI/6-Math.PI/2;ctx.fillText(numerals[i],Math.cos(a)*182,Math.sin(a)*182);}
    ctx.strokeStyle="#f5dc8c";ctx.lineWidth=9;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(-48,-65);ctx.lineTo(0,0);ctx.lineTo(115,-65);ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();
  });
  const clockMaterial=new THREE.MeshStandardMaterial({map:dial,roughness:0.6});
  const clock=new THREE.Mesh(new THREE.CircleGeometry(A.w*0.4,48),clockMaterial);
  clock.rotation.y=Math.PI;clock.position.set(0,60,-A.d/2-0.3);A.group.add(clock);
  for(const r of [.399,.43])mesh(A.group,new THREE.TorusGeometry(A.w*r,.34,7,56),gold,0,60,-A.d/2-.61);
  for(const s of [-1,1]){
    box(A.group,pink,s*(A.w*.5-.85),39,-A.d/2-.35,1.6,72,1.2);
    for(let i=0;i<9;i++)box(A.group,ivory,s*(A.w*.5-.85),7+i*8,-A.d/2-.7,2.4,.85,1.3);
  }
  window(A.group,0,34,-A.d/2,9,10);
  // Campana e due figure bronzee stilizzate in sommità.
  mesh(A.group,new THREE.CylinderGeometry(1.7,3.2,4,16),bronze,0,86,0);
  for(const x of [-7,7]){
    mesh(A.group,cylinderGeo,bronze,x,85.5,0,1.1,6,1.1);
    mesh(A.group,new THREE.SphereGeometry(1.3,10,8),bronze,x,90,0);
    const hammer=box(A.group,bronze,x/2,87,0,6,0.6,0.6);hammer.rotation.z=x>0?0.35:-0.35;
  }
  // Lastre originali generate proceduralmente e applicate soltanto alla piazza.
  const paving=canvasTexture((ctx,w,h)=>{
    ctx.fillStyle="#b9ac92";ctx.fillRect(0,0,w,h);
    for(let row=0;row<8;row++)for(let col=-1;col<8;col++){
      const x=col*80+(row%2)*40,y=row*64;
      ctx.fillStyle=["#d9cfb8","#d2c5ae","#e1d7c3"][(row*7+col+9)%3];
      ctx.fillRect(x+2,y+2,77,61);
      ctx.strokeStyle="#f4ead433";ctx.strokeRect(x+4,y+4,73,57);
    }
  });
  paving.wrapS=paving.wrapT=THREE.RepeatWrapping;paving.repeat.set(3,3);
  const pavingMat=new THREE.MeshStandardMaterial({map:paving,roughness:0.92});
  const plazaShape=new THREE.Shape([
    new THREE.Vector2(9097,-6819),new THREE.Vector2(9164,-6747),
    new THREE.Vector2(9230,-6774),new THREE.Vector2(9260,-6820),
    new THREE.Vector2(9190,-6865),
  ]);
  // The hill is displaced per vertex in the shader. Large triangles bridge over
  // its curved foot and leave the taxi below the apparent paving.
  const coarsePlaza=new THREE.ShapeGeometry(plazaShape).toNonIndexed();
  const positions=coarsePlaza.getAttribute("position"),vertices=[];
  function splitPaving(a,b,c){
    const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
    if(Math.max(ab,bc,ca)<=36){for(const p of [a,b,c])vertices.push(p.x,p.y,p.z);return;}
    if(ab>=bc&&ab>=ca){const m=a.clone().add(b).multiplyScalar(.5);splitPaving(a,m,c);splitPaving(m,b,c);}
    else if(bc>=ca){const m=b.clone().add(c).multiplyScalar(.5);splitPaving(a,b,m);splitPaving(a,m,c);}
    else {const m=c.clone().add(a).multiplyScalar(.5);splitPaving(a,b,m);splitPaving(m,b,c);}
  }
  for(let i=0;i<positions.count;i+=3)splitPaving(
    new THREE.Vector3().fromBufferAttribute(positions,i),
    new THREE.Vector3().fromBufferAttribute(positions,i+1),
    new THREE.Vector3().fromBufferAttribute(positions,i+2));
  coarsePlaza.dispose();
  const plazaGeo=new THREE.BufferGeometry();
  plazaGeo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  plazaGeo.setAttribute("uv",new THREE.Float32BufferAttribute(vertices.flatMap((v,i)=>i%3===2?[]:[v]),2));
  plazaGeo.computeVertexNormals();
  const uv=plazaGeo.getAttribute("uv");
  for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-9097)/170,(uv.getY(i)+6865)/120);
  const square=new THREE.Mesh(plazaGeo,pavingMat);square.rotation.x=-Math.PI/2;
  square.position.y=0.5;square.receiveShadow=true;root.add(square);
  const pavingEdges=plazaShape.getPoints();
  function pavingLift(x,z){
    if(x<9090||x>9267||z<6740||z>6872)return 0;
    let edge=Infinity;
    for(let i=0;i<pavingEdges.length;i++){
      const a=pavingEdges[i],b=pavingEdges[(i+1)%pavingEdges.length],dx=b.x-a.x,dy=b.y-a.y;
      const length=Math.hypot(dx,dy);
      if(length)edge=Math.min(edge,((x-a.x)*dy+(z+a.y)*dx)/length);
    }
    return (square.position.y-.35)*THREE.MathUtils.smoothstep(edge,-6,0);
  }
  // Riunisce gli elementi per materiale, mantenendo contenuto il costo di disegno.
  root.updateMatrixWorld(true);
  const batches=new Map();
  root.traverse(o=>{
    if(!o.isMesh)return;
    const site=siteOf(o);if(site)o.userData.site=site;
    const key=o.material.uuid+(o.userData.drawn?":drawn":"")+site;
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(o);
  });
  const final=new THREE.Group(),original=[],photos=[];final.name=root.name;
  for(const objects of batches.values()){
    const geos=objects.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));
    const geo=new THREE.BufferGeometry();
    for(const key of ["position","normal","uv"]){
      if(!geos.every(g=>g.getAttribute(key)))continue;
      const array=new Float32Array(geos.reduce((sum,g)=>sum+g.getAttribute(key).array.length,0));
      let offset=0;
      for(const g of geos){const a=g.getAttribute(key).array;array.set(a,offset);offset+=a.length;}
      geo.setAttribute(key,new THREE.BufferAttribute(array,geos[0].getAttribute(key).itemSize));
    }
    geo.computeBoundingSphere();
    const o=new THREE.Mesh(geo,objects[0].material);o.castShadow=objects.some(o=>o.castShadow);o.receiveShadow=true;final.add(o);
    o.userData.site=objects[0].userData.site;
    if(objects[0].userData.drawn)original.push(o);
    if(o.material===front||o.material===side){photos.push(o);o.castShadow=false;o.visible=false;}
    geos.forEach(g=>g.dispose());
  }
  const originalGeos=new Set();root.traverse(o=>{if(o.geometry)originalGeos.add(o.geometry);});originalGeos.forEach(g=>g.dispose());
  const torre=stone(0xfaf5eb),chiesa=stone(0xffffff),campana=stone(0xffffff);
  const towerPhoto=new THREE.Mesh(new THREE.PlaneGeometry(A.w+.2,53),torre);
  towerPhoto.rotation.y=Math.PI;
  towerPhoto.position.set(0,51,-A.d/2-1.6);
  towerPhoto.applyMatrix4(A.group.matrixWorld);
  towerPhoto.name="Torre dell'Orologio · quadrante e leone";
  towerPhoto.receiveShadow=true;towerPhoto.userData.site="torre";final.add(towerPhoto);
  // San Giacomo e cappella del Suffragio. Il lato corto orientale del poligono
  // guarda Piazza Matteotti; l'edificio interno è rimosso insieme alla sagoma.
  const church=new THREE.Group();church.name="San Giacomo · Piazza Matteotti";
  const footprintM=M.buildings.find(b=>b.i===3127).flat;
  const dx=footprintM[0]-footprintM.at(-2),dz=footprintM[1]-footprintM.at(-1);
  const width=Math.hypot(dx,dz),height=width*.57;
  church.position.set(footprintM[0]-dx/2,0,footprintM[1]-dz/2);
  church.rotation.y=Math.atan2(dz,-dx);church.userData.site="giacomo";final.add(church);
  replaced.add(3127);replaced.add(3048);
  const outline=new THREE.Shape();
  for(let i=0;i<footprintM.length;i+=2){
    const x=footprintM[i]-church.position.x,z=footprintM[i+1]-church.position.z;
    outline[i?"lineTo":"moveTo"]((-dx*x-dz*z)/width,(dx*z-dz*x)/width);
  }
  const nave=mesh(church,new THREE.ExtrudeGeometry(outline,{depth:height,bevelEnabled:false}),ivory,0,0,0);
  nave.rotation.x=-Math.PI/2;
  const facade=mesh(church,new THREE.PlaneGeometry(width,height),chiesa,0,height/2,.14);
  facade.name="San Giacomo · facciata";facade.castShadow=false;
  const bellWidth=width*.568,bellHeight=bellWidth*396/520,cx=(bellWidth-width)/2;
  const profile=[[0,396],[0,377],[30,371],[30,352],[53,343],[56,362],[107,341],[110,312],
    [94,300],[104,280],[123,307],[148,303],[177,254],[169,200],[186,197],[182,0],[363,0],
    [344,72],[343,199],[367,201],[355,242],[389,302],[413,306],[432,277],[443,299],
    [423,315],[439,346],[480,365],[482,343],[500,352],[495,377],[520,381],[520,396]];
  const contour=new THREE.Shape(profile.map(([x,y])=>new THREE.Vector2((x/520-.5)*bellWidth,(1-y/396)*bellHeight)));
  const relief=new THREE.ShapeGeometry(contour),pos=relief.attributes.position;
  for(let i=0;i<pos.count;i++)relief.attributes.uv.setXY(i,pos.getX(i)/bellWidth+.5,pos.getY(i)/bellHeight);
  const bell=mesh(church,relief,campana,cx,height,.18);bell.castShadow=false;
  mesh(church,new THREE.ExtrudeGeometry(contour,{depth:2,bevelEnabled:false}),ivory,cx,height,-2);
  box(church,ivory,cx+.6,height+bellHeight/2,-6,9,bellHeight,9);
  box(church,roof,cx+.6,height+bellHeight+.3,-5,11,.65,10);
  box(church,bronze,cx+.6,height+bellHeight+2.3,-4,.19,4,.2);
  box(church,bronze,cx+.6,height+bellHeight+3,-4,2,.19,.2);
  for(const [x,w] of [[-.225,6.6],[.292,5.3]])for(let i=0;i<3;i++)
    box(church,ivory,width*x,.2+i*.32,1.3-i*.36,w+2-i*.6,.36,2.5-i*.72);
  const fallback=new THREE.Group();church.add(fallback);
  for(const x of [-.225,.292])box(fallback,dark,x*width,6,.25,6,12,.5);
  for(const x of [-.39,-.06,.15,.41])for(const y of [8,21])window(fallback,x*width,y,.2,3.8,6);
  const fallbackClock=new THREE.Mesh(new THREE.CircleGeometry(3.2,32),clockMaterial);
  fallbackClock.position.set(cx+.5,height+5,.4);church.add(fallbackClock);
  let loading=false,enabled=false;
  const off=new Set();
  const conceal=(site,on)=>{if(on===off.has(site))return;off[on?"add":"delete"](site);photographic(enabled);};
  function photographic(active){
    enabled=active;
    for(const o of final.children)if(o.userData.site)o.visible=true;
    if(active&&!loading){
      loading=true;
      const loader=new THREE.TextureLoader();
      for(const [mat,name] of [[front,"lionello-fronte"],[side,"lionello-fianco"],[torre,"torre"],[chiesa,"giacomo"],[campana,"campanile"]]){
        loader.load("assets/textures/ultra/"+name+".jpg",texture=>{
          texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
          mat.map=texture;mat.needsUpdate=true;photographic(enabled);
        });
      }
    }
    for(const o of original)o.visible=!(active&&front.map);
    for(const o of photos)o.visible=active&&!!o.material.map;
    towerPhoto.visible=active&&!!torre.map;
    facade.visible=active&&!!chiesa.map;fallback.visible=!facade.visible;
    bell.visible=active&&!!campana.map;fallbackClock.visible=!bell.visible;
    for(const o of final.children)if(off.has(o.userData.site))o.visible=false;
  }
  return {group:final,replaced,plaza,photographic,conceal,lift,pavingLift,arcade:[lionello.i,{columns,wall}],
    masonry:projectStone(final,[ivory,pink]),tiles:projectStone(final,[roof])};
}

export function createLandmarks(M) {
  const root = new THREE.Group();
  root.name = "Landmark di Udine · architetture dedicate";
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.86, ...extra });
  const stoneLight = std("#e6dac2"), stoneWarm = std("#cdb28c"), stonePink = std("#c99184");
  const stoneGrey = std("#b7b1a3"), stoneDark = std("#7d776c"), brick = std("#a65f49");
  const roofRed = std("#8e4f3c"), roofDark = std("#4f555b"), roofGreen = std("#58766a"), roofCopper = std("#6f9b8b");
  const glassMat = std("#3f6075", { roughness: 0.18, metalness: 0.35 });
  const glassWarm = std("#c99a52", { roughness: 0.35, metalness: 0.1, emissive: "#7a4716", emissiveIntensity: 0.35 });
  const darkMat = std("#2c3136"), gold = std("#c9a959", { metalness: 0.55, roughness: 0.35 });
  const grass = std("#6f9357"), grassDark = std("#526f43"), cream = std("#f0e6d0");
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
  const cylSmooth = new THREE.CylinderGeometry(1, 1, 1, 28);
  const coneGeo = new THREE.ConeGeometry(1, 1, 4);
  const sphGeo = new THREE.SphereGeometry(1, 16, 12);
  function mesh(parent, geo, material, x, y, z, sx = 1, sy = 1, sz = 1) {
    const o = new THREE.Mesh(geo, material);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true;
    parent.add(o); return o;
  }
  const box = (p, m, x, y, z, w, h, d) => mesh(p, boxGeo, m, x, y, z, w, h, d);
  const cyl = (p, m, x, y, z, r, h, seg = 14) => mesh(p, seg > 14 ? cylSmooth : cylGeo, m, x, y, z, r, h, r);
  const cone = (p, m, x, y, z, r, h) => mesh(p, coneGeo, m, x, y, z, r, h, r).rotateY(Math.PI / 4);
  function prism(parent, material, w, h, d, x, y, z) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    geo.translate(0, 0, -d / 2);
    return mesh(parent, geo, material, x, y, z);
  }
  function canvasTexture(draw, w = 512, h = 256) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  function textPlane(parent, text, w, h, x, y, z, opts = {}) {
    const tex = canvasTexture((ctx, cw, ch) => {
      ctx.clearRect(0, 0, cw, ch);
      if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, cw, ch); }
      if (opts.border) { ctx.strokeStyle = opts.border; ctx.lineWidth = 10; ctx.strokeRect(5, 5, cw - 10, ch - 10); }
      ctx.fillStyle = opts.color || "#3f3a30";
      ctx.font = (opts.weight || "bold") + " " + (opts.size || Math.round(ch * 0.52)) + "px " + (opts.font || "Georgia, serif");
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, cw / 2, ch / 2 + (opts.dy || 0));
    }, opts.tw || 512, opts.th || 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !opts.bg, side: THREE.DoubleSide }));
    m.position.set(x, y, z); if (opts.rotY) m.rotation.y = opts.rotY;
    parent.add(m); return m;
  }
  function frame(b, tx, tz, inset = 1.2) {
    let length = 0, angle = 0;
    for (let i = 0; i < b.flat.length; i += 2) {
      const j = (i + 2) % b.flat.length, dx = b.flat[j] - b.flat[i], dz = b.flat[j + 1] - b.flat[i + 1];
      if (Math.hypot(dx, dz) > length) { length = Math.hypot(dx, dz); angle = Math.atan2(dz, dx); }
    }
    if (-(tx - b.cx) * Math.sin(angle) + (tz - b.cy) * Math.cos(angle) > 0) angle += Math.PI;
    const co = Math.cos(angle), si = Math.sin(angle), xs = [], zs = [];
    for (let i = 0; i < b.flat.length; i += 2) {
      const x = b.flat[i] - b.cx, z = b.flat[i + 1] - b.cy;
      xs.push(x * co + z * si); zs.push(-x * si + z * co);
    }
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    const mx = (minX + maxX) / 2, mz = (minZ + maxZ) / 2;
    const group = new THREE.Group();
    group.position.set(b.cx + mx * co - mz * si - Math.sin(angle) * inset, 0, b.cy + mx * si + mz * co + Math.cos(angle) * inset);
    group.rotation.y = -angle; root.add(group);
    return { group, w: maxX - minX, d: maxZ - minZ };
  }
  const byId = id => M.buildings.find(b => b.i === id);
  const loc = name => M.locs.find(l => l.name === name);
  const replaced = new Set();
  const cathedral=std("#ffffff"),castlePhoto=std("#f5f3ed");
  function mark(group,start,layer){
    for(const child of group.children.slice(start))child.userData.layer??=layer;
  }

  if(M.manin){
    replaced.add(3623);
    const {x,y,yaw,half,depth}=M.manin;
    const gate=new THREE.Group();gate.name="Porta Manin";gate.position.set(x,0,y);gate.rotation.y=yaw-Math.PI/2;root.add(gate);
    const outline=new THREE.Shape();
    outline.moveTo(-15,0);outline.lineTo(-half,0);outline.lineTo(-half,12);
    outline.absarc(0,12,half,Math.PI,0,true);
    outline.lineTo(half,0);outline.lineTo(15,0);outline.lineTo(15,39);outline.lineTo(-15,39);outline.closePath();
    mesh(gate,new THREE.ExtrudeGeometry(outline,{depth:depth*2,bevelEnabled:false}),brick,0,0,-depth);
    for(const z of [-depth,depth]){
      for(const s of [-1,1]){
        box(gate,stoneLight,s*10,6,z,2,12,1.5);
        box(gate,cream,s*11,12,z,4,1.3,2);
      }
      mesh(gate,new THREE.TorusGeometry(10,1,7,30,Math.PI),stoneLight,0,12,z);
      for(const x of [-7,0,7]){
        box(gate,stoneWarm,x,30,z,5,9,1);
        box(gate,darkMat,x,30,z+Math.sign(z)*.6,3.8,7.8,.4);
        box(gate,cream,x,30,z+Math.sign(z)*.86,.26,8,.35);
      }
    }
    for(const y of [23,39])box(gate,stoneLight,0,y,0,32,1.3,31);
    prism(gate,roofRed,33,6,32,0,39.6,0);
  }
  // ---------------- Castello di Udine ----------------
  const castello = byId(2987);
  if (castello) {
    replaced.add(2987);
    const K = frame(castello, loc("Piazza della Libertà").x, loc("Piazza della Libertà").y, 2);
    K.group.name = "Castello di Udine";
    // Collina verde con terrapieno in pietra.
    const hill = mesh(K.group, cylSmooth, grass, 0, 7, 4, K.w * 0.46, 14, K.d * 0.44);
    hill.receiveShadow = true;
    cyl(K.group, stoneWarm, 0, 1.4, 4, Math.min(K.w * 0.445, K.d * 0.425), 2.8, 28);
    // Terrazza sommitale.
    box(K.group, stoneWarm, 0, 14.4, 4, 128, 3.2, 100);
    const base = 16;
    const oldCastle=0;
    // Mastio e ali.
    box(K.group, stoneLight, -8, base + 17, 10, 66, 34, 42);
    box(K.group, stoneLight, -8, base + 34.6, 10, 68, 1.6, 44);
    // Merlature del mastio.
    for (let x = -38; x <= 22; x += 7.5) { box(K.group, stoneLight, x, base + 37.5, -10.5, 4, 5, 2.2); box(K.group, stoneLight, x, base + 37.5, 30.5, 4, 5, 2.2); }
    for (let z = -8; z <= 28; z += 7.2) box(K.group, stoneLight, 26, base + 37.5, z, 2.2, 5, 4);
    // Torri angolari.
    for (const [cx, cz] of [[-46, -16], [28, -16], [-46, 32], [28, 32]]) {
      cyl(K.group, stoneWarm, cx, base + 22, cz, 11, 44, 18);
      cyl(K.group, stoneLight, cx, base + 45.5, cz, 12.5, 2.6, 18);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; box(K.group, stoneLight, cx + Math.cos(a) * 10.2, base + 48.2, cz + Math.sin(a) * 10.2, 3.6, 4.4, 3.6).rotation.y = -a + Math.PI / 4; }
    }
    // Torre principale con orologio e bandiera.
    box(K.group, stonePink, -12, base + 28, -8, 22, 56, 20);
    box(K.group, stoneLight, -12, base + 57, -8, 25, 2.4, 23);
    for (let i = -8; i <= 8; i += 5.4) box(K.group, stoneLight, -12 + i, base + 60, -18.6, 3.2, 4.6, 2);
    prism(K.group, roofCopper, 25, 12, 23, -12, base + 61.2, -8);
    box(K.group, darkMat, -19, base + 24, -18.4, 4, 8, 0.8); box(K.group, darkMat, -5, base + 24, -18.4, 4, 8, 0.8);
    box(K.group, darkMat, -8, base + 20, -24.2, 4, 8, 0.8); box(K.group, darkMat, -16, base + 20, -24.2, 4, 8, 0.8);
    // Ingresso del castello.
    for(let j=0;j<2;j++)for(let i=0;i<7;i++){
      const x=-35+i*9,y=base+10+j*14;
      if(Math.abs(x+8)<8&&j===0)continue;
      box(K.group,stoneWarm,x,y,31.25,4.7,8,.65);
      box(K.group,glassMat,x,y,31.66,3.7,7,.25);
      box(K.group,cream,x,y,31.9,.26,7,.35);
      box(K.group,cream,x,y+1,31.92,4,.29,.35);
      box(K.group,stoneLight,x,y-4,31.8,5.6,.6,1.3);
    }
    box(K.group, darkMat, -8, base + 10, 31.4, 13, 20, 1.2);
    box(K.group, stoneLight, -8, base + 21.5, 31.8, 17, 2, 1.8);
    // Portale sul lato della collina.
    box(K.group, darkMat, -8, 8, 54.2, 12, 12, 1.2);
    box(K.group, stoneGrey, -8, 14.5, 54.6, 16, 1.8, 2);
    // Bandiera.
    box(K.group, darkMat, -12, base + 79, -8, 0.7, 18, 0.7);
    box(K.group, std("#b63b32"), -6.5, base + 84, -8, 11, 6.5, 0.4);
    textPlane(K.group, "CASTELLO DI UDINE", 46, 7.4, -8, base + 39.5, -11.4, { color: "#5a4a37", size: 42, tw: 768, rotY: Math.PI });
    // Chiosco/verde e stendardi.
    for (const x of [-30, 16]) { box(K.group, stoneWarm, x, base + 3, -10.4, 2, 6, 0.4); }
    mark(K.group,oldCastle,"classic");
    const palace=K.group.children.length;
    // Palazzo rinascimentale a tre ordini, con loggiato centrale sul piazzale.
    box(K.group,stoneWarm,0,-28,0,187,91,75);
    for(let i=-5;i<=5;i++){
      if(Math.abs(i)<2)continue;
      box(K.group,stoneGrey,i*16,-24,-39,4,80,5);
      box(K.group,stoneLight,i*16,15,-39,5,2,6);
      box(K.group,stoneDark,i*16,-39,-42,16,68,10);
      box(K.group,grassDark,i*16,-4,-42,16,2,10);
    }
    box(K.group,stoneLight,0,47,0,177,62,66);
    for(const y of [17,35,60,77])box(K.group,cream,0,y,0,180,1.8,69);
    prism(K.group,roofRed,70,12,181,0,78,0).rotation.y=Math.PI/2;
    for(const s of [-1,1]){
      const facadeStart=K.group.children.length;
      for(let i=-7;i<=7;i++){
        const x=i*11.5;
        if(Math.abs(i)<2)continue;
        for(const [y,h] of [[26,10],[47,16],[68,8]]){
          box(K.group,stoneGrey,x,y,s*33.4,6.6,h+2,1);
          box(K.group,glassMat,x,y,s*34,5.1,h,.4);
          box(K.group,cream,x,y,s*34.3,.35,h,.32);
          box(K.group,cream,x,y+1,s*34.3,5.1,.38,.32);
          box(K.group,cream,x,y-h/2-.65,s*34.4,7.4,1,1.9);
          if(y===47)prism(K.group,cream,8,2,1.5,x,56,s*34);
        }
      }
      box(K.group,cream,0,48,s*34,40,64,3);
      for(const x of [-12,0,12])for(const y of [17,38,61]){
        box(K.group,darkMat,x,y+5.8,s*35.7,9,11.6,.6);
        const arch=new THREE.Mesh(new THREE.CircleGeometry(4.5,24),darkMat);
        arch.position.set(x,y+11.6,s*36.1);arch.rotation.y=s<0?Math.PI:0;K.group.add(arch);
      }
      for(const x of [-18,-6,6,18])cyl(K.group,stoneLight,x,48,s*36,1.15,63);
      for(const y of [35,59,80])box(K.group,stoneLight,0,y,s*36,42,2,5);
      prism(K.group,cream,44,10,6,0,81,s*35);
      if(s<0){
        mark(K.group,facadeStart,"castleFallback");
        const photoStart=K.group.children.length;
        mesh(K.group,new THREE.PlaneGeometry(178,61),castlePhoto,0,47.5,-34.65).rotation.y=Math.PI;
        box(K.group,cream,0,38,-35,48,1.3,4);
        for(let i=-16;i<=16;i++)cyl(K.group,stoneGrey,i*1.4,40,-36.6,.15,3.2);
        box(K.group,cream,0,41.6,-36.6,46,.42,.55);
        for(const x of [-21,-7,7,21])cyl(K.group,cream,x,27,-35.2,.67,20);
        mark(K.group,photoStart,"castleFront");
      }
      const count=s<0?30:5;
      for(let j=0;j<count;j++){
        const top=17-j*1.65;
        box(K.group,stoneGrey,0,(top-66)/2,s*(38+j*1.65),32+j*.29,top+66,2);
      }
    }
    mark(K.group,palace,"palace");
  }

  // ---------------- Duomo di Udine ----------------
  const duomo = byId(3126);
  if (duomo) {
    replaced.add(3126);
    const D = frame(duomo, loc("Piazza del Duomo").x, loc("Piazza del Duomo").y, 2);
    D.group.name = "Duomo di Udine";
    const W = Math.min(118, D.w * 0.56), L = Math.min(176, D.d * 0.86);
    // Navata e navate laterali.
    box(D.group, stoneLight, 0, 19, 10, 62, 38, L * 0.82);
    prism(D.group, roofRed, 66, 18, L * 0.84, 0, 38, 10);
    for (const s of [-1, 1]) {
      box(D.group, stoneWarm, s * 45, 13, 14, 26, 26, L * 0.72);
      prism(D.group, roofRed, 30, 8, L * 0.74, s * 45, 26, 14);
      for (let z = -42; z <= 62; z += 17) {
        box(D.group, stoneLight, s * 58.4, 14, z, 1.6, 16, 2.4);
        box(D.group, glassMat, s * 58.6, 15, z + 8.5, 1.2, 11, 5.4);
      }
    }
    // Facciata e timpano.
    const fz = -L * 0.41 + 10;
    const oldFront=D.group.children.length;
    box(D.group, stoneLight, 0, 24, fz, 66, 48, 5);
    prism(D.group, stoneLight, 66, 20, 5, 0, 48, fz);
    prism(D.group, roofRed, 28, 9, 3, 0, 62, fz - 0.5);
    // Rosone.
    const roseTex = canvasTexture((ctx, w, h) => {
      ctx.fillStyle = "#2f4e63"; ctx.fillRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      for (let r = 0.42; r > 0.08; r -= 0.11) { ctx.strokeStyle = "#e9dcc2"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, r * w, 0, Math.PI * 2); ctx.stroke(); }
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * w * 0.42, Math.sin(a) * w * 0.42); ctx.stroke(); }
    }, 256, 256);
    const rose = new THREE.Mesh(new THREE.CircleGeometry(9.5, 28), new THREE.MeshStandardMaterial({ map: roseTex, roughness: 0.4, emissive: "#16324a", emissiveIntensity: 0.25 }));
    rose.rotation.y = Math.PI; rose.position.set(0, 34, fz - 2.7); D.group.add(rose);
    // Portali.
    for (const [x, w] of [[0, 12], [-19, 7], [19, 7]]) {
      for(let i=0;i<3;i++){
        const arch=new THREE.Mesh(new THREE.TorusGeometry(w*.5+i*.66,.32,6,24,Math.PI),i===1?brick:cream);
        arch.position.set(x,18,fz-4.3);D.group.add(arch);
      }
      for(const s of [-1,1])cyl(D.group,cream,x+s*(w*.5+.65),9,fz-4.3,.52,18,10);
      box(D.group, stoneGrey, x, 10, fz - 2.7, w + 4, 22, 1.2);
      box(D.group, darkMat, x, 9, fz - 3.3, w, 18, 1.2);
      box(D.group, stoneLight, x, 21.5, fz - 3.4, w + 6, 2, 1.6);
    }
    // Lesene e cornicione.
    for (let x = -30; x <= 30; x += 10) if (Math.abs(x) > 5) box(D.group, stoneWarm, x, 25, fz - 2.7, 2.2, 44, 1.2);
    box(D.group, stoneWarm, 0, 47.4, fz - 2.8, 68, 2.2, 2.2);
    mark(D.group,oldFront,"oldFront");
    const newFront=D.group.children.length;
    // Sagoma ritagliata lungo gli spioventi; UV frontali nella foto rettificata.
    const outline=[[5,413],[5,158],[140,100],[140,30],[216,2],[292,24],[292,103],[440,156],[440,413]];
    const contour=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2((x-222)*.21,(413-y)*.185)));
    const wall=new THREE.ExtrudeGeometry(contour,{depth:4,bevelEnabled:false});
    mesh(D.group,wall,brick,0,0,fz+1).rotation.y=Math.PI;
    const face=new THREE.ShapeGeometry(contour),pos=face.attributes.position;
    for(let i=0;i<pos.count;i++)face.attributes.uv.setXY(i,(pos.getX(i)/.21+222)/448,(pos.getY(i)/.185+3)/416);
    mesh(D.group,face,cathedral,0,0,fz-3.08).rotation.y=Math.PI;
    for(let i=0;i<4;i++)box(D.group,stoneGrey,0,.24+i*.44,fz-6+i*.7,86-i*2,.48,6-i*1.35);
    mark(D.group,newFront,"newFront");
    // Campanile slanciato.
    const tx = Math.min(D.w * 0.34, W * 0.85), tz = fz - 2;
    box(D.group, stoneWarm, tx, 40, tz, 21, 80, 21);
    box(D.group, stoneLight, tx, 40, tz, 23, 3, 23);
    for (const y of [22, 52, 72]) box(D.group, stoneLight, tx, y, tz, 23.5, 1.8, 23.5);
    for (const [ox, oz, ry] of [[0, -10.8, 0], [-10.8, 0, Math.PI / 2], [10.8, 0, Math.PI / 2], [0, 10.8, 0]]) {
      const w = box(D.group, darkMat, tx + ox, 66, tz + oz, 8, 13, 0.8); w.rotation.y = ry;
    }
    box(D.group, stoneLight, tx, 82.5, tz, 25, 2.6, 25);
    cone(D.group, roofCopper, tx, 95, tz, 14, 22);
    box(D.group, gold, tx, 107, tz, 1.2, 6, 1.2); box(D.group, gold, tx, 108, tz, 4, 1.2, 1.2);
    // Cupola sul transetto.
    cyl(D.group, stoneLight, -6, 55, 34, 22, 8, 20);
    mesh(D.group, sphGeo, roofCopper, -6, 57, 34, 22, 22, 22);
    cyl(D.group, stoneLight, -6, 79, 34, 4, 12, 12);
    cone(D.group, roofCopper, -6, 88, 34, 4.5, 8);
    box(D.group, gold, -6, 94, 34, 0.8, 5, 0.8);
  }

  // ---------------- Teatro Nuovo Giovanni da Udine ----------------
  const teatro = byId(3616);
  if (teatro) {
    replaced.add(3616);
    const T = frame(teatro, loc("Teatro Nuovo").x, loc("Teatro Nuovo").y, 2);
    T.group.name = "Teatro Nuovo Giovanni da Udine";
    const depth = Math.min(250, T.d * 0.78), width = Math.min(210, T.w * 0.86);
    // Corpo principale.
    box(T.group, stoneLight, 0, 27, 18, width, 54, depth * 0.78);
    box(T.group, stoneWarm, 0, 55, 18, width + 3, 3, depth * 0.8);
    // Grande tetto curvo in rame.
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.38, width * 0.38, depth * 0.72, 24, 1, false, 0, Math.PI), roofCopper);
    vault.rotation.z = Math.PI / 2; vault.rotation.y = Math.PI / 2; vault.position.set(0, 54, 22); vault.scale.set(1, 1, 0.55); vault.castShadow = true; T.group.add(vault);
    // Ali laterali.
    for (const s of [-1, 1]) {
      box(T.group, stoneWarm, s * width * 0.43, 17, 20, width * 0.22, 34, depth * 0.62);
      box(T.group, roofDark, s * width * 0.43, 35, 20, width * 0.24, 2.5, depth * 0.66);
    }
    // Foyer vetrato e portico.
    const fz = -depth * 0.39 + 18;
    box(T.group, glassWarm, 0, 24, fz - 1, width * 0.66, 42, 3);
    for(let i=-9;i<=9;i++)box(T.group,darkMat,i*width*.036,24,fz-2.7,.45,42,.53);
    for(let j=0;j<5;j++)box(T.group,roofCopper,0,8+j*8,fz-2.9,width*.66,.5,.75);
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const x=s*(.356+j*.052)*width;
        box(T.group,stoneLight,x,17,fz+depth*.08,6,26,2);
        box(T.group,glassMat,x,17,fz+depth*.08-1.1,4,24,.6);
      }
    }
    for (let i = -4; i <= 4; i++) {
      cyl(T.group, cream, i * width * 0.072, 22, fz - 9, 2.5, 42, 16);
      box(T.group, stoneWarm, i * width * 0.072, 1.5, fz - 9, 6.4, 3, 6.4);
      box(T.group, cream, i * width * 0.072, 44, fz - 9, 6.2, 2.4, 6.2);
    }
    box(T.group, stoneLight, 0, 47, fz - 9, width * 0.74, 4.5, 22);
    box(T.group, roofDark, 0, 50, fz - 9, width * 0.78, 1.6, 25);
    prism(T.group, stoneLight, width * 0.4, 16, 4, 0, 49, fz - 9);
    // Scalinata.
    for (let i = 0; i < 5; i++) box(T.group, stoneGrey, 0, 0.5 + i * 0.75, fz - 18 - i * 2.6, width * 0.72 - i * 4, 1.1, 6);
    // Insegna.
    textPlane(T.group, "TEATRO NUOVO", 64, 9, 0, 44.5, fz - 20.4, { color: "#f4e7c8", size: 58, tw: 768, rotY: Math.PI, weight: "800" });
    textPlane(T.group, "GIOVANNI DA UDINE", 52, 5.2, 0, 38.2, fz - 20.3, { color: "#d7b56d", size: 38, tw: 768, rotY: Math.PI });
  }

  // ---------------- Palazzo d'Aronco ----------------
  const aronco = byId(3133);
  if (aronco) {
    replaced.add(3133);
    const P = frame(aronco, loc("Piazza della Libertà").x, loc("Piazza della Libertà").y, 2);
    P.group.name = "Palazzo d'Aronco";
    const w = Math.min(158, P.w * 0.9), d = Math.min(156, P.d * 0.9);
    // Pianta a U: corpo centrale arretrato e due ali.
    box(P.group, stonePink, 0, 22, d * 0.22, w, 44, 36);
    box(P.group, stonePink, -w * 0.36, 20, -4, 34, 40, d * 0.56);
    box(P.group, stonePink, w * 0.36, 20, -4, 34, 40, d * 0.56);
    // Cornicioni e merlatura.
    for (const [x, z, ww, dd, h] of [[0, d * 0.22, w, 36, 44], [-w * 0.36, -4, 34, d * 0.56, 40], [w * 0.36, -4, 34, d * 0.56, 40]]) {
      box(P.group, stoneLight, x, h + 1.2, z, ww + 2.4, 1.8, dd + 2.4);
      for (let k = -ww / 2 + 3; k <= ww / 2 - 3; k += 7) {
        box(P.group, stonePink, x + k, h + 4, z - dd / 2 + 1, 4, 4.4, 2);
        box(P.group, stonePink, x + k, h + 4, z + dd / 2 - 1, 4, 4.4, 2);
      }
    }
    // Porticato a bugnato e finestre.
    for (const s of [-1, 1]) {
      for (let z = -52; z <= 34; z += 13) {
        box(P.group, stoneDark, s * w * 0.36, 5, z, 27, 10, 8);
        box(P.group, cream, s * w * 0.36, 11, z, 30, 1.8, 10);
        box(P.group, glassMat, s * w * 0.36, 22, z, 0.8, 12, 6.4);
        box(P.group, stoneLight, s * w * 0.36, 28.4, z, 1.2, 1.2, 8);
      }
    }
    for (let x = -w * 0.34; x <= w * 0.34; x += 13) {
      box(P.group, glassMat, x, 23, d * 0.22 - 18.4, 6.4, 12, 0.8);
      box(P.group, stoneLight, x, 30, d * 0.22 - 18.8, 8, 1.2, 1.2);
      box(P.group, glassMat, x, 37, d * 0.22 - 18.4, 6.4, 8, 0.8);
    }
    // Torre civica con orologio.
    const tx = -w * 0.36, tz = -d * 0.16;
    box(P.group, stoneWarm, tx, 38, tz, 28, 76, 28);
    for (const y of [16, 48, 74]) box(P.group, stoneLight, tx, y, tz, 30.5, 2, 30.5);
    box(P.group, stoneLight, tx, 78.5, tz, 32, 3, 32);
    for (let i = -1; i <= 1; i++) {
      box(P.group, stonePink, tx + i * 9.5, 81.5, tz - 15, 5, 5, 2.4);
      box(P.group, stonePink, tx + i * 9.5, 81.5, tz + 15, 5, 5, 2.4);
    }
    cone(P.group, roofCopper, tx, 92, tz, 16, 23);
    box(P.group, gold, tx, 105, tz, 1, 5, 1);
    const dialTex = canvasTexture((ctx, cw, ch) => {
      ctx.fillStyle = "#e9dfc7"; ctx.fillRect(0, 0, cw, ch);
      ctx.translate(cw / 2, ch / 2);
      ctx.strokeStyle = "#3b342a"; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, cw * 0.42, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -cw * 0.25); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cw * 0.2, cw * 0.08); ctx.stroke();
    }, 128, 128);
    const dialMat = new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.6 });
    for (const [ox, oz, ry] of [[0, -14.6, Math.PI], [0, 14.6, 0], [-14.6, 0, -Math.PI / 2]]) {
      const dial = new THREE.Mesh(new THREE.CircleGeometry(5.4, 24), dialMat);
      dial.position.set(tx + ox, 62, tz + oz); dial.rotation.y = ry; P.group.add(dial);
    }
    box(P.group, darkMat, tx, 8, tz - 14.5, 9, 16, 1.2);
  }

  // ---------------- Stazione FS di Udine ----------------
  const stazione = byId(1601);
  if (stazione) {
    replaced.add(1601);
    const S = frame(stazione, loc("Stazione FS").x, loc("Stazione FS").y, 1.5);
    const entrance=S.group.children.length;
    for(const x of [-81,81]){
      box(S.group,roofDark,x,15,-52,45,1.1,14);
      for(const dx of [-20,0,20])cyl(S.group,stoneGrey,x+dx,7.5,-57,.42,15);
      for(const dx of [-14,14]){
        for(const pin of [-4,4])cyl(S.group,darkMat,x+dx+pin,12.9,-57,.13,4);
        box(S.group,darkMat,x+dx,9,-57,12,4,.65);
        textPlane(S.group,dx<0?"ARRIVI":"PARTENZE",11,2.7,x+dx,9,-57.4,{rotY:Math.PI,color:"#fff",bg:"#184774"});
        box(S.group,stoneWarm,x+dx,2,-54,10,.5,2.6);
        for(const a of [-4,4])box(S.group,darkMat,x+dx+a,1,-54,.5,2,2);
      }
    }
    mark(S.group,entrance,"station");
    S.group.name = "Stazione FS di Udine";
    const w = S.w, d = S.d;
    // Padiglione centrale.
    box(S.group, stoneLight, 0, 22, 2, 112, 44, d * 0.42);
    box(S.group, stoneWarm, 0, 45, 2, 116, 2.4, d * 0.44);
    prism(S.group, stoneLight, 112, 13, d * 0.43, 0, 46, 2);
    prism(S.group, roofRed, 60, 6, d * 0.455, 0, 56, 2);
    // Ali laterali.
    for (const side of [-1, 1]) {
      box(S.group, stoneWarm, side * (w * 0.2 + 30), 15, 8, w * 0.36, 30, d * 0.3);
      box(S.group, roofRed, side * (w * 0.2 + 30), 31.5, 8, w * 0.375, 3.2, d * 0.34);
      for (let x = 76; x < w*.38+25; x += 15) {
        box(S.group, glassMat, side*x, 15, 8 - d * 0.152, 5, 9, 0.8);
        box(S.group, stoneLight, side*x, 22, 8 - d * 0.158, 7, 1.4, 1.4);
      }
    }
    // Grande volta vetrata sul padiglione.
    const vaultMat = new THREE.MeshStandardMaterial({ color: "#9fc5d8", roughness: 0.16, metalness: 0.45, transparent: true, opacity: 0.82 });
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 92, 20, 1, true, 0, Math.PI), vaultMat);
    vault.rotation.z = Math.PI / 2; vault.position.set(0, 46, 4); vault.scale.set(.6, 1, .6); vault.castShadow = true; S.group.add(vault);
    for (let z = -42; z <= 46; z += 11) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(18.2, 0.65, 6, 18, Math.PI), stoneLight);
      rib.rotation.y = Math.PI / 2; rib.position.set(z, 46, 4); S.group.add(rib);
    }
    // Facciata: portico, ingressi e orologio.
    const fz = 2 - d * 0.21;
    for (let i = -3; i <= 3; i++) {
      cyl(S.group, cream, i * 15, 20, fz - 11, 2.6, 40, 16);
      box(S.group, stoneWarm, i * 15, 1.8, fz - 11, 6.8, 3.6, 6.8);
      box(S.group, cream, i * 15, 40.6, fz - 11, 6.4, 2.2, 6.4);
    }
    box(S.group, stoneLight, 0, 43, fz - 11, 112, 4, 25);
    box(S.group, roofDark, 0, 47, fz - 11, 116, 1.8, 28);
    for (const x of [-30, -10, 10, 30]) {
      box(S.group, glassWarm, x, 19, fz - 0.6, 13, 28, 1.6);
      for(let i=-1;i<=1;i++)box(S.group,darkMat,x+i*4,19,fz-1.6,.32,28,.32);
      for(let j=0;j<4;j++)box(S.group,darkMat,x,9+j*6,fz-1.64,13,.4,.32);
      box(S.group, stoneWarm, x, 34, fz - 1.4, 16, 1.8, 2.2);
    }
    // Torri gemelle della facciata.
    for (const s of [-1, 1]) {
      box(S.group, stoneWarm, s * 61, 25, fz + 2, 20, 50, 20);
      box(S.group, stoneLight, s * 61, 50.6, fz + 2, 22.5, 2.4, 22.5);
      cone(S.group, roofCopper, s * 61, 58, fz + 2, 11, 14);
      box(S.group, darkMat, s * 61, 42, fz - 8.2, 7, 9, 0.8);
    }
    // Orologio e scritta.
    const clockTex = canvasTexture((ctx, cw, ch) => {
      ctx.fillStyle = "#f3ead7"; ctx.fillRect(0, 0, cw, ch);
      ctx.translate(cw / 2, ch / 2); ctx.strokeStyle = "#2e2a24"; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, cw * 0.42, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -cw * 0.28); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cw * 0.22, cw * 0.1); ctx.stroke();
    }, 128, 128);
    const clock = new THREE.Mesh(new THREE.CircleGeometry(6.5, 24), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.5 }));
    clock.rotation.y = Math.PI; clock.position.set(0, 32, fz - 1.8); S.group.add(clock);
    textPlane(S.group, "UDINE", 34, 8, 0, 49.5, fz - 2.2, { color: "#4a4136", size: 66, tw: 512, rotY: Math.PI, weight: "800" });
    // Pensilina e banchine sul retro.
    box(S.group, roofDark, 0, 14, d * 0.38, w * 0.82, 1.2, 28);
    for (let x = -w * 0.38; x <= w * 0.38; x += 24) cyl(S.group, stoneGrey, x, 7, d * 0.48, 1, 14, 10);
  }

  // Batch per materiale, come per Piazza della Libertà.
  root.updateMatrixWorld(true);
  const batches = new Map();
  root.traverse(o => {
    if (!o.isMesh) return;
    const site=siteOf(o);if(site)o.userData.site=site;
    const key = o.material.uuid+":"+o.userData.layer+site;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(o);
  });
  const final = new THREE.Group(); final.name = root.name;
  for (const objects of batches.values()) {
    const geos = objects.map(o => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld));
    const geo = new THREE.BufferGeometry();
    for (const key of ["position", "normal", "uv"]) {
      if (!geos.every(g => g.getAttribute(key))) continue;
      const array = new Float32Array(geos.reduce((sum, g) => sum + g.getAttribute(key).array.length, 0));
      let offset = 0;
      for (const g of geos) { const a = g.getAttribute(key).array; array.set(a, offset); offset += a.length; }
      geo.setAttribute(key, new THREE.BufferAttribute(array, geos[0].getAttribute(key).itemSize));
    }
    geo.computeBoundingSphere();
    const o = new THREE.Mesh(geo, objects[0].material);
    o.userData.layer=objects[0].userData.layer;o.userData.site=objects[0].userData.site;
    if(["palace","castleFront","castleFallback"].includes(o.userData.layer)){
      // Il terreno viene sommato per vertice nello shader: mantieni orizzontali i solai.
      const p=geo.attributes.position,top=window.Terrain.heightAt(castello.cx,castello.cy)-10;
      for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+top-window.Terrain.heightAt(p.getX(i),p.getZ(i)));
      geo.computeBoundingSphere();
    }
    o.castShadow = objects.some(m => m.castShadow); o.receiveShadow = true; final.add(o);
    geos.forEach(g => g.dispose());
  }
  const originalGeos = new Set(); root.traverse(o => { if (o.geometry) originalGeos.add(o.geometry); }); originalGeos.forEach(g => g.dispose());
  let enabled=false;
  const loading=new Set(),off=new Set();
  const conceal=(site,on)=>{if(on===off.has(site))return;off[on?"add":"delete"](site);photographic(enabled);};
  function photographic(active){
    enabled=active;
    for(const o of final.children)if(o.userData.site)o.visible=true;
    if(active)for(const [mat,name] of [[cathedral,"duomo"],[castlePhoto,"castello"]]){
      if(loading.has(mat)||mat.map)continue;
      loading.add(mat);
      new THREE.TextureLoader().load(`assets/textures/ultra/${name}.jpg`,map=>{
        map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
        mat.map=map;mat.needsUpdate=true;photographic(enabled);
      },undefined,()=>loading.delete(mat));
    }
    const photo=active&&!!cathedral.map;
    // Il Castello vero è un palazzo rinascimentale: si mostra in tutti i profili (la foto solo in Extreme).
    const visible={classic:false,palace:true,station:active,oldFront:!photo,newFront:photo,
      castleFront:active&&!!castlePhoto.map,castleFallback:!(active&&castlePhoto.map)};
    for(const o of final.children)if(o.userData.layer)o.visible=visible[o.userData.layer];
    for(const o of final.children)if(off.has(o.userData.site))o.visible=false;
  }
  return { group: final, replaced, photographic, conceal,
    masonry:projectStone(final,[stoneLight,stoneWarm,stonePink,stoneGrey,stoneDark,brick,cream]),
    tiles:projectStone(final,[roofRed,roofDark]) };
}
