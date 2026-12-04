/* =====================================================================
   Pusteblume (Tag 15)
   Eine Pusteblume im Nachthimmel. Pusten (Mikrofon) oder drüberwischen:
   die Schirmchen fliegen davon – an manchen hängt ein Wort, und die
   Wörter schweben nach oben und werden zu einem Satz.
   cfg: { message }
   ===================================================================== */
(() => {
  const CSS = `
  .w-pusteblume {
    container: pusteblume / size;
    user-select: none; -webkit-user-select: none;
    border-radius: 16px; overflow: hidden;
    background:
      radial-gradient(90% 60% at 50% 105%, rgba(106,168,255,.16), transparent 70%),
      radial-gradient(60% 50% at 80% 0%, rgba(195,139,255,.10), transparent 70%);
  }
  .w-pusteblume [hidden] { display: none !important; }
  .w-pusteblume .pb-cv { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; display: block; }
  .w-pusteblume .pb-bar {
    position: absolute; left: 0; right: 0; bottom: 0; height: 50px; z-index: 2;
    display: flex; align-items: center; justify-content: center; gap: 12px; padding: 0 8px;
  }
  .w-pusteblume .pb-hint { font-size: .82rem; color: var(--aurora1); white-space: nowrap; }
  .w-pusteblume .pb-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: var(--aurora1); animation: pusteblume-blink 1.6s ease-in-out infinite;
  }
  @keyframes pusteblume-blink { 50% { opacity: .25; } }
  .w-pusteblume .pb-btn {
    flex-shrink: 0; min-height: 40px; padding: 0 15px; border-radius: 999px; cursor: pointer;
    font: 500 .8rem/1 'Inter', system-ui, sans-serif; color: #fff;
    background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.25);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    transition: background .2s, border-color .2s;
  }
  .w-pusteblume .pb-btn:hover { background: rgba(255,255,255,.22); }
  .w-pusteblume .pb-mic.on { border-color: rgba(94,242,192,.75); animation: pusteblume-pulse 1.5s ease-out infinite; }
  @keyframes pusteblume-pulse {
    0% { box-shadow: 0 0 0 0 rgba(94,242,192,.5); }
    100% { box-shadow: 0 0 0 12px rgba(94,242,192,0); }
  }
  .door-back.pusteblume-back svg { width: 62%; height: 62%; filter: drop-shadow(0 0 6px rgba(255,255,255,.35)); }
  `;

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const GOLD = Math.PI * (3 - Math.sqrt(5));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

  function miniSvg(bald) {
    let rays = '';
    if (!bald) {
      for (let k = 0; k < 28; k++) {
        const a = k / 28 * Math.PI * 2, x = 20 + Math.cos(a) * 9.5, y = 15 + Math.sin(a) * 9.5;
        rays += `<line x1="20" y1="15" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r=".9" fill="#fff" stroke="none"/>`;
      }
    } else {
      [[30, 6], [33, 11], [27, 3]].forEach(([x, y]) => {
        rays += `<line x1="${x}" y1="${y + 2.6}" x2="${x}" y2="${y}"/><path d="M${x - 2} ${y - 1.2} L${x} ${y} L${x + 2} ${y - 1.2}" fill="none"/>`;
      });
    }
    return `<svg viewBox="0 0 40 40" fill="none" stroke="rgba(255,255,255,.9)" stroke-width=".55" stroke-linecap="round">
      <path d="M20 39 C21 31 18.5 24 20 17" stroke="rgba(214,236,206,.95)" stroke-width="1.2"/>
      ${rays}<circle cx="20" cy="15" r="1.6" fill="#e9dcc0" stroke="none"/></svg>`;
  }

  function chime(ac) {
    if (!ac) return;
    const t = ac.currentTime + .02;
    [784, 988, 1175, 1568, 1976].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const s = t + i * .11;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(.05, s + .015);
      g.gain.exponentialRampToValueAtTime(.0001, s + 1.6);
      o.connect(g); g.connect(ac.destination);
      o.start(s); o.stop(s + 1.7);
    });
  }

  registerWidget('pusteblume', {
    css: CSS,
    icon: '🌬️',

    doorBack(back, info) {
      back.classList.add('w-icon', 'pusteblume-back');
      back.innerHTML = miniSvg(!!info.state.done);
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const st = ctx.state;
      const words = String(cfg.message || 'Ich hab dich lieb').trim().split(/\s+/).filter(Boolean);

      el.innerHTML = `
        <canvas class="pb-cv" aria-label="Pusteblume – pusten oder darüberwischen"></canvas>
        <div class="pb-bar">
          <span class="pb-hint"></span>
          <button class="pb-btn pb-mic" type="button">🎤 Pusten</button>
          <button class="pb-btn pb-again" type="button" hidden>Nochmal 🌱</button>
        </div>`;
      const cv = el.querySelector('.pb-cv'), g = cv.getContext('2d');
      const hint = el.querySelector('.pb-hint'), micBtn = el.querySelector('.pb-mic'), againBtn = el.querySelector('.pb-again');
      const micOk = !!(ctx.mic && ctx.mic.supported);

      let W = 0, H = 0, dpr = 1, L = null;
      let seeds = [], flying = [], order = [], stars = [];
      let sprite = null, spriteDirty = true;
      const wind = { x: .55, y: -.83, s: 0 };
      let sway = { x: 0, y: 0 }, budget = 0, clearing = false;
      let done = !!st.done, arrived = 0, glow = done ? 1 : 0;
      let raf = 0, lastT = 0, alive = true, ac = null, micStop = null, micLevel = 0;

      /* ---------- Aufteilung ---------- */
      function layout() {
        const side = W / H > 1.25;
        const groundY = H - 54;
        g.font = '700 30px Caveat, cursive';
        let fs = side ? clamp(Math.min(W * .05, H * .075), 20, 40) : clamp(Math.min(W * .065, H * .075), 20, 40);
        const areaX0 = side ? W * .5 : W * .05, areaW = side ? W * .46 : W * .9;
        g.font = `700 ${fs}px Caveat, cursive`;
        const space = g.measureText(' ').width;
        const widths = words.map(w => g.measureText(w).width);
        const lines = [[]]; let lw = 0;
        words.forEach((w, i) => {
          const add = (lines[lines.length - 1].length ? space : 0) + widths[i];
          if (lines[lines.length - 1].length && lw + add > areaW) { lines.push([i]); lw = widths[i]; }
          else { lines[lines.length - 1].push(i); lw += add; }
        });
        const lineH = fs * 2.25;
        const blockH = lines.length * lineH;
        const top = side ? Math.max(8, (groundY - blockH) / 2) : 10;
        const slots = [];
        lines.forEach((ln, li) => {
          const total = ln.reduce((s, i) => s + widths[i], 0) + space * (ln.length - 1);
          let x = areaX0 + (areaW - total) / 2;
          const base = top + fs * 1.95 + li * lineH;
          ln.forEach(i => { slots[i] = { x: x + widths[i] / 2, base, w: widths[i] }; x += widths[i] + space; });
        });
        const msgBottom = side ? 0 : top + blockH + fs * .3;
        let R, hx, hy;
        if (side) {
          R = clamp(Math.min(W * .19, groundY * .3), 40, 200);
          hx = W * .26; hy = groundY * .46;
        } else {
          const avail = groundY - msgBottom;
          R = clamp(Math.min(W * .26, avail * .28), 40, 190);
          hx = W / 2; hy = msgBottom + avail * .42;
          hy = Math.max(hy, msgBottom + R * 1.25);
        }
        L = { side, fs, slots, groundY, R, hx, hy, baseX: hx - R * .08, sc: clamp(R / 100, .65, 1.6), wsc: fs / 32 };
        spriteDirty = true;
      }

      function makeStars() {
        stars = [];
        const n = Math.round(clamp(W * H / 4200, 40, 160));
        for (let i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * (H - 60), r: rand(.35, 1.25), p: rand(0, 6.3), s: rand(.6, 1.8) });
      }

      /* ---------- Schirmchen ---------- */
      function makeSeeds() {
        const N = Math.round(clamp(L.R * .9, 70, 150));
        seeds = [];
        for (let i = 0; i < N; i++) {
          const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), phi = i * GOLD;
          seeds.push({ dx: Math.cos(phi) * r, dy: y, dz: Math.sin(phi) * r, word: -1, state: 'on' });
        }
        const cand = shuffle(seeds.filter(s => s.dz > .1 && Math.hypot(s.dx, s.dy) > .4));
        words.forEach((_, k) => { if (cand[k]) cand[k].word = k; });
        const deco = shuffle(seeds.filter(s => s.word < 0));
        const ws = shuffle(seeds.filter(s => s.word >= 0));
        order = deco.slice();
        const span = Math.max(1, Math.floor(deco.length * .72));
        ws.forEach((s, k) => order.splice(Math.min(order.length, Math.round((k + .5) * span / ws.length) + k), 0, s));
        flying = []; arrived = 0; spriteDirty = true;
      }

      function finishedState() {
        seeds.forEach(s => { s.state = s.word >= 0 ? 'placed' : 'gone'; });
        order = []; flying = []; arrived = words.length; spriteDirty = true;
      }

      function headPos() { return { x: L.hx + sway.x, y: L.hy + sway.y }; }
      function tip(s) {
        const h = headPos();
        return { x: h.x + s.dx * L.R * .8, y: h.y + s.dy * L.R * .8 };
      }
      function slotSeedPos(i) { const sl = L.slots[i]; return { x: sl.x, y: sl.base - L.fs * .95 }; }

      function detach(n, wx, wy) {
        while (n-- > 0 && order.length) {
          const s = order.shift();
          if (s.state !== 'on') continue;
          const p = tip(s), h = headPos();
          s.state = 'fly'; s.x = p.x; s.y = p.y;
          s.ang = Math.atan2(p.y - h.y, p.x - h.x);
          const sp = rand(.08, .2);
          s.vx = wx * sp + Math.cos(s.ang) * .04 + rand(-.03, .03);
          s.vy = wy * sp + Math.sin(s.ang) * .04 + rand(-.03, .03);
          s.t = 0; s.ph = rand(0, 6.3);
          flying.push(s);
          spriteDirty = true;
        }
      }

      /* ---------- Zeichnen ---------- */
      function renderSprite() {
        const R = L.R, S = Math.ceil(R * 2.9);
        if (!sprite) sprite = document.createElement('canvas');
        sprite.width = Math.round(S * dpr); sprite.height = Math.round(S * dpr);
        const s2 = sprite.getContext('2d');
        s2.setTransform(dpr, 0, 0, dpr, 0, 0);
        s2.clearRect(0, 0, S, S);
        const c = S / 2;
        const glowG = s2.createRadialGradient(c, c, R * .1, c, c, R * 1.35);
        const any = seeds.some(s => s.state === 'on');
        glowG.addColorStop(0, `rgba(235,242,255,${any ? .16 : .05})`); glowG.addColorStop(1, 'rgba(235,242,255,0)');
        s2.fillStyle = glowG; s2.fillRect(0, 0, S, S);
        const lw = Math.max(.45, R / 230);
        const drawSet = (list, alpha) => {
          s2.lineWidth = lw * 1.2; s2.strokeStyle = `rgba(236,232,220,${alpha * .7})`;
          s2.beginPath();
          for (const s of list) {
            s2.moveTo(c + s.dx * R * .12, c + s.dy * R * .12);
            s2.lineTo(c + s.dx * R * .8, c + s.dy * R * .8);
          }
          s2.stroke();
          s2.lineWidth = lw; s2.strokeStyle = `rgba(246,249,255,${alpha})`;
          s2.beginPath();
          const dots = [];
          for (const s of list) {
            const tx = c + s.dx * R * .8, ty = c + s.dy * R * .8;
            const th = Math.atan2(s.dy, s.dx), az = Math.abs(s.dz);
            const spread = Math.PI * (.45 + .55 * az), F = 12, fl0 = R * .3;
            for (let k = 0; k < F; k++) {
              const u = k / (F - 1) * 2 - 1;
              const a = th + u * spread;
              const fl = fl0 * (.72 + .28 * Math.cos(u * Math.PI * .5));
              const ex = tx + Math.cos(a) * fl, ey = ty + Math.sin(a) * fl;
              s2.moveTo(tx, ty); s2.lineTo(ex, ey);
              if (k % 2 === 0) dots.push(ex, ey);
            }
          }
          s2.stroke();
          s2.fillStyle = `rgba(255,255,255,${alpha * .9})`;
          for (let i = 0; i < dots.length; i += 2) s2.fillRect(dots[i] - lw * .9, dots[i + 1] - lw * .9, lw * 1.8, lw * 1.8);
        };
        const on = seeds.filter(s => s.state === 'on');
        drawSet(on.filter(s => s.dz < 0), .28);
        // Blütenboden
        const rr = R * .13;
        const rg = s2.createRadialGradient(c - rr * .3, c - rr * .3, rr * .1, c, c, rr);
        rg.addColorStop(0, '#f1e6cf'); rg.addColorStop(1, '#9c8b6c');
        s2.fillStyle = rg; s2.beginPath(); s2.arc(c, c, rr, 0, Math.PI * 2); s2.fill();
        s2.fillStyle = 'rgba(80,66,46,.55)';
        for (let k = 0; k < 26; k++) {
          const a = k * GOLD, d = Math.sqrt(k / 26) * rr * .85;
          s2.beginPath(); s2.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, Math.max(.5, rr * .07), 0, Math.PI * 2); s2.fill();
        }
        drawSet(on.filter(s => s.dz >= 0), .82);
        sprite.cssSize = S;
        spriteDirty = false;
      }

      function drawFlyingSeed(x, y, ang, sc, alpha) {
        const ax = Math.cos(ang), ay = Math.sin(ang);
        const l1 = 15 * sc, fl = 11 * sc;
        const topX = x + ax * l1, topY = y + ay * l1;
        g.globalAlpha = alpha;
        g.strokeStyle = 'rgba(236,232,220,.75)'; g.lineWidth = Math.max(.5, .7 * sc);
        g.beginPath(); g.moveTo(x, y); g.lineTo(topX, topY); g.stroke();
        g.strokeStyle = 'rgba(248,250,255,.9)'; g.lineWidth = Math.max(.45, .55 * sc);
        g.beginPath();
        for (let k = 0; k < 11; k++) {
          const u = k / 10 * 2 - 1, a = ang + u * 1.3;
          g.moveTo(topX, topY); g.lineTo(topX + Math.cos(a) * fl * (.8 + .2 * Math.cos(u * 1.4)), topY + Math.sin(a) * fl * (.8 + .2 * Math.cos(u * 1.4)));
        }
        g.stroke();
        g.fillStyle = '#cbb894';
        g.beginPath(); g.ellipse(x - ax * 1.5 * sc, y - ay * 1.5 * sc, 1.1 * sc + .4, 2.6 * sc + .4, ang + Math.PI / 2, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      }

      function drawWord(i, x, y, alpha, glowAmt) {
        g.font = `700 ${L.fs}px Caveat, cursive`;
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.globalAlpha = alpha;
        if (glowAmt > 0) { g.shadowColor = `rgba(255,190,150,${.85 * glowAmt})`; g.shadowBlur = 16 * glowAmt; }
        g.fillStyle = '#fff6ec';
        g.fillText(words[i], x, y + L.fs * .95);
        g.shadowBlur = 0; g.shadowColor = 'transparent';
        g.globalAlpha = 1;
      }

      function draw(t) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        // Sterne
        for (const s of stars) {
          const a = .25 + .45 * (.5 + .5 * Math.sin(s.p + t * .001 * s.s));
          g.fillStyle = `rgba(255,255,255,${a})`;
          g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill();
        }
        const h = headPos(), R = L.R;
        // Stängel
        const bx = L.baseX, by = L.groundY + 6;
        g.lineCap = 'round';
        const sg = g.createLinearGradient(0, by, 0, h.y);
        sg.addColorStop(0, '#7f9c7a'); sg.addColorStop(1, '#c4d8bc');
        g.strokeStyle = sg; g.lineWidth = Math.max(2.4, R * .042);
        g.beginPath(); g.moveTo(bx, by);
        g.quadraticCurveTo(bx + R * .28 + sway.x * .3, (by + h.y) / 2, h.x, h.y + R * .1);
        g.stroke();
        // Löwenzahnblätter (gezackt), die aus dem Schnee schauen
        const leaf = (ang, len, wd) => {
          const lx = bx, ly = L.groundY + 6, ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
          const N = 15, upE = [], dnE = [];
          for (let k = 0; k <= N; k++) {
            const u = k / N;
            const prof = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.04 + .02)), .75) * (1 - u * .3);
            const tooth = [1.35, .95, .62][k % 3];
            const ww = wd * prof * tooth;
            const mx = lx + ca * len * u, my = ly + sa * len * u;
            upE.push([mx + nx * ww, my + ny * ww]);
            dnE.push([mx - nx * ww * .9, my - ny * ww * .9]);
          }
          const lg = g.createLinearGradient(lx, ly, lx + ca * len, ly + sa * len);
          lg.addColorStop(0, '#4f7150'); lg.addColorStop(1, '#86ab7f');
          g.fillStyle = lg;
          g.beginPath(); g.moveTo(lx, ly);
          upE.forEach(q => g.lineTo(q[0], q[1]));
          dnE.reverse().forEach(q => g.lineTo(q[0], q[1]));
          g.closePath(); g.fill();
          g.strokeStyle = 'rgba(210,232,200,.35)'; g.lineWidth = Math.max(.6, R * .008);
          g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + ca * len * .88, ly + sa * len * .88); g.stroke();
        };
        leaf(-Math.PI + .62, R * .62, R * .1);
        leaf(-.5, R * .56, R * .095);
        leaf(-Math.PI / 2 - .5, R * .4, R * .075);
        // Schneehügel
        const mx = L.baseX, my = L.groundY + 16, mr = Math.max(R * 1.4, 90);
        const mg = g.createLinearGradient(0, my - 26, 0, my + 20);
        mg.addColorStop(0, 'rgba(240,245,255,.96)'); mg.addColorStop(1, 'rgba(150,172,212,.55)');
        g.fillStyle = mg;
        g.beginPath(); g.ellipse(mx, my, mr, 24, 0, Math.PI, 0); g.fill();
        g.fillStyle = 'rgba(255,255,255,.7)';
        for (let k = 0; k < 9; k++) { const gx = mx + (k / 8 - .5) * mr * 1.4; g.fillRect(gx, my - 10 - (k % 3) * 4, 1.2, 1.2); }
        // Kopf
        if (spriteDirty || !sprite) renderSprite();
        const S = sprite.cssSize;
        const tilt = sway.x / R * .25;
        g.save(); g.translate(h.x, h.y); g.rotate(tilt);
        g.drawImage(sprite, -S / 2, -S / 2, S, S);
        g.restore();
        // fliegende Schirmchen
        for (const s of flying) {
          const sc = s.word >= 0 ? L.wsc : L.sc;
          drawFlyingSeed(s.x, s.y, s.ang, sc, s.fade == null ? 1 : s.fade);
          if (s.word >= 0) drawWord(s.word, s.x, s.y, .92, 0);
        }
        // angekommene Wörter
        for (const s of seeds) {
          if (s.state !== 'placed') continue;
          const p = slotSeedPos(s.word);
          drawFlyingSeed(p.x, p.y, -Math.PI / 2 + Math.sin(t * .0012 + s.word) * .06, L.wsc, .95);
          drawWord(s.word, p.x, p.y, 1, glow * (.75 + .25 * Math.sin(t * .002)));
        }
      }

      /* ---------- Bewegung ---------- */
      function update(dt, t) {
        // Wind klingt ab, Mikro hält ihn hoch
        if (micLevel > .12) {
          wind.s = Math.max(wind.s, micLevel);
          wind.x = .55 + Math.sin(t * .0013) * .15; wind.y = -.83;
        }
        wind.s *= Math.pow(.18, dt / 1000);
        const tx = wind.x * wind.s * L.R * .22 + Math.sin(t * .0011) * L.R * .012;
        const ty = Math.abs(wind.x) * wind.s * L.R * .05;
        sway.x += (tx - sway.x) * Math.min(1, dt * .006);
        sway.y += (ty - sway.y) * Math.min(1, dt * .006);

        if (clearing) budget += dt * .09;
        else if (wind.s > .12 && !done) budget += Math.pow(wind.s, 1.5) * dt * .05 * Math.max(1, seeds.length / 90);
        if (budget >= 1) { const n = Math.floor(budget); budget -= n; detach(n, clearing ? .6 : wind.x, clearing ? -.8 : wind.y); }
        if (clearing && !order.length) clearing = false;

        for (let i = flying.length - 1; i >= 0; i--) {
          const s = flying[i];
          s.t += dt;
          if (s.word >= 0 && s.t > 650 + s.word * 110) {
            const p = slotSeedPos(s.word);
            const dxp = p.x - s.x, dyp = p.y - s.y, dist = Math.hypot(dxp, dyp);
            const wob = Math.min(1, dist / 70);
            const dvx = clamp(dxp * .0042, -.42, .42) + Math.sin(s.ph + s.t * .004) * .05 * wob;
            const dvy = clamp(dyp * .0042, -.42, .42) + Math.cos(s.ph + s.t * .0033) * .03 * wob;
            const k = Math.min(1, dt * .0045);
            s.vx += (dvx - s.vx) * k; s.vy += (dvy - s.vy) * k;
            s.x += s.vx * dt; s.y += s.vy * dt;
            s.ang += angDiff(-Math.PI / 2 + clamp(s.vx * .8, -.5, .5), s.ang) * Math.min(1, dt * .005);
            if (dist < 1.2 && Math.hypot(s.vx, s.vy) < .03) {
              s.state = 'placed'; flying.splice(i, 1); arrived++;
              if (arrived === words.length) finish();
            }
            continue;
          }
          s.vx += (wind.x * wind.s * .0007 + .00003) * dt + Math.sin(s.ph + s.t * .003) * .00006 * dt;
          s.vy += (wind.y * wind.s * .0007 - .000045) * dt;
          const drag = Math.pow(.9986, dt);
          s.vx *= drag; s.vy *= drag;
          const sp = Math.hypot(s.vx, s.vy);
          if (sp > .55) { s.vx *= .55 / sp; s.vy *= .55 / sp; }
          s.x += s.vx * dt; s.y += s.vy * dt;
          s.ang += angDiff(-Math.PI / 2 + clamp(s.vx * .9, -.6, .6), s.ang) * Math.min(1, dt * .003);
          if (s.word < 0 && (s.x < -50 || s.x > W + 50 || s.y < -50 || s.y > H + 50)) { s.state = 'gone'; flying.splice(i, 1); }
        }
        if (done && glow < 1) glow = Math.min(1, glow + dt / 1200);
      }

      function frame(t) {
        raf = 0;
        if (!alive) return;
        const dt = Math.min(48, lastT ? t - lastT : 16); lastT = t;
        if (W && L) { update(dt, t); draw(t); }
        raf = requestAnimationFrame(frame);
      }

      /* ---------- Fertig ---------- */
      function finish() {
        if (done) return;
        done = true; glow = 0;
        clearing = true;
        stopMic();
        if (!st.done) { st.done = true; ctx.save(); ctx.repaintDoor(); }
        setBar();
        const r = el.getBoundingClientRect();
        const xs = L.slots.map(s => s.x), ys = L.slots.map(s => s.base);
        const x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + 40, y0 = Math.min(...ys) - L.fs * 1.6, y1 = Math.max(...ys) + 8;
        ctx.confetti({ left: r.left + x0, top: r.top + y0, width: x1 - x0, height: y1 - y0 });
        chime(ac);
      }

      /* ---------- Pusten: Mikrofon ---------- */
      function stopMic() {
        if (micStop) { try { micStop(); } catch {} micStop = null; }
        micLevel = 0;
        micBtn.classList.remove('on');
        micBtn.textContent = '🎤 Pusten';
      }
      micBtn.addEventListener('click', async () => {
        ac = ctx.audio() || ac;
        if (micStop) { stopMic(); setBar(); return; }
        micBtn.disabled = true;
        try {
          micStop = await ctx.mic.start(({ level }) => { micLevel = level; });
          if (!alive || done) { stopMic(); return; }
          micBtn.classList.add('on');
          micBtn.textContent = '🎤 Mikro aus';
          hint.textContent = 'Jetzt kräftig pusten! 🌬️';
        } catch {
          micBtn.dataset.failed = '1';
          ctx.toast('Kein Mikro? Dann einfach drüberwischen 😊');
          setBar();
        } finally { micBtn.disabled = false; }
      });

      /* ---------- Pusten: Wischen / Antippen ---------- */
      let down = null, lastP = null;
      const pt = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * W / b.width, y: (e.clientY - b.top) * H / b.height, t: performance.now() }; };
      const nearHead = p => { const h = headPos(); return Math.hypot(p.x - h.x, p.y - h.y) < L.R * 1.7; };
      cv.addEventListener('pointerdown', e => {
        ac = ctx.audio() || ac;
        down = lastP = pt(e);
        try { cv.setPointerCapture(e.pointerId); } catch {}
      });
      cv.addEventListener('pointermove', e => {
        if (!L) return;
        const p = pt(e);
        if (!down && e.pointerType !== 'mouse') return;
        if (lastP) {
          const dt = p.t - lastP.t;
          if (dt > 0) {
            const vx = (p.x - lastP.x) / dt, vy = (p.y - lastP.y) / dt, sp = Math.hypot(vx, vy);
            if (sp > .25 && (nearHead(p) || nearHead(lastP))) {
              const k = Math.min(1, sp / 1.6);
              if (k >= wind.s * .8) { wind.x = vx / sp; wind.y = vy / sp; }
              wind.s = Math.max(wind.s, k);
            }
          }
        }
        lastP = p;
      });
      const up = e => {
        if (down && L) {
          const p = pt(e);
          if (Math.hypot(p.x - down.x, p.y - down.y) < 10 && p.t - down.t < 450 && nearHead(p) && !done) {
            wind.x = .45; wind.y = -.89; wind.s = Math.max(wind.s, .45);
            detach(5, .45, -.89);
          }
        }
        down = null;
        if (e.pointerType !== 'mouse') lastP = null;
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', () => { down = null; lastP = null; });
      cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') lastP = null; });

      /* ---------- Leiste ---------- */
      function setBar() {
        hint.hidden = done;
        const mic = micOk && micBtn.dataset.failed !== '1';
        hint.textContent = micStop ? 'Jetzt kräftig pusten! 🌬️' : mic ? 'Puste – oder wisch drüber' : 'Wisch über die Blume 🌬️';
        micBtn.hidden = done || !mic;
        againBtn.hidden = !done;
      }
      againBtn.addEventListener('click', () => {
        ac = ctx.audio() || ac;
        done = false; glow = 0; clearing = false; budget = 0;
        makeSeeds();
        setBar();
      });

      /* ---------- Größe ---------- */
      function fit() {
        const nw = Math.round(el.clientWidth), nh = Math.round(el.clientHeight);
        if (!nw || !nh || (nw === W && nh === H)) return;
        const ow = W, oh = H;
        W = nw; H = nh; dpr = Math.min(devicePixelRatio || 1, 2);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        layout(); makeStars();
        if (ow) for (const s of flying) { s.x *= W / ow; s.y *= H / oh; }
        if (!seeds.length) { makeSeeds(); if (done) finishedState(); }
      }
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      fit();
      if (document.fonts && document.fonts.load) {
        document.fonts.load('700 30px Caveat').then(() => { if (alive && W) layout(); }).catch(() => {});
      }
      setBar();
      raf = requestAnimationFrame(frame);

      return () => {
        alive = false;
        cancelAnimationFrame(raf);
        ro.disconnect();
        stopMic();
      };
    }
  });
})();
