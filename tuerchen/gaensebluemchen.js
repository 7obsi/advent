/* Gänseblümchen (7. Dezember) – „Er liebt mich, er liebt mich nicht …“
   Blütenblätter antippen oder nach außen ziehen, sie flattern zu Boden.
   Der Trick: Wäre das letzte Blatt ein „nicht“, wächst ein neues nach – es endet immer mit „Er liebt mich“. */
(() => {
  const C = 150;                                   // Mitte der Blüte im SVG
  const PETAL = 'M150 124 C137 114 132 74 137 42 C140 25 160 25 163 42 C168 74 163 114 150 124 Z';
  const HEART = 'M150 166 C130 152 123 140 129 131 C135 123 146 126 150 134 C154 126 165 123 171 131 C177 140 170 152 150 166 Z';
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- Töne ---------- */
  function bell(ac, f, delay = 0, vol = .05) {
    const t = ac.currentTime + delay;
    [[1, 1, 1.3], [2.76, .35, .5], [5.4, .15, .25]].forEach(([m, a, d]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(a * vol, t + .006);
      g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + d + .05);
    });
  }
  function pop(ac) {
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(950, t); o.frequency.exponentialRampToValueAtTime(360, t + .09);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(.07, t + .006);
    g.gain.exponentialRampToValueAtTime(.0001, t + .13);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t + .16);
  }

  /* ---------- Grafik ---------- */
  function florets() {
    let dots = '', shine = '';
    for (let k = 1; k <= 120; k++) {
      const r = 27 * Math.sqrt(k / 120), a = k * 2.39996;
      const x = C + Math.cos(a) * r, y = C + Math.sin(a) * r;
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1 + r / 27 * .9).toFixed(2)}"/>`;
      shine += `<circle cx="${(x - .45).toFixed(1)}" cy="${(y - .45).toFixed(1)}" r=".55"/>`;
    }
    return `<g fill="#b8670a" opacity=".42">${dots}</g><g fill="#fff3b8" opacity=".55">${shine}</g>`;
  }

  const SVG = `
    <svg class="gb-svg" viewBox="0 0 300 440" preserveAspectRatio="xMidYMax meet" aria-label="Gänseblümchen">
      <defs>
        <linearGradient id="gb-petal" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#e4edd3"/><stop offset=".22" stop-color="#ffffff"/>
          <stop offset=".8" stop-color="#fffafc"/><stop offset="1" stop-color="#ffc2d8"/>
        </linearGradient>
        <radialGradient id="gb-disc" cx=".42" cy=".38" r=".7">
          <stop offset="0" stop-color="#fff09a"/><stop offset=".55" stop-color="#ffc42e"/><stop offset="1" stop-color="#e08a0c"/>
        </radialGradient>
        <linearGradient id="gb-stem" x1="0" x2="1">
          <stop offset="0" stop-color="#3f8a4c"/><stop offset=".45" stop-color="#7cc479"/><stop offset="1" stop-color="#2f6e3b"/>
        </linearGradient>
        <linearGradient id="gb-leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#8fd486"/><stop offset="1" stop-color="#2f7a40"/>
        </linearGradient>
        <radialGradient id="gb-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="#fff6dc" stop-opacity=".28"/><stop offset=".45" stop-color="#ffc2d8" stop-opacity=".1"/>
          <stop offset="1" stop-color="#c38bff" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="gb-heart" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ff8fab"/><stop offset=".55" stop-color="#f0436b"/><stop offset="1" stop-color="#b81e4a"/>
        </linearGradient>
      </defs>
      <circle cx="${C}" cy="${C}" r="150" fill="url(#gb-glow)"/>
      <g class="gb-sway">
        <path d="M150 172 C144 238 162 318 150 444" fill="none" stroke="url(#gb-stem)" stroke-width="7.5" stroke-linecap="round"/>
        <path class="gb-leaf" d="M152 330 C126 304 96 302 74 318 C98 334 126 340 152 330 Z" fill="url(#gb-leaf)"/>
        <path d="M150 330 C126 318 104 316 84 319" fill="none" stroke="#2c6a38" stroke-width="1.2" opacity=".6"/>
        <path class="gb-leaf" d="M154 386 C176 362 204 360 224 372 C204 390 178 394 154 386 Z" fill="url(#gb-leaf)"/>
        <path d="M156 385 C176 375 196 371 214 373" fill="none" stroke="#2c6a38" stroke-width="1.2" opacity=".6"/>
        <g class="gb-petals"></g>
        <g class="gb-center">
          <circle cx="${C}" cy="${C}" r="31" fill="#c9780c" opacity=".35"/>
          <circle cx="${C}" cy="${C - .5}" r="29.5" fill="url(#gb-disc)"/>
          ${florets()}
          <ellipse cx="${C - 9}" cy="${C - 11}" rx="10" ry="6" fill="#fff" opacity=".22" transform="rotate(-30 ${C - 9} ${C - 11})"/>
        </g>
        <g class="gb-heart"><g class="gb-beat">
          <path d="${HEART}" fill="url(#gb-heart)" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>
          <ellipse cx="139" cy="137" rx="5" ry="3" fill="#fff" opacity=".55" transform="rotate(-35 139 137)"/>
        </g></g>
        <g class="gb-sparks"></g>
      </g>
    </svg>`;

  /* ---------- Styles ---------- */
  const CSS = `
  .w-gaensebluemchen { container: gb / size; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .w-gaensebluemchen .gb {
    position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center;
    gap: clamp(4px, 1cqh, 10px); padding-top: clamp(4px, 1.6cqh, 18px);
  }
  .w-gaensebluemchen .gb-top {
    flex-shrink: 0; width: 100%; min-height: calc(clamp(1.3rem, min(7.4cqw, 6.6cqh), 2.7rem) * 1.25 + 1.6rem);
    display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 6px; text-align: center;
  }
  .w-gaensebluemchen .gb-label {
    font-family: 'Fraunces', serif; font-style: italic; font-weight: 400; line-height: 1.15;
    font-size: clamp(1.3rem, min(7.4cqw, 6.6cqh), 2.7rem); padding: 0 8px; max-width: 100%;
    color: var(--text); transition: color .4s, text-shadow .4s;
  }
  .w-gaensebluemchen .gb-label.long { font-size: clamp(1.1rem, min(6cqw, 5.4cqh), 2.2rem); }
  .w-gaensebluemchen .gb-label.yes { color: #ffd4e3; text-shadow: 0 0 22px rgba(255,120,170,.55); }
  .w-gaensebluemchen .gb-label.no { color: rgba(206,216,240,.72); text-shadow: none; }
  .w-gaensebluemchen .gb-label.grow { color: var(--aurora1); text-shadow: 0 0 18px rgba(94,242,192,.4); }
  .w-gaensebluemchen .gb-label.final { color: #ffe3ec; text-shadow: 0 0 24px rgba(255,120,170,.7), 0 0 2px rgba(255,180,200,.6); }
  .w-gaensebluemchen .gb-label.pop { animation: gb-pop .5s cubic-bezier(.2,1.5,.4,1); }
  @keyframes gb-pop { from { opacity: 0; transform: translateY(8px) scale(.9); } }

  .w-gaensebluemchen .gb-hint { font-size: .82rem; color: var(--aurora1); }
  .w-gaensebluemchen .gb-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: var(--aurora1); animation: gb-blink 1.6s ease-in-out infinite;
  }
  .w-gaensebluemchen .gb-hint[hidden] { display: none; }
  @keyframes gb-blink { 50% { opacity: .25; } }
  .w-gaensebluemchen .gb-again {
    padding: 8px 16px; border-radius: 999px; cursor: pointer;
    font: 500 .82rem 'Inter', system-ui, sans-serif; color: #fff;
    background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.25);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); transition: background .2s;
    animation: gb-pop .6s .8s cubic-bezier(.2,1.5,.4,1) both;
  }
  .w-gaensebluemchen .gb-again:hover { background: rgba(255,255,255,.22); }
  .w-gaensebluemchen .gb-again[hidden] { display: none; }

  .w-gaensebluemchen .gb-flower { flex: 1; min-height: 0; width: 100%; position: relative; }
  .w-gaensebluemchen .gb-svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }

  .w-gaensebluemchen .gb-sway {
    transform-box: view-box; transform-origin: 150px 440px;
    animation: gb-sway 6s ease-in-out infinite;
  }
  @keyframes gb-sway { 0%, 100% { transform: rotate(-1.4deg); } 50% { transform: rotate(1.4deg); } }

  .w-gaensebluemchen .gb-petal { cursor: pointer; outline: none; touch-action: none; -webkit-tap-highlight-color: transparent; }
  .w-gaensebluemchen .gb-petal path {
    fill: url(#gb-petal); stroke: rgba(160,172,196,.45); stroke-width: .7;
    transform-box: fill-box; transform-origin: 50% 100%;
    filter: drop-shadow(0 1.5px 1.5px rgba(20,24,48,.35));
    transition: filter .2s, transform .25s cubic-bezier(.3,1.6,.5,1);
  }
  .w-gaensebluemchen .gb-petal .gb-vein { fill: none; stroke: rgba(196,206,226,.65); stroke-width: .8; filter: none; pointer-events: none; }
  @media (hover: hover) {
    .w-gaensebluemchen .gb-petal:hover path:first-child { transform: scale(1.04); filter: drop-shadow(0 0 4px rgba(255,255,255,.6)); }
  }
  .w-gaensebluemchen .gb-petal:focus-visible path:first-child { filter: drop-shadow(0 0 5px var(--aurora1)); }
  .w-gaensebluemchen .gb-petal.tug path { transform: scaleY(1.06); }
  .w-gaensebluemchen .gb-petal.grow path { animation: gb-grow 1s cubic-bezier(.25,1.5,.45,1) both; animation-delay: var(--gd, 0s); }
  @keyframes gb-grow { from { transform: scale(0, 0); } }

  .w-gaensebluemchen .gb.done .gb-petal { pointer-events: none; cursor: default; }
  .w-gaensebluemchen .gb-heart { transform-box: fill-box; transform-origin: center; transform: scale(0); opacity: 0; pointer-events: none; }
  .w-gaensebluemchen .gb-beat { transform-box: fill-box; transform-origin: center; }
  .w-gaensebluemchen .gb.done .gb-heart { animation: gb-heart-in 1s cubic-bezier(.2,1.7,.4,1) forwards; }
  .w-gaensebluemchen .gb.done .gb-beat { animation: gb-beat 1.5s ease-in-out 1.1s infinite; }
  .w-gaensebluemchen .gb.done.instant .gb-heart { animation: none; transform: none; opacity: 1; }
  @keyframes gb-heart-in { from { transform: scale(0) rotate(-30deg); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes gb-beat { 0%, 100% { transform: scale(1); } 15% { transform: scale(1.12); } 30% { transform: scale(.98); } 45% { transform: scale(1.07); } }

  .w-gaensebluemchen .gb-spark { transform-box: fill-box; transform-origin: center; animation: gb-spark 1.1s ease-out both; animation-delay: var(--sd, 0s); }
  @keyframes gb-spark { 0% { transform: scale(0) rotate(0deg); opacity: 0; } 30% { opacity: 1; } 100% { transform: scale(1.3) rotate(90deg); opacity: 0; } }

  @media (prefers-reduced-motion: reduce) {
    .w-gaensebluemchen .gb-sway, .w-gaensebluemchen .gb.done .gb-beat { animation: none; }
  }
  `;

  registerWidget('gaensebluemchen', {
    css: CSS,
    icon: '🌼',
    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const N = Math.max(2, Math.min(30, Math.round(+cfg.petals) || 12));
      const TXT = {
        yes: cfg.yes || 'Er liebt mich',
        no: cfg.no || '… er liebt mich nicht',
        grow: cfg.regrow || 'Moment … da wächst noch eins 🌱',
        final: cfg.final || 'Er liebt dich. Immer. ❤️'
      };
      const st = ctx.state;
      const timers = new Set(), fallers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
      const sound = fn => { const ac = ctx.audio && ctx.audio(); if (ac) { try { fn(ac); } catch {} } };

      el.innerHTML = `
        <div class="gb">
          <div class="gb-top">
            <div class="gb-label" aria-live="polite"></div>
            <div class="gb-hint">Zupf ein Blütenblatt nach dem anderen</div>
            <button class="gb-again" hidden>🌼 Nochmal zupfen</button>
          </div>
          <div class="gb-flower">${SVG}</div>
        </div>`;
      const root = el.querySelector('.gb');
      const svg = el.querySelector('.gb-svg');
      const layer = el.querySelector('.gb-petals');
      const sparks = el.querySelector('.gb-sparks');
      const label = el.querySelector('.gb-label');
      const hint = el.querySelector('.gb-hint');
      const again = el.querySelector('.gb-again');
      const heart = el.querySelector('.gb-heart');

      let petals = [], count = 0, phase = 'play';

      function say(text, kind) {
        label.textContent = text;
        label.className = 'gb-label ' + kind + (text.length > 22 ? ' long' : '');
        void label.offsetWidth;
        label.classList.add('pop');
      }

      function makePetal(angle, growDelay) {
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'gb-petal' + (growDelay != null ? ' grow' : ''));
        g.setAttribute('transform', `rotate(${angle.toFixed(2)} ${C} ${C})`);
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', 'Blütenblatt zupfen');
        if (growDelay != null) g.style.setProperty('--gd', growDelay + 's');
        g.innerHTML = `<path d="${PETAL}"/><path class="gb-vein" d="M150 118 C149 96 149 70 150 50"/>`;
        layer.appendChild(g);
        const p = { g, angle, on: true };
        bindPetal(p);
        return p;
      }

      function plant(grow, delay = 0) {
        layer.innerHTML = '';
        const off = 180 / N;
        petals = Array.from({ length: N }, (_, k) => makePetal(off + k * 360 / N, grow ? +(delay + k * .06).toFixed(2) : null));
      }

      /* Blütenblatt fällt (als eigenes Element über allem) */
      function fall(p, dir) {
        if (ctx.reduced) return;
        const ctm = p.g.getScreenCTM && p.g.getScreenCTM();
        if (!ctm) return;
        const pt = svg.createSVGPoint();
        pt.x = C; pt.y = 75;
        const c = pt.matrixTransform(ctm);
        const s = Math.hypot(ctm.a, ctm.b);
        const w = 36 * s, h = 101 * s;
        const d = document.createElement('div');
        d.setAttribute('aria-hidden', 'true');
        d.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:30;pointer-events:none;will-change:transform`;
        d.innerHTML = `<svg viewBox="131 23 38 103" width="100%" height="100%" style="display:block;overflow:visible">
          <path d="${PETAL}" fill="url(#gb-petal)" stroke="rgba(160,172,196,.45)" stroke-width=".7"/></svg>`;
        document.body.appendChild(d); fallers.add(d);
        const rad = p.angle * Math.PI / 180;
        const ox = dir ? dir.x : Math.sin(rad), oy = dir ? dir.y : -Math.cos(rad);
        const x0 = c.x - w / 2, y0 = c.y - h / 2;
        const rot0 = p.angle;
        const drop = Math.max(200, innerHeight - c.y + h);
        const sway = 26 + Math.random() * 34, spin = (Math.random() < .5 ? -1 : 1) * (140 + Math.random() * 220);
        const frames = [
          { transform: `translate(${x0}px, ${y0}px) rotate(${rot0}deg)`, opacity: 1, offset: 0 },
          { transform: `translate(${x0 + ox * 30}px, ${y0 + oy * 30}px) rotate(${rot0 + 12}deg)`, opacity: 1, offset: .1 }
        ];
        for (let i = 1; i <= 12; i++) {
          const t = i / 12;
          frames.push({
            transform: `translate(${x0 + ox * 30 + Math.sin(t * Math.PI * 2.6) * sway}px, ${y0 + oy * 30 + drop * (.35 * t + .65 * t * t)}px) rotate(${rot0 + 12 + spin * t}deg)`,
            opacity: t > .72 ? Math.max(0, 1 - (t - .72) / .28) : 1,
            offset: .1 + .9 * t
          });
        }
        d.animate(frames, { duration: 2600 + Math.random() * 700, easing: 'linear' }).onfinish = () => { d.remove(); fallers.delete(d); };
      }

      function sparkle(angle) {
        if (ctx.reduced) return;
        const rad = (angle - 90) * Math.PI / 180;
        let html = '';
        for (let k = 0; k < 7; k++) {
          const r = 40 + Math.random() * 90, a = rad + (Math.random() - .5) * .7;
          const x = C + Math.cos(a) * r, y = C + Math.sin(a) * r, s = 3 + Math.random() * 4;
          html += `<path class="gb-spark" style="--sd:${(k * .09).toFixed(2)}s" fill="${k % 2 ? '#fff6c8' : '#5ef2c0'}"
            d="M${x} ${y - s} L${x + s * .28} ${y - s * .28} L${x + s} ${y} L${x + s * .28} ${y + s * .28} L${x} ${y + s} L${x - s * .28} ${y + s * .28} L${x - s} ${y} L${x - s * .28} ${y - s * .28} Z"/>`;
        }
        sparks.innerHTML = html;
        later(() => { sparks.innerHTML = ''; }, 1600);
      }

      function pluck(p, dir) {
        if (!p.on || phase === 'done') return;
        p.on = false;
        ctx.audio && ctx.audio();
        fall(p, dir);
        p.g.remove();
        sound(pop);
        hint.hidden = true;
        count++;
        const left = petals.filter(q => q.on).length;
        const yes = count % 2 === 1;
        if (left > 0) {
          say(yes ? TXT.yes : TXT.no, yes ? 'yes' : 'no');
          sound(ac => bell(ac, yes ? 1319 : 880, .02, yes ? .04 : .025));
          return;
        }
        if (yes) {
          say(TXT.yes, 'yes');
          sound(ac => bell(ac, 1319, .02, .04));
          phase = 'done';
          later(() => finish(true), 900);
          return;
        }
        /* letztes Blatt wäre „nicht“ … */
        say(TXT.no, 'no');
        phase = 'regrow';
        later(() => {
          say(TXT.grow, 'grow');
          const np = makePetal(p.angle, 0);
          petals.push(np);
          np.on = false;                       // erst pflückbar, wenn es ausgewachsen ist
          sparkle(p.angle);
          sound(ac => [1047, 1319, 1568, 2093].forEach((f, k) => bell(ac, f, k * .1, .035)));
          later(() => { np.on = true; phase = 'play'; }, ctx.reduced ? 0 : 900);
        }, 1300);
      }

      function finish(animated) {
        phase = 'done';
        root.classList.add('done');
        root.classList.toggle('instant', !animated);
        say(TXT.final, 'final');
        hint.hidden = true;
        again.hidden = false;
        st.done = true; ctx.save();
        /* … und dann blüht sie wieder ganz auf – mit Herz in der Mitte */
        plant(animated && !ctx.reduced, .5);
        petals.forEach(p => { p.on = false; p.g.removeAttribute('tabindex'); });
        if (animated) {
          later(() => ctx.confetti(heart), 350);
          sound(ac => [1047, 1319, 1568, 2093, 2637].forEach((f, k) => bell(ac, f, k * .12, .04)));
        }
      }

      function bindPetal(p) {
        const g = p.g;
        let start = null;
        g.addEventListener('pointerdown', e => {
          if (!p.on || start || e.button > 0) return;
          e.preventDefault();
          ctx.audio && ctx.audio();
          try { g.setPointerCapture(e.pointerId); } catch {}
          start = { x: e.clientX, y: e.clientY, id: e.pointerId };
          g.classList.add('tug');
        });
        g.addEventListener('pointermove', e => {
          if (!start || e.pointerId !== start.id) return;
          const dx = e.clientX - start.x, dy = e.clientY - start.y, len = Math.hypot(dx, dy);
          if (len > 12) { start = null; g.classList.remove('tug'); pluck(p, { x: dx / len, y: dy / len }); }
        });
        const up = e => {
          if (!start || e.pointerId !== start.id) return;
          start = null; g.classList.remove('tug');
          pluck(p);
        };
        g.addEventListener('pointerup', up);
        g.addEventListener('pointercancel', e => { if (start && e.pointerId === start.id) { start = null; g.classList.remove('tug'); } });
        g.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            const next = petals.find(q => q.on && q !== p);
            pluck(p);
            if (next && next.g.isConnected) next.g.focus({ preventScroll: true });
          }
        });
      }

      again.addEventListener('click', () => {
        ctx.audio && ctx.audio();
        root.classList.remove('done', 'instant');
        again.hidden = true;
        label.textContent = ''; label.className = 'gb-label';
        hint.hidden = false;
        count = 0; phase = 'play';
        plant(true);
        sound(ac => [784, 988, 1175, 1568].forEach((f, k) => bell(ac, f, k * .08, .03)));
      });

      if (st.done) finish(false);
      else plant(false);

      return () => {
        timers.forEach(clearTimeout); timers.clear();
        fallers.forEach(d => d.remove()); fallers.clear();
      };
    }
  });
})();
