/* =====================================================================
   Türchen-Baustein „tauben“ – Taubenjagd: Tauben fliegen über die
   verschneiten Dächer, antippen = abschießen. Eine Runde dauert
   `seconds` Sekunden, mit der Zeit kommen mehr und schnellere Tauben.
   Tauben mit Weihnachtsmütze zählen dreifach. Der Rekord wird gespeichert.
   cfg: { seconds: 30, ranks: [[ab so vielen Punkten, "Spruch"], …] }
   ===================================================================== */
(() => {
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function prng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const RANKS = [
    [0, 'Die Tauben lachen dich aus 🙈'],
    [1, 'Aufwärmrunde – die Tauben sind noch nicht beeindruckt.'],
    [5, 'Nicht schlecht! Die Tauben werden nervös 😬'],
    [10, 'Scharfschützin! Kein Gurren mehr weit und breit 🎯'],
    [16, 'Taubenschreck! 🏆 Davon erzählen die sich noch jahrelang.']
  ];

  /* ---------- Hintergrund: Nachthimmel über verschneiten Dächern ---------- */
  function paintBackground(W, H, dpr) {
    const c = document.createElement('canvas');
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const rnd = prng(1111);

    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0a1130'); sky.addColorStop(.45, '#1d2152'); sky.addColorStop(.78, '#46305e'); sky.addColorStop(1, '#6e4560');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);

    // Sterne
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = .25 + rnd() * .6;
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(rnd() * W, rnd() * H * .55, .5 + rnd() * 1.1, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;

    // Mond
    const mx = W * .8, my = H * .15, mr = Math.max(14, Math.min(W, H) * .055);
    const glow = g.createRadialGradient(mx, my, mr * .6, mx, my, mr * 4);
    glow.addColorStop(0, 'rgba(255,240,200,.35)'); glow.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(mx, my, mr * 4, 0, TAU); g.fill();
    g.fillStyle = '#fff4d8'; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
    g.fillStyle = 'rgba(220,205,170,.5)';
    [[-.3, -.2, .22], [.25, .15, .16], [-.05, .38, .12]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(mx + dx * mr, my + dy * mr, r * mr, 0, TAU); g.fill(); });

    const horizon = H * .8;
    // hintere Häuserreihe mit Kirchturm
    g.fillStyle = '#1b1a3c';
    let x = -10;
    while (x < W + 10) {
      const w = W * (.07 + rnd() * .09), h = H * (.07 + rnd() * .12);
      g.fillRect(x, horizon - h, w + 1, H);
      if (rnd() < .5) { g.beginPath(); g.moveTo(x, horizon - h); g.lineTo(x + w / 2, horizon - h - w * .45); g.lineTo(x + w, horizon - h); g.fill(); }
      x += w;
    }
    const tx = W * .3, tw = Math.max(16, W * .05);
    g.fillRect(tx - tw / 2, horizon - H * .3, tw, H);
    g.beginPath(); g.moveTo(tx - tw / 2, horizon - H * .3); g.lineTo(tx, horizon - H * .52); g.lineTo(tx + tw / 2, horizon - H * .3); g.fill();
    g.fillRect(tx - 1, horizon - H * .56, 2, H * .05);
    g.fillRect(tx - 5, horizon - H * .545, 10, 2);
    g.fillStyle = 'rgba(255,207,122,.55)';
    g.beginPath(); g.arc(tx, horizon - H * .25, tw * .22, 0, TAU); g.fill();   // Turmuhr

    // vordere Häuser mit Schnee, Kaminen und Fenstern
    x = -W * .03;
    const roofs = [];
    while (x < W + 10) {
      const w = W * (.13 + rnd() * .12), top = horizon - H * (.0 + rnd() * .06), peak = w * (.28 + rnd() * .14);
      g.fillStyle = '#100f25';
      g.fillRect(x, top, w + 1, H - top);
      g.beginPath(); g.moveTo(x - 4, top + 2); g.lineTo(x + w / 2, top - peak); g.lineTo(x + w + 4, top + 2); g.fill();
      roofs.push([x, top, w, peak]);
      if (rnd() < .7) {   // Kamin
        const cx = x + w * (.6 + rnd() * .2), ch = peak * .6;
        const cy = top - peak * (1 - Math.abs(cx - (x + w / 2)) / (w / 2)) - ch * .4;
        g.fillRect(cx, cy, w * .07, ch);
        g.fillStyle = '#e8eef8'; g.fillRect(cx - 1.5, cy - 3, w * .07 + 3, 4);
      }
      // Fenster
      const cols = Math.max(2, Math.round(w / 26)), rows = 3;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        if (rnd() < .45) continue;
        const wx = x + w * (i + .5) / cols - 4, wy = top + 12 + j * 20;
        if (wy > H - 8) continue;
        g.fillStyle = rnd() < .8 ? '#ffcf7a' : '#ffe9b8';
        g.shadowColor = 'rgba(255,190,90,.7)'; g.shadowBlur = 8;
        g.fillRect(wx, wy, 8, 10);
        g.shadowBlur = 0;
      }
      x += w + W * .01;
    }
    // Schnee auf den Dächern
    g.strokeStyle = '#eef3fb'; g.lineWidth = Math.max(2.5, W * .007); g.lineCap = 'round'; g.lineJoin = 'round';
    roofs.forEach(([x, top, w, peak]) => { g.beginPath(); g.moveTo(x - 2, top + 1); g.lineTo(x + w / 2, top - peak); g.lineTo(x + w + 2, top + 1); g.stroke(); });
    // Lichterkette zwischen den ersten Dächern
    const [ax, at, aw, ap] = roofs[0], [bx, bt, bw, bp] = roofs[Math.min(2, roofs.length - 1)];
    const p0 = [ax + aw / 2, at - ap + 3], p1 = [bx + bw / 2, bt - bp + 3];
    const mxp = (p0[0] + p1[0]) / 2, myp = Math.max(p0[1], p1[1]) + H * .06;
    const cols = ['#ff6b6b', '#ffd36e', '#6ee7b7', '#7cb7ff', '#f0a6ff'];
    g.strokeStyle = 'rgba(30,30,40,.9)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(p0[0], p0[1]); g.quadraticCurveTo(mxp, myp, p1[0], p1[1]); g.stroke();
    for (let i = 1; i < 14; i++) {
      const t = i / 14;
      const lx = (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * mxp + t * t * p1[0];
      const ly = (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * myp + t * t * p1[1];
      g.fillStyle = cols[i % cols.length]; g.shadowColor = cols[i % cols.length]; g.shadowBlur = 6;
      g.beginPath(); g.arc(lx, ly + 2, 2, 0, TAU); g.fill();
    }
    g.shadowBlur = 0;
    return c;
  }

  /* ---------- Taube (schaut nach rechts, Mittelpunkt = Körper) ---------- */
  function drawWing(g, s, ang, far) {
    g.save();
    g.translate(.15 * s, -.2 * s);
    g.rotate(ang);
    g.fillStyle = far ? '#69718a' : '#a2abbe';
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-.25 * s, -.35 * s, -.8 * s, -.45 * s, -1.28 * s, -.28 * s);
    g.bezierCurveTo(-.95 * s, -.04 * s, -.55 * s, .13 * s, -.05 * s, .18 * s);
    g.closePath(); g.fill();
    // dunkle Flügelspitzen
    g.fillStyle = far ? '#4a5064' : '#5d6578';
    g.beginPath();
    g.moveTo(-.85 * s, -.36 * s);
    g.bezierCurveTo(-1.05 * s, -.38 * s, -1.2 * s, -.33 * s, -1.28 * s, -.28 * s);
    g.bezierCurveTo(-1.1 * s, -.14 * s, -.95 * s, -.06 * s, -.8 * s, -.02 * s);
    g.closePath(); g.fill();
    if (!far) {   // die zwei typischen Binden
      g.strokeStyle = '#4b5263'; g.lineWidth = .07 * s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-.42 * s, -.3 * s); g.quadraticCurveTo(-.46 * s, -.1 * s, -.38 * s, .1 * s); g.stroke();
      g.beginPath(); g.moveTo(-.6 * s, -.34 * s); g.quadraticCurveTo(-.64 * s, -.12 * s, -.56 * s, .08 * s); g.stroke();
    }
    g.restore();
  }

  function drawBird(g, b) {
    const s = b.size, hit = b.state === 'hit';
    g.save();
    g.translate(b.x, b.y);
    if (b.dir < 0) g.scale(-1, 1);
    g.rotate(b.rot - .06);
    const f = hit ? .75 + Math.sin(b.flap * 2.4) * .45 : Math.sin(b.flap);
    drawWing(g, s, f * .85 + .1, true);

    // Schwanz
    g.fillStyle = '#7b8496';
    g.beginPath(); g.moveTo(-.7 * s, -.1 * s); g.lineTo(-1.5 * s, -.22 * s); g.quadraticCurveTo(-1.6 * s, 0, -1.5 * s, .16 * s); g.lineTo(-.7 * s, .2 * s); g.closePath(); g.fill();
    g.fillStyle = '#3f4553';
    g.beginPath(); g.moveTo(-1.33 * s, -.2 * s); g.lineTo(-1.5 * s, -.22 * s); g.quadraticCurveTo(-1.6 * s, 0, -1.5 * s, .16 * s); g.lineTo(-1.33 * s, .15 * s); g.closePath(); g.fill();

    // Körper
    const body = g.createLinearGradient(0, -.5 * s, 0, .5 * s);
    body.addColorStop(0, '#a6aec0'); body.addColorStop(1, '#78818f');
    g.fillStyle = body;
    g.beginPath(); g.ellipse(0, 0, .9 * s, .48 * s, 0, 0, TAU); g.fill();
    // schillernder Hals
    const neck = g.createLinearGradient(.4 * s, -.45 * s, .8 * s, .05 * s);
    neck.addColorStop(0, '#5fae8b'); neck.addColorStop(1, '#8a5fae');
    g.fillStyle = neck;
    g.beginPath(); g.ellipse(.6 * s, -.2 * s, .33 * s, .3 * s, -.4, 0, TAU); g.fill();
    // Kopf
    g.fillStyle = '#8f98ab';
    g.beginPath(); g.arc(.88 * s, -.42 * s, .3 * s, 0, TAU); g.fill();
    // Schnabel
    g.fillStyle = '#2f2f35';
    g.beginPath(); g.moveTo(1.12 * s, -.45 * s); g.lineTo(1.38 * s, -.37 * s); g.lineTo(1.12 * s, -.33 * s); g.closePath(); g.fill();
    g.fillStyle = '#ece8df';
    g.beginPath(); g.ellipse(1.13 * s, -.45 * s, .055 * s, .035 * s, 0, 0, TAU); g.fill();
    // Auge
    const ex = .98 * s, ey = -.48 * s;
    if (hit) {
      g.strokeStyle = '#1d1d22'; g.lineWidth = .06 * s; g.lineCap = 'round';
      const k = .07 * s;
      g.beginPath(); g.moveTo(ex - k, ey - k); g.lineTo(ex + k, ey + k); g.moveTo(ex + k, ey - k); g.lineTo(ex - k, ey + k); g.stroke();
      // Füße in die Luft
      g.strokeStyle = '#e07a4a'; g.lineWidth = .06 * s;
      g.beginPath(); g.moveTo(.05 * s, .4 * s); g.lineTo(0, .68 * s); g.moveTo(.25 * s, .38 * s); g.lineTo(.26 * s, .66 * s); g.stroke();
    } else {
      g.fillStyle = '#f08a24'; g.beginPath(); g.arc(ex, ey, .085 * s, 0, TAU); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.arc(ex + .01 * s, ey, .045 * s, 0, TAU); g.fill();
    }
    // Weihnachtsmütze
    if (b.santa) {
      g.fillStyle = '#d62828';
      g.beginPath(); g.moveTo(.64 * s, -.6 * s); g.quadraticCurveTo(.7 * s, -1.02 * s, .38 * s, -1.08 * s); g.quadraticCurveTo(.86 * s, -1.0 * s, 1.1 * s, -.64 * s); g.closePath(); g.fill();
      g.fillStyle = '#fafafa';
      g.beginPath(); g.ellipse(.87 * s, -.62 * s, .27 * s, .085 * s, -.08, 0, TAU); g.fill();
      g.beginPath(); g.arc(.38 * s, -1.08 * s, .09 * s, 0, TAU); g.fill();
    }
    drawWing(g, s, f, false);
    g.restore();
  }

  /* ---------- Geräusche ---------- */
  const noiseCache = new WeakMap();
  function noiseBuf(a) {
    if (!noiseCache.has(a)) {
      const b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseCache.set(a, b);
    }
    return noiseCache.get(a);
  }
  function noise(a, { type = 'lowpass', f0 = 2000, f1 = f0, q = 1, dur = .2, vol = .1, attack = .003, at = 0 }) {
    if (!a) return;
    const t = a.currentTime + at, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf(a); src.loop = true;
    fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(fl).connect(g).connect(a.destination);
    src.start(t, Math.random() * .5); src.stop(t + dur + .05);
  }
  function tone(a, { type = 'sine', f0 = 440, f1 = f0, dur = .2, vol = .08, attack = .01, at = 0 }) {
    if (!a) return;
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + .05);
  }
  /* Taubenruf: weicher, rasselnder Kehllaut; pts = Tonhöhenverlauf [[Sekunden ab Beginn, Hz], …] */
  function pigeonCall(a, { pts, at = 0, vol = .08, rattle = 30, cutoff = 1100 }) {
    if (!a) return;
    const t = a.currentTime + at, end = t + pts[pts.length - 1][0];
    const o = a.createOscillator(), lp = a.createBiquadFilter(), am = a.createGain(), env = a.createGain();
    const lfo = a.createOscillator(), depth = a.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(pts[0][1], t);
    for (const [dt, f] of pts.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + dt);
    lp.type = 'lowpass'; lp.frequency.value = cutoff; lp.Q.value = .7;
    am.gain.value = .55; depth.gain.value = .45; lfo.frequency.value = rattle;   // das typische „Rrr“ in der Kehle
    lfo.connect(depth).connect(am.gain);
    env.gain.setValueAtTime(.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + .03);
    env.gain.exponentialRampToValueAtTime(vol * .6, Math.max(t + .04, end - .08));
    env.gain.exponentialRampToValueAtTime(.0001, end);
    o.connect(lp).connect(am).connect(env).connect(a.destination);
    o.start(t); lfo.start(t); o.stop(end + .05); lfo.stop(end + .05);
  }

  const CSS = `
  .w-tauben { container: tauben / size; user-select: none; -webkit-user-select: none; }
  .w-tauben .tb-wrap { height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 8px; }
  .w-tauben .tb-hud { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 0 2px; }
  .w-tauben .tb-hud span {
    display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px;
    font: 600 .95rem 'Inter', system-ui, sans-serif; font-variant-numeric: tabular-nums; color: var(--text);
    background: rgba(255,255,255,.08); border: 1px solid var(--line);
  }
  .w-tauben .tb-hud .tb-best { font-weight: 500; font-size: .82rem; color: var(--muted); }
  .w-tauben .tb-score.bump { animation: tb-bump .3s; }
  .w-tauben .tb-time.hurry { color: #ff9a8a; border-color: rgba(255,120,100,.6); animation: tb-pulse .5s ease-in-out infinite alternate; }
  @keyframes tb-bump { 40% { transform: scale(1.18); } }
  @keyframes tb-pulse { to { box-shadow: 0 0 0 4px rgba(255,110,90,.18); } }

  .w-tauben .tb-stage {
    position: relative; min-height: 0; overflow: hidden; border-radius: 18px;
    border: 1px solid var(--line); background: #0a1130; touch-action: none;
  }
  .w-tauben canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .w-tauben.playing canvas { cursor: crosshair; }
  @media (hover: hover) and (pointer: fine) { .w-tauben.playing canvas { cursor: none; } }

  .w-tauben .tb-overlay {
    position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 10px; padding: 20px; text-align: center;
    background: radial-gradient(80% 70% at 50% 45%, rgba(10,12,32,.45), rgba(6,8,22,.78));
    animation: tb-in .4s ease both;
  }
  .w-tauben .tb-overlay[hidden] { display: none; }
  @keyframes tb-in { from { opacity: 0; } }
  .w-tauben .tb-ov-title { margin: 0; font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(1.6rem, 8cqmin, 2.6rem); line-height: 1.1; color: var(--text); }
  .w-tauben .tb-ov-big { margin: 0; font-family: 'Fraunces', serif; font-size: clamp(2.6rem, 16cqmin, 4.4rem); line-height: 1; color: #ffe3b0; text-shadow: 0 0 24px rgba(255,200,110,.45); }
  .w-tauben .tb-ov-big small { display: block; margin-top: 6px; font: 500 .88rem 'Inter', system-ui, sans-serif; color: var(--muted); text-shadow: none; }
  .w-tauben .tb-ov-text { margin: 0; max-width: 24em; font-size: .92rem; line-height: 1.45; color: var(--muted); }
  .w-tauben .tb-ov-rank { margin: 0; max-width: 18em; font-family: 'Caveat', cursive; font-weight: 700; font-size: clamp(1.3rem, 6cqmin, 1.9rem); line-height: 1.15; color: var(--warm); }
  .w-tauben .tb-ov-record { margin: 0; font-size: .86rem; color: var(--aurora1); }
  .w-tauben .tb-btn {
    margin-top: 6px; min-height: 46px; padding: 0 24px; border-radius: 999px; border: 0; cursor: pointer;
    font: 600 1rem 'Inter', system-ui, sans-serif; color: #10121f;
    background: linear-gradient(135deg, var(--aurora1), var(--aurora2) 55%, var(--aurora3));
    box-shadow: 0 6px 22px rgba(120,160,255,.35); transition: transform .12s;
  }
  .w-tauben .tb-btn:active { transform: scale(.96); }
  `;

  registerWidget('tauben', {
    css: CSS,
    icon: '🎯',

    build(el, ctx) {
      const cfg = Object.assign({ seconds: 30 }, ctx.cfg || {});
      const DURATION = clamp(+cfg.seconds || 30, 10, 120);
      const ranks = (Array.isArray(cfg.ranks) && cfg.ranks.length ? cfg.ranks : RANKS).slice().sort((a, b) => a[0] - b[0]);
      const st = ctx.state;
      const audio = () => { try { return ctx.audio && ctx.audio(); } catch { return null; } };

      el.innerHTML = `
        <div class="tb-wrap">
          <div class="tb-hud">
            <span class="tb-score">🕊️ <b>0</b></span>
            <span class="tb-time">⏱ <b>0:${String(DURATION).padStart(2, '0')}</b></span>
            <span class="tb-best">🏆 Rekord <b>${st.best || 0}</b></span>
          </div>
          <div class="tb-stage">
            <canvas></canvas>
            <div class="tb-overlay"></div>
          </div>
        </div>`;
      const $ = s => el.querySelector(s);
      const stage = $('.tb-stage'), canvas = $('canvas'), g = canvas.getContext('2d');
      const overlay = $('.tb-overlay'), scoreEl = $('.tb-score'), scoreB = $('.tb-score b');
      const timeEl = $('.tb-time'), timeB = $('.tb-time b'), bestB = $('.tb-best b');

      let W = 0, H = 0, dpr = 1, S = 28, bg = null;
      let mode = 'intro';   // intro → play → end
      let birds = [], feathers = [], floats = [], flashes = [];
      const snow = [];
      let score = 0, shots = 0, hits = 0, elapsed = 0, spawnIn = 0, shake = 0, lastSec = -1;
      let aim = null, raf = 0, last = 0, alive = true;
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); };

      /* ---- Größe ---- */
      function resize() {
        const r = stage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        S = clamp(Math.min(W, H * 1.1) * .066, 19, 40);   // Größe der Tauben
        bg = paintBackground(W, H, dpr);
        if (!snow.length) for (let i = 0; i < 45; i++) snow.push({ x: rand(0, W), y: rand(0, H), r: rand(.8, 2.2), v: rand(14, 40), ph: rand(0, TAU) });
      }
      const ro = new ResizeObserver(resize);
      ro.observe(stage);
      resize();

      /* ---- Geräusche ---- */
      /* gemütliches Gurren im Hintergrund: „Gruu-gu“ */
      const coo = () => {
        const a = audio(), p = rand(.92, 1.08);
        pigeonCall(a, { pts: [[0, 330 * p], [.12, 400 * p], [.32, 300 * p]], vol: .04, rattle: 26 });
        pigeonCall(a, { pts: [[0, 310 * p], [.2, 260 * p]], vol: .035, rattle: 26, at: .38 });
      };
      const sndShot = () => { const a = audio(); noise(a, { f0: 4200, f1: 380, dur: .22, vol: .22, attack: .002 }); tone(a, { f0: 150, f1: 45, dur: .14, vol: .22, attack: .003 }); };
      /* Treffer: Federn-„Pfump“, panisches Flattern und ein erschrockenes „Gruuuh“, das wegsackt */
      const sndHit = () => {
        const a = audio(), p = rand(.88, 1.14);
        noise(a, { type: 'bandpass', f0: 1500, f1: 600, q: .8, dur: .16, vol: .11, at: .02 });
        for (let k = 0; k < 6; k++) noise(a, { type: 'bandpass', f0: 2400, f1: 1300, q: .9, dur: .045, vol: .06, attack: .004, at: .05 + k * .048 });
        pigeonCall(a, { pts: [[0, 520 * p], [.07, 720 * p], [.6, 205 * p]], vol: .11, rattle: 34, cutoff: 1500, at: .06 });
      };
      const sndTick = () => tone(audio(), { f0: 1250, dur: .05, vol: .05, attack: .003 });

      /* ---- Tauben ---- */
      function spawn(p, lazy) {
        if (!W || !H) return;
        const dir = Math.random() < .5 ? 1 : -1;
        const santa = !lazy && elapsed > 4 && Math.random() < .12;
        const size = S * rand(.85, 1.15);
        const speed = W * rand(.2, .34) * (lazy ? .5 : lerp(1, 1.75, p)) * (santa ? 1.3 : 1);
        birds.push({
          x: dir > 0 ? -size * 2 : W + size * 2, y: 0, baseY: H * rand(.08, .56),
          vx: dir * speed, drift: H * rand(-.04, .04), amp: H * rand(.01, .06), freq: rand(1.5, 3.2), phase: rand(0, TAU),
          t: 0, flap: rand(0, TAU), flapSpeed: rand(15, 21), size, dir, state: 'fly', rot: 0, rotV: 0, vy: 0, santa, flee: false
        });
        if (!lazy && Math.random() < .3) coo();
      }

      /* ---- Anzeige ---- */
      function showScore(bump) {
        scoreB.textContent = score;
        if (bump) { scoreEl.classList.remove('bump'); void scoreEl.offsetWidth; scoreEl.classList.add('bump'); }
      }
      function showTime() {
        const left = Math.max(0, Math.ceil(DURATION - elapsed));
        if (left === lastSec) return;
        lastSec = left;
        timeB.textContent = `0:${String(left).padStart(2, '0')}`;
        const hurry = mode === 'play' && left <= 5 && left > 0;
        timeEl.classList.toggle('hurry', hurry);
        if (hurry) sndTick();
      }
      function intro() {
        overlay.innerHTML = `
          <p class="tb-ov-title">Taubenjagd</p>
          <p class="tb-ov-text">Tipp auf die Tauben, bevor sie wegfliegen – du hast ${DURATION} Sekunden.<br>Tauben mit Weihnachtsmütze zählen dreifach 🎅</p>
          <button class="tb-btn" type="button">Los geht's 🎯</button>`;
        overlay.hidden = false;
        overlay.querySelector('.tb-btn').addEventListener('click', start);
      }
      function rankFor(n) { let t = ranks[0][1]; for (const [min, txt] of ranks) if (n >= min) t = txt; return t; }
      function showEnd(record) {
        const quote = shots ? Math.round(hits / shots * 100) : 0;
        overlay.innerHTML = `
          <p class="tb-ov-title">Zeit um!</p>
          <p class="tb-ov-big">${score}<small>${score === 1 ? 'Punkt' : 'Punkte'} · ${hits} ${hits === 1 ? 'Taube' : 'Tauben'} · Trefferquote ${quote} %</small></p>
          <p class="tb-ov-rank">${esc(rankFor(score))}</p>
          <p class="tb-ov-record">${record ? '🏆 Neuer Rekord!' : `Rekord: ${st.best}`}</p>
          <button class="tb-btn" type="button">Nochmal 🎯</button>`;
        overlay.hidden = false;
        overlay.querySelector('.tb-btn').addEventListener('click', start);
        const a = audio();
        if (score > 0) [523, 659, 784].concat(record ? [1047] : []).forEach((f, i) => tone(a, { type: 'triangle', f0: f, dur: .2, vol: .07, at: i * .12 }));
        if (record && score > 0) later(() => ctx.confetti(overlay.querySelector('.tb-ov-big')), 150);
      }

      /* ---- Runde ---- */
      function start() {
        audio();
        mode = 'play';
        score = shots = hits = 0; elapsed = 0; spawnIn = .5; lastSec = -1;
        birds.forEach(b => { if (b.state === 'fly') b.flee = true; });   // die gemütlichen Tauben vom Startbild fliegen weg
        overlay.hidden = true;
        el.classList.add('playing');
        showScore(); showTime();
        spawn(0);
      }
      function endRound() {
        mode = 'end';
        el.classList.remove('playing');
        timeEl.classList.remove('hurry');
        birds.forEach(b => { if (b.state === 'fly') b.flee = true; });
        const record = score > (st.best || 0);
        st.best = Math.max(st.best || 0, score);
        st.plays = (st.plays || 0) + 1;
        ctx.save();
        bestB.textContent = st.best;
        later(() => showEnd(record), 700);
      }

      /* ---- Schießen ---- */
      function shoot(x, y) {
        shots++;
        flashes.push({ x, y, t: 0 });
        if (!ctx.reduced) shake = 4;
        sndShot();
        let best = null, bd = Infinity;
        for (const b of birds) {
          if (b.state !== 'fly' || b.flee) continue;
          const d = Math.hypot(b.x + b.dir * .2 * b.size - x, b.y - .1 * b.size - y);
          if (d < b.size * 1.35 && d < bd) { best = b; bd = d; }
        }
        if (!best) return;
        hits++;
        best.state = 'hit'; best.vy = -H * .35; best.vx *= .5; best.rotV = best.dir * rand(5, 9);
        score += best.santa ? 3 : 1;
        showScore(true);
        floats.push({ x: best.x, y: best.y - best.size, text: best.santa ? '+3 🎅' : '+1', t: 0 });
        for (let k = 0; k < 11; k++) {
          feathers.push({
            x: best.x + rand(-.5, .5) * best.size, y: best.y + rand(-.4, .4) * best.size,
            vx: rand(-1, 1) * S * 5, vy: rand(-1, .2) * S * 5, t: 0, life: rand(1.4, 2.4), ph: rand(0, TAU),
            len: best.size * rand(.22, .36), col: ['#c3c9d6', '#9aa3b5', '#eef1f6', '#7f889a'][k % 4]
          });
        }
        sndHit();
      }
      canvas.addEventListener('pointerdown', e => {
        if (mode !== 'play') return;
        e.preventDefault();
        const r = canvas.getBoundingClientRect();
        shoot(e.clientX - r.left, e.clientY - r.top);
      });
      canvas.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = canvas.getBoundingClientRect();
        aim = { x: e.clientX - r.left, y: e.clientY - r.top };
      });
      canvas.addEventListener('pointerleave', () => { aim = null; });

      /* ---- Spielschleife ---- */
      function update(dt) {
        if (mode === 'play') {
          elapsed += dt;
          const p = clamp(elapsed / DURATION, 0, 1);
          spawnIn -= dt;
          const flying = birds.filter(b => b.state === 'fly' && !b.flee).length;
          if (spawnIn <= 0 && flying < Math.round(lerp(3, 6, p))) {
            spawn(p);
            spawnIn = lerp(1, .42, p) * rand(.7, 1.3);
          }
          showTime();
          if (elapsed >= DURATION) endRound();
        } else if (birds.filter(b => b.state === 'fly' && !b.flee).length < 2 && Math.random() < dt * .5) {
          spawn(0, true);   // Startbild: ein paar gemütliche Tauben
        }

        for (const b of birds) {
          b.t += dt; b.flap += dt * b.flapSpeed;
          if (b.state === 'fly') {
            if (b.flee) { b.vx *= 1 + dt * 1.6; b.baseY -= H * .45 * dt; }
            b.x += b.vx * dt;
            b.baseY += b.drift * dt;
            b.y = b.baseY + Math.sin(b.phase + b.t * b.freq) * b.amp;
            if (b.x > W + b.size * 3 || b.x < -b.size * 3 || b.y < -b.size * 3) b.gone = true;
          } else {
            b.vy += H * 2.2 * dt;
            b.y += b.vy * dt; b.x += b.vx * .25 * dt; b.rot += b.rotV * dt;
            if (b.y > H + b.size * 2) b.gone = true;
          }
        }
        birds = birds.filter(b => !b.gone);

        for (const f of feathers) {
          f.t += dt;
          f.vx *= 1 - dt * 1.6;
          f.vy = Math.min(f.vy + S * 6 * dt, S * 1.4);
          f.x += f.vx * dt + Math.sin(f.t * 3 + f.ph) * S * .5 * dt;
          f.y += f.vy * dt;
        }
        feathers = feathers.filter(f => f.t < f.life && f.y < H + 10);
        floats.forEach(f => { f.t += dt; }); floats = floats.filter(f => f.t < .9);
        flashes.forEach(f => { f.t += dt; }); flashes = flashes.filter(f => f.t < .25);
        if (!ctx.reduced) for (const s of snow) {
          s.y += s.v * dt; s.x += Math.sin(s.ph + s.y * .02) * 8 * dt;
          if (s.y > H + 3) { s.y = -3; s.x = rand(0, W); }
        }
        shake = Math.max(0, shake - dt * 40);
      }

      function draw() {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const ox = shake ? rand(-shake, shake) : 0, oy = shake ? rand(-shake, shake) : 0;
        g.clearRect(0, 0, W, H);
        g.save();
        g.translate(ox, oy);
        if (bg) g.drawImage(bg, -4, -4, W + 8, H + 8);

        g.fillStyle = 'rgba(255,255,255,.75)';
        for (const s of snow) { g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill(); }

        for (const b of birds) drawBird(g, b);

        for (const f of feathers) {
          g.save();
          g.globalAlpha = clamp((f.life - f.t) / .5, 0, 1);
          g.translate(f.x, f.y); g.rotate(Math.sin(f.t * 2.6 + f.ph) * .9);
          g.fillStyle = f.col;
          g.beginPath(); g.ellipse(0, 0, f.len, f.len * .3, 0, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(70,75,90,.6)'; g.lineWidth = .8;
          g.beginPath(); g.moveTo(-f.len, 0); g.lineTo(f.len * .9, 0); g.stroke();
          g.restore();
        }

        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `700 ${Math.round(S * .75)}px Inter, system-ui, sans-serif`;
        for (const f of floats) {
          g.globalAlpha = 1 - f.t / .9;
          g.fillStyle = '#ffe3b0';
          g.fillText(f.text, f.x, f.y - f.t * S * 1.6);
        }
        g.globalAlpha = 1;

        for (const f of flashes) {   // Mündungsblitz am Treffpunkt
          const k = f.t / .25;
          g.globalAlpha = 1 - k;
          g.strokeStyle = '#fff6d0'; g.lineWidth = 2;
          g.beginPath(); g.arc(f.x, f.y, S * (.3 + k * .7), 0, TAU); g.stroke();
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * TAU, r0 = S * (.35 + k * .5), r1 = r0 + S * .35;
            g.beginPath(); g.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); g.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); g.stroke();
          }
        }
        g.globalAlpha = 1;
        g.restore();

        if (aim && mode === 'play') {   // Fadenkreuz (nur mit Maus)
          const r = S * .7;
          g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 2;
          g.beginPath(); g.arc(aim.x, aim.y, r, 0, TAU); g.stroke();
          g.beginPath();
          g.moveTo(aim.x - r * 1.4, aim.y); g.lineTo(aim.x - r * .4, aim.y);
          g.moveTo(aim.x + r * .4, aim.y); g.lineTo(aim.x + r * 1.4, aim.y);
          g.moveTo(aim.x, aim.y - r * 1.4); g.lineTo(aim.x, aim.y - r * .4);
          g.moveTo(aim.x, aim.y + r * .4); g.lineTo(aim.x, aim.y + r * 1.4);
          g.stroke();
          g.fillStyle = '#ff4d4d'; g.beginPath(); g.arc(aim.x, aim.y, 2.4, 0, TAU); g.fill();
        }
      }

      function frame(now) {
        if (!alive) return;
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
        last = now;
        if (W && H) { update(dt); draw(); }
        raf = requestAnimationFrame(frame);
      }

      intro();
      spawn(0, true);
      raf = requestAnimationFrame(frame);

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        ro.disconnect();
        timers.forEach(clearTimeout); timers.clear();
      };
    }
  });
})();
