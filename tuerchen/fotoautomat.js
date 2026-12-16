/* =====================================================================
   Fotoautomat – wie die Kabine am Bahnhof: vier Bilder mit Countdown,
   zu jedem eine Pose, am Ende kommt ein Fotostreifen heraus.
   Den Streifen kann sie aufs Handy sichern; er bleibt im Kalender
   gespeichert und ziert danach das Türchen.
   cfg: {
     names:   "Maus & Tobsimaus",        // groß unten auf dem Streifen
     caption: "Wien · 18.12.2026",       // klein darunter
     poses:   [[emoji, text], …],         // eine Pose pro Bild (höchstens 4)
     done:    "…"                         // steht neben dem fertigen Streifen
   }
   Ohne Kamera (gesperrt / nicht vorhanden) kann man Fotos aus der Galerie nehmen.
   ===================================================================== */
(() => {
  const SHOT = 720;                                     // Pixel pro Bild (quadratisch)
  const STORE = day => 'advent-fotoautomat-' + day;      // eigener Schlüssel: der Streifen hat ein paar hundert KB
  const POSES = [['😊', 'Lächeln!'], ['😜', 'Grimasse!'], ['🥳', 'Jubeln!'], ['😘', 'Bussi!']];

  const css = `
  .w-fotoautomat { container: fotoautomat / size; overflow: hidden; user-select: none; -webkit-user-select: none; }
  .w-fotoautomat [hidden] { display: none !important; }
  .w-fotoautomat .fa-screen {
    position: absolute; inset: 0; padding: 6px;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: clamp(8px, 2.2cqh, 14px);
  }

  .w-fotoautomat .fa-btn {
    flex-shrink: 0; min-height: 44px; padding: 0 20px; border-radius: 999px; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; text-decoration: none;
    font: 500 .92rem 'Inter', system-ui, sans-serif; color: #fff; white-space: nowrap;
    background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    transition: background .2s, opacity .3s, transform .12s;
    -webkit-tap-highlight-color: transparent;
  }
  .w-fotoautomat .fa-btn:hover { background: rgba(255,255,255,.24); }
  .w-fotoautomat .fa-btn:active { transform: scale(.96); }
  .w-fotoautomat .fa-btn:disabled { opacity: .35; cursor: default; }
  .w-fotoautomat .fa-btn.primary {
    color: #0b1020; font-weight: 600; border-color: transparent;
    background: linear-gradient(110deg, var(--aurora1), var(--aurora2) 55%, var(--aurora3));
  }
  .w-fotoautomat .fa-btn.primary:hover { filter: brightness(1.08); }

  /* ---- die Kabine (Startbild) ---- */
  .w-fotoautomat .fa-booth {
    width: min(100%, 330px); flex: 0 1 auto; min-height: 0;
    display: flex; flex-direction: column; overflow: hidden;
    border-radius: 18px 18px 12px 12px; background: #1c1530;
    border: 1px solid rgba(255,255,255,.12); box-shadow: 0 24px 50px rgba(0,0,0,.45);
  }
  .w-fotoautomat .fa-sign {
    position: relative; padding: 17px 10px 15px; text-align: center;
    background: linear-gradient(#3b2252, #2a1940);
  }
  .w-fotoautomat .fa-sign span {
    font: 600 clamp(.9rem, 4.4cqmin, 1.15rem) 'Inter', system-ui, sans-serif;
    letter-spacing: .34em; padding-left: .34em; text-transform: uppercase; color: #ffe7b0;
    text-shadow: 0 0 10px rgba(255,196,110,.9), 0 0 24px rgba(255,160,80,.5);
  }
  .w-fotoautomat .fa-sign::before, .w-fotoautomat .fa-sign::after {
    content: ''; position: absolute; left: 12px; right: 12px; height: 6px;
    background: radial-gradient(circle, #ffd88a 0 2px, rgba(255,216,138,.35) 2.4px, transparent 3px) 0 0 / 14px 6px repeat-x;
    animation: fa-bulbs 1.1s steps(2, jump-none) infinite;
  }
  .w-fotoautomat .fa-sign::before { top: 5px; }
  .w-fotoautomat .fa-sign::after { bottom: 5px; animation-delay: -.55s; }
  @keyframes fa-bulbs { 50% { opacity: .3; } }
  .w-fotoautomat .fa-curtain {
    position: relative; height: clamp(120px, 32cqh, 230px);
    display: flex; align-items: center; justify-content: center; padding: 14px;
    background:
      linear-gradient(180deg, rgba(0,0,0,.4), transparent 24%, transparent 78%, rgba(0,0,0,.45)),
      repeating-linear-gradient(90deg, #6e1023 0, #a31c37 9px, #c4324c 13px, #a31c37 17px, #6e1023 26px);
  }
  .w-fotoautomat .fa-plate {
    display: flex; flex-direction: column; align-items: center; gap: 3px;
    padding: 11px 18px 9px; border-radius: 10px; transform: rotate(-2deg);
    background: #fbf6ea; color: #2b2140; box-shadow: 0 10px 22px rgba(0,0,0,.45);
  }
  .w-fotoautomat .fa-plate b { font: 600 .86rem 'Inter', system-ui, sans-serif; letter-spacing: .02em; }
  .w-fotoautomat .fa-emojis { font-size: 1.35rem; letter-spacing: .12em; }
  .w-fotoautomat .fa-plate small { font: 700 1.2rem/1 'Caveat', cursive; color: #b23a48; }
  .w-fotoautomat .fa-panel { padding: 14px; display: flex; justify-content: center; }
  .w-fotoautomat .fa-err {
    max-width: 330px; text-align: center; font: .8rem/1.45 'Inter', system-ui, sans-serif; color: var(--warm);
  }
  .w-fotoautomat .fa-alt { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }

  /* ---- Kamera ---- */
  .w-fotoautomat .fa-view {
    position: relative; flex: 0 0 auto;
    width: min(100%, 460px, calc(100cqh - 128px)); aspect-ratio: 1;
    border-radius: 14px; overflow: hidden; background: #0b0814;
    box-shadow: 0 0 0 5px #1c1530, 0 0 0 6px rgba(255,255,255,.14), 0 18px 40px rgba(0,0,0,.5);
  }
  .w-fotoautomat .fa-view video { display: block; width: 100%; height: 100%; object-fit: cover; }
  .w-fotoautomat .fa-view.mirror video { transform: scaleX(-1); }
  .w-fotoautomat .fa-view.sw video { filter: grayscale(1) contrast(1.18); }
  .w-fotoautomat .fa-pose {
    position: absolute; left: 50%; top: 12px; transform: translate(-50%, -8px); opacity: 0;
    padding: 7px 16px; border-radius: 999px; white-space: nowrap;
    font: 600 clamp(.85rem, 3.6cqmin, 1.05rem) 'Inter', system-ui, sans-serif; color: #fff;
    background: rgba(12,9,22,.62); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    transition: opacity .25s, transform .25s;
  }
  .w-fotoautomat .fa-pose.on { opacity: 1; transform: translate(-50%, 0); }
  .w-fotoautomat .fa-count {
    position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none;
    font: 300 clamp(4rem, 30cqmin, 9rem)/1 'Fraunces', serif; color: #fff;
    text-shadow: 0 4px 30px rgba(0,0,0,.55);
  }
  .w-fotoautomat .fa-count.tick { animation: fa-tick .85s ease-out both; }
  @keyframes fa-tick {
    0% { opacity: 0; transform: scale(1.6); }
    20% { opacity: 1; transform: none; }
    75% { opacity: 1; }
    100% { opacity: 0; transform: scale(.9); }
  }
  .w-fotoautomat .fa-hintv {
    position: absolute; left: 0; right: 0; bottom: 0; padding: 28px 12px 12px; text-align: center;
    font: 500 .82rem 'Inter', system-ui, sans-serif; color: rgba(255,255,255,.92);
    background: linear-gradient(transparent, rgba(0,0,0,.55)); transition: opacity .3s;
  }
  .w-fotoautomat .fa-view.busy .fa-hintv { opacity: 0; }
  .w-fotoautomat .fa-slots { display: flex; gap: 8px; }
  .w-fotoautomat .fa-slot {
    width: 44px; height: 44px; border-radius: 8px; overflow: hidden; display: grid; place-items: center;
    font-size: 1.05rem; opacity: .6; border: 1.5px dashed rgba(255,255,255,.3);
    transition: opacity .25s, border-color .25s;
  }
  .w-fotoautomat .fa-slot.next { opacity: 1; border-color: var(--aurora1); }
  .w-fotoautomat .fa-slot.filled { opacity: 1; border: 2px solid #fbf6ea; animation: fa-pop .35s ease-out; }
  .w-fotoautomat .fa-slot canvas { display: block; width: 100%; height: 100%; }
  @keyframes fa-pop { from { transform: scale(1.3); } }
  .w-fotoautomat .fa-ctrl { display: flex; align-items: center; gap: 10px; }
  .w-fotoautomat .fa-round, .w-fotoautomat .fa-chip {
    flex-shrink: 0; height: 44px; cursor: pointer; color: #fff;
    background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.22);
    transition: background .2s, color .2s, opacity .3s; -webkit-tap-highlight-color: transparent;
  }
  .w-fotoautomat .fa-round { width: 44px; border-radius: 50%; font-size: 1rem; }
  .w-fotoautomat .fa-chip { padding: 0 14px; border-radius: 999px; font: 600 .8rem 'Inter', system-ui, sans-serif; }
  .w-fotoautomat .fa-chip[aria-pressed="true"] { background: #fbf6ea; color: #1c1530; }
  .w-fotoautomat .fa-round:disabled, .w-fotoautomat .fa-chip:disabled { opacity: .3; cursor: default; }

  /* ---- Blitz: der ganze Bildschirm wird kurz weiß und leuchtet euch an ---- */
  .w-fotoautomat .fa-flash {
    position: absolute; inset: 0; z-index: 7; pointer-events: none;
    background: #fff; opacity: 0; transition: opacity .45s ease-out;
  }
  .w-fotoautomat .fa-flash.on { opacity: .96; transition: opacity .05s; }

  /* ---- fertiger Streifen ---- */
  .w-fotoautomat .fa-done { flex-direction: row; gap: clamp(14px, 5cqw, 34px); }
  .w-fotoautomat .fa-out {
    position: relative; flex: 0 0 auto; height: min(100cqh - 16px, 640px); max-width: 44cqw;
    padding: 7px 7px 0; overflow: hidden;
  }
  .w-fotoautomat .fa-out::before {
    content: ''; position: absolute; z-index: 2; top: 0; left: 0; right: 0; height: 8px; border-radius: 4px;
    background: #0d0a18; box-shadow: inset 0 2px 3px rgba(0,0,0,.9), 0 1px 0 rgba(255,255,255,.14);
  }
  .w-fotoautomat .fa-strip {
    /* kürzere Streifen (weniger Galerie-Fotos) sind breiter: dann oben angelehnt verkleinern */
    display: block; height: 100%; width: auto; max-width: 100%; object-fit: contain; object-position: top;
    cursor: zoom-in; filter: drop-shadow(0 10px 16px rgba(0,0,0,.5));
  }
  .w-fotoautomat .fa-strip.print { animation: fa-print 2.4s cubic-bezier(.4,.55,.3,1) both; }
  @keyframes fa-print { from { transform: translateY(-101%); } }
  .w-fotoautomat .fa-side {
    width: min(210px, 46cqw); display: flex; flex-direction: column; gap: 10px;
    transition: opacity .5s;
  }
  .w-fotoautomat .fa-side .fa-btn { padding: 0 12px; }
  .w-fotoautomat .fa-done.printing .fa-side { opacity: 0; pointer-events: none; }
  .w-fotoautomat .fa-msg {
    font: italic 400 clamp(1rem, 4.4cqmin, 1.3rem)/1.35 'Fraunces', serif; color: var(--text); margin-bottom: 4px;
  }
  .w-fotoautomat .fa-tip { font: .72rem/1.4 'Inter', system-ui, sans-serif; color: var(--muted); }

  .w-fotoautomat .fa-zoom {
    position: absolute; inset: 0; z-index: 8; padding: 12px; cursor: zoom-out;
    overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    background: rgba(7,11,24,.95);
  }
  .w-fotoautomat .fa-zoom img { display: block; margin: 0 auto; width: min(100%, 380px); height: auto; border-radius: 3px; }

  @container fotoautomat (max-height: 430px) {
    .w-fotoautomat .fa-curtain { height: 24cqh; padding: 8px; }
    .w-fotoautomat .fa-sign { padding: 14px 10px 12px; }
    .w-fotoautomat .fa-panel { padding: 10px; }
    .w-fotoautomat .fa-view { width: min(100%, calc(100cqh - 116px)); }
    .w-fotoautomat .fa-slot { width: 38px; height: 38px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .w-fotoautomat .fa-sign::before, .w-fotoautomat .fa-sign::after,
    .w-fotoautomat .fa-count.tick, .w-fotoautomat .fa-strip.print, .w-fotoautomat .fa-slot.filled { animation: none; }
    .w-fotoautomat .fa-flash.on { opacity: .6; }
  }
  `;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function loadSaved(day) {
    try { return JSON.parse(localStorage.getItem(STORE(day))) || null; } catch { return null; }
  }
  function storeSaved(day, data) {
    try { localStorage.setItem(STORE(day), JSON.stringify(data)); return true; } catch { return false; }
  }

  /* ---------- Bild ---------- */

  // Automaten-Look: Farbe mit etwas Kontrast, oder Schwarz-Weiß wie auf dem Fotopapier
  function applyFilter(g, w, h, filter) {
    const img = g.getImageData(0, 0, w, h), p = img.data;
    if (filter === 'sw') {
      for (let i = 0; i < p.length; i += 4) {
        const y = (.299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2] - 128) * 1.18 + 132;
        p[i] = y + 4; p[i + 1] = y + 1; p[i + 2] = y - 3;          // ein Hauch warm
      }
    } else {
      for (let i = 0; i < p.length; i += 4) {
        p[i] = (p[i] - 128) * 1.05 + 131;
        p[i + 1] = (p[i + 1] - 128) * 1.05 + 128;
        p[i + 2] = (p[i + 2] - 128) * 1.05 + 124;
      }
    }
    g.putImageData(img, 0, 0);
  }

  // quadratischer Ausschnitt (fy: 0 = oben, .5 = Mitte).
  // Nicht gespiegelt – wie die iPhone-Kamera: Vorschau wie im Spiegel, Foto seitenrichtig (Schilder bleiben lesbar)
  function square(src, sw, sh, filter, fy) {
    const c = document.createElement('canvas');
    c.width = c.height = SHOT;
    const g = c.getContext('2d', { willReadFrequently: true });
    const s = Math.min(sw, sh);
    g.drawImage(src, (sw - s) / 2, (sh - s) * fy, s, s, 0, 0, SHOT, SHOT);
    applyFilter(g, SHOT, SHOT, filter);
    return c;
  }

  function star(g, x, y, r, color) {
    g.save(); g.translate(x, y); g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r;
      g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath(); g.fillStyle = color; g.fill(); g.restore();
  }

  function holly(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    for (const [dx, rot] of [[-16, -.45], [16, .45]]) {
      g.save(); g.translate(dx, 2); g.rotate(rot);
      g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(0, -12, 20, 0); g.quadraticCurveTo(0, 12, -20, 0);
      g.fillStyle = '#2e6b3f'; g.fill();
      g.beginPath(); g.moveTo(-16, 0); g.lineTo(16, 0);
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.3; g.stroke();
      g.restore();
    }
    for (const [bx, by] of [[-5.5, -5], [5.5, -5], [0, 3.5]]) {
      g.beginPath(); g.arc(bx, by, 5.6, 0, Math.PI * 2); g.fillStyle = '#c62f43'; g.fill();
      g.beginPath(); g.arc(bx - 1.7, by - 1.9, 1.7, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill();
    }
    g.restore();
  }

  // Text zentriert mit Buchstabenabstand (letterSpacing kann noch nicht jeder Browser)
  function spaced(g, text, x, y, gap) {
    const chars = [...text], w = chars.map(ch => g.measureText(ch).width);
    let cx = x - (w.reduce((a, b) => a + b, 0) + gap * (chars.length - 1)) / 2;
    g.textAlign = 'left';
    chars.forEach((ch, i) => { g.fillText(ch, cx, y); cx += w[i] + gap; });
  }

  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.race([
      Promise.all([document.fonts.load("700 72px Caveat"), document.fonts.load("600 22px Inter")]).catch(() => {}),
      new Promise(r => setTimeout(r, 1500))
    ]);
  }

  async function compose(shots, names, caption) {
    await fontsReady();
    const n = shots.length, W = 720, M = 40, F = W - 2 * M, G = 22, FOOT = 214;
    const H = M + n * F + (n - 1) * G + FOOT;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');

    // Papier mit feiner Körnung
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fdfaf3'); bg.addColorStop(1, '#f5efe1');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    g.fillStyle = 'rgba(70,45,20,.05)';
    for (let i = 0; i < 2600; i++) g.fillRect(rnd() * W, rnd() * H, 1.4, 1.4);

    shots.forEach((s, i) => {
      const y = M + i * (F + G);
      g.fillStyle = '#1b1622'; g.fillRect(M - 2, y - 2, F + 4, F + 4);
      g.drawImage(s, M, y, F, F);
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; g.strokeRect(M + 1, y + 1, F - 2, F - 2);
    });

    // Fußzeile: Stechpalme, Namen, Ort & Datum
    const y0 = M + n * F + (n - 1) * G, cx = W / 2;
    holly(g, cx, y0 + 46, 1.15);
    [[-74, 44, 7], [74, 44, 7], [-112, 54, 4.5], [112, 54, 4.5], [-146, 40, 3.5], [146, 40, 3.5]]
      .forEach(([dx, dy, r]) => star(g, cx + dx, y0 + dy, r, '#d2a447'));
    g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.fillStyle = '#2b2140';
    let size = 74;
    const setFont = () => { g.font = `700 ${size}px Caveat, 'Segoe Script', cursive`; };
    setFont();
    while (g.measureText(names).width > W - 2 * M - 20 && size > 36) { size -= 4; setFont(); }
    g.fillText(names, cx, y0 + 128);
    if (caption) {
      g.fillStyle = '#b23a48';
      g.font = `600 22px Inter, system-ui, sans-serif`;
      spaced(g, caption.toUpperCase(), cx, y0 + 174, 5);
    }
    return c;
  }

  function thumbOf(shot) {
    const c = document.createElement('canvas');
    c.width = c.height = 320;
    c.getContext('2d').drawImage(shot, 0, 0, 320, 320);
    return c.toDataURL('image/jpeg', .8);
  }

  function dataUrlToFile(url, name) {
    const [head, b64] = url.split(',');
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new File([u], name, { type: (head.match(/:(.*?);/) || [])[1] || 'image/jpeg' });
  }

  function loadImage(f) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => { URL.revokeObjectURL(url); res(im); };
      im.onerror = e => { URL.revokeObjectURL(url); rej(e); };
      im.src = url;
    });
  }

  /* ---------- Töne ---------- */

  function beep(a, f, d, v) {
    if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + .01);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + d + .05);
  }

  function shutter(a) {
    if (!a) return;
    const t = a.currentTime;
    [[0, 3800], [.085, 2400]].forEach(([off, f]) => {
      const len = Math.floor(a.sampleRate * .05), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = .8; g.gain.value = .5;
      src.connect(bp); bp.connect(g); g.connect(a.destination);
      src.start(t + off);
    });
  }

  registerWidget('fotoautomat', {
    css,
    icon: '📸',

    // nach dem ersten Streifen zeigt das Türchen euer erstes Bild
    doorBack(back, info) {
      const saved = loadSaved(info.day);
      if (saved && saved.thumb) {
        back.classList.add('photo');
        back.style.backgroundImage = `url('${saved.thumb}')`;
      } else {
        back.classList.add('w-icon');
        back.textContent = '📸';
      }
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const st = ctx.state;
      const poses = (Array.isArray(cfg.poses) && cfg.poses.length ? cfg.poses : POSES).slice(0, 4);
      const names = cfg.names || 'Maus & Tobsimaus';
      const caption = cfg.caption || '';
      const slug = caption.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const fileName = 'fotoautomat' + (slug ? '-' + slug : '') + '.jpg';
      const camOK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext;
      const touch = matchMedia('(pointer: coarse)').matches;

      let filter = st.filter === 'sw' ? 'sw' : 'farbe';
      let facing = 'user', stream = null, run = 0, alive = true, shareFile = null, hasStrip = false;
      const timers = new Set();
      const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
      const wait = (ms, token) => new Promise(res => later(() => res(alive && token === run), ms));

      el.innerHTML = `
        <section class="fa-screen fa-idle" data-s="idle">
          <div class="fa-booth">
            <div class="fa-sign"><span>Fotoautomat</span></div>
            <div class="fa-curtain">
              <div class="fa-plate">
                <b>${poses.length} Bilder · ${poses.length} Posen</b>
                <span class="fa-emojis">${poses.map(p => esc(p[0])).join(' ')}</span>
                <small>ein Streifen für uns zwei</small>
              </div>
            </div>
            <div class="fa-panel"><button type="button" class="fa-btn primary fa-start">Kamera an 📸</button></div>
          </div>
          <p class="fa-err" hidden></p>
          <div class="fa-alt">
            <button type="button" class="fa-btn fa-pick" hidden>Fotos aus der Galerie 🖼️</button>
            <button type="button" class="fa-btn fa-back" hidden>Zurück zum Streifen</button>
          </div>
          <input type="file" class="fa-file" accept="image/*" multiple hidden>
        </section>

        <section class="fa-screen fa-live" data-s="live" hidden>
          <div class="fa-view">
            <video playsinline muted autoplay></video>
            <div class="fa-pose"></div>
            <div class="fa-count" aria-live="polite"></div>
            <div class="fa-hintv"></div>
          </div>
          <div class="fa-slots">${poses.map(p => `<div class="fa-slot"><span>${esc(p[0])}</span></div>`).join('')}</div>
          <div class="fa-ctrl">
            <button type="button" class="fa-round fa-cancel" aria-label="Abbrechen">✕</button>
            <button type="button" class="fa-chip fa-sw" aria-pressed="false">S/W</button>
            <button type="button" class="fa-btn primary fa-shoot" disabled>Auslösen</button>
            <button type="button" class="fa-round fa-flip" aria-label="Kamera wechseln" hidden>🔄</button>
          </div>
        </section>

        <section class="fa-screen fa-done" data-s="done" hidden>
          <div class="fa-out"><img class="fa-strip" alt="Unser Fotostreifen"></div>
          <div class="fa-side">
            <p class="fa-msg">${esc(cfg.done || '')}</p>
            <button type="button" class="fa-btn primary fa-save">${touch ? 'Aufs Handy 📲' : 'Speichern 💾'}</button>
            <button type="button" class="fa-btn fa-again">Nochmal 🔁</button>
            <p class="fa-tip">Streifen antippen zum Vergrößern</p>
          </div>
        </section>

        <div class="fa-zoom" hidden><img alt="Unser Fotostreifen, groß"></div>
        <div class="fa-flash"></div>`;

      const $ = s => el.querySelector(s);
      const screens = [...el.querySelectorAll('.fa-screen')];
      const video = $('video'), view = $('.fa-view'), poseEl = $('.fa-pose'), countEl = $('.fa-count'), hintEl = $('.fa-hintv');
      const slots = [...el.querySelectorAll('.fa-slot')];
      const startBtn = $('.fa-start'), shootBtn = $('.fa-shoot'), flipBtn = $('.fa-flip'), swBtn = $('.fa-sw');
      const errEl = $('.fa-err'), pickBtn = $('.fa-pick'), backBtn = $('.fa-back'), fileIn = $('.fa-file');
      const done = $('.fa-done'), stripImg = $('.fa-strip'), zoom = $('.fa-zoom'), zoomImg = $('.fa-zoom img');
      const flash = $('.fa-flash');

      const show = name => screens.forEach(s => { s.hidden = s.dataset.s !== name; });

      function setFilter(f) {
        filter = f;
        view.classList.toggle('sw', f === 'sw');
        swBtn.setAttribute('aria-pressed', f === 'sw');
      }
      setFilter(filter);

      function resetSlots() {
        slots.forEach((s, i) => { s.className = 'fa-slot'; s.innerHTML = `<span>${esc(poses[i][0])}</span>`; });
      }

      function stopCam() {
        if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
        video.srcObject = null;
      }

      // alles abbrechen, Kamera aus, zurück zum Streifen (oder zur Kabine)
      function idle() {
        run++;
        timers.forEach(clearTimeout); timers.clear();
        stopCam();
        flash.classList.remove('on');
        poseEl.classList.remove('on');
        countEl.textContent = '';
        view.classList.remove('busy');
        swBtn.disabled = flipBtn.disabled = false;
        show(hasStrip ? 'done' : 'idle');
      }

      function camFail(err) {
        stopCam();
        const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
        errEl.textContent = denied
          ? 'Die Kamera ist gesperrt 🙈 Erlaub den Zugriff (iPhone: Einstellungen › Safari › Kamera) – oder nehmt Fotos aus der Galerie.'
          : 'Hier gibt\'s leider keine Kamera 🙈 Dann nehmt einfach Fotos aus der Galerie.';
        errEl.hidden = pickBtn.hidden = false;
        backBtn.hidden = !hasStrip;
        show('idle');
      }

      async function startCam() {
        ctx.audio();                      // Ton freischalten, solange wir noch im Tipp sind
        if (!camOK) return camFail();
        const token = ++run;
        stopCam();
        resetSlots();
        shootBtn.disabled = true;
        hintEl.textContent = 'Kamera startet …';
        view.classList.toggle('mirror', facing === 'user');
        show('live');
        try {
          const s = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } }
          });
          if (!alive || token !== run) { s.getTracks().forEach(t => t.stop()); return; }
          stream = s;
          video.srcObject = s;
          await video.play().catch(() => {});
          if (!video.videoWidth) await new Promise(r => video.addEventListener('loadedmetadata', r, { once: true }));
          if (!alive || token !== run) return;
          hintEl.textContent = 'Beide im Bild? Dann auf „Auslösen“!';
          shootBtn.disabled = false;
          navigator.mediaDevices.enumerateDevices()
            .then(ds => { flipBtn.hidden = ds.filter(d => d.kind === 'videoinput').length < 2; })
            .catch(() => {});
        } catch (err) {
          console.warn(err);
          if (alive && token === run) camFail(err);
        }
      }

      function grab() {
        const vw = video.videoWidth || SHOT, vh = video.videoHeight || SHOT;
        return square(video, vw, vh, filter, .5);
      }

      function fillSlot(i, shot) {
        const c = document.createElement('canvas');
        c.width = c.height = 88;
        c.getContext('2d').drawImage(shot, 0, 0, 88, 88);
        slots[i].className = 'fa-slot filled';
        slots[i].innerHTML = '';
        slots[i].appendChild(c);
      }

      async function shoot() {
        if (!stream || !video.videoWidth) return;
        const token = ++run, a = ctx.audio(), shots = [];
        resetSlots();
        shootBtn.disabled = swBtn.disabled = flipBtn.disabled = true;
        view.classList.add('busy');
        for (let i = 0; i < poses.length; i++) {
          poseEl.textContent = `${poses[i][0]} ${poses[i][1]}`;
          poseEl.classList.add('on');
          slots[i].classList.add('next');
          for (let k = 3; k >= 1; k--) {
            countEl.textContent = k;
            countEl.classList.remove('tick'); void countEl.offsetWidth; countEl.classList.add('tick');
            beep(a, k === 1 ? 990 : 740, .12, .06);
            if (!await wait(i === 0 && k === 3 ? 1100 : 850, token)) return;
          }
          countEl.textContent = '';
          flash.classList.add('on');                     // erst hell, dann abdrücken
          if (!await wait(140, token)) return;
          const shot = grab();
          shutter(a);
          flash.classList.remove('on');
          shots.push(shot);
          fillSlot(i, shot);
          poseEl.classList.remove('on');
          if (!await wait(i < poses.length - 1 ? 900 : 450, token)) return;
        }
        stopCam();
        view.classList.remove('busy');
        swBtn.disabled = flipBtn.disabled = false;
        finish(shots, token);
      }

      function setStrip(url, animate) {
        hasStrip = true;
        shareFile = dataUrlToFile(url, fileName);
        stripImg.src = url;
        zoomImg.src = url;
        stripImg.classList.remove('print');
        done.classList.remove('printing');
        show('done');
        if (animate && !ctx.reduced) {
          void stripImg.offsetWidth;
          stripImg.classList.add('print');
          done.classList.add('printing');
          later(() => done.classList.remove('printing'), 2300);
        }
      }

      async function finish(shots, token) {
        const strip = await compose(shots, names, caption);
        if (!alive || token !== run) return;
        const url = strip.toDataURL('image/jpeg', .88);
        if (!storeSaved(ctx.day, { strip: url, thumb: thumbOf(shots[0]), at: Date.now() })) {
          console.warn('Fotostreifen passt nicht in den Speicher – bleibt nur bis zum Schließen');
        }
        st.filter = filter;
        st.strips = (st.strips || 0) + 1;
        ctx.save();
        ctx.repaintDoor();
        errEl.hidden = pickBtn.hidden = backBtn.hidden = true;
        setStrip(url, true);
        later(() => ctx.confetti(stripImg), ctx.reduced ? 0 : 2100);
      }

      async function save() {
        if (!shareFile) return;
        let canShare = false;
        try { canShare = !!(navigator.canShare && navigator.canShare({ files: [shareFile] })); } catch {}
        if (canShare) {
          try { await navigator.share({ files: [shareFile], title: 'Fotoautomat' }); return; }
          catch (err) { if (err && err.name === 'AbortError') return; }
        }
        const url = URL.createObjectURL(shareFile), a = document.createElement('a');
        a.href = url; a.download = fileName;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        if (touch) ctx.toast('Oder: Streifen antippen, lange drücken → „Zu Fotos hinzufügen“');
      }

      startBtn.addEventListener('click', startCam);
      $('.fa-again').addEventListener('click', startCam);
      $('.fa-cancel').addEventListener('click', idle);
      backBtn.addEventListener('click', () => show('done'));
      shootBtn.addEventListener('click', shoot);
      swBtn.addEventListener('click', () => { setFilter(filter === 'sw' ? 'farbe' : 'sw'); st.filter = filter; ctx.save(); });
      flipBtn.addEventListener('click', () => { facing = facing === 'user' ? 'environment' : 'user'; startCam(); });
      $('.fa-save').addEventListener('click', save);
      stripImg.addEventListener('click', () => { zoom.hidden = false; zoom.scrollTop = 0; });
      zoom.addEventListener('click', () => { zoom.hidden = true; });

      pickBtn.addEventListener('click', () => fileIn.click());
      fileIn.addEventListener('change', async () => {
        const files = [...fileIn.files].filter(f => /^image\//.test(f.type)).slice(0, poses.length);
        fileIn.value = '';
        if (!files.length) return;
        const token = ++run, imgs = [];
        for (const f of files) { try { imgs.push(await loadImage(f)); } catch {} }
        if (!alive || token !== run) return;
        if (!imgs.length) { ctx.toast('Die Fotos ließen sich nicht öffnen 🙈'); return; }
        finish(imgs.map(im => square(im, im.naturalWidth, im.naturalHeight, filter, .4)), token);
      });

      // Handy weggelegt / App gewechselt: Kamera aus, sonst bleibt das grüne Lämpchen an
      const onVis = () => { if (document.hidden && stream) idle(); };
      document.addEventListener('visibilitychange', onVis);

      const saved = loadSaved(ctx.day);
      if (saved && saved.strip) setStrip(saved.strip, false);
      else show('idle');

      return () => {
        alive = false;
        run++;
        timers.forEach(clearTimeout); timers.clear();
        stopCam();
        document.removeEventListener('visibilitychange', onVis);
      };
    }
  });
})();
