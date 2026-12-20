import * as T from "./vendor/three/three.module.js";
import {mergeGeometries} from "./vendor/three/addons/utils/BufferGeometryUtils.js";

// Scheletro e proporzioni in centimetri. Ogni artista usa una sola mesh.
function artist(data,variant){
  const bones=[],rig={},parts=[];
  const skin=[0xb96c47,0xe2a47d,0x84452e][variant];
  const cloth=[0x107577,0xc53349,0x543698][variant],gold=0xffcb65;
  const hair=[0x261815,0x52241a,0x171421][variant],pants=0x302a41;
  for(const [name,[parent,x,y,z]] of Object.entries(data.joints)){
    const b=rig[name]=new T.Bone();b.name=name;b.position.set(x,y,z);
    if(parent)rig[parent].add(b);
    bones.push(b);
  }
  rig.hip.updateMatrixWorld(true);
  function attach(joint,geometry,color){
    const bone=rig[joint],i=bones.indexOf(bone),rgb=new T.Color(color);
    geometry.applyMatrix4(bone.matrixWorld);
    const n=geometry.attributes.position.count;
    const ids=new Uint16Array(n*4),weights=new Float32Array(n*4),colors=new Float32Array(n*3);
    for(let k=0;k<n;k++){
      ids[k*4]=i;weights[k*4]=1;rgb.toArray(colors,3*k);
    }
    geometry.setAttribute("skinIndex",new T.BufferAttribute(ids,4));
    geometry.setAttribute("skinWeight",new T.BufferAttribute(weights,4));
    geometry.setAttribute("color",new T.BufferAttribute(colors,3));parts.push(geometry);
  }
  function oval(joint,c,x,y,z,w,h,d){
    attach(joint,new T.SphereGeometry(1,14,10).scale(w,h,d).translate(x,y,z),c);
  }
  function limb(from,to,r1,r2,c){
    const end=rig[to].position,axis=end.clone().normalize();
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis);
    const shape=new T.CylinderGeometry(r2,r1,end.length(),14).translate(0,end.length()/2,0);
    attach(from,shape.applyQuaternion(q),c);
    oval(from,c,0,0,0,r1,r1,r1);
  }
  const broad=variant===2;
  oval("hip",pants,0,3,0,17,12,10);
  limb("hip","abdomen",13,11,cloth);
  oval("abdomen",cloth,0,5,0,13,16,10);
  oval("chest",cloth,0,8,-1,broad?21:17,16,11);
  oval("hip",gold,0,11,0,14,2,13.4);
  limb("neck","head",5,5,skin);
  oval("head",skin,0,7,1,8.7,11.3,9);
  oval("head",hair,0,12,-1,9.5,8,9.9);
  oval("head",hair,0,8,-5,9.4,8.5,6);
  if(variant===1)oval("head",hair,0,18,-6,6,6,6);
  if(!variant)for(let i=-3;i<=3;i++)oval("head",hair,i*2.7,14+Math.cos(i)*2,4,3.8,5,4);
  if(broad)oval("head",hair,0,1,4,7,5,4.7);
  oval("head",skin,0,5,10,1.4,2,1.7);
  oval("head",0x77272e,0,2,9,2.4,.63,.6);
  for(const s of [-1,1]){
    const a=s<0?"r":"l";
    oval("head",0xffefe3,s*3.4,7,9,1.9,1.15,.84);
    oval("head",hair,s*3.4,7,9.7,.88,1,.46);
    oval("head",hair,s*3.4,9,8.9,2.3,.51,.5);
    oval("head",skin,s*8.6,6,1,1.7,2.5,1.6);
    oval("head",gold,s*9,3.5,1,.8,1.4,.8);
    limb(a+"Collar",a+"Shldr",5.5,6,cloth);
    limb(a+"Shldr",a+"ForeArm",broad?7:5,4,cloth);
    limb(a+"ForeArm",a+"Hand",4.4,2.7,skin);
    oval(a+"Hand",gold,0,0,0,3,3,3);
    oval(a+"Hand",skin,4*s,0,2,6,2.3,4);
    for(let k=0;k<4;k++)oval(a+"Hand",skin,10*s,0,k*1.6-.4,4-k*.35,1,.84);
    limb(a+"Thigh",a+"Shin",8,5.4,pants);
    limb(a+"Shin",a+"Foot",5.5,3.5,pants);
    oval(a+"Foot",0xc88f46,0,-1,5,4.5,4.4,10.5);
  }
  const mesh=new T.SkinnedMesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.65}));
  // Due luci di scena limitate ai costumi, senza luci globali aggiuntive.
  mesh.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      float key=.35+.95*max(0.,dot(normal,normalize(vec3(.4,.8,.65))));
      float rim=pow(1.-abs(normal.z),2.);
      totalEmissiveRadiance+=diffuseColor.rgb*key+rim*vec3(.035,.13,.21);
    `);
  };
  mesh.add(rig.hip);mesh.bind(new T.Skeleton(bones));
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.scale.setScalar((broad?8.3:7.8)/168);
  mesh.name=["Artista · Giada","Artista · Corallo","Artista · Viola"][variant];
  const tracks=bones.map(b=>data.track[b.name].map(q=>new T.Quaternion(...q).normalize()));
  const root=data.root.map(p=>new T.Vector3(...p)),pt=new T.Vector3();
  const contact=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x03010a,transparent:true,opacity:.63,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.scale.set(1.47,.65,1);
  function pose(seconds){
    const frame=(seconds*30+variant*3)%(root.length+13);
    const i=Math.min(Math.floor(frame),root.length-1),j=(i+1)%root.length;
    const f=j?frame-i:T.MathUtils.smoothstep(frame-i,0,14);
    rig.hip.position.lerpVectors(root[i],root[j],f);
    bones.forEach((b,k)=>b.quaternion.slerpQuaternions(tracks[k][i],tracks[k][j],f));
    // Compensa lo scarto fra calzature del modello e riferimenti della cattura.
    rig.hip.updateMatrixWorld(true);
    let low=Infinity;
    for(const foot of [rig.lFoot,rig.rFoot])for(const z of [-3,13]){
      low=Math.min(low,pt.set(0,-5,z).applyMatrix4(foot.matrixWorld).y);
    }
    rig.hip.position.y+=(mesh.position.y-low)/mesh.scale.y;
    contact.position.set(mesh.position.x+mesh.scale.x*rig.hip.position.x,2.725,mesh.position.z+mesh.scale.z*rig.hip.position.z);
  }
  return {mesh,pose,contact};
}

export function company(parent){
  const group=new T.Group();parent.add(group);
  const artists=[];
  let loading=false;
  return (visible,t,x,z)=>{
    group.visible=visible;
    if(!visible)return false;
    if(!loading){
      loading=true;
      fetch("assets/models/people/palco.json").then(r=>r.json()).then(data=>{
        for(let i=0;i<3;i++){
          const a=artist(data,i);artists.push(a);group.add(a.mesh,a.contact);
        }
      }).catch(e=>console.warn("Palco: uso degli artisti di riserva",e));
    }
    for(const [i,a] of artists.entries()){
      a.mesh.position.set(x+(i-1)*11,2.74,z);
      a.mesh.updateWorldMatrix(true,false);a.pose(t);
    }
    return artists.length===3;
  };
}
