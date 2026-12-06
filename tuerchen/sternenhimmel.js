/* Türchen 10 – Sternenhimmel
   Nummerierte Sterne der Reihe nach verbinden (tippen oder durchziehen) → ein Herz-Sternbild.
   Rätsel (cfg.decoys): zusätzliche Lockvogel-Sterne tragen dieselben Zahlen (nie die 1) –
   welcher davon zum Sternbild gehört, muss man an der Form erraten. Danach verblassen sie.
   Ohne Zahlen (cfg.numbers: false): die richtigen Sterne zwischen den Lockvögeln finden – in beliebiger
   Reihenfolge antippen; gefundene Nachbarn verbinden sich, bis das ganze Sternbild dasteht.
   Versteckt: danach fliegen ab und zu Sternschnuppen vorbei – wer eine antippt, darf sich was wünschen. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const SPARK = 'M0,-10 C.9,-2.4 2.4,-.9 10,0 C2.4,.9 .9,2.4 0,10 C-.9,2.4 -2.4,.9 -10,0 C-2.4,-.9 -.9,-2.4 0,-10Z';
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0, 2349.32, 2637.02];
  let uid = 0;

  /* kleiner, wiederholbarer Zufall (damit Bäume & Sterne beim Drehen gleich bleiben) */
  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Herzkurve, nach Bogenlänge gleichmäßig in n Sterne geteilt; Stern 1 = Kerbe oben in der Mitte */
  const shapes = {};
  function heartShape(n) {
    if (shapes[n]) return shapes[n];
    const f = t => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
    const S = 1440, dense = [], len = [0];
    for (let i = 0; i <= S; i++) {
      dense.push(f(i / S * Math.PI * 2));
      if (i) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of dense) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    const W = maxX - minX, H = maxY - minY;
    const norm = ([x, y]) => [(x - minX) / W, (y - minY) / H];
    const pts = [];
    for (let k = 0; k < n; k++) {
      const target = len[S] * k / n;
      let i = 0;
      while (len[i] < target) i++;
      pts.push(norm(dense[i]));
    }
    // ein Hauch Unregelmäßigkeit, damit es wie ein echtes Sternbild aussieht
    pts.forEach((p, k) => {
      if (k === 0 || k === n / 2) return;
      p[0] += Math.sin((k + 1) * 12.9898) * .016;
      p[1] += Math.cos((k + 1) * 78.233) * .016;
    });
    const outline = dense.filter((_, i) => i % 6 === 0).map(norm);
    return (shapes[n] = { pts, outline, aspect: H / W });
  }

  function customShape(points) {
    const pts = points.map(p => [+p[0], +p[1]]);
    return { pts, outline: pts.slice(), aspect: 1 };
  }

  const css = `
.w-sternenhimmel { container: sternenhimmel / size; }
.w-sternenhimmel .sh-sky {
  position: absolute; inset: 0; overflow: hidden; border-radius: 16px;
  background: #050816; cursor: pointer;
  touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  box-shadow: 0 0 0 1px var(--line), 0 18px 50px rgba(0,0,0,.45), 0 0 70px rgba(106,168,255,.15);
}
.w-sternenhimmel .sh-bg, .w-sternenhimmel .sh-svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.w-sternenhimmel .sh-svg { pointer-events: none; overflow: visible; }
.w-sternenhimmel .sh-fill { opacity: 0; transition: opacity 1.8s ease .2s; }
.w-sternenhimmel .sh-done .sh-fill { opacity: 1; }
.w-sternenhimmel .sh-line { fill: none; stroke-width: 2.4; stroke-linecap: round; transition: stroke-dashoffset .4s ease-out; }
.w-sternenhimmel .sh-rubber { fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-dasharray: 2 7; opacity: .75; }

.w-sternenhimmel .sh-stars { position: absolute; inset: 0; pointer-events: none; }
.w-sternenhimmel .sh-star { position: absolute; width: 0; height: 0; --s: calc(clamp(18px, 6.2cqmin, 30px) * var(--k, 1)); }
.w-sternenhimmel .sh-spark {
  position: absolute; width: var(--s); height: var(--s); left: calc(var(--s) / -2); top: calc(var(--s) / -2);
  fill: #fff; overflow: visible;
  filter: drop-shadow(0 0 3px rgba(255,255,255,.9)) drop-shadow(0 0 9px rgba(106,168,255,.85));
  animation: sternenhimmel-twinkle 3.2s ease-in-out infinite var(--d, 0s);
}
.w-sternenhimmel .sh-halo {
  position: absolute; width: calc(var(--s) * 2); height: calc(var(--s) * 2);
  left: calc(var(--s) * -1); top: calc(var(--s) * -1);
  border-radius: 50%; border: 1.5px solid var(--aurora1); opacity: 0;
}
.w-sternenhimmel .sh-star.sh-next .sh-halo { animation: sternenhimmel-halo 1.7s ease-out infinite; }
.w-sternenhimmel .sh-star.sh-on .sh-spark { fill: #eafff7; filter: drop-shadow(0 0 4px #5ef2c0) drop-shadow(0 0 12px rgba(94,242,192,.85)); }
.w-sternenhimmel .sh-star.sh-pop .sh-spark { animation: sternenhimmel-pop .5s cubic-bezier(.2,1.6,.4,1); }
.w-sternenhimmel .sh-num {
  position: absolute; left: var(--nx, 0); top: var(--ny, 0); transform: translate(-50%, -50%);
  font: 600 clamp(10px, 2.7cqmin, 13px)/1 'Inter', system-ui, sans-serif;
  color: rgba(238,241,251,.62); text-shadow: 0 1px 4px #000; transition: opacity .6s, color .3s;
}
.w-sternenhimmel .sh-star.sh-next .sh-num, .w-sternenhimmel .sh-star.sh-cand .sh-num { color: var(--aurora1); }
.w-sternenhimmel .sh-decoy { transition: opacity 1.6s ease .3s; }
.w-sternenhimmel .sh-sky.sh-done .sh-decoy { opacity: .18; }
.w-sternenhimmel .sh-done .sh-decoy .sh-spark { animation: none; }
.w-sternenhimmel .sh-nonum .sh-num { display: none; }
.w-sternenhimmel .sh-decoy.sh-miss { opacity: .32; }
.w-sternenhimmel .sh-decoy.sh-miss .sh-spark { animation: none; }
.w-sternenhimmel .sh-star.sh-on .sh-num { opacity: .3; }
.w-sternenhimmel .sh-done .sh-num { opacity: 0; }
.w-sternenhimmel .sh-star.sh-wrong { animation: sternenhimmel-shake .45s; }
.w-sternenhimmel .sh-done .sh-spark { animation: sternenhimmel-pulse 2.6s ease-in-out infinite var(--d, 0s); }

.w-sternenhimmel .sh-hint {
  position: absolute; left: 12px; right: 12px; bottom: clamp(10px, 3.2cqh, 22px);
  text-align: center; font-size: .82rem; color: var(--aurora1); pointer-events: none;
  text-shadow: 0 1px 6px rgba(0,0,0,.9); transition: opacity .4s;
}
.w-sternenhimmel .sh-hint::before, .w-sternenhimmel .sh-tip::before {
  content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
  border-radius: 50%; background: var(--aurora1); animation: sternenhimmel-blink 1.6s ease-in-out infinite;
}
.w-sternenhimmel .sh-hint:empty { opacity: 0; }
.w-sternenhimmel .sh-tip {
  position: absolute; left: 50%; top: 60px; transform: translateX(-50%); white-space: nowrap;
  font-size: .82rem; color: var(--aurora1); pointer-events: none; text-shadow: 0 1px 6px rgba(0,0,0,.9);
  opacity: 0; transition: opacity .5s;
}
.w-sternenhimmel .sh-tip.sh-show { opacity: 1; }

.w-sternenhimmel .sh-text {
  position: absolute; left: 0; right: 0; bottom: 0; padding: 0 18px clamp(12px, 4cqh, 30px);
  text-align: center; pointer-events: none;
  opacity: 0; transform: translateY(12px); transition: opacity 1.2s ease .5s, transform 1.2s ease .5s;
}
.w-sternenhimmel .sh-done .sh-text { opacity: 1; transform: none; }
.w-sternenhimmel .sh-name {
  font-family: 'Fraunces', serif; font-style: italic; font-weight: 400;
  font-size: clamp(1.25rem, 6cqmin, 2.3rem); line-height: 1.15;
  background: linear-gradient(100deg, #fff 10%, var(--aurora1) 45%, var(--aurora2) 70%, var(--aurora3));
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.w-sternenhimmel .sh-msg {
  margin: 6px auto 0; max-width: 34em;
  font-size: clamp(.8rem, 3cqmin, 1.05rem); line-height: 1.45;
  color: rgba(238,241,251,.86); text-shadow: 0 1px 6px rgba(0,0,0,.85);
}

.w-sternenhimmel .sh-wish {
  position: absolute; left: 50%; top: 40%; width: max-content; max-width: 60%;
  transform: translate(-50%, -50%) scale(.7); opacity: 0; pointer-events: none; text-align: center;
  font: 700 clamp(1.3rem, 6.4cqmin, 2.5rem)/1.05 'Caveat', cursive; color: #fff3e6;
  text-shadow: 0 0 14px rgba(255,179,138,.85), 0 2px 10px rgba(0,0,0,.6);
  transition: opacity .8s ease, transform .8s cubic-bezier(.2,1.4,.4,1);
}
.w-sternenhimmel .sh-wish.sh-show { opacity: 1; transform: translate(-50%, -50%) scale(1); }

.w-sternenhimmel .sh-meteor { position: absolute; left: 0; top: 0; width: 76px; height: 76px; margin: -38px 0 0 -38px; cursor: pointer; z-index: 3; touch-action: none; }
.w-sternenhimmel .sh-meteor i {
  position: absolute; left: 50%; top: 50%; height: 2px; width: clamp(80px, 24cqmin, 170px); margin-top: -1px;
  transform-origin: 0 50%; border-radius: 2px;
  background: linear-gradient(90deg, rgba(255,255,255,.95), rgba(195,139,255,.55) 35%, rgba(106,168,255,0));
}
.w-sternenhimmel .sh-meteor b {
  position: absolute; left: 50%; top: 50%; width: 5px; height: 5px; margin: -2.5px; border-radius: 50%;
  background: #fff; box-shadow: 0 0 8px 3px rgba(255,255,255,.85), 0 0 20px 6px rgba(106,168,255,.6);
}
.w-sternenhimmel .sh-burst { position: absolute; width: 0; height: 0; pointer-events: none; z-index: 4; }
.w-sternenhimmel .sh-burst span { position: absolute; left: -6px; top: -8px; font-size: 14px; line-height: 1; color: #fff; text-shadow: 0 0 8px var(--aurora1), 0 0 2px #fff; }

.w-sternenhimmel .sh-again {
  position: absolute; top: 12px; left: 12px; z-index: 5; display: none;
  min-height: 40px; padding: 8px 15px; border-radius: 999px;
  font: 500 .78rem 'Inter', system-ui, sans-serif; color: #fff; cursor: pointer;
  background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); transition: background .2s;
}
.w-sternenhimmel .sh-again:hover { background: rgba(255,255,255,.24); }
.w-sternenhimmel .sh-done .sh-again { display: block; }

.door-back.sternenhimmel-back { background: radial-gradient(120% 90% at 50% 0%, #1b2c5e, #070b18 72%); }
.door-back.sternenhimmel-back svg { width: 82%; height: 82%; overflow: visible; }

@keyframes sternenhimmel-twinkle { 0%, 100% { transform: scale(1) rotate(0deg); opacity: 1; } 50% { transform: scale(.78) rotate(8deg); opacity: .82; } }
@keyframes sternenhimmel-pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.28); } }
@keyframes sternenhimmel-pop { 0% { transform: scale(.6); } 60% { transform: scale(1.7); } 100% { transform: scale(1); } }
@keyframes sternenhimmel-halo { 0% { transform: scale(.4); opacity: .9; } 100% { transform: scale(1.15); opacity: 0; } }
@keyframes sternenhimmel-shake { 20% { transform: translateX(-5px); } 40% { transform: translateX(5px); } 60% { transform: translateX(-3px); } 80% { transform: translateX(3px); } }
@keyframes sternenhimmel-blink { 50% { opacity: .25; } }
`;

  function build(el, ctx) {
    const cfg = Object.assign({ name: 'Unser Sternbild', message: '', wish: 'Wünsch dir was ✨' }, ctx.cfg || {});
    const st = ctx.state;
    const shape = Array.isArray(cfg.points) && cfg.points.length >= 3 ? customShape(cfg.points) : heartShape(cfg.stars || 12);
    const n = shape.pts.length;
    const id = 'sh' + (++uid);
    const findMode = cfg.numbers === false;          // ohne Zahlen: richtige Sterne finden statt der Reihe nach

    el.innerHTML = `
      <div class="sh-sky${findMode ? ' sh-nonum' : ''}" role="application" aria-label="${findMode ? 'Sternenhimmel: finde die Sterne unseres Sternbilds' : 'Sternenhimmel: verbinde die Sterne der Reihe nach'}">
        <canvas class="sh-bg" aria-hidden="true"></canvas>
        <svg class="sh-svg" aria-hidden="true">
          <defs>
            <linearGradient id="${id}-g" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#5ef2c0"/><stop offset=".5" stop-color="#6aa8ff"/><stop offset="1" stop-color="#c38bff"/>
            </linearGradient>
            <radialGradient id="${id}-f" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#ffb3cf" stop-opacity=".36"/>
              <stop offset=".55" stop-color="#c38bff" stop-opacity=".17"/>
              <stop offset="1" stop-color="#6aa8ff" stop-opacity=".05"/>
            </radialGradient>
            <filter id="${id}-glow" filterUnits="userSpaceOnUse">
              <feGaussianBlur stdDeviation="2.6" result="b"/>
              <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <path class="sh-fill" fill="url(#${id}-f)"/>
          <g class="sh-lines" filter="url(#${id}-glow)"></g>
          <line class="sh-rubber" stroke="url(#${id}-g)" visibility="hidden"/>
        </svg>
        <div class="sh-stars"></div>
        <div class="sh-wish" aria-live="polite"></div>
        <div class="sh-meteors"></div>
        <div class="sh-text"><div class="sh-name"></div><div class="sh-msg"></div></div>
        <div class="sh-hint" aria-live="polite"></div>
        <div class="sh-tip">Schnell – tipp die Sternschnuppe an 🌠</div>
        <button class="sh-again" type="button">↺ Nochmal</button>
      </div>`;

    const $ = s => el.querySelector(s);
    const sky = $('.sh-sky'), cv = $('.sh-bg'), svg = $('.sh-svg');
    const linesG = $('.sh-lines'), rubber = $('.sh-rubber'), fillPath = $('.sh-fill');
    const grad = $(`#${id}-g`), fillGrad = $(`#${id}-f`), glow = $(`#${id}-glow`);
    const starsBox = $('.sh-stars'), wishEl = $('.sh-wish'), meteorsBox = $('.sh-meteors');
    const hint = $('.sh-hint'), tip = $('.sh-tip'), again = $('.sh-again');
    $('.sh-name').textContent = cfg.name;
    $('.sh-msg').textContent = cfg.message;
    wishEl.textContent = cfg.wish;

    function starEl(label, k, decoy) {
      const d = document.createElement('div');
      d.className = decoy ? 'sh-star sh-decoy' : 'sh-star';
      d.style.setProperty('--d', (-((k * 0.83) % 3.2)).toFixed(2) + 's');
      d.innerHTML = `<span class="sh-halo"></span><svg class="sh-spark" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${SPARK}"/></svg><span class="sh-num">${label}</span>`;
      starsBox.appendChild(d);
      return d;
    }
    const starScale = Math.max(.5, Math.min(2, +cfg.starScale || 1));   // Sternbild-Sterne größer als die Lockvögel
    const stars = shape.pts.map((p, i) => {
      const d = starEl(i + 1, i, false);
      if (starScale !== 1) d.style.setProperty('--k', starScale);
      return { el: d, num: d.querySelector('.sh-num'), label: i + 1, nx: p[0], ny: p[1], x: 0, y: 0 };
    });
    // Lockvögel: dieselben Zahlen 2 … n noch einmal (die 1 bleibt eindeutig, damit der Anfang klar ist)
    const nDecoys = Math.max(0, Math.min(3 * (n - 1), Math.round(+cfg.decoys) || 0));
    const decoys = Array.from({ length: nDecoys }, (_, k) => {
      const label = 2 + (k % (n - 1));
      const d = starEl(label, n + k * 1.7, true);
      return { el: d, num: d.querySelector('.sh-num'), label, decoy: true, hidden: false, x: -999, y: -999 };
    });
    const all = stars.concat(decoys);

    let alive = true, done = false, seq = [];
    const found = new Set(), missed = new Set();      // nur im Finde-Modus
    let w = 0, h = 0, box = { x: 0, y: 0, w: 0, h: 0, cx: 0, cy: 0 };

    /* ---------- Klänge ---------- */
    function tone(freq, { dur = 1.1, vol = .05, delay = 0, type = 'sine' } = {}) {
      const ac = ctx.audio && ctx.audio();
      if (!ac) return;
      const t = ac.currentTime + delay + .01;
      const g = ac.createGain();
      g.connect(ac.destination);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + .012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      [[1, 1], [2.01, .22], [3.98, .07]].forEach(([m, v]) => {
        const o = ac.createOscillator(), og = ac.createGain();
        o.type = type; o.frequency.value = freq * m; og.gain.value = v;
        o.connect(og).connect(g);
        o.start(t); o.stop(t + dur + .05);
      });
    }
    const chime = k => tone(SCALE[k % SCALE.length], { dur: 1.2, vol: .05 });
    const thud = () => tone(174.6, { dur: .28, vol: .045, type: 'triangle' });
    const arpeggio = () => [0, 2, 4, 5, 7, 9, 12].forEach((k, i) => tone(SCALE[k], { dur: 1.6, vol: .04, delay: i * .09 }));
    const sparkle = () => [9, 11, 12, 10, 12].forEach((k, i) => tone(SCALE[k], { dur: .7, vol: .03, delay: i * .06 }));

    /* ---------- Hintergrund: Himmel, Nordlicht, funkelnde Sterne, Hügel mit Bäumen ---------- */
    const c = cv.getContext('2d');
    let dpr = 1, skyLayer = null, hillLayer = null, bgStars = [], raf = 0;
    const AS = 6;                                   // Nordlicht in grober Auflösung malen → weich hochskaliert
    const aur = document.createElement('canvas'), ag = aur.getContext('2d');
    const bands = [
      { color: '94,242,192', y: .34, len: .26, f: 1.1, s: .22, p: 0, a: .16 },
      { color: '195,139,255', y: .26, len: .2, f: 1.7, s: .17, p: 2.1, a: .12 },
      { color: '106,168,255', y: .4, len: .16, f: .8, s: .27, p: 4.2, a: .1 }
    ];
    bands.forEach(b => {
      const s = document.createElement('canvas');
      s.width = 1; s.height = 128;
      const g = s.getContext('2d'), lg = g.createLinearGradient(0, 0, 0, 128);
      lg.addColorStop(0, `rgba(${b.color},0)`);
      lg.addColorStop(.7, `rgba(${b.color},.45)`);
      lg.addColorStop(.94, `rgba(${b.color},1)`);
      lg.addColorStop(1, `rgba(${b.color},0)`);
      g.fillStyle = lg; g.fillRect(0, 0, 1, 128);
      b.strip = s;
    });

    function layer() {
      const l = document.createElement('canvas');
      l.width = Math.round(w * dpr); l.height = Math.round(h * dpr);
      const g = l.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      return [l, g];
    }
    const ridge = x => h * .915 + Math.sin(x / w * Math.PI * 1.3 + .6) * h * .028 + Math.sin(x / w * Math.PI * 4.1) * h * .008;

    function sizeCanvas() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      let g;
      [skyLayer, g] = layer();
      const sg = g.createLinearGradient(0, 0, 0, h);
      sg.addColorStop(0, '#03060f'); sg.addColorStop(.55, '#0a1430'); sg.addColorStop(1, '#16204a');
      g.fillStyle = sg; g.fillRect(0, 0, w, h);
      const glowG = g.createRadialGradient(w * .5, h * .42, 0, w * .5, h * .42, Math.max(w, h) * .6);
      glowG.addColorStop(0, 'rgba(106,168,255,.08)'); glowG.addColorStop(1, 'rgba(106,168,255,0)');
      g.fillStyle = glowG; g.fillRect(0, 0, w, h);

      [hillLayer, g] = layer();
      const r = rng(1012);
      g.fillStyle = '#02040b';
      g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w + 4; x += 4) g.lineTo(x, ridge(x));
      g.lineTo(w, h); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(200,220,255,.07)'; g.lineWidth = 1.2;
      g.beginPath();
      for (let x = 0; x <= w + 4; x += 4) x ? g.lineTo(x, ridge(x) + .5) : g.moveTo(x, ridge(x) + .5);
      g.stroke();
      const unit = Math.max(.7, Math.min(1.4, h / 600));
      const count = Math.round(w / 22);
      for (let k = 0; k < count; k++) {
        const x = r() * w, base = ridge(x) + 2, th = (9 + r() * 16) * unit, tw = th * .42;
        g.fillStyle = '#02040b';
        for (let tier = 0; tier < 3; tier++) {
          const ty = base - th * tier * .3, tth = th * (1 - tier * .22);
          g.beginPath();
          g.moveTo(x - tw * (1 - tier * .22), ty);
          g.lineTo(x, ty - tth * .62);
          g.lineTo(x + tw * (1 - tier * .22), ty);
          g.closePath(); g.fill();
        }
      }
      const fade = g.createLinearGradient(0, h * .62, 0, h);
      fade.addColorStop(0, 'rgba(3,5,12,0)'); fade.addColorStop(1, 'rgba(3,5,12,.5)');
      g.fillStyle = fade; g.fillRect(0, h * .62, w, h * .38);

      const rs = rng(77);
      const num = Math.max(140, Math.min(700, Math.round(w * h / 1100)));
      const tints = ['255,255,255', '255,255,255', '255,255,255', '200,220,255', '255,226,200', '220,200,255'];
      bgStars = Array.from({ length: num }, () => ({
        x: rs() * w, y: rs() * h * .93,
        r: rs() ** 3 * 1.35 + .3,
        a: .2 + rs() * .65,
        ph: rs() * Math.PI * 2, sp: .5 + rs() * 1.8,
        c: tints[Math.floor(rs() * tints.length)]
      }));
      aur.width = Math.max(1, Math.ceil(w / AS)); aur.height = Math.max(1, Math.ceil(h / AS));
      if (ctx.reduced || !raf) draw(0);
    }

    function draw(t) {
      if (!skyLayer) return;
      c.clearRect(0, 0, w, h);
      c.drawImage(skyLayer, 0, 0, w, h);
      ag.clearRect(0, 0, aur.width, aur.height);
      ag.globalCompositeOperation = 'lighter';
      for (const b of bands) {
        for (let xi = -2; xi < aur.width + 2; xi++) {
          const x = xi * AS, ph = x / w * Math.PI * 2;
          const y = h * b.y + Math.sin(ph * b.f + t * b.s + b.p) * h * .05 + Math.sin(ph * b.f * 2.7 - t * b.s * 1.3) * h * .015;
          const len = h * b.len * (.55 + .45 * Math.sin(ph * 1.7 + t * b.s * .7 + b.p));
          ag.globalAlpha = b.a * (.6 + .4 * Math.sin(ph * 3 + t * .6 + b.p));
          ag.drawImage(b.strip, xi, (y - len) / AS, 1.6, len / AS);
        }
      }
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.imageSmoothingEnabled = true;
      c.drawImage(aur, 0, 0, aur.width * AS, aur.height * AS);
      c.restore();
      for (const s of bgStars) {
        c.globalAlpha = s.a * (ctx.reduced ? .85 : .55 + .45 * Math.sin(s.ph + t * s.sp));
        c.fillStyle = `rgb(${s.c})`;
        c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.2832); c.fill();
      }
      c.globalAlpha = 1;
      c.drawImage(hillLayer, 0, 0, w, h);
    }
    const loop = ms => { if (!alive) return; draw(ms / 1000); raf = requestAnimationFrame(loop); };

    /* ---------- Layout ---------- */
    function layout() {
      const nw = sky.clientWidth, nh = sky.clientHeight;
      if (!nw || !nh) return;
      const resized = nw !== w || nh !== h;
      w = nw; h = nh;
      const textSpace = Math.max(70, h * .22);
      const maxW = w * .8, maxH = (h - textSpace) * .86;
      const bw = Math.min(maxW, maxH / shape.aspect), bh = bw * shape.aspect;
      const top = Math.max(h * .05, (h - textSpace - bh) / 2 + h * .04);
      box = { w: bw, h: bh, x: (w - bw) / 2, y: top, cx: w / 2, cy: top + bh * .45 };
      const off = Math.max(15, Math.min(22, bw * .055));
      stars.forEach(s => {
        s.x = box.x + s.nx * bw; s.y = box.y + s.ny * bh;
        s.el.style.left = s.x + 'px'; s.el.style.top = s.y + 'px';
        const dx = s.x - box.cx, dy = s.y - box.cy, L = Math.hypot(dx, dy) || 1;
        s.num.style.setProperty('--nx', (dx / L * off).toFixed(1) + 'px');
        s.num.style.setProperty('--ny', (dy / L * off).toFixed(1) + 'px');
      });
      placeDecoys(textSpace, off);
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      [['x1', box.x], ['y1', box.y], ['x2', box.x + bw], ['y2', box.y + bh]].forEach(([k, v]) => grad.setAttribute(k, v));
      [['cx', box.cx], ['cy', box.y + bh * .42], ['r', bw * .62]].forEach(([k, v]) => fillGrad.setAttribute(k, v));
      [['x', 0], ['y', 0], ['width', w], ['height', h]].forEach(([k, v]) => glow.setAttribute(k, v));
      fillPath.setAttribute('d', 'M' + shape.outline.map(([x, y]) => `${(box.x + x * bw).toFixed(1)},${(box.y + y * bh).toFixed(1)}`).join('L') + 'Z');
      wishEl.style.left = box.cx + 'px';
      wishEl.style.top = (box.y + bh * .42) + 'px';
      wishEl.style.maxWidth = (bw * .62) + 'px';
      renderLines();
      if (resized) sizeCanvas();
    }

    /* Lockvögel verteilen: wiederholbarer Zufall, mit Abstand zu allen anderen Sternen (eindeutig antippbar)
       und nie auf der Strecke vom Vorgänger zum echten Stern derselben Zahl (sonst stört er beim Durchziehen) */
    function segDist(x, y, a, b) {
      const vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / L2));
      return Math.hypot(x - a.x - t * vx, y - a.y - t * vy);
    }
    function placeDecoys(textSpace, off) {
      if (!decoys.length) return;
      const r = rng(1012 + decoys.length);
      const sep = hitR() * 2.2, pad = Math.max(24, off + 10);
      const x0 = pad, x1 = w - pad;
      const y0 = Math.max(pad, h * .05), y1 = Math.min(h - textSpace, h * .86) - pad * .5;
      const placed = stars.map(s => [s.x, s.y]);
      decoys.forEach(d => {
        const a = stars[d.label - 2], b = stars[d.label - 1];
        d.hidden = true;
        for (let t = 0; t < 800 && y1 > y0; t++) {
          const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0);
          if (placed.some(([px, py]) => Math.hypot(px - x, py - y) < sep)) continue;
          if (segDist(x, y, a, b) < sep * .75) continue;
          d.x = x; d.y = y; d.hidden = false;
          placed.push([x, y]);
          break;
        }
        d.el.style.display = d.hidden ? 'none' : '';
        d.el.style.left = d.x + 'px'; d.el.style.top = d.y + 'px';
        const dx = d.x - box.cx, dy = d.y - box.cy, L = Math.hypot(dx, dy) || 1;
        d.num.style.setProperty('--nx', (dx / L * off).toFixed(1) + 'px');
        d.num.style.setProperty('--ny', (dy / L * off).toFixed(1) + 'px');
      });
    }

    function lineEl(a, b) {
      const ln = document.createElementNS(NS, 'line');
      ln.setAttribute('class', 'sh-line');
      ln.setAttribute('stroke', `url(#${id}-g)`);
      ln.setAttribute('x1', a.x); ln.setAttribute('y1', a.y);
      ln.setAttribute('x2', b.x); ln.setAttribute('y2', b.y);
      linesG.appendChild(ln);
      return ln;
    }
    function renderLines() {
      linesG.textContent = '';
      if (findMode) { for (let k = 0; k < n; k++) if (found.has(k) && found.has((k + 1) % n)) lineEl(stars[k], stars[(k + 1) % n]); return; }
      for (let k = 1; k < seq.length; k++) lineEl(stars[seq[k - 1]], stars[seq[k]]);
    }
    function addLine(a, b) {
      const ln = lineEl(a, b), L = Math.hypot(b.x - a.x, b.y - a.y);
      if (ctx.reduced) return;
      ln.style.strokeDasharray = L;
      ln.style.strokeDashoffset = L;
      ln.getBoundingClientRect();
      ln.style.strokeDashoffset = 0;
    }

    const expected = () => done ? -1 : seq.length < n ? seq.length : 0;
    function paintStars() {
      if (findMode) {
        stars.forEach((s, i) => s.el.classList.toggle('sh-on', found.has(i)));
        decoys.forEach((d, k) => d.el.classList.toggle('sh-miss', missed.has(n + k)));
        return;
      }
      const next = expected(), want = next >= 0 ? next + 1 : -1;
      stars.forEach((s, i) => {
        s.el.classList.toggle('sh-on', seq.includes(i));
        // mit Lockvögeln verrät kein pulsierender Ring mehr den richtigen Stern
        s.el.classList.toggle('sh-next', i === next && !decoys.length);
      });
      // alle Sterne mit der gesuchten Zahl leuchten auf – welcher davon passt, ist das Rätsel
      all.forEach(s => s.el.classList.toggle('sh-cand', decoys.length > 0 && s.label === want && !(s.decoy && s.hidden)));
    }
    function paintHint() {
      if (findMode) {
        hint.textContent = done ? ''
          : found.size === 0 ? 'Tipp die Sterne an, die zu unserem Sternbild gehören'
          : `${found.size} von ${n} Sternen gefunden ✨`;
        return;
      }
      hint.textContent = done ? ''
        : seq.length === 0 ? 'Fang bei der 1 an – tippen oder durchziehen'
        : seq.length === n ? 'Und zurück zur 1 ✨'
        : `Weiter zur ${seq.length + 1}`;
    }

    /* ---------- Verbinden ---------- */
    let dragging = false, pid = null;
    const hitR = () => Math.max(24, Math.min(36, box.w * .08));
    function local(e) {
      const r = sky.getBoundingClientRect();
      return { x: (e.clientX - r.left) * w / r.width, y: (e.clientY - r.top) * h / r.height };
    }
    /* Index in all[]: 0 … n-1 sind die echten Sterne, danach die Lockvögel */
    function hitStar(p) {
      let best = -1, bd = Infinity;
      all.forEach((s, i) => {
        if (s.decoy && s.hidden) return;
        const d = Math.hypot(s.x - p.x, s.y - p.y);
        if (d < bd) { bd = d; best = i; }
      });
      return bd <= hitR() ? best : -1;
    }
    function pop(i) {
      const e = stars[i].el;
      e.classList.remove('sh-pop'); void e.offsetWidth; e.classList.add('sh-pop');
      setTimeout(() => e.classList.remove('sh-pop'), 520);
    }
    function wrong(i) {
      const s = all[i], e = s.el;
      e.classList.remove('sh-wrong'); void e.offsetWidth; e.classList.add('sh-wrong');
      thud();
      if (s.decoy && s.label === expected() + 1) hint.textContent = `Falsche ${s.label} – die gehört zu einem anderen Sternbild 😉`;
    }
    const isDecoyOfNext = i => i >= n && all[i].label === expected() + 1;
    function find(i) {
      if (i >= n) {                                   // Lockvogel
        wrong(i);
        missed.add(i);
        paintStars();
        hint.textContent = 'Der gehört nicht dazu 😉';
        return;
      }
      if (found.has(i)) { pop(i); return; }
      found.add(i);
      // mit schon gefundenen Nachbarn im Sternbild verbinden (Linie wächst vom Nachbarn zum neuen Stern)
      [(i + n - 1) % n, (i + 1) % n].forEach(j => { if (found.has(j)) addLine(stars[j], stars[i]); });
      chime(found.size - 1);
      pop(i);
      if (found.size === n) complete(false);
      else { paintStars(); paintHint(); }
    }

    function connect(i) {
      const prev = seq.length ? seq[seq.length - 1] : -1;
      seq.push(i);
      if (prev >= 0) addLine(stars[prev], stars[i]);
      chime(seq.length - 1);
      pop(i);
      if (seq.length === n + 1) complete(false);
      else { paintStars(); paintHint(); }
    }
    function updateRubber(p) {
      const a = stars[seq[seq.length - 1]];
      rubber.setAttribute('x1', a.x); rubber.setAttribute('y1', a.y);
      rubber.setAttribute('x2', p.x); rubber.setAttribute('y2', p.y);
      rubber.setAttribute('visibility', 'visible');
    }
    function endDrag() {
      dragging = false; pid = null;
      rubber.setAttribute('visibility', 'hidden');
    }

    sky.addEventListener('pointerdown', e => {
      if (e.target.closest('.sh-meteor, .sh-again')) return;
      ctx.audio && ctx.audio();
      if (done) return;
      e.preventDefault();
      const p = local(e), i = hitStar(p);
      if (i < 0) return;
      if (findMode) { find(i); return; }             // nur antippen – Durchziehen würde das Rätsel aushebeln
      const next = expected(), end = seq.length ? seq[seq.length - 1] : -1;
      if (i === next) connect(i);
      else if (i !== end) { wrong(i); return; }
      if (done) return;
      dragging = true; pid = e.pointerId;
      try { sky.setPointerCapture(pid); } catch {}
      updateRubber(p);
    });
    sky.addEventListener('pointermove', e => {
      if (!dragging || e.pointerId !== pid) return;
      const p = local(e), next = expected();
      if (next >= 0 && Math.hypot(stars[next].x - p.x, stars[next].y - p.y) <= hitR()) {
        connect(next);
        if (done) return;
      } else if (decoys.length) {
        const i = hitStar(p);
        if (i >= 0 && isDecoyOfNext(i)) { wrong(i); endDrag(); return; }
      }
      updateRubber(p);
    });
    sky.addEventListener('pointerup', endDrag);
    sky.addEventListener('pointercancel', endDrag);

    function heartRect() {
      const r = sky.getBoundingClientRect();
      return { left: r.left + box.x, top: r.top + box.y, width: box.w, height: box.h };
    }

    function complete(instant) {
      done = true;
      endDrag();
      sky.classList.add('sh-done');
      paintStars(); paintHint();
      if (!st.done) { st.done = true; ctx.save(); ctx.repaintDoor(); }
      if (instant) {
        if (st.wished) wishEl.classList.add('sh-show');
        startMeteors(1800);
        return;
      }
      arpeggio();
      setTimeout(() => { if (alive) ctx.confetti(heartRect()); }, 450);
      startMeteors(4200);
    }

    /* ---------- Sternschnuppen (versteckt) ---------- */
    let meteorTimer = 0, misses = 0;
    const flying = new Set();
    function startMeteors(delay) {
      clearTimeout(meteorTimer);
      meteorTimer = setTimeout(spawn, delay);
    }
    function burst(x, y) {
      const b = document.createElement('div');
      b.className = 'sh-burst';
      b.style.left = x + 'px'; b.style.top = y + 'px';
      sky.appendChild(b);
      for (let k = 0; k < 12; k++) {
        const s = document.createElement('span');
        s.textContent = k % 3 ? '✦' : '✧';
        b.appendChild(s);
        const a = k / 12 * Math.PI * 2 + Math.random() * .4, v = 40 + Math.random() * 50;
        s.animate([
          { transform: 'translate(0,0) scale(.4)', opacity: 1 },
          { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v}px) scale(1)`, opacity: 1, offset: .6 },
          { transform: `translate(${Math.cos(a) * v * 1.2}px, ${Math.sin(a) * v * 1.2 + 20}px) scale(.3)`, opacity: 0 }
        ], { duration: 1100 + Math.random() * 400, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' });
      }
      setTimeout(() => b.remove(), 1700);
    }
    function makeWish() {
      wishEl.classList.remove('sh-show'); void wishEl.offsetWidth;
      wishEl.classList.add('sh-show');
      tip.classList.remove('sh-show');
      sparkle();
      if (!st.wished) { st.wished = true; ctx.save(); }
    }
    function spawn() {
      if (!alive || !done) return;
      const dir = Math.random() < .5 ? 1 : -1;
      const ang = (16 + Math.random() * 18) * Math.PI / 180;
      const x0 = dir > 0 ? w * (.04 + Math.random() * .3) : w * (.66 + Math.random() * .3);
      const y0 = h * (.05 + Math.random() * .2);
      const dist = Math.max(w * .75, 260);
      const dx = Math.cos(ang) * dist * dir, dy = Math.sin(ang) * dist;
      const m = document.createElement('div');
      m.className = 'sh-meteor';
      m.setAttribute('role', 'button');
      m.setAttribute('aria-label', 'Sternschnuppe – antippen und was wünschen');
      m.innerHTML = `<i style="transform: rotate(${(Math.atan2(-dy, -dx) * 180 / Math.PI).toFixed(1)}deg)"></i><b></b>`;
      meteorsBox.appendChild(m);
      const showTip = misses >= 2 && !st.wished;
      if (showTip) tip.classList.add('sh-show');
      const anim = m.animate([
        { transform: `translate(${x0}px, ${y0}px)`, opacity: 0 },
        { opacity: 1, offset: .1 },
        { opacity: 1, offset: .78 },
        { transform: `translate(${x0 + dx}px, ${y0 + dy}px)`, opacity: 0 }
      ], { duration: ctx.reduced ? 4400 : 3200, easing: 'cubic-bezier(.35,.1,.65,1)', fill: 'forwards' });
      flying.add(anim);
      let caught = false;
      m.addEventListener('pointerdown', ev => {
        ev.preventDefault(); ev.stopPropagation();
        if (caught) return;
        caught = true;
        ctx.audio && ctx.audio();
        const r = m.getBoundingClientRect(), sr = sky.getBoundingClientRect();
        anim.cancel(); flying.delete(anim);
        burst((r.left + r.width / 2 - sr.left) * w / sr.width, (r.top + r.height / 2 - sr.top) * h / sr.height);
        m.remove();
        makeWish();
        startMeteors(5000 + Math.random() * 4000);
      });
      anim.onfinish = () => {
        flying.delete(anim);
        m.remove();
        if (caught) return;
        tip.classList.remove('sh-show');
        misses++;
        startMeteors(3200 + Math.random() * 3800);
      };
    }

    again.addEventListener('click', () => {
      clearTimeout(meteorTimer);
      flying.forEach(a => a.cancel()); flying.clear();
      meteorsBox.textContent = '';
      tip.classList.remove('sh-show');
      wishEl.classList.remove('sh-show');
      done = false; seq = []; found.clear(); missed.clear();
      sky.classList.remove('sh-done');
      renderLines(); paintStars(); paintHint();
    });

    /* ---------- Start ---------- */
    if (st.done) { seq = [...Array(n).keys(), 0]; for (let k = 0; k < n; k++) found.add(k); }
    layout();
    paintStars(); paintHint();
    if (st.done) complete(true);
    const ro = new ResizeObserver(layout);
    ro.observe(sky);
    if (!ctx.reduced) raf = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimeout(meteorTimer);
      flying.forEach(a => a.cancel());
      ro.disconnect();
    };
  }

  registerWidget('sternenhimmel', {
    css,
    icon: '✨',
    doorBack(back, info) {
      const shape = heartShape(12);
      const done = info.state && info.state.done;
      const bw = 78, bh = bw * shape.aspect, ox = (100 - bw) / 2, oy = (100 - bh) / 2;
      const P = shape.pts.map(([x, y]) => [(ox + x * bw).toFixed(1), (oy + y * bh).toFixed(1)]);
      const r = rng(5);
      const dust = Array.from({ length: 26 }, () => `<circle cx="${(r() * 100).toFixed(1)}" cy="${(r() * 100).toFixed(1)}" r="${(r() * .7 + .25).toFixed(2)}" fill="#fff" opacity="${(r() * .5 + .2).toFixed(2)}"/>`).join('');
      // solange das Rätsel offen ist, mischen sich Lockvögel unter die Herz-Sterne (sonst verrät die Tür die Form)
      const want = done ? 0 : Math.max(0, Math.min(30, Math.round(+(info.cfg && info.cfg.decoys)) || 0));
      const lure = [];
      for (let t = 0; t < 600 && lure.length < want; t++) {
        const x = 6 + r() * 88, y = 6 + r() * 88;
        if (P.concat(lure).some(([px, py]) => Math.hypot(px - x, py - y) < 11)) continue;
        lure.push([x.toFixed(1), y.toFixed(1)]);
      }
      P.push(...lure);
      back.classList.add('sternenhimmel-back');
      back.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${dust}
        ${done ? `<polygon points="${P.map(p => p.join(',')).join(' ')}" fill="rgba(255,150,200,.14)" stroke="#5ef2c0" stroke-width="1.4" stroke-linejoin="round" style="filter: drop-shadow(0 0 2px #5ef2c0)"/>` : ''}
        ${P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${done ? 2.3 : 2}" fill="#fff" style="filter: drop-shadow(0 0 2px #fff)"/>`).join('')}
      </svg>`;
    },
    build
  });
})();
