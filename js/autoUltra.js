import * as THREE from "./vendor/three/three.module.js";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";

// Coordinate locali della berlina beige: +Z davanti, X trasversale.
// Le maschere seguono la superficie della scocca anche durante il rollio.
const finish = `
  float lateral = abs(vCar.x);
  float height = vCar.y;
  float along = vCar.z;
  float tire = 1.0 - smoothstep(1.70, 1.82, d);
  float glass = smoothstep(4.65, 5.12, height) * (1.0 - smoothstep(0.06, 0.37, hi));
  float enamel = mask * (1.0 - tire) * (1.0 - glass);
  diffuseColor.rgb *= 1.0 - 0.21 * enamel;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012,0.029,0.046), glass * 0.92);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.013), tire * 0.96);
  roughnessFactor = mix(0.36, 0.245 - 0.09*uLights.w, enamel);
  roughnessFactor = mix(roughnessFactor, 0.095, glass);
  roughnessFactor = mix(roughnessFactor, 0.78, tire);
  metalnessFactor = mix(0.18, 0.34, enamel) * (1.0-tire);
  // Bande sottili sulle portiere; lasciano visibile il colore del garage.
  if (lateral > 3.94 && along > -4.18 && along < 4.65) {
    float trim = 1.0-smoothstep(0.07,0.10,abs(height-1.6));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.025), trim);
    float strip = 1.0-smoothstep(0.12,0.145,abs(height-2.27));
    float check = mod(floor((along+5.)*4.) + step(2.27,height),2.);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.94,0.54,0.035),vec3(0.018),check),strip);
  }
  if (along < -8.40) {
    float x = lateral-2.92;
    float y = height-4.09-0.16*x;
    float lens = 1.0-smoothstep(0.94,1.04,pow(abs(x/1.01),4.)+pow(abs(y/0.395),4.));
    float led = 1.0-smoothstep(0.055,0.093,abs(abs(y)-0.165));
    float white = (1.-smoothstep(-0.49,-0.45,x)) * (1.-smoothstep(.07,.1,abs(y)));
    diffuseColor.rgb = mix(diffuseColor.rgb,mix(vec3(.29,.004,.007),vec3(.62),white),lens);
    totalEmissiveRadiance += lens*(vec3(1.,.012,.003)*(.045+led*(.34+uLights.x*.64+uLights.y*3.4))
      + vec3(1.,.98,.85)*white*uLights.z*2.2);
    if (height < 1.68) diffuseColor.rgb *= 1.0 - .88*smoothstep(8.42,9.42,-along);
  }
  if (along > 8.18) {
    float x = lateral-2.94;
    float y = height-3.49-0.115*x;
    float lens = 1.-smoothstep(.94,1.05,pow(abs(x/1.02),4.)+pow(abs(y/.35),4.));
    float led = 1.-smoothstep(.035,.075,abs(y+.17));
    float projector = 1.-smoothstep(.12,.22,length(vec2(x-.12,y)));
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.07,.10,.13),lens*.78);
    totalEmissiveRadiance += vec3(.91,.97,1.)*lens*(led*(.85+uLights.x*1.6)+projector*(.25+uLights.x*5.));
  }
`;

