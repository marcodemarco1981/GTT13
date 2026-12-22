// Superfici Ultra: una sola serie di mappe condivisa da tutta la città.
import * as THREE from "./vendor/three/three.module.js";

// Proiezione in coordinate di mappa: l'asfalto continua tra tratti, incroci e
// rotatorie. Le lastre mantengono le stesse dimensioni anche sui box istanziati.
const frost={value:0};
function planar(material, span, snow=false) {
  material.userData.pavementSpan=span;
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    if (!this.defines.UDINE_SURFACE) return;
    if(snow){
      shader.uniforms.uFrost=frost;
      shader.fragmentShader="uniform float uFrost;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        if(uFrost>.001){
          float drift=.71+.15*sin(vMapUv.x*6.+sin(vMapUv.y*4.))+.11*sin(vMapUv.y*11.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.98),uFrost*drift);
        }`);
    }
    shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", `
      #include <uv_vertex>
      vec4 surfacePos = vec4(position, 1.);
      #ifdef USE_INSTANCING
        surfacePos = instanceMatrix * surfacePos;
      #endif
      vec2 pavementUv = (modelMatrix * surfacePos).xz / ${span.toFixed(1)};
      vec3 faceN = normal;
      #ifdef USE_INSTANCING
        faceN = mat3(instanceMatrix) * faceN;
      #endif
      faceN = normalize(mat3(modelMatrix) * faceN);
      if(abs(faceN.y) < .5){
        vec3 facePos = (modelMatrix * surfacePos).xyz;
        pavementUv = vec2(dot(facePos.xz, normalize(vec2(-faceN.z, faceN.x))), facePos.y) / ${span.toFixed(1)};
      }
      #ifdef USE_MAP
        vMapUv = pavementUv;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = pavementUv;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = pavementUv;
      #endif
      #if defined(USE_ALPHAMAP) && !defined(LEDRA_MASK)
        vAlphaMapUv = pavementUv;
      #endif
    `);
  };
  material.customProgramCacheKey = () => key + ":planar:" + span;
}

function frameTexture(draw, variant) {
  return draw(256, (c, size) => {
    const glass = c.createLinearGradient(0, 0, 0, size);
    glass.addColorStop(0, "#504d4b");
    glass.addColorStop(0.18, "#969ca1");
    glass.addColorStop(0.74, "#e5e8e8");
    glass.addColorStop(1, "#777979");
    c.fillStyle = glass; c.fillRect(0, 0, size, size);
    // Tende, traversi e ombra del vano, anche sulla parte emissiva notturna.
    const width = [39, 68, 23][variant];
    for (let x = 0; x < width; x += 3) {
      c.fillStyle = `rgba(255,235,211,${0.42 + Math.cos(x * 0.39) * 0.28})`;
      c.fillRect(x, 0, 3, size); c.fillRect(size - x - 3, 0, 3, size);
    }
    c.strokeStyle = "#25292d"; c.lineWidth = 22; c.strokeRect(0, 0, size, size);
    c.fillStyle = "#303437"; c.fillRect(124, 0, 8, size);
    c.fillRect(0, variant === 1 ? 126 : 70, size, 7);
    c.fillStyle = "#999"; c.fillRect(132, 9, 2, 238); c.fillRect(9, 244, 238, 3);
  });
}

// Bassa, Media e Alta: telaio, vetrocamera, tende e penombra della stanza calcolati sul vetro, senza texture.
function plainWindow(shader){
  shader.vertexShader="varying vec2 vPane,vPaneSize;varying float vPaneSeed;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    vPane=uv;vPaneSize=vec2(1.);
    vec4 paneAt=vec4(0.,0.,0.,1.);
    #ifdef USE_INSTANCING
      vPaneSize=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));paneAt=instanceMatrix*paneAt;
    #endif
    paneAt=modelMatrix*paneAt;
    vPaneSeed=fract(sin(dot(paneAt.xyz,vec3(.17,.71,.33)))*453.2);`);
  shader.fragmentShader="varying vec2 vPane,vPaneSize;varying float vPaneSeed;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    if(vPaneSize.x>1.5&&vPaneSize.y>1.5){
      vec2 p=vPane*vPaneSize;float shop=step(7.9,vPaneSize.x),home=(1.-shop)*step(vPaneSize.x,5.9)*step(vPaneSize.y,5.4),soft=max(.03,fwidth(p.x)+fwidth(p.y));
      float edge=min(min(p.x,vPaneSize.x-p.x),min(p.y,vPaneSize.y-p.y));
      float span=mix(vPaneSize.x*.5,vPaneSize.x/max(1.,floor(vPaneSize.x/5.)),shop);
      float bar=abs(mod(p.x+span*.5,span)-span*.5);
      float rail=abs(vPane.y-mix(.7,.8,shop))*vPaneSize.y;
      float frameMask=1.-smoothstep(.2,.2+soft,edge);
      frameMask=max(frameMask,(1.-smoothstep(.075,.075+soft,bar))*step(.5,p.x)*step(p.x,vPaneSize.x-.5));
      frameMask=max(frameMask,1.-smoothstep(.06,.06+soft,rail));
      vec2 room=vPane+.09*normalize(vViewPosition).xy;
      float drape=home*step(vPaneSeed,.72)*(1.-smoothstep(.0,.03,min(room.x,1.-room.x)-.13-.13*vPaneSeed));
      float blind=home*step(.8,vPaneSeed)*step(1.-(vPaneSeed-.8)*3.2,room.y);
      float folds=.82+.18*sin(room.x*95.);
      vec3 cloth=mix(vec3(.62,.56,.47),vec3(.5,.29,.22),step(.55,fract(vPaneSeed*7.)))*folds;
      cloth=mix(cloth,vec3(.55,.52,.45)*(.8+.2*step(.5,fract(room.y*18.))),blind);
      float cover=max(drape,blind);
      diffuseColor.rgb*=.5+.75*smoothstep(0.,1.,vPane.y);
      // Ombra portata del vano: il vetro sembra arretrato rispetto al muro.
      float recess=max(1.-smoothstep(.15,.95,vPaneSize.y-p.y),.7*(1.-smoothstep(.1,.6,p.x)));
      if(shop>.5){
        float shelf=step(.88,fract(room.y*3.)),goods=step(.34,fract(room.y*3.))*step(.24,fract(room.x*vPaneSize.x*.55));
        vec3 wares=mix(vec3(.4,.22,.1),vec3(.1,.22,.24),fract(floor(room.x*vPaneSize.x*.55)*.72+vPaneSeed));
        diffuseColor.rgb=mix(diffuseColor.rgb,wares,(.5*goods+.3*shelf)*step(room.y,.78));
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,cloth*.62,cover*.8);
      totalEmissiveRadiance*=mix(vec3(1.),cloth*1.5,cover*.75);
      diffuseColor.rgb*=1.-.62*recess;totalEmissiveRadiance*=1.-.3*recess;metalnessFactor*=1.-.5*recess;
      metalnessFactor*=1.-.6*cover;
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.72,.68,.6),vec3(.2,.13,.09),step(.5,fract(vPaneSeed*3.))),frameMask);
      totalEmissiveRadiance*=1.-frameMask;metalnessFactor=mix(metalnessFactor,0.,frameMask);roughnessFactor=mix(roughnessFactor,.6,frameMask);
    }`);
}

// Portone in legno a due battenti, usato in tutti i profili.
const paintDoor=c=>{
        c.fillStyle="#2a2520";c.fillRect(0,0,256,256);
        for(const x of [10,131]){
          c.fillStyle="#74543c";c.fillRect(x,6,115,246);
          for(let i=0;i<115;i++){
            c.fillStyle=`rgba(32,15,4,${.11+.08*Math.sin(i*17)})`;c.fillRect(x+i,6,1,246);
          }
          c.fillStyle="#293a41";c.fillRect(x+12,14,91,97);
          c.fillStyle="#69797a";c.fillRect(x+15,17,85,32);
          c.fillStyle="#453324";c.fillRect(x+55,14,6,97);
          for(const y of [125,185]){
            c.strokeStyle="#ac8360";c.lineWidth=3;c.strokeRect(x+13,y,89,51);
            c.strokeStyle="#402e20";c.strokeRect(x+17,y+2,81,47);
          }
        }
        c.fillStyle="#dabb71";c.fillRect(136,128,6,17);c.fillRect(136,130,24,3);
      };
export function createSurfaces(m, renderer, draw) {
  // Anche senza le superfici di Ultra le porte non sono pannelli lisci.
  Object.assign(m.door,{map:draw(256,paintDoor),roughness:.68});m.door.color.set(0xffffff);
  const original = new Map(), textures = new Set();
  const paving = [m.sidewalk, m.raised, m.ground, m.centre, m.pedestrian];
  const loader = new THREE.TextureLoader();
  const styles={};
  function register(mat,kind){
    m[kind].push(mat);
    if(styles[kind])change(mat,styles[kind]);
  }
  let generation = 0, active = false, batch=null;
  function change(material, props) {
    const saved = original.get(material)||{};
    for (const k of Object.keys(props)) {
      if(Object.hasOwn(saved,k))continue;
      const old = material[k];
      saved[k] = old?.isColor || old?.isVector2 ? old.clone() : old;
    }
    original.set(material, saved);
    material.setValues(props);
    material.defines.UDINE_SURFACE = 1;
    material.needsUpdate = true;
  }
  function reset() {
    delete styles.walls;delete styles.shutters;delete styles.roofs;
    for (const [material, saved] of original) {
      material.setValues(saved);
      delete material.defines.UDINE_SURFACE;
      material.needsUpdate = true;
    }
    original.clear();
    for (const tex of textures) tex.dispose();
    textures.clear();
  }
  function keep(texture) { textures.add(texture); return texture; }
  async function load(name, repeat, signal) {
    const response=await fetch("assets/textures/ultra/"+name+".jpg",{signal});
    if(!response.ok)throw Error(`Texture ${name}: HTTP ${response.status}`);
    const src=URL.createObjectURL(await response.blob());
    let t;
    try {t=await loader.loadAsync(src);}finally{URL.revokeObjectURL(src);}
    if(signal.aborted){t.dispose();throw signal.reason;}
    t.name=name+".jpg";
    if (name.endsWith("-color")) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(repeat);
    t.anisotropy = Math.min(name.endsWith("-color") ? 8 : 4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  async function setEnabled(enabled,extreme=false) {
    const mode=enabled?(extreme?2:1):0;
    if (active === mode) return;
    batch?.abort();
    if(active)reset();
    active = mode;
    const id = ++generation;
    if (!active) { reset(); return; }
    const controller=batch=new AbortController();
    const timer=setTimeout(()=>controller.abort(),9000),signal=controller.signal;
    try {
      // Fino al caricamento completo restano visibili le superfici della qualità Alta.
      const sets = ["asfalto", "lastre", "porfido", "intonaco"]; // l'intonaco serve solo alle cornici in Extreme: i muri sono di js/facciate3d.js
      const pending = sets.flatMap(name => ["color", "normal", "rough"].map(type =>{
        const repeat=name==="intonaco"?1/19:1;
        const hd=extreme&&name==="asfalto"&&type==="color"?"strada4k":null;
        const base=()=>load(`${name}-${type}`,repeat,signal);
        if(name==="intonaco"&&!extreme)return async()=>null;
        return hd?()=>load(`${hd}-${type}`,repeat,signal).catch(base):base;
      }));
      pending.push(()=>load("vernice",1,signal));
      if(extreme)pending.push(()=>load("coppi-color",.11,signal));
      const results=[];
      let next=0;
      await Promise.all(Array.from({length:3},async()=>{
        while(next<pending.length&&!signal.aborted){
          const i=next++;
          try{results[i]=await pending[i]();}catch{results[i]=null;}
        }
      }));
      if(id===generation&&extreme&&!signal.aborted&&navigator.onLine&&navigator.serviceWorker){
        navigator.serviceWorker.ready.then(r=>r.active?.postMessage("cache-extreme")).catch(()=>{});
      }
      if (id !== generation) {
        for (const texture of results) texture?.dispose();
        return;
      }
      const maps = pending.map((_,i)=>results[i]?keep(results[i]):null);
      const [road, slabs, stone, plaster] = sets.map((_, i) => ({
        map: maps[i * 3], normalMap: maps[i * 3 + 1], roughnessMap: maps[i * 3 + 2], bumpMap: null,
        normalScale: new THREE.Vector2().setScalar([0.49, 0.42, 0.77, 0.52][i]),
      }));
      if(extreme){
        if(maps[13]){
          styles.roofs={map:maps[13],normalMap:null,bumpMap:null,roughness:.83};
          for(const mat of m.roofs)if(!m.own.has(mat))change(mat,styles.roofs);
        }
        if(slabs.map)change(m.curb,{...slabs,color:0xe9e5db,roughness:.91});
        if(road.map)change(m.flat,{...road,color:0xa4a8ae,roughness:.87});
        if(plaster.map)for(const mat of m.trim)change(mat,{...plaster,roughness:.82});
      }
      if(road.map){
        change(m.road, { ...road, color: 0xffffff, roughness: 1, metalness: 0 });
        change(m.stationSlab,{...road,color:0xeeeeea,roughness:.94});
      }
      for (const mat of paving){
        const surface=mat===m.centre||mat===m.pedestrian?stone:slabs;
        if(surface.map)change(mat,{...surface,color:mat===m.ground?0xc1bdb5:0xeeeeea,roughness:.96});
      }
      if(maps[12])change(m.paint, { alphaMap: maps[12], alphaTest: 0.44, color: 0xdcd7c7, roughness: 0.92 });
      if(plaster.map)styles.walls={...plaster,roughness:.95};
      for (const mat of m.walls) {
        // Preserva le varianti con colature e mattoni a vista.
        if(styles.walls)change(mat, { ...styles.walls, map: m.preserve.has(mat) ? mat.map : plaster.map });
      }
      m.windows.forEach((mat, i) => {
        const map = keep(frameTexture(draw, i));
        change(mat, { map, emissiveMap: map, metalness: 0.24, roughness: 0.21, color: 0x658091 });
      });
      const slats = keep(draw(128, c => {
        c.fillStyle = "#ccc"; c.fillRect(0, 0, 128, 128);
        for (let y = 0; y < 128; y += 8) {
          c.fillStyle = "#555"; c.fillRect(9, y, 110, 2);
          c.fillStyle = "#fff"; c.fillRect(9, y + 2, 110, 2);
        }
      }));
      styles.shutters={map:slats};
      for (const mat of m.shutters) change(mat,styles.shutters);
      const door=keep(draw(256,paintDoor));
      change(m.door,{map:door,color:0xffffff,roughness:.68});
      const blocks = keep(draw(256, c => {
        c.fillStyle = "#ccc"; c.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 32) {
          c.fillStyle = "#777"; c.fillRect(0, y, 256, 2);
          for (let x = (y % 64) * 1.5; x < 256; x += 96) c.fillRect(x, y, 2, 32);
          c.fillStyle = "#eee"; c.fillRect(0, y + 2, 256, 2);
        }
      }));
      if(extreme){
        const c=blocks.image.getContext("2d");
        let seed=217;
        for(let i=0;i<13000;i++){
          seed=Math.imul(seed,1664525)+1013904223>>>0;
          c.fillStyle=seed&1?"#48332330":"#ffffff49";
          c.fillRect(seed>>>24,seed>>>12&255,1,1);
        }
      }
      if(!m.own.has(m.plinth))change(m.plinth, { map: blocks, bumpMap: blocks, bumpScale: 0.18 });
    } catch (error) {
      if(id!==generation)return;
      reset();
      console.warn("Superfici Ultra: restano i materiali di base.", error);
    } finally {
      clearTimeout(timer);
      if(batch===controller)batch=null;
    }
  }
  planar(m.road, 33);
  planar(m.stationSlab,28);
  planar(m.curb,8);planar(m.flat,24);
  planar(m.paint, 23);
  for (const mat of paving) planar(mat, mat === m.centre || mat === m.pedestrian ? 8 : 18,true);
  // Gli interni sono simulati sul vetro, senza aggiungere una stanza per finestra.
  for(const windowMat of m.windows){
    windowMat.onBeforeCompile=function(shader){
      if(!this.defines.UDINE_SURFACE){plainWindow(shader);return;}
      shader.vertexShader="varying vec2 vRoom;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
        vec4 centre=vec4(0.,0.,0.,1.);
        #ifdef USE_INSTANCING
          centre=instanceMatrix*centre;
        #endif
        centre=modelMatrix*centre;
        vRoom=vec2(centre.y,fract(sin(dot(centre.xz,vec2(.17,.33)))*453.2));`);
      shader.fragmentShader="varying vec2 vRoom;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec2 st=vMapUv;
        vec2 room=st+.065*normalize(vViewPosition).xy;
        float frame=step(.065,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
        if(vRoom.x<6. && frame>.5){
          float shelf=step(.91,fract(room.y*4.));
          float goods=step(.3,fract(room.y*4.))*step(.28,fract(room.x*9.));
          vec3 wares=mix(vec3(.48,.28,.12),vec3(.12,.27,.25),fract(floor(room.x*9.)*.72+vRoom.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,wares,.55*goods);
          totalEmissiveRadiance+=vec3(.22,.125,.047)*(1.-shelf)*(.9-.44*goods);
        }else if(vRoom.y>.82 && frame>.5){
          vec2 pos=room-vec2(.34,.59);
          float figure=1.-smoothstep(.067,.08,length(pos*vec2(1.,.82)));
          figure=max(figure,1.-smoothstep(.13,.15,length((pos+vec2(0.,.31))*vec2(1.,.54))));
          diffuseColor.rgb*=1.-.86*figure;
          totalEmissiveRadiance*=1.-.94*figure;
        }`);
    };
  }
  return {
    register,
    setEnabled,
    wetness(wet,snow=0) {
      frost.value=snow;
      if (!original.size) return;
      for (const mat of paving) mat.roughness = 0.96 - 0.51 * wet;
      m.paint.roughness = 0.92 - 0.48 * wet;
    },
  };
}
