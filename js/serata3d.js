// ============================================================
// SERATA CON GLI AMICI: si beve insieme al bar, poi (brilli) si va
// al Despar, in pizzeria al Quadrifoglio oppure si riporta a casa
// qualcuno. Le tre serate si alternano.
// ============================================================
export function initSerata({ THREE, scene, M, G, T, foot }) {
  const ORDER = ["spesa", "pizza", "casa"];
  const KEY = "taxiUdineSerata_v1";
  // Coordinate di gioco, da OpenStreetMap.
  const world = (lat, lon) => {
    const mlon = 111320 * Math.cos(46.068 * Math.PI / 180);
    return { x: Math.round((lon - 13.196) * mlon * 3), y: Math.round((46.084 - lat) * 110540 * 3) };
  };
  const SHOPS = {
    spesa: { name: "Despar", at: world(46.06608, 13.24391), street: "Largo del Teatro" },
    pizza: { name: "Pizzeria Al Quadrifoglio", at: world(46.06518, 13.24272), street: "Via Treppo" },
  };
  const GOODS = ["pane", "latte", "uova", "caffè", "salame", "frico", "birre", "acqua", "gubana", "carta igienica", "pasta", "montasio"];
  const PIZZAS = [["Margherita", 7], ["Diavola", 8], ["Frico e salsiccia", 10]];

  let turn = 0;
  try { turn = Math.max(0, Number(localStorage.getItem(KEY)) || 0); } catch (e) { /* salvataggio non disponibile */ }
  let job = null, run = null, routeT = 0, cardT = 0;

  const app = document.getElementById("app");
  const make = (cls) => { const d = document.createElement("div"); d.className = cls; app.append(d); return d; };
  const card = make("story-card panel hidden"), chip = make("story-chip hidden"), shop = make("npc-dialog panel serata-shop hidden");
  const ring = new THREE.Group();
  const circle = new THREE.Mesh(new THREE.RingGeometry(8, 11, 32), new THREE.MeshBasicMaterial({ color: "#ffd447", transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  circle.rotation.x = -Math.PI / 2; circle.position.y = 0.7;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2, 3, 46, 12, 1, true), new THREE.MeshBasicMaterial({ color: "#ffd447", transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = 23;
  ring.add(circle, beam); ring.visible = false; scene.add(ring);

  function show(title, text, voice) {
    card.replaceChildren();
    const b = document.createElement("b"); b.textContent = title;
    const p = document.createElement("p"); p.textContent = text;
    card.append(b, p); card.classList.remove("hidden");
    cardT = 7;
    if (voice !== false) T.say(text.replace(/^[^:]{0,24}: /, ""), true);
  }
  // Punto di sosta sulla strada davanti a un luogo, e porta sul marciapiede.
  function access(at) {
    const road = M.nearestRoad(at.x, at.y);
    const park = { x: road.x, y: road.y }, w = road.w;
    const dx = at.x - park.x, dy = at.y - park.y, d = Math.hypot(dx, dy) || 1;
    const door = { x: park.x + dx / d * (w / 2 + 5), y: park.y + dy / d * (w / 2 + 5) };
    for (let i = 0; i < 4; i++) {
      const hit = M.collideBuildings(door.x, door.y, 3.5);
      if (!hit) break;
      door.x += hit.nx * hit.push; door.y += hit.ny * hit.push;
    }
    return { park, door };
  }
  function target(id, point) {
    let best = M.locs[0], bd = Infinity;
    for (const l of M.locs) { const d = Math.hypot(l.x - point.x, l.y - point.y); if (d < bd) { bd = d; best = l; } }
    // Il percorso arriva al nodo più vicino; la freccia e il cerchio indicano il punto esatto.
    return { id: "serata-" + id + "-" + Math.round(point.x), name: id, x: point.x, y: point.y, node: best.node };
  }
  function setTarget(point) {
    G.sideTarget = point ? target(job.type, point) : null;
    ring.visible = !!point;
    if (point) ring.position.set(point.x, 0, point.y);
    routeT = 0;
  }

  T.hooks.onDrink = (bar) => {
    if (job || !G.run) return;
    const type = ORDER[turn % ORDER.length];
    const friend = [...bar.friends, "il barista"][Math.floor(Math.random() * (bar.friends.length + 1))];
    job = { type, friend, stage: "bar" };
    if (type === "spesa") {
      job.list = [...GOODS].sort(() => Math.random() - 0.5).slice(0, 3);
      show(friend + " alza il bicchiere", friend + ": salute! Già che vai, passa al Despar: " + job.list.join(", ") + ". Ricordatelo!");
    } else if (type === "pizza") show(friend + " ha fame", friend + ": un altro giro e poi pizza al Quadrifoglio, mi porti tu!");
    else {
      const far = M.locs.filter((l) => { const d = Math.hypot(l.x - bar.x, l.y - bar.y); return d > 700 && d < 2600; });
      const home = far[Math.floor(Math.random() * far.length)] || M.locs[0];
      job.home = { x: home.x, y: home.y, name: home.name };
      show(friend + " non si regge in piedi", friend + ": ho bevuto troppo… mi accompagni a casa, vicino a " + home.name + "?");
    }
  };

  function drive() {
    job.stage = "drive";
    // Le corse in attesa vengono lasciate ai colleghi finché dura la serata.
    if (G.call && (G.call.phase === "calling" || G.call.phase === "pickup")) { G.call = null; G.rivals.length = 0; G.route = null; }
    if (job.type === "casa") { job.park = access(job.home).park; job.label = "Porta a casa " + job.friend; }
    else {
      const s = SHOPS[job.type];
      Object.assign(job, access(s.at));
      job.label = job.type === "spesa" ? "Spesa al Despar · " + s.street : "Pizza al Quadrifoglio · " + s.street;
    }
    setTarget(job.park);
  }

  function finish(title, text, pay, rep) {
    const paid = pay ? T.earn(pay) : false;
    T.changeRep(rep);
    show(title, text + (paid ? " (+€ " + pay + ")" : ""));
    turn++;
    try { localStorage.setItem(KEY, String(turn)); } catch (e) { /* salvataggio non disponibile */ }
    abort();
  }
  function abort() {
    const had = job && job.stage !== "bar";
    job = null; G.sideTarget = null; ring.visible = false;
    shop.classList.add("hidden"); chip.classList.add("hidden");
    if (had && G.run) { G.route = null; if (!G.run.practice) G.run.nextCallAt = G.run.elapsed + 4; }
  }

  function option(label, fn) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-small"; b.textContent = (shop.querySelectorAll("button").length + 1) + " · " + label;
    b.onclick = () => fn(b);
    shop.append(b);
  }
  function openShop() {
    job.stage = "shop";
    card.classList.add("hidden"); cardT = 0;
    shop.replaceChildren();
    const title = document.createElement("b"), text = document.createElement("p");
    shop.append(title, text);
    if (job.type === "pizza") {
      title.textContent = "Pizzeria Quadrifoglio";
      text.textContent = job.friend + " si siede con te. Che pizza prendete?";
      for (const [name, price] of PIZZAS) option(name + " € " + price, () => {
        const mine = T.spendCredits(price);
        G.tipsy = 0; foot.booze *= 0.35;
        finish("Buon appetito!", name + ": la pizza assorbe quasi tutto." + (mine ? "" : " Offre " + job.friend + "."), 6, 4);
      });
    } else {
      title.textContent = "Despar · che cosa dovevi prendere?";
      text.textContent = "Scegli tre cose. Da brillo, non è facile ricordare…";
      const others = GOODS.filter((g) => !job.list.includes(g)).sort(() => Math.random() - 0.5).slice(0, 3);
      const picked = [];
      for (const item of [...job.list, ...others].sort(() => Math.random() - 0.5)) option(item, (b) => {
        if (picked.includes(item)) return;
        picked.push(item); b.disabled = true;
        if (picked.length < 3) return;
        const right = picked.filter((i) => job.list.includes(i)).length;
        finish(right === 3 ? "Spesa perfetta!" : "Spesa… creativa",
          right === 3 ? "Hai preso tutto quello che serviva." : "Giusti " + right + " su 3: hai comprato anche " + picked.filter((i) => !job.list.includes(i)).join(", ") + ".",
          right * 4, right - 1);
      });
    }
    shop.classList.remove("hidden");
  }

  addEventListener("keydown", (e) => {
    if (shop.classList.contains("hidden") || e.repeat || G.state !== "playing" || !/^Digit[1-6]$/.test(e.code)) return;
    const b = shop.querySelectorAll("button")[Number(e.code.slice(5)) - 1];
    if (b) { e.preventDefault(); b.click(); }
  });

  function update(dt) {
    if (G.run !== run) { abort(); card.classList.add("hidden"); run = G.run; }
    if (cardT > 0 && (cardT -= dt) <= 0) card.classList.add("hidden");
    if (G.state !== "playing" || !job) { chip.classList.add("hidden"); if (G.state !== "playing") shop.classList.add("hidden"); return; }
    if (job.stage === "bar") {
      if (!G.onFoot) drive();
      else {
        chip.textContent = foot.inside ? "La compagnia ti aspetta: quando hai finito torna al taxi" : "Torna al taxi per partire";
        chip.classList.remove("hidden");
        return;
      }
    }
    if (!G.run.practice) G.run.nextCallAt = Math.max(G.run.nextCallAt, G.run.elapsed + 4);
    // La linea di percorso si aggiorna mentre guidi.
    if ((routeT -= dt) <= 0) { routeT = 1; T._debug.recomputeRoute(); }
    const me = G.onFoot ? foot : G.player;
    let text = job.label;
    if (job.stage === "drive") {
      const d = Math.hypot(job.park.x - G.player.x, job.park.y - G.player.y);
      text += " · " + Math.round(Math.hypot(job.park.x - me.x, job.park.y - me.y) / 3) + " m";
      if (!G.onFoot && d < 55 && G.player.speed < 25) {
        if (job.type === "casa") return finish("Arrivati!", job.friend + ": grazie, sei un vero amico. La prossima offro io.", 12, 6);
        job.stage = "walk";
        setTarget(job.door);
        show(job.type === "spesa" ? "Sei al Despar" : "Sei al Quadrifoglio", "Scendi dal taxi (E) e raggiungi il cerchio giallo.", false);
      }
    } else if (job.stage === "walk") {
      text = G.onFoot ? "Entra: raggiungi il cerchio giallo" : "Scendi dal taxi (E)";
      if (G.onFoot && Math.hypot(foot.x - job.door.x, foot.y - job.door.y) < 14) { setTarget(null); openShop(); }
    }
    chip.textContent = text;
    chip.classList.toggle("hidden", job.stage === "shop");
  }
  return { update, get job() { return job; }, shops: SHOPS };
}
