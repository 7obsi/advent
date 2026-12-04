/* Nikolausstiefel (6. Dezember)
   Sachen aus dem Stiefel ziehen (oder antippen) – sie landen im Regal daneben, jede mit einem Satz.
   Ist der Stiefel leer, raschelt er und ganz unten schaut ein Brief mit goldenem Siegel heraus:
   eine Seite aus dem Goldenen Buch vom Nikolaus. Danach der Hinweis auf den echten Stiefel. */
(() => {
  const VB_W = 220, VB_H = 310;            // Koordinatensystem des Stiefels
  const NOTES = [1568, 1760, 1976, 2093, 2349, 2637, 2794, 3136];   // Glöckchen G6 … G7

  const DEFAULT_ITEMS = [
    { icon: '🍊', name: 'Mandarine', note: '' },
    { icon: '🥜', name: 'Nüsse', note: '' },
    { icon: '🍫', name: 'Schoko-Nikolaus', note: '' }
  ];

  const esc = s => String(s == null ? '' : s)
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Töne (WebAudio, ganz leise) ---------- */
  function bell(ac, f, delay = 0, vol = .07) {
    const t = ac.currentTime + delay;
    const out = ac.createGain();
    out.gain.value = vol; out.connect(ac.destination);
    [[1, 1, 1.5], [2.76, .4, .6], [5.4, .18, .3]].forEach(([m, a, d]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(a, t + .006);
      g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + d + .05);
    });
  }
  function rustle(ac, dur = .55, vol = .16) {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let crackle = 0;
    for (let i = 0; i < len; i++) {
      if (Math.random() < .004) crackle = 1;
      crackle *= .992;
      const env = Math.sin(Math.PI * i / len);
      d[i] = (Math.random() * 2 - 1) * (.25 + crackle) * env;
    }
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf;
    bp.type = 'bandpass'; bp.frequency.value = 2800; bp.Q.value = .6;
    g.gain.value = vol;
    src.connect(bp); bp.connect(g); g.connect(ac.destination);
    src.start();
  }

  /* ---------- Grafik ---------- */
  function star(cx, cy, ro, ri, n = 5) {
    let d = '';
    for (let k = 0; k < n * 2; k++) {
      const r = k % 2 ? ri : ro, a = Math.PI * k / n - Math.PI / 2;
      d += (k ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1);
    }
    return d + 'Z';
  }

  const BODY = 'M60 116 L140 116 L140 210 C140 222 148 228 163 232 C193 240 208 252 208 270 ' +
               'C208 288 196 296 178 296 L68 296 C55 296 47 288 47 276 C47 264 56 258 57 248 Z';

  function furBumps() {
    let s = '';
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let x = 44; x <= 156; x += 11) s += `<circle cx="${x}" cy="${95 + rnd() * 2}" r="${8.5 + rnd() * 2}"/>`;
    for (let x = 46; x <= 154; x += 12) s += `<circle cx="${x}" cy="${133 + rnd() * 2}" r="${8 + rnd() * 2}"/>`;
    return s;
  }
  function furTexture() {
    let s = '', seed = 3;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 34; k++) {
      const x = 46 + rnd() * 108, y = 92 + rnd() * 44, r = 2 + rnd() * 2.5;
      s += `<path d="M${(x - r).toFixed(1)} ${y.toFixed(1)} q${r.toFixed(1)} ${(-r).toFixed(1)} ${(2 * r).toFixed(1)} 0"/>`;
    }
    return s;
  }

  const HOLLY_LEAF = 'M0 0 C3 -5 7 -4 9 -7 C10 -3 14 -2 17 -5 C17 -1 20 1 24 0 ' +
                     'C20 2 18 4 18 8 C15 5 12 6 10 9 C8 5 4 5 0 0 Z';

  const BACK_SVG = `
    <svg class="stf-backsvg" viewBox="0 0 ${VB_W} ${VB_H}" aria-hidden="true">
      <defs>
        <radialGradient id="stf-snowg" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="#f4f8ff" stop-opacity=".95"/>
          <stop offset=".7" stop-color="#cfdcf2" stop-opacity=".55"/>
          <stop offset="1" stop-color="#cfdcf2" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="stf-fur2" cx=".45" cy=".3" r=".9">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#e9eef6"/><stop offset="1" stop-color="#c4cfe0"/>
        </radialGradient>
        <radialGradient id="stf-hole" cx=".5" cy=".25" r=".8">
          <stop offset="0" stop-color="#0d0206"/><stop offset=".7" stop-color="#2b060d"/><stop offset="1" stop-color="#4a0d16"/>
        </radialGradient>
      </defs>
      <ellipse cx="122" cy="298" rx="104" ry="12" fill="url(#stf-snowg)"/>
      <ellipse cx="100" cy="86" rx="59" ry="16" fill="url(#stf-fur2)"/>
      <ellipse cx="100" cy="89" rx="48" ry="10.5" fill="url(#stf-hole)"/>
    </svg>`;

  const FRONT_SVG = `
    <svg class="stf-front" viewBox="0 0 ${VB_W} ${VB_H}" aria-hidden="true">
      <defs>
        <linearGradient id="stf-red" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stop-color="#f45d57"/><stop offset=".48" stop-color="#d42c37"/><stop offset="1" stop-color="#97121f"/>
        </linearGradient>
        <linearGradient id="stf-shade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stop-color="#3d0410" stop-opacity="0"/><stop offset="1" stop-color="#3d0410" stop-opacity=".5"/>
        </linearGradient>
        <radialGradient id="stf-fur" cx=".4" cy=".25" r=".95">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef2f8"/><stop offset="1" stop-color="#c7d1e2"/>
        </radialGradient>
        <linearGradient id="stf-gold" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="#fff2b8"/><stop offset=".45" stop-color="#f3c34f"/><stop offset="1" stop-color="#b07a1b"/>
        </linearGradient>
        <radialGradient id="stf-berry" cx=".35" cy=".3" r=".75">
          <stop offset="0" stop-color="#ff8a8a"/><stop offset=".5" stop-color="#e2313c"/><stop offset="1" stop-color="#8e0f1c"/>
        </radialGradient>
        <clipPath id="stf-clip"><path d="${BODY}"/></clipPath>
      </defs>

      <path d="${BODY}" fill="url(#stf-red)"/>
      <g clip-path="url(#stf-clip)">
        <rect x="0" y="196" width="220" height="114" fill="url(#stf-shade)"/>
        <path d="M70 140 Q66 196 71 252" stroke="#fff" stroke-opacity=".2" stroke-width="7" fill="none" stroke-linecap="round"/>
        <ellipse cx="180" cy="252" rx="20" ry="8" fill="#fff" opacity=".16" transform="rotate(-16 180 252)"/>
        <rect x="0" y="283" width="220" height="30" fill="#3a2016"/>
        <rect x="0" y="283" width="220" height="2.2" fill="#714330"/>
      </g>
      <path d="M66 146 L66 240 M134 146 L134 205 M148 230 Q180 238 196 256" stroke="#ffd9b8" stroke-opacity=".35"
            stroke-width="1.4" stroke-dasharray="4 4" fill="none" stroke-linecap="round"/>

      <path d="${star(100, 190, 16, 7)}" fill="url(#stf-gold)" stroke="#9e6c16" stroke-width="1" stroke-linejoin="round"/>
      <circle cx="96" cy="185" r="2.2" fill="#fff" opacity=".7"/>

      <g fill="url(#stf-fur)">
        <rect x="40" y="94" width="120" height="42" rx="16"/>
        ${furBumps()}
      </g>
      <g fill="none" stroke="#b9c5d8" stroke-width=".8" stroke-linecap="round" opacity=".45">${furTexture()}</g>

      <g transform="translate(36 100)">
        <path d="${HOLLY_LEAF}" fill="#2f8f5b" stroke="#1d6440" stroke-width=".8" transform="rotate(-28) scale(1.15)"/>
        <path d="${HOLLY_LEAF}" fill="#3aa36a" stroke="#1d6440" stroke-width=".8" transform="translate(4 10) rotate(18) scale(1.1)"/>
        <path d="M2 1 L22 -9 M6 11 L26 18" stroke="#1d6440" stroke-width=".7" opacity=".7"/>
        <circle cx="24" cy="2" r="5" fill="url(#stf-berry)"/>
        <circle cx="31" cy="7" r="4.6" fill="url(#stf-berry)"/>
        <circle cx="24" cy="11" r="4.3" fill="url(#stf-berry)"/>
        <circle cx="22.5" cy="0.5" r="1.2" fill="#fff" opacity=".8"/>
        <circle cx="29.6" cy="5.6" r="1.1" fill="#fff" opacity=".8"/>
      </g>

      <g fill="#f2f6fd">
        <ellipse cx="52" cy="301" rx="26" ry="6.5"/>
        <ellipse cx="88" cy="303" rx="22" ry="5"/>
        <ellipse cx="192" cy="300" rx="20" ry="5.5"/>
      </g>
      <g fill="#fff">
        <circle cx="36" cy="292" r="1.3" opacity=".9"/><circle cx="200" cy="291" r="1.1" opacity=".8"/>
        <circle cx="112" cy="305" r="1" opacity=".8"/>
      </g>
    </svg>`;

  const LETTER_SVG = `
    <svg viewBox="0 0 34 84" aria-hidden="true">
      <defs>
        <linearGradient id="stf-roll" x1="0" x2="1">
          <stop offset="0" stop-color="#cfb27a"/><stop offset=".35" stop-color="#fff8e6"/>
          <stop offset=".7" stop-color="#f0ddb0"/><stop offset="1" stop-color="#c29f60"/>
        </linearGradient>
        <radialGradient id="stf-seal" cx=".35" cy=".3" r=".8">
          <stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#e5ae3c"/><stop offset="1" stop-color="#94640f"/>
        </radialGradient>
      </defs>
      <rect x="4" y="4" width="26" height="78" rx="5" fill="url(#stf-roll)" stroke="#a9874c" stroke-width=".8"/>
      <ellipse cx="17" cy="5" rx="13" ry="3.4" fill="#f8ecd2" stroke="#a9874c" stroke-width=".8"/>
      <path d="M11 5 a6 2.2 0 1 0 12 0 a4.2 1.5 0 1 0 -8.4 0 a2.4 .8 0 1 0 4.8 0" fill="none" stroke="#c4a266" stroke-width=".7"/>
      <rect x="4" y="16" width="26" height="6.5" fill="#c62f36"/>
      <path d="M17 22 l-5 13 l4 -3 l1 5 Z M17 22 l5 12 l-4 -2.5 l-1 5 Z" fill="#a8222b"/>
      <circle cx="17" cy="19.5" r="8.2" fill="url(#stf-seal)" stroke="#86580c" stroke-width=".8"/>
      <path d="${star(17, 19.5, 4.6, 2)}" fill="#9a6a12" opacity=".75"/>
    </svg>`;

  /* ---------- Styles ---------- */
  const CSS = `
  .w-stiefel { container: stiefel / size; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .w-stiefel .stf {
    position: absolute; inset: 0;
    display: flex; flex-direction: column; align-items: center;
    gap: clamp(8px, 1.8cqh, 16px);
  }
  .w-stiefel .stf-stage {
    position: relative; flex: 1; min-height: 0; width: 100%;
    container-type: size; display: grid; place-items: center;
  }
  .w-stiefel .stf-stage::before {
    content: ''; position: absolute; left: 50%; top: 54%;
    width: min(96cqw, 86cqh); aspect-ratio: 1; transform: translate(-50%, -50%);
    border-radius: 50%; pointer-events: none;
    background: radial-gradient(circle, rgba(255,118,108,.24), rgba(255,179,138,.1) 38%, rgba(195,139,255,.07) 55%, transparent 70%);
  }
  .w-stiefel .stf-boot {
    position: relative; height: min(96cqh, 100cqw * 1.409); aspect-ratio: ${VB_W} / ${VB_H};
    container-type: inline-size; isolation: isolate; transform-origin: 50% 94%;
  }
  .w-stiefel .stf-boot > svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  .w-stiefel .stf-backsvg { z-index: 0; }
  .w-stiefel .stf-front { z-index: 2; filter: drop-shadow(0 12px 18px rgba(0,0,0,.45)); }
  .w-stiefel .stf-boot.rustle { animation: stiefel-rustle .75s ease-in-out; }
  @keyframes stiefel-rustle {
    20% { transform: rotate(-3deg); } 40% { transform: rotate(2.6deg); }
    60% { transform: rotate(-1.8deg); } 80% { transform: rotate(1deg); }
  }

  /* Sachen im Stiefel */
  .w-stiefel .stf-item {
    position: absolute; z-index: 1; padding: 0; border: 0; background: none; color: inherit;
    display: grid; place-items: center; line-height: 1; font-family: inherit;
    cursor: grab; touch-action: none; outline: none; -webkit-tap-highlight-color: transparent;
    transform-origin: 50% 85%;
    transform: rotate(var(--r));
    animation: stiefel-wobble 3.4s ease-in-out infinite; animation-delay: var(--d);
    filter: drop-shadow(0 5px 6px rgba(0,0,0,.45));
  }
  .w-stiefel .stf-item:focus-visible { filter: drop-shadow(0 0 10px var(--aurora1)); }
  .w-stiefel .stf-item.drag {
    z-index: 3; animation: none; cursor: grabbing;
    transform: translate(var(--dx, 0px), var(--dy, 0px)) rotate(var(--r)) scale(1.14);
  }
  .w-stiefel .stf-item.back {
    animation: none;
    transform: translate(var(--dx, 0px), var(--dy, 0px)) rotate(var(--r));
    transition: transform .5s cubic-bezier(.3,1.6,.5,1);
  }
  .w-stiefel .stf-item.gone { visibility: hidden; animation: none; }
  @keyframes stiefel-wobble {
    0%, 100% { transform: rotate(var(--r)) translateY(0); }
    50% { transform: rotate(calc(var(--r) + 5deg)) translateY(-4%); }
  }

  /* Brief ganz unten */
  .w-stiefel .stf-letter {
    position: absolute; z-index: 1; left: 41.4%; top: 33.5%; width: 15.45%; height: 27.1%;
    padding: 0; border: 0; background: none; cursor: pointer; outline: none;
    -webkit-tap-highlight-color: transparent; pointer-events: none;
    transform: translateY(0) rotate(0deg);
    transition: transform 1s cubic-bezier(.3,1.35,.45,1);
  }
  .w-stiefel .stf-letter svg { display: block; width: 100%; height: 100%; overflow: visible; }
  .w-stiefel .stf.letter-ready .stf-letter {
    transform: translateY(-58%) rotate(7deg); pointer-events: auto;
    animation: stiefel-glow 2.2s ease-in-out 1s infinite;
  }
  .w-stiefel .stf-letter:focus-visible { filter: drop-shadow(0 0 10px var(--aurora1)); }
  @keyframes stiefel-glow {
    0%, 100% { filter: drop-shadow(0 0 0 rgba(255,210,120,0)); }
    50% { filter: drop-shadow(0 0 12px rgba(255,210,120,.85)); }
  }

  /* Regal / Notizen */
  .w-stiefel .stf-side {
    flex-shrink: 0; width: 100%;
    display: flex; flex-direction: column; align-items: center; gap: clamp(6px, 1.4cqh, 12px);
  }
  .w-stiefel .stf-head {
    display: none; font-size: .7rem; letter-spacing: .22em; text-transform: uppercase; color: var(--muted);
  }
  .w-stiefel .stf-list { list-style: none; margin: 0; padding: 0; display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
  .w-stiefel .stf-card { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .w-stiefel .stf-slot {
    flex-shrink: 0; width: 46px; height: 46px; padding: 0; border-radius: 50%;
    display: grid; place-items: center; font-size: 25px; line-height: 1; font-family: inherit;
    border: 1.5px dashed rgba(255,255,255,.22); background: rgba(255,255,255,.03);
    color: inherit; cursor: default; outline: none; -webkit-tap-highlight-color: transparent;
    transition: box-shadow .3s, background .3s;
  }
  .w-stiefel .stf-card.filled .stf-slot {
    border: 1px solid rgba(255,255,255,.28); background: rgba(255,255,255,.11); cursor: pointer;
  }
  .w-stiefel .stf-card.active .stf-slot { box-shadow: 0 0 0 2px var(--aurora1), 0 0 18px rgba(94,242,192,.35); }
  .w-stiefel .stf-slot:focus-visible { box-shadow: 0 0 0 2px var(--aurora1); }
  .w-stiefel .stf-card.pop .stf-slot { animation: stiefel-pop .55s cubic-bezier(.2,1.7,.4,1); }
  @keyframes stiefel-pop { from { transform: scale(.4); } }
  .w-stiefel .stf-txt { display: none; }

  .w-stiefel .stf-note {
    width: min(100%, 440px); min-height: 66px;
    display: flex; align-items: center; gap: 12px;
    padding: 9px 16px 9px 12px; border-radius: 14px;
    background: linear-gradient(170deg, #fffaf0, #f7ead0);
    color: #3b2a1a; transform: rotate(-.8deg);
    box-shadow: 0 10px 26px rgba(0,0,0,.35), inset 0 0 0 1px rgba(160,120,60,.18);
  }
  .w-stiefel .stf-note.flip { animation: stiefel-note .45s cubic-bezier(.2,1.4,.4,1); }
  @keyframes stiefel-note { from { transform: rotate(-.8deg) translateY(8px) scale(.94); opacity: 0; } }
  .w-stiefel .stf-note-ico { font-size: 30px; line-height: 1; flex-shrink: 0; }
  .w-stiefel .stf-note b, .w-stiefel .stf-txt b {
    display: block; font-family: 'Fraunces', serif; font-style: italic; font-weight: 500; font-size: 1rem; line-height: 1.2;
  }
  .w-stiefel .stf-note span span, .w-stiefel .stf-txt span {
    display: block; font-family: 'Caveat', cursive; font-weight: 500; font-size: 1.18rem; line-height: 1.12; color: #6a3f22;
  }

  .w-stiefel .stf-hint { font-size: .82rem; color: var(--aurora1); text-align: center; min-height: 1.3em; }
  .w-stiefel .stf-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: var(--aurora1); animation: stiefel-blink 1.6s ease-in-out infinite;
  }
  .w-stiefel .stf-hint:empty { visibility: hidden; }
  @keyframes stiefel-blink { 50% { opacity: .25; } }

  /* breit: Stiefel links, Regal rechts */
  @container stiefel (min-aspect-ratio: 1/1) {
    .w-stiefel .stf { flex-direction: row; align-items: stretch; gap: 3cqw; }
    .w-stiefel .stf-stage { flex: 1.1; height: 100%; }
    .w-stiefel .stf-side { flex: .9; width: auto; max-width: 440px; justify-content: center; }
  }
  /* breit und hoch genug: jede Sache als eigener Zettel */
  @container stiefel (min-aspect-ratio: 1/1) and (min-height: 560px) {
    .w-stiefel .stf-side { align-items: stretch; gap: clamp(10px, 2cqh, 18px); }
    .w-stiefel .stf-head { display: block; padding-left: 4px; }
    .w-stiefel .stf-list { flex-direction: column; flex-wrap: nowrap; gap: clamp(8px, 1.6cqh, 14px); }
    .w-stiefel .stf-card {
      padding: clamp(8px, 1.4cqh, 12px) 14px; border-radius: 14px; min-height: 72px;
      border: 1px dashed rgba(255,255,255,.14); background: rgba(255,255,255,.03);
    }
    .w-stiefel .stf-card .stf-txt { display: flex; flex-direction: column; min-width: 0; }
    .w-stiefel .stf-card:not(.filled) .stf-txt b { color: var(--muted); font-size: .9rem; }
    .w-stiefel .stf-card.filled {
      border: 1px solid transparent; color: #3b2a1a;
      background: linear-gradient(170deg, #fffaf0, #f6e8cb);
      box-shadow: 0 10px 24px rgba(0,0,0,.3);
    }
    .w-stiefel .stf-card.filled:nth-child(odd) { transform: rotate(-.7deg); }
    .w-stiefel .stf-card.filled:nth-child(even) { transform: rotate(.6deg); }
    .w-stiefel .stf-card.filled .stf-slot { background: rgba(120,80,30,.07); border-color: rgba(120,80,30,.15); }
    .w-stiefel .stf-card.active .stf-slot { box-shadow: none; }
    .w-stiefel .stf-card.pop { animation: stiefel-note .5s cubic-bezier(.2,1.4,.4,1); }
    .w-stiefel .stf-note { display: none; }
  }

  /* Seite aus dem Goldenen Buch */
  .w-stiefel .stf-book {
    position: absolute; inset: 0; z-index: 5; border-radius: 16px;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: clamp(8px, 2cqh, 16px); padding: 2cqh 2cqw;
    background: radial-gradient(circle at 50% 42%, rgba(255,206,120,.16), transparent 62%), linear-gradient(170deg, #181e38, #0b0f1e);
  }
  .w-stiefel .stf-book[hidden] { display: none; }
  .w-stiefel .stf-book.show { animation: stiefel-fade .4s ease both; }
  @keyframes stiefel-fade { from { opacity: 0; } }
  .w-stiefel .stf-page {
    --fit: 1;
    position: relative; width: min(100%, 640px); min-height: 0; flex-shrink: 1; overflow: hidden;
    padding: calc(clamp(14px, 3.4cqh, 32px) * var(--fit)) clamp(18px, 4.5cqw, 40px) calc(clamp(12px, 3cqh, 26px) * var(--fit));
    border-radius: 6px; color: #3b2a14;
    background:
      radial-gradient(120% 70% at 50% 0%, rgba(255,255,255,.75), transparent 60%),
      radial-gradient(80% 60% at 100% 100%, rgba(214,170,90,.25), transparent 70%),
      linear-gradient(170deg, #fffaf0, #f6e7c4 65%, #edd7a6);
    box-shadow: 0 0 0 2px #d6ad55, 0 0 0 5px #fbecc6, 0 0 0 7px #b5832c,
                0 26px 60px rgba(0,0,0,.55), 0 0 70px rgba(255,196,100,.35);
  }
  .w-stiefel .stf-page::before {
    content: ''; position: absolute; inset: 8px; border: 1px solid rgba(181,131,44,.5); border-radius: 3px; pointer-events: none;
  }
  .w-stiefel .stf-orn { text-align: center; color: #c0892a; font-size: .78rem; letter-spacing: .7em; padding-left: .7em; }
  .w-stiefel .stf-page h3 {
    margin: calc(clamp(2px, .8cqh, 8px) * var(--fit)) 0 calc(clamp(8px, 2.2cqh, 18px) * var(--fit)); text-align: center;
    font-family: 'Fraunces', serif; font-style: italic; font-weight: 500;
    font-size: calc(clamp(1.2rem, min(5cqh, 7.4cqw), 2.2rem) * var(--fit)); line-height: 1.1;
    background: linear-gradient(90deg, #7d4f0e, #c99026 50%, #7d4f0e);
    -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .w-stiefel .stf-page ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: clamp(2px, 1cqh, 9px); }
  .w-stiefel .stf-page li {
    position: relative; padding-left: 1.45em;
    font-family: 'Caveat', cursive; font-weight: 500; font-size: calc(clamp(1.05rem, min(4.2cqh, 5.8cqw), 1.75rem) * var(--fit)); line-height: 1.12;
  }
  .w-stiefel .stf-page li::before { content: '★'; position: absolute; left: .1em; top: .1em; color: #d39b33; font-size: .8em; }
  .w-stiefel .stf-sign {
    margin-top: calc(clamp(6px, 1.8cqh, 14px) * var(--fit)); text-align: right;
    font-family: 'Caveat', cursive; font-weight: 700; font-size: calc(clamp(1.15rem, min(4.4cqh, 6cqw), 1.7rem) * var(--fit)); color: #8f1f25;
  }
  .w-stiefel .stf-real {
    flex-shrink: 0; max-width: min(100%, 520px); text-align: center;
    padding: 10px 18px; border-radius: 999px;
    font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(.95rem, 3.4cqh, 1.15rem); color: #ffe2cf;
    background: rgba(255,179,138,.14); border: 1px solid rgba(255,179,138,.6);
    animation: stiefel-warm 2.4s ease-in-out infinite;
  }
  .w-stiefel .stf-real:empty { display: none; }
  @keyframes stiefel-warm {
    0%, 100% { box-shadow: 0 0 0 0 rgba(255,179,138,.0), 0 0 18px rgba(255,179,138,.15); }
    50% { box-shadow: 0 0 0 6px rgba(255,179,138,.08), 0 0 32px rgba(255,179,138,.4); }
  }
  .w-stiefel .stf-back-btn {
    flex-shrink: 0; padding: 8px 16px; border-radius: 999px; cursor: pointer;
    font: 500 .82rem 'Inter', system-ui, sans-serif; color: #fff;
    background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.25);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); transition: background .2s;
  }
  .w-stiefel .stf-back-btn:hover { background: rgba(255,255,255,.22); }

  /* Ausrollen & Zeile für Zeile */
  .w-stiefel .stf-book.show .stf-page { animation: stiefel-unroll 1s cubic-bezier(.3,.75,.25,1) both; }
  @keyframes stiefel-unroll {
    from { clip-path: inset(-90px -90px 100% -90px); transform: translateY(-4%) scale(.97); }
    to   { clip-path: inset(-90px -90px -90px -90px); transform: none; }
  }
  .w-stiefel .stf-book.show .stf-page h3,
  .w-stiefel .stf-book.show .stf-page li,
  .w-stiefel .stf-book.show .stf-sign,
  .w-stiefel .stf-book.show .stf-real,
  .w-stiefel .stf-book.show .stf-back-btn {
    animation: stiefel-line .7s ease both; animation-delay: calc(.75s + var(--k, 0) * .5s);
  }
  @keyframes stiefel-line { from { opacity: 0; transform: translateY(6px); filter: blur(3px); } }
  .w-stiefel .stf-book.show .stf-real { animation: stiefel-line .7s ease both, stiefel-warm 2.4s ease-in-out infinite; animation-delay: calc(.75s + var(--k, 0) * .5s), calc(1.5s + var(--k, 0) * .5s); }

  @media (prefers-reduced-motion: reduce) {
    .w-stiefel .stf-item, .w-stiefel .stf.letter-ready .stf-letter, .w-stiefel .stf-real { animation: none; }
    .w-stiefel .stf-book.show .stf-page, .w-stiefel .stf-book.show .stf-page * { animation: none !important; }
  }

  .door-back.stiefel-back {
    background: radial-gradient(circle at 50% 60%, rgba(255,110,100,.45), rgba(195,139,255,.22) 70%);
    font-size: clamp(2rem, 8cqmin, 4.4rem);
  }
  `;

  registerWidget('stiefel', {
    css: CSS,
    icon: '🎅',
    doorBack(back) {
      back.classList.add('stiefel-back');
      back.textContent = '🎅';
    },
    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const items = Array.isArray(cfg.items) && cfg.items.length ? cfg.items : DEFAULT_ITEMS;
      const book = Object.assign({ title: 'Aus dem Goldenen Buch', lines: [], sign: 'Der Nikolaus' }, cfg.book || {});
      const lines = Array.isArray(book.lines) ? book.lines : [];
      const st = ctx.state;
      const n = items.length;
      st.taken = (Array.isArray(st.taken) ? st.taken : [])
        .filter((i, k, a) => Number.isInteger(i) && i >= 0 && i < n && a.indexOf(i) === k);

      const timers = new Set(), ghosts = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
      const sound = fn => { const ac = ctx.audio && ctx.audio(); if (ac) { try { fn(ac); } catch {} } };

      /* Lage der Sachen in der Stiefelöffnung */
      const SIZE = n > 5 ? 42 : 50;
      const span = n > 1 ? Math.min(78, 27 * (n - 1)) : 0;
      const itemHtml = items.map((it, i) => {
        const f = n > 1 ? i / (n - 1) - .5 : 0;
        const cx = 100 + f * span;
        const top = 44 + (i % 2 ? 9 : 0) + Math.abs(f) * 10;
        const rot = f * 36 + (i % 2 ? 5 : -4);
        const style = [
          `left:${((cx - SIZE / 2) / VB_W * 100).toFixed(2)}%`,
          `top:${(top / VB_H * 100).toFixed(2)}%`,
          `width:${(SIZE / VB_W * 100).toFixed(2)}%`,
          `height:${(SIZE / VB_H * 100).toFixed(2)}%`,
          `font-size:${(SIZE / VB_W * 100 * .84).toFixed(2)}cqw`,
          `--r:${rot.toFixed(1)}deg`, `--d:${(-i * .8).toFixed(1)}s`
        ].join(';');
        return `<button class="stf-item" data-i="${i}" style="${style}" aria-label="${esc(it.name)} aus dem Stiefel holen">${esc(it.icon)}</button>`;
      }).join('');

      el.innerHTML = `
        <div class="stf">
          <div class="stf-stage">
            <div class="stf-boot">
              ${BACK_SVG}
              <div class="stf-items">
                ${itemHtml}
                <button class="stf-letter" aria-label="Brief vom Nikolaus öffnen">${LETTER_SVG}</button>
              </div>
              ${FRONT_SVG}
            </div>
          </div>
          <div class="stf-side">
            <div class="stf-head">Aus dem Stiefel</div>
            <ol class="stf-list">
              ${items.map(() => `
                <li class="stf-card">
                  <button class="stf-slot" tabindex="-1" aria-label=""></button>
                  <span class="stf-txt"><b>noch im Stiefel …</b></span>
                </li>`).join('')}
            </ol>
            <div class="stf-note" aria-live="polite"></div>
            <div class="stf-hint"></div>
          </div>
          <div class="stf-book" hidden>
            <div class="stf-page" role="document">
              <div class="stf-orn">✦✦✦</div>
              <h3 style="--k:0">${esc(book.title)}</h3>
              <ul>${lines.map((l, k) => `<li style="--k:${k + 1}">${esc(l)}</li>`).join('')}</ul>
              <div class="stf-sign" style="--k:${lines.length + 1}">— ${esc(book.sign)} 🎅</div>
            </div>
            <div class="stf-real" style="--k:${lines.length + 2}">${esc(cfg.hint || '')}</div>
            <button class="stf-back-btn" style="--k:${lines.length + 2.6}">↩ Zum Stiefel</button>
          </div>
        </div>`;

      const root = el.querySelector('.stf');
      const boot = el.querySelector('.stf-boot');
      const itemEls = [...el.querySelectorAll('.stf-item')];
      const cards = [...el.querySelectorAll('.stf-card')];
      const note = el.querySelector('.stf-note');
      const hint = el.querySelector('.stf-hint');
      const letter = el.querySelector('.stf-letter');
      const bookEl = el.querySelector('.stf-book');
      const page = el.querySelector('.stf-page');

      function fillCard(k, i, pop) {
        const c = cards[k], it = items[i];
        c.classList.add('filled');
        c.dataset.item = i;
        const slot = c.querySelector('.stf-slot');
        slot.textContent = it.icon;
        slot.tabIndex = 0;
        slot.setAttribute('aria-label', it.name);
        c.querySelector('.stf-txt').innerHTML = `<b>${esc(it.name)}</b>${it.note ? `<span>${esc(it.note)}</span>` : ''}`;
        if (pop) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
      }

      function showNote(i, animate = true) {
        const it = i == null ? { icon: '🎅', name: 'Der Nikolaus war da!', note: 'Schau mal, was er dir dagelassen hat …' } : items[i];
        note.innerHTML = `<span class="stf-note-ico">${esc(it.icon)}</span>
          <span><b>${esc(it.name)}</b>${it.note ? `<span>${esc(it.note)}</span>` : ''}</span>`;
        if (animate) { note.classList.remove('flip'); void note.offsetWidth; note.classList.add('flip'); }
        cards.forEach(c => c.classList.toggle('active', i != null && c.dataset.item === String(i)));
      }

      function setHint() {
        const left = n - st.taken.length;
        hint.textContent =
          st.taken.length === 0 ? 'Zieh etwas aus dem Stiefel'
          : left > 0 ? (left === 1 ? 'Eine Sache steckt noch drin' : `Noch ${left} Sachen im Stiefel`)
          : !st.letter ? 'Ganz unten steckt noch was … ✉️'
          : 'Tipp auf den Brief, um ihn nochmal zu lesen';
      }

      function letterReady(animated) {
        root.classList.add('letter-ready');
        if (animated && !ctx.reduced) {
          boot.classList.remove('rustle'); void boot.offsetWidth; boot.classList.add('rustle');
          sound(ac => rustle(ac));
        }
        setHint();
      }

      /* Seite so klein stellen, dass alles draufpasst (egal wie viele Zeilen) */
      function fitPage() {
        if (bookEl.hidden) return;
        let fit = 1;
        page.style.setProperty('--fit', '1');
        while (page.scrollHeight > page.clientHeight + 1 && fit > .55) {
          fit -= .05;
          page.style.setProperty('--fit', fit.toFixed(2));
        }
      }

      function openBook(animated) {
        st.letter = true; ctx.save(); setHint();
        bookEl.hidden = false;
        fitPage();
        bookEl.classList.remove('show');
        if (animated && !ctx.reduced) {
          void bookEl.offsetWidth;
          bookEl.classList.add('show');
          sound(ac => { rustle(ac, .35, .1); [2637, 3136, 3951, 5274].forEach((f, k) => bell(ac, f / 2, .5 + k * .14, .05)); });
          later(() => ctx.confetti(page), 900 + (lines.length + 2) * 500);
        }
        if (animated) bookEl.querySelector('.stf-back-btn').focus({ preventScroll: true });
      }

      function take(i, btn) {
        if (st.taken.includes(i)) return;
        const from = btn.getBoundingClientRect();
        const fontPx = parseFloat(getComputedStyle(btn).fontSize) || 40;
        const rot = parseFloat(btn.style.getPropertyValue('--r')) || 0;
        btn.classList.remove('drag', 'back');
        btn.classList.add('gone');
        btn.blur();
        st.taken.push(i); ctx.save();
        const k = st.taken.length - 1;
        cards[k].dataset.item = i;
        const done = () => {
          fillCard(k, i, true);
          showNote(i);
          setHint();
          sound(ac => bell(ac, NOTES[k % NOTES.length]));
          if (st.taken.length === n) later(() => letterReady(true), 650);
        };
        if (ctx.reduced) return done();

        const slot = cards[k].querySelector('.stf-slot');
        const to = slot.getBoundingClientRect();
        const g = document.createElement('span');
        g.textContent = items[i].icon;
        g.setAttribute('aria-hidden', 'true');
        g.style.cssText = `position:fixed;left:0;top:0;z-index:30;pointer-events:none;line-height:1;` +
          `font-size:${fontPx}px;will-change:transform;filter:drop-shadow(0 12px 14px rgba(0,0,0,.5))`;
        document.body.appendChild(g); ghosts.add(g);
        const gw = g.offsetWidth, gh = g.offsetHeight;
        const x0 = from.left + from.width / 2 - gw / 2, y0 = from.top + from.height / 2 - gh / 2;
        const x1 = to.left + to.width / 2 - gw / 2, y1 = to.top + to.height / 2 - gh / 2;
        const s1 = (parseFloat(getComputedStyle(slot).fontSize) || 25) / fontPx;
        const peak = Math.max(8, Math.min(y0, y1) - Math.max(50, Math.abs(x1 - x0) * .25));
        const spin = x1 >= x0 ? 1 : -1;
        const anim = g.animate([
          { transform: `translate(${x0}px, ${y0}px) rotate(${rot}deg) scale(1.14)` },
          { transform: `translate(${(x0 + x1) / 2}px, ${peak}px) rotate(${rot + spin * 160}deg) scale(1.3)`, offset: .45 },
          { transform: `translate(${x1}px, ${y1}px) rotate(${spin * 360}deg) scale(${s1})` }
        ], { duration: 820, easing: 'cubic-bezier(.4,.1,.3,1)' });
        sound(ac => bell(ac, NOTES[k % NOTES.length] * 1.5, 0, .025));
        anim.onfinish = () => { g.remove(); ghosts.delete(g); done(); };
      }

      function springBack(btn) {
        btn.classList.remove('drag');
        btn.classList.add('back');
        btn.style.setProperty('--dx', '0px');
        btn.style.setProperty('--dy', '0px');
        later(() => btn.classList.remove('back'), 520);
      }

      /* Ziehen (oder antippen) */
      itemEls.forEach(btn => {
        const i = +btn.dataset.i;
        let start = null, moved = false;
        btn.addEventListener('pointerdown', e => {
          if (start || btn.classList.contains('gone') || e.button > 0) return;
          e.preventDefault();
          ctx.audio && ctx.audio();
          try { btn.setPointerCapture(e.pointerId); } catch {}
          start = { x: e.clientX, y: e.clientY, id: e.pointerId };
          moved = false;
          btn.classList.remove('back');
          btn.style.setProperty('--dx', '0px');
          btn.style.setProperty('--dy', '0px');
          btn.classList.add('drag');
        });
        btn.addEventListener('pointermove', e => {
          if (!start || e.pointerId !== start.id) return;
          const dx = e.clientX - start.x, dy = e.clientY - start.y;
          if (Math.hypot(dx, dy) > 6) moved = true;
          btn.style.setProperty('--dx', dx + 'px');
          btn.style.setProperty('--dy', dy + 'px');
          if (dy < -Math.min(boot.clientHeight * .3, 140)) { start = null; take(i, btn); }   // weit genug herausgezogen
        });
        const end = e => {
          if (!start || e.pointerId !== start.id) return;
          const dy = e.clientY - start.y;
          start = null;
          if (!moved || dy < -Math.min(boot.clientHeight * .1, 46)) take(i, btn);
          else springBack(btn);
        };
        btn.addEventListener('pointerup', end);
        btn.addEventListener('pointercancel', e => {
          if (start && e.pointerId === start.id) { start = null; springBack(btn); }
        });
        btn.addEventListener('click', e => { if (e.detail === 0) take(i, btn); });   // Tastatur
      });

      cards.forEach(c => c.querySelector('.stf-slot').addEventListener('click', () => {
        if (c.dataset.item != null && c.classList.contains('filled')) showNote(+c.dataset.item);
      }));
      letter.addEventListener('click', () => { ctx.audio && ctx.audio(); openBook(true); });
      bookEl.querySelector('.stf-back-btn').addEventListener('click', () => {
        bookEl.hidden = true;
        bookEl.classList.remove('show');
        letter.focus({ preventScroll: true });
      });

      /* gespeicherten Stand wiederherstellen */
      st.taken.forEach((i, k) => { itemEls[i].classList.add('gone'); fillCard(k, i, false); });
      showNote(st.taken.length ? st.taken[st.taken.length - 1] : null, false);
      if (st.taken.length === n) letterReady(false);
      else if (st.letter) delete st.letter;          // Liste wurde geändert → Brief kommt wieder ganz am Schluss
      if (st.taken.length === n && st.letter) openBook(false);
      setHint();

      const ro = new ResizeObserver(() => fitPage());
      ro.observe(el);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPage);

      return () => {
        ro.disconnect();
        timers.forEach(clearTimeout); timers.clear();
        ghosts.forEach(g => g.remove()); ghosts.clear();
      };
    }
  });
})();
