// Superfici Ultra: una sola serie di mappe condivisa da tutta la città.
import * as THREE from "./vendor/three/three.module.js";

// Proiezione in coordinate di mappa: l'asfalto continua tra tratti, incroci e
// rotatorie. Le lastre mantengono le stesse dimensioni anche sui box istanziati.
function planar(material, span) {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    if (!this.defines.UDINE_SURFACE) return;
    shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", `
      #include <uv_vertex>
      vec4 surfacePos = vec4(position, 1.);
      #ifdef USE_INSTANCING
        surfacePos = instanceMatrix * surfacePos;
      #endif
      vec2 pavementUv = (modelMatrix * surfacePos).xz / ${span.toFixed(1)};
      #ifdef USE_MAP
        vMapUv = pavementUv;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = pavementUv;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = pavementUv;
      #endif
      #ifdef USE_ALPHAMAP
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

export function createSurfaces(m, renderer, draw) {
  const original = new Map(), textures = new Set();
  const paving = [m.sidewalk, m.raised, m.ground, m.centre, m.pedestrian];
  const loader = new THREE.TextureLoader();
  let generation = 0, active = false;
  function change(material, props) {
    const saved = {};
    for (const k of Object.keys(props)) {
      const old = material[k];
      saved[k] = old?.isColor || old?.isVector2 ? old.clone() : old;
    }
    original.set(material, saved);
    material.setValues(props);
    material.defines.UDINE_SURFACE = 1;
    material.needsUpdate = true;
  }
  function reset() {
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
  async function load(name, repeat = 1) {
    const t = await loader.loadAsync("assets/textures/ultra/" + name + ".jpg");
    if (name.endsWith("-color")) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(repeat);
    t.anisotropy = Math.min(name.endsWith("-color") ? 8 : 4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  async function setEnabled(enabled) {
    if (active === enabled) return;
    active = enabled;
    const id = ++generation;
    if (!active) { reset(); return; }
    try {
      // Fino al caricamento completo restano visibili le superfici della qualità Alta.
      const sets = ["asfalto", "lastre", "porfido", "intonaco"];
      const pending = sets.flatMap(name => ["color", "normal", "rough"].map(type =>
        load(`${name}-${type}`, name === "intonaco" ? 1 / 19 : 1)));
      pending.push(load("vernice"));
      const results = await Promise.allSettled(pending);
      const failed = results.find(r => r.status === "rejected");
      if (id !== generation || failed) {
        for (const r of results) r.value?.dispose();
        if (failed && id === generation) throw failed.reason;
        return;
      }
      const maps = results.map(r => keep(r.value));
      const [road, slabs, stone, plaster] = sets.map((_, i) => ({
        map: maps[i * 3], normalMap: maps[i * 3 + 1], roughnessMap: maps[i * 3 + 2], bumpMap: null,
        normalScale: new THREE.Vector2().setScalar([0.49, 0.42, 0.77, 0.52][i]),
      }));
      change(m.road, { ...road, color: 0xffffff, roughness: 1, metalness: 0 });
      for (const mat of paving) change(mat, { ...(mat === m.centre || mat === m.pedestrian ? stone : slabs), roughness: 0.96 });
      change(m.paint, { alphaMap: maps[12], alphaTest: 0.44, color: 0xdcd7c7, roughness: 0.92 });
      for (const mat of m.walls) {
        // Preserva le varianti con colature e mattoni a vista.
        change(mat, { ...plaster, map: m.preserve.has(mat) ? mat.map : plaster.map, roughness: 0.95 });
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
      for (const mat of m.shutters) change(mat, { map: slats });
      const blocks = keep(draw(256, c => {
        c.fillStyle = "#ccc"; c.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 32) {
          c.fillStyle = "#777"; c.fillRect(0, y, 256, 2);
          for (let x = (y % 64) * 1.5; x < 256; x += 96) c.fillRect(x, y, 2, 32);
          c.fillStyle = "#eee"; c.fillRect(0, y + 2, 256, 2);
        }
      }));
      change(m.plinth, { map: blocks, bumpMap: blocks, bumpScale: 0.18 });
    } catch (error) {
      reset();
      console.warn("Superfici Ultra: restano i materiali di base.", error);
    }
  }
  planar(m.road, 33);
  planar(m.paint, 23);
  for (const mat of paving) planar(mat, mat === m.centre || mat === m.pedestrian ? 8 : 13.5);
  return {
    setEnabled,
    wetness(wet) {
      if (!original.size) return;
      for (const mat of paving) mat.roughness = 0.96 - 0.51 * wet;
      m.paint.roughness = 0.92 - 0.48 * wet;
    },
  };
}
