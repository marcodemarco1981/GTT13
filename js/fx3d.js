// ============================================================
// EFFETTI 3D: fumo, scintille e frammenti (vetri, lamiere) per urti e danni.
// Tutto in pool preallocati: nessuna creazione di oggetti durante il gioco.
// ============================================================
export function initFx({ THREE, scene }) {
  const lift = (x, z) => (window.Terrain ? Terrain.heightAt(x, z) : 0); // gli sprite non seguono il colle da soli

  const radial = (inner, outer) => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, inner); grad.addColorStop(1, outer);
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const puffTex = radial("rgba(255,255,255,0.95)", "rgba(255,255,255,0)");
  let vapor;
  function smokeMap(){
    if(vapor)return vapor;
    const canvas=document.createElement("canvas");canvas.width=canvas.height=128;
    const c=canvas.getContext("2d");
    for(let i=0;i<37;i++){
      const a=i*2.4,r=Math.sqrt(i)*6,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;
      const g=c.createRadialGradient(x,y,0,x,y,27-i*.18);
      g.addColorStop(0,"rgba(255,255,255,.43)");g.addColorStop(1,"rgba(255,255,255,0)");
      c.fillStyle=g;c.fillRect(0,0,128,128);
    }
    vapor=new THREE.CanvasTexture(canvas);vapor.colorSpace=THREE.SRGBColorSpace;return vapor;
  }
  const sparkTex = radial("rgba(255,240,170,1)", "rgba(255,120,30,0)");

  // ---- fumo ----
  const SMOKE_N = window.TAXI_TOUCH ? 70 : 130, smoke = [];
  for (let i = 0; i < SMOKE_N; i++) {
    const mat = new THREE.SpriteMaterial({ map: puffTex, color: "#555", transparent: true, depthWrite: false, opacity: 0 });
    const s = new THREE.Sprite(mat); s.visible = false; scene.add(s);
    smoke.push({ s, mat, life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 3, s1: 9, o: 0.5 });
  }
  let smokeAt = 0;
  function emitSmoke(x, y, z, { size = 5, grow = 2.6, life = 1.6, up = 12, spread = 4, color = "#4a4a4c", opacity = 0.55, wind=false } = {}) {
    const p = smoke[smokeAt++ % SMOKE_N];
    p.life = p.max = life * (0.8 + Math.random() * 0.5);
    p.vx = (Math.random() - 0.5) * spread; p.vz = (Math.random() - 0.5) * spread; p.vy = up * (0.7 + Math.random() * 0.6);
    p.s0 = size; p.s1 = size * grow; p.o = opacity;
    p.wind=wind||window.taxi3d?.quality==="extreme";
    p.mat.map=p.wind?smokeMap():puffTex;
    if(p.wind){
      p.mat.rotation=Math.random()*6.28;p.o*=.64;
      const car=window.TaxiGame._debug.G.player;
      if(Math.hypot(car.x-x,car.y-z)<13){p.vx+=car.vx*.12;p.vz+=car.vy*.12;}
    }
    p.mat.color.set(color);
    p.s.position.set(x, y + lift(x, z), z); p.s.scale.setScalar(size); p.s.visible = true;
  }

  // ---- scintille ----
  const SPARK_N = 90, sparks = [];
  const sparkMat = new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  for (let i = 0; i < SPARK_N; i++) {
    const s = new THREE.Sprite(sparkMat); s.visible = false; scene.add(s);
    sparks.push({ s, life: 0, max: 0.5, vx: 0, vy: 0, vz: 0, size: 2 });
  }
  let sparkAt = 0;
  function emitSparks(x, y, z, n, dirX = 0, dirZ = 0, power = 60) {
    for (let i = 0; i < n; i++) {
      const p = sparks[sparkAt++ % SPARK_N], a = Math.random() * Math.PI * 2, sp = power * (0.3 + Math.random());
      p.life = p.max = 0.25 + Math.random() * 0.45;
      p.vx = Math.cos(a) * sp * 0.6 + dirX * power * 0.5; p.vz = Math.sin(a) * sp * 0.6 + dirZ * power * 0.5; p.vy = sp * (0.3 + Math.random() * 0.9);
      p.size = 1.4 + Math.random() * 1.6;
      p.s.position.set(x, y + lift(x, z), z); p.s.scale.setScalar(p.size); p.s.visible = true;
    }
  }

  // ---- frammenti (vetri, lamiere, plastica) ----
  const DEB_N = window.TAXI_TOUCH ? 70 : 170, deb = [];
  const debMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.3 }), DEB_N);
  debMesh.frustumCulled = false; debMesh.castShadow = false; debMesh.count = DEB_N;
  const dummy = new THREE.Object3D(), tmpC = new THREE.Color(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < DEB_N; i++) { debMesh.setMatrixAt(i, HIDE); debMesh.setColorAt(i, tmpC.set("#999")); deb.push({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, sx: 1, sy: 1, sz: 1 }); }
  scene.add(debMesh);
  debMesh.name="Frammenti da urto";
  let debAt = 0;
  const GLASS = ["#a9d8ea", "#cfe9f2", "#86b7cc"], METAL = ["#8d9298", "#b7bcc2", "#5d6268"];
  function emitDebris(x, y, z, n, paint, dirX = 0, dirZ = 0, power = 40, plain = false) { // plain: solo il colore dato, niente vetri e lamiere
    for (let i = 0; i < n; i++) {
      const k = debAt++ % DEB_N, d = deb[k], a = Math.random() * Math.PI * 2, sp = power * (0.35 + Math.random());
      d.life = 1.6 + Math.random() * 1.4;
      d.deck=0;d.x = x; d.y = y + 1 + Math.random() * 2; d.z = z;
      d.vx = Math.cos(a) * sp * 0.6 + dirX * power * 0.5; d.vz = Math.sin(a) * sp * 0.6 + dirZ * power * 0.5; d.vy = 18 + Math.random() * 30;
      d.wx = (Math.random() - 0.5) * 14; d.wy = (Math.random() - 0.5) * 14; d.wz = (Math.random() - 0.5) * 14;
      d.rx = d.ry = d.rz = Math.random() * 3;
      const r = Math.random(), s = 0.5 + Math.random() * 1.2;
      d.sx = s * (r < 0.5 ? 1.6 : 1); d.sy = s * 0.35; d.sz = s;
      debMesh.setColorAt(k, tmpC.set(plain ? paint : r < 0.4 ? GLASS[k % 3] : r < 0.75 ? (paint || "#c33") : METAL[k % 3]));
    }
    if (debMesh.instanceColor) debMesh.instanceColor.needsUpdate = true;
  }

  // Stesso lotto delle lamiere, con dimensioni e velocità proprie del pezzo.
  function fragment(x,y,z,p,side,mirror){
    const k=debAt++%DEB_N,d=deb[k],speed=side*(6+Math.random()*12);
    d.x=x;d.y=y;d.z=z;d.deck=p.lift||0;
    d.vx=p.vx*.32-Math.sin(p.angle)*speed;
    d.vz=p.vy*.32+Math.cos(p.angle)*speed;
    d.vy=mirror?9:5+Math.random()*19;
    d.rx=d.rz=0;d.ry=-p.angle;d.wx=speed;d.wy=7;d.wz=-11;
    d.life=mirror?5:1.6+Math.random();
    d.sx=mirror?.66:.09+Math.random()*.32;
    d.sy=mirror?.38:.035;d.sz=mirror?.76:d.sx*.56;
    debMesh.setColorAt(k,tmpC.set(mirror?0x343942:GLASS[k%3]));
    debMesh.instanceColor.needsUpdate=true;
  }
  const origin=new THREE.Vector3();
  function dropMirror(mesh,p,side){
    mesh.getWorldPosition(origin);
    fragment(origin.x,origin.y,origin.z,p,side,true);
  }
  function breakGlass(x,y,z,p,side){
    for(let i=0;i<16;i++)fragment(x,y,z,p,side,false);
  }
  function update(dt) {
    dt = Math.min(dt, 0.05);
    for (const p of smoke) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; continue; }
      const t = 1 - p.life / p.max;
      if(p.wind){
        p.vx+=dt*(5+2*Math.sin(p.s.position.z*.31+t*3));
        p.vz+=dt*2;p.mat.rotation+=dt*.42;
      }
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      p.vx *= 1 - dt * 0.6; p.vz *= 1 - dt * 0.6; p.vy *= 1 - dt * 0.5;
      p.s.scale.setScalar(p.s0 + (p.s1 - p.s0) * t);
      p.mat.opacity = p.o * (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85);
      if(p.wind)p.mat.opacity*=1-t*t;
    }
    for (const p of sparks) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; continue; }
      p.vy -= 160 * dt;
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      p.s.scale.setScalar(p.size * (p.life / p.max));
    }
    let any = false;
    for (let i = 0; i < DEB_N; i++) {
      const d = deb[i];
      if (d.life <= 0) continue;
      d.life -= dt; any = true;
      if (d.life <= 0) { debMesh.setMatrixAt(i, HIDE); continue; }
      d.vy -= 130 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      // I mesh istanziati ricevono già la quota del colle nello shader.
      const floor=d.deck+.26+d.sy*.5;
      if (d.y < floor) { d.y = floor; d.vy *= -0.3; d.vx *= 0.6; d.vz *= 0.6; d.wx *= 0.5; d.wy *= 0.5; d.wz *= 0.5; }
      d.rx += d.wx * dt; d.ry += d.wy * dt; d.rz += d.wz * dt;
      dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(d.rx, d.ry, d.rz);
      const fade = Math.min(1, d.life / 0.4); dummy.scale.set(d.sx * fade, d.sy * fade, d.sz * fade);
      dummy.updateMatrix(); debMesh.setMatrixAt(i, dummy.matrix);
    }
    if (any) debMesh.instanceMatrix.needsUpdate = true;
  }
  return { emitSmoke, emitSparks, emitDebris, dropMirror, breakGlass, update };
}
