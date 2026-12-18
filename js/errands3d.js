// ============================================================
// PERSONE E INCARICHI (vista 3D, a piedi)
// Personaggi fissi che ricordano come li hai trattati, e passeggeri
// che dimenticano qualcosa sul taxi. Il tempo del turno scorre
// soltanto mentre un incarico è in corso.
// ============================================================
export function initErrands({ THREE, scene, M, G, T, createPersonFigure, animate, personK = 1 }) {
  const PEOPLE = [
    { name: "Rosa", model: 10, at: "Piazza Matteotti", kind: "escort", jacket: "#8a5a8f", hair: "#d8d4cf",
      ask: "Ho le borse del mercato e le gambe non sono più quelle. Mi accompagni fino al portone?" },
    { name: "Bepi", model: 7, at: "Piazza XX Settembre", kind: "parcel", jacket: "#4a6a48", hair: "#8d857a",
      ask: "Devo far avere questo pacco a mio cugino e non posso lasciare il banco. Ci pensi tu?" },
    { name: "Nadia", model: 9, at: "Piazzale Oberdan", kind: "parcel", jacket: "#b0503f", hair: "#2a1d15",
      ask: "Ho dei documenti da consegnare in studio, e il telefono squilla. Me li porti?" },
    { name: "Aldo", model: 0, at: "Piazza San Cristoforo", kind: "escort", jacket: "#3f5f86", hair: "#c9c4bc",
      ask: "Con questo selciato ho paura di cadere. Fai due passi con me fino a casa?" },
    { name: "Ines", model: 8, at: "Piazza del Duomo", kind: "parcel", jacket: "#c08a3a", hair: "#5a3a22",
      ask: "I fiori per il battesimo vanno consegnati subito. Sei l'unica persona libera che vedo." },
  ];
  const REWARD = { parcel: 6, escort: 8, lost: 5 }, REP = { parcel: 4, escort: 6, lost: 5 };

  // Punto libero da edifici vicino a (x, y), a distanza compresa tra min e max.
  function freeSpot(x, y, min, max) {
    // Prima si cerca fuori dalle carreggiate; se non c'è posto, basta evitare gli edifici.
    for (let i = 0; i < 200; i++) {
      const a = Math.random() * Math.PI * 2, r = min + Math.random() * (max - min) * (i < 100 ? 1 : 1.6);
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (M.collideBuildings(px, py, 5)) continue;
      const road = i < 150 && M.nearestRoad(px, py);
      if (road && Math.hypot(road.x - px, road.y - py) < 22) continue;
      return { x: px, y: py };
    }
    return { x, y };
  }
  function beacon(color) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(6, 8, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.65;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, 30, 12, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 15;
    g.add(ring, beam); g.visible = false; scene.add(g); return g;
  }
  function place(person, spot) {
    person.x = spot.x; person.y = spot.y;
    person.fig.position.set(spot.x, 0.06, spot.y); person.marker.position.set(spot.x, 0, spot.y);
  }
  function makePerson(def) {
    const person = { ...def, fig: createPersonFigure({ model: def.model, jacket: def.jacket, hair: def.hair }), marker: beacon("#d58cff") };
    person.fig.visible = false; person.fig.scale.setScalar(personK); scene.add(person.fig);
    return person;
  }
  const people = PEOPLE.map(def => {
    const person = makePerson(def), loc = M.locs.find(l => l.name === def.at) || M.locs[0];
    place(person, freeSpot(loc.x, loc.y, 26, 60));
    return person;
  });
  const lost = makePerson({ name: "il passeggero", model: 2, kind: "lost", jacket: "#5a6a7a", hair: "#3a2a1c",
    ask: "Ho lasciato le chiavi sul sedile! Meno male che sei ancora qui." });
  const goal = beacon("#6fe08a");

  let job = null, dialogFor = null, run = null, served = new Set(), lostActive = false;

  const app = document.getElementById("app");
  const dialog = document.createElement("div"); dialog.className = "npc-dialog panel hidden"; app.append(dialog);
  const chip = document.createElement("div"); chip.className = "errand-chip hidden"; app.append(chip);

  const contact = name => T.save.contacts[name] || (T.save.contacts[name] = { done: 0, refused: 0 });
  const close = () => { dialogFor = null; dialog.classList.add("hidden"); };

  function choice(label, fn) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-small"; b.textContent = label; b.onclick = fn;
    dialog.append(b);
  }
  function talk(person) {
    dialogFor = person;
    const memory = person.kind === "lost" ? null : contact(person.name);
    let hello = "";
    if (memory) hello = memory.refused > memory.done ? "Ah, sei tu. L'altra volta avevi fretta…"
      : memory.done > 2 ? "Eccoti! Di te mi fido a occhi chiusi." : memory.done ? "Che bello rivederti!" : "Mandi! Scusa se ti fermo.";
    dialog.replaceChildren();
    const title = document.createElement("b"); title.textContent = person.name;
    const text = document.createElement("p"); text.textContent = (hello ? hello + " " : "") + (job ? "Vedo che hai già un impegno: torna dopo." : person.ask);
    const pay = document.createElement("small");
    pay.textContent = run && !run.practice ? "Compenso € " + REWARD[person.kind] + " · reputazione +" + REP[person.kind] + " · il tempo del turno scorre" : "Modalità libera: nessun compenso.";
    dialog.append(title, text, pay);
    if (job) choice("Va bene", close);
    else {
      choice("1 · Ci penso io", accept);
      choice("2 · Non posso", () => {
        if (memory) { memory.refused++; served.add(person.name); }
        T.changeRep(-1); T.writeSave(); close();
      });
    }
    dialog.classList.remove("hidden");
    return true;
  }
  function accept() {
    const person = dialogFor;
    if (!person || job) return close();
    close();
    const target = freeSpot(person.x, person.y, person.kind === "escort" ? 130 : 170, person.kind === "escort" ? 220 : 320);
    if (person.kind === "lost") { finish(person); return; }
    const road = M.nearestRoad(target.x, target.y);
    job = { person, x: target.x, y: target.y, label: (person.kind === "escort" ? "Accompagna " + person.name : "Consegna il pacco di " + person.name) + " · " + (road && road.name ? road.name : "qui vicino") };
    goal.position.set(job.x, 0, job.y); goal.visible = true;
    person.marker.visible = false;
    if (run) run.errand = true;
  }
  function finish(person) {
    const kind = person.kind;
    if (kind === "lost") { lostActive = false; }
    else { const memory = contact(person.name); memory.done++; served.add(person.name); }
    const paid = T.earn(REWARD[kind]);
    T.changeRep(REP[kind]); T.writeSave();
    T.toast("Grazie da " + person.name + (paid ? "! +€ " + REWARD[kind] + " e reputazione in crescita." : "!"), "good");
    abort();
  }
  function abort() {
    if (job) {
      const p = job.person, loc = M.locs.find(l => l.name === p.at);
      if (p.kind === "escort" && loc) place(p, freeSpot(loc.x, loc.y, 26, 60));
    }
    job = null; goal.visible = false; close();
    if (run) run.errand = false;
  }
  function available(person) {
    if (person === lost) return lostActive;
    return !served.has(person.name) && (!job || job.person !== person);
  }
  function target(foot) {
    for (const person of [lost, ...people]) {
      if (available(person) && Math.hypot(foot.x - person.x, foot.y - person.y) < 16) return person;
    }
    return null;
  }

  T.hooks.onDelivered = (call) => {
    if (!G.run || G.run.practice) return;
    lostActive = Math.random() < 0.25;
    if (!lostActive) return;
    place(lost, freeSpot(call.dest.x, call.dest.y, 45, 90));
    T.toast("Il passeggero ha dimenticato qualcosa: ferma il taxi, scendi (E) e raggiungilo.", "info");
  };

  addEventListener("keydown", (e) => {
    if (!dialogFor || e.repeat || G.state !== "playing") return;
    const buttons = dialog.querySelectorAll("button");
    const i = e.code === "Digit1" ? 0 : e.code === "Digit2" ? 1 : -1;
    if (i >= 0 && buttons[i]) { e.preventDefault(); buttons[i].click(); }
  });

  function update(dt, t, foot) {
    if (G.run !== run) {
      abort(); run = G.run; served = new Set(); lostActive = false;
      for (const p of people) {
        const loc = M.locs.find(l => l.name === p.at);
        if (loc && Math.hypot(p.x - loc.x, p.y - loc.y) > 70) place(p, freeSpot(loc.x, loc.y, 26, 60));
      }
    }
    const inMenu = G.state === "menu" || !G.run, list = [];
    for (const p of [lost, ...people]) {
      const following = job && job.person === p && p.kind === "escort";
      const shown = !inMenu && !foot.inside && (available(p) || following);
      p.fig.visible = shown;
      p.marker.visible = shown && !following;
      if (shown && !following) list.push(p);
    }
    G.npcs = list;
    chip.classList.toggle("hidden", !job || G.state !== "playing");
    if (G.state !== "playing" || !G.onFoot) { if (dialogFor) close(); return; }
    if (dialogFor && Math.hypot(foot.x - dialogFor.x, foot.y - dialogFor.y) > 26) close();
    if (!job) return;
    const p = job.person, dist = Math.hypot(job.x - foot.x, job.y - foot.y);
    let waiting = false;
    if (p.kind === "escort") {
      // L'accompagnato segue al suo passo e si ferma se lo lasci indietro.
      const dx = foot.x - p.x, dy = foot.y - p.y, gap = Math.hypot(dx, dy);
      waiting = gap > 90;
      const moving = gap > 14 && !waiting;
      if (moving) {
        let nx = p.x + dx / gap * 32 * dt, ny = p.y + dy / gap * 32 * dt;
        const hit = M.collideBuildings(nx, ny, 3);
        if (hit) { nx += hit.nx * hit.push; ny += hit.ny * hit.push; }
        place(p, { x: nx, y: ny });
        p.fig.rotation.y = -Math.atan2(dy, dx);
      }
      animate(p.fig, false, t);
      if (dist < 16 && gap < 45) { finish(p); return; }
    } else if (dist < 10) { finish(p); return; }
    // Freccia rispetto alla direzione in cui cammini.
    const rel = Math.atan2(job.y - foot.y, job.x - foot.x) - foot.angle;
    const arrow = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8];
    chip.textContent = arrow + " " + job.label + " · " + Math.round(dist / M.D.world.pxPerMeter) + " m" + (waiting ? " · aspetta, ti sta perdendo!" : "");
  }

  return { update, target, talk, close, abort, dialogOpen: () => !!dialogFor, people, get job() { return job; } };
}
