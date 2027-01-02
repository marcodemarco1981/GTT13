// HTML e codice si aggiornano dalla rete. Le risorse del gioco usano la cache versionata.
importScripts("js/registrazioni.js?v=2");
const CACHE = "taxi-udine-206";
// Attività di guida libera, disponibili anche senza rete.
const FILES = ["./", "assets/models/mezzi/auto_marco.glb", "assets/models/mezzi/ambulanza.glb", "assets/models/mezzi/bus.glb", "assets/models/mezzi/cisterna.glb", "assets/models/mezzi/furgonato.glb", "assets/models/mezzi/polizia.glb", "assets/models/mezzi/pompieri.glb", "assets/models/mezzi/ribaltabile.glb", "assets/models/people/man_Adventurer.glb", "assets/models/people/man_Beach.glb", "assets/models/people/man_Casual_2.glb", "assets/models/people/man_Casual_Hoodie.glb", "assets/models/people/man_Farmer.glb", "assets/models/people/man_Punk.glb", "assets/models/people/man_Suit.glb", "assets/models/people/man_Worker.glb", "assets/models/people/woman_Adventurer.glb", "assets/models/people/woman_Casual.glb", "assets/models/people/woman_Formal.glb", "assets/models/people/woman_Punk.glb", "assets/models/people/woman_Suit.glb", "assets/models/people/woman_Worker.glb", "assets/models/reali/beige-sedan-car.glb", "assets/models/reali/black-sedan-car.glb", "assets/models/reali/blue-city-car.glb", "assets/models/reali/blue-hatchback-car.glb", "assets/models/reali/compact-cargo-van.glb", "assets/models/reali/compact-suv.glb", "assets/models/reali/red-sedan-car.glb", "assets/models/reali/white-taxi-sedan.glb", "css/style.css", "icons/menu-bg.jpg", "icons/menu-logo.png", "icons/icon-180.png", "icons/icon-512.png", "index.html", "js/audio.js", "js/bars3d.js", "js/crowd3d.js","js/zombi3d.js", "js/cars3d.js", "js/errands3d.js", "js/furniture.js", "js/fx3d.js", "js/extras3d.js", "js/places3d.js", "js/shopfronts3d.js", "js/venues.js", "js/pedzones.js", "js/facadestyles.js", "js/stations.js", "js/menumusic.js", "audio/menu.m4a", "js/stations3d.js", "js/pedzones3d.js", "assets/textures/clay_plaster_nor_1k.jpg", "assets/textures/beige_wall_001_nor_1k.jpg", "assets/textures/clay_roof_tiles_02_nor_1k.jpg", "js/venueinterior3d.js", "js/station3d.js", "js/grigliata3d.js", "js/padel3d.js", "js/game.js", "js/landmarks3d.js", "js/main.js", "js/map.js", "js/mapdata.js", "js/viali.js", "js/models3d.js", "js/render.js", "js/story.js", "js/career.js", "js/padel.js", "js/padel3dgame.js", "js/terrain.js", "js/heights.js", "js/rail.js", "js/rail3d.js", "js/levels.js", "js/levels3d.js", "js/serata3d.js", "js/shops3d.js", "js/taxi3d.js", "js/touch.js", "js/vendor/three/LICENSE", "js/vendor/three/addons/loaders/GLTFLoader.js", "js/vendor/three/addons/postprocessing/EffectComposer.js", "js/vendor/three/addons/postprocessing/MaskPass.js", "js/vendor/three/addons/postprocessing/OutputPass.js", "js/vendor/three/addons/postprocessing/Pass.js", "js/vendor/three/addons/postprocessing/RenderPass.js", "js/vendor/three/addons/postprocessing/ShaderPass.js", "js/vendor/three/addons/postprocessing/UnrealBloomPass.js", "js/vendor/three/addons/shaders/CopyShader.js", "js/vendor/three/addons/shaders/LuminosityHighPassShader.js", "js/vendor/three/addons/shaders/OutputShader.js", "js/vendor/three/addons/utils/BufferGeometryUtils.js", "js/vendor/three/addons/utils/SkeletonUtils.js", "js/vendor/three/three.core.js", "js/vendor/three/three.module.js", "js/view-switch.js", "js/view3d.js", "manifest.webmanifest"];
FILES.push("js/vendor/three/addons/postprocessing/GTAOPass.js", "js/vendor/three/addons/shaders/GTAOShader.js",
  "js/vendor/three/addons/shaders/PoissonDenoiseShader.js", "js/vendor/three/addons/math/SimplexNoise.js");
