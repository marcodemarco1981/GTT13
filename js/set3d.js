// Facciata scenografica indipendente dalla città: prima e dopo le riprese.
export function filmSet(T,scene,site,fx,audio){
  const mobile=!!window.TAXI_TOUCH,root=new T.Group(),whole=new T.Group(),ruin=new T.Group();
  root.name="DA SAVIANO";ruin.name="Facciata danneggiata";
  root.position.set(site.x,0,site.y);root.rotation.y=2.03;
  root.add(whole,ruin);scene.add(root);
  let seed=3801;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cube=new T.BoxGeometry(),mat=new T.MeshStandardMaterial({roughness:.9});
  function masonry(parent){
    const batch=new T.InstancedMesh(cube,mat,420),o=new T.Object3D();
    batch.count=0;batch.receiveShadow=true;parent.add(batch);
    const add=(x,y,z,w,h,d,color,angle=0,tilt=0)=>{
      o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(tilt,0,angle);o.updateMatrix();
      batch.setMatrixAt(batch.count,o.matrix);batch.setColorAt(batch.count++,new T.Color(color));
    };
    add.mesh=batch;
    return add;
  }
  for(const broken of [false,true]){
    const group=broken?ruin:whole,box=masonry(group);
    box(0,12,-2,34,24,10,broken?0x211c1e:0x826455);
    const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=768;
    const c=canvas.getContext("2d");
    c.fillStyle="#c29471";c.fillRect(0,0,1024,768);
    for(let y=0;y<768;y+=14)for(let x=-(y%28?24:0);x<1024;x+=48){
      c.fillStyle=`rgba(92,43,20,${rand()*.28})`;c.fillRect(x,y,46,12);
    }
    for(let i=0;i<32000;i++){
      c.fillStyle=rand()<.6?"#241c191c":"#fff7dd24";
      c.fillRect(rand()*1024,rand()*768,rand()*5,rand()*4);
    }
    for(const y of [0,350,738]){
      c.fillStyle="#60453b";c.fillRect(0,y,1024,30);
      c.fillStyle="#e3c9a1";c.fillRect(0,y,1024,21);
    }
    for(const y of [85,465])for(const x of [51,257,463,669,875]){
      c.fillStyle="#edd9b8";c.fillRect(x-13,y-14,126,236);
      c.fillStyle="#231f20";c.fillRect(x,y,100,206);
      for(let j=0;j<6;j++){
        c.fillStyle=broken&&rand()<.7?"#141315":j%3?"#455261":"#677789";
        c.fillRect(x+5+j%2*47,y+5+Math.floor(j/2)*67,42,61);
      }
      c.fillStyle="#faf1d5";c.fillRect(x-18,y+209,136,12);
    }
    c.fillStyle="#18333c";c.fillRect(252,351,520,93);
    c.fillStyle="#ffe7a4";c.font="900 52px system-ui";c.textAlign="center";c.fillText("DA SAVIANO",512,415);
    if(broken){
      for(let i=0;i<150;i++){
        const x=502+(rand()-.5)*410,y=rand()*638;
        const g=c.createRadialGradient(x,y,0,x,y,60+rand()*152);
        g.addColorStop(0,"#151113cf");g.addColorStop(1,"#18111500");
        c.fillStyle=g;c.fillRect(x-220,y-220,440,440);
      }
      c.strokeStyle="#201916";c.lineWidth=4;
      for(let i=0;i<30;i++){
        const a=i*2.4;c.beginPath();c.moveTo(500,400);
        for(let r=25;r<300+rand()*180;r+=22)c.lineTo(500+Math.cos(a)*r+rand()*18,400+Math.sin(a)*r+rand()*23);
        c.stroke();
      }
      c.globalCompositeOperation="destination-out";c.fillStyle="black";c.beginPath();
      for(let i=0;i<70;i++){
        const a=i*Math.PI/35,r=.7+rand()*.37;
        c.lineTo(502+261*r*Math.cos(a),391+309*r*Math.sin(a));
      }
      c.fill();c.globalCompositeOperation="source-over";
      for(let i=0;i<25;i++)c.clearRect(346+i*13,0,14,rand()*105);
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const wall=new T.Mesh(new T.PlaneGeometry(34,24),new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.94}));
    wall.position.set(0,12.25,6);group.add(wall);
    for(const sign of [-1,1]){
      box(sign*16.6,12,4.6,1,24,3.4,0xab907a);
      box(sign*(broken?11.8:8.5),24,4.7,broken?10.4:17,1.15,4,broken?0x4b3932:0xb57954);
      box(sign*12,12.6,6.35,9.9,.65,.9,broken?0x776558:0xe8cda4);
    }
    if(broken){
      for(const s of [-1,1]){
        box(s*4.9,11.8,5,7,.7,1.6,0x4a3530,s*.29);
        box(s*5,10,4.4,.48,18,.48,0x241d1c,s*.14);
        for(let i=0;i<7;i++)box(s*(4+i*.45),18,5.6,.09,5+rand()*4,.09,0x312c29,s*rand()*.29);
      }
      // Solai spezzati: sotto i focolai restano assi, mattoni e ferri.
      for(const [x,y,z] of [[-5,5.3,6.6],[3,10.8,6.7],[1,18.9,5.9]]){
        box(x,y,z,6.4,.6,3.8,0x382a26,x*.018);
        for(let i=0;i<10;i++)box(x+(rand()-.5)*6,y+rand()*.65,z+rand(),1.1,.63,.95,0x693e2b,rand()*.7);
        for(let i=0;i<3;i++)box(x+i*1.6-2,y-1.6,z,.11,3.4,.14,0x352a29,rand()-.5);
      }
      for(let i=0;i<90;i++){
        const a=rand()*Math.PI*2,r=6+rand()*1.8;
        box(Math.cos(a)*r,12+Math.sin(a)*r*1.22,5.85,.45+rand(),.35+rand()*.6,.8,rand()<.5?0x643a2b:0x443832,a);
      }
      for(let i=0;i<150;i++){
        const x=(rand()-.5)*28,z=rand()*8;
        box(x,.48+rand()*2.2*(1-z/8),6+z,.5+rand()*2,.35+rand(),.6+rand(),
          [0x322c2c,0x91503b,0x726057,0x443b37][i%4],rand()*3,rand()*2);
      }
    }
  }
  // Noise carried upward through each flame. Only the small quads are shaded.
  const plane=new T.PlaneGeometry(1,1),clock={value:0},fires=[];
  // Campionamento lungo il raggio nel volume della breccia.
  const heat={value:1};
  const volume=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:clock,heat},
    vertexShader:`varying vec3 entry,eye;
      void main(){
        entry=position;eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 entry,eye;uniform float time,heat;
      void main(){
        const int N=${mobile?7:15};
        vec3 dir=normalize(entry-eye);
        vec3 path=(sign(dir)*.5-entry)/(dir+vec3(.000001));
        float stepSize=min(path.x,min(path.y,path.z))/float(N);
        vec4 acc=vec4(0.);
        for(int i=0;i<N;i++){
          vec3 p=entry+dir*(float(i)+.5)*stepSize;
          float h=p.y+.5;
          vec3 q=p*vec3(19.,12.,16.)-vec3(0.,time*5.,0.);
          float eddy=dot(sin(q+sin(q.yzx*1.72)),cos(q.zxy*.67))*.093;
          float f=.5-length(p.xz)-h*.41+eddy;
          float density=smoothstep(.0,.27,f)*smoothstep(0.,.16,h)*(1.-smoothstep(.59,1.,h));
          float a=1.-exp(-density*stepSize*heat*6.);
          vec3 col=mix(vec3(.16,.026,.008),vec3(3.2,1.04,.04),smoothstep(.11,.45,f));
          acc+=vec4(col,1.)*a*(1.-acc.a);
        }
        gl_FragColor=vec4(acc.rgb/max(acc.a,.001),acc.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  volume.name="Fuoco volumetrico";volume.position.set(0,12,8);volume.scale.set(18,22,10);
  volume.renderOrder=4;ruin.add(volume);
  function fire(x,y,z,w,h,burst=false){
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{time:clock,seed:{value:rand()*15},burst:{value:+burst},alpha:{value:1}},
      vertexShader:`varying vec2 v;
        void main(){v=uv;vec4 p=modelViewMatrix[3];
          p.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
          gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec2 v;
        uniform float time,seed,burst,alpha;
        float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
        void main(){
          vec2 uv=v*2.-1.;vec2 q=uv*vec2(3.2,2.)+vec2(seed,-time*4.3);
          float n=noise(q)*.55+noise(q*2.25)*.3+noise(q*5.2)*.15;
          float d=mix(length(vec2(uv.x*(1.+v.y)+.24*sin(time*6.+seed+v.y*6.),v.y*1.25)),length(uv),burst);
          float a=1.-d+(n-.55)*1.13;
          float fade=smoothstep(.02,.31,a)*(1.-smoothstep(.76,1.,max(abs(uv.x),abs(uv.y))));
          vec3 col=mix(vec3(.18,.018,.002),vec3(2.4,.24,.006),smoothstep(.08,.51,a));
          col=mix(col,vec3(3.2,1.65,.32),smoothstep(.49,.94,a));
          col*=mix(.85,.52,burst);
          if(burst>.5){
            float hot=smoothstep(.22,.62,a+.16*alpha);
            col=mix(vec3(.038,.024,.021)*(.5+n),col,hot);
          }
          gl_FragColor=vec4(col,alpha*fade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const m=new T.Mesh(plane,material);m.position.set(x,y,z);m.scale.set(w,h,1);
    m.renderOrder=burst?5:3;ruin.add(m);fires.push({m,x,y,w,h,burst});
  }
  for(const [x,y,z,w,h] of [[-5,10,6.5,8,14],[3,15,6.7,8,12],[0,6,6.8,11,12],[-8,4,9,5,7],[6,4,10,7,9],[1,23,5,7,12]])fire(x,y,z,w,h);
  for(let i=0;i<(mobile?4:8);i++)fire(Math.sin(i*2.4)*9,9+i%3*3,9+i%4*2,22+i,23+i,true);
  const lamp=new T.PointLight(0xff7624,0,78,1.55);
  lamp.position.set(0,10,12);ruin.add(lamp);
  const count=mobile?32:94,positions=new T.BufferAttribute(new Float32Array(count*3),3);
  const ashGeo=new T.BufferGeometry();ashGeo.setAttribute("position",positions);
  const ash=new T.Points(ashGeo,new T.PointsMaterial({color:0xff9a30,size:.27,transparent:true,opacity:.91,
    depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  ash.frustumCulled=false;ash.renderOrder=6;ruin.add(ash);
  const chunks=masonry(ruin);
  const falling=chunks.mesh;
  const trajectories=[];
  for(let i=0;i<(mobile?10:21);i++){
    chunks(0,0,0,1,1,1,i%3?0x754133:0x8c8172);
    trajectories.push({x:(rand()-.5)*12,y:14+rand()*10,v:(rand()-.5)*10,w:1+rand()*2.9});
  }
  const piece=new T.Object3D();
  const origin=root.localToWorld(new T.Vector3(0,10,8));
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let age=Infinity,smoke=0,embers=0;
  function hit(distance){
    falling.visible=true;
    age=smoke=embers=0;
    const {x,y,z}=origin,k=1/(1+distance*.013);
    const point={x,y:z};
    if(!audio.mix?.effect(distance>76?"blast-far":"blast",.84,point)){
      audio.thud(k*1.45);
      audio._noise(.38,.57*k,"bandpass",1100*k,1);
      audio._noise(1.6,.72*k,"lowpass",245,.85,.045);
    }
    audio.mix?.effect("glass",.35,point,"fx",.07);
    audio.mix?.effect("rubble",.38,point,"fx",.23);
    fx.emitDebris(x,y,z,mobile?26:62,"#923d22",.34,-.16,68);
    fx.emitSparks(x,y,z,mobile?32:78,.3,-.15,82);
    for(let i=0;i<(mobile?8:18);i++)fx.emitSmoke(x,4+i%4*2,z,{size:10,grow:3.5,up:16,spread:33,life:3.6,opacity:.8,wind:true});
  }
  function frame(dt,s,distance){
    root.visible=!!s&&s.stage>=2&&distance<540;
    if(!root.visible)return;
    ruin.visible=s.stage>=4;whole.visible=!ruin.visible;
    if(!ruin.visible)return;
    age=s.fireAge;clock.value+=dt;
    heat.value=1-T.MathUtils.smoothstep(age,16,38);
    volume.visible=heat.value>0&&distance<165;
    ash.visible=heat.value>0;
    ash.material.opacity=.91*heat.value;
    const t=clock.value;
    if(age<2.1||falling.visible){
      for(let i=0;i<trajectories.length;i++){
        const {x,y,v,w}=trajectories[i],a=Math.max(0,age-.12-i*.027);
        const fall=Math.min(a,Math.sqrt((y-1.15)/20));
        piece.position.set(x+v*fall,y-20*fall*fall,6+fall*(2+w));
        piece.scale.set(w,.55+.15*w,.85);piece.rotation.set(fall*v,.4*fall,fall*(i%4-2)*3);
        piece.updateMatrix();falling.setMatrixAt(i,piece.matrix);
      }
      falling.instanceMatrix.needsUpdate=true;falling.frustumCulled=false;
      if(age>=2.1)falling.visible=false;
    }
    lamp.intensity=(reduced.matches?800:5200)*Math.exp(-age*12)+190+55*Math.sin(t*18)+32*Math.sin(t*32);
    lamp.intensity*=heat.value;
    for(const {m,x,y,w,h,burst} of fires){
      if(burst){
        const a=(age-(w-22)*.032)/1.16;
        m.visible=a>=0&&a<1;
        if(!m.visible)continue;
        const size=.1+1.25*(1-Math.exp(-a*7));
        m.scale.set(w*size,h*size,1);m.position.setX(x*size);m.position.y=y+a*16;
        m.material.uniforms.alpha.value=1-T.MathUtils.smoothstep(a,.23,1);
      }else{
        m.visible=heat.value>0;
        m.material.uniforms.alpha.value=heat.value;
        m.scale.y=h*(.84+.16*Math.sin(9*t+x)+.08*Math.sin(4*t+x));
        m.position.y=y+(m.scale.y-h)*.41;
      }
    }
    if(distance>240||age>46)return;
    for(let i=0;i<count;i++){
      const u=(t*(.28+.07*(i%5))+i*.618)%1;
      positions.setXYZ(i,6*Math.sin(i*53)+u*4*Math.sin(i+t*3)-u*u*5,
        2+u*(16+i%18),7+i%6+Math.sin(i+u*5));
    }
    positions.needsUpdate=true;
    if((smoke-=dt)<=0){
      smoke=mobile ? .26 : .14;
      fx.emitSmoke(origin.x+(rand()-.5)*10,13+rand()*6,origin.z,{size:8,grow:3,life:4,up:11,opacity:.2+.54*heat.value,color:age>23?"#afa8a1":"#302b2a",wind:true});
    }
    if(heat.value>0&&(embers-=dt)<=0){
      embers=.28+rand()*.39;fx.emitSparks(origin.x,8+rand()*7,origin.z,mobile?2:5,0,0,32);
    }
  }
  const normal=new T.Quaternion();
  function shot(camera,s){
    if(!root.visible||!(s.stage===3||s.stage===4&&age<3.4))return;
    const blend=s.stage===3?T.MathUtils.smoothstep(s.flight,0,.8):1-T.MathUtils.smoothstep(age,2.1,3.4);
    normal.copy(camera.quaternion);
    camera.lookAt(origin.x,12,origin.z);
    camera.quaternion.slerp(normal,1-blend);
    if(s.stage===4&&age<.65&&!reduced.matches&&document.getElementById("blast-shake").checked){
      const amount=.45*(1-age/.65)**2;
      camera.position.y+=amount*Math.sin(age*86);
      camera.rotation.z+=amount*.034*Math.sin(age*64);
    }
  }
  return {root,frame,hit,shot,get filming(){return root.visible&&age<3.4}};
}
