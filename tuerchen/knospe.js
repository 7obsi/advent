/* =====================================================================
   Türchen-Baustein „knospe“ – eine Knospe in einer kleinen Glasvase,
   die sich jeden Tag ein Stück weiter öffnet (from … until, z. B. 19.–24.).
   Versteckt: Die Rückseite des Türchens im Kalender zeigt die Knospe
   im heutigen Zustand – man sieht sie dort mitwachsen.
   cfg: { from: 19, until: 24, waiting: "…", final: "…" }
   ===================================================================== */
(() => {
  const r = n => Math.round(n * 10) / 10;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* Wie weit ist sie heute offen? 0 = Knospe, 1 = ganz aufgeblüht */
  function openness(now, from, until) {
    const m = now.getMonth(), d = now.getDate();
    const day = m === 11 ? d : m < 6 ? 99 : 0;     // Jänner–Juni: Weihnachten ist vorbei
    return { p: clamp((day - from) / Math.max(1, until - from), 0, 1), day };
  }

  /* ---------- Zeichnung (viewBox 0 50 300 370) ---------- */
  const B = [150, 200];   // Ansatz der Blüte

  function petal(len, w, ang, fill, extra = '') {
    const d = `M0 0C${r(w * 1.15)} ${r(-len * .18)} ${r(w * 1.1)} ${r(-len * .78)} ${r(w * .32)} ${r(-len * .97)}` +
      `Q0 ${r(-len * 1.05)} ${r(-w * .32)} ${r(-len * .97)}C${r(-w * 1.1)} ${r(-len * .78)} ${r(-w * 1.15)} ${r(-len * .18)} 0 0Z`;
    return `<g transform="translate(${B[0]} ${B[1]}) rotate(${r(ang)})"><path d="${d}" fill="${fill}" stroke="rgba(110,20,50,.32)" stroke-width=".8"/>${extra}</g>`;
  }
  const vein = len => `<path d="M0 -6Q2 ${r(-len * .5)} 0 ${r(-len * .86)}" stroke="rgba(255,255,255,.2)" stroke-width="1" fill="none"/>`;

  function flowerParts(p, pfx) {
    const e = ease(p);
    const L = (a, b) => a + (b - a) * e;
    let s = '';
    for (const k of [-1, 1]) s += petal(50, 9, k * L(24, 74), `url(#${pfx}-sep)`);
    for (const k of [-1, -.5, 0, .5, 1]) {
      const len = 92 * L(.95, 1.06);
      s += petal(len, len * L(.27, .42), k * L(9, 66), `url(#${pfx}-back)`, vein(len));
    }
    for (const k of [-1, -1 / 3, 1 / 3, 1]) {
      const len = 88 * L(.97, 1.02);
      s += petal(len, len * L(.29, .45), k * L(5, 42), `url(#${pfx}-mid)`, vein(len));
    }
    for (const k of [-1, 1]) {
      const len = 84 * L(1, .96);
      s += petal(len, len * L(.33, .44), k * L(3, 24), `url(#${pfx}-front)`, vein(len));
    }
    const cl = 84 * (1 - .42 * e * e);
    s += petal(cl, cl * L(.35, .52), 0, `url(#${pfx}-front)`, vein(cl));
    for (const k of [-1, 1]) s += petal(46, 8, k * L(12, 118), `url(#${pfx}-sep)`);
    // Herz der Blüte: goldenes Leuchten + Staubgefäße, erst wenn sie fast offen ist
    const c = clamp((p - .72) / .28, 0, 1);
    if (c > 0) {
      const cx = 150, cy = 150;
      s += `<g opacity="${r(c)}"><circle cx="${cx}" cy="${cy + 4}" r="${r(14 + 22 * c)}" fill="url(#${pfx}-core)"/>`;
      for (let k = 0; k < 11; k++) {
        const a = -Math.PI * .92 + k * Math.PI * .84 / 10, x = cx + Math.cos(a) * 19, y = cy + 8 + Math.sin(a) * 12;
        s += `<path d="M${cx} ${cy + 16}L${r(x)} ${r(y)}" stroke="rgba(255,226,140,.8)" stroke-width="1"/><circle cx="${r(x)}" cy="${r(y)}" r="2.3" fill="#ffd66e"/>`;
      }
      s += '</g>';
    }
    return s;
  }

  function defs(pfx) {
    const lg = (id, a, b) => `<linearGradient id="${pfx}-${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    return lg('back', '#a8335a', '#ee8eac') + lg('mid', '#c2436b', '#ffa9c2') + lg('front', '#d65a80', '#ffd0dd') +
      lg('sep', '#2f6a40', '#86b87e') +
      `<linearGradient id="${pfx}-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5c9a5c"/><stop offset="1" stop-color="#2f6a40"/></linearGradient>` +
      `<radialGradient id="${pfx}-core"><stop offset="0" stop-color="#fffbe6"/><stop offset=".45" stop-color="#ffe08a" stop-opacity=".95"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="${pfx}-halo"><stop offset="0" stop-color="#ffd98a" stop-opacity=".8"/><stop offset=".55" stop-color="#ff9ec0" stop-opacity=".2"/><stop offset="1" stop-color="#c38bff" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="${pfx}-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bfe3ff" stop-opacity=".22"/><stop offset=".45" stop-color="#ffffff" stop-opacity=".06"/><stop offset="1" stop-color="#9cc9ff" stop-opacity=".2"/></linearGradient>` +
      `<clipPath id="${pfx}-vclip"><path d="${VASE}"/></clipPath>`;
  }

  const VASE = 'M137 302C137 320 121 332 113 352C105 374 109 404 150 408C191 404 195 374 187 352C179 332 163 320 163 302Z';

  function plantSVG(p, pfx, withSparkles) {
    const sparkles = withSparkles ? [[78, 120, .9, 0], [222, 102, 1.1, .5], [96, 72, .7, 1.1], [210, 170, .8, 1.6], [60, 186, .6, .8], [240, 136, .7, 2]]
      .map(([x, y, s, d]) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="kn-spark" style="animation-delay:${d}s" d="M0 -9L2 -2L9 0L2 2L0 9L-2 2L-9 0L-2 -2Z" fill="#fff4d6"/></g>`).join('') : '';
    return `
      <svg class="kn-svg" viewBox="0 50 300 370" aria-hidden="true">
        <defs>${defs(pfx)}</defs>
        <circle class="kn-halo" cx="150" cy="150" r="100" fill="url(#${pfx}-halo)"/>
        <ellipse cx="150" cy="410" rx="52" ry="6" fill="rgba(0,0,0,.35)"/>
        <g class="kn-plant">
          <path d="M150 200C146 246 154 290 150 402" stroke="#4f8a52" stroke-width="4.2" fill="none" stroke-linecap="round"/>
          <path d="M151 262C170 250 196 248 214 234C200 262 176 272 151 268Z" fill="url(#${pfx}-leaf)"/>
          <path d="M152 265C172 258 192 250 210 237" stroke="rgba(255,255,255,.22)" stroke-width="1" fill="none"/>
          <g class="kn-flower">${flowerParts(p, pfx)}</g>
        </g>
        <g class="kn-vase">
          <g clip-path="url(#${pfx}-vclip)">
            <rect x="100" y="352" width="100" height="60" fill="rgba(120,190,255,.16)"/>
            <path d="M104 352Q150 346 196 352" stroke="rgba(200,235,255,.45)" stroke-width="1.2" fill="none"/>
          </g>
          <path d="${VASE}" fill="url(#${pfx}-glass)" stroke="rgba(220,240,255,.45)" stroke-width="1.3"/>
          <ellipse cx="150" cy="302" rx="13" ry="3.2" fill="none" stroke="rgba(230,245,255,.6)" stroke-width="1.2"/>
          <path d="M122 356C116 372 117 390 128 400" stroke="rgba(255,255,255,.5)" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M142 310C141 320 136 328 131 334" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>
        <g class="kn-sparks">${sparkles}</g>
      </svg>`;
  }

  const CSS = `
  .w-knospe { container: knospe / size; display: flex; flex-direction: column; align-items: center; overflow: hidden; }
  .w-knospe .kn-stage { position: relative; flex: 1; min-height: 0; width: 100%; display: flex; justify-content: center; }
  .w-knospe .kn-svg { height: 100%; width: 100%; overflow: visible; }
  .w-knospe .kn-halo { opacity: calc(.25 + var(--kn-p, 0) * .75); transform-box: fill-box; transform-origin: center; transition: opacity 1s; }
  .w-knospe.bloom .kn-halo { animation: knospe-pulse 3.2s ease-in-out infinite; }
  .w-knospe .kn-plant { transform-box: view-box; transform-origin: 150px 310px; animation: knospe-sway 6s ease-in-out infinite; }
  .w-knospe .kn-spark { opacity: 0; transform-box: fill-box; transform-origin: center; }
  .w-knospe.growing .kn-spark, .w-knospe.bloom .kn-spark { animation: knospe-twinkle 2.2s ease-in-out infinite; }
  @keyframes knospe-sway { 0%, 100% { transform: rotate(-1.2deg); } 50% { transform: rotate(1.2deg); } }
  @keyframes knospe-pulse { 0%, 100% { opacity: .85; transform: scale(1); } 50% { opacity: 1; transform: scale(1.08); } }
  @keyframes knospe-twinkle { 0%, 100% { opacity: 0; transform: scale(.4); } 50% { opacity: .95; transform: scale(1); } }

  .w-knospe .kn-info { flex-shrink: 0; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 6px 10px 4px; text-align: center; }
  .w-knospe .kn-days { display: flex; gap: clamp(8px, 2.4cqw, 16px); }
  .w-knospe .kn-day { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: .68rem; color: var(--muted); }
  .w-knospe .kn-day i {
    width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid rgba(255,170,200,.45);
    transition: background .4s, box-shadow .4s;
  }
  .w-knospe .kn-day.past i { background: #f08fae; border-color: #f08fae; }
  .w-knospe .kn-day.today i { background: #ffd0dd; border-color: #fff; box-shadow: 0 0 10px rgba(255,170,200,.9); }
  .w-knospe .kn-day.today { color: var(--text); font-weight: 600; }
  .w-knospe .kn-hint { font-size: .82rem; color: var(--aurora1); }
  .w-knospe .kn-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: var(--aurora1); animation: knospe-blink 1.6s ease-in-out infinite;
  }
  @keyframes knospe-blink { 50% { opacity: .25; } }
  .w-knospe .kn-left { font-size: .8rem; color: var(--muted); }
  .w-knospe .kn-final {
    font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(1rem, 4.6cqmin, 1.45rem); line-height: 1.3;
    color: #ffe3b0; text-shadow: 0 0 18px rgba(255,200,110,.45); max-width: 30em;
    animation: knospe-in .9s ease both;
  }
  @keyframes knospe-in { from { opacity: 0; transform: translateY(8px); } }
  .w-knospe [hidden] { display: none !important; }
  @container knospe (max-height: 380px) { .w-knospe .kn-days { display: none; } }

  .door-back.knospe-back {
    background: radial-gradient(circle at 50% 38%, rgba(255,150,190,.32), transparent 62%), linear-gradient(160deg, #1a2240, #0c1122);
  }
  .door-back.knospe-back .kn-svg { height: 92%; width: auto; max-width: 96%; }
  .door-back.knospe-back .kn-halo { opacity: calc(.25 + var(--kn-p, 0) * .75); }
  `;

  registerWidget('knospe', {
    css: CSS,
    icon: '🌷',

    doorBack(back, info) {
      const cfg = info.cfg || {};
      const { p } = openness(info.now(), +cfg.from || 19, +cfg.until || 24);
      back.classList.add('knospe-back');
      back.style.setProperty('--kn-p', p);
      back.innerHTML = plantSVG(p, 'knd', false);
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const from = +cfg.from || 19, until = +cfg.until || 24;
      const st = ctx.state;
      const { p, day } = openness(ctx.now(), from, until);
      const start = typeof st.lastP === 'number' ? Math.min(st.lastP, p) : 0;
      const left = Math.max(0, until - Math.max(day, from));

      const dots = [];
      for (let d = from; d <= until; d++) {
        dots.push(`<span class="kn-day ${d < day ? 'past' : d === day ? 'today' : ''}"><i></i>${d}.</span>`);
      }
      el.innerHTML = `
        <div class="kn-stage">${plantSVG(start, 'kn', !ctx.reduced)}</div>
        <div class="kn-info">
          <div class="kn-days" aria-hidden="true">${dots.join('')}</div>
          <div class="kn-hint" ${p >= 1 ? 'hidden' : ''}>${esc(cfg.waiting || 'Noch nicht ganz … komm morgen wieder 🌱')}</div>
          <div class="kn-left" ${p >= 1 ? 'hidden' : ''}>${left === 1 ? 'Noch 1 Tag, dann ist sie ganz offen' : `Noch ${left} Tage, dann ist sie ganz offen`}</div>
          <div class="kn-final" hidden>${esc(cfg.final || 'Sie ist aufgeblüht ❤️')}</div>
        </div>`;
      const flower = el.querySelector('.kn-flower');
      const finalEl = el.querySelector('.kn-final');
      const svg = el.querySelector('.kn-svg');
      let raf = 0, alive = true, timer = 0;

      const setP = v => {
        flower.innerHTML = flowerParts(v, 'kn');
        el.style.setProperty('--kn-p', v);
      };

      function done() {
        if (!alive) return;
        el.classList.remove('growing');
        st.lastP = p; ctx.save();
        if (p >= 1) {
          el.classList.add('bloom');
          finalEl.hidden = false;
          if (!st.bloomed) {
            st.bloomed = true; ctx.save();
            ctx.confetti(svg);
          }
        }
      }

      setP(start);
      if (ctx.reduced || p - start < .001) {
        setP(p);
        done();
      } else {
        el.classList.add('growing');
        const dur = 1400 + (p - start) * 4200;
        timer = setTimeout(() => {
          const t0 = performance.now();
          const step = t => {
            if (!alive) return;
            const k = Math.min(1, (t - t0) / dur);
            setP(start + (p - start) * ease(k));
            if (k < 1) raf = requestAnimationFrame(step);
            else done();
          };
          raf = requestAnimationFrame(step);
        }, 650);
      }

      return () => {
        alive = false;
        clearTimeout(timer);
        cancelAnimationFrame(raf);
      };
    }
  });
})();
