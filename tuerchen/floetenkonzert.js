/* =====================================================================
   Türchen-Baustein „floetenkonzert“ – ein Weihnachtskonzert nur für sie.
   Kleine Bühne mit rotem Vorhang. Meine Familie (vier freigestellte Fotos
   aus bilder/tag23/) spielt Blockflöte: sie wiegen sich im Takt, wippen bei
   jedem Ton, aus den Flöten steigen Noten auf, reihum gibt's ein Solo im
   Scheinwerferlicht. Am Ende verbeugen sich alle, Applaus, Zugabe.
   Antippen während des Konzerts = eine Rose auf die Bühne werfen 🌹
   cfg: {
     music: "bilder/tag23/konzert.mp3",    // die Aufnahme; ohne (oder wenn sie fehlt) spielt eine kleine „Stille Nacht“-Fassung
     env:   "bilder/tag23/konzert-env.js", // Lautstärkekurve zur Aufnahme (setzt window.FK_ENV) – optional, macht die Bewegung tongenau
     start: 17,                            // ab hier (s) setzen die Flöten ein – vorher stehen alle still, Scheinwerfer aus
     bpm:   90,                            // nur ohne env: Tempo fürs Wippen
     title: "Stille Nacht",                // steht im Programm
     by:    "meine Familie",
     players: [{ name }]                   // optional, links → rechts
   }
   Gespeichert: heard (wie oft bis zum Schluss gehört), roses (geworfene Rosen)
   ===================================================================== */
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  /* Die vier auf der Bühne, links → rechts.
     win  = Flötenfenster (da steigen die Noten auf), als Anteil am Bild
     head = Kopfhöhe als Anteil der Bildhöhe – damit alle Köpfe gleich groß wirken
     x    = Platz auf der Bühne (0 … 1), sway/bob/rate = wie sie sich bewegt */
  const DIR = 'bilder/tag23/';
  const PLAYERS = [
    { src: DIR + 'floete4.webp', ar: 578 / 720, head: .494, win: [.513, .509], x: .14,  depth: .94, lift: .022, phase: 0,   sway: 1.2, bob: .8,  rate: 1 },
    { src: DIR + 'floete1.webp', ar: 609 / 720, head: .436, win: [.51, .469],  x: .38,  depth: 1,   lift: 0,    phase: 1.7, sway: .8,  bob: 1.3, rate: 1.04 },
    { src: DIR + 'floete2.webp', ar: 624 / 720, head: .459, win: [.365, .51],  x: .615, depth: 1,   lift: 0,    phase: 3.1, sway: 1,   bob: 1,   rate: .97 },
    { src: DIR + 'floete3.webp', ar: 665 / 720, head: .547, win: [.478, .511], x: .83,  depth: .94, lift: .022, phase: 4.4, sway: 1.35, bob: .7, rate: 1.02 }
  ];
  const SOLO_ORDER = [1, 3, 2, 0];

  /* ---- Platzhalter-Musik: „Stille Nacht“ (Gruber/Mohr 1818, aus dem Salzburger Land) für drei Blockflöten.
     Achtel = 1, ein Takt (6/8) = 6. Die Sopranflöte klingt eine Oktave höher als notiert. ---- */
  const SCORE = {
    sop: 'G4 1.5 A4 .5 G4 1 E4 3  G4 1.5 A4 .5 G4 1 E4 3  D5 2 D5 1 B4 3  C5 2 C5 1 G4 3 ' +
         'A4 2 A4 1 C5 1.5 B4 .5 A4 1  G4 1.5 A4 .5 G4 1 E4 3  A4 2 A4 1 C5 1.5 B4 .5 A4 1  G4 1.5 A4 .5 G4 1 E4 3 ' +
         'D5 2 D5 1 F5 1.5 D5 .5 B4 1  C5 3 E5 3  C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1  C4 6',
    alt: 'E5 6 E5 6 D5 6 E5 6 C5 6 E5 6 C5 6 E5 6 B4 6 E5 6 E5 3 B4 3 G4 6',
    ten: 'C4 3 G4 3 C4 3 G4 3 G4 3 F4 3 C4 3 G4 3 F4 3 A4 3 C4 3 G4 3 F4 3 A4 3 C4 3 G4 3 G4 3 F4 3 C4 3 G4 3 C4 3 G4 3 C4 6'
  };
  const VOICE = { sop: { oct: 12, vol: .12 }, alt: { oct: 0, vol: .055 }, ten: { oct: 0, vol: .07 } };
  const EIGHTH = .36;
  const LEAD = 1.1;   // Vorhang geht auf, dann erst der erste Ton
  // Achtel → Sekunden, mit Ritardando in den letzten zwei Takten
  const beatTime = b => LEAD + (Math.min(b, 60) + clamp(b - 60, 0, 6) * 1.15 + Math.max(0, b - 66) * 1.45) * EIGHTH;
  const midi = n => { const m = /^([A-G])(\d)$/.exec(n); return 12 * (+m[2] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]]; };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function scoreEvents() {
    const ev = [];
    for (const [voice, str] of Object.entries(SCORE)) {
      const tk = str.trim().split(/\s+/);
      let b = 0;
      for (let i = 0; i < tk.length; i += 2) {
        const len = +tk[i + 1], t0 = beatTime(b), t1 = beatTime(b + len);
        ev.push({ voice, f: hz(midi(tk[i]) + VOICE[voice].oct), t: t0, dur: t1 - t0 });
        b += len;
      }
    }
    return ev.sort((x, y) => x.t - y.t);
  }

  /* Lautstärke & Tonanfänge – aus den Noten (Platzhalter) oder aus der Kurve zur Aufnahme */
  function envFromScore(ev) {
    const fps = 20, end = Math.max(...ev.map(e => e.t + e.dur)), n = Math.ceil(end * fps) + 2, lv = new Float32Array(n);
    for (const e of ev) {
      const w = e.voice === 'sop' ? 1 : .45;
      for (let i = Math.floor(e.t * fps); i < Math.min(n, Math.ceil((e.t + e.dur) * fps)); i++) {
        const v = w * (.62 + .38 * Math.exp(-(i / fps - e.t) * 2.5));
        if (v > lv[i]) lv[i] = v;
      }
    }
    return {
      fps, lv, dur: end,
      onsets: ev.filter(e => e.voice === 'sop').map(e => e.t),
      // zwei Takte pro Phrase; die letzten beiden spielen alle gemeinsam (-1)
      phrases: [0, 2, 4, 6, 8, 10].map(bar => beatTime(bar * 6)),
      solos: [1, 3, 2, 0, -1, -1],
      sway: 2 * Math.PI / (6 * EIGHTH)          // einmal hin und her pro Takt
    };
  }
  function envFromData(d, bpm) {
    const fps = +d.fps || 20, s = String(d.data || ''), lv = new Float32Array(s.length);
    for (let i = 0; i < s.length; i++) lv[i] = (parseInt(s[i], 36) || 0) / 35;
    let onsets = Array.isArray(d.onsets) ? d.onsets.filter(Number.isFinite) : null;
    if (!onsets) {
      onsets = [];
      let last = -1e9;
      for (let i = 2; i < lv.length; i++) {
        if (lv[i] > .22 && lv[i] - lv[i - 2] > .1 && i - last > 3) { onsets.push(i / fps); last = i; }
      }
    }
    const b = bpm || +d.bpm || 84;
    // echte Aufnahmen haben viele schnelle Töne: nicht bei jedem wippen
    return { fps, lv, onsets, dur: lv.length / fps, sway: Math.PI * b / 60 / 2, gapBounce: .42, gapNote: .34 };
  }
  function envSteady(bpm) {
    const b = bpm || 90, onsets = [];
    for (let t = 1; t < 60 * 30; t += 60 / b) onsets.push(t);
    return { fps: 1, lv: null, steady: .75, onsets, dur: Infinity, sway: Math.PI * b / 60 / 2, gapBounce: .42, gapNote: .34 };
  }
  const levelAt = (env, t) => {
    if (!env.lv) return env.steady || 0;
    const i = t * env.fps, a = Math.floor(i), f = i - a;
    const x = env.lv[a] || 0, y = env.lv[a + 1] || 0;
    return x + (y - x) * f;
  };

  /* ---- Abspielen: Aufnahme (Audio-Element – spielt am iPhone auch im Lautlos-Modus) ---- */
  function fileTimeline(url) {
    const el = new Audio();
    el.preload = 'auto';
    el.src = url;
    let failed = false;
    el.addEventListener('error', () => { failed = true; });
    return {
      kind: 'file',
      get failed() { return failed; },
      play() {
        try {
          const p = el.play();
          // AbortError = gleich wieder pausiert, das ist kein Fehler
          if (p && p.catch) p.catch(e => { if (!e || e.name !== 'AbortError') failed = true; });
        } catch { failed = true; }
      },
      pause() { el.pause(); },
      reset() { try { el.currentTime = 0; } catch {} },
      time: () => el.currentTime,
      duration: () => isFinite(el.duration) ? el.duration : 0,
      ended: () => el.ended,
      destroy() { el.pause(); el.removeAttribute('src'); try { el.load(); } catch {} }
    };
  }

  /* ---- … oder die Platzhalter-Flöten, im WebAudio gebaut ---- */
  function synthTimeline(getAC, events, total) {
    let a = null, master = null, noise = null, offset = 0, startedAt = 0, startedPerf = 0, playing = false, idx = 0;
    const clock = () => a ? a.currentTime : performance.now() / 1000;

    function noiseBuf() {
      if (noise) return noise;
      noise = a.createBuffer(1, Math.floor(a.sampleRate * .3), a.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return noise;
    }

    function chain() {
      const m = a.createGain(); m.gain.value = 1;
      const comp = a.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 3;
      // ein bisschen Raum: kurzes Echo mit Rückkopplung
      const dl = a.createDelay(1), fb = a.createGain(), wet = a.createGain(), lp = a.createBiquadFilter();
      dl.delayTime.value = .13; fb.gain.value = .32; wet.gain.value = .22; lp.type = 'lowpass'; lp.frequency.value = 2400;
      m.connect(comp);
      m.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(comp);
      comp.connect(a.destination);
      return m;
    }

    function note(e, when) {
      const v = VOICE[e.voice].vol, f = e.f, end = when + e.dur, rel = Math.min(.07, e.dur * .25);
      const tri = a.createOscillator(), sin = a.createOscillator(), vib = a.createOscillator();
      tri.type = 'triangle'; sin.type = 'sine'; tri.frequency.value = f; sin.frequency.value = f; vib.frequency.value = 5.1;
      const vg = a.createGain();
      vg.gain.setValueAtTime(0, when); vg.gain.linearRampToValueAtTime(f * .0055, when + Math.min(e.dur, .7));
      vib.connect(vg); vg.connect(tri.frequency); vg.connect(sin.frequency);
      const mixT = a.createGain(); mixT.gain.value = .5;
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(8000, f * 3); lp.Q.value = .4;
      const g = a.createGain();
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(v, when + .03);
      g.gain.setValueAtTime(v * .92, Math.max(when + .04, end - rel));
      g.gain.linearRampToValueAtTime(0, end);
      tri.connect(mixT); mixT.connect(lp); sin.connect(lp); lp.connect(g); g.connect(master);
      // Anblasgeräusch („Chiff“)
      const n = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
      n.buffer = noiseBuf(); bp.type = 'bandpass'; bp.frequency.value = f * 2.2; bp.Q.value = 1.5;
      ng.gain.setValueAtTime(v * .6, when); ng.gain.exponentialRampToValueAtTime(.0001, when + .06);
      n.connect(bp); bp.connect(ng); ng.connect(master);
      [tri, sin, vib].forEach(o => { o.start(when); o.stop(end + .05); });
      n.start(when); n.stop(when + .08);
    }

    const time = () => playing ? offset + Math.max(0, clock() - (a ? startedAt : startedPerf)) : offset;
    return {
      kind: 'synth',
      failed: false,
      play() {
        a = getAC();
        if (a) { master = chain(); startedAt = a.currentTime + .04; } else startedPerf = clock();
        playing = true;
        idx = events.findIndex(e => e.t >= offset - .001);
        if (idx < 0) idx = events.length;
      },
      pump() {   // immer nur die nächsten Töne einplanen – so lässt sich sauber pausieren
        if (!playing || !a) return;
        const now = time();
        while (idx < events.length && events[idx].t < now + .5) {
          const e = events[idx++];
          note(e, Math.max(a.currentTime, startedAt + (e.t - offset)));
        }
      },
      pause() {
        if (!playing) return;
        offset = time(); playing = false;
        if (a && master) {
          const m = master;
          m.gain.setTargetAtTime(0, a.currentTime, .03);
          setTimeout(() => { try { m.disconnect(); } catch {} }, 250);
          master = null;
        }
      },
      reset() { offset = 0; idx = 0; },
      time,
      duration: () => total,
      ended: () => time() >= total,
      destroy() { this.pause(); }
    };
  }

  /* ---- Applaus: viele kurze, gefilterte Rausch-Klatscher ---- */
  function applause(a) {
    if (!a) return;
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * .5), a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const out = a.createGain(); out.gain.value = .55; out.connect(a.destination);
    const t0 = a.currentTime + .05;
    for (let i = 0; i < 110; i++) {
      const t = t0 + Math.pow(Math.random(), 1.5) * 3.8, fade = 1 - (t - t0) / 4.2;
      const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = rand(800, 2600); bp.Q.value = rand(.7, 1.6);
      g.gain.setValueAtTime(rand(.08, .22) * fade, t); g.gain.exponentialRampToValueAtTime(.0005, t + rand(.03, .07));
      src.connect(bp); bp.connect(g); g.connect(out);
      src.start(t, rand(0, .35), .09);
    }
  }

  /* Lautstärkekurve zur Aufnahme nachladen (eine kleine .js-Datei – klappt auch ohne Server) */
  function loadEnv(url, cb) {
    if (window.FK_ENV) { cb(window.FK_ENV); return; }
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => cb(window.FK_ENV || null);
    s.onerror = () => cb(null);
    document.head.appendChild(s);
  }

  const CSS = `
  .w-floetenkonzert { container: fk / size; user-select: none; -webkit-user-select: none; }
  .w-floetenkonzert .fk-wrap { position: relative; height: 100%; display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 8px; }

  .w-floetenkonzert .fk-stage {
    position: relative; min-height: 0; overflow: hidden; border-radius: 18px; border: 1px solid var(--line);
    container-type: size; isolation: isolate; cursor: pointer; -webkit-tap-highlight-color: transparent;
    background:
      radial-gradient(ellipse 60% 48% at 50% 46%, rgba(255, 196, 130, .2), transparent 70%),
      repeating-linear-gradient(90deg, rgba(0,0,0,.26) 0 7px, rgba(255,255,255,.02) 7px 15px, rgba(0,0,0,.12) 15px 22px),
      linear-gradient(#4a141e, #2a0a11 65%, #1a0609);
  }
  .w-floetenkonzert .fk-band { position: absolute; inset: 0; --G: min(100cqw, 118cqh); --hh: calc(var(--G) * .23); --base: 80cqh; }

  /* die Musikerinnen */
  .w-floetenkonzert .fk-m {
    position: absolute; z-index: var(--z);
    --h: calc(var(--hh) / var(--head) * var(--depth)); --w: calc(var(--h) * var(--ar));
    width: var(--w); height: var(--h);
    left: calc(50cqw + (var(--x) - .5) * var(--G) - var(--w) * var(--fx));
    top: calc(var(--base) - var(--h) * .83 - var(--G) * var(--lift));
    transform-origin: calc(var(--fx) * 100%) 100%;
    will-change: transform; transition: filter .8s;
  }
  .w-floetenkonzert .fk-m.dim { filter: brightness(.74) saturate(.9); }
  .w-floetenkonzert .fk-m img {
    display: block; width: 100%; height: 100%; pointer-events: none; -webkit-user-drag: none;
    filter: drop-shadow(0 10px 14px rgba(0,0,0,.55));
  }
  .w-floetenkonzert .fk-win { position: absolute; width: 1px; height: 1px; }

  /* Scheinwerfer */
  .w-floetenkonzert .fk-beam {
    position: absolute; top: 0; height: 82%; z-index: 9; pointer-events: none;
    left: calc(50cqw + (var(--bx, .5) - .5) * var(--G)); width: calc(var(--hh) * var(--bw, 3));
    transform: translateX(-50%);
    background: linear-gradient(rgba(255,238,200,0), rgba(255,238,200,.16) 60%, rgba(255,238,200,.26));
    clip-path: polygon(40% 0, 60% 0, 100% 100%, 0 100%);
    mix-blend-mode: screen; opacity: 0;
    transition: left 1s cubic-bezier(.4,0,.2,1), width 1s, opacity .8s;
  }
  .w-floetenkonzert .fk-pool {
    position: absolute; top: 80%; z-index: 11; pointer-events: none; height: calc(var(--hh) * .5);
    left: calc(50cqw + (var(--bx, .5) - .5) * var(--G)); width: calc(var(--hh) * var(--bw, 3) * 1.1);
    transform: translate(-50%, -30%);
    background: radial-gradient(closest-side, rgba(255,232,180,.32), transparent);
    opacity: 0; transition: left 1s cubic-bezier(.4,0,.2,1), width 1s, opacity .8s;
  }
  .w-floetenkonzert .fk-playing .fk-beam, .w-floetenkonzert .fk-playing .fk-pool { opacity: 1; }

  /* Bühnenkante mit Tannengirlande, Rampenlichtern und Kerzen */
  .w-floetenkonzert .fk-board {
    position: absolute; left: 0; right: 0; top: 80%; bottom: 0; z-index: 10;
    background:
      linear-gradient(rgba(255,214,150,.16), transparent 35%),
      repeating-linear-gradient(180deg, transparent 0 9px, rgba(0,0,0,.18) 9px 10px),
      linear-gradient(#6b4326, #3e2414);
    box-shadow: 0 -6px 18px rgba(0,0,0,.45);
  }
  .w-floetenkonzert .fk-garland {
    position: absolute; left: -2%; right: -2%; top: calc(var(--hh) * -.1); height: calc(var(--hh) * .24);
    background:
      radial-gradient(circle, #e2324a 0 16%, transparent 19%) 7px 28% / 31px 55% repeat-x,
      radial-gradient(circle, #ffd36b 0 12%, transparent 15%) 20px 70% / 43px 50% repeat-x,
      radial-gradient(ellipse 55% 60% at 50% 55%, #2f6e3d 0 60%, transparent 64%) 0 0 / 14px 100% repeat-x,
      radial-gradient(ellipse 55% 60% at 50% 45%, #245a31 0 60%, transparent 64%) 7px 0 / 14px 100% repeat-x;
    filter: drop-shadow(0 3px 4px rgba(0,0,0,.5));
  }
  .w-floetenkonzert .fk-foot {
    position: absolute; top: calc(var(--hh) * .2); width: calc(var(--hh) * .22); height: calc(var(--hh) * .11);
    transform: translateX(-50%); border-radius: 50% 50% 0 0 / 100% 100% 0 0;
    background: radial-gradient(circle at 50% 100%, #fff6d8, #ffc35a 45%, #8a5218 80%);
    opacity: .45; transition: opacity 1.2s, box-shadow 1.2s;
  }
  .w-floetenkonzert .fk-open .fk-foot { opacity: 1; box-shadow: 0 -4px 16px 3px rgba(255,200,110,.5); }
  .w-floetenkonzert .fk-candle {
    position: absolute; top: calc(var(--hh) * -.42); font-size: calc(var(--hh) * .42); line-height: 1;
    filter: drop-shadow(0 0 8px rgba(255,190,90,.85)); animation: fk-flicker 2.3s ease-in-out infinite;
  }
  .w-floetenkonzert .fk-candle.l { left: 3%; }
  .w-floetenkonzert .fk-candle.r { right: 3%; animation-delay: -1.1s; }
  @keyframes fk-flicker { 0%, 100% { filter: drop-shadow(0 0 8px rgba(255,190,90,.85)); } 45% { filter: drop-shadow(0 0 13px rgba(255,170,70,1)); } 70% { filter: drop-shadow(0 0 6px rgba(255,190,90,.7)); } }

  /* Vorhang */
  .w-floetenkonzert .fk-cur {
    position: absolute; top: 0; bottom: 0; width: 51%; z-index: 20; pointer-events: none;
    background:
      linear-gradient(rgba(0,0,0,.35), transparent 18%, transparent 82%, rgba(0,0,0,.45)),
      repeating-linear-gradient(90deg, #5e0914 0, #94122a 4.5%, #c4263b 7.5%, #9c1428 10.5%, #5e0914 15%);
    box-shadow: inset 0 -5px 0 #c99a3a, 0 0 28px rgba(0,0,0,.6);
    transition: transform 1.9s cubic-bezier(.65,0,.25,1);
  }
  .w-floetenkonzert .fk-cur.l { left: 0; transform-origin: 0 50%; }
  .w-floetenkonzert .fk-cur.r { right: 0; transform-origin: 100% 50%; }
  .w-floetenkonzert .fk-open .fk-cur { transform: scaleX(.1); }

  .w-floetenkonzert .fk-val {
    position: absolute; left: 0; right: 0; top: 0; z-index: 30; height: clamp(28px, 10cqh, 62px);
    display: grid; place-items: center; pointer-events: none;
    background:
      linear-gradient(rgba(0,0,0,.25), transparent 40%, rgba(0,0,0,.3)),
      repeating-linear-gradient(90deg, #6a0b18 0, #a3172c 3%, #7a0d1c 6%);
    border-bottom: 3px solid #d4a640; box-shadow: 0 6px 14px rgba(0,0,0,.5);
  }
  .w-floetenkonzert .fk-val::after {
    content: ''; position: absolute; left: 0; right: 0; top: 100%; height: 7px;
    background: repeating-linear-gradient(90deg, #e9bf55 0 2px, transparent 2px 5px);
  }
  .w-floetenkonzert .fk-val span {
    font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(.85rem, 4.6cqh, 1.6rem); letter-spacing: .04em;
    color: #ffe08a; text-shadow: 0 1px 0 #5a3a00, 0 0 10px rgba(255,210,110,.45);
  }
  .w-floetenkonzert .fk-lights { position: absolute; left: 2%; right: 2%; top: calc(clamp(28px, 10cqh, 62px) + 7px); height: 20px; z-index: 29; pointer-events: none; }
  .w-floetenkonzert .fk-bulb {
    position: absolute; width: 6px; height: 6px; border-radius: 50%; transform: translate(-50%, -50%);
    background: var(--c); box-shadow: 0 0 6px 2px var(--c); animation: fk-tw 2.4s ease-in-out infinite; animation-delay: var(--d);
  }
  @keyframes fk-tw { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }

  .w-floetenkonzert .fk-stars { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
  .w-floetenkonzert .fk-star {
    position: absolute; top: 0; width: 1px; height: var(--len); background: linear-gradient(rgba(233,191,85,.15), rgba(233,191,85,.6));
    transform-origin: 50% 0; animation: fk-swing var(--sp) ease-in-out infinite alternate; animation-delay: var(--d);
  }
  .w-floetenkonzert .fk-star::after {
    content: '★'; position: absolute; left: 50%; top: 100%; transform: translate(-50%, -18%);
    font-size: var(--sz); line-height: 1; color: #ffd66b; text-shadow: 0 0 10px rgba(255,200,90,.7), 0 1px 1px rgba(0,0,0,.5);
  }
  @keyframes fk-swing { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }

  .w-floetenkonzert .fk-go {
    position: absolute; left: 50%; top: 54%; transform: translate(-50%, -50%); z-index: 40;
    padding: 12px 22px; border-radius: 999px; border: 1px solid #f6d77a; cursor: pointer; white-space: nowrap;
    background: linear-gradient(#ffe08a, #e0a93a); color: #4a2a05;
    font: 600 1.02rem/1 'Fraunces', serif;
    box-shadow: 0 8px 22px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.6);
    animation: fk-pulse 2.2s ease-in-out infinite;
  }
  .w-floetenkonzert .fk-go[hidden] { display: none; }
  .w-floetenkonzert .fk-go:active { transform: translate(-50%, -50%) scale(.96); }
  @keyframes fk-pulse { 0%, 100% { box-shadow: 0 8px 22px rgba(0,0,0,.45), 0 0 0 0 rgba(255,224,138,.5), inset 0 1px 0 rgba(255,255,255,.6); }
                        50% { box-shadow: 0 8px 22px rgba(0,0,0,.45), 0 0 0 10px rgba(255,224,138,0), inset 0 1px 0 rgba(255,255,255,.6); } }

  /* Noten, Rosen, Herzerl */
  .w-floetenkonzert .fk-fx { position: absolute; inset: 0; z-index: 15; pointer-events: none; overflow: hidden; }
  .w-floetenkonzert .fk-roses { position: absolute; inset: 0; z-index: 12; pointer-events: none; }
  .w-floetenkonzert .fk-note {
    position: absolute; font: calc(var(--hh) * .3) / 1 system-ui, sans-serif; color: var(--nc, #fff3c4);
    text-shadow: 0 0 8px rgba(255,210,120,.9), 0 1px 2px rgba(0,0,0,.6);
    animation: fk-note var(--dur, 2.6s) ease-out forwards; will-change: transform, opacity;
  }
  @keyframes fk-note {
    0%   { opacity: 0; transform: translate(-50%, -50%) scale(.3); }
    12%  { opacity: 1; transform: translate(calc(-50% + var(--dx) * .1), -90%) scale(1); }
    45%  { transform: translate(calc(-50% + var(--dx) * .55), calc(-50% - var(--rise) * .45)) rotate(calc(var(--rot) * -.5)) scale(1.05); }
    100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% - var(--rise))) rotate(var(--rot)) scale(1.15); }
  }
  .w-floetenkonzert .fk-rose { position: absolute; font-size: calc(var(--hh) * .34); line-height: 1; transform: translate(-50%, -50%); filter: drop-shadow(0 2px 3px rgba(0,0,0,.5)); }
  .w-floetenkonzert .fk-heart { position: absolute; font-size: calc(var(--hh) * .3); line-height: 1; animation: fk-heart 1.5s ease-out forwards; }
  @keyframes fk-heart { 0% { opacity: 0; transform: translate(-50%, 0) scale(.3); } 20% { opacity: 1; transform: translate(-50%, -30%) scale(1.15); } 100% { opacity: 0; transform: translate(-50%, -160%) scale(1); } }

  /* Programmzettel unten */
  .w-floetenkonzert .fk-bar {
    position: relative; display: flex; align-items: center; gap: 10px; padding: 8px 12px 10px 8px; overflow: hidden;
    border-radius: 16px; background: var(--glass); border: 1px solid var(--line); color: var(--text);
  }
  .w-floetenkonzert .fk-play {
    flex: none; width: 40px; height: 40px; border-radius: 50%; cursor: pointer; font-size: 1rem; line-height: 1;
    border: 1px solid rgba(246,215,122,.6); background: rgba(246,215,122,.14); color: #ffe7a3;
  }
  .w-floetenkonzert .fk-play:active { transform: scale(.93); }
  .w-floetenkonzert .fk-info { flex: 1; min-width: 0; }
  .w-floetenkonzert .fk-title { font-family: 'Fraunces', serif; font-weight: 500; font-size: .98rem; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .w-floetenkonzert .fk-sub { font-size: .74rem; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .w-floetenkonzert .fk-track { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgba(255,255,255,.08); }
  .w-floetenkonzert .fk-track i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #f6d77a, #ff8fa3); }
  .w-floetenkonzert .fk-rn { flex: none; font-size: .9rem; color: var(--muted); }
  .w-floetenkonzert .fk-rn[hidden] { display: none; }

  .w-floetenkonzert.fk-reduced .fk-cur { transition-duration: .3s; }

  .door-back.fk-back {
    background:
      linear-gradient(rgba(0,0,0,.25), transparent 30%, rgba(0,0,0,.35)),
      repeating-linear-gradient(90deg, #5e0914 0, #94122a 6%, #c4263b 10%, #9c1428 14%, #5e0914 20%);
  }
  `;

  registerWidget('floetenkonzert', {
    css: CSS,
    icon: '🎶',

    doorBack(back) {
      back.classList.add('w-icon', 'fk-back');
      back.textContent = '🎶';
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const st = ctx.state;
      st.heard = +st.heard || 0;
      st.roses = +st.roses || 0;
      const reduced = !!ctx.reduced;
      const getAC = () => { try { return ctx.audio && ctx.audio(); } catch { return null; } };
      const extra = Array.isArray(cfg.players) ? cfg.players : [];
      const players = PLAYERS.map((p, i) => Object.assign({}, p, extra[i] || {}));
      const title = cfg.title || (cfg.music ? 'Weihnachtliche Flötenmusik' : 'Stille Nacht');
      const by = cfg.by || 'meine Familie';

      const foot = Array.from({ length: 9 }, (_, i) => `<i class="fk-foot" style="left:${8 + i * 10.5}%"></i>`).join('');
      const COLS = ['#ffd36b', '#ff6b81', '#7fd6ff', '#9dff8a', '#ffb36b'];
      const bulbs = Array.from({ length: 17 }, (_, i) => {
        const x = i / 16;
        return `<i class="fk-bulb" style="left:${x * 100}%;top:${3 + Math.sin(Math.PI * ((x * 2) % 1)) * 11}px;--c:${COLS[i % COLS.length]};--d:${(-i * .37).toFixed(2)}s"></i>`;
      }).join('');

      if (reduced) el.classList.add('fk-reduced');
      el.innerHTML = `
        <div class="fk-wrap" lang="de">
          <div class="fk-stage">
            <div class="fk-stars" aria-hidden="true">
              <i class="fk-star" style="left:16%;--len:30%;--sz:22px;--sp:3.1s;--d:-.4s"></i>
              <i class="fk-star" style="left:33%;--len:19%;--sz:15px;--sp:2.6s;--d:-1.9s"></i>
              <i class="fk-star" style="left:67%;--len:24%;--sz:17px;--sp:2.9s;--d:-1.1s"></i>
              <i class="fk-star" style="left:84%;--len:33%;--sz:24px;--sp:3.4s;--d:-2.4s"></i>
            </div>
            <div class="fk-band">
              ${players.map((p, i) => `
                <div class="fk-m" data-i="${i}" style="--ar:${p.ar};--head:${p.head};--fx:${p.win[0]};--x:${p.x};--depth:${p.depth};--lift:${p.lift};--z:${i + 1}">
                  <img src="${esc(p.src)}" alt="" draggable="false" decoding="async">
                  <i class="fk-win" style="left:${p.win[0] * 100}%;top:${p.win[1] * 100}%"></i>
                </div>`).join('')}
              <div class="fk-beam"></div>
              <div class="fk-board" aria-hidden="true"><div class="fk-garland"></div>${foot}<span class="fk-candle l">🕯️</span><span class="fk-candle r">🕯️</span></div>
              <div class="fk-pool"></div>
              <div class="fk-roses" aria-hidden="true"></div>
              <div class="fk-fx" aria-hidden="true"></div>
            </div>
            <div class="fk-cur l"></div><div class="fk-cur r"></div>
            <div class="fk-val"><span>✨ Weihnachtskonzert ✨</span></div>
            <div class="fk-lights" aria-hidden="true">${bulbs}</div>
            <button class="fk-go" type="button">🎟️ Vorhang auf!</button>
          </div>
          <div class="fk-bar">
            <button class="fk-play" type="button" aria-label="Konzert starten">▶</button>
            <div class="fk-info"><div class="fk-title"></div><div class="fk-sub"></div></div>
            <div class="fk-rn" hidden>🌹 <b></b></div>
            <div class="fk-track"><i></i></div>
          </div>
        </div>`;

      const $ = s => el.querySelector(s);
      const stage = $('.fk-stage'), band = $('.fk-band'), fx = $('.fk-fx'), rosesEl = $('.fk-roses');
      const goBtn = $('.fk-go'), playBtn = $('.fk-play'), titleEl = $('.fk-title'), subEl = $('.fk-sub');
      const trackEl = $('.fk-track i'), rnEl = $('.fk-rn'), rnNum = $('.fk-rn b');
      const mus = [...el.querySelectorAll('.fk-m')].map((node, i) => ({
        node, p: players[i], win: node.querySelector('.fk-win'),
        solo: 0, bounce: 0, bounceAt: 0, hop: 0, bow: 0, bowAt: 0
      }));

      let alive = true, raf = 0, lastNow = 0, T = 0, level = 0;
      let phase = 'idle';            // idle → play ⇄ paused → bow → end
      let tl = null, env = null, onIdx = 0, soloist = -1, soloStep = 0, lastSwitch = 0, lastNote = 0, lastBounce = 0, live = false;
      const startAt = () => Math.max(0, +cfg.start || 0);
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); };

      /* ---- Musik vorbereiten ---- */
      const events = scoreEvents();
      const scoreEnv = envFromScore(events);
      let fileEnv = null;
      if (cfg.music) {
        if (cfg.env) loadEnv(cfg.env, d => { if (d && alive) { fileEnv = envFromData(d, cfg.bpm); if (tl && tl.kind === 'file') env = fileEnv; } });
        tl = fileTimeline(cfg.music);
      }
      const useSynth = () => { if (tl && tl.destroy) tl.destroy(); tl = synthTimeline(getAC, events, scoreEnv.dur); env = scoreEnv; };

      /* ---- Programmzettel ---- */
      function bar(t, s) { titleEl.textContent = t; subEl.textContent = s; }
      function paintRoses() { rnEl.hidden = !st.roses; rnNum.textContent = st.roses; }
      function paintIdle() {
        bar('✨ Weihnachtskonzert', `Es spielt: ${by} · ${title}`);
        playBtn.textContent = '▶'; playBtn.setAttribute('aria-label', 'Konzert starten');
      }

      /* ---- Solo reihum ---- */
      function setSolo(i) {
        soloist = i;
        const p = i >= 0 ? players[i] : null;
        band.style.setProperty('--bx', p ? p.x : .5);
        band.style.setProperty('--bw', p ? 3 : 6.5);
      }
      function updateSolo(t, lv) {
        if (env.phrases) {
          let k = 0;
          while (k + 1 < env.phrases.length && t >= env.phrases[k + 1]) k++;
          const want = t < env.phrases[0] ? -1 : env.solos[k];
          if (want !== soloist) setSolo(want);
          return;
        }
        // Aufnahme: in einer Atempause nach ein paar Sekunden weitergeben, spätestens nach 11 s;
        // jedes fünfte Mal spielen alle gemeinsam
        const since = t - lastSwitch;
        if ((since > 5.5 && lv < .3) || since > 11) {
          lastSwitch = t;
          soloStep++;
          setSolo(soloStep % 5 === 0 ? -1 : SOLO_ORDER[(soloStep - 1 - Math.floor(soloStep / 5)) % 4]);
        }
      }

      /* ---- Noten aus der Flöte ---- */
      const GLYPHS = ['♪', '♫', '♪', '♬', '♩'];
      const NOTE_COLS = ['#fff3c4', '#ffd36b', '#ffc2d1', '#fff3c4'];
      function spawnNote(m) {
        if (fx.childElementCount > 18) return;
        const sr = stage.getBoundingClientRect(), r = m.win.getBoundingClientRect();
        if (!sr.width) return;
        const n = document.createElement('span');
        n.className = 'fk-note';
        n.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        const dir = m.p.win[0] < .45 ? -1 : (Math.random() < .5 ? -1 : 1);
        n.style.cssText = `left:${r.left - sr.left}px;top:${r.top - sr.top}px;--dx:${(dir * rand(.06, .16) * sr.width).toFixed(1)}px;--rise:${(rand(.32, .5) * sr.height).toFixed(1)}px;--rot:${rand(-30, 30).toFixed(0)}deg;--dur:${rand(2.2, 3.2).toFixed(2)}s;--nc:${NOTE_COLS[Math.floor(Math.random() * NOTE_COLS.length)]}`;
        n.addEventListener('animationend', () => n.remove());
        fx.appendChild(n);
      }
      function onset() {
        if (T - lastBounce >= (env.gapBounce || 0)) { lastBounce = T; mus.forEach(m => { m.bounceAt = T + rand(0, .07); }); }
        if (T - lastNote < (reduced ? .6 : (env.gapNote || .16))) return;
        lastNote = T;
        const pick = soloist >= 0 && Math.random() < .7 ? soloist : Math.floor(Math.random() * mus.length);
        spawnNote(mus[pick]);
      }

      /* ---- Rose werfen ---- */
      function throwRose(clientX) {
        const sr = stage.getBoundingClientRect();
        if (!sr.width) return;
        // wer steht am nächsten?
        let best = mus[0], bd = Infinity;
        for (const m of mus) { const r = m.win.getBoundingClientRect(), d = Math.abs(r.left - clientX); if (d < bd) { bd = d; best = m; } }
        const wr = best.win.getBoundingClientRect();
        const x0 = clamp(clientX - sr.left + rand(-30, 30), 10, sr.width - 10), y0 = sr.height + 30;
        const x1 = clamp(wr.left - sr.left + rand(-.07, .07) * sr.width, 12, sr.width - 12), y1 = sr.height * rand(.81, .86);
        const peak = Math.min(y0, y1) - sr.height * rand(.18, .3);
        const r = document.createElement('span');
        r.className = 'fk-rose';
        r.textContent = '🌹';
        r.style.left = '0px'; r.style.top = '0px';
        fx.appendChild(r);
        const spin = rand(300, 520) * (Math.random() < .5 ? -1 : 1);
        const k = [
          { transform: `translate(${x0}px, ${y0}px) translate(-50%, -50%) rotate(0deg) scale(1.5)`, easing: 'ease-out' },
          { transform: `translate(${(x0 + x1) / 2}px, ${peak}px) translate(-50%, -50%) rotate(${spin / 2}deg) scale(1.15)`, easing: 'ease-in' },
          { transform: `translate(${x1}px, ${y1}px) translate(-50%, -50%) rotate(${spin}deg) scale(.95)` }
        ];
        const done = () => {
          r.remove();
          if (!alive) return;
          const lay = document.createElement('span');
          lay.className = 'fk-rose';
          lay.textContent = '🌹';
          lay.style.cssText = `left:${(x1 / sr.width * 100).toFixed(2)}%;top:${(y1 / sr.height * 100).toFixed(2)}%;transform:translate(-50%,-50%) rotate(${(70 + rand(-25, 25)).toFixed(0)}deg) scale(.95)`;
          rosesEl.appendChild(lay);
          while (rosesEl.childElementCount > 14) rosesEl.firstChild.remove();
          best.hop = 1;
          const fr = best.node.getBoundingClientRect(), h = document.createElement('span');
          h.className = 'fk-heart';
          h.textContent = '💕';
          h.style.left = (wr.left - sr.left) + 'px';
          h.style.top = Math.max(4, fr.top - sr.top + fr.height * .05) + 'px';
          h.addEventListener('animationend', () => h.remove());
          fx.appendChild(h);
        };
        if (r.animate) r.animate(k, { duration: reduced ? 500 : 900, fill: 'forwards' }).onfinish = done;
        else done();
        st.roses++; ctx.save(); paintRoses();
      }

      /* ---- Ablauf ---- */
      function start() {
        if (phase === 'play' || phase === 'bow') return;
        getAC();   // im Tipp aufwecken, sonst bleibt's am iPhone stumm
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
        if (phase !== 'paused') {
          if (!tl || tl.failed) useSynth();
          else env = tl.kind === 'file' ? (fileEnv || envSteady(cfg.bpm)) : scoreEnv;
          tl.reset();
          onIdx = 0; soloStep = 0; lastSwitch = 0; setSolo(-1);
          fx.textContent = '';
        }
        tl.play();
        phase = 'play';
        live = false;
        goBtn.hidden = true;
        stage.classList.add('fk-open');
        playBtn.textContent = '⏸'; playBtn.setAttribute('aria-label', 'Pause');
        bar(`♪ ${title}`, 'Psst … gleich geht’s los 🤫');
      }
      function goLive(on, t) {   // die Flöten setzen ein: Scheinwerfer an, Bewegung los
        live = on;
        stage.classList.toggle('fk-playing', on);
        if (!on) return;
        lastSwitch = t;
        bar(`♪ ${title}`, st.roses ? `Es spielt: ${by}` : 'Tipp auf jemanden und wirf ihr eine Rose zu 🌹');
      }
      function pause() {
        if (phase !== 'play') return;
        tl.pause();
        phase = 'paused';
        goLive(false);
        playBtn.textContent = '▶'; playBtn.setAttribute('aria-label', 'Weiterspielen');
        bar(`♪ ${title}`, 'Pause – tipp ▶ zum Weiterhören');
      }
      function finish() {
        phase = 'bow';
        setSolo(-1);
        goLive(false);
        mus.forEach((m, i) => { m.bowAt = T + .25 + i * .14; });
        st.heard++; ctx.save();
        applause(getAC());
        ctx.confetti && ctx.confetti(stage);
        bar('Bravo! 👏👏👏', st.heard > 1 ? `Schon ${st.heard}× gehört 🥰` : 'Danke fürs Zuhören!');
        playBtn.textContent = '↺'; playBtn.setAttribute('aria-label', 'Zugabe');
        later(() => {
          stage.classList.remove('fk-open');
          phase = 'end';
          goBtn.textContent = '👏 Zugabe!';
          goBtn.hidden = false;
        }, 4300);
      }

      /* ---- Bewegung, jedes Bild ---- */
      function frame(now) {
        if (!alive) return;
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.05, lastNow ? (now - lastNow) / 1000 : .016);
        lastNow = now;
        T += dt;

        let target = 0;
        if (phase === 'play' && tl) {
          if (tl.kind === 'file' && tl.failed) {   // Aufnahme fehlt oder spielt nicht → Platzhalter
            useSynth(); tl.reset(); tl.play(); onIdx = 0; setSolo(-1);
          }
          if (tl.kind === 'file' && fileEnv && env !== fileEnv) { env = fileEnv; onIdx = env.onsets.findIndex(o => o >= tl.time()); if (onIdx < 0) onIdx = env.onsets.length; }
          tl.pump && tl.pump();
          const t = tl.time(), now = t >= startAt();
          if (now !== live) goLive(now, t);
          target = live ? levelAt(env, t) : 0;
          while (onIdx < env.onsets.length && env.onsets[onIdx] <= t) { if (live && t - env.onsets[onIdx] < .3) onset(); onIdx++; }
          if (live) updateSolo(t, target);
          const d = tl.duration() || env.dur;
          trackEl.style.width = (isFinite(d) && d > 0 ? clamp(t / d, 0, 1) * 100 : 0) + '%';
          if (tl.ended()) finish();
        }
        level += (target - level) * Math.min(1, dt * (target > level ? 12 : 2.5));

        const amp = reduced ? .35 : 1, w = (env && env.sway) || 2.6;
        mus.forEach((m, i) => {
          const soloT = phase === 'play' && live ? (soloist === -1 ? .4 : soloist === i ? 1 : 0) : 0;
          m.solo += (soloT - m.solo) * Math.min(1, dt * 2.2);
          if (m.bounceAt && T >= m.bounceAt) { m.bounce = 1; m.bounceAt = 0; }
          m.bounce *= Math.exp(-dt * 7);
          m.hop *= Math.exp(-dt * 3.5);
          const bowing = phase === 'bow' && T >= m.bowAt && T < m.bowAt + 1.6;
          m.bow += ((bowing ? 1 : 0) - m.bow) * Math.min(1, dt * (bowing ? 4 : 2.5));

          const p = m.p, ph = T * w * p.rate + p.phase;
          const sway = amp * level * (2 + m.solo * 1.6) * p.sway * Math.sin(ph) * (1 - m.bow);
          const shift = amp * level * 1.4 * p.sway * Math.sin(ph - .6);
          const y = -amp * (m.bounce * 2 * p.bob + m.hop * 9) - m.solo * 3.5 + m.bow * 7;
          const sq = amp * m.bounce * .018 * p.bob;
          const sc = 1 + amp * level * .012 * Math.sin(ph * 2) + m.solo * .07;
          m.node.style.transform =
            `translate(${shift.toFixed(2)}%, ${y.toFixed(2)}%) perspective(700px) rotateX(${(m.bow * 26).toFixed(1)}deg) rotate(${sway.toFixed(2)}deg) scale(${(sc * (1 + sq * .5)).toFixed(4)}, ${(sc * (1 - sq)).toFixed(4)})`;
          m.node.classList.toggle('dim', phase === 'play' && live && soloist >= 0 && soloist !== i);
        });
      }

      /* ---- Bedienung ---- */
      goBtn.addEventListener('click', e => { e.stopPropagation(); start(); });
      playBtn.addEventListener('click', () => {
        if (phase === 'play') pause();
        else if (phase !== 'bow') start();
      });
      stage.addEventListener('click', e => {
        if (e.target.closest('button')) return;
        if (phase === 'idle' || phase === 'end') start();
        else if (phase === 'play' || phase === 'bow') throwRose(e.clientX);
        else if (phase === 'paused') start();
      });

      paintIdle();
      paintRoses();
      raf = requestAnimationFrame(frame);

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        timers.forEach(clearTimeout); timers.clear();
        if (tl && tl.destroy) tl.destroy();
      };
    }
  });
})();
