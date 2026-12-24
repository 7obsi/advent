/* Türchen 24 – der Film im Fernseher: „Little Mr. Shy — and the Christmas Present"
   Ein kleines Bilderbuch zum Anschauen: Ticket antippen, 19 Seiten, das Geschenk öffnet sie selbst.
   Wird von bescherung.js nachgeladen (zusammen mit shy-figuren.js) und in den Bildschirm gehängt:

     const film = ShyFilm.mount(host, { reduced });
     film.size(w, h, scale, insets)  Layout-Größe in px und Verkleinerung (im Fernseher: 1 / Kamera-Zoom)
     film.active(true|false)         Uhr an/aus – aus, solange der Fernseher nicht herangezoomt ist
     film.destroy()

   Eine Uhr treibt alles (Seiten, Text, Figuren); sie steht, wenn pausiert, inaktiv oder der Tab versteckt ist.
   Keine Netzwerk-Anfragen: Schriften liegen in fonts/film/, Figuren in shy-figuren.js.
   Geräusche (auf Tobis Wunsch) werden synthetisch erzeugt und laufen über den Audio-Ausgang, den der Gastgeber
   mit opts.audio gibt (sonst still); opts.onStart meldet das Ticket / WATCH AGAIN, damit die Spieluhr weiterläuft. */
