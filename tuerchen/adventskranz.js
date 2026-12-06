/* Türchen-Baustein „adventskranz“: die nächste Kerze mit einem Zündholz anzünden,
   versteckt: Kerzen auspusten (Mikrofon) und sich etwas wünschen.
   versteckt (fire: true): lässt man das brennende Zündholz auf dem Kranz liegen, fängt er Feuer.
   cfg: { sunday (1–4), message, wish, fire } */
(() => {
  const D = Math.PI / 180;
  const r1 = n => Math.round(n * 10) / 10;
  const r2 = n => Math.round(n * 100) / 100;
  const FIRE_N = 28;   // so viele Brandstellen rund um den Kranz
  const bucketOf = deg => Math.round((((deg % 360) + 360) % 360) / 360 * FIRE_N) % FIRE_N;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const WORDS = ['keine', 'eine', 'zwei', 'drei', 'vier'];
  const ORDINAL = ['', 'erste', 'zweite', 'dritte', 'vierte'];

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

  /* ---------- Kranz (SVG) ---------- */
  const C = { x: 200, y: 200 }, RX = 150, RY = 64;
  const ANGLES = [245, 335, 65, 155];   // Kerzen 1–4 (leicht gedreht, damit keine die andere verdeckt)
  const SPOTS = ANGLES.map(a => ({ x: Math.round(C.x + RX * Math.cos(a * D)), y: Math.round(C.y + RY * Math.sin(a * D)) }));

  function sprigDef(id, a, b, stem = '#4b3a20') {
    let na = '', nb = '';
    for (let x = 2, i = 0; x < 33; x += 2.5, i++) {
      const L = 8.5 * (1 - x / 48) + 2;
      const seg = `M${r1(x)},0 l${r1(L * .55)},${r1(-L)} M${r1(x)},0 l${r1(L * .55)},${r1(L)} `;
      if (i % 2) na += seg; else nb += seg;
    }
    return `<g id="${id}">
      <path d="${na}" stroke="${a}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      <path d="${nb}" stroke="${b}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      <path d="M0,0 L34,0" stroke="${stem}" stroke-width="1.3" stroke-linecap="round"/>
    </g>`;
  }

  function candleSvg(i, h, rosa) {
    const { x, y } = SPOTS[i - 1], w = 26, top = y - h, hw = w / 2;
    const body = rosa ? 'url(#ak-c-rosa)' : 'url(#ak-c-violet)';
    const topC = rosa ? '#f3b3cf' : '#a07ae0', pool = rosa ? '#dc86ae' : '#8558c8';
    return `<g class="ak-candle" data-i="${i}">
      <path d="M${x - hw},${top} L${x - hw},${y} A${hw},4.5 0 0 0 ${x + hw},${y} L${x + hw},${top}Z" fill="${body}"/>
      <path class="ak-warm" d="M${x - hw},${top} L${x - hw},${top + 34} L${x + hw},${top + 34} L${x + hw},${top}Z" fill="url(#ak-warm)"/>
      <ellipse cx="${x}" cy="${top}" rx="${hw}" ry="4.5" fill="${topC}"/>
      <ellipse class="ak-pool" cx="${x}" cy="${r1(top + .6)}" rx="${hw - 3.5}" ry="2.8" fill="${pool}"/>
      <path class="ak-drip" d="M${x + hw - 5},${top + 2} q1.8,5 .8,11 q-.8,2.4 -1.9,0 q-.4,-5 -.6,-11Z M${x - hw + 4},${top + 3} q1.3,3.5 .5,7 q-.7,1.8 -1.5,0Z" fill="${topC}"/>
      <path class="ak-wick" d="M${x},${top} q1.2,-3 .4,-7" stroke="#2b1d12" stroke-width="1.7" fill="none" stroke-linecap="round"/>
      <circle class="ak-ember" cx="${r1(x + .4)}" cy="${top - 7}" r="1.3" fill="#ffb347"/>
      <g class="ak-fl" transform="translate(${r1(x + .4)} ${top - 6})">
        <circle class="ak-halo" r="52" fill="url(#ak-glow)"/>
        <g class="ak-fl-in"><g class="ak-flk">
          <path d="M0,1.5 C-7,-2 -6.5,-13 0,-29 C6.5,-13 7,-2 0,1.5Z" fill="url(#ak-flame)"/>
          <path d="M0,0 C-2.8,-2.5 -2.8,-7 0,-13 C2.8,-7 2.8,-2.5 0,0Z" fill="#fffdf0"/>
          <ellipse cy="-1.2" rx="2.3" ry="1.7" fill="#6aa8ff" opacity=".75"/>
        </g></g>
      </g>
      <circle class="ak-hit" cx="${x}" cy="${top + 6}" r="22" fill="transparent"/>
    </g>`;
  }

  /* eine Brandstelle: drei flackernde Flammenzungen + heller Kern + Glut-Schein */
  function fireSpotSvg(i, x, y, deg, sc, rnd) {
    const tongues = [[0, 1.45 + rnd() * .45], [-8 - rnd() * 4, .9 + rnd() * .3], [8 + rnd() * 4, .9 + rnd() * .3]];
    let s = '';
    tongues.forEach(([dx, h]) => {
      const fd = (.42 + rnd() * .35).toFixed(2), dl = (-rnd()).toFixed(2);
      s += `<g transform="translate(${r1(dx)} 0) scale(${r2(.75 + h * .25)} ${r2(h)})"><path class="ak-bf" style="--fd:${fd}s;--dl:${dl}s" d="M0,2 C-9,-3 -8,-17 0,-34 C8,-17 9,-3 0,2Z" fill="url(#ak-fire)"/></g>`;
    });
    s += `<path d="M0,1 C-4,-1 -4,-8 0,-15 C4,-8 4,-1 0,1Z" fill="#fff3c4" opacity=".8"/>`;
    return `<g class="ak-burn" data-i="${i}" data-t="${r1(deg)}" data-x="${r1(x)}" data-y="${r1(y)}" transform="translate(${r1(x)} ${r1(y)}) scale(${sc})">
      <ellipse class="ak-burn-glow" cy="-8" rx="30" ry="20" fill="url(#ak-fireglow)"/>
      <g class="ak-burn-in">${s}</g>
    </g>`;
  }

  function wreathSvg(sunday, fire) {
    const rnd = prng(4711);
    const items = [];
    // Tannenzweige
    for (let i = 0; i < 84; i++) {
      const t = (i / 84) * Math.PI * 2 + (rnd() - .5) * .08;
      for (let k = 0; k < 3; k++) {
        const off = (rnd() * 2 - 1) * 18;
        const x = C.x + (RX + off) * Math.cos(t), y = C.y + (RY + off * .4) * Math.sin(t);
        const tangent = t / D + 90 + (rnd() < .5 ? 0 : 180) + (rnd() * 2 - 1) * 40;
        const s = .85 + rnd() * .45, v = rnd() < .33 ? 0 : rnd() < .5 ? 1 : 2;
        const depth = Math.sin(t) < 0 ? 'b' : 'f';
        const tag = fire ? ` class="ak-sp" data-v="${v}" data-d="${depth}" data-b="${bucketOf(t / D)}"` : '';
        items.push({ y, svg: `<use${tag} href="#ak-sp${v}${depth}" transform="translate(${r1(x)} ${r1(y)}) scale(1 .64) rotate(${r1(tangent)}) scale(${r1(s)})"/>` });
      }
    }
    // Beeren
    for (let i = 0; i < 17; i++) {
      const t = rnd() * Math.PI * 2;
      if (ANGLES.some(a => Math.abs(((t / D - a + 540) % 360) - 180) < 14)) continue;
      const off = (rnd() * 2 - 1) * 10;
      const x = C.x + (RX + off) * Math.cos(t), y = C.y + (RY + off * .4) * Math.sin(t) - 2;
      let s = '';
      [[0, 0], [5, 1.5], [2, -4]].forEach(([dx, dy]) => {
        s += `<circle cx="${r1(x + dx)}" cy="${r1(y + dy)}" r="3.3" fill="url(#ak-berry)"/><circle cx="${r1(x + dx - 1)}" cy="${r1(y + dy - 1.1)}" r=".8" fill="#fff" opacity=".7"/>`;
      });
      items.push({ y: y + 1, svg: fire ? `<g class="ak-bg" data-b="${bucketOf(t / D)}">${s}</g>` : s });
    }
    // Zapfen
    [20, 112, 200, 290].forEach((deg, i) => {
      const t = deg * D, x = C.x + (RX + 4) * Math.cos(t), y = C.y + (RY + 2) * Math.sin(t);
      const rot = i % 2 ? 24 : -30;
      let s = `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${rot})"><ellipse rx="9" ry="5.2" fill="#7a4a24"/>`;
      for (let j = -6; j <= 6; j += 3) s += `<path d="M${j},-4.6 q2,4.6 0,9.2" stroke="#4e2d14" stroke-width="1" fill="none"/>`;
      s += `<ellipse cx="-2" cy="-1.8" rx="4" ry="1.4" fill="#a06a3a" opacity=".6"/></g>`;
      items.push({ y: y + 1, svg: s });
    });
    // Brandstellen (unsichtbar, bis der Kranz Feuer fängt)
    if (fire) {
      const r = prng(1312);
      for (let i = 0; i < FIRE_N; i++) {
        const deg = (i + (r() - .5) * .5) * 360 / FIRE_N, t = deg * D;
        const off = (r() * 2 - 1) * 7;
        const x = C.x + (RX + off) * Math.cos(t), y = C.y + (RY + off * .4) * Math.sin(t) - 3;
        items.push({ y: y + 5, svg: fireSpotSvg(i, x, y, deg, Math.sin(t) < 0 ? .82 : 1, r) });
      }
    }
    // Kerzen
    for (let i = 1; i <= 4; i++) {
      const h = 86 - Math.max(0, sunday - i) * 9;
      items.push({ y: SPOTS[i - 1].y + .5, svg: candleSvg(i, h, i === 3) });
    }
    items.sort((a, b) => a.y - b.y);

    return `<svg class="ak-svg" viewBox="0 28 400 268" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id="ak-c-violet" x1="0" x2="1">
          <stop offset="0" stop-color="#43207a"/><stop offset=".2" stop-color="#7547be"/><stop offset=".42" stop-color="#a47ae6"/>
          <stop offset=".62" stop-color="#8656cf"/><stop offset="1" stop-color="#3a1a6c"/>
        </linearGradient>
        <linearGradient id="ak-c-rosa" x1="0" x2="1">
          <stop offset="0" stop-color="#9a3f69"/><stop offset=".2" stop-color="#d17aa1"/><stop offset=".42" stop-color="#f6bad5"/>
          <stop offset=".62" stop-color="#e28eb4"/><stop offset="1" stop-color="#84355c"/>
        </linearGradient>
        <linearGradient id="ak-warm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffd59a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="ak-flame" cx=".5" cy=".82" r=".75">
          <stop offset="0" stop-color="#fff8d6"/><stop offset=".3" stop-color="#ffe07a"/>
          <stop offset=".65" stop-color="#ffa23a"/><stop offset="1" stop-color="#ff5a1a" stop-opacity=".15"/>
        </radialGradient>
        <radialGradient id="ak-glow">
          <stop offset="0" stop-color="#ffd27e" stop-opacity=".55"/><stop offset=".35" stop-color="#ffab55" stop-opacity=".18"/>
          <stop offset="1" stop-color="#ff8a30" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="ak-berry" cx=".35" cy=".35" r=".75">
          <stop offset="0" stop-color="#ff8080"/><stop offset=".5" stop-color="#c8102e"/><stop offset="1" stop-color="#5e0412"/>
        </radialGradient>
        <radialGradient id="ak-table">
          <stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".7" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ak-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#e2b24c"/><stop offset="1" stop-color="#9c6a1c"/>
        </linearGradient>
        ${sprigDef('ak-sp0b', '#173f2a', '#1f4d33')}${sprigDef('ak-sp1b', '#1d4a31', '#27593b')}${sprigDef('ak-sp2b', '#24553a', '#2e6443')}
        ${sprigDef('ak-sp0f', '#215238', '#2c6544')}${sprigDef('ak-sp1f', '#2a6143', '#377551')}${sprigDef('ak-sp2f', '#3a7a52', '#4b8f5f')}
        ${fire ? `
        <radialGradient id="ak-fire" cx=".5" cy=".92" r=".9" fx=".5" fy=".95">
          <stop offset="0" stop-color="#fff6cf"/><stop offset=".22" stop-color="#ffd45e"/><stop offset=".5" stop-color="#ff8f22"/>
          <stop offset=".78" stop-color="#e8471b" stop-opacity=".75"/><stop offset="1" stop-color="#b3200f" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="ak-fireglow">
          <stop offset="0" stop-color="#ff9a3c" stop-opacity=".5"/><stop offset=".5" stop-color="#ff6a1e" stop-opacity=".18"/><stop offset="1" stop-color="#ff4a10" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="ak-smokeg">
          <stop offset="0" stop-color="#8a8c96" stop-opacity=".55"/><stop offset=".55" stop-color="#6c6e78" stop-opacity=".22"/><stop offset="1" stop-color="#5a5c66" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="ak-foamg">
          <stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#eef3ff" stop-opacity=".85"/><stop offset="1" stop-color="#dde6f7" stop-opacity="0"/>
        </radialGradient>
        ${sprigDef('ak-sp0s', '#4f2611', '#66321a', '#3a1d0c')}${sprigDef('ak-sp1s', '#5e2e14', '#7a3c1a', '#3a1d0c')}${sprigDef('ak-sp2s', '#70381a', '#8f4a20', '#3a1d0c')}
        ${sprigDef('ak-sp0c', '#1c1916', '#27221e', '#141110')}${sprigDef('ak-sp1c', '#221e1a', '#2e2823', '#141110')}${sprigDef('ak-sp2c', '#2a2520', '#37302a', '#141110')}` : ''}
      </defs>
      <ellipse cx="${C.x}" cy="${C.y + 14}" rx="190" ry="84" fill="url(#ak-table)"/>
      <ellipse cx="${C.x}" cy="${C.y + 3}" rx="${RX}" ry="${RY}" fill="none" stroke="#0f2a1b" stroke-width="30"/>
      <ellipse cx="${C.x}" cy="${C.y}" rx="${RX}" ry="${RY}" fill="none" stroke="#17392a" stroke-width="20"/>
      ${items.map(it => it.svg).join('')}
      <g class="ak-bow" transform="translate(200 266)">
        <path d="M0,0 C-10,-14 -30,-14 -30,-4 C-30,6 -12,6 0,0Z" fill="url(#ak-gold)" stroke="#8a5a14" stroke-width=".8"/>
        <path d="M0,0 C10,-14 30,-14 30,-4 C30,6 12,6 0,0Z" fill="url(#ak-gold)" stroke="#8a5a14" stroke-width=".8"/>
        <path d="M-2,2 C-6,10 -10,18 -16,25 L-9,26 C-5,19 -2,11 2,3Z M2,2 C6,10 11,18 17,24 L10,26 C6,19 3,11 -2,3Z" fill="url(#ak-gold)" stroke="#8a5a14" stroke-width=".7"/>
        <ellipse rx="5" ry="4.2" fill="#e6b956" stroke="#8a5a14" stroke-width=".8"/>
        <path d="M-24,-8 C-18,-11 -12,-10 -8,-6" stroke="#fff" stroke-width="1" opacity=".55" fill="none"/>
      </g>
      <g class="ak-smokes"></g>
      ${fire ? '<g class="ak-fx"></g>' : ''}
    </svg>`;
  }

  const MATCHBOX = `
    <svg viewBox="0 0 120 74" aria-hidden="true">
      <defs>
        <linearGradient id="ak-boxtop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d0463a"/><stop offset="1" stop-color="#9e2a22"/></linearGradient>
        <pattern id="ak-grain" width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill="#5a2c1a"/><circle cx="1" cy="1.2" r=".7" fill="#7c4026"/><circle cx="3.6" cy="3.4" r=".8" fill="#3d1c10"/><circle cx="3.8" cy="1" r=".45" fill="#8c5034"/>
        </pattern>
      </defs>
      <rect x="4" y="50" width="112" height="18" rx="3" fill="url(#ak-grain)"/>
      <rect class="ak-strip" x="4" y="50" width="112" height="18" rx="3" fill="none" stroke="#2b140b" stroke-width="1"/>
      <rect x="4" y="6" width="112" height="46" rx="4" fill="url(#ak-boxtop)"/>
      <rect x="11" y="12" width="98" height="34" rx="3" fill="none" stroke="#f3d9a0" stroke-width="1.3"/>
      <path d="M30,29 l3,-8 l3,8 l8,0 l-6.5,5 l2.5,8 l-7,-5 l-7,5 l2.5,-8 l-6.5,-5Z" fill="#f3d9a0"/>
      <text x="74" y="27" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-size="10" fill="#f8e6bf">Zünd-</text>
      <text x="74" y="39" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-size="10" fill="#f8e6bf">hölzer</text>
      <rect x="4" y="6" width="112" height="6" rx="3" fill="#fff" opacity=".08"/>
    </svg>`;

  /* Figur mit Feuerlöscher (kommt zum Löschen): Klassen ffig--walk / ffig--spray / ffig--jump am <svg> */
  const HELPER = `
    <svg class="ffig" viewBox="-95 -356 262 366" aria-hidden="true">
      <defs>
        <pattern id="ffig-cord" width="6" height="10" patternUnits="userSpaceOnUse"><rect width="6" height="10" fill="#c48d43"/><rect width="2" height="10" fill="#a8722e" opacity=".55"/></pattern>
        <pattern id="ffig-cordArm" width="10" height="6" patternUnits="userSpaceOnUse"><rect width="10" height="6" fill="#bb8640"/><rect width="10" height="2" fill="#a06b2a" opacity=".5"/></pattern>
      </defs>
      <ellipse class="ffig-shadow" cx="10" cy="2" rx="86" ry="10" fill="#000" opacity=".18"/>
      <g class="ffig-body">
        <!-- Beine -->
        <g class="ffig-leg-a">
          <rect x="-40" y="-136" width="38" height="126" rx="10" fill="#87a9cf"/>
          <rect x="-40" y="-26" width="38" height="12" fill="#7b9dc4"/>
          <rect x="-48" y="-18" width="56" height="18" rx="8" fill="#1f3557"/>
          <rect x="-30" y="-17" width="15" height="10" rx="2" fill="#3f9a55"/>
          <rect x="-48" y="-4" width="56" height="5" rx="2" fill="#f2f2ef"/>
        </g>
        <g class="ffig-leg-b">
          <rect x="-4" y="-136" width="40" height="126" rx="10" fill="#a0bfe1"/>
          <line x1="16" y1="-130" x2="16" y2="-20" stroke="#8fb0d4" stroke-width="2"/>
          <rect x="-4" y="-26" width="40" height="12" fill="#92b2d7"/>
          <rect x="-6" y="-18" width="60" height="18" rx="8" fill="#1f3557"/>
          <rect x="14" y="-17" width="16" height="10" rx="2" fill="#3f9a55"/>
          <path d="M34 -16 L46 -12" stroke="#f2f2ef" stroke-width="3" stroke-linecap="round"/>
          <rect x="-6" y="-4" width="60" height="5" rx="2" fill="#f2f2ef"/>
        </g>
        <!-- Rucksack -->
        <rect x="-84" y="-264" width="48" height="130" rx="14" fill="#1c1c1f"/>
        <rect x="-80" y="-206" width="10" height="16" rx="3" fill="#b9e23c"/>
        <!-- Pulli-Saum und Jacke -->
        <rect x="-50" y="-132" width="104" height="14" rx="5" fill="#8aa38c"/>
        <rect x="-30" y="-132" width="14" height="14" fill="#c9a46a"/>
        <rect x="12" y="-132" width="18" height="14" fill="#6f8fb0"/>
        <path d="M-48 -250 Q-50 -260 -30 -264 L36 -264 Q54 -260 54 -246 L56 -136 Q56 -128 46 -128 L-46 -128 Q-56 -128 -54 -138 Z" fill="url(#ffig-cord)"/>
        <line x1="6" y1="-250" x2="8" y2="-130" stroke="#9c6828" stroke-width="2.5"/>
        <path d="M14 -230 L46 -230 L44 -215 L30 -210 L16 -215 Z" fill="#ad7834"/>
        <circle cx="30" cy="-216" r="2.6" fill="#ece5d6"/>
        <path d="M-30 -254 L-12 -152" stroke="#1c1c1f" stroke-width="10" stroke-linecap="round"/>
        <!-- Kragen und Kopf -->
        <rect x="-4" y="-276" width="20" height="16" fill="#e9b994"/>
        <path d="M-36 -264 Q2 -238 42 -264 L36 -240 Q4 -222 -30 -240 Z" fill="#f0e8d8"/>
        <path d="M-6 -264 L5 -246 L18 -264 Z" fill="#2a2a2c"/>
        <circle cx="6" cy="-294" r="30" fill="#f2c9a8"/>
        <ellipse cx="-14" cy="-292" rx="6" ry="8" fill="#e6b593"/>
        <g fill="#e2ae62"><circle cx="-22" cy="-284" r="13"/><circle cx="-27" cy="-268" r="11"/><circle cx="-15" cy="-260" r="9"/><circle cx="30" cy="-271" r="8"/><circle cx="-30" cy="-298" r="9"/></g>
        <path d="M-2 -274 Q8 -258 26 -268 Q32 -276 36 -282 Q22 -276 6 -278 Z" fill="#d39a5a" opacity=".8"/>
        <path d="M20 -283 Q28 -287 35 -281" stroke="#c7884a" stroke-width="4" fill="none" stroke-linecap="round"/>
        <circle cx="24" cy="-298" r="3.2" fill="#26231f"/>
        <path d="M18 -306 L30 -307" stroke="#c7884a" stroke-width="3" stroke-linecap="round"/>
        <path d="M34 -296 Q40 -290 33 -287" stroke="#d9a07e" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M-28 -308 Q-26 -344 8 -346 Q42 -344 42 -308 Z" fill="#ea8b2d"/>
        <g stroke="#d97f24" stroke-width="2"><line x1="-6" y1="-340" x2="-10" y2="-312"/><line x1="8" y1="-344" x2="8" y2="-312"/><line x1="22" y1="-340" x2="26" y2="-312"/></g>
        <rect x="-32" y="-318" width="78" height="18" rx="7" fill="#da7a1f"/>
        <rect x="10" y="-314" width="18" height="9" rx="1.5" fill="#fafafa"/>
        <!-- Hinterer Arm -->
        <path d="M-28 -242 Q-12 -176 42 -166" stroke="url(#ffig-cordArm)" stroke-width="22" fill="none" stroke-linecap="round"/>
        <circle cx="46" cy="-166" r="10" fill="#efc19f"/>
        <!-- Feuerlöscher -->
        <rect x="50" y="-232" width="36" height="102" rx="16" fill="#d62828"/>
        <rect x="57" y="-222" width="6" height="80" rx="3" fill="#ff7b6c" opacity=".6"/>
        <rect x="54" y="-198" width="28" height="26" rx="3" fill="#f6f1e7"/>
        <rect x="59" y="-192" width="18" height="3" fill="#d62828"/>
        <rect x="59" y="-185" width="12" height="3" fill="#9aa0a4"/>
        <rect x="60" y="-248" width="16" height="18" rx="2" fill="#2f2f33"/>
        <path d="M64 -250 L100 -258 L100 -251 L68 -243 Z" fill="#3b3b40"/>
        <path d="M76 -240 Q122 -240 122 -208 Q122 -196 134 -202" stroke="#222" stroke-width="6" fill="none" stroke-linecap="round"/>
        <rect x="128" y="-210" width="26" height="12" rx="3" fill="#222" transform="rotate(20 128 -204)"/>
        <!-- Vorderer Arm -->
        <path d="M28 -246 Q60 -236 88 -252" stroke="url(#ffig-cordArm)" stroke-width="22" fill="none" stroke-linecap="round"/>
        <circle cx="92" cy="-253" r="10" fill="#f2c9a8"/>
        <!-- Löschstrahl (nur mit ffig--spray sichtbar) -->
        <g class="ffig-spray">
          <path class="ffig-cone" d="M154 -196 L330 -200 L330 -120 Z" fill="#ffffff"/>
          <circle class="ffig-drop" cx="154" cy="-196" r="8" fill="#fff" style="--dx:170px;--dy:10px;animation-delay:0s"/>
          <circle class="ffig-drop" cx="154" cy="-196" r="7" fill="#eef4f6" style="--dx:180px;--dy:40px;animation-delay:.08s"/>
          <circle class="ffig-drop" cx="154" cy="-196" r="9" fill="#fff" style="--dx:165px;--dy:65px;animation-delay:.16s"/>
          <circle class="ffig-drop" cx="154" cy="-196" r="6" fill="#e6eef1" style="--dx:185px;--dy:25px;animation-delay:.24s"/>
          <circle class="ffig-drop" cx="154" cy="-196" r="8" fill="#fff" style="--dx:175px;--dy:55px;animation-delay:.32s"/>
          <circle class="ffig-drop" cx="154" cy="-196" r="7" fill="#f3f7f8" style="--dx:160px;--dy:5px;animation-delay:.4s"/>
          <circle class="ffig-drop" cx="154" cy="-196" r="9" fill="#fff" style="--dx:180px;--dy:75px;animation-delay:.48s"/>
          <circle class="ffig-drop" cx="154" cy="-196" r="6" fill="#e6eef1" style="--dx:168px;--dy:35px;animation-delay:.56s"/>
        </g>
      </g>
    </svg>`;
  // Lage der Düse in der Figur (Anteil von Breite/Höhe der viewBox)
  const NOZ_FX = (154 + 95) / 262, NOZ_FY = (-196 + 356) / 366, FEET_FY = 356 / 366;

  const CSS = `
  .w-adventskranz { container: kranz / size; user-select: none; -webkit-user-select: none; }
  .w-adventskranz .ak-wrap { position: relative; height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 8px; }
  .w-adventskranz .ak-msg {
    min-height: 2.9em; padding: 2px 10px 0; text-align: center;
    display: flex; flex-direction: column; justify-content: flex-end; gap: 4px;
  }
  .w-adventskranz .ak-msg p { margin: 0; transition: opacity .6s, transform .6s; }
  .w-adventskranz .ak-message {
    font-family: 'Fraunces', serif; font-style: italic; color: var(--text);
    font-size: clamp(.98rem, 3.6cqmin, 1.45rem); line-height: 1.3;
  }
  .w-adventskranz .ak-message.intro { color: var(--muted); }
  .w-adventskranz .ak-wish {
    font-family: 'Caveat', cursive; font-weight: 700; color: var(--warm);
    font-size: clamp(1.25rem, 4.6cqmin, 1.9rem); line-height: 1.15;
    text-shadow: 0 0 18px rgba(255,179,138,.35);
  }
  .w-adventskranz .ak-msg .off { opacity: 0; transform: translateY(6px); display: none; }
  .w-adventskranz .ak-msg .pop { animation: ak-pop .8s cubic-bezier(.2,1.3,.4,1) both; }
  @keyframes ak-pop { from { opacity: 0; transform: translateY(10px) scale(.96); } }

  .w-adventskranz .ak-scene {
    position: relative; min-height: 0; overflow: hidden; border-radius: 18px;
    border: 1px solid var(--line); touch-action: none;
    background: radial-gradient(90% 80% at 50% 62%, #171a33, #0a0d1d 75%);
  }
  .w-adventskranz .ak-scene::after {
    content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
    background: radial-gradient(70% 65% at 50% 55%, rgba(255,170,90,.26), rgba(255,140,60,.08) 55%, transparent 78%);
    opacity: var(--glow, 0); transition: opacity 1.4s;
  }
  .w-adventskranz .ak-svg { position: absolute; inset: 2% 2% 0; width: 96%; height: 98%; display: block; }
  .w-adventskranz .ak-box {
    position: absolute; right: 3%; bottom: 4%; z-index: 1; width: clamp(70px, 19cqmin, 138px);
    transform: rotate(-7deg); filter: drop-shadow(0 6px 8px rgba(0,0,0,.5));
  }
  .w-adventskranz .ak-box svg { display: block; width: 100%; height: auto; }

  .w-adventskranz .ak-candle .ak-fl { opacity: 0; transition: opacity .5s; pointer-events: none; }
  .w-adventskranz .ak-candle.lit .ak-fl { opacity: 1; }
  .w-adventskranz .ak-fl-in {
    transform-box: fill-box; transform-origin: 50% 100%;
    transform: scale(0); transition: transform .55s cubic-bezier(.2,1.5,.4,1);
  }
  .w-adventskranz .ak-candle.lit .ak-fl-in { transform: scale(var(--s, 1), calc(var(--s, 1) * var(--sy, 1))) skewX(var(--k, 0deg)); }
  .w-adventskranz.ak-blowing .ak-candle.lit .ak-fl-in { transition: transform .08s linear; }
  .w-adventskranz .ak-flk { transform-box: fill-box; transform-origin: 50% 100%; animation: ak-flicker var(--fd, 1.4s) ease-in-out infinite alternate; }
  @keyframes ak-flicker {
    0% { transform: scale(1, 1) skewX(0deg); }
    30% { transform: scale(.96, 1.06) skewX(2deg); }
    55% { transform: scale(1.03, .95) skewX(-1.5deg); }
    80% { transform: scale(.98, 1.04) skewX(1deg); }
    100% { transform: scale(1.02, .98) skewX(-2deg); }
  }
  .w-adventskranz .ak-halo { animation: ak-halo var(--fd, 1.4s) ease-in-out infinite alternate; }
  @keyframes ak-halo { 50% { opacity: .82; } }
  .w-adventskranz .ak-candle .ak-warm, .w-adventskranz .ak-candle .ak-ember { opacity: 0; transition: opacity .8s; }
  .w-adventskranz .ak-candle.lit .ak-warm { opacity: 1; }
  .w-adventskranz .ak-candle.smoulder .ak-ember { opacity: 1; animation: ak-ember 1.8s ease-out forwards; }
  @keyframes ak-ember { to { opacity: 0; } }
  .w-adventskranz .ak-candle:not(.burned) .ak-drip, .w-adventskranz .ak-candle:not(.burned) .ak-pool { display: none; }
  .w-adventskranz .ak-candle.target:not(.lit) .ak-wick { animation: ak-wick 1.6s ease-in-out infinite; }
  @keyframes ak-wick { 50% { stroke: #ffcf7a; } }
  .w-adventskranz .ak-hit { cursor: pointer; }
  .w-adventskranz .ak-smoke {
    fill: none; stroke: rgba(225,228,240,.6); stroke-width: 3.4; stroke-linecap: round; filter: blur(.8px);
    transform-box: fill-box; transform-origin: 50% 100%;
    animation: ak-smoke 2.6s ease-out forwards;
  }
  @keyframes ak-smoke {
    0% { opacity: 0; transform: translateY(4px) scale(.6, .4); }
    15% { opacity: .9; }
    100% { opacity: 0; transform: translateY(-26px) scale(1.5, 1.25) skewX(10deg); }
  }

  .w-adventskranz .ak-match {
    --L: clamp(58px, 16cqmin, 112px); --H: calc(var(--L) * .19);
    position: absolute; left: 0; top: 0; z-index: 4; width: var(--L); height: var(--H);
    cursor: grab; touch-action: none; transition: transform .6s cubic-bezier(.3,1.15,.4,1), opacity .4s;
    filter: drop-shadow(0 4px 4px rgba(0,0,0,.45));
  }
  .w-adventskranz .ak-match.ak-drag { transition: none; cursor: grabbing; }
  .w-adventskranz .ak-match.hidden { opacity: 0; pointer-events: none; }
  .w-adventskranz .ak-stick {
    position: absolute; left: calc(var(--H) * .6); right: 0; top: 50%; height: calc(var(--H) * .34);
    transform: translateY(-50%); border-radius: 2px;
    background: linear-gradient(#f5ddb0, #d9b47b 70%, #c39a60);
  }
  .w-adventskranz .ak-head {
    position: absolute; left: 0; top: 0; width: calc(var(--H) * 1.08); height: var(--H);
    border-radius: 55% 42% 42% 55%;
    background: radial-gradient(circle at 35% 32%, #ff7d6a, #c11c22 55%, #6e0b10);
  }
  .w-adventskranz .ak-match.burnt .ak-head { background: radial-gradient(circle at 35% 35%, #6a6058, #1e1612 70%); }
  .w-adventskranz .ak-match.burnt .ak-stick { background: linear-gradient(90deg, #22160e 0 22%, #6b4a2c 34%, #d9b47b 48%); }
  .w-adventskranz .ak-match:not(.ak-drag):not(.burnt):not(.lit) { animation: ak-nudge 3.2s ease-in-out 1.5s infinite; }
  @keyframes ak-nudge { 0%, 86%, 100% { filter: drop-shadow(0 4px 4px rgba(0,0,0,.45)); } 93% { filter: drop-shadow(0 0 8px rgba(255,210,120,.9)); } }

  .w-adventskranz .ak-mflame {
    --F: clamp(14px, 3.4cqmin, 22px);
    position: absolute; left: 0; top: 0; z-index: 5; width: var(--F); height: calc(var(--F) * 1.9);
    margin: calc(var(--F) * -1.65) 0 0 calc(var(--F) * -.5);
    pointer-events: none; opacity: 0; transform: scale(.2); transform-origin: 50% 90%;
    transition: opacity .25s, transform .35s cubic-bezier(.2,1.6,.4,1);
  }
  .w-adventskranz .ak-mflame.on { opacity: 1; transform: scale(1); }
  .w-adventskranz .ak-mflame.flash { transform: scale(1.8); }
  .w-adventskranz .ak-mflame i {
    position: absolute; inset: 0; border-radius: 50% 50% 46% 46% / 62% 62% 38% 38%;
    background: radial-gradient(circle at 50% 76%, #fffdf0 0 14%, #ffe07a 30%, #ffa23a 56%, rgba(255,90,26,0) 72%);
    animation: ak-flicker .9s ease-in-out infinite alternate; transform-origin: 50% 90%;
  }
  .w-adventskranz .ak-mflame::before {
    content: ''; position: absolute; left: 50%; top: 62%; width: 520%; aspect-ratio: 1; transform: translate(-50%, -50%);
    border-radius: 50%; background: radial-gradient(circle, rgba(255,200,110,.35), rgba(255,160,70,0) 65%);
  }

  .w-adventskranz .ak-bar { display: flex; align-items: center; justify-content: center; gap: 10px 14px; flex-wrap: wrap; min-height: 42px; padding: 0 6px; }
  .w-adventskranz .ak-hint { font-size: .82rem; color: var(--aurora1); text-align: center; }
  .w-adventskranz .ak-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: var(--aurora1); animation: ak-blink 1.6s ease-in-out infinite;
  }
  .w-adventskranz .ak-hint:empty { display: none; }
  .w-adventskranz .ak-hint.bump { animation: ak-bump .45s; }
  @keyframes ak-blink { 50% { opacity: .25; } }
  @keyframes ak-bump { 30% { transform: translateX(-6px); } 70% { transform: translateX(6px); } }
  .w-adventskranz .ak-mic {
    min-height: 40px; padding: 0 16px; border-radius: 999px; cursor: pointer;
    font: 500 .86rem 'Inter', system-ui, sans-serif; color: #fff; white-space: nowrap;
    background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    transition: background .2s, box-shadow .3s, transform .12s;
  }
  .w-adventskranz .ak-mic:hover { background: rgba(255,255,255,.24); }
  .w-adventskranz .ak-mic:active { transform: scale(.96); }
  .w-adventskranz .ak-mic[hidden] { display: none; }
  .w-adventskranz .ak-mic.on { background: rgba(255,179,138,.22); border-color: rgba(255,179,138,.6); box-shadow: 0 0 0 4px rgba(255,179,138,.15); }

  /* ---- Kranzbrand ---- */
  .w-adventskranz .ak-burn-in {
    transform-box: fill-box; transform-origin: 50% 100%;
    transform: scale(0); transition: transform .8s cubic-bezier(.2,1.25,.4,1);
  }
  .w-adventskranz .ak-burn.on .ak-burn-in { transform: scale(1); }
  .w-adventskranz .ak-burn-glow { opacity: 0; transition: opacity 1s; }
  .w-adventskranz .ak-burn.on .ak-burn-glow { opacity: 1; }
  .w-adventskranz .ak-bf { transform-box: fill-box; transform-origin: 50% 100%; }
  .w-adventskranz .ak-burn.on .ak-bf { animation: ak-burn var(--fd, .6s) ease-in-out var(--dl, 0s) infinite alternate; }
  @keyframes ak-burn {
    0% { transform: scale(1, 1) skewX(0deg); }
    25% { transform: scale(.9, 1.15) skewX(4deg); }
    50% { transform: scale(1.06, .88) skewX(-3deg); }
    75% { transform: scale(.94, 1.1) skewX(2deg); }
    100% { transform: scale(1.04, .92) skewX(-4deg); }
  }
  .w-adventskranz .ak-bg { transition: opacity 1.2s; }
  .w-adventskranz .ak-bg.ak-charred { opacity: .22; }
  .w-adventskranz .ak-spark { transform-box: fill-box; transform-origin: center; animation: ak-spark 1.2s ease-out forwards; }
  @keyframes ak-spark {
    0% { opacity: 0; }
    10% { opacity: 1; }
    100% { opacity: 0; transform: translate(var(--dx, 0px), var(--dy, -50px)) scale(.4); }
  }
  .w-adventskranz .ak-puff { transform-box: fill-box; transform-origin: center; animation: ak-puff 2.6s ease-out forwards; }
  @keyframes ak-puff {
    0% { opacity: 0; transform: scale(.4); }
    20% { opacity: var(--o, .8); }
    100% { opacity: 0; transform: translate(var(--dx, 0px), -56px) scale(2.4); }
  }
  .w-adventskranz .ak-foam { transform-box: fill-box; transform-origin: center; animation: ak-foam .95s ease-out both; }
  @keyframes ak-foam {
    0% { opacity: 0; transform: translate(var(--fx), var(--fy)) scale(.3); }
    10% { opacity: .95; }
    55% { opacity: .9; transform: translate(0px, 0px) scale(1); }
    100% { opacity: 0; transform: translate(var(--ex), var(--ey)) scale(1.8); }
  }
  .w-adventskranz .ak-fireglow {
    position: absolute; inset: 0; pointer-events: none; border-radius: inherit; mix-blend-mode: screen;
    opacity: var(--fire, 0); transition: opacity 1.2s;
  }
  .w-adventskranz .ak-fireglow::before {
    content: ''; position: absolute; inset: 0; border-radius: inherit;
    background: radial-gradient(80% 70% at 50% 60%, rgba(255,120,40,.5), rgba(255,80,20,.18) 50%, transparent 78%);
  }
  .w-adventskranz.ak-onfire .ak-fireglow::before { animation: ak-fireflick 1.3s ease-in-out infinite alternate; }
  @keyframes ak-fireflick { 0% { opacity: 1; } 20% { opacity: .7; } 45% { opacity: .95; } 70% { opacity: .65; } 100% { opacity: .9; } }
  .w-adventskranz .ak-mist {
    position: absolute; inset: 0; pointer-events: none; border-radius: inherit; opacity: 0; transition: opacity 1.4s;
    background: radial-gradient(70% 60% at 60% 60%, rgba(240,245,255,.5), rgba(230,236,250,.14) 60%, transparent 80%);
  }
  .w-adventskranz .ak-mist.on { opacity: 1; transition-duration: .35s; }
  .w-adventskranz .ak-firebtn.alarm {
    background: rgba(255,84,60,.28); border-color: rgba(255,130,100,.75);
    animation: ak-alarm 1.1s ease-in-out infinite;
  }
  .w-adventskranz .ak-firebtn.alarm:hover { background: rgba(255,84,60,.4); }
  @keyframes ak-alarm { 50% { box-shadow: 0 0 0 6px rgba(255,90,60,.2); } }

  /* Figur mit Feuerlöscher */
  .w-adventskranz .ak-helper { position: absolute; left: 0; top: 0; z-index: 3; pointer-events: none; }
  .w-adventskranz .ffig { width: 100%; height: auto; display: block; overflow: visible; transition: transform .3s ease-in-out; }
  .w-adventskranz .ak-helper.away .ffig { transform: scaleX(-1); }
  .w-adventskranz .ffig * { transform-box: fill-box; }
  .w-adventskranz .ffig .ffig-spray { display: none; }
  .w-adventskranz .ffig--walk .ffig-body { animation: ffig-bob .8s linear infinite; }
  .w-adventskranz .ffig--walk .ffig-leg-a { transform-origin: 50% 0; animation: ffig-leg .8s ease-in-out infinite; }
  .w-adventskranz .ffig--walk .ffig-leg-b { transform-origin: 50% 0; animation: ffig-leg .8s ease-in-out infinite reverse; }
  .w-adventskranz .ffig--jump .ffig-body { animation: ffig-jump 1.6s ease-in-out infinite; }
  .w-adventskranz .ffig--jump .ffig-leg-a { transform-origin: 50% 0; animation: ffig-split-a 1.6s ease-in-out infinite; }
  .w-adventskranz .ffig--jump .ffig-leg-b { transform-origin: 50% 0; animation: ffig-split-b 1.6s ease-in-out infinite; }
  .w-adventskranz .ffig--jump .ffig-shadow { transform-origin: 50% 50%; animation: ffig-shadow 1.6s ease-in-out infinite; }
  .w-adventskranz .ffig--spray .ffig-spray { display: inline; }
  .w-adventskranz .ffig--spray .ffig-drop { transform-origin: center; animation: ffig-drop .7s linear infinite; }
  .w-adventskranz .ffig--spray .ffig-cone { animation: ffig-cone .18s ease-in-out infinite alternate; }
  @keyframes ffig-bob { 0%, 50%, 100% { transform: translateY(0); } 25%, 75% { transform: translateY(-7px); } }
  @keyframes ffig-leg { 0%, 100% { transform: rotate(13deg); } 50% { transform: rotate(-13deg); } }
  @keyframes ffig-jump { 0%, 10%, 62%, 100% { transform: translateY(0); } 18% { transform: translateY(8px); } 34% { transform: translateY(-86px); } 42% { transform: translateY(-92px); } 56% { transform: translateY(0); } 59% { transform: translateY(6px); } }
  @keyframes ffig-split-a { 0%, 22%, 56%, 100% { transform: rotate(0deg); } 34%, 44% { transform: rotate(30deg); } }
  @keyframes ffig-split-b { 0%, 22%, 56%, 100% { transform: rotate(0deg); } 34%, 44% { transform: rotate(-30deg); } }
  @keyframes ffig-shadow { 0%, 18%, 56%, 100% { transform: scale(1); opacity: .18; } 38% { transform: scale(.55); opacity: .1; } }
  @keyframes ffig-drop { 0% { transform: translate(0,0) scale(.3); opacity: 0; } 12% { opacity: .95; } 100% { transform: translate(var(--dx), var(--dy)) scale(1.6); opacity: 0; } }
  @keyframes ffig-cone { from { opacity: .35; } to { opacity: .6; } }
  .w-adventskranz.ak-still .ffig * { animation: none !important; }

  .w-adventskranz.ak-still .ak-flk, .w-adventskranz.ak-still .ak-halo, .w-adventskranz.ak-still .ak-mflame i,
  .w-adventskranz.ak-still .ak-burn.on .ak-bf, .w-adventskranz.ak-still .ak-fireglow::before, .w-adventskranz.ak-still .ak-firebtn { animation: none; }
  @container kranz (max-height: 420px) {
    .w-adventskranz .ak-wrap { gap: 5px; }
    .w-adventskranz .ak-msg { min-height: 2.4em; }
    .w-adventskranz .ak-message { font-size: .92rem; }
    .w-adventskranz .ak-wish { font-size: 1.2rem; }
    .w-adventskranz .ak-bar { min-height: 36px; }
    .w-adventskranz .ak-mic { min-height: 36px; font-size: .8rem; }
  }
  `;

  /* ---------- Geräusche ---------- */
  const noiseCache = new WeakMap();
  function noise(a) {
    if (!noiseCache.has(a)) {
      const b = a.createBuffer(1, a.sampleRate * 1.2, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseCache.set(a, b);
    }
    return noiseCache.get(a);
  }
  function burst(a, { type = 'bandpass', f0 = 3000, f1 = f0, q = 1, dur = .2, vol = .08, attack = .01 }) {
    if (!a) return;
    const t = a.currentTime, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noise(a); src.loop = true;   // auch Geräusche, die länger als der Puffer dauern
    fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t);
    fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(fl).connect(g).connect(a.destination);
    src.start(t, Math.random() * .5); src.stop(t + dur + .05);
  }
  /* gleichmäßiges Feuer-Rauschen; level(0…1) regelt die Lautstärke */
  function rumble(a) {
    if (!a) return null;
    const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noise(a); src.loop = true;
    fl.type = 'lowpass'; fl.frequency.value = 480; fl.Q.value = .5;
    g.gain.value = .0001;
    src.connect(fl).connect(g).connect(a.destination);
    src.start();
    return {
      level(n) { g.gain.setTargetAtTime(.0001 + n * .09, a.currentTime, .5); },
      stop() { g.gain.setTargetAtTime(.0001, a.currentTime, .25); src.stop(a.currentTime + 1.5); }
    };
  }

  registerWidget('adventskranz', {
    css: CSS,
    icon: '🕯️',

    build(el, ctx) {
      const cfg = Object.assign({ sunday: 3, message: '', wish: '', fire: false }, ctx.cfg || {});
      const SUNDAY = Math.min(4, Math.max(1, cfg.sunday | 0));
      const FIRE = !!cfg.fire;
      const st = ctx.state;
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
      const sound = opts => { try { burst(ctx.audio && ctx.audio(), opts); } catch {} };

      el.innerHTML = `
        <div class="ak-wrap">
          <div class="ak-msg">
            <p class="ak-message"></p>
            <p class="ak-wish off">${esc(cfg.wish)}</p>
          </div>
          <div class="ak-scene">
            ${wreathSvg(SUNDAY, FIRE)}
            ${FIRE ? `<div class="ak-fireglow"></div><div class="ak-mist"></div><div class="ak-helper" hidden>${HELPER}</div>` : ''}
            <div class="ak-box">${MATCHBOX}</div>
          </div>
          <div class="ak-bar">
            <span class="ak-hint"></span>
            <button class="ak-mic" type="button" hidden>🎤 Auspusten</button>
            ${FIRE ? '<button class="ak-mic ak-firebtn" type="button" hidden></button>' : ''}
          </div>
          <div class="ak-match" role="button" aria-label="Zündholz"><i class="ak-stick"></i><i class="ak-head"></i></div>
          <div class="ak-mflame"><i></i></div>
        </div>`;
      if (ctx.reduced) el.classList.add('ak-still');

      const $ = s => el.querySelector(s);
      const wrap = $('.ak-wrap'), scene = $('.ak-scene'), svg = $('.ak-svg');
      const msgEl = $('.ak-message'), wishEl = $('.ak-wish'), hintEl = $('.ak-hint'), micBtn = $('.ak-mic');
      const match = $('.ak-match'), mflame = $('.ak-mflame'), strip = $('.ak-strip'), box = $('.ak-box');
      const candles = [...el.querySelectorAll('.ak-candle')].sort((a, b) => a.dataset.i - b.dataset.i);
      const cand = i => candles[i - 1];
      const isLit = i => cand(i).classList.contains('lit');

      candles.forEach(c => {
        const i = +c.dataset.i;
        c.querySelector('.ak-fl').style.setProperty('--fd', (1.1 + (i * .37) % .7).toFixed(2) + 's');
        if (i < SUNDAY) c.classList.add('burned');
        if (i === SUNDAY) c.classList.add('target');
      });

      /* ---- Zustand ---- */
      let blaze = 'idle';    // Kranzbrand: idle → burning → (dousing →) out → idle
      let lying = false;     // brennendes Zündholz liegt auf dem Kranz
      function setLit(i, on, { quiet = false } = {}) {
        const c = cand(i);
        if (c.classList.contains('lit') === on) return;
        c.classList.toggle('lit', on);
        if (!on) {
          c.classList.remove('smoulder'); void c.getBoundingClientRect(); c.classList.add('smoulder');
          smoke(i);
          if (!quiet) sound({ type: 'lowpass', f0: 900, f1: 300, dur: .3, vol: .06 });
        } else if (!quiet) {
          sound({ type: 'lowpass', f0: 280, f1: 1400, dur: .45, vol: .09, attack: .05 });
        }
        updateGlow();
      }
      function updateGlow() {
        const n = candles.filter(c => c.classList.contains('lit')).length;
        scene.style.setProperty('--glow', String(n / 4));
      }
      function smoke(i) {
        const wick = cand(i).querySelector('.ak-wick').getBBox();
        const host = svg.querySelector('.ak-smokes');
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('transform', `translate(${r1(wick.x + wick.width / 2)} ${r1(wick.y)})`);
        g.innerHTML = `<path class="ak-smoke" d="M0,0 C-4,-7 4,-13 0,-20 C-4,-27 3,-33 0,-42"/>
                       <path class="ak-smoke" style="animation-delay:.25s" d="M1,-2 C5,-9 -3,-15 1,-22 C5,-29 -2,-35 1,-44"/>`;
        host.appendChild(g);
        later(() => g.remove(), 3200);
      }

      function showMessage(kind, animate) {
        if (kind === 'intro') {
          const n = SUNDAY - 1;
          msgEl.textContent = n === 0
            ? 'Noch brennt keine Kerze – zünd die erste an.'
            : `${WORDS[n][0].toUpperCase() + WORDS[n].slice(1)} ${n === 1 ? 'Kerze brennt' : 'Kerzen brennen'} schon – fehlt nur noch eine.`;
          msgEl.classList.add('intro');
        } else {
          msgEl.textContent = cfg.message || 'Schön, dass du da bist ❤️';
          msgEl.classList.remove('intro');
        }
        if (animate) { msgEl.classList.remove('pop'); void msgEl.offsetWidth; msgEl.classList.add('pop'); }
      }
      function showWish(animate) {
        if (!cfg.wish) return;
        wishEl.classList.remove('off');
        if (animate) { wishEl.classList.remove('pop'); void wishEl.offsetWidth; wishEl.classList.add('pop'); }
      }
      function hint(text, bump, force) {
        if (blaze !== 'idle' && !force) return;   // solange es brennt, bleibt der Feuer-Hinweis stehen
        hintEl.textContent = text;
        if (bump) { hintEl.classList.remove('bump'); void hintEl.offsetWidth; hintEl.classList.add('bump'); }
      }
      const targetName = SUNDAY === 3 ? 'der rosa Kerze' : `der ${ORDINAL[SUNDAY]}n Kerze`;
      const targetAcc = SUNDAY === 3 ? 'die rosa Kerze' : `die ${ORDINAL[SUNDAY]} Kerze`;
      function restoreHint() {
        if (!st.lit) hint(matchLit ? `Jetzt die Flamme an den Docht ${targetName} halten` : 'Zieh das Zündholz über die Reibfläche 🔥');
        else if (st.wished) hint(cfg.wish ? 'Nochmal pusten? 🌬️' : '');
        else hint(cfg.wish ? 'Wünsch dir was – und puste die Kerzen aus 🌬️' : '');
      }

      /* ---- Zündholz ---- */
      let head = { x: 0, y: 0 }, angle = -8;
      let matchLit = false, dragging = false, busy = false, burnTimer = 0;
      const rel = r => { const w = wrap.getBoundingClientRect(); return { x: r.left - w.left, y: r.top - w.top, w: r.width, h: r.height }; };
      const L = () => match.offsetWidth, Hh = () => match.offsetHeight;

      function placeMatch() {
        const h = Hh();
        match.style.transformOrigin = `${h / 2}px ${h / 2}px`;
        match.style.transform = `translate(${r1(head.x - h / 2)}px, ${r1(head.y - h / 2)}px) rotate(${r1(angle)}deg)`;
        mflame.style.left = head.x + 'px';
        mflame.style.top = head.y + 'px';
      }
      function restPose() {
        const b = rel(box.getBoundingClientRect());
        return { x: b.x + b.w * .16, y: b.y + b.h * .34, a: -9 };
      }
      function readyPose() {
        const b = rel(box.getBoundingClientRect());
        const w = wrap.clientWidth;
        return { x: Math.min(b.x + b.w * .92, w - L() * .7), y: Math.max(L() * .3, b.y - L() * .5), a: 50 };
      }
      function setPose(p, instant) {
        match.classList.toggle('ak-drag', !!instant);
        lying = false;
        head = { x: p.x, y: p.y }; angle = p.a;
        placeMatch();
        if (instant) requestAnimationFrame(() => { if (!dragging && !busy) match.classList.remove('ak-drag'); });
      }
      function animateTo(p, ms) {
        return new Promise(res => {
          const from = { ...head, a: angle }, t0 = performance.now();
          lying = false;
          match.classList.add('ak-drag');
          const step = now => {
            const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            head = { x: from.x + (p.x - from.x) * e, y: from.y + (p.y - from.y) * e };
            angle = from.a + (p.a - from.a) * e;
            placeMatch();
            onMove();
            if (k < 1 && alive) raf = requestAnimationFrame(step); else res();
          };
          let raf = requestAnimationFrame(step);
        });
      }

      function ignite() {
        if (matchLit) return;
        matchLit = true;
        match.classList.add('lit');
        mflame.classList.add('on', 'flash');
        later(() => mflame.classList.remove('flash'), 160);
        sound({ type: 'highpass', f0: 2500, f1: 5000, q: .7, dur: .12, vol: .12, attack: .003 });
        later(() => sound({ type: 'lowpass', f0: 300, f1: 2600, dur: .5, vol: .1, attack: .04 }), 60);
        clearTimeout(burnTimer);
        burnTimer = later(() => douse(true), 15000);
        watchWreath(true);
        if (!st.lit) hint(`Jetzt die Flamme an den Docht ${targetName} halten`);
      }
      function douse(withSmoke) {
        if (!matchLit) return;
        matchLit = false;
        lying = false;
        watchWreath(false);
        clearTimeout(burnTimer);
        mflame.classList.remove('on');
        match.classList.remove('lit');
        match.classList.add('burnt');
        if (withSmoke) sound({ type: 'lowpass', f0: 700, f1: 250, dur: .25, vol: .05 });
        if (!dragging) replaceMatch();
        if (!st.lit) hint('Zieh das Zündholz über die Reibfläche 🔥');
      }
      /* abgebranntes Zündholz verschwindet, ein neues liegt wieder auf der Schachtel */
      function replaceMatch() {
        later(() => {
          if (dragging || matchLit || busy) return;
          match.classList.add('hidden');
          later(() => {
            match.classList.remove('burnt', 'hidden');
            setPose(restPose(), true);
          }, 450);
        }, 700);
      }

      /* Flamme nah genug am Docht? */
      function wickPoint(i) {
        const r = cand(i).querySelector('.ak-wick').getBoundingClientRect();
        const w = wrap.getBoundingClientRect();
        return { x: r.left + r.width / 2 - w.left, y: r.top - w.top };
      }
      let lastWarn = 0;
      function onMove() {
        if (!matchLit) return;
        const reach = Math.max(24, scene.clientWidth * .045);
        for (let i = 1; i <= 4; i++) {
          if (isLit(i)) continue;
          const p = wickPoint(i);
          if (Math.hypot(p.x - head.x, p.y - (head.y - 6)) > reach) continue;
          if (i > SUNDAY) {
            if (performance.now() - lastWarn > 2500) { lastWarn = performance.now(); ctx.toast(`Die ist erst am ${ORDINAL[i]}n Advent dran 😉`); }
            continue;
          }
          lightCandle(i);
        }
      }
      function lightCandle(i) {
        setLit(i, true);
        if (!st.lit && i === SUNDAY) {
          st.lit = true; ctx.save();
          showMessage('message', true);
          micBtn.hidden = !cfg.wish;
          hint(cfg.wish ? 'Wünsch dir was – und puste die Kerzen aus 🌬️' : '');
          later(() => ctx.confetti(cand(i).querySelector('.ak-fl').getBoundingClientRect()), 250);
          later(() => { if (!dragging) douse(true); }, 1100);
          if (blaze !== 'idle') micBtn.hidden = true;
        } else if (st.lit && allLit()) {
          hint(cfg.wish ? 'Wünsch dir was – und puste die Kerzen aus 🌬️' : '');
        }
      }
      const allLit = () => { for (let i = 1; i <= SUNDAY; i++) if (!isLit(i)) return false; return true; };

      /* Ziehen & Antippen */
      let down = null, strikeDist = 0, last = null;
      match.addEventListener('pointerdown', e => {
        if (busy) return;
        e.preventDefault(); e.stopPropagation();
        try { match.setPointerCapture(e.pointerId); } catch {}
        ctx.audio && ctx.audio();
        dragging = true;
        lying = false;
        down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
        strikeDist = 0; last = null;
        match.classList.add('ak-drag');
      });
      match.addEventListener('pointermove', e => {
        if (!dragging || !down) return;
        down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
        if (down.moved < 6) return;
        const w = wrap.getBoundingClientRect();
        const l = L();
        const p = {
          x: Math.min(w.width - 6, Math.max(6, e.clientX - w.left - l * .42)),
          y: Math.min(w.height - 6, Math.max(6, e.clientY - w.top - l * .56))
        };
        head = p; angle = 53;
        placeMatch();
        if (!matchLit) {
          const s = rel(strip.getBoundingClientRect()), pad = 12;
          const inside = p.x > s.x - pad && p.x < s.x + s.w + pad && p.y > s.y - pad * 1.6 && p.y < s.y + s.h + pad;
          if (inside && last) {
            const d = Math.hypot(p.x - last.x, p.y - last.y);
            strikeDist += d;
            if (d > 3 && Math.random() < .5) sound({ f0: 3200, q: 1.2, dur: .06, vol: .05, attack: .004 });
            if (strikeDist > Math.max(36, s.w * .45)) ignite();
          } else if (!inside) strikeDist = Math.max(0, strikeDist - 4);
        }
        last = p;
        onMove();
      });
      const endDrag = async e => {
        if (!dragging) return;
        dragging = false;
        const tap = down && down.moved < 8 && performance.now() - down.t < 450;
        down = null;
        match.classList.remove('ak-drag');
        if (tap && !matchLit) {
          busy = true;
          const s = rel(strip.getBoundingClientRect());
          await animateTo({ x: s.x + s.w * .1, y: s.y + s.h * .4, a: 40 }, 320);
          await animateTo({ x: s.x + s.w * .92, y: s.y + s.h * .55, a: 48 }, 260);
          ignite();
          await animateTo(readyPose(), 420);
          busy = false;
          match.classList.remove('ak-drag');
          if (!st.lit) hint(`Jetzt tipp auf ${targetAcc}`);
          return;
        }
        if (matchLit) {
          // brennend auf dem Kranz losgelassen → bleibt dort liegen
          if (FIRE && blaze === 'idle' && headOnWreath()) { lying = true; return; }
          setPose(readyPose());
        }
        else { setPose(restPose()); if (match.classList.contains('burnt')) replaceMatch(); }
      };
      match.addEventListener('pointerup', endDrag);
      match.addEventListener('pointercancel', endDrag);

      /* Kerze antippen: mit brennendem Zündholz anzünden, nach dem Wunsch auch so */
      svg.addEventListener('click', async e => {
        const c = e.target.closest && e.target.closest('.ak-candle');
        if (dragging || busy) return;
        if (!c) { if (FIRE && matchLit && blaze === 'idle') layOnWreath(e); return; }
        const i = +c.dataset.i;
        if (isLit(i)) return;
        if (i > SUNDAY) { ctx.toast(`Die ist erst am ${ORDINAL[i]}n Advent dran 😉`); return; }
        if (matchLit) {
          busy = true;
          const p = wickPoint(i);
          await animateTo({ x: p.x - 2, y: p.y + 4, a: 58 }, 420);
          busy = false;
          if (!isLit(i)) lightCandle(i);
          if (matchLit) later(() => { if (!dragging && !busy && matchLit) setPose(readyPose()); }, 450);
          return;
        }
        if (st.lit) { ctx.audio && ctx.audio(); setLit(i, true); if (allLit()) hint(cfg.wish ? 'Und nochmal pusten? 🌬️' : ''); return; }
        hint('Erst das Zündholz anzünden 🔥', true);
      });

      /* ---- Versteckt: auspusten ---- */
      let micStop = null, energy = 0, lastFrame = 0, quietSince = 0;
      function blownOut() {
        if (micStop) { micStop(); micStop = null; }
        el.classList.remove('ak-blowing');
        micBtn.classList.remove('on');
        micBtn.textContent = '🎤 Auspusten';
        candles.forEach(c => { const f = c.querySelector('.ak-fl-in'); f.style.removeProperty('--k'); f.style.removeProperty('--sy'); });
        if (!st.wished) { st.wished = true; ctx.save(); }
        showWish(true);
        later(() => ctx.confetti(wishEl.getBoundingClientRect()), 200);
        hint('Tipp die Kerzen an, dann brennen sie wieder');
      }
      function extinguishOne() {
        const lit = candles.filter(c => c.classList.contains('lit'));
        if (!lit.length) return;
        const c = lit[Math.floor(Math.random() * lit.length)];
        setLit(+c.dataset.i, false);
        if (lit.length === 1) later(blownOut, 500);
      }
      micBtn.addEventListener('click', async () => {
        if (micStop) { micStop(); micStop = null; el.classList.remove('ak-blowing'); micBtn.classList.remove('on'); micBtn.textContent = '🎤 Auspusten'; return; }
        ctx.audio && ctx.audio();
        try {
          energy = 0; lastFrame = performance.now(); quietSince = lastFrame;
          micStop = await ctx.mic.start(({ level }) => {
            const now = performance.now(), dt = Math.min(.1, (now - lastFrame) / 1000);
            lastFrame = now;
            candles.forEach(c => {
              if (!c.classList.contains('lit')) return;
              const f = c.querySelector('.ak-fl-in');
              const wob = Math.sin(now / 60 + +c.dataset.i) * level;
              f.style.setProperty('--k', `${r1(level * 32 + wob * 10)}deg`);
              f.style.setProperty('--sy', String(r1(Math.max(.35, 1 - level * .65) * 100) / 100));
            });
            if (level > .28) { energy += (level - .2) * dt; quietSince = now; }
            else energy = Math.max(0, energy - dt * .05);
            if (energy > .22) { energy = 0; extinguishOne(); }
            if (now - quietSince > 20000 && micStop) { micStop(); micStop = null; el.classList.remove('ak-blowing'); micBtn.classList.remove('on'); micBtn.textContent = '🎤 Auspusten'; }
          });
          el.classList.add('ak-blowing');
          micBtn.classList.add('on');
          micBtn.textContent = '🌬️ Puste jetzt!';
          hint('Puste kräftig ins Handy …');
        } catch {
          ctx.toast('Kein Mikro? Dann wisch schnell über die Flammen 😊');
          hint('Wisch schnell über die Flammen 🌬️');
        }
      });

      /* Ohne Mikro: schnell über die Flammen wischen */
      let swipe = null;
      scene.addEventListener('pointerdown', e => { swipe = { x: e.clientX, y: e.clientY, t: performance.now() }; });
      scene.addEventListener('pointermove', e => {
        const now = performance.now();
        if (!st.lit || dragging || busy) { swipe = { x: e.clientX, y: e.clientY, t: now }; return; }
        if (e.pointerType !== 'mouse' && !(e.buttons & 1)) { swipe = null; return; }
        if (!swipe) { swipe = { x: e.clientX, y: e.clientY, t: now }; return; }
        const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, dt = Math.max(1, now - swipe.t);
        const speed = Math.hypot(dx, dy) / dt;
        if (speed > 1.4) {
          candles.forEach(c => {
            if (!c.classList.contains('lit')) return;
            const r = c.querySelector('.ak-flk').getBoundingClientRect();
            const fx = r.left + r.width / 2, fy = r.top + r.height / 2;
            // Abstand Flamme ↔ Wischstrecke
            const len2 = dx * dx + dy * dy || 1;
            const k = Math.max(0, Math.min(1, ((fx - swipe.x) * dx + (fy - swipe.y) * dy) / len2));
            const d = Math.hypot(swipe.x + dx * k - fx, swipe.y + dy * k - fy);
            if (d < Math.max(28, r.height * 1.2)) {
              const lit = candles.filter(x => x.classList.contains('lit')).length;
              setLit(+c.dataset.i, false);
              if (lit === 1) later(blownOut, 500);
            }
          });
        }
        swipe = { x: e.clientX, y: e.clientY, t: now };
      });
      scene.addEventListener('pointerleave', () => { swipe = null; });

      /* ---- Versteckt: brennendes Zündholz auf dem Kranz liegen lassen → der Kranz brennt ---- */
      const NS = 'http://www.w3.org/2000/svg';
      const fx = svg.querySelector('.ak-fx'), fireBtn = $('.ak-firebtn'), mist = $('.ak-mist');
      const spots = [...svg.querySelectorAll('.ak-burn')]
        .map(g => ({ el: g, i: +g.dataset.i, t: +g.dataset.t, x: +g.dataset.x, y: +g.dataset.y, state: 0, wait: 0 }))
        .sort((a, b) => a.i - b.i);
      const sprigsBy = Array.from({ length: FIRE_N }, () => []), berriesBy = Array.from({ length: FIRE_N }, () => []);
      svg.querySelectorAll('.ak-sp').forEach(u => sprigsBy[+u.dataset.b].push(u));
      svg.querySelectorAll('.ak-bg').forEach(g => berriesBy[+g.dataset.b].push(g));
      const RING = Array.from({ length: 120 }, (_, k) => {
        const t = k / 120 * Math.PI * 2;
        return { x: C.x + RX * Math.cos(t), y: C.y + RY * Math.sin(t) };
      });
      let NOZZLE = { x: 40, y: 250 };      // von hier kommt der Löschschaum (= Düse der Figur)
      const helper = $('.ak-helper'), fig = helper && helper.querySelector('.ffig');
      const WALK = 1300;                    // ms für den Weg herein bzw. hinaus
      const SPREAD = 5200, LIFE = 15000;   // ms: einmal rundherum / so lange brennt eine Stelle
      let fxTimer = 0, fireSnd = null, dwellTimer = 0, dwell = 0, smoked = false;
      const cancel = t => { clearTimeout(t); timers.delete(t); };
      const rand = (a, b) => a + Math.random() * (b - a);
      const svgEl = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

      function clientToSvg(cx, cy) {
        const m = svg.getScreenCTM();
        if (!m) return null;
        const p = svg.createSVGPoint(); p.x = cx; p.y = cy;
        return p.matrixTransform(m.inverse());
      }
      /* Liegt der Punkt (SVG-Koordinaten) auf dem Tannengrün – und nicht auf einer Kerze? */
      function onWreath(p) {
        let best = Infinity;
        for (const q of RING) best = Math.min(best, Math.hypot(q.x - p.x, q.y - p.y));
        if (best > 26) return false;
        return !candles.some(c => {
          const b = c.querySelector('path').getBBox();
          return p.x > b.x - 4 && p.x < b.x + b.width + 4 && p.y > b.y - 16 && p.y < b.y + b.height - 10;
        });
      }
      function headOnWreath() {
        const w = wrap.getBoundingClientRect(), b = box.getBoundingClientRect();
        const cx = w.left + head.x, cy = w.top + head.y;
        if (cx > b.left && cx < b.right && cy > b.top && cy < b.bottom) return null;   // auf der Schachtel
        const p = clientToSvg(cx, cy);
        return p && onWreath(p) ? p : null;
      }
      /* am Handy: mit brennendem Zündholz auf den Kranz tippen legt es dort ab */
      async function layOnWreath(e) {
        const p = clientToSvg(e.clientX, e.clientY);
        if (!p || !onWreath(p)) return;
        const w = wrap.getBoundingClientRect();
        busy = true;
        await animateTo({ x: e.clientX - w.left, y: e.clientY - w.top, a: 34 }, 420);
        busy = false;
        match.classList.remove('ak-drag');
        if (matchLit && blaze === 'idle') lying = true;
      }

      /* solange das Zündholz brennt: bleibt die Flamme lang genug auf dem Kranz? */
      function watchWreath(on) {
        clearInterval(dwellTimer); dwellTimer = 0; dwell = 0; smoked = false;
        if (on && FIRE) dwellTimer = setInterval(tickWreath, 100);
      }
      function tickWreath() {
        if (!alive || !matchLit) { watchWreath(false); return; }
        const p = blaze === 'idle' && !busy && (dragging || lying) ? headOnWreath() : null;
        if (!p) { dwell = 0; smoked = false; return; }
        dwell += 100;
        if (dwell >= 600 && !smoked) {   // erst kokelt es nur …
          smoked = true;
          puff(p.x, p.y - 4, true);
          sound({ type: 'bandpass', f0: 3000, q: 3, dur: .04, vol: .06, attack: .002 });
        }
        if (dwell >= 1600) { dwell = 0; igniteWreath(p); }   // … dann brennt es
      }

      function igniteWreath(p) {
        if (blaze !== 'idle') return;
        blaze = 'burning';
        el.classList.add('ak-onfire');
        const t0 = (Math.atan2((p.y - C.y) / RY, (p.x - C.x) / RX) / D + 360) % 360;
        if (lying) douse(false);   // das liegende Zündholz verbrennt mit
        sound({ type: 'lowpass', f0: 200, f1: 1600, dur: .8, vol: .16, attack: .06 });
        ctx.toast('Ups … der Kranz brennt! 🔥');
        hint('Schnell, lösch das Feuer!', true, true);
        fireBtn.textContent = '🧯 Löschen';
        fireBtn.classList.add('alarm');
        fireBtn.hidden = false;
        micBtn.hidden = true;
        spots.forEach(s => {
          const d = Math.abs(((s.t - t0 + 540) % 360) - 180);
          s.wait = later(() => lightSpot(s), d / 180 * SPREAD + Math.random() * 250);
        });
        try { fireSnd = rumble(ctx.audio && ctx.audio()); } catch { fireSnd = null; }
        fxTimer = setInterval(fxTick, 110);
      }
      function lightSpot(s) {
        if (blaze !== 'burning' || s.state) return;
        s.state = 1;
        s.el.classList.add('on');
        later(() => { if (s.state === 1) setSprigs(s.i, 's'); }, 450);   // angesengt
        s.wait = later(() => spotOut(s), LIFE + Math.random() * 4000);
        updateFire();
      }
      function spotOut(s) {
        if (s.state !== 1) return;
        s.state = 2;
        s.el.classList.remove('on');
        setSprigs(s.i, 'c');   // verkohlt
        puff(s.x, s.y - 10);
        updateFire();
        if (blaze === 'burning' && spots.every(x => x.state === 2)) endFire(false);
      }
      /* Zweige einer Brandstelle umfärben: '' grün, 's' angesengt, 'c' verkohlt */
      function setSprigs(b, stage) {
        sprigsBy[b].forEach(u => u.setAttribute('href', `#ak-sp${u.dataset.v}${stage || u.dataset.d}`));
        berriesBy[b].forEach(g => g.classList.toggle('ak-charred', stage === 'c'));
      }
      function updateFire() {
        const n = spots.filter(s => s.state === 1).length / FIRE_N;
        scene.style.setProperty('--fire', n.toFixed(2));
        if (fireSnd) fireSnd.level(n);
      }

      /* Funken, Rauch und Knistern */
      function fxTick() {
        const burning = spots.filter(s => s.state === 1);
        if (!burning.length) return;
        const s = burning[Math.random() * burning.length | 0];
        if (!ctx.reduced) {
          const c = svgEl('circle', { class: 'ak-spark', cx: r1(s.x + rand(-9, 9)), cy: r1(s.y - rand(8, 24)), r: r1(rand(.9, 1.9)), fill: Math.random() < .5 ? '#ffd27a' : '#ff9a3c' });
          c.style.setProperty('--dx', r1(rand(-16, 16)) + 'px');
          c.style.setProperty('--dy', r1(rand(-80, -40)) + 'px');
          c.style.animationDuration = rand(.9, 1.7).toFixed(2) + 's';
          fx.appendChild(c);
          later(() => c.remove(), 1800);
        }
        if (Math.random() < .22) puff(s.x + rand(-6, 6), s.y - 26);
        if (Math.random() < .25 + burning.length / FIRE_N * .5) {
          sound({ type: 'bandpass', f0: rand(1500, 5000), q: 3, dur: rand(.025, .07), vol: rand(.03, .11), attack: .002 });
        }
      }
      function puff(x, y, small) {
        const c = svgEl('circle', { class: 'ak-puff', cx: r1(x), cy: r1(y), r: small ? 5 : 10, fill: 'url(#ak-smokeg)' });
        c.style.setProperty('--dx', r1(rand(-14, 14)) + 'px');
        c.style.setProperty('--o', small ? '.9' : '.75');
        fx.appendChild(c);
        later(() => c.remove(), 2700);
      }

      /* 🧯 Löschen: die Figur kommt von links, sprüht, und der Schaum löscht Stelle für Stelle */
      function extinguish() {
        if (blaze !== 'burning') return;
        blaze = 'dousing';
        fireBtn.classList.remove('alarm');
        fireBtn.hidden = true;
        spots.forEach(s => { if (s.state === 0) cancel(s.wait); });   // Stellen, die noch nicht brennen, bleiben grün
        hint('Keine Sorge – Hilfe naht! 🧯', false, true);
        helperIn(spray);
      }
      function spray() {
        if (blaze !== 'dousing') return;
        spots.forEach(s => { if (s.state === 1) cancel(s.wait); });
        NOZZLE = helperNozzle() || NOZZLE;
        fig.classList.add('ffig--spray');
        sound({ type: 'bandpass', f0: 2400, f1: 800, q: .6, dur: 1.8, vol: .16, attack: .08 });
        mist.classList.add('on');
        later(() => mist.classList.remove('on'), 1100);
        const burning = spots.filter(s => s.state === 1)
          .sort((a, b) => Math.hypot(NOZZLE.x - a.x, NOZZLE.y - a.y) - Math.hypot(NOZZLE.x - b.x, NOZZLE.y - b.y));
        const step = Math.min(90, 1300 / Math.max(1, burning.length));
        burning.forEach((s, k) => later(() => { foam(s); later(() => spotOut(s), 380); }, k * step));
        const total = burning.length * step + 700;
        later(() => endFire(true), total);
        later(() => helperCheer(helperOut), total + 350);
      }

      /* Figur: steht vorne links am Kranz, die Düse auf Höhe des Kranzes */
      function helperLayout() {
        const sc = scene.getBoundingClientRect(), m = svg.getScreenCTM();
        const at = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(m); return { x: q.x - sc.left, y: q.y - sc.top }; };
        const H = Math.min(190 * m.a, sc.height * .6), W = H * 262 / 366;
        const aim = at(48, 240);   // linkes vorderes Ende des Kranzes
        return {
          W,
          left: Math.max(-.12 * W, aim.x - NOZ_FX * W),
          top: Math.min(aim.y - NOZ_FY * H, sc.height - 4 - FEET_FY * H)
        };
      }
      function helperNozzle() {
        const r = fig.getBoundingClientRect();
        return clientToSvg(r.left + NOZ_FX * r.width, r.top + NOZ_FY * r.height);
      }
      const offstage = l => `translateX(${r1(-(l.left + l.W + 40))}px)`;
      function footsteps() {
        for (let t = 0; t < WALK; t += 400) later(() => sound({ type: 'lowpass', f0: 240, f1: 110, dur: .09, vol: .06, attack: .005 }), t);
      }
      let hl = null;
      function helperIn(done) {
        hl = helperLayout();
        Object.assign(helper.style, { left: r1(hl.left) + 'px', top: r1(hl.top) + 'px', width: r1(hl.W) + 'px', transition: 'none', opacity: '' });
        fig.classList.remove('ffig--spray', 'ffig--walk', 'ffig--jump');
        helper.classList.remove('away');
        helper.hidden = false;
        if (ctx.reduced) {
          helper.style.transform = 'none'; helper.style.opacity = '0';
          void helper.offsetWidth;
          helper.style.transition = 'opacity .4s'; helper.style.opacity = '1';
          later(done, 450);
          return;
        }
        helper.style.transform = offstage(hl);
        void helper.offsetWidth;
        fig.classList.add('ffig--walk');
        helper.style.transition = `transform ${WALK}ms linear`;
        helper.style.transform = 'translateX(0px)';
        footsteps();
        later(() => { fig.classList.remove('ffig--walk'); done(); }, WALK);
      }
      /* nach dem erfolgreichen Löschen: Jubelsprung (ein Sprung dauert 1,6 s) */
      const JUMPS = 2;
      function helperCheer(done) {
        fig.classList.remove('ffig--spray');
        if (ctx.reduced) { done(); return; }
        fig.classList.add('ffig--jump');
        for (let k = 0; k < JUMPS; k++) {   // Absprung und Landung hörbar machen
          later(() => sound({ type: 'lowpass', f0: 300, f1: 140, dur: .08, vol: .05, attack: .005 }), k * 1600 + 290);
          later(() => sound({ type: 'lowpass', f0: 260, f1: 100, dur: .12, vol: .08, attack: .005 }), k * 1600 + 900);
        }
        later(() => { fig.classList.remove('ffig--jump'); done(); }, JUMPS * 1600);
      }
      function helperOut() {
        fig.classList.remove('ffig--spray', 'ffig--jump');
        if (ctx.reduced) {
          helper.style.opacity = '0';
          later(() => { helper.hidden = true; }, 450);
          return;
        }
        helper.classList.add('away');   // dreht sich um …
        later(() => {                   // … und geht wieder
          fig.classList.add('ffig--walk');
          helper.style.transform = offstage(hl);
          footsteps();
          later(() => { fig.classList.remove('ffig--walk'); helper.classList.remove('away'); helper.hidden = true; }, WALK);
        }, 350);
      }
      function foam(s) {
        for (let k = 0; k < 4; k++) {
          const x = s.x + rand(-10, 10), y = s.y - rand(0, 22);
          const c = svgEl('circle', { class: 'ak-foam', cx: r1(x), cy: r1(y), r: r1(rand(5, 9)), fill: 'url(#ak-foamg)' });
          c.style.setProperty('--fx', r1(NOZZLE.x - x) + 'px');
          c.style.setProperty('--fy', r1(NOZZLE.y - y) + 'px');
          c.style.setProperty('--ex', r1(rand(-8, 8)) + 'px');
          c.style.setProperty('--ey', r1(rand(-16, -4)) + 'px');
          c.style.animationDelay = k * 40 + 'ms';
          fx.appendChild(c);
          later(() => c.remove(), 1300);
        }
      }
      function endFire(doused) {
        if (blaze !== 'burning' && blaze !== 'dousing') return;
        blaze = 'out';
        el.classList.remove('ak-onfire');
        clearInterval(fxTimer); fxTimer = 0;
        spots.forEach(s => { if (s.state === 1) spotOut(s); });
        if (fireSnd) { fireSnd.stop(); fireSnd = null; }
        updateFire();
        const burnt = spots.filter(s => s.state === 2).length;
        hint(!doused ? 'Tja … der war einmal grün 🙈'
          : burnt < FIRE_N * .5 ? 'Puh – gerade nochmal gutgegangen 😅'
          : 'Gelöscht … aber ein bisserl angekokelt 😅', false, true);
        fireBtn.classList.remove('alarm');
        fireBtn.textContent = '🌲 Neuer Kranz';
        fireBtn.hidden = false;
      }
      function renewWreath() {
        if (blaze !== 'out') return;
        blaze = 'idle';
        spots.forEach(s => { s.state = 0; s.el.classList.remove('on'); });
        for (let b = 0; b < FIRE_N; b++) later(() => { if (spots[b].state === 0) setSprigs(b, ''); }, b * 25);   // wird rundherum wieder grün
        sound({ type: 'bandpass', f0: 4200, f1: 2600, q: .8, dur: .5, vol: .07, attack: .05 });
        fireBtn.hidden = true;
        micBtn.hidden = !(st.lit && cfg.wish);
        restoreHint();
        ctx.toast('Frisch vom Christkindlmarkt 🌲');
      }
      if (FIRE) fireBtn.addEventListener('click', () => {
        ctx.audio && ctx.audio();
        if (blaze === 'burning') extinguish();
        else if (blaze === 'out') renewWreath();
      });

      /* ---- Anfangszustand ---- */
      for (let i = 1; i < SUNDAY; i++) setLit(i, true, { quiet: true });
      if (st.lit) {
        setLit(SUNDAY, true, { quiet: true });
        showMessage('message');
        micBtn.hidden = !cfg.wish;
        if (st.wished) { showWish(false); hint(cfg.wish ? 'Nochmal pusten? 🌬️' : ''); }
        else hint(cfg.wish ? 'Wünsch dir was – und puste die Kerzen aus 🌬️' : '');
      } else {
        showMessage('intro');
        hint('Zieh das Zündholz über die Reibfläche 🔥');
      }
      updateGlow();

      let alive = true;
      /* Zündholzschachtel rechts unter den Kranz legen */
      function placeBox() {
        const vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect(), sc = scene.getBoundingClientRect();
        if (!r.width || !vb.width) return;
        const k = Math.min(r.width / vb.width, r.height / vb.height);
        const ox = r.left + (r.width - vb.width * k) / 2 - sc.left, oy = r.top + (r.height - vb.height * k) / 2 - sc.top;
        const bw = box.offsetWidth, bh = box.offsetHeight;
        const x = Math.max(8, Math.min(sc.width - bw - 8, ox + (298 - vb.x) * k));
        const y = Math.max(8, Math.min(sc.height - bh - 8, oy + (272 - vb.y) * k));
        Object.assign(box.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
      }
      const placeRest = () => { placeBox(); if (!dragging && !busy && !lying) setPose(matchLit ? readyPose() : restPose(), true); };
      const ro = new ResizeObserver(placeRest);
      ro.observe(wrap); ro.observe(scene);
      requestAnimationFrame(placeRest);

      return () => {
        alive = false;
        ro.disconnect();
        if (micStop) { micStop(); micStop = null; }
        timers.forEach(clearTimeout); timers.clear();
        clearTimeout(burnTimer);
        clearInterval(dwellTimer); clearInterval(fxTimer);
        if (fireSnd) { fireSnd.stop(); fireSnd = null; }
      };
    }
  });
})();
