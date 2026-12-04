/* Türchen-Baustein „strauss“: sich selbst einen Blumenstrauß binden.
   cfg: { min, max, final, shareTo } */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const D = Math.PI / 180;
  const r1 = n => Math.round(n * 10) / 10;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Farben ---------- */
  const COLORS = {
    rot:      { label: 'rot',      base: '#c9233d', light: '#e5566e', dark: '#7a0d20' },
    rosa:     { label: 'rosa',     base: '#f29bb4', light: '#ffcadb', dark: '#c25f7e' },
    weiss:    { label: 'weiß',     base: '#f3eee6', light: '#ffffff', dark: '#bfb3a4' },
    gelb:     { label: 'gelb',     base: '#f6cb3a', light: '#ffe58c', dark: '#c48d12' },
    lila:     { label: 'lila',     base: '#a57ae4', light: '#d2b6f7', dark: '#6943a9' },
    pfirsich: { label: 'pfirsich', base: '#f6ad86', light: '#ffd7c0', dark: '#c46f4a' }
  };

  /* ---------- Blütenköpfe (Mitte bei 0/0, Radius ≈ 20) ---------- */
  function rose(c) {
    let s = '';
    for (let i = 0; i < 5; i++) {
      const a = (i * 72 - 90) * D;
      s += `<circle cx="${r1(Math.cos(a) * 11)}" cy="${r1(Math.sin(a) * 11)}" r="9.5" fill="${c.base}" stroke="${c.dark}" stroke-width=".7"/>`;
    }
    s += `<circle r="12.5" fill="${c.base}"/>`;
    s += `<circle r="9.5" fill="${c.light}" opacity=".5"/>`;
    s += `<path d="M2.5,-1 C6,-6 -5,-9 -7.5,-1 C-9,6 4,10 8,3 C11,-4 5,-12 -3,-11.5" fill="none" stroke="${c.dark}" stroke-width="1.3" stroke-linecap="round"/>`;
    s += `<path d="M-1,1.5 C-3,-2 2.5,-3.5 3,0" fill="none" stroke="${c.dark}" stroke-width="1.2" stroke-linecap="round"/>`;
    return s;
  }
  function tulip(c) {
    return `<path d="M-11,-4 C-12,-14 -9,-21 -6.5,-24 C-4.5,-17 -2,-15 0,-15 C2,-15 4.5,-17 6.5,-24 C9,-21 12,-14 11,-4 C10,7 -10,7 -11,-4Z" fill="${c.base}" stroke="${c.dark}" stroke-width=".8"/>
      <path d="M-5.5,5 C-8.5,-6 -4,-19 0,-25 C4,-19 8.5,-6 5.5,5Z" fill="${c.light}" stroke="${c.dark}" stroke-width=".6" opacity=".95"/>
      <path d="M0,-21 C-1,-12 -1,-4 0,3" stroke="${c.dark}" stroke-width=".6" fill="none" opacity=".45"/>`;
  }
  function ranunculus(c) {
    let s = `<circle r="16.5" fill="${c.base}" stroke="${c.dark}" stroke-width=".8"/>`;
    for (let i = 1; i <= 5; i++) {
      const r = 16.5 - i * 2.7;
      s += `<ellipse cy="${r1(-i * .7)}" rx="${r1(r)}" ry="${r1(r * .92)}" fill="${i % 2 ? c.light : c.base}" stroke="${c.dark}" stroke-width=".55"/>`;
    }
    return s + `<circle cy="-3.8" r="2" fill="#7c9a43"/>`;
  }
  function peony(c) {
    let s = '';
    for (let i = 0; i < 9; i++) {
      const a = i * 40 * D;
      s += `<circle cx="${r1(Math.cos(a) * 14.5)}" cy="${r1(Math.sin(a) * 13.5)}" r="10" fill="${c.base}" stroke="${c.dark}" stroke-width=".6"/>`;
    }
    s += `<circle r="15" fill="${c.base}"/>`;
    for (let i = 0; i < 7; i++) {
      const a = (i * 51 + 20) * D;
      s += `<circle cx="${r1(Math.cos(a) * 7.5)}" cy="${r1(Math.sin(a) * 7)}" r="7.5" fill="${c.light}" stroke="${c.dark}" stroke-width=".5"/>`;
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * 90 + 45) * D;
      s += `<circle cx="${r1(Math.cos(a) * 3)}" cy="${r1(Math.sin(a) * 3)}" r="4.3" fill="${c.base}" stroke="${c.dark}" stroke-width=".5"/>`;
    }
    return s + `<circle cx="-1" cy="1" r="1.1" fill="#f2c94c"/><circle cx="1.6" cy="-.8" r="1" fill="#f2c94c"/>`;
  }
  function sunflower() {
    let s = '';
    for (let i = 0; i < 18; i++) s += `<ellipse cy="-15" rx="3.7" ry="9" fill="#f5bd2e" stroke="#cf8f10" stroke-width=".6" transform="rotate(${i * 20})"/>`;
    for (let i = 0; i < 18; i++) s += `<ellipse cy="-12.5" rx="3" ry="7" fill="#ffd95e" transform="rotate(${i * 20 + 10})"/>`;
    s += `<circle r="10" fill="#6b3b17"/><circle r="7.2" fill="#4a2810"/>`;
    for (let i = 0; i < 14; i++) {
      const a = i * 137.5 * D, r = 1.6 * Math.sqrt(i + 1);
      s += `<circle cx="${r1(Math.cos(a) * r)}" cy="${r1(Math.sin(a) * r)}" r=".8" fill="#8a5726"/>`;
    }
    return s;
  }
  function hellebore() {
    let s = '';
    for (let i = 0; i < 5; i++) s += `<ellipse cy="-9.5" rx="8.6" ry="10.5" fill="#f8f5ef" stroke="#d5c6da" stroke-width=".7" transform="rotate(${i * 72})"/>`;
    for (let i = 0; i < 5; i++) s += `<ellipse cy="-6" rx="4.5" ry="5.5" fill="#f1cfe0" opacity=".45" transform="rotate(${i * 72})"/>`;
    s += `<circle r="4.6" fill="#b5d36a"/>`;
    for (let i = 0; i < 14; i++) {
      const a = i * (360 / 14) * D;
      s += `<circle cx="${r1(Math.cos(a) * 6.8)}" cy="${r1(Math.sin(a) * 6.8)}" r="1" fill="#f3d64e"/>`;
    }
    return s;
  }
  function lavender() {
    const shades = ['#9a78e0', '#7f5bcc', '#b195ec'];
    const spike = () => {
      let s = '<path d="M0,-16 L0,40" stroke="#5f8a5a" stroke-width="1.4"/>';
      for (let i = 0; i < 13; i++) {
        const y = -18 + i * 3.4, side = i % 2 ? 1 : -1, k = 1 - i / 22;
        s += `<ellipse cx="${r1(side * 2.2 * k)}" cy="${r1(y)}" rx="${r1(2.5 * k)}" ry="${r1(3.4 * k)}" fill="${shades[i % 3]}" transform="rotate(${side * 25} ${r1(side * 2.2 * k)} ${r1(y)})"/>`;
      }
      return s;
    };
    return `<g transform="rotate(-11) translate(-3,4) scale(.85)">${spike()}</g><g transform="rotate(10) translate(3,5) scale(.9)">${spike()}</g><g>${spike()}</g>`;
  }
  function gypsophila() {
    let rnd = 7;
    const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    let s = '';
    for (let i = 0; i < 9; i++) {
      const x = (rand() * 2 - 1) * 19, y = -14 + rand() * 20;
      s += `<path d="M0,30 Q${r1(x * .3)},${r1(y + 18)} ${r1(x)},${r1(y)}" stroke="#7fa06c" stroke-width=".7" fill="none"/>`;
      for (let j = 0; j < 4; j++) {
        s += `<circle cx="${r1(x + (rand() * 2 - 1) * 3.4)}" cy="${r1(y + (rand() * 2 - 1) * 3.4)}" r="${r1(1.5 + rand() * .9)}" fill="#fff" opacity=".95"/>`;
      }
    }
    return s;
  }
  function eucalyptus() {
    let s = '<path d="M0,-20 Q2,8 0,40" stroke="#6d8a78" stroke-width="1.4" fill="none"/>';
    for (let i = 0; i < 7; i++) {
      const y = -19 + i * 8, side = i % 2 ? 1 : -1, r = 6 - i * .25;
      s += `<circle cx="${r1(side * (r - .5))}" cy="${y}" r="${r1(r)}" fill="#a7c1b2" stroke="#78978a" stroke-width=".6"/>`;
      s += `<circle cx="${r1(side * (r - 1.6))}" cy="${y - 1.2}" r="${r1(r * .45)}" fill="#c3d6ca" opacity=".7"/>`;
    }
    return s;
  }

  const FLOWERS = [
    { id: 'rose',          name: 'Rose',          colors: ['rot', 'rosa', 'weiss'],     head: rose, leaf: true },
    { id: 'tulpe',         name: 'Tulpe',         colors: ['gelb', 'rosa', 'lila'],     head: tulip, leaf: true },
    { id: 'ranunkel',      name: 'Ranunkel',      colors: ['pfirsich', 'rosa', 'weiss'], head: ranunculus },
    { id: 'pfingstrose',   name: 'Pfingstrose',   colors: ['rosa', 'weiss'],            head: peony, leaf: true, scale: 1.6 },
    { id: 'sonnenblume',   name: 'Sonnenblume',   head: sunflower, scale: 1.45 },
    { id: 'christrose',    name: 'Christrose',    head: hellebore, leaf: true },
    { id: 'lavendel',      name: 'Lavendel',      head: lavender, filler: true },
    { id: 'schleierkraut', name: 'Schleierkraut', head: gypsophila, filler: true },
    { id: 'eukalyptus',    name: 'Eukalyptus',    head: eucalyptus, filler: true }
  ];
  const TYPES = Object.fromEntries(FLOWERS.map(f => [f.id, f]));

  const leafPath = side => `<path d="M0,0 c${side * 5},-7 ${side * 13},-8 ${side * 19},-4 c${-side * 6},4 ${-side * 12},6 ${-side * 19},4z" fill="#4c8b53" stroke="#2f6338" stroke-width=".7"/>`;

  function preview(f, colorKey) {
    const c = COLORS[colorKey] || COLORS.weiss;
    return `<svg class="st-prev" viewBox="-30 -32 60 80" aria-hidden="true">
      ${f.filler ? '' : '<path d="M0,6 L0,48" stroke="#3f7d4b" stroke-width="2.4" stroke-linecap="round"/>'}
      ${f.leaf ? `<g transform="translate(0,28)">${leafPath(1)}</g>` : ''}
      ${f.head(c)}</svg>`;
  }

  function label(s) {
    const f = TYPES[s.type];
    return f.colors && s.color ? `${f.name} (${COLORS[s.color].label})` : f.name;
  }

  /* ---------- Strauß-Bühne ---------- */
  const T = { x: 160, y: 222 };   // dort laufen alle Stiele zusammen (unter dem Papier)

  function zigzag(x0, x1, y, n, amp) {
    let d = `M${x0},${y}`;
    for (let i = 1; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n;
      d += ` L${r1(x - (x1 - x0) / n / 2)},${r1(y - amp - (i % 3) * 2)} L${r1(x)},${y}`;
    }
    return d;
  }

  const STAGE_SVG = `
    <svg class="st-svg" viewBox="0 0 320 308" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="st-kraft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#dfb887"/><stop offset=".55" stop-color="#c8955e"/><stop offset="1" stop-color="#a5713f"/>
        </linearGradient>
        <linearGradient id="st-kraft-flap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#e9c798"/><stop offset="1" stop-color="#cf9f68"/>
        </linearGradient>
        <linearGradient id="st-kraft-in" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#8d6239"/><stop offset="1" stop-color="#5c3b1f"/>
        </linearGradient>
        <radialGradient id="st-halo-g">
          <stop offset="0" stop-color="#c38bff" stop-opacity=".38"/>
          <stop offset=".55" stop-color="#6aa8ff" stop-opacity=".12"/>
          <stop offset="1" stop-color="#6aa8ff" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="st-ribbon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#efd3ff"/><stop offset=".45" stop-color="#c38bff"/><stop offset="1" stop-color="#8a55d6"/>
        </linearGradient>
      </defs>
      <ellipse class="st-halo" cx="160" cy="110" rx="160" ry="128" fill="url(#st-halo-g)"/>
      <ellipse cx="160" cy="301" rx="34" ry="5" fill="#000" opacity=".35"/>
      <path d="M64,144 Q160,118 256,144 L180,298 L140,298Z" fill="url(#st-kraft-in)"/>
      <path d="${zigzag(58, 262, 146, 13, 9)} L180,298 L140,298Z" fill="#f4d0dc" opacity=".92"/>
      <g class="st-layer st-layer-back"></g>
      <g class="st-layer st-layer-front"></g>
      <path d="M52,150 L160,186 L268,150 L178,300 L142,300Z" fill="url(#st-kraft)" stroke="#9a673a" stroke-width=".8"/>
      <path d="M52,150 L160,186 L148,300 L142,300Z" fill="url(#st-kraft-flap)" opacity=".9"/>
      <path d="M160,186 L148,300 M98,166 L143,297 M224,165 L174,297" stroke="#8a5b31" stroke-width=".8" opacity=".35" fill="none"/>
      <path d="M52,150 L160,186 L268,150" stroke="#f3dcb8" stroke-width="1.2" opacity=".5" fill="none"/>
      <g class="st-bow">
        <path class="st-band" d="M95,215 L225,215 L222,229 L98,229Z" fill="url(#st-ribbon)"/>
        <path d="M160,222 C138,201 112,204 115,219 C118,235 142,233 160,222Z" fill="url(#st-ribbon)" stroke="#7d47c4" stroke-width="1"/>
        <path d="M160,222 C182,201 208,204 205,219 C202,235 178,233 160,222Z" fill="url(#st-ribbon)" stroke="#7d47c4" stroke-width="1"/>
        <path d="M157,226 C151,243 145,255 136,268 L146,270 C152,257 157,243 162,228Z" fill="url(#st-ribbon)" stroke="#7d47c4" stroke-width=".8"/>
        <path d="M163,226 C169,243 176,255 186,267 L176,270 C170,257 164,243 158,228Z" fill="url(#st-ribbon)" stroke="#7d47c4" stroke-width=".8"/>
        <ellipse cx="160" cy="223" rx="7.5" ry="6.5" fill="#b880f4" stroke="#7d47c4" stroke-width="1"/>
        <path d="M120,213 C128,207 136,208 142,213" stroke="#fff" stroke-width="1.2" opacity=".45" fill="none"/>
      </g>
      <g class="st-sparkles"></g>
    </svg>`;

  const CSS = `
  .w-strauss { container: strauss / size; user-select: none; -webkit-user-select: none; }
  .w-strauss .st-wrap {
    height: 100%; display: grid; gap: 10px;
    grid-template: "stage" minmax(0, 1fr) "bar" auto "picker" auto / minmax(0, 1fr);
  }
  .w-strauss.is-bound .st-wrap { grid-template: "stage" minmax(0, 1fr) "final" auto / minmax(0, 1fr); }
  .w-strauss .st-stage {
    grid-area: stage; position: relative; min-height: 0; overflow: hidden; border-radius: 18px;
    background:
      radial-gradient(70% 60% at 50% 40%, rgba(195,139,255,.12), transparent 70%),
      radial-gradient(60% 35% at 50% 100%, rgba(94,242,192,.08), transparent 70%),
      rgba(255,255,255,.025);
    border: 1px solid var(--line);
  }
  .w-strauss .st-svg { position: absolute; inset: 4% 3% 2%; width: 94%; height: 94%; display: block; overflow: visible; }
  .w-strauss .st-halo { opacity: .55; transition: opacity 1.2s; transform-box: fill-box; transform-origin: center; }
  .w-strauss.is-bound .st-halo { opacity: 1; animation: strauss-halo 4s ease-in-out infinite alternate; }
  @keyframes strauss-halo { to { transform: scale(1.06); opacity: .8; } }
  .w-strauss .st-stem { transition: transform .55s cubic-bezier(.3,1.25,.5,1); cursor: pointer; }
  .w-strauss.is-bound .st-stem { cursor: default; }
  .w-strauss .st-stem.st-out { transition: transform .3s, opacity .3s; opacity: 0; }
  .w-strauss .st-new { animation: strauss-grow .6s cubic-bezier(.2,1.35,.4,1) both; }
  @keyframes strauss-grow { from { transform: scale(.25); opacity: 0; } }
  .w-strauss .st-stem:not(.st-out):hover .st-head { filter: brightness(1.08) drop-shadow(0 0 4px rgba(255,255,255,.35)); }
  .w-strauss.is-bound .st-stem:hover .st-head { filter: none; }
  .w-strauss .st-bow { opacity: 0; transform: scale(.2) rotate(-12deg); transform-box: fill-box; transform-origin: 50% 25%;
    transition: transform .7s cubic-bezier(.2,1.5,.4,1) .15s, opacity .25s .15s; }
  .w-strauss.is-bound .st-bow { opacity: 1; transform: none; }
  .w-strauss .st-spark { transform-box: fill-box; transform-origin: center; animation: strauss-twinkle 2.4s ease-in-out infinite; }
  @keyframes strauss-twinkle { 0%, 100% { opacity: 0; transform: scale(.3); } 50% { opacity: 1; transform: scale(1); } }
  .w-strauss .st-empty {
    position: absolute; left: 50%; top: 32%; transform: translate(-50%, -50%);
    font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(1rem, 4cqmin, 1.4rem);
    color: rgba(238,241,251,.75); text-align: center; pointer-events: none; transition: opacity .3s; width: 80%;
  }
  .w-strauss .st-empty.off, .w-strauss .st-note.off { opacity: 0; }
  .w-strauss .st-note {
    position: absolute; left: 0; right: 0; bottom: 8px; text-align: center; pointer-events: none;
    font-size: .72rem; color: var(--muted); transition: opacity .4s;
  }
  .w-strauss.is-bound .st-note { opacity: 0; }

  .w-strauss .st-bar { grid-area: bar; display: flex; align-items: center; gap: 12px; padding: 0 4px; min-height: 44px; }
  .w-strauss .st-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .w-strauss .st-count { font-size: .78rem; color: var(--muted); letter-spacing: .04em; }
  .w-strauss .st-count b { color: var(--text); font-weight: 600; font-size: 1rem; margin-right: 2px; }
  .w-strauss .st-count.full b { color: var(--warm); }
  .w-strauss .st-count.bump { animation: strauss-bump .4s; }
  @keyframes strauss-bump { 30% { transform: translateX(-5px); } 70% { transform: translateX(5px); } }
  .w-strauss .st-hint { font-size: .82rem; color: var(--aurora1); line-height: 1.3; }
  .w-strauss .st-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: var(--aurora1); animation: strauss-blink 1.6s ease-in-out infinite;
  }
  @keyframes strauss-blink { 50% { opacity: .25; } }

  .w-strauss .st-btn {
    flex-shrink: 0; min-height: 42px; padding: 0 18px; border-radius: 999px; cursor: pointer;
    font: 500 .9rem 'Inter', system-ui, sans-serif; color: #fff; white-space: nowrap;
    background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    transition: background .2s, opacity .3s, transform .12s, box-shadow .3s;
  }
  .w-strauss .st-btn:hover { background: rgba(255,255,255,.24); }
  .w-strauss .st-btn:active { transform: scale(.96); }
  .w-strauss .st-btn:disabled { opacity: .35; cursor: default; }
  .w-strauss .st-btn.primary {
    color: #0b1020; font-weight: 600; border-color: transparent;
    background: linear-gradient(110deg, var(--aurora1), var(--aurora2) 55%, var(--aurora3));
  }
  .w-strauss .st-btn.primary:hover { filter: brightness(1.08); }
  .w-strauss .st-bind:not(:disabled) { animation: strauss-pulse 1.8s ease-out infinite; }
  @keyframes strauss-pulse {
    0% { box-shadow: 0 0 0 0 rgba(195,139,255,.55); }
    100% { box-shadow: 0 0 0 12px rgba(195,139,255,0); }
  }

  .w-strauss .st-picker {
    grid-area: picker; display: flex; gap: 8px; padding: 2px 2px 4px;
    overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior: contain;
  }
  .w-strauss .st-picker::-webkit-scrollbar { display: none; }
  .w-strauss .st-item {
    flex: 0 0 auto; width: 90px; min-width: 0;
    display: flex; flex-direction: column; align-items: center; gap: 2px;
    padding: 6px 4px 4px; border-radius: 14px;
    background: linear-gradient(160deg, rgba(255,255,255,.09), rgba(255,255,255,.03));
    border: 1px solid var(--line);
    transition: border-color .2s, background .2s, opacity .3s;
  }
  .w-strauss .st-item:hover { border-color: rgba(255,255,255,.3); background: linear-gradient(160deg, rgba(255,255,255,.14), rgba(255,255,255,.05)); }
  .w-strauss.is-full .st-item { opacity: .45; }
  .w-strauss .st-card {
    appearance: none; -webkit-appearance: none; background: none; border: 0; padding: 0; margin: 0;
    color: var(--text); font: inherit; cursor: pointer; width: 100%;
    display: flex; flex-direction: column; align-items: center; gap: 1px;
    -webkit-tap-highlight-color: transparent;
  }
  .w-strauss .st-prev { width: 100%; height: 60px; display: block; overflow: visible; transition: transform .25s cubic-bezier(.2,1.5,.4,1); }
  .w-strauss .st-card:hover .st-prev { transform: translateY(-2px) scale(1.04); }
  .w-strauss .st-card:active .st-prev { transform: scale(.92); }
  .w-strauss .st-name { font-size: .72rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .w-strauss .st-sw { display: flex; justify-content: center; min-height: 24px; }
  .w-strauss .st-dot {
    --s: 24px; width: var(--s); height: var(--s); padding: 5px; border: 0; background: none; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .w-strauss .st-dot i { display: block; width: 100%; height: 100%; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px rgba(0,0,0,.25); transition: box-shadow .2s; }
  .w-strauss .st-dot.on i { box-shadow: 0 0 0 2px #121831, 0 0 0 3.5px #fff; }

  .w-strauss .st-final {
    grid-area: final; display: none; flex-direction: column; justify-content: center; gap: 10px;
    padding: 2px 4px; min-height: 0;
  }
  .w-strauss.is-bound .st-picker, .w-strauss.is-bound .st-bar { display: none; }
  .w-strauss.is-bound .st-final { display: flex; animation: strauss-in .6s .4s both; }
  @keyframes strauss-in { from { opacity: 0; transform: translateY(10px); } }
  .w-strauss .st-final-text {
    font-family: 'Fraunces', serif; font-style: italic; color: var(--warm);
    font-size: clamp(1.05rem, 4.2cqmin, 1.7rem); line-height: 1.25;
  }
  .w-strauss .st-list { list-style: none; display: flex; flex-wrap: wrap; gap: 4px 6px; margin: 0; padding: 0; }
  .w-strauss .st-list li {
    font-family: 'Caveat', cursive; font-size: clamp(1.05rem, 3.6cqmin, 1.45rem); line-height: 1.25;
    padding: 0 10px; border-radius: 999px; background: rgba(255,255,255,.06); border: 1px solid var(--line);
  }
  .w-strauss .st-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .w-strauss .st-actions .st-btn { padding: 0 15px; font-size: .86rem; }

  /* breit: Blumen links, Strauß rechts */
  @container strauss (min-aspect-ratio: 21/20) {
    .w-strauss .st-wrap { gap: 12px 18px; grid-template: "picker stage" minmax(0, 1fr) "picker bar" auto / minmax(0, .95fr) minmax(0, 1.05fr); }
    .w-strauss.is-bound .st-wrap { grid-template: "final stage" minmax(0, 1fr) / minmax(0, .8fr) minmax(0, 1.2fr); }
    .w-strauss .st-picker {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-content: center;
      gap: clamp(5px, 1.2cqmin, 10px); overflow: hidden auto; padding: 2px;
    }
    .w-strauss .st-item { width: auto; padding: clamp(3px, 1cqh, 10px) 3px clamp(2px, .6cqh, 6px); }
    .w-strauss .st-prev { height: clamp(40px, 11cqh, 96px); }
    .w-strauss .st-dot { --s: clamp(20px, 6.2cqmin, 28px); padding: clamp(4px, 1.2cqmin, 6px); }
    .w-strauss .st-final { padding: 0 6px; gap: clamp(10px, 2.4cqh, 18px); }
  }
  @container strauss (min-aspect-ratio: 21/20) and (max-height: 420px) {
    .w-strauss.is-bound .st-wrap { grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); }
    .w-strauss .st-final { gap: 7px; overflow-y: auto; scrollbar-width: none; }
    .w-strauss .st-final-text { font-size: 1rem; }
    .w-strauss .st-list { gap: 3px 4px; }
    .w-strauss .st-list li { font-size: .98rem; padding: 0 7px; line-height: 1.2; }
    .w-strauss .st-actions .st-btn { min-height: 36px; padding: 0 11px; font-size: .78rem; }
    .w-strauss .st-name { font-size: .66rem; }
    .w-strauss .st-bar { min-height: 40px; gap: 8px; }
    .w-strauss .st-hint { font-size: .74rem; }
    .w-strauss .st-btn { min-height: 38px; padding: 0 14px; font-size: .82rem; }
  }
  `;

  registerWidget('strauss', {
    css: CSS,
    icon: '💐',

    build(el, ctx) {
      const cfg = Object.assign({ min: 5, max: 12, final: 'Diesen Strauß bekommst du – in echt. 💐', shareTo: 'Tobsimaus' }, ctx.cfg || {});
      const MIN = Math.max(1, cfg.min | 0), MAX = Math.max(MIN, cfg.max | 0);
      const st = ctx.state;
      const stems = (Array.isArray(st.stems) ? st.stems : []).filter(s => TYPES[s.type]).slice(0, MAX);
      st.stems = stems;
      const choice = Object.fromEntries(FLOWERS.map(f => [f.id, f.colors ? f.colors[0] : null]));
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };

      el.innerHTML = `<div class="st-wrap">
        <div class="st-stage">
          ${STAGE_SVG}
          <div class="st-empty">Such dir deine Blumen aus 🌷</div>
          <div class="st-note off">Antippen nimmt eine Blume wieder raus</div>
        </div>
        <div class="st-bar">
          <div class="st-info">
            <div class="st-count"><b>0</b> / ${MAX} Blumen</div>
            <div class="st-hint"></div>
          </div>
          <button class="st-btn primary st-bind" type="button" disabled>Strauß binden 🎀</button>
        </div>
        <div class="st-picker" role="list">
          ${FLOWERS.map(f => `
            <div class="st-item" role="listitem" data-type="${f.id}">
              <button class="st-card" type="button" aria-label="${esc(f.name)} in den Strauß stecken">
                ${preview(f, choice[f.id])}
                <span class="st-name">${esc(f.name)}</span>
              </button>
              <div class="st-sw">${(f.colors || []).map(k => `
                <button class="st-dot${k === choice[f.id] ? ' on' : ''}" type="button" data-color="${k}" style="--c:${COLORS[k].base}" aria-label="${esc(f.name)} in ${COLORS[k].label}"><i></i></button>`).join('')}
              </div>
            </div>`).join('')}
        </div>
        <div class="st-final">
          <p class="st-final-text">${esc(cfg.final)}</p>
          <ul class="st-list"></ul>
          <div class="st-actions">
            <button class="st-btn primary st-share" type="button">An ${esc(cfg.shareTo)} schicken 💌</button>
            <button class="st-btn st-redo" type="button">Neu binden</button>
          </div>
        </div>
      </div>`;

      const $ = s => el.querySelector(s);
      const svg = $('.st-svg');
      const layers = { back: $('.st-layer-back'), front: $('.st-layer-front') };
      const nodes = new Map();
      const countEl = $('.st-count'), hintEl = $('.st-hint'), bindBtn = $('.st-bind'), emptyEl = $('.st-empty'), noteEl = $('.st-note');
      let removedOnce = false;

      /* ---- kleine Geräusche ---- */
      function blip(freq = 620, vol = .07) {
        const a = ctx.audio && ctx.audio();
        if (!a) return;
        const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, t);
        o.frequency.exponentialRampToValueAtTime(freq * 1.7, t + .09);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + .012);
        g.gain.exponentialRampToValueAtTime(.0001, t + .2);
        o.connect(g).connect(a.destination);
        o.start(t); o.stop(t + .22);
      }
      function chime() {
        const a = ctx.audio && ctx.audio();
        if (!a) return;
        [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
          const t = a.currentTime + i * .09, o = a.createOscillator(), g = a.createGain();
          o.type = 'triangle'; o.frequency.value = f;
          g.gain.setValueAtTime(.0001, t);
          g.gain.exponentialRampToValueAtTime(.05, t + .015);
          g.gain.exponentialRampToValueAtTime(.0001, t + .9);
          o.connect(g).connect(a.destination);
          o.start(t); o.stop(t + 1);
        });
      }

      /* ---- Anordnung: hintere (längere) und vordere Reihe, jeweils gefächert ---- */
      function layout() {
        for (const row of ['back', 'front']) {
          const list = stems.filter(s => s.row === row).sort((a, b) => a.key - b.key);
          const k = list.length;
          const R = (row === 'back' ? 166 : 124) + Math.round(extra * .8);
          const fit = 2 * Math.asin(Math.min(1, 118 / R)) / D;   // Köpfe sollen nicht über den Rand ragen
          const spread = Math.min(row === 'back' ? 74 : 98, fit, (row === 'back' ? 17 : 22) * (k - 1));
          list.forEach((s, i) => {
            s.angle = (k === 1 ? 0 : -spread / 2 + spread * i / (k - 1)) + (s.jit || 0);
          });
        }
      }
      let extra = 0;   // zusätzliche Stiellänge, wenn die Bühne hochkant ist
      const radius = s => (s.row === 'back' ? 166 : 124) + (s.dr || 0) + Math.round(extra * .8);
      const tf = s => `translate(${T.x}px, ${T.y}px) rotate(${r1(s.angle)}deg)`;

      function stemInner(s) {
        const f = TYPES[s.type], c = COLORS[s.color] || COLORS.weiss, R = radius(s);
        let g = '';
        if (!f.filler) g += `<path d="M0,44 L0,${r1(-R + 6)}" stroke="#3f7d4b" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;
        else g += `<path d="M0,44 L0,${r1(-R + 34)}" stroke="#55804f" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;
        if (f.leaf) g += `<g transform="translate(0,${r1(-R * .5)})">${leafPath(s.side || 1)}</g>`;
        g += `<g class="st-head" data-r="${r1(R)}">${f.head(c)}</g>`;
        return g;
      }
      function headTf(s) {
        const f = TYPES[s.type];
        return `translate(0,${r1(-radius(s))}) rotate(${r1(-s.angle * .35)}) scale(${f.scale || (f.filler ? 1.3 : 1.5)})`;
      }

      function render(newId) {
        layout();
        for (const [id, g] of nodes) {
          if (!stems.some(s => s.id === id)) { g.remove(); nodes.delete(id); }
        }
        for (const row of ['back', 'front']) {
          const list = stems.filter(s => s.row === row).sort((a, b) => a.key - b.key);
          let prev = null;
          for (const s of list) {
            let g = nodes.get(s.id);
            if (!g) {
              g = document.createElementNS(NS, 'g');
              g.setAttribute('class', 'st-stem');
              g.setAttribute('role', 'button');
              g.setAttribute('aria-label', `${label(s)} herausnehmen`);
              g.dataset.id = s.id;
              g.innerHTML = `<g class="st-in${s.id === newId && !ctx.reduced ? ' st-new' : ''}">${stemInner(s)}</g>`;
              g.style.transition = 'none';
              g.style.transform = tf(s);
              nodes.set(s.id, g);
            }
            const want = prev ? prev.nextSibling : layers[row].firstChild;
            if (g !== want) layers[row].insertBefore(g, want);
            g.style.transform = tf(s);
            g.querySelector('.st-head').setAttribute('transform', headTf(s));
            prev = g;
          }
        }
        // neue Knoten sofort an ihrem Platz, danach wieder mit Übergang
        requestAnimationFrame(() => nodes.forEach(g => { if (g.style.transition) g.style.transition = ''; }));
        updateUi();
      }

      function updateUi() {
        const n = stems.length;
        countEl.innerHTML = `<b>${n}</b> / ${MAX} Blumen`;
        countEl.classList.toggle('full', n >= MAX);
        el.classList.toggle('is-full', n >= MAX);
        bindBtn.disabled = n < MIN;
        emptyEl.classList.toggle('off', n > 0);
        hintEl.textContent =
          n === 0 ? 'Tipp eine Blume an' :
          n < MIN ? `Noch ${MIN - n} ${MIN - n === 1 ? 'Blume' : 'Blumen'} bis zum Binden` :
          n >= MAX ? 'Voll – jetzt binden 🎀' :
          'Fertig? Dann binden 🎀';
        noteEl.classList.toggle('off', n === 0 || removedOnce);
      }

      function persist() { st.stems = stems; ctx.save(); }

      function addStem(type) {
        if (st.bound) return;
        if (stems.length >= MAX) {
          ctx.toast('Mehr passt nicht in den Strauß 😄');
          countEl.classList.remove('bump'); void countEl.offsetWidth; countEl.classList.add('bump');
          return;
        }
        const f = TYPES[type];
        const nb = stems.filter(s => s.row === 'back').length, nf = stems.length - nb;
        const row = f.filler ? 'back' : nb <= nf ? 'back' : 'front';
        const s = {
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          type, color: choice[type], row,
          key: Math.random(), dr: Math.round((Math.random() * 2 - 1) * 8),
          jit: Math.round((Math.random() * 2 - 1) * 30) / 10, side: Math.random() < .5 ? -1 : 1
        };
        stems.push(s);
        persist();
        render(s.id);
        blip(560 + Math.random() * 160);
      }

      function removeStem(id) {
        if (st.bound) return;
        const g = nodes.get(id);
        const i = stems.findIndex(s => s.id === id);
        if (i < 0) return;
        stems.splice(i, 1);
        removedOnce = true;
        persist();
        blip(420, .05);
        if (g) {
          nodes.delete(id);
          g.classList.add('st-out');
          g.style.transform += ' scale(.6)';
          later(() => g.remove(), 320);
        }
        render();
      }

      /* ---- Auswahl ---- */
      el.querySelectorAll('.st-item').forEach(item => {
        const type = item.dataset.type, f = TYPES[type];
        item.querySelector('.st-card').addEventListener('click', () => addStem(type));
        item.querySelectorAll('.st-dot').forEach(dot => dot.addEventListener('click', () => {
          choice[type] = dot.dataset.color;
          item.querySelectorAll('.st-dot').forEach(d => d.classList.toggle('on', d === dot));
          const old = item.querySelector('.st-prev');
          old.outerHTML = preview(f, choice[type]);
          blip(880, .03);
        }));
      });

      svg.addEventListener('click', e => {
        const g = e.target.closest && e.target.closest('.st-stem');
        if (g && !g.classList.contains('st-out')) removeStem(g.dataset.id);
      });

      /* ---- Binden ---- */
      function summary() {
        const groups = [];
        for (const s of stems) {
          const name = label(s);
          const g = groups.find(x => x.name === name);
          if (g) g.n++; else groups.push({ name, n: 1 });
        }
        return groups;
      }
      function sparkles(on) {
        const host = $('.st-sparkles');
        host.innerHTML = '';
        if (!on || ctx.reduced) return;
        const pts = [[40, 64], [282, 52], [30, 150], [292, 136], [160, 6], [86, 20], [236, 16], [298, 214], [20, 220], [118, 86]];
        host.innerHTML = pts.map(([x, y0], i) => { const y = y0 < 150 ? Math.round(y0 - extra * .8) : y0; return 
          `<path class="st-spark" d="M${x},${y - 7} Q${x + 1},${y - 1} ${x + 7},${y} Q${x + 1},${y + 1} ${x},${y + 7} Q${x - 1},${y + 1} ${x - 7},${y} Q${x - 1},${y - 1} ${x},${y - 7}Z"
             fill="${['#fff', '#5ef2c0', '#c38bff', '#ffb38a'][i % 4]}" style="animation-delay:${(i * .37) % 2.4}s"/>`; }).join('');
      }
      function showBound(celebrate) {
        el.classList.add('is-bound');
        $('.st-list').innerHTML = summary().map(g => `<li>${g.n}× ${esc(g.name)}</li>`).join('');
        sparkles(true);
        if (celebrate) {
          chime();
          later(() => ctx.confetti($('.st-stage')), 450);
        }
      }
      bindBtn.addEventListener('click', () => {
        if (stems.length < MIN) return;
        st.bound = true; persist();
        showBound(true);
      });
      $('.st-redo').addEventListener('click', () => {
        st.bound = false; persist();
        el.classList.remove('is-bound');
        sparkles(false);
        updateUi();
      });

      /* ---- Teilen: so erfährt Tobsimaus, welche Blumen er kaufen muss ---- */
      function shareText() {
        return '💐 Mein Strauß aus dem Adventskalender:\n' +
          summary().map(g => `• ${g.n}× ${g.name}`).join('\n') +
          '\n\nBitte genau so binden 😘';
      }
      function legacyCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch {}
        ta.remove();
        return ok;
      }
      $('.st-share').addEventListener('click', async () => {
        const text = shareText();
        if (navigator.share) {
          try { await navigator.share({ title: 'Mein Strauß 💐', text }); return; }
          catch (err) { if (err && err.name === 'AbortError') return; }
        }
        let ok = false;
        try { await navigator.clipboard.writeText(text); ok = true; } catch { ok = legacyCopy(text); }
        ctx.toast(ok ? `Liste kopiert – schick sie ${cfg.shareTo} 😉` : 'Mach einfach einen Screenshot für ' + cfg.shareTo + ' 😉');
      });

      /* hochkante Bühne: Stiele länger machen, damit der Strauß den Platz nutzt */
      const stage = $('.st-stage'), halo = $('.st-halo');
      function fitStage() {
        const w = stage.clientWidth, h = stage.clientHeight;
        if (!w || !h) return;
        const want = Math.max(0, Math.min(80, Math.round((320 * h / w - 308) / 10) * 10));
        if (want === extra && svg.dataset.fit) return;
        extra = want;
        svg.dataset.fit = '1';
        svg.setAttribute('viewBox', `0 ${-extra} 320 ${308 + extra}`);
        halo.setAttribute('cy', String(110 - extra * .7));
        halo.setAttribute('ry', String(128 + extra * .5));
        nodes.forEach(g => g.remove()); nodes.clear();
        render();
        if (el.classList.contains('is-bound')) sparkles(true);
      }
      const ro = new ResizeObserver(fitStage);
      ro.observe(stage);
      fitStage();
      if (!svg.dataset.fit) render();
      if (st.bound && stems.length >= MIN) showBound(false);
      else if (st.bound) { st.bound = false; persist(); }

      return () => { ro.disconnect(); timers.forEach(clearTimeout); timers.clear(); };
    }
  });
})();
