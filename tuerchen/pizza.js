/* =====================================================================
   Türchen-Baustein „pizza“ – Pizzeria Tobsimaus: sie ist die Pizzabäckerin.
   Pro Bestellung:
     1. Teig hochwerfen (3× tippen)
     2. Tomatensoße mit dem Finger verstreichen
     3. Belag drauf (Zutat antippen; Belag auf der Pizza antippen = wieder runter)
     4. im richtigen Moment aus dem Holzofen holen
   Die Gäste geben Sterne und Trinkgeld; die Trinkgeld-Summe ist der Rekord.
   cfg: {
     orders: [{ who: "🐭", name: "Tobsimaus", say: "…",
                want: { kaese: 3, paprika: 5 }, // Zutat: Anzahl
                no: ["ananas"],                 // verboten!
                free: true,                     // statt want: Belag nach Wahl
                yay, ok, meh, nope }],          // Antwort: super / passt / naja / Verbotenes drauf
     ranks: [[ab so viel € Trinkgeld, "Spruch"], …],
     done: "…"                                  // zum Schluss unter dem Ergebnis
   }
   Zutaten (alle vegetarisch): kaese, paprika, pilze, oliven, mais, pfefferoni, basilikum, ananas
   ===================================================================== */
(() => {
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const approach = (v, t, s) => v < t ? Math.min(t, v + s) : Math.max(t, v - s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const euro = v => (+v || 0).toFixed(2).replace('.', ',') + ' €';
  const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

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
  function segDist(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
    const t = l ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1) : 0;
    return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
  }

  /* Farbverlauf beim Backen: roh → goldbraun → verkohlt */
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  function ramp(stops, t) {
    t = clamp(t, 0, 1);
    let i = 0;
    while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
    const [t0, c0] = stops[i], [t1, c1] = stops[i + 1];
    const k = clamp((t - t0) / (t1 - t0), 0, 1), a = hex(c0), b = hex(c1);
    return `rgb(${a.map((v, j) => Math.round(lerp(v, b[j], k))).join(',')})`;
  }
  const CRUST = [[0, '#f4ddb0'], [.45, '#ecc07a'], [.67, '#d28b3a'], [.86, '#8a4f22'], [1, '#2e1c12']];
  const TINT = [[0, '#ffffff'], [.45, '#fff3e2'], [.67, '#f5dfc4'], [.86, '#ab805c'], [1, '#3d2a1d']];

  /* ---------- Zutaten ---------- */
  /* alles vegetarisch */
  const ING = {
    kaese:      { label: 'Käse', icon: '🧀' },
    paprika:    { label: 'Paprika', icon: '🫑' },
    pilze:      { label: 'Champignons', icon: '🍄' },
    oliven:     { label: 'Oliven', icon: '🫒' },
    mais:       { label: 'Mais', icon: '🌽' },
    pfefferoni: { label: 'Pfefferoni', icon: '🌶️', emoji: '🌶️', size: .19 },
    basilikum:  { label: 'Basilikum', icon: '🌿', emoji: '🌿', size: .16 },
    ananas:     { label: 'Ananas', icon: '🍍', emoji: '🍍', size: .21 }
  };
  const KINDS = Object.keys(ING);

  const ORDERS = [
    { who: '🐭', name: 'Tobsimaus', say: 'Paprika, Champignons, viel Käse – und KEINE Ananas!!!',
      want: { kaese: 3, paprika: 5, pilze: 3 }, no: ['ananas'],
      yay: 'Mamma mia, genau so! 😍', ok: 'Sehr fein 😋 Fast so gut wie du.',
      meh: 'Hm … essbar. Ich hab dich trotzdem lieb 😅', nope: 'ANANAS?! 😱 Wir müssen reden.' },
    { who: '🕊️', name: 'Die Taube von Tag 9', say: 'Gurr. Mais. Gaaanz viel Mais. Gurr.',
      want: { mais: 6, kaese: 1 },
      yay: 'Gurrrr 🥹 Die Taubenjagd ist dir verziehen.', ok: 'Gurr 👍', meh: 'Gurr … 😒', nope: 'GURR?! 😤' },
    { who: '😈', name: 'Der Krampus', say: 'Extra scharf! Und Oliven – schwarz wie meine Seele. Kein Grünzeug!',
      want: { pfefferoni: 4, oliven: 5, kaese: 2 }, no: ['basilikum'],
      yay: 'Höllisch gut! 🔥 Du kommst auf die brave Liste.', ok: 'Hmpf. Gar nicht schlecht.',
      meh: 'Das kommt ins Sündenregister 📜', nope: 'Grünzeug?! 🌿😠 Ab ins Sündenregister!' },
    { who: '❤️', name: 'Maus', say: 'Und die letzte ist für dich – beleg sie genau so, wie du sie magst!', free: true,
      yay: 'Die schönste Pizza des Abends 🥰', ok: 'Mjam! Die schaut gut aus 😋', meh: 'Mutig … aber deine Pizza, deine Regeln 😄' }
  ];
  const RANKS = [
    [0, 'Pizza-Praktikantin 🍕 – heute Abend schauen wir den Profis zu.'],
    [6, 'Solide Pizzaiola 👩‍🍳 Die Gäste kommen wieder.'],
    [11, 'Meisterin am Holzofen 🔥 Neapel wäre stolz.'],
    [16, 'Pizza-Weltmeisterin 🏆 Ich kündige und wir machen eine Pizzeria auf.']
  ];
  const TIPS = [0, .5, 1, 2, 3.5, 5];          // Trinkgeld je nach Sternen
  const BAKE_SECS = [3.6, 3.2, 2.9, 2.7];      // der Ofen wird von Gast zu Gast heißer
  const DS = [.42, .64, .84, 1];               // Teiggröße nach 0 … 3 Würfen
  const SR = .84, BR = .15, GRID = 28;         // Soße: Radius, Pinselgröße, Raster für die Abdeckung
  const ZONE = [.58, .76];                     // goldbraun
  const TOSS_MS = 700;

  function bakeQuality(p) {
    if (p < .35) return { q: .15, txt: 'Noch ganz roh 😬' };
    if (p < ZONE[0]) return { q: Math.max(.15, 1 - (ZONE[0] - p) * 4), txt: 'Ein bisserl blass' };
    if (p <= ZONE[1]) return { q: 1, txt: 'Perfekt goldbraun 🤌' };
    if (p < .92) return { q: Math.max(.15, 1 - (p - ZONE[1]) * 4), txt: 'Sehr … knusprig 😅' };
    return { q: .1, txt: 'Verkohlt! 🔥🧯' };
  }

  /* ---------- Belag zeichnen (in Pizza-Koordinaten, Einheit = Radius rr) ---------- */
  function drawPiece(g, p, rr, melt) {
    const rnd = prng(p.seed);
    g.save();
    g.translate(p.x * rr, p.y * rr);
    g.rotate(p.rot);
    const def = ING[p.k];
    if (def.emoji) {
      g.font = `${Math.max(6, Math.round(def.size * rr))}px ${EMOJI}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#000';   // deckend – Chrome zeichnet Emoji mit der Deckkraft der Füllfarbe
      g.fillText(def.emoji, 0, 0);
    } else if (p.k === 'kaese') {
      g.lineCap = 'round';
      const fill = ramp([[0, '#ffe58f'], [1, '#f8c845']], melt), edge = ramp([[0, '#e0b13a'], [1, '#d99a26']], melt);
      for (let i = 0; i < 22; i++) {
        const a = rnd() * TAU, r = Math.sqrt(rnd()) * .28 * rr, ang = rnd() * TAU;
        const len = (.055 + rnd() * .05) * rr * (1 - .4 * melt), w = (.028 + .026 * melt) * rr;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        const dx = Math.cos(ang) * len / 2, dy = Math.sin(ang) * len / 2;
        g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy);
        g.strokeStyle = edge; g.lineWidth = w + .009 * rr; g.stroke();
        g.strokeStyle = fill; g.lineWidth = w; g.stroke();
      }
    } else if (p.k === 'paprika') {
      // zwei gebogene Paprikastreifen, meist grün, manchmal gelb
      const [fill, edge] = rnd() < .7 ? ['#43a33f', '#2a6f28'] : ['#f2c230', '#b98a12'];
      g.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const r = (.06 + rnd() * .025) * rr, a0 = rnd() * TAU, dx = (i - .5) * .05 * rr;
        g.beginPath(); g.arc(dx, 0, r, a0, a0 + 1.6 + rnd() * .6);
        g.strokeStyle = edge; g.lineWidth = .036 * rr; g.stroke();
        g.strokeStyle = fill; g.lineWidth = .024 * rr; g.stroke();
      }
    } else if (p.k === 'pilze') {
      const s = .1 * rr;
      g.fillStyle = '#efe2cc'; g.strokeStyle = '#a58a66'; g.lineWidth = .011 * rr;
      g.beginPath();
      g.ellipse(0, -s * .1, s, s * .78, 0, Math.PI, 0);
      g.lineTo(s * .34, -s * .1);
      g.lineTo(s * .3, s * .66);
      g.quadraticCurveTo(0, s * .8, -s * .3, s * .66);
      g.lineTo(-s * .34, -s * .1);
      g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-s * .8, -s * .12); g.quadraticCurveTo(0, s * .08, s * .8, -s * .12); g.stroke();
    } else if (p.k === 'oliven') {
      const r1 = .062 * rr, r2 = .027 * rr;
      g.fillStyle = '#231d24';
      g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.arc(0, 0, r2, 0, TAU, true); g.fill('evenodd');
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = .01 * rr;
      g.beginPath(); g.arc(0, 0, (r1 + r2) / 2, -2.4, -1.2); g.stroke();
    } else if (p.k === 'mais') {
      g.fillStyle = '#f5c42e'; g.strokeStyle = '#cf9512'; g.lineWidth = .008 * rr;
      for (let i = 0; i < 5; i++) {
        const a = rnd() * TAU, d = Math.sqrt(rnd()) * .075 * rr;
        g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, .022 * rr, .018 * rr, rnd() * TAU, 0, TAU); g.fill(); g.stroke();
      }
    }
    g.restore();
  }

  /* ---------- Hintergründe ---------- */
  function sheet(W, H, dpr) {
    const c = document.createElement('canvas');
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const x = c.getContext('2d');
    x.scale(dpr, dpr);
    return [c, x];
  }
  /* Holztisch mit etwas Mehl */
  function paintTable(W, H, dpr) {
    const [c, x] = sheet(W, H, dpr), rnd = prng(19);
    const ph = Math.max(46, H / 7), cols = ['#8a5a33', '#7f522e', '#916139', '#86572f'];
    for (let y = 0, i = 0; y < H; y += ph, i++) {
      x.fillStyle = cols[i % 4]; x.fillRect(0, y, W, ph);
      x.strokeStyle = 'rgba(50,25,10,.16)'; x.lineWidth = 1;
      for (let k = 0; k < 6; k++) {
        const gy = y + rnd() * ph;
        x.beginPath(); x.moveTo(0, gy);
        for (let gx = 0; gx <= W + 30; gx += 30) x.lineTo(gx, gy + Math.sin(gx / 60 + k) * 2 + (rnd() - .5) * 2);
        x.stroke();
      }
      x.fillStyle = 'rgba(30,15,5,.45)'; x.fillRect(0, y + ph - 2, W, 2);
    }
    for (let k = 0; k < 240; k++) {
      const a = rnd() * TAU, r = Math.pow(rnd(), .6) * Math.min(W, H) * .55;
      x.fillStyle = `rgba(255,250,240,${(.05 + rnd() * .18).toFixed(2)})`;
      x.beginPath(); x.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * .8, .6 + rnd() * 1.6, 0, TAU); x.fill();
    }
    const v = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    return c;
  }
  function ovenGeom(W, H) {
    const mw = Math.min(W * .86, H * 1.15, 560);
    return { mw, mh: mw * .62, mx: W / 2, my: H * .8 };
  }
  function archPath(x, o, grow = 0) {
    const r = o.mw / 2 + grow, cy = o.my - o.mh + o.mw / 2;
    x.beginPath();
    x.moveTo(o.mx - r, o.my);
    x.lineTo(o.mx - r, cy);
    x.arc(o.mx, cy, r, Math.PI, 0);
    x.lineTo(o.mx + r, o.my);
    x.closePath();
  }
  /* Holzofen aus Ziegeln (das Feuer drin wird live gezeichnet) */
  function paintOven(W, H, dpr) {
    const [c, x] = sheet(W, H, dpr), rnd = prng(7), o = ovenGeom(W, H);
    x.fillStyle = '#3b1c13'; x.fillRect(0, 0, W, H);
    const bh = 17, bw = 38;
    for (let y = 0, row = 0; y < H; y += bh, row++) {
      for (let bx = (row % 2 ? -bw / 2 : 0); bx < W; bx += bw) {
        x.fillStyle = ['#7b3a26', '#86412a', '#713521', '#8d4a30'][(rnd() * 4) | 0];
        x.fillRect(bx + 1.5, y + 1.5, bw - 3, bh - 3);
      }
    }
    const v = x.createRadialGradient(o.mx, o.my - o.mh / 2, o.mw * .3, o.mx, o.my - o.mh / 2, Math.max(W, H) * .8);
    v.addColorStop(0, 'rgba(0,0,0,.15)'); v.addColorStop(1, 'rgba(0,0,0,.7)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    archPath(x, o, 16);
    x.fillStyle = '#5a2a1a'; x.fill();
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#2a1610'; x.fillRect(0, o.my, W, H - o.my);
    x.fillStyle = 'rgba(255,190,140,.18)'; x.fillRect(0, o.my, W, 2);
    return c;
  }

  const CSS = `
  .w-pizza { container: pizza / size; user-select: none; -webkit-user-select: none; }
  .w-pizza .pz-wrap { height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 8px; }
  .w-pizza svg { width: 1.15em; height: 1.15em; vertical-align: -.2em; }

  /* Bestellzettel */
  .w-pizza .pz-ticket {
    display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 10px; row-gap: 6px; align-items: center;
    padding: 9px 12px 9px 10px; border-radius: 14px;
    background: #fbf6ea; color: #3a2a1c; box-shadow: 0 6px 18px rgba(0,0,0,.35);
    font: 500 .86rem 'Inter', system-ui, sans-serif;
  }
  .w-pizza .pz-ticket.bump { animation: pz-slide .45s ease; }
  @keyframes pz-slide { from { transform: translateY(-12px) rotate(-1.5deg); opacity: 0; } }
  .w-pizza .pz-who {
    width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%;
    font-size: 1.75rem; line-height: 1; background: #f1e4c8;
  }
  .w-pizza .pz-tk-top { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
  .w-pizza .pz-tk-top b { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .w-pizza .pz-tk-top small { color: #8a7560; font-size: .74rem; white-space: nowrap; }
  .w-pizza .pz-cash { margin-left: auto; font-weight: 700; font-variant-numeric: tabular-nums; color: #2f6b3a; white-space: nowrap; }
  .w-pizza .pz-say {
    margin: 1px 0 0; font-family: 'Caveat', cursive; font-weight: 700; font-size: 1.2rem; line-height: 1.05; color: #4a3523;
    height: 2.1em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .w-pizza .pz-chips { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 5px; min-height: 25px; }
  .w-pizza .pz-chip {
    display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
    background: #efe5d2; font-size: .8rem; font-variant-numeric: tabular-nums; transition: background .2s, color .2s;
  }
  .w-pizza .pz-chip.ok { background: #cdeccb; color: #1f5a26; }
  .w-pizza .pz-chip.over { background: #ffe0b8; color: #8a4a00; }
  .w-pizza .pz-chip.no { background: #f6dede; color: #8c2c2c; }
  .w-pizza .pz-chip.no.bad { background: #e2453a; color: #fff; animation: pz-shake .4s; }
  @keyframes pz-shake { 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }

  /* Arbeitsfläche */
  .w-pizza .pz-stage {
    position: relative; min-height: 0; overflow: hidden; border-radius: 18px;
    border: 1px solid var(--line); background: #6d4527; touch-action: none;
  }
  .w-pizza canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }

  /* Bedienung unten */
  .w-pizza .pz-ctrl { min-height: 100px; display: flex; flex-direction: column; justify-content: center; gap: 8px; }
  .w-pizza.pz-idle .pz-ctrl { display: none; }
  .w-pizza .pz-row { display: flex; align-items: center; gap: 10px; }
  .w-pizza .pz-hint { margin: 0; flex: 1; font-size: .9rem; line-height: 1.3; color: var(--muted); }
  .w-pizza .pz-hint b { color: var(--text); font-variant-numeric: tabular-nums; }
  .w-pizza .pz-hint.small { font-size: .78rem; }
  .w-pizza .pz-hint.center { text-align: center; font-size: 1rem; }
  .w-pizza .pz-go, .w-pizza .pz-btn {
    min-height: 44px; padding: 0 18px; border-radius: 999px; border: 0; cursor: pointer; white-space: nowrap;
    font: 600 .95rem 'Inter', system-ui, sans-serif; color: #10121f;
    background: linear-gradient(135deg, var(--aurora1), var(--aurora2) 55%, var(--aurora3));
    box-shadow: 0 6px 22px rgba(120,160,255,.3); transition: transform .12s, opacity .2s;
  }
  .w-pizza .pz-go:active, .w-pizza .pz-btn:active { transform: scale(.96); }
  .w-pizza .pz-go:disabled { opacity: .35; cursor: default; transform: none; }
  .w-pizza .pz-go.hot { background: linear-gradient(135deg, #ffd36b, #ff8a3a 55%, #e8432c); box-shadow: 0 6px 22px rgba(255,120,60,.4); }
  .w-pizza .pz-bins { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 5px; width: 100%; max-width: 480px; margin: 0 auto; }
  .w-pizza .pz-bin {
    height: 46px; padding: 0; border-radius: 12px; border: 1px solid var(--line); cursor: pointer;
    display: grid; place-items: center; font-size: 1.4rem; line-height: 1;
    background: rgba(255,255,255,.08); transition: transform .1s, background .1s;
  }
  .w-pizza .pz-bin:active { transform: scale(.88); background: rgba(255,255,255,.18); }
  .w-pizza .pz-bin svg { width: 1.15em; height: 1.15em; }
  .w-pizza .pz-meter {
    position: relative; height: 22px; border-radius: 999px; overflow: hidden; border: 1px solid rgba(255,255,255,.25);
    background: linear-gradient(90deg, #f4ddb0 0%, #ecc07a 45%, #d28b3a 67%, #8a4f22 86%, #2e1c12 100%);
  }
  .w-pizza .pz-zone {
    position: absolute; top: 0; bottom: 0; left: 58%; width: 18%; border-radius: 6px;
    border: 2px solid rgba(255,255,255,.95); box-shadow: inset 0 0 12px rgba(255,230,140,.8);
  }
  .w-pizza .pz-needle {
    position: absolute; top: 0; bottom: 0; left: 0; width: 4px; margin-left: -2px; border-radius: 2px;
    background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 0 8px rgba(0,0,0,.6);
  }

  /* Einblendungen */
  .w-pizza .pz-overlay {
    position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 10px; padding: 18px; text-align: center;
    background: radial-gradient(80% 70% at 50% 45%, rgba(20,10,4,.5), rgba(10,6,4,.82));
    animation: pz-in .35s ease both;
  }
  .w-pizza .pz-overlay[hidden] { display: none; }
  .w-pizza .pz-overlay.card { justify-content: flex-end; padding: 10px; background: linear-gradient(to bottom, rgba(10,6,4,0) 35%, rgba(10,6,4,.5)); }
  @keyframes pz-in { from { opacity: 0; } }
  .w-pizza .pz-ov-title { margin: 0; font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(1.6rem, 8cqmin, 2.6rem); line-height: 1.1; color: #fff3df; }
  .w-pizza .pz-ov-text { margin: 0; max-width: 25em; font-size: .92rem; line-height: 1.45; color: rgba(255,240,225,.8); }
  .w-pizza .pz-ov-big { margin: 0; font-family: 'Fraunces', serif; font-size: clamp(2.4rem, 14cqmin, 4.2rem); line-height: 1; color: #ffe3b0; text-shadow: 0 0 24px rgba(255,200,110,.45); }
  .w-pizza .pz-ov-big small { display: block; margin-top: 6px; font: 500 .88rem 'Inter', system-ui, sans-serif; color: rgba(255,240,225,.7); text-shadow: none; }
  .w-pizza .pz-ov-rank { margin: 0; max-width: 18em; font-family: 'Caveat', cursive; font-weight: 700; font-size: clamp(1.3rem, 6cqmin, 1.9rem); line-height: 1.15; color: var(--warm); }
  .w-pizza .pz-ov-record { margin: 0; font-size: .86rem; color: var(--aurora1); }
  .w-pizza .pz-ov-done { margin: 2px 0 0; max-width: 22em; font-size: .95rem; line-height: 1.4; color: #fff3df; }

  .w-pizza .pz-card {
    width: min(100%, 400px); display: flex; flex-direction: column; gap: 6px; text-align: left;
    padding: 12px 14px 14px; border-radius: 16px; background: rgba(251,246,234,.97); color: #3a2a1c;
    box-shadow: 0 10px 30px rgba(0,0,0,.45); animation: pz-up .45s cubic-bezier(.2,.9,.3,1.25) both;
  }
  @keyframes pz-up { from { transform: translateY(40px); opacity: 0; } }
  .w-pizza .pz-card-top { display: flex; align-items: center; gap: 10px; }
  .w-pizza .pz-card-name { display: flex; flex-direction: column; min-width: 0; font-size: .92rem; }
  .w-pizza .pz-stars { font-size: 1.15rem; letter-spacing: 1px; color: #f0a91c; line-height: 1.2; }
  .w-pizza .pz-stars i { font-style: normal; color: #ddd0b8; }
  .w-pizza .pz-tipadd { margin-left: auto; font-weight: 700; font-size: 1.05rem; color: #2f6b3a; white-space: nowrap; }
  .w-pizza .pz-react { margin: 0; font-family: 'Caveat', cursive; font-weight: 700; font-size: 1.35rem; line-height: 1.1; color: #4a3523; }
  .w-pizza .pz-detail { margin: 0; font-size: .78rem; color: #8a7560; }
  .w-pizza .pz-card .pz-btn { margin-top: 4px; align-self: stretch; }
  `;

  registerWidget('pizza', {
    css: CSS,
    icon: '🍕',

    build(el, ctx) {
      const cfg = Object.assign({}, ctx.cfg || {});
      const orders = (Array.isArray(cfg.orders) && cfg.orders.length ? cfg.orders : ORDERS).slice(0, 6);
      const ranks = (Array.isArray(cfg.ranks) && cfg.ranks.length ? cfg.ranks : RANKS).slice().sort((a, b) => a[0] - b[0]);
      const st = ctx.state;
      const reduced = !!ctx.reduced;
      const audio = () => { try { return ctx.audio && ctx.audio(); } catch { return null; } };

      el.innerHTML = `
        <div class="pz-wrap">
          <div class="pz-ticket"></div>
          <div class="pz-stage"><canvas></canvas><div class="pz-overlay" hidden></div></div>
          <div class="pz-ctrl"></div>
        </div>`;
      const $ = s => el.querySelector(s);
      const ticket = $('.pz-ticket'), stage = $('.pz-stage'), canvas = $('canvas'), g = canvas.getContext('2d');
      const overlay = $('.pz-overlay'), ctrl = $('.pz-ctrl');

      /* Soße: eigene Leinwand im Pizza-Maßstab (-1 … 1), dazu ein Raster für „wie viel ist bedeckt“ */
      const SC = 512, sauceCv = document.createElement('canvas');
      sauceCv.width = sauceCv.height = SC;
      const sg = sauceCv.getContext('2d');
      const cells = [];
      for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
        const x = (i + .5) / GRID * 2 - 1, y = (j + .5) / GRID * 2 - 1;
        if (Math.hypot(x, y) < SR * .97) cells.push({ x, y, on: false });
      }

      let W = 0, H = 0, dpr = 1, R = 100, table = null, ovenBg = null, OV = null;
      let step = 'intro', oi = 0, total = 0, results = [], lastRes = null;
      let ds = DS[0], tosses = 0, toss = null, painting = null, covered = 0, sauceAny = false;
      let pieces = [], popped = [], noWarned = false;
      let bake = 0, baking = false, outing = false, needle = null;
      let ov = 0, ovTarget = 0, sv = 0, svTarget = 0, svY = 0, svS = 1, cutK = 0;
      let parts = [], steamIn = 0, crackleIn = 0, lastSquish = 0, lastPose = null;
      let raf = 0, last = 0, alive = true;
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); };
      const coverage = () => covered / cells.length;
      const count = k => pieces.filter(p => p.k === k).length;
      const bakeSecs = () => BAKE_SECS[Math.min(oi, BAKE_SECS.length - 1)];

      /* ---- Größe ---- */
      function resize() {
        const r = stage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        R = Math.min(W * .42, H * .4);
        table = paintTable(W, H, dpr);
        ovenBg = paintOven(W, H, dpr);
        OV = ovenGeom(W, H);
        if (svTarget) measureServe();
      }
      const ro = new ResizeObserver(resize);
      ro.observe(stage);
      resize();

      /* ---- Geräusche ---- */
      const noiseCache = new WeakMap();
      function noise(a, { type = 'lowpass', f0 = 2000, f1 = f0, q = 1, dur = .2, vol = .1, attack = .003, at = 0 }) {
        if (!a) return;
        if (!noiseCache.has(a)) {
          const b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
          noiseCache.set(a, b);
        }
        const t = a.currentTime + at, src = a.createBufferSource(), fl = a.createBiquadFilter(), gn = a.createGain();
        src.buffer = noiseCache.get(a); src.loop = true;
        fl.type = type; fl.Q.value = q;
        fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
        gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + attack); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
        src.connect(fl).connect(gn).connect(a.destination);
        src.start(t, Math.random() * .5); src.stop(t + dur + .05);
      }
      function tone(a, { type = 'sine', f0 = 440, f1 = f0, dur = .2, vol = .08, attack = .01, at = 0 }) {
        if (!a) return;
        const t = a.currentTime + at, o = a.createOscillator(), gn = a.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        gn.gain.setValueAtTime(.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + attack); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
        o.connect(gn).connect(a.destination);
        o.start(t); o.stop(t + dur + .05);
      }
      const sndWhoosh = () => noise(audio(), { type: 'bandpass', f0: 350, f1: 1600, q: 1.2, dur: .38, vol: .07, attack: .08 });
      const sndThud = () => { const a = audio(); tone(a, { f0: 140, f1: 55, dur: .16, vol: .16, attack: .004 }); noise(a, { f0: 500, f1: 150, dur: .12, vol: .08 }); };
      const sndSquish = () => noise(audio(), { type: 'bandpass', f0: rand(500, 800), f1: rand(250, 400), q: 3, dur: .1, vol: .035, attack: .02 });
      const sndPlop = () => { const p = rand(.9, 1.15); tone(audio(), { type: 'triangle', f0: 620 * p, f1: 260 * p, dur: .09, vol: .07, attack: .004 }); };
      const sndPop = () => tone(audio(), { type: 'triangle', f0: 300, f1: 900, dur: .08, vol: .06, attack: .004 });
      const sndCrackle = () => noise(audio(), { type: 'highpass', f0: rand(2000, 5000), dur: rand(.015, .04), vol: rand(.015, .045), attack: .001 });
      const sndFire = () => noise(audio(), { f0: 180, f1: 900, dur: 1, vol: .07, attack: .25 });
      const sndDing = () => { const a = audio(); tone(a, { f0: 1568, dur: 1.1, vol: .07, attack: .003 }); tone(a, { f0: 3136, dur: .6, vol: .02, attack: .003 }); };
      const sndBell = () => { const a = audio(); tone(a, { f0: 1319, dur: .5, vol: .05, attack: .003 }); tone(a, { f0: 1047, dur: .7, vol: .05, attack: .003, at: .16 }); };
      const sndCut = () => { const a = audio(); for (let i = 0; i < 4; i++) noise(a, { type: 'bandpass', f0: 3000, f1: 1500, q: 2, dur: .09, vol: .05, attack: .01, at: i * .12 }); };
      const sndCash = () => { const a = audio(); tone(a, { type: 'square', f0: 1319, dur: .07, vol: .03, attack: .002 }); tone(a, { type: 'square', f0: 1760, dur: .35, vol: .03, attack: .002, at: .08 }); noise(a, { type: 'highpass', f0: 5000, dur: .25, vol: .03, at: .08 }); };
      const sndShock = () => { const a = audio(); tone(a, { type: 'sawtooth', f0: 196, f1: 185, dur: .35, vol: .05, attack: .01 }); tone(a, { type: 'sawtooth', f0: 147, f1: 139, dur: .7, vol: .05, attack: .01, at: .38 }); };
      const sndFanfare = big => { const a = audio(); [523, 659, 784, 1047].slice(0, big ? 4 : 3).forEach((f, i) => tone(a, { type: 'triangle', f0: f, dur: .22, vol: .07, at: i * .12 })); };

      /* ---- Bestellzettel ---- */
      function chipsHtml() {
        const o = orders[oi] || {};
        let s = '';
        if (o.free) {
          const n = pieces.length;
          s += `<span class="pz-chip${n >= 6 ? ' ok' : ''}">Belag nach Wahl: <b>${n}</b></span>`;
        } else {
          for (const [k, n] of Object.entries(o.want || {})) {
            if (!ING[k]) continue;
            const m = count(k);
            s += `<span class="pz-chip${m === n ? ' ok' : m > n ? ' over' : ''}" title="${ING[k].label}">${ING[k].icon}<b>${m}/${n}</b></span>`;
          }
        }
        for (const k of o.no || []) {
          if (!ING[k]) continue;
          const m = count(k);
          s += `<span class="pz-chip no${m ? ' bad' : ''}" title="keine ${ING[k].label}">${ING[k].icon}<b>${m ? m + ' 😱' : 'nein!'}</b></span>`;
        }
        return s;
      }
      function renderTicket(bump) {
        if (step === 'intro') {
          ticket.innerHTML = `
            <span class="pz-who">🍕</span>
            <div class="pz-tk-main">
              <div class="pz-tk-top"><b>Pizzeria Tobsimaus</b><small>heute geöffnet</small></div>
              <p class="pz-say">Die Gäste warten schon …</p>
            </div>
            <div class="pz-chips"><span class="pz-chip">🧾 <b>${orders.length} Bestellungen</b></span>${st.best ? `<span class="pz-chip">🏆 Rekord <b>${euro(st.best)}</b></span>` : ''}</div>`;
        } else {
          const o = orders[oi] || {};
          ticket.innerHTML = `
            <span class="pz-who">${esc(o.who || '🙂')}</span>
            <div class="pz-tk-main">
              <div class="pz-tk-top"><b>${esc(o.name || 'Gast')}</b><small>${oi + 1}/${orders.length}</small><span class="pz-cash">💶 ${euro(total)}</span></div>
              <p class="pz-say">„${esc(o.say || '')}“</p>
            </div>
            <div class="pz-chips">${chipsHtml()}</div>`;
        }
        if (bump) { ticket.classList.remove('bump'); void ticket.offsetWidth; ticket.classList.add('bump'); }
      }
      function renderChips() { const c = ticket.querySelector('.pz-chips'); if (c) c.innerHTML = chipsHtml(); }

      /* ---- Bedienung unten, je nach Schritt ---- */
      function renderCtrl() {
        needle = null;
        el.classList.toggle('pz-idle', step === 'intro' || step === 'end');
        if (step === 'toss') {
          ctrl.innerHTML = `<p class="pz-hint center">Tipp auf den Teig und wirf ihn hoch 🤌 <b class="pz-n">${tosses}/3</b></p>`;
        } else if (step === 'sauce') {
          ctrl.innerHTML = `
            <div class="pz-row">
              <p class="pz-hint">Verstreich die Tomatensoße mit dem Finger 🍅 <b class="pz-n">0 %</b></p>
              <button class="pz-go" type="button" disabled>Weiter →</button>
            </div>`;
          ctrl.querySelector('.pz-go').addEventListener('click', finishSauce);
          sauceHint();
        } else if (step === 'top') {
          ctrl.innerHTML = `
            <div class="pz-bins">${KINDS.map(k => `<button class="pz-bin" type="button" data-k="${k}" aria-label="${ING[k].label}" title="${ING[k].label}">${ING[k].icon}</button>`).join('')}</div>
            <div class="pz-row">
              <p class="pz-hint small">Antippen = drauf<br>Auf der Pizza = runter</p>
              <button class="pz-go hot" type="button">Ab in den Ofen 🔥</button>
            </div>`;
          ctrl.querySelectorAll('.pz-bin').forEach(b => b.addEventListener('click', () => addTopping(b.dataset.k)));
          ctrl.querySelector('.pz-go').addEventListener('click', toOven);
        } else if (step === 'oven') {
          ctrl.innerHTML = `
            <div class="pz-meter"><span class="pz-zone"></span><span class="pz-needle"></span></div>
            <div class="pz-row">
              <p class="pz-hint">Hol sie raus, wenn sie goldbraun ist!</p>
              <button class="pz-go hot" type="button">Raus damit! 🍕</button>
            </div>`;
          needle = ctrl.querySelector('.pz-needle');
          ctrl.querySelector('.pz-go').addEventListener('click', () => takeOut(false));
        } else {
          ctrl.innerHTML = '';
        }
      }
      function sauceHint() {
        const pct = Math.round(coverage() * 100);
        const n = ctrl.querySelector('.pz-n'), b = ctrl.querySelector('.pz-go');
        if (n) n.textContent = `${pct} %`;
        if (b) b.disabled = pct < 60;
        const h = ctrl.querySelector('.pz-hint');
        if (h && pct >= 85 && !h.dataset.done) { h.dataset.done = 1; h.firstChild.textContent = 'Perfekt verteilt 👌 '; }
      }

      /* ---- Ablauf ---- */
      function newPizza() {
        ds = DS[0]; tosses = 0; toss = null; painting = null;
        sg.clearRect(0, 0, SC, SC);
        cells.forEach(c => { c.on = false; });
        covered = 0; sauceAny = false;
        pieces = []; popped = []; noWarned = false;
        bake = 0; baking = false; outing = false;
        ov = ovTarget = 0; sv = svTarget = 0; cutK = 0; parts = []; lastRes = null;
      }
      function intro() {
        step = 'intro';
        renderTicket(); renderCtrl();
        overlay.className = 'pz-overlay';
        overlay.innerHTML = `
          <p class="pz-ov-title">Pizzeria Tobsimaus</p>
          <p class="pz-ov-text">Heute stehst du am Ofen! ${orders.length} Gäste mit sehr speziellen Wünschen: Teig werfen, Soße verstreichen, belegen – und im richtigen Moment raus aus dem Ofen. Das Trinkgeld gehört dir 💶</p>
          <button class="pz-btn" type="button">Schürze an! 👩‍🍳</button>`;
        overlay.hidden = false;
        overlay.querySelector('.pz-btn').addEventListener('click', startGame);
      }
      function startGame() {
        audio();
        oi = 0; total = 0; results = [];
        startOrder();
      }
      function startOrder() {
        newPizza();
        step = 'toss';
        overlay.hidden = true;
        renderTicket(true); renderCtrl();
        sndBell();
      }

      /* 1. Teig werfen */
      function startToss() {
        if (toss || tosses >= 3) return;
        toss = { t0: performance.now(), from: ds, to: DS[tosses + 1] };
        sndWhoosh();
      }
      function land() {
        ds = toss.to; toss = null; tosses++;
        sndThud();
        if (!reduced) for (let i = 0; i < 18; i++) {
          const a = rand(0, TAU), rr = R * ds, v = rand(30, 90);
          parts.push({ kind: 'flour', x: W / 2 + Math.cos(a) * rr * .95, y: H / 2 + Math.sin(a) * rr * .95, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, r: rand(1.5, 3.5), life: 0, max: rand(.4, .8) });
        }
        const n = ctrl.querySelector('.pz-n');
        if (n) n.textContent = `${tosses}/3`;
        if (tosses >= 3) later(() => { if (step === 'toss') { step = 'sauce'; renderCtrl(); } }, 380);
      }

      /* 2. Soße */
      function paint(a, b) {
        const px = v => (v + 1) * SC / 2;
        sg.save();
        sg.beginPath(); sg.arc(SC / 2, SC / 2, SR * SC / 2, 0, TAU); sg.clip();
        sg.lineCap = sg.lineJoin = 'round';
        sg.strokeStyle = '#c0321d'; sg.lineWidth = BR * SC;
        sg.shadowColor = 'rgba(150,25,10,.9)'; sg.shadowBlur = 10;
        sg.beginPath(); sg.moveTo(px(a.x), px(a.y)); sg.lineTo(px(b.x) + .01, px(b.y)); sg.stroke();
        sg.shadowBlur = 0;
        sg.strokeStyle = 'rgba(225,80,50,.35)'; sg.lineWidth = BR * SC * .45;
        sg.beginPath(); sg.moveTo(px(a.x) + 6, px(a.y) - 5); sg.lineTo(px(b.x) + 6.01, px(b.y) - 5); sg.stroke();
        sg.restore();
        sauceAny = true;
        for (const c of cells) if (!c.on && segDist(c, a, b) < BR * .92) { c.on = true; covered++; }
        sauceHint();
        const t = performance.now();
        if (t - lastSquish > 110) { lastSquish = t; sndSquish(); }
      }
      function finishSauce() {
        if (step !== 'sauce') return;
        const rnd = prng(oi * 97 + 5);
        sg.save();
        sg.globalCompositeOperation = 'source-atop';   // Oregano nur auf die Soße
        for (let i = 0; i < 70; i++) {
          const a = rnd() * TAU, r = Math.sqrt(rnd()) * SR * SC / 2;
          sg.fillStyle = rnd() < .55 ? 'rgba(52,70,26,.8)' : 'rgba(90,40,20,.45)';
          sg.beginPath(); sg.ellipse(SC / 2 + Math.cos(a) * r, SC / 2 + Math.sin(a) * r, 1.6 + rnd() * 2, 1 + rnd(), rnd() * TAU, 0, TAU); sg.fill();
        }
        sg.restore();
        painting = null;
        step = 'top';
        renderCtrl();
      }

      /* 3. Belag */
      function addTopping(k) {
        if (step !== 'top' || !ING[k] || pieces.length >= 70) return;
        audio();
        const cheese = k === 'kaese', maxR = cheese ? .48 : .66;
        let best = null, bd = -1;
        for (let i = 0; i < 16; i++) {   // freien Platz suchen
          const a = rand(0, TAU), r = Math.sqrt(Math.random()) * maxR, x = Math.cos(a) * r, y = Math.sin(a) * r;
          let md = 9;
          for (const p of pieces) if ((p.k === 'kaese') === cheese) md = Math.min(md, Math.hypot(p.x - x, p.y - y));
          if (md > bd) { bd = md; best = { x, y }; }
        }
        pieces.push({ k, x: best.x, y: best.y, rot: ING[k].emoji ? rand(-.5, .5) : rand(0, TAU), seed: (Math.random() * 1e9) | 0, t: performance.now() });
        sndPlop();
        renderChips();
        const o = orders[oi] || {};
        if ((o.no || []).includes(k) && !noWarned) {
          noWarned = true;
          ctx.toast(k === 'ananas' ? 'Ernsthaft? 🍍🤨' : `${ING[k].label}? Bist du sicher? 🤨`);
        }
      }
      function pieceAt(l) {
        for (let i = pieces.length - 1; i >= 0; i--) {
          const p = pieces[i], r = p.k === 'kaese' ? .26 : .12;
          if (Math.hypot(p.x - l.x, p.y - l.y) < r) return i;
        }
        return -1;
      }
      function removePiece(i) {
        const [p] = pieces.splice(i, 1);
        p.gone = performance.now();
        popped.push(p);
        sndPop();
        renderChips();
      }

      /* 4. Ofen */
      function toOven() {
        if (step !== 'top') return;
        step = 'oven'; ovTarget = 1;
        renderCtrl();
        sndWhoosh();
        later(() => { if (step === 'oven' && !outing) { baking = true; sndFire(); } }, 750);
      }
      function takeOut(auto) {
        if (step !== 'oven' || outing) return;
        outing = true; baking = false; ovTarget = 0;
        const b = ctrl.querySelector('.pz-go');
        if (b) b.disabled = true;
        sndDing();
        if (auto) ctx.toast('Zu spät … 🔥🧯');
        later(serve, 750);
      }

      /* 5. Servieren */
      function judge(o) {
        const no = (o.no || []).filter(k => ING[k]);
        const bad = no.filter(k => count(k) > 0);
        const sauce = clamp(coverage() / .85, 0, 1);
        let top, detail;
        if (o.free) {
          const n = pieces.length;
          top = clamp(n / 6, 0, 1);
          detail = n ? `${n} ${n === 1 ? 'Belag' : 'Beläge'}` : 'ganz ohne Belag 🤨';
        } else {
          const want = Object.entries(o.want || {}).filter(([k]) => ING[k]);
          let acc = 0, exact = 0;
          for (const [k, n] of want) {
            const m = count(k);
            acc += Math.max(0, 1 - Math.abs(m - n) / Math.max(1, n));
            if (m === n) exact++;
          }
          acc = want.length ? acc / want.length : 1;
          const extra = pieces.filter(p => !(o.want && p.k in o.want) && !no.includes(p.k)).length;
          top = Math.max(0, acc - Math.min(.4, extra * .08));
          detail = `${exact}/${want.length} Zutaten genau${extra ? ` · ${extra} extra` : ''}`;
        }
        const b = bakeQuality(bake);
        let stars = clamp(Math.round(5 * (.15 * sauce + .5 * top + .35 * b.q)), 1, 5);
        if (b.q <= .15) stars = Math.min(stars, 2);   // verkohlt oder roh: da hilft auch der beste Belag nix
        if (bad.length) { stars = 1; detail = `${bad.map(k => ING[k].label).join(' & ')} drauf 😱`; }
        const say = bad.length ? (o.nope || 'Das hab ich nicht bestellt! 😱')
          : stars >= 5 ? (o.yay || 'Perfetto! 😍')
          : stars >= 3 ? (o.ok || 'Passt! 👍')
          : (o.meh || 'Naja … 😕');
        return { stars, tip: TIPS[stars], bake: b, sauce: coverage(), detail, say, forbidden: !!bad.length, burnt: bake > .92 };
      }
      function serve() {
        step = 'serve';
        renderCtrl();
        lastRes = judge(orders[oi] || {});
        total += lastRes.tip;
        results.push(lastRes);
        cutK = .001;
        sndCut();
        renderTicket();
        later(showResult, 650);
      }
      function measureServe() {
        const card = overlay.querySelector('.pz-card');
        const free = Math.max(H * .35, H - (card ? card.offsetHeight + 20 : 0));
        svS = clamp((free - 16) / (2 * R), .35, 1);
        svY = free / 2;
      }
      function showResult() {
        const o = orders[oi] || {}, r = lastRes, lastOne = oi >= orders.length - 1;
        overlay.className = 'pz-overlay card';
        overlay.innerHTML = `
          <div class="pz-card">
            <div class="pz-card-top">
              <span class="pz-who">${esc(o.who || '🙂')}</span>
              <div class="pz-card-name"><b>${esc(o.name || 'Gast')}</b><span class="pz-stars" aria-label="${r.stars} von 5 Sternen">${'★'.repeat(r.stars)}<i>${'★'.repeat(5 - r.stars)}</i></span></div>
              <span class="pz-tipadd">+${euro(r.tip)}</span>
            </div>
            <p class="pz-react">„${esc(r.say)}“</p>
            <p class="pz-detail">${esc(r.bake.txt)} · Soße ${Math.round(r.sauce * 100)} % · ${esc(r.detail)}</p>
            <button class="pz-btn" type="button">${lastOne ? 'Feierabend 🍕' : 'Nächster Gast →'}</button>
          </div>`;
        overlay.hidden = false;
        overlay.querySelector('.pz-btn').addEventListener('click', () => {
          audio();
          if (lastOne) finish(); else { oi++; startOrder(); }
        });
        measureServe();
        svTarget = 1;
        sndCash();
        if (r.forbidden) later(sndShock, 250);
        if (r.stars === 5) later(() => ctx.confetti(overlay.querySelector('.pz-stars')), 200);
      }
      function rankFor(n) { let t = ranks[0][1]; for (const [min, txt] of ranks) if (n >= min) t = txt; return t; }
      function finish() {
        step = 'end';
        const record = total > (st.best || 0);
        st.best = Math.max(st.best || 0, total);
        st.plays = (st.plays || 0) + 1;
        ctx.save();
        const stars = results.reduce((s, r) => s + r.stars, 0);
        svTarget = 0;
        renderCtrl();
        overlay.className = 'pz-overlay';
        overlay.innerHTML = `
          <p class="pz-ov-title">Feierabend! 🍕</p>
          <p class="pz-ov-big">${euro(total)}<small>Trinkgeld von ${results.length} Gästen · ${stars} ★</small></p>
          <p class="pz-ov-rank">${esc(rankFor(total))}</p>
          <p class="pz-ov-record">${record ? '🏆 Neuer Rekord!' : `Rekord: ${euro(st.best)}`}</p>
          ${cfg.done ? `<p class="pz-ov-done">${esc(cfg.done)}</p>` : ''}
          <button class="pz-btn" type="button">Nochmal backen 🍕</button>`;
        overlay.hidden = false;
        overlay.querySelector('.pz-btn').addEventListener('click', startGame);
        sndFanfare(record);
        if (record && total > 0) later(() => ctx.confetti(overlay.querySelector('.pz-ov-big')), 150);
      }

      /* ---- Finger auf der Arbeitsfläche ---- */
      const ptOf = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const toLocal = p => ({ x: (p.x - W / 2) / (R * ds), y: (p.y - H / 2) / (R * ds) });
      canvas.addEventListener('pointerdown', e => {
        if (!overlay.hidden) return;
        e.preventDefault();
        const l = toLocal(ptOf(e));
        if (step === 'toss') { audio(); startToss(); return; }
        if (step === 'sauce') {
          if (Math.hypot(l.x, l.y) > 1.1) return;
          audio();
          try { canvas.setPointerCapture(e.pointerId); } catch {}
          painting = { id: e.pointerId, last: l };
          paint(l, l);
          return;
        }
        if (step === 'top') { const i = pieceAt(l); if (i >= 0) removePiece(i); }
      });
      canvas.addEventListener('pointermove', e => {
        if (!painting || e.pointerId !== painting.id || step !== 'sauce') return;
        const l = toLocal(ptOf(e));
        paint(painting.last, l);
        painting.last = l;
      });
      const endPaint = e => { if (painting && e.pointerId === painting.id) painting = null; };
      canvas.addEventListener('pointerup', endPaint);
      canvas.addEventListener('pointercancel', endPaint);

      /* ---- Zeichnen ---- */
      function pose(now) {
        const e = ease(ov), s = ease(sv);
        const sxO = OV.mw * .36 / R;
        let cx = lerp(W / 2, OV.mx, e), cy = lerp(H / 2, OV.my - OV.mh * .16, e);
        let sx = lerp(1, sxO, e), sy = lerp(1, sxO * .42, e);
        cy = lerp(cy, svY, s); sx = lerp(sx, svS, s); sy = lerp(sy, svS, s);
        let lift = 0, rot = 0, d = ds;
        if (toss) {
          const k = clamp((now - toss.t0) / TOSS_MS, 0, 1);
          lift = Math.sin(Math.PI * k) * H * (reduced ? .04 : .3);
          rot = reduced ? 0 : ease(k) * TAU * 1.25;
          d = lerp(toss.from, toss.to, ease(k));
        }
        return { cx, cy, sx, sy, lift, rot, d };
      }
      function drawOven(now, e) {
        const o = OV, t = now / 1000;
        g.save();
        g.globalAlpha = e;
        g.drawImage(ovenBg, 0, 0, W, H);
        archPath(g, o);
        g.save();
        g.clip();
        const inner = g.createRadialGradient(o.mx, o.my, 4, o.mx, o.my - o.mh * .4, o.mw * .7);
        inner.addColorStop(0, '#5a210c'); inner.addColorStop(.5, '#22100a'); inner.addColorStop(1, '#0c0605');
        g.fillStyle = inner;
        g.fillRect(o.mx - o.mw / 2, o.my - o.mh, o.mw, o.mh);
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 7; i++) {   // Flammen an der Rückwand
          const fx = o.mx + (i - 3) * o.mw * .1, base = o.my - o.mh * .26, w = o.mw * .07;
          const h = o.mh * (.32 + .12 * Math.sin(t * (5 + i) + i * 1.7) + .05 * Math.sin(t * 13 + i));
          const gr = g.createLinearGradient(0, base, 0, base - h);
          gr.addColorStop(0, 'rgba(255,220,120,.9)'); gr.addColorStop(.4, 'rgba(255,130,40,.6)'); gr.addColorStop(1, 'rgba(200,40,10,0)');
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(fx - w, base);
          g.quadraticCurveTo(fx - w * .8, base - h * .55, fx + Math.sin(t * 4 + i) * w * .4, base - h);
          g.quadraticCurveTo(fx + w * .8, base - h * .55, fx + w, base);
          g.closePath(); g.fill();
        }
        const glow = g.createRadialGradient(o.mx, o.my - o.mh * .25, 0, o.mx, o.my - o.mh * .25, o.mw * .55);
        glow.addColorStop(0, `rgba(255,140,50,${(.35 + .08 * Math.sin(t * 7)).toFixed(3)})`); glow.addColorStop(1, 'rgba(255,80,20,0)');
        g.fillStyle = glow;
        g.fillRect(o.mx - o.mw / 2, o.my - o.mh, o.mw, o.mh);
        g.restore();
        g.restore();
      }
      function drawPieceAnim(p, rr, melt, now) {
        const k = clamp((now - p.t) / 230, 0, 1);
        if (k >= 1) { drawPiece(g, p, rr, melt); return; }
        const s = lerp(1.8, 1, ease(k));
        g.save();
        g.globalAlpha = k;
        g.translate(p.x * rr, p.y * rr); g.scale(s, s); g.translate(-p.x * rr, -p.y * rr);
        drawPiece(g, p, rr, melt);
        g.restore();
      }
      function drawPizza(P, now) {
        const rr = R * P.d;
        if (P.sy > .6) {   // Schatten auf dem Tisch
          const up = clamp(P.lift / (H * .3), 0, 1);
          g.fillStyle = `rgba(20,8,0,${(.38 * (1 - up * .6)).toFixed(3)})`;
          g.beginPath();
          g.ellipse(P.cx + rr * .05 * P.sx, P.cy + rr * .09 * P.sy, rr * P.sx * (1 - up * .3), rr * P.sy * .96 * (1 - up * .3), 0, 0, TAU);
          g.fill();
        }
        g.save();
        g.translate(P.cx, P.cy - P.lift);
        g.scale(P.sx, P.sy);
        g.rotate(P.rot);
        const ball = clamp((DS[2] - P.d) / (DS[2] - DS[0]), 0, 1);   // 1 = Teigkugel, 0 = flach
        const base = ramp(CRUST, bake), light = ramp(CRUST, bake * .55), dark = ramp(CRUST, Math.min(1, bake + .2));
        let gr;
        if (ball > .02) {
          gr = g.createRadialGradient(-rr * .3 * ball, -rr * .35 * ball, rr * .05, 0, 0, rr);
          gr.addColorStop(0, '#fff7e6'); gr.addColorStop(.5, light); gr.addColorStop(1, dark);
        } else {
          gr = g.createRadialGradient(0, 0, 0, 0, 0, rr);
          gr.addColorStop(0, light); gr.addColorStop(.8, light); gr.addColorStop(.88, base); gr.addColorStop(.95, base); gr.addColorStop(1, dark);
        }
        g.fillStyle = gr;
        g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.fill();
        if (ball <= .02 && bake > .45) {   // Blasen im Rand
          const rnd = prng(oi + 3);
          g.fillStyle = `rgba(70,35,10,${((bake - .45) * .8).toFixed(3)})`;
          for (let i = 0; i < 16; i++) {
            const a = i / 16 * TAU + rnd() * .3;
            g.beginPath(); g.arc(Math.cos(a) * rr * .93, Math.sin(a) * rr * .93, rr * (.018 + rnd() * .014), 0, TAU); g.fill();
          }
        }
        if (sauceAny) g.drawImage(sauceCv, -rr, -rr, rr * 2, rr * 2);
        const melt = clamp((bake - .25) / .35, 0, 1);
        for (const p of pieces) if (p.k === 'kaese') drawPieceAnim(p, rr, melt, now);
        for (const p of pieces) if (p.k !== 'kaese') drawPieceAnim(p, rr, melt, now);
        for (const p of popped) {
          const k = clamp((now - p.gone) / 200, 0, 1), s = 1 + k * .5;
          g.save();
          g.globalAlpha = 1 - k;
          g.translate(p.x * rr, p.y * rr); g.scale(s, s); g.translate(-p.x * rr, -p.y * rr);
          drawPiece(g, p, rr, melt);
          g.restore();
        }
        if (bake > .02) {   // Backfarbe über alles
          g.save();
          g.globalCompositeOperation = 'multiply';
          g.fillStyle = ramp(TINT, bake);
          g.beginPath(); g.arc(0, 0, rr * .9, 0, TAU); g.fill();
          g.restore();
        }
        if (cutK > 0) {   // in Stücke schneiden
          g.strokeStyle = 'rgba(70,35,12,.45)'; g.lineWidth = rr * .014; g.lineCap = 'round';
          for (let i = 0; i < 4; i++) {
            const a = i * Math.PI / 4 + .2, L = rr * .97 * clamp(cutK * 4 - i, 0, 1);
            if (L <= 0) continue;
            g.beginPath(); g.moveTo(-Math.cos(a) * L, -Math.sin(a) * L); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke();
          }
        }
        g.restore();
      }
      function drawParts() {
        for (const p of parts) {
          const k = p.life / p.max;
          if (p.kind === 'flour') {
            g.fillStyle = `rgba(255,250,240,${((1 - k) * .8).toFixed(3)})`;
            g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
            continue;
          }
          // Dampf und Rauch: weiche Wölkchen, die beim Aufsteigen größer werden
          const r = p.r * (1 + k * 1.8), a = Math.sin(Math.PI * k) * (p.kind === 'steam' ? .3 : .55);
          const rgb = p.kind === 'steam' ? '255,255,255' : '55,50,50';
          const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          gr.addColorStop(0, `rgba(${rgb},${a.toFixed(3)})`); gr.addColorStop(1, `rgba(${rgb},0)`);
          g.fillStyle = gr;
          g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill();
        }
      }

      function update(now, dt) {
        if (toss && now - toss.t0 >= TOSS_MS) land();
        ov = approach(ov, ovTarget, dt * 1.9);
        sv = approach(sv, svTarget, dt * 2.4);
        const P = lastPose;
        if (baking) {
          bake = Math.min(1, bake + dt / bakeSecs());
          if (needle) needle.style.left = (bake * 100).toFixed(1) + '%';
          crackleIn -= dt;
          if (crackleIn <= 0) { crackleIn = rand(.07, .3); sndCrackle(); }
          if (P && bake > .86 && !reduced && Math.random() < dt * 14) {
            parts.push({ kind: 'smoke', x: P.cx + rand(-1, 1) * R * P.sx * .5, y: P.cy - R * P.sy * .2, vx: rand(-6, 6), vy: rand(-55, -35), r: rand(5, 9), life: 0, max: rand(1, 1.6) });
          }
          if (bake >= 1) takeOut(true);
        }
        if (cutK > 0 && cutK < 1) cutK = Math.min(1, cutK + dt * 2.2);
        if (P && (step === 'serve' || step === 'end') && lastRes && !lastRes.burnt && !reduced) {
          steamIn -= dt;
          if (steamIn <= 0) {
            steamIn = .1;
            parts.push({ kind: 'steam', x: P.cx + rand(-1, 1) * R * P.sx * .55, y: P.cy - rand(0, R * P.sy * .35), vx: rand(-8, 8), vy: rand(-40, -25), r: rand(6, 12), life: 0, max: rand(1.2, 2) });
          }
        }
        if (popped.length) popped = popped.filter(p => now - p.gone < 200);
        for (const p of parts) {
          p.life += dt;
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.kind === 'flour') { p.vy += 120 * dt; p.vx *= .96; }
        }
        if (parts.length) parts = parts.filter(p => p.life < p.max);
      }
      function draw(now) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        g.drawImage(table, 0, 0, W, H);
        if (ov > 0) drawOven(now, ease(ov));
        lastPose = pose(now);
        drawPizza(lastPose, now);
        drawParts();
      }
      function frame(now) {
        if (!alive) return;
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
        last = now;
        if (W && H) { update(now, dt); draw(now); }
        raf = requestAnimationFrame(frame);
      }

      intro();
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
