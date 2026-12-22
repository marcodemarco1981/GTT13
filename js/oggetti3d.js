// Modelli degli oggetti dello zaino (in mano, in volo e come icone della ruota). Muso verso +x, origine nell'impugnatura.
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
export function createItems(T){
  const mobile=!!window.TAXI_TOUCH,seg=mobile?14:24;
  const M=(color,roughness=.6,metalness=0,more={})=>new T.MeshStandardMaterial({color,roughness,metalness,...more});
  const olive=M(0x4f5d33,.55,.3),steel=M(0xaab1b5,.3,.8),dark=M(0x1e2226,.5,.35),brass=M(0xc9a04a,.35,.7);
  const put=(g,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=!mobile;g.add(m);return m;};
  const lathe=p=>new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),seg);
  const cyl=(a,b,h,n=seg)=>new T.CylinderGeometry(a,b,h,n);
  // Corpo a scacchi: la sfera viene incisa lungo meridiani e paralleli.
  const pineapple=(()=>{
    const g=new T.SphereGeometry(.44,mobile?32:64,mobile?24:44),p=g.attributes.position,v=new T.Vector3();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);const a=Math.atan2(v.z,v.x),t=Math.acos(T.MathUtils.clamp(v.y/.44,-1,1));
      const cut=Math.min(Math.abs(Math.sin(a*4)),Math.abs(Math.sin(t*3.5))),pole=T.MathUtils.smoothstep(Math.sin(t),.25,.45);
      const k=1-.13*(1-T.MathUtils.smoothstep(cut,.06,.32))*pole;p.setXYZ(i,v.x*k,v.y*k*1.22,v.z*k);
    }
    g.computeVertexNormals();return g;
  })();
  function grenade(){
    const g=new T.Group();
    put(g,pineapple,olive);put(g,cyl(.17,.2,.16),steel,0,.56);put(g,cyl(.13,.13,.2),dark,0,.7);
    put(g,cyl(.445,.445,.05),M(0xd9b23a,.6),0,.02).scale.set(.93,1,.93);
    // Leva di sicurezza che scende lungo il fianco, spoletta e anello.
    const lever=new T.Shape([[-.12,.82],[.2,.82],[.36,.7],[.56,.2],[.55,-.14],[.49,-.14],[.49,.18],[.31,.62],[.17,.73],[-.12,.73]].map(([x,y])=>new T.Vector2(x,y)));
    put(g,new T.ExtrudeGeometry(lever,{depth:.18,bevelEnabled:false}).translate(0,0,-.09),steel);
    put(g,new T.TorusGeometry(.17,.028,8,24),brass,-.26,.72,.1,0,.5,0);put(g,cyl(.022,.022,.4,8),brass,-.05,.76,0,Math.PI/2);
    return g;
  }
  const glass=new T.MeshStandardMaterial({color:0x6f8f4a,roughness:.08,metalness:.05,transparent:true,opacity:.5,side:T.DoubleSide,depthWrite:false});
  const fuel=M(0xd8862a,.2,0,{emissive:0x5a2a05,emissiveIntensity:.6}),cloth=M(0xe9e0c9,.95,0,{side:T.DoubleSide});
  const flames=[[0xff5a12,1,.75],[0xffa726,.68,.85],[0xfff0a8,.36,.95]].map(([color,k,opacity])=>({k,mat:new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false})}));
  const flameGeo=lathe([[0,0],[.13,.05],[.19,.2],[.16,.42],[.08,.7],[0,1]]);
  function molotov(){
    const g=new T.Group();
    put(g,lathe([[0,-.7],[.29,-.7],[.31,-.64],[.31,.12],[.25,.34],[.11,.56],[.1,.86],[.13,.88],[.13,.94],[.1,.94]]),glass).renderOrder=2;
    put(g,lathe([[0,-.66],[.27,-.66],[.28,-.6],[.28,.02],[0,.02]]),fuel);
    put(g,cyl(.317,.317,.42,seg),M(0xefe5cd,.85),0,-.26);put(g,cyl(.319,.319,.09,seg),M(0xb5342a,.8),0,-.16);
    // Straccio: tappo nel collo e lembo che pende.
    put(g,cyl(.095,.1,.3),cloth,0,.92);
    const rag=new T.PlaneGeometry(.26,.62,4,8),p=rag.attributes.position;
    for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i);p.setZ(i,.05*Math.sin(x*22+y*6)+(.31-y)*.12);p.setX(i,x*(1+(.31-y)*.5));}
    rag.computeVertexNormals();put(g,rag,cloth,.15,.74,0,0,Math.PI/2,0);
    const fire=new T.Group();fire.name="Fiammella";fire.position.y=1.02;g.add(fire);
    for(const f of flames){const m=new T.Mesh(flameGeo,f.mat);m.scale.set(f.k*1.25,f.k,f.k*1.25);m.renderOrder=3;fire.add(m);}
    return g;
  }
  const flicker=(g,t)=>{const f=g.getObjectByName("Fiammella");if(f)f.scale.set(.85+.2*Math.sin(t*23),.85+.28*Math.sin(t*31+1),.85+.2*Math.cos(t*27));};
  function torch(){
    const g=new T.Group(),z=Math.PI/2;
    put(g,cyl(.2,.2,1.5),dark,.1,0,0,0,0,z);for(let i=0;i<6;i++)put(g,cyl(.215,.215,.06),M(0x343a40,.7,.2),-.4+i*.15,0,0,0,0,z);
    put(g,cyl(.2,.38,.42),dark,1.02,0,0,0,0,z);put(g,cyl(.4,.4,.16),steel,1.28,0,0,0,0,z);
    put(g,cyl(.34,.34,.03),M(0xfff3cc,.2,0,{emissive:0xffd98a,emissiveIntensity:1.6}),1.365,0,0,0,0,z);
    put(g,new T.BoxGeometry(.24,.07,.14),M(0xc0392b,.5),.55,.21);put(g,cyl(.22,.2,.12),steel,-.68,0,0,0,0,z);
    return g;
  }
  function camera(){
    const g=new T.Group(),z=Math.PI/2,skin=M(0x2a2d31,.85);
    put(g,new T.BoxGeometry(.6,1,1.6),dark);put(g,new T.BoxGeometry(.62,.62,1.62),skin,0,-.08);put(g,new T.BoxGeometry(.6,.13,1.6),M(0xb9bfc3,.35,.7),0,.52);
    put(g,new T.BoxGeometry(.5,.34,.56),dark,0,.7);put(g,new T.BoxGeometry(.74,.8,.28),skin,.06,-.04,.68);
    put(g,cyl(.42,.42,.3),dark,.42,-.04,-.1,0,0,z);put(g,cyl(.37,.4,.34),M(0x33383d,.5,.3),.7,-.04,-.1,0,0,z);put(g,cyl(.38,.38,.05),steel,.86,-.04,-.1,0,0,z);
    put(g,new T.SphereGeometry(.32,seg,12,0,Math.PI*2,0,Math.PI*.35),M(0x23406a,.05,.4,{emissive:0x1a2b55,emissiveIntensity:.5}),.66,-.04,-.1,0,0,-z);
    put(g,cyl(.1,.1,.12),M(0xc0392b,.4),.05,.63,.6);put(g,cyl(.16,.16,.12),steel,-.05,.63,-.6);
    return g;
  }
  function kit(){
    const g=new T.Group(),red=M(0xc22b2b,.45),white=M(0xf7f4ee,.5);
    put(g,new T.BoxGeometry(1.7,1.15,.62),red,0,-.6);put(g,new T.BoxGeometry(1.74,.07,.66),M(0x8d1c1c,.5),0,-.42);
    for(const s of [-1,1]){put(g,new T.BoxGeometry(.22,.68,.03),white,0,-.62,s*.32);put(g,new T.BoxGeometry(.68,.22,.03),white,0,-.62,s*.32);put(g,new T.BoxGeometry(.16,.2,.05),steel,s*.55,-.42,.33);}
    put(g,new T.TorusGeometry(.3,.055,10,24,Math.PI),dark,0,-.03);
    return g;
  }
  function film(){
    const g=new T.Group(),reel=M(0x9aa3aa,.35,.65),z=Math.PI/2;
    const disc=new T.Shape();disc.absarc(0,0,.8,0,Math.PI*2);
    for(let i=0;i<5;i++){const h=new T.Path();h.absarc(Math.cos(i*1.257)*.45,Math.sin(i*1.257)*.45,.2,0,Math.PI*2,true);disc.holes.push(h);}
    const geo=new T.ExtrudeGeometry(disc,{depth:.05,bevelEnabled:false,curveSegments:mobile?12:22});
    for(const s of [-.2,.16])put(g,geo,reel,0,0,s);
    put(g,cyl(.68,.68,.3),M(0x2b2320,.4,.1),0,0,0,z);put(g,cyl(.16,.16,.5),steel,0,0,0,z);
    put(g,new T.BoxGeometry(.9,.02,.3),M(0x3a2c22,.4),.62,-.7,0,0,0,-.5);
    return g;
  }
  // Pugno chiuso, solo per l'icona.
  function fist(){
    const g=new T.Group(),skin=M(0xd7a182,.62),sleeve=M(0x7a7f76,.9);
    put(g,new T.CapsuleGeometry(.36,.42,6,seg),skin,-.12,0,0,Math.PI/2).scale.set(1.12,1,1.18);
    for(let i=0;i<4;i++){
      const z=-.42+i*.28,k=[.96,1.04,1,.88][i];
      put(g,new T.CapsuleGeometry(.155,.26*k,6,16),skin,.2,.16,z,0,0,Math.PI/2-.12);
      put(g,new T.CapsuleGeometry(.15,.24*k,6,16),skin,.46,-.08,z,0,0,.06);
      put(g,new T.CapsuleGeometry(.135,.12,6,16),skin,.28,-.3,z,0,0,Math.PI/2+.3);
    }
    put(g,new T.CapsuleGeometry(.15,.34,6,16),skin,.42,-.2,-.5,.75,0,.25);
    put(g,new T.CylinderGeometry(.33,.38,.6,seg),skin,-.74,-.06,0,0,0,Math.PI/2);put(g,new T.CylinderGeometry(.46,.5,.5,seg),sleeve,-1.2,-.08,0,0,0,Math.PI/2);
    return g;
  }
  // ---------- icone: il modello vero, reso una volta in una texture e copiato in un canvas ----------
  let stage,camera2,target;
  function icon(renderer,object,canvas,{yaw=-.5,pitch=.25,roll=0,zoom=1}={},environment=null){
    if(!stage){
      stage=new T.Scene();camera2=new T.OrthographicCamera(-1,1,1,-1,.1,50);
      const key=new T.DirectionalLight(0xfff3de,3.2),rim=new T.DirectionalLight(0x9fd0ff,2.6);key.position.set(3,5,6);rim.position.set(-5,3,-4);
      stage.add(key,rim,new T.HemisphereLight(0xe4efff,0x50463c,1.7));
    }
    const W=canvas.width,H=canvas.height;
    if(!target||target.width!==W||target.height!==H){target?.dispose();target=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4});}
    stage.environment=environment;
    const holder=new T.Group(),turn=new T.Group();turn.add(object);holder.add(turn);turn.rotation.y=yaw;holder.rotation.set(pitch,0,roll);stage.add(holder);
    holder.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(holder,true),c=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3());
    const h=Math.max(s.y,s.x*H/W)*.53/zoom,w=h*W/H;
    Object.assign(camera2,{left:-w,right:w,top:h,bottom:-h});camera2.position.set(c.x,c.y,c.z+20);camera2.updateProjectionMatrix();
    const old=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),auto=renderer.autoClear;
    const data=new Uint16Array(W*H*4);
    try{
      renderer.autoClear=true;renderer.setClearColor(0,0);renderer.setRenderTarget(target);renderer.clear();renderer.render(stage,camera2);
      renderer.readRenderTargetPixels(target,0,0,W,H,data);
    }finally{renderer.setRenderTarget(old);renderer.setClearColor(clear,alpha);renderer.autoClear=auto;stage.remove(holder);}
    const image=new ImageData(W,H),half=T.DataUtils.fromHalfFloat,out=image.data;let seen=0;
    const tone=v=>{v=Math.max(0,v);v=v*(1+v*.12)/(1+v*.62);return 255*Math.min(1,v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055);};
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=((H-1-y)*W+x)*4,o=(y*W+x)*4,a=Math.min(1,half(data[i+3]));if(a<.004)continue;
      seen++;for(let k=0;k<3;k++)out[o+k]=tone(half(data[i+k])/a);out[o+3]=a*255;
    }
    if(!seen)return false;
    canvas.getContext("2d").putImageData(image,0,0);return true;
  }
  return {grenade,molotov,torch,camera,kit,film,fist,flicker,icon};
}