// Le immagini Ultra vengono salvate al primo utilizzo dal gestore fetch, senza download su iPhone.
FILES.push("js/surfaces3d.js", "js/autoUltra.js", "js/cittaUltra.js", "js/flottaUltra.js");
FILES.push("js/vitaUltra.js","js/regiaUltra.js");
FILES.push("js/arcade.js","js/libera.js","js/mobilita.js","js/assetti.js","js/fisica.js","js/sosta-data.js");
FILES.push("js/brasil3d.js","js/dialoghi3d.js","js/eventi3d.js","js/usa3d.js","js/semafori.js","js/cantieri3d.js","js/zaino.js","js/razzi3d.js","js/hudlayout.js", "js/edifici3d.js","js/portici-data.js","js/stanze3d.js", "css/hud.css","js/ciclisti3d.js","js/loggiato3d.js","js/periferia3d.js","js/urti3d.js","js/facciate3d.js", "js/acqua3d.js", "js/nongio3d.js", "js/skate3d.js", "js/turni3d.js", "js/risparmio3d.js", "js/lucicalcolate.js", "js/fungo3d.js", "js/inseguimento3d.js", "js/lavori3d.js", "js/missioni3d.js","js/oggetti3d.js","js/granate3d.js","js/arredi3d.js","js/passanti.js","js/improperi.js","js/compiuta.js","assets/models/lanciarazzi.glb","assets/missione.webp","js/set3d.js","js/interventi.js");
FILES.push("js/accessori3d.js","assets/models/people/accessori.glb","js/infissi3d.js","js/verde3d.js","js/pezzi3d.js","assets/models/dehors/dehors.glb","assets/models/casa/casa.glb","assets/models/facciate/kit.glb","assets/models/arredo/arredo.glb","assets/models/alberi/alberi.glb", "assets/models/alberi/cedro.glb", "assets/models/alberi/ulivo.glb","assets/textures/ultra/foglie.webp");
FILES.push("js/registrazioni.js","assets/sounds/registrazioni/CREDITI.md");
const recordings=Object.values(self.GTT_RECORDINGS).flat().map(k=>"assets/sounds/registrazioni/"+k+".mp3");
FILES.push("js/parking-data.js","js/parking.js");
FILES.push("js/extreme.js","js/atmosfera.js","js/interni.js","js/bagnato3d.js","js/aria3d.js","js/riflessitaxi3d.js");
FILES.push("js/scelte.js",...[0,1,2,3,4].map(i=>`assets/taxi/taxi${i}.webp`));
FILES.push("js/esterni.js","js/piazzetta3d.js?v=10", "js/luoghi3d.js");
FILES.push("js/motore.js","js/suono.js",..."idle rpm start off brake door shut bonnet trunk slam horn".split(" ").map(k=>"assets/sounds/"+k+".wav"),
  ...["birds","river","crowd"].map(k=>"assets/sounds/"+k+".mp3"));
// Ponti, sottopassi e terrapieni alle quote vere.
FILES.push(..."viadotto sottopasso sottopasso_marsala sottopasso_stadio terrapieno_pertini edifici/dannunzio".split(" ").map(k=>"assets/models/"+k+".glb"));
FILES.push("js/vendor/meshopt_decoder.module.js","js/lod3d.js?v=2");
FILES.push("js/carri3d.js?v=1","js/vomito3d.js?v=1","assets/models/mezzi/carro.glb");
async function precache(){
  const cache=await caches.open(CACHE);
  async function store(files,optional=false){
    let next=0;
    await Promise.all(Array.from({length:4},async()=>{
      while(next<files.length){
        const path=files[next++];
        try{await cache.add(path);}
        catch(error){if(!optional)throw error;}
      }
    }));
  }
  await store([...new Set(FILES)]);
  await store(recordings,true);
  await self.skipWaiting();
}
self.addEventListener("install", e => e.waitUntil(precache()));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("taxi-udine-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message",e=>{
  if(e.data!=="cache-extreme")return;
  e.waitUntil(caches.open(CACHE).then(async c=>{
    const textures=["asfalto","intonaco","porfido","lastre"].flatMap(n=>["color","normal","rough"].map(k=>n+"-"+k));
    textures.push("strada4k-color","vernice","lionello-fronte","lionello-fianco");
    textures.push("torre","giacomo","campanile","duomo","castello","coppi-color");
    const paths=["assets/textures/luce/zone.json","assets/models/people/passo.json","js/vendor/three/three.webgpu.min.js","js/vendor/three/three.tsl.js",
      ...textures.map(n=>"assets/textures/ultra/"+n+".jpg")];
    for(const path of paths)if(!await c.match(path))await c.add(path);
  }).catch(()=>{}));
});
// Il lettore multimediale può chiedere solo una parte del brano (anche su Safari).
const menuTrack=new URL("audio/menu.m4a",self.registration.scope).href;
async function menuAudio(request){
  const cached=await caches.open(CACHE).then(c=>c.match(menuTrack));
  if(!cached)return fetch(request);
  const range=request.headers.get("range");
  if(!range)return cached;
  const parts=/^bytes=(\d*)-(\d*)$/i.exec(range);
  if(!parts||(!parts[1]&&!parts[2]))return cached;
  const file=await cached.blob(),size=file.size;
  const start=parts[1]?Number(parts[1]):Math.max(0,size-Number(parts[2]));
  const end=parts[1]&&parts[2]?Math.min(size-1,Number(parts[2])):size-1;
  if(start>end)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${size}`}});
  return new Response(file.slice(start,end+1),{status:206,headers:{
    "Content-Type":file.type||"audio/mp4","Accept-Ranges":"bytes",
    "Content-Length":String(end-start+1),"Content-Range":`bytes ${start}-${end}/${size}`
  }});
}
async function asset(request){
  const cache=await caches.open(CACHE);
  const hit=await cache.match(request);
  if(hit)return hit;
  const res=await fetch(request);
  if(res.ok)cache.put(request,res.clone()).catch(()=>{});
  return res;
}
self.addEventListener("fetch", e => {
  const url=new URL(e.request.url);
  if (e.request.method !== "GET"||url.origin!==self.location.origin) return;
  if(e.request.url===menuTrack){e.respondWith(menuAudio(e.request));return;}
  if (e.request.headers.has("range") || url.pathname.includes("/audio/")) return; // musica: niente cache, la gestisce il browser
  if(url.pathname.startsWith(new URL("assets/",self.registration.scope).pathname)){
    e.respondWith(asset(e.request));return;
  }
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{}); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
