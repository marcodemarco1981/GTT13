/* ============================================================
   TAXI UDINE — Audio sintetico (Web Audio API, nessun file esterno)
   Motore, sgommate, clacson, radio, tassametro, jingle e musica chiptune.
   ============================================================ */
(function () {
  "use strict";
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // Pattern musicali: 32 passi da un ottavo ciascuno (0 = pausa, altrimenti nota MIDI)
  const THEMES = {
    menu: {
      bpm: 92,
      bass: [48, 0, 0, 0, 55, 0, 0, 0, 45, 0, 0, 0, 52, 0, 0, 0, 41, 0, 0, 0, 48, 0, 0, 0, 43, 0, 0, 0, 50, 0, 0, 0],
      lead: [0, 0, 76, 0, 0, 0, 79, 0, 0, 0, 76, 0, 72, 0, 0, 0, 0, 0, 77, 0, 0, 0, 81, 0, 0, 0, 79, 0, 74, 0, 0, 0],
      drums: "soft",
    },
    morning: {
      bpm: 104,
      bass: [48, 0, 48, 0, 55, 0, 48, 0, 45, 0, 45, 0, 52, 0, 45, 0, 41, 0, 41, 0, 48, 0, 41, 0, 43, 0, 43, 0, 50, 0, 43, 0],
      lead: [76, 0, 79, 0, 84, 0, 79, 0, 76, 0, 72, 0, 76, 0, 0, 0, 77, 0, 81, 0, 84, 0, 81, 0, 79, 0, 74, 0, 71, 0, 0, 0],
      drums: "light",
    },
    punta: {
      bpm: 120,
      bass: [45, 45, 0, 45, 57, 0, 45, 0, 41, 41, 0, 41, 53, 0, 41, 0, 48, 48, 0, 48, 60, 0, 48, 0, 43, 43, 0, 43, 55, 0, 43, 0],
      lead: [69, 0, 72, 0, 76, 0, 72, 0, 69, 0, 65, 0, 69, 0, 0, 72, 72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 79, 0, 74, 0, 71, 0],
      drums: "normal",
    },
    movida: {
      bpm: 106,
      bass: [45, 0, 57, 0, 45, 0, 57, 0, 43, 0, 55, 0, 43, 0, 55, 0, 41, 0, 53, 0, 41, 0, 53, 0, 40, 0, 52, 0, 40, 0, 52, 0],
      lead: [76, 0, 0, 72, 0, 0, 69, 0, 74, 0, 0, 71, 0, 0, 67, 0, 77, 0, 0, 72, 0, 0, 69, 0, 76, 0, 0, 71, 0, 0, 68, 0],
      drums: "normal",
    },
    castello: {
      bpm: 132,
      bass: [48, 0, 55, 55, 48, 0, 55, 55, 43, 0, 55, 55, 43, 0, 55, 55, 41, 0, 53, 53, 43, 0, 55, 55, 48, 0, 55, 55, 48, 0, 43, 0],
      lead: [72, 76, 79, 0, 76, 0, 79, 0, 74, 77, 79, 0, 77, 0, 74, 0, 77, 81, 84, 0, 79, 83, 86, 0, 84, 0, 79, 0, 72, 0, 0, 0],
      drums: "light",
    },
    elettro: {
      bpm: 124,
      bass: [36, 0, 36, 48, 36, 0, 36, 48, 39, 0, 39, 51, 39, 0, 39, 51, 34, 0, 34, 46, 34, 0, 34, 46, 41, 0, 41, 53, 43, 0, 43, 55],
      lead: [72, 0, 75, 0, 0, 79, 0, 75, 72, 0, 75, 0, 0, 82, 0, 79, 70, 0, 74, 0, 0, 77, 0, 74, 77, 0, 80, 0, 79, 0, 0, 0],
      drums: "normal",
    },
    rock: {
      bpm: 140,
      bass: [40, 40, 40, 40, 40, 40, 43, 45, 40, 40, 40, 40, 40, 40, 47, 45, 45, 45, 45, 45, 45, 45, 48, 50, 43, 43, 43, 43, 47, 47, 47, 47],
      lead: [64, 0, 67, 64, 0, 69, 0, 71, 64, 0, 67, 64, 0, 74, 71, 0, 69, 0, 72, 69, 0, 74, 0, 76, 67, 0, 71, 0, 74, 0, 71, 0],
      drums: "normal",
    },
    stadio: {
      bpm: 128,
      bass: [48, 48, 55, 48, 48, 55, 48, 55, 41, 41, 48, 41, 41, 48, 41, 48, 43, 43, 50, 43, 43, 50, 43, 50, 48, 48, 55, 48, 55, 48, 55, 48],
      lead: [72, 0, 72, 76, 0, 79, 0, 76, 77, 0, 77, 81, 0, 84, 0, 81, 79, 0, 79, 83, 0, 86, 0, 83, 84, 0, 0, 79, 0, 76, 0, 72],
      drums: "normal",
    },
  };

  class GameAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.master = null;
      this.musicGain = null;
      this.musicTheme = null;
      this.musicStep = 0;
      this.nextNoteTime = 0;
      this.musicTimer = null;
      this.engine = null;
      this.screechNode = null;
      // Radio con musica vera (file in audio/): la stazione compare solo se il file esiste davvero.
      this._hasFile = false; this._tracks = []; this._files = {}; this._fileName = null; this._musicTarget = 0.5;
      this._labels = { radio1: "Radio 1", radio2: "Radio 2" };
      this._localTracks={};
      try {
        Promise.all(Object.keys(this._labels).map(async n=>{
          const path="audio/"+n+".m4a";
          try{
            if(window.caches&&await caches.has("gtt-radio")){
              const track=await (await caches.open("gtt-radio")).match(path);
              if(track){this._localTracks[n]=URL.createObjectURL(await track.blob());return n;}
            }
          }catch{}
          if(!navigator.onLine&&navigator.serviceWorker?.controller)return null;
          return fetch(path,{method:"HEAD"}).then(r=>r.ok?n:null).catch(()=>null);
        })).then((found) => {
          this._tracks = found.filter(Boolean); this._hasFile = this._tracks.length > 0;
          // Se c'è almeno un file, la prima radio è quella di partenza (a meno che il giocatore ne abbia già scelta una).
          if (this._hasFile && this.station == null) {
            this.station = 0; this._station = "file:" + this._tracks[0];
            this.stationName=this._labels[this._tracks[0]];
            if (this.baseTheme) { this.musicTheme = null; this.startMusic(this.baseTheme); }
          }
        });
      } catch (e) {}
      this.rain = null;
      this._rainPing = 0;
      this.noiseBuffer = null;
      this.ready = false;
    }

    init() {
      if (this.ctx) { this.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch (e) { return; }
      const ctx = this.ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.18;
      comp.connect(ctx.destination);
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(comp);

      // rumore bianco riutilizzabile
      const len = ctx.sampleRate * 1.2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
      this.mix = new window.GttSoundscape(this);

      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0.5;
      this.musicGain.connect(this.mix.radioFilter);

      // motore: due oscillatori + filtro passa-basso
      const eg = ctx.createGain(); eg.gain.value = 0; eg.connect(this.mix.drive);
      const ef = ctx.createBiquadFilter(); ef.type = "lowpass"; ef.frequency.value = 380; ef.Q.value = 1.2; ef.connect(eg);
      const o1 = ctx.createOscillator(); o1.type = "sawtooth"; o1.frequency.value = 48; o1.connect(ef);
      const o2 = ctx.createOscillator(); o2.type = "square"; o2.frequency.value = 24;
      const g2 = ctx.createGain(); g2.gain.value = 0.55; o2.connect(g2); g2.connect(ef);
      o1.start(); o2.start();
      this.engine = { o1, o2, filter: ef, gain: eg };

      // sgommate: rumore filtrato
      const sn = ctx.createBufferSource(); sn.buffer = buf; sn.loop = true;
      const sf = ctx.createBiquadFilter(); sf.type = "bandpass"; sf.frequency.value = 1700; sf.Q.value = 2.2;
      const sg = ctx.createGain(); sg.gain.value = 0;
      sn.connect(sf); sf.connect(sg); sg.connect(this.mix.buses.fx); sn.start();
      this.screechNode = { gain: sg, filter: sf };

      // pioggia: tre strati di rumore filtrato (scroscio, rimbombo lontano, gocce sul tetto)
      const rainLayer = (offset, type, freq, q) => {
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = ctx.createGain(); g.gain.value = 0;
        src.connect(f); f.connect(g); g.connect(this.mix.buses.street); src.start(0, offset);
        return { src, filter: f, gain: g };
      };
      this.rain = {
        hiss: rainLayer(0.08, "bandpass", 2200, 0.55),
        rumble: rainLayer(0.46, "lowpass", 420, 0.6),
        patter: rainLayer(0.82, "bandpass", 860, 1.3),
      };
      this._rainPing = 0;

      this.ready = true;
      this._primeFile();
      this.musicTimer = setInterval(() => this._schedule(), 40);
      this.resume();
    }

    resume() {
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    }

    setMuted(m) {
      this.muted = !!m;
      if(m)this.mix?.stopSpeech();
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.03);
    }

    // ---------- loop di gioco ----------
    engineUpdate(speedFrac, throttle, playing) {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      const e = this.engine;
      // Cinque marce: il motore sale di giri e ricala a ogni cambiata.
      const gears = [0, 0.16, 0.33, 0.52, 0.73, 1.3];
      let gear = 0;
      while (gear < 4 && speedFrac > gears[gear + 1]) gear++;
      const rpm = Math.max(0, (speedFrac - gears[gear]) / (gears[gear + 1] - gears[gear]));
      if(playing)this.mix.motor(speedFrac,throttle,gear,rpm);
      const f = 46 + rpm * 74 + gear * 11 + (throttle ? 7 : 0);
      e.o1.frequency.setTargetAtTime(f, t, 0.06);
      e.o2.frequency.setTargetAtTime(f * 0.5, t, 0.06);
      e.filter.frequency.setTargetAtTime(320 + speedFrac * 900 + (throttle ? 180 : 0), t, 0.08);
      const target = playing ? 0.02 + speedFrac * 0.04 + (throttle ? 0.012 : 0) : 0;
      e.gain.gain.setTargetAtTime(target, t, 0.06);
    }

    // Campanello dei passaggi a livello: due rintocchi.
    bell() {
      if (!this.ready || this.muted) return;
      const t = this.ctx.currentTime;
      for (const dt of [0, 0.22]) {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = "sine"; o.frequency.value = 1180;
        g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(0.09, t + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.35);
        o.connect(g); g.connect(this.mix.buses.street); o.start(t + dt); o.stop(t + dt + 0.4);
      }
    }

    screech(amount) {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this.screechNode.gain.gain.setTargetAtTime(Math.max(0, Math.min(1, amount)) * 0.11, t, 0.04);
      this.screechNode.filter.frequency.setTargetAtTime(1500 + amount * 500, t, 0.05);
    }

    // Pioggia sintetizzata: intensità 0..1, dentro i locali si sente attenuata.
    rainUpdate(dt, amount, inside = false, active = true) {
      if (!this.ready || !this.rain) return;
      const t = this.ctx.currentTime, R = this.rain;
      const r = Math.max(0, Math.min(1, amount || 0));
      const level = active ? 1 : 0;
      if (!active || inside || r <= 0.55) this.stopThunder();
      const open = inside ? 0.24 : 1;
      R.hiss.gain.gain.setTargetAtTime(r * open * level * 0.07, t, 0.25);
      R.hiss.filter.frequency.setTargetAtTime(1700 + r * 1100, t, 0.4);
      R.rumble.gain.gain.setTargetAtTime(r * (inside ? 0.6 : 0.34) * level * 0.075, t, 0.3);
      R.patter.gain.gain.setTargetAtTime(r * (inside ? 1.25 : 1) * level * 0.05, t, 0.2);
      // gocce irregolari su tetto e cofano
      if (this._rainPing > 0) this._rainPing -= Math.max(0, dt || 0);
      if (r > 0.08 && active && !inside && this._rainPing <= 0) {
        const vol = (0.014 + Math.random() * 0.02) * r;
        this._noise(0.03 + Math.random() * 0.035, vol, "bandpass", 1300 + Math.random() * 2800, 5 + Math.random() * 4);
        this._rainPing = 0.14 + Math.random() * 0.34;
      }
    }

    // Passaggio del tergicristallo sul vetro bagnato.
    wiper() {
      if (!this.ready) return;
      if(this.mix.effect("wiper",.22))return;
      const ctx = this.ctx, t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.6;
      f.frequency.setValueAtTime(480, t); f.frequency.exponentialRampToValueAtTime(860, t + 0.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.026, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      s.connect(f); f.connect(g); g.connect(this.mix.buses.fx);
      s.start(t, Math.random() * 0.6); s.stop(t + 0.27);
      this._tone("triangle", 170, 130, 0.05, 0.016);
    }

    // Tuono: rombo di rumore passa-basso con coda lunga, ritardato rispetto al lampo.
    thunder(strength = 1, delay = 0) {
      if (!this.ready) return;
      this.stopThunder();
      if(this.mix.effect("thunder",.34*strength,null,"world",delay))return;
      const ctx = this.ctx, t = ctx.currentTime + delay, v = Math.max(0.2, Math.min(1.5, strength));
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuffer; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = "lowpass";
      f.frequency.setValueAtTime(320, t); f.frequency.exponentialRampToValueAtTime(55, t + 1.9);
      f.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.26 * v, t + 0.07);
      g.gain.exponentialRampToValueAtTime(0.1 * v, t + 0.5);
      g.gain.exponentialRampToValueAtTime(0.17 * v, t + 0.85);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
      s.connect(f); f.connect(g); g.connect(this.mix.buses.street);
      s.start(t, Math.random() * 0.4); s.stop(t + 2.6);
      this._thunderSources = [
        s,
        this._tone("sine", 58, 32, 1.5, 0.16 * v, delay),
        this._tone("sine", 46, 28, 1.1, 0.1 * v, delay + 0.35),
      ];
    }

    stopThunder() {
      for (const source of this._thunderSources || []) {
        try { source.stop(); } catch (e) { /* sorgente già terminata */ }
      }
      this._thunderSources = [];
    }

    // ---------- effetti ----------
    _tone(type, f0, f1, dur, vol, delay = 0) {
      if (!this.ready) return;
      const ctx = this.ctx, t = ctx.currentTime + delay;
      const o = ctx.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.mix.buses.fx);
      o.start(t); o.stop(t + dur + 0.03);
      return o;
    }

    _noise(dur, vol, type, freq, q = 1, delay = 0) {
      if (!this.ready) return;
      const ctx = this.ctx, t = ctx.currentTime + delay;
      const s = ctx.createBufferSource(); s.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.mix.buses.fx);
      s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.03);
    }

    siren() { this._tone("square", 660, 660, 0.4, 0.05); this._tone("square", 880, 880, 0.4, 0.05, 0.42); }
    horn() {
      if(window.TaxiGame?.run?.free?.ride==="bike"&&this.mix?.effect("bike-bell",.28))return;
      if(this.mix?.effect("horn",.3))return;
      this._tone("square", 415, 415, 0.2, 0.13);
      this._tone("square", 523, 523, 0.2, 0.1);
      this._tone("sawtooth", 208, 208, 0.18, 0.05);
    }
    radio() {
      this._noise(0.28, 0.11, "bandpass", 1300, 1.4);
      this._noise(0.1, 0.08, "highpass", 2400, 0.8, 0.27);
      this._tone("square", 990, 990, 0.07, 0.08, 0.36);
      this._tone("square", 1320, 1320, 0.07, 0.08, 0.45);
    }
    click() { this._tone("square", 660, 520, 0.045, 0.06); }
    pickupBlip() {
      this._tone("triangle", 784, 784, 0.09, 0.12);
      this._tone("triangle", 1047, 1047, 0.12, 0.12, 0.09);
    }
    cash() {
      const seq = [1318, 1568, 2093, 2637];
      seq.forEach((f, i) => this._tone("square", f, f, 0.11, 0.075, i * 0.075));
      this._tone("triangle", 523, 523, 0.3, 0.1, 0.22);
    }
    tick() { this._tone("square", 1100, 1100, 0.025, 0.035); }
    thud(intensity = 1) {
      this._noise(0.16, 0.22 * Math.min(1.5, intensity), "lowpass", 420, 0.8);
      this._tone("sine", 95, 45, 0.16, 0.24 * Math.min(1.5, intensity));
    }
    fineBuzz() {
      this._tone("sawtooth", 196, 110, 0.32, 0.13);
      this._tone("square", 130, 98, 0.32, 0.06, 0.02);
    }
    wrongBuzz() { this._tone("square", 180, 140, 0.16, 0.09); this._tone("square", 150, 110, 0.16, 0.09, 0.14); }
    lostBuzz() { this._tone("sawtooth", 330, 130, 0.35, 0.09); }
    gateGreen() { this._tone("triangle", 880, 880, 0.08, 0.07); this._tone("triangle", 1320, 1320, 0.1, 0.07, 0.08); }
    winJingle() {
      const seq = [523, 659, 784, 1047, 1319];
      seq.forEach((f, i) => this._tone("square", f, f, 0.16, 0.08, i * 0.1));
      this._tone("triangle", 262, 262, 0.6, 0.12, 0.1);
    }
    failJingle() {
      const seq = [392, 370, 311, 262];
      seq.forEach((f, i) => this._tone("square", f, f, 0.22, 0.075, i * 0.16));
    }

    // ---------- musica ----------
    // Autoradio: solo i file disponibili, poi silenzio.
    nextStation() {
      const list = [...this._tracks.map(n=>["file:"+n,this._labels[n]]),["","Radio spenta"]];
      this.station = (list.findIndex(([id])=>id===this._station)+1)%list.length;
      this._station = list[this.station][0];
      this.stationName=list[this.station][1];
      const base = this.baseTheme; this.musicTheme = null;
      this.startMusic(base);
      this._syncFile(); // Start inside the tap/key gesture, including Safari on iOS.
      return list[this.station][1];
    }
    // Fuori dall'auto la radio si sente da lontano.
    musicLevel(inside) {
      this._musicTarget = inside ? 0.5 : 0.14;
      if (this.ready) this.musicGain.gain.setTargetAtTime(this._musicTarget, this.ctx.currentTime, 0.2);
    }
    // Voci dei passanti e dei clienti, con la sintesi vocale del sistema.
    // `force`: le battute della storia interrompono quelle di sottofondo, che altrimenti la coprirebbero.
    say(text, force = false) {
      this.mix?.talk(text,force,"passenger");
    }
    crash() {
      if(this.mix?.effect("wreck",.38)){
        this.mix.effect("glass",.16,null,"fx",.09);
        return;
      }
      this._noise(0.22, 0.16, "bandpass", 2600, 1.2);
      this._noise(0.34, 0.1, "highpass", 3800, 0.7, 0.05);
      this._tone("square", 140, 60, 0.18, 0.1);
    }
    startMusic(themeName) {
      if (!themeName) return;
      this.baseTheme = themeName;
      if (themeName === "menu") { this.musicTheme = null; return; } // il menu resta muto
      themeName=this._station||"";
      if (themeName === "") { this.musicTheme = null; return; }
      if (typeof themeName === "string" && themeName.startsWith("file:")) { this.musicTheme = null; return; }
      if (!THEMES[themeName]) themeName = "morning";
      if (this.musicTheme === themeName) return;
      this.musicTheme = themeName;
      this.musicStep = 0;
      this.nextNoteTime = (this.ctx ? this.ctx.currentTime : 0) + 0.08;
    }
    stopMusic() { this.musicTheme = null; }
    // Musica da file: un elemento <audio> collegato al mixer. Si prepara al primo tocco (così su iPhone parte subito).
    _ensureFileEl(name) {
      if (this._files[name] || !this.ctx) return this._files[name];
      const el = new Audio(this._localTracks[name]||"audio/" + name + ".m4a");
      el.loop = true; el.preload = "auto"; el.playsInline = true;
      try { this.ctx.createMediaElementSource(el).connect(this.musicGain); } catch (e) {}
      const start=performance.now(),fraction=.03+Math.random()*.93;
      el.tune=()=>{
        if(Number.isFinite(el.duration)&&el.duration>0)
          el.currentTime=(fraction*el.duration+(performance.now()-start)/1000)%el.duration;
      };
      el.addEventListener("loadedmetadata",el.tune,{once:true});
      el.addEventListener("error", () => {
        this._tracks=this._tracks.filter(n=>n!==name);this._hasFile=!!this._tracks.length;
        if(this._station==="file:"+name){this._station="";this.stationName="Radio spenta";this._fileName=null;}
      });
      this._files[name] = el;
      return el;
    }
    // Chiamato dentro un gesto dell'utente: sblocca gli elementi (muti) e inizia a scaricare, senza farli sentire.
    _primeFile() {
      for (const name of this._tracks) {
        if (this._files[name]) continue;
        const el = this._ensureFileEl(name); if (!el) continue;
        el.muted = true;
        const pr = el.play();
        if (pr && pr.then) pr.then(() => { if (this._fileName !== name) el.pause(); el.muted = false; }).catch(() => { el.muted = false; });
      }
    }
    _syncFile() {
      const want = this.ready && !this.muted && typeof this._station === "string" && this._station.startsWith("file:") && this.baseTheme !== "menu" ? this._station.slice(5) : null;
      if (want === this._fileName) return;
      const old = this._files[this._fileName]; if (old) old.pause();
      this._fileName = want;
      if (!want) return;
      const el = this._ensureFileEl(want); if (!el) { this._fileName = null; return; }
      el.tune();
      el.muted = false;
      const pr = el.play(); if (pr && pr.catch) pr.catch(() => { if (this._fileName === want) this._fileName = null; });
    }
    _schedule() {
      this._syncFile();
      if (!this.ready || !this.musicTheme) return;
      const th = THEMES[this.musicTheme];
      const ctx = this.ctx;
      const stepDur = 60 / th.bpm * 0.5; // un ottavo
      if (this.nextNoteTime < ctx.currentTime - 0.5) this.nextNoteTime = ctx.currentTime + 0.06;
      let guard = 0;
      while (this.nextNoteTime < ctx.currentTime + 0.14 && guard++ < 8) {
        this._playStep(th, this.musicStep, this.nextNoteTime, stepDur);
        this.musicStep = (this.musicStep + 1) % th.bass.length;
        this.nextNoteTime += stepDur;
      }
    }
    _playStep(th, step, t, stepDur) {
      const ctx = this.ctx, out = this.musicGain;
      const bass = th.bass[step], lead = th.lead[step];
      if (bass) {
        const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = midi(bass);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 1.6);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + stepDur * 1.7);
      }
      if (lead) {
        const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = midi(lead);
        const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 2200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.04, t + 0.012);
        g.gain.setValueAtTime(0.04, t + stepDur * 0.7);
        g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 1.5);
        o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + stepDur * 1.6);
      }
      const drums = th.drums;
      if (drums && drums !== "soft" && step % 2 === 0) {
        // hi-hat leggero
        const s = ctx.createBufferSource(); s.buffer = this.noiseBuffer;
        const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 6500;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.035, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
        s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + 0.05);
      }
      if (drums === "normal" && (step % 8 === 0 || step % 8 === 4)) {
        // cassa soft
        const o = ctx.createOscillator(); o.type = "sine";
        o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.11);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.15);
      }
      if (drums === "normal" && (step % 8 === 2 || step % 8 === 6)) {
        // rullante morbido
        const s = ctx.createBufferSource(); s.buffer = this.noiseBuffer;
        const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 1.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + 0.1);
      }
    }
  }

  window.GameAudio = GameAudio;
})();
