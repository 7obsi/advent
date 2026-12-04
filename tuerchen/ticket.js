/* Türchen 18 – Eintrittskarte für zwei
   Die Karte liegt verkehrt herum. Am Abschnitt ziehen (oder mehrmals antippen) → er reißt entlang
   der Perforation ab, fällt weg, und die Karte dreht sich um: das Date. */
(() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function barcode() {
    const r = rng(1218);
    let x = 0, rects = '';
    while (x < 98) {
      const w = 1 + Math.floor(r() * 3);
      if (r() > .3) rects += `<rect x="${x}" y="0" width="${w}" height="30"/>`;
      x += w + (r() > .5 ? 1 : 2);
    }
    return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">${rects}</svg>`;
  }

  /* Umrisse mit runden Ecken, halbrunden Kerben an der Perforation und Zacken,
     die genau ineinandergreifen (sieht man erst, wenn der Abschnitt wegklappt) */
  const f = v => +v.toFixed(2);
  function teeth(L, nr) { return 2 * Math.max(6, Math.round((L - 2 * nr) / 18)); }
  function mainH(Wm, H, r, nr, a) {
    const N = teeth(H, nr);
    let d = `M${r},0 L${f(Wm - nr)},0 A${nr},${nr} 0 0 0 ${Wm},${nr}`;
    for (let j = 1; j <= N; j++) d += ` L${f(Wm - (j % 2 ? a : 0))},${f(nr + j * (H - 2 * nr) / N)}`;
    return d + ` A${nr},${nr} 0 0 0 ${f(Wm - nr)},${H} L${r},${H} A${r},${r} 0 0 1 0,${f(H - r)} L0,${r} A${r},${r} 0 0 1 ${r},0 Z`;
  }
  function stubH(Ws, H, r, nr, a) {
    const N = teeth(H, nr);
    let d = `M${f(a + nr)},0 L${f(Ws - r)},0 A${r},${r} 0 0 1 ${Ws},${r} L${Ws},${f(H - r)} A${r},${r} 0 0 1 ${f(Ws - r)},${H} L${f(a + nr)},${H} A${nr},${nr} 0 0 0 ${a},${f(H - nr)}`;
    for (let j = N - 1; j >= 0; j--) d += ` L${f(a - (j % 2 ? a : 0))},${f(nr + j * (H - 2 * nr) / N)}`;
    return d + ` A${nr},${nr} 0 0 0 ${f(a + nr)},0 Z`;
  }
  function mainV(W, Hm, r, nr, a) {
    const N = teeth(W, nr);
    let d = `M${r},0 L${f(W - r)},0 A${r},${r} 0 0 1 ${W},${r} L${W},${f(Hm - nr)} A${nr},${nr} 0 0 0 ${f(W - nr)},${Hm}`;
    for (let j = 1; j <= N; j++) d += ` L${f(W - nr - j * (W - 2 * nr) / N)},${f(Hm - (j % 2 ? a : 0))}`;
    return d + ` A${nr},${nr} 0 0 0 0,${f(Hm - nr)} L0,${r} A${r},${r} 0 0 1 ${r},0 Z`;
  }
  function stubV(W, Hs, r, nr, a) {
    const N = teeth(W, nr);
    let d = `M0,${f(a + nr)} A${nr},${nr} 0 0 0 ${nr},${a}`;
    for (let k = 1; k <= N; k++) d += ` L${f(nr + k * (W - 2 * nr) / N)},${f(a - (k % 2 ? a : 0))}`;
    return d + ` A${nr},${nr} 0 0 0 ${W},${f(a + nr)} L${W},${f(Hs - r)} A${r},${r} 0 0 1 ${f(W - r)},${Hs} L${r},${Hs} A${r},${r} 0 0 1 0,${f(Hs - r)} Z`;
  }

  const css = `
.w-ticket { container: ticket / size; --u: 3px; }
.w-ticket .tk-wrap { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
.w-ticket .tk-scene { position: relative; flex-shrink: 0; perspective: 1600px; }
.w-ticket .tk-tilt { position: absolute; inset: 0; transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .4s ease-out; }
.w-ticket .tk-ticket {
  position: absolute; inset: 0; transform: translate(0, 0); transition: transform .9s cubic-bezier(.3,.1,.2,1);
  filter: drop-shadow(0 16px 26px rgba(0,0,0,.45)) drop-shadow(0 0 40px rgba(106,168,255,.14));
}
.w-ticket.tk-torn .tk-ticket { transform: translate(var(--shx, 0px), var(--shy, 0px)); }
.w-ticket .tk-main {
  position: absolute; left: 0; top: 0;
  transform-style: preserve-3d; -webkit-transform-style: preserve-3d;
  transform: perspective(1600px) rotateX(0deg); transition: transform 1.1s cubic-bezier(.3,.1,.2,1);
}
.w-ticket.tk-v .tk-main { transform: perspective(1600px) rotateY(0deg); }
.w-ticket.tk-torn .tk-main { transform: perspective(1600px) rotateX(180deg); }
.w-ticket.tk-v.tk-torn .tk-main { transform: perspective(1600px) rotateY(180deg); }
.w-ticket .tk-face { position: absolute; inset: 0; overflow: hidden; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.w-ticket .tk-front { transform: rotateX(180deg); }
.w-ticket.tk-v .tk-front { transform: rotateY(180deg); }
.w-ticket.tk-instant, .w-ticket.tk-instant * { transition: none !important; }
/* nach dem Umdrehen: 180° + 180° = gar nicht gedreht → ohne 3D zeichnen, damit die Schrift scharf bleibt */
.w-ticket.tk-settled .tk-main, .w-ticket.tk-settled .tk-front { transform: none !important; transition: none; }
.w-ticket.tk-settled .tk-back { visibility: hidden; }

/* Rückseite + Abschnitt: ein durchgehendes Muster */
.w-ticket .tk-back, .w-ticket .tk-stub {
  background:
    radial-gradient(circle at 18% 28%, rgba(94,242,192,.24), transparent 42%),
    radial-gradient(circle at 82% 78%, rgba(195,139,255,.3), transparent 46%),
    repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,.06) 0 1px, transparent 1.5px 10px),
    repeating-linear-gradient(115deg, rgba(255,255,255,.045) 0 1px, transparent 1px 7px),
    linear-gradient(120deg, #10344a, #1b2b66 46%, #35215e);
  background-size: var(--tw) var(--th);
  color: #fff;
}
.w-ticket .tk-stub { background-position: var(--sbx, 0) var(--sby, 0); }
.w-ticket .tk-back::after {
  content: ''; position: absolute; inset: calc(var(--u) * 4.5); border-radius: calc(var(--u) * 2.5);
  border: 1px solid rgba(255,255,255,.18); pointer-events: none;
}
.w-ticket .tk-back-in {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: calc(var(--u) * 3); text-align: center;
}
.w-ticket .tk-back-big {
  font: 600 calc(var(--u) * 8.5)/1 'Inter', system-ui, sans-serif; letter-spacing: .3em; padding-left: .3em; text-transform: uppercase;
  background: linear-gradient(100deg, #fff 10%, var(--aurora1) 45%, var(--aurora2) 70%, var(--aurora3));
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.w-ticket.tk-v .tk-back-big { font-size: calc(var(--u) * 6); }
.w-ticket .tk-back-small { font: 500 max(9px, calc(var(--u) * 3.1))/1 'Inter', system-ui, sans-serif; letter-spacing: .3em; padding-left: .3em; text-transform: uppercase; color: rgba(255,255,255,.72); }
.w-ticket .tk-back-stars { font-size: max(10px, calc(var(--u) * 3.6)); letter-spacing: .6em; padding-left: .6em; color: rgba(255,255,255,.55); }

.w-ticket .tk-perf {
  position: absolute; pointer-events: none; transition: opacity .3s;
  background: radial-gradient(circle, rgba(4,7,18,.6) 0 1.4px, transparent 1.9px) center / 4px 9px repeat-y;
}
.w-ticket.tk-v .tk-perf { background-size: 9px 4px; background-repeat: repeat-x; }

.w-ticket .tk-stub {
  position: absolute; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 4); outline: none;
  transition: transform .55s cubic-bezier(.2,1.5,.4,1);
}
.w-ticket .tk-stub.tk-held { transition: none; cursor: grabbing; }
.w-ticket .tk-stub[hidden] { display: none; }
.w-ticket .tk-stub:focus-visible { filter: drop-shadow(0 0 6px var(--aurora1)); }
.w-ticket .tk-stub.tk-tease { animation: ticket-tease 3.4s ease-in-out 1.2s infinite; }
.w-ticket .tk-stub-in, .w-ticket .tk-stub-admit { white-space: nowrap; text-transform: uppercase; font-family: 'Inter', system-ui, sans-serif; }
.w-ticket .tk-stub-in { font-weight: 600; font-size: max(10px, calc(var(--u) * 3.4)); letter-spacing: .22em; color: #fff; }
.w-ticket .tk-stub-in b { color: var(--aurora1); font-weight: 400; font-size: 1.3em; letter-spacing: 0; margin: 0 .35em; }
.w-ticket .tk-stub-admit { font-weight: 500; font-size: max(8px, calc(var(--u) * 2.5)); letter-spacing: .3em; color: rgba(255,255,255,.55); }
.w-ticket:not(.tk-v) .tk-stub { flex-direction: row; }
.w-ticket:not(.tk-v) .tk-stub-in, .w-ticket:not(.tk-v) .tk-stub-admit { writing-mode: vertical-rl; transform: rotate(180deg); }
.w-ticket.tk-v .tk-stub { flex-direction: column; gap: calc(var(--u) * 2); padding-top: calc(var(--u) * 2); }

/* Vorderseite */
.w-ticket .tk-front { background: radial-gradient(130% 90% at 0% 0%, #fffaf1, #f4ead8 55%, #e9dbc0); color: #1b2142; }
.w-ticket .tk-front::before {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: repeating-linear-gradient(90deg, rgba(120,90,40,.03) 0 1px, transparent 1px 4px), repeating-linear-gradient(0deg, rgba(120,90,40,.025) 0 1px, transparent 1px 5px);
}
.w-ticket .tk-band { position: absolute; left: 0; top: 0; bottom: 0; width: calc(var(--u) * 3); background: linear-gradient(180deg, var(--aurora1), var(--aurora2) 55%, var(--aurora3)); }
.w-ticket.tk-v .tk-band { right: 0; bottom: auto; width: auto; height: calc(var(--u) * 3); background: linear-gradient(90deg, var(--aurora1), var(--aurora2) 55%, var(--aurora3)); }
.w-ticket .tk-glare {
  position: absolute; inset: 0; pointer-events: none; mix-blend-mode: soft-light;
  background: linear-gradient(115deg, transparent 32%, rgba(255,255,255,.75) 46%, transparent 58%) no-repeat;
  background-size: 260% 100%; background-position: calc(100% - var(--mx, .5) * 100%) 0;
}
.w-ticket .tk-content {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  padding: calc(var(--u) * 7) calc(var(--u) * 7) calc(var(--u) * 6) calc(var(--u) * 9);
}
.w-ticket.tk-v .tk-content { padding: calc(var(--u) * 8.5) calc(var(--u) * 7) calc(var(--u) * 6); }
.w-ticket .tk-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.w-ticket .tk-kind {
  font: 700 max(9px, calc(var(--u) * 3.2))/1 'Inter', system-ui, sans-serif; letter-spacing: .26em; text-transform: uppercase;
  padding: .75em 1.1em .75em 1.36em; border-radius: 999px; background: #1b2142; color: var(--aurora1);
}
.w-ticket .tk-holo {
  position: relative; flex-shrink: 0; width: max(30px, calc(var(--u) * 14)); aspect-ratio: 1; border-radius: 50%; overflow: hidden;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.6), 0 2px 8px rgba(27,33,66,.25);
}
.w-ticket .tk-holo i {
  position: absolute; inset: -35%;
  background: conic-gradient(from 0deg, #ff9ad5, #ffd27a, #8affc1, #7ab8ff, #c38bff, #ff9ad5);
  animation: ticket-spin 7s linear infinite;
}
.w-ticket .tk-holo::after {
  content: ''; position: absolute; inset: 0; mix-blend-mode: overlay;
  background:
    repeating-linear-gradient(45deg, rgba(255,255,255,.4) 0 1px, transparent 1px 4px),
    radial-gradient(circle at calc(var(--mx, .5) * 100%) calc(var(--my, .5) * 100%), rgba(255,255,255,.9), transparent 60%);
}
.w-ticket .tk-holo b {
  position: absolute; inset: 0; z-index: 1; display: grid; place-items: center;
  font: 700 max(9px, calc(var(--u) * 3))/1.05 'Inter', system-ui, sans-serif; letter-spacing: .08em; text-align: center;
  color: rgba(255,255,255,.95); text-shadow: 0 1px 2px rgba(60,40,90,.45);
}
.w-ticket .tk-event {
  margin-top: calc(var(--u) * 5); color: #141a38;
  font-family: 'Fraunces', serif; font-style: italic; font-weight: 500; font-size: max(20px, calc(var(--u) * 10)); line-height: 1.05;
}
.w-ticket.tk-v .tk-event { font-size: max(22px, calc(var(--u) * 9)); margin-top: calc(var(--u) * 5.5); }
.w-ticket .tk-details { margin-top: calc(var(--u) * 2.4); font: 400 max(11px, calc(var(--u) * 4))/1.4 'Inter', system-ui, sans-serif; color: rgba(27,33,66,.72); }
.w-ticket.tk-v .tk-details { font-size: max(12px, calc(var(--u) * 4.4)); }
.w-ticket .tk-fields {
  display: flex; gap: calc(var(--u) * 7); margin-top: auto; padding-top: calc(var(--u) * 3.5);
  border-top: 1.5px dashed rgba(27,33,66,.22);
}
.w-ticket.tk-v .tk-fields { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--u) * 3.5) calc(var(--u) * 5); }
.w-ticket.tk-v .tk-field:first-child { grid-column: 1 / -1; }
.w-ticket .tk-field { min-width: 0; }
.w-ticket .tk-field small {
  display: block; margin-bottom: .55em;
  font: 700 max(8px, calc(var(--u) * 2.5))/1 'Inter', system-ui, sans-serif; letter-spacing: .22em; text-transform: uppercase; color: rgba(27,33,66,.48);
}
.w-ticket .tk-field span { display: block; font: 500 max(11px, calc(var(--u) * 3.9))/1.25 'Inter', system-ui, sans-serif; color: #1b2142; }
.w-ticket.tk-v .tk-field span { font-size: max(12px, calc(var(--u) * 4.4)); }
.w-ticket .tk-bottom { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-top: calc(var(--u) * 3.5); }
.w-ticket .tk-note { min-width: 0; text-wrap: balance; font: 700 max(18px, calc(var(--u) * 7))/1 'Caveat', cursive; color: #c8553a; transform: rotate(-3deg); transform-origin: left bottom; }
.w-ticket.tk-v .tk-note { font-size: max(18px, calc(var(--u) * 6.8)); }
.w-ticket.tk-v .tk-code svg { width: max(56px, calc(var(--u) * 17)); }
.w-ticket .tk-code { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0; }
.w-ticket .tk-code svg { width: max(60px, calc(var(--u) * 24)); height: max(16px, calc(var(--u) * 6.5)); fill: #1b2142; opacity: .85; }
.w-ticket .tk-code small { font: 500 max(8px, calc(var(--u) * 2.3))/1 'Inter', system-ui, sans-serif; letter-spacing: .16em; color: rgba(27,33,66,.55); }

.w-ticket .tk-hint { flex-shrink: 0; height: 22px; font-size: .82rem; color: var(--aurora1); text-align: center; transition: opacity .4s; }
.w-ticket .tk-hint::before {
  content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
  border-radius: 50%; background: var(--aurora1); animation: ticket-blink 1.6s ease-in-out infinite;
}
.w-ticket .tk-hint:empty { opacity: 0; }

@keyframes ticket-spin { to { transform: rotate(360deg); } }
@keyframes ticket-blink { 50% { opacity: .25; } }
@keyframes ticket-tease { 0%, 72%, 100% { transform: rotate(0deg); } 78% { transform: var(--tease); } 84% { transform: rotate(0deg); } 90% { transform: var(--tease2); } }
`;

  function build(el, ctx) {
    const cfg = Object.assign({
      kind: 'Date', event: 'Ein Abend nur für uns zwei', details: '', when: 'Wann du willst',
      seat: 'Neben mir', note: 'Ich freu mich drauf ❤️'
    }, ctx.cfg || {});
    const st = ctx.state;
    const year = ctx.now().getFullYear();

    el.innerHTML = `
      <div class="tk-wrap">
        <div class="tk-scene">
          <div class="tk-tilt">
            <div class="tk-ticket">
              <div class="tk-main">
                <div class="tk-face tk-back" aria-hidden="true">
                  <div class="tk-back-in">
                    <div class="tk-back-stars">✦ ✦ ✦</div>
                    <div class="tk-back-big">Eintrittskarte</div>
                    <div class="tk-back-small">Admit two · für zwei</div>
                  </div>
                </div>
                <div class="tk-face tk-front">
                  <div class="tk-band"></div>
                  <div class="tk-content">
                    <div class="tk-top"><span class="tk-kind"></span><span class="tk-holo" aria-hidden="true"><i></i><b>${year}</b></span></div>
                    <div class="tk-event"></div>
                    <div class="tk-details"></div>
                    <div class="tk-fields">
                      <div class="tk-field"><small>Wann</small><span class="tk-when"></span></div>
                      <div class="tk-field"><small>Platz</small><span class="tk-seat"></span></div>
                      <div class="tk-field"><small>Gültig für</small><span>2 Personen</span></div>
                    </div>
                    <div class="tk-bottom"><span class="tk-note"></span><span class="tk-code">${barcode()}<small>Nº ${year}-${String(ctx.day).padStart(2, '0')}12</small></span></div>
                  </div>
                  <div class="tk-glare"></div>
                </div>
              </div>
              <div class="tk-perf"></div>
              <div class="tk-stub" role="button" tabindex="0" aria-label="Abschnitt abreißen">
                <span class="tk-stub-in"><b>✂︎</b>Hier abreißen</span>
                <span class="tk-stub-admit">Admit two</span>
              </div>
            </div>
          </div>
        </div>
        <div class="tk-hint" aria-live="polite"></div>
      </div>`;

    const $ = s => el.querySelector(s);
    const scene = $('.tk-scene'), tilt = $('.tk-tilt'), ticket = $('.tk-ticket'), main = $('.tk-main');
    const back = $('.tk-back'), front = $('.tk-front'), stub = $('.tk-stub'), perf = $('.tk-perf'), hint = $('.tk-hint');
    $('.tk-kind').textContent = cfg.kind;
    $('.tk-event').textContent = cfg.event;
    $('.tk-details').textContent = cfg.details;
    $('.tk-when').textContent = cfg.when;
    $('.tk-seat').textContent = cfg.seat;
    $('.tk-note').textContent = cfg.note;
    if (!cfg.details) $('.tk-details').remove();

    let alive = true, torn = !!st.torn, vert = false;
    let W = 0, H = 0, Wm = 0, Hm = 0, Ws = 0, Hs = 0, a = 3;
    let p = 0, held = false, sx = 0, sy = 0, moved = 0, base = 0, fx = 0, fy = 0;

    /* ---------- Geräusche: Papier reißt, Karte dreht sich ---------- */
    let noise = null;
    function noiseBuf(ac) {
      if (noise && noise.sampleRate === ac.sampleRate) return noise;
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return noise;
    }
    function rip(count, spread = .05) {
      const ac = ctx.audio && ctx.audio();
      if (!ac) return;
      const buf = noiseBuf(ac);
      for (let i = 0; i < count; i++) {
        const t = ac.currentTime + .005 + Math.random() * spread, d = .012 + Math.random() * .04;
        const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
        src.buffer = buf;
        bp.type = 'bandpass'; bp.frequency.value = 1400 + Math.random() * 3200; bp.Q.value = .9;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(.05 + Math.random() * .07, t + .003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        src.connect(bp).connect(g).connect(ac.destination);
        src.start(t, Math.random() * .8, d + .02);
      }
    }
    function whoosh() {
      const ac = ctx.audio && ctx.audio();
      if (!ac) return;
      const t = ac.currentTime + .01;
      const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = noiseBuf(ac);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(280, t); lp.frequency.exponentialRampToValueAtTime(2600, t + .35);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .18); g.gain.exponentialRampToValueAtTime(0.0001, t + .6);
      src.connect(lp).connect(g).connect(ac.destination);
      src.start(t, 0, .65);
    }

    /* ---------- Größe & Form ---------- */
    function layout() {
      const cw = el.clientWidth, ch = el.clientHeight;
      if (!cw || !ch) return;
      vert = cw / ch < 1.15;
      el.classList.toggle('tk-v', vert);
      const room = ch - 34;
      if (!vert) { W = Math.min(cw * .94, room * .94 * 2.35, 900); H = W / 2.35; }
      else { W = Math.min(cw * .9, room * .96 / 1.5, 420); H = W * 1.5; }
      W = Math.round(W); H = Math.round(H);
      const unit = (vert ? W : H) / 100;
      a = clamp(unit * 1.1, 2.5, 4);
      const nr = Math.round(clamp(unit * 4.2, 8, 16)), r = Math.round(clamp(Math.min(W, H) * .05, 10, 18));
      el.style.setProperty('--u', unit.toFixed(3) + 'px');
      el.style.setProperty('--tw', W + 'px');
      el.style.setProperty('--th', H + 'px');
      scene.style.width = W + 'px'; scene.style.height = H + 'px';
      let clipMain, clipStub;
      if (!vert) {
        Wm = Math.round(W * .76); Hm = H; Ws = W - Wm + a; Hs = H;
        Object.assign(main.style, { width: Wm + 'px', height: H + 'px' });
        Object.assign(stub.style, { left: (Wm - a) + 'px', top: 0, width: Ws + 'px', height: H + 'px', transformOrigin: `${a}px ${H}px` });
        Object.assign(perf.style, { left: (Wm - 2) + 'px', top: nr + 'px', width: '4px', height: (H - 2 * nr) + 'px' });
        el.style.setProperty('--sbx', -(Wm - a) + 'px'); el.style.setProperty('--sby', '0px');
        el.style.setProperty('--shx', ((Ws - a) / 2) + 'px'); el.style.setProperty('--shy', '0px');
        el.style.setProperty('--tease', 'rotate(2.5deg)'); el.style.setProperty('--tease2', 'rotate(1.2deg)');
        clipMain = mainH(Wm, H, r, nr, a); clipStub = stubH(Ws, H, r, nr, a);
      } else {
        Hm = Math.round(H * .77); Wm = W; Hs = H - Hm + a; Ws = W;
        Object.assign(main.style, { width: W + 'px', height: Hm + 'px' });
        Object.assign(stub.style, { left: 0, top: (Hm - a) + 'px', width: W + 'px', height: Hs + 'px', transformOrigin: `${W}px ${a}px` });
        Object.assign(perf.style, { left: nr + 'px', top: (Hm - 2) + 'px', width: (W - 2 * nr) + 'px', height: '4px' });
        el.style.setProperty('--sbx', '0px'); el.style.setProperty('--sby', -(Hm - a) + 'px');
        el.style.setProperty('--shx', '0px'); el.style.setProperty('--shy', ((Hs - a) / 2) + 'px');
        el.style.setProperty('--tease', 'rotate(-2.5deg)'); el.style.setProperty('--tease2', 'rotate(-1.2deg)');
        clipMain = mainV(W, Hm, r, nr, a); clipStub = stubV(W, Hs, r, nr, a);
      }
      back.style.clipPath = front.style.clipPath = `path('${clipMain}')`;
      stub.style.clipPath = `path('${clipStub}')`;
      applyStub();
    }

    function applyStub() {
      if (torn) return;
      const ang = p * (held ? 11 : 5);
      stub.style.transform = `translate(${fx.toFixed(1)}px, ${fy.toFixed(1)}px) rotate(${(vert ? -ang : ang).toFixed(2)}deg)`;
      perf.style.opacity = String(1 - p * .7);
    }
    function paintHint() {
      hint.textContent = torn ? '' : p > 0 ? 'Weiter … fester ziehen!' : 'Zieh am Abschnitt ✂︎';
    }

    /* ---------- Abreißen ---------- */
    function tearOff() {
      if (torn) return;
      torn = true; held = false;
      st.torn = true; ctx.save();
      stub.classList.remove('tk-held', 'tk-tease');
      rip(30, .32);
      paintHint();
      const cur = getComputedStyle(stub).transform;
      const fall = vert
        ? `translate(-24px, ${Math.round(Hs * 1.6)}px) rotate(-26deg)`
        : `translate(46px, ${Math.round(H * .95)}px) rotate(32deg)`;
      const anim = stub.animate([
        { transform: cur === 'none' ? 'none' : cur, opacity: 1 },
        { transform: fall, opacity: 0 }
      ], { duration: ctx.reduced ? 250 : 950, easing: 'cubic-bezier(.45,0,.75,.45)', fill: 'forwards' });
      anim.onfinish = () => { stub.hidden = true; };
      perf.style.opacity = '0';
      setTimeout(() => { if (!alive) return; el.classList.add('tk-torn'); whoosh(); }, ctx.reduced ? 50 : 380);
      setTimeout(() => { if (alive) ctx.confetti(main); }, ctx.reduced ? 300 : 1350);
      setTimeout(() => { if (alive) el.classList.add('tk-settled'); }, ctx.reduced ? 400 : 1600);
    }
    function nudge(amount) {
      if (torn) return;
      const np = Math.min(1, p + amount);
      if (np > p) rip(Math.max(3, Math.ceil((np - p) * 40)), .06);
      p = np;
      if (p >= 1) { applyStub(); tearOff(); } else { applyStub(); paintHint(); }
    }

    stub.addEventListener('pointerdown', e => {
      if (torn) return;
      e.preventDefault();
      ctx.audio && ctx.audio();
      held = true; sx = e.clientX; sy = e.clientY; moved = 0; base = p;
      try { stub.setPointerCapture(e.pointerId); } catch {}
      stub.classList.add('tk-held');
      stub.classList.remove('tk-tease');
      resetTilt();
      applyStub();
    });
    stub.addEventListener('pointermove', e => {
      if (!held || torn) return;
      const dx = e.clientX - sx, dy = e.clientY - sy, d = Math.hypot(dx, dy);
      moved = Math.max(moved, d);
      const L = vert ? W : H;
      const np = Math.min(1, base + d / (L * .62));
      if (np > p) { rip(Math.ceil((np - p) * 36), .04); p = np; }
      fx = clamp(dx * .16, -12, 16); fy = clamp(dy * .16, -12, 16);
      applyStub();
      if (p >= 1) tearOff();
    });
    const release = () => {
      if (!held) return;
      held = false;
      stub.classList.remove('tk-held');
      if (torn) return;
      fx = fy = 0;
      if (moved < 6) nudge(.34);
      else { applyStub(); paintHint(); }
    };
    stub.addEventListener('pointerup', release);
    stub.addEventListener('pointercancel', release);
    stub.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      ctx.audio && ctx.audio();
      nudge(.34);
    });

    /* ---------- Schimmer & leichtes Kippen ---------- */
    let tiltRaf = 0, tx = .5, ty = .5;
    function setTilt(mx, my) {
      tx = mx; ty = my;
      if (tiltRaf) return;
      tiltRaf = requestAnimationFrame(() => {
        tiltRaf = 0;
        el.style.setProperty('--mx', tx.toFixed(3));
        el.style.setProperty('--my', ty.toFixed(3));
        if (!ctx.reduced) {
          tilt.style.setProperty('--rx', ((.5 - ty) * 8).toFixed(2) + 'deg');
          tilt.style.setProperty('--ry', ((tx - .5) * 10).toFixed(2) + 'deg');
        }
      });
    }
    function resetTilt() {
      tilt.style.setProperty('--rx', '0deg');
      tilt.style.setProperty('--ry', '0deg');
    }
    scene.addEventListener('pointermove', e => {
      if (held) return;
      const r = scene.getBoundingClientRect();
      setTilt(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
    });
    scene.addEventListener('pointerleave', () => { if (!held) { resetTilt(); el.style.setProperty('--mx', '.5'); el.style.setProperty('--my', '.5'); } });
    let offTilt = null;
    if (ctx.motion && ctx.motion.supported && (!ctx.motion.needsPermission || ctx.motion.granted)) {
      offTilt = ctx.motion.onTilt(({ beta, gamma }) => {
        if (!torn || held) return;
        setTilt(clamp(.5 + (gamma || 0) / 50, 0, 1), clamp(.5 + ((beta || 45) - 45) / 50, 0, 1));
      });
    }

    /* ---------- Start ---------- */
    if (torn) {
      el.classList.add('tk-instant', 'tk-torn', 'tk-settled');
      stub.hidden = true;
      perf.style.opacity = '0';
    } else if (!ctx.reduced) stub.classList.add('tk-tease');
    layout();
    paintHint();
    if (torn) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('tk-instant')));
    const ro = new ResizeObserver(() => {
      el.classList.add('tk-instant');
      layout();
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('tk-instant')));
    });
    ro.observe(el);

    return () => {
      alive = false;
      cancelAnimationFrame(tiltRaf);
      ro.disconnect();
      if (offTilt) offTilt();
    };
  }

  registerWidget('ticket', {
    css,
    icon: '🎟️',
    doorBack(back) { back.classList.add('w-icon'); back.textContent = '🎟️'; },
    build
  });
})();
