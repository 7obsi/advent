/* =====================================================================
   Barbarazweig – steht neben dem Countdown im Kopfbereich.
   Am 4. Dezember (Barbaratag) geschnitten: kleine Knospen. Jeden Tag gehen
   ein paar mehr auf, am 24. blüht der ganze Zweig. Antippen → große Ansicht.
   ===================================================================== */
function buildBarbarazweig(host, { now, year, reduced, openPanel }) {
  if (!host) return;
  const CUT = new Date(year, 11, 4);          // Barbaratag
  const BLOOM = new Date(year, 11, 24);       // Heiligabend
  const SEEN_KEY = 'advent-barbara-' + year;

  /* Fortschritt 0…1 – wächst auch im Laufe des Tages ein kleines Stück */
  function progress(d) {
    return Math.min(1, Math.max(0, (d - CUT) / (BLOOM - CUT)));
  }
  if (now() < CUT) return;                    // vor dem Barbaratag gibt's noch keinen Zweig

  /* ---------- Geometrie (viewBox 0 0 100 150) ---------- */
  const bez = (s, t) => {
    const u = 1 - t;
    return [
      u * u * u * s[0][0] + 3 * u * u * t * s[1][0] + 3 * u * t * t * s[2][0] + t * t * t * s[3][0],
      u * u * u * s[0][1] + 3 * u * u * t * s[1][1] + 3 * u * t * t * s[2][1] + t * t * t * s[3][1]
    ];
  };
  const tangent = (s, t) => {
    const a = bez(s, Math.max(0, t - .01)), b = bez(s, Math.min(1, t + .01));
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const twig = (from, c1, c2, to, w, sites) => ({ s: [from, c1, c2, to], w, sites });
  const at = (tw, t) => bez(tw.s, t);

  const main1 = twig([51, 128], [49, 102], [55, 74], [49, 48], 2.6, [.55, .8]);
  const main2 = twig([49, 48], [45, 30], [48, 16], [46, 5], 1.7, [.3, .6, .85, 1]);
  const l1 = twig(at(main1, .42), [42, 86], [31, 76], [17, 64], 1.3, [.35, .6, .82, 1]);
  const r1 = twig(at(main1, .74), [63, 66], [72, 54], [85, 45], 1.25, [.3, .55, .8, 1]);
  const l2 = twig(at(main2, .22), [40, 33], [33, 27], [23, 17], 1.05, [.45, .75, 1]);
  const r2 = twig(at(main2, .48), [54, 21], [60, 15], [69, 7], .95, [.5, .8, 1]);
  const l1a = twig(at(l1, .55), [30, 70], [28, 60], [25, 50], .75, [.6, 1]);
  const r1a = twig(at(r1, .5), [72, 50], [75, 40], [77, 31], .75, [.6, 1]);
  const r1b = twig(at(r1, .28), [66, 70], [71, 71], [76, 75], .65, [1]);
  const l2a = twig(at(l2, .5), [34, 22], [36, 14], [37, 9], .6, [1]);
  const TWIGS = [main1, main2, l1, r1, l2, r2, l1a, r1a, r1b, l2a];

  /* Blütenstellen, abwechselnd links/rechts vom Zweig, mit festen Zufallswerten */
  let seed = 4122026;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const SITES = [];
  TWIGS.forEach(tw => tw.sites.forEach((t, i) => {
    const [x, y] = at(tw, t), [tx, ty] = tangent(tw.s, t);
    const side = t === 1 ? 0 : (i % 2 ? 1 : -1) * (1.6 + rnd());
    SITES.push({ x: x - ty * side, y: y + tx * side, r: 3 + rnd() * 1.1, rot: rnd() * 72, tilt: .75 + rnd() * .25 });
  }));
  /* Reihenfolge des Aufblühens: zufällig, aber unten etwas früher als oben */
  SITES.map((s, i) => ({ i, k: rnd() * .6 + (150 - s.y) / 150 * .4 }))
    .sort((a, b) => a.k - b.k)
    .forEach((o, rank) => { SITES[o.i].start = rank / (SITES.length - 1) * .7; });

  const stageOf = (site, p) => Math.min(1, Math.max(0, (p - site.start) / .3 + .12));
  const f = n => Math.round(n * 100) / 100;

  function blossom(site, s, uid) {
    const { x, y, r, rot, tilt } = site;
    if (s < .2) {               // schlafende Knospe
      const k = .55 + s * 2;
      return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(.7 * k)}" ry="${f(1.05 * k)}" fill="#7a3a42" transform="rotate(${f(rot - 36)} ${f(x)} ${f(y)})"/>`;
    }
    if (s < .45) {              // Knospe wird rosa und dicker
      const k = (s - .2) / .25;
      return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(.95 + k * .6)}" ry="${f(1.35 + k * .8)}" fill="url(#${uid}bud)" transform="rotate(${f(rot - 36)} ${f(x)} ${f(y)})"/>`;
    }
    const k = Math.min(1, (s - .45) / .45);        // 0 = gerade aufgegangen, 1 = ganz offen
    const pr = r * (.45 + .55 * k);
    let petals = '';
    for (let i = 0; i < 5; i++) {
      const a = rot + i * 72, d = pr * .52;
      const px = x + Math.cos(a * Math.PI / 180) * d * tilt, py = y + Math.sin(a * Math.PI / 180) * d;
      petals += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(pr * .55)}" ry="${f(pr * .42 * (.7 + .3 * k))}" transform="rotate(${f(a)} ${f(px)} ${f(py)})"/>`;
    }
    const stamens = k > .5
      ? Array.from({ length: 6 }, (_, i) => {
          const a = (rot + i * 60 + 30) * Math.PI / 180, d = pr * .32;
          return `<circle cx="${f(x + Math.cos(a) * d)}" cy="${f(y + Math.sin(a) * d)}" r=".28" fill="#ffe28a"/>`;
        }).join('')
      : '';
    return `<g opacity="${f(.75 + .25 * k)}"><g fill="url(#${uid}petal)">${petals}</g>
      <circle cx="${f(x)}" cy="${f(y)}" r="${f(pr * .22)}" fill="#e2668a"/>${stamens}</g>`;
  }

  let uidN = 0;
  function svg(p, { falling = false } = {}) {
    const uid = 'bz' + (++uidN);
    const branches = TWIGS.map(tw => {
      const [a, b, c, d] = tw.s;
      const path = `M${f(a[0])} ${f(a[1])}C${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])} ${f(d[0])} ${f(d[1])}`;
      return `<path d="${path}" stroke="#7d5243" stroke-width="${tw.w}"/>
              <path d="${path}" stroke="#a77a62" stroke-width="${f(tw.w * .35)}" transform="translate(-.25 -.2)" opacity=".7"/>`;
    }).join('');
    const flowers = SITES.map(s => blossom(s, stageOf(s, p), uid)).join('');
    const petals = falling
      ? Array.from({ length: 14 }, (_, i) =>
          `<ellipse class="bz-fall" cx="${f(12 + (i * 37) % 78)}" cy="-4" rx="1.3" ry=".9" fill="#ffd3e1"
            style="animation-delay:${f(i * .9)}s;animation-duration:${f(9 + (i % 5) * 1.7)}s"/>`).join('')
      : '';
    return `<svg viewBox="0 0 100 150" aria-hidden="true">
      <defs>
        <radialGradient id="${uid}petal" cx="50%" cy="50%" r="60%">
          <stop offset="0" stop-color="#ff9fbd"/><stop offset=".45" stop-color="#ffd3e1"/><stop offset="1" stop-color="#fff4f8"/>
        </radialGradient>
        <linearGradient id="${uid}bud" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#8f3f52"/><stop offset="1" stop-color="#f29ab7"/>
        </linearGradient>
        <linearGradient id="${uid}glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".35" stop-color="#fff" stop-opacity=".04"/>
          <stop offset=".8" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/>
        </linearGradient>
      </defs>
      <g class="bz-sway">
        <g fill="none" stroke-linecap="round">${branches}</g>
        <g class="bz-flowers">${flowers}</g>
      </g>
      ${petals}
      <path d="M36 108 Q35 116 37 126 Q38 140 42 147 L58 147 Q62 140 63 126 Q65 116 64 108 Z" fill="url(#${uid}glass)" stroke="rgba(255,255,255,.4)" stroke-width=".7"/>
      <path d="M37.6 122 Q38.4 138 42.6 145.4 L57.4 145.4 Q61.6 138 62.4 122 Z" fill="rgba(106,168,255,.18)"/>
      <path d="M39.5 112 Q38.6 124 41 136" stroke="rgba(255,255,255,.45)" stroke-width=".8" fill="none" stroke-linecap="round"/>
      <ellipse cx="50" cy="108" rx="14" ry="1.6" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".6"/>
    </svg>`;
  }

  /* ---------- Kopfbereich ---------- */
  const p = progress(now());
  let lastSeen = 0;
  try { lastSeen = parseFloat(localStorage.getItem(SEEN_KEY)) || 0; } catch {}
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'bz-btn' + (p >= 1 ? ' bloom' : '');
  btn.setAttribute('aria-label', 'Barbarazweig ansehen');
  host.appendChild(btn);
  host.hidden = false;

  /* neue Blüten seit dem letzten Besuch wachsen sichtbar nach */
  function grow(target, from, to, ms) {
    if (reduced || to - from < .01) { target.innerHTML = svg(to, { falling: to >= 1 }); return () => {}; }
    let raf = 0;
    const t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      target.innerHTML = svg(from + (to - from) * e, { falling: k >= 1 && to >= 1 });
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }
  const startP = Math.min(p, lastSeen || p);
  btn.innerHTML = svg(startP);
  setTimeout(() => grow(btn, startP, p, 2600), 900);
  try { localStorage.setItem(SEEN_KEY, String(p)); } catch {}

  /* ---------- Große Ansicht ---------- */
  btn.addEventListener('click', () => {
    const n = now(), q = progress(n);
    const daysLeft = Math.ceil((BLOOM - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
    const status = q >= 1
      ? '<p><strong>Er blüht! 🌸</strong> Genau rechtzeitig – frohe Weihnachten, Maus.</p>'
      : `<p>${q < .05 ? 'Noch schläft er' : q < .5 ? 'Die ersten Knospen gehen auf' : 'Er blüht schon richtig schön'} – noch <strong>${daysLeft} ${daysLeft === 1 ? 'Tag' : 'Tage'}</strong> bis Heiligabend.</p>`;
    openPanel({
      label: 'Barbaratag · 4. Dezember',
      title: 'Dein Barbarazweig',
      html: `
        <p>Am Barbaratag schneidet man einen Kirschzweig und stellt ihn ins Wasser. Blüht er bis Weihnachten, bringt das Glück fürs ganze nächste Jahr.</p>
        <p>Dieser hier ist für dich – schau ab und zu nach, wie er wächst.</p>
        ${status}
        <p class="signature">Deine kleine Tobsimaus</p>`,
      build(el) {
        el.classList.add('bz-big');
        el.innerHTML = '<div class="bz-stage"></div>';
        return grow(el.firstChild, Math.max(0, q - .08), q, 1800);
      }
    });
  });
}
