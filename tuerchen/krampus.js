/* =====================================================================
   Türchen 5 – Krampustag: „Das Sündenregister vom Krampus“
   Im Dunkeln mit der Taschenlampe den Krampus suchen → sein Sündenregister
   → Einspruch einlegen (alles abgelehnt … bis auf den letzten) → Freispruch
   → Gutschein + Erinnerung an den Nikolausstiefel.
   Einstellungen in index.html bei DAYS[5].widget:
     sins: [ "…", … ], verdict: "…", voucher: { title, text }, reminder: "…"
   ===================================================================== */
(() => {
  const TAU = Math.PI * 2;
  const FIND_MS = 650;              // so lange muss das Licht auf dem Krampus bleiben
  const SAYINGS = ['Abgelehnt!', 'Keine Chance!', 'Hab ich genau gesehen!', 'Ts ts ts …', 'Netter Versuch 😏', 'Nix da!', 'Das bleibt drin!'];
  const DEFAULT_SINS = [
    'Hat mindestens 4× den Wecker weggedrückt ⏰',
    'Hat die letzten Pommes weggegessen 🍟',
    'Hat »nur noch eine Folge« gesagt. Fünfmal. 📺'
  ];
  const T = {
    dark: 'Beweg die Taschenlampe 🔦',
    eyes: 'Da leuchten doch zwei Augen … 👀',
    found: 'Hehe, gefunden! Schau mal, was ich alles aufgeschrieben hab 😈',
    back: 'Na, noch ein Einspruch? 😏',
    appeal: 'Leg Einspruch ein – vielleicht hast du Glück 😇',
    giveUp: 'Grrr … na gut.'
  };

  /* ---------- kleine Helfer ---------- */
  function rng(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const f1 = n => n.toFixed(1);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* zottelige Fell-Form um eine Ellipse */
  function fur(cx, cy, rx, ry, n, tuft, R, rot = 0) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (a, k) => {
      const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
      return `${f1(cx + x * c - y * s)} ${f1(cy + x * s + y * c)}`;
    };
    let d = '';
    for (let i = 0; i < n; i++) {
      const a0 = i / n * TAU, a1 = (i + 1) / n * TAU;
      const am = (a0 + a1) / 2 + (R() - .5) * .4 / n * TAU;
      const tip = 1 + tuft * (.45 + R() * .8);
      if (!i) d += `M${P(a0, 1 - tuft * .2)}`;
      d += ` Q${P(a0 + (am - a0) * .45, 1 + tuft * .25)} ${P(am, tip)} Q${P(am + (a1 - am) * .55, 1 + tuft * .1)} ${P(a1, 1 - tuft * .2)}`;
    }
    return d + 'Z';
  }
  /* kurze Fellsträhnen als Textur */
  function strands(cx, cy, rx, ry, n, R, color, rot = 0) {
    const c = Math.cos(rot), s = Math.sin(rot);
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, k = Math.sqrt(R()) * .85;
      const x0 = Math.cos(a) * rx * k, y0 = Math.sin(a) * ry * k;
      const len = 4 + R() * 6, ang = Math.PI / 2 + (R() - .5) * 1.2 + x0 / rx * .6;
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      const qx = (x0 + x1) / 2 + (R() - .5) * 4, qy = (y0 + y1) / 2;
      const T = (x, y) => `${f1(cx + x * c - y * s)} ${f1(cy + x * s + y * c)}`;
      d += `M${T(x0, y0)} Q${T(qx, qy)} ${T(x1, y1)}`;
    }
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width=".9" stroke-linecap="round" opacity=".55"/>`;
  }
  function bez(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return [0, 1].map(k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
  }
  function horn(mirror) {
    const X = x => mirror ? 220 - x : x;
    const o = [[78, 62], [58, 48], [44, 30], [40, 6]];          // Außenkante
    const i = [[40, 6], [54, 27], [72, 41], [97, 50]];          // Innenkante (zurück)
    const p = a => a.map(([x, y]) => [X(x), y]);
    const O = p(o), I = p(i);
    let ridges = '';
    for (const t of [.18, .32, .46, .6, .73]) {
      const a = bez(...O, t), b = bez(...I, 1 - t);
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + 2.2;
      ridges += `M${f1(a[0])} ${f1(a[1])} Q${f1(mx)} ${f1(my)} ${f1(b[0])} ${f1(b[1])}`;
    }
    const pt = q => `${q[0]} ${q[1]}`;
    return `<path d="M${pt(O[0])} C${pt(O[1])} ${pt(O[2])} ${pt(O[3])} C${pt(I[1])} ${pt(I[2])} ${pt(I[3])} Z" fill="url(#kr-horn)" stroke="#3b2414" stroke-width="1.2" stroke-linejoin="round"/>
            <path d="${ridges}" fill="none" stroke="#6b4a2e" stroke-width="1" stroke-linecap="round" opacity=".75"/>`;
  }
  function chain(p0, p1, p2, n, cls = '') {
    let s = '';
    for (let k = 0; k <= n; k++) {
      const t = k / n, u = 1 - t;
      const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
      const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
      const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
      const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
      const a = Math.atan2(dy, dx) * 180 / Math.PI;
      s += k % 2
        ? `<rect x="-5.6" y="-1.3" width="11.2" height="2.6" rx="1.3" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})" fill="url(#kr-steel)"/>`
        : `<ellipse rx="5.6" ry="3.4" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})" fill="none" stroke="url(#kr-steel)" stroke-width="1.7"/>`;
    }
    return `<g class="${cls}">${s}</g>`;
  }
  function bell(x, y, sc) {
    return `<g transform="translate(${x} ${y}) scale(${sc})">
      <path d="M0 -18 v-3" stroke="#5a3c12" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-11 2 C-11 -11 -7 -17 0 -17 C7 -17 11 -11 11 2 L14 6 L-14 6 Z" fill="url(#kr-gold)" stroke="#6a4810" stroke-width="1"/>
      <path d="M-6 -10 C-5 -13 -3 -14 -1 -14" stroke="#fff6cf" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>
      <circle cy="8.5" r="3" fill="#7a5414"/>
    </g>`;
  }
  function rute(x0, y0, x1, y1, n, R, spread) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const k = (i / (n - 1) - .5);
      const tx = x0 + k * spread + (R() - .5) * 3, ty = y0 + Math.abs(k) * spread * .5 + R() * 4;
      const bx = x1 + k * 3, by = y1 + R() * 3;
      const mx = (tx + bx) / 2 + (R() - .5) * 5, my = (ty + by) / 2;
      const col = R() < .5 ? '#6e4c2c' : '#8c6a42';
      s += `<path d="M${f1(tx)} ${f1(ty)} Q${f1(mx)} ${f1(my)} ${f1(bx)} ${f1(by)}" stroke="${col}" stroke-width="${f1(1.1 + R() * 1.1)}" fill="none" stroke-linecap="round"/>`;
      if (R() < .6) {   // kleine Zweiglein
        const t = .2 + R() * .3, px = tx + (bx - tx) * t, py = ty + (by - ty) * t, side = R() < .5 ? -1 : 1;
        s += `<path d="M${f1(px)} ${f1(py)} l${f1(side * (4 + R() * 4))} ${f1(-4 - R() * 5)}" stroke="${col}" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
      }
    }
    return s;
  }
  function eyes(cls, glow) {
    const one = x => `<g class="kr-eye" filter="url(#${glow})">
        <ellipse cx="${x}" cy="86" rx="6.6" ry="5.6" fill="#ffcf47"/>
        <ellipse cx="${x + .8}" cy="86.6" rx="2.1" ry="4.3" fill="#a10d18"/>
        <circle cx="${x - 2}" cy="84.4" r="1.3" fill="#fff"/>
      </g>`;
    return `<g class="${cls}">${one(97)}${one(123)}</g>`;
  }

  function krampusSVG() {
    const R = rng(55);
    return `<svg class="kr-body" viewBox="0 0 220 280" aria-hidden="true">
      <defs>
        <radialGradient id="kr-fur" cx="42%" cy="32%" r="78%"><stop offset="0" stop-color="#53362a"/><stop offset=".5" stop-color="#2e1d15"/><stop offset="1" stop-color="#140b07"/></radialGradient>
        <radialGradient id="kr-fur2" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#47301f"/><stop offset="1" stop-color="#170d08"/></radialGradient>
        <linearGradient id="kr-horn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5e4128"/><stop offset=".45" stop-color="#bfa27a"/><stop offset="1" stop-color="#f3e7cb"/></linearGradient>
        <radialGradient id="kr-face" cx="50%" cy="36%" r="72%"><stop offset="0" stop-color="#b14e31"/><stop offset=".6" stop-color="#76301f"/><stop offset="1" stop-color="#42170f"/></radialGradient>
        <linearGradient id="kr-tng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9e1a33"/><stop offset=".35" stop-color="#ff5d74"/><stop offset="1" stop-color="#d22b4a"/></linearGradient>
        <radialGradient id="kr-gold" cx="35%" cy="30%" r="85%"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#deb040"/><stop offset="1" stop-color="#7a5414"/></radialGradient>
        <linearGradient id="kr-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6ebf0"/><stop offset=".5" stop-color="#8b949e"/><stop offset="1" stop-color="#4a5058"/></linearGradient>
        <filter id="kr-eglow" x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <ellipse cx="112" cy="272" rx="78" ry="6.5" fill="rgba(0,0,0,.55)"/>
      <g class="kr-rute">${rute(36, 104, 56, 246, 9, R, 26)}</g>
      <g class="kr-torso">
        <path d="${fur(88, 234, 20, 30, 12, .18, R)}" fill="url(#kr-fur2)"/>
        <path d="${fur(134, 234, 20, 30, 12, .18, R)}" fill="url(#kr-fur2)"/>
        <path d="M72 266 C72 258 80 256 87 257 C94 256 101 259 100 266 C100 270 74 271 72 266 Z" fill="#0c0705"/>
        <path d="M120 266 C120 258 128 256 135 257 C142 256 149 259 148 266 C148 270 122 271 120 266 Z" fill="#0c0705"/>
        <path d="M86 258 v11 M134 258 v11" stroke="#2a1a10" stroke-width="1.2"/>
        <path d="${fur(110, 180, 54, 62, 30, .14, R)}" fill="url(#kr-fur)"/>
        ${strands(110, 182, 48, 56, 70, R, '#6b4a35')}
        <path d="M60 192 Q110 214 160 192" fill="none" stroke="#3a2214" stroke-width="7" stroke-linecap="round"/>
        <path d="M60 190 Q110 211 160 190" fill="none" stroke="#5a3a24" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
        ${bell(97, 214, 1)}${bell(126, 213, .78)}
        <path d="${fur(60, 170, 15, 34, 13, .18, R, .38)}" fill="url(#kr-fur2)"/>
        <path d="${fur(160, 170, 15, 34, 13, .18, R, -.38)}" fill="url(#kr-fur2)"/>
        ${chain([170, 204], [192, 236], [184, 268], 10, 'kr-chain')}
        <circle cx="50" cy="199" r="10" fill="#2a170e"/>
        <path d="M42 205 l-3 5 M47 208 l-1 5.5 M53 208 l1 5.5" stroke="#e9dcc0" stroke-width="2" stroke-linecap="round"/>
        <path d="M44 212 q8 6 16 0 l-4 6 q-4 -3 -8 0 z" fill="#c4182b"/>
        <circle cx="170" cy="199" r="10" fill="#2a170e"/>
        <path d="M163 206 l-1.5 5 M168 208 l0 5.5 M174 207 l2 5" stroke="#e9dcc0" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="kr-head">
        ${horn(false)}${horn(true)}
        <path d="M74 84 C60 78 46 72 33 74 C43 85 56 94 76 98 Z" fill="#2c1a11"/>
        <path d="M71 87 C60 82 50 78 42 79 C50 86 58 91 71 93 Z" fill="#8c3b2a"/>
        <path d="M146 84 C160 78 174 72 187 74 C177 85 164 94 144 98 Z" fill="#2c1a11"/>
        <path d="M149 87 C160 82 170 78 178 79 C170 86 162 91 149 93 Z" fill="#8c3b2a"/>
        <path d="${fur(110, 86, 45, 46, 26, .17, R)}" fill="url(#kr-fur)"/>
        ${strands(110, 82, 40, 40, 34, R, '#6b4a35')}
        <path d="${fur(110, 131, 17, 11, 9, .35, R)}" fill="url(#kr-fur2)"/>
        <ellipse cx="110" cy="95" rx="29" ry="31" fill="url(#kr-face)"/>
        <path d="M95 69 Q110 64 125 69 M98 74 Q110 70 122 74" fill="none" stroke="#3e130b" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
        <path d="M86 77 Q95 71 105 80" fill="none" stroke="#170805" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M115 80 Q125 71 134 77" fill="none" stroke="#170805" stroke-width="4.2" stroke-linecap="round"/>
        ${eyes('kr-eyes', 'kr-eglow')}
        <path d="M101 98 Q110 91 119 98 Q115 105 110 105 Q105 105 101 98 Z" fill="#4c160e"/>
        <ellipse cx="106.4" cy="100.4" rx="1.9" ry="1.3" fill="#1a0604"/><ellipse cx="113.6" cy="100.4" rx="1.9" ry="1.3" fill="#1a0604"/>
        <path d="M89 107 Q110 129 131 107 Q110 114 89 107 Z" fill="#2a0508"/>
        <path d="M94.5 108 L99.5 109.4 L97.3 116.5 Z M125.5 108 L120.5 109.4 L122.7 116.5 Z" fill="#fbf3e2"/>
        <path d="M89 107 Q110 116 131 107" fill="none" stroke="#2a0a06" stroke-width="1.6" stroke-linecap="round"/>
        <g class="kr-tongue">
          <path d="M104 112 C101 126 103 139 109 147 C113 153 122 152 121 143 C120 137 114 135 116 127 C117 121 116.5 116 116 112 Z" fill="url(#kr-tng)"/>
          <path d="M110 115 C109 125 111 134 114 142" fill="none" stroke="#8a1028" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>
        </g>
      </g>
    </svg>`;
  }

  function glowSVG() {
    return `<svg class="kr-eyeglow" viewBox="0 0 220 280" aria-hidden="true">
      <defs><filter id="kr-eglow2" x="-300%" y="-300%" width="700%" height="700%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b1"/>
        <feColorMatrix in="b1" type="matrix" values="1 0 0 0 .4  0 .25 0 0 0  0 0 .2 0 0  0 0 0 2.2 0" result="r"/>
        <feMerge><feMergeNode in="r"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter></defs>
      ${eyes('kr-eyes', 'kr-eglow2')}
    </svg>`;
  }

  /* Deko an der Wand, die man nur mit der Taschenlampe sieht */
  function decorSVG() {
    const R = rng(7);
    return `
      <svg class="kr-d kr-d-chain" viewBox="0 0 120 70" aria-hidden="true">
        <defs><linearGradient id="kr-steel2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8dee4"/><stop offset=".5" stop-color="#7e8791"/><stop offset="1" stop-color="#3f444b"/></linearGradient></defs>
        <circle cx="8" cy="8" r="3" fill="#6b6f75"/><circle cx="112" cy="8" r="3" fill="#6b6f75"/>
        ${chain([8, 10], [60, 92], [112, 10], 14).replace(/url\(#kr-steel\)/g, 'url(#kr-steel2)')}
      </svg>
      <svg class="kr-d kr-d-rute" viewBox="0 0 70 160" aria-hidden="true">
        ${rute(28, 8, 40, 150, 11, R, 34)}
        <path d="M30 118 q10 7 20 0 l-5 8 q-5 -3 -10 0 z" fill="#b5172a"/>
        <path d="M33 117 h14" stroke="#7a0f1c" stroke-width="5" stroke-linecap="round"/>
      </svg>
      <svg class="kr-d kr-d-sack" viewBox="0 0 120 110" aria-hidden="true">
        <defs><radialGradient id="kr-jute" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#9a7a4e"/><stop offset="1" stop-color="#4a3420"/></radialGradient></defs>
        <path d="M20 104 C4 98 6 58 26 38 C36 28 44 26 46 20 C52 16 66 16 72 20 C74 26 84 30 94 40 C114 60 116 98 100 104 Z" fill="url(#kr-jute)"/>
        <path d="M44 22 C52 28 66 28 74 22" stroke="#3a2614" stroke-width="3" fill="none"/>
        <path d="M30 60 q30 8 60 0 M24 80 q36 10 72 0" stroke="#3a2614" stroke-width="1" fill="none" opacity=".5"/>
        <path d="M58 18 c-6 -10 -2 -14 2 -16 c4 2 8 6 2 16" fill="#c4182b" opacity=".9"/>
      </svg>`;
  }

  /* Rubberstempel-Struktur (Maske), einmal erzeugen */
  let grungeURL = null;
  function grunge() {
    if (grungeURL) return grungeURL;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    g.globalCompositeOperation = 'destination-out';
    const R = rng(9);
    for (let i = 0; i < 560; i++) {
      g.globalAlpha = .25 + R() * .75;
      g.beginPath(); g.arc(R() * 128, R() * 128, R() * 1.5 + .3, 0, TAU); g.fill();
    }
    g.globalAlpha = .45;
    for (let i = 0; i < 5; i++) {
      g.lineWidth = R() * 1.2 + .4;
      const y = R() * 128;
      g.beginPath(); g.moveTo(0, y); g.lineTo(128, y + (R() - .5) * 26); g.stroke();
    }
    return (grungeURL = c.toDataURL());
  }

  /* verbrannte Ränder fürs Pergament */
  function jagged(R) {
    const pts = [], N = 22;
    for (let i = 0; i <= N; i++) pts.push(`${(R() * 1.6).toFixed(2)}% ${(i / N * 100).toFixed(2)}%`);
    for (let i = N; i >= 0; i--) pts.push(`${(100 - R() * 1.6).toFixed(2)}% ${(i / N * 100).toFixed(2)}%`);
    return `polygon(${pts.join(',')})`;
  }

  /* ---------- Geräusche (WebAudio, leise) ---------- */
  const noiseCache = new WeakMap();
  function noise(a) {
    if (!noiseCache.has(a)) {
      const b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseCache.set(a, b);
    }
    return noiseCache.get(a);
  }
  function out(a, vol) {
    const g = a.createGain(); g.gain.value = vol; g.connect(a.destination); return g;
  }
  function clink(a, t, vol) {
    const o = out(a, 1);
    const env = a.createGain();
    env.gain.setValueAtTime(vol, t);
    env.gain.exponentialRampToValueAtTime(.0001, t + .16 + Math.random() * .08);
    env.connect(o);
    [[1700, 1], [2780, .55], [4350, .35], [6100, .18]].forEach(([f, g]) => {
      const osc = a.createOscillator(), gg = a.createGain();
      osc.frequency.value = f * (.85 + Math.random() * .35);
      gg.gain.value = g;
      osc.connect(gg).connect(env);
      osc.start(t); osc.stop(t + .26);
    });
    const n = a.createBufferSource(); n.buffer = noise(a);
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = 1.2;
    const ng = a.createGain();
    ng.gain.setValueAtTime(vol * 1.4, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .045);
    n.connect(bp).connect(ng).connect(o);
    n.start(t, Math.random() * .5); n.stop(t + .06);
  }
  function rattle(a, dur = .75, n = 9, vol = .05) {
    if (!a) return;
    const t0 = a.currentTime + .02;
    for (let i = 0; i < n; i++) {
      const t = t0 + Math.pow(Math.random(), 1.3) * dur;
      clink(a, t, vol * (.45 + Math.random() * .7));
    }
  }
  function growl(a) {
    if (!a) return;
    const t = a.currentTime + .02, o = out(a, 1);
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 3;
    const env = a.createGain();
    env.gain.setValueAtTime(.0001, t);
    env.gain.exponentialRampToValueAtTime(.16, t + .1);
    env.gain.setValueAtTime(.16, t + .55);
    env.gain.exponentialRampToValueAtTime(.0001, t + 1.15);
    const trem = a.createGain(); trem.gain.value = .55;
    const lfo = a.createOscillator(), lfoG = a.createGain();
    lfo.frequency.value = 23; lfoG.gain.value = .45;
    lfo.connect(lfoG).connect(trem.gain);
    [76, 79.5, 113].forEach((fr, i) => {
      const s = a.createOscillator(); s.type = 'sawtooth';
      s.frequency.setValueAtTime(fr, t);
      s.frequency.exponentialRampToValueAtTime(fr * .72, t + 1.1);
      const g = a.createGain(); g.gain.value = i === 2 ? .35 : 1;
      s.connect(g).connect(trem);
      s.start(t); s.stop(t + 1.2);
    });
    trem.connect(lp).connect(env).connect(o);
    lfo.start(t); lfo.stop(t + 1.2);
  }
  function thud(a, big) {
    if (!a) return;
    const t = a.currentTime + .005, o = out(a, 1);
    const s = a.createOscillator(), g = a.createGain();
    s.frequency.setValueAtTime(big ? 130 : 160, t);
    s.frequency.exponentialRampToValueAtTime(42, t + .18);
    g.gain.setValueAtTime(big ? .5 : .38, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + .22);
    s.connect(g).connect(o); s.start(t); s.stop(t + .25);
    const n = a.createBufferSource(); n.buffer = noise(a);
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200;
    const ng = a.createGain();
    ng.gain.setValueAtTime(big ? .35 : .25, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .06);
    n.connect(lp).connect(ng).connect(o); n.start(t); n.stop(t + .08);
  }
  function chime(a) {
    if (!a) return;
    const t0 = a.currentTime + .03, o = out(a, 1);
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
      const t = t0 + i * .11;
      [[1, .09], [2.76, .025], [5.4, .01]].forEach(([m, v]) => {
        const s = a.createOscillator(), g = a.createGain();
        s.frequency.value = f * m;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + .008);
        g.gain.exponentialRampToValueAtTime(.0001, t + 1.4 / m);
        s.connect(g).connect(o); s.start(t); s.stop(t + 1.5);
      });
    });
  }

  /* ---------- Aussehen ---------- */
  const css = `
  .w-krampus { container: krampus / size; }
  .w-krampus .kr-scene {
    position: absolute; inset: 0; border-radius: 16px; overflow: hidden;
    background:
      linear-gradient(180deg, transparent 83%, rgba(0,0,0,.55) 83.3%, rgba(0,0,0,.25) 84.5%, rgba(0,0,0,.1) 100%),
      radial-gradient(130% 90% at 50% 38%, transparent 35%, rgba(0,0,0,.6) 100%),
      repeating-linear-gradient(0deg, rgba(255,225,190,.022) 0 1px, transparent 1px 6px),
      repeating-linear-gradient(90deg, rgba(255,255,255,.025) 0 9%, rgba(0,0,0,.08) 9% 18.5%, rgba(255,255,255,0) 18.5% 27%),
      repeating-linear-gradient(90deg, #2c1c14 0 calc(9% - 2px), #0e0805 calc(9% - 2px) 9%),
      #2c1c14;
    box-shadow: 0 0 0 1px var(--line), 0 18px 50px rgba(0,0,0,.45);
    user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
    outline: none;
  }
  .w-krampus .kr-scene::before {      /* Bretterboden */
    content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 16.5%;
    background:
      repeating-linear-gradient(180deg, rgba(0,0,0,.45) 0 1.5px, transparent 1.5px 33%),
      linear-gradient(180deg, #24160e, #170d08);
    pointer-events: none;
  }
  .w-krampus .kr-scene.dark { touch-action: none; cursor: none; }
  .w-krampus .kr-scene:focus-visible { box-shadow: 0 0 0 2px var(--aurora1), 0 18px 50px rgba(0,0,0,.45); }

  /* rotes Dämmerlicht, sobald er gefunden ist */
  .w-krampus .kr-ambient {
    position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 1.4s;
    background:
      radial-gradient(70% 60% at 28% 42%, rgba(255,70,40,.22), transparent 70%),
      radial-gradient(60% 50% at 75% 20%, rgba(255,120,60,.1), transparent 70%);
  }
  .w-krampus .kr-scene.lit .kr-ambient { opacity: 1; animation: krampus-ember 3.2s ease-in-out infinite; }
  @keyframes krampus-ember { 0%, 100% { filter: brightness(1); } 30% { filter: brightness(1.25); } 55% { filter: brightness(.85); } 70% { filter: brightness(1.15); } }

  .w-krampus .kr-d { position: absolute; pointer-events: none; opacity: .9; }
  .w-krampus .kr-d-chain { top: 3%; right: 5%; width: clamp(80px, 28cqmin, 200px); }
  .w-krampus .kr-d-rute { left: 3%; bottom: 5%; height: clamp(90px, 34cqh, 300px); transform: rotate(-8deg); transform-origin: bottom; }
  .w-krampus .kr-d-sack { right: 3%; bottom: 3%; width: clamp(70px, 22cqmin, 180px); }

  /* Aufteilung: Hochformat = Krampus oben, Liste darunter; breit = Krampus links */
  .w-krampus .kr-stage {
    position: absolute; inset: 0; display: grid;
    grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr);
    padding: 3.5cqmin 4cqmin; gap: 2cqh;
  }
  .w-krampus .kr-figure { position: relative; display: flex; align-items: center; gap: 3cqw; min-width: 0; }
  .w-krampus .kr-krampus { position: relative; flex-shrink: 0; height: 26cqh; aspect-ratio: 220 / 280; }
  .w-krampus .kr-krampus svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .w-krampus .kr-eyeglow { z-index: 6; pointer-events: none; transition: opacity 1.4s; }
  .w-krampus .kr-scene.lit .kr-eyeglow { opacity: 0; }
  .w-krampus .kr-eye { transform-box: fill-box; transform-origin: center; animation: krampus-blink 4.8s infinite; }
  @keyframes krampus-blink { 0%, 91%, 97%, 100% { transform: scaleY(1); } 94% { transform: scaleY(.08); } }
  .w-krampus .kr-tongue { transform-box: fill-box; transform-origin: 50% 0; animation: krampus-tongue 1.7s ease-in-out infinite alternate; transition: transform .6s; }
  @keyframes krampus-tongue { from { transform: rotate(-6deg); } to { transform: rotate(7deg); } }
  .w-krampus .kr-torso { transform-box: fill-box; transform-origin: 50% 100%; animation: krampus-breathe 3.4s ease-in-out infinite alternate; }
  @keyframes krampus-breathe { to { transform: scaleY(1.018) scaleX(1.008); } }
  .w-krampus .kr-head { transform-box: view-box; transform-origin: 110px 135px; transition: transform .8s cubic-bezier(.3,1.4,.4,1); }
  .w-krampus .kr-krampus.laugh { animation: krampus-laugh .75s ease-out; }
  @keyframes krampus-laugh {
    0% { transform: none; } 15% { transform: translateY(-5%) rotate(-3deg); } 30% { transform: translateY(0) rotate(2deg); }
    45% { transform: translateY(-3%) rotate(-2deg); } 60% { transform: none; } 75% { transform: translateY(-1.5%); } 100% { transform: none; }
  }
  .w-krampus .kr-krampus.sulk .kr-head { transform: rotate(-8deg) translateY(3px); }
  .w-krampus .kr-krampus.sulk .kr-tongue { animation: none; transform: scaleY(.42); }
  .w-krampus .kr-krampus.sulk .kr-torso { animation-duration: 5s; }

  /* Sprechblase */
  .w-krampus .kr-bubble {
    position: relative; flex: 1 1 auto; min-width: 0; align-self: center;
    background: #fff3dc; color: #2b170c; border: 2px solid #2b170c; border-radius: 1.1em;
    padding: .5em .75em; font: 700 clamp(1.08rem, 5cqw, 1.6rem)/1.08 'Caveat', cursive;
    box-shadow: 0 8px 22px rgba(0,0,0,.45);
    opacity: 0; transform: scale(.6); transform-origin: 0 50%;
    transition: opacity .25s, transform .4s cubic-bezier(.2,1.5,.4,1);
  }
  .w-krampus .kr-bubble::before, .w-krampus .kr-bubble::after {
    content: ''; position: absolute; top: 50%; border-style: solid; border-color: transparent;
  }
  .w-krampus .kr-bubble::before { left: -15px; margin-top: -9px; border-width: 9px 15px 9px 0; border-right-color: #2b170c; }
  .w-krampus .kr-bubble::after { left: -11px; margin-top: -7px; border-width: 7px 12px 7px 0; border-right-color: #fff3dc; }
  .w-krampus .kr-bubble.show { opacity: 1; transform: none; }
  .w-krampus .kr-bubble.bump { animation: krampus-bump .35s cubic-bezier(.2,1.6,.4,1); }
  @keyframes krampus-bump { from { transform: scale(.82); } }

  /* rechte Spalte: Schriftrolle, Gutschein, Erinnerung */
  .w-krampus .kr-board { position: relative; min-height: 0; display: flex; flex-direction: column; gap: 2cqmin; justify-content: flex-start; }
  .w-krampus .kr-scroll { position: relative; flex: 0 1 auto; min-height: 0; display: flex; flex-direction: column; filter: drop-shadow(0 12px 18px rgba(0,0,0,.55)); }
  .w-krampus .kr-scroll-in {
    min-height: 0; display: flex; flex-direction: column;
    clip-path: inset(0 0 calc(100% - 1.5rem) 0);
    transition: clip-path 1.3s cubic-bezier(.5,0,.2,1);
  }
  .w-krampus .kr-scroll.open .kr-scroll-in { clip-path: inset(0 0 -2px 0); }
  .w-krampus .kr-scroll.instant .kr-scroll-in { transition: none; }
  .w-krampus .kr-rod {
    position: relative; flex-shrink: 0; height: .8rem; margin: 0 1%; border-radius: .4rem;
    background: linear-gradient(180deg, #a3714a, #5d3a20 55%, #3a2312);
    box-shadow: 0 2px 4px rgba(0,0,0,.5);
  }
  .w-krampus .kr-rod::before, .w-krampus .kr-rod::after {
    content: ''; position: absolute; top: -.18rem; width: 1.15rem; height: 1.15rem; border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #d7a774, #6b4322 70%);
  }
  .w-krampus .kr-rod::before { left: -.5rem; } .w-krampus .kr-rod::after { right: -.5rem; }
  .w-krampus .kr-roll {       /* aufgerollter Teil direkt unter der oberen Stange */
    height: .7rem; margin: -.1rem 3.5% 0; border-radius: 0 0 .35rem .35rem;
    background: linear-gradient(180deg, #8a6838, #e2c792 45%, #b08d55);
    transition: opacity .3s .2s;
  }
  .w-krampus .kr-scroll.open .kr-roll { opacity: 0; height: 0; margin-top: 0; transition: opacity .2s, height .6s, margin .6s; }
  .w-krampus .kr-paper {
    position: relative; min-height: 0; margin: 0 3.5%;
    padding: 2.6cqmin 4cqmin 3cqmin;
    background:
      radial-gradient(130% 95% at 50% 40%, rgba(255,248,225,0) 45%, rgba(120,68,18,.38) 100%),
      repeating-linear-gradient(0deg, rgba(120,80,30,.035) 0 2px, transparent 2px 6px),
      linear-gradient(180deg, #e6cd99, #f3e2b9 28%, #edd7a6 70%, #d9b97c);
    color: #3a2212;
    box-shadow: inset 0 0 24px rgba(110,58,14,.55), inset 0 0 3px rgba(70,35,8,.8);
    container: krpaper / inline-size;
    overflow: hidden auto; scrollbar-width: none; overscroll-behavior: contain;   /* Notnagel bei sehr langen Listen */
  }
  .w-krampus .kr-paper::-webkit-scrollbar { display: none; }
  .w-krampus .kr-hang { position: absolute; left: 50%; bottom: 100%; width: 46%; height: 1.4rem; transform: translateX(-50%); overflow: visible; }
  .w-krampus .kr-head-row { display: flex; align-items: baseline; justify-content: space-between; gap: .6em; flex-wrap: wrap; padding-bottom: .35em; margin-bottom: .25em; border-bottom: 1px dashed rgba(58,34,18,.4); }
  .w-krampus .kr-title { font: italic 600 clamp(1.15rem, 6.2cqw, 1.9rem)/1.05 'Fraunces', serif; color: #6a1414; }
  .w-krampus .kr-sub { font: 600 .6rem/1.2 'Inter', sans-serif; letter-spacing: .18em; text-transform: uppercase; color: rgba(58,34,18,.6); }
  .w-krampus .kr-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
  .w-krampus .kr-sin {
    position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center;
    column-gap: .5em; padding: .22em 0; border-bottom: 1px dotted rgba(58,34,18,.28);
    transition: padding .5s;
  }
  .w-krampus .kr-sin:last-child { border-bottom: 0; }
  .w-krampus .kr-par { font: italic 600 .78rem 'Fraunces', serif; color: rgba(106,20,20,.75); }
  .w-krampus .kr-text { font: 600 clamp(1.02rem, 5.1cqw, 1.5rem)/1.02 'Caveat', cursive; transition: font-size .5s; }
  .w-krampus .kr-act { position: relative; width: 5.9rem; min-height: 40px; display: grid; place-items: center end; transition: min-height .5s; }
  .w-krampus .kr-appeal {
    min-height: 40px; padding: 0 .8em; border-radius: 999px; cursor: pointer;
    font: 600 .76rem 'Inter', sans-serif; color: #8f1d1d; white-space: nowrap;
    background: rgba(143,29,29,.07); border: 1.5px solid rgba(143,29,29,.65);
    transition: background .2s, transform .12s;
  }
  .w-krampus .kr-appeal:hover { background: rgba(143,29,29,.16); }
  .w-krampus .kr-appeal:active { transform: scale(.95); }
  .w-krampus .kr-appeal:focus-visible { outline: 2px solid #8f1d1d; outline-offset: 2px; }
  .w-krampus .kr-stamp {
    --rot: -9deg;
    position: absolute; right: 0; top: 50%; transform: translateY(-50%) rotate(var(--rot));
    font: 600 .74rem/1 'Inter', sans-serif; letter-spacing: .14em; text-transform: uppercase; white-space: nowrap;
    color: #c0161f; border: 2.5px solid currentColor; border-radius: 4px; padding: .42em .55em .38em;
    box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.0), 0 0 0 1.5px currentColor;
    -webkit-mask-image: var(--kr-grunge); mask-image: var(--kr-grunge);
    -webkit-mask-size: 90px; mask-size: 90px;
    opacity: .86; pointer-events: none;
  }
  .w-krampus .kr-stamp.yes { --rot: 7deg; color: #17784a; }
  .w-krampus .kr-stamp.slam { animation: krampus-slam .4s cubic-bezier(.2,1.35,.4,1) both; }
  @keyframes krampus-slam {
    from { transform: translateY(-50%) rotate(var(--rot)) scale(2.6); opacity: 0; }
    55% { opacity: .95; }
    to { transform: translateY(-50%) rotate(var(--rot)) scale(1); opacity: .86; }
  }
  .w-krampus .kr-paper.jolt { animation: krampus-jolt .32s; }
  @keyframes krampus-jolt { 25% { transform: translate(-2px, 1px) rotate(-.4deg); } 60% { transform: translate(2px, -1px) rotate(.3deg); } }
  .w-krampus .kr-bigstamp {
    position: absolute; left: 50%; top: 55%; z-index: 2;
    transform: translate(-50%, -50%) rotate(-13deg);
    font: 600 clamp(1.2rem, 7.4cqw, 3rem)/1 'Inter', sans-serif; letter-spacing: .1em; text-transform: uppercase; white-space: nowrap;
    color: #157a49; border: .13em double currentColor; border-radius: .16em; padding: .28em .45em .22em;
    background: rgba(220,255,230,.12);
    -webkit-mask-image: var(--kr-grunge); mask-image: var(--kr-grunge);
    -webkit-mask-size: 110px; mask-size: 110px;
    opacity: 0; pointer-events: none;
  }
  .w-krampus .kr-scene.done .kr-bigstamp { opacity: .9; }
  .w-krampus .kr-bigstamp.slam { animation: krampus-bigslam .5s cubic-bezier(.2,1.3,.4,1) both; }
  @keyframes krampus-bigslam {
    from { transform: translate(-50%, -50%) rotate(-13deg) scale(2.8); opacity: 0; }
    60% { opacity: .95; }
    to { transform: translate(-50%, -50%) rotate(-13deg) scale(1); opacity: .9; }
  }
  /* nach dem Freispruch wird die Liste kompakter, damit der Gutschein Platz hat */
  .w-krampus .kr-scene.done .kr-sin { padding: .08em 0; }
  .w-krampus .kr-scene.done .kr-text { font-size: clamp(.95rem, 4.3cqw, 1.3rem); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .w-krampus .kr-scene.done .kr-act { min-height: 1.75rem; width: 5.6rem; }
  .w-krampus .kr-scene.done .kr-stamp { font-size: .6rem; }

  .w-krampus .kr-after { display: flex; flex-direction: column; gap: 1.4cqmin; flex-shrink: 0; }
  .w-krampus .kr-hint2 { align-self: center; }
  .w-krampus .kr-voucher {
    display: none; align-items: center; gap: .85em; padding: .7em 1em; border-radius: 14px;
    border: 1.5px dashed rgba(255,179,138,.75);
    background: linear-gradient(135deg, rgba(255,179,138,.14), rgba(150,20,35,.32)), rgba(26,10,13,.92);
    box-shadow: 0 10px 28px rgba(0,0,0,.4); color: #fff;
  }
  .w-krampus .kr-voucher svg { width: 2.7em; height: 2.7em; flex-shrink: 0; }
  .w-krampus .kr-voucher strong { display: block; font: italic 600 1.08rem/1.1 'Fraunces', serif; color: var(--warm); margin-bottom: .15em; }
  .w-krampus .kr-voucher span { display: block; font-size: .86rem; line-height: 1.35; }
  .w-krampus .kr-voucher em { display: block; font: 600 1rem/1 'Caveat', cursive; color: rgba(255,214,166,.75); margin-top: .25em; font-style: normal; }
  .w-krampus .kr-reminder { display: none; margin: 0; text-align: center; font: 700 clamp(1.15rem, 4.6cqmin, 1.5rem)/1.1 'Caveat', cursive; color: #ffd6a6; text-shadow: 0 2px 8px rgba(0,0,0,.6); }
  .w-krampus .kr-scene.done .kr-voucher { display: flex; }
  .w-krampus .kr-scene.done .kr-reminder { display: block; }
  .w-krampus .kr-pop { animation: krampus-pop .6s cubic-bezier(.2,1.4,.4,1) both; }
  @keyframes krampus-pop { from { opacity: 0; transform: translateY(14px) scale(.92); } }

  /* Dunkelheit + Taschenlampe */
  .w-krampus .kr-dark, .w-krampus .kr-beam { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
  .w-krampus .kr-dark {
    background: radial-gradient(circle at var(--lx, 75%) var(--ly, 80%),
      rgba(3,2,5,0) 0, rgba(3,2,5,0) calc(var(--lr, 90px) * .42),
      rgba(3,2,5,.82) calc(var(--lr, 90px) * .86), rgba(3,2,5,.99) var(--lr, 90px));
  }
  .w-krampus .kr-beam {
    mix-blend-mode: screen;
    background: radial-gradient(circle at var(--lx, 75%) var(--ly, 80%),
      rgba(255,226,170,.2), rgba(255,226,170,.06) calc(var(--lr, 90px) * .5), rgba(255,226,170,0) calc(var(--lr, 90px) * .9));
  }
  .w-krampus .kr-dark.reveal, .w-krampus .kr-beam.reveal { animation: krampus-flicker 1.3s forwards; }
  @keyframes krampus-flicker { 0% { opacity: 1; } 12% { opacity: .2; } 20% { opacity: .95; } 33% { opacity: .1; } 44% { opacity: .65; } 100% { opacity: 0; } }
  .w-krampus .kr-scene:not(.dark) .kr-dark:not(.reveal), .w-krampus .kr-scene:not(.dark) .kr-beam:not(.reveal) { display: none; }

  .w-krampus .kr-hint, .w-krampus .kr-hint2 {
    font-size: .82rem; color: var(--aurora1); white-space: nowrap; pointer-events: none;
    text-shadow: 0 1px 6px #000, 0 0 12px #000; transition: opacity .5s;
  }
  .w-krampus .kr-hint { position: absolute; left: 50%; bottom: 3.5%; transform: translateX(-50%); z-index: 7; }
  .w-krampus .kr-hint::before, .w-krampus .kr-hint2::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: var(--aurora1); animation: krampus-dot 1.6s ease-in-out infinite;
  }
  @keyframes krampus-dot { 50% { opacity: .25; } }
  .w-krampus .kr-hint.off, .w-krampus .kr-hint2.off { opacity: 0; }
  .w-krampus .kr-hint2.gone { display: none; }

  /* breit / quer: Krampus links, Register rechts */
  @container krampus (min-aspect-ratio: 9/10) {
    .w-krampus .kr-stage { grid-template-columns: minmax(0, .8fr) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); padding: 3cqmin 4.5cqmin; gap: 4cqmin; align-items: center; }
    .w-krampus .kr-figure { height: 100%; flex-direction: column; justify-content: flex-end; align-items: center; }
    .w-krampus .kr-krampus { height: min(60cqh, 50cqw); }
    .w-krampus .kr-bubble { order: -1; flex: 0 0 auto; align-self: center; max-width: 96%; margin-bottom: 18px; text-align: center; transform-origin: 50% 100%; font-size: clamp(1.1rem, 3.2cqw, 1.8rem); }
    .w-krampus .kr-bubble::before { left: 50%; top: 100%; margin: 0 0 0 -10px; border-width: 15px 10px 0 10px; border-color: #2b170c transparent transparent; }
    .w-krampus .kr-bubble::after { left: 50%; top: 100%; margin: -3px 0 0 -7.5px; border-width: 12px 7.5px 0 7.5px; border-color: #fff3dc transparent transparent; }
    .w-krampus .kr-board { justify-content: center; height: 100%; padding-top: 1.6rem; }
    .w-krampus .kr-text { font-size: clamp(1.02rem, 4.6cqw, 1.5rem); }
  }
  /* großer Bildschirm: genug Platz, also alles größer und nichts zusammenschieben */
  @container krampus (min-aspect-ratio: 9/10) and (min-height: 560px) {
    .w-krampus .kr-paper { padding: 2.6cqmin 3.6cqmin 3cqmin; }
    .w-krampus .kr-title { font-size: clamp(1.4rem, 7cqw, 2.3rem); }
    .w-krampus .kr-sub { font-size: .66rem; }
    .w-krampus .kr-text, .w-krampus .kr-scene.done .kr-text { font-size: clamp(1.1rem, 5.3cqw, 1.8rem); white-space: normal; overflow: visible; }
    .w-krampus .kr-sin, .w-krampus .kr-scene.done .kr-sin { padding: .34em 0; }
    .w-krampus .kr-act, .w-krampus .kr-scene.done .kr-act { min-height: 42px; width: 7.4rem; }
    .w-krampus .kr-appeal { font-size: .86rem; min-height: 42px; }
    .w-krampus .kr-stamp, .w-krampus .kr-scene.done .kr-stamp { font-size: .8rem; }
    .w-krampus .kr-par { font-size: .9rem; }
    .w-krampus .kr-voucher { padding: .95em 1.25em; gap: 1em; }
    .w-krampus .kr-voucher svg { width: 3.3em; height: 3.3em; }
    .w-krampus .kr-voucher strong { font-size: 1.35rem; }
    .w-krampus .kr-voucher span { font-size: 1rem; }
    .w-krampus .kr-voucher em { font-size: 1.15rem; }
    .w-krampus .kr-reminder { font-size: clamp(1.3rem, 3cqw, 1.8rem); }
  }
  /* niedrige Fläche (Handy quer): alles etwas enger */
  @container krampus (max-height: 420px) {
    .w-krampus .kr-stage { grid-template-columns: minmax(0, .58fr) minmax(0, 1fr); gap: 3cqmin; padding: 2.5cqmin 3.5cqmin; }
    .w-krampus .kr-krampus { height: min(58cqh, 36cqw); }
    .w-krampus .kr-bubble { font-size: 1rem; margin-bottom: 12px; }
    .w-krampus .kr-paper { padding: 1.6cqmin 3cqmin 1.8cqmin; }
    .w-krampus .kr-title { font-size: 1.1rem; }
    .w-krampus .kr-sub { display: none; }
    .w-krampus .kr-sin { padding: .06em 0; }
    .w-krampus .kr-par { font-size: .7rem; }
    .w-krampus .kr-act { width: 5.2rem; min-height: 32px; }
    .w-krampus .kr-appeal { min-height: 32px; padding: 0 .7em; font-size: .7rem; }
    .w-krampus .kr-text { font-size: .98rem; line-height: 1; }
    .w-krampus .kr-board { gap: 1.2cqmin; padding-top: 1.1rem; }
    .w-krampus .kr-scene.done .kr-act { width: 4.6rem; }
    .w-krampus .kr-scene.done .kr-stamp { font-size: .55rem; }
    .w-krampus .kr-bigstamp { font-size: 1.15rem; }
    .w-krampus .kr-scene.done .kr-text { font-size: .9rem; }
    .w-krampus .kr-scene.done .kr-act { min-height: 1.35rem; }
    .w-krampus .kr-scene.done .kr-head-row { padding-bottom: .1em; margin-bottom: .1em; }
    .w-krampus .kr-voucher { padding: .45em .8em; }
    .w-krampus .kr-voucher svg { width: 2.1em; height: 2.1em; }
    .w-krampus .kr-voucher strong { font-size: .95rem; }
    .w-krampus .kr-voucher span { font-size: .78rem; line-height: 1.25; }
    .w-krampus .kr-voucher em { display: none; }
    .w-krampus .kr-reminder { font-size: 1.05rem; }
  }

  /* Dialog etwas dunkler bzw. rötlich */
  .modal.krampus-dark { background: linear-gradient(160deg, rgba(16,10,16,.97), rgba(4,3,7,.99)); transition: background 1s; }
  .modal.krampus-lit { background: linear-gradient(160deg, rgba(44,18,24,.94), rgba(12,8,16,.96)); transition: background 1s; }

  /* Rückseite & Rütteln im Kalender */
  .door-back.krampus-back { background: radial-gradient(circle at 50% 42%, #8a1824, #2a0608 72%); }
  .door-wrap.krampus-rattle:not(.open):not(.seen) .door {
    transform-origin: 50% 50%;
    animation: krampus-rattle var(--kr-rattle, 7s) ease-in-out var(--kr-delay, 1.5s) infinite;
  }
  @keyframes krampus-rattle {
    0%, 85%, 100% { transform: none; }
    86.5% { transform: translateX(-2px) rotate(-1.6deg); box-shadow: 0 10px 30px rgba(0,0,0,.25), 0 0 20px rgba(255,50,40,.45); }
    88% { transform: translateX(2px) rotate(1.5deg); }
    89.5% { transform: translateX(-2px) rotate(-1.2deg); box-shadow: 0 10px 30px rgba(0,0,0,.25), 0 0 16px rgba(255,50,40,.35); }
    91% { transform: translateX(1.5px) rotate(.9deg); }
    92.5% { transform: translateX(-1px) rotate(-.5deg); }
    94% { transform: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .w-krampus .kr-torso, .w-krampus .kr-tongue, .w-krampus .kr-scene.lit .kr-ambient { animation: none; }
    .door-wrap.krampus-rattle .door { animation: none !important; }
  }`;

  const hornIcon = `<svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M9 22 C4 16 3 9 6 3 C8 10 12 14 16 17 Z" fill="#f1e2c2" stroke="#7a5233" stroke-width="1"/>
    <path d="M31 22 C36 16 37 9 34 3 C32 10 28 14 24 17 Z" fill="#f1e2c2" stroke="#7a5233" stroke-width="1"/>
    <circle cx="20" cy="25" r="11" fill="#9c2a1f"/>
    <path d="M14 22 l4 2 M26 22 l-4 2" stroke="#2b0c06" stroke-width="2" stroke-linecap="round"/>
    <circle cx="16" cy="25" r="1.8" fill="#ffd34d"/><circle cx="24" cy="25" r="1.8" fill="#ffd34d"/>
    <path d="M15 30 q5 4 10 0" stroke="#2b0c06" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M19 31 q1 5 3 4 q1 -2 -1 -4" fill="#ff5d74"/>
  </svg>`;

  registerWidget('krampus', {
    css,
    icon: '😈',

    doorBack(back) {
      back.classList.add('krampus-back');
      back.textContent = '😈';
    },

    /* am Krampustag rüttelt das Türchen ab und zu, solange es noch zu ist */
    door(wrap, info) {
      if (!info.unlocked || info.opened || info.reduced) return;
      wrap.classList.add('krampus-rattle');
      wrap.style.setProperty('--kr-rattle', (6 + Math.random() * 3).toFixed(1) + 's');
      wrap.style.setProperty('--kr-delay', (.8 + Math.random() * 2).toFixed(1) + 's');
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const sins = (Array.isArray(cfg.sins) && cfg.sins.length ? cfg.sins : DEFAULT_SINS).map(String);
      const verdict = cfg.verdict || 'Na gut … freigesprochen, weil du so süß bist.';
      const voucher = Object.assign({ title: 'Gutschein', text: 'Der Krampus übernimmt eine Strafarbeit deiner Wahl' }, cfg.voucher || {});
      const reminder = cfg.reminder || '';
      const st = ctx.state;
      st.rejected = Array.isArray(st.rejected) ? st.rejected.filter(i => Number.isInteger(i) && i >= 0 && i < sins.length) : [];
      if (!st.acquitted && st.rejected.length >= sins.length) st.rejected.pop();   // falls die Liste inzwischen kürzer ist
      if (st.acquitted && !(st.granted >= 0 && st.granted < sins.length)) {
        st.granted = sins.findIndex((_, i) => !st.rejected.includes(i));
        if (st.granted < 0) st.granted = sins.length - 1;
      }
      const year = ctx.now().getFullYear();
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

      el.innerHTML = `
        <div class="kr-scene dark" tabindex="0" role="button" aria-label="Im Dunkeln den Krampus suchen (Enter: Licht an)">
          <div class="kr-ambient"></div>
          ${decorSVG()}
          <div class="kr-stage">
            <div class="kr-figure">
              <div class="kr-krampus">${krampusSVG()}${glowSVG()}</div>
              <div class="kr-bubble" aria-live="polite"></div>
            </div>
            <div class="kr-board">
              <div class="kr-scroll">
                <svg class="kr-hang" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 20 L50 3 L98 20" fill="none" stroke="#c9b48a" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
                  <circle cx="50" cy="3" r="2.4" fill="#8d939a" vector-effect="non-scaling-stroke"/>
                </svg>
                <div class="kr-scroll-in">
                  <div class="kr-rod"></div>
                  <div class="kr-roll"></div>
                  <div class="kr-paper">
                    <div class="kr-head-row">
                      <span class="kr-title">Sündenregister</span>
                      <span class="kr-sub">geführt vom Krampus · ${year}</span>
                    </div>
                    <ol class="kr-list">
                      ${sins.map((s, i) => `
                        <li class="kr-sin" data-i="${i}">
                          <span class="kr-par">§ ${i + 1}</span>
                          <span class="kr-text">${esc(s)}</span>
                          <span class="kr-act"><button type="button" class="kr-appeal" aria-label="Einspruch gegen § ${i + 1}">Einspruch!</button></span>
                        </li>`).join('')}
                    </ol>
                    <div class="kr-bigstamp" aria-hidden="true">Freigesprochen</div>
                  </div>
                  <div class="kr-rod"></div>
                </div>
              </div>
              <div class="kr-after">
                <div class="kr-hint2 off gone">${T.appeal}</div>
                <div class="kr-voucher" role="note">
                  ${hornIcon}
                  <div><strong>${esc(voucher.title)}</strong><span>${esc(voucher.text)}</span><em>einlösbar jederzeit · gez. der Krampus</em></div>
                </div>
                ${reminder ? `<p class="kr-reminder">${esc(reminder)}</p>` : ''}
              </div>
            </div>
          </div>
          <div class="kr-dark"></div>
          <div class="kr-beam"></div>
          <div class="kr-hint">${T.dark}</div>
        </div>`;

      const $ = s => el.querySelector(s);
      const scene = $('.kr-scene'), krampus = $('.kr-krampus'), bubble = $('.kr-bubble');
      const scroll = $('.kr-scroll'), paper = $('.kr-paper'), list = $('.kr-list');
      const dark = $('.kr-dark'), beam = $('.kr-beam'), hint = $('.kr-hint'), hint2 = $('.kr-hint2');
      const voucherEl = $('.kr-voucher'), reminderEl = $('.kr-reminder');
      scene.style.setProperty('--kr-grunge', `url(${grunge()})`);
      paper.style.clipPath = jagged(rng(3));

      const snd = () => ctx.audio();
      const setModal = mode => {
        ctx.modal.classList.toggle('krampus-dark', mode === 'dark');
        ctx.modal.classList.toggle('krampus-lit', mode === 'lit');
      };

      let lastSaying = '';
      function say(text, bump = true) {
        bubble.textContent = text;
        bubble.classList.add('show');
        if (bump && !ctx.reduced) { bubble.classList.remove('bump'); void bubble.offsetWidth; bubble.classList.add('bump'); }
      }
      function laugh() {
        if (ctx.reduced) return;
        krampus.classList.remove('laugh'); void krampus.offsetWidth; krampus.classList.add('laugh');
      }
      function stamp(i, yes, animate) {
        const row = list.querySelector(`.kr-sin[data-i="${i}"]`);
        if (!row) return;
        const act = row.querySelector('.kr-act');
        act.innerHTML = `<span class="kr-stamp${yes ? ' yes' : ''}${animate && !ctx.reduced ? ' slam' : ''}">${yes ? 'Stattgegeben' : 'Abgelehnt'}</span>`;
        if (animate && !ctx.reduced) { paper.classList.remove('jolt'); void paper.offsetWidth; paper.classList.add('jolt'); }
      }

      /* ---------- Phase 1: im Dunkeln suchen ---------- */
      let W = 0, H = 0, R = 90, hit = null;
      let lx = 0, ly = 0, cx = -1, cy = -1, fx = -1, fy = -1;
      let interacted = false, dwell = 0, raf = 0, lastT = 0, nextRattle = 0, searchStart = 0, phase = 'dark';

      function measure() {
        const sr = scene.getBoundingClientRect();
        W = sr.width; H = sr.height;
        R = Math.max(64, Math.min(170, Math.min(W, H) * .27));
        scene.style.setProperty('--lr', R + 'px');
        const kr = krampus.getBoundingClientRect();
        // Kopf + Körper (ohne die äußersten Ränder)
        hit = { x0: kr.left - sr.left + kr.width * .14, x1: kr.right - sr.left - kr.width * .14, y0: kr.top - sr.top + kr.height * .02, y1: kr.bottom - sr.top - kr.height * .1 };
        if (cx < 0) { cx = W * .76; cy = H * .8; }
      }
      const inside = (x, y) => hit && x >= hit.x0 && x <= hit.x1 && y >= hit.y0 && y <= hit.y1;

      function frame(t) {
        const dt = Math.min(64, lastT ? t - lastT : 16); lastT = t;
        if (!interacted) {       // Licht wandert sanft hin und her, bis sie es bewegt
          lx = W * .74 + Math.sin(t / 900) * W * .07;
          ly = H * .79 + Math.cos(t / 1300) * H * .05;
        }
        const k = Math.min(1, dt / 60);
        cx += (lx - cx) * k; cy += (ly - cy) * k;
        scene.style.setProperty('--lx', cx.toFixed(1) + 'px');
        scene.style.setProperty('--ly', cy.toFixed(1) + 'px');
        if (interacted && (inside(cx, cy) || inside(fx, fy))) dwell += dt;
        else dwell = Math.max(0, dwell - dt * 2);
        if (dwell >= FIND_MS) { raf = 0; found(false); return; }
        if (interacted && t > nextRattle) { rattle(snd()); nextRattle = t + 6500 + Math.random() * 4500; }
        if (interacted && searchStart && t - searchStart > 9000 && hint.textContent !== T.eyes) {
          hint.textContent = T.eyes; hint.classList.remove('off');
        }
        raf = requestAnimationFrame(frame);
      }

      function pointerAt(e) {
        const sr = scene.getBoundingClientRect();
        const x = e.clientX - sr.left, y = e.clientY - sr.top;
        const touch = e.pointerType === 'touch' || e.pointerType === 'pen';
        const off = touch ? Math.min(46, R * .45) : 0;    // am Handy leuchtet's knapp über dem Finger
        lx = Math.max(0, Math.min(W, x)); ly = Math.max(0, Math.min(H, y - off));
        fx = touch ? x : -1; fy = touch ? y : -1;
        if (!interacted) {
          interacted = true; searchStart = performance.now();
          nextRattle = performance.now() + 6000;
          rattle(snd());
          later(() => { if (phase === 'dark') hint.classList.add('off'); }, 2600);
        }
      }
      const onDown = e => {
        if (phase !== 'dark') return;
        snd();               // im Tipp: Ton am iPhone freischalten
        try { scene.setPointerCapture(e.pointerId); } catch {}
        pointerAt(e);
      };
      const onMove = e => { if (phase === 'dark' && (e.pointerType === 'mouse' || e.buttons || e.pressure > 0)) pointerAt(e); };
      const onUp = () => { fx = fy = -1; };
      const onKey = e => {
        if (phase === 'dark' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); snd(); found(false); }
      };
      scene.addEventListener('pointerdown', onDown);
      scene.addEventListener('pointermove', onMove);
      scene.addEventListener('pointerup', onUp);
      scene.addEventListener('pointercancel', onUp);
      scene.addEventListener('keydown', onKey);

      const ro = new ResizeObserver(() => measure());
      ro.observe(scene);

      /* ---------- Phase 2: gefunden ---------- */
      function found(instant) {
        phase = 'found';
        cancelAnimationFrame(raf); raf = 0;
        if (!st.found) { st.found = true; ctx.save(); }
        scene.classList.remove('dark'); scene.classList.add('lit');
        scene.removeAttribute('tabindex'); scene.removeAttribute('role'); scene.removeAttribute('aria-label');
        hint.classList.add('off');
        setModal('lit');
        if (instant) {
          scroll.classList.add('instant', 'open');
          return;
        }
        if (!ctx.reduced) { dark.classList.add('reveal'); beam.classList.add('reveal'); }
        const a = snd();
        growl(a); rattle(a, .9, 11, .06);
        laugh();
        later(() => say(T.found), 350);
        later(() => scroll.classList.add('open'), 900);
        later(() => {
          if (!st.rejected.length && !st.acquitted) { hint2.classList.remove('gone'); void hint2.offsetWidth; hint2.classList.remove('off'); }
        }, 2300);
      }

      /* ---------- Phase 3: Einspruch! ---------- */
      let busy = false;
      list.addEventListener('click', e => {
        const btn = e.target.closest('.kr-appeal');
        if (!btn || busy || st.acquitted || phase === 'dark') return;
        const i = +btn.closest('.kr-sin').dataset.i;
        if (st.rejected.includes(i)) return;
        busy = true; later(() => { busy = false; }, 450);
        const a = snd();
        hint2.classList.add('off'); later(() => hint2.classList.add('gone'), 500);
        const open = sins.length - st.rejected.length;
        if (open > 1) {
          st.rejected.push(i); ctx.save();
          stamp(i, false, true); thud(a);
          later(() => rattle(a, .35, 4, .035), 120);
          let line;
          do { line = SAYINGS[Math.floor(Math.random() * SAYINGS.length)]; } while (line === lastSaying && SAYINGS.length > 1);
          lastSaying = line;
          say(line); laugh();
        } else {
          acquit(i, a);
        }
      });

      function acquit(i, a) {
        st.granted = i; st.acquitted = true; ctx.save();
        busy = true;
        stamp(i, true, true); thud(a);
        krampus.classList.add('sulk');
        say(T.giveUp);
        later(() => {
          scene.classList.add('done');
          const big = $('.kr-bigstamp');
          if (!ctx.reduced) big.classList.add('slam');
          thud(a, true); chime(a);
          say(verdict);
          ctx.confetti(paper);
        }, 1100);
        later(() => {
          [voucherEl, reminderEl].forEach((n, k) => { if (n && !ctx.reduced) { n.style.animationDelay = k * .25 + 's'; n.classList.add('kr-pop'); } });
          busy = false;
        }, 1500);
      }

      /* ---------- Start: gespeicherten Stand wiederherstellen ---------- */
      if (st.found) {
        st.rejected.forEach(i => stamp(i, false, false));
        found(true);
        if (st.acquitted) {
          stamp(st.granted, true, false);
          scene.classList.add('done');
          krampus.classList.add('sulk');
          say(verdict, false);
        } else {
          say(T.back, false);
        }
      } else {
        setModal('dark');
        requestAnimationFrame(() => { measure(); raf = requestAnimationFrame(frame); });
      }

      return () => {
        phase = 'gone';
        cancelAnimationFrame(raf);
        timers.forEach(clearTimeout); timers.clear();
        ro.disconnect();
        ctx.modal.classList.remove('krampus-dark', 'krampus-lit');
      };
    }
  });
})();
