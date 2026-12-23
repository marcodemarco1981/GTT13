// Materiali dei palazzi: famiglie fotografiche (Poly Haven, CC0) con invecchiamento calcolato nello shader.
// Le foto sono proiettate in coordinate di mappa, quindi hanno la stessa scala su tutte le case. Le uv dei muri
// non servono più per le immagini: portano (fase delle finestre lungo la facciata, altezza della casa + seme).
export function createFacades({T,renderer,mobile}){
  // span: unità coperte dalla foto (3 = 1 m); proprio: quanto resta il colore della foto; rompi: spezza la ripetizione;
  // usura: forza dell'invecchiamento; scrosta: mattoni a vista dove l'intonaco è caduto.
  const FAMILIES={
    intonaco:{span:15,proprio:0,rompi:1,usura:.75,scrosta:0,normal:.55},
    curato:{file:"intonaco",span:15,proprio:0,rompi:1,usura:.42,scrosta:0,normal:.5},
    rovinato:{contrasto:.42,span:19,proprio:.03,rompi:1,usura:1,scrosta:0,normal:.8},
    scrostato:{contrasto:.6,file:"rovinato",span:19,proprio:.05,rompi:1,usura:1.05,scrosta:1,normal:.8},
    mattoni:{span:6.5,proprio:.72,rompi:0,usura:.7,scrosta:0,normal:.9},
    pietra:{span:9.5,proprio:.45,rompi:0,usura:.85,scrosta:0,normal:.9},
    cemento:{span:14,proprio:.25,rompi:.6,usura:.95,scrosta:0,normal:.8},
    lamiera:{span:7,proprio:.2,rompi:0,usura:.7,scrosta:0,normal:1,metalness:.35}
  };
  const FILES=["intonaco","rovinato","mattoni","pietra","cemento","lamiera","coppi"];
  const list=[],roofs=[],brick={value:null},brickMean={value:new T.Color(1,1,1)},own=new Set();
  let photos=null,loading=null,active=false,wanted=false;
  const NOISE=`
    float fHash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float fNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(fHash(i),fHash(i+vec2(1,0)),f.x),mix(fHash(i+vec2(0,1)),fHash(i+1.),f.x),f.y);}
  `;
  // windows: [mezza larghezza in fase, passo dei piani, quota del davanzale più basso]
  function facade(material,family,windows=[.14,16,4.6]){
    const f=FAMILIES[family],look={value:new T.Vector4(f.proprio,f.rompi,f.usura,f.scrosta)},mean={value:new T.Color(1,1,1)};
    const grid={value:new T.Vector3(...windows)};
    material.userData.facade={mean,family};
    material.onBeforeCompile=function(shader){
      Object.assign(shader.uniforms,{uLook:look,uMean:mean,uGrid:grid,uBrick:brick,uBrickMean:brickMean,uEven:{value:f.contrasto??1}});
      shader.vertexShader="varying vec2 vWall,vTag;\n"+shader.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
        vec4 wallAt=vec4(position,1.);vec3 wallN=normal;vTag=uv;
        #ifdef USE_INSTANCING
          wallAt=instanceMatrix*wallAt;wallN=mat3(instanceMatrix)*wallN;vTag=vec2(-9.,.5);
        #endif
        wallAt=modelMatrix*wallAt;wallN=normalize(mat3(modelMatrix)*wallN);
        vWall=abs(wallN.y)<.75?vec2(dot(wallAt.xz,normalize(vec2(-wallN.z,wallN.x))),wallAt.y):wallAt.xz;
        #ifdef USE_MAP
          vMapUv=(mapTransform*vec3(vWall,1.)).xy;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv=(normalMapTransform*vec3(vWall,1.)).xy;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv=(roughnessMapTransform*vec3(vWall,1.)).xy;
        #endif
        #ifdef USE_BUMPMAP
          vBumpMapUv=(bumpMapTransform*vec3(vWall,1.)).xy;
        #endif`);
      shader.fragmentShader="varying vec2 vWall,vTag;uniform vec4 uLook;uniform vec3 uMean,uGrid,uBrickMean;uniform float uEven;uniform sampler2D uBrick;\n"+NOISE+
        shader.fragmentShader.replace("#include <map_fragment>",`
        {
          vec2 w=vWall;float seed=fract(vTag.y),top=floor(vTag.y);
          float broad=fNoise(w*.055+seed*57.),mid=fNoise(w*.21+seed*31.);
          #ifdef USE_MAP
            vec3 photo=texture2D(map,vMapUv).rgb;
            #ifdef FACADE_PHOTO
              // Un secondo campione, più grande e spostato, si alterna al primo: il disegno non si ripete a griglia.
              if(uLook.y>0.)photo=mix(photo,texture2D(map,vMapUv*.57+vec2(.37,.19)).rgb,uLook.y*smoothstep(.34,.66,broad));
              vec3 even=mix(vec3(1.),photo/uMean,uEven);
              diffuseColor.rgb=mix(diffuseColor.rgb*even,photo*mix(vec3(1.),diffuseColor.rgb*1.45,.4),uLook.x);
              if(uLook.w>0.){
                float gone=smoothstep(.66,.70,broad*.62+mid*.38+.13*(1.-smoothstep(2.,15.,w.y))-.05);
                vec3 bricks=texture2D(uBrick,w/6.5).rgb/uBrickMean*vec3(.36,.17,.11);
                float rim=smoothstep(.60,.66,broad*.62+mid*.38+.13*(1.-smoothstep(2.,15.,w.y))-.05)*(1.-gone);
                diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.22*rim),bricks*.95,gone*uLook.w);
              }
            #else
              diffuseColor.rgb*=photo;
            #endif
          #endif
          if(top>6.){
            float wear=uLook.z;
            // Ogni casa ha una tinta appena diversa e chiazze larghe di tono.
            diffuseColor.rgb*=mix(vec3(.93,.95,.985),vec3(1.055,1.025,.965),fract(seed*7.31))*(.87+.20*broad+.07*mid);
            // Piano terra dei palazzi di almeno tre piani: bugnato, intonaco più scuro o fascia chiara.
            if(top>27.&&w.y<16.2){
              float kind=fract(seed*17.77);
              if(kind<.42){
                float row=mod(w.y,3.1),odd=step(.5,fract(floor(w.y/3.1)*.5)),joint=min(row,abs(mod(w.x+odd*4.1,8.2)-4.1));
                float cut=1.-smoothstep(.10,.34,joint),lip=smoothstep(2.5,2.95,row)*(1.-step(3.02,row));
                diffuseColor.rgb*=(1.02-.40*cut+.09*lip)*vec3(.94,.92,.89);
              }else if(kind<.72)diffuseColor.rgb*=vec3(.80,.77,.74);
              else diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.57,.49),.42);
              diffuseColor.rgb*=1.-.28*smoothstep(15.2,16.1,w.y); // ombra del marcapiano
            }
            // Umidità che sale dal marciapiede.
            float damp=1.-smoothstep(.5,4.5+5.5*mid,w.y);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.655,.60),damp*wear*.8);
            // Ombra e sporco sotto la gronda, con colature irregolari.
            float eave=smoothstep(top-4.5,top-.3,w.y);
            float drip=pow(fNoise(vec2(w.x*.85+seed*90.,w.y*.045)),3.2)*smoothstep(top-20.,top-1.5,w.y);
            // Colature sotto i davanzali: allineate alle finestre grazie alla fase scritta nelle uv.
            float below=mod(uGrid.z-w.y,uGrid.y),cell=abs(fract(vTag.x)-.5);
            float column=1.-smoothstep(uGrid.x*.45,uGrid.x*1.15,cell);
            float run=step(0.,vTag.x)*column*exp(-below*.34)*(.25+1.05*fNoise(vec2(w.x*1.9,floor((w.y-uGrid.z)/uGrid.y)*7.+seed*40.)));
            diffuseColor.rgb*=1.-wear*clamp(.24*eave+.50*drip+.34*run,0.,.62);
          }
        }`);
    };
    list.push({material,family,file:f.file||family,f,mean});own.add(material);return material;
  }
  // Tetti: uv sul piano della falda; toni misti e muschio dove l'acqua ristagna.
  function roof(material){
    const mean={value:new T.Color(1,1,1)};
    material.userData.facade={mean,roof:true};
    material.onBeforeCompile=function(shader){
      shader.uniforms.uMean=mean;
      shader.vertexShader="varying vec3 vRoofAt;\n"+shader.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
        vec4 roofAt=vec4(position,1.);
        #ifdef USE_INSTANCING
          roofAt=instanceMatrix*roofAt;
        #endif
        vRoofAt=(modelMatrix*roofAt).xyz;`);
      shader.fragmentShader="varying vec3 vRoofAt;uniform vec3 uMean;\n"+NOISE+shader.fragmentShader.replace("#include <map_fragment>",`
        #ifdef USE_MAP
          vec3 photo=texture2D(map,vMapUv).rgb;
          #ifdef FACADE_PHOTO
            vec3 tile=diffuseColor.rgb*mix(vec3(1.),photo/uMean,.8);
            diffuseColor.rgb=mix(tile,vec3(dot(tile,vec3(.3,.59,.11))),.24)*.80;
          #else
            diffuseColor.rgb*=photo;
          #endif
        #endif
        float roofBroad=fNoise(vRoofAt.xz*.05),roofMid=fNoise(vRoofAt.xz*.24);
        diffuseColor.rgb*=.80+.26*roofBroad+.14*roofMid;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.115,.05),.5*smoothstep(.70,.88,roofMid*.6+roofBroad*.4));`);
    };
    roofs.push({material,mean});own.add(material);return material;
  }
  // Scrive nelle uv di un muro estruso la fase delle finestre e altezza + seme.
  const f32=Math.fround;
  function tag(mesh,flat,top,seed,phase){
    const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2),edges=new Map(),key=(x,y)=>x+","+y;
    for(let i=0;i<flat.length;i+=2){
      const j=(i+2)%flat.length,a=[f32(flat[i]),f32(-flat[i+1])],b=[f32(flat[j]),f32(-flat[j+1])],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(len>.01){const e={a,len};edges.set(key(...a)+"|"+key(...b),e);edges.set(key(...b)+"|"+key(...a),e);}
    }
    const packed=Math.max(8,Math.round(top))+.08+(seed%89)/89*.84;
    for(let t=0;t<p.count;t+=3){
      let edge=null;
      if(Math.abs(n.getZ(t))<.5){
        const k=[0,1,2].map(i=>key(p.getX(t+i),p.getY(t+i)));
        edge=edges.get(k[0]+"|"+k[1])||edges.get(k[1]+"|"+k[2])||edges.get(k[0]+"|"+k[2]);
      }
      for(let i=t;i<t+3;i++){
        uv[i*2]=edge?phase(Math.hypot(p.getX(i)-edge.a[0],p.getY(i)-edge.a[1]),edge.len):-9;uv[i*2+1]=packed;
      }
    }
    g.setAttribute("uv",new T.BufferAttribute(uv,2));return mesh;
  }
  // ---------- caricamento ----------
  function average(image){
    const c=document.createElement("canvas");c.width=c.height=32;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(image,0,0,32,32);
    const d=x.getImageData(0,0,32,32).data,lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;},s=[0,0,0];
    for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)s[k]+=lin(d[i+k]);
    return s.map(v=>Math.max(.02,v/1024));
  }
  async function image(name){
    const response=await fetch("assets/textures/palazzi/"+name+".jpg");if(!response.ok)throw Error(name+" HTTP "+response.status);
    const url=URL.createObjectURL(await response.blob());
    try{const i=new Image();i.src=url;await i.decode();return i;}finally{setTimeout(()=>URL.revokeObjectURL(url),0);}
  }
  function texture(source,srgb,size){
    let img=source;
    if(size){img=document.createElement("canvas");img.width=img.height=size;img.getContext("2d").drawImage(source,0,0,size,size);}
    const t=new T.Texture(img);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;
    t.anisotropy=Math.min(mobile?2:8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;
  }
  async function load(){
    const out=new Map();
    for(const name of FILES){
      const [color,normal,rough]=await Promise.all(["color","normal","rough"].map(k=>image(name+"-"+k)));
      const small=mobile?512:0,set={map:texture(color,true,small),normalMap:texture(normal,false,small),roughnessMap:texture(rough,false,mobile?256:512),mean:average(color)};
      // Una foto per fotogramma verso la scheda grafica.
      for(const t of [set.map,set.normalMap,set.roughnessMap]){renderer.initTexture(t);await new Promise(r=>setTimeout(r,16));}
      out.set(name,set);
    }
    return out;
  }
  const KEYS=["map","normalMap","roughnessMap","bumpMap","roughness","metalness","normalScale"];
  const copies=new Map();
  function scaled(t,span){
    // Stessa immagine, ripetizione diversa: la scheda grafica conserva una sola copia.
    const k=t.uuid+span;if(!copies.has(k)){const c=t.clone();c.repeat.setScalar(1/span);copies.set(k,c);}
    return copies.get(k);
  }
  function wear(o,set,span,normal,metalness=0){
    const m=o.material;
    o.saved??=Object.fromEntries(KEYS.map(k=>[k,m[k]?.isVector2?m[k].clone():m[k]]));
    m.map=scaled(set.map,span);m.normalMap=scaled(set.normalMap,span);m.roughnessMap=scaled(set.roughnessMap,span);m.bumpMap=null;
    m.normalScale=new T.Vector2(normal,normal);m.roughness=1;m.metalness=metalness;
    m.defines={...m.defines,FACADE_PHOTO:1};o.mean.value.setRGB(...set.mean);m.needsUpdate=true;
  }
  function plain(o){
    if(!o.saved)return;
    Object.assign(o.material,o.saved);o.saved=null;delete o.material.defines.FACADE_PHOTO;o.mean.value.setRGB(1,1,1);o.material.needsUpdate=true;
  }
  function dress(o){
    if(o.f)wear(o,photos.get(o.file),o.f.span,o.f.normal,o.f.metalness||0);else wear(o,photos.get("coppi"),12.5,.9);
  }
  async function setEnabled(on){
    wanted=on;
    if(!on){if(active){active=false;[...list,...roofs].forEach(plain);}return;}
    if(active)return;
    try{photos??=await (loading??=load());}
    catch(error){loading=null;console.warn("Texture dei palazzi non disponibili: restano quelle di base.",error);return;}
    if(!wanted||active)return;
    active=true;brick.value=photos.get("mattoni").map;brickMean.value.setRGB(...photos.get("mattoni").mean);
    [...list,...roofs].forEach(dress);
  }
  // Materiali creati dopo il caricamento (stili delle piazze).
  const late=o=>{if(active)dress(o);};
  return {
    facade:(m,family,windows)=>{facade(m,family,windows);late(list.at(-1));return m;},
    roof:m=>{roof(m);late(roofs.at(-1));return m;},
    // per js/edifici3d.js: stesse foto e stesse copie sulla scheda grafica
    photo:name=>photos?.get(name),scaled,
    tag,setEnabled,own,get active(){return active;}
  };
}
