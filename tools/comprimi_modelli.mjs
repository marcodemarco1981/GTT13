// Comprime i modelli per la pubblicazione (EXT_meshopt_compression). Gli originali non si toccano: servono a Unreal e a Blender.
// Uso: node tools/comprimi_modelli.mjs <cartella assets/models di origine> <cartella di destinazione>
// I numeri con la virgola di posizioni, normali, UV e colori perdono le ultime cifre (errore di pochi millimetri); indici e animazioni restano identici.
import fs from "node:fs";
import path from "node:path";
import { MeshoptEncoder } from "./meshopt/meshopt_encoder.mjs";
import { MeshoptDecoder } from "./meshopt/meshopt_decoder.mjs";
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const NOME = "EXT_meshopt_compression", BYTE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, PARTI = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const [da, a] = process.argv.slice(2);
if (!da || !a) throw new Error("servono cartella di origine e di destinazione");
let prima = 0, dopo = 0, errore = 0, fatti = 0, copiati = 0;

function comprimi(file) {
  const d = fs.readFileSync(file), lj = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + lj)), bin = d.subarray(28 + lj);
  if ((j.extensionsUsed || []).includes(NOME) || (j.buffers || []).length !== 1) return null;
  const usi = new Map(); // bufferView -> accessori e loro ruolo
  const uso = (i, ruolo) => { if (i === undefined) return; const v = j.accessors[i].bufferView; if (v === undefined) return; if (!usi.has(v)) usi.set(v, []); usi.get(v).push({ acc: j.accessors[i], ruolo }); };
  for (const m of j.meshes || []) for (const p of m.primitives) {
    uso(p.indices, "indici");
    for (const [k, i] of Object.entries(p.attributes)) uso(i, /^(POSITION|NORMAL|TANGENT|TEXCOORD|COLOR)/.test(k) ? k.split("_")[0] : "esatto");
    for (const t of p.targets || []) for (const i of Object.values(t)) uso(i, "esatto");
  }
  for (const an of j.animations || []) for (const s of an.samplers) { uso(s.input, "esatto"); uso(s.output, "esatto"); }
  for (const s of j.skins || []) uso(s.inverseBindMatrices, "esatto");
  const pezzi = []; let n = 0, vuoto = 0;
  const metti = (b) => { const o = n; pezzi.push(b); n += b.length; const r = (4 - (n % 4)) % 4; if (r) { pezzi.push(Buffer.alloc(r)); n += r; } return o; };
  j.bufferViews.forEach((v, i) => {
    const dati = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), u = usi.get(i);
    let passo = v.byteStride, modo, filtro = "NONE";
    if (u) {
      const el = u.map((x) => BYTE[x.acc.componentType] * PARTI[x.acc.type]);
      if (!passo && el.every((e) => e === el[0])) passo = el[0];
      if (u.every((x) => x.ruolo === "indici")) { if ((passo === 2 || passo === 4) && u.every((x) => BYTE[x.acc.componentType] === passo)) modo = u.every((x) => x.ruolo === "indici" && x.acc.count % 3 === 0) && (v.byteLength / passo) % 3 === 0 ? "TRIANGLES" : "INDICES"; }
      else if (passo && passo % 4 === 0 && passo <= 256) modo = "ATTRIBUTES";
    }
    const count = modo ? v.byteLength / passo : 0;
    if (!modo || !Number.isInteger(count) || v.byteLength < 96) { v.byteOffset = metti(dati); v.buffer = 0; return; }
    let sorgente = new Uint8Array(dati);
    if (modo === "ATTRIBUTES" && u.every((x) => x.acc.componentType === 5126 && x.ruolo !== "esatto" && x.ruolo !== "indici")) {
      const copia = new Uint8Array(sorgente), f = new Float32Array(copia.buffer);
      sorgente = MeshoptEncoder.encodeFilterExp(f, count, passo, u.some((x) => x.ruolo === "POSITION") ? 15 : u.some((x) => x.ruolo === "NORMAL" || x.ruolo === "TANGENT") ? 9 : 13, "Separate"); filtro = "EXPONENTIAL";
    }
    const c = MeshoptEncoder.encodeGltfBuffer(sorgente, count, passo, modo);
    const prova = new Uint8Array(v.byteLength); MeshoptDecoder.decodeGltfBuffer(prova, count, passo, c, modo, filtro);
    if (modo === "TRIANGLES") { // stessi triangoli, al più con il primo vertice ruotato
      const L = passo === 2 ? Uint16Array : Uint32Array, x = new L(new Uint8Array(dati).buffer), y = new L(prova.buffer);
      for (let k = 0; k < count; k += 3) if (![0, 1, 2].some((g) => x[k] === y[k + g] && x[k + 1] === y[k + ((g + 1) % 3)] && x[k + 2] === y[k + ((g + 2) % 3)])) throw new Error("triangoli diversi in " + file);
    } else if (filtro === "NONE") { if (!Buffer.from(prova).equals(dati)) throw new Error("dati diversi in " + file); }
    else { const x = new Float32Array(new Uint8Array(dati).buffer), y = new Float32Array(prova.buffer); for (let k = 0; k < x.length; k++) errore = Math.max(errore, Math.abs(x[k] - y[k]) / Math.max(1, Math.abs(x[k]))); }
    const o = metti(Buffer.from(c));
    v.extensions = { ...v.extensions, [NOME]: { buffer: 0, byteOffset: o, byteLength: c.length, byteStride: passo, count, mode: modo, filter: filtro } };
    v.buffer = 1; v.byteOffset = vuoto; vuoto += v.byteLength + ((4 - (v.byteLength % 4)) % 4);
  });
  if (!vuoto) return null;
  j.buffers = [{ byteLength: n }, { byteLength: vuoto, extensions: { [NOME]: { fallback: true } } }];
  for (const k of ["extensionsUsed", "extensionsRequired"]) j[k] = [...(j[k] || []), NOME];
  let testo = Buffer.from(JSON.stringify(j)); testo = Buffer.concat([testo, Buffer.alloc((4 - (testo.length % 4)) % 4, 32)]);
  const corpo = Buffer.concat(pezzi), testa = Buffer.alloc(20), mezzo = Buffer.alloc(8);
  testa.write("glTF"); testa.writeUInt32LE(2, 4); testa.writeUInt32LE(28 + testo.length + corpo.length, 8); testa.writeUInt32LE(testo.length, 12); testa.write("JSON", 16);
  mezzo.writeUInt32LE(corpo.length, 0); mezzo.write("BIN\0", 4);
  return Buffer.concat([testa, testo, mezzo, corpo]);
}
function giro(sub) {
  for (const e of fs.readdirSync(path.join(da, sub), { withFileTypes: true })) {
    const r = path.join(sub, e.name), dest = path.join(a, r);
    if (e.isDirectory()) { giro(r); continue; }
    // si scrivono solo i modelli che la destinazione pubblica già
    if (!e.name.endsWith(".glb") || !fs.existsSync(dest)) continue;
    const orig = fs.readFileSync(path.join(da, r)), c = comprimi(path.join(da, r));
    prima += orig.length;
    if (c && c.length < orig.length) { fs.writeFileSync(dest, c); dopo += c.length; fatti++; } else { fs.writeFileSync(dest, orig); dopo += orig.length; copiati++; }
  }
}
giro("");
console.log(`compressi ${fatti}, lasciati ${copiati}: ${(prima / 1e6).toFixed(0)} MB -> ${(dopo / 1e6).toFixed(0)} MB, errore relativo massimo ${errore.toExponential(1)}`);
