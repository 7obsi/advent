/* =====================================================================
   Eisblumen (Tag 11)
   Ein zugefrorenes Fenster mit Eisblumen, dahinter ein Foto.
   Wegwischen mit dem Finger – oder (versteckt) mit warmer Luft:
   ins Mikro hauchen, dann taut das Eis von der Mitte aus.
   cfg: { src, caption }
   ===================================================================== */
(() => {
  const CSS = `
  .w-eisblumen {
    container: eisblumen / size;
    --eb-f: clamp(10px, 3.2cqmin, 22px);
    display: flex; flex-direction: column; gap: 6px;
    user-select: none; -webkit-user-select: none;
  }
  .w-eisblumen [hidden] { display: none !important; }
  .w-eisblumen .eb-stage {
    flex: 1; min-height: 0;
    display: flex; align-items: center; justify-content: center;
    padding: 2px calc(var(--eb-f) * .7) calc(var(--eb-f) * .9);
  }
  .w-eisblumen .eb-window {
    position: relative; width: 100%; height: 100%;
    max-width: calc(100cqh * 1.45);
    padding: var(--eb-f); border-radius: 8px;
    background:
      repeating-linear-gradient(92deg, rgba(0,0,0,.06) 0 2px, transparent 2px 9px),
      repeating-linear-gradient(88deg, rgba(255,255,255,.035) 0 1px, transparent 1px 13px),
      linear-gradient(180deg, #7a5436, #5a3b25 55%, #452c1b);
    box-shadow:
      0 22px 50px rgba(0,0,0,.55),
      0 0 70px rgba(255,179,138,.13),
      inset 0 1px 0 rgba(255,220,190,.28),
      inset 0 -3px 6px rgba(0,0,0,.35);
  }
  .w-eisblumen .eb-sill {
    position: absolute; z-index: 1;
    left: calc(var(--eb-f) * -.7); right: calc(var(--eb-f) * -.7);
    bottom: calc(var(--eb-f) * -.75); height: calc(var(--eb-f) * 1.1);
    border-radius: 5px;
    background:
      repeating-linear-gradient(90deg, rgba(0,0,0,.07) 0 2px, transparent 2px 11px),
      linear-gradient(180deg, #8a6141, #5d3d27 60%, #422a1a);
    box-shadow: 0 12px 20px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,225,195,.35);
  }
  .w-eisblumen .eb-handle {
    position: absolute; z-index: 2; right: calc(var(--eb-f) * .2); top: 50%;
    width: calc(var(--eb-f) * .55); height: calc(var(--eb-f) * 2.6);
    transform: translateY(-50%); border-radius: 999px;
    background: linear-gradient(90deg, #8c6a2e, #f3d58c 45%, #b38a3c);
    box-shadow: 0 3px 6px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.5);
  }
  .w-eisblumen .eb-glass {
    position: relative; width: 100%; height: 100%; overflow: hidden;
    border-radius: 3px;
    background: linear-gradient(160deg, #cddbee, #9fb4d0);
    box-shadow: inset 0 0 0 1px rgba(0,0,0,.4), inset 0 4px 10px rgba(0,0,0,.45);
    touch-action: none;
  }
  .w-eisblumen .eb-photo {
    position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block;
    opacity: 0; transition: opacity .3s; -webkit-user-drag: none; pointer-events: none;
  }
  .w-eisblumen .eb-glass.ready .eb-photo { opacity: 1; }
  .w-eisblumen .eb-frost {
    position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1;
    transition: opacity 1.2s ease;
    cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34' height='34'%3E%3Ccircle cx='17' cy='17' r='14' fill='rgba(255,255,255,.18)' stroke='white' stroke-width='1.5'/%3E%3C/svg%3E") 17 17, crosshair;
  }
  .w-eisblumen .eb-drops { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; }
  .w-eisblumen .eb-glass.done .eb-frost { opacity: 0; pointer-events: none; }
  .w-eisblumen .eb-breath {
    position: absolute; left: 50%; top: 50%; width: 120%; aspect-ratio: 1; z-index: 3;
    transform: translate(-50%, -50%); pointer-events: none; opacity: 0;
    background: radial-gradient(closest-side, rgba(255,240,226,.5), rgba(255,236,220,.18) 55%, rgba(255,236,220,0));
  }
  .w-eisblumen .eb-rim {
    position: absolute; inset: 0; z-index: 3; pointer-events: none; opacity: 0; transition: opacity 1.4s .3s;
    background:
      radial-gradient(60% 45% at 0 0, rgba(236,244,255,.62), rgba(236,244,255,.18) 45%, transparent 70%),
      radial-gradient(55% 40% at 100% 0, rgba(236,244,255,.5), rgba(236,244,255,.12) 45%, transparent 70%),
      radial-gradient(60% 45% at 0 100%, rgba(236,244,255,.55), rgba(236,244,255,.15) 45%, transparent 70%),
      radial-gradient(60% 45% at 100% 100%, rgba(236,244,255,.62), rgba(236,244,255,.18) 45%, transparent 70%);
    -webkit-mask: radial-gradient(130% 130% at 50% 50%, transparent 40%, #000 75%);
            mask: radial-gradient(130% 130% at 50% 50%, transparent 40%, #000 75%);
  }
  .w-eisblumen .eb-glass.done .eb-rim { opacity: 1; }
  .w-eisblumen .eb-sheen {
    position: absolute; inset: 0; z-index: 4; pointer-events: none;
    background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,.13) 44%, rgba(255,255,255,.04) 50%, transparent 58%);
    background-size: 260% 100%;
    animation: eisblumen-sheen 11s ease-in-out infinite;
  }
  @keyframes eisblumen-sheen { 0% { background-position: 115% 0; } 60%, 100% { background-position: -15% 0; } }
  .w-eisblumen .eb-caption {
    position: absolute; left: 0; right: 0; bottom: 0; z-index: 5;
    padding: 46px 18px 14px; text-align: center; pointer-events: none;
    font: italic 400 clamp(1rem, 4.4cqmin, 1.45rem)/1.25 'Fraunces', serif; color: #fff;
    text-shadow: 0 2px 12px rgba(0,0,0,.6);
    background: linear-gradient(transparent, rgba(0,0,0,.58));
    opacity: 0; transform: translateY(6px); transition: opacity .9s .6s, transform .9s .6s;
  }
  .w-eisblumen .eb-glass.done .eb-caption { opacity: 1; transform: none; }
  .w-eisblumen .eb-caption:empty { display: none; }

  .w-eisblumen .eb-bar {
    flex-shrink: 0; min-height: 44px;
    display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap;
  }
  .w-eisblumen .eb-hint { font-size: .82rem; color: var(--aurora1); }
  .w-eisblumen .eb-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: var(--aurora1); animation: eisblumen-blink 1.6s ease-in-out infinite;
  }
  @keyframes eisblumen-blink { 50% { opacity: .25; } }
  .w-eisblumen .eb-btn {
    min-height: 40px; padding: 0 15px; border-radius: 999px; cursor: pointer;
    font: 500 .8rem/1 'Inter', system-ui, sans-serif; color: #fff;
    background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.22);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    transition: background .2s, border-color .2s, box-shadow .3s;
  }
  .w-eisblumen .eb-btn:hover { background: rgba(255,255,255,.2); }
  .w-eisblumen .eb-mic { color: var(--muted); }
  .w-eisblumen .eb-mic.on {
    color: #fff; border-color: rgba(255,179,138,.7);
    animation: eisblumen-pulse 1.5s ease-out infinite;
  }
  @keyframes eisblumen-pulse {
    0% { box-shadow: 0 0 0 0 rgba(255,179,138,.55); }
    100% { box-shadow: 0 0 0 12px rgba(255,179,138,0); }
  }
  @container eisblumen (max-height: 380px) {
    .w-eisblumen .eb-bar { min-height: 40px; }
  }

  .door-back.eisblumen-back {
    background:
      radial-gradient(circle at 28% 22%, rgba(255,255,255,.6), transparent 42%),
      radial-gradient(circle at 80% 85%, rgba(255,255,255,.35), transparent 40%),
      linear-gradient(160deg, #d6e4f6, #92b1d8 60%, #6c8cc0);
  }
  `;

  const rand = (a, b) => a + Math.random() * (b - a);

  function canvasOf(w, h, dpr) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return c;
  }

  /* Foto weichgezeichnet (cover) – als Grund für das Milchglas; klappt auch ohne ctx.filter */
  function drawBlurredCover(g, img, w, h) {
    if (!img.naturalWidth) return;
    const ir = img.naturalWidth / img.naturalHeight, r = w / h;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
    if (ir > r) { sw = sh * r; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / r; sy = (img.naturalHeight - sh) / 2; }
    const a = document.createElement('canvas');
    a.width = Math.max(4, Math.round(w / 4)); a.height = Math.max(4, Math.round(h / 4));
    const ag = a.getContext('2d'); ag.imageSmoothingQuality = 'high';
    ag.drawImage(img, sx, sy, sw, sh, 0, 0, a.width, a.height);
    const b = document.createElement('canvas');
    b.width = Math.max(3, Math.round(a.width / 5)); b.height = Math.max(3, Math.round(a.height / 5));
    const bg = b.getContext('2d'); bg.imageSmoothingQuality = 'high';
    bg.drawImage(a, 0, 0, b.width, b.height);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(b, 0, 0, w, h);
  }

  /* Eiskristall wie ein Farnwedel: Hauptast mit Seitenästen im ~60°-Winkel */
  function grow(x, y, ang, len, depth, t0, out, K) {
    if (len < 4) return;
    const step = Math.max(3.2, len / 13);
    const bend = rand(-.025, .025);
    let px = x, py = y, a = ang, dist = 0, i = 0;
    while (dist < len) {
      const nx = px + Math.cos(a) * step, ny = py + Math.sin(a) * step;
      out.push({ x1: px, y1: py, x2: nx, y2: ny, d: depth, t: t0 + dist * K });
      if (depth > 0 && i > 0 && dist < len * .9) {
        const rem = len - dist;
        const bl = rem * rand(.3, .5);
        const side = i % 2 ? 1 : -1;
        grow(nx, ny, a + side * rand(.95, 1.12), bl, depth - 1, t0 + dist * K, out, K);
        if (Math.random() < .55) grow(nx, ny, a - side * rand(.95, 1.12), bl * rand(.6, .9), depth - 1, t0 + dist * K, out, K);
      }
      a += bend + rand(-.07, .07);
      px = nx; py = ny; dist += step; i++;
    }
  }

  /* kleiner sechsarmiger Eisstern mitten auf der Scheibe */
  function star(x, y, len, t0, out, K) {
    const rot = rand(0, Math.PI / 3);
    for (let k = 0; k < 6; k++) grow(x, y, rot + k * Math.PI / 3, len, 1, t0, out, K);
  }

  function makeFrost(w, h, dpr, img) {
    const base = canvasOf(w, h, dpr), b = base.getContext('2d');
    b.fillStyle = '#a9bcd6'; b.fillRect(0, 0, w, h);
    drawBlurredCover(b, img, w, h);
    b.fillStyle = 'rgba(205,221,243,.7)'; b.fillRect(0, 0, w, h);
    const rg = b.createRadialGradient(w / 2, h * .48, Math.min(w, h) * .12, w / 2, h / 2, Math.hypot(w, h) * .56);
    rg.addColorStop(0, 'rgba(235,243,255,0)'); rg.addColorStop(1, 'rgba(242,248,255,.62)');
    b.fillStyle = rg; b.fillRect(0, 0, w, h);
    const bottom = b.createLinearGradient(0, h * .7, 0, h);
    bottom.addColorStop(0, 'rgba(244,249,255,0)'); bottom.addColorStop(1, 'rgba(244,249,255,.38)');
    b.fillStyle = bottom; b.fillRect(0, 0, w, h);
    for (let i = 0, n = w * h / 40; i < n; i++) {
      b.fillStyle = `rgba(255,255,255,${Math.random() * .26})`;
      const s = rand(.6, 1.6);
      b.fillRect(Math.random() * w, Math.random() * h, s, s);
    }

    const m = Math.min(w, h), segs = [], K = 3.4;
    const edges = [[0, 0, w, 0, 0, 1], [w, 0, w, h, -1, 0], [0, h, w, h, 0, -1], [0, 0, 0, h, 1, 0]];
    for (const [x0, y0, x1, y1, nx, ny] of edges) {
      const L = Math.hypot(x1 - x0, y1 - y0), bottomEdge = ny === -1;
      for (let s = rand(6, 30); s < L; s += rand(26, 52)) {
        const x = x0 + (x1 - x0) * s / L, y = y0 + (y1 - y0) * s / L;
        const a = Math.atan2(ny, nx) + rand(-.7, .7);
        grow(x, y, a, m * rand(.09, bottomEdge ? .34 : .26), 2, rand(0, 320), segs, K);
      }
    }
    [[0, 0], [w, 0], [w, h], [0, h]].forEach(([x, y]) => {
      for (let k = 0; k < 2; k++) {
        const a = Math.atan2(h / 2 - y, w / 2 - x) + rand(-.35, .35);
        grow(x, y, a, m * rand(.3, .44), 2, rand(0, 150), segs, K);
      }
    });
    for (let k = 0, n = Math.round(w * h / 26000) + 3; k < n; k++) {
      star(rand(w * .12, w * .88), rand(h * .12, h * .88), m * rand(.025, .055), rand(300, 900), segs, K);
    }
    segs.sort((p, q) => p.t - q.t);
    return { base, segs };
  }

  const STYLE = {   // je Asttiefe: Kern- und Leuchtstrich
    2: { w: 1.35, a: .82 }, 1: { w: .9, a: .66 }, 0: { w: .6, a: .5 }
  };
  function drawSegs(g, segs, from, to) {
    if (to <= from) return;
    g.lineCap = 'round';
    for (const pass of ['glow', 'core']) {
      for (const d of [2, 1, 0]) {
        const st = STYLE[d];
        g.beginPath();
        let any = false;
        for (let i = from; i < to; i++) {
          const s = segs[i];
          if (s.d !== d) continue;
          g.moveTo(s.x1, s.y1); g.lineTo(s.x2, s.y2); any = true;
        }
        if (!any) continue;
        if (pass === 'glow') { g.lineWidth = st.w * 4; g.strokeStyle = 'rgba(255,255,255,.08)'; }
        else { g.lineWidth = st.w; g.strokeStyle = `rgba(255,255,255,${st.a})`; }
        g.stroke();
      }
    }
  }

  function glints(g, segs, w, h) {
    const n = Math.round(Math.min(90, w * h / 5000));
    for (let i = 0; i < n && segs.length; i++) {
      const s = segs[(Math.random() * segs.length) | 0];
      const r = rand(1.5, 4);
      const gr = g.createRadialGradient(s.x2, s.y2, 0, s.x2, s.y2, r * 2.2);
      gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.3, 'rgba(225,240,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(s.x2, s.y2, r * 2.2, 0, Math.PI * 2); g.fill();
    }
  }

  function chime(ac) {
    if (!ac) return;
    const t = ac.currentTime + .02;
    [1318.5, 1760, 2093, 2637, 3136].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const s = t + i * .08;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(.05, s + .012);
      g.gain.exponentialRampToValueAtTime(.0001, s + 1.4);
      o.connect(g); g.connect(ac.destination);
      o.start(s); o.stop(s + 1.5);
    });
  }

  registerWidget('eisblumen', {
    css: CSS,
    icon: '❄️',

    doorBack(back, info) {
      const src = info.cfg && info.cfg.src;
      if (info.state.revealed && src) {
        back.classList.add('photo');
        back.style.backgroundImage = `url('${src}')`;
      } else {
        back.classList.add('eisblumen-back');
        back.textContent = '❄️';
      }
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const st = ctx.state;
      el.innerHTML = `
        <div class="eb-stage">
          <div class="eb-window">
            <div class="eb-glass">
              <img class="eb-photo" alt="">
              <canvas class="eb-frost"></canvas>
              <canvas class="eb-drops"></canvas>
              <div class="eb-breath"></div>
              <div class="eb-rim"></div>
              <div class="eb-sheen"></div>
              <div class="eb-caption"></div>
            </div>
            <div class="eb-handle"></div>
            <div class="eb-sill"></div>
          </div>
        </div>
        <div class="eb-bar">
          <span class="eb-hint">Wisch das Eis weg</span>
          <button class="eb-btn eb-mic" type="button" aria-label="Mit dem Mikrofon anhauchen">🎤 Anhauchen</button>
          <button class="eb-btn eb-again" type="button" hidden>Nochmal zufrieren ❄️</button>
        </div>`;

      const $ = s => el.querySelector(s);
      const glass = $('.eb-glass'), img = $('.eb-photo'), caption = $('.eb-caption');
      const canvas = $('.eb-frost'), cx = canvas.getContext('2d');
      const dropsCv = $('.eb-drops'), dx = dropsCv.getContext('2d');
      const breath = $('.eb-breath'), sheen = $('.eb-sheen');
      const hint = $('.eb-hint'), micBtn = $('.eb-mic'), againBtn = $('.eb-again');
      caption.textContent = cfg.caption || '';
      if (ctx.reduced) sheen.style.animation = 'none';

      const imgReady = new Promise(res => {
        img.onload = img.onerror = () => res();
        img.src = cfg.src || '';
        if (!cfg.src) res();
      }).then(() => img.decode ? img.decode().catch(() => {}) : null);

      const COLS = 26, THRESHOLD = .55;
      let w = 0, h = 0, dpr = 1, rows = 0, cells = null, hit = 0;
      let ready = false, done = !!st.revealed, growing = false, started = false, alive = true;
      let last = null, ac = null, growRaf = 0, tickRaf = 0, lastTick = 0;
      let micStop = null, meltR = 0, lastMic = 0, breathLvl = 0;
      const drops = [];

      /* weicher Pinsel zum Wegwischen */
      const brush = document.createElement('canvas');
      brush.width = brush.height = 128;
      (() => {
        const g = brush.getContext('2d');
        const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.5, 'rgba(0,0,0,.92)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      })();

      function stamp(x, y, r, alpha) {
        cx.globalCompositeOperation = 'destination-out';
        cx.globalAlpha = alpha;
        cx.drawImage(brush, x - r, y - r, r * 2, r * 2);
        cx.globalAlpha = 1;
        cx.globalCompositeOperation = 'source-over';
      }

      function markCircle(x, y, r) {
        if (!cells) return;
        const cw = w / COLS, ch = h / rows;
        const c0 = Math.max(0, Math.floor((x - r) / cw)), c1 = Math.min(COLS - 1, Math.floor((x + r) / cw));
        const r0 = Math.max(0, Math.floor((y - r) / ch)), r1 = Math.min(rows - 1, Math.floor((y + r) / ch));
        for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
          const k = j * COLS + i;
          if (!cells[k] && Math.hypot((i + .5) * cw - x, (j + .5) * ch - y) <= r) { cells[k] = 1; hit++; }
        }
      }

      function check() { if (cells && hit / cells.length >= THRESHOLD) reveal(); }

      /* ---------- Zufrieren ---------- */
      function freeze(animate) {
        if (!alive || !w) return;
        cancelAnimationFrame(growRaf);
        ready = false; growing = true;
        cells = new Uint8Array(COLS * rows); hit = 0; meltR = 0;
        const { base, segs } = makeFrost(w, h, dpr, img);
        const cryst = canvasOf(w, h, dpr), cg = cryst.getContext('2d');
        const compose = () => {
          cx.setTransform(1, 0, 0, 1, 0, 0);
          cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
          cx.clearRect(0, 0, canvas.width, canvas.height);
          cx.drawImage(base, 0, 0); cx.drawImage(cryst, 0, 0);
          cx.setTransform(dpr, 0, 0, dpr, 0, 0);
          glass.classList.add('ready');
        };
        const finish = () => {
          glints(cg, segs, w, h); compose();
          growing = false; ready = true;
        };
        if (!animate || !segs.length) { drawSegs(cg, segs, 0, segs.length); finish(); return; }
        const t0 = performance.now();
        let k = 0;
        const step = () => {
          if (!alive) return;
          const t = performance.now() - t0;
          let k2 = k;
          while (k2 < segs.length && segs[k2].t <= t) k2++;
          drawSegs(cg, segs, k, k2); k = k2;
          compose();
          if (k < segs.length) growRaf = requestAnimationFrame(step);
          else finish();
        };
        step();
      }

      /* ---------- Größe ---------- */
      function fit() {
        const nw = Math.round(glass.clientWidth), nh = Math.round(glass.clientHeight);
        if (!nw || !nh || (nw === w && nh === h)) return;
        let old = null;
        if (w && ready && !done) {
          old = document.createElement('canvas');
          old.width = canvas.width; old.height = canvas.height;
          old.getContext('2d').drawImage(canvas, 0, 0);
        }
        w = nw; h = nh; dpr = Math.min(devicePixelRatio || 1, 2);
        for (const c of [canvas, dropsCv]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
        cx.setTransform(dpr, 0, 0, dpr, 0, 0); dx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const nr = Math.max(1, Math.round(COLS * h / w));
        if (nr !== rows) { rows = nr; cells = new Uint8Array(COLS * rows); hit = 0; }
        if (done) { glass.classList.add('ready'); return; }
        if (growing) { imgReady.then(() => freeze(false)); return; }
        if (old) {
          cx.setTransform(1, 0, 0, 1, 0, 0);
          cx.drawImage(old, 0, 0, canvas.width, canvas.height);
          cx.setTransform(dpr, 0, 0, dpr, 0, 0);
          return;
        }
        if (!started) { started = true; imgReady.then(() => freeze(!ctx.reduced)); }
      }

      /* ---------- Wischen ---------- */
      const pos = e => {
        const b = canvas.getBoundingClientRect();
        return { x: (e.clientX - b.left) * w / b.width, y: (e.clientY - b.top) * h / b.height };
      };
      function wipeTo(p) {
        const r = Math.max(18, Math.min(w, h) * .075);
        const from = last || p;
        const dist = Math.hypot(p.x - from.x, p.y - from.y);
        const n = Math.max(1, Math.ceil(dist / (r * .25)));
        for (let s = last ? 1 : 0; s <= n; s++) {
          const x = from.x + (p.x - from.x) * s / n, y = from.y + (p.y - from.y) * s / n;
          stamp(x, y, r, 1);
          markCircle(x, y, r * .72);
          if (!ctx.reduced && Math.random() < .035) spawnDrop(x + rand(-r * .6, r * .6), y + r * rand(.45, .75));
        }
        last = p;
        check();
      }
      canvas.addEventListener('pointerdown', e => {
        if (!ready || done) return;
        e.preventDefault();
        ac = ctx.audio() || ac;
        try { canvas.setPointerCapture(e.pointerId); } catch {}
        last = null; wipeTo(pos(e));
      });
      canvas.addEventListener('pointermove', e => { if (last && ready && !done) wipeTo(pos(e)); });
      const lift = () => { last = null; };
      canvas.addEventListener('pointerup', lift);
      canvas.addEventListener('pointercancel', lift);

      /* ---------- Tropfen (rinnen runter und tauen eine Spur frei) ---------- */
      function spawnDrop(x, y) {
        if (drops.length > 24) return;
        drops.push({ x, y, r: rand(1.6, 3.4), vy: 0, wait: rand(250, 1100), run: 0, max: rand(30, 120), a: 1, ph: rand(0, 6) });
        kick();
      }
      function kick() {
        if (tickRaf) return;
        lastTick = performance.now();
        tickRaf = requestAnimationFrame(tick);
      }
      function tick(t) {
        tickRaf = 0;
        if (!alive) return;
        const dt = Math.min(48, t - lastTick); lastTick = t;
        dx.clearRect(0, 0, w, h);
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          if (d.wait > 0) d.wait -= dt;
          else {
            d.vy = Math.min(.05, d.vy + dt * .00006);
            const dy = d.vy * dt;
            d.y += dy; d.run += dy; d.ph += dt * .004;
            d.x += Math.sin(d.ph) * .08;
            if (ready && !done) stamp(d.x, d.y - d.r * .6, d.r * 1.5, .55);
            if (d.run > d.max) d.a -= dt / 700;
          }
          if (d.a <= 0 || d.y > h + 6) { drops.splice(i, 1); continue; }
          dx.globalAlpha = d.a;
          const g = dx.createRadialGradient(d.x - d.r * .3, d.y - d.r * .35, d.r * .1, d.x, d.y, d.r);
          g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.35, 'rgba(255,255,255,.12)');
          g.addColorStop(.8, 'rgba(210,225,245,.28)'); g.addColorStop(1, 'rgba(30,40,60,.45)');
          dx.fillStyle = g;
          dx.beginPath(); dx.ellipse(d.x, d.y, d.r * .9, d.r * 1.1, 0, 0, Math.PI * 2); dx.fill();
          dx.globalAlpha = 1;
        }
        if (drops.length) tickRaf = requestAnimationFrame(tick);
      }

      /* ---------- Anhauchen (Mikrofon) ---------- */
      function onMic({ level }) {
        const t = performance.now();
        const dt = Math.min(50, lastMic ? t - lastMic : 16); lastMic = t;
        breathLvl += (Math.min(1, level * 1.3) - breathLvl) * .2;
        breath.style.opacity = (breathLvl * .85).toFixed(3);
        if (!ready || done || level < .08) return;
        const maxR = Math.hypot(w, h) / 2;
        meltR = Math.min(maxR, meltR + level * maxR * dt / 2600);
        const r = Math.max(12, meltR);
        const ox = w / 2 + Math.sin(t / 700) * r * .07, oy = h / 2 + Math.cos(t / 900) * r * .05;
        stamp(ox, oy, r * 1.25, Math.min(.5, level * .45));
        for (let k = 0; k < 5; k++) {
          const a = k * 1.2566 + t / 2100;
          stamp(ox + Math.cos(a) * r * .55, oy + Math.sin(a) * r * .55, r * .72, Math.min(.32, level * .28));
        }
        markCircle(ox, oy, r * .8);
        if (!ctx.reduced && Math.random() < level * .07) {
          const a = rand(.2, Math.PI - .2);
          spawnDrop(ox + Math.cos(a) * r * .95, oy + Math.sin(a) * r * .95);
        }
        check();
      }
      function stopMic() {
        if (micStop) { try { micStop(); } catch {} micStop = null; }
        micBtn.classList.remove('on');
        micBtn.textContent = '🎤 Anhauchen';
        breathLvl = 0; breath.style.opacity = 0;
      }
      if (!ctx.mic || !ctx.mic.supported) micBtn.hidden = true;
      micBtn.addEventListener('click', async () => {
        if (micStop) { stopMic(); setBar(); return; }
        ac = ctx.audio() || ac;
        micBtn.disabled = true;
        try {
          micStop = await ctx.mic.start(onMic);
          if (!alive || done) { stopMic(); return; }
          micBtn.classList.add('on');
          micBtn.textContent = '🎤 Mikro aus';
          hint.textContent = 'Jetzt sanft anhauchen … 🌬️';
        } catch {
          micBtn.hidden = true; micBtn.dataset.failed = '1';
          ctx.toast('Kein Mikro? Dann einfach wischen 😊');
        } finally { micBtn.disabled = false; }
      });

      /* ---------- Aufgedeckt ---------- */
      function setBar() {
        hint.hidden = done;
        hint.textContent = 'Wisch das Eis weg';
        micBtn.hidden = done || !ctx.mic || !ctx.mic.supported || micBtn.dataset.failed === '1';
        againBtn.hidden = !done;
      }
      function reveal() {
        if (done) return;
        done = true; last = null; ready = false;
        stopMic();
        glass.classList.add('done');
        if (!st.revealed) { st.revealed = true; ctx.save(); ctx.repaintDoor(); }
        setBar();
        ctx.confetti(glass);
        chime(ac);
      }
      againBtn.addEventListener('click', () => {
        ac = ctx.audio() || ac;
        done = false;
        glass.classList.remove('done');
        setBar();
        freeze(!ctx.reduced);
      });

      if (done) glass.classList.add('done', 'ready');
      setBar();
      const ro = new ResizeObserver(fit);
      ro.observe(glass);
      fit();

      return () => {
        alive = false;
        ro.disconnect();
        cancelAnimationFrame(growRaf); cancelAnimationFrame(tickRaf);
        stopMic();
      };
    }
  });
})();
