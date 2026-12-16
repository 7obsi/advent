/* =====================================================================
   Türchen-Baustein „zugfahrt“ – für die Nachtzugfahrt zu Tobsimaus.
   Oben fährt ein kleiner Nachtzug nach der echten Uhrzeit von A nach B
   (Abfahrt → Ankunft) samt Countdown. Darunter Reiter:
     🎯 Bingo       – 4×4 Felder zum Abhaken unterwegs
     🚂 Lokführerin – Wischspiel: Zug lenken, Fahrgäste einsammeln,
                      jeder hängt einen Waggon an; Rekord wird gespeichert
     🕊️ Tauben      – (optional) die Taubenjagd aus tuerchen/tauben.js
   Bewusst ohne Töne: im Nachtzug schlafen die anderen 😉
   cfg: {
     from: "Amsterdam", to: "Wien",
     depart: "2026-12-17T19:00", arrive: "2026-12-18T10:00",
     stops: [["Köln", .22], …],          // Orte unterwegs: Anteil der Strecke 0 … 1 (nur zur Deko)
     bingo: [["📢", "Verspätungsdurchsage"], …],   // 16 Felder
     line, full,                          // Nachricht bei der ersten Bingo-Reihe / bei voller Karte
     ride, night, morning, soon, arrived, // Untertitel zum Countdown, je nach Uhrzeit
     ranks: [[0, "…"], [5, "…"], …],      // Spruch nach dem Lokführerin-Spiel: ab so vielen Punkten
     tauben: { from: 9, sound: false }    // Taubenjagd-Reiter; from = Einstellungen & Rekord dieses Tages
   }
   ===================================================================== */