function coat(base, lights) {
  const paint = new THREE.MeshPhysicalMaterial();
  THREE.MeshStandardMaterial.prototype.copy.call(paint, base);
  paint.defines = { STANDARD: "", PHYSICAL: "" };
  paint.clearcoat = 0.64;
  paint.clearcoatRoughness = 0.14;
  paint.onBeforeCompile = function (shader, renderer) {
    base.onBeforeCompile(shader, renderer);
    shader.uniforms.uLights = lights;
    shader.fragmentShader = "uniform vec4 uLights;\n" + shader.fragmentShader
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n" + finish)
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
        material.clearcoat *= (1.0-tire);
        material.clearcoatRoughness = max(0.065, material.clearcoatRoughness - uLights.w*0.055);`);
  };
  paint.customProgramCacheKey = () => "udine-taxi-coat";
  return paint;
}

// Un'unica geometria condivisa dalle quattro ruote. Il lato esterno è +Z.
function makeWheel() {
  const parts = [];
  function add(geo, color) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute("uv");
    const c = new THREE.Color(color), data = new Float32Array(g.attributes.position.count * 3);
    for (let i=0; i<data.length; i+=3) c.toArray(data,i);
    g.setAttribute("color", new THREE.BufferAttribute(data,3));
    parts.push(g);
  }
  const ring = (r,t,z,c) => add(new THREE.TorusGeometry(r,t,8,56).translate(0,0,z),c);
  const disc = (r,z,c) => add(new THREE.CylinderGeometry(r,r,.055,48).rotateX(Math.PI/2).translate(0,0,z),c);
  ring(1.49,.215,-.139,0x23252a);
  ring(1.49,.022,.079,0x424347);
  ring(1.32,.055,.049,0xbec4c9);
  disc(1.32,.006,0x171b22);
  disc(1.02,.042,0x61646a);
  ring(.93,.018,.074,0x989ba0);
  for(let i=0;i<5;i++){
    const a=2*Math.PI*i/5;
    for(const s of [-1,1]) add(new THREE.BoxGeometry(.115,1.1,.084)
      .rotateZ(s*.17).translate(-s*.16,.79,.128).rotateZ(a),0xd2d7da);
    add(new THREE.CircleGeometry(.046,8).translate(0,.235,.215).rotateZ(a),0x212327);
  }
  disc(.35,.174,0xafb3b7);
  disc(.15,.207,0x282e37);
  return mergeGeometries(parts);
}

function label(text, plate) {
  const canvas = document.createElement("canvas");
  canvas.width=512; canvas.height=plate?112:160;
  const c=canvas.getContext("2d"), h=canvas.height;
  c.fillStyle="#10141c"; c.fillRect(0,0,512,h);
  c.fillStyle=plate?"#f6f7f5":"#ffcb36"; c.fillRect(7,7,498,h-14);
  c.textAlign="center"; c.textBaseline="middle";
  if(plate){
    c.fillStyle="#1844a4"; c.fillRect(7,7,52,h-14); c.fillRect(453,7,52,h-14);
    c.fillStyle="#fff"; c.font="bold 33px Arial"; c.fillText("I",33,65); c.fillText("UD",479,65);
  }
  c.fillStyle="#10141c"; c.font=`bold ${plate?84:132}px Arial`; c.fillText(text,256,h*.54,380);
  const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:plate ? .19 : .54});
}

export function detailTaxi(holder, body, oldParts) {
  const base=body.material, lights={value:new THREE.Vector4()}, paint=coat(base,lights);
  const kit=new THREE.Group(); kit.name="GTT Ultra"; holder.add(kit);
  const wheels=new THREE.InstancedMesh(makeWheel(),new THREE.MeshStandardMaterial({
    vertexColors:true,metalness:.52,roughness:.36,envMapIntensity:1.3,
  }),4);
  wheels.receiveShadow=true; wheels.frustumCulled=false; kit.add(wheels);
  const dummy=new THREE.Object3D();
  const plate=label("GT 024 UD",true), sign=label("TAXI",false);
  const trim=new THREE.MeshStandardMaterial({color:0x15191e,roughness:.32});
  function part(geo,mat,x,y,z,yaw=0) {
    const o=new THREE.Mesh(geo,mat); o.position.set(x,y,z);o.rotation.y=yaw;kit.add(o);
    return o;
  }
  const roof=oldParts[0].position.y;
  part(new THREE.BoxGeometry(1.34,.22,3.54),trim,-1.5,roof,0);
  part(new THREE.BoxGeometry(1.1,1.05,3.28),trim,-1.5,roof+.61,0);
  for(const s of [-1,1]){
    part(new THREE.PlaneGeometry(3.21,.98),sign,-1.5+s*.56,roof+.61,0,s*Math.PI/2);
    part(new THREE.PlaneGeometry(2.68,.59),plate,s*(s>0?11.04:10.76),s>0?2.45:3.88,0,s*Math.PI/2);
  }
  const stop=new THREE.MeshBasicMaterial({color:0xff1608});
  part(new THREE.BoxGeometry(.09,.105,1.95),stop,-10.73,4.52,0);
  return {
    enable(value){
      body.material=value?paint:base;
      kit.visible=value;
      for(const part of oldParts)part.visible=!value;
    },
    frame(roll,night,rain,brake,reverse){
      if(!kit.visible)return;
      const light=night?1:rain*.8;
      sign.emissiveIntensity=night ? .32-.11*rain : .54;
      lights.value.set(light,+brake,+reverse,rain);
      stop.color.setRGB(brake?3.5:.12,.004,.002);
      paint.envMapIntensity=1.12+rain*.38;
      let i=0;
      for(const x of [-6.24,6.74])for(const side of [-1,1]){
        dummy.position.set(x,1.71,side*4.375);
        dummy.rotation.set(0,side>0?0:Math.PI,-roll*side);
        dummy.updateMatrix(); wheels.setMatrixAt(i++,dummy.matrix);
      }
      wheels.instanceMatrix.needsUpdate=true;
    },
  };
}
