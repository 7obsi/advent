/* =====================================================================
   Türchen-Baustein „herbarium“ – ein Büchlein mit gepressten Blumen.
   Versteckt: Seite lang drücken (oder Handy steil nach oben kippen)
   = gegen das Licht halten → ein Wasserzeichen im Papier wird sichtbar.
   Alle Wasserzeichen zusammen ergeben einen Satz.
   cfg: { pages: [ { flower, name, meaning, text, secret } ] }
        flower: rose · vergissmeinnicht · lavendel · edelweiss · christrose
   ===================================================================== */
(() => {
  const r = n => Math.round(n * 10) / 10;

  /* ---------- kleine Zeichen-Helfer (SVG, viewBox 0 0 200 260) ---------- */
  // Blütenblatt: Ansatz bei (cx|cy), zeigt in Richtung ang (Grad, 0 = nach oben)
  function petal(cx, cy, len, w, ang, attrs) {
    const d = `M0 0C${r(w)} ${r(-len * .2)} ${r(w * 1.05)} ${r(-len * .78)} ${r(w * .25)} ${r(-len * .98)}` +
      `Q0 ${r(-len * 1.04)} ${r(-w * .25)} ${r(-len * .98)}C${r(-w * 1.05)} ${r(-len * .78)} ${r(-w)} ${r(-len * .2)} 0 0Z`;
    return `<path d="${d}" transform="translate(${r(cx)} ${r(cy)}) rotate(${r(ang)})" ${attrs}/>`;
  }
  function leaf(x, y, len, w, ang, fill, vein = 'rgba(55,48,20,.32)') {
    const d = `M0 0C${r(w)} ${r(-len * .25)} ${r(w * .9)} ${r(-len * .7)} 0 ${r(-len)}C${r(-w * .9)} ${r(-len * .7)} ${r(-w)} ${r(-len * .25)} 0 0Z`;
    let v = `<path d="M0 0L0 ${r(-len * .94)}" stroke="${vein}" stroke-width=".8" fill="none"/>`;
    if (w > 4) for (let k = 1; k <= 3; k++) {
      const yy = -len * k / 4.3;
      v += `<path d="M0 ${r(yy)}l${r(w * .55)} ${r(-len * .13)}M0 ${r(yy)}l${r(-w * .55)} ${r(-len * .13)}" stroke="${vein}" stroke-width=".55" fill="none"/>`;
    }
    return `<g transform="translate(${r(x)} ${r(y)}) rotate(${r(ang)})"><path d="${d}" fill="${fill}"/>${v}</g>`;
  }
  // Klebestreifen mit gezackten Enden
  function tape(x, y, w, h, rot) {
    let d = `M${r(-w / 2)} ${r(-h / 2)}L${r(w / 2)} ${r(-h / 2)}`;
    const n = 6;
    for (let i = 1; i <= n; i++) d += `L${r(w / 2 + (i % 2 ? 1.6 : 0))} ${r(-h / 2 + h * i / n)}`;
    d += `L${r(-w / 2)} ${r(h / 2)}`;
    for (let i = n - 1; i >= 0; i--) d += `L${r(-w / 2 - (i % 2 ? 1.6 : 0))} ${r(-h / 2 + h * i / n)}`;
    return `<path class="hb-tape" d="${d}Z" transform="translate(${x} ${y}) rotate(${rot})" fill="rgba(240,231,205,.8)" stroke="rgba(150,128,88,.22)" stroke-width=".6"/>`;
  }
  const stem = (d, color, w) => `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  // Punkt & Richtung auf einer quadratischen Kurve
  const qpt = (a, c, b, t) => ({
    x: (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
    y: (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
    dx: 2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]),
    dy: 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1])
  });

  function defs(p) {
    const rg = (id, stops, cy = 1, rr = 1.05) =>
      `<radialGradient id="${p}-${id}" cx=".5" cy="${cy}" r="${rr}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
    return rg('r1', [[0, '#6e1a2e'], [.55, '#9e2f47'], [1, '#c8606f']]) +
      rg('r2', [[0, '#5e1426'], [.6, '#8f2840'], [1, '#b84d62']]) +
      rg('r3', [[0, '#4c0f1f'], [1, '#a03a52']]) +
      rg('ed', [[0, '#c6caB4'], [.5, '#e9e8df'], [1, '#f8f7f1']]) +
      rg('ch', [[0, '#c3cf8e'], [.25, '#ecebd3'], [.72, '#f9f3ee'], [1, '#ecc6d0']]);
  }

  /* ---------- die gepressten Blumen ---------- */
  const FLOWERS = {
    rose(p) {
      let s = stem('M104 118C103 160 94 205 80 252', '#6b7444', 3.4);
      [[101, 140, 1], [97, 172, -1], [89, 207, 1], [84, 230, -1]]
        .forEach(([x, y, d]) => { s += `<path d="M${x} ${y}l${d * 6} -3l${-d * 5} 6z" fill="#6d5c3b"/>`; });
      s += stem('M100 164Q116 157 128 146', '#6b7444', 1.6) +
        leaf(128, 146, 28, 10, 55, '#7c8a50') + leaf(117, 153, 22, 8, 12, '#6f7e47') + leaf(117, 153, 22, 8, 102, '#7c8a50');
      s += stem('M92 204Q76 200 62 190', '#6b7444', 1.6) +
        leaf(62, 190, 28, 10, -60, '#7c8a50') + leaf(73, 197, 22, 8, -18, '#6f7e47') + leaf(73, 197, 22, 8, -106, '#7c8a50');
      for (const a of [-150, -84, -22, 44, 108, 170]) s += petal(104, 86, 46, 6, a, 'fill="#6a7843"');
      for (let k = 0; k < 7; k++) s += petal(104, 86, 40, 25, k * 51.4 + 8, `fill="url(#${p}-r1)" stroke="#6d1c30" stroke-width=".6" stroke-opacity=".45"`);
      for (let k = 0; k < 6; k++) s += petal(104, 86, 29, 19, k * 60 + 30, `fill="url(#${p}-r2)" stroke="#5a1426" stroke-width=".5" stroke-opacity=".4"`);
      for (let k = 0; k < 5; k++) s += petal(104, 86, 18, 12, k * 72 + 12, `fill="url(#${p}-r3)"`);
      s += `<path d="M104 86m-6 0a6 6 0 1 1 6 6a3.6 3.6 0 1 1 -3 -4.2" stroke="#4a0f1e" stroke-width="1.2" fill="none" opacity=".65"/>`;
      return s + tape(92, 200, 30, 10, -25) + tape(130, 152, 22, 8, 32);
    },

    vergissmeinnicht() {
      const fl = (x, y, sc) => {
        let s = '';
        for (let k = 0; k < 5; k++) {
          const a = (k * 72 + 18) * Math.PI / 180;
          s += `<circle cx="${r(x + Math.sin(a) * 4.5 * sc)}" cy="${r(y - Math.cos(a) * 4.5 * sc)}" r="${r(3.9 * sc)}" fill="#86a9de" stroke="#5f86c4" stroke-width=".5"/>`;
        }
        return s + `<circle cx="${r(x)}" cy="${r(y)}" r="${r(2.3 * sc)}" fill="#fff3cc"/><circle cx="${r(x)}" cy="${r(y)}" r="${r(1.1 * sc)}" fill="#e3ad3f"/>`;
      };
      const cluster = (cx, cy, rot) => {
        const R = rot * Math.PI / 180, c = Math.cos(R), sn = Math.sin(R);
        const at = (dx, dy) => [cx + dx * c - dy * sn, cy + dx * sn + dy * c];
        let s = '';
        [[10, -17, '#c7a0d2'], [15, -10, '#a8b6e6'], [-3, -21, '#d2a6cf']]
          .forEach(([dx, dy, col]) => { const [x, y] = at(dx, dy); s += `<circle cx="${r(x)}" cy="${r(y)}" r="2.3" fill="${col}"/>`; });
        [[-12, 4, .85], [3, -14, .8], [-8, -7, .9], [9, -5, .95], [0, 0, 1]]
          .forEach(([dx, dy, sc]) => { const [x, y] = at(dx, dy); s += fl(x, y, sc); });
        return s;
      };
      let s = stem('M98 254C96 200 104 150 108 96C110 76 106 62 100 54', '#7d8f55', 2.2) +
        stem('M106 122C118 110 130 100 140 88', '#7d8f55', 1.6) +
        stem('M104 152C90 140 80 128 70 114', '#7d8f55', 1.6) +
        stem('M108 98C116 86 124 76 128 64', '#7d8f55', 1.4);
      s += leaf(97, 200, 34, 8, -38, '#8a9a5e') + leaf(100, 176, 30, 7, 32, '#7f9055') + leaf(100, 232, 30, 7, 26, '#8a9a5e') + leaf(103, 140, 24, 6, -30, '#7f9055');
      s += cluster(100, 52, -10) + cluster(141, 86, 30) + cluster(69, 112, -40) + cluster(128, 61, 15);
      return s + tape(100, 214, 30, 10, 8) + tape(76, 124, 22, 8, -34);
    },

    lavendel() {
      const stems = [[[100, 250], [92, 150], [72, 38]], [[100, 250], [102, 140], [106, 26]], [[100, 250], [112, 150], [138, 46]]];
      const cols = ['#8a76c2', '#7461ad', '#9d8bd3'];
      let s = '';
      stems.forEach(([a, c, b]) => { s += stem(`M${a}Q${c} ${b}`, '#7f8c5c', 1.8); });
      s += leaf(98, 236, 44, 3.4, -18, '#8e9a6c') + leaf(102, 236, 44, 3.4, 14, '#8e9a6c') + leaf(100, 240, 36, 3, -3, '#86925f');
      stems.forEach(([a, c, b], si) => {
        let n = 0;
        for (let t = .55; t <= .99; t += .043, n++) {
          const q = qpt(a, c, b, t), ang = Math.atan2(q.dy, q.dx) * 180 / Math.PI + 90;
          const sc = 1.05 - (t - .55) * .9, len = Math.hypot(q.dx, q.dy);
          const nx = -q.dy / len, ny = q.dx / len;
          for (const side of [-1, 1]) {
            s += `<ellipse cx="${r(q.x + nx * 3 * side * sc)}" cy="${r(q.y + ny * 3 * side * sc)}" rx="${r(2.5 * sc)}" ry="${r(4.6 * sc)}"` +
              ` transform="rotate(${r(ang + side * 24)} ${r(q.x + nx * 3 * side * sc)} ${r(q.y + ny * 3 * side * sc)})" fill="${cols[(n + si + (side > 0)) % 3]}"/>`;
          }
        }
      });
      s += stem('M90 206h20', '#a98656', 2) +
        `<path d="M100 206c-8 -10 -17 -2 -8 4M100 206c8 -10 17 -2 8 4M100 206l-6 13M100 206l5 14" stroke="#a98656" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
      return s + tape(100, 232, 38, 11, -4);
    },

    edelweiss(p) {
      const flower = (x, y, sc) => {
        let s = `<g transform="translate(${x} ${y}) scale(${sc})">`;
        for (let k = 0; k < 11; k++) {
          const len = 30 + ((k * 37) % 9), a = k * 32.7 + ((k * 13) % 7) - 3;
          s += petal(0, 0, len, 8.5, a, `fill="url(#${p}-ed)" stroke="#a6aa94" stroke-width=".7"`);
        }
        [[0, 0], ...Array.from({ length: 6 }, (_, k) => [Math.sin(k * 1.047) * 7.5, -Math.cos(k * 1.047) * 7.5])]
          .forEach(([cx, cy]) => {
            s += `<circle cx="${r(cx)}" cy="${r(cy)}" r="4.6" fill="#dad1a0" stroke="#b3a76c" stroke-width=".5"/>`;
            for (let d = 0; d < 5; d++) s += `<circle cx="${r(cx + Math.sin(d * 1.26) * 2)}" cy="${r(cy - Math.cos(d * 1.26) * 2)}" r=".7" fill="#a2945a"/>`;
          });
        return s + '</g>';
      };
      let s = stem('M100 96C98 150 94 200 90 254', '#9ba486', 2.8) +
        stem('M98 152C118 148 134 144 148 140', '#9ba486', 2) +
        stem('M97 172C80 158 68 144 60 130', '#9ba486', 1.8);
      s += leaf(94, 214, 40, 6, -40, '#c7cbb5') + leaf(95, 196, 36, 5.5, 36, '#c2c6ae') + leaf(91, 236, 34, 5, -18, '#bcc0a6');
      s += flower(60, 128, .45) + flower(148, 140, .62) + flower(100, 88, 1);
      return s + tape(92, 222, 30, 10, 14) + tape(126, 146, 20, 8, 72);
    },

    christrose(p) {
      let s = stem('M102 104C104 160 108 210 104 254', '#6f7a4a', 3) +
        stem('M104 182C120 174 138 166 150 160', '#6f7a4a', 1.8) +
        stem('M103 214Q88 210 74 206', '#5f7048', 2);
      [-95, -68, -42, -16, 10, 36, 62].forEach((a, k) => {
        s += leaf(74, 206, 36 - Math.abs(k - 3) * 3.5, 7, a, k % 2 ? '#4c6643' : '#56704a', 'rgba(25,35,15,.35)');
      });
      s += petal(150, 160, 14, 5, -40, 'fill="#7c8a52"') + petal(150, 160, 14, 5, 40, 'fill="#7c8a52"');
      for (const a of [-14, 14, 0]) s += petal(150, 160, 21, 8.5, a, `fill="url(#${p}-ch)" stroke="#cbaab2" stroke-width=".6"`);
      for (let k = 0; k < 5; k++) {
        const a = k * 72 - 8;
        s += petal(100, 92, 46, 30, a, `fill="url(#${p}-ch)" stroke="#c9a8b0" stroke-width=".7"`);
        s += `<path d="M0 -8L0 -38M0 -10Q8 -24 6 -36M0 -10Q-8 -24 -6 -36" transform="translate(100 92) rotate(${a})" stroke="rgba(176,140,150,.38)" stroke-width=".6" fill="none"/>`;
      }
      s += '<circle cx="100" cy="92" r="9" fill="#b9c47d"/>';
      for (let k = 0; k < 18; k++) {
        const a = k * 20 * Math.PI / 180, a2 = a + .08, rr = 15 + (k % 3);
        s += `<path d="M${r(100 + Math.sin(a) * 7)} ${r(92 - Math.cos(a) * 7)}L${r(100 + Math.sin(a2) * rr)} ${r(92 - Math.cos(a2) * rr)}" stroke="#d6bf58" stroke-width=".8"/>` +
          `<circle cx="${r(100 + Math.sin(a2) * rr)}" cy="${r(92 - Math.cos(a2) * rr)}" r="1.6" fill="#e6c544"/>`;
      }
      return s + tape(104, 230, 32, 10, -10) + tape(84, 208, 22, 8, 40);
    }
  };

  const flowerSVG = (kind, p = 'hb', cls = 'hb-svg') =>
    `<svg class="${cls}" viewBox="0 0 200 260" aria-hidden="true">${(FLOWERS[kind] || FLOWERS.rose)(p)}</svg>`;

  // „Lieblings-“ + „blume.“ → „Lieblingsblume.“
  const joinWords = words => words.reduce((s, w) => s.endsWith('-') ? s.slice(0, -1) + w : (s ? s + ' ' + w : w), '');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const DEFAULT_PAGES = [
    { flower: 'rose', name: 'Rose', meaning: 'Liebe', text: 'Für jeden Tag, an dem ich mich neu in dich verliebe.', secret: 'Du' },
    { flower: 'vergissmeinnicht', name: 'Vergissmeinnicht', meaning: 'Erinnerung', text: 'Damit du nie vergisst, wie gern ich dich hab.', secret: 'bist' },
    { flower: 'lavendel', name: 'Lavendel', meaning: 'Ruhe', text: 'Für die ruhigen Momente mit dir.', secret: 'meine' },
    { flower: 'edelweiss', name: 'Edelweiß', meaning: 'Mut', text: 'Für alle Abenteuer, die noch kommen.', secret: 'Lieblings-' },
    { flower: 'christrose', name: 'Christrose', meaning: 'Hoffnung', text: 'Sie blüht sogar im Schnee.', secret: 'blume.' }
  ];

  const NOISE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .42  0 0 0 0 .3  0 0 0 0 .16  0 0 0 .11 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

  const CSS = `
  .w-herbarium { container: herbarium / size; overflow: hidden; display: flex; flex-direction: column; align-items: center; user-select: none; -webkit-user-select: none; }
  .w-herbarium .hb-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
  .w-herbarium .hb-stage { flex: 1; min-height: 0; width: 100%; display: flex; align-items: center; justify-content: center; }

  .w-herbarium .hb-book {
    position: relative; padding: calc(var(--pw) * .03);
    border-radius: calc(var(--pw) * .035);
    background: linear-gradient(135deg, #6a4233, #3b241c 60%, #2e1b15);
    box-shadow: 0 22px 50px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.07), inset 0 0 calc(var(--pw) * .05) rgba(0,0,0,.45);
    transition: box-shadow .6s;
  }
  .w-herbarium .hb-book.glow {
    box-shadow: 0 22px 50px rgba(0,0,0,.55), 0 0 calc(var(--pw) * .14) calc(var(--pw) * .02) rgba(255,206,122,.4), inset 0 0 0 1px rgba(255,255,255,.07);
  }
  .w-herbarium .hb-pages {
    position: relative; width: var(--pw); height: var(--ph);
    perspective: calc(var(--pw) * 3.4);
    touch-action: none; -webkit-touch-callout: none; cursor: grab;
    box-shadow: 0 1px 0 #e7dcc2, 0 2px 0 #cdbf9f, 0 3px 0 #e7dcc2, 0 4px 0 #c2b391, 0 5px 0 #ded2b5;
  }
  .w-herbarium .hb-pages.spread { width: calc(var(--pw) * 2); }
  .w-herbarium .hb-slot { position: absolute; top: 0; width: var(--pw); height: var(--ph); }
  .w-herbarium .hb-slot.r { left: var(--pw); }
  .w-herbarium .hb-spine {
    position: absolute; z-index: 2; top: 0; bottom: 0; left: calc(var(--pw) * .94); width: calc(var(--pw) * .12); pointer-events: none;
    background: linear-gradient(90deg, transparent, rgba(90,62,30,.22) 48%, rgba(60,40,20,.3) 50%, rgba(90,62,30,.22) 52%, transparent);
  }

  /* ----- eine Seite ----- */
  .w-herbarium .hb-page {
    position: absolute; inset: 0; overflow: hidden;
    display: flex; flex-direction: column; padding: 8% 9% 8.5%;
    font-size: calc(var(--pw) / 19); color: #3d2d26;
    background: ${NOISE}, radial-gradient(130% 100% at 50% 35%, #f8f1df 0%, #f0e5ca 62%, #e1cfa8 100%);
  }
  .w-herbarium .hb-page::before {
    content: ''; position: absolute; inset: 0; z-index: 0; opacity: 0; transition: opacity .55s;
    background: radial-gradient(circle at 50% 40%, rgba(255,252,238,.97) 0%, rgba(255,234,178,.93) 36%, rgba(245,203,124,.9) 78%, rgba(226,166,88,.95) 100%);
  }
  .w-herbarium .hb-page::after { content: ''; position: absolute; inset: 0; z-index: 4; pointer-events: none; }
  .w-herbarium .hb-page.l::after { background: linear-gradient(90deg, transparent 84%, rgba(110,78,40,.2)); }
  .w-herbarium .hb-page.r::after { background: linear-gradient(270deg, transparent 84%, rgba(110,78,40,.2)); }
  .w-herbarium .hb-page.s::after { background: linear-gradient(90deg, rgba(110,78,40,.22), transparent 9%); }
  .w-herbarium .hb-page.pressing::before { opacity: .32; transition: opacity .42s linear; }
  .w-herbarium .hb-page.lit::before { opacity: 1; }

  .w-herbarium .hb-art { position: relative; z-index: 2; flex: 1 1 0; min-height: 0; display: flex; justify-content: center; }
  .w-herbarium .hb-svg {
    width: 100%; height: 100%; overflow: visible;
    filter: drop-shadow(0 .08em .1em rgba(70,45,20,.28)) saturate(.82);
    transition: filter .55s, opacity .55s;
  }
  .w-herbarium .hb-page.lit .hb-svg { filter: brightness(.34) sepia(.7) saturate(.8) blur(.3px); opacity: .78; }
  .w-herbarium .hb-label { position: relative; z-index: 2; flex: 0 0 auto; text-align: center; margin-top: .4em; transition: opacity .55s; }
  .w-herbarium .hb-page.lit .hb-label { opacity: .35; }
  .w-herbarium .hb-name { font-family: 'Fraunces', serif; font-style: italic; font-size: 1.72em; line-height: 1.05; color: #4b2e25; }
  .w-herbarium .hb-meaning {
    font-size: .58em; letter-spacing: .2em; text-transform: uppercase; color: #8b6a50; margin: .55em 0 .45em;
  }
  .w-herbarium .hb-text { font-family: 'Caveat', cursive; font-weight: 500; font-size: 1.32em; line-height: 1.08; color: #3d2d26; }
  .w-herbarium .hb-no {
    position: absolute; z-index: 2; bottom: 3.4%; left: 0; right: 0; text-align: center;
    font-family: 'Fraunces', serif; font-style: italic; font-size: .62em; color: rgba(95,65,40,.5);
  }

  /* Wasserzeichen – nur gegen das Licht zu sehen */
  .w-herbarium .hb-wm {
    position: absolute; inset: 0 0 32% 0; z-index: 1; pointer-events: none;
    display: flex; align-items: center; justify-content: center;
  }
  .w-herbarium .hb-wm span {
    font-family: 'Fraunces', serif; font-style: italic; font-weight: 600; white-space: nowrap;
    transform: rotate(-11deg); color: rgba(120,82,40,.038);
    text-shadow: 0 1px 0 rgba(255,255,255,.18);
    transition: color .6s, text-shadow .6s;
  }
  .w-herbarium .hb-page.lit .hb-wm span {
    color: rgba(146,88,22,.82);
    text-shadow: 0 0 .22em rgba(255,228,165,.95), 0 0 .8em rgba(255,198,105,.7);
  }

  /* Titelseite */
  .w-herbarium .hb-titlep { align-items: center; justify-content: center; text-align: center; }
  .w-herbarium .hb-tframe {
    position: relative; z-index: 2; flex: 1; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;
    border: .08em solid rgba(120,85,50,.45); outline: .06em solid rgba(120,85,50,.3); outline-offset: .3em; padding: .8em .6em;
  }
  .w-herbarium .hb-tsmall { font-size: .7em; letter-spacing: .28em; text-transform: uppercase; color: #8b6a50; }
  .w-herbarium .hb-tbig { font-family: 'Fraunces', serif; font-style: italic; font-size: 2.6em; line-height: 1.1; color: #4b2e25; }
  .w-herbarium .hb-tline { width: 40%; height: 1px; margin: .5em 0; background: linear-gradient(90deg, transparent, rgba(120,85,50,.6), transparent); }
  .w-herbarium .hb-tsub { font-family: 'Caveat', cursive; font-size: 1.45em; color: #5a3d30; }
  .w-herbarium .hb-tart { flex: 1 1 0; min-height: 0; width: 70%; margin: .4em 0; }
  .w-herbarium .hb-tart .hb-svg { filter: saturate(.75) drop-shadow(0 .08em .1em rgba(70,45,20,.25)); }
  .w-herbarium .hb-tfoot { font-family: 'Fraunces', serif; font-style: italic; font-size: .78em; color: #8b6a50; }

  /* letzte Seite */
  .w-herbarium .hb-endp { align-items: center; justify-content: center; text-align: center; }
  .w-herbarium .hb-endin { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: .7em; }
  .w-herbarium .hb-endt { font-family: 'Fraunces', serif; font-style: italic; font-size: 1.45em; color: #4b2e25; }
  .w-herbarium .hb-words { display: flex; flex-wrap: wrap; justify-content: center; gap: .35em .5em; font-family: 'Fraunces', serif; font-style: italic; font-size: 1.15em; }
  .w-herbarium .hb-w { min-width: 2.4em; padding: 0 .15em .05em; border-bottom: 1px dashed rgba(120,85,50,.45); color: rgba(120,85,50,.4); }
  .w-herbarium .hb-w.on { color: #9a5c1c; border-bottom-color: rgba(154,92,28,.5); }
  .w-herbarium .hb-endnote { font-family: 'Caveat', cursive; font-size: 1.28em; line-height: 1.1; color: #5a3d30; max-width: 13em; }
  .w-herbarium .hb-endp.done .hb-endnote {
    font-family: 'Fraunces', serif; font-style: italic; font-size: 1.5em; color: #8f5216; max-width: none;
    text-shadow: 0 0 .5em rgba(255,200,110,.75); animation: herbarium-glow 2.6s ease-in-out infinite;
  }
  .w-herbarium .hb-endsprig { width: 5.5em; height: 7em; opacity: .9; }
  @keyframes herbarium-glow { 50% { text-shadow: 0 0 .9em rgba(255,200,110,.95); } }

  .w-herbarium .hb-orn { position: relative; z-index: 2; margin: auto; width: 4.5em; height: 6em; opacity: .5; }
  .w-herbarium .hb-blank { background: ${NOISE}, linear-gradient(160deg, #eadcbc, #dccaa3); }

  /* Blatt, das gerade umgeblättert wird */
  .w-herbarium .hb-leaf {
    position: absolute; z-index: 3; top: 0; width: var(--pw); height: var(--ph);
    transform-style: preserve-3d; -webkit-transform-style: preserve-3d; pointer-events: none;
  }
  .w-herbarium .hb-leaf.r { left: var(--pw); transform-origin: left center; }
  .w-herbarium .hb-leaf.l { left: 0; transform-origin: right center; }
  .w-herbarium .hb-leaf.s { left: 0; transform-origin: left center; }
  .w-herbarium .hb-face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow: hidden; }
  .w-herbarium .hb-face.back { transform: rotateY(180deg); }
  .w-herbarium .hb-shade { position: absolute; inset: 0; z-index: 5; opacity: 0; pointer-events: none; background: linear-gradient(90deg, rgba(40,25,10,.55), rgba(40,25,10,.2)); }
  .w-herbarium .hb-leaf.l .hb-face.front .hb-shade, .w-herbarium .hb-leaf.r .hb-face.back .hb-shade { background: linear-gradient(270deg, rgba(40,25,10,.55), rgba(40,25,10,.2)); }

  /* Navigation */
  .w-herbarium .hb-nav { flex-shrink: 0; display: flex; align-items: center; justify-content: center; gap: 14px; height: 48px; margin-top: 8px; }
  .w-herbarium .hb-btn {
    width: 44px; height: 44px; border-radius: 999px; display: grid; place-items: center; cursor: pointer;
    background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25); color: #fff; font-size: 1.5rem; line-height: 1;
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); transition: background .2s, opacity .2s;
  }
  .w-herbarium .hb-btn:hover { background: rgba(255,255,255,.26); }
  .w-herbarium .hb-btn:disabled { opacity: .3; cursor: default; }
  .w-herbarium .hb-mid { min-width: 9.5em; text-align: center; font-size: .82rem; color: var(--muted); }
  .w-herbarium .hb-hint { color: var(--aurora1); }
  .w-herbarium .hb-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: var(--aurora1); animation: herbarium-blink 1.6s ease-in-out infinite;
  }
  .w-herbarium .hb-hint[hidden], .w-herbarium .hb-count[hidden] { display: none; }
  @keyframes herbarium-blink { 50% { opacity: .25; } }

  .w-herbarium .hb-banner {
    position: absolute; left: 50%; bottom: 62px; z-index: 6; width: max-content; max-width: 92%;
    transform: translate(-50%, 12px); opacity: 0; pointer-events: none;
    padding: 9px 18px; border-radius: 999px; text-align: center; text-wrap: balance;
    background: rgba(30,38,66,.9); border: 1px solid var(--line); color: var(--text); font-size: .88rem;
    backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    transition: opacity .3s, transform .35s cubic-bezier(.2,1.3,.4,1);
  }
  .w-herbarium .hb-banner.show { opacity: 1; transform: translate(-50%, 0); }
  .w-herbarium .hb-banner.big {
    border-radius: 18px; max-width: 86%;
    font-family: 'Fraunces', serif; font-style: italic; font-size: 1.15rem; color: #ffe3b0;
    border-color: rgba(255,206,122,.45); box-shadow: 0 0 30px rgba(255,206,122,.25);
  }

  /* Rückseite des Türchens */
  .door-back.herbarium-back {
    background: ${NOISE}, radial-gradient(120% 100% at 50% 35%, #f6eedb, #e4d3ae);
  }
  .door-back.herbarium-back svg { height: 84%; max-width: 90%; filter: saturate(.85) drop-shadow(0 1px 1px rgba(70,45,20,.3)); }
  `;

  registerWidget('herbarium', {
    css: CSS,
    icon: '🌸',

    doorBack(back) {
      back.classList.add('herbarium-back');
      back.innerHTML = `<svg viewBox="0 0 200 260" aria-hidden="true"><defs>${defs('hbd')}</defs>${FLOWERS.rose('hbd')}</svg>`;
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const flowers = Array.isArray(cfg.pages) && cfg.pages.length ? cfg.pages : DEFAULT_PAGES;
      const st = ctx.state;
      if (!Array.isArray(st.seen)) st.seen = [];
      const secretIdx = flowers.map((f, k) => (f.secret ? k : -1)).filter(k => k >= 0);
      const sentence = joinWords(secretIdx.map(k => flowers[k].secret));
      const year = ctx.now().getFullYear();

      el.innerHTML = `
        <svg class="hb-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${defs('hb')}</defs></svg>
        <div class="hb-stage"><div class="hb-book"><div class="hb-pages"></div></div></div>
        <div class="hb-nav">
          <button class="hb-btn prev" aria-label="Zurückblättern">&#8249;</button>
          <div class="hb-mid"><span class="hb-hint">Wisch zum Blättern</span><span class="hb-count"></span></div>
          <button class="hb-btn next" aria-label="Weiterblättern">&#8250;</button>
        </div>
        <div class="hb-banner" role="status" aria-live="polite"></div>`;
      const book = el.querySelector('.hb-book');
      const pagesEl = el.querySelector('.hb-pages');
      const nav = el.querySelector('.hb-nav');
      const btnPrev = el.querySelector('.prev'), btnNext = el.querySelector('.next');
      const hint = el.querySelector('.hb-hint'), count = el.querySelector('.hb-count');
      const banner = el.querySelector('.hb-banner');
      let bannerTimer = 0;
      function say(msg, ms = 2600, big = false) {
        banner.textContent = msg;
        banner.classList.toggle('big', big);
        banner.classList.add('show');
        clearTimeout(bannerTimer);
        bannerTimer = setTimeout(() => banner.classList.remove('show'), ms);
      }

      let spread = null, pages = [], cur = 0, busy = false, anim = null, alive = true;
      let down = null, holdPg = null, holdOn = false, holdTimer = 0, tiltLit = false;
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); };

      function buildPages() {
        pages = [{ t: 'title' }, ...flowers.map((f, k) => ({ t: 'flower', k })), { t: 'end' }];
        if (spread && pages.length % 2) pages.push({ t: 'blank' });
      }
      const realCount = () => pages.filter(p => p.t !== 'blank').length;

      function endInner() {
        const all = secretIdx.length && secretIdx.every(k => st.seen.includes(k));
        const words = secretIdx.map(k => st.seen.includes(k)
          ? `<span class="hb-w on">${esc(flowers[k].secret)}</span>`
          : '<span class="hb-w">· · ·</span>').join('');
        return `<div class="hb-endt">Gegen das Licht gehalten …</div>
          <div class="hb-words">${words}</div>
          <p class="hb-endnote">${all ? esc(sentence) + ' ❤️'
            : 'In jeder Seite versteckt sich ein Wort. Halt sie gegen das Licht – drück einfach länger drauf.'}</p>
          <div class="hb-endsprig">${flowerSVG('vergissmeinnicht')}</div>`;
      }

      function pageHTML(i, side) {
        const d = pages[i];
        if (!d || d.t === 'blank') return `<div class="hb-page hb-blank ${side}">${d ? `<div class="hb-orn">${flowerSVG('edelweiss')}</div>` : ''}</div>`;
        if (d.t === 'title') return `
          <div class="hb-page hb-titlep ${side}">
            <div class="hb-tframe">
              <div class="hb-tsmall">Mein kleines</div>
              <div class="hb-tbig">Herbarium</div>
              <div class="hb-tline"></div>
              <div class="hb-tsub">gepresst &amp; gesammelt für dich</div>
              <div class="hb-tart">${flowerSVG('lavendel')}</div>
              <div class="hb-tfoot">Winter ${year} · Nr. 1–${flowers.length}</div>
            </div>
          </div>`;
        if (d.t === 'end') {
          const all = secretIdx.length && secretIdx.every(k => st.seen.includes(k));
          return `<div class="hb-page hb-endp ${side}${all ? ' done' : ''}"><div class="hb-endin">${endInner()}</div><div class="hb-no">${i + 1}</div></div>`;
        }
        const f = flowers[d.k];
        const sec = f.secret ? String(f.secret) : '';
        const fs = Math.min(3.4, 30 / Math.max(sec.length, 1));
        return `
          <div class="hb-page hb-flower ${side}" data-k="${d.k}">
            ${sec ? `<div class="hb-wm"><span style="font-size:${r(fs)}em">${esc(sec)}</span></div>` : ''}
            <div class="hb-art">${flowerSVG(f.flower)}</div>
            <div class="hb-label">
              <div class="hb-name">${esc(f.name)}</div>
              ${f.meaning ? `<div class="hb-meaning">Blumensprache · ${esc(f.meaning)}</div>` : ''}
              ${f.text ? `<p class="hb-text">${esc(f.text)}</p>` : ''}
            </div>
            <div class="hb-no">${i + 1}</div>
          </div>`;
      }

      function render() {
        pagesEl.classList.toggle('spread', spread);
        pagesEl.innerHTML = spread
          ? `<div class="hb-slot l">${pageHTML(cur, 'l')}</div><div class="hb-slot r">${pageHTML(cur + 1, 'r')}</div><i class="hb-spine"></i>`
          : `<div class="hb-slot s">${pageHTML(cur, 's')}</div>`;
        holdPg = null; holdOn = false;
        updateNav(); refreshLit();
      }

      function updateNav() {
        const step = spread ? 2 : 1, n = realCount();
        btnPrev.disabled = cur - step < 0;
        btnNext.disabled = cur + step >= pages.length;
        count.textContent = spread && cur + 2 <= n ? `${cur + 1}–${cur + 2} / ${n}` : `${cur + 1} / ${n}`;
        hint.hidden = !!st.turned;
        count.hidden = !st.turned;
      }

      /* ----- Größe: Handy hochkant = eine Seite, sonst Doppelseite ----- */
      function layout() {
        const W = el.clientWidth, H = el.clientHeight;
        if (!W || !H) return;
        const ah = H - nav.offsetHeight - 18, aw = W - 12;
        const sp = aw / ah >= 1.05 && aw >= 420;
        const RATIO = .72, PAD = .06;
        const pw = Math.max(80, Math.min(ah / (1 / RATIO + PAD), aw / ((sp ? 2 : 1) + PAD)));
        // ist die Seite durch die Breite begrenzt, darf sie etwas höher werden (bis Seitenverhältnis .62)
        const ph = Math.max(pw / RATIO, Math.min(pw / .62, ah - pw * PAD));
        el.style.setProperty('--pw', pw + 'px');
        el.style.setProperty('--ph', ph + 'px');
        if (sp !== spread) {
          if (anim) { anim.cancel(); anim = null; busy = false; }
          spread = sp; buildPages();
          cur = Math.min(cur, pages.length - 1);
          if (spread) cur -= cur % 2;
          render();
        }
      }

      /* ----- Umblättern ----- */
      function makeLeaf(pos, frontHTML, backHTML) {
        const lf = document.createElement('div');
        lf.className = 'hb-leaf ' + pos;
        lf.innerHTML = `<div class="hb-face front">${frontHTML}<i class="hb-shade"></i></div>` +
          `<div class="hb-face back">${backHTML}<i class="hb-shade"></i></div>`;
        pagesEl.appendChild(lf);
        return lf;
      }

      function turn(dir) {
        if (busy) return;
        const step = spread ? 2 : 1, next = cur + dir * step;
        if (next < 0 || next >= pages.length) return;
        cancelHold();
        if (!st.turned) { st.turned = true; ctx.save(); }
        if (ctx.reduced) { cur = next; render(); return; }
        busy = true;
        playRustle();
        let lf, from, to, fade = false;
        if (spread && dir > 0) {
          lf = makeLeaf('r', pageHTML(cur + 1, 'r'), pageHTML(cur + 2, 'l'));
          pagesEl.querySelector('.hb-slot.r').innerHTML = pageHTML(cur + 3, 'r');
          from = 0; to = -180;
        } else if (spread) {
          lf = makeLeaf('l', pageHTML(cur, 'l'), pageHTML(cur - 1, 'r'));
          pagesEl.querySelector('.hb-slot.l').innerHTML = pageHTML(cur - 2, 'l');
          from = 0; to = 180;
        } else if (dir > 0) {
          lf = makeLeaf('s', pageHTML(cur, 's'), '<div class="hb-page hb-blank"></div>');
          pagesEl.querySelector('.hb-slot.s').innerHTML = pageHTML(cur + 1, 's');
          from = 0; to = -180; fade = true;
        } else {
          lf = makeLeaf('s', pageHTML(cur - 1, 's'), '<div class="hb-page hb-blank"></div>');
          from = -180; to = 0; fade = true;
        }
        const dur = 780, easing = 'cubic-bezier(.45,.05,.3,1)';
        const frames = fade
          ? (dir > 0
            ? [{ transform: `rotateY(${from}deg)`, opacity: 1 }, { transform: 'rotateY(-95deg)', opacity: 1, offset: .55 }, { transform: `rotateY(${to}deg)`, opacity: 0 }]
            : [{ transform: `rotateY(${from}deg)`, opacity: 0 }, { transform: 'rotateY(-95deg)', opacity: 1, offset: .45 }, { transform: `rotateY(${to}deg)`, opacity: 1 }])
          : [{ transform: `rotateY(${from}deg)` }, { transform: `rotateY(${to}deg)` }];
        anim = lf.animate(frames, { duration: dur, easing, fill: 'forwards' });
        const [sf, sb] = lf.querySelectorAll('.hb-shade');
        const fwd = Math.abs(to) > Math.abs(from);
        sf.animate([{ opacity: fwd ? 0 : .5 }, { opacity: fwd ? .5 : 0 }], { duration: dur, easing, fill: 'forwards' });
        sb.animate([{ opacity: fwd ? .5 : 0 }, { opacity: fwd ? 0 : .5 }], { duration: dur, easing, fill: 'forwards' });
        anim.onfinish = () => {
          anim = null;
          if (!alive) return;
          cur = next; busy = false;
          render();
        };
      }

      function playRustle() {
        const a = ctx.audio && ctx.audio();
        if (!a || a.state !== 'running') return;
        try {
          const len = .32, buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < d.length; i++) { const t = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) * (0.5 + 0.5 * Math.random()); }
          const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
          f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .7;
          g.gain.value = .05;
          src.buffer = buf; src.connect(f).connect(g).connect(a.destination); src.start();
        } catch {}
      }

      /* ----- gegen das Licht halten ----- */
      function refreshLit() {
        let any = false;
        pagesEl.querySelectorAll('.hb-slot > .hb-page').forEach(pg => {
          const on = tiltLit || (pg === holdPg && holdOn);
          if (on && !pg.classList.contains('lit') && pg.dataset.k != null) {
            const k = +pg.dataset.k;
            later(() => { if (pg.classList.contains('lit')) markSeen(k); }, 450);
          }
          pg.classList.toggle('lit', on);
          any = any || on;
        });
        book.classList.toggle('glow', any);
      }

      function markSeen(k) {
        if (!flowers[k] || !flowers[k].secret || st.seen.includes(k)) return;
        st.seen.push(k); ctx.save();
        const found = secretIdx.filter(i => st.seen.includes(i)).length;
        pagesEl.querySelectorAll('.hb-endp').forEach(e => { e.querySelector('.hb-endin').innerHTML = endInner(); });
        if (found === secretIdx.length && !st.done) {
          st.done = true; ctx.save();
          pagesEl.querySelectorAll('.hb-endp').forEach(e => e.classList.add('done'));
          later(() => { say(sentence + ' ❤️', 5200, true); ctx.confetti(book); }, 500);
        } else if (found < secretIdx.length) {
          say(`✨ Wort ${found} von ${secretIdx.length} gefunden`);
        }
      }

      function cancelHold() {
        clearTimeout(holdTimer);
        if (holdPg) holdPg.classList.remove('pressing');
        const was = holdOn;
        holdPg = null; holdOn = false;
        if (was) refreshLit();
      }

      pagesEl.addEventListener('pointerdown', e => {
        if (busy || (e.pointerType === 'mouse' && e.button !== 0)) return;
        ctx.audio && ctx.audio();
        down = { x: e.clientX, y: e.clientY, moved: false };
        try { pagesEl.setPointerCapture(e.pointerId); } catch {}
        const pg = e.target.closest('.hb-slot > .hb-page');
        if (!pg) return;
        holdPg = pg;
        pg.classList.add('pressing');
        holdTimer = setTimeout(() => {
          if (holdPg !== pg) return;
          holdOn = true;
          pg.classList.remove('pressing');
          refreshLit();
        }, 420);
      });
      pagesEl.addEventListener('pointermove', e => {
        if (!down || down.moved) return;
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) {
          down.moved = true;
          if (!holdOn) cancelHold();
        }
      });
      pagesEl.addEventListener('pointerup', e => {
        if (!down) return;
        const dx = e.clientX - down.x, dy = e.clientY - down.y, wasHold = holdOn;
        down = null;
        cancelHold();
        if (!wasHold && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1);
      });
      pagesEl.addEventListener('pointercancel', () => { down = null; cancelHold(); });
      pagesEl.addEventListener('contextmenu', e => e.preventDefault());

      btnPrev.addEventListener('click', () => turn(-1));
      btnNext.addEventListener('click', () => turn(1));
      const onKey = e => {
        if (e.key === 'ArrowRight') turn(1);
        if (e.key === 'ArrowLeft') turn(-1);
      };
      document.addEventListener('keydown', onKey);

      // Handy steil hochhalten = gegen das Licht (nur wenn der Sensor ohne Nachfrage geht oder schon erlaubt ist)
      let tiltOff = null;
      const m = ctx.motion;
      if (m && m.supported && (!m.needsPermission || m.granted)) {
        tiltOff = m.onTilt(({ beta }) => {
          const up = beta > 80 || beta < -25;
          if (up !== tiltLit) { tiltLit = up; refreshLit(); }
        });
      }

      const ro = new ResizeObserver(layout);
      ro.observe(el);
      layout();

      return () => {
        alive = false;
        ro.disconnect();
        document.removeEventListener('keydown', onKey);
        if (tiltOff) tiltOff();
        if (anim) anim.cancel();
        clearTimeout(holdTimer);
        clearTimeout(bannerTimer);
        timers.forEach(clearTimeout);
      };
    }
  });
})();
