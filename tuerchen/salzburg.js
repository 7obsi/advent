/* =====================================================================
   Türchen-Baustein „salzburg“ – Endlich wieder in Salzburg.
   Abendpanorama im Schnee: Festung, Dom, Christkindlmarkt, Salzach.
   Salzburg schläft noch: Sie tippt die Sternderl an, und ein Ort nach dem
   anderen leuchtet auf. Jeder Ort ist etwas, das wir in den Feiertagen
   gemeinsam machen – abgehakt wird, wenn wir wirklich dort waren.
   Sind alle drei an, geht in der ganzen Stadt das Licht an.
   cfg: {
     places: [{ k: "festung"|"markt"|"salzach", name, say, yay }],  // Texte pro Ort (optional)
     hello, welcome, allDone                                         // eigene Sätze (optional)
   }
   Gespeichert: lit { k: true }, done { k: "2026-12-23" }
   ===================================================================== */
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const f1 = n => (Math.round(n * 10) / 10).toString();

  /* Die drei Orte – Position im Bild (viewBox 400 × 250) */
  const PLACES = [
    { k: 'festung', icon: '🏰', name: 'Festung im Schnee', x: 150, y: 50,
      say: 'Rauf auf die Festung – zu Fuß oder mit der Bahn, ich verrat’s keinem – und dann schau ma gemeinsam über deine Stadt. Hoffentlich mit Schnee ❄️',
      yay: 'Ganz Salzburg zu unseren Füßen – und ich hab trotzdem nur dich ang’schaut 🥹' },
    { k: 'markt', icon: '🎄', name: 'Christkindlmarkt', x: 222, y: 140,
      say: 'Christkindlmarkt am Domplatz: Lichterketten, gebrannte Mandeln und a Punsch zum Händewärmen. Die erste Runde geht auf mich.',
      yay: 'Punsch ✓ Mandeln ✓ kalte Nasen ✓ 🎄' },
    { k: 'salzach', icon: '👫', name: 'Spaziergang an der Salzach', x: 301, y: 196,
      say: 'Am Abend Hand in Hand an der Salzach entlang, über den Steg – und schauen, wie sich die Lichter im Wasser spiegeln.',
      yay: 'Mein liebster Spaziergang – weil du dabei warst ❤️' }
  ];
  const HELLO = 'Pssst … Salzburg schläft noch. Tipp die drei Sternderl an und mach deiner Stadt die Lichter an ✨';
  const HALF = 'Salzburg ist erst halb wach – zünd die restlichen Lichter an ✨';
  const WELCOME = 'Willkommen dahoam, Maus ❤️ Drei Orte, drei Dates – abgehakt wird, wenn wir dort waren.';
  const ALL_DONE = 'Alle drei erledigt! Salzburg, du warst wunderschön – und du sowieso 🥰';
  const UNDONE = 'Doch noch nicht? Na dann – nix wie hin! 😄';

  /* ---------- Bausteine fürs Bild ---------- */
  // Festung Hohensalzburg, stark vereinfacht; c = Farben (dunkel oder angestrahlt)
  function festung(c) {
    let win = '';
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) win += `<rect x="${136 + i * 6}" y="${50 + r * 6}" width="2.2" height="3" fill="${c.win}"/>`;
    for (let i = 0; i < 12; i++) win += `<rect x="${108 + i * 7.6}" y="65.5" width="2" height="2.6" fill="${c.win}"/>`;
    for (let i = 0; i < 9; i++) win += `<rect x="${100 + i * 12.5}" y="75" width="1.4" height="3.4" fill="${c.win}"/>`;
    return `
      <path d="M88 84 L92 72 L212 70 L216 84 Z" fill="${c.shade}"/>
      <path d="M92 72 L212 70" stroke="${c.wall}" stroke-width="1.6"/>
      <rect x="104" y="62" width="96" height="10" fill="${c.wall}"/>
      <rect x="100" y="57" width="14" height="6" fill="${c.wall}"/><path d="M99 57 L102 54 L112 54 L115 57 Z" fill="${c.roof}"/>
      <rect x="186" y="56" width="16" height="7" fill="${c.shade}"/><path d="M185 56 L189 52 L199 52 L203 56 Z" fill="${c.roof}"/>
      <rect x="116" y="50" width="8" height="13" fill="${c.shade}"/><path d="M115 50 L120 41 L125 50 Z" fill="${c.roof}"/>
      <rect x="132" y="46" width="34" height="17" fill="${c.wall}"/><path d="M130 46 L135 40 L163 40 L168 46 Z" fill="${c.roof}"/>
      <rect x="174" y="48" width="9" height="15" fill="${c.wall}"/><path d="M173 48 L178.5 39 L184 48 Z" fill="${c.roof}"/>
      ${win}
      <g fill="none" stroke="${c.snow}" stroke-width="1.1" stroke-linecap="round">
        <path d="M135 40.4 L163 40.4"/><path d="M115.6 49.6 L120 41.6 L124.4 49.6"/><path d="M173.6 47.6 L178.5 39.6 L183.4 47.6"/>
        <path d="M102 54.4 L112 54.4"/><path d="M189 52.4 L199 52.4"/><path d="M104 62.4 L132 62.4 M166 62.4 L174 62.4 M183 62.4 L200 62.4"/>
      </g>`;
  }
  // Dom: zwei Türme, Kuppel, Fassade
  function dom(c) {
    return `
      <rect x="212" y="96" width="20" height="10" fill="${c.shade}"/>
      <path d="M210 97 Q210 80 222 79 Q234 80 234 97 Z" fill="${c.dome}"/>
      <rect x="219.5" y="72" width="5" height="8" fill="${c.shade}"/><path d="M218.5 72 Q222 66 225.5 72 Z" fill="${c.dome}"/>
      <path d="M222 69.5 V62.5 M220.2 64.6 H223.8" stroke="${c.shade}" stroke-width=".9"/>
      <rect x="200" y="90" width="11" height="60" fill="${c.wall}"/><rect x="233" y="90" width="11" height="60" fill="${c.wall}"/>
      <path d="M199 90 Q205.5 76 212 90 Z" fill="${c.dome}"/><path d="M232 90 Q238.5 76 245 90 Z" fill="${c.dome}"/>
      <path d="M205.5 84 V76.5 M238.5 84 V76.5" stroke="${c.dome}" stroke-width="1.1"/><circle cx="205.5" cy="80" r="1.2" fill="${c.dome}"/><circle cx="238.5" cy="80" r="1.2" fill="${c.dome}"/>
      <rect x="211" y="104" width="22" height="46" fill="${c.wall}"/><path d="M209 106 L222 96 L235 106 Z" fill="${c.wall}"/>
      <path d="M209 106 L222 96 L235 106" fill="none" stroke="${c.shade}" stroke-width="1"/>
      <g fill="${c.win}">
        <path d="M203.5 104 v-5 a2 2 0 0 1 4 0 v5 Z"/><path d="M236.5 104 v-5 a2 2 0 0 1 4 0 v5 Z"/>
        <path d="M203.5 122 v-5 a2 2 0 0 1 4 0 v5 Z"/><path d="M236.5 122 v-5 a2 2 0 0 1 4 0 v5 Z"/>
        <circle cx="222" cy="103.5" r="2.4"/>
        <path d="M214 150 v-7 a2.5 2.5 0 0 1 5 0 v7 Z"/><path d="M219.5 150 v-9 a2.5 2.5 0 0 1 5 0 v9 Z"/><path d="M225 150 v-7 a2.5 2.5 0 0 1 5 0 v7 Z"/>
      </g>
      <path d="M211 128 H233" stroke="${c.shade}" stroke-width="1"/>`;
  }
  function kollegien(c) {
    return `
      <path d="M51 104 Q51 94 60 93 Q69 94 69 104 Z" fill="${c.dome}"/>
      <rect x="45" y="104" width="30" height="40" fill="${c.wall}"/>
      <rect x="44" y="96" width="9" height="12" fill="${c.wall}"/><rect x="67" y="96" width="9" height="12" fill="${c.wall}"/>
      <path d="M43.5 96 Q48.5 87 53.5 96 Z M66.5 96 Q71.5 87 76.5 96 Z" fill="${c.dome}"/>
      <rect x="58.4" y="88.5" width="3.2" height="5" fill="${c.wall}"/><path d="M57.8 88.8 Q60 85.6 62.2 88.8 Z" fill="${c.dome}"/>
      <g fill="${c.win}"><path d="M57 120 v-6 a3 3 0 0 1 6 0 v6 Z"/><rect x="47" y="99" width="2" height="3"/><rect x="71" y="99" width="2" height="3"/></g>`;
  }
  function spire(c) {
    return `<path d="M118 142 L118 106 L122 86 L126 106 L126 142 Z" fill="${c.wall}"/>
      <path d="M122 86 L126 106 L126 142 L122 142 Z" fill="${c.shade}"/>
      <rect x="120.6" y="110" width="2.8" height="5" fill="${c.win}"/>`;
  }

  /* Häuserzeile am Kai – mit Lücke für den Domplatz */
  const GAP = [186, 258];
  function houses() {
    const list = [];
    let x = -330, i = 0;
    while (x < 730) {
      let w = 18 + Math.floor(rnd(i * 3 + 1) * 16);
      if (x < GAP[1] && x + w > GAP[0]) {
        if (GAP[0] - x >= 10) w = GAP[0] - x;
        else { x = GAP[1]; continue; }
      }
      const top = 126 + Math.floor(rnd(i * 3 + 2) * 18);
      list.push({ x, w, top, gable: rnd(i * 7 + 5) < .32, col: ['#1f2850', '#242d58', '#1b2347', '#28305c'][i % 4], i });
      x += w; i++;
    }
    return list;
  }
  const HOUSES = houses();

  function sceneSvg() {
    let stars = '';
    for (let i = 0; i < 70; i++) {
      const x = -260 + rnd(i) * 920, y = -260 + rnd(i + 100) * 345;
      if (Math.hypot(x - 345, y - 38) < 22) continue;
      if (y > 40 + (x > 300 ? 30 : 0) && x > -20 && x < 420 && y > 46) continue;   // nicht vor den Bergen
      stars += `<circle${i % 3 ? '' : ` class="sb-tw" style="animation-delay:-${f1(rnd(i + 7) * 3)}s"`} cx="${f1(x)}" cy="${f1(y)}" r="${f1(.4 + rnd(i + 50) * .9)}" fill="#fff"/>`;
    }

    // Häuser: Fassade, Dach mit Schnee, Fenster (dunkel / ein paar schon an / alle an)
    let fronts = '', warm = '', winOff = '', winOn = '', refl = '';
    for (const h of HOUSES) {
      const { x, w, top } = h;
      fronts += `<rect x="${x}" y="${top}" width="${w}" height="${172 - top}" fill="${h.col}"/>`;
      if (h.gable) {
        const peak = top - 6 - rnd(h.i + 9) * 3;
        fronts += `<path d="M${x - .5} ${top} L${x + w / 2} ${f1(peak)} L${x + w + .5} ${top} Z" fill="#171d3d"/>
          <path d="M${x} ${top - .4} L${x + w / 2} ${f1(peak - .4)} L${x + w} ${top - .4}" fill="none" stroke="#cdd8f4" stroke-width="1.3" opacity=".75"/>`;
      } else {
        fronts += `<rect x="${x - .6}" y="${top - 1.6}" width="${w + 1.2}" height="2.2" fill="#cdd8f4" opacity=".7"/>`;
      }
      warm += `<rect x="${x}" y="${top}" width="${w}" height="${172 - top}"/>`;
      if (x < -220 || x > 620) continue;
      const cols = Math.max(1, Math.floor((w - 4) / 6)), x0 = x + (w - (cols * 6 - 3)) / 2;
      let n = 0;
      for (let y = top + 5; y < 163; y += 7) {
        for (let c = 0; c < cols; c++, n++) {
          const wx = f1(x0 + c * 6), seed = h.i * 31 + n;
          const early = rnd(seed) < .1;
          winOff += `<rect x="${wx}" y="${y}" width="3" height="3.8" fill="${early ? '#d9a95a' : '#141a36'}"${early ? ' opacity=".8"' : ''}/>`;
          winOn += `<rect x="${wx}" y="${y}" width="3" height="3.8" style="transition-delay:${Math.round(200 + (x + 220) / 840 * 1700 + rnd(seed + 3) * 500)}ms"/>`;
        }
      }
      if (rnd(h.i + 40) < .8) refl += `<rect x="${f1(x + w * .25)}" y="${f1(181 + rnd(h.i) * 6)}" width="${f1(w * .5)}" height="1.4" rx=".7"/>`;
    }

    // Laternen am Kai
    let lampsOff = '', lampsOn = '', lampRefl = '';
    for (let x = -300; x < 720; x += 38) {
      lampsOff += `<path d="M${x} 171 V161" stroke="#11173a" stroke-width="1.1"/><circle cx="${x}" cy="160" r="1.5" fill="#3a4268"/>`;
      lampsOn += `<circle cx="${x}" cy="160" r="9" fill="url(#sb-glow)"/><circle cx="${x}" cy="160" r="1.6" fill="#fff1c8"/>`;
      for (let k = 0; k < 6; k++) lampRefl += `<rect x="${f1(x - 2 + rnd(x + k) * 2.4 - k * .2)}" y="${f1(181 + k * 4.2 + rnd(x + k + 9) * 1.5)}" width="${f1(3.6 - k * .35)}" height="1.2" rx=".6" opacity="${f1(1 - k * .15)}"/>`;
    }
    // Brücke: Laternen, Bögen, Pfeiler
    let bridgeLamps = '', bridgeOn = '', bridgeRefl = '', arches = '';
    for (let x = -270; x < 720; x += 70) {
      bridgeLamps += `<rect x="${x - .6}" y="196" width="1.2" height="9" fill="#0a1027"/><circle cx="${x}" cy="195" r="1.8" fill="#2c3358"/>`;
      bridgeOn += `<circle cx="${x}" cy="195" r="11" fill="url(#sb-glow)"/><circle cx="${x}" cy="195" r="1.9" fill="#fff1c8"/>`;
      for (let k = 0; k < 4; k++) bridgeRefl += `<rect x="${f1(x - 2.2 + rnd(x + k * 3) * 2.6)}" y="${f1(224 + k * 5 + rnd(x + k + 5) * 1.6)}" width="${f1(3.8 - k * .5)}" height="1.2" rx=".6" opacity="${f1(.9 - k * .2)}"/>`;
    }
    for (let x = -320; x < 720; x += 160) {
      arches += `<path d="M${x} 217 Q${x + 80} 232 ${x + 160} 217" fill="none" stroke="#0a1027" stroke-width="2.4"/><rect x="${x - 3}" y="216" width="6" height="70" fill="#0a1027"/>`;
    }
    // Liebesschlösser am Geländer
    let locks = '';
    const LOCKC = ['#ff5a7a', '#ffd27a', '#c9d2e3', '#ff9ec0', '#7fd1ff'];
    for (let i = 0; i < 18; i++) {
      locks += `<circle class="sb-tw" style="animation-delay:-${f1(rnd(i + 300) * 3)}s" cx="${f1(274 + rnd(i + 200) * 54)}" cy="${f1(207 + rnd(i + 250) * 4)}" r=".9" fill="${LOCKC[i % 5]}"/>`;
    }
    // Spiegelung der Festung und des Marktes
    let festRefl = '', marktRefl = '';
    for (let y = 182, k = 0; y < 250; y += 3.4, k++) {
      const hw = 56 * (1 - (y - 180) / 100);
      if (hw < 4) break;
      const a = 150 - hw + rnd(k + 500) * hw * .6, b = 150 + hw - rnd(k + 520) * hw * .6;
      festRefl += `<rect x="${f1(a)}" y="${f1(y)}" width="${f1(Math.max(2, b - a))}" height="1.5" rx=".7" opacity="${f1(.42 - k * .018)}"/>`;
    }
    const MC = ['#ff6b6b', '#ffd27a', '#7ee0a1', '#ffd27a'];
    for (let k = 0; k < 14; k++) {
      marktRefl += `<rect x="${f1(206 + rnd(k + 600) * 30)}" y="${f1(182 + k * 3.6)}" width="${f1(2 + rnd(k + 640) * 5)}" height="1.3" rx=".6" fill="${MC[k % 4]}" opacity="${f1(.6 - k * .035)}"/>`;
    }
    // Lichterketten und Christbaum am Domplatz
    let garland = '', treeLights = '';
    const GC = ['#ff5a5a', '#ffd27a', '#7ee0a1', '#8fc4ff'];
    const curve = (x0, x1, y0, sag, n, off) => {
      let s = '';
      for (let j = 0; j <= n; j++) {
        const t = j / n, x = x0 + (x1 - x0) * t, y = y0 + sag * 4 * t * (1 - t);
        s += `<circle class="sb-tw" style="animation-delay:-${f1(rnd(off + j) * 3)}s" cx="${f1(x)}" cy="${f1(y)}" r="1" fill="${GC[(off + j) % 4]}"/>`;
      }
      return s;
    };
    garland += curve(187, 212, 151, 6, 7, 10) + curve(232, 257, 151, 6, 7, 30) + curve(187, 257, 146, 4, 16, 50);
    for (let j = 0; j < 16; j++) {
      const t = rnd(j + 700), side = rnd(j + 720) * 2 - 1, y = 126 + t * 34;
      treeLights += `<circle class="sb-tw" style="animation-delay:-${f1(rnd(j + 740) * 3)}s" cx="${f1(222 + side * (3 + t * 14))}" cy="${f1(y)}" r="1.1" fill="${GC[j % 4]}"/>`;
    }
    const stall = (x, c) => `<rect x="${x}" y="162" width="14" height="9" fill="${c.body}"/><rect x="${x + 2}" y="164" width="10" height="3" fill="${c.counter}"/>
      <path d="M${x - 1.5} 162.4 L${x + 7} 156 L${x + 15.5} 162.4 Z" fill="${c.roof}"/><path d="M${x - 1} 162 L${x + 7} 156.2 L${x + 15} 162" fill="none" stroke="#dfe7fb" stroke-width="1" opacity=".8"/>`;
    const tree = c => `<rect x="220.5" y="160" width="3" height="10" fill="#2a1a12"/>
      <path d="M222 122 L234 142 L229 142 L239 160 L205 160 L215 142 L210 142 Z" fill="${c}"/>
      <path d="M216 141 L229 141 M211 159 L234 159" stroke="#dfe7fb" stroke-width=".9" opacity=".55"/>`;

    // Schnee
    let flakes = '';
    for (let i = 0; i < 46; i++) {
      const big = i % 5 === 0;
      flakes += `<circle class="sb-flake" style="animation-duration:${f1(big ? 6 + rnd(i) * 2 : 8 + rnd(i) * 5)}s;animation-delay:-${f1(rnd(i + 900) * 12)}s" cx="${f1(-120 + rnd(i + 800) * 640)}" cy="-180" r="${f1(big ? 1.5 + rnd(i + 3) * .6 : .6 + rnd(i + 3) * .7)}" fill="#fff" opacity="${big ? .9 : .7}"/>`;
    }

    const DARK = { wall: '#38436f', shade: '#2b355f', roof: '#232a4c', snow: '#b9c6ea', win: '#1a2140', dome: '#223f4c' };
    const LIT = { wall: '#f6e6bd', shade: '#dcc38e', roof: '#8c5f4a', snow: '#ffffff', win: '#9c7448', dome: '#62a594' };
    const CDARK = { wall: '#252e57', shade: '#1e264b', win: '#151b38', dome: '#1f3946' };
    const CLIT = { wall: '#ecdcbc', shade: '#d4bf95', win: '#a37a4c', dome: '#5c9c8c' };

    const marks = PLACES.map(p => `
      <g class="sb-mark sb-m-${p.k}" transform="translate(${p.x} ${p.y})">
        <circle class="sb-halo" r="13" fill="url(#sb-spark)"/>
        <path class="sb-star" d="M0 -8.5 L1.9 -1.9 L8.5 0 L1.9 1.9 L0 8.5 L-1.9 1.9 L-8.5 0 L-1.9 -1.9 Z" fill="#fff6d8"/>
      </g>
      <g transform="translate(${p.x + 15} ${p.y - 13})"><g class="sb-badge sb-b-${p.k}">
        <circle r="6.5" fill="#ff5a7a" stroke="#fff" stroke-width="1.3"/>
        <path d="M-2.8 .2 L-.8 2.2 L3 -2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      </g></g>
      <circle class="sb-hit" data-k="${p.k}" cx="${p.x}" cy="${p.y}" r="${p.k === 'festung' ? 36 : 28}" fill="transparent"/>`).join('');

    return `
      <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
        <defs>
          <linearGradient id="sb-sky" gradientUnits="userSpaceOnUse" x1="0" y1="-120" x2="0" y2="175">
            <stop offset="0" stop-color="#050a1c"/><stop offset=".62" stop-color="#121c44"/><stop offset="1" stop-color="#2d3c74"/>
          </linearGradient>
          <linearGradient id="sb-water" gradientUnits="userSpaceOnUse" x1="0" y1="176" x2="0" y2="330">
            <stop offset="0" stop-color="#14244c"/><stop offset="1" stop-color="#050b1e"/>
          </linearGradient>
          <radialGradient id="sb-glow"><stop offset="0" stop-color="rgba(255,214,140,.6)"/><stop offset="1" stop-color="rgba(255,214,140,0)"/></radialGradient>
          <radialGradient id="sb-spark"><stop offset="0" stop-color="rgba(255,246,216,.9)"/><stop offset=".35" stop-color="rgba(255,226,150,.45)"/><stop offset="1" stop-color="rgba(255,226,150,0)"/></radialGradient>
          <linearGradient id="sb-tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgba(255,255,255,0)"/><stop offset="1" stop-color="#fff"/></linearGradient>
          <radialGradient id="sb-moonglow"><stop offset="0" stop-color="rgba(255,244,207,.16)"/><stop offset="1" stop-color="rgba(255,244,207,0)"/></radialGradient>
          <mask id="sb-moonmask"><circle cx="345" cy="38" r="13" fill="#fff"/><circle cx="351" cy="33.5" r="11.6" fill="#000"/></mask>
          <pattern id="sb-rail" width="5" height="8" patternUnits="userSpaceOnUse"><rect width="1" height="8" fill="#0a1027"/></pattern>
        </defs>

        <rect x="-500" y="-500" width="1400" height="690" fill="url(#sb-sky)"/>
        ${stars}
        <circle cx="345" cy="38" r="34" fill="url(#sb-moonglow)"/>
        <circle cx="345" cy="38" r="13" fill="#fff4cf" mask="url(#sb-moonmask)"/>
        <g class="sb-shoot"><path d="M-36 -7 L0 0" stroke="url(#sb-tail)" stroke-width="1.4" stroke-linecap="round"/><circle r="1.3" fill="#fff"/></g>

        <!-- Berge hinten: Untersberg links, Gaisberg rechts -->
        <path d="M-500 140 L-500 104 L-380 98 L-280 90 L-200 96 L-130 74 L-80 58 L-40 50 L10 47 L50 52 L80 64 L110 80 L150 92 L210 96 L260 92 L300 84 L340 74 L372 72 L400 78 L440 86 L520 82 L620 94 L900 100 L900 140 Z" fill="#1c274f"/>
        <g fill="none" stroke="#b9c6ea" stroke-linecap="round" opacity=".42">
          <path d="M-130 74 L-80 58 L-40 50 L10 47 L50 52 L80 64" stroke-width="1.6"/>
          <path d="M300 84 L340 74 L372 72 L400 78 L440 86" stroke-width="1.4"/>
        </g>

        <!-- Festungsberg -->
        <path d="M-500 165 L-500 132 L-300 128 L-160 122 L-80 114 L-20 104 L30 96 L62 90 L84 84 L96 80 L210 79 L224 84 L240 96 L258 112 L276 124 L300 132 L360 138 L460 140 L900 142 L900 165 Z" fill="#10172f"/>
        <g fill="none" stroke="#c8d6f5" stroke-linecap="round" opacity=".14" stroke-width="2">
          <path d="M-70 114 q22 -8 46 -12"/><path d="M8 100 q18 -4 34 -8"/><path d="M228 90 q10 8 18 18"/><path d="M262 116 q14 6 30 10"/>
        </g>
        <g class="sb-lit sb-l-festung"><ellipse cx="152" cy="62" rx="98" ry="48" fill="url(#sb-glow)"/></g>
        <g>${festung(DARK)}</g>
        <g class="sb-lit sb-l-festung">${festung(LIT)}</g>

        <!-- Kirchen hinter den Häusern -->
        <g>${kollegien(CDARK)}${spire(CDARK)}</g>
        <g class="sb-lit sb-l-all">${kollegien(CLIT)}${spire(CLIT)}</g>
        <g class="sb-lit sb-l-markt"><ellipse cx="222" cy="120" rx="54" ry="46" fill="url(#sb-glow)"/></g>
        <g>${dom(Object.assign({}, CDARK, { wall: '#2b3560' }))}</g>
        <g class="sb-lit sb-l-markt">${dom(Object.assign({}, LIT, { win: '#b08350' }))}</g>

        <!-- Häuserzeile -->
        <g>${fronts}</g>
        <g class="sb-lit sb-l-all" fill="rgba(255,176,104,.13)">${warm}</g>
        <g>${winOff}</g>
        <g class="sb-win-on" fill="#ffd27e">${winOn}</g>

        <!-- Domplatz mit Christkindlmarkt -->
        <rect x="186" y="150" width="72" height="21" fill="#2a3462"/>
        <path d="M186 150.6 H258" stroke="#cdd8f4" stroke-width="1" opacity=".5"/>
        ${tree('#0f2a22')}
        ${stall(189, { body: '#262c48', counter: '#1b2038', roof: '#3a2a35' })}${stall(241, { body: '#262c48', counter: '#1b2038', roof: '#3a2a35' })}
        <g class="sb-lit sb-l-markt">
          <ellipse cx="222" cy="160" rx="46" ry="16" fill="url(#sb-glow)"/>
          ${tree('#1d5a3c')}
          ${stall(189, { body: '#5b3a2a', counter: '#ffcf7a', roof: '#9a3a2c' })}${stall(241, { body: '#5b3a2a', counter: '#ffcf7a', roof: '#9a3a2c' })}
          <path d="M187 151 Q199.5 157 212 151 M232 151 Q244.5 157 257 151 M187 146 Q222 154 257 146" fill="none" stroke="rgba(30,30,40,.5)" stroke-width=".5"/>
          ${garland}${treeLights}
          <path class="sb-tw" d="M222 117.2 L223.2 120.4 L226.6 120.6 L223.9 122.6 L224.9 126 L222 124 L219.1 126 L220.1 122.6 L217.4 120.6 L220.8 120.4 Z" fill="#ffe27a"/>
        </g>

        <!-- Kai mit Laternen -->
        <rect x="-500" y="170" width="1400" height="9" fill="#1a2247"/>
        <rect x="-500" y="169" width="1400" height="2" fill="#cdd8f4" opacity=".65"/>
        ${lampsOff}
        <g class="sb-lit sb-l-salzach">${lampsOn}</g>

        <!-- Salzach -->
        <rect x="-500" y="179" width="1400" height="500" fill="url(#sb-water)"/>
        <g stroke="rgba(170,192,240,.16)" stroke-width="1" stroke-linecap="round" class="sb-wob">
          ${Array.from({ length: 34 }, (_, i) => { const x = -150 + rnd(i + 1000) * 700, y = 186 + rnd(i + 1100) * 60; return `<path d="M${f1(x)} ${f1(y)} h${f1(4 + rnd(i + 1200) * 10)}"/>`; }).join('')}
        </g>
        <g class="sb-lit sb-l-festung sb-wob" fill="#ffd9a0">${festRefl}</g>
        <g class="sb-lit sb-l-markt sb-wob2">${marktRefl}</g>
        <g class="sb-lit sb-l-all sb-wob2" fill="#ffd27e" opacity=".4">${refl}</g>
        <g class="sb-lit sb-l-salzach sb-wob" fill="#ffe2a0" opacity=".55">${lampRefl}${bridgeRefl}</g>

        <!-- Steg -->
        ${arches}
        <rect x="-500" y="213" width="1400" height="4" fill="#0a1027"/>
        <rect x="-500" y="205" width="1400" height="8" fill="url(#sb-rail)"/>
        <rect x="-500" y="204.4" width="1400" height="1.3" fill="#0a1027"/>
        ${bridgeLamps}
        <g class="sb-lit sb-l-salzach">
          ${bridgeOn}
          <rect x="-500" y="204.2" width="1400" height=".7" fill="rgba(255,220,150,.35)"/>
          ${locks}
          <g transform="translate(301 213) scale(1.5)"><g class="sb-pair">
            <path d="M-5 0 L-4.6 -6 M-2.6 0 L-3 -6" stroke="#141b34" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M3 0 L3.4 -6 M5.4 0 L5 -6" stroke="#141b34" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M-7 -6 L-6 -14 Q-4 -15.6 -2 -14 L-1 -6 Z" fill="#9b2c3c"/>
            <path d="M1 -6 L2 -14.4 Q4.2 -16 6.4 -14.4 L7.4 -6 Z" fill="#8b6b3e"/>
            <rect x="2.5" y="-14" width="3.8" height="5.8" rx="1" fill="#3f5640"/>
            <path d="M-2.2 -13 L0 -9.2 L1.9 -13" fill="none" stroke="#7a2a36" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M-6.6 -17.4 Q-6.6 -20.8 -4 -20.8 Q-1.4 -20.8 -1.4 -17.4 L-1.2 -12.6 Q-4 -11.4 -6.8 -12.6 Z" fill="#5a3420"/>
            <circle cx="4.2" cy="-17.6" r="2.3" fill="#4b3324"/>
            <path d="M1.8 -17.4 Q4.2 -22.8 6.6 -17.4 Z" fill="#e8742c"/>
            <rect x="1.8" y="-18.4" width="4.8" height="1.3" rx=".5" fill="#c95f1f"/>
            <path class="sb-heart" d="M0 -24 C-1.2 -25.6 -3.6 -25 -3.2 -23 C-2.9 -21.6 -1 -20.6 0 -19.6 C1 -20.6 2.9 -21.6 3.2 -23 C3.6 -25 1.2 -25.6 0 -24 Z" fill="#ff5a7a"/>
          </g></g>
        </g>

        ${flakes}
        ${marks}
      </svg>`;
  }

  /* Kleines Bild für die Rückseite des Türchens */
  function miniSvg(on) {
    const wall = on ? '#f6e6bd' : '#3b4673', roof = on ? '#8c5f4a' : '#262f52';
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="100" height="100" fill="#0e1738"/>
      <circle cx="80" cy="20" r="6" fill="#fff4cf"/><circle cx="83" cy="17.6" r="5.2" fill="#0e1738"/>
      <circle cx="18" cy="16" r=".9" fill="#fff"/><circle cx="40" cy="10" r=".7" fill="#fff"/><circle cx="62" cy="24" r=".8" fill="#fff"/>
      <defs><radialGradient id="sbm-glow"><stop offset="0" stop-color="rgba(255,214,140,.55)"/><stop offset="1" stop-color="rgba(255,214,140,0)"/></radialGradient></defs>
      ${on ? '<ellipse cx="51" cy="50" rx="40" ry="24" fill="url(#sbm-glow)"/>' : ''}
      <path d="M0 100 L0 72 L18 64 L30 58 L70 57 L84 66 L100 74 L100 100 Z" fill="#141c3a"/>
      <path d="M24 60 L27 52 L76 51 L79 60 Z" fill="${wall}"/>
      <rect x="40" y="40" width="18" height="12" fill="${wall}"/><path d="M39 40 L42 35 L56 35 L59 40 Z" fill="${roof}"/>
      <rect x="31" y="44" width="5" height="9" fill="${wall}"/><path d="M30.5 44 L33.5 38 L36.5 44 Z" fill="${roof}"/>
      <rect x="62" y="42" width="5" height="10" fill="${wall}"/><path d="M61.5 42 L64.5 36 L67.5 42 Z" fill="${roof}"/>
      <path d="M0 100 L0 86 H100 V100 Z" fill="#0a1230"/>
      ${on ? '<g fill="#ffd27e"><rect x="8" y="90" width="2" height="2"/><rect x="22" y="92" width="2" height="2"/><rect x="47" y="90" width="2" height="2"/><rect x="70" y="91" width="2" height="2"/><rect x="88" y="90" width="2" height="2"/></g>' : ''}
    </svg>`;
  }

  const CSS = `
  .w-salzburg { container: sb / size; user-select: none; -webkit-user-select: none; }
  .w-salzburg .sb-wrap { position: relative; height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 8px; }

  .w-salzburg .sb-talk { display: flex; align-items: center; gap: 10px; }
  .w-salzburg .sb-face {
    flex: none; width: 46px; height: 46px; display: grid; place-items: center; border-radius: 50%;
    font-size: 1.7rem; background: #f1e4c8; box-shadow: 0 4px 12px rgba(0,0,0,.3);
  }
  .w-salzburg .sb-say {
    position: relative; flex: 1; margin: 0; padding: 8px 12px; min-height: 3.1em; border-radius: 14px;
    background: #fbf6ea; color: #2a2f45; box-shadow: 0 4px 14px rgba(0,0,0,.3);
    font-family: 'Fraunces', serif; font-style: italic; font-size: .95rem; line-height: 1.3;
  }
  .w-salzburg .sb-say::before {
    content: ''; position: absolute; left: -6px; top: 50%; width: 12px; height: 12px; margin-top: -6px;
    background: #fbf6ea; transform: rotate(45deg);
  }

  .w-salzburg .sb-scene { position: relative; min-height: 0; overflow: hidden; border-radius: 18px; border: 1px solid var(--line); background: #0b1430; }
  .w-salzburg .sb-scene svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .w-salzburg .sb-hit { cursor: pointer; -webkit-tap-highlight-color: transparent; }

  .w-salzburg .sb-lit { opacity: 0; transition: opacity 1.8s ease; }
  .w-salzburg .sb-on-festung .sb-l-festung, .w-salzburg .sb-on-markt .sb-l-markt,
  .w-salzburg .sb-on-salzach .sb-l-salzach, .w-salzburg .sb-all .sb-l-all { opacity: 1; }
  .w-salzburg .sb-win-on rect { opacity: 0; transition: opacity 1s ease; }
  .w-salzburg .sb-all .sb-win-on rect { opacity: 1; }
  .w-salzburg .sb-instant, .w-salzburg .sb-instant * { transition: none !important; }

  .w-salzburg .sb-mark { transition: opacity .6s; pointer-events: none; }
  .w-salzburg .sb-on-festung .sb-m-festung, .w-salzburg .sb-on-markt .sb-m-markt, .w-salzburg .sb-on-salzach .sb-m-salzach { opacity: 0; }
  .w-salzburg .sb-star, .w-salzburg .sb-halo { transform-box: fill-box; transform-origin: center; animation: sb-pulse 1.6s ease-in-out infinite; }
  .w-salzburg .sb-halo { animation-name: sb-halo; }
  @keyframes sb-pulse { 0%, 100% { transform: scale(.8) rotate(0deg); opacity: .8; } 50% { transform: scale(1.15) rotate(25deg); opacity: 1; } }
  @keyframes sb-halo { 0%, 100% { transform: scale(.75); opacity: .55; } 50% { transform: scale(1.15); opacity: 1; } }

  .w-salzburg .sb-badge { pointer-events: none; opacity: 0; transform-box: fill-box; transform-origin: center; transform: scale(.3); transition: opacity .4s, transform .5s cubic-bezier(.2,1.5,.4,1); }
  .w-salzburg .sb-d-festung .sb-b-festung, .w-salzburg .sb-d-markt .sb-b-markt, .w-salzburg .sb-d-salzach .sb-b-salzach { opacity: 1; transform: none; }

  .w-salzburg .sb-flake { pointer-events: none; animation: sb-fall 10s linear infinite; }
  @keyframes sb-fall { from { transform: translate(0, 0); } to { transform: translate(16px, 470px); } }
  .w-salzburg .sb-tw { animation: sb-tw 3s ease-in-out infinite; }
  @keyframes sb-tw { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }
  .w-salzburg .sb-wob { animation: sb-wob 3.4s ease-in-out infinite; }
  .w-salzburg .sb-wob2 { animation: sb-wob 2.6s ease-in-out infinite reverse; }
  @keyframes sb-wob { 0%, 100% { transform: translateX(-1.6px); } 50% { transform: translateX(1.6px); } }
  .w-salzburg .sb-pair { transform: translateY(2px); transition: transform 2.2s ease; }
  .w-salzburg .sb-on-salzach .sb-pair { transform: none; }
  .w-salzburg .sb-heart { animation: sb-float 3.2s ease-in-out infinite; }
  @keyframes sb-float { 0% { transform: translateY(2px); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(-6px); opacity: 0; } }
  .w-salzburg .sb-shoot { opacity: 0; pointer-events: none; }
  .w-salzburg .sb-wow .sb-shoot { animation: sb-shoot 1.3s ease-out .5s both; }
  @keyframes sb-shoot { 0% { transform: translate(24px, 4px); opacity: 0; } 15% { opacity: 1; } 100% { transform: translate(180px, 36px); opacity: 0; } }

  /* Plan-Karte */
  .w-salzburg .sb-card { padding: 8px 10px; border-radius: 16px; background: var(--glass); border: 1px solid var(--line); color: var(--text); }
  .w-salzburg .sb-head { display: flex; justify-content: space-between; align-items: baseline; margin: 0 4px 4px; font-size: .72rem; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .w-salzburg .sb-head b { font-weight: 600; }
  .w-salzburg .sb-rows { display: grid; gap: 2px; }
  .w-salzburg .sb-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 6px; }
  .w-salzburg .sb-go {
    display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 3px 6px; border: 0; border-radius: 12px;
    background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: background .15s;
  }
  @media (hover: hover) { .w-salzburg .sb-go:hover { background: var(--glass-strong); } }
  .w-salzburg .sb-ic { flex: none; font-size: 1.35rem; filter: grayscale(1) brightness(.55); transition: filter .8s; }
  .w-salzburg .sb-row.lit .sb-ic { filter: none; }
  .w-salzburg .sb-go b { display: block; font-family: 'Fraunces', serif; font-weight: 500; font-size: .98rem; line-height: 1.2; }
  .w-salzburg .sb-go small { display: block; font-size: .74rem; color: var(--muted); }
  .w-salzburg .sb-row.done small { color: #ffb3c4; }
  .w-salzburg .sb-check {
    width: 40px; height: 40px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,.35); background: transparent;
    color: transparent; font: 700 1.05rem 'Inter', system-ui, sans-serif; cursor: pointer; transition: background .25s, border-color .25s, color .25s, opacity .4s, transform .1s;
  }
  .w-salzburg .sb-check:active { transform: scale(.92); }
  .w-salzburg .sb-check:disabled { opacity: .2; cursor: default; }
  .w-salzburg .sb-check[aria-pressed="true"] { background: #ff5a7a; border-color: #ff5a7a; color: #fff; }
  .w-salzburg .sb-foot { margin: 4px 4px 0; font-size: .74rem; color: var(--muted); text-align: center; }
  @container sb (max-height: 560px) {
    .w-salzburg .sb-go small, .w-salzburg .sb-foot { display: none; }
    .w-salzburg .sb-go { min-height: 40px; }
    .w-salzburg .sb-check { width: 36px; height: 36px; }
    .w-salzburg .sb-say { font-size: .85rem; }
  }
  /* ganz wenig Platz (kleines iPhone): die drei Orte nebeneinander, damit das Bild größer bleibt */
  @container sb (max-height: 440px) {
    .w-salzburg .sb-rows { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
    .w-salzburg .sb-row { position: relative; display: block; }
    .w-salzburg .sb-go { width: 100%; min-height: 58px; flex-direction: column; justify-content: center; gap: 2px; padding: 4px 2px; text-align: center; }
    .w-salzburg .sb-go b { font-size: .74rem; line-height: 1.15; -webkit-hyphens: auto; hyphens: auto; overflow-wrap: anywhere; }
    .w-salzburg .sb-ic { font-size: 1.2rem; }
    .w-salzburg .sb-check { position: absolute; top: 0; right: 0; width: 28px; height: 28px; font-size: .8rem; }
    .w-salzburg .sb-head { margin-bottom: 2px; }
    .w-salzburg .sb-say { min-height: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .w-salzburg .sb-flake, .w-salzburg .sb-tw, .w-salzburg .sb-star, .w-salzburg .sb-halo,
    .w-salzburg .sb-wob, .w-salzburg .sb-wob2, .w-salzburg .sb-heart, .w-salzburg .sb-wow .sb-shoot { animation: none; }
    .w-salzburg .sb-flake { transform: translateY(240px); }
  }

  .door-back.sb-back { padding: 0; background: #0e1738; }
  .door-back.sb-back svg { width: 100%; height: 100%; display: block; }
  `;

  const allOf = (obj, list) => list.every(p => obj && obj[p.k]);

  registerWidget('salzburg', {
    css: CSS,
    icon: '🏰',

    doorBack(back, info) {
      back.classList.add('w-icon', 'sb-back');
      back.innerHTML = miniSvg(allOf(info.state && info.state.lit, PLACES));
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const places = PLACES.map(p => Object.assign({}, p, (Array.isArray(cfg.places) && cfg.places.find(x => x && x.k === p.k)) || {}));
      const byK = k => places.find(p => p.k === k);
      const st = ctx.state;
      if (!st.lit || typeof st.lit !== 'object') st.lit = {};
      if (!st.done || typeof st.done !== 'object') st.done = {};
      const reduced = !!ctx.reduced;
      const audio = () => { try { return ctx.audio && ctx.audio(); } catch { return null; } };
      const nowDate = () => { try { return typeof ctx.now === 'function' ? ctx.now() : new Date(); } catch { return new Date(); } };

      el.innerHTML = `
        <div class="sb-wrap" lang="de">
          <div class="sb-talk"><span class="sb-face" aria-hidden="true">🐭</span><p class="sb-say" aria-live="polite"></p></div>
          <div class="sb-scene">${sceneSvg()}</div>
          <div class="sb-card">
            <div class="sb-head"><b>Unser Salzburg-Plan</b><span class="sb-count"></span></div>
            <div class="sb-rows">${places.map(p => `
              <div class="sb-row" data-k="${p.k}">
                <button class="sb-go" type="button" data-k="${p.k}"><span class="sb-ic" aria-hidden="true">${p.icon}</span><span><b>${esc(p.name)}</b><small></small></span></button>
                <button class="sb-check" type="button" data-k="${p.k}" aria-pressed="false" aria-label="${esc(p.name)} abhaken">✓</button>
              </div>`).join('')}
            </div>
            <p class="sb-foot"></p>
          </div>
        </div>`;
      const $ = s => el.querySelector(s);
      const sayEl = $('.sb-say'), scene = $('.sb-scene'), countEl = $('.sb-count'), footEl = $('.sb-foot');

      let alive = true, typing = 0;
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); };

      /* ---- Töne: Glockenspiel beim Anzünden, Domglocken, Pling beim Abhaken ---- */
      function tone(a, f, dur, vol, at = 0, type = 'sine') {
        if (!a) return;
        const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        o.connect(g).connect(a.destination);
        o.start(t); o.stop(t + dur + .05);
      }
      const chime = () => { const a = audio(); [1047, 1319, 1568, 2093].forEach((f, i) => tone(a, f, 1.3, .035, i * .09, 'triangle')); };
      const bells = () => {
        const a = audio();
        [[392, 0], [330, .95], [392, 1.9], [262, 2.85]].forEach(([f, t]) => {
          tone(a, f, 2.8, .06, t); tone(a, f * 2.01, 1.8, .025, t); tone(a, f * 2.76, 1.1, .018, t); tone(a, f / 2, 3, .03, t);
        });
      };
      const pling = () => { const a = audio(); tone(a, 1568, .45, .05); tone(a, 2093, .6, .04, .08); };

      /* ---- Tobsimaus spricht ---- */
      function say(text) {
        clearInterval(typing);
        if (reduced) { sayEl.textContent = text; return; }
        let i = 0;
        sayEl.textContent = '';
        typing = setInterval(() => {
          if (!alive) { clearInterval(typing); return; }
          i += 2;
          sayEl.textContent = text.slice(0, i);
          if (i >= text.length) clearInterval(typing);
        }, 28);
      }

      /* ---- Zustand → Bild und Liste ---- */
      const dateLabel = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${+m[3]}.${+m[2]}.` : ''; };
      const isoToday = () => { const d = nowDate(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
      const doneCount = () => places.filter(p => st.done[p.k]).length;

      function paint() {
        for (const p of places) {
          scene.classList.toggle('sb-on-' + p.k, !!st.lit[p.k]);
          scene.classList.toggle('sb-d-' + p.k, !!(st.lit[p.k] && st.done[p.k]));
          const row = el.querySelector(`.sb-row[data-k="${p.k}"]`);
          const lit = !!st.lit[p.k], done = !!(lit && st.done[p.k]);
          row.classList.toggle('lit', lit);
          row.classList.toggle('done', done);
          row.querySelector('small').textContent = !lit ? '✨ noch dunkel' : done ? `✓ gemacht${dateLabel(st.done[p.k]) ? ' am ' + dateLabel(st.done[p.k]) : ''}` : 'steht am Plan';
          const chk = row.querySelector('.sb-check');
          chk.disabled = !lit;
          chk.setAttribute('aria-pressed', done ? 'true' : 'false');
        }
        const all = allOf(st.lit, places);
        scene.classList.toggle('sb-all', all);
        countEl.textContent = all ? `${doneCount()}/${places.length} gemacht` : `${places.filter(p => st.lit[p.k]).length}/${places.length} leuchten`;
        footEl.textContent = all ? 'Abhaken, wenn wir’s wirklich gemacht haben 😉' : 'Tipp die Sternderl im Bild an ✨';
      }

      function light(k) {
        const p = byK(k);
        if (!p) return;
        audio();
        if (st.lit[k]) { say(st.done[k] ? p.yay : p.say); return; }
        st.lit[k] = true; ctx.save();
        chime();
        say(p.say);
        paint();
        if (allOf(st.lit, places)) {
          ctx.repaintDoor && ctx.repaintDoor();
          // die ganze Stadt geht erst nach dem dritten Satz an
          scene.classList.remove('sb-all');
          later(() => scene.classList.add('sb-all'), reduced ? 1000 : 3000);
          later(() => {
            scene.classList.add('sb-wow');
            bells();
            say(cfg.welcome || WELCOME);
            ctx.confetti && ctx.confetti(scene);
          }, reduced ? 1200 : 3400);
        }
      }

      function toggleDone(k) {
        const p = byK(k);
        if (!p || !st.lit[k]) return;
        audio();
        if (st.done[k]) {
          delete st.done[k];
          say(UNDONE);
        } else {
          st.done[k] = isoToday();
          pling();
          say(p.yay);
          if (doneCount() === places.length) {
            later(() => {
              if (doneCount() !== places.length) return;   // inzwischen wieder einen weggeklickt
              say(cfg.allDone || ALL_DONE); bells(); ctx.confetti && ctx.confetti(scene);
            }, reduced ? 1200 : 2600);
          }
        }
        ctx.save();
        paint();
      }

      el.querySelectorAll('.sb-hit').forEach(h => h.addEventListener('click', () => light(h.dataset.k)));
      el.querySelectorAll('.sb-go').forEach(b => b.addEventListener('click', () => light(b.dataset.k)));
      el.querySelectorAll('.sb-check').forEach(b => b.addEventListener('click', () => toggleDone(b.dataset.k)));

      /* ---- Start: was schon leuchtet, leuchtet sofort ---- */
      scene.classList.add('sb-instant');
      paint();
      requestAnimationFrame(() => requestAnimationFrame(() => { if (alive) scene.classList.remove('sb-instant'); }));
      const litN = places.filter(p => st.lit[p.k]).length, dn = doneCount();
      if (litN === 0) say(cfg.hello || HELLO);
      else if (litN < places.length) say(HALF);
      else if (dn === places.length) say(cfg.allDone || ALL_DONE);
      else if (dn === 0) say('Da bist du ja wieder 🥰 Wo gehen wir zuerst hin?');
      else {
        const open = places.filter(p => !st.done[p.k]).map(p => p.name);
        say(`Schon ${dn} von ${places.length} erledigt – fehlt noch: ${open.join(' und ')} 😊`);
      }

      return () => {
        alive = false;
        clearInterval(typing);
        timers.forEach(clearTimeout); timers.clear();
      };
    }
  });
})();
