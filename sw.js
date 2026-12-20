// Cache per l'uso offline. Prima la rete (così gli aggiornamenti arrivano), poi la copia salvata.
const CACHE = "taxi-udine-107";
const FILES = ["./", "assets/models/people/man_Adventurer.glb", "assets/models/people/man_Beach.glb", "assets/models/people/man_Casual_2.glb", "assets/models/people/man_Casual_Hoodie.glb", "assets/models/people/man_Farmer.glb", "assets/models/people/man_Punk.glb", "assets/models/people/man_Suit.glb", "assets/models/people/man_Worker.glb", "assets/models/people/woman_Adventurer.glb", "assets/models/people/woman_Casual.glb", "assets/models/people/woman_Formal.glb", "assets/models/people/woman_Punk.glb", "assets/models/people/woman_Suit.glb", "assets/models/people/woman_Worker.glb", "assets/models/vehicles/bus.glb", "assets/models/vehicles/ambulance.glb", "assets/models/vehicles/firetruck.glb", "assets/models/vehicles/van.glb", "assets/models/vehicles/truck.glb", "assets/models/vehicles/taxi.glb", "assets/models/vehicles/hatchback.glb", "assets/models/vehicles/suv.glb", "assets/models/vehicles/sedan.glb", "assets/models/vehicles/pickup.glb", "assets/models/vehicles/sports.glb", "assets/models/reali/beige-sedan-car.glb", "assets/models/reali/black-sedan-car.glb", "assets/models/reali/blue-city-car.glb", "assets/models/reali/blue-hatchback-car.glb", "assets/models/reali/compact-cargo-van.glb", "assets/models/reali/compact-suv.glb", "assets/models/reali/european-police-car.glb", "assets/models/reali/red-sedan-car.glb", "assets/models/reali/white-taxi-sedan.glb", "css/style.css", "icons/menu-bg.jpg", "icons/menu-logo.png", "icons/icon-180.png", "icons/icon-512.png", "index.html", "js/audio.js", "js/bars3d.js", "js/crowd3d.js", "js/cars3d.js", "js/errands3d.js", "js/furniture.js", "js/fx3d.js", "js/extras3d.js", "js/places3d.js", "js/shopfronts3d.js", "js/venues.js", "js/pedzones.js", "js/facadestyles.js", "js/stations.js", "js/menumusic.js", "audio/menu.m4a", "js/stations3d.js", "js/pedzones3d.js", "assets/textures/clay_plaster_nor_1k.jpg", "assets/textures/beige_wall_001_nor_1k.jpg", "assets/textures/clay_roof_tiles_02_nor_1k.jpg", "js/venueinterior3d.js", "js/station3d.js", "js/grigliata3d.js", "js/padel3d.js", "js/game.js", "js/landmarks3d.js", "js/main.js", "js/map.js", "js/mapdata.js", "js/models3d.js", "js/render.js", "js/story.js", "js/career.js", "js/padel.js", "js/padel3dgame.js", "js/terrain.js", "js/heights.js", "js/rail.js", "js/rail3d.js", "js/levels.js", "js/levels3d.js", "js/serata3d.js", "js/shops3d.js", "js/taxi3d.js", "js/touch.js", "js/vendor/three/LICENSE", "js/vendor/three/addons/loaders/GLTFLoader.js", "js/vendor/three/addons/postprocessing/EffectComposer.js", "js/vendor/three/addons/postprocessing/MaskPass.js", "js/vendor/three/addons/postprocessing/OutputPass.js", "js/vendor/three/addons/postprocessing/Pass.js", "js/vendor/three/addons/postprocessing/RenderPass.js", "js/vendor/three/addons/postprocessing/ShaderPass.js", "js/vendor/three/addons/postprocessing/UnrealBloomPass.js", "js/vendor/three/addons/shaders/CopyShader.js", "js/vendor/three/addons/shaders/LuminosityHighPassShader.js", "js/vendor/three/addons/shaders/OutputShader.js", "js/vendor/three/addons/utils/BufferGeometryUtils.js", "js/vendor/three/addons/utils/SkeletonUtils.js", "js/vendor/three/three.core.js", "js/vendor/three/three.module.js", "js/view-switch.js", "js/view3d.js", "manifest.webmanifest"];
FILES.push("js/vendor/three/addons/postprocessing/GTAOPass.js", "js/vendor/three/addons/shaders/GTAOShader.js",
  "js/vendor/three/addons/shaders/PoissonDenoiseShader.js", "js/vendor/three/addons/math/SimplexNoise.js");
// Le immagini Ultra vengono salvate al primo utilizzo dal gestore fetch, senza download su iPhone.
FILES.push("js/surfaces3d.js", "js/autoUltra.js", "js/cittaUltra.js", "js/flottaUltra.js");
FILES.push("js/vitaUltra.js","js/regiaUltra.js");
FILES.push("js/arcade.js");
FILES.push("js/extreme.js","js/atmosfera.js","js/interni.js");
FILES.push("js/palco.js","js/esterni.js");
FILES.push("js/suono.js",..."idle rpm start off brake door shut bonnet trunk slam horn".split(" ").map(k=>"assets/sounds/"+k+".wav"),
  ...["birds","river","crowd"].map(k=>"assets/sounds/"+k+".mp3"));
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("taxi-udine-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message",e=>{
  if(e.data!=="cache-extreme")return;
  e.waitUntil(caches.open(CACHE).then(async c=>{
    const textures=["asfalto","intonaco","porfido","lastre"].flatMap(n=>["color","normal","rough"].map(k=>n+"-"+k));
    textures.push("facciata4k-color","strada4k-color","vernice","lionello-fronte","lionello-fianco");
    textures.push("torre","giacomo","campanile","facciata4k-normal","facciata4k-rough","coppi-color");
    const paths=["assets/models/people/palco.json","js/vendor/three/three.webgpu.min.js","js/vendor/three/three.tsl.js",
      ...textures.map(n=>"assets/textures/ultra/"+n+".jpg")];
    for(const path of paths)if(!await c.match(path))await c.add(path);
  }).catch(()=>{}));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (e.request.headers.has("range") || new URL(e.request.url).pathname.includes("/audio/")) return; // musica: niente cache, la gestisce il browser
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
