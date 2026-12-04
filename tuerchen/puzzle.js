/* =====================================================================
   Puzzle – ein Foto in echte Puzzleteile zerschnitten; Teile an die
   richtige Stelle ziehen, sie rasten ein.
   cfg: { src, pieces (≈12), caption }
   ===================================================================== */
(() => {
  const css = `
  .w-puzzle { container: puzzle / size; display: flex; flex-direction: column; user-select: none; -webkit-user-select: none; }
  .w-puzzle .pz-stage { position: relative; flex: 1; min-height: 0; touch-action: none; }
  .w-puzzle .pz-board {
    position: absolute; border-radius: 6px;
    background: rgba(255,255,255,.035);
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.14), inset 0 0 30px rgba(0,0,0,.35);
  }
  .w-puzzle .pz-board canvas { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: inherit; }
  .w-puzzle .pz-tray {
    position: absolute; border-radius: 16px;
    background: linear-gradient(160deg, rgba(255,255,255,.05), rgba(255,255,255,.015));
    border: 1px dashed rgba(255,255,255,.12);
  }
  .w-puzzle .pz-piece { position: absolute; left: 0; top: 0; will-change: transform; pointer-events: none; }
  .w-puzzle .pz-piece canvas {
    display: block; width: 100%; height: 100%;
    transition: transform .22s cubic-bezier(.3,1.4,.5,1), filter .25s;
    filter: drop-shadow(0 3px 4px rgba(0,0,0,.55));
  }
  .w-puzzle .pz-piece.held canvas { filter: drop-shadow(0 14px 16px rgba(0,0,0,.55)); }
  .w-puzzle .pz-piece.placed canvas { filter: none; transition: transform .2s, filter .4s; }
  .w-puzzle .pz-piece.glide { transition: transform .26s cubic-bezier(.3,1.1,.5,1); }
  .w-puzzle .pz-piece.snap canvas { animation: puzzle-snap .35s ease-out; }
  @keyframes puzzle-snap { 40% { filter: brightness(1.35) drop-shadow(0 0 10px rgba(94,242,192,.8)); } }
  .w-puzzle .pz-done {
    position: absolute; border-radius: 6px; overflow: hidden; opacity: 0; pointer-events: none;
    box-shadow: 0 18px 50px rgba(0,0,0,.45), 0 0 0 1px var(--line), 0 0 70px rgba(106,168,255,.2);
    transition: opacity .9s ease;
  }
  .w-puzzle .pz-done.show { opacity: 1; }
  .w-puzzle .pz-done img { width: 100%; height: 100%; object-fit: fill; display: block; }
  .w-puzzle .pz-cap {
    position: absolute; left: 0; right: 0; bottom: 0; padding: 36px 16px 12px; text-align: center;
    background: linear-gradient(transparent, rgba(0,0,0,.65));
    font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(.95rem, 4.2cqmin, 1.4rem); color: #fff;
    opacity: 0; transform: translateY(6px); transition: opacity .7s .6s, transform .7s .6s;
  }
  .w-puzzle .pz-done.show .pz-cap { opacity: 1; transform: none; }
  .w-puzzle .pz-cap:empty { display: none; }
  .w-puzzle .pz-bar { flex-shrink: 0; min-height: 50px; display: flex; align-items: center; justify-content: center; gap: 14px; padding: 4px 12px 0; text-align: center; }
  .w-puzzle .pz-bar [hidden] { display: none !important; }
  .w-puzzle .pz-hint { font-size: .82rem; color: var(--aurora1); }
  .w-puzzle .pz-hint.soft { color: var(--muted); }
  .w-puzzle .pz-hint::before {
    content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; vertical-align: middle;
    border-radius: 50%; background: currentColor; animation: puzzle-blink 1.6s ease-in-out infinite;
  }
  @keyframes puzzle-blink { 50% { opacity: .25; } }
  .w-puzzle .pz-count { font-size: .78rem; color: var(--muted); font-variant-numeric: tabular-nums; }
  .w-puzzle .pz-btn {
    min-height: 40px; padding: 8px 16px; border-radius: 999px; cursor: pointer;
    background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25); color: #fff;
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); font: 500 .84rem 'Inter', system-ui, sans-serif;
  }
  .w-puzzle .pz-btn:hover { background: rgba(255,255,255,.24); }
  .w-puzzle .pz-loading { position: absolute; inset: 0; display: grid; place-items: center; color: var(--muted); font-size: .85rem; }
  `;

  /* deterministischer Zufall, damit die Teile beim nächsten Öffnen gleich aussehen */
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* eine Kante mit Nase (s = +1 nach außen, -1 nach innen, 0 gerade) */
  const KNOB = [
    // [cp1u, cp1v, cp2u, cp2v, u, v]
    [.40, 0, .43, .05, .39, .10],
    [.34, .16, .38, .23, .50, .23],
    [.62, .23, .66, .16, .61, .10],
    [.57, .05, .60, 0, .65, 0]
  ];
  function edge(p, x0, y0, x1, y1, s, k, jig) {
    if (!s) { p.lineTo(x1, y1); return; }
    const L = Math.hypot(x1 - x0, y1 - y0);
    const dx = (x1 - x0) / L, dy = (y1 - y0) / L;
    const nx = dy, ny = -dx;                         // links von der Laufrichtung = außen (im Uhrzeigersinn)
    const mid = L / 2 + jig * k;
    const P = (u, v) => [x0 + dx * (mid + (u - .5) * k) + nx * v * k * s, y0 + dy * (mid + (u - .5) * k) + ny * v * k * s];
    p.lineTo(...P(.35, 0));
    for (const c of KNOB) p.bezierCurveTo(...P(c[0], c[1]), ...P(c[2], c[3]), ...P(c[4], c[5]));
    p.lineTo(x1, y1);
  }

  registerWidget('puzzle', {
    css,
    icon: '🧩',

    doorBack(back, info) {
      if (info.state.done && info.cfg.src) {
        back.classList.add('photo');
        back.style.backgroundImage = `url('${info.cfg.src}')`;
      } else {
        back.classList.add('w-icon');
        back.textContent = '🧩';
      }
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const st = ctx.state;
      const coarse = matchMedia('(pointer: coarse)').matches;

      el.innerHTML = `
        <div class="pz-stage">
          <div class="pz-board"><canvas></canvas></div>
          <div class="pz-tray"></div>
          <div class="pz-done"><img alt=""><div class="pz-cap"></div></div>
          <div class="pz-loading">Puzzle wird ausgeschnitten …</div>
        </div>
        <div class="pz-bar">
          <span class="pz-hint"></span>
          <span class="pz-count"></span>
          <button class="pz-btn" type="button" hidden>Nochmal puzzeln 🧩</button>
        </div>`;

      const stage = el.querySelector('.pz-stage');
      const board = el.querySelector('.pz-board');
      const boardCv = board.querySelector('canvas');
      const tray = el.querySelector('.pz-tray');
      const doneBox = el.querySelector('.pz-done');
      const loading = el.querySelector('.pz-loading');
      const hint = el.querySelector('.pz-hint');
      const count = el.querySelector('.pz-count');
      const again = el.querySelector('.pz-btn');
      doneBox.querySelector('.pz-cap').textContent = cfg.caption || '';

      const img = new Image();
      let alive = true;
      let cols = 0, rows = 0, pieces = [], hEdges, vEdges;
      let L = null, z = 10, drag = null;
      let done = !!st.done;
      const placed = new Set(Array.isArray(st.placed) ? st.placed : []);
      const hit = document.createElement('canvas').getContext('2d');

      img.onload = () => { if (alive) setup(); };
      img.onerror = () => { loading.textContent = 'Das Foto konnte nicht geladen werden 😕'; };
      img.src = cfg.src || '';
      doneBox.querySelector('img').src = cfg.src || '';

      function setup() {
        loading.remove();
        const a = img.naturalWidth / img.naturalHeight;
        const n = Math.max(4, Math.min(48, cfg.pieces || 12));
        cols = Math.max(2, Math.round(Math.sqrt(n * a)));
        rows = Math.max(2, Math.round(n / cols));
        const r = rng(2412 + cols * 31 + rows);
        hEdges = Array.from({ length: rows - 1 }, () => Array.from({ length: cols }, () => r() < .5 ? 1 : -1));
        vEdges = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, () => r() < .5 ? 1 : -1));
        const jig = () => (r() - .5) * .12;
        const hJig = hEdges.map(row => row.map(jig)), vJig = vEdges.map(row => row.map(jig));
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const wrap = document.createElement('div');
          wrap.className = 'pz-piece';
          const cv = document.createElement('canvas');
          wrap.appendChild(cv);
          stage.appendChild(wrap);
          pieces.push({
            i, x, y, wrap, cv, px: 0, py: 0, s: 1, slot: 0, loose: false,
            sides: {
              top: y === 0 ? 0 : -hEdges[y - 1][x], tj: y === 0 ? 0 : hJig[y - 1][x],
              right: x === cols - 1 ? 0 : vEdges[y][x], rj: x === cols - 1 ? 0 : vJig[y][x],
              bottom: y === rows - 1 ? 0 : hEdges[y][x], bj: y === rows - 1 ? 0 : hJig[y][x],
              left: x === 0 ? 0 : -vEdges[y][x - 1], lj: x === 0 ? 0 : vJig[y][x - 1]
            }
          });
        }
        // gemischte Reihenfolge im Körbchen
        const order = pieces.map(p => p.i);
        const rr = Math.random;
        for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(rr() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
        order.forEach((pi, k) => { pieces[pi].slot = k; });
        layout();
        ro.observe(stage);
        if (done) showDone(false);
        updateBar();
      }

      /* ---- Layout: Brett + Körbchen (unten oder rechts) ---- */
      function fit(a, w, h) { return w / h > a ? [h * a, h] : [w, w / a]; }
      function layout() {
        const W = stage.clientWidth, H = stage.clientHeight;
        if (!W || !H || !cols) return;
        const a = img.naturalWidth / img.naturalHeight, n = cols * rows, gap = 12, m = 4;
        let best = null;
        for (const side of ['bottom', 'right']) for (const t of [.28, .34, .4, .46]) {
          let bw, bh, bx, by, T;
          if (side === 'bottom') {
            [bw, bh] = fit(a, W - 2 * m, H * (1 - t) - gap - m);
            bx = (W - bw) / 2; by = m;
            T = { x: 0, y: by + bh + gap, w: W, h: H - (by + bh + gap) };
          } else {
            [bw, bh] = fit(a, W * (1 - t) - gap - m, H - 2 * m);
            bx = m; by = (H - bh) / 2;
            T = { x: bx + bw + gap, y: 0, w: W - (bx + bw + gap), h: H };
          }
          const cw = bw / cols, ch = bh / rows, k = Math.min(cw, ch), pad = k * .26;
          const fw = cw + pad * 1.1, fh = ch + pad * 1.1;
          let ts = 0, tc = 1;
          for (let c = 1; c <= n; c++) {
            const r = Math.ceil(n / c);
            const s = Math.min((T.w - 8) / (c * fw), (T.h - 8) / (r * fh), 1);
            if (s > ts) { ts = s; tc = c; }
          }
          const score = k * Math.min(1, ts / .62);
          if (!best || score > best.score) best = { score, bw, bh, bx, by, T, cw, ch, k, pad, ts, tc };
        }
        L = best;
        Object.assign(board.style, { left: L.bx + 'px', top: L.by + 'px', width: L.bw + 'px', height: L.bh + 'px' });
        placeDoneBox(done ? doneRect() : { x: L.bx, y: L.by, w: L.bw, h: L.bh });
        Object.assign(tray.style, { left: L.T.x + 3 + 'px', top: L.T.y + 'px', width: L.T.w - 6 + 'px', height: L.T.h - 3 + 'px' });
        drawBoard();
        pieces.forEach(p => { renderPiece(p); p.loose = false; });
        pieces.forEach(p => moveHome(p, false));
      }

      function piecePath(p) {
        const { cw, ch, k, pad } = L, s = p.sides;
        const path = new Path2D();
        path.moveTo(pad, pad);
        edge(path, pad, pad, pad + cw, pad, s.top, k, s.tj);
        edge(path, pad + cw, pad, pad + cw, pad + ch, s.right, k, s.rj);
        edge(path, pad + cw, pad + ch, pad, pad + ch, s.bottom, k, s.bj);
        edge(path, pad, pad + ch, pad, pad, s.left, k, s.lj);
        path.closePath();
        return path;
      }

      function renderPiece(p) {
        const { cw, ch, pad, bw, bh } = L;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        const w = cw + pad * 2, h = ch + pad * 2;
        p.w = w; p.h = h;
        p.path = piecePath(p);
        p.wrap.style.width = w + 'px'; p.wrap.style.height = h + 'px';
        p.cv.width = Math.ceil(w * dpr); p.cv.height = Math.ceil(h * dpr);
        const g = p.cv.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, w, h);
        g.save();
        g.clip(p.path);
        g.drawImage(img, pad - p.x * cw, pad - p.y * ch, bw, bh);
        // Kanten: oben/links hell, unten/rechts dunkel → leicht plastisch
        g.lineWidth = 2.2;
        g.translate(1, 1); g.strokeStyle = 'rgba(255,255,255,.38)'; g.stroke(p.path);
        g.translate(-2, -2); g.strokeStyle = 'rgba(0,0,0,.38)'; g.stroke(p.path);
        g.restore();
        g.lineWidth = .8; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke(p.path);
      }

      function drawBoard() {
        const { bw, bh } = L;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        boardCv.width = Math.ceil(bw * dpr); boardCv.height = Math.ceil(bh * dpr);
        const g = boardCv.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.globalAlpha = .13; g.drawImage(img, 0, 0, bw, bh); g.globalAlpha = 1;
        g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1;
        for (const p of pieces) {
          g.save(); g.translate(p.x * L.cw - L.pad, p.y * L.ch - L.pad);
          g.stroke(p.path || piecePath(p)); g.restore();
        }
      }

      /* ---- Position ---- */
      function homeOf(p) {
        return { x: L.bx + p.x * L.cw - L.pad, y: L.by + p.y * L.ch - L.pad };
      }
      function slotOf(p) {
        const { T, ts, tc, cw, ch, pad } = L, n = cols * rows;
        const tr = Math.ceil(n / tc);
        const c = p.slot % tc, r = Math.floor(p.slot / tc);
        const cellW = (T.w - 8) / tc, cellH = (T.h - 8) / tr;
        const j = rng(p.i * 97 + 5);
        const cx = T.x + 4 + cellW * (c + .5) + (j() - .5) * cellW * .14;
        const cy = T.y + 4 + cellH * (r + .5) + (j() - .5) * cellH * .14;
        return { x: cx - (cw + 2 * pad) / 2, y: cy - (ch + 2 * pad) / 2, s: ts };
      }
      function setPos(p, x, y, s, glide) {
        p.px = x; p.py = y;
        p.wrap.classList.toggle('glide', !!glide);
        p.wrap.style.transform = `translate(${x}px, ${y}px)`;
        if (s != null && s !== p.s) { p.s = s; p.cv.style.transform = `scale(${s})`; }
      }
      function moveHome(p, glide) {
        if (placed.has(p.i) || done) {
          const h = homeOf(p);
          p.wrap.classList.add('placed'); p.wrap.style.zIndex = 1;
          setPos(p, h.x, h.y, 1, glide);
        } else {
          const sl = slotOf(p);
          p.wrap.classList.remove('placed'); p.wrap.style.zIndex = 2 + p.slot;
          setPos(p, sl.x, sl.y, sl.s, glide);
        }
        p.wrap.style.visibility = done ? 'hidden' : '';
      }

      /* ---- Ziehen ---- */
      function localPoint(e) {
        const b = stage.getBoundingClientRect();
        return { x: e.clientX - b.left, y: e.clientY - b.top };
      }
      function pick(pt) {
        const cand = pieces.filter(p => !placed.has(p.i)).sort((a, b) => (+b.wrap.style.zIndex || 0) - (+a.wrap.style.zIndex || 0));
        const slack = coarse ? 10 : 3;
        for (const p of cand) {
          const cx = p.px + p.w / 2, cy = p.py + p.h / 2;
          const lx = (pt.x - cx) / p.s + p.w / 2, ly = (pt.y - cy) / p.s + p.h / 2;
          if (hit.isPointInPath(p.path, lx, ly)) return p;
        }
        for (const p of cand) {   // knapp daneben getippt (Finger) → Kern des Teils großzügiger
          const cx = p.px + p.w / 2, cy = p.py + p.h / 2;
          const hw = L.cw * p.s / 2 + slack, hh = L.ch * p.s / 2 + slack;
          if (Math.abs(pt.x - cx) <= hw && Math.abs(pt.y - cy) <= hh) return p;
        }
        return null;
      }

      stage.addEventListener('pointerdown', e => {
        if (!L || done || drag || e.button > 0) return;
        const pt = localPoint(e);
        const p = pick(pt);
        if (!p) return;
        e.preventDefault();
        try { stage.setPointerCapture(e.pointerId); } catch {}
        ctx.audio();
        const cx = p.px + p.w / 2, cy = p.py + p.h / 2;
        drag = { p, id: e.pointerId, ox: (pt.x - cx) / p.s, oy: (pt.y - cy) / p.s };
        p.wrap.style.zIndex = ++z;
        p.wrap.classList.add('held');
        follow(pt);
        hideHintSoon();
      });
      function follow(pt) {
        const p = drag.p;
        const lift = coarse ? Math.min(28, L.ch * .3) : 0;      // am Handy etwas über dem Finger
        const cx = pt.x - drag.ox, cy = pt.y - drag.oy - lift;
        const x = Math.max(-p.w * .3, Math.min(stage.clientWidth - p.w * .7, cx - p.w / 2));
        const y = Math.max(-p.h * .3, Math.min(stage.clientHeight - p.h * .7, cy - p.h / 2));
        setPos(p, x, y, 1, false);
      }
      stage.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        follow(localPoint(e));
      });
      const drop = e => {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        const p = drag.p; drag = null;
        p.wrap.classList.remove('held');
        const h = homeOf(p);
        const dist = Math.hypot(p.px - h.x, p.py - h.y);
        if (dist < L.k * .3) {
          placed.add(p.i);
          st.placed = [...placed]; ctx.save();
          moveHome(p, true);
          p.wrap.classList.remove('snap'); void p.wrap.offsetWidth; p.wrap.classList.add('snap');
          pop();
          updateBar();
          if (placed.size === pieces.length) setTimeout(finish, 450);
        } else {
          const cx = p.px + p.w / 2, cy = p.py + p.h / 2, T = L.T;
          const inTray = cx >= T.x && cx <= T.x + T.w && cy >= T.y && cy <= T.y + T.h;
          if (inTray) moveHome(p, true);
          else p.loose = true;          // bleibt liegen, wo sie losgelassen wurde
        }
      };
      stage.addEventListener('pointerup', drop);
      stage.addEventListener('pointercancel', drop);

      /* ---- Fertig ---- */
      function finish() {
        if (done || !alive) return;
        done = true;
        st.done = true; ctx.save(); ctx.repaintDoor();
        chime();
        showDone(true);
      }
      /* fertiges Foto: mittig und so groß wie möglich */
      function doneRect() {
        const W = stage.clientWidth, H = stage.clientHeight;
        const [w, h] = fit(img.naturalWidth / img.naturalHeight, W - 8, H - 8);
        return { x: (W - w) / 2, y: (H - h) / 2, w, h };
      }
      function placeDoneBox(r) {
        Object.assign(doneBox.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
      }
      function showDone(anim) {
        doneBox.classList.add('show');
        if (!anim) { doneBox.style.transition = 'none'; placeDoneBox(doneRect()); }
        else {
          doneBox.style.transition = 'opacity .7s ease, left .9s .5s cubic-bezier(.3,1,.4,1), top .9s .5s cubic-bezier(.3,1,.4,1), width .9s .5s cubic-bezier(.3,1,.4,1), height .9s .5s cubic-bezier(.3,1,.4,1)';
          placeDoneBox(doneRect());
        }
        board.style.opacity = '0'; tray.style.opacity = '0';
        setTimeout(() => { pieces.forEach(p => { p.wrap.style.visibility = 'hidden'; }); }, anim ? 900 : 0);
        tray.style.transition = board.style.transition = anim ? 'opacity .8s' : 'none';
        if (anim) setTimeout(() => alive && ctx.confetti(doneBox), 1300);
        updateBar();
      }
      again.addEventListener('click', () => {
        done = false; placed.clear();
        st.placed = []; st.done = false; ctx.save();
        doneBox.classList.remove('show'); doneBox.style.transition = '';
        placeDoneBox({ x: L.bx, y: L.by, w: L.bw, h: L.bh });
        board.style.opacity = ''; tray.style.opacity = '';
        const order = pieces.map(p => p.i).sort(() => Math.random() - .5);
        order.forEach((pi, k) => { pieces[pi].slot = k; });
        pieces.forEach(p => { p.loose = false; moveHome(p, true); });
        updateBar();
      });

      let hintTimer = 0;
      function hideHintSoon() {
        if (hintTimer || done) return;
        hintTimer = setTimeout(() => { if (!done) hint.hidden = true; }, 2500);
      }
      function updateBar() {
        const n = pieces.length;
        if (done) {
          hint.hidden = false; hint.className = 'pz-hint soft'; hint.textContent = 'Geschafft! 🧩';
          count.textContent = ''; again.hidden = false;
          return;
        }
        again.hidden = true;
        hint.className = 'pz-hint';
        if (!hintTimer) { hint.hidden = false; hint.textContent = 'Zieh die Teile an die richtige Stelle'; }
        count.textContent = n ? `${placed.size} / ${n}` : '';
      }

      /* ---- Geräusche ---- */
      function pop() {
        const a = ctx.audio(); if (!a) return;
        const t = a.currentTime + .005;
        const o = a.createOscillator(), g = a.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(330, t + .08);
        g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + .12);
        o.connect(g).connect(a.destination); o.start(t); o.stop(t + .14);
      }
      function chime() {
        const a = ctx.audio(); if (!a) return;
        const t0 = a.currentTime + .02;
        [784, 988, 1175, 1568].forEach((f, i) => {
          const o = a.createOscillator(), g = a.createGain();
          o.type = 'sine'; o.frequency.value = f;
          g.gain.setValueAtTime(0, t0 + i * .1); g.gain.linearRampToValueAtTime(.05, t0 + i * .1 + .01);
          g.gain.exponentialRampToValueAtTime(.0001, t0 + i * .1 + 1.2);
          o.connect(g).connect(a.destination); o.start(t0 + i * .1); o.stop(t0 + i * .1 + 1.3);
        });
      }

      const ro = new ResizeObserver(() => { if (!drag) layout(); });

      return () => {
        alive = false;
        ro.disconnect();
        clearTimeout(hintTimer);
      };
    }
  });
})();
