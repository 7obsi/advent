/* =====================================================================
   Sofortbild – die Kamera spuckt ein Foto aus, das sich langsam entwickelt.
   Schütteln (Handy) oder hin und her wackeln (Maus/Finger) beschleunigt es.
   cfg: { src, caption, focus? }
   ===================================================================== */
(() => {
  const DEV_SECONDS = 25;           // so lange braucht das Bild ganz von allein

  const css = `
  .w-polaroid { container: polaroid / size; display: flex; flex-direction: column; user-select: none; -webkit-user-select: none; }
  .w-polaroid .pl-stage { position: relative; flex: 1; min-height: 0; overflow: visible; }
  .w-polaroid .pl-cam {
    position: absolute; left: 0; top: 0; transform-origin: 50% 0;
    filter: drop-shadow(0 18px 26px rgba(0,0,0,.5));
    transition: transform .9s cubic-bezier(.5,0,.3,1), opacity .7s ease;
    z-index: 2;
  }
  .w-polaroid .pl-cam svg { display: block; width: 100%; height: auto; }
  .w-polaroid .pl-cam.gone { opacity: 0; pointer-events: none; }
  .w-polaroid .pl-flashwin { transition: fill .08s; }
  .w-polaroid .pl-cam.flash .pl-flashwin { fill: #fff; }
  .w-polaroid .pl-cam.flash .pl-flashglow { opacity: 1; }
  .w-polaroid .pl-flashglow { opacity: 0; transition: opacity .35s; }
  .w-polaroid .pl-clip { position: absolute; left: 0; right: 0; bottom: 0; overflow: hidden; z-index: 1; }
  .w-polaroid .pl-clip.free { overflow: visible; z-index: 3; }
  .w-polaroid .pl-photo {
    --pw: 300px;
    position: absolute; left: 0; top: 0; width: var(--pw); height: calc(var(--pw) * 1.216);
    transform-origin: 0 0; will-change: transform;
    background:
      radial-gradient(120% 80% at 20% 0%, rgba(255,255,255,.9), transparent 60%),
      linear-gradient(170deg, #fdfcf8, #f1eee6);
    border-radius: calc(var(--pw) * .012);
    box-shadow: 0 1px 0 rgba(255,255,255,.6) inset, 0 calc(var(--pw) * .04) calc(var(--pw) * .1) rgba(0,0,0,.45), 0 1px 3px rgba(0,0,0,.3);
    cursor: grab; touch-action: none; outline: none; -webkit-tap-highlight-color: transparent;
  }
  .w-polaroid .pl-photo.held { cursor: grabbing; }
  .w-polaroid .pl-photo:focus-visible { box-shadow: 0 0 0 3px rgba(94,242,192,.6), 0 calc(var(--pw) * .04) calc(var(--pw) * .1) rgba(0,0,0,.45); }
  .w-polaroid .pl-img {
    --dev: 0;
    position: absolute; left: 6%; right: 6%; top: 6%; aspect-ratio: 1; overflow: hidden;
    background: #11161a; box-shadow: inset 0 0 0 1px rgba(0,0,0,.25);
  }
  .w-polaroid .pl-img img {
    width: 100%; height: 100%; object-fit: cover; display: block; -webkit-user-drag: none; pointer-events: none;
    filter:
      brightness(calc(.55 + var(--dev) * .45))
      contrast(calc(.5 + var(--dev) * .5))
      saturate(calc(var(--dev) * var(--dev) * 1.05))
      sepia(calc((1 - var(--dev)) * .45))
      hue-rotate(calc((1 - var(--dev)) * 150deg));
  }
  .w-polaroid .pl-chem {
    position: absolute; inset: 0; pointer-events: none;
    background:
      radial-gradient(90% 70% at 30% 30%, #3b4a52, transparent 70%),
      linear-gradient(160deg, #2a363c, #1b2327 55%, #2b2824);
    opacity: calc(1 - var(--dev) * 1.7);
  }
  .w-polaroid .pl-gloss {
    position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(118deg, rgba(255,255,255,.2), rgba(255,255,255,.04) 32%, transparent 45%, transparent 75%, rgba(255,255,255,.06));
  }
  .w-polaroid .pl-cap {
    position: absolute; left: 6%; right: 6%; top: 77.3%; bottom: 0;
    display: flex; align-items: center; justify-content: center; text-align: center;
    font-family: 'Caveat', cursive; font-weight: 700; font-size: calc(var(--pw) * .085); line-height: 1;
    color: #26307a; transform: rotate(-1.5deg);
    clip-path: inset(0 100% 0 0);
  }
  .w-polaroid .pl-cap.show { clip-path: inset(0 0 0 0); transition: clip-path 1.6s steps(24, end); }
  .w-polaroid .pl-cap.static { clip-path: none; transition: none; }
  .w-polaroid .pl-flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 5; border-radius: 24px; }
  .w-polaroid .pl-bar {
    flex-shrink: 0; min-height: 58px; padding-top: 6px; padding-bottom: 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
    text-align: center; padding: 0 12px;
  }
  .w-polaroid .pl-bar [hidden] { display: none !important; }
  .w-polaroid .pl-hint { font-size: .82rem; color: var(--aurora1); max-width: 34em; }
  .w-polaroid .pl-hint.joke { color: var(--warm); font-family: 'Caveat', cursive; font-size: 1.2rem; }
  .w-polaroid .pl-hint.soft { color: var(--muted); }
  .w-polaroid .pl-hint:not(.joke)::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: currentColor; animation: polaroid-blink 1.6s ease-in-out infinite;
  }
  .w-polaroid .pl-hint:empty { display: none; }
  @keyframes polaroid-blink { 50% { opacity: .25; } }
  .w-polaroid .pl-meter { width: min(180px, 50cqw); height: 4px; border-radius: 4px; background: rgba(255,255,255,.1); overflow: hidden; }
  .w-polaroid .pl-meter i { display: block; height: 100%; width: 0; border-radius: inherit; background: linear-gradient(90deg, var(--aurora1), var(--aurora2) 55%, var(--aurora3)); }
  .w-polaroid .pl-btn {
    min-height: 40px; padding: 8px 18px; border-radius: 999px; cursor: pointer;
    background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25); color: #fff;
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); font: 500 .86rem 'Inter', system-ui, sans-serif;
  }
  .w-polaroid .pl-btn:hover { background: rgba(255,255,255,.24); }
  @container polaroid (max-height: 380px) { .w-polaroid .pl-bar { min-height: 48px; gap: 4px; } }
  `;

  const cameraSvg = `
    <svg viewBox="0 0 200 150" aria-hidden="true">
      <defs>
        <linearGradient id="pl-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fbf8f1"/><stop offset="1" stop-color="#e4ddcf"/>
        </linearGradient>
        <linearGradient id="pl-low" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#34373e"/><stop offset="1" stop-color="#1b1d22"/>
        </linearGradient>
        <radialGradient id="pl-glass" cx=".38" cy=".35" r=".75">
          <stop offset="0" stop-color="#4a5f8a"/><stop offset=".35" stop-color="#1b2540"/><stop offset=".8" stop-color="#05070d"/>
        </radialGradient>
        <linearGradient id="pl-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#5b5f68"/><stop offset=".5" stop-color="#1e2025"/><stop offset="1" stop-color="#3d4048"/>
        </linearGradient>
        <linearGradient id="pl-fl" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e9edf2"/><stop offset="1" stop-color="#b9c0ca"/>
        </linearGradient>
        <radialGradient id="pl-fg" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect x="10" y="22" width="180" height="118" rx="15" fill="url(#pl-low)"/>
      <path d="M25 22 H175 A15 15 0 0 1 190 37 V82 H10 V37 A15 15 0 0 1 25 22 Z" fill="url(#pl-body)"/>
      <path d="M25 23.5 H175" stroke="#fff" stroke-width="1.2" opacity=".8"/>
      <g>
        <rect x="90" y="22" width="4" height="60" fill="#e0393e"/>
        <rect x="94" y="22" width="4" height="60" fill="#f39a2b"/>
        <rect x="98" y="22" width="4" height="60" fill="#f5cd2f"/>
        <rect x="102" y="22" width="4" height="60" fill="#5fb848"/>
        <rect x="106" y="22" width="4" height="60" fill="#2c8fd6"/>
      </g>
      <rect x="22" y="33" width="30" height="19" rx="4" fill="#15171b"/>
      <rect x="25" y="36" width="24" height="13" rx="2.5" fill="#2a3550"/>
      <path d="M27 38 L36 38 L29 46 Z" fill="rgba(255,255,255,.25)"/>
      <rect x="134" y="31" width="44" height="22" rx="4" fill="#cfd5dd"/>
      <rect class="pl-flashwin" x="137" y="34" width="38" height="16" rx="2.5" fill="url(#pl-fl)"/>
      <g stroke="rgba(120,130,145,.55)" stroke-width=".8">
        <path d="M141 34 V50 M145 34 V50 M149 34 V50 M153 34 V50 M157 34 V50 M161 34 V50 M165 34 V50 M169 34 V50 M173 34 V50"/>
      </g>
      <ellipse class="pl-flashglow" cx="156" cy="42" rx="46" ry="30" fill="url(#pl-fg)"/>
      <circle cx="100" cy="88" r="33" fill="#121317"/>
      <circle cx="100" cy="88" r="29" fill="url(#pl-ring)"/>
      <circle cx="100" cy="88" r="22" fill="#08090c"/>
      <circle cx="100" cy="88" r="18.5" fill="url(#pl-glass)"/>
      <circle cx="100" cy="88" r="10" fill="none" stroke="rgba(120,150,255,.22)" stroke-width="1.2"/>
      <ellipse cx="93" cy="80" rx="6" ry="3.6" transform="rotate(-30 93 80)" fill="rgba(255,255,255,.55)"/>
      <circle cx="108" cy="96" r="2" fill="rgba(195,139,255,.5)"/>
      <circle cx="38" cy="104" r="9" fill="#9b1f1c"/>
      <circle cx="38" cy="103" r="7.6" fill="#e2403a"/>
      <ellipse cx="35.5" cy="100.5" rx="3" ry="1.8" fill="rgba(255,255,255,.45)"/>
      <text x="162" y="111" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="6.2" font-weight="600" letter-spacing="1.4" fill="rgba(255,255,255,.55)">SOFORTBILD</text>
      <rect x="44" y="127.5" width="112" height="6" rx="3" fill="#050507"/>
      <rect x="44" y="127.5" width="112" height="1.4" rx=".7" fill="rgba(255,255,255,.12)"/>
    </svg>`;

  registerWidget('polaroid', {
    css,
    icon: '📸',

    doorBack(back, info) {
      if (info.state.developed && info.cfg.src) {
        back.classList.add('photo');
        back.style.backgroundImage = `url('${info.cfg.src}')`;
      } else {
        back.classList.add('w-icon');
        back.textContent = '📸';
      }
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const st = ctx.state;
      const reduced = ctx.reduced;
      const coarse = matchMedia('(pointer: coarse)').matches;

      el.innerHTML = `
        <div class="pl-stage">
          <div class="pl-cam">${cameraSvg}</div>
          <div class="pl-clip">
            <div class="pl-photo" tabindex="0" role="button" aria-label="Sofortbild schütteln">
              <div class="pl-img"><img alt="" draggable="false"><div class="pl-chem"></div><div class="pl-gloss"></div></div>
              <div class="pl-cap"></div>
            </div>
          </div>
          <div class="pl-flash"></div>
        </div>
        <div class="pl-bar">
          <div class="pl-hint"></div>
          <div class="pl-meter" hidden><i></i></div>
          <button class="pl-btn" type="button" hidden>📱 Schütteln aktivieren</button>
        </div>`;

      const stage = el.querySelector('.pl-stage');
      const cam = el.querySelector('.pl-cam');
      const clip = el.querySelector('.pl-clip');
      const photo = el.querySelector('.pl-photo');
      const imgBox = el.querySelector('.pl-img');
      const img = imgBox.querySelector('img');
      const cap = el.querySelector('.pl-cap');
      const flash = el.querySelector('.pl-flash');
      const hint = el.querySelector('.pl-hint');
      const meter = el.querySelector('.pl-meter');
      const meterBar = meter.querySelector('i');
      const btn = el.querySelector('.pl-btn');

      img.src = cfg.src || '';
      img.style.objectPosition = cfg.focus || 'center 45%';
      cap.textContent = cfg.caption || '';

      /* Entwicklungsstand: läuft auch weiter, während das Türchen zu ist */
      let developed = !!st.developed;
      let dev = developed ? 1 : Math.min(1, (st.dev || 0) + (st.t ? Math.max(0, Date.now() - st.t) / 1000 / DEV_SECONDS : 0));
      let phase = st.ejected || reduced ? 'free' : 'inside';   // inside → ejecting → out → free
      let shownDev = -1, joked = !!st.joked, lastSave = 0;

      /* ---- Layout ---- */
      let L = null;
      function layout() {
        const W = stage.clientWidth, H = stage.clientHeight;
        if (!W || !H) return;
        const pw = Math.min(W * .8, H * .94 / 1.216);
        const cw = Math.min(W * .74, H / 1.5, 520);
        const ch = cw * .75;
        const camTop = Math.max(0, (H - (ch * .87 + cw * .66 * 1.216)) / 2);
        const slotY = camTop + ch * .87;
        const s0 = (cw * .54) / pw;                       // Größe beim Auswerfen (passt in den Schlitz)
        L = { W, H, pw, ph: pw * 1.216, cw, ch, camTop, slotY, s0 };
        photo.style.setProperty('--pw', pw + 'px');
        cam.style.width = cw + 'px';
        cam.style.left = (W - cw) / 2 + 'px';
        cam.style.top = camTop + 'px';
        clip.style.top = slotY + 'px';
        if (phase !== 'ejecting') place();
      }
      function ejectTransform(e) {
        const { W, pw, ph, s0 } = L;
        const x = W / 2 - pw * s0 / 2, y = -ph * s0 * (1 - e);
        return `translate(${x}px, ${y}px) scale(${s0})`;
      }
      function finalTransform() {
        const { W, H, pw, ph, slotY } = L;
        return `translate(${W / 2 - pw / 2 + ox}px, ${H / 2 - ph / 2 - slotY + oy}px) rotate(${-2 + ox / pw * 14}deg)`;
      }
      function place() {
        if (!L) return;
        if (phase === 'inside') photo.style.transform = ejectTransform(0);
        else if (phase === 'out') photo.style.transform = ejectTransform(1);
        else photo.style.transform = finalTransform();
      }
      const ro = new ResizeObserver(layout);
      ro.observe(stage);

      if (phase === 'free') { cam.classList.add('gone'); cam.hidden = true; clip.classList.add('free'); }

      /* ---- Geräusche ---- */
      function noise(a, dur) {
        const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = a.createBufferSource(); s.buffer = b; return s;
      }
      function shutterSound() {
        const a = ctx.audio(); if (!a) return;
        const t = a.currentTime + .01;
        const n = noise(a, .08), hp = a.createBiquadFilter(), g = a.createGain();
        hp.type = 'highpass'; hp.frequency.value = 2500;
        g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .07);
        n.connect(hp).connect(g).connect(a.destination); n.start(t);
        const o = a.createOscillator(), og = a.createGain();
        o.type = 'square'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + .06);
        og.gain.setValueAtTime(.05, t); og.gain.exponentialRampToValueAtTime(.001, t + .08);
        o.connect(og).connect(a.destination); o.start(t); o.stop(t + .1);
      }
      function motorSound(dur) {
        const a = ctx.audio(); if (!a) return;
        const t = a.currentTime + .01;
        const o = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
        o.type = 'sawtooth'; o.frequency.value = 118;
        lfo.frequency.value = 22; lg.gain.value = 9; lfo.connect(lg).connect(o.frequency);
        lp.type = 'lowpass'; lp.frequency.value = 900;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + .06);
        g.gain.setValueAtTime(.035, t + dur - .08); g.gain.linearRampToValueAtTime(0, t + dur);
        o.connect(lp).connect(g).connect(a.destination);
        o.start(t); lfo.start(t); o.stop(t + dur + .05); lfo.stop(t + dur + .05);
      }

      /* ---- Ablauf: Klick, Blitz, Auswerfen, zur Mitte ---- */
      const timers = [];
      const later = (ms, fn) => timers.push(setTimeout(fn, ms));
      function runEject() {
        hint.textContent = 'Klick …';
        later(350, () => {
          shutterSound();
          cam.classList.add('flash');
          if (!reduced) ctx.modal.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.4)', offset: .12 }, { filter: 'brightness(1)' }], { duration: 560, easing: 'ease-out' });
          flash.animate([{ opacity: 0 }, { opacity: .35, offset: .12 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
          later(260, () => cam.classList.remove('flash'));
          later(420, () => { hint.textContent = 'Da kommt es …'; });
        });
        later(800, () => {
          if (!L) layout();
          phase = 'ejecting';
          motorSound(1.35);
          const anim = photo.animate([{ transform: ejectTransform(0) }, { transform: ejectTransform(1) }],
            { duration: 1350, easing: 'cubic-bezier(.3,.05,.45,1)', fill: 'forwards' });
          anim.onfinish = () => {
            phase = 'out'; place(); anim.cancel();
            later(350, () => {
              st.ejected = true; ctx.save();
              clip.classList.add('free');
              cam.style.transform = 'translateY(-28%) scale(.9)';
              cam.classList.add('gone');
              const from = ejectTransform(1);
              phase = 'free';
              const to = finalTransform();
              photo.animate([{ transform: from }, { transform: to }], { duration: 950, easing: 'cubic-bezier(.3,1.25,.5,1)' });
              place();
              later(950, () => { cam.hidden = true; startDeveloping(); });
            });
          };
        });
      }

      /* ---- Entwickeln ---- */
      let developing = false;
      function startDeveloping() {
        developing = true;
        if (!developed) {
          meter.hidden = false;
          normalHint();
          setupMotion();
        }
      }
      function normalHint() {
        if (developed) { hint.className = 'pl-hint soft'; hint.textContent = 'Frisch entwickelt 📸'; return; }
        hint.className = 'pl-hint';
        hint.textContent = dev > .65 ? 'Gleich ist es so weit …'
          : coarse ? 'Ein bisschen Geduld … oder schüttel es!' : 'Ein bisschen Geduld … oder pack es und schüttel es!';
      }
      function finishDev() {
        if (developed) return;
        developed = true; dev = 1;
        st.developed = true; st.dev = 1; st.t = Date.now(); ctx.save(); ctx.repaintDoor();
        meter.hidden = true; btn.hidden = true;
        cap.classList.add('show');
        normalHint();
        later(500, () => ctx.confetti(photo));
      }
      function boost(x) {
        if (developed || !developing) return;
        dev = Math.min(1, dev + x);
        shaken += x;
        if (!joked && shaken > .05) {
          joked = true; st.joked = true;
          hint.className = 'pl-hint joke';
          hint.textContent = 'Eigentlich hilft Schütteln gar nicht – aber es schaut süß aus 😄';
          later(4200, normalHint);
        }
      }
      let shaken = 0;

      /* ---- Bewegungssensor ---- */
      let offShake = null;
      function onShake(i, lin) {
        if (i < .12) return;
        boost(Math.min(i, 2) * .004);
        vx += lin.x * L.pw * .02; vy -= lin.y * L.pw * .012;
      }
      function setupMotion() {
        if (!coarse || !ctx.motion.supported || developed) return;
        if (ctx.motion.needsPermission && !ctx.motion.granted) {
          btn.hidden = false;
          btn.onclick = async () => {
            ctx.audio();
            const ok = await ctx.motion.request();
            btn.hidden = true;
            if (ok) { offShake = ctx.motion.onShake(onShake); hint.className = 'pl-hint'; hint.textContent = 'Na dann – schüttel! 📱'; }
            else ctx.toast('Dann einfach am Foto wackeln 😊');
          };
        } else offShake = ctx.motion.onShake(onShake);
      }

      /* ---- Am Foto wackeln ---- */
      let ox = 0, oy = 0, vx = 0, vy = 0, drag = null;
      photo.addEventListener('pointerdown', e => {
        if (phase !== 'free' || e.button > 0) return;
        e.preventDefault();
        try { photo.setPointerCapture(e.pointerId); } catch {}
        ctx.audio();
        drag = { id: e.pointerId, sx: e.clientX - ox, sy: e.clientY - oy, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: 0, tx: ox, ty: oy };
        photo.classList.add('held');
      });
      photo.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const room = Math.max(L.pw * .05, Math.min(L.pw * .25, (L.W - L.pw) / 2 - L.pw * .02));
        drag.tx = Math.max(-room, Math.min(room, e.clientX - drag.sx));
        drag.ty = Math.max(-L.ph * .08, Math.min(L.ph * .08, e.clientY - drag.sy));
        drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
      });
      const endDrag = e => {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        const tap = drag.moved < 8 && performance.now() - drag.t0 < 350;
        drag = null; photo.classList.remove('held');
        if (tap) { vx += (Math.random() < .5 ? -1 : 1) * L.pw * 3; boost(.02); }
      };
      photo.addEventListener('pointerup', endDrag);
      photo.addEventListener('pointercancel', endDrag);
      photo.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && phase === 'free') { e.preventDefault(); vx += L.pw * 3; boost(.03); }
      });

      /* ---- Schleife ---- */
      let raf = 0, last = performance.now();
      function frame(now) {
        const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
        last = now;
        if (phase === 'free' && L) {
          const pvx = vx, pvy = vy;
          if (drag) {
            const nvx = (drag.tx - ox) / dt, nvy = (drag.ty - oy) / dt;
            vx += (nvx - vx) * .5; vy += (nvy - vy) * .5;
            ox = drag.tx; oy = drag.ty;
          } else {
            vx += (-160 * ox - 12 * vx) * dt; vy += (-160 * oy - 12 * vy) * dt;
            ox += vx * dt; oy += vy * dt;
          }
          const am = Math.hypot(vx - pvx, vy - pvy) / dt / (L.pw / 2);
          if (am > 14) boost(Math.min(am, 300) * dt * .0014);
          if (!reduced || drag) photo.style.transform = finalTransform();
        }
        if (developing && !developed) {
          dev = Math.min(1, dev + dt / DEV_SECONDS);
          if (now - lastSave > 1500) { lastSave = now; st.dev = dev; st.t = Date.now(); ctx.save(); }
          if (dev >= 1) finishDev();
          else if (dev > .65 && hint.textContent.startsWith('Ein bisschen')) normalHint();
        }
        if (Math.abs(dev - shownDev) > .002) {
          shownDev = dev;
          imgBox.style.setProperty('--dev', dev.toFixed(3));
          meterBar.style.width = (dev * 100).toFixed(1) + '%';
        }
        raf = requestAnimationFrame(frame);
      }

      layout();
      if (developed) { cap.classList.add('static'); normalHint(); }
      if (phase === 'free') { if (!developed) startDeveloping(); }
      else { place(); runEject(); }
      raf = requestAnimationFrame(t => { last = t; frame(t); });

      return () => {
        cancelAnimationFrame(raf);
        timers.forEach(clearTimeout);
        ro.disconnect();
        if (offShake) offShake();
        if (!developed && (developing || st.ejected)) { st.dev = dev; st.t = Date.now(); ctx.save(); }
      };
    }
  });
})();