(() => {
  const r = n => Math.round(n * 10) / 10;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  /* "2026-12-17T19:00" → lokale Zeit (ohne Safari-Zeitzonen-Überraschungen) */
  function parse(s) {
    const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : null;
  }

  function left(ms) {
    const mins = Math.max(1, Math.ceil(ms / 60000));
    const h = Math.floor(mins / 60), m = mins % 60;
    return h ? `${h} h ${m} min` : `${m} min`;
  }

  /* alle Bingo-Reihen: 4 Zeilen, 4 Spalten, 2 Diagonalen */
  const LINES = [];
  for (let i = 0; i < 4; i++) {
    LINES.push([0, 1, 2, 3].map(k => i * 4 + k));
    LINES.push([0, 1, 2, 3].map(k => k * 4 + i));
  }
  LINES.push([0, 5, 10, 15], [3, 6, 9, 12]);

  /* ---------- Strecke (viewBox 0 0 400 130) ---------- */
  const TRACK = 'M26 88C86 64 128 104 196 84S318 58 374 82';

  function stars() {
    let seed = 17, s = '';
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 34; i++) {
      const x = r(rnd() * 400), y = r(4 + rnd() * 56), big = rnd() > .82;
      s += `<circle class="zf-star" style="animation-delay:${r(rnd() * 3)}s" cx="${x}" cy="${y}" r="${big ? 1.3 : .7}" fill="#fff"/>`;
    }
    return s;
  }

  const TRAIN = `
    <g class="zf-train"><g class="zf-bob">
      <g class="zf-zzz"><text x="-6" y="-18">z</text><text x="2" y="-22">z</text><text x="9" y="-27">Z</text></g>
      <rect x="-37" y="-12" width="22" height="10" rx="2.6" fill="#24345f" stroke="#6aa8ff" stroke-opacity=".55" stroke-width=".7"/>
      <rect x="-13" y="-12" width="22" height="10" rx="2.6" fill="#24345f" stroke="#6aa8ff" stroke-opacity=".55" stroke-width=".7"/>
      <path d="M11 -12H21C26 -12 29 -8 30 -2H11Z" fill="#2c4278" stroke="#6aa8ff" stroke-opacity=".65" stroke-width=".7"/>
      <path d="M22 -10.5C24.6 -10.2 26.6 -8 27.4 -5.6H22Z" fill="#bfe3ff" opacity=".8"/>
      <g class="zf-win" fill="#ffd98a">
        <rect x="-34" y="-9.6" width="3.6" height="3.2" rx=".6"/><rect x="-29" y="-9.6" width="3.6" height="3.2" rx=".6"/><rect x="-24" y="-9.6" width="3.6" height="3.2" rx=".6"/>
        <rect x="-10" y="-9.6" width="3.6" height="3.2" rx=".6"/><rect x="-5" y="-9.6" width="3.6" height="3.2" rx=".6"/><rect x="0" y="-9.6" width="3.6" height="3.2" rx=".6"/>
        <rect x="13" y="-9.6" width="5" height="3.2" rx=".6"/>
      </g>
      <g fill="#0b1228" stroke="#8fa6d8" stroke-width=".5">
        <circle cx="-32" cy="-1.4" r="1.6"/><circle cx="-20" cy="-1.4" r="1.6"/>
        <circle cx="-8" cy="-1.4" r="1.6"/><circle cx="4" cy="-1.4" r="1.6"/>
        <circle cx="15" cy="-1.4" r="1.6"/><circle cx="25" cy="-1.4" r="1.6"/>
      </g>
      <circle cx="29.6" cy="-4" r="1.1" fill="#fff3c4"/>
      <path class="zf-beam" d="M30 -4L56 -9L56 1Z" fill="url(#zf-beam)"/>
    </g></g>`;

  function routeSVG(cfg) {
    const stops = Array.isArray(cfg.stops) ? cfg.stops : [];
    return `
      <svg class="zf-svg" viewBox="0 0 400 130" aria-hidden="true">
        <defs>
          <linearGradient id="zf-done" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5ef2c0"/><stop offset=".6" stop-color="#6aa8ff"/><stop offset="1" stop-color="#ff9ec0"/></linearGradient>
          <linearGradient id="zf-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3c4" stop-opacity=".55"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient>
          <radialGradient id="zf-moon"><stop offset=".55" stop-color="#fff6dc"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient>
        </defs>
        <g class="zf-sky">${stars()}</g>
        <g class="zf-moon"><circle cx="352" cy="22" r="13" fill="url(#zf-moon)" opacity=".25"/><circle cx="352" cy="22" r="7.5" fill="#fff6dc"/><circle cx="355.5" cy="19.5" r="7" fill="#101a3a"/></g>
        <path d="M0 130V96Q30 84 62 92T130 88T196 96T262 86T330 92T400 86V130Z" fill="#141e44" opacity=".9"/>
        <path d="M0 130V110Q50 102 100 108T200 106T300 110T400 104V130Z" fill="#0b1228"/>
        <path d="${TRACK}" fill="none" stroke="#2a3766" stroke-width="5" stroke-dasharray="1.4 3.2"/>
        <path class="zf-rail" d="${TRACK}" fill="none" stroke="#4a5d99" stroke-width="1.6" stroke-linecap="round"/>
        <path class="zf-done" d="${TRACK}" fill="none" stroke="url(#zf-done)" stroke-width="2.2" stroke-linecap="round"/>
        <g class="zf-stops">
          ${stops.map(([name, at], i) => `<g class="zf-stop" data-at="${clamp(+at || 0, 0, 1)}" data-up="${i % 2 ? 0 : 1}"><circle r="2.2" fill="#0b1228" stroke="#8fa6d8" stroke-width="1"/><text text-anchor="middle">${esc(name)}</text></g>`).join('')}
        </g>
        <g class="zf-end zf-from"><circle r="3.6" fill="#5ef2c0"/><text class="zf-name" x="-6" y="17" text-anchor="start">${esc(cfg.from || 'Amsterdam')}</text><text class="zf-time" x="-6" y="27" text-anchor="start"></text></g>
        <g class="zf-end zf-to"><circle r="3.6" fill="#ff9ec0"/><text class="zf-heart" x="0" y="-8" text-anchor="middle">❤</text><text class="zf-name" x="6" y="17" text-anchor="end">${esc(cfg.to || 'Wien')}</text><text class="zf-time" x="6" y="27" text-anchor="end"></text></g>
        ${TRAIN}
      </svg>`;
  }

  /* =====================================================================
     Spiel „Lokführerin“: Zug lenken (wischen / Pfeiltasten), Fahrgäste
     einsammeln, jeder hängt einen Waggon an. Am Rand geht's durch den
     Tunnel auf die andere Seite – nur nicht in den eigenen Zug fahren.
     ===================================================================== */
  const PICKUPS = ['🧳', '☕', '🥐', '🎁', '🍪', '🧣', '🥨'];
  const BONUS = '💌';
  const DEFAULT_RANKS = [[0, 'Entgleist! 💥']];

  function makeGame(pane, ctx, st, cfg) {
    const board = pane.querySelector('.zf-board');
    const canvas = pane.querySelector('canvas');
    const g = canvas.getContext('2d');
    const over = pane.querySelector('.zf-over');
    const scoreEl = pane.querySelector('.zf-gscore');
    const ranks = (Array.isArray(cfg.ranks) && cfg.ranks.length ? cfg.ranks : DEFAULT_RANKS).slice().sort((a, b) => a[0] - b[0]);

    let cell = 20, cols = 14, rows = 14, W = 0, H = 0;
    let body, prev, dir, queue, food, bonus, score, interval, last = 0, acc = 0;
    let state = 'ready', raf = 0, shown = false, alive = true;

    function size() {
      const rect = board.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40) return false;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cell = Math.max(14, Math.floor(Math.min(rect.width, rect.height) / 13));
      cols = Math.max(8, Math.floor(rect.width / cell));
      rows = Math.max(8, Math.floor(rect.height / cell));
      W = cols * cell; H = rows * cell;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }

    const free = () => {
      const taken = new Set(body.map(p => p.x + ',' + p.y));
      if (food) taken.add(food.x + ',' + food.y);
      if (bonus) taken.add(bonus.x + ',' + bonus.y);
      const opts = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!taken.has(x + ',' + y)) opts.push({ x, y });
      return opts.length ? opts[Math.floor(Math.random() * opts.length)] : null;
    };
    const spawn = () => { const p = free(); return p && Object.assign(p, { e: PICKUPS[Math.floor(Math.random() * PICKUPS.length)] }); };

    function reset() {
      const cx = Math.floor(cols / 2), cy = Math.floor(rows / 2);
      body = [{ x: cx, y: cy }, { x: cx - 1, y: cy }, { x: cx - 2, y: cy }];
      prev = body.map(p => ({ ...p }));
      dir = { x: 1, y: 0 }; queue = [];
      score = 0; interval = 180; acc = 0; last = 0;
      food = null; bonus = null; food = spawn();
      showScore();
    }

    function showScore() {
      scoreEl.innerHTML = `Punkte <b>${score || 0}</b> · Rekord <b>${st.best || 0}</b>`;
    }

    function step() {
      if (queue.length) dir = queue.shift();
      const old = body.map(p => ({ ...p }));
      const head = { x: (body[0].x + dir.x + cols) % cols, y: (body[0].y + dir.y + rows) % rows };
      const eat = food && head.x === food.x && head.y === food.y;
      const eatB = bonus && head.x === bonus.x && head.y === bonus.y;
      const grow = eat || eatB;
      const hit = (grow ? body : body.slice(0, -1)).some(p => p.x === head.x && p.y === head.y);
      if (hit) return crash();
      body.unshift(head);
      if (!grow) body.pop();
      prev = old;
      if (grow) prev.push({ ...old[old.length - 1] });
      if (eat) {
        score += 1;
        interval = Math.max(85, interval - 4);
        food = spawn();
        if (!bonus && score >= 3 && Math.random() < .22) {
          const p = free();
          if (p) bonus = Object.assign(p, { until: performance.now() + 7000 });
        }
      }
      if (eatB) { score += 3; bonus = null; }
      if (grow) showScore();
    }

    function crash() {
      state = 'over';
      const best = score > (st.best || 0);
      if (best) { st.best = score; ctx.save(); }
      const rank = ranks.filter(([min]) => score >= min).pop();
      overlay(`
        <div class="zf-otitle">Entgleist! 💥</div>
        <div class="zf-obig">${score} ${score === 1 ? 'Punkt' : 'Punkte'}</div>
        <div class="zf-otext">${esc(rank ? rank[1] : '')}</div>
        <div class="zf-otext zf-orec">${best && score > 0 ? 'Neuer Rekord! 🏆' : `Rekord: ${st.best || 0}`}</div>
        <button type="button" class="zf-obtn">Nochmal 🚂</button>`);
      showScore();
      if (best && score >= 10) ctx.confetti(board);
    }

    function overlay(html) {
      over.innerHTML = html;
      over.hidden = !html;
    }

    function intro() {
      overlay(`
        <div class="zf-otitle">Lokführerin gesucht! 🚂</div>
        <div class="zf-otext">Sammel Gepäck &amp; Proviant ein – jedes Stück hängt einen Waggon an. ${BONUS} gibt 3 Punkte.</div>
        <div class="zf-otext">Wisch zum Lenken. Am Rand geht's durch den Tunnel – nur nicht in den eigenen Zug fahren!</div>
        ${st.best ? `<div class="zf-otext zf-orec">Rekord: ${st.best}</div>` : ''}
        <button type="button" class="zf-obtn">Los geht's</button>`);
    }

    function start() {
      if (!size()) return;
      reset();
      overlay('');
      state = 'playing';
    }

    function pause() {
      if (state !== 'playing') return;
      state = 'paused';
      overlay(`<div class="zf-otitle">Pause ☕</div><button type="button" class="zf-obtn">Weiter</button>`);
    }

    function resume() {
      overlay('');
      state = 'playing';
      last = 0; acc = 0;
    }

    function turn(d) {
      if (state !== 'playing') return;
      const ref = queue.length ? queue[queue.length - 1] : dir;
      if ((d.x === -ref.x && d.y === -ref.y) || (d.x === ref.x && d.y === ref.y)) return;
      if (queue.length < 3) queue.push(d);
    }

    /* ---------- Zeichnen ---------- */
    function rr(x, y, w, h, rad) {
      g.beginPath();
      g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + h, rad); g.arcTo(x + w, y + h, x, y + h, rad);
      g.arcTo(x, y + h, x, y, rad); g.arcTo(x, y, x + w, y, rad); g.closePath();
    }

    function draw(k) {
      g.clearRect(0, 0, W, H);
      // Gleisbett: feines Raster
      g.fillStyle = 'rgba(255,255,255,.035)';
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) g.fillRect(x * cell + cell / 2 - 1, y * cell + cell / 2 - 1, 2, 2);
      if (!body) return;

      const t = performance.now();
      const emoji = (e, p, s) => {
        g.font = `${Math.round(cell * s)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#fff';
        g.fillText(e, p.x * cell + cell / 2, p.y * cell + cell / 2 + cell * .04);
      };
      if (food) {
        g.fillStyle = 'rgba(255,217,138,.12)';
        g.beginPath(); g.arc(food.x * cell + cell / 2, food.y * cell + cell / 2, cell * .55, 0, Math.PI * 2); g.fill();
        emoji(food.e, food, .72);
      }
      if (bonus) {
        const rest = clamp((bonus.until - t) / 7000, 0, 1);
        const cx = bonus.x * cell + cell / 2, cy = bonus.y * cell + cell / 2;
        g.strokeStyle = 'rgba(255,158,192,.8)'; g.lineWidth = 2;
        g.beginPath(); g.arc(cx, cy, cell * .58, -Math.PI / 2, -Math.PI / 2 + rest * Math.PI * 2); g.stroke();
        emoji(BONUS, bonus, .72 + Math.sin(t / 160) * .06);
      }

      // Zug: Positionen zwischen zwei Schritten weich überblenden – auch durch den Tunnel
      const wd = (d, n) => d > 1 ? d - n : d < -1 ? d + n : d;
      const pos = body.map((b, i) => {
        const a = prev[i] || b;
        const x = a.x + wd(b.x - a.x, cols) * k, y = a.y + wd(b.y - a.y, rows) * k;
        return { x: (x + cols) % cols, y: (y + rows) % rows };
      });
      // ein Waggon halb im Tunnel ist an beiden Rändern zu sehen
      const copies = p => {
        const out = [p];
        if (p.x > cols - 1) out.push({ x: p.x - cols, y: p.y });
        if (p.y > rows - 1) out.push({ x: p.x, y: p.y - rows });
        return out;
      };
      const c = p => ({ x: p.x * cell + cell / 2, y: p.y * cell + cell / 2 });
      // Kupplungen
      g.strokeStyle = '#8fa6d8'; g.lineWidth = Math.max(1.5, cell * .08);
      for (let i = 1; i < pos.length; i++) {
        const a = c(pos[i - 1]), b = c(pos[i]);
        if (Math.abs(a.x - b.x) > cell * 1.5 || Math.abs(a.y - b.y) > cell * 1.5) continue;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
      const inset = cell * .1, s = cell - inset * 2, rad = cell * .22;
      for (let i = pos.length - 1; i >= 0; i--) for (const p of copies(pos[i])) {
        const x = p.x * cell + inset, y = p.y * cell + inset;
        if (i === 0) {
          // Lok mit Scheinwerfer in Fahrtrichtung
          const hx = x + s / 2, hy = y + s / 2;
          const grad = g.createLinearGradient(hx, hy, hx + dir.x * cell * 2.2, hy + dir.y * cell * 2.2);
          grad.addColorStop(0, 'rgba(255,243,196,.35)'); grad.addColorStop(1, 'rgba(255,243,196,0)');
          g.fillStyle = grad;
          g.beginPath();
          const fx = hx + dir.x * s / 2, fy = hy + dir.y * s / 2, sp = cell * .7;
          g.moveTo(fx, fy);
          g.lineTo(fx + dir.x * cell * 2.2 - dir.y * sp, fy + dir.y * cell * 2.2 + dir.x * sp);
          g.lineTo(fx + dir.x * cell * 2.2 + dir.y * sp, fy + dir.y * cell * 2.2 - dir.x * sp);
          g.closePath(); g.fill();
          rr(x, y, s, s, rad);
          g.fillStyle = '#3b5aa6'; g.fill();
          g.strokeStyle = '#bfe3ff'; g.lineWidth = 1.2; g.stroke();
          g.fillStyle = '#fff3c4';
          g.beginPath(); g.arc(fx - dir.x * s * .16, fy - dir.y * s * .16, Math.max(1.6, cell * .1), 0, Math.PI * 2); g.fill();
        } else {
          rr(x, y, s, s, rad);
          g.fillStyle = i % 2 ? '#24345f' : '#2b2f63'; g.fill();
          g.strokeStyle = i % 2 ? 'rgba(94,242,192,.7)' : 'rgba(195,139,255,.7)'; g.lineWidth = 1.1; g.stroke();
          g.fillStyle = '#ffd98a';
          const w = s * .22, h = s * .26;
          g.fillRect(x + s * .2, y + s * .37, w, h);
          g.fillRect(x + s * .58, y + s * .37, w, h);
        }
      }
    }

    function frame(t) {
      raf = 0;
      if (!alive || !shown) return;
      if (state === 'playing') {
        if (!last) last = t;
        acc = Math.min(acc + (t - last), 400); last = t;
        while (acc >= interval && state === 'playing') { acc -= interval; step(); }
        if (bonus && performance.now() > bonus.until) bonus = null;
      }
      draw(state === 'playing' ? clamp(acc / interval, 0, 1) : 1);
      raf = requestAnimationFrame(frame);
    }

    /* ---------- Steuerung ---------- */
    const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
    function onKey(e) {
      if (!shown) return;
      const d = DIRS[e.key] || DIRS[e.key && e.key.toLowerCase()];
      if (d && state === 'playing') { e.preventDefault(); turn({ x: d[0], y: d[1] }); }
      else if ((e.key === ' ' || e.key === 'Enter') && state !== 'playing' && !over.hidden) {
        e.preventDefault(); over.querySelector('.zf-obtn')?.click();
      }
    }
    let sw = null;
    board.addEventListener('pointerdown', e => {
      if (state !== 'playing') return;
      sw = { x: e.clientX, y: e.clientY, id: e.pointerId };
      try { board.setPointerCapture(e.pointerId); } catch {}
    });
    board.addEventListener('pointermove', e => {
      if (!sw || e.pointerId !== sw.id) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
      turn(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) });
      sw.x = e.clientX; sw.y = e.clientY;
    });
    const endSwipe = () => { sw = null; };
    board.addEventListener('pointerup', endSwipe);
    board.addEventListener('pointercancel', endSwipe);
    over.addEventListener('click', e => {
      if (!e.target.closest('.zf-obtn')) return;
      if (state === 'paused') resume(); else start();
    });
    document.addEventListener('keydown', onKey);
    const onResize = () => { if (shown && state !== 'playing' && state !== 'paused' && size()) draw(1); };
    window.addEventListener('resize', onResize);

    intro();
    showScore();

    return {
      show() {
        shown = true;
        if (state !== 'playing' && state !== 'paused') size();
        if (!raf) raf = requestAnimationFrame(frame);
      },
      hide() {
        pause();
        shown = false;
        cancelAnimationFrame(raf); raf = 0;
      },
      pause,
      destroy() {
        alive = false; shown = false;
        cancelAnimationFrame(raf);
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
      }
    };
  }

  const CSS = `
  .w-zugfahrt { container: zugfahrt / size; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: clamp(6px, 1.4cqh, 10px); overflow: hidden; }
  .w-zugfahrt > * { width: min(100%, 560px); flex-shrink: 0; }
  .w-zugfahrt [hidden] { display: none !important; }

  .w-zugfahrt .zf-route {
    position: relative; border-radius: 14px; overflow: hidden;
    border: 1px solid var(--line);
    background: linear-gradient(180deg, #070c1f 0%, #101a3a 70%, #18234d 100%);
    box-shadow: 0 10px 30px rgba(0,0,0,.35);
  }
  .w-zugfahrt .zf-route::after {
    content: ''; position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 1.5s;
    background: linear-gradient(180deg, transparent 30%, rgba(196,107,124,.45) 80%, rgba(242,163,122,.6) 100%);
  }
  .w-zugfahrt.dawn .zf-route::after { opacity: 1; }
  .w-zugfahrt .zf-svg { display: block; width: 100%; height: auto; max-height: 24cqh; }
  .w-zugfahrt .zf-star { animation: zf-twinkle 3.4s ease-in-out infinite; }
  .w-zugfahrt.dawn .zf-sky { opacity: .35; }
  .w-zugfahrt.dawn .zf-moon { opacity: .4; }
  .w-zugfahrt .zf-stop text { font: 500 8.5px Inter, system-ui, sans-serif; fill: rgba(238,241,251,.55); transition: opacity .4s; }
  .w-zugfahrt .zf-stop.near text { opacity: 0; }
  .w-zugfahrt .zf-stop.passed circle { fill: #5ef2c0; stroke: #5ef2c0; }
  .w-zugfahrt .zf-stop.passed text { fill: rgba(238,241,251,.8); }
  .w-zugfahrt .zf-name { font: 600 10px Inter, system-ui, sans-serif; fill: #eef1fb; }
  .w-zugfahrt .zf-time { font: 500 8.5px Inter, system-ui, sans-serif; fill: rgba(238,241,251,.6); }
  .w-zugfahrt .zf-heart { font-size: 9px; fill: #ff9ec0; transform-box: fill-box; transform-origin: center; animation: zf-beat 1.4s ease-in-out infinite; }
  .w-zugfahrt .zf-win { filter: drop-shadow(0 0 2px rgba(255,210,120,.9)); }
  .w-zugfahrt .zf-beam { opacity: 0; transition: opacity .6s; }
  .w-zugfahrt.riding .zf-beam { opacity: 1; }
  .w-zugfahrt.riding .zf-bob { animation: zf-bob .5s ease-in-out infinite alternate; }
  .w-zugfahrt .zf-zzz { display: none; font: italic 600 7px Fraunces, serif; fill: #bfe3ff; }
  .w-zugfahrt.sleepy .zf-zzz { display: inline; }
  .w-zugfahrt.sleepy .zf-zzz text { opacity: 0; animation: zf-zzz 3s ease-out infinite; }
  .w-zugfahrt.sleepy .zf-zzz text:nth-child(2) { animation-delay: 1s; }
  .w-zugfahrt.sleepy .zf-zzz text:nth-child(3) { animation-delay: 2s; }
  @keyframes zf-twinkle { 0%, 100% { opacity: .9; } 50% { opacity: .25; } }
  @keyframes zf-bob { to { transform: translateY(-.6px); } }
  @keyframes zf-beat { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.3); } }
  @keyframes zf-zzz { 0% { opacity: 0; transform: translate(0, 2px); } 30% { opacity: .9; } 100% { opacity: 0; transform: translate(3px, -6px); } }

  .w-zugfahrt .zf-status { text-align: center; }
  .w-zugfahrt .zf-count { font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(1.05rem, 5cqmin, 1.45rem); line-height: 1.2; }
  .w-zugfahrt .zf-count b { font-weight: 600; color: var(--aurora1); }
  .w-zugfahrt .zf-sub { font-size: .8rem; color: var(--muted); margin-top: 2px; }

  .w-zugfahrt .zf-tabs { display: flex; gap: 4px; padding: 3px; border-radius: 999px; background: rgba(0,0,0,.25); border: 1px solid var(--line); width: auto; }
  .w-zugfahrt .zf-tab {
    font: 500 .8rem Inter, system-ui, sans-serif; color: var(--muted); white-space: nowrap;
    padding: 6px clamp(9px, 3cqw, 14px); border-radius: 999px; border: 0; background: none; cursor: pointer;
    -webkit-tap-highlight-color: transparent; transition: background .2s, color .2s;
  }
  .w-zugfahrt .zf-tab[aria-selected="true"] { background: rgba(255,255,255,.12); color: var(--text); }
  .w-zugfahrt .zf-pane { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 8px; }

  .w-zugfahrt .zf-grid {
    flex: 1 1 auto; min-height: 0; max-height: 440px;
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr));
    gap: clamp(4px, 1.4cqmin, 8px);
  }
  .w-zugfahrt .zf-cell {
    position: relative; min-width: 0; min-height: 0; overflow: hidden;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
    padding: 4px 3px; border-radius: 10px; cursor: pointer;
    font: 500 clamp(.6rem, 2.9cqmin, .78rem)/1.15 Inter, system-ui, sans-serif; color: var(--text);
    text-align: center; hyphens: auto; -webkit-hyphens: auto;
    background: var(--glass); border: 1px solid var(--line);
    -webkit-tap-highlight-color: transparent;
    transition: background .25s, border-color .25s, box-shadow .25s, transform .12s;
  }
  .w-zugfahrt .zf-cell:active { transform: scale(.96); }
  .w-zugfahrt .zf-cell .zf-emo { font-size: clamp(1rem, 5.4cqmin, 1.5rem); line-height: 1; transition: transform .25s, opacity .25s; }
  .w-zugfahrt .zf-cell .zf-txt { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .w-zugfahrt .zf-cell.on { background: rgba(255,158,192,.16); border-color: rgba(255,158,192,.55); }
  .w-zugfahrt .zf-cell.on .zf-emo { transform: scale(.88); opacity: .75; }
  .w-zugfahrt .zf-cell.on .zf-txt { opacity: .7; }
  .w-zugfahrt .zf-cell.line { border-color: #ffd98a; box-shadow: 0 0 0 1px rgba(255,217,138,.5), 0 0 16px rgba(255,200,110,.3); }
  .w-zugfahrt .zf-stamp {
    position: absolute; right: 3px; top: 3px; width: clamp(16px, 5cqmin, 24px); height: clamp(16px, 5cqmin, 24px);
    border-radius: 50%; border: 1.5px solid #ff7aa8; color: #ff7aa8;
    display: grid; place-items: center; font-size: clamp(.5rem, 2.4cqmin, .72rem);
    opacity: 0; transform: rotate(var(--rot)) scale(1.8); pointer-events: none;
  }
  .w-zugfahrt .zf-cell.on .zf-stamp { opacity: .95; transform: rotate(var(--rot)) scale(1); transition: transform .22s cubic-bezier(.3,1.6,.5,1), opacity .15s; }

  .w-zugfahrt .zf-msg { flex-shrink: 0; display: flex; align-items: baseline; justify-content: center; gap: 10px; text-align: center; font-size: .82rem; color: var(--muted); min-height: 1.3em; }
  .w-zugfahrt .zf-msg b { color: var(--text); font-weight: 600; }
  .w-zugfahrt .zf-msg .zf-note.win { font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(.95rem, 4cqmin, 1.15rem); color: #ffe3b0; text-shadow: 0 0 16px rgba(255,200,110,.4); animation: zf-in .7s ease both; }
  .w-zugfahrt .zf-tally { flex-shrink: 0; font-variant-numeric: tabular-nums; }
  @keyframes zf-in { from { opacity: 0; transform: translateY(6px); } }

  .w-zugfahrt .zf-board {
    position: relative; flex: 1 1 auto; min-height: 0; max-height: 480px;
    display: grid; place-items: center; touch-action: none; user-select: none; -webkit-user-select: none;
    border-radius: 14px; border: 1px solid var(--line); overflow: hidden;
    background: radial-gradient(circle at 50% 40%, rgba(106,168,255,.08), transparent 70%), #0b1228;
  }
  .w-zugfahrt .zf-board canvas { display: block; }
  .w-zugfahrt .zf-over {
    position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
    padding: 16px; text-align: center; background: rgba(7,11,24,.72); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px);
    animation: zf-in .35s ease both;
  }
  .w-zugfahrt .zf-otitle { font-family: 'Fraunces', serif; font-style: italic; font-size: clamp(1.15rem, 5.4cqmin, 1.6rem); }
  .w-zugfahrt .zf-obig { font-family: 'Fraunces', serif; font-size: clamp(1.6rem, 8cqmin, 2.4rem); color: var(--aurora1); line-height: 1.1; }
  .w-zugfahrt .zf-otext { font-size: .84rem; color: var(--muted); max-width: 26em; line-height: 1.45; }
  .w-zugfahrt .zf-orec { color: #ffe3b0; }
  .w-zugfahrt .zf-obtn {
    margin-top: 6px; padding: 10px 22px; border-radius: 999px; border: 0; cursor: pointer;
    font: 600 .9rem Inter, system-ui, sans-serif; color: #071018;
    background: linear-gradient(135deg, var(--aurora1), var(--aurora2));
    box-shadow: 0 6px 20px rgba(94,242,192,.25);
  }
  .w-zugfahrt .zf-tb { position: relative; flex: 1 1 auto; min-height: 0; max-height: 520px; }
  .w-zugfahrt .zf-gscore { flex-shrink: 0; text-align: center; font-size: .82rem; color: var(--muted); font-variant-numeric: tabular-nums; }
  .w-zugfahrt .zf-gscore b { color: var(--text); font-weight: 600; }

  @container zugfahrt (max-height: 470px) { .w-zugfahrt .zf-sub { display: none; } }
  @container zugfahrt (max-height: 440px) {
    .w-zugfahrt .zf-svg { max-height: 19cqh; }
    .w-zugfahrt.gaming .zf-route { display: none; }   /* kleiner Bildschirm: beim Spielen braucht das Spielfeld den Platz */
    .w-zugfahrt .zf-tab { padding: 4px 12px; }
    .w-zugfahrt .zf-cell { gap: 1px; padding: 2px; font-size: .64rem; line-height: 1.08; }
    .w-zugfahrt .zf-cell .zf-emo { font-size: .95rem; }
    .w-zugfahrt .zf-cell .zf-txt { -webkit-line-clamp: 2; }
    .w-zugfahrt .zf-stamp { width: 14px; height: 14px; font-size: .45rem; right: 2px; top: 2px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .w-zugfahrt .zf-star, .w-zugfahrt .zf-heart, .w-zugfahrt.riding .zf-bob, .w-zugfahrt.sleepy .zf-zzz text { animation: none; }
    .w-zugfahrt.sleepy .zf-zzz text { opacity: .7; }
  }
  `;

  registerWidget('zugfahrt', {
    css: CSS,
    icon: '🚆',

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const st = ctx.state;
      const dep = parse(cfg.depart), arr = parse(cfg.arrive);
      const cells = (Array.isArray(cfg.bingo) ? cfg.bingo : []).slice(0, 16);
      while (cells.length < 16) cells.push(['⭐', '…']);
      if (!Array.isArray(st.marked)) st.marked = [];
      if (!Array.isArray(st.lines)) st.lines = [];
      // dritter Reiter: das Taubenspiel (tuerchen/tauben.js), falls geladen und eingestellt
      const tauben = cfg.tauben && typeof WIDGETS !== 'undefined' && WIDGETS.tauben ? WIDGETS.tauben : null;

      el.innerHTML = `
        <div class="zf-route">${routeSVG(cfg)}</div>
        <div class="zf-status"><div class="zf-count"></div><div class="zf-sub"></div></div>
        <div class="zf-tabs" role="tablist">
          <button type="button" class="zf-tab" role="tab" data-tab="bingo">🎯 Bingo</button>
          <button type="button" class="zf-tab" role="tab" data-tab="spiel">🚂 Lokführerin</button>
          ${tauben ? '<button type="button" class="zf-tab" role="tab" data-tab="tauben">🕊️ Tauben</button>' : ''}
        </div>
        <div class="zf-pane" data-pane="bingo">
          <div class="zf-grid" role="group" aria-label="Zug-Bingo">
            ${cells.map(([emo, txt], i) => `
              <button type="button" class="zf-cell" data-i="${i}" aria-pressed="false" style="--rot:${(i * 47) % 50 - 25}deg">
                <span class="zf-emo" aria-hidden="true">${esc(emo)}</span><span class="zf-txt">${esc(txt)}</span>
                <span class="zf-stamp" aria-hidden="true">❤</span>
              </button>`).join('')}
          </div>
          <div class="zf-msg"><span class="zf-note"></span><span class="zf-tally"></span></div>
        </div>
        <div class="zf-pane" data-pane="spiel" hidden>
          <div class="zf-board"><canvas></canvas><div class="zf-over" hidden></div></div>
          <div class="zf-gscore"></div>
        </div>
        ${tauben ? '<div class="zf-pane" data-pane="tauben" hidden><div class="w-tauben zf-tb"></div></div>' : ''}`;

      /* ---------- Strecke & Countdown ---------- */
      const svg = el.querySelector('.zf-svg');
      const track = svg.querySelector('.zf-rail');
      const done = svg.querySelector('.zf-done');
      const train = svg.querySelector('.zf-train');
      const countEl = el.querySelector('.zf-count'), subEl = el.querySelector('.zf-sub');
      const len = track.getTotalLength();
      const at = p => track.getPointAtLength(clamp(p, 0, 1) * len);

      const place = (g, p) => { const q = at(p); g.setAttribute('transform', `translate(${r(q.x)} ${r(q.y)})`); };
      place(svg.querySelector('.zf-from'), 0);
      place(svg.querySelector('.zf-to'), 1);
      svg.querySelector('.zf-from .zf-time').textContent = dep ? hm(dep) : '';
      svg.querySelector('.zf-to .zf-time').textContent = arr ? hm(arr) : '';
      const stopEls = [...svg.querySelectorAll('.zf-stop')];
      stopEls.forEach(g => {
        place(g, +g.dataset.at);
        g.querySelector('text').setAttribute('y', g.dataset.up === '1' ? -7 : 13);
      });
      done.style.strokeDasharray = `${len} ${len}`;

      function update() {
        const now = ctx.now();
        let p = 0, phase = 'before';
        if (dep && arr && arr > dep) {
          p = clamp((now - dep) / (arr - dep), 0, 1);
          phase = now < dep ? 'before' : now >= arr ? 'arrived' : 'ride';
        }
        const h = now.getHours();
        const night = phase === 'ride' && (h >= 22 || h < 6);
        const morning = phase === 'ride' && !night && h < 12;
        const soon = phase === 'ride' && arr - now <= 45 * 60000;

        const q = at(p), q2 = at(Math.min(1, p + .01)), q1 = at(Math.max(0, p - .01));
        const ang = Math.atan2(q2.y - q1.y, q2.x - q1.x) * 180 / Math.PI;
        train.setAttribute('transform', `translate(${r(q.x)} ${r(q.y)}) rotate(${r(ang)})`);
        done.style.strokeDashoffset = r(len * (1 - p));
        stopEls.forEach(g => {
          const a = +g.dataset.at;
          g.classList.toggle('passed', p >= a);
          // Name über dem Gleis ausblenden, solange der Zug davor steht (Zug reicht ca. 37 Einheiten nach hinten, 30 nach vorne)
          g.classList.toggle('near', g.dataset.up === '1' && a > p - 42 / len && a < p + 34 / len);
        });

        el.classList.toggle('riding', phase === 'ride');
        el.classList.toggle('sleepy', night);
        el.classList.toggle('dawn', morning || phase === 'arrived');

        if (phase === 'before') {
          const today = dep && dep.toDateString() === now.toDateString();
          countEl.innerHTML = dep ? `Noch <b>${left(dep - now)}</b> bis zur Abfahrt` : '';
          subEl.textContent = dep ? `${today ? 'Heute' : `Am ${dep.getDate()}.${dep.getMonth() + 1}.`} um ${hm(dep)} geht's los 🚆` : '';
        } else if (phase === 'ride') {
          countEl.innerHTML = `Noch <b>${left(arr - now)}</b>, dann bist du bei mir`;
          subEl.textContent = soon ? (cfg.soon || 'Gleich da! 😘')
            : night ? (cfg.night || 'Schlaf gut 🌙')
            : morning ? (cfg.morning || 'Guten Morgen ☀️')
            : (cfg.ride || 'Gute Fahrt 🚆');
        } else {
          countEl.innerHTML = '<b>Angekommen</b> ❤️';
          subEl.textContent = cfg.arrived || 'Endlich bist du da!';
        }
      }

      /* ---------- Bingo ---------- */
      const btns = [...el.querySelectorAll('.zf-cell')];
      const noteEl = el.querySelector('.zf-note'), tallyEl = el.querySelector('.zf-tally');
      const hint = 'Vier in einer Reihe = Bingo!';

      function paint() {
        const on = new Set(st.marked);
        const full = LINES.filter(l => l.every(i => on.has(i)));
        const inLine = new Set(full.flat());
        btns.forEach((b, i) => {
          b.classList.toggle('on', on.has(i));
          b.classList.toggle('line', inLine.has(i));
          b.setAttribute('aria-pressed', on.has(i) ? 'true' : 'false');
        });
        tallyEl.innerHTML = `<b>${on.size}</b>/16`;
        const msg = st.full ? (cfg.full || 'Volle Karte! 🏆') : st.lines.length ? (cfg.line || 'Bingo! 🎉') : hint;
        if (noteEl.textContent !== msg) {
          noteEl.textContent = msg;
          noteEl.classList.toggle('win', msg !== hint);
        }
        return full;
      }

      el.querySelector('.zf-grid').addEventListener('click', e => {
        const b = e.target.closest('.zf-cell');
        if (!b) return;
        const i = +b.dataset.i;
        const k = st.marked.indexOf(i);
        if (k >= 0) st.marked.splice(k, 1); else st.marked.push(i);
        const full = paint();
        if (k < 0) {
          const fresh = full.map(l => l.join(',')).filter(id => !st.lines.includes(id));
          const wasFirst = !st.lines.length;
          st.lines.push(...fresh);
          if (st.marked.length === 16 && !st.full) {
            st.full = true;
            paint();
            ctx.confetti(el.querySelector('.zf-grid'));
          } else if (fresh.length) {
            paint();
            if (wasFirst) ctx.confetti(b);
            else ctx.toast('Noch eine Reihe! 🎉');
          }
        }
        ctx.save();
      });

      /* ---------- Reiter ---------- */
      const game = makeGame(el.querySelector('[data-pane="spiel"]'), ctx, st, cfg);

      /* Taubenjagd: wird beim Anzeigen frisch gebaut und beim Wegschalten wieder abgebaut.
         Mit tauben.from = 9 gelten Einstellungen und Rekord von Tag 9 → echte Revanche. */
      const tbEl = el.querySelector('.zf-tb');
      let tbStop = null;
      function taubenOn(on) {
        if (!tauben) return;
        if (on && !tbStop) {
          const src = cfg.tauben.from && ctx.widgetOf ? ctx.widgetOf(cfg.tauben.from) : null;
          if (!src && !st.tauben) st.tauben = {};
          const sub = Object.assign({}, ctx, {
            cfg: Object.assign({}, src ? src.cfg : {}, cfg.tauben),
            state: src ? src.state : st.tauben,
            audio: cfg.tauben.sound ? ctx.audio : () => null
          });
          try { const stop = tauben.build(tbEl, sub); tbStop = typeof stop === 'function' ? stop : () => {}; }
          catch (err) { console.error(err); tbStop = () => {}; }
        } else if (!on && tbStop) {
          try { tbStop(); } catch (err) { console.error(err); }
          tbStop = null;
          tbEl.innerHTML = '';
        }
      }

      const tabs = [...el.querySelectorAll('.zf-tab')];
      function showTab(name) {
        if (!tabs.some(t => t.dataset.tab === name)) name = 'bingo';
        tabs.forEach(t => t.setAttribute('aria-selected', t.dataset.tab === name ? 'true' : 'false'));
        el.classList.toggle('gaming', name !== 'bingo');
        el.querySelectorAll('.zf-pane').forEach(p => { p.hidden = p.dataset.pane !== name; });
        if (name === 'spiel') game.show(); else game.hide();
        taubenOn(name === 'tauben');
        if (st.tab !== name) { st.tab = name; ctx.save(); }
      }
      el.querySelector('.zf-tabs').addEventListener('click', e => {
        const t = e.target.closest('.zf-tab');
        if (t) showTab(t.dataset.tab);
      });

      paint();
      update();
      showTab(st.tab || 'bingo');
      const timer = setInterval(update, 15000);
      const onVis = () => { if (document.hidden) game.pause(); else update(); };
      document.addEventListener('visibilitychange', onVis);

      return () => {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', onVis);
        game.destroy();
        taubenOn(false);
      };
    }
  });
})();
