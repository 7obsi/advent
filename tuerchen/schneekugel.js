/* =====================================================================
   Schneekugel – schütteln (Handy) oder an der Kugel wackeln (Maus/Finger),
   bis sich der Nebel lichtet und das Foto darin zu sehen ist.
   cfg: { src, caption, focus?, plaque? }
   ===================================================================== */
(() => {
  const css = `
  .w-schneekugel { container: schneekugel / size; display: flex; flex-direction: column; align-items: stretch; user-select: none; -webkit-user-select: none; }
  .w-schneekugel .sk-stage { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
  .w-schneekugel .sk-obj {
    --d: min(86cqw, calc((100cqh - 76px) / 1.18));
    position: relative; width: var(--d); height: calc(var(--d) * 1.15);
    cursor: grab; touch-action: none; outline: none; will-change: transform;
    -webkit-tap-highlight-color: transparent;
  }
  .w-schneekugel .sk-obj.held { cursor: grabbing; }
  .w-schneekugel .sk-obj:focus-visible .sk-globe { box-shadow: 0 0 0 3px rgba(94,242,192,.55), 0 22px 50px rgba(0,0,0,.45); }
  .w-schneekugel .sk-shadow {
    position: absolute; left: 6%; right: 6%; bottom: -3%; height: 12%;
    background: radial-gradient(closest-side, rgba(0,0,0,.55), transparent); filter: blur(4px);
  }
  .w-schneekugel .sk-globe {
    --fog: 1;
    position: absolute; left: 0; top: 0; width: var(--d); height: var(--d);
    border-radius: 50%; overflow: hidden; isolation: isolate;
    background: #0d1426;
    box-shadow: 0 22px 50px rgba(0,0,0,.45), 0 0 70px rgba(106,168,255,.16);
    transform: translateZ(0);
  }
  .w-schneekugel .sk-photo {
    position: absolute; inset: -4%; width: 108%; height: 108%; object-fit: cover; display: block;
    filter: blur(calc(var(--fog) * 14px)) saturate(calc(1 - var(--fog) * .5));
    transform: scale(calc(1 + var(--fog) * .06));
    -webkit-user-drag: none; pointer-events: none;
  }
  .w-schneekugel .sk-fog {
    position: absolute; inset: 0; opacity: var(--fog); pointer-events: none;
    background:
      radial-gradient(40% 30% at 30% 35%, rgba(255,255,255,.9), transparent 70%),
      radial-gradient(45% 35% at 70% 60%, rgba(236,243,255,.85), transparent 70%),
      radial-gradient(circle at 50% 45%, rgba(246,250,255,.97), rgba(214,228,248,.95) 60%, rgba(186,206,238,.94));
  }
  .w-schneekugel .sk-snow { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .w-schneekugel .sk-glass {
    position: absolute; inset: 0; border-radius: 50%; pointer-events: none;
    background:
      radial-gradient(circle at 31% 24%, rgba(255,255,255,.62) 0 3.5%, rgba(255,255,255,.18) 7%, transparent 15%),
      radial-gradient(circle at 70% 82%, rgba(255,255,255,.14), transparent 22%),
      radial-gradient(circle at 50% 50%, transparent 62%, rgba(160,195,255,.16) 82%, rgba(255,255,255,.38) 98.5%);
    box-shadow: inset 0 0 calc(var(--d) * .09) rgba(0,0,20,.45), inset 0 calc(var(--d) * -.02) calc(var(--d) * .05) rgba(255,255,255,.08);
  }
  .w-schneekugel .sk-glass::before {
    content: ''; position: absolute; inset: 5.5%; border-radius: 50%;
    border: calc(var(--d) * .012) solid transparent;
    border-top-color: rgba(255,255,255,.45); border-left-color: rgba(255,255,255,.18);
    transform: rotate(-18deg); filter: blur(1.2px);
  }
  .w-schneekugel .sk-glass::after {
    content: ''; position: absolute; right: 13%; bottom: 16%; width: 9%; height: 4%; border-radius: 50%;
    background: rgba(255,255,255,.22); transform: rotate(-40deg); filter: blur(1.5px);
  }
  .w-schneekugel .sk-base { position: absolute; left: 50%; top: calc(var(--d) * .855); width: calc(var(--d) * .8); transform: translateX(-50%); }
  .w-schneekugel .sk-base svg { display: block; width: 100%; height: auto; overflow: visible; filter: drop-shadow(0 8px 14px rgba(0,0,0,.45)); }
  .w-schneekugel .sk-bar {
    flex-shrink: 0; height: 64px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
    text-align: center; padding: 0 12px;
  }
  .w-schneekugel .sk-bar [hidden] { display: none !important; }
  .w-schneekugel .sk-hint { font-size: .82rem; color: var(--aurora1); }
  .w-schneekugel .sk-hint.soft { color: var(--muted); }
  .w-schneekugel .sk-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: currentColor; animation: schneekugel-blink 1.6s ease-in-out infinite;
  }
  .w-schneekugel .sk-hint:empty { display: none; }
  @keyframes schneekugel-blink { 50% { opacity: .25; } }
  .w-schneekugel .sk-btn {
    min-height: 40px; padding: 8px 18px; border-radius: 999px; cursor: pointer;
    background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25); color: #fff;
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); font: 500 .86rem 'Inter', system-ui, sans-serif;
  }
  .w-schneekugel .sk-btn:hover { background: rgba(255,255,255,.24); }
  .w-schneekugel .sk-cap {
    font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(1rem, 4.4cqmin, 1.45rem); line-height: 1.2;
    color: #fff; text-shadow: 0 2px 12px rgba(0,0,0,.5);
  }
  .w-schneekugel .sk-cap:empty { display: none; }
  .w-schneekugel .sk-cap.in { animation: schneekugel-cap .9s cubic-bezier(.2,.9,.3,1) both; }
  @keyframes schneekugel-cap { from { opacity: 0; transform: translateY(8px); filter: blur(4px); } }
  @container schneekugel (max-height: 380px) {
    .w-schneekugel .sk-bar { height: 52px; gap: 3px; }
    .w-schneekugel .sk-obj { --d: min(80cqw, calc((100cqh - 60px) / 1.2)); }
  }
  `;

  const baseSvg = plaque => `
    <svg viewBox="0 0 100 34" aria-hidden="true">
      <defs>
        <linearGradient id="sk-gold" x1="0" x2="1">
          <stop offset="0" stop-color="#7a5418"/><stop offset=".22" stop-color="#e9c56f"/>
          <stop offset=".5" stop-color="#fff0b8"/><stop offset=".78" stop-color="#c9963c"/><stop offset="1" stop-color="#6b4612"/>
        </linearGradient>
        <linearGradient id="sk-wood" x1="0" x2="1">
          <stop offset="0" stop-color="#2a140a"/><stop offset=".18" stop-color="#5b301a"/><stop offset=".42" stop-color="#8a4f2a"/>
          <stop offset=".6" stop-color="#6c3a1f"/><stop offset="1" stop-color="#241109"/>
        </linearGradient>
        <linearGradient id="sk-woodv" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/>
        </linearGradient>
        <linearGradient id="sk-plaque" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f6dc95"/><stop offset=".5" stop-color="#d7aa52"/><stop offset="1" stop-color="#a87726"/>
        </linearGradient>
      </defs>
      <path d="M17 8 C16 15 11 23 7 28.5 L93 28.5 C89 23 84 15 83 8 Z" fill="url(#sk-wood)"/>
      <path d="M17 8 C16 15 11 23 7 28.5 L93 28.5 C89 23 84 15 83 8 Z" fill="url(#sk-woodv)"/>
      <path d="M27 9.5 C26.5 16 23 23 20.5 27.5" stroke="rgba(255,220,180,.12)" stroke-width=".8" fill="none"/>
      <path d="M60 9.5 C61 16 64 22 67 27.5" stroke="rgba(0,0,0,.18)" stroke-width=".6" fill="none"/>
      <rect x="4.5" y="27.6" width="91" height="5" rx="1.6" fill="#2b150b"/>
      <rect x="4.5" y="27.6" width="91" height="1.1" rx=".5" fill="url(#sk-gold)" opacity=".9"/>
      <ellipse cx="50" cy="8.6" rx="33.4" ry="2.6" fill="#3d240f"/>
      <path d="M16.2 4.5 L16.2 8.2 A33.8 3.3 0 0 0 83.8 8.2 L83.8 4.5 Z" fill="url(#sk-gold)"/>
      <ellipse cx="50" cy="4.5" rx="33.8" ry="2.4" fill="url(#sk-gold)"/>
      <ellipse cx="50" cy="4.3" rx="31.4" ry="1.5" fill="rgba(60,35,8,.35)"/>
      <rect x="31" y="14" width="38" height="9.4" rx="1.6" fill="url(#sk-plaque)" stroke="#7d5517" stroke-width=".35"/>
      <rect x="32" y="15" width="36" height="7.4" rx="1.1" fill="none" stroke="rgba(255,248,220,.55)" stroke-width=".25"/>
      <text x="50" y="20.1" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-size="3.6" fill="#4d3209">${plaque}</text>
    </svg>`;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  registerWidget('schneekugel', {
    css,
    icon: '❄️',

    doorBack(back, info) {
      if (info.state.revealed && info.cfg.src) {
        back.classList.add('photo');
        back.style.backgroundImage = `url('${info.cfg.src}')`;
      } else {
        back.classList.add('w-icon');
        back.textContent = '❄️';
      }
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const st = ctx.state;
      const coarse = matchMedia('(pointer: coarse)').matches;
      const reduced = ctx.reduced;
      const ENERGY_NEEDED = 3;

      el.innerHTML = `
        <div class="sk-stage">
          <div class="sk-obj" tabindex="0" role="button" aria-label="Schneekugel schütteln">
            <div class="sk-shadow"></div>
            <div class="sk-globe">
              <img class="sk-photo" alt="" draggable="false">
              <div class="sk-fog"></div>
              <canvas class="sk-snow"></canvas>
              <div class="sk-glass"></div>
            </div>
            <div class="sk-base">${baseSvg(esc(cfg.plaque || 'Winterzauber ' + ctx.now().getFullYear()))}</div>
          </div>
        </div>
        <div class="sk-bar">
          <div class="sk-hint"></div>
          <button class="sk-btn" type="button" hidden>📱 Schütteln aktivieren</button>
          <div class="sk-cap"></div>
        </div>`;

      const obj = el.querySelector('.sk-obj');
      const globe = el.querySelector('.sk-globe');
      const img = el.querySelector('.sk-photo');
      const canvas = el.querySelector('.sk-snow');
      const g = canvas.getContext('2d');
      const hint = el.querySelector('.sk-hint');
      const btn = el.querySelector('.sk-btn');
      const cap = el.querySelector('.sk-cap');

      img.src = cfg.src || '';
      img.style.objectPosition = cfg.focus || 'center';

      let revealed = !!st.revealed;
      let fog = revealed ? 0 : 1, shownFog = -1;
      let energy = 0;
      let D = 300, dpr = Math.min(devicePixelRatio || 1, 2);

      /* ---- Schneeflocken (Koordinaten: Einheitskreis, Mitte 0/0, Radius 1, y nach unten) ---- */
      const N = reduced ? 110 : 230;
      const GROUND = .8;
      const groundY = x => GROUND - .035 * Math.cos(x * 2.6) - .015 * Math.cos(x * 7 + 1);
      const flakes = Array.from({ length: N }, (_, i) => {
        const glitter = i % 11 === 0;
        return {
          x: 0, y: 0, vx: 0, vy: 0,
          r: glitter ? .012 + Math.random() * .008 : .006 + Math.random() * .013,
          a: .55 + Math.random() * .45, glitter,
          tint: ['#5ef2c0', '#6aa8ff', '#c38bff', '#ffd9a8'][i % 4],
          seed: Math.random() * 100, settled: false
        };
      });
      function place(f, floating) {
        if (floating) {
          const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * .85;
          f.x = Math.cos(a) * d; f.y = Math.sin(a) * d * .9 - .1;
          f.vx = (Math.random() - .5) * .25; f.vy = (Math.random() - .5) * .2;
          f.settled = false;
        } else {
          f.x = (Math.random() * 2 - 1) * .78;
          f.y = groundY(f.x) - f.r - Math.random() * .03;
          f.vx = f.vy = 0; f.settled = true;
        }
      }
      flakes.forEach((f, i) => place(f, revealed ? true : i % 5 < 2));

      /* Flocken-Sprite */
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = 32;
      {
        const s = sprite.getContext('2d');
        const rg = s.createRadialGradient(16, 16, 0, 16, 16, 16);
        rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.35, 'rgba(255,255,255,.95)');
        rg.addColorStop(.6, 'rgba(235,242,255,.45)'); rg.addColorStop(1, 'rgba(235,242,255,0)');
        s.fillStyle = rg; s.fillRect(0, 0, 32, 32);
      }

      function sizeCanvas() {
        const w = globe.clientWidth;
        if (!w) return;
        D = w; dpr = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.round(D * dpr); canvas.height = Math.round(D * dpr);
      }
      const ro = new ResizeObserver(sizeCanvas);
      ro.observe(globe);
      sizeCanvas();

      /* Stoß auf alle Flocken (relative Beschleunigung, Einheitskreis/s) */
      function kick(ix, iy, swirl) {
        const s = Math.hypot(ix, iy);
        for (const f of flakes) {
          const k = .55 + Math.random() * .9;
          f.vx += ix * k + (Math.random() - .5) * s * .9;
          f.vy += iy * k + (Math.random() - .5) * s * .9;
          if (swirl) { f.vx += -f.y * swirl * s; f.vy += f.x * swirl * s; }
          if (s > .25) f.settled = false;
        }
      }

      /* ---- Kugel selbst: Feder + Ziehen ---- */
      let ox = 0, oy = 0, vx = 0, vy = 0, pvx = 0, pvy = 0;
      let drag = null, agitation = 0;
      const K = 140, C = 11;

      function addEnergy(e) {
        if (revealed) return;
        energy += e;
        if (hint.dataset.mode !== 'go' && energy > .15) { hint.dataset.mode = 'go'; hint.textContent = 'Weiter so – noch ein bisschen! ❄️'; }
      }

      function tap() {
        ctx.audio();
        vy -= D * 2.6; vx += (Math.random() - .5) * D * 2.2;
        kick((Math.random() - .5) * 1.2, -1.5, .6);
        addEnergy(.28);
      }

      obj.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        e.preventDefault();
        try { obj.setPointerCapture(e.pointerId); } catch {}
        ctx.audio();
        drag = { id: e.pointerId, sx: e.clientX - ox, sy: e.clientY - oy, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: 0, tx: ox, ty: oy };
        obj.classList.add('held');
      });
      obj.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        // nur so weit, dass die Kugel nicht aus dem Fenster rutscht
        const room = Math.max(D * .07, Math.min(D * .22, (el.clientWidth - D) / 2 + D * .03));
        drag.tx = Math.max(-room, Math.min(room, e.clientX - drag.sx));
        drag.ty = Math.max(-D * .1, Math.min(D * .1, e.clientY - drag.sy));
        drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
      });
      const endDrag = e => {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        const wasTap = drag.moved < 8 && performance.now() - drag.t0 < 350;
        drag = null; obj.classList.remove('held');
        if (wasTap) tap();
      };
      obj.addEventListener('pointerup', endDrag);
      obj.addEventListener('pointercancel', endDrag);
      obj.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); }
      });

      /* ---- Bewegungssensor ---- */
      let offShake = null;
      function onShake(intensity, lin) {
        if (intensity < .12) return;
        const i = Math.min(intensity, 2.2);
        kick(-lin.x * .018, lin.y * .018, .25);
        vx += lin.x * D * .012; vy -= lin.y * D * .008;
        agitation = Math.min(1, agitation + i * .05);
        addEnergy(i * .03);
      }
      function startMotion() { if (!offShake) offShake = ctx.motion.onShake(onShake); }

      function idleHint() {
        hint.dataset.mode = '';
        hint.classList.remove('soft');
        if (revealed) { hint.textContent = 'Schüttel ruhig nochmal ❄️'; hint.classList.add('soft'); return; }
        hint.textContent = coarse
          ? (offShake ? 'Schüttel dein Handy – oder wackel an der Kugel' : 'Wackel an der Kugel hin und her')
          : 'Pack die Kugel und schüttel sie hin und her';
      }

      if (ctx.motion.supported && coarse) {
        if (ctx.motion.needsPermission && !ctx.motion.granted) {
          if (!revealed) btn.hidden = false;
          btn.addEventListener('click', async () => {
            ctx.audio();
            const ok = await ctx.motion.request();
            btn.hidden = true;
            if (ok) { startMotion(); hint.dataset.mode = 'go'; hint.textContent = 'Jetzt kräftig schütteln! 📱'; }
            else { ctx.toast('Dann einfach an der Kugel wackeln 😊'); idleHint(); }
          });
        } else startMotion();
      }
      idleHint();

      /* ---- Aufdecken ---- */
      function reveal() {
        if (revealed) return;
        revealed = true; fog = 0;
        st.revealed = true; ctx.save(); ctx.repaintDoor();
        btn.hidden = true;
        showCaption(true);
        idleHint();
        ctx.confetti(globe);
        chime();
      }
      function showCaption(anim) {
        cap.textContent = cfg.caption || '';
        if (anim) { cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in'); }
      }
      if (revealed) showCaption(false);

      function chime() {
        const a = ctx.audio();
        if (!a) return;
        const t0 = a.currentTime + .02;
        [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => {
          const o = a.createOscillator(), gn = a.createGain();
          o.type = 'sine'; o.frequency.value = f;
          gn.gain.setValueAtTime(0, t0 + i * .11);
          gn.gain.linearRampToValueAtTime(.05, t0 + i * .11 + .01);
          gn.gain.exponentialRampToValueAtTime(.0001, t0 + i * .11 + 1.4);
          o.connect(gn).connect(a.destination);
          o.start(t0 + i * .11); o.stop(t0 + i * .11 + 1.5);
        });
      }

      /* ---- Animationsschleife ---- */
      let raf = 0, last = performance.now(), t = 0, lift = 0;
      function frame(now) {
        const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
        last = now; t += dt;

        // Kugel bewegen
        pvx = vx; pvy = vy;
        if (drag) {
          const nvx = (drag.tx - ox) / dt, nvy = (drag.ty - oy) / dt;
          vx += (nvx - vx) * .5; vy += (nvy - vy) * .5;
          ox = drag.tx; oy = drag.ty;
        } else {
          vx += (-K * ox - C * vx) * dt; vy += (-K * oy - C * vy) * dt;
          ox += vx * dt; oy += vy * dt;
        }
        const R = D / 2 || 150;
        const ax = (vx - pvx) / dt / R, ay = (vy - pvy) / dt / R;          // Einheitskreis/s²
        const am = Math.hypot(ax, ay);
        if (am > 12) {
          const cl = Math.min(1, 260 / am);
          kick(-ax * cl * dt * .06, -ay * cl * dt * .06, am > 40 ? .12 : 0);
          agitation = Math.min(1, agitation + Math.min(am, 300) * dt * .004);
          addEnergy(Math.min(am, 300) * dt * .0095);
        }
        agitation *= Math.exp(-dt * .8);
        if (!reduced) obj.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px) rotate(${(ox / D * 16).toFixed(2)}deg)`;

        // Nebel
        if (!revealed) {
          const target = Math.max(0, 1 - energy / ENERGY_NEEDED);
          fog += (target - fog) * Math.min(1, dt * 2.2);
          if (target === 0 && fog < .04) reveal();
        }
        if (Math.abs(fog - shownFog) > .004) { shownFog = fog; globe.style.setProperty('--fog', fog.toFixed(3)); }

        // sanfter Schneefall nach dem Aufdecken
        if (revealed && !reduced) {
          lift += dt;
          if (lift > 6.5) {
            lift = 0;
            for (const f of flakes) if (f.settled && Math.random() < .28) {
              f.settled = false; f.vy = -.7 - Math.random() * .6; f.vx = (Math.random() - .5) * .5;
            }
          }
        }

        // Flocken
        const drag1 = Math.exp(-dt * 1.7);
        for (const f of flakes) {
          if (f.settled) continue;
          f.vy += .34 * dt;
          const tw = .05 + agitation * .5;
          f.vx += Math.sin(t * .9 + f.seed) * tw * dt;
          f.vy += Math.cos(t * .7 + f.seed * 1.3) * tw * .6 * dt;
          f.vx *= drag1; f.vy *= drag1;
          f.x += f.vx * dt; f.y += f.vy * dt;
          const gy = groundY(f.x) - f.r;
          const d = Math.hypot(f.x, f.y), maxR = .975 - f.r;
          if (d > maxR) {
            const nx = f.x / d, ny = f.y / d;
            f.x = nx * maxR; f.y = ny * maxR;
            const vn = f.vx * nx + f.vy * ny;
            if (vn > 0) { f.vx -= nx * vn * 1.5; f.vy -= ny * vn * 1.5; }
            f.vx *= .85; f.vy *= .85;
          }
          if (f.y > gy) {
            f.y = gy;
            if (Math.hypot(f.vx, f.vy) < .2) { f.settled = true; f.vx = f.vy = 0; f.y -= Math.random() * .02; }
            else { f.vy *= -.25; f.vx *= .6; }
          }
        }

        draw(t);
        raf = requestAnimationFrame(frame);
      }

      function draw(time) {
        const W = canvas.width;
        if (!W) return;
        const s = W / 2;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, W, W);
        g.setTransform(s, 0, 0, s, s, s);

        // Schneehügel
        g.beginPath();
        g.moveTo(-1, groundY(-1));
        for (let x = -1; x <= 1.001; x += .05) g.lineTo(x, groundY(x));
        g.lineTo(1, 1); g.lineTo(-1, 1); g.closePath();
        const gg = g.createLinearGradient(0, GROUND - .06, 0, 1);
        gg.addColorStop(0, 'rgba(255,255,255,.97)'); gg.addColorStop(.5, 'rgba(226,236,252,.97)'); gg.addColorStop(1, 'rgba(176,196,232,.97)');
        g.fillStyle = gg; g.fill();
        g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = .006; g.stroke();

        // Flocken
        for (const f of flakes) {
          const r = f.r * 1.9;
          if (f.glitter) {
            const tw = .55 + .45 * Math.sin(time * 4 + f.seed * 3);
            g.globalAlpha = f.a * tw;
            g.fillStyle = f.tint;
            g.beginPath(); g.arc(f.x, f.y, f.r * .55, 0, Math.PI * 2); g.fill();
            g.globalAlpha = f.a * tw * .9;
          } else {
            g.globalAlpha = f.a * (f.settled ? .9 : 1);
          }
          g.drawImage(sprite, f.x - r, f.y - r, r * 2, r * 2);
        }
        g.globalAlpha = 1;
      }

      raf = requestAnimationFrame(t0 => { last = t0; frame(t0); });

      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        if (offShake) offShake();
      };
    }
  });
})();
