// Terreno bagnato in Extreme (solo computer): vale per ogni materiale Standard rivolto verso l'alto e vicino al suolo,
// quindi un pavimento nuovo non richiede nulla. Pozzanghere in coordinate di mappa, pietra scurita, riflesso della
// camera specchiata pesato con la legge di Fresnel. Si aggancia in patchTerrain (js/view3d.js).
export function createWetGround({mobile}){
  const uniforms={uGwWet:{value:0},uGwRain:{value:0},uGwTime:{value:0},uGwOn:{value:0},uGwTex:{value:null},uGwMat:{value:null}};
  const DECL=`
uniform float uGwWet,uGwRain,uGwTime,uGwOn;uniform sampler2D uGwTex;uniform mat4 uGwMat;varying float vGwHill;
float gwHash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float gwNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(gwHash(i),gwHash(i+vec2(1,0)),f.x),mix(gwHash(i+vec2(0,1)),gwHash(i+1.),f.x),f.y);}
vec2 gwRipple(vec2 p,float t){
  vec2 q=p*.62,base=floor(q),acc=vec2(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 c=base+vec2(float(i),float(j));float h=gwHash(c+3.1),phase=fract(t*(.7+.5*h)+h*19.);
    vec2 d=q-c-vec2(gwHash(c+9.7),gwHash(c+21.3));float l=length(d);
    acc+=d/(l+.001)*(1.-smoothstep(0.,.13,abs(l-phase*.8)))*(1.-phase);
  }
  return acc;
}
`;
  const BODY=`
float gwMirror=0.;
if(uGwWet>.002){
  mat3 gwWorld=transpose(mat3(viewMatrix));
  vec3 gwUp=gwWorld*nonPerturbedNormal,gwAt=cameraPosition-gwWorld*vViewPosition;
  float gwY=gwAt.y-vGwHill;
  float gwGround=smoothstep(.9,.97,gwUp.y)*(1.-smoothstep(1.5,2.3,gwY))*step(-1.2,gwY);
  // Prati e aiuole assorbono: niente pozzanghere sul verde.
  gwGround*=1.-smoothstep(1.06,1.22,diffuseColor.g/max(.004,max(diffuseColor.r,diffuseColor.b)));
  if(gwGround>0.){
    vec2 q=gwAt.xz-vec2(9200.,6800.);
    float far=length(vViewPosition);
    float n=gwNoise(q*.043)*.56+gwNoise(q*.121+7.3)*.29+gwNoise(q*.41+3.1)*.15;
    float edge=.66-.13*uGwWet;
    float pool=smoothstep(edge,edge+.045,n)*gwGround;
    float damp=gwGround*uGwWet*mix(.62,1.,smoothstep(edge-.2,edge,n));
    // La pietra bagnata è più scura e più satura; sotto l'acqua ancora di più.
    float tone=dot(diffuseColor.rgb,vec3(.3,.59,.11));
    diffuseColor.rgb=mix(vec3(tone),diffuseColor.rgb,1.+.22*damp)*mix(1.,.50,damp)*mix(1.,.72,pool);
    diffuseColor.rgb=max(diffuseColor.rgb,vec3(0.));
    roughnessFactor=mix(mix(roughnessFactor,.40,damp*.85),.07,pool);
    normal=normalize(mix(normal,nonPerturbedNormal,pool*.985));
    vec2 rip=vec2(0.);
    if(uGwRain>.02&&far<52.)rip=gwRipple(q,uGwTime)*uGwRain*(1.-smoothstep(20.,52.,far))*mix(.25,1.,pool);
    normal=normalize(normal+mat3(viewMatrix)*vec3(rip.x,0.,rip.y)*.10);
    if(uGwOn>.5){
      vec4 clip=uGwMat*vec4(gwAt.x,gwAt.y-vGwHill,gwAt.z,1.);
      vec2 uv=clip.xy/max(clip.w,.0001);
      // Il rilievo della pietra sposta il riflesso: a chiazze sull'umido, fermo sull'acqua.
      vec3 bent=gwWorld*normal-gwUp;
      uv+=bent.xz*mix(.045,.012,pool)+rip*.006;
      float spread=mix(.011,.0012,pool);
      vec3 seen=texture2D(uGwTex,uv).rgb*.4+(texture2D(uGwTex,uv+vec2(0.,spread)).rgb+texture2D(uGwTex,uv-vec2(0.,spread)).rgb)*.3;
      vec2 rim=smoothstep(vec2(0.),vec2(.03),uv)*smoothstep(vec2(0.),vec2(.03),1.-uv);
      float inside=rim.x*rim.y;
      float glance=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      float fresnel=.025+.975*pow(glance,mix(5.,4.,pool));
      float k=fresnel*mix(.38*damp,.96,pool)*inside*gwGround;
      totalEmissiveRadiance+=min(seen,vec3(6.))*k;
      gwMirror=inside*max(pool,.55*damp);
    }
  }
}
`;
  function patch(material,shader){
    const f=shader.fragmentShader,at="#include <lights_physical_fragment>",maps="#include <lights_fragment_maps>",v="#include <project_vertex>";
    if(mobile||!material.isMeshStandardMaterial||!f.includes(at)||!f.includes(maps)||f.includes("uGwWet")||!shader.vertexShader.includes(v))return false;
    Object.assign(shader.uniforms,uniforms);
    shader.fragmentShader=DECL+f.replace(at,BODY+at)
      // Dove c'è già il riflesso vero, il cielo generico non si somma.
      .replace(maps,maps+"\n#if defined( RE_IndirectSpecular )\nradiance*=1.-gwMirror;\n#endif\n");
    return true;
  }
  return {uniforms,patch};
}
