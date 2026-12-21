// Distributori in 3D: pensilina con colonnine, piazzale e cartello con il marchio (forme originali, nessun logo).
export function initStations({ THREE, scene,slab }) {
  const list = window.TaxiStations || [], BR = window.TaxiStationBrand || {};
  const group = new THREE.Group(); scene.add(group);
  const std = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const white = std("#eceae4"), steel = std("#4b5056", 0.5), pump = std("#d9dde0", 0.5);
  function panel(material,w,h,draw){
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    draw(canvas.getContext("2d"));
    material.map=new THREE.CanvasTexture(canvas);material.map.colorSpace=THREE.SRGBColorSpace;
    material.map.anisotropy=4;
  }
  const shop=std("#ffffff");
  panel(shop,512,256,c=>{
    c.fillStyle="#cec8b8";c.fillRect(0,0,512,256);
    c.fillStyle="#373e43";c.fillRect(0,0,512,15);c.fillRect(0,220,512,36);
    c.fillStyle="#ab3027";c.fillRect(0,17,512,45);
    c.font="bold 32px sans-serif";c.fillStyle="#fff";c.fillText("OFFICINA",172,51);
    for(let i=0;i<5;i++){
      const x=18+97*i;
      c.fillStyle="#30383e";c.fillRect(x,82,88,124);
      c.fillStyle="#748b94";c.fillRect(x+5,87,78,43);
      c.fillStyle="#45545a";c.fillRect(x+5,135,78,65);
      for(let j=0;j<4;j++){c.fillStyle=["#c19e67","#c05f44","#bdbaae","#678276"][j];c.fillRect(x+8+j*18,164-j%2*9,13,28+j%2*9);}
    }
  });
  panel(pump,128,256,c=>{
    c.fillStyle="#dadbd7";c.fillRect(0,0,128,256);
    c.fillStyle="#202731";c.fillRect(7,38,114,82);c.fillRect(0,228,128,28);
    c.fillStyle="#b9dda9";c.fillRect(16,49,96,55);c.fillStyle="#132428";
    c.font="bold 18px monospace";c.fillText("€  45.00",20,71);c.fillText("L  25.60",20,95);
    for(let i=0;i<3;i++){c.fillStyle=["#26754b","#202226","#dfa83d"][i];c.fillRect(12+i*37,138,29,53);}
  });
  const add = (g, m, x, y, z, w, h, d, rot) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); if (rot) mesh.rotation.y = rot; mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh; };
  function sign(text, color) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d");
    x.fillStyle = color; x.fillRect(0, 0, 256, 128); x.fillStyle = "#fff"; x.font = "bold 54px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(text, 128, 48); x.font = "bold 28px sans-serif"; x.fillStyle = "#ffe38a"; x.fillText("🔧 OFFICINA", 128, 100);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  for (const s of list) {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.y); g.rotation.y = -s.ang * Math.PI / 180; group.add(g);
    if(s.scale){
      g.scale.set(s.scale,1,s.scale);
      for(const x of [-30,30])add(g,slab,x,.15,-35,19,.32,13);
    }
    const col = BR[s.name] || "#2d7d46", brand = std(col, 0.55);
    add(g, slab, 0, 0.35, 0, 96, 0.7, 62);                                // piazzale
    add(g, white, 0, 19, 0, 72, 2.2, 34);                                  // tetto pensilina
    add(g, brand, 0, 17.4, 17.2, 72.4, 3.4, 0.8); add(g, brand, 0, 17.4, -17.2, 72.4, 3.4, 0.8);
    for (const px of [-28, 28]) for (const pz of [-11, 11]) add(g, steel, px, 9.5, pz, 2.2, 19, 2.2);
    for (const px of [-14, 14]) { add(g, slab, px, 1.0, 0, 5, 1.2, 24); for (const pz of [-7, 7]) { add(g, pump, px, 5.2, pz, 3.2, 8.4, 2.6); add(g, brand, px, 8.8, pz, 3.4, 1.8, 2.8); } }
    add(g, shop, -42, 6, -24, 22, 12, 14);
    const pylon = add(g, steel, 44, 16, 24, 2.4, 32, 2.4);
    const board = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 1.2), [std("#fff"), std("#fff"), std("#fff"), std("#fff"), new THREE.MeshBasicMaterial({ map: sign(s.name, col) }), new THREE.MeshBasicMaterial({ map: sign(s.name, col) })]);
    board.position.set(44, 32, 24); g.add(board);
    // alone azzurro a terra per riconoscere da lontano il punto di riparazione
    const ring = new THREE.Mesh(new THREE.RingGeometry(30, 34, 40), new THREE.MeshBasicMaterial({ color: "#4cc3ff", transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.9; g.add(ring);
  }
  return { group, list };
}
