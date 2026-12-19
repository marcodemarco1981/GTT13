// ============================================================
// PADEL: partita contro il Dott. Pittini (missione segreta).
// Fisica vera della palla (gravità, rimbalzo a terra e sui vetri), regole semplificate
// del padel (un rimbalzo, rete, fuori), vista 3D in prospettiva dietro al giocatore.
// Comandi: frecce/WASD per muoversi · SPAZIO colpo · Z pallonetto · X colpo secco/smash.
// Primo a 5 punti vince.
// ============================================================
(function () {
  "use strict";
  const T = window.TaxiGame;
  const GAME = T._debug.G;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const WIN_POINTS = 5, GRAV = 14, HX = 5, HY = 10, NET_H = 0.92, REACH = 1.45;
  let open = false;

  const GOOD = ["Bel colpo! Elena non deve saperlo!", "Smash da riunione di condominio!", "Ahi, la schiena! Ma che bel punto.", "Ottimo: sembra quasi che lei ci sappia giocare."];
  const BAD = ["Punto mio! La cravatta porta fortuna.", "Troppo piano, tassista. Si ricordi: sono io il capo.", "Era un rimbalzo regolare, giuro.", "Il padel è uno sport di testa."];

  const snd = {
    ctx: null,
    hit(p) { const a = T.audio; if (!a || !a.ready) return; a._tone("sine", 900, 420, 0.07, 0.16 * (p || 1)); a._noise(0.04, 0.12, "bandpass", 2200, 3); },
    floor(v) { const a = T.audio; if (!a || !a.ready) return; a._tone("sine", 280, 150, 0.07, 0.1 * clamp(v, 0.2, 1)); },
    glass(v) { const a = T.audio; if (!a || !a.ready) return; a._noise(0.09, 0.12 * clamp(v, 0.3, 1), "lowpass", 900, 1); a._tone("triangle", 520, 380, 0.06, 0.05); },
    net() { const a = T.audio; if (!a || !a.ready) return; a._noise(0.12, 0.1, "bandpass", 600, 2); },
  };

  function play(opts) {
    if (open) return;
    open = true; GAME.modal = true;
    window.dispatchEvent(new Event("blur")); // rilascia sterzo e tasti del gioco
    const app = document.getElementById("app");
    const ov = document.createElement("div"); ov.className = "padel-ov";
    const cv = document.createElement("canvas"); ov.append(cv);
    const ctl = document.createElement("div"); ctl.className = "padel-ctl";
    ctl.innerHTML = "<button type='button' data-k='lob'>PALLONETTO</button><button type='button' data-k='hit' class='hit'>COLPO</button><button type='button' data-k='flat'>SECCO</button>";
    ov.append(ctl);
    const quit = document.createElement("button"); quit.type = "button"; quit.className = "padel-quit"; quit.textContent = "ESCI"; ov.append(quit);
    app.append(ov);
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1;
    let stage = null; // scena 3D (se disponibile); altrimenti resta il disegno 2D
    function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); W = ov.clientWidth; H = ov.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px"; if (stage) stage.resize(W, H); }
    resize(); addEventListener("resize", resize);
    import("./padel3dgame.js?v=2").then((m) => m.createStage(ov)).then((st) => { if (!open) { st.dispose(); return; } stage = st; window.TaxiPadel._stage = st; st.resize(W, H); }).catch((e) => { console.warn("padel 3D non disponibile", e); });

    const name = opts.opponent || "Dott. Pittini";
    const S = {
      me: 0, opp: 0, serve: "me", ball: null, wait: 0, over: false, t: 0, rally: 0, dead: 0, msg: "", msgT: 0, pops: [], shake: 0, fx: [],
      mp: { x: 0, y: 8.6, vx: 0, vy: 0, swing: 0, kind: "hit", side: 1, stride: 0 },
      op: { x: 0, y: -8.6, vx: 0, vy: 0, swing: 0, kind: "hit", side: 1, stride: 0, tx: 0, ty: -7, react: 0, replan: 0, cool: 0 },
      aim: 0,
    };
    const keys = {}; let touchVec = { x: 0, y: 0 };
    const flash = (text, color, y) => S.pops.push({ text, color: color || "#ffd447", y: y || 0.42, t: 1.15 });
    const say = (text) => { S.msg = text; S.msgT = 3.2; };

    // ---------------- fisica ----------------
    function newBall(x, y, z, vx, vy, vz, hitter) {
      return { x, y, z, vx, vy, vz, hitter, bounces: { me: 0, opp: 0 }, wallBefore: false, trail: [], crossed: false };
    }
    function solveShot(from, tx, ty, Tt) {
      let t = Tt;
      for (let i = 0; i < 9; i++) {
        const vx = (tx - from.x) / t, vy = (ty - from.y) / t, vz = (0.5 * GRAV * t * t - from.z) / t;
        const tn = -from.y / vy;
        if (tn > 0 && tn < t) { const zn = from.z + vz * tn - 0.5 * GRAV * tn * tn; if (zn < 1.2) { t += 0.07; continue; } }
        return { vx, vy, vz };
      }
      const vx = (tx - from.x) / t, vy = (ty - from.y) / t;
      return { vx, vy, vz: (0.5 * GRAV * t * t - from.z) / t + 2 };
    }
    // integra e restituisce gli eventi: "floor", "wall", "net", "out"
    function step(b, dt, ev) {
      const ox = b.x, oy = b.y;
      b.vz -= GRAV * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      // rete
      if ((oy > 0) !== (b.y > 0) && b.z < NET_H) { ev.push("net"); b.vy *= -0.15; b.vx *= 0.3; b.y = oy; }
      // vetri laterali e di fondo
      if (Math.abs(b.x) > HX) {
        if (b.z > 4) ev.push("out");
        else { b.x = Math.sign(b.x) * HX; b.vx *= -0.72; b.vy *= 0.97; ev.push("wall"); }
      }
      if (Math.abs(b.y) > HY) {
        if (b.z > 4) ev.push("out");
        else { b.y = Math.sign(b.y) * HY; b.vy *= -0.72; b.vx *= 0.97; ev.push("wall"); }
      }
      if (b.z <= 0 && b.vz < 0) { b.z = 0; b.vz *= -0.74; b.vx *= 0.93; b.vy *= 0.93; ev.push("floor"); if (b.vz < 1.2) b.vz = 0; }
    }

    // ---------------- colpi ----------------
    function swing(p, kind, side) { p.swing = 0.34; p.kind = kind; p.side = side; }
    function quality(b, p) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      const qd = clamp(1 - d / REACH, 0, 1), qz = clamp(1 - Math.abs(b.z - 1.0) / 1.5, 0, 1);
      return 0.65 * qd + 0.35 * qz;
    }
    function playerHit(kind) {
      const mp = S.mp, b = S.ball;
      if (S.over) return;
      if (!b) {
        if (S.serve === "me" && S.wait <= 0 && !S.dead) {
          swing(mp, "hit", 1);
          const tx = clamp(S.aim * 3.6 + rnd(-0.7, 0.7), -4, 4), s = solveShot({ x: mp.x, y: mp.y - 0.3, z: 1.1 }, tx, -4.6 + rnd(-1, 1), 1.2);
          S.ball = newBall(mp.x, mp.y - 0.3, 1.1, s.vx, s.vy, s.vz, "me"); S.rally = 0; snd.hit(0.8); S.op.react = rnd(0.2, 0.32); S.op.replan = 0;
        }
        return;
      }
      if (S.dead > 0 || b.hitter === "me") { swing(mp, kind, 1); return; }
      const dx = b.x - mp.x, dy = b.y - mp.y, d = Math.hypot(dx, dy);
      if (d > REACH || b.z > 2.7 || b.y < -0.5) { swing(mp, kind, dx >= 0 ? 1 : -1); return; }
      const q = quality(b, mp);
      const smash = b.z > 1.7 && kind === "flat" && q > 0.45;
      const rally = Math.min(S.rally, 8);
      let Tt = kind === "lob" ? 1.95 : kind === "flat" ? 0.95 - rally * 0.015 : 1.35 - rally * 0.03;
      let ty = kind === "lob" ? -8.7 : kind === "flat" ? -5.4 : -6.8;
      if (smash) { Tt = 0.68; ty = -5.2; }
      const noise = (1 - q) * 2.3;
      const tx = clamp(S.aim * 4.5, -4.7, 4.7) + rnd(-noise, noise) * 0.6;
      ty = clamp(ty, -9.4, -1.3) + rnd(-noise, noise) * 0.5;
      const s = solveShot({ x: b.x, y: b.y, z: Math.max(0.3, b.z) }, tx, ty, Tt);
      S.ball = newBall(b.x, b.y, Math.max(0.3, b.z), s.vx, s.vy, s.vz, "me");
      swing(mp, smash ? "smash" : kind, dx >= 0 ? 1 : -1);
      S.op.react = rnd(0.18, 0.3) * (smash ? 0.6 : 1); S.op.replan = 0;
      S.rally++;
      if (smash) { flash("SMASH!", "#ffd447", 0.36); S.shake = 0.35; } else if (q > 0.78) flash("bel colpo", "#fff", 0.4);
      snd.hit(smash ? 1 : 0.6 + q * 0.4);
      for (let i = 0; i < 6; i++) S.fx.push({ x: b.x, y: b.y, z: b.z, vx: rnd(-2, 2), vy: rnd(-2, 2), vz: rnd(0.5, 3), t: 0.5 });
    }
    function aiShoot(b) {
      const op = S.op, rally = Math.min(S.rally, 8);
      const lob = Math.random() < 0.18 && b.z < 1.4, smash = b.z > 1.75 && Math.random() < 0.8;
      let Tt = lob ? 1.85 : smash ? 0.72 : rnd(1.05, 1.5) - rally * 0.02;
      const away = S.mp.x >= 0 ? -1 : 1;
      const tx = clamp(away * rnd(1.2, 4.3) + rnd(-0.8, 0.8), -4.7, 4.7);
      const ty = lob ? rnd(6.8, 9.2) : smash ? rnd(3.5, 6.5) : rnd(2.4, 8);
      const s = solveShot({ x: b.x, y: b.y, z: Math.max(0.3, b.z) }, tx, ty, Tt);
      S.ball = newBall(b.x, b.y, Math.max(0.3, b.z), s.vx, s.vy, s.vz, "opp");
      swing(op, smash ? "smash" : lob ? "lob" : "hit", b.x >= op.x ? 1 : -1);
      S.rally++; snd.hit(smash ? 1 : 0.7);
      if (smash) S.shake = 0.2;
    }
    function aiServe() {
      const op = S.op;
      const tx = rnd(-3.2, 3.2), s = solveShot({ x: op.x, y: op.y + 0.3, z: 1.1 }, tx, rnd(2.5, 6), 1.3);
      S.ball = newBall(op.x, op.y + 0.3, 1.1, s.vx, s.vy, s.vz, "opp"); S.rally = 0;
      swing(op, "hit", 1); snd.hit(0.7);
    }

    // ---------------- punti ----------------
    function pointFor(who, why) {
      if (S.dead > 0 || S.over) return;
      if (who === "me") { S.me++; flash("PUNTO!", "#7dff8a", 0.34); say(why + " · " + pick(GOOD)); try { T.audio.cash(); } catch (e) { /* audio */ } }
      else { S.opp++; flash("punto di " + name.split(" ").pop(), "#ff8a8a", 0.34); say(why + " · " + pick(BAD)); try { T.audio.lostBuzz(); } catch (e) { /* audio */ } }
      S.dead = 1.1; S.nextServe = who === "me" ? "me" : "opp"; S.lastPoint = who;
    }
    function onEvents(ev, b) {
      for (const e of ev) {
        if (e === "floor") {
          const side = b.y > 0 ? "me" : "opp";
          snd.floor(Math.abs(b.vz) / 6);
          S.fx.push({ x: b.x, y: b.y, z: 0.02, ring: true, t: 0.4 });
          if (S.dead > 0) continue;
          b.bounces[side]++;
          const hitterSide = b.hitter === "me" ? "me" : "opp", other = hitterSide === "me" ? "opp" : "me";
          if (side === hitterSide) { pointFor(other, b.hitter === "me" ? "Palla sulla tua metà" : "Palla nella sua metà"); return; }
          if (b.bounces[side] >= 2) { pointFor(b.hitter, "Doppio rimbalzo"); return; }
          b.wallBefore = true;
        } else if (e === "wall") {
          snd.glass(Math.hypot(b.vx, b.vy) / 12);
          S.fx.push({ x: b.x, y: b.y, z: b.z, glass: true, t: 0.3 });
          if (S.dead > 0) continue;
          if (!b.wallBefore) { pointFor(b.hitter === "me" ? "opp" : "me", "Fuori: vetro prima del rimbalzo"); return; }
        } else if (e === "net") {
          snd.net();
          if (S.dead <= 0) { pointFor(b.hitter === "me" ? "opp" : "me", "Rete!"); return; }
        } else if (e === "out") {
          if (S.dead <= 0) { pointFor(b.hitter === "me" ? "opp" : "me", "Fuori campo"); return; }
        }
      }
    }

    // ---------------- IA di Pittini ----------------
    function aiPlan(b) {
      const sim = { ...b, bounces: { ...b.bounces }, trail: [] }, evs = [];
      let best = null;
      for (let t = 0; t < 3.6; t += 1 / 60) {
        evs.length = 0; step(sim, 1 / 60, evs);
        for (const e of evs) if (e === "floor") sim.bounces[sim.y > 0 ? "me" : "opp"]++;
        if (sim.y < -0.6 && sim.z > 0.25 && sim.z < 1.7 && (sim.bounces.opp >= 1 || sim.z < 1.2) && t > 0.3) { best = { x: sim.x, y: sim.y }; break; }
        if (sim.bounces.opp >= 2) break;
      }
      if (!best) best = { x: sim.x, y: Math.min(-1, sim.y) };
      S.op.tx = clamp(best.x, -4.6, 4.6); S.op.ty = clamp(best.y, -9.5, -0.9);
    }

    // ---------------- aggiornamento ----------------
    function movePlayers(dt) {
      const mp = S.mp, op = S.op;
      let ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + touchVec.x, iy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0) + touchVec.y;
      const len = Math.hypot(ix, iy); if (len > 1) { ix /= len; iy /= len; }
      mp.vx = lerp(mp.vx, ix * 6.2, Math.min(1, dt * 12)); mp.vy = lerp(mp.vy, iy * 6.2, Math.min(1, dt * 12));
      mp.x = clamp(mp.x + mp.vx * dt, -HX + 0.5, HX - 0.5); mp.y = clamp(mp.y + mp.vy * dt, 0.9, HY - 0.5);
      if (Math.abs(ix) > 0.15) S.aim = lerp(S.aim, Math.sign(ix), Math.min(1, dt * 6)); else S.aim = lerp(S.aim, 0, Math.min(1, dt * 1.5));
      mp.stride += Math.hypot(mp.vx, mp.vy) * dt * 1.8;
      // avversario
      const b = S.ball, active = b && b.hitter === "me" && S.dead <= 0;
      if (active) { op.react -= dt; op.replan -= dt; if (op.replan <= 0) { op.replan = 0.12; aiPlan(b); } }
      else { op.tx = lerp(op.tx, 0, dt * 1.2); op.ty = lerp(op.ty, -7.2, dt * 1.2); }
      let ax = 0, ay = 0;
      if (!active || op.react <= 0) { ax = op.tx - op.x; ay = op.ty - op.y; }
      const d = Math.hypot(ax, ay), sp = Math.min(4.9, d * 6);
      op.vx = lerp(op.vx, d > 0.05 ? ax / d * sp : 0, Math.min(1, dt * 10)); op.vy = lerp(op.vy, d > 0.05 ? ay / d * sp : 0, Math.min(1, dt * 10));
      op.x = clamp(op.x + op.vx * dt, -HX + 0.5, HX - 0.5); op.y = clamp(op.y + op.vy * dt, -HY + 0.5, -0.9);
      op.stride += Math.hypot(op.vx, op.vy) * dt * 1.8; op.cool -= dt;
      if (active && op.cool <= 0 && b.y < -0.3 && b.z < 2.3 && b.z > 0.1) {
        const dd = Math.hypot(b.x - op.x, b.y - op.y);
        if (dd < 1.25) {
          op.cool = 0.5;
          const p = 0.9 - 0.1 * clamp(S.rally - 5, 0, 5) - 0.22 * clamp((dd - 0.7) / 0.55, 0, 1);
          if (Math.random() < p) aiShoot(b); else swing(op, "hit", b.x >= op.x ? 1 : -1);
        }
      }
    }
    function resetPositions() { Object.assign(S.mp, { x: 0, y: 8.6, vx: 0, vy: 0 }); Object.assign(S.op, { x: 0, y: -8.6, vx: 0, vy: 0, tx: 0, ty: -7.2 }); }
    function startServe(who) {
      S.serve = who; S.rally = 0; S.ball = null; S.wait = who === "opp" ? 1.2 : 0; S.dead = 0;
      resetPositions();
      say(who === "me" ? "Il servizio è tuo: premi COLPO (SPAZIO)!" : name + " serve…");
    }
    function update(dt) {
      S.t += dt; S.msgT -= dt; S.mp.swing -= dt; S.op.swing -= dt; S.shake = Math.max(0, S.shake - dt);
      for (const p of S.pops) p.t -= dt;
      S.pops = S.pops.filter((p) => p.t > 0);
      for (const f of S.fx) { f.t -= dt; if (f.vz !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.z = Math.max(0, f.z + f.vz * dt); f.vz -= 9 * dt; } }
      S.fx = S.fx.filter((f) => f.t > 0);
      if (S.over) { S.wait -= dt; movePlayers(dt * 0.2); return; }
      movePlayers(dt);
      if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0 && S.serve === "opp" && !S.ball) aiServe(); }
      const b = S.ball;
      if (b) {
        const n = Math.ceil(dt / (1 / 120)), h = dt / n, ev = [];
        for (let i = 0; i < n; i++) { ev.length = 0; step(b, h, ev); onEvents(ev, b); if (S.ball !== b) break; }
        if (S.ball === b) { b.trail.push({ x: b.x, y: b.y, z: b.z }); if (b.trail.length > 9) b.trail.shift(); }
      }
      if (S.dead > 0) {
        S.dead -= dt;
        if (S.dead <= 0) {
          if (S.me >= WIN_POINTS || S.opp >= WIN_POINTS) { S.over = true; S.wait = 0.8; S.ball = null; }
          else { const w = S.nextServe; S.nextServe = null; startServe(w); }
        }
      }
    }

    // ---------------- disegno ----------------
    let cam = null;
    function setCamera() {
      const cx = S.mp.x * 0.25 + (S.shake ? rnd(-1, 1) * S.shake * 0.25 : 0), cy = 22.5 + (S.shake ? rnd(-1, 1) * S.shake * 0.2 : 0), cz = 12.5;
      const tx = cx * 0.5, ty = -0.5, tz = 0.3;
      let fx = tx - cx, fy = ty - cy, fz = tz - cz; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
      // right = up × f
      let rx = -fy, ry = fx, rz = 0; const rl = Math.hypot(rx, ry, rz); rx /= rl; ry /= rl;
      const ux = fy * rz - fz * ry, uy = fz * rx - fx * rz, uz = fx * ry - fy * rx;
      const focal = Math.min(W * 1.05, H * 1.5);
      cam = { cx, cy, cz, fx, fy, fz, rx, ry, rz, ux, uy, uz, focal, ox: W / 2, oy: H * 0.45 };
    }
    function P(x, y, z) {
      const dx = x - cam.cx, dy = y - cam.cy, dz = z - cam.cz;
      const zc = dx * cam.fx + dy * cam.fy + dz * cam.fz;
      const xs = dx * cam.rx + dy * cam.ry + dz * cam.rz, ys = dx * cam.ux + dy * cam.uy + dz * cam.uz;
      const s = cam.focal / Math.max(0.1, zc);
      return { x: cam.ox + xs * s, y: cam.oy - ys * s, s };
    }
    function quad(pts, fill, stroke, lw) {
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
    }
    const Q = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3) => [P(x0, y0, z0), P(x1, y1, z1), P(x2, y2, z2), P(x3, y3, z3)];
    function line3(a, b, color, w) { const p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }

    function drawBackdrop() {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0d0820"); g.addColorStop(0.45, "#2a1646"); g.addColorStop(1, "#0b0814");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // spalti con spettatori dietro il vetro di fondo
      const far = P(0, -13, 0), top = P(0, -13, 5);
      for (let row = 0; row < 3; row++) {
        const z = 1.6 + row * 1.1, y = -12.5 - row * 1.3;
        for (let i = -16; i <= 16; i++) {
          const x = i * 1.1 + (row % 2) * 0.5, p = P(x, y, z), r = 0.36 * p.s;
          const hue = (i * 47 + row * 91) % 360;
          ctx.fillStyle = "hsl(" + hue + ",35%," + (22 + row * 4) + "%)"; ctx.fillRect(p.x - r * 0.9, p.y, r * 1.8, r * 2.0);
          ctx.fillStyle = "#c9a184"; ctx.beginPath(); ctx.arc(p.x, p.y - r * 0.5, r * 0.62, 0, 7); ctx.fill();
        }
      }
      // fari
      for (const sx of [-1, 1]) {
        const p = P(sx * 6.5, -10.8, 9), r = 120 * (p.s / 40);
        const gl = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, Math.max(40, r));
        gl.addColorStop(0, "rgba(255,244,210,.85)"); gl.addColorStop(0.2, "rgba(255,236,190,.25)"); gl.addColorStop(1, "rgba(255,236,190,0)");
        ctx.fillStyle = gl; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      }
      void far; void top;
    }
    function drawCourt() {
      quad(Q(-9, -14, 0, 9, -14, 0, 9, 13, 0, -9, 13, 0), "#202a3a");
      // campo: bande alternate per dare profondità
      for (let i = 0; i < 10; i++) {
        const y0 = -HY + i * 2, y1 = y0 + 2;
        quad(Q(-HX, y0, 0, HX, y0, 0, HX, y1, 0, -HX, y1, 0), i % 2 ? "#2b78bd" : "#2f81c8");
      }
      const wl = "rgba(255,255,255,.92)";
      for (const [a, b] of [[[-HX, -HY, 0], [HX, -HY, 0]], [[-HX, HY, 0], [HX, HY, 0]], [[-HX, -HY, 0], [-HX, HY, 0]], [[HX, -HY, 0], [HX, HY, 0]], [[-HX, -6.95, 0], [HX, -6.95, 0]], [[-HX, 6.95, 0], [HX, 6.95, 0]], [[0, -6.95, 0], [0, 6.95, 0]]]) line3(a, b, wl, 2);
    }
    function drawWalls() {
      const glass = "rgba(170,215,255,.10)", edge = "rgba(225,240,255,.6)";
      // vetro di fondo (lontano) e laterali
      quad(Q(-HX, -HY, 0, HX, -HY, 0, HX, -HY, 3, -HX, -HY, 3), glass, edge, 1.6);
      quad(Q(-HX, -HY, 3, HX, -HY, 3, HX, -HY, 4, -HX, -HY, 4), "rgba(120,130,145,.18)", edge, 1);
      for (const sx of [-1, 1]) {
        quad(Q(sx * HX, -HY, 0, sx * HX, HY, 0, sx * HX, HY, 3, sx * HX, -HY, 3), glass, edge, 1.6);
        quad(Q(sx * HX, -HY, 3, sx * HX, HY, 3, sx * HX, HY, 4, sx * HX, -HY, 4), "rgba(120,130,145,.16)", edge, 1);
        for (let i = 0; i <= 8; i++) { const y = -HY + i * 2.5; line3([sx * HX, y, 0], [sx * HX, y, 4], "rgba(190,200,215,.75)", 2); }
        // riflesso
        const a = P(sx * HX, -3, 0.2), b = P(sx * HX, -1, 2.8); ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (let i = 0; i <= 4; i++) { const x = -HX + i * 2.5; line3([x, -HY, 0], [x, -HY, 4], "rgba(190,200,215,.75)", 2); }
    }
    function drawNet() {
      quad(Q(-HX - 0.1, 0, 0, HX + 0.1, 0, 0, HX + 0.1, 0, NET_H, -HX - 0.1, 0, NET_H), "rgba(235,240,250,.2)", null);
      for (let i = 0; i <= 20; i++) { const x = -HX + i * 0.5; line3([x, 0, 0], [x, 0, NET_H], "rgba(235,240,250,.28)", 1); }
      for (let j = 1; j < 4; j++) line3([-HX, 0, j * 0.23], [HX, 0, j * 0.23], "rgba(235,240,250,.2)", 1);
      line3([-HX - 0.1, 0, NET_H], [HX + 0.1, 0, NET_H], "#f4f4f4", 3.5);
      for (const sx of [-1, 1]) line3([sx * (HX + 0.1), 0, 0], [sx * (HX + 0.1), 0, 1.05], "#b9c0c8", 5);
    }
    function figure(p, y, opt) {
      const f = P(p.x, p.y, 0), s = f.s, hgt = 1.78 * s;
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(f.x, f.y, 0.55 * s, 0.17 * s, 0, 0, 7); ctx.fill();
      const run = Math.hypot(p.vx, p.vy), sw = Math.sin(p.stride * 3.2) * Math.min(1, run / 3) * 0.22 * s;
      const lean = clamp(p.vx * 0.012, -0.08, 0.08) * s;
      ctx.lineCap = "round";
      // gambe
      ctx.strokeStyle = opt.skin; ctx.lineWidth = 0.17 * s;
      ctx.beginPath(); ctx.moveTo(f.x - 0.13 * s, f.y - 0.82 * s); ctx.lineTo(f.x - 0.15 * s + sw, f.y - 0.04 * s); ctx.moveTo(f.x + 0.13 * s, f.y - 0.82 * s); ctx.lineTo(f.x + 0.15 * s - sw, f.y - 0.04 * s); ctx.stroke();
      ctx.strokeStyle = "#f2f2f2"; ctx.lineWidth = 0.2 * s; ctx.beginPath(); ctx.moveTo(f.x - 0.13 * s, f.y - 0.1 * s); ctx.lineTo(f.x - 0.15 * s + sw, f.y - 0.02 * s); ctx.moveTo(f.x + 0.13 * s, f.y - 0.1 * s); ctx.lineTo(f.x + 0.15 * s - sw, f.y - 0.02 * s); ctx.stroke();
      // pantaloncini e maglia
      ctx.fillStyle = opt.shorts; ctx.beginPath(); ctx.roundRect(f.x - 0.27 * s + lean, f.y - 1.0 * s, 0.54 * s, 0.3 * s, 0.08 * s); ctx.fill();
      ctx.fillStyle = opt.shirt; ctx.beginPath(); ctx.roundRect(f.x - 0.3 * s + lean, f.y - 1.52 * s, 0.6 * s, 0.7 * s, 0.14 * s); ctx.fill();
      if (opt.number) { ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.font = "800 " + Math.round(0.28 * s) + "px system-ui"; ctx.textAlign = "center"; ctx.fillText(opt.number, f.x + lean, f.y - 1.12 * s); }
      // testa
      ctx.fillStyle = opt.skin; ctx.beginPath(); ctx.arc(f.x + lean * 1.3, f.y - 1.66 * s, 0.17 * s, 0, 7); ctx.fill();
      ctx.fillStyle = opt.hair; ctx.beginPath(); ctx.arc(f.x + lean * 1.3, f.y - (opt.facingAway ? 1.68 : 1.7) * s, 0.175 * s, Math.PI * (opt.facingAway ? 0 : 1), Math.PI * (opt.facingAway ? 2 : 2)); ctx.fill();
      if (opt.glasses) { ctx.strokeStyle = "#111"; ctx.lineWidth = 0.03 * s; ctx.beginPath(); ctx.arc(f.x - 0.07 * s, f.y - 1.65 * s, 0.05 * s, 0, 7); ctx.arc(f.x + 0.07 * s, f.y - 1.65 * s, 0.05 * s, 0, 7); ctx.stroke(); }
      if (opt.band) { ctx.fillStyle = opt.band; ctx.fillRect(f.x - 0.17 * s + lean, f.y - 1.72 * s, 0.34 * s, 0.05 * s); }
      // braccio e racchetta
      const side = p.side || 1, sh = { x: f.x + lean + 0.3 * side * s, y: f.y - 1.42 * s };
      const ph = p.swing > 0 ? 1 - p.swing / 0.34 : -1;
      const a = ph < 0 ? 1.25 + Math.sin(S.t * 3 + p.stride) * 0.06 : p.kind === "smash" ? lerp(-2.5, 0.7, ph) : p.kind === "lob" ? lerp(1.4, -1.3, ph) : lerp(-2.7, 0.9, ph);
      const dirx = side * Math.cos(a), diry = Math.sin(a), arm = 0.6 * s;
      const hx = sh.x + dirx * arm, hy = sh.y + diry * arm;
      ctx.strokeStyle = opt.skin; ctx.lineWidth = 0.1 * s; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(Math.atan2(dirx, -diry));
      ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 0.06 * s; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -0.28 * s); ctx.stroke();
      ctx.fillStyle = opt.racket; ctx.beginPath(); ctx.ellipse(0, -0.5 * s, 0.17 * s, 0.24 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.35)"; for (let i = -1; i <= 1; i++) for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.arc(i * 0.06 * s, -0.5 * s + j * 0.07 * s, 0.012 * s, 0, 7); ctx.fill(); }
      ctx.restore();
      void hgt;
    }
    function drawBall(b) {
      const sh = P(b.x, b.y, 0);
      ctx.fillStyle = "rgba(0,0,0," + clamp(0.4 - b.z * 0.06, 0.12, 0.4) + ")"; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 0.2 * sh.s, 0.07 * sh.s, 0, 0, 7); ctx.fill();
      for (let i = 0; i < b.trail.length; i++) { const t = b.trail[i], p = P(t.x, t.y, t.z); ctx.fillStyle = "rgba(214,242,58," + (i / b.trail.length * 0.28) + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, 0.075 * p.s * (0.5 + i / b.trail.length * 0.5), 0, 7); ctx.fill(); }
      const p = P(b.x, b.y, b.z + 0.07), r = Math.max(3, 0.085 * p.s);
      const gl = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3); gl.addColorStop(0, "rgba(214,242,58,.5)"); gl.addColorStop(1, "rgba(214,242,58,0)");
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3, 0, 7); ctx.fill();
      ctx.fillStyle = "#d6f23a"; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = Math.max(1, r * 0.18); ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.72, 0.5, 2.5); ctx.stroke();
    }
    function draw() {
      setCamera();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (stage) {
        ctx.clearRect(0, 0, W, H);
        const b = S.ball, hot = b && b.hitter !== "me" && S.dead <= 0 && b.y > -0.5;
        stage.render(S, S.lastDt || 0.016, { inReach: !!(hot && Math.hypot(b.x - S.mp.x, b.y - S.mp.y) < REACH && b.z < 2.7), landing: hot ? predictLanding(b) : null });
      } else drawScene();
      drawHud();
    }
    function drawScene() {
      drawBackdrop(); drawCourt(); drawWalls();
      // indicatore di raggio e punto di impatto
      const b = S.ball, mp = S.mp;
      const hot = b && b.hitter !== "me" && S.dead <= 0 && b.y > -0.5;
      if (hot) {
        const landing = predictLanding(b);
        if (landing) { const lp = P(landing.x, landing.y, 0); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(lp.x, lp.y, 0.35 * lp.s, 0.12 * lp.s, 0, 0, 7); ctx.stroke(); }
      }
      const reach = P(mp.x, mp.y, 0), inReach = b && hot && Math.hypot(b.x - mp.x, b.y - mp.y) < REACH && b.z < 2.7;
      ctx.strokeStyle = inReach ? "#7dff8a" : "rgba(255,255,255,.28)"; ctx.lineWidth = inReach ? 3 : 1.5;
      ctx.beginPath(); ctx.ellipse(reach.x, reach.y, REACH * reach.s, REACH * reach.s * 0.34, 0, 0, 7); ctx.stroke();
      // oggetti in ordine di profondità
      const items = [
        { y: S.op.y, f: () => figure(S.op, S.op.y, { skin: "#e3b392", hair: "#9b9ba0", shirt: "#f4f1ea", shorts: "#2a2f45", racket: "#3fa8e8", glasses: true, facingAway: false, band: "#c8312e" }) },
        { y: 0, f: drawNet },
        { y: mp.y, f: () => figure(mp, mp.y, { skin: "#e0ae8a", hair: "#2a1a10", shirt: "#f5c542", shorts: "#1d2438", racket: "#e84a8a", number: "GTT", facingAway: true }) },
      ];
      if (b) items.push({ y: b.y, f: () => drawBall(b) });
      items.sort((a, c) => a.y - c.y);
      for (const it of items) it.f();
      // effetti
      for (const f of S.fx) {
        const p = P(f.x, f.y, f.z);
        if (f.ring) { ctx.strokeStyle = "rgba(255,255,255," + f.t * 1.4 + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y, (0.5 - f.t) * 1.5 * p.s, (0.5 - f.t) * 0.5 * p.s, 0, 0, 7); ctx.stroke(); }
        else if (f.glass) { ctx.fillStyle = "rgba(255,255,255," + f.t * 1.6 + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, 0.4 * p.s * (1.3 - f.t), 0, 7); ctx.fill(); }
        else { ctx.fillStyle = "rgba(255,240,150," + f.t * 2 + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill(); }
      }
    }
    function drawHud() {
      ctx.textAlign = "center";
      const fs = Math.round(Math.min(34, W * 0.07));
      ctx.fillStyle = "rgba(10,5,20,.55)"; ctx.fillRect(W / 2 - Math.min(W * 0.46, 250), 6, Math.min(W * 0.92, 500), fs + 40);
      ctx.fillStyle = "#fff"; ctx.font = "800 " + fs + "px Impact, 'Arial Narrow Bold', sans-serif";
      ctx.fillText("TU  " + S.me + "  —  " + S.opp + "  " + name.toUpperCase(), W / 2, 10 + fs);
      ctx.font = "600 " + Math.round(Math.min(14, W * 0.033)) + "px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.72)";
      ctx.fillText(W < 600 ? (window.TAXI_TOUCH ? "Primo a " + WIN_POINTS + " · trascina per muoverti" : "Primo a " + WIN_POINTS + " · SPAZIO colpo · Z · X") : "Primo a " + WIN_POINTS + " · un solo rimbalzo, poi anche dai vetri · SPAZIO colpo · Z pallonetto · X secco", W / 2, 16 + fs + Math.round(fs * 0.4));
      if (S.msgT > 0 && S.msg) {
        ctx.font = "700 " + Math.round(Math.min(17, W * 0.04)) + "px system-ui, sans-serif"; ctx.fillStyle = "#ffe38a";
        ctx.fillText(S.msg, W / 2, 16 + fs + Math.round(fs * 0.4) + Math.round(Math.min(22, W * 0.05)));
      }
      for (const p of S.pops) {
        ctx.globalAlpha = Math.min(1, p.t * 2); ctx.fillStyle = p.color; ctx.font = "900 " + Math.round(Math.min(46, W * 0.1)) + "px Impact, sans-serif";
        ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 5; ctx.strokeText(p.text, W / 2, H * p.y - (1.15 - p.t) * 34); ctx.fillText(p.text, W / 2, H * p.y - (1.15 - p.t) * 34); ctx.globalAlpha = 1;
      }
      if (S.over) {
        const win = S.me > S.opp;
        ctx.fillStyle = "rgba(10,5,20,.78)"; ctx.fillRect(0, H * 0.3, W, H * 0.3);
        ctx.fillStyle = win ? "#7dff8a" : "#ff8a8a"; ctx.font = "900 " + Math.round(Math.min(56, W * 0.12)) + "px Impact, sans-serif";
        ctx.fillText(win ? "HAI VINTO!" : "HAI PERSO", W / 2, H * 0.43);
        ctx.fillStyle = "#fff"; ctx.font = "700 " + Math.round(Math.min(20, W * 0.045)) + "px system-ui, sans-serif";
        ctx.fillText(S.me + " — " + S.opp + (win ? " · " + name + " giura vendetta" : " · " + name + " esulta in silenzio"), W / 2, H * 0.49);
        ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "600 " + Math.round(Math.min(14, W * 0.033)) + "px system-ui, sans-serif";
        ctx.fillText("Premi SPAZIO o tocca per continuare", W / 2, H * 0.55);
      }
    }
    function predictLanding(b) {
      const sim = { ...b, bounces: { ...b.bounces }, trail: [] }, evs = [];
      for (let t = 0; t < 2.5; t += 1 / 60) { evs.length = 0; step(sim, 1 / 60, evs); if (evs.indexOf("floor") >= 0) return { x: sim.x, y: sim.y }; if (evs.indexOf("net") >= 0) return null; }
      return null;
    }

    // ---------------- input ----------------
    const MAP = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" };
    const HIT = { Space: "hit", Enter: "hit", KeyZ: "lob", KeyX: "flat", KeyE: "hit", KeyF: "hit" };
    function press(kind) {
      if (S.over) { if (S.wait <= 0) finish(); return; }
      playerHit(kind);
    }
    function onKey(e) {
      if (e.type === "keydown") {
        if (e.code === "Escape") { S.me = 0; S.opp = WIN_POINTS; S.over = true; S.wait = 0; S.ball = null; e.preventDefault(); e.stopImmediatePropagation(); return; }
        if (MAP[e.code]) keys[MAP[e.code]] = true;
        else if (HIT[e.code] && !e.repeat) press(HIT[e.code]);
      } else if (MAP[e.code]) keys[MAP[e.code]] = false;
      if (e.code !== "F5" && !(e.metaKey || e.ctrlKey)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }
    addEventListener("keydown", onKey, true); addEventListener("keyup", onKey, true);
    // trascinando sul campo si muove il giocatore (come un joystick)
    let origin = null;
    cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); origin = { x: e.clientX, y: e.clientY }; if (S.over) press("hit"); });
    cv.addEventListener("pointermove", (e) => {
      if (!origin) return;
      touchVec = { x: clamp((e.clientX - origin.x) / 50, -1, 1), y: clamp((e.clientY - origin.y) / 50, -1, 1) };
      if (Math.hypot(touchVec.x, touchVec.y) < 0.2) touchVec = { x: 0, y: 0 };
    });
    for (const ev of ["pointerup", "pointercancel"]) cv.addEventListener(ev, () => { origin = null; touchVec = { x: 0, y: 0 }; });
    ctl.querySelectorAll("button").forEach((b) => {
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); press(b.dataset.k); });
    });
    quit.addEventListener("click", () => { S.me = 0; S.opp = WIN_POINTS; S.over = true; S.wait = 0; S.ball = null; });
    cv.addEventListener("click", () => { if (S.over && S.wait <= 0) finish(); });

    function finish() {
      if (!open) return;
      close();
      const win = S.me >= WIN_POINTS && S.me > S.opp;
      try { opts.onEnd && opts.onEnd({ win, me: S.me, opp: S.opp }); } catch (e) { /* callback */ }
    }
    let last = performance.now(), raf = 0;
    function loop(now) {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      S.lastDt = dt; update(dt); draw();
    }
    function close() {
      cancelAnimationFrame(raf);
      removeEventListener("keydown", onKey, true); removeEventListener("keyup", onKey, true); removeEventListener("resize", resize);
      if (stage) stage.dispose();
      ov.remove(); open = false; GAME.modal = false;
      window.dispatchEvent(new Event("blur"));
    }
    startServe("me");
    raf = requestAnimationFrame(loop);
    window.TaxiPadel._state = S;
  }

  window.TaxiPadel = { play, preload() { return import("./padel3dgame.js?v=2").then((m) => m.preload()).catch(() => {}); }, get open() { return open; } };
})();