(function () {
  'use strict';

  const FILM = {
    finalWords: ["I", "love", "you"],   // the three words in the bubble at the end
    recipient: "Little Miss Anja",
    ticketLabel: "CHRISTMAS 2026",
    voiceClip: "",                      // optional: path to a recording of the three words
    speed: 1.0                          // 1.15 gives 15 % more reading time on every page
  };

  if (window.ShyFilm) return;
  const SRC = (document.currentScript && document.currentScript.src) || location.href;
  const FONT = new URL('../fonts/film/', SRC).href;
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- kleine Helfer ---------- */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const prog = (t, t0, d) => clamp((t - t0) / d, 0, 1);
  const eio = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const eout = k => 1 - Math.pow(1 - k, 3);
  const ein = k => k * k;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const pop = (k, over = 1.15) => k <= 0 ? 0 : k >= 1 ? 1 : k < .6 ? eout(k / .6) * over : over + (1 - over) * eio((k - .6) / .4);
  const pop2 = (k, from, over) => k <= 0 ? from : k >= 1 ? 1 : k < .55 ? lerp(from, over, eout(k / .55)) : lerp(over, 1, eio((k - .55) / .45));
  const n2 = x => Math.round(x * 100) / 100;
  const n4 = x => Math.round(x * 10000) / 10000;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const O = (w = 6) => `stroke="#141414" stroke-width="${n2(w)}" stroke-linejoin="round" stroke-linecap="round"`;
  function mk(tag, at, parent) {
    const e = document.createElementNS(NS, tag);
    if (at) for (const k in at) e.setAttribute(k, at[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function refs(root) { const o = {}; root.querySelectorAll('[data-r]').forEach(e => { o[e.getAttribute('data-r')] = e; }); return o; }
  const tf = (el, s) => { if (s) el.setAttribute('transform', s); else el.removeAttribute('transform'); };
  const op = (el, v) => el.setAttribute('opacity', String(Math.round(v * 1000) / 1000));
  function rng(seed) {
    return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const FUN = ['#E8453C', '#F2C230', '#3FA26B', '#4FA3EA', '#F08CA0'];

  // Bubble outline: an ellipse with a tail. Angles in degrees, clockwise from 3 o'clock.
  // aLo and aHi are where the two sides of the tail leave the ellipse; tip is the point of the tail.
  function bubblePath(cx, cy, rx, ry, tip, aLo = 118, aHi = 142) {
    const at = a => [cx + rx * Math.cos(a * Math.PI / 180), cy + ry * Math.sin(a * Math.PI / 180)];
    const A = at(aHi), B = at(aLo);
    const m1 = [(B[0] + tip[0]) / 2 + (cx - tip[0]) * 0.05, (B[1] + tip[1]) / 2 + (cy - tip[1]) * 0.05];
    const m2 = [(A[0] + tip[0]) / 2 - (cx - tip[0]) * 0.03, (A[1] + tip[1]) / 2 - (cy - tip[1]) * 0.03];
    return `M${A} A${rx} ${ry} 0 1 1 ${B} Q${m1} ${tip} Q${m2} ${A}Z`;
  }
  const BUB = {
    head: { cx: 850, cy: 300, rx: 250, ry: 195, tip: [578, 522], aLo: 120, aHi: 146 },
    rib: { cx: 270, cy: 262, rx: 200, ry: 156, tip: [428, 446], aLo: 38, aHi: 62 },
    snow: { cx: 318, cy: 1022, rx: 112, ry: 86, tip: [208, 1120], aLo: 118, aHi: 142 },
    close: { cx: 600, cy: 520, rx: 340, ry: 262, tip: [250, 872], aLo: 120, aHi: 142 },
    open: { cx: 560, cy: 222, rx: 330, ry: 170, tip: [800, 566], aLo: 52, aHi: 70 },
    title: { cx: 850, cy: 610, rx: 200, ry: 156, tip: [632, 788], aLo: 120, aHi: 146 }
  };
  const lerpGeo = (a, b, k) => ({ cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), rx: lerp(a.rx, b.rx, k), ry: lerp(a.ry, b.ry, k),
    tip: [lerp(a.tip[0], b.tip[0], k), lerp(a.tip[1], b.tip[1], k)], aLo: lerp(a.aLo, b.aLo, k), aHi: lerp(a.aHi, b.aHi, k) });

  /* ---------- Aussehen ---------- */
  const CSS = `
  @font-face { font-family: 'Shy Anton'; src: url(${FONT}anton-400.woff2) format('woff2'); font-display: swap; }
  @font-face { font-family: 'Shy Archivo'; src: url(${FONT}archivo-black-400.woff2) format('woff2'); font-display: swap; }
  @font-face { font-family: 'Shy Mono'; src: url(${FONT}dm-mono-500.woff2) format('woff2'); font-weight: 500; font-display: swap; }
  @font-face { font-family: 'Shy Sans'; src: url(${FONT}dm-sans-500.woff2) format('woff2'); font-weight: 500; font-display: swap; }
  @font-face { font-family: 'Shy Sans'; src: url(${FONT}dm-sans-500-italic.woff2) format('woff2'); font-weight: 500; font-style: italic; font-display: swap; }
  @font-face { font-family: 'Shy Hand'; src: url(${FONT}patrick-hand-400.woff2) format('woff2'); font-display: swap; }
  .sf { position: absolute; left: 0; top: 0; overflow: hidden; background: #F5F0E8; color: #20203F; transform-origin: 0 0; outline: none;
    font: 500 16px/1.45 'Shy Sans', system-ui, sans-serif; text-align: left; letter-spacing: 0; text-transform: none;
    -webkit-font-smoothing: antialiased; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; contain: layout paint; }
  .sf *, .sf *::before { box-sizing: border-box; }
  .sf [hidden] { display: none !important; }
  .sf-defs { position: absolute; width: 0; height: 0; }
  .sf-cap { font-family: 'Shy Mono', ui-monospace, monospace; font-weight: 500; text-transform: uppercase; letter-spacing: .3em; line-height: 1.2; }
  .sf-fa { font-family: 'Shy Anton', Impact, 'Haettenschweiler', 'Arial Narrow Bold', sans-serif; font-weight: 400; }
  .sf-fb { font-family: 'Shy Archivo', 'Arial Black', sans-serif; font-weight: 400; }
  .sf-fm { font-family: 'Shy Mono', ui-monospace, monospace; font-weight: 500; }
  .sf-fh { font-family: 'Shy Hand', 'Comic Sans MS', cursive; font-weight: 400; }
  .sf-book, .sf-full { position: absolute; inset: 0; }
  .sf-book > * { position: absolute; }
  .sf-full { pointer-events: none; }
  .sf-full > .sf-card { pointer-events: auto; }
  .sf-slab { background: #E6DCCA; }
  .sf-hdr { display: flex; justify-content: space-between; align-items: center; white-space: nowrap; gap: 1em; overflow: hidden; }
  .sf-left { display: flex; align-items: center; cursor: pointer; }
  .sf-wide .sf-left { background: #FFFDF8; border: 1.5px solid #20203F; }
  .sf-right { overflow: hidden; border: 1.5px solid #20203F; background: #fff; }
  .sf-wide .sf-right { border-left: 0; }
  .sf-stage { display: block; width: 100%; height: 100%; overflow: hidden; }
  .sf-narr { width: 100%; }
  .sf-narr p { margin: 0 0 .5em; }
  .sf-narr p:last-child { margin-bottom: 0; }
  .sf-narr em { font-style: italic; }
  .sf-nb, .sf-same { opacity: 0; transform: translateY(8px); transition: opacity .35s ease-out, transform .35s ease-out; }
  .sf-same { display: inline-block; }
  .sf-nb.on, .sf-same.on { opacity: 1; transform: none; }
  .sf-measure { position: absolute; left: 0; top: 0; visibility: hidden; pointer-events: none; }
  .sf-measure .sf-nb, .sf-measure .sf-same { opacity: 1; transform: none; transition: none; }
  .sf-prog { height: 2px; background: rgba(32,32,63,.16); }
  .sf-prog i { display: block; height: 100%; width: 0; background: #20203F; }
  .sf-pz { display: none; padding: .35em .7em; border: 1.5px solid #20203F; border-radius: 999px; background: #F5F0E8; pointer-events: none; z-index: 2; }
  .sf-paused .sf-pz { display: block; }
  .sf-card { position: absolute; inset: 0; }
  .sf-card > * { position: absolute; }
  .sf-lbls { display: flex; justify-content: space-between; }
  .sf-ticket { display: block; padding: 0; margin: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; transition: transform .25s ease; -webkit-tap-highlight-color: transparent; }
  .sf-ticket:hover, .sf-ticket:focus-visible { transform: translateY(-6px); }
  .sf-ticket:focus-visible { outline: 2px solid #20203F; outline-offset: 8px; border-radius: 6px; }
  .sf-tk { display: block; transform-origin: 50% 50%; animation: sf-rock 4s ease-in-out infinite; }
  .sf-tk svg, .sf-card svg { display: block; overflow: visible; }
  .sf-tk svg { width: 100%; height: auto; }
  .sf-sline { margin: 0; text-align: center; font-style: italic; }
  .sf-fade { opacity: 0; transition: opacity .35s ease-out; }
  .sf-fade.on { opacity: 1; }
  .sf-tap { text-align: center; }
  .sf-tapw.on .sf-tap { animation: sf-tap 1.8s ease-in-out infinite; }
  .sf-tcard { transform-origin: 50% 50%; }
  .sf-tcard svg { width: 100%; height: 100%; }
  .sf-etext { font-family: 'Shy Anton', Impact, 'Haettenschweiler', 'Arial Narrow Bold', sans-serif; text-transform: uppercase; line-height: 1; letter-spacing: .012em; }
  .sf-e1, .sf-e2 { opacity: 0; transform: translateY(-.3em); transition: opacity .35s ease-out, transform .5s cubic-bezier(.3,1.5,.5,1); }
  .sf-e1.on, .sf-e2.on { opacity: 1; transform: none; }
  .sf-again { padding: .85em 1.7em .8em 2em; border: 1.5px solid #20203F; border-radius: 999px; background: none; color: #20203F; cursor: pointer; transition: opacity .4s, background .2s; }
  .sf-again:hover { background: rgba(32,32,63,.07); }
  .sf-again:focus-visible { outline: 2px solid #20203F; outline-offset: 4px; }
  .sf-foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: .7em 1em; white-space: nowrap; }
  .sf-fr { margin-left: auto; }
  .sf-d { opacity: 0; transition: opacity .3s; }
  .sf-d.on { opacity: 1; }
  .sf-pres { cursor: pointer; outline: none; }
  .sf-pres .sf-focus { opacity: 0; }
  .sf-pres:focus-visible .sf-focus { opacity: 1; }
  .sf-tap { outline: none; pointer-events: none; -webkit-tap-highlight-color: transparent; }
  .sf-tap.on { pointer-events: auto; cursor: pointer; }
  .sf-tap .sf-focus { opacity: 0; }
  .sf-tap:focus-visible .sf-focus { opacity: 1; }
  .sf-fig .skin { transition: fill .5s ease; }
  .sf-fig.sf-tomato .skin { fill: #E4402F; }
  .sf-fig.sf-nofade .skin { transition: none; }
  .sf-snow circle { animation: sf-fall linear infinite; }
  .sf-tw, .sf-bulb.on .sf-bt { animation: sf-tw 1.2s ease-in-out infinite alternate; }
  .sf-spk { transform-box: fill-box; transform-origin: 50% 50%; animation: sf-pulse 1.7s ease-in-out infinite; }
  .sf-fl6 { animation: sf-bob6 3s ease-in-out infinite; }
  .sf-fl8 { animation: sf-bob8 2.4s ease-in-out infinite; }
  .sf-flag { transform-box: fill-box; transform-origin: 50% 0; animation: sf-flag 2.2s ease-in-out infinite; }
  .sf-aur1 { animation: sf-aur 5s ease-in-out infinite; }
  .sf-aur2 { animation: sf-aur 6s ease-in-out infinite reverse; }
  .sf-aur3 { animation: sf-aur 7s ease-in-out -2s infinite; }
  .sf-breathe { animation: sf-breathe 2s ease-in-out infinite; }
  .sf-swing { animation: sf-swing 2.6s ease-in-out infinite; }
  .sf-ring { transform-box: fill-box; transform-origin: 50% 50%; animation: sf-ring 1.8s ease-out infinite; }
  @keyframes sf-fall { from { transform: translate(0, var(--a)); } to { transform: translate(var(--dx), var(--b)); } }
  @keyframes sf-tw { from { opacity: 1; } to { opacity: .6; } }
  @keyframes sf-pulse { 0%, 100% { opacity: .45; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.08); } }
  @keyframes sf-bob6 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
  @keyframes sf-bob8 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
  @keyframes sf-flag { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
  @keyframes sf-aur { 0%, 100% { transform: translate(-20px, 5px); } 50% { transform: translate(20px, -5px); } }
  @keyframes sf-breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.03); } }
  @keyframes sf-swing { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg); } }
  @keyframes sf-ring { 0% { transform: scale(.82); opacity: 0; } 25% { opacity: .95; } 100% { transform: scale(1.3); opacity: 0; } }
  @keyframes sf-rock { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-6px) rotate(-2.5deg); } }
  @keyframes sf-tap { 0%, 100% { opacity: 1; } 50% { opacity: .4; } }
  .sf-hold *, .sf-paused * { animation-play-state: paused !important; }
  .sf-rm *, .sf-rm *::before { animation: none !important; }
  .sf-rm .sf-nb, .sf-rm .sf-same, .sf-rm .sf-e1, .sf-rm .sf-e2 { transform: none; }
  `;
  function injectCSS() {
    if (document.getElementById('sf-css')) return;
    const s = document.createElement('style'); s.id = 'sf-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ---------- die Figuren (Rig aus story-characters/src/puppet.js, auf die Film-Uhr umgestellt) ---------- */
  const RIG = {
    pink: { w: 596, h: 598, hip: [283.25, 507.5], feet: [283, 568], top: 62,
      arms: { L: { pivot: [150, 346], hand: [108, 441], dir: 1, min: -20, max: 110 }, R: { pivot: [454.1, 366.2], hand: [483, 426], dir: -1, min: -16, max: 50 } },
      eyes: [[253.3, 255.9], [334.9, 252.6]], prop: { kind: 'slide', dx: 8, dy: 152 }, wave: { arm: 'L', up: 94, amp: 13 }, jump: 150, lift: 8, shadowRx: 104 },
    blue: { w: 498, h: 692, hip: [250, 603.5], feet: [250, 669], top: 51,
      arms: { L: { pivot: [124, 416], hand: [93, 507], dir: 1, min: -12, max: 124 }, R: { pivot: [381, 397], hand: [407, 509], dir: -1, min: -12, max: 90 } },
      eyes: [[204.3, 266.8], [264, 267.2]], prop: { kind: 'wiggle', c: [229.7, 328.7] }, wave: { arm: 'L', up: 106, amp: 14 }, jump: 160, lift: 9, shadowRx: 100 }
  };
  const ACTIONS = {
    jump: { ms: 950, run(p, pp, o) {
      if (p < 0.17) { const q = p / 0.17; o.sq -= 0.11 * q * (2 - q); o.uL += 6 * q; o.uR += 6 * q; }
      else if (p < 0.76) { const q = (p - 0.17) / 0.59, air = Math.sin(Math.PI * q);
        o.jump = pp.cfg.jump * 4 * q * (1 - q); o.sq += 0.06 * (1 - q);
        o.uL += 6 + 46 * air; o.uR += 6 + 38 * air; o.legL += 4 * air; o.legR += 4 * air; }
      else { const q = (p - 0.76) / 0.24; o.sq -= 0.12 * Math.cos(q * Math.PI * 1.5) * (1 - q); o.uL += 6 * (1 - q); o.uR += 6 * (1 - q); }
    } },
    wave: { ms: 2200, run(p, pp, o) {
      const w = pp.cfg.wave, k = smooth(0, 0.16, p) * (1 - smooth(0.84, 1, p));
      o.wave = { arm: w.arm, k, u: w.up + w.amp * Math.sin(p * Math.PI * 2 * 3.5) };
      o.tilt += (w.arm === 'L' ? 1.6 : -1.6) * k;
    } },
    wave1: { ms: 1200, run(p, pp, o) {   // one small wave
      const w = pp.cfg.wave, k = smooth(0, 0.2, p) * (1 - smooth(0.78, 1, p));
      o.wave = { arm: w.arm, k, u: w.up * .85 + w.amp * Math.sin(p * Math.PI * 2 * 2) };
      o.tilt += 1.2 * k;
    } },
    dance: { ms: 3800, run(p, pp, o) {
      const k = smooth(0, 0.07, p) * (1 - smooth(0.93, 1, p)), beat = Math.sin(p * Math.PI * 8);
      o.bob -= 5 * Math.abs(beat) * k; o.tilt += 5 * beat * k;
      o.uL += (30 + 26 * beat) * k; o.uR += (26 - 20 * beat) * k;
      o.legL += Math.max(0, beat) * 6 * k; o.legR += Math.max(0, -beat) * 6 * k;
    } },
    wiggle: { ms: 1100, run(p, pp, o) { o.wig = 8 * Math.sin(p * Math.PI * 2 * 4) * (1 - p); } },
    land: { ms: 320, run(p, pp, o) { o.sq -= 0.07 * Math.cos(p * Math.PI * 1.5) * (1 - p); } },
    // what the film adds: the shy state (blush + little sway), a short shy wiggle, a small hop, a nod
    shy: { ms: 2000, run(p, pp, o) {
      const k = smooth(0, .1, p) * (1 - smooth(.85, 1, p));
      o.tilt += 2.6 * Math.sin(p * Math.PI * 4) * k; o.uL -= 5 * k; o.uR -= 5 * k; o.blush = Math.max(o.blush, k);
    } },
    shywig: { ms: 1200, run(p, pp, o) {
      const k = smooth(0, .12, p) * (1 - smooth(.8, 1, p));
      o.tilt += 3.2 * Math.sin(p * Math.PI * 6) * k; o.bob += 3 * k; o.blush = Math.max(o.blush, k); o.wig = 6 * Math.sin(p * Math.PI * 8) * k;
    } },
    hop: { ms: 560, run(p, pp, o) {
      if (p < .2) o.sq -= .07 * (p / .2);
      else if (p < .8) { const q = (p - .2) / .6; o.jump = pp.cfg.jump * .3 * 4 * q * (1 - q); o.uL += 14 * Math.sin(Math.PI * q); o.uR += 12 * Math.sin(Math.PI * q); }
      else o.sq -= .07 * Math.sin(Math.PI * (p - .8) / .2);
    } },
    nod: { ms: 400, run(p, pp, o) { const s = Math.sin(Math.PI * p); o.tilt += 5 * s; o.bob += 5 * s; } }
  };

  const TPL = {};
  function figure(kind) {
    if (!TPL[kind]) TPL[kind] = new DOMParser().parseFromString(window.SHY_FIGUREN[kind], 'image/svg+xml').documentElement;
    return document.importNode(TPL[kind], true);
  }

  class Puppet {
    constructor(kind, R) {
      this.kind = kind; this.cfg = RIG[kind]; this.R = R;
      const c = this.cfg, svg = figure(kind);
      ['width', 'height', 'role', 'aria-label'].forEach(a => svg.removeAttribute(a));
      svg.setAttribute('overflow', 'visible'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      svg.classList.add('sf-fig');
      const wrap = mk('g', { class: 'sf-pup', stroke: 'none' }); wrap.appendChild(svg);
      this.svg = svg; this.wrap = wrap;
      const q = s => svg.querySelector(s);
      this.el = { all: q('.p-all'), torso: q('.p-torso'), legL: q('.p-legL'), legR: q('.p-legR'), armL: q('.p-armL'), armR: q('.p-armR'),
        prop: q('.p-prop'), eyes: [...svg.querySelectorAll('.p-eye')], shadow: null, blush: null };
      const sh = mk('ellipse', { class: 'p-shadow', cx: c.feet[0], cy: c.feet[1], rx: c.shadowRx, ry: 8, fill: '#2b241d', opacity: .13 });
      svg.insertBefore(sh, svg.firstChild); this.el.shadow = sh;
      if (kind === 'blue') {   // the blush of the shy state, added inside .p-face as the figures' README suggests
        const b = mk('g', { class: 'sf-blush', opacity: 0 });
        b.innerHTML = '<ellipse cx="172" cy="299" rx="21" ry="11" fill="#F08CA0"/><ellipse cx="297" cy="299" rx="21" ry="11" fill="#F08CA0"/>';
        q('.p-face').appendChild(b); this.el.blush = b;
      }
      this.x = 0; this.y = 0; this.size = 100; this.k = 1;
      this.pose = { L: 0, R: 0 }; this.walking = false; this.walkRate = 10.5; this.walkLift = 1; this.idle = true; this.shy = false; this.dancing = false; this.propOn = false;
      this.ex = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, op: 1 };
      this.v = { armL: 0, armR: 0, legL: 0, legR: 0, bob: 0, tilt: 0, sq: 0, jump: 0, blink: 0, prop: 0, wig: 0, blush: 0, dk: 0 };
      this.acts = []; this.walk = { amt: 0, phase: 0 }; this.dp = 0; this.now = 0; this.props = [];
      this.seed = Math.random() * 10; this.blinkAt = 1200 + Math.random() * 2500; this.blinkT = -1e9;
      this.draw();
    }
    mount(parent) { parent.appendChild(this.wrap); return this; }
    detach() { if (this.wrap.parentNode) { const c = this.wrap.cloneNode(true); this.wrap.parentNode.replaceChild(c, this.wrap); } }
    play(kind) { if (!ACTIONS[kind]) return; this.acts = this.acts.filter(a => a.kind !== kind); this.acts.push({ kind, t0: this.now }); }
    blink() { this.blinkT = this.now; }
    reset() {
      this.acts = []; this.pose.L = this.pose.R = 0; this.walking = false; this.walkRate = 10.5; this.walkLift = 1;
      this.idle = true; this.shy = false; this.dancing = false; this.propOn = false;
      Object.assign(this.ex, { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, op: 1 });
      this.drop();
      if (this.svg.classList.contains('sf-tomato')) this.tomato(false, true);
      this.wrapTf();
      return this;
    }
    snap() {
      const c = this.cfg, v = this.v;
      for (const s of ['L', 'R']) v['arm' + s] = clamp(this.pose[s], c.arms[s].min, c.arms[s].max);
      v.legL = v.legR = v.bob = v.tilt = v.sq = v.jump = v.wig = 0; v.blush = this.shy ? 1 : 0; v.dk = this.dancing ? 1 : 0; v.prop = this.propOn ? 1 : 0;
      this.walk.amt = this.walking ? 1 : 0; this.draw();
    }
    tomato(on, instant) {
      const s = this.svg;
      if (instant) s.classList.add('sf-nofade');
      s.classList.toggle('sf-tomato', !!on);
      if (instant) { void s.getBoundingClientRect(); s.classList.remove('sf-nofade'); }
    }
    place(x, y, size) {
      const c = this.cfg;
      if (size) { this.size = size; this.k = size / (c.feet[1] - c.top); }
      this.x = x; this.y = y;
      const k = this.k, s = this.svg;
      s.setAttribute('x', n2(x - c.feet[0] * k)); s.setAttribute('y', n2(y - c.feet[1] * k));
      s.setAttribute('width', n2(c.w * k)); s.setAttribute('height', n2(c.h * k));
      this.wrapTf();
      return this;
    }
    wrapTf() {
      const e = this.ex, x = this.x, y = this.y;
      tf(this.wrap, (e.dx || e.dy || e.rot || e.sx !== 1 || e.sy !== 1)
        ? `translate(${n2(x + e.dx)} ${n2(y + e.dy)}) rotate(${n2(e.rot)}) scale(${n4(e.sx)} ${n4(e.sy)}) translate(${n2(-x)} ${n2(-y)})` : '');
      if (e.op >= 1) this.wrap.removeAttribute('opacity'); else op(this.wrap, e.op);
    }
    /** a prop in the hand: drawn inside the arm group (drawing units), so it moves with the arm */
    hold(side, markup, behind) {
      const g = mk('g', { class: 'sf-held' }); g.innerHTML = markup;
      const arm = this.el['arm' + side];
      if (behind) arm.insertBefore(g, arm.firstChild); else arm.appendChild(g);
      this.props.push(g); return g;
    }
    drop() { this.props.forEach(p => p.remove()); this.props = []; }
    /** a point of the torso (drawing units, optionally on an arm) in stage units, with the pose as it is drawn now */
    toStage(px, py, side) {
      const c = this.cfg, v = this.v;
      let x = px, y = py;
      if (side) {
        const a = c.arms[side], ang = v['arm' + side] * a.dir * Math.PI / 180, dx = x - a.pivot[0], dy = y - a.pivot[1];
        x = a.pivot[0] + dx * Math.cos(ang) - dy * Math.sin(ang); y = a.pivot[1] + dx * Math.sin(ang) + dy * Math.cos(ang);
      }
      const [hx, hy] = c.hip;
      x = hx + (x - hx) * (1 - v.sq * .55); y = hy + (y - hy) * (1 + v.sq);
      const r = v.tilt * Math.PI / 180, rx = x - hx, ry = y - hy;
      x = hx + rx * Math.cos(r) - ry * Math.sin(r); y = hy + rx * Math.sin(r) + ry * Math.cos(r) + v.bob - v.jump;
      let X = this.x + (x - c.feet[0]) * this.k, Y = this.y + (y - c.feet[1]) * this.k;
      const e = this.ex, ux = (X - this.x) * e.sx, uy = (Y - this.y) * e.sy, q = e.rot * Math.PI / 180;
      X = this.x + e.dx + ux * Math.cos(q) - uy * Math.sin(q); Y = this.y + e.dy + ux * Math.sin(q) + uy * Math.cos(q);
      return [X, Y];
    }
    hand(side) { return this.toStage(...this.cfg.arms[side].hand, side); }
    step(dt, now) {
      this.now = now;
      const c = this.cfg, v = this.v, t = now / 1000 + this.seed, still = !this.idle || this.R;
      const o = { uL: this.pose.L, uR: this.pose.R, legL: 0, legR: 0, bob: 0, tilt: 0, sq: 0, jump: 0, wig: 0, wave: null, blush: this.shy ? 1 : 0 };
      if (!still) { o.sq += 0.007 * Math.sin(t * 1.7); o.uL += 1.2 * Math.sin(t * 1.1); o.uR += 1.2 * Math.sin(t * 1.1 + 1.3); }
      if (this.shy && !this.R) o.tilt += 1.8 * Math.sin(t * 2.3);
      const wk = this.walk;
      wk.amt += ((this.walking ? 1 : 0) - wk.amt) * Math.min(1, dt * 10);
      if (this.walking) { const b = Math.floor(wk.phase / Math.PI); wk.phase += dt * this.walkRate; if (Math.floor(wk.phase / Math.PI) !== b && wk.amt > .5) this.stepped = true; }
      if (wk.amt > 0.01) {
        const s = Math.sin(wk.phase), a = wk.amt, L = c.lift * this.walkLift;
        o.legL += Math.max(0, s) * L * a; o.legR += Math.max(0, -s) * L * a;
        o.bob -= Math.abs(s) * 3 * a * this.walkLift; o.tilt += s * 2.2 * a; o.uL += s * 10 * a; o.uR -= s * 10 * a;
      }
      v.dk += ((this.dancing ? 1 : 0) - v.dk) * Math.min(1, dt * 5);
      if (v.dk > 0.01) {   // the dance state, kept up for as long as `dancing` is set
        this.dp += dt; const k = v.dk, beat = Math.sin(this.dp * Math.PI * 8 / 3.8);
        o.bob -= 5 * Math.abs(beat) * k; o.tilt += 5 * beat * k; o.uL += (30 + 26 * beat) * k; o.uR += (26 - 20 * beat) * k;
        o.legL += Math.max(0, beat) * 6 * k; o.legR += Math.max(0, -beat) * 6 * k;
      }
      this.acts = this.acts.filter(a => { const p = (now - a.t0) / ACTIONS[a.kind].ms; if (p >= 1) return false; ACTIONS[a.kind].run(Math.max(0, p), this, o); return true; });
      if (!still && now > this.blinkAt) { this.blinkT = now; this.blinkAt = now + (Math.random() < 0.18 ? 320 : 2400 + Math.random() * 3200); }
      const bl = (now - this.blinkT) / 150;
      const ease = r => 1 - Math.exp(-dt * r);
      for (const s of ['L', 'R']) {
        const a = c.arms[s]; let u = clamp(s === 'L' ? o.uL : o.uR, a.min, a.max);
        if (o.wave && o.wave.arm === s) u += (clamp(o.wave.u, a.min, a.max) - u) * o.wave.k;
        v['arm' + s] += (u - v['arm' + s]) * ease(20);
      }
      v.legL += (o.legL - v.legL) * ease(24); v.legR += (o.legR - v.legR) * ease(24);
      v.bob += (o.bob - v.bob) * ease(22); v.tilt += (o.tilt - v.tilt) * ease(14);
      v.sq += (o.sq - v.sq) * ease(34); v.jump += (o.jump - v.jump) * ease(45); v.wig = o.wig;
      v.blush += (o.blush - v.blush) * ease(7);
      v.prop += ((this.propOn ? 1 : 0) - v.prop) * ease(10);   // sunglasses (pink): from the hair onto the eyes
      v.blink = bl >= 0 && bl <= 1 ? 1 - Math.abs(2 * bl - 1) : 0;
      this.draw();
    }
    draw() {
      const c = this.cfg, v = this.v, e = this.el, [hx, hy] = c.hip, n = x => x.toFixed(2);
      const set = (el, s) => el && el.setAttribute('transform', s);
      set(e.all, `translate(0 ${n(-v.jump)})`);
      set(e.legL, `translate(0 ${n(-v.legL)})`); set(e.legR, `translate(0 ${n(-v.legR)})`);
      set(e.torso, `translate(0 ${n(v.bob)}) rotate(${n(v.tilt)} ${hx} ${hy}) translate(${hx} ${hy}) scale(${n(1 - v.sq * 0.55)} ${n(1 + v.sq)}) translate(${-hx} ${-hy})`);
      for (const s of ['L', 'R']) { const a = c.arms[s]; set(e['arm' + s], `rotate(${n(v['arm' + s] * a.dir)} ${a.pivot[0]} ${a.pivot[1]})`); }
      e.eyes.forEach((el, i) => { const [x, y] = c.eyes[i]; set(el, `translate(${x} ${y}) scale(1 ${n(1 - 0.92 * v.blink)}) translate(${-x} ${-y})`); });
      if (c.prop.kind === 'slide') set(e.prop, `translate(${n(c.prop.dx * v.prop)} ${n(c.prop.dy * v.prop)})`);
      else set(e.prop, `rotate(${n(v.wig)} ${c.prop.c[0]} ${c.prop.c[1]})`);
      if (e.shadow) e.shadow.setAttribute('rx', n(c.shadowRx * (1 - 0.32 * v.jump / c.jump)));
      if (e.blush) op(e.blush, v.blush * .85);
    }
  }

  /* ---------- Bausteine für die Bilder ---------- */
  const DROP = 'M0,-26 C8,-12 18,-1 18,10 A18,18 0 0 1 -18,10 C-18,-1 -8,-12 0,-26Z';
  const HEART = 'M0,36 C-42,8 -54,-14 -46,-31 C-37,-48 -12,-48 0,-27 C12,-48 37,-48 46,-31 C54,-14 42,8 0,36Z';
  const SPARK = 'M0,-34 Q5,-5 34,0 Q5,5 0,34 Q-5,5 -34,0 Q-5,-5 0,-34Z';
  const BOW = `<path d="M-6,8 L-40,74 L-24,68 L-16,86 L8,14Z"/><path d="M6,8 L40,74 L24,68 L16,86 L-8,14Z"/>
    <path d="M-4,-2 C-30,-58 -104,-62 -100,-14 C-96,22 -40,20 -4,6Z"/><path d="M4,-2 C30,-58 104,-62 100,-14 C96,22 40,20 4,6Z"/>
    <path d="M-22,-6 C-44,-34 -76,-34 -78,-14" fill="none" stroke="#C9971C"/><path d="M22,-6 C44,-34 76,-34 78,-14" fill="none" stroke="#C9971C"/>
    <rect x="-17" y="-15" width="34" height="30" rx="10"/>`;
  const bowAt = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#F2C230" stroke="#141414" stroke-width="${n2(6 / s)}" stroke-linejoin="round">${BOW}</g>`;
  function star5(cx, cy, r, ri = r * .45) {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : r; d += (i ? ' L' : 'M') + n2(cx + rr * Math.cos(a)) + ',' + n2(cy + rr * Math.sin(a)); }
    return d + 'Z';
  }
  const ribbon = (d, w = 10, edge = 12) => `<path d="${d}" fill="none" stroke="#141414" stroke-width="${n2(w + edge)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#F2C230" stroke-width="${n2(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const CURL = 'M-70,0 C-62,-40 -20,-40 -24,-10 C-28,14 10,16 14,-6 C18,-30 52,-30 56,0 C58,18 80,20 92,6';
  function snowMarkup(n, seed, { color = '#fff', rMin = 4, rMax = 10, tMin = 7, tMax = 13, drift = 120 } = {}) {
    const r = rng(seed); let s = '<g class="sf-snow" aria-hidden="true">';
    for (let i = 0; i < n; i++) {
      const x = r() * 1200, y = r() * 1200, rad = rMin + r() * (rMax - rMin), d = tMin + r() * (tMax - tMin);
      s += `<circle cx="${x | 0}" cy="${y | 0}" r="${rad.toFixed(1)}" fill="${color}" style="--a:${(-y - 24) | 0}px;--b:${(1224 - y) | 0}px;--dx:${((r() - .5) * drift) | 0}px;animation-duration:${d.toFixed(1)}s;animation-delay:-${(r() * d).toFixed(1)}s"/>`;
    }
    return s + '</g>';
  }
  function lightString(swags, seed) {
    let wire = ''; const bulbs = [];
    swags.forEach(([x0, y0, x1, y1, sag]) => {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + 2 * sag;
      wire += `M${x0},${y0} Q${cx},${cy} ${x1},${y1} `;
      const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 66));
      for (let i = 1; i < n; i++) {
        const u = i / n, x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1;
        const dx = 2 * (1 - u) * (cx - x0) + 2 * u * (x1 - cx), dy = 2 * (1 - u) * (cy - y0) + 2 * u * (y1 - cy);
        bulbs.push({ x, y, a: Math.atan2(dy, dx) * 180 / Math.PI });
      }
    });
    bulbs.sort((a, b) => a.x - b.x);
    const r = rng(seed);
    return `<path d="${wire}" fill="none" stroke="#141414" stroke-width="5"/>` + bulbs.map((b, i) =>
      `<g transform="translate(${n2(b.x)} ${n2(b.y)}) rotate(${n2(b.a)})"><g class="sf-bulb" data-i="${i}"><circle class="sf-glow" cy="26" r="28" opacity="0"/>` +
      `<g class="sf-bt" style="animation-delay:-${(r() * 2.4).toFixed(2)}s"><rect x="-7" y="-1" width="14" height="12" rx="2" fill="#3A3A46" ${O(4)}/>` +
      `<ellipse class="sf-bl" cx="0" cy="26" rx="10" ry="14" fill="#A7ADB4" ${O(5)}/></g></g></g>`).join('');
  }
  function lightsOn(root, n) {
    root.querySelectorAll('.sf-bulb').forEach(b => {
      const i = +b.getAttribute('data-i'), on = i < n;
      if (b._on === on) return;
      b._on = on;
      const c = FUN[i % FUN.length];
      b.querySelector('.sf-bl').setAttribute('fill', on ? c : '#A7ADB4');
      const gl = b.querySelector('.sf-glow'); gl.setAttribute('fill', c); gl.setAttribute('opacity', on ? .3 : 0);
      b.classList.toggle('on', on);
    });
  }
  function pine(x, y, h, snow = true) {
    const w = h * .62, tiers = [[0, .58, .3], [.22, .34, .4], [.45, .1, .5]];
    let s = `<rect x="${n2(x - h * .05)}" y="${n2(y - h * .13)}" width="${n2(h * .1)}" height="${n2(h * .13)}" fill="#7A4B2A" ${O()}/>`;
    for (let i = tiers.length - 1; i >= 0; i--) {
      const [a, b, hw] = tiers[i], ay = y - h + a * h, by = y - b * h;
      s += `<path d="M${n2(x)},${n2(ay)} L${n2(x + w * hw)},${n2(by)} L${n2(x - w * hw)},${n2(by)}Z" fill="#2F6E4F" ${O()}/>`;
      if (snow) { const sy = ay + (by - ay) * .36, sx = w * hw * .36;
        s += `<path d="M${n2(x)},${n2(ay)} L${n2(x + sx)},${n2(sy)} Q${n2(x + sx * .5)},${n2(sy - 10)} ${n2(x)},${n2(sy + 6)} Q${n2(x - sx * .5)},${n2(sy - 10)} ${n2(x - sx)},${n2(sy)}Z" fill="#fff" ${O()}/>`; }
    }
    return s;
  }
  const scrap = (x, y, r, s = 1) => `<g transform="translate(${n2(x)} ${n2(y)}) rotate(${n2(r)}) scale(${s})"><path d="M-34,-14 L30,-22 L38,12 L-26,20Z" fill="url(#sfDots)" ${O(6 / s)}/></g>`;
  const curlAt = (x, y, r = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${ribbon(CURL, 9 / s, 12 / s)}</g>`;
  function pencil(L, sw) {
    const w = 13;
    return `<rect x="${n2(-.42 * L)}" y="${-w}" width="${n2(.14 * L)}" height="${2 * w}" rx="6" fill="#F08CA0" ${O(sw)}/>` +
      `<rect x="${n2(-.3 * L)}" y="${-w}" width="${n2(1.05 * L)}" height="${2 * w}" fill="#F6C945" ${O(sw)}/>` +
      `<rect x="${n2(-.3 * L)}" y="${-w}" width="${n2(.07 * L)}" height="${2 * w}" fill="#C9CED6" ${O(sw)}/>` +
      `<path d="M${n2(.75 * L)},${-w} L${L},0 L${n2(.75 * L)},${w}Z" fill="#EBC48F" ${O(sw)}/>` +
      `<path d="M${n2(.9 * L)},${n2(-w * .4)} L${L},0 L${n2(.9 * L)},${n2(w * .4)}Z" fill="#3A3A3A"/>`;
  }
  const tubeH = (L, d, sw) => `<rect x="${-L / 2}" y="${-d / 2}" width="${L}" height="${d}" rx="4" fill="#C9A06A" ${O(sw)}/><ellipse cx="${L / 2}" cy="0" rx="${n2(d * .28)}" ry="${d / 2}" fill="#8A6438" ${O(sw)}/>`;
  const paperRoll = (L, d, sw) => `<rect x="${-L / 2}" y="${-d / 2}" width="${L}" height="${d}" rx="6" fill="url(#sfDots)" ${O(sw)}/><ellipse cx="${L / 2}" cy="0" rx="${n2(d * .3)}" ry="${d / 2}" fill="#F3E9D6" ${O(sw)}/><ellipse cx="${L / 2}" cy="0" rx="${n2(d * .12)}" ry="${n2(d * .2)}" fill="#C9A06A" ${O(sw * .7)}/>`;
  function scissors() {
    return `<g transform="rotate(-8)"><path d="M0,-4 L124,-16 L126,-6 Z" fill="#D5DAE0" ${O()}/><path d="M0,4 L124,16 L126,6 Z" fill="#D5DAE0" ${O()}/>` +
      `<circle cx="-34" cy="-18" r="20" fill="none" stroke="#141414" stroke-width="20"/><circle cx="-34" cy="-18" r="20" fill="none" stroke="#E8453C" stroke-width="9"/>` +
      `<circle cx="-34" cy="18" r="20" fill="none" stroke="#141414" stroke-width="20"/><circle cx="-34" cy="18" r="20" fill="none" stroke="#E8453C" stroke-width="9"/>` +
      `<path d="M-16,-10 L4,0 L-16,10" fill="none" stroke="#141414" stroke-width="12"/><circle cx="4" cy="0" r="6" fill="#141414"/></g>`;
  }
  const NOTE = c => `<path d="M10,-84 Q36,-70 32,-40 Q26,-60 10,-62Z" fill="${c}" ${O(5)}/><rect x="3" y="-86" width="10" height="84" rx="3" fill="${c}" ${O(5)}/><ellipse cx="-8" cy="0" rx="20" ry="15" transform="rotate(-22 -8 0)" fill="${c}" ${O(5)}/>`;
  const sparkAt = (x, y, s, d = 0) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="sf-spk" style="animation-delay:-${d}s" d="${SPARK}" fill="#F2C230" ${O(5 / s)}/></g>`;
  const tomatoAt = (x, y) => `<g transform="translate(${x} ${y})"><circle cx="0" cy="0" r="26" fill="#E4402F" ${O()}/><path d="M0,-24 L8,-34 L6,-22 L18,-26 L6,-16 L0,-20 L-6,-16 L-18,-26 L-6,-22 L-8,-34Z" fill="#3FA26B" ${O(4)}/><ellipse cx="-9" cy="-6" rx="6" ry="4" fill="#fff" opacity=".55"/></g>`;
  function ticketInner() {
    const name = esc(FILM.recipient.toUpperCase());
    return `<g data-r="tmain">
        <path d="M272,0 H1030 Q1060,0 1060,30 V410 Q1060,440 1030,440 H272 A22,22 0 0 0 250,418 V22 A22,22 0 0 0 272,0Z" fill="#F8D96B"/>
        <path d="M250,22 A22,22 0 0 0 272,0 H1030 Q1060,0 1060,30 V410 Q1060,440 1030,440 H272 A22,22 0 0 0 250,418" fill="none" ${O()}/>
        <rect x="284" y="30" width="746" height="380" rx="14" fill="none" stroke="#20203F" stroke-width="3"/>
        <text x="657" y="210" text-anchor="middle" class="sf-fa" font-size="158" fill="#20203F" letter-spacing="4">ADMIT ONE</text>
        <text x="657" y="292" text-anchor="middle" class="sf-fb" font-size="48" fill="#20203F">${name}</text>
        <text x="657" y="362" text-anchor="middle" class="sf-fm" font-size="23" fill="#20203F" letter-spacing="6.5">ROW 1 · SEAT 1 · THE BEST ONE</text>
      </g>
      <g data-r="stub">
        <path d="M250,22 V418 A22,22 0 0 0 228,440 H30 Q0,440 0,410 V30 Q0,0 30,0 H228 A22,22 0 0 0 250,22Z" fill="#F8D96B"/>
        <path d="M250,418 A22,22 0 0 0 228,440 H30 Q0,440 0,410 V30 Q0,0 30,0 H228 A22,22 0 0 0 250,22" fill="none" ${O()}/>
        <path d="${star5(125, 130, 58)}" fill="#F2C230" ${O(5)}/>
        <text x="125" y="268" text-anchor="middle" class="sf-fm" font-size="30" fill="#20203F">No. 0001</text>
        <text x="125" y="330" text-anchor="middle" class="sf-fm" font-size="19" fill="#20203F" letter-spacing="3">THE RIGHT ONE</text>
        <path d="M250,34 V406" stroke="#20203F" stroke-width="4" stroke-dasharray="12 10"/>
      </g>`;
  }

  /* ---------- die Sprechblase / das Geschenk ---------- */
  let UID = 0;
  function waves(l, r, y, amp) {
    const n = Math.max(2, Math.round((r - l) / 90)), w = (r - l) / n; let d = `M${n2(l)},${n2(y)}`;
    for (let i = 0; i < n; i++) d += ` q${n2(w / 4)},${n2(-amp)} ${n2(w / 2)},0 t${n2(w / 2)},0`;
    return d;
  }
  function makeBubble(geo) {
    const id = 'sfclip' + (++UID);
    const g = mk('g', { class: 'sf-bub' });
    g.innerHTML = `<clipPath id="${id}"><path data-r="clip"/></clipPath><path data-r="fill" fill="#fff"/>
      <g clip-path="url(#${id})"><g data-r="txt"></g><path data-r="paper" fill="url(#sfDots)" ${O()}/><g data-r="bands" fill="#F2C230" ${O()}><rect data-r="bv"/><rect data-r="bh"/></g></g>
      <path data-r="line" fill="none" ${O()}/><g data-r="bowX"><g data-r="bowW"><g data-r="bow" fill="#F2C230" stroke="#141414" stroke-linejoin="round" stroke-linecap="round">${BOW}</g></g></g>`;
    const B = Object.assign(refs(g), { g, cover: 0, wavy: false, kv: 0, kh: 0, bowS: 0 });
    B.set = q => { B.geo = q; const d = bubblePath(q.cx, q.cy, q.rx, q.ry, q.tip, q.aLo, q.aHi); B.clip.setAttribute('d', d); B.fill.setAttribute('d', d); B.line.setAttribute('d', d); B.draw(); return B; };
    B.box = () => { const q = B.geo; return { top: q.cy - q.ry, bot: Math.max(q.cy + q.ry, q.tip[1]) + 8, l: Math.min(q.cx - q.rx, q.tip[0]) - 20, r: Math.max(q.cx + q.rx, q.tip[0]) + 20 }; };
    B.coverFor = y => { const b = B.box(); return (b.bot + 20 - y) / (b.bot + 50 - b.top); };
    B.draw = () => {
      const q = B.geo, b = B.box(), bw = q.rx * .17, s = q.rx / 250;
      if (B.cover > 0) {
        const y = lerp(b.bot + 20, b.top - 30, B.cover);
        B.paper.setAttribute('d', (B.wavy ? waves(b.l, b.r, y, q.rx * .05) : `M${n2(b.l)},${n2(y)} H${n2(b.r)}`) + ` V${n2(b.bot + 60)} H${n2(b.l)} Z`);
        B.paper.style.display = '';
      } else B.paper.style.display = 'none';
      const set = (el, at) => { for (const k in at) el.setAttribute(k, n2(at[k])); };
      set(B.bv, { x: q.cx - bw / 2, y: b.top - 12, width: bw, height: Math.max(0, (b.bot - b.top + 24) * B.kv) });
      set(B.bh, { x: b.l, y: q.cy - bw / 2, width: Math.max(0, (b.r - b.l) * B.kh), height: bw });
      B.bv.style.display = B.kv > 0 ? '' : 'none'; B.bh.style.display = B.kh > 0 ? '' : 'none';
      B.bow.setAttribute('stroke-width', n2(6 / s));
      if (B.bowS > 0) { tf(B.bowW, `translate(${n2(q.cx)} ${n2(b.top + 4 * s)}) scale(${n4(s * B.bowS)})`); B.bowW.style.display = ''; }
      else B.bowW.style.display = 'none';
    };
    B.state = (cover, kv, kh, bowS, wavy = false) => { Object.assign(B, { cover, kv, kh, bowS, wavy }); B.draw(); return B; };
    B.set(geo);
    return B;
  }

  /* ---------- die Bilder (Bühne 1200 × 1200) ---------- */
  const SC = {};
  SC.white = (g, F) => {
    g.innerHTML = `<rect width="1200" height="1200" fill="#fff"/>
      <g data-r="floor"></g>
      <g data-r="speed" opacity="0" fill="none" stroke="#B8B8B8" stroke-width="6" stroke-linecap="round"><path d="M40,0 H190 M0,95 H200 M60,190 H170"/></g>
      <g data-r="bubO"><g class="sf-fl6"><g data-r="bubW"></g></g></g>
      <g data-r="fig"></g><g data-r="front"></g><g data-r="fx"></g>`;
    const S = refs(g);
    S.bub = makeBubble(BUB.head); S.bubW.appendChild(S.bub.g);
    F.shy.mount(S.fig).place(340, 1000, 680);
    return S;
  };
  SC.indoor = (g, F) => {
    g.innerHTML = `<rect width="1200" height="1200" fill="#DCEEF6"/><rect y="880" width="1200" height="320" fill="#EFE2C8"/><path d="M-10,880 H1210" ${O()}/>
      <g data-r="lights">${lightString([[-20, 58, 600, 74, 66]], 11)}</g><g data-r="lights2">${lightString([[600, 74, 1220, 46, 72]], 12)}</g>
      <rect x="928" y="860" width="44" height="66" fill="#7A4B2A" ${O()}/>
      <path d="M950,700 L1150,900 L750,900Z" fill="#2F6E4F" ${O()}/><path d="M950,610 L1120,800 L780,800Z" fill="#2F6E4F" ${O()}/>
      <path d="M950,520 L1090,700 L810,700Z" fill="#2F6E4F" ${O()}/><path d="M950,430 L1070,600 L830,600Z" fill="#2F6E4F" ${O()}/>
      <path d="M950,340 L1050,500 L850,500Z" fill="#2F6E4F" ${O()}/>
      ${[[900, 480, 0], [1000, 560, 1], [880, 640, 2], [1040, 700, 3], [930, 760, 4], [820, 860, 0], [1080, 860, 2], [990, 840, 1], [960, 650, 3]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="17" fill="${FUN[c]}" ${O(5)}/>`).join('')}
      <path d="${star5(950, 330, 54)}" fill="#F2C230" ${O()}/>
      <g><rect x="790" y="900" width="118" height="92" fill="url(#sfDots)" ${O()}/><rect x="838" y="900" width="22" height="92" fill="#F2C230" ${O(5)}/></g>
      <g><rect x="916" y="878" width="128" height="114" fill="#F2C230" ${O()}/><rect x="969" y="878" width="22" height="114" fill="#E8453C" ${O(5)}/><rect x="916" y="924" width="128" height="20" fill="#E8453C" ${O(5)}/></g>
      <g><rect x="1052" y="922" width="96" height="70" fill="#4FA3EA" ${O()}/><rect x="1090" y="922" width="20" height="70" fill="#F2C230" ${O(5)}/></g>
      ${bowAt(849, 900, .38)}${bowAt(1100, 922, .32)}
      <g data-r="fig"></g>
      ${sparkAt(130, 330, .8, 0)}${sparkAt(560, 250, .65, .6)}${sparkAt(770, 470, .75, 1.1)}${sparkAt(110, 720, .6, .3)}${sparkAt(700, 770, .55, .9)}${sparkAt(320, 180, .5, 1.4)}
      ${snowMarkup(14, 5, { rMin: 4, rMax: 7, tMin: 10, tMax: 16, drift: 60 })}`;
    const S = refs(g);
    lightsOn(S.lights, 99); lightsOn(S.lights2, 99);
    F.anja.mount(S.fig).place(400, 1040, 490);
    return S;
  };
  SC.lake = (g, F) => {
    const id = 'sfclip' + (++UID), r = rng(21);
    let rip = '', peb = '';
    for (let i = 0; i < 14; i++) { const x = 60 + r() * 1080, y = 600 + r() * 230; rip += `<path d="M${x | 0},${y | 0} q22,-12 44,0"/>`; }
    for (let i = 0; i < 26; i++) { const x = r() * 1200, y = 900 + r() * 280; peb += `<ellipse cx="${x | 0}" cy="${y | 0}" rx="${(10 + r() * 10) | 0}" ry="${(6 + r() * 5) | 0}" fill="#D9C59C" ${O(4)}/>`; }
    g.innerHTML = `<rect width="1200" height="620" fill="#8FD3F4"/><circle cx="190" cy="170" r="78" fill="#F2C230" ${O()}/>
      <path d="M-20,620 L-20,470 C80,400 200,392 320,440 C420,380 560,360 680,430 C780,392 900,372 1000,420 C1100,400 1180,420 1220,450 L1220,620Z" fill="#3F8A63" ${O()}/>
      <rect x="-10" y="560" width="1220" height="300" fill="#1F86D6" ${O()}/>
      <g data-r="rip" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75">${rip}</g>
      <clipPath id="${id}"><rect data-r="wclip" x="-10" y="563" width="0" height="294"/></clipPath>
      <g clip-path="url(#${id})"><rect x="-10" y="560" width="420" height="300" fill="url(#sfDots)" ${O()}/>
        <rect x="186" y="560" width="40" height="300" fill="#F2C230" ${O(5)}/><rect x="-10" y="690" width="420" height="40" fill="#F2C230" ${O(5)}/></g>
      <g data-r="tape1"><rect x="-36" y="-14" width="72" height="28" fill="#F4EEDC" ${O(5)} transform="rotate(-12)"/></g>
      <g data-r="tape2"><rect x="-36" y="-14" width="72" height="28" fill="#F4EEDC" ${O(5)} transform="rotate(10)"/></g>
      <g data-r="lbow">${bowAt(0, 0, .8)}</g>
      <rect x="-10" y="860" width="1220" height="350" fill="#EADBB8" ${O()}/>${peb}
      <path d="M1118,880 L1126,600 L1152,600 L1162,880Z" fill="#8B5A2B" ${O()}/>
      <circle cx="1150" cy="470" r="165" fill="#4C9A4F" ${O()}/><circle cx="1015" cy="540" r="70" fill="#4C9A4F" ${O()}/>
      ${[[1070, 410], [1130, 520], [1190, 400], [1040, 560], [1175, 590], [1110, 340]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="16" fill="#F7D84A" ${O(5)}/>`).join('')}
      <g data-r="scraps"></g><g data-r="fig"></g><g data-r="fx"></g>`;
    const S = refs(g);
    F.shy.mount(S.fig).place(790, 1110, 520);
    return S;
  };
  SC.fest = (g, F) => {
    let bunt = '', k = 0;
    [[-20, 70, 600, 88, 58], [600, 88, 1220, 66, 58]].forEach(([x0, y0, x1, y1, sag]) => {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + 2 * sag;
      for (let i = 1; i < 9; i++) { const u = i / 9, x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1;
        bunt += `<g transform="translate(${n2(x)} ${n2(y)})"><path class="sf-flag" style="animation-delay:-${((k * .37) % 2.2).toFixed(2)}s" d="M-27,0 L27,0 L0,56Z" fill="${FUN[k++ % 5]}" ${O(5)}/></g>`; }
    });
    let pool = '';
    for (let i = 0; i < 16; i++) pool += `<g opacity="0">${NOTE(FUN[i % 5])}</g>`;
    g.innerHTML = `<rect width="1200" height="800" fill="#8FD3F4"/><circle cx="1040" cy="300" r="66" fill="#F2C230" ${O()}/>
      <rect x="-10" y="770" width="1220" height="440" fill="#86B93B" ${O()}/>
      <path d="M960,800 L995,735 L1030,800Z" fill="#4FA3EA" ${O(5)}/><path d="M1040,806 L1085,725 L1130,806Z" fill="#F08CA0" ${O(5)}/><path d="M1130,798 L1165,738 L1200,798Z" fill="#F2C230" ${O(5)}/>
      <path d="M220,430 L190,368 M220,430 L252,366 M220,430 L224,356" stroke="#141414" stroke-width="16" stroke-linecap="round"/><path d="M220,430 L190,368 M220,430 L252,366 M220,430 L224,356" stroke="#8B5A2B" stroke-width="6" stroke-linecap="round"/>
      <path d="M40,930 L220,430 L400,930Z" fill="#F5EBD3" ${O()}/>
      <path d="M126,712 L148,690 L170,712 L192,690 L214,712 L236,690 L258,712 L280,690 L302,712" fill="none" stroke="#E8453C" stroke-width="8" stroke-linejoin="round"/>
      <path d="M186,930 L220,800 L254,930Z" fill="#20203F" ${O()}/>
      <path d="M-20,70 Q290,204 600,88 Q910,193 1220,66" fill="none" stroke="#141414" stroke-width="5"/>${bunt}
      <g data-r="notesB">${pool}</g>
      <g data-r="box"><rect x="-130" y="-200" width="260" height="200" fill="url(#sfDots)" ${O()}/><rect x="-20" y="-200" width="40" height="200" fill="#F2C230" ${O(5)}/></g>
      <g data-r="lid"><rect x="-146" y="-62" width="292" height="62" rx="6" fill="url(#sfDots)" ${O()}/><rect x="-20" y="-62" width="40" height="62" fill="#F2C230" ${O(5)}/>${bowAt(0, -60, .72)}</g>
      <g data-r="fig"></g>`;
    const S = refs(g);
    S.notes = [...S.notesB.children];
    F.shy.mount(S.fig).place(470, 1050, 520);
    return S;
  };
  function auroraBand(y0, th, amp, ph) {
    const top = [], bot = [];
    for (let x = -180; x <= 1380; x += 40) { top.push([x, y0 + amp * Math.sin(x / 210 + ph)]); bot.push([x, y0 + th + amp * .8 * Math.sin(x / 210 + ph + .7)]); }
    return 'M' + top.map(p => p.map(n2).join(',')).join(' L') + ' L' + bot.reverse().map(p => p.map(n2).join(',')).join(' L') + 'Z';
  }
  SC.aurora = (g, F) => {
    const r = rng(33); let stars = '';
    for (let i = 0; i < 26; i++) stars += `<circle class="sf-tw" style="animation-delay:-${(r() * 2.4).toFixed(2)}s" cx="${(r() * 1200) | 0}" cy="${(r() * 820) | 0}" r="${(3 + r() * 3.5).toFixed(1)}" fill="${r() < .3 ? '#F2C230' : '#fff'}"/>`;
    g.innerHTML = `<rect width="1200" height="1200" fill="#18264D"/>${stars}
      <g class="sf-aur1"><path d="${auroraBand(46, 66, 34, 0)}" fill="#3FCF8E"/></g>
      <g class="sf-aur2"><path d="${auroraBand(128, 54, 28, 1.7)}" fill="#9B6DD6"/></g>
      <g class="sf-aur3"><path d="${auroraBand(196, 42, 24, 3.1)}" fill="#7BE8B4"/></g>
      <path d="M-10,900 Q300,868 600,890 T1210,880 V1210 H-10Z" fill="#fff" ${O()}/>
      ${pine(110, 912, 330)}${pine(255, 925, 220)}${pine(1000, 918, 260)}${pine(1118, 905, 340)}
      <g data-r="fig"></g><g data-r="lasso"></g>`;
    const S = refs(g);
    F.shy.mount(S.fig).place(600, 1080, 520);
    return S;
  };
  function housesMarkup() {
    const win = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FFE08A" ${O()}/><path d="M${x + w / 2},${y + 3} V${y + h - 3} M${x + 3},${y + h * .45} H${x + w - 3}" stroke="#F5F0E8" stroke-width="5"/>` +
      `<rect x="${x - 8}" y="${y + h - 2}" width="${w + 16}" height="12" rx="5" fill="#fff" ${O(5)}/>`;
    const snowLine = d => `<path d="${d}" fill="none" stroke="#141414" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
    let s = '';
    s += `<path d="M-10,1000 V300 H20 V250 H70 V200 H120 V150 H150 V110 H190 V150 H220 V200 H270 V250 H320 V300 H340 V1000Z" fill="#B8573F" ${O()}/>`;
    s += snowLine('M20,250 H70 M70,200 H120 M120,150 H150 M150,110 H190 M190,150 H220 M220,200 H270 M270,250 H320');
    s += `<path d="M146,232 V196 A24,24 0 0 1 194,196 V232Z" fill="#FFE08A" ${O()}/>`;
    for (const y of [340, 500, 660]) s += win(55, y, 80, 100) + win(205, y, 80, 100);
    s += win(50, 820, 240, 110);
    s += `<path d="M340,1000 V280 H380 C380,240 420,240 430,200 C440,150 470,140 480,110 H540 C550,140 580,150 590,200 C600,240 640,240 640,280 H680 V1000Z" fill="#E3A73B" ${O()}/>`;
    s += snowLine('M380,280 C380,240 420,240 430,200 C440,150 470,140 480,110 H540 C550,140 580,150 590,200 C600,240 640,240 640,280');
    s += `<path d="M486,222 V184 A24,24 0 0 1 534,184 V222Z" fill="#FFE08A" ${O()}/>`;
    for (const y of [320, 470]) s += win(395, y, 80, 100) + win(545, y, 80, 100);
    s += `<path d="M680,1000 V300 L850,112 L1020,300 V1000Z" fill="#6F8FA8" ${O()}/>`;
    s += snowLine('M690,296 L850,120 L1010,296');
    s += `<circle cx="850" cy="222" r="32" fill="#FFE08A" ${O()}/>`;
    for (const y of [340, 500, 660]) s += win(735, y, 80, 100) + win(885, y, 80, 100);
    s += win(720, 820, 260, 110);
    return s;
  }
  SC.street = (g, F) => {
    const r = rng(44); let stars = '';
    for (let i = 0; i < 12; i++) stars += `<circle class="sf-tw" style="animation-delay:-${(r() * 2.4).toFixed(2)}s" cx="${(r() * 1200) | 0}" cy="${(20 + r() * 200) | 0}" r="${(3 + r() * 3).toFixed(1)}" fill="#fff"/>`;
    const DOOR = 'M425,934 V706 A85,66 0 0 1 595,706 V934Z';
    g.innerHTML = `<rect width="1200" height="1200" fill="#18264D"/>${stars}<circle cx="1060" cy="440" r="150" fill="#26386A"/>
      ${housesMarkup()}
      <path d="M418,940 V700 A92,72 0 0 1 602,700 V940" fill="#C9A98A" ${O()}/>
      <path d="${DOOR}" fill="#FFE08A" ${O()}/>
      <g data-r="door"><path d="${DOOR}" fill="#e1857e" ${O()}/><rect x="448" y="760" width="50" height="70" rx="6" fill="none" stroke="#B4615C" stroke-width="5"/><rect x="522" y="760" width="50" height="70" rx="6" fill="none" stroke="#B4615C" stroke-width="5"/>
        <rect x="448" y="846" width="50" height="66" rx="6" fill="none" stroke="#B4615C" stroke-width="5"/><rect x="522" y="846" width="50" height="66" rx="6" fill="none" stroke="#B4615C" stroke-width="5"/>
        <circle cx="576" cy="840" r="8" fill="#F2C230" ${O(4)}/>
        <circle cx="510" cy="738" r="40" fill="none" stroke="#141414" stroke-width="30"/><circle cx="510" cy="738" r="40" fill="none" stroke="#2F6E4F" stroke-width="18"/>
        <circle cx="486" cy="712" r="6" fill="#E8453C"/><circle cx="540" cy="726" r="6" fill="#E8453C"/><circle cx="526" cy="772" r="6" fill="#E8453C"/>
        <path d="M510,776 L490,800 L500,802 L510,782 L520,802 L530,800Z" fill="#E8453C" ${O(4)}/><path d="M510,778 C494,760 478,772 492,784 Z M510,778 C526,760 542,772 528,784Z" fill="#E8453C" ${O(4)}/></g>
      <path data-r="wedge" d="M425,934 L595,934 L720,1200 L300,1200Z" fill="#FFE08A" opacity="0"/>
      <rect x="-10" y="1000" width="1220" height="210" fill="#fff" ${O()}/>
      <path data-r="wedge2" d="M405,1000 L615,1000 L720,1200 L300,1200Z" fill="#FFE08A" opacity="0"/>
      <rect x="375" y="978" width="270" height="22" fill="#B9B4AA" ${O(5)}/><rect x="390" y="956" width="240" height="22" fill="#B9B4AA" ${O(5)}/><rect x="405" y="934" width="210" height="22" fill="#B9B4AA" ${O(5)}/>
      <path d="M380,978 H640 M395,956 H625 M410,934 H610" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
      <g data-r="lights">${lightString([[0, 596, 340, 600, 26], [340, 600, 680, 600, 26], [680, 600, 1020, 596, 26]], 45)}</g>
      <g>
        <circle cx="80" cy="936" r="62" fill="none" stroke="#141414" stroke-width="13"/><circle cx="244" cy="936" r="62" fill="none" stroke="#141414" stroke-width="13"/>
        <circle cx="80" cy="936" r="8" fill="#141414"/><circle cx="244" cy="936" r="8" fill="#141414"/>
        <path d="M80,936 L158,936 L120,852 Z M158,936 L228,862 L120,852 M228,862 L244,936 M120,852 L112,828" fill="none" stroke="#141414" stroke-width="20" stroke-linejoin="round" stroke-linecap="round"/>
        <path d="M80,936 L158,936 L120,852 Z M158,936 L228,862 L120,852 M228,862 L244,936 M120,852 L112,828" fill="none" stroke="#3FA26B" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
        <path d="M228,862 L222,828 L252,820" fill="none" stroke="#141414" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M92,822 Q112,812 136,822" fill="#20203F" stroke="#141414" stroke-width="12" stroke-linecap="round"/>
      </g>
      <g data-r="presW"></g><g data-r="ropeW"></g><g data-r="tomato" opacity="0">${tomatoAt(935, 1012)}</g><g data-r="scraps"></g>
      <g data-r="anjaW"></g><g data-r="shyW"></g>
      <g data-r="post">
        <path d="M1034,1000 L1086,1000 L1076,958 L1044,958Z" fill="#2E3350" ${O()}/><rect x="1050" y="476" width="20" height="486" fill="#2E3350" ${O()}/>
        <path d="M1028,420 L1092,420 L1080,482 L1040,482Z" fill="#FFE08A" ${O()}/><path d="M1060,422 V480" stroke="#2E3350" stroke-width="5"/>
        <rect x="1034" y="480" width="52" height="12" rx="3" fill="#2E3350" ${O(5)}/>
        <path d="M1018,422 L1102,422 L1060,386Z" fill="#2E3350" ${O()}/><path d="M1028,414 L1060,388 L1092,414" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <g data-r="knock"></g><g data-r="fx"></g>
      ${snowMarkup(38, 7)}
      <g data-r="bigW"></g><g data-r="heart" opacity="0"><path d="${HEART}" fill="#E8453C" ${O()}/></g>`;
    const S = refs(g);
    S.pres = makeBubble(BUB.snow); S.presW.appendChild(S.pres.g);
    F.shy.mount(S.shyW).place(1060, 1000, 365);
    F.anja.mount(S.anjaW).place(510, 934, 250);
    return S;
  };
  SC.close = (g, F) => {
    g.innerHTML = `<rect width="1200" height="1200" fill="#18264D"/>
      <path d="M470,-10 L730,-10 L1010,1210 L190,1210Z" fill="#FFE08A" opacity=".2"/>
      <path d="M-10,1010 Q300,980 600,1000 T1210,995 V1210 H-10Z" fill="#fff" ${O()}/>
      <g data-r="pres" class="sf-pres" role="button" tabindex="0" aria-label="Open the present">
        <g data-r="breathe" class="sf-breathe" style="transform-origin:600px 520px"><g data-r="presW"></g></g>
        <ellipse class="sf-focus" cx="600" cy="520" rx="380" ry="300" fill="none" stroke="#FFE08A" stroke-width="5" stroke-dasharray="14 12"/>
      </g>
      <g data-r="scraps"></g>
      <g data-r="rings" opacity="0" fill="none" stroke="#fff" stroke-width="4">
        <g class="sf-ring" style="animation-delay:-.9s"><circle cx="600" cy="262" r="150"/></g><g class="sf-ring"><circle cx="600" cy="262" r="200"/></g></g>
      <g data-r="tagW"><g class="sf-swing" style="transform-origin:612px 270px">
        <path d="M612,270 Q660,300 676,336" fill="none" stroke="#141414" stroke-width="4"/>
        <g transform="rotate(9 820 380)"><path d="M664,340 L700,318 H980 V444 H700 L664,422Z" fill="#F7EEDC" ${O()}/><circle cx="694" cy="381" r="9" fill="#18264D" ${O(4)}/>
        <text x="840" y="394" text-anchor="middle" class="sf-fh" font-size="38" fill="#20203F">for ${esc(FILM.recipient)}</text></g></g></g>
      ${snowMarkup(36, 9)}
      <g data-r="hint" opacity="0"><text x="600" y="1128" text-anchor="middle" class="sf-fm" font-size="40" letter-spacing="12" fill="#20203F">TAP THE BOW</text></g>`;
    const S = refs(g);
    S.bub = makeBubble(BUB.close).state(1, 1, 1, 1); S.presW.appendChild(S.bub.g);
    return S;
  };
  SC.road = (g, F) => {
    const r = rng(55); let det = '';
    for (let i = 0; i < 18; i++) { const x = i * 140 + r() * 60, y = 820 + r() * 360; det += `<path d="M${x | 0},${y | 0} q16,-10 32,0 q16,-10 32,0" fill="none" stroke="#C9D7E3" stroke-width="6" stroke-linecap="round"/>`; }
    let fp = '';
    for (let i = 0; i < 16; i++) fp += `<ellipse rx="16" ry="7" fill="#C9D7E3" opacity="0"/>`;
    g.innerHTML = `<rect width="1200" height="780" fill="#CFE6F5"/>
      <g data-r="hills"><path d="M-40,780 L-40,690 C80,640 200,630 330,668 C460,620 600,612 740,660 C860,628 1000,620 1120,656 C1220,630 1320,640 1440,672 L1440,780Z" fill="#EAF3F9" ${O()}/></g>
      <g data-r="far" opacity="0" stroke="#141414" stroke-linejoin="round">
        <path d="M0,1000 V300 H20 V250 H70 V200 H120 V150 H150 V110 H190 V150 H220 V200 H270 V250 H320 V300 H340 V1000Z" fill="#B8573F"/>
        <path d="M340,1000 V280 H380 C380,240 420,240 430,200 C440,150 470,140 480,110 H540 C550,140 580,150 590,200 C600,240 640,240 640,280 H680 V1000Z" fill="#E3A73B"/>
        <path d="M680,1000 V300 L850,112 L1020,300 V1000Z" fill="#6F8FA8"/>
        ${[[60, 360], [210, 360], [60, 560], [210, 560], [400, 340], [550, 340], [400, 540], [550, 540], [740, 360], [890, 360], [740, 560], [890, 560], [60, 760], [210, 760], [460, 760], [740, 760], [890, 760]].map(([x, y]) => `<rect x="${x}" y="${y}" width="70" height="110" fill="#F7F3EA"/>`).join('')}
      </g>
      <rect x="-10" y="780" width="1220" height="430" fill="#fff" ${O()}/>
      <g data-r="det">${det}</g>
      <g data-r="pines">${pine(40, 820, 210)}${pine(190, 812, 150)}${pine(320, 826, 190)}${pine(560, 812, 140)}${pine(760, 822, 170)}</g>
      <g data-r="fp">${fp}</g>
      <g data-r="ropeW"></g><g data-r="bubO"><g data-r="bubW"></g></g>
      <g data-r="fig"></g>
      ${snowMarkup(36, 3)}`;
    const S = refs(g);
    S.fps = [...S.fp.children];
    S.bub = makeBubble(BUB.rib).state(1, 1, 1, 1); S.bubW.appendChild(S.bub.g);
    F.shy.mount(S.fig).place(680, 1090, 520);
    return S;
  };

  /* ---------- Karten über die ganze Seite: Ticket, Titel, Ende ---------- */
  const CARDS = {};
  const div = (cls, html) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; return d; };
  const px = (el, o) => { for (const k in o) el.style[k] = typeof o[k] === 'number' ? n2(o[k]) + 'px' : o[k]; };
  CARDS.start = F => {
    const el = div('sf-card sf-start', `
      <div class="sf-lbls sf-cap"><span>A ${esc(FILM.recipient)} film</span><span>${esc(FILM.ticketLabel)}</span></div>
      <button class="sf-ticket" type="button" aria-label="Admit one: ${esc(FILM.recipient)}. Tap the ticket to begin."><span class="sf-tk"><svg viewBox="-10 -10 1080 460" aria-hidden="true" focusable="false">${ticketInner()}</svg></span></button>
      <svg class="sf-sshy" viewBox="0 0 460 720" aria-hidden="true" focusable="false"></svg>
      <p class="sf-sline sf-fade" aria-live="polite"><em>This time, Little Mr. Shy bought the right ticket.</em></p>
      <div class="sf-tapw sf-fade"><div class="sf-tap sf-cap">Tap the ticket to begin</div></div>`);
    const C = { el, lbls: el.querySelector('.sf-lbls'), btn: el.querySelector('.sf-ticket'), tk: el.querySelector('.sf-tk'), svg: el.querySelector('.sf-sshy'),
      line: el.querySelector('.sf-sline'), tap: el.querySelector('.sf-tapw'), tore: null };
    Object.assign(C, refs(C.tk));
    F.shy.mount(C.svg).place(230, 700, 640);
    F.shy.shy = true;
    C.btn.addEventListener('click', () => {
      if (C.tore != null || !F.isStart() || !F.isActive()) return;
      C.tore = F.t; F.shy.play('wave1'); C.tk.style.animationPlayState = 'paused';
      F.focus(); F.unlockVoice(); F.sfx('tear'); F.onStart();
    });
    C.layout = (W, H, wide, ins = {}) => {
      const m = Math.min(W, H), cap = Math.max(8, m * .026);
      if (wide) { px(C.lbls, { left: W * .045, right: W * .045, top: m * .05, fontSize: cap, flexDirection: 'row', alignItems: 'stretch', gap: '1em' }); }
      else {   // tall: the two labels stacked in the middle, clear of any buttons in the corners
        px(C.lbls, { left: Math.max(W * .045, ins.l || 0), right: Math.max(W * .045, ins.r || 0), top: ins.top ? Math.max(4, (ins.top - cap * 2.9) / 2) : m * .05,
          fontSize: cap, flexDirection: 'column', alignItems: 'center', gap: '.5em' });
      }
      const tw = wide ? Math.min(W * .5, H * .88) : W * .58, th = tw * 460 / 1080, sh = th * 1.62, sw = sh * 460 / 720, gap = tw * .02;
      const gx = (W - (tw + gap + sw)) / 2, cy = H * (wide ? .45 : .42);
      px(C.btn, { left: gx, top: cy - th / 2, width: tw });
      px(C.svg, { left: gx + tw + gap, top: cy + th / 2 + th * .12 - sh, width: sw, height: sh });
      const lf = wide ? m * .042 : W * .052;
      if (wide) px(C.line, { left: gx - tw * .1, width: tw * 1.2, top: cy + th / 2 + Math.max(th * .28, lf), fontSize: lf });
      else px(C.line, { left: W * .065, width: W * .87, top: cy + th / 2 + Math.max(th * .28, lf), fontSize: lf });
      px(C.tap, { left: 0, right: 0, bottom: m * .065, fontSize: cap });
    };
    return C;
  };
  CARDS.title = F => {
    const el = div('sf-card sf-titlec', `<div class="sf-tcard"><svg viewBox="0 0 1200 1200" aria-label="Little Mr. Shy — and the Christmas Present" role="img">
      <rect width="1200" height="1200" fill="#2F6E4F"/><rect x="38" y="38" width="1124" height="1124" rx="48" fill="none" stroke="#F5F0E8" stroke-width="6"/>
      ${snowMarkup(16, 13, { color: '#F5F0E8', rMin: 5, rMax: 9, tMin: 11, tMax: 17, drift: 50 })}
      <g data-r="t1"><text x="600" y="268" text-anchor="middle" class="sf-fa" font-size="166" fill="#F5F0E8" letter-spacing="3">LITTLE MR. SHY</text></g>
      <g data-r="t2"><text x="600" y="370" text-anchor="middle" class="sf-fb" font-size="60" font-style="italic" fill="#F5F0E8">and the Christmas Present</text></g>
      <g class="sf-fl8"><g data-r="bubW"></g></g><g data-r="fig"></g></svg></div>`);
    const C = { el, card: el.querySelector('.sf-tcard') };
    Object.assign(C, refs(el));
    C.bub = makeBubble(BUB.title).state(1, 1, 1, 1); C.bubW.appendChild(C.bub.g);
    F.shy.mount(C.fig).place(400, 1115, 540);
    C.layout = (W, H, wide) => { const s = wide ? Math.min(W, H) * .86 : Math.min(W * .9, H * .8); px(C.card, { left: (W - s) / 2, top: (H - s) / 2, width: s, height: s }); };
    return C;
  };
  CARDS.end = F => {
    const el = div('sf-card sf-endc', `
      <div class="sf-etext" aria-live="polite"><div class="sf-e1">Merry Christmas,</div><div class="sf-e2">${esc(FILM.recipient)}.</div></div>
      <button class="sf-again sf-cap sf-fade" type="button">Watch again</button>
      <svg class="sf-efig" viewBox="0 0 1000 800" focusable="false"><g data-r="fig" aria-hidden="true"></g><g data-r="heart" opacity="0" aria-hidden="true"><path d="${HEART}" fill="#E8453C" ${O()}/></g>
        <g class="sf-tap" data-r="tapShy" role="button" tabindex="-1" aria-label="Little Mr. Shy"><rect x="160" y="200" width="340" height="575" rx="60" fill="#fff" fill-opacity="0"/><rect class="sf-focus" x="160" y="200" width="340" height="575" rx="60" fill="none" stroke="#20203F" stroke-width="4" stroke-dasharray="14 12"/></g>
        <g class="sf-tap" data-r="tapAnja" role="button" tabindex="-1" aria-label="${esc(FILM.recipient)}: sunglasses" aria-pressed="false"><rect x="560" y="355" width="340" height="420" rx="60" fill="#fff" fill-opacity="0"/><rect class="sf-focus" x="560" y="355" width="340" height="420" rx="60" fill="none" stroke="#20203F" stroke-width="4" stroke-dasharray="14 12"/></g></svg>
      <div class="sf-foot sf-cap"><span class="sf-fl sf-fade">The ${esc(FILM.recipient)} series</span><span class="sf-fr"><span class="sf-fade">To be continued</span><span class="sf-d">.</span><span class="sf-d">.</span><span class="sf-d">.</span></span></div>`);
    const C = { el, text: el.querySelector('.sf-etext'), e1: el.querySelector('.sf-e1'), e2: el.querySelector('.sf-e2'), again: el.querySelector('.sf-again'),
      svg: el.querySelector('.sf-efig'), foot: el.querySelector('.sf-foot'), fl: el.querySelector('.sf-fl'), fr: el.querySelector('.sf-fr .sf-fade'), dots: [...el.querySelectorAll('.sf-d')] };
    Object.assign(C, refs(C.svg));
    F.shy.mount(C.fig).place(1500, 760, 560); F.anja.mount(C.fig).place(1820, 760, 384);
    C.again.addEventListener('click', () => { if (F.isActive()) { F.onStart(); F.go(1); } });
    // once both stand still: a tap on Shy rocks his moustache, a tap on Anja slides her sunglasses down (and up again)
    const taps = {
      tapShy() { F.shy.play('wiggle'); F.sfx('boing', .6); },
      tapAnja() { const on = F.anja.propOn = !F.anja.propOn; C.tapAnja.setAttribute('aria-pressed', String(on)); if (on) F.sfx('slide'); else F.sfx('swish', .5, true); }
    };
    for (const k in taps) {
      const g = C[k], fire = () => { if (C.ready && F.isActive()) taps[k](); };
      g.addEventListener('click', fire);
      g.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return; e.preventDefault(); e.stopPropagation(); fire(); });
    }
    C.layout = (W, H, wide, ins = {}) => {
      const m = Math.min(W, H), cap = Math.max(8, m * .026);
      const fs = wide ? Math.min(W * .08, H * .14) : W * .118, top = wide ? H * .12 : Math.max(H * .09, (ins.top || 0) + 8);
      px(C.text, { left: W * .07, top, fontSize: fs });
      px(C.again, { left: W * .07, top: top + fs * 2.3, fontSize: Math.max(9, cap * 1.1) });
      if (wide) { const h = H * .64, w = h * 1.25; px(C.svg, { width: w, height: h, left: W - W * .04 - w, top: H - H * .1 - h }); }
      else { const w = W * .92, h = w * .8; px(C.svg, { width: w, height: h, left: W * .04, top: H - H * .085 - h }); }
      px(C.foot, { left: W * .045, right: W * .045, bottom: m * .045, fontSize: cap });
    };
    return C;
  };

  /* ---------- die Seiten ---------- */
  function walkX(t, t0, t1, x0, x1, pw = 1.6) { const k = prog(t, t0, t1 - t0); return lerp(x0, x1, 1 - Math.pow(1 - k, pw)); }
  function sweat(F, parent, pp, n = 2) {
    const s = pp.k * .9;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, [x0, y0] = pp.toStage(side < 0 ? 78 : 430, 120 + i * 14);
      const el = mk('g', {}, parent); el.innerHTML = `<path d="${DROP}" fill="#9FD8F5" ${O(6 / s)}/>`;
      F.fx(.8, a => {
        const k = a / .8;
        tf(el, `translate(${n2(x0 + side * 110 * s * k)} ${n2(y0 - 70 * s * k + 220 * s * k * k)}) rotate(${n2(side * 40 * k)}) scale(${n2(s)})`);
        op(el, 1 - smooth(.6, 1, k));
        if (k >= 1) el.remove();
      });
    }
  }
  function sparkles(F, parent, pts, s = .7) {
    pts.forEach(([x, y], i) => {
      const el = mk('g', {}, parent); el.innerHTML = `<path d="${SPARK}" fill="#F2C230" ${O(5 / s)}/>`;
      F.fx(.75, a => { const k = clamp((a - i * .06) / .6, 0, 1); tf(el, `translate(${x} ${y}) scale(${n4(Math.max(.001, s * Math.sin(Math.PI * k)))}) rotate(${n2(90 * k)})`); if (a >= .75) el.remove(); });
    });
  }
  const FLOOR = {
    tube: [800, 968, -4, () => tubeH(220, 46, 6)],
    s1: [640, 1000, 12, () => scrap(0, 0, 0)], s2: [1010, 986, -20, () => scrap(0, 0, 0)], s3: [1135, 1012, 35, () => scrap(0, 0, 0, .9)],
    curl: [950, 962, 0, () => ribbon(CURL, 9)],
    scis: [650, 1046, 0, () => scissors()], pen: [925, 1044, -6, () => pencil(190, 6)]
  };
  function floorSet(S, keys, dropAt) {
    S.floor.textContent = ''; S.fl = [];
    keys.forEach((k, i) => {
      const [x, y, r, m] = FLOOR[k], g = mk('g', {}, S.floor);
      g.innerHTML = m(); S.fl.push({ g, x, y, r, i, k });
      tf(g, `translate(${x} ${y}) rotate(${r})`);
    });
    S.flDrop = dropAt;
  }
  function floorTick(S, t, mode) {
    if (S.flDrop == null) return;
    for (const f of S.fl) {
      const k = prog(t, S.flDrop + f.i * .07, mode === 'pop' ? .35 : .8);
      if (mode === 'pop') { const s = pop(k, 1.2); tf(f.g, `translate(${f.x} ${f.y}) rotate(${f.r}) scale(${n4(Math.max(.001, s))})`); op(f.g, k > 0 ? 1 : 0); }
      else { const e = 1 - Math.pow(1 - k, 2), b = k < 1 ? Math.abs(Math.sin(k * Math.PI * 2.2)) * (1 - k) * 18 : 0;
        tf(f.g, `translate(${n2(f.x + (1 - e) * 30)} ${n2(f.y - (1 - e) * 520 - b)}) rotate(${n2(f.r + (1 - e) * 140)})`); op(f.g, k > 0 ? 1 : 0); }
    }
  }
  function white(S, F, { bubble = true, floor = [] } = {}) {
    F.shy.reset().place(340, 1000, 680);
    S.bubO.style.display = bubble ? '' : 'none';
    tf(S.bub.g, ''); S.bub.txt.textContent = ''; S.bub.state(0, 0, 0, 0);
    S.front.textContent = ''; S.fx.textContent = ''; op(S.speed, 0);
    floorSet(S, floor, null);
  }
  const PEN_L = 240, PEN_A = 41;
  const penMarkup = sw => `<g transform="translate(407 509) rotate(${PEN_A})"><g data-r="penR">${pencil(PEN_L, sw)}<g data-r="scr" opacity="0" stroke="#141414" stroke-width="${n2(sw)}" stroke-linecap="round"><path d="M${PEN_L + 18},-34 l22,-14 M${PEN_L + 30},6 l26,-4"/></g></g></g>`;
  function streetBase(S, F) {
    S.door.style.display = ''; op(S.door, 1); tf(S.door, ''); op(S.wedge, 0); op(S.wedge2, 0); op(S.tomato, 0); tf(S.tomato, ''); op(S.heart, 0);
    S.knock.textContent = ''; op(S.knock, 1); S.fx.textContent = ''; S.scraps.textContent = ''; S.bigW.textContent = ''; S.ropeW.textContent = '';
    S.pres.state(1, 1, 1, 1).set(BUB.snow); tf(S.pres.g, ''); S.presW.style.display = '';
    lightsOn(S.lights, 0);
  }

  const PAGES = [
    { card: 'start', wait: true,
      tick(t, dt, C, F) {
        if (t >= .8) C.line.classList.add('on');
        if (t >= 2) C.tap.classList.add('on');
        if (C.tore == null) return;
        const a = t - C.tore, R = F.R, ks = prog(a, 0, .45), km = prog(a, .1, .5);
        if (F.at(C.tore + .12)) F.sfx('whoosh', .8);
        tf(C.stub, R ? '' : `translate(0 ${n2(eio(ks) * 40 * 1080 / Math.max(1, C.btn.offsetWidth))}) rotate(${n2(-14 * eio(ks))} 250 0)`); op(C.stub, 1 - ks);
        C.btn.style.transform = R ? '' : `translateY(${n2(-ein(km) * (F.H() + 200))}px)`; C.btn.style.opacity = R ? 1 - km : 1 - smooth(.7, 1, km);
        C.tap.style.opacity = 1 - ks;
        if (a >= 1.05 && !C.done) { C.done = true; F.go(1, true); }
      } },
    { card: 'title', len: 3.5,
      tick(t, dt, C, F) {
        const R = F.R, k = prog(t, 0, .4);
        if (F.at(.2)) F.sfx('thump', .7);
        if (F.at(.5)) F.sfx('thump', .45);
        if (F.at(.8)) F.sfx('chime');
        C.card.style.transform = R ? '' : `scale(${n4(.92 + .08 * eout(k))})`;
        [[C.t1, .2], [C.t2, .5]].forEach(([el, t0]) => { const q = prog(t, t0, .4); tf(el, R ? '' : `translate(0 ${n2(-60 * (1 - eout(q)))})`); op(el, q); });
      } },
    { n: 1, scene: 'white', len: 7, narr: [[.5, 'Little Mr. Shy was very good at some things.'], [3.6, 'Presents were not one of them.']],
      enter(S, F) { white(S, F); },
      tick(t, dt, S, F) { if (F.at(3.6)) { F.shy.play('shy'); F.sfx('shy'); } } },
    { n: 2, scene: 'indoor', len: 7.5, narr: [[.5, 'And that was a problem. Because Little Miss Anja loved Christmas more than almost *anything* in the world.']],
      enter(S, F) { F.anja.reset().place(400, 1040, 490); F.anja.dancing = !F.R; },
      tick(t, dt, S, F) { if (F.at(.3)) F.sfx('chime'); } },
    { n: 3, scene: 'white', len: 7.5, narr: [[.5, 'So this year, Little Mr. Shy made up his mind.'], [3.3, 'He would give her the very best thing he had.']],
      enter(S, F) {
        white(S, F, { bubble: false });
        const shy = F.shy;
        shy.hold('R', `<g transform="translate(395 470)">${paperRoll(330, 66, 6 / shy.k)}</g>`, true);
        S.trail = shy.hold('L', '<g></g>').firstChild;
        shy.place(F.R ? 600 : -270, 1000); shy.walking = !F.R;
      },
      tick(t, dt, S, F) {
        const shy = F.shy, R = F.R;
        let x = 600;
        if (!R) { const q = prog(t, 5.8, 1.7); x = t < 2 ? walkX(t, 0, 2, -270, 600) : t < 5.8 ? 600 : lerp(600, 1520, ein(q) * .6 + q * .4); shy.walking = t < 1.85 || t >= 5.8; }
        else { shy.ex.op = 1 - prog(t, 5.8, .5); }
        shy.place(x, 1000);
        if (F.at(5)) { shy.play('nod'); F.sfx('boop'); }
        const wv = shy.walk.amt, ph = F.gnow / 1000 * 7;
        let d = 'M93,507';
        for (let i = 1; i <= 6; i++) { const u = i / 6; d += ` L${n2(93 - 470 * u)},${n2(507 + 150 * u + Math.sin(ph - u * 6) * (14 + 30 * u) * (.35 + .65 * wv))}`; }
        S.trail.innerHTML = ribbon(d, 12 / shy.k, 12 / shy.k);
        tf(S.speed, `translate(${n2(x - 520)} 560)`); op(S.speed, R ? 0 : wv * .9);
      } },
    { n: 4, scene: 'lake', len: 7.5, narr: [[.4, 'First, he tried to wrap the lake.'], [3.7, 'There was not enough paper.']],
      enter(S, F) {
        const shy = F.shy; shy.reset().place(790, 1110, 520);
        S.sw = 6 / shy.k;
        S.roll = shy.hold('L', `<g transform="translate(93 507) rotate(164)">${tubeH(300, 34, S.sw)}<g></g></g>`);
        S.rollG = S.roll.firstChild; S.paperL = S.rollG.lastChild; S.scraps.textContent = ''; S.fx.textContent = '';
        S.wclip.setAttribute('width', 0);
        [S.tape1, S.tape2, S.lbow].forEach(e => op(e, 0));
      },
      tick(t, dt, S, F) {
        const shy = F.shy, k = prog(t, .8, 1.8), e = F.R ? (t >= .8 ? 1 : 0) : 1 - Math.pow(1 - k, 2.4);
        if (F.at(.8)) F.sfx('rustle', 1.8);
        if (F.at(2.7) || F.at(2.9)) F.sfx('tape');
        if (F.at(3.1)) F.sfx('pop');
        if (F.at(3.45)) F.sfx('drip');
        S.wclip.setAttribute('width', n2(e * 420));
        const d = lerp(78, 34, e);
        S.paperL.innerHTML = d > 35 ? `<rect x="-140" y="${n2(-d / 2)}" width="280" height="${n2(d)}" rx="6" fill="url(#sfDots)" ${O(S.sw)}/><ellipse cx="140" cy="0" rx="${n2(d * .3)}" ry="${n2(d / 2)}" fill="#F3E9D6" ${O(S.sw)}/>` : '';
        tf(S.rip, `translate(${n2(F.R ? 0 : t * 14)} 0)`);
        [[S.tape1, 2.7, 410, 622], [S.tape2, 2.9, 410, 800]].forEach(([el, t0, x, y]) => { const q = prog(t, t0, .25); op(el, q > 0 ? 1 : 0); tf(el, `translate(${x} ${y}) scale(${n4(Math.max(.001, pop(q, 1.2)))})`); });
        { const q = prog(t, 3.1, .3); op(S.lbow, q > 0 ? 1 : 0); tf(S.lbow, `translate(206 708) scale(${n4(Math.max(.001, pop(q, 1.15)))})`); }
        const lq = eio(prog(t, 3.3, .35));   // he lifts the bare tube: it swings out of his hand and points up
        shy.pose.L = lerp(0, 112, lq);
        tf(S.rollG, `translate(93 507) rotate(${n2(lerp(164, 128, lq))}) translate(${n2(130 * lq)} 0)`);
        if (F.at(3.3)) {
          sweat(F, S.fx, shy); F.sfx('uhoh');
          const [hx, hy] = shy.hand('L');
          for (let i = 0; i < 4; i++) {
            const el = mk('g', {}, S.scraps); el.innerHTML = scrap(0, 0, 0, .55);
            const x0 = hx - 40 + i * 30, tx = hx - 120 + i * 70, ty = 1010 + (i % 2) * 40;
            F.fx(1.5, a => { const q = clamp(a / 1.4, 0, 1); tf(el, `translate(${n2(lerp(x0, tx, q) + Math.sin(a * 7 + i) * 24 * (1 - q))} ${n2(lerp(hy - 40, ty, q))}) rotate(${n2(i * 50 + a * 160 * (1 - q))})`); });
          }
        }
      } },
    { n: 5, scene: 'fest', len: 7, narr: [[.4, 'Then he tried to wrap the festival.'], [3.5, 'It would not keep still.']],
      enter(S, F) { const shy = F.shy; shy.reset().place(470, 1050, 520); shy.pose.R = 70; shy.pose.L = 30; shy.ex.rot = 6; shy.wrapTf(); },
      tick(t, dt, S, F) {
        const shy = F.shy, R = F.R;
        const box = tt => { if (R || tt < .8) return { y: 0, r: 0 }; const ph = (tt - .8) / .5; return { y: -34 * Math.sin(Math.PI * (ph % 1)), r: 7 * Math.sin(Math.PI * ph) }; };
        const b = box(t);
        if (!R) for (let n = 1; n < 13; n++) if (F.at(.8 + n * .5)) F.sfx('hop', .6);
        for (let i = 0; i < 21; i++) if (F.at(.8 + .3 * i)) F.sfx('pluck', [84, 86, 88, 91, 93][i % 5]);
        if (F.at(3)) { F.sfx('cork'); [96, 100, 103].forEach(m => F.sfx('pluck', m)); }
        tf(S.box, `translate(810 ${n2(1010 + b.y)}) rotate(${n2(b.r)})`);
        if (t < 3) { tf(S.lid, `translate(810 ${n2(1010 + b.y)}) rotate(${n2(b.r)}) translate(0 -200)`); op(S.lid, 1); }
        else {
          const q = prog(t, 3, 1);
          if (R) { tf(S.lid, 'translate(1075 1030) rotate(18)'); op(S.lid, q); }
          else tf(S.lid, `translate(${n2(lerp(810, 1075, q))} ${n2(lerp(810, 1030, q) - 380 * Math.sin(Math.PI * q))}) rotate(${n2(360 * eio(q) + 18 * q)})`);
        }
        if (t < 3) { shy.pose.R = 70 + (-b.y) * .3; shy.pose.L = 30; shy.ex.rot = 6; shy.ex.dx = 0; }
        else { const q = prog(t, 3, .35); shy.pose.L = 115; shy.pose.R = 88; shy.ex.dx = -70 * (R ? 1 : eout(q)); shy.ex.rot = q < 1 ? lerp(6, -7, eout(q)) : -7 + 4 * prog(t, 3.35, .6); }
        shy.wrapTf();
        const sp = [];
        for (let i = 0; i < 21; i++) sp.push({ s: .8 + .3 * i, i });
        for (let j = 0; j < 6; j++) sp.push({ s: 3, i: 30 + j, burst: j });
        let used = 0;
        for (const n of sp) {
          const a = t - n.s, life = n.burst != null ? 1.4 : 1.6;
          if (a < 0 || a > life || used >= S.notes.length) continue;
          const el = S.notes[used++], bs = box(n.s), side = n.i % 2 ? 1 : -1;
          let x, y;
          if (n.burst != null) { const ang = (-90 + (n.burst - 2.5) * 24) * Math.PI / 180, v = 520; x = 810 + Math.cos(ang) * v * a; y = 790 + bs.y + Math.sin(ang) * v * a + 260 * a * a; }
          else if (n.s < 3) { x = 810 + side * (150 + 40 * a) + 22 * Math.sin(a * 5 + n.i); y = 880 + bs.y - 300 * (a / 1.6); }
          else { x = 810 + side * 30 * a + 26 * Math.sin(a * 5 + n.i); y = 790 + bs.y - 300 * (a / 1.6); }
          if (R) { x = 810 + side * 170; y = 780 - (n.i % 3) * 60; }
          op(el, (1 - smooth(life * .55, life, a)) * smooth(0, .12, a)); tf(el, `translate(${n2(x)} ${n2(y)}) rotate(${n2(Math.sin(a * 4 + n.i) * 14)})`);
        }
        for (; used < S.notes.length; used++) op(S.notes[used], 0);
      } },
    { n: 6, scene: 'aurora', len: 7.5, narr: [[.4, 'Then he tried to wrap the northern lights.'], [3.8, 'They would not come down.']],
      enter(S, F) {
        const shy = F.shy; shy.reset().place(600, 1080, 520);
        shy.hold('R', `<g transform="translate(395 470)">${paperRoll(330, 66, 6 / shy.k)}</g>`, true);
        S.lasso.textContent = '';
      },
      tick(t, dt, S, F) {
        const shy = F.shy, R = F.R;
        shy.pose.L = t < 4 ? lerp(0, 124, eio(prog(t, 1, .4))) : lerp(124, 40, eio(prog(t, 4, .6)));
        const [hx, hy] = shy.hand('L'), head = shy.toStage(253, 96);
        let cx, cy, rx, ry;
        if (t < 1.4) { cx = hx - 10; cy = hy - 40; rx = 30; ry = 12; }
        else if (t < 2) { const q = R ? 1 : eout(prog(t, 1.4, .6)); cx = lerp(hx - 10, 420, q); cy = lerp(hy - 40, 490, q); rx = lerp(30, 80, q); ry = lerp(12, 28, q); }
        else if (t < 2.6) { cx = 420; cy = 490 + (R ? 0 : Math.sin((t - 2) * 6) * 5); rx = 80; ry = 28; }
        else { const q = R ? 1 : prog(t, 2.6, .8); cx = lerp(420, head[0], eio(q)); cy = lerp(490, head[1] + 14, q * q); rx = lerp(80, 185, q); ry = lerp(28, 34, q); }
        if (F.at(1)) F.sfx('swish', 1, true);
        if (F.at(1.4)) F.sfx('swish', .6, true);
        if (F.at(2.6)) F.sfx('slide');
        if (F.at(3.4)) { shy.blink(); F.sfx('tink'); }
        if (t < 1.05) { S.lasso.textContent = ''; return; }
        const ex = cx, ey = cy + ry, mx = (hx + ex) / 2 - 40, my = Math.max(hy, ey) + 50;
        S.lasso.innerHTML = ribbon(`M${n2(hx)},${n2(hy)} Q${n2(mx)},${n2(my)} ${n2(ex)},${n2(ey)}`, 9) +
          ribbon(`M${n2(cx - rx)},${n2(cy)} a${n2(rx)},${n2(ry)} 0 1 0 ${n2(2 * rx)},0 a${n2(rx)},${n2(ry)} 0 1 0 ${n2(-2 * rx)},0`, 9);
      } },
    { n: 7, scene: 'white', len: 9, narr: [[.4, 'The trouble, you see, was that all the best things were far *too* big.'], [4.8, 'That only left the very smallest thing he had.']],
      enter(S, F) { white(S, F, { floor: ['tube', 's1', 's2', 's3', 'curl'] }); S.flDrop = 0; S.fl.forEach(f => op(f.g, 0)); },
      tick(t, dt, S, F) {
        floorTick(S, t);
        S.fl.forEach(f => { if (F.at(f.i * .07 + .8)) F.sfx('thump', .22); });
        if (F.at(4.6)) F.sfx('boing', .7);
        const q = prog(t, 4.6, .45), s = q > 0 && q < 1 ? 1 + .06 * Math.sin(Math.PI * q) : 1;
        tf(S.bub.g, s !== 1 ? `translate(850 300) scale(${n4(s)}) translate(-850 -300)` : '');
      } },
    { n: 8, scene: 'white', len: 7.5, narr: [[.4, 'He had been carrying it around ever since the cinema — and had never once managed to hand it over.']],
      enter(S, F) {
        white(S, F, { floor: ['tube', 's1', 's2', 's3', 'curl'] });
        S.tk = mk('g', { opacity: 0, transform: 'translate(850 300) rotate(-6) scale(.3) translate(-530 -220)' }, S.bub.txt); S.tk.innerHTML = ticketInner();
      },
      tick(t, dt, S, F) {
        op(S.tk, .35 * (t < 2.2 ? smooth(1, 2.2, t) : 1 - smooth(2.2, 3.5, t)));
        if (F.at(4.8)) { F.shy.play('shywig'); F.sfx('shy'); }
      } },
    { n: 9, scene: 'white', len: 7, narr: [[.4, 'He opened his mouth to say it.'], [3.3, '“Hhh,” said Little Mr. Shy.']],
      enter(S, F) {
        white(S, F, { floor: ['tube', 's1', 's2', 's3', 'curl'] });
        S.letters = [];
        const fs = 170, chars = ['H', 'h', 'h', '.'], g = mk('g', { class: 'sf-fh', 'font-size': fs, fill: '#20203F' }, S.bub.txt);
        const w = F.measure(chars.join(''), fs, 'sf-fh') || 300;
        let x = 850 - w / 2;
        for (const c of chars) {
          const cw = F.measure(c, fs, 'sf-fh') || w / 4, el = mk('text', { x: n2(x), y: 352, opacity: 0 }, g);
          el.textContent = c; S.letters.push({ el, cx: x + cw / 2 }); x += cw;
        }
        S.lg = g;
      },
      tick(t, dt, S, F) {
        const shy = F.shy, R = F.R;
        const b = R ? 0 : (t < 2.6 ? eio(prog(t, .8, 1)) : 1 - eio(prog(t, 2.6, .6)));
        shy.ex.sy = 1 + .05 * b; shy.ex.rot = -2 * b; shy.wrapTf();
        if (F.at(.8)) F.sfx('breath');
        if (F.at(5.6)) F.sfx('slide');
        S.letters.forEach((l, i) => { if (F.at(2.4 + i * .14)) F.sfx('blip', [76, 79, 83, 88][i] || 88); });
        S.letters.forEach((l, i) => { const q = prog(t, 2.4 + i * .14, .26), s = pop(q, 1.18); op(l.el, q > 0 ? 1 : 0);
          tf(l.el, R ? '' : `translate(${n2(l.cx)} 300) scale(${n4(Math.max(.001, s))}) translate(${n2(-l.cx)} -300)`); });
        const q = prog(t, 5.6, .7); tf(S.lg, q > 0 ? `translate(0 ${n2(eio(q) * 150)})` : ''); op(S.lg, 1 - q);
        if (F.at(2.9)) { shy.shy = true; sweat(F, S.fx, shy); F.sfx('shy'); }
        if (F.at(3.05)) F.sfx('drip');
      } },
    { n: 10, scene: 'white', len: 9.5, narr: [[.4, 'But Little Mr. Shy, you will remember, liked to enjoy *every single* word.'], [4.2, 'So he took his time, and chose them'], [5.6, 'very…', 1], [6.6, 'very…', 1], [7.6, 'slowly.', 1]],
      enter(S, F) {
        white(S, F, { floor: ['tube', 's1', 's2', 's3', 'curl'] });
        S.bub.state(0, 0, 0, 0, true);
        S.two = S.bub.coverFor(BUB.head.cy - BUB.head.ry + 2 * BUB.head.ry / 3);
        const pen = F.shy.hold('R', penMarkup(6 / F.shy.k));
        S.penR = pen.querySelector('[data-r="penR"]'); S.scr = pen.querySelector('[data-r="scr"]');
        S.snail = mk('g', { transform: 'translate(-120 1012)' }, S.front);
        S.snail.innerHTML = `<path d="M-74,0 Q-84,-14 -62,-18 L40,-18 Q68,-18 72,-40 L86,-40 Q92,-8 70,0Z" fill="#D9C9A0" ${O()}/>
          <path d="M70,-38 L62,-74 M82,-38 L90,-72" stroke="#141414" stroke-width="6" stroke-linecap="round"/><circle cx="62" cy="-76" r="7" fill="#141414"/><circle cx="90" cy="-74" r="7" fill="#141414"/>
          <circle cx="0" cy="-50" r="44" fill="#F0883E" ${O()}/><path d="M0,-50 m-6,0 a6,6 0 1 1 12,0 a13,13 0 1 1 -24,2 a22,22 0 1 1 40,-6" fill="none" stroke="#141414" stroke-width="6" stroke-linecap="round"/>`;
      },
      tick(t, dt, S, F) {
        const shy = F.shy;
        if (F.at(.6)) F.sfx('swish', .8, true);
        [2.2, 4.8, 6.8].forEach(x => { if (F.at(x)) F.sfx('scribble', .8); });
        S.bub.cover = S.two * (F.R ? (t >= .6 ? 1 : 0) : eout(prog(t, .6, .8))); S.bub.draw();
        tf(S.snail, `translate(${n2(lerp(-120, 1300, prog(t, .8, 8.5)))} ${n2(1012 - (F.R ? 0 : Math.abs(Math.sin(t * 5)) * 3))})`);
        shy.pose.R = t < 8.2 ? lerp(0, 88, eio(prog(t, 1.6, .4))) : lerp(88, 0, eio(prog(t, 8.2, .5)));
        const wr = [[2.2, 3], [4.8, 5.6], [6.8, 7.6]].some(([a, b]) => t >= a && t < b);
        tf(S.penR, wr && !F.R ? `rotate(${n2(8 * Math.sin(t * Math.PI * 2 / .16))})` : '');
        op(S.scr, wr && Math.floor(t / .08) % 2 ? 1 : 0);
      } },
    { n: 11, scene: 'white', len: 7, narr: [[.4, 'Then he wrapped them up.'], [2, 'Paper.'], [3.4, 'Ribbon.', 1], [4.8, 'Bow.', 1]],
      enter(S, F) {
        white(S, F, { floor: ['tube', 's1', 's2', 's3', 'curl', 'scis', 'pen'] });
        S.fl.forEach(f => op(f.g, f.k === 'scis' || f.k === 'pen' ? 0 : 1));
        S.fl = S.fl.filter(f => f.k === 'scis' || f.k === 'pen').map((f, i) => Object.assign(f, { i })); S.flDrop = 2;
        S.two = S.bub.coverFor(BUB.head.cy - BUB.head.ry + 2 * BUB.head.ry / 3);
        S.bub.state(S.two, 0, 0, 0, true);
        S.pen = F.shy.hold('R', penMarkup(6 / F.shy.k));
      },
      tick(t, dt, S, F) {
        op(S.pen, 1 - prog(t, 0, .3));
        floorTick(S, t, 'pop');
        if (F.at(2)) { F.sfx('rustle', .45); F.sfx('swish', .7, true); }
        if (F.at(2.05) || F.at(2.12)) F.sfx('pop', .35);
        if (F.at(3.4) || F.at(3.65)) F.sfx('zip');
        const q = prog(t, 2, .45), B = S.bub;
        B.wavy = q < .999; B.cover = q <= 0 ? S.two : q < .75 ? lerp(S.two, 1.06, eout(q / .75)) : lerp(1.06, 1, eio((q - .75) / .25));
        B.kv = eio(prog(t, 3.4, .25)); B.kh = eio(prog(t, 3.65, .25)); B.bowS = pop(prog(t, 4.8, .35), 1.2);
        B.draw();
        if (F.at(4.8)) { sparkles(F, S.fx, [[720, 70], [990, 84], [850, 18]]); F.shy.shy = true; F.shy.play('hop'); F.sfx('pop'); F.sfx('chime'); }
      } },
    { n: 12, scene: 'road', len: 10, narr: [[.4, 'And off he went. He walked and walked and walked.'], [4.6, 'All the way to a city of canals and bicycles — and one particular door.']],
      enter(S, F) { const shy = F.shy; shy.reset().place(680, 1090, 520); shy.walking = !F.R; shy.pose.L = 70; op(S.far, 0); },
      tick(t, dt, S, F) {
        if (S.key !== 'road') return;
        const shy = F.shy, R = F.R, v = R ? 0 : 1;
        tf(S.hills, `translate(${n2(-8 * t * v)} 0)`); tf(S.pines, `translate(${n2(-60 * t * v)} 0)`);
        tf(S.det, `translate(${n2(-((140 * t * v) % 1260))} 0)`);
        const step = 76 / 140;
        S.fps.forEach((el, i) => {
          const j = Math.floor(t / step) - i, x = 640 - (t - j * step) * 140 + (j % 2 ? 18 : 0);
          if (R || x < -40) { op(el, 0); return; }
          el.setAttribute('cx', n2(x)); el.setAttribute('cy', j % 2 ? 1098 : 1084); op(el, .9);
        });
        const hk = prog(t, 4.6, 4.8), hs = lerp(.3, .42, eio(hk)), hx = R ? 860 : lerp(1260, 840, eout(hk));
        tf(S.far, `translate(${n2(hx)} 780) scale(${n4(hs)}) translate(0 -1000)`); S.far.setAttribute('stroke-width', n2(6 / hs)); op(S.far, R ? hk : (hk > 0 ? 1 : 0));
        const dy = R ? 0 : -4 - 4 * Math.sin(t * Math.PI * 2 / 2.2), rot = R ? 0 : 3 * Math.sin(t * Math.PI * 2 / 2.6);
        tf(S.bubO, `translate(0 ${n2(dy)}) rotate(${n2(rot)} 428 446)`);
        const [hx2, hy2] = shy.hand('L'), tip = [428, 446 + dy];
        S.ropeW.innerHTML = ribbon(`M${n2(hx2)},${n2(hy2)} Q${n2((hx2 + tip[0]) / 2 - 30)},${n2((hy2 + tip[1]) / 2 + 30)} ${tip[0]},${n2(tip[1])}`, 7);
        if (F.at(9.4)) { F.scene('street', 'slow'); PAGES[14].enter(F.S, F); F.shy.snap(); F.anja.snap(); }
      } },
    { n: 13, scene: 'street', len: 9.5, narr: [[.4, 'He put the present down. He knocked.'], [4.6, 'Then he turned the exact colour of a tomato — and hid.'], [7.6, 'Not very well.', 1]],
      enter(S, F) {
        const shy = F.shy, anja = F.anja;
        streetBase(S, F); S.down = false;
        shy.reset().place(F.R ? 700 : 1240, 1000, 365); shy.walking = !F.R; shy.walkRate = 15; shy.walkLift = .55;
        anja.reset().place(510, 954, 250); anja.ex.op = 0; anja.wrapTf();
      },
      tick(t, dt, S, F) {
        const shy = F.shy, R = F.R;
        let x = R ? 700 : walkX(t, 0, 1.4, 1240, 700, 1.4);
        if (t >= 5.6) { x = R ? (t < 5.85 ? 700 : 1060) : walkX(t, 5.6, 6.6, 700, 1060, 1.3); shy.walkRate = 22; shy.walkLift = 1; }
        if (R) shy.ex.op = t < 5.6 ? 1 : t < 5.85 ? 1 - prog(t, 5.6, .25) : prog(t, 5.85, .25);
        shy.walking = !R && (t < 1.35 || (t >= 5.6 && t < 6.55));
        shy.place(x, 1000);
        const kn = [2.4, 2.8].map(a => prog(t, a, .2));
        shy.pose.L = t < 2.1 ? 0 : t < 3.4 ? 38 + 14 * Math.sin(Math.PI * kn[0]) + 14 * Math.sin(Math.PI * kn[1]) : lerp(38, 0, prog(t, 3.4, .4));
        if (t < 1.4) {
          const [hx, hy] = shy.hand('L'), p0 = x - 382, bob = R ? 0 : Math.sin(t * 5) * 6;
          S.pres.set(Object.assign({}, BUB.snow, { cx: p0, cy: 998 + bob, tip: [p0 - 110, 1096 + bob] }));
          S.ropeW.innerHTML = ribbon(`M${n2(hx)},${n2(hy)} Q${n2((hx + p0) / 2)},${n2(hy + 30)} ${n2(p0 + 10)},${n2(998 + bob - 86)}`, 6);
        } else {
          if (!S.down) { S.down = true; S.pres.set(BUB.snow); S.ropeW.textContent = ''; F.sfx('thump', .4); }
          const q = prog(t, 1.4, .3), sq = q < 1 ? 1 - .06 * Math.sin(Math.PI * q) : 1, dy = (1 - eout(Math.min(1, q * 2))) * -24;
          tf(S.pres.g, `translate(318 ${n2(1108 + dy)}) scale(${n4(2 - sq)} ${n4(sq)}) translate(-318 -1108)`);
        }
        [2.4, 2.8].forEach((a, i) => {
          if (!F.at(a)) return;
          F.sfx('knock');
          const el = mk('g', {}, S.knock), tx = 190 + i * 26, ty = 770 - i * 86;
          el.innerHTML = `<text x="${tx}" y="${ty}" class="sf-fh" font-size="76" fill="#fff" stroke="#141414" stroke-width="10" paint-order="stroke" stroke-linejoin="round">KNOCK</text>` +
            `<path d="M600,850 l-34,-20 M604,872 l-40,0 M600,894 l-34,20" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
          F.fx(1.4, a2 => {
            const s = R ? 1 : pop(prog(a2, 0, .3), 1.1);
            tf(el.firstChild, `translate(${tx + 90} ${ty - 26}) scale(${n4(Math.max(.001, s))}) translate(${-tx - 90} ${-ty + 26})`);
            op(el.lastChild, 1 - prog(a2, .1, .25));
          });
        });
        op(S.knock, 1 - prog(t, 3.6, .6));
        const ds = [2.4, 2.8].some(a => t >= a && t < a + .18);
        tf(S.door, ds && !R ? `translate(${n2(3 * Math.sin(t * 90))} 0)` : '');
        if (F.at(4.6)) { shy.tomato(true); sweat(F, S.fx, shy); F.sfx('tomato'); }
        if (F.at(4.75)) F.sfx('pop', .5);
        if (F.at(4.9)) F.sfx('drip');
        if (F.at(5.6)) F.sfx('whoosh', .7);
        { const q = prog(t, 4.6, .3); op(S.tomato, q > 0 ? 1 : 0); tf(S.tomato, `translate(935 1036) scale(${n4(Math.max(.001, pop(q, 1.2)))}) translate(-935 -1036)`); }
      } },
    { n: 14, scene: 'street', len: 5.5, narr: [[2, 'And do you know what happened next?']],
      enter(S, F) {
        const shy = F.shy, anja = F.anja;
        streetBase(S, F); op(S.tomato, 1);
        shy.reset().place(1060, 1000, 365); shy.tomato(true, true);
        anja.reset().place(510, 954, 250); anja.ex.op = 0; anja.wrapTf();
      },
      tick(t, dt, S, F) {
        const anja = F.anja, R = F.R, dq = prog(t, .6, .4);
        if (F.at(.6)) F.sfx('door');
        if (F.at(1.4)) F.sfx('step', .5);
        if (F.at(2.6)) F.sfx('gasp');
        op(S.door, 1 - dq); tf(S.door, R ? '' : `translate(425 0) scale(${n4(1 - .75 * eio(dq))} 1) translate(-425 0)`); op(S.wedge, .3 * dq); op(S.wedge2, .3 * dq);
        const aq = prog(t, 1.4, .3);
        anja.ex.op = aq; anja.place(510, lerp(954, 934, R ? 1 : eout(aq)));
        if (F.at(2.6)) anja.play('hop');
        if (F.at(3.5)) {
          F.sfx('drip');
          const shy = F.shy, [x0, y0] = shy.toStage(440, 160), s = shy.k * .9, el = mk('g', {}, S.fx);
          el.innerHTML = `<path d="${DROP}" fill="#9FD8F5" ${O(6 / s)}/>`;
          F.fx(1, a => { tf(el, `translate(${n2(x0 + 30 * a)} ${n2(y0 + 260 * a * a)}) scale(${n2(s)})`); op(el, 1 - smooth(.7, 1, a)); });
        }
      } },
    { n: 15, scene: 'close', wait: true, narr: [[.6, `Well. That part is up to you, ${FILM.recipient}.`], [3, 'Go on. Open it.']],
      enter(S, F) {
        S.bub.state(1, 1, 1, 1).set(BUB.close); tf(S.bub.g, ''); op(S.hint, 0); op(S.rings, 0); op(S.tagW, 1);
        tf(S.bub.bowX, ''); op(S.bub.bowW, 1); tf(S.bub.bands, ''); op(S.bub.bands, 1); S.scraps.textContent = ''; S.burst = null;
        S.pres.classList.remove('sf-off'); S.pres.setAttribute('tabindex', '0'); S.pres.setAttribute('aria-label', 'Open the present');
      },
      tick(t, dt, S, F) {
        const h = smooth(6, 6.4, t); op(S.hint, h); op(S.rings, h);
        if (F.at(.05)) F.sfx('whoosh', .8);
        if (F.at(6)) F.sfx('chime');
        if (t >= 9 && F.at(6 + 3 * Math.floor((t - 6) / 3))) F.sfx('tink');
        if (t >= 6 && !F.R) { const w = (t - 6) % 3, q = w < .6 ? w / .6 : 1; tf(S.bub.bowX, q < 1 ? `rotate(${n2(9 * Math.sin(q * Math.PI * 4) * (1 - q))} 600 262)` : ''); }
      } },
    { n: 16, scene: 'close', len: 5.5, narr: [],
      enter(S, F) {
        if (S.key !== 'close') return;
        op(S.hint, 0); op(S.rings, 0); S.pres.classList.add('sf-off'); S.pres.setAttribute('tabindex', '-1'); S.pres.removeAttribute('aria-label');
        S.scraps.textContent = ''; S.burst = null; S.bub.state(1, 1, 1, 1); op(S.bub.bowW, 1); op(S.tagW, 1);
      },
      tick(t, dt, S, F) {
        const R = F.R;
        if (S.key !== 'close') { street16tick(t, S, F); return; }
        const bq = prog(t, 0, .3), rq = prog(t, .15, .3);
        if (F.at(0)) F.sfx('swish', .7, false);
        if (F.at(.15)) F.sfx('zip');
        if (F.at(.5)) F.sfx('rip');
        if (F.at(.8)) F.sfx('whoosh', .5);
        tf(S.bub.bowX, R ? '' : `translate(0 ${n2(ein(bq) * 160)}) rotate(${n2(-25 * bq)} 600 262)`); op(S.bub.bowW, 1 - bq); op(S.tagW, 1 - bq);
        tf(S.bub.bands, R ? '' : `translate(${n2(ein(rq) * 120)} ${n2(ein(rq) * 180)})`); op(S.bub.bands, 1 - rq);
        if (t >= .5 && !S.burst) {
          S.burst = []; S.bub.cover = 0; S.bub.draw();
          const r = rng(77);
          for (let i = 0; i < 14; i++) {
            const a = i / 14 * Math.PI * 2 + r() * .4, rr = r();
            const el = mk('g', {}, S.scraps); el.innerHTML = scrap(0, 0, 0, 1.3 + r() * .7);
            S.burst.push({ el, x0: 600 + Math.cos(a) * 220 * rr, y0: 520 + Math.sin(a) * 160 * rr, vx: Math.cos(a) * (260 + r() * 260), vy: -200 - r() * 260, ty: 1040 + r() * 120, rot: (r() - .5) * 720 });
          }
        }
        if (S.burst) S.burst.forEach(b => {
          const a = R ? .8 : Math.min(t - .5, .8), y = Math.min(b.ty, b.y0 + b.vy * a + 1400 * a * a);
          tf(b.el, `translate(${n2(b.x0 + b.vx * a)} ${n2(y)}) rotate(${n2(b.rot * a / .8)})`);
        });
        if (F.at(.8)) { F.scene('street', 'slow'); street16(F.S, F); F.shy.snap(); F.anja.snap(); }
      } },
    { n: 17, scene: 'street', len: 6.5, narr: [[.4, 'It was not a very big present. It was only three words long.']],
      enter(S, F, kept) { if (!kept) { street16(S, F); streetEnd(S, F); } } },
    { n: 18, scene: 'street', len: 11, narr: [[.4, 'But the best presents, you see, are not always the biggest.'], [4.8, 'Some are very small indeed — and have simply taken a very long time to wrap.']],
      enter(S, F, kept) { if (!kept) { street16(S, F); streetEnd(S, F); } },
      tick(t, dt, S, F) { if (t >= 10.2) F.fadeBook(1 - prog(t, 10.2, .8)); } },
    { card: 'end',
      tick(t, dt, C, F) {
        const R = F.R, shy = F.shy, anja = F.anja;
        if (t >= .8) C.e1.classList.add('on');
        if (t >= 1.3) C.e2.classList.add('on');
        if (F.at(.8) || F.at(1.3)) F.sfx('thump', .6);
        if (F.at(3.7)) F.sfx('heart');
        [4.8, 5.1, 5.4].forEach(x => { if (F.at(x)) F.sfx('tick'); });
        if (R) { shy.ex.op = anja.ex.op = smooth(2.2, 2.6, t); shy.place(330, 760); anja.place(720, 760); }
        else { shy.place(lerp(1500, 330, eout(prog(t, 2.2, 1.3))), 760); anja.place(lerp(1820, 720, eout(prog(t, 2.35, 1.3))), 760); }
        shy.walking = !R && t >= 2.2 && t < 3.4; anja.walking = !R && t >= 2.35 && t < 3.55;
        if (F.at(3.55)) { shy.play('wave'); anja.play('wave'); shy.shy = true; }
        const hq = prog(t, 3.7, .35); op(C.heart, hq > 0 ? 1 : 0); tf(C.heart, `translate(525 450) scale(${n4(Math.max(.001, .8 * pop(hq, 1.25)))})`);
        if (t >= 3.6) C.fl.classList.add('on');
        if (t >= 4.4) C.fr.classList.add('on');
        C.dots.forEach((d, i) => { if (t >= 4.8 + i * .3) d.classList.add('on'); });
        if (t >= 5) C.again.classList.add('on');
        if (t >= 3.6 && !C.ready) { C.ready = true; [C.tapShy, C.tapAnja].forEach(g => { g.classList.add('on'); g.setAttribute('tabindex', '0'); }); }
      } }
  ];
  function street16(S, F) {   // the street right after the cut on page 16: the paper lies in the snow, Shy is still behind the lamppost
    const shy = F.shy, anja = F.anja;
    streetBase(S, F);
    shy.reset().place(1060, 1000, 365); shy.tomato(true, true); shy.shy = true;
    anja.reset().place(430, 1006, 250);
    S.door.style.display = 'none'; op(S.wedge, .3); op(S.wedge2, .3); op(S.tomato, 1); S.presW.style.display = 'none';
    const r = rng(91); let sc = '';
    for (let i = 0; i < 9; i++) sc += scrap(170 + r() * 330, 1040 + r() * 120, (r() - .5) * 120, .8 + r() * .5);
    sc += curlAt(250, 1110, 10, .7) + curlAt(470, 1150, -20, .6) + curlAt(140, 1060, 30, .5);
    S.scraps.innerHTML = sc;
    S.big = makeBubble(BUB.snow); S.bigW.appendChild(S.big.g);
    S.words = null; S.blue = false;
  }
  function placeWords(S, F) {
    const words = FILM.finalWords.map(String), q = BUB.open;
    const gap = (F.measure('a a', 100, 'sf-fh') - F.measure('aa', 100, 'sf-fh')) || 22;
    const ws = words.map(w => F.measure(w, 100, 'sf-fh') || w.length * 42);
    const total = ws.reduce((a, b) => a + b, 0) + gap * (words.length - 1), fs = Math.min(76, q.rx * 2 * .78 / total * 100);
    let x = q.cx - total * fs / 100 / 2;
    const g = mk('g', { class: 'sf-fh', fill: '#20203F', 'font-size': n2(fs) }, S.big.txt);
    S.words = words.map((w, i) => {
      const el = mk('text', { x: n2(x), y: n2(q.cy + fs * .34), opacity: 0 }, g); el.textContent = w;
      const cx = x + ws[i] * fs / 200; x += (ws[i] + gap) * fs / 100;
      return { el, cx };
    });
  }
  function street16tick(t, S, F) {
    const shy = F.shy, anja = F.anja, R = F.R;
    if (!S.blue) { S.blue = true; shy.tomato(false); }   // the cut back to the street at 0.8: he is blue again
    const gq = R ? 1 : eio(prog(t, .8, .75)), tq = eio(prog(t, 4.3, .6));
    const geo = lerpGeo(BUB.snow, Object.assign({}, BUB.open, { tip: [1000, 600] }), gq);
    if (gq >= 1) geo.tip = [lerp(1000, 800, tq), lerp(600, 566, tq)];
    S.big.set(geo);
    if (t >= 1.5 && !S.words) placeWords(S, F);
    if (S.words) S.words.forEach((w, i) => { const q = prog(t, 1.6 + i, .3), s = pop2(q, .9, 1.05); op(w.el, q > 0 ? 1 : 0);
      tf(w.el, R ? '' : `translate(${n2(w.cx)} ${BUB.open.cy}) scale(${n4(s)}) translate(${n2(-w.cx)} ${-BUB.open.cy})`); });
    const nb = S.lights.querySelectorAll('.sf-bulb').length;
    lightsOn(S.lights, Math.round(nb * ((t >= 1.6) + (t >= 2.6) + (t >= 3.6)) / 3));
    if (F.at(1.6)) F.playVoice();
    [1.6, 2.6, 3.6].forEach((x, i) => { if (F.at(x)) { F.sfx('word', [79, 84, 88][i]); F.sfx('click'); } });
    if (F.at(4.6)) F.sfx('heart');
    if (F.at(4)) anja.dancing = !R;
    shy.walking = !R && t >= 4.3 && t < 4.85;
    shy.place(R ? (t >= 4.3 ? 810 : 1060) : walkX(t, 4.3, 4.9, 1060, 810, 1.5), 1000);
    if (F.at(4.6)) shy.play('wave1');
    shy.pose.L = t >= 5.4 ? 100 : 0;
    const hq = prog(t, 4.6, .35); op(S.heart, hq > 0 ? 1 : 0); tf(S.heart, `translate(620 800) scale(${n4(Math.max(.001, pop(hq, 1.25)))})`);
  }
  function streetEnd(S, F) {   // the held picture of pages 17 and 18
    const shy = F.shy, anja = F.anja;
    shy.place(810, 1000); shy.tomato(false, true); shy.shy = true; shy.pose.L = 100;
    anja.dancing = !F.R;
    S.big.set(BUB.open); placeWords(S, F); S.words.forEach(w => op(w.el, 1));
    lightsOn(S.lights, 999); op(S.heart, 1); tf(S.heart, 'translate(620 800)');
  }

  /* ---------- Geräusche: nur wenn der Gastgeber einen Audio-Ausgang gibt (opts.audio) ---------- */
  const MIDI = m => 440 * Math.pow(2, (m - 69) / 12);
  function makeSfx(getOut) {
    let NB = null, OUT = null;
    function out() {
      let o = null;
      try { o = getOut && getOut(); } catch (e) { o = null; }
      if (!o || !o.a || o.a.state !== 'running') return null;
      if (OUT && OUT.a === o.a) return OUT;
      const g = o.a.createGain(); g.gain.value = .9; g.connect(o.dry || o.a.destination);
      if (o.wet) { const w = o.a.createGain(); w.gain.value = .22; g.connect(w); w.connect(o.wet); }
      return (OUT = { a: o.a, out: g });
    }
    function nbuf(a) {
      if (NB && NB.a === a) return NB.b;
      const n = a.sampleRate * 2, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      NB = { a, b }; return b;
    }
    function tone(o, f0, f1, dur, vol, when = 0, type = 'sine', vib) {
      const a = o.a, t = a.currentTime + .01 + when, os = a.createOscillator(), g = a.createGain();
      os.type = type; os.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) os.frequency.exponentialRampToValueAtTime(f1, t + dur * .9);
      if (vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + dur + .05); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      os.connect(g); g.connect(o.out); os.start(t); os.stop(t + dur + .05);
    }
    function hiss(o, dur, f0, f1, vol, when = 0, q = 1, type = 'bandpass', swell = false) {
      const a = o.a, t = a.currentTime + .01 + when, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      src.buffer = nbuf(a); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
      if (swell) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
      else { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
      src.connect(fl); fl.connect(g); g.connect(o.out); src.start(t, Math.random() * 1.5); src.stop(t + dur + .05);
    }
    const bell = (o, m, when, vol, dur = 1.1) => { const f = MIDI(m); tone(o, f, f, dur, vol, when); tone(o, f * 2.76, f * 2.76, dur * .3, vol * .25, when); };
    const crackle = (o, dur, n, f, vol, when = 0) => {
      for (let i = 0; i < n; i++) hiss(o, .02 + Math.random() * .03, f * (.6 + Math.random() * .9), 0, vol * (.5 + Math.random() * .5), when + Math.random() * dur, 1.4);
    };
    const S = {
      tear(o) { crackle(o, .22, 12, 2800, .33); hiss(o, .3, 3200, 1200, .11, 0, .7); },              // the ticket stub tears off
      whoosh(o, v = 1) { hiss(o, .6, 280, 2000, .32 * v, 0, .9, 'bandpass', true); },
      chime(o) { [84, 88, 91, 96].forEach((m, i) => bell(o, m, i * .09, .07)); },
      thump(o, v = 1) { tone(o, 150, 55, .22, .3 * v); hiss(o, .08, 500, 0, .1 * v, 0, .7, 'lowpass'); },
      shy(o) { tone(o, 520, 700, .16, .07); tone(o, 600, 820, .2, .06, .17); },                         // blush: two shy little notes
      step(o, v = 1) { hiss(o, .07, 350, 0, .14 * v, 0, .8, 'lowpass'); tone(o, 110, 70, .07, .11 * v); },
      crunch(o, v = 1) { crackle(o, .06, 5, 1700, .18 * v); hiss(o, .09, 900, 600, .1 * v, 0, .6); }, // a step in the snow
      boop(o) { tone(o, 560, 420, .14, .09, 0, 'triangle'); },
      rustle(o, dur = 1.8) { crackle(o, dur, Math.round(dur * 40), 3400, .15); hiss(o, dur, 2500, 5000, .06, 0, .5, 'bandpass', true); },
      tape(o) { hiss(o, .035, 4200, 0, .2, 0, 1.2); tone(o, 240, 120, .06, .1); },
      pop(o, v = 1) { tone(o, 700, 220, .11, .22 * v); hiss(o, .03, 2500, 0, .12 * v, 0, 1, 'highpass'); },
      drip(o) { tone(o, 900, 2200, .09, .09); tone(o, 1300, 2600, .07, .05, .12); },                   // a sweat drop
      uhoh(o) { tone(o, 620, 600, .18, .09, 0, 'triangle'); tone(o, 470, 440, .3, .09, .2, 'triangle'); },
      hop(o, v = 1) { tone(o, 130, 60, .16, .26 * v); tone(o, 220, 380, .14, .05 * v, .02, 'sine', [28, 30]); },
      pluck(o, m) { const f = MIDI(m); tone(o, f, f, .35, .05, 0, 'triangle'); },
      cork(o) { tone(o, 1100, 300, .08, .17); hiss(o, .05, 1800, 0, .25, 0, .8, 'highpass'); hiss(o, .5, 400, 2400, .09, .05, .9, 'bandpass', true); },
      swish(o, v = 1, up = true) { hiss(o, .35, up ? 700 : 3000, up ? 3200 : 700, .26 * v, 0, 1.6, 'bandpass', true); },
      slide(o) { tone(o, 950, 260, .75, .08, 0, 'sine', [6, 18]); },                                     // slide whistle down
      tink(o) { bell(o, 100, 0, .045, .5); },
      boing(o, v = 1) { tone(o, 260, 520, .32, .1 * v, 0, 'sine', [22, 40]); },
      breath(o) { hiss(o, 1, 700, 1400, .13, 0, .4, 'bandpass', true); },
      blip(o, m) { const f = MIDI(m); tone(o, f, f * 1.06, .1, .08, 0, 'triangle'); },
      scribble(o, dur = .8) { for (let t = 0; t < dur; t += .045 + Math.random() * .03) hiss(o, .03 + Math.random() * .03, 2500 + Math.random() * 2500, 0, .08 + Math.random() * .06, t, 2); },
      zip(o) { hiss(o, .25, 1200, 5200, .3, 0, 3); },
      knock(o) { tone(o, 190, 150, .09, .3, 0, 'triangle'); hiss(o, .06, 380, 0, .3, 0, 3); },
      tomato(o) { tone(o, 180, 880, .55, .1, 0, 'triangle', [9, 12]); },
      door(o) { hiss(o, .04, 2800, 0, .25, 0, 2); tone(o, 170, 230, .45, .06, .05, 'sawtooth', [7, 6]); },
      gasp(o) { tone(o, 520, 820, .16, .08, 0, 'triangle'); },
      rip(o) { crackle(o, .32, 22, 2400, .3); hiss(o, .4, 1800, 900, .12, 0, .6); },
      word(o, m) { bell(o, m, 0, .11, 1.6); bell(o, m + 12, .01, .03, .8); },
      click(o) { hiss(o, .02, 5000, 0, .07, 0, 2, 'highpass'); },
      heart(o) { [76, 79, 84].forEach((m, i) => bell(o, m, i * .05, .07, 1.4)); },
      tick(o) { hiss(o, .025, 3800, 0, .12, 0, 2); }
    };
    return (name, ...args) => { const o = out(); if (!o || !S[name]) return; try { S[name](o, ...args); } catch (e) {} };
  }

  /* ---------- der Film ---------- */
  function mount(host, opts = {}) {
    injectCSS();
    const R = !!opts.reduced || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const root = document.createElement('div');
    root.className = 'sf sf-hold' + (R ? ' sf-rm' : '');
    root.lang = 'en'; root.tabIndex = -1; root.inert = true;
    root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'Little Mr. Shy — and the Christmas Present');
    root.innerHTML = `<svg class="sf-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
        <pattern id="sfDots" width="64" height="64" patternUnits="userSpaceOnUse"><rect width="64" height="64" fill="#D8433B"/><circle cx="16" cy="16" r="7.5" fill="#fff"/><circle cx="48" cy="48" r="7.5" fill="#fff"/></pattern></defs></svg>
      <div class="sf-book" hidden>
        <div class="sf-slab"></div>
        <div class="sf-hdr sf-cap"><span class="sf-hl"></span><span class="sf-cnt"></span></div>
        <div class="sf-left"><div class="sf-narr" aria-live="polite"></div></div>
        <div class="sf-right"><svg class="sf-stage" viewBox="0 0 1200 1200" focusable="false"><rect width="1200" height="1200" fill="#fff"/></svg></div>
        <div class="sf-prog"><i></i></div>
        <div class="sf-pz sf-cap">Paused</div>
      </div>
      <div class="sf-full"></div>
      <div class="sf-narr sf-measure" aria-hidden="true"></div>`;
    host.appendChild(root);
    const $ = s => root.querySelector(s);
    const book = $('.sf-book'), full = $('.sf-full'), narr = $('.sf-narr'), stage = $('.sf-stage'), left = $('.sf-left');
    const hdr = $('.sf-hdr'), hl = $('.sf-hl'), cnt = $('.sf-cnt'), progEl = $('.sf-prog'), progI = $('.sf-prog i'), slab = $('.sf-slab'), pz = $('.sf-pz'), meas = $('.sf-measure');
    const shy = new Puppet('blue', R), anja = new Puppet('pink', R);
    let W = 0, H = 0, wide = true, ins = {}, active = false, paused = false, alive = true;
    let pi = -1, P = null, t = 0, gnow = 0, raf = 0, last = 0, slot = null, card = null, nItems = [], stagePx = 400, nFont = 16, S = null;
    let voice = null, voiceOn = false;
    const tweens = [], effects = [];
    const TOTAL = PAGES.reduce((a, p) => a + (p.n ? (p.len || 0) : 0), 0);

    const sfx = makeSfx(opts.audio);
    const F = {
      R, shy, anja,
      sfx(...a) { if (running() && !paused) sfx(...a); },
      onStart() { if (opts.onStart) try { opts.onStart(); } catch (e) {} }, get t() { return t; }, get gnow() { return gnow; }, get S() { return S; }, at: () => false,
      H: () => H, go: (i, seq) => go(i, seq), isStart: () => pi === 0, isActive: () => active,
      scene: (key, how) => showScene(key, how),
      focus() { try { root.focus({ preventScroll: true }); } catch (e) { root.focus(); } },
      fx(dur, fn) { effects.push({ t0: gnow, dur, fn }); fn(0); },
      measure(text, size, cls) {
        const el = mk('text', { class: cls, 'font-size': size, x: -9999, y: -9999 }, stage); el.textContent = text;
        let w = 0; try { w = el.getComputedTextLength(); } catch (e) { w = 0; }
        el.remove(); return w;
      },
      fadeBook(v) { book.style.opacity = v; },
      unlockVoice() {
        if (!FILM.voiceClip || voice) return;
        try {
          voice = new Audio(FILM.voiceClip); voice.preload = 'auto'; voice.muted = true;
          const p = voice.play();
          if (p && p.then) p.then(() => { voice.pause(); voice.currentTime = 0; voice.muted = false; }).catch(() => { voice.muted = false; });
        } catch (e) { voice = null; }
      },
      playVoice() { if (!voice) return; try { voice.currentTime = 0; voice.muted = false; voiceOn = true; const p = voice.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    };

    /* -- Zeit -- */
    function tween(dur, fn, done) { const tw = { t0: gnow, dur: dur * 1000, fn, done }; tweens.push(tw); fn(0); return tw; }
    function runTweens() {
      for (const tw of tweens.slice()) {
        const k = tw.dur ? clamp((gnow - tw.t0) / tw.dur, 0, 1) : 1; tw.fn(k);
        if (k >= 1) { tweens.splice(tweens.indexOf(tw), 1); if (tw.done) tw.done(); }
      }
    }
    function flush() { while (tweens.length) { const tw = tweens.shift(); tw.fn(1); if (tw.done) tw.done(); } }
    function runFx() { for (const e of effects.slice()) { const a = (gnow - e.t0) / 1000; e.fn(Math.min(a, e.dur)); if (a >= e.dur) effects.splice(effects.indexOf(e), 1); } }
    const running = () => active && alive && !document.hidden;
    function hold() { root.classList.toggle('sf-hold', !running() || paused); }
    function kick() { hold(); if (!raf && running() && !paused) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function frame(ts) {
      raf = 0;
      if (!running() || paused) { hold(); return; }
      const dt = Math.min(.05, Math.max(0, (ts - last) / 1000)); last = ts;
      const sdt = dt / FILM.speed, pt = t;
      t += sdt; gnow += sdt * 1000;
      F.at = x => pt <= x && x < t;
      runTweens(); runFx();
      if (P.tick) P.tick(t, sdt, P.card ? card : S, F);
      narrTick();
      for (const p of [shy, anja]) if (p.wrap.isConnected) {
        p.step(sdt, gnow);
        if (p.stepped) {   // a footstep: in the snow outdoors, a soft tap on the white pages
          p.stepped = false;
          const snow = !P.card && S && (S.key === 'road' || S.key === 'street');
          F.sfx(snow ? 'crunch' : 'step', p.walkLift * clamp(p.size / 520, .5, 1.2) * (p === anja ? .8 : 1));
        }
      }
      progress();
      if (P.len && t >= P.len) go(pi + 1, true);
      if (!raf && running() && !paused) raf = requestAnimationFrame(frame);
    }

    /* -- Bilder wechseln -- */
    function freeze() { shy.detach(); anja.detach(); }
    function showScene(key, how = 'fade') {
      flush();
      const old = slot;
      freeze(); shy.reset(); anja.reset(); effects.length = 0;
      slot = mk('g', { class: 'sf-slot' }, stage);
      S = SC[key](slot, F); S.key = key;
      if (!old) return;
      if (how === 'cut') { old.remove(); return; }
      if (how && how.push && !R) {
        const [x, y] = how.push, nw = slot;
        tween(.8, k => { const e = eio(k); tf(old, `translate(${x} ${y}) scale(${n4(1 + 1.8 * e)}) translate(${-x} ${-y})`); op(old, 1 - smooth(.3, 1, k)); op(nw, smooth(.15, .85, k)); },
          () => { old.remove(); nw.removeAttribute('opacity'); });
        return;
      }
      const d = how === 'slow' ? .6 : .35, sl = 20 * 1200 / Math.max(80, stagePx), nw = slot;
      tween(d, k => { op(nw, k); tf(nw, R ? '' : `translate(${n2(sl * (1 - eout(k)))} 0)`); }, () => { old.remove(); nw.removeAttribute('opacity'); tf(nw, ''); });
    }
    function showCard(kind) {
      const old = card;
      freeze(); shy.reset(); anja.reset(); effects.length = 0;
      card = CARDS[kind](F); full.appendChild(card.el);
      if (W) card.layout(W, H, wide, ins);
      const nw = card;
      nw.el.style.opacity = 0;
      tween(.4, k => { nw.el.style.opacity = k; if (old) old.el.style.opacity = 1 - k; }, () => { if (old) old.el.remove(); });
      if (!book.hidden) {
        const b0 = book.style.opacity === '' ? 1 : +book.style.opacity;
        tween(.4, k => { book.style.opacity = b0 * (1 - k); }, () => { book.hidden = true; });
      }
    }
    function toBook() {
      if (card) { const c = card; card = null; tween(.5, k => { c.el.style.opacity = 1 - k; }, () => c.el.remove()); }
      if (book.hidden) { book.hidden = false; book.style.opacity = 0; layout(); tween(.5, k => { book.style.opacity = k; }); }
    }

    /* -- Seiten -- */
    function go(i, seq) {
      flush();
      const prev = P;
      pi = clamp(i, 0, PAGES.length - 1); P = PAGES[pi]; t = 0;
      paused = false; root.classList.remove('sf-paused');
      if (voice) { try { voice.pause(); } catch (e) {} voiceOn = false; }
      shy.now = anja.now = gnow;
      let kept = false;
      if (P.card) { showCard(P.card); nItems = []; }
      else {
        const fromCard = !!(prev && prev.card) || book.hidden;
        if (fromCard) { freeze(); toBook(); } else book.style.opacity = 1;
        kept = !!seq && !fromCard && !!S && S.key === P.scene;
        if (!kept) showScene(P.scene, fromCard ? 'cut' : (seq && prev && prev.n === 14) ? { push: [318, 1022] } : 'fade');
        setNarr(P);
        cnt.textContent = String(P.n).padStart(2, '0') + ' / 19';
      }
      if (P.enter) P.enter(P.card ? card : S, F, kept);
      if (!kept) { shy.snap(); anja.snap(); }
      progress();
      if (active) F.focus();
      if (!running()) flush();   // the clock is stopped: show the new page at once instead of waiting for a fade
      kick();
    }
    function narrHTML(s) { return esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>'); }
    function blocks(pg, into) {
      const items = []; let blk = null;
      for (const [time, text, same] of (pg.narr || [])) {
        if (!same || !blk) { blk = document.createElement('p'); blk.className = 'sf-nb'; blk.innerHTML = narrHTML(text); into.appendChild(blk); items.push({ time, el: blk }); }
        else { blk.appendChild(document.createTextNode(' ')); const s = document.createElement('span'); s.className = 'sf-same'; s.innerHTML = narrHTML(text); blk.appendChild(s); items.push({ time, el: s }); }
      }
      return items;
    }
    function setNarr(pg) { narr.textContent = ''; nItems = blocks(pg, narr); }
    function narrTick() { for (const it of nItems) if (!it.on && t >= it.time) { it.on = true; it.el.classList.add('on'); } }
    function progress() {
      if (!P || !P.n) return;
      let done = 0; for (const p of PAGES) { if (p === P) break; if (p.n) done += p.len || 0; }
      progI.style.width = (100 * clamp((done + Math.min(t, P.len || 0)) / TOTAL, 0, 1)).toFixed(2) + '%';
    }
    function togglePause() {
      if (!P || P.wait || !active) return;
      paused = !paused; root.classList.toggle('sf-paused', paused);
      if (voice && voiceOn) { try { if (paused) voice.pause(); else voice.play().catch(() => {}); } catch (e) {} }
      kick();
    }

    /* -- Layout -- */
    const pos = (el, x, y, w, h) => { const s = el.style; s.left = n2(x) + 'px'; s.top = n2(y) + 'px'; if (w != null) s.width = n2(w) + 'px'; if (h != null) s.height = n2(h) + 'px'; };
    function layout() {
      if (!W || !H) return;
      wide = W >= 1.2 * H;
      root.classList.toggle('sf-wide', wide); root.classList.toggle('sf-tall', !wide);
      let innerW, innerH;
      if (wide) {
        const Pp = Math.floor(Math.min(.41 * W, .73 * H)), cap = Math.max(8, Pp * .028), gap = Pp * .045;
        const total = cap * 1.3 + gap + Pp + gap + 2, by = Math.round((H - total) / 2 + cap * 1.3 + gap), bx = Math.round((W - 2 * Pp) / 2);
        stagePx = Pp;
        pos(hdr, bx, by - gap - cap * 1.3, 2 * Pp, cap * 1.3); hdr.style.fontSize = cap + 'px'; hdr.style.justifyContent = 'space-between'; hdr.style.padding = '0';
        hl.textContent = 'Little Mr. Shy — and the Christmas Present'; cnt.hidden = false;
        pos(left, bx, by, Pp, Pp); pos(right(), bx + Pp - 1, by, Pp + 1, Pp);
        const d = Math.max(3, Math.round(Pp * .016)); pos(slab, bx + d, by + d, 2 * Pp, Pp); slab.hidden = false;
        pos(progEl, bx, by + Pp + gap, 2 * Pp, 2);
        const pad = Pp * .1; left.style.padding = pad + 'px';
        innerW = Pp - 2 * pad - 3; innerH = Pp - 2 * pad - 3; nFont = Pp * .06;
        pz.style.right = 'auto'; pos(pz, bx + pad * .6, by + pad * .4); pz.style.width = 'auto'; pz.style.fontSize = Math.max(8, cap * .85) + 'px';
      } else {
        const hh = ins.top || Math.max(30, W * .1), progH = Math.max(18, H * .035);
        const Sz = Math.floor(Math.min(W, H - hh - progH - Math.max(110, H * .25)));
        stagePx = Sz;
        const cap = Math.max(8, W * .03);
        pos(hdr, 0, 0, W, hh); hdr.style.fontSize = cap + 'px'; hdr.style.justifyContent = 'center';
        hdr.style.padding = `0 ${ins.r || 0}px 0 ${ins.l || 0}px`;
        hl.textContent = 'Little Mr. Shy'; cnt.hidden = true;
        pos(right(), (W - Sz) / 2, hh, Sz, Sz); slab.hidden = true;
        const nx = W * .065, ny = hh + Sz, vp = Math.max(8, H * .018);
        pos(left, nx, ny, W - 2 * nx, H - ny - progH); left.style.padding = `${vp}px 0`;
        innerW = W - 2 * nx; innerH = H - ny - progH - 2 * vp; nFont = W * .075;
        pos(progEl, nx, H - progH / 2 - 1, W - 2 * nx, 2);
        pz.style.left = 'auto'; pz.style.right = n2(nx) + 'px'; pz.style.top = n2(ny + 6) + 'px'; pz.style.width = 'auto'; pz.style.fontSize = Math.max(8, cap * .85) + 'px';
      }
      fitNarr(innerW, innerH);
      if (card) card.layout(W, H, wide, ins);
    }
    const right = () => $('.sf-right');
    function fitNarr(w, h) {
      meas.style.width = w + 'px';
      let f = nFont;
      for (let it = 0; it < 6; it++) {
        meas.style.fontSize = f + 'px'; let maxH = 0;
        for (const p of PAGES) if (p.narr && p.narr.length) { meas.textContent = ''; blocks(p, meas); maxH = Math.max(maxH, meas.scrollHeight); }
        if (maxH <= h || f <= 9) break;
        f = Math.max(9, f * Math.max(.82, Math.sqrt(h / maxH) * .99));
      }
      meas.textContent = '';
      narr.style.fontSize = n2(f) + 'px';
    }

    /* -- Eingaben -- */
    left.addEventListener('click', togglePause);
    function openPresent(pr) { if (!active || paused || !P || P.n !== 15 || pr.classList.contains('sf-off')) return; pr.classList.add('sf-off'); go(pi + 1, true); }
    stage.addEventListener('click', e => { const pr = e.target.closest && e.target.closest('.sf-pres'); if (pr) openPresent(pr); });
    stage.addEventListener('keydown', e => {
      const pr = e.target.closest && e.target.closest('.sf-pres');
      if (!pr || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); e.stopPropagation(); openPresent(pr);
    });
    function key(e) {
      if (!active || !P) return false;
      const tg = e.target, onBtn = tg && tg !== root && tg.closest && tg.closest('button, [role="button"]');
      if (e.key === ' ' || e.key === 'Spacebar') { if (onBtn) return false; togglePause(); return true; }
      if (e.key === 'ArrowRight') { if (!P.wait && pi < PAGES.length - 1) go(pi + 1, false); return true; }
      if (e.key === 'ArrowLeft') { if (!P.wait && pi > 1) go(pi - 1, false); return true; }
      return false;
    }
    root.addEventListener('keydown', e => { if (key(e)) { e.preventDefault(); e.stopPropagation(); } });
    const onVis = () => kick();
    document.addEventListener('visibilitychange', onVis);

    const fontsReady = Promise.all(['500 16px "Shy Sans"', 'italic 500 16px "Shy Sans"', '16px "Shy Anton"', '16px "Shy Archivo"', '500 16px "Shy Mono"', '16px "Shy Hand"']
      .map(f => (document.fonts && document.fonts.load ? document.fonts.load(f) : Promise.resolve()).catch(() => {})))
      .then(() => { if (alive) layout(); });

    go(0);

    return {
      root, fontsReady,
      size(w, h, scale = 1, insets) {
        W = w; H = h; ins = insets || {};
        root.style.width = n2(w) + 'px'; root.style.height = n2(h) + 'px';
        root.style.transform = scale === 1 ? '' : `scale(${n4(scale)})`;
        layout();
      },
      active(on) {
        active = !!on; root.inert = !active;
        if (!active && voice) { try { voice.pause(); } catch (e) {} }
        if (active) F.focus();
        kick();
      },
      key, page: () => pi, pages: PAGES.length, go: i => go(i, false),
      destroy() {
        alive = false; active = false; cancelAnimationFrame(raf); raf = 0;
        document.removeEventListener('visibilitychange', onVis);
        if (voice) { try { voice.pause(); } catch (e) {} voice = null; }
        root.remove();
      }
    };
  }

  window.ShyFilm = { mount, FILM };
})();
