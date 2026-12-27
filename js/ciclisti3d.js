// Ciclisti: biciclette dettagliate (una sola mesh per telaio, colori per vertice) e persone vere in sella.
// Mani, piedi e ginocchia raggiungono manubrio e pedali con una cinematica inversa a due ossa.
// Misure in metri, muso verso +x; il gruppo viene scalato come le persone (BIKE_K).
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";

export function createCyclists({THREE:T,scene,dressPerson,personK,rigid,floorOf}){
  const K=personK*7.3,R=.34,BB=[-.06,.3],CRANK=.165;
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V(0,1,0);
  const COLORS=["#b8322a","#1f5f9e","#2c7d4f","#d99a1c","#6b3f8f","#22252a","#dfe3e4","#c8571f"];
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.28});
  const shade=new T.Color();
  function paint(g,color){
    g=g.index?g.toNonIndexed():g;
    for(const k of Object.keys(g.attributes))if(!["position","normal"].includes(k))g.deleteAttribute(k);
    shade.set(color);
    const n=g.attributes.position.count,a=new Float32Array(n*3);
    for(let i=0;i<n;i++){a[i*3]=shade.r;a[i*3+1]=shade.g;a[i*3+2]=shade.b;}
    g.setAttribute("color",new T.BufferAttribute(a,3));return g;
  }
  const seg=window.TAXI_TOUCH?6:9;
  function tube(a,b,r,color,r2=r){
    const A=V(...a),B=V(...b),d=B.clone().sub(A),l=d.length();
    const g=new T.CylinderGeometry(r2,r,l,seg);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,d.normalize())).translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);
    return paint(g,color);
  }
  const block=(w,h,d,x,y,z,color,rz=0)=>paint(new T.BoxGeometry(w,h,d).rotateZ(rz).translate(x,y,z),color);
  const ball=(w,h,d,x,y,z,color)=>paint(new T.SphereGeometry(1,14,9).scale(w,h,d).translate(x,y,z),color);
  const arc=(r,t,from,sweep,x,y,color,w=1)=>paint(new T.TorusGeometry(r,t,5,18,sweep).rotateZ(from).scale(1,1,w).translate(x,y,0),color);
  const chrome="#aeb6bb",black="#17191b",leather="#5b3a22";

  // Quattro bici diverse più lo scooter di Ultra: posizione di guida, impugnature e accessori.
  const STYLES={
    citta:{lean:.12,grip:[.2,1.08,.27],hip:[-.2,.99]},
    corsa:{lean:.72,grip:[.52,.95,.2],hip:[-.17,1.02]},
    trekking:{lean:.4,grip:[.38,1.05,.29],hip:[-.19,1.01]},
    consegne:{lean:.34,grip:[.36,1.06,.29],hip:[-.19,1.01]},
    scooter:{lean:.06,grip:[.36,1.06,.28],hip:[-.2,.93]}
  };
  const bodies=new Map();
  function bodyGeometry(style,color){
    const key=style+color;if(bodies.has(key))return bodies.get(key);
    const p=[],rear=[-.52,R],front=[.54,R],bb=[...BB,0];
    if(style==="scooter"){
      p.push(ball(.42,.25,.17,-.34,.6,0,color),ball(.13,.36,.19,.4,.64,0,color),block(.52,.07,.36,.05,.3,0,"#2a2d31"),
        block(.6,.1,.27,-.24,.86,0,leather),ball(.14,.13,.12,.44,1.02,0,color),ball(.05,.075,.075,.56,1.03,0,"#fff3cf"),ball(.03,.05,.08,-.74,.68,0,"#d1271d"),
        tube([.42,.62,0],[.54,R,0],.035,chrome),tube([.38,1.06,-.32],[.38,1.06,.32],.017,black),
        tube([.38,1.06,.2],[.38,1.06,.34],.026,black),tube([.38,1.06,-.34],[.38,1.06,-.2],.026,black),
        tube([.36,1.08,.22],[.3,1.3,.34],.008,chrome),ball(.02,.06,.09,.3,1.33,.35,black),block(.3,.02,.2,-.7,.93,0,black));
      const g=mergeGeometries(p);bodies.set(key,g);return g;
    }
    const head=[.36,.88,0],low=[.4,.7,0],seatTop=[-.2,.86,0];
    // Triangolo principale, foderi obliqui e orizzontali doppi, forcella con due steli.
    if(style==="citta")p.push(tube([.375,.8,0],[.12,.52,0],.026,color),tube([.12,.52,0],bb,.026,color),tube([.385,.73,0],[.1,.42,0],.02,color),tube([.1,.42,0],[-.09,.42,0],.018,color));
    else p.push(tube([.37,.84,0],[-.185,style==="corsa"?.86:.78,0],.021,color),tube([.395,.72,0],bb,.026,color));
    p.push(tube(bb,seatTop,.021,color),tube(low,head,.029,color),tube(seatTop,[-.215,.95,0],.014,chrome));
    for(const s of [-1,1])p.push(tube([BB[0],BB[1],s*.03],[rear[0],rear[1],s*.055],.012,color),tube([-.17,.76,s*.02],[rear[0],rear[1],s*.055],.011,color),
      tube([.41,.69,s*.045],[front[0],front[1],s*.055],.014,style==="corsa"?black:color));
    // Sella, corona, catena, deragliatore.
    p.push(ball(.13,.032,.07,-.24,.965,0,style==="citta"?leather:black),ball(.09,.024,.03,-.12,.965,0,style==="citta"?leather:black));
    p.push(paint(new T.TorusGeometry(.088,.009,5,20).translate(BB[0],BB[1],.05),chrome),paint(new T.TorusGeometry(.04,.012,5,12).translate(rear[0],rear[1],.05),chrome));
    p.push(tube([BB[0],BB[1]+.088,.05],[rear[0],rear[1]+.045,.05],.006,black),tube([BB[0],BB[1]-.088,.05],[rear[0],rear[1]-.045,.05],.006,black));
    // Manubri.
    const grip=STYLES[style].grip;
    if(style==="corsa"){
      p.push(tube(head,[.38,.96,0],.016,chrome),tube([.38,.96,0],[.46,.97,0],.016,black),tube([.46,.97,-.2],[.46,.97,.2],.014,black));
      for(const s of [-1,1])p.push(tube([.46,.97,s*.2],[.56,.95,s*.2],.016,black),tube([.56,.95,s*.2],[.57,.85,s*.2],.014,black),tube([.57,.85,s*.2],[.47,.81,s*.2],.014,black));
    }else{
      const y=grip[1];
      p.push(tube(head,[.37,y,0],.015,chrome),tube([.37,y,-.12],[.37,y,.12],.013,chrome));
      for(const s of [-1,1])p.push(tube([.37,y,s*.12],[grip[0]+.05,y,s*.25],.012,chrome),tube([grip[0]+.05,y,s*.25],[grip[0]-.05,y-.005,s*.33],.018,black),
        tube([grip[0]+.07,y,s*.25],[grip[0]+.01,y-.02,s*.33],.006,chrome));
      p.push(ball(.022,.022,.022,.35,y+.025,.1,chrome));
    }
    // Luci, parafanghi, portapacchi, cestino, borse, zaino termico.
    if(style!=="corsa"){
      p.push(ball(.035,.045,.045,.46,.8,0,"#fff6d8"),block(.02,.05,.07,-.7,.7,0,"#d1271d"));
      p.push(arc(R+.055,.012,.1,2.5,rear[0],rear[1],style==="citta"?color:black,3),arc(R+.055,.012,.65,1.75,front[0],front[1],style==="citta"?color:black,3));
      for(const s of [-1,1])p.push(tube([-.24,.74,s*.06],[-.78,.74,s*.06],.008,black),tube([-.7,.74,s*.06],[rear[0],rear[1],s*.075],.006,black));
      for(let i=0;i<4;i++)p.push(block(.02,.012,.14,-.34-i*.13,.745,0,black));
    }
    if(style==="citta"){
      const wicker="#a9793f";
      for(const s of [-1,1])for(let i=0;i<4;i++)p.push(block(.3,.022,.014,.58,.8+i*.068,s*.17,wicker),block(.014,.022,.34,.58+s*.15,.8+i*.068,0,wicker));
      for(let i=0;i<5;i++)for(const s of [-1,1])p.push(block(.016,.24,.016,.44+i*.07,.9,s*.17,"#8a5f2f"));
      p.push(block(.3,.016,.34,.58,.78,0,wicker));
    }
    if(style==="trekking")for(const s of [-1,1])p.push(block(.32,.28,.1,-.56,.57,s*.13,"#27566b"),block(.33,.09,.11,-.56,.7,s*.13,"#1b3d4d"));
    if(style==="consegne")p.push(block(.44,.42,.44,-.56,.97,0,"#12a08e"),block(.46,.05,.46,-.56,1.17,0,"#0c7568"),block(.012,.2,.3,-.785,.96,0,"#f3f5f1"));
    const g=mergeGeometries(p);bodies.set(key,g);return g;
  }
  const wheels=new Map();
  function wheelGeometry(style){
    const thin=style==="corsa",small=style==="scooter";
    const key=thin?"c":small?"s":"n";if(wheels.has(key))return wheels.get(key);
    const p=[paint(new T.TorusGeometry(R-(small?.07:thin?.014:.026),small?.07:thin?.014:.026,7,26),"#1a1b1d"),
      paint(new T.TorusGeometry(R-(small?.145:thin?.04:.062),small?.02:.011,5,24).scale(1,1,1.4),chrome),
      paint(new T.CylinderGeometry(.022,.022,.1,8).rotateX(Math.PI/2),chrome)];
    const n=small?5:14;
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2,s=i%2?1:-1,r=R-.06;
      p.push(small?block(.2,.045,.03,Math.cos(a)*.1,Math.sin(a)*.1,0,chrome,a):tube([Math.cos(a+.25*s)*.02,Math.sin(a+.25*s)*.02,s*.03],[Math.cos(a)*r,Math.sin(a)*r,0],.0035,"#c4cacd"));
    }
    const g=mergeGeometries(p);wheels.set(key,g);return g;
  }
  const crankGeometry=mergeGeometries([0,1].flatMap(k=>{
    const s=k?-1:1,x=s*CRANK,z=s*.085;
    return [tube([0,0,z],[x,0,z],.011,chrome),block(.095,.022,.085,x,0,s*.14,black)];
  }));
  const shadows=!window.TAXI_TOUCH;
  function mesh(parent,g){const m=new T.Mesh(g,material);m.castShadow=shadows;m.receiveShadow=shadows;parent.add(m);return m;}
  function build(style="citta",color=COLORS[0]){
    const g=rigid(new T.Group(),"asse"),inner=new T.Group();
    g.name="Bicicletta";g.add(inner);g.scale.setScalar(K);
    mesh(inner,bodyGeometry(style,color));
    const spin=[-.52,.54].map(x=>{const w=mesh(inner,wheelGeometry(style));w.position.set(x,R,0);return w;});
    const crank=mesh(inner,crankGeometry);crank.position.set(BB[0],BB[1],0);crank.visible=style!=="scooter";
    g.userData={style,color,inner,spin,crank,seat:null};
    scene.add(g);return g;
  }

  // ---------------- persone ----------------
  const helmets=["#f0f2f2","#c93a2f","#1d2a38","#e7b024"].map(c=>{
    const shell=paint(new T.SphereGeometry(1,16,9,0,Math.PI*2,0,Math.PI*.52).scale(.172,.15,.142),c),stripe=[-.05,0,.05].map(z=>block(.2,.02,.016,-.01,.137-Math.abs(z)*.3,z,black));
    return mergeGeometries([shell,...stripe,tube([.02,.01,.128],[.05,-.12,.03],.005,black),tube([.02,.01,-.128],[.05,-.12,-.03],.005,black)]);
  });
  // In sella le figure Microsoft (js/models3d.js, REAL): anche il ragazzo con la barba e la nonna.
  const CROWD=[5,6,1,7,0,8,3,2].map(i=>1000+i);
  let made=0;
  function person(model,helmet=true){
    const figure=rigid(new T.Group(),"dritto");figure.userData={rider:true,canSit:true};
    const r={figure,seat:new T.Group(),bones:null,helmet:null,fitted:false,raw:new Map()};
    r.seat.add(figure);dressPerson(figure,model);
    if(helmet){r.helmet=mesh(scene,helmets[made%helmets.length]);r.helmet.visible=false;}
    made++;return r;
  }
  const idle=[];
  const rider=()=>idle.pop()||person(CROWD[made%CROWD.length],![1000,1001,1003].includes(CROWD[made%CROWD.length]));
  function mount(g,r){
    const u=g.userData;if(u.seat===r)return;
    dismount(g);
    u.seat=r;u.inner.add(r.seat);r.seat.add(r.figure);r.seat.position.set(0,0,0);r.fitted=false;
    r.figure.position.set(0,0,0);r.figure.rotation.set(0,0,0);r.figure.scale.setScalar(personK/K);
    r.figure.visible=true;r.figure.userData.rider=true;r.figure.userData.down=false;
  }
  function dismount(g){
    const r=g.userData.seat;if(!r)return null;
    g.userData.seat=null;r.seat.removeFromParent();if(r.helmet)r.helmet.visible=false;return r;
  }
  // La persona scende e diventa un pedone libero, mosso da chi la chiama.
  function walk(r,x,y,angle){
    r.figure.userData.rider=false;r.raw.clear();
    scene.add(r.figure);r.figure.scale.setScalar(personK);r.figure.position.set(x,.35,y);r.figure.rotation.set(0,-angle,0);r.figure.visible=true;return r;
  }
  function recycle(r){r.figure.removeFromParent();if(r.helmet)r.helmet.visible=false;idle.push(r);}

  // ---------------- posa ----------------
  function pose(g,b,dt=0){
    const u=g.userData,down=b.down>0,scooter=u.style==="scooter";
    g.position.set(b.x,floorOf(b,scooter)+(down?.15*K:0),b.y);
    // Le strade sono spezzate: la direzione si ammorbidisce e la bici piega in curva.
    const want=-b.angle,delta=Math.atan2(Math.sin(want-(u.yaw??want)),Math.cos(want-(u.yaw??want)));
    const jump=!dt||Math.abs(delta)>1.6||u.yaw===undefined;
    const step=jump?delta:delta*(1-Math.exp(-7*dt));
    u.yaw=(u.yaw??want)+step;g.rotation.y=u.yaw;
    const moving=(b.speed??b.sp??0)>1&&!(b.halt>0)&&!down;
    u.tilt=jump||!dt?0:T.MathUtils.damp(u.tilt||0,moving?T.MathUtils.clamp(-step/dt*.22,-.3,.3):0,6,dt);
    u.stand=T.MathUtils.damp(u.stand||0,moving||down?0:1,9,dt||.016);
    if(down){u.inner.rotation.set(1.45,0,0);u.inner.position.set(0,.1,-.55);}
    else{u.inner.rotation.set((u.tilt||0)+(moving?Math.sin(b.ph*1.05)*.018:0)+.07*u.stand,0,0);u.inner.position.set(0,0,0);}
    u.angle=-b.ph*1.05;
    for(const w of u.spin)w.rotation.z=-b.ph*1.465;
    u.crank.rotation.z=u.angle;
  }
  const A=V(),B=V(),C=V(),D=V(),P=V(),Q=V(),N=V(),target=V(),q=new T.Quaternion(),m4=new T.Matrix4();
  // Ruota l'osso perché il punto "from" (mondo) finisca in direzione di "to": conti nello spazio del genitore, esatti anche sul colle.
  function aim(bone,from,to){
    const p=bone.parent;
    N.copy(from);p.worldToLocal(N).sub(bone.position).normalize();
    Q.copy(to);p.worldToLocal(Q).sub(bone.position).normalize();
    bone.quaternion.premultiply(q.setFromUnitVectors(N,Q));bone.updateWorldMatrix(false,true);
  }
  function limb(upper,lower,end,to,pole){
    upper.getWorldPosition(A);lower.getWorldPosition(B);end(C);
    const a=A.distanceTo(B),b=B.distanceTo(C);
    D.copy(to).sub(A);const d=T.MathUtils.clamp(D.length(),Math.abs(a-b)+.01,(a+b)*.998);D.normalize();
    const along=(a*a+d*d-b*b)/(2*d),h=Math.sqrt(Math.max(0,a*a-along*along));
    P.copy(pole).addScaledVector(D,-pole.dot(D)).normalize();
    aim(upper,B,P.multiplyScalar(h).add(A).addScaledVector(D,along).clone());
    end(C);aim(lower,C,to);
  }
  // Il mixer può saltare un osso fermo: si ripristina il valore precedente prima di sommare la posa.
  function bend(r,bone,axis,angle){
    if(!bone)return;
    const s=r.raw.get(bone);
    if(s&&bone.quaternion.equals(s.out))bone.quaternion.copy(s.base);
    const base=bone.quaternion.clone();
    N.copy(axis).transformDirection(m4.copy(bone.parent.matrixWorld).invert());
    bone.quaternion.premultiply(q.setFromAxisAngle(N,angle));
    r.raw.set(bone,{base,out:bone.quaternion.clone()});bone.updateWorldMatrix(false,true);
  }
  const lateral=V(),forward=V(),up=V(),pole=V();
  function sit(g){
    const u=g.userData,r=u.seat,s=STYLES[u.style],inner=u.inner;
    if(!r)return;
    g.updateWorldMatrix(true,true);
    if(!r.bones){
      const get=n=>r.figure.getObjectByName(n);
      if(!get("Hips"))return;
      r.bones={hips:get("Hips"),abdomen:get("Abdomen"),torso:get("Torso"),neck:get("Neck"),head:get("Head"),
        limbs:["L","R"].map(k=>({ua:get("UpperArm"+k),la:get("LowerArm"+k),wrist:get("Wrist"+k),ul:get("UpperLeg"+k),ll:get("LowerLeg"+k),foot:get("Foot"+k),ankle:null}))};
      for(const l of r.bones.limbs)l.ankle=l.ll.worldToLocal(l.foot.getWorldPosition(V()));
    }
    const o=r.bones;
    // Bacino sulla sella (una volta sola: le ossa si caricano dopo).
    if(!r.fitted){
      inner.worldToLocal(o.hips.getWorldPosition(A));
      r.seat.position.x+=s.hip[0]-A.x;r.seat.position.y+=s.hip[1]+.03-A.y;r.seat.position.z-=A.z;
      r.fitted=true;r.seat.updateWorldMatrix(true,true);
    }
    forward.set(1,0,0).transformDirection(inner.matrixWorld);lateral.set(0,0,1).transformDirection(inner.matrixWorld);up.set(0,1,0).transformDirection(inner.matrixWorld);
    bend(r,o.abdomen,lateral,-s.lean*.55);bend(r,o.torso,lateral,-s.lean*.6);bend(r,o.neck,lateral,s.lean*.85);
    // z locale positivo = destra del ciclista (muso verso +x).
    o.limbs.forEach((l,i)=>{
      const side=i?1:-1;
      target.set(s.grip[0]-.03,s.grip[1]+.035,side*s.grip[2]);inner.localToWorld(target);
      pole.copy(up).multiplyScalar(-1).addScaledVector(lateral,side*.55).addScaledVector(forward,-.35);
      limb(l.ua,l.la,v=>l.wrist.getWorldPosition(v),target.clone(),pole.clone());
      const a=u.angle+(i?0:Math.PI);
      if(u.style==="scooter")target.set(.12,.42,side*.12);
      else target.set(BB[0]+Math.cos(a)*CRANK-.05,BB[1]+Math.sin(a)*CRANK+.085,side*.125);
      // Da fermo appoggia il piede sinistro a terra.
      if(!i&&u.stand>.01)target.lerp(P.set(-.05,.09,-.3),u.stand);
      inner.localToWorld(target);
      pole.copy(forward).addScaledVector(up,.35).addScaledVector(lateral,side*.12);
      limb(l.ul,l.ll,v=>l.ll.localToWorld(v.copy(l.ankle)),target.clone(),pole.clone());
      l.foot.position.copy(l.foot.parent.worldToLocal(target.clone()));l.foot.updateWorldMatrix(false,true);
    });
    if(r.helmet){
      const h=r.helmet;h.visible=true;
      if(h.parent!==scene)scene.add(h);
      if(!r.rest){r.rest=new T.Quaternion();o.head.getWorldQuaternion(r.rest).invert();g.getWorldQuaternion(q);r.rest.multiply(q);}
      o.head.getWorldQuaternion(h.quaternion).multiply(r.rest);
      h.scale.setScalar(K);o.head.getWorldPosition(h.position);
      h.position.addScaledVector(V(0,1,0).applyQuaternion(h.quaternion),.09*K).addScaledVector(V(1,0,0).applyQuaternion(h.quaternion),.006*K);
    }
  }

  // ---------------- elenco della simulazione ----------------
  const live=new Map(),spare=new Map();
  const styleOf=(b,ultra)=>ultra&&b.color===2?"scooter":["citta","trekking","citta","corsa","consegne","trekking","citta","corsa"][b.color%8];
  function put(g){
    const r=dismount(g);if(r)recycle(r);
    g.visible=false;const k=g.userData.style+g.userData.color;
    if(!spare.has(k))spare.set(k,[]);spare.get(k).push(g);
  }
  function update(list,dt,ultra){
    const alive=new Set(list);
    for(const [b,g] of live)if(!alive.has(b)){live.delete(b);put(g);}
    for(const b of list){
      let g=live.get(b);
      if(!g){
        const style=styleOf(b,ultra),color=COLORS[(b.color*3+1)%8];
        g=spare.get(style+color)?.pop()||build(style,color);
        g.userData.yaw=undefined;live.set(b,g);mount(g,rider());
      }
      g.visible=true;pose(g,b,dt);
    }
  }
  // Toglie una bici dalla simulazione e la consegna a chi la ruba (ciclista ancora in sella).
  function take(b){const g=live.get(b);live.delete(b);return g||null;}
  const extra=new Set();
  // Dopo updateModels: le ossa hanno la posa di riposo del fotogramma.
  function after(){
    for(const g of live.values())if(g.visible)sit(g);
    for(const g of extra)if(g.visible&&g.userData.seat)sit(g);
  }
  return {build,person,rider,mount,dismount,walk,recycle,pose,update,take,put,after,extra,COLORS};
}
