// Interni modellati in Blender (sorgenti fuori dal gioco, vedi README). Gli stessi in ogni qualità e sul telefono.
// Il file porta geometria, uv delle texture e uv delle luci: l'illuminazione della sala è già cotta in un'immagine,
// quindi i materiali non ricevono le lampade del gioco (che servono solo alle persone e ai bicchieri).
// Finché il modello non è pronto, o se manca, resta l'interno di bars3d.js.
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "./vendor/three/addons/utils/BufferGeometryUtils.js";
// luce: valore del bianco nell'immagine delle luci. tinte: colore del modello → colore di questo locale.
// Senza "intera" il modello sostituisce solo la sala: decorazioni, tavoli e quadri di ogni locale restano quelli di bars3d.js.
const LUCE={osteria:2.98,caffe:2.03,griglia:10.03,sociale:1.5};
const sala=(file,tinte={})=>({file,luce:LUCE[file],tinte});
const osteria=(muro,doghe)=>sala("osteria",{e3cfa6:muro,"6d3b28":doghe}),caffe=(muro,legno)=>sala("caffe",{efe2c6:muro,"2f5a48":legno,e4ddcf:"a89f90"}),griglia=(colore,muro="f0ead9")=>sala("griglia",{b3322c:colore,f0ead9:muro});
export const STANZE={"Al Marinaio":{file:"marinaio",luce:5.68,intera:true},
  "Osteria Senza Nome":osteria("e3cfa6","6d3b28"),"Dalla Stronza":osteria("d9a7a0","5a2a3a"),"Da Pozzo":osteria("cfc29a","4a5a38"),"Osteria da Lucia":osteria("efe0c0","7a2a2a"),
  "Al Fagiano":osteria("c98f78","5a2a24"),"Pieri Mortadele":osteria("e8b9a0","8a4a3a"),"Al Laghetto Alcione":osteria("b9cfc4","3f5f5a"),
  "Bar Torriani":caffe("efe2c6","6a2a26"),"Gnagne Sese":caffe("d6ddc6","2b2f33"),"Da Michele":caffe("e6d6b0","1f4f6b"),"Brasil Bar Café":caffe("f2dd9a","1f6a48"),"Bar Verdi":caffe("dfe8cf","2f5a48"),
  "Dai Croati":griglia("1f3f7a","eef0f2"),"Buonissimo Kebab":griglia("2f7a42"),"Istanbul Kebab":griglia("1f5f9a","ece2c8"),
  "Casaupa":sala("sociale")};
// tipo -> file, lato in unità Blender (1 = 10 unità del gioco), media del colore (null: il colore è già quello giusto)
const TIPI={Mattoni:["palazzi/mattoni-color",2.17,1],Legno:["edifici/legno",1.6,1],Intonaco:["palazzi/intonaco-color",4,1],Marmo:["edifici/marmo",2.4,1],Cotto:["locali/cotto",1.75],Quadri:["locali/quadri",.46],Carta:["locali/carta",1]};
export function createRooms(T){
  const load=new T.TextureLoader(),textures=new Map();
  function texture(name,size){
    const k=name+size;if(textures.has(k))return textures.get(k);
    const t=load.load("assets/textures/"+name+".jpg");t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.repeat.setScalar(1/size);textures.set(k,t);return t;
  }
  // Media di una texture, per poterla tingere col colore del materiale.
  async function mean(name){
    const b=await createImageBitmap(await (await fetch("assets/textures/"+name+".jpg")).blob()),c=document.createElement("canvas");c.width=c.height=16;
    const g=c.getContext("2d");g.drawImage(b,0,0,16,16);const d=g.getImageData(0,0,16,16).data,m=[0,0,0],lin=new T.Color();
    for(let i=0;i<d.length;i+=4){lin.setRGB(d[i]/255,d[i+1]/255,d[i+2]/255,T.SRGBColorSpace);m[0]+=lin.r;m[1]+=lin.g;m[2]+=lin.b;}
    return m.map(v=>Math.max(.02,v/256));
  }
  // Più locali usano la stessa sala: si scarica una volta. ready(nome) la prepara mentre ci si avvicina.
  const files=new Map();
  function file(name){
    if(!files.has(name))files.set(name,Promise.all([new GLTFLoader().loadAsync("assets/models/locali/"+name+".glb"),load.loadAsync("assets/textures/locali/"+name+(window.TAXI_TOUCH?"-luce_l.jpg":"-luce.jpg"))]).then(([gltf,light])=>{
      light.colorSpace=T.SRGBColorSpace;light.flipY=false;light.channel=1;light.anisotropy=4;return [gltf,light];
    }).catch(e=>{files.delete(name);throw e;}));
    return files.get(name);
  }
  const ready=name=>{const s=STANZE[name];if(s)file(s.file).catch(()=>{});};
  // g: gruppo dell'interno; old: oggetti da nascondere quando il modello è pronto.
  async function dress(g,name,old){
    const s=STANZE[name];if(!s)return;
    try{
      const [gltf,light]=await file(s.file);
      gltf.scene.updateMatrixWorld(true);const parts=new Map(),room=new T.Group();room.name="Sala · "+name;
      gltf.scene.traverse(o=>{
        if(!o.isMesh)return;let [type,hex]=o.material.name.replace(/\.\d+$/,"").split("#");hex=s.tinte?.[hex]||hex;const key=TIPI[type]||type==="Luce"?type:"Tinta";
        const q=o.geometry.clone().applyMatrix4(o.matrixWorld),n=q.attributes.position.count,col=new T.Color(hex?"#"+hex:"#ffffff"),c=new Float32Array(n*3);
        if(type==="Vetro")col.set("#28414c");
        for(let i=0;i<n;i++)c.set([col.r,col.g,col.b],i*3);
        q.setAttribute("color",new T.BufferAttribute(c,3));for(const k of Object.keys(q.attributes))if(!["position","uv","uv1","color"].includes(k))q.deleteAttribute(k);
        if(!parts.has(key))parts.set(key,[]);parts.get(key).push(q);
      });
      for(const [key,list] of parts){
        const t=TIPI[key],m=key==="Luce"?new T.MeshBasicMaterial({color:"#ffe0ab"}):new T.MeshBasicMaterial({vertexColors:true,lightMap:light,lightMapIntensity:s.luce*Math.PI});
        if(t){m.map=texture(t[0],t[1]);if(t[2]){const a=await mean(t[0]);m.color.setRGB(1/a[0],1/a[1],1/a[2]);}}
        m.name="Sala "+key;const q=new T.Mesh(list.length>1?mergeGeometries(list):list[0],m);q.matrixAutoUpdate=false;room.add(q);
      }
      room.scale.setScalar(10);g.add(room);for(const o of old)o.visible=false;g.userData.room3d=room;
    }catch(e){console.warn("Interno "+name+" non disponibile:",e);}
  }
  return {dress,ready};
}
