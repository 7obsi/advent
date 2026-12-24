/* =====================================================================
   Türchen-Baustein „bescherung“ – Heiligabend, das große Finale.
   Dunkler Vorraum, die Wohnzimmertür mit Milchglas ist zu („Psst!
   Christkind bei der Arbeit“). Sie läutet das Glöckchen (antippen oder
   Handy schütteln) – bei jedem Läuten zündet das Christkind hinterm Glas
   ein paar Kerzen mehr an. Beim dritten Mal geht die Tür auf: Christbaum
   mit echten Kerzen, die Spieluhr spielt „Stille Nacht“, das Christkind
   fliegt beim Fenster hinaus.
   Danach ist das Wohnzimmer zum Spielen da: Geschenke antippen (Deckel
   springt auf, ein Kärtchen sagt, wann's das gibt), der Stern funkelt und
   lässt Goldregen rieseln, Kugeln fallen vom Baum (am Boden antippen –
   dann schweben sie zurück). Im Fernseher an der Wand läuft der kleine
   Film „Little Mr. Shy — and the Christmas Present“ (shy-film.js und
   shy-figuren.js, werden nachgeladen): antippen fährt die Kamera auf den
   Bildschirm, am Handy geht der Film danach über die ganze Bühne.
   cfg: {
     foto:      "bilder/tag1/finnland-08.jpg",  // hängt im Goldrahmen an der Wand (optional)
     fotoText:  "Wir zwei in Finnland",         // Beschreibung fürs Foto
     schild:    "Psst! Christkind bei der Arbeit ✨",
     geschenke: ["…", "…", "…"]                  // Kärtchen: links rot, rechts grün, vorne blau
   }
   Gespeichert: opened (Tür schon einmal aufgegangen – dann gleich ins Wohnzimmer)
   ===================================================================== */
(() => {
  const SELF = (document.currentScript && document.currentScript.src) || location.href;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const f1 = n => n.toFixed(1);

  /* ---------- Christbaum, viewBox 240 × 300, Stamm bei x = 120 ---------- */
  const TIERS = [   // Spitze y, Unterkante y, halbe Breite – von oben nach unten
    [22, 74, 30], [44, 116, 46], [74, 160, 64], [108, 204, 82], [144, 246, 100]
  ];
  const CANDLES = [
    [104, 70], [137, 68],
    [84, 111], [121, 105], [157, 110],
    [67, 154], [104, 148], [139, 150], [175, 153],
    [50, 198], [90, 192], [150, 193], [190, 198],
    [34, 240], [76, 236], [120, 241], [164, 236], [206, 240]
  ];
  // das Christkind zündet von unten nach oben an
  const LIGHT_ORDER = CANDLES.map((_, i) => i).sort((a, b) => CANDLES[b][1] - CANDLES[a][1] || CANDLES[a][0] - CANDLES[b][0]);
  const BALLS = [   // x, y, r = rote Kugel, g = goldene Kugel, s = Strohstern
    [113, 60, 'r'], [128, 48, 's'],
    [97, 98, 'g'], [143, 95, 'r'], [120, 84, 's'],
    [85, 142, 'r'], [119, 131, 'g'], [156, 139, 's'], [101, 119, 's'], [137, 117, 'r'],
    [66, 187, 's'], [101, 177, 'r'], [133, 172, 's'], [171, 184, 'g'], [118, 157, 'r'], [146, 150, 'g'],
    [52, 231, 'g'], [88, 221, 's'], [122, 214, 'r'], [156, 224, 'g'], [190, 231, 'r'], [104, 197, 'g'], [140, 191, 's']
  ];

  function starPts(cx, cy, ro, ri, n) {
    let d = '';
    for (let k = 0; k < n * 2; k++) {
      const r = k % 2 ? ri : ro, a = -Math.PI / 2 + k * Math.PI / n;
      d += (k ? 'L' : 'M') + f1(cx + r * Math.cos(a)) + ' ' + f1(cy + r * Math.sin(a));
    }
    return d + 'Z';
  }

  // eine Etage: Flanken mit hängenden Zweigspitzen, Unterkante in sanften Bögen
  function tierPath(top, bot, hw) {
    const h = bot - top, right = [];
    for (let k = 1; k <= 3; k++) {
      const f = k / 4, y = top + h * f, x = hw * f;
      right.push([x + 6, y + 3], [x - 3, y + 1]);
    }
    let d = `M120 ${top}`;
    for (const [x, y] of right) d += ` L${f1(120 + x)} ${f1(y)}`;
    const R0 = hw + 4, n = 6;
    d += ` L${f1(120 + R0)} ${bot + 3}`;
    for (let i = 1; i <= n; i++) {
      const x0 = R0 - 2 * R0 * (i - 1) / n, x1 = R0 - 2 * R0 * i / n;
      d += ` Q${f1(120 + (x0 + x1) / 2)} ${bot + 8} ${f1(120 + x1)} ${i === n ? bot + 3 : bot - 1}`;
    }
    for (const [x, y] of right.slice().reverse()) d += ` L${f1(120 - x)} ${f1(y)}`;
    return d + ' Z';
  }

  // Geschenk mit abnehmbarem Deckel; beim Öffnen leuchtet's aus der Schachtel
  function present(i, x, y, w, h, col, rib) {
    const cx = x + w / 2;
    return `<g class="bs-gift" data-g="${i}" style="animation-delay:${f1(i * 1.7)}s">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#bsBoxSh)"/>
      <rect x="${x}" y="${y + 2}" width="${w}" height="2" fill="#000" opacity=".18"/>
      <rect x="${cx - 4}" y="${y}" width="8" height="${h}" fill="${rib}"/>
      <g class="bs-gglow">
        <path d="M${x + 4} ${y} L${x + w - 4} ${y} L${x + w + 10} ${y - 48} L${x - 10} ${y - 48} Z" fill="url(#bsBeam)"/>
        <ellipse cx="${cx}" cy="${y}" rx="${f1(w * .42)}" ry="3.6" fill="#fff3c4" opacity=".9"/>
      </g>
      <g class="bs-lid">
        <rect x="${x - 3}" y="${y - 8}" width="${w + 6}" height="10" rx="1.2" fill="${col}"/>
        <rect x="${x - 3}" y="${y - 8}" width="${w + 6}" height="10" rx="1.2" fill="url(#bsBoxSh)"/>
        <rect x="${cx - 4}" y="${y - 8}" width="8" height="10" fill="${rib}"/>
        <path d="M${cx} ${y - 8} c-11 -11 -18 -2 -11 2.5 z M${cx} ${y - 8} c11 -11 18 -2 11 2.5 z" fill="${rib}" stroke="#000" stroke-opacity=".2" stroke-width=".6"/>
        <circle cx="${cx}" cy="${y - 8}" r="2.8" fill="${rib}" stroke="#000" stroke-opacity=".2" stroke-width=".6"/>
      </g>
      <rect class="bs-hit" x="${x - 4}" y="${y - 20}" width="${w + 8}" height="${h + 20}" fill="transparent" role="button" tabindex="-1" aria-label="Geschenk aufmachen"/>
    </g>`;
  }

  function treeSVG() {
    const R = rng(11);
    let defs = `
      <linearGradient id="bsTg" x1="0" x2="1"><stop offset="0" stop-color="#2f7a4c"/><stop offset=".55" stop-color="#1d5a39"/><stop offset="1" stop-color="#103a26"/></linearGradient>
      <radialGradient id="bsBr" cx=".35" cy=".32" r=".75"><stop offset="0" stop-color="#ff9a9a"/><stop offset=".35" stop-color="#d0222f"/><stop offset="1" stop-color="#6e0b14"/></radialGradient>
      <radialGradient id="bsBg" cx=".35" cy=".32" r=".75"><stop offset="0" stop-color="#fff4c2"/><stop offset=".4" stop-color="#e2b53e"/><stop offset="1" stop-color="#7d5a12"/></radialGradient>
      <linearGradient id="bsWax" x1="0" x2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#d6c9ae"/></linearGradient>
      <linearGradient id="bsBoxSh" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
      <linearGradient id="bsBeam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".8"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></linearGradient>`;
    let body = `
      <rect x="112" y="234" width="16" height="32" fill="#5a3a22"/>
      <path d="M100 276 L106 262 L134 262 L140 276 Z" fill="#7a2230"/><path d="M106 262 L134 262 L133 265 L107 265 Z" fill="#a33445"/>`;
    for (let i = TIERS.length - 1; i >= 0; i--) {   // unten zuerst, die oberen Etagen liegen drüber
      const [top, bot, hw] = TIERS[i], up = i ? TIERS[i - 1][1] : top;
      const y1 = top, y2 = bot + 8, off = y => clamp((y - y1) / (y2 - y1), 0, 1).toFixed(3);
      defs += `<linearGradient id="bsSh${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}">
        <stop offset="${off(up - 2)}" stop-color="#000" stop-opacity="${i ? .45 : 0}"/>
        <stop offset="${off(up + 18)}" stop-color="#000" stop-opacity="0"/>
        <stop offset="${off(bot - 12)}" stop-color="#9be0a8" stop-opacity="0"/>
        <stop offset="1" stop-color="#9be0a8" stop-opacity=".22"/></linearGradient>`;
      const d = tierPath(top, bot, hw);
      let nd = '';
      for (let k = 0; k < 22; k++) {
        const y = top + (bot - top) * (.3 + .68 * R()), w = hw * (y - top) / (bot - top) * .9, x = 120 + (R() * 2 - 1) * w;
        nd += `M${f1(x)} ${f1(y)} l${x < 120 ? -4 : 4} 3`;
      }
      body += `<path d="${d}" fill="url(#bsTg)"/><path d="${d}" fill="url(#bsSh${i})"/>
        <path d="${nd}" stroke="#8fd19c" stroke-opacity=".24" stroke-width=".8" stroke-linecap="round" fill="none"/>`;
    }
    // Perlengirlanden
    for (const i of [1, 2, 3, 4]) {
      const [top, bot, hw] = TIERS[i], y0 = top + (bot - top) * .62, w = hw * .62 * .94;
      const d = `M${f1(120 - w)} ${f1(y0 - 6)} Q120 ${f1(y0 + 14)} ${f1(120 + w)} ${f1(y0 - 2)}`;
      body += `<path d="${d}" stroke="#f2cf6b" stroke-opacity=".45" stroke-width=".7" fill="none"/>
        <path d="${d}" stroke="#f6d77a" stroke-width="2.4" stroke-dasharray=".1 3.4" stroke-linecap="round" fill="none"/>`;
    }
    // Kugeln & Strohsterne – jede an ihrem Faden, zum Antippen (fallen runter)
    let orns = '';
    BALLS.forEach(([x, y, k], i) => {
      const r = k === 's' ? 5 : k === 'r' ? 4.4 : 3.8;
      const shape = k === 's'
        ? `<path d="${starPts(0, 0, 5, 1.9, 8)}" fill="#f0d08a" stroke="#b98f3f" stroke-width=".5"/>`
        : `<circle r="${r}" fill="url(#bsB${k})"/><circle cx="${f1(-r * .35)}" cy="${f1(-r * .4)}" r="${f1(r * .28)}" fill="#fff" opacity=".55"/>`;
      orns += `<g class="bs-orn" data-o="${i}" transform="translate(${x} ${y})">
        <line class="bs-thr" x1="0" y1="${f1(-r - 3)}" x2="0" y2="${f1(-r)}" stroke="#d8c07a" stroke-width=".5"/>
        <g class="bs-ornb">${shape}</g>
        <circle class="bs-hit" r="9" fill="transparent"/></g>`;
    });
    body += `<g class="bs-orns">${orns}</g>`;
    // Kerzen (die Flammen liegen in einer eigenen Ebene über dem dunklen Zimmer)
    for (const [x, y] of CANDLES) {
      body += `<rect x="${x - 2.8}" y="${y - 1.4}" width="5.6" height="2.6" rx="1" fill="#c9a14f"/>
        <rect x="${x - 1.7}" y="${y - 12}" width="3.4" height="11" rx=".8" fill="url(#bsWax)"/>
        <line x1="${x}" y1="${y - 12}" x2="${x}" y2="${y - 13.6}" stroke="#2b1d12" stroke-width=".7"/>`;
    }
    // Spitze (unbeleuchtet)
    body += `<rect x="118.8" y="26" width="2.4" height="9" fill="#8b6a2a"/>
      <path d="${starPts(120, 17, 13, 5.4, 5)}" fill="#8b6a2a" stroke="#5e4416" stroke-width=".6"/>`;
    // Geschenke
    body += present(0, 24, 256, 60, 42, '#b4202f', '#f0c75e') + present(1, 158, 242, 60, 56, '#1e6a46', '#d62c3c') + present(2, 88, 276, 62, 24, '#2b4c8c', '#e3e9f4');
    // heruntergefallene Kugeln liegen vor den Geschenken; ganz oben die Tippfläche für den Stern
    body += `<g class="bs-front"></g>
      <circle class="bs-hit bs-starhit" cx="120" cy="17" r="18" fill="transparent" role="button" tabindex="-1" aria-label="Stern antippen"/>`;

    let rays = '';
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
      rays += `M${f1(120 + c * 17)} ${f1(17 + s * 17)} L${f1(120 + c * 31)} ${f1(17 + s * 31)}`;
    }
    let lights = `<defs>
      <radialGradient id="bsFlame" cx=".5" cy=".78" r=".65"><stop offset="0" stop-color="#fffbe6"/><stop offset=".45" stop-color="#ffd25e"/><stop offset="1" stop-color="#ff8a1e"/></radialGradient>
      <radialGradient id="bsHalo"><stop offset="0" stop-color="#ffd27a" stop-opacity=".8"/><stop offset=".4" stop-color="#ffb347" stop-opacity=".25"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
      <radialGradient id="bsStarG"><stop offset="0" stop-color="#fff3b8" stop-opacity=".9"/><stop offset=".3" stop-color="#ffd76a" stop-opacity=".35"/><stop offset="1" stop-color="#ffc24a" stop-opacity="0"/></radialGradient>
    </defs>`;
    CANDLES.forEach(([x, y]) => {
      const fy = y - 13.4;
      lights += `<g class="bs-fl"><circle class="bs-halo" cx="${x}" cy="${f1(fy - 3)}" r="11" fill="url(#bsHalo)" style="animation-delay:-${f1(R() * 2)}s"/>
        <path class="bs-flame" style="animation-delay:-${f1(R() * 1.3)}s" d="M${x} ${f1(fy + .6)} C${f1(x - 2.6)} ${f1(fy + .6)} ${f1(x - 2.1)} ${f1(fy - 3.8)} ${x} ${f1(fy - 8.4)} C${f1(x + 2.1)} ${f1(fy - 3.8)} ${f1(x + 2.6)} ${f1(fy + .6)} ${x} ${f1(fy + .6)} Z" fill="url(#bsFlame)"/></g>`;
    });
    lights += `<g class="bs-starlit"><circle class="bs-starhalo" cx="120" cy="17" r="46" fill="url(#bsStarG)"/>
      <path class="bs-rays" d="${rays}" stroke="#fff2b8" stroke-opacity=".6" stroke-width="1.3" stroke-linecap="round"/>
      <path class="bs-starcore" d="${starPts(120, 17, 13, 5.4, 5)}" fill="#ffd95e" stroke="#fff3b0" stroke-width=".8"/></g>
      <circle class="bs-anchor" cx="120" cy="17" r="1" fill="none"/>`;

    return {
      body: `<svg viewBox="0 0 240 300"><defs>${defs}</defs>${body}</svg>`,
      lights: `<svg viewBox="0 0 240 300">${lights}</svg>`
    };
  }

  /* ---------- kleine Bilder ---------- */
  const BELL = `<svg viewBox="0 0 60 72" aria-hidden="true">
    <defs><linearGradient id="bsBellG" x1="0" x2="1"><stop offset="0" stop-color="#8a5f12"/><stop offset=".3" stop-color="#f7dc7e"/><stop offset=".55" stop-color="#e0ae3a"/><stop offset="1" stop-color="#7a520e"/></linearGradient></defs>
    <path d="M30 13 C19 13 15 24 15 36 C15 47 11 53 6 57 L54 57 C49 53 45 47 45 36 C45 24 41 13 30 13 Z" fill="url(#bsBellG)"/>
    <rect x="4" y="55.5" width="52" height="5.5" rx="2.75" fill="url(#bsBellG)"/>
    <path d="M22 22 C19 30 19 40 17 48" stroke="#fff6cf" stroke-width="2.4" stroke-linecap="round" opacity=".55" fill="none"/>
    <circle cx="30" cy="65" r="5" fill="url(#bsBellG)"/>
    <path d="M26 9 L19 23 L24 21 L28 11 Z M34 9 L41 23 L36 21 L32 11 Z" fill="#a51d2d"/>
    <path d="M27 8 C17 0 6 3 10 10 C13 14 21 12 27 10 Z" fill="#c42638"/>
    <path d="M33 8 C43 0 54 3 50 10 C47 14 39 12 33 10 Z" fill="#c42638"/>
    <circle cx="30" cy="9" r="4.4" fill="#d93347"/>
  </svg>`;

  const VIEW = `<svg class="bs-view" viewBox="0 0 100 140" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle cx="74" cy="24" r="7" fill="#f6efd2" opacity=".92"/>
    <g fill="#fff" opacity=".75"><circle cx="18" cy="14" r=".9"/><circle cx="40" cy="32" r=".7"/><circle cx="88" cy="52" r=".8"/><circle cx="12" cy="60" r=".6"/><circle cx="56" cy="10" r=".7"/><circle cx="30" cy="48" r=".5"/></g>
    <ellipse cx="50" cy="82" rx="34" ry="16" fill="#ffcf8a" opacity=".13"/>
    <path d="M0 140 V104 Q14 98 26 94 L34 88 L70 86 L78 92 Q90 97 100 100 V140 Z" fill="#0c1327"/>
    <path d="M30 89 V80 H36 V76 L39 72 L42 76 V80 H47 V73 H58 V80 H66 V77 H71 V89 Z" fill="#e7c98f"/>
    <path d="M46 73 L52.5 66 L59 73 Z" fill="#b48a52"/>
    <g fill="#8a6430"><rect x="49" y="75.5" width="1.6" height="2.2"/><rect x="52" y="75.5" width="1.6" height="2.2"/><rect x="55" y="75.5" width="1.6" height="2.2"/><rect x="33" y="83" width="1.4" height="2"/><rect x="40" y="83" width="1.4" height="2"/><rect x="60" y="83" width="1.4" height="2"/><rect x="67" y="83" width="1.4" height="2"/></g>
    <path d="M0 104 Q14 98 26 94 L34 88 M70 86 L78 92 Q90 97 100 100" stroke="#e8f0ff" stroke-opacity=".5" stroke-width="1.2" fill="none"/>
    <path d="M0 140 V122 Q30 116 60 118 Q80 120 100 116 V140 Z" fill="#141c34"/>
    <g fill="#ffd27a"><circle cx="12" cy="128" r=".9"/><circle cx="22" cy="131" r=".8"/><circle cx="41" cy="127" r=".9"/><circle cx="57" cy="130" r=".8"/><circle cx="73" cy="126" r=".9"/><circle cx="88" cy="129" r=".8"/></g>
    <path d="M0 122 Q30 116 60 118 Q80 120 100 116" stroke="#f2f6ff" stroke-opacity=".55" stroke-width="1.4" fill="none"/>
  </svg>`;

  /* ---------- Klänge ---------- */
  // „Stille Nacht“ (Gruber/Mohr 1818, aus dem Salzburger Land) – Achtel = 1, ein Takt (6/8) = 6
  const SCORE = {
    sop: 'G4 1.5 A4 .5 G4 1 E4 3  G4 1.5 A4 .5 G4 1 E4 3  D5 2 D5 1 B4 3  C5 2 C5 1 G4 3 ' +
         'A4 2 A4 1 C5 1.5 B4 .5 A4 1  G4 1.5 A4 .5 G4 1 E4 3  A4 2 A4 1 C5 1.5 B4 .5 A4 1  G4 1.5 A4 .5 G4 1 E4 3 ' +
         'D5 2 D5 1 F5 1.5 D5 .5 B4 1  C5 3 E5 3  C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1  C4 6',
    alt: 'E5 6 E5 6 D5 6 E5 6 C5 6 E5 6 C5 6 E5 6 B4 6 E5 6 E5 3 B4 3 G4 6',
    ten: 'C4 3 G4 3 C4 3 G4 3 G4 3 F4 3 C4 3 G4 3 F4 3 A4 3 C4 3 G4 3 F4 3 A4 3 C4 3 G4 3 G4 3 F4 3 C4 3 G4 3 C4 3 G4 3 C4 6'
  };
  const midi = n => { const m = /^([A-G])(\d)$/.exec(n); return 12 * (+m[2] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]]; };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  // Spieluhr: drei Strophen, in der letzten läuft sie langsam aus wie eine echte
  // Die Strophe in Stücken: A = Takt 1–8, B = Takt 9–12 im Tempo, T = Takt 9–12 langsamer werdend (die Spieluhr läuft ab).
  // Normal: A B · A B · A T. Solange keep() ja sagt (der Film läuft), kommt statt T wieder B, und es geht weiter.
  const BOX = (() => {
    const STEP = .31, SPLIT = 48, LEN = 72;
    const tail = x => { const u = x / 24; return STEP * 24 * (u + 1.4 * u * u * u / 3); };
    const seg = { A: [], B: [], T: [] };
    for (const [voice, str] of Object.entries(SCORE)) {
      const tk = str.trim().split(/\s+/);
      let b = 0;
      for (let i = 0; i < tk.length; i += 2) {
        const m = midi(tk[i]);
        const e = voice === 'sop' ? { f: hz(m + 12), v: .24, d: 0 } : voice === 'ten' ? { f: hz(m), v: .15, d: 0 } : { f: hz(m), v: .08, d: .018 };
        if (b < SPLIT) seg.A.push({ t: b * STEP + e.d, f: e.f, v: e.v });
        else { seg.B.push({ t: (b - SPLIT) * STEP + e.d, f: e.f, v: e.v }); seg.T.push({ t: tail(b - SPLIT) + e.d, f: e.f, v: e.v }); }
        b += +tk[i + 1];
      }
    }
    const out = {};
    for (const k in seg) out[k] = { ev: seg[k].sort((a, b) => a.t - b.t) };
    out.A.dur = SPLIT * STEP; out.B.dur = (LEN - SPLIT) * STEP; out.T.dur = tail(LEN - SPLIT);
    return out;
  })();

  function impulse(a, sec) {
    const n = Math.floor(a.sampleRate * sec), buf = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        lp += (Math.random() * 2 - 1 - lp) * .35;
        d[i] = lp * Math.pow(1 - i / n, 3) * (i < 300 ? i / 300 : 1);
      }
    }
    return buf;
  }

  function sounds(getAC) {
    let B = null, NZ = null, cur = null;
    function bus() {
      const a = getAC();
      if (!a) return null;
      if (B && B.a === a) return B;
      const comp = a.createDynamicsCompressor();
      comp.threshold.value = -12; comp.ratio.value = 3.5;
      comp.connect(a.destination);
      const inp = a.createGain(), dry = a.createGain(), wet = a.createGain(), verb = a.createConvolver();
      dry.gain.value = .85; wet.gain.value = .3;
      verb.buffer = impulse(a, 2.3);
      inp.connect(dry); dry.connect(comp);
      inp.connect(verb); verb.connect(wet); wet.connect(comp);
      return (B = { a, inp, comp });
    }
    function noise(a) {
      if (NZ && NZ.a === a) return NZ.buf;
      const n = a.sampleRate * 2, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      NZ = { a, buf };
      return buf;
    }
    // ein Spieluhr-Zinken: Grundton lang, Obertöne kurz und metallisch
    function tine(a, f, when, vel, dest) {
      const dec = clamp(2.4 * Math.pow(600 / f, .4), .7, 3.6);
      for (const [r, g, d] of [[1, 1, dec], [2, .22, dec * .3], [6.27, .1, .07]]) {
        const fr = f * r;
        if (fr > 12000) continue;
        const o = a.createOscillator(), gn = a.createGain();
        o.type = 'sine'; o.frequency.value = fr;
        gn.gain.setValueAtTime(0, when);
        gn.gain.linearRampToValueAtTime(vel * g, when + .003);
        gn.gain.exponentialRampToValueAtTime(.0001, when + d);
        o.connect(gn); gn.connect(dest);
        o.start(when); o.stop(when + d + .05);
      }
    }
    function burst(a, when, dur, freq, q, gain, type, dest) {
      const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      s.buffer = noise(a); fl.type = type || 'bandpass'; fl.frequency.value = freq; fl.Q.value = q;
      g.gain.setValueAtTime(gain, when); g.gain.exponentialRampToValueAtTime(.0001, when + dur);
      s.connect(fl); fl.connect(g); g.connect(dest);
      s.start(when, Math.random()); s.stop(when + dur + .02);
    }
    // ein Schlag aufs Glöckchen
    function strike(b, when, vel) {
      const a = b.a, f0 = 1680 * (1 + (Math.random() - .5) * .008);
      for (const [r, g, d] of [[1, 1, 1.6], [2.32, .5, .8], [4.06, .32, .4], [5.93, .18, .22], [8.2, .08, .12]]) {
        const o = a.createOscillator(), gn = a.createGain();
        o.frequency.value = f0 * r;
        gn.gain.setValueAtTime(0, when);
        gn.gain.linearRampToValueAtTime(vel * g * .2, when + .002);
        gn.gain.exponentialRampToValueAtTime(.0001, when + d);
        o.connect(gn); gn.connect(b.inp);
        o.start(when); o.stop(when + d + .05);
      }
    }
    function stopCur() {
      if (!cur) return;
      clearInterval(cur.id);
      const mg = cur.mg;
      try { mg.gain.setTargetAtTime(0, mg.context.currentTime, .07); } catch {}
      setTimeout(() => { try { mg.disconnect(); } catch {} }, 700);
      cur = null;
    }
    return {
      ring() {
        const b = bus(); if (!b) return;
        const t = b.a.currentTime + .01;
        strike(b, t, 1); strike(b, t + .15, .78); strike(b, t + .3, .58);
      },
      whoosh() {
        const b = bus(); if (!b) return;
        const a = b.a, t = a.currentTime, s = a.createBufferSource(), lp = a.createBiquadFilter(), g = a.createGain();
        s.buffer = noise(a); lp.type = 'lowpass';
        lp.frequency.setValueAtTime(250, t); lp.frequency.exponentialRampToValueAtTime(2400, t + .8); lp.frequency.exponentialRampToValueAtTime(500, t + 1.7);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .5); g.gain.linearRampToValueAtTime(0, t + 1.7);
        s.connect(lp); lp.connect(g); g.connect(b.inp); s.start(t); s.stop(t + 1.8);
      },
      sparkle(down) {
        const b = bus(); if (!b) return;
        const notes = [84, 88, 91, 96, 100, 103, 108];
        if (down) notes.reverse();
        notes.forEach((m, i) => tine(b.a, hz(m), b.a.currentTime + .02 + i * (down ? .11 : .07), .12 * (1 - i * .08), b.inp));
      },
      ratchet() {   // Spieluhr aufziehen: krrk krrk krrk
        const b = bus(); if (!b) return;
        const t = b.a.currentTime + .01;
        for (let i = 0; i < 8; i++) burst(b.a, t + i * .075, .012, 2600, .5, .3, 'highpass', b.inp);
      },
      tick(f, g) {   // Faden reißt / Strohstern landet
        const b = bus(); if (!b) return;
        burst(b.a, b.a.currentTime + .005, .03, f || 3200, 1.2, g || .4, 'bandpass', b.inp);
      },
      pling(v, hi) {   // Glaskugel hüpft am Boden
        const b = bus(); if (!b) return;
        const a = b.a, t = a.currentTime + .005, f0 = (hi ? 2380 : 2050) * (1 + (Math.random() - .5) * .1);
        for (const [r, g, d] of [[1, 1, .55], [2.76, .5, .28], [5.4, .25, .12]]) {
          const o = a.createOscillator(), gn = a.createGain();
          o.frequency.value = f0 * r;
          gn.gain.setValueAtTime(0, t);
          gn.gain.linearRampToValueAtTime(v * g * .17, t + .002);
          gn.gain.exponentialRampToValueAtTime(.0001, t + d);
          o.connect(gn); gn.connect(b.inp);
          o.start(t); o.stop(t + d + .05);
        }
        burst(a, t, .015, 5000, .8, v * .12, 'highpass', b.inp);
      },
      pop() {   // Deckel springt auf, dann ein kleines Glitzern
        const b = bus(); if (!b) return;
        const a = b.a, t = a.currentTime + .01, o = a.createOscillator(), g = a.createGain();
        o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(110, t + .12);
        g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
        o.connect(g); g.connect(b.inp); o.start(t); o.stop(t + .2);
        burst(a, t, .05, 900, .7, .25, 'lowpass', b.inp);
        [91, 96, 100, 103].forEach((m, i) => tine(a, hz(m), t + .14 + i * .075, .11, b.inp));
      },
      twinkle() {   // der Stern funkelt
        const b = bus(); if (!b) return;
        const P = [96, 98, 100, 103, 105, 108, 110], t = b.a.currentTime + .02;
        for (let i = 0; i < 14; i++) tine(b.a, hz(P[Math.floor(Math.random() * P.length)]), t + i * .065 + Math.random() * .03, .05 + Math.random() * .05, b.inp);
      },
      up() {   // Kugel schwebt zurück an den Zweig
        const b = bus(); if (!b) return;
        [88, 91, 96].forEach((m, i) => tine(b.a, hz(m), b.a.currentTime + .02 + i * .08, .08, b.inp));
      },
      musicPlay(onEnd, keep) {   // keep(): solange es ja sagt, läuft die Spieluhr nicht ab
        const b = bus(); if (!b) return false;
        stopCur();
        const a = b.a, mg = a.createGain();
        mg.connect(b.inp);
        const t0 = a.currentTime + .08, me = { mg, id: 0 };
        let seg = 'A', verse = 0, start = 0, i = 0;
        const pump = () => {
          const now = a.currentTime - t0;
          for (;;) {
            const S = BOX[seg];
            while (i < S.ev.length && start + S.ev[i].t < now + .7) {
              const e = S.ev[i++];
              tine(a, e.f, t0 + start + e.t, e.v, mg);
            }
            if (i < S.ev.length) break;
            if (seg === 'T') { if (now > start + S.dur + 3 && cur === me) { stopCur(); onEnd && onEnd(); } break; }
            if (start + S.dur > now + .7) break;   // das nächste Stück erst kurz vor dem Ende dieses Stücks wählen
            start += S.dur; i = 0;
            if (seg === 'A') seg = verse >= 2 && !(keep && keep()) ? 'T' : 'B';
            else { seg = 'A'; verse++; }
          }
        };
        me.id = setInterval(pump, 120);
        cur = me;
        pump();
        return true;
      },
      musicStop: stopCur,
      outs() { const b = bus(); return b && { a: b.a, dry: b.comp, wet: b.inp }; },   // für die Geräusche im Film
      get playing() { return !!cur; }
    };
  }

  /* ---------- Aussehen ---------- */
  const CSS = `
  .w-bescherung { container: bescherung / size; user-select: none; -webkit-user-select: none; }
  .w-bescherung [hidden] { display: none !important; }
  .w-bescherung .bs-stage {
    position: absolute; inset: 0; overflow: hidden; border-radius: 16px;
    background: linear-gradient(#43141c 0 80%, #3a2114 80%);
    --fl: 82cqh; --dw: min(58cqw, 46cqh); --dh: calc(var(--dw) * 1.55); --dt: calc(var(--fl) - var(--dh)); --trim: calc(var(--dw) * .06);
    --th: min(64cqh, 108cqw);
    --lit: 0; --glow: .12;
    -webkit-tap-highlight-color: transparent;
  }
  .w-bescherung .bs-snap, .w-bescherung .bs-snap * { transition: none !important; }

  /* Wohnzimmer */
  .w-bescherung .bs-room { position: absolute; inset: 0; transform: scale(.92); transform-origin: 50% 58%; transition: transform 1.6s cubic-bezier(.4,.1,.2,1); }
  .w-bescherung .bs-in .bs-room { transform: none; }
  .w-bescherung .bs-wall { position: absolute; inset: 0;
    background:
      repeating-linear-gradient(90deg, rgba(255,214,160,.045) 0 1px, transparent 1px 4.5cqw, rgba(0,0,0,.07) 4.5cqw calc(4.5cqw + 2px), transparent 0 9cqw),
      linear-gradient(#5d1f29, #47151e 55%, #35101a 80%); }
  .w-bescherung .bs-glow { position: absolute; left: 50%; top: 54cqh; width: 150cqmin; height: 130cqmin; transform: translate(-50%, -50%); pointer-events: none;
    background: radial-gradient(closest-side, rgba(255,190,100,.5), rgba(255,150,70,.16) 55%, transparent); opacity: var(--lit); transition: opacity .8s; }
  .w-bescherung .bs-floor { position: absolute; left: 0; right: 0; top: 80cqh; bottom: 0;
    background: linear-gradient(rgba(0,0,0,.35), transparent 35%), repeating-linear-gradient(90deg, rgba(0,0,0,.25) 0 1px, transparent 1px 12cqw), linear-gradient(#5c3722, #3b2215); }
  .w-bescherung .bs-floor::before { content: ''; position: absolute; left: 0; right: 0; top: -1.8cqh; height: 1.8cqh; background: linear-gradient(#2c1016, #1d080c); border-top: 1px solid rgba(255,220,180,.12); }
  .w-bescherung .bs-rug { position: absolute; left: 50%; bottom: 1.5cqh; width: min(94cqw, 100cqh); height: 13cqh; transform: translateX(-50%); border-radius: 50%;
    background: radial-gradient(closest-side, #7e1d2b 0 52%, #d9b56a 53% 55%, #5c1420 56% 84%, #d9b56a 85% 87%, #45101a 88% 100%); box-shadow: 0 0 24px rgba(0,0,0,.45); }

  .w-bescherung .bs-winbox { position: absolute; left: 3cqw; top: max(10cqh, 58px); width: min(30cqw, 30cqh); aspect-ratio: 3 / 4.4; }
  .w-bescherung .bs-win { position: absolute; left: 15%; right: 15%; top: 6%; bottom: 13%; container-type: size; overflow: hidden;
    background: linear-gradient(#081128, #16254d 65%, #2a3d6c);
    box-shadow: 0 0 0 clamp(3px, 1.1cqmin, 7px) #e6dcc6, 0 0 0 calc(clamp(3px, 1.1cqmin, 7px) + 1px) rgba(0,0,0,.4), inset 0 0 14px rgba(0,0,0,.6); }
  .w-bescherung .bs-win::after { content: ''; position: absolute; inset: 0; z-index: 2;
    background: linear-gradient(90deg, transparent calc(50% - 2px), #e6dcc6 0 calc(50% + 2px), transparent 0), linear-gradient(transparent calc(40% - 2px), #e6dcc6 0 calc(40% + 2px), transparent 0); }
  .w-bescherung .bs-view { position: absolute; inset: 0; width: 100%; height: 100%; }
  .w-bescherung .bs-sf { position: absolute; top: 0; width: var(--s); height: var(--s); border-radius: 50%; background: #fff; opacity: .85; animation: bs-fall var(--t) linear infinite; animation-delay: var(--d); }
  @keyframes bs-fall { from { transform: translate(0, -8cqh); } to { transform: translate(var(--dx), 108cqh); } }
  .w-bescherung .bs-rod { position: absolute; left: 2%; right: 2%; top: 1.5%; height: 2.4%; border-radius: 9px; background: linear-gradient(#f4d98a, #a77c2c); box-shadow: 0 2px 4px rgba(0,0,0,.4); z-index: 2; }
  .w-bescherung .bs-cur { position: absolute; top: 2.5%; bottom: 4%; width: 26%; z-index: 1;
    background: linear-gradient(90deg, #5e0f1b, #9b2232 22%, #74151f 45%, #a52a3b 70%, #5e0f1b); }
  .w-bescherung .bs-cur.l { left: 0; clip-path: polygon(0 0, 100% 0, 78% 38%, 58% 52%, 70% 100%, 0 100%); }
  .w-bescherung .bs-cur.r { right: 0; clip-path: polygon(0 0, 100% 0, 100% 100%, 30% 100%, 42% 52%, 22% 38%); }
  .w-bescherung .bs-winbox::after { content: ''; position: absolute; left: 10%; right: 10%; bottom: 10%; height: 3.5%; background: linear-gradient(#efe6d2, #bdb19a); box-shadow: 0 3px 5px rgba(0,0,0,.4); z-index: 2; }

  .w-bescherung .bs-photo { position: absolute; right: 5cqw; top: 9cqh; width: min(25cqw, 27cqh); aspect-ratio: 4 / 3.35; margin: 0; padding: 4.5%; box-sizing: border-box;
    background: linear-gradient(135deg, #f8e19a, #b8872f 35%, #f3d27a 55%, #8d6220); box-shadow: 0 8px 18px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,255,255,.35); transform: rotate(1.6deg); }
  .w-bescherung .bs-photo img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 40% 38%; box-shadow: 0 0 0 2px rgba(60,40,10,.6); }

  .w-bescherung .bs-tbox { position: absolute; left: 50%; bottom: 11cqh; height: var(--th); aspect-ratio: 240 / 300; transform: translateX(-50%); pointer-events: none; }
  .w-bescherung .bs-tbox > svg { display: block; width: 100%; height: 100%; overflow: visible; }
  .w-bescherung .bs-tree > svg { filter: drop-shadow(0 6px 10px rgba(0,0,0,.45)); }
  .w-bescherung .bs-dim { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse 70% 65% at 50% 55%, rgba(10,4,14,.5), rgba(4,2,8,.95)); opacity: calc(1 - var(--lit) * .78); transition: opacity .9s; }
  .w-bescherung .bs-fl { opacity: 0; transition: opacity .4s; }
  .w-bescherung .bs-fl.on { opacity: 1; }
  .w-bescherung .bs-flame { transform-box: fill-box; transform-origin: 50% 90%; animation: bs-flick 1.3s ease-in-out infinite alternate; }
  .w-bescherung .bs-halo { animation: bs-halo 2.1s ease-in-out infinite alternate; }
  @keyframes bs-flick { 0% { transform: scale(1, 1) skewX(0); } 35% { transform: scale(.9, 1.1) skewX(4deg); } 70% { transform: scale(1.06, .93) skewX(-3deg); } 100% { transform: scale(.96, 1.05) skewX(1.5deg); } }
  @keyframes bs-halo { from { opacity: .7; } to { opacity: 1; } }
  .w-bescherung .bs-starlit { opacity: 0; transition: opacity 1s; }
  .w-bescherung .bs-star .bs-starlit { opacity: 1; }
  .w-bescherung .bs-rays { transform-origin: 120px 17px; animation: bs-spin 16s linear infinite; }
  @keyframes bs-spin { to { transform: rotate(360deg); } }

  /* Zum Antippen im Wohnzimmer: Geschenke, Stern, Kugeln */
  .w-bescherung .bs-hit { pointer-events: none; cursor: pointer; outline: none; }
  .w-bescherung .bs-done .bs-hit { pointer-events: all; }
  .w-bescherung .bs-hit:focus-visible { stroke: #ffd27a; stroke-width: 1.2; }
  .w-bescherung .bs-gift { transform-box: fill-box; transform-origin: 50% 100%; }
  .w-bescherung .bs-gift.bs-wig { animation: bs-giftwig .8s ease-in-out; }
  @keyframes bs-giftwig { 0%, 100% { transform: none; } 20% { transform: rotate(-4deg); } 45% { transform: rotate(3.5deg); } 70% { transform: rotate(-2deg); } 85% { transform: rotate(1deg); } }
  .w-bescherung .bs-lid { transform-box: fill-box; transform-origin: 0% 100%; }
  .w-bescherung .bs-gift.open .bs-lid { transform: translate(-3px, -2px) rotate(-30deg); animation: bs-lidpop .8s cubic-bezier(.25,.8,.35,1); }
  @keyframes bs-lidpop { 0% { transform: none; } 35% { transform: translate(-2px, -24px) rotate(-10deg); } 70% { transform: translate(-3px, -1px) rotate(-33deg); } 100% { transform: translate(-3px, -2px) rotate(-30deg); } }
  .w-bescherung .bs-gglow { opacity: 0; transition: opacity .7s .15s; }
  .w-bescherung .bs-gift.open .bs-gglow { opacity: 1; }
  .w-bescherung .bs-starcore, .w-bescherung .bs-starhalo { transform-origin: 120px 17px; }
  .w-bescherung .bs-twinkle .bs-starcore { animation: bs-starspin 1.3s cubic-bezier(.3,.7,.3,1); }
  .w-bescherung .bs-twinkle .bs-starhalo { animation: bs-starflare 1.3s ease-out; }
  @keyframes bs-starspin { 0% { transform: none; } 35% { transform: rotate(200deg) scale(1.6); } 100% { transform: rotate(360deg); } }
  @keyframes bs-starflare { 0% { transform: none; opacity: 1; } 30% { transform: scale(2.2); opacity: 1; } 100% { transform: none; opacity: 1; } }
  .w-bescherung .bs-card { position: absolute; z-index: 7; width: min(78cqw, 300px); box-sizing: border-box; padding: 12px 16px 13px; border-radius: 12px;
    background: linear-gradient(#fffaf0, #f5e8cc); color: #6e1a22; text-align: center;
    font: 700 1.38rem/1.12 'Caveat', 'Bradley Hand', cursive;
    box-shadow: 0 14px 30px rgba(0,0,0,.55), 0 0 0 1px rgba(160,120,60,.3); transform-origin: var(--ax) 100%; }
  .w-bescherung .bs-card::after { content: ''; position: absolute; top: 100%; left: var(--ax); margin-left: -9px; border: 9px solid transparent; border-top-color: #f5e8cc; }
  .w-bescherung .bs-card b { display: block; font-size: 1.5rem; line-height: 1.1; margin-bottom: 3px; }
  .w-bescherung .bs-card.bs-pop { animation: bs-cardin .5s cubic-bezier(.3,1.45,.5,1); }
  @keyframes bs-cardin { from { opacity: 0; transform: translateY(12px) scale(.8); } }
  .w-bescherung .bs-glit { color: #ffe590; text-shadow: 0 0 5px rgba(255,214,120,1), 0 0 10px rgba(255,190,90,.7); }

  /* Fernseher an der Wand unterm Foto – antippen zoomt hinein */
  .w-bescherung .bs-tv { position: absolute; right: 5cqw; top: calc(9cqh + min(25cqw, 27cqh) * .84 + max(5cqh, 22px)); width: min(30cqw, 27cqh);
    display: block; padding: 0; border: 0; margin: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .w-bescherung .bs-tvframe { display: block; position: relative; padding: 2.6%; border-radius: 3px; background: linear-gradient(#202026, #0c0c10);
    box-shadow: 0 0 0 1px #34343c, 0 7px 16px rgba(0,0,0,.55), 0 0 28px 4px rgba(255,140,60,.2); transition: box-shadow .3s; }
  .w-bescherung .bs-done .bs-tv:hover .bs-tvframe { box-shadow: 0 0 0 1px #4a4a54, 0 7px 16px rgba(0,0,0,.55), 0 0 34px 8px rgba(255,160,80,.32); }
  .w-bescherung .bs-tv:focus-visible { outline: 2px solid #ffd27a; outline-offset: 3px; border-radius: 4px; }
  .w-bescherung .bs-screen { display: block; position: relative; aspect-ratio: 16 / 9; overflow: hidden; background: #000; container: bstv / size; }
  .w-bescherung .bs-screen::after { content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none; background: linear-gradient(118deg, rgba(255,255,255,.13), rgba(255,255,255,0) 38%); transition: opacity .6s; }
  .w-bescherung .bs-tvz .bs-screen::after { opacity: 0; }
  .w-bescherung .bs-bug { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font: 800 9cqh/1 Inter, system-ui, sans-serif; letter-spacing: .06em; color: rgba(255,255,255,.6); }
  .w-bescherung .bs-screen > .sf { pointer-events: none; }
  .w-bescherung .bs-stage.bs-tvz .bs-screen > .sf { pointer-events: auto; }
  /* am Handy: der Film über die ganze Bühne */
  .w-bescherung .bs-film { position: absolute; inset: 0; z-index: 6; overflow: hidden; background: #F5F0E8; opacity: 0;
    transition: opacity .3s ease, clip-path .6s cubic-bezier(.6,0,.2,1); }
  .w-bescherung .bs-film.on { opacity: 1; }
  .w-bescherung .bs-fclose { position: absolute; right: 6px; top: 6px; z-index: 3; width: 36px; height: 36px; border-radius: 50%; border: 1.5px solid #20203F; padding: 0;
    background: #F5F0E8; color: #20203F; font: 600 1rem/1 system-ui, sans-serif; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .w-bescherung .bs-fclose:focus-visible { outline: 2px solid #20203F; outline-offset: 2px; }
  .w-bescherung .bs-filmon .bs-bar { display: none; }
  .w-bescherung .bs-filmon .bs-mus { left: 6px; top: 6px; width: 36px; height: 36px; font-size: 1.15rem; }
  .w-bescherung .bs-tvshade { position: absolute; inset: 0; z-index: 4; pointer-events: none; background: rgba(6,3,10,.74); opacity: 0; transition: opacity .9s; }
  .w-bescherung .bs-tvo .bs-room { transform-origin: 0 0; transition: transform 1.1s cubic-bezier(.6,0,.2,1); }
  .w-bescherung .bs-tvo .bs-tv { z-index: 5; }
  .w-bescherung .bs-stage.bs-tvz .bs-room { transform: translate(var(--zx), var(--zy)) scale(var(--zs)); }
  .w-bescherung .bs-tvz .bs-tvshade { opacity: 1; }
  .w-bescherung .bs-stage.bs-tvz .bs-hit { pointer-events: none; }

  /* Vorraum mit der Wohnzimmertür */
  .w-bescherung .bs-hall { position: absolute; inset: 0; transform-origin: 50% calc(var(--fl) - var(--dh) * .45);
    transition: transform 1.6s cubic-bezier(.55,0,.35,1), opacity 1.2s ease .3s; }
  .w-bescherung .bs-in .bs-hall { transform: scale(3.2); opacity: 0; pointer-events: none; }
  .w-bescherung .bs-hwall { position: absolute; inset: 0;
    clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0,
      calc(50% - var(--dw) / 2) var(--dt), calc(50% - var(--dw) / 2) var(--fl), calc(50% + var(--dw) / 2) var(--fl), calc(50% + var(--dw) / 2) var(--dt), calc(50% - var(--dw) / 2) var(--dt)); }
  .w-bescherung .bs-wp { position: absolute; inset: 0; background: repeating-linear-gradient(90deg, rgba(255,255,255,.025) 0 1px, transparent 1px 3cqw), radial-gradient(ellipse 80% 70% at 50% 45%, #2a3049, #141826 85%); }
  .w-bescherung .bs-wains { position: absolute; left: 0; right: 0; top: calc(var(--fl) - 24cqh); height: 24cqh; border-top: 3px solid #2e354d;
    background: repeating-linear-gradient(90deg, transparent 0 2cqw, rgba(255,255,255,.05) 2cqw calc(2cqw + 1px), transparent 0 14cqw, rgba(0,0,0,.25) 14cqw calc(14cqw + 1px), transparent 0 16cqw), linear-gradient(#1c2133, #121522); }
  .w-bescherung .bs-hfl { position: absolute; left: 0; right: 0; top: var(--fl); bottom: 0; background: repeating-linear-gradient(90deg, rgba(0,0,0,.3) 0 1px, transparent 1px 10cqw), linear-gradient(#2a1c14, #120c08); }
  .w-bescherung .bs-hfl::before { content: ''; position: absolute; left: 0; right: 0; top: -1.6cqh; height: 1.6cqh; background: #0e1019; }
  .w-bescherung .bs-hglow { position: absolute; left: calc(50% - var(--dw)); width: calc(var(--dw) * 2); top: calc(var(--fl) - 1px); height: 18cqh; pointer-events: none;
    background: radial-gradient(ellipse 50% 100% at 50% 0, rgba(255,190,105,.6), rgba(255,170,90,.15) 45%, transparent 75%); opacity: var(--glow); transition: opacity .8s; }
  .w-bescherung .bs-hglow2 { position: absolute; left: calc(50% - var(--dw) * 1.1); width: calc(var(--dw) * 2.2); top: calc(var(--dt) - var(--dh) * .15); height: calc(var(--dh) * 1.2); pointer-events: none;
    background: radial-gradient(closest-side, rgba(255,190,110,.2), transparent); opacity: var(--glow); transition: opacity .8s; }
  .w-bescherung .bs-trim { position: absolute; left: calc(50% - var(--dw) / 2 - var(--trim)); top: calc(var(--dt) - var(--trim)); width: calc(var(--dw) + var(--trim) * 2); height: calc(var(--dh) + var(--trim));
    box-sizing: border-box; border: var(--trim) solid #b9ae98; border-bottom: 0; box-shadow: 3px 5px 14px rgba(0,0,0,.45), inset 0 0 0 1px rgba(0,0,0,.25); pointer-events: none; }
  .w-bescherung .bs-door { position: absolute; left: calc(50% - var(--dw) / 2); top: var(--dt); width: var(--dw); height: var(--dh); perspective: calc(var(--dw) * 2.6); }
  .w-bescherung .bs-leaf { position: absolute; top: 0; bottom: 0; width: 50%; box-shadow: inset 0 0 0 1px rgba(0,0,0,.25);
    transition: transform 1.7s cubic-bezier(.55,.05,.25,1); }
  /* Holz rundherum, wo das Milchglas sitzt ein Loch – sonst sähe man durchs Glas nur die eigene Tür */
  .w-bescherung .bs-leaf::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #b9b09c, #c9c0ac 50%, #b4ab96);
    clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, 15% 6%, 15% 61%, 85% 61%, 85% 6%, 15% 6%); }
  .w-bescherung .bs-leaf.l { left: 0; transform-origin: 0 50%; }
  .w-bescherung .bs-leaf.r { right: 0; transform-origin: 100% 50%; }
  .w-bescherung .bs-open .bs-leaf.l { transform: rotateY(98deg); }
  .w-bescherung .bs-open .bs-leaf.r { transform: rotateY(-98deg); }
  .w-bescherung .bs-glass { position: absolute; left: 15%; right: 15%; top: 6%; height: 55%; overflow: hidden;
    background: rgba(255,230,185,.08); -webkit-backdrop-filter: blur(5px) saturate(1.4); backdrop-filter: blur(5px) saturate(1.4);
    box-shadow: inset 0 0 0 2px #a99f8a, inset 0 0 12px rgba(0,0,0,.3); }
  .w-bescherung .bs-glass::before { content: ''; position: absolute; inset: 0; z-index: 1;
    background: linear-gradient(90deg, transparent calc(50% - 1.5px), #b3a993 0 calc(50% + 1.5px), transparent 0),
      linear-gradient(transparent calc(33.3% - 1.5px), #b3a993 0 calc(33.3% + 1.5px), transparent 0 calc(66.6% - 1.5px), #b3a993 0 calc(66.6% + 1.5px), transparent 0); }
  .w-bescherung .bs-glass::after { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 85%, rgba(255,200,120,.5), transparent 75%); opacity: var(--glow); transition: opacity .8s; }
  .w-bescherung .bs-pan { position: absolute; left: 15%; right: 15%; top: 67%; bottom: 6%; box-shadow: inset 2px 2px 0 rgba(255,255,255,.18), inset -2px -2px 0 rgba(0,0,0,.2), 0 0 0 1px rgba(0,0,0,.12); }
  .w-bescherung .bs-hdl { position: absolute; top: 62%; width: 17%; height: 1.4%; min-height: 4px; border-radius: 3px; background: linear-gradient(#f2d27c, #9c7428); box-shadow: 0 1px 3px rgba(0,0,0,.6); }
  .w-bescherung .l .bs-hdl { right: 5%; }
  .w-bescherung .r .bs-hdl { left: 5%; }
  .w-bescherung .bs-sign { position: absolute; left: 5%; top: 63.5%; width: 82%; box-sizing: border-box; padding: 7% 6% 6%; transform: rotate(5deg); transform-origin: 12% 0;
    background: #f6edd8; color: #7d1d24; border-radius: 3px; box-shadow: 0 3px 8px rgba(0,0,0,.5);
    font: 700 calc(var(--dw) * .066)/1.02 'Caveat', 'Bradley Hand', cursive; text-align: center; }
  .w-bescherung .bs-sign.bs-swing { animation: bs-signswing 1.1s ease-out; }
  @keyframes bs-signswing { 0% { transform: rotate(5deg); } 20% { transform: rotate(-6deg); } 45% { transform: rotate(9deg); } 70% { transform: rotate(2deg); } 100% { transform: rotate(5deg); } }
  .w-bescherung .bs-seam { position: absolute; left: calc(50% - 1px); top: 1%; bottom: 0; width: 2px; background: #ffdca0; box-shadow: 0 0 8px 2px rgba(255,190,100,.85); opacity: var(--glow); transition: opacity .6s; }
  .w-bescherung .bs-under { position: absolute; left: 4%; right: 4%; bottom: -1px; height: 3px; border-radius: 2px; background: #ffdca0; box-shadow: 0 0 12px 4px rgba(255,180,90,.85); opacity: var(--glow); transition: opacity .6s; }
  .w-bescherung .bs-open .bs-seam, .w-bescherung .bs-open .bs-under { opacity: 0; }

  .w-bescherung .bs-bell { --bw: clamp(50px, 14cqmin, 96px); --rib: 13cqh;
    position: absolute; top: 0; left: calc(75% + var(--dw) / 4); width: var(--bw); margin-left: calc(var(--bw) / -2);
    padding: var(--rib) 0 0; border: 0; background: none; cursor: pointer; transform-origin: 50% 0; z-index: 3; }
  .w-bescherung .bs-bell::before { content: ''; position: absolute; top: 0; left: calc(50% - 2px); width: 4px; height: calc(var(--rib) + 8px); background: linear-gradient(90deg, #6d0b16, #c42638, #6d0b16); }
  .w-bescherung .bs-bell svg { position: relative; display: block; width: 100%; height: auto; filter: drop-shadow(0 5px 6px rgba(0,0,0,.55)); transform-origin: 50% 0; }
  .w-bescherung .bs-bell.bs-nudge svg { animation: bs-nudge 2.8s ease-in-out infinite; }
  @keyframes bs-nudge { 0%, 70%, 100% { transform: rotate(0); } 76% { transform: rotate(9deg); } 84% { transform: rotate(-7deg); } 92% { transform: rotate(3deg); } }
  .w-bescherung .bs-bell.bs-ring { animation: bs-swing 1s ease-out; }
  @keyframes bs-swing { 0% { transform: rotate(0); } 12% { transform: rotate(20deg); } 32% { transform: rotate(-16deg); } 52% { transform: rotate(10deg); } 72% { transform: rotate(-5deg); } 100% { transform: rotate(0); } }
  .w-bescherung .bs-bell:focus-visible { outline: 2px solid #ffd27a; outline-offset: 4px; border-radius: 12px; }
  .w-bescherung .bs-open .bs-bell { opacity: 0; transition: opacity .5s; pointer-events: none; }

  /* Bedienleiste, Spieluhr-Knopf, Effekte */
  .w-bescherung .bs-bar { position: absolute; left: 50%; bottom: 3cqh; transform: translateX(-50%); z-index: 7; display: flex; align-items: center; justify-content: center; gap: 8px; width: max-content; max-width: 94%; }
  .w-bescherung .bs-hint, .w-bescherung .bs-btn { min-height: 36px; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; padding: 7px 12px; border-radius: 999px;
    font: 500 .84rem/1.2 Inter, system-ui, sans-serif; text-align: center;
    background: rgba(12,8,20,.6); color: #fff1dc; box-shadow: 0 0 0 1px rgba(255,255,255,.14); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
  .w-bescherung .bs-hint:empty { display: none; }
  .w-bescherung .bs-btn { cursor: pointer; border: 0; background: rgba(255,206,130,.2); box-shadow: 0 0 0 1px rgba(255,214,150,.5); color: #ffe7c2; white-space: nowrap; }
  .w-bescherung .bs-btn:hover { background: rgba(255,206,130,.32); }
  .w-bescherung .bs-btn.bs-ico { width: 38px; padding: 0; font-size: 1.05rem; }
  .w-bescherung .bs-mus { position: absolute; left: 10px; top: 10px; z-index: 7; width: 40px; height: 40px; border-radius: 50%; border: 0; cursor: pointer; font: 1.35rem/1 system-ui, sans-serif; color: #ffe2a8;
    background: rgba(12,8,20,.55); box-shadow: 0 0 0 1px rgba(255,255,255,.18); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
  .w-bescherung .bs-mus.on { animation: bs-bob 1.3s ease-in-out infinite; }
  .w-bescherung .bs-mus.invite { animation: bs-invite 2s ease-in-out infinite; }
  @keyframes bs-bob { 50% { transform: translateY(-3px) rotate(-8deg); } }
  @keyframes bs-invite { 50% { box-shadow: 0 0 0 1px rgba(255,214,150,.7), 0 0 16px rgba(255,200,120,.7); } }
  .w-bescherung .bs-fx { position: absolute; inset: 0; z-index: 8; pointer-events: none; overflow: hidden; }
  .w-bescherung .bs-ck { position: absolute; left: 0; top: 0; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%;
    background: radial-gradient(circle, #fff 0 25%, #ffe9a8 45%, rgba(255,215,130,0) 72%); box-shadow: 0 0 18px 8px rgba(255,222,150,.55); }
  .w-bescherung .bs-spark { position: absolute; color: #ffe39a; line-height: 1; text-shadow: 0 0 6px rgba(255,210,120,.9); }

  /* weniger Bewegung */
  .w-bescherung .bs-reduced .bs-flame, .w-bescherung .bs-reduced .bs-halo, .w-bescherung .bs-reduced .bs-rays,
  .w-bescherung .bs-reduced .bs-bell svg { animation: none; }
  .w-bescherung .bs-reduced .bs-sf { display: none; }
  .w-bescherung .bs-reduced .bs-leaf { transition: opacity .6s; }
  .w-bescherung .bs-reduced.bs-open .bs-leaf { transform: none; opacity: 0; }
  .w-bescherung .bs-reduced .bs-hall { transition: opacity .6s; }
  .w-bescherung .bs-reduced.bs-in .bs-hall { transform: none; }
  .w-bescherung .bs-reduced .bs-room, .w-bescherung .bs-reduced.bs-tvo .bs-room, .w-bescherung .bs-reduced .bs-tvshade { transition: none; }
  .w-bescherung .bs-reduced:not(.bs-tvz) .bs-room { transform: none; }
  .w-bescherung .bs-reduced .bs-film { transition: opacity .3s ease; }
  .w-bescherung .bs-reduced .bs-gift, .w-bescherung .bs-reduced .bs-lid,.w-bescherung .bs-reduced .bs-starcore, .w-bescherung .bs-reduced .bs-starhalo, .w-bescherung .bs-reduced .bs-card { animation: none !important; }

  .door-back.bs-back { background: radial-gradient(circle at 50% 60%, rgba(255,200,120,.75), rgba(176,40,48,.6) 45%, rgba(52,12,24,.95) 80%); }
  `;

  const TREE = treeSVG();
  registerWidget('bescherung', {
    css: CSS,
    icon: '🎄',

    doorBack(back) {
      back.classList.add('w-icon', 'bs-back');
      back.textContent = '🎄';
    },

    build(el, ctx) {
      const cfg = ctx.cfg || {};
      const st = ctx.state || {};
      const reduced = !!ctx.reduced;
      const getAC = () => { try { return ctx.audio && ctx.audio(); } catch { return null; } };
      const snd = sounds(getAC);
      const timers = new Set();
      let alive = true, phase = 'hall', rings = 0, lastRing = 0, raf = 0, offShake = null, musTouched = false, musOff = false;
      const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms); timers.add(id); return id; };
      const playback = () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} };

      let snow = '';
      const R = rng(3);
      for (let i = 0; i < 18; i++) {
        snow += `<i class="bs-sf" style="left:${f1(R() * 100)}%;--s:${f1(1.4 + R() * 2.2)}px;--t:${f1(5 + R() * 6)}s;--d:-${f1(R() * 11)}s;--dx:${f1((R() - .5) * 20)}px"></i>`;
      }

      el.innerHTML = `
        <div class="bs-stage${reduced ? ' bs-reduced' : ''}">
          <div class="bs-room">
            <div class="bs-wall"></div>
            <div class="bs-glow"></div>
            <div class="bs-winbox" aria-hidden="true">
              <div class="bs-rod"></div>
              <div class="bs-win">${VIEW}${snow}</div>
              <div class="bs-cur l"></div><div class="bs-cur r"></div>
            </div>
            ${cfg.foto ? `<figure class="bs-photo"><img src="${esc(cfg.foto)}" alt="${esc(cfg.fotoText || 'Wir zwei')}" draggable="false"></figure>` : ''}
            <div class="bs-tv" role="button" tabindex="-1" aria-label="Fernseher – Film anschauen">
              <span class="bs-tvframe"><span class="bs-screen"><span class="bs-bug" aria-hidden="true">❤ MAUS TV</span></span></span>
            </div>
            <div class="bs-floor"></div>
            <div class="bs-rug"></div>
            <div class="bs-tbox bs-tree">${TREE.body}</div>
            <div class="bs-dim"></div>
            <div class="bs-tbox bs-lights" aria-hidden="true">${TREE.lights}</div>
            <div class="bs-tvshade"></div>
          </div>
          <div class="bs-hall">
            <div class="bs-hwall"><div class="bs-wp"></div><div class="bs-wains"></div><div class="bs-hfl"></div></div>
            <div class="bs-hglow2"></div>
            <div class="bs-hglow"></div>
            <div class="bs-trim"></div>
            <div class="bs-door">
              <div class="bs-leaf l"><div class="bs-glass"></div><div class="bs-pan"></div><div class="bs-hdl"></div></div>
              <div class="bs-leaf r"><div class="bs-glass"></div><div class="bs-pan"></div><div class="bs-hdl"></div><div class="bs-sign">${esc(cfg.schild || 'Psst! Christkind bei der Arbeit ✨')}</div></div>
              <div class="bs-seam"></div><div class="bs-under"></div>
            </div>
            <button class="bs-bell" type="button" aria-label="Glöckchen läuten">${BELL}</button>
          </div>
          <button class="bs-mus" type="button" hidden></button>
          <div class="bs-card" role="status" hidden><b>🎁</b><span></span></div>
          <div class="bs-bar"><span class="bs-hint" aria-live="polite"></span><button class="bs-btn bs-b1" type="button" hidden></button><button class="bs-btn bs-b2" type="button" hidden></button></div>
          <div class="bs-fx" aria-hidden="true"></div>
        </div>`;

      const $ = s => el.querySelector(s);
      const stage = $('.bs-stage'), hall = $('.bs-hall'), bell = $('.bs-bell'), sign = $('.bs-sign');
      const fx = $('.bs-fx'), mus = $('.bs-mus'), hint = $('.bs-hint'), b1 = $('.bs-b1'), b2 = $('.bs-b2');
      const flames = [...el.querySelectorAll('.bs-fl')];
      const setVar = (k, v) => stage.style.setProperty(k, String(v));
      const setHint = s => { hint.textContent = s || ''; };
      const hideBtns = () => { [b1, b2].forEach(b => { b.hidden = true; b.onclick = null; }); };
      function btn(b, label, fn, aria) {
        b.textContent = label;
        b.classList.toggle('bs-ico', !!aria);
        if (aria) b.setAttribute('aria-label', aria); else b.removeAttribute('aria-label');
        b.onclick = fn;
        b.hidden = false;
      }
      function pos(target) {
        const s = stage.getBoundingClientRect(), r = target.getBoundingClientRect();
        return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, w: r.width, h: r.height };
      }

      /* ---- Kerzen ---- */
      function light(n, stagger) {
        let j = 0;
        for (const ci of LIGHT_ORDER.slice(0, n)) {
          const f = flames[ci];
          if (f.classList.contains('on') || f.dataset.p) continue;
          if (!stagger) { f.classList.add('on'); continue; }
          f.dataset.p = '1';
          later(() => { delete f.dataset.p; f.classList.add('on'); }, j++ * stagger);
        }
      }
      const unlight = () => flames.forEach(f => { f.classList.remove('on'); delete f.dataset.p; });

      /* ---- Glitzer ---- */
      function sparks(x, y, n, spread, size) {
        if (reduced) return;
        for (let i = 0; i < n; i++) {
          const s = document.createElement('span');
          s.className = 'bs-spark'; s.textContent = '✦';
          s.style.left = x + 'px'; s.style.top = y + 'px';
          s.style.fontSize = (size || 8 + Math.random() * 8).toFixed(1) + 'px';
          fx.appendChild(s);
          const a = Math.random() * Math.PI * 2, d = spread * (.4 + Math.random() * .6);
          const an = s.animate([
            { transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 },
            { transform: `translate(calc(-50% + ${f1(Math.cos(a) * d)}px), calc(-50% + ${f1(Math.sin(a) * d + 10)}px)) scale(1)`, opacity: 0 }
          ], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' });
          an.onfinish = () => s.remove();
        }
      }
      /* ---- Spieluhr ---- */
      function musUI() {
        const on = snd.playing;
        mus.textContent = on ? '♫\uFE0E' : '♪\uFE0E';
        mus.classList.toggle('on', on);
        mus.classList.toggle('invite', !on && !musTouched && phase === 'room');
        mus.setAttribute('aria-label', on ? 'Spieluhr anhalten' : 'Spieluhr aufziehen');
      }
      // Die Spieluhr läuft nicht ab, solange der Film läuft (zwischen Ticket und Abspann). Hat sie sie selbst
      // angehalten (♪), bleibt sie aus.
      const filmWants = () => !!film && zoomed && (p => p >= 1 && p < film.pages - 1)(film.page());
      function startMusic() {
        if (!alive) return;
        snd.musicPlay(() => {
          if (!alive) return;
          musUI();
          if (filmWants() && !musOff) windUp();
        }, filmWants);
        musUI();
      }
      function windUp() { snd.ratchet(); later(startMusic, 650); }
      function filmMusic() { if (!snd.playing && !musOff) { getAC(); playback(); windUp(); } }
      mus.addEventListener('click', () => {
        musTouched = true;
        if (snd.playing) { snd.musicStop(); musOff = true; musUI(); return; }
        musOff = false;
        getAC(); playback();
        snd.ratchet();
        mus.classList.remove('invite');
        later(startMusic, 650);
      });

      /* ---- Glöckchen & Bewegungssensor ---- */
      const motionOK = !!(ctx.motion && ctx.motion.supported) && matchMedia('(pointer: coarse)').matches;
      const motionReady = () => motionOK && (!ctx.motion.needsPermission || ctx.motion.granted);
      function startShake() { if (!offShake && motionOK) offShake = ctx.motion.onShake(i => { if (i > .4) ring(); }); }
      function stopShake() { if (offShake) { offShake(); offShake = null; } }
      async function askMotion() {
        getAC(); playback();
        b1.hidden = true;
        const ok = await ctx.motion.request();
        if (!alive || phase !== 'hall') return;
        if (ok) { startShake(); setHint('Jetzt kräftig schütteln! 📱'); }
        else setHint('Dann einfach aufs Glöckchen tippen 🔔');
      }
      function hallUI() {
        hideBtns();
        setHint(offShake ? 'Läute das Glöckchen 🔔 – tippen oder schütteln' : 'Tipp aufs Glöckchen 🔔');
        if (motionOK && !offShake && ctx.motion.needsPermission && !ctx.motion.granted) btn(b1, '📱 Schütteln', askMotion);
      }

      function ring() {
        if (phase !== 'hall' || !alive) return;
        const t = performance.now();
        if (t - lastRing < 550) return;
        lastRing = t;
        playback();
        snd.ring();
        bell.classList.remove('bs-nudge', 'bs-ring'); void bell.offsetWidth; bell.classList.add('bs-ring');
        sign.classList.remove('bs-swing'); void sign.offsetWidth; sign.classList.add('bs-swing');
        const p = pos(bell.querySelector('svg'));
        sparks(p.x, p.y + p.h * .3, 7, p.w * .9);
        rings++;
        light(Math.min(CANDLES.length, Math.ceil(CANDLES.length * rings / 3)), reduced ? 0 : 120);
        setVar('--lit', (rings / 3 * .9).toFixed(2));
        setVar('--glow', (.12 + rings / 3 * .88).toFixed(2));
        if (rings === 1) setHint('Hörst du? Da drin rührt sich was … ✨');
        else if (rings === 2) setHint('Noch einmal läuten! 🔔');
        else { stage.classList.add('bs-star'); setHint('Psst … die Tür geht auf'); openDoor(); }
      }
      bell.addEventListener('click', () => { getAC(); ring(); });

      /* ---- Tür auf, rein ins Wohnzimmer ---- */
      function openDoor() {
        phase = 'opening';
        bell.disabled = true;
        hideBtns();
        stopShake();
        later(() => {
          setVar('--lit', 1);
          stage.classList.add('bs-open');
          snd.whoosh(); snd.sparkle();
          later(startMusic, 650);
        }, reduced ? 300 : 1000);
        later(() => stage.classList.add('bs-in'), reduced ? 700 : 2300);
        later(() => {
          hall.hidden = true;
          if (reduced) arrive(); else christkind();
        }, reduced ? 1400 : 3900);
      }

      // das Christkind fliegt von der Spitze beim Fenster hinaus
      function christkind() {
        setHint('Da fliegt’s davon, das Christkind ✨');
        const s0 = pos($('.bs-anchor')), w = pos($('.bs-win'));
        const W = stage.clientWidth, H = stage.clientHeight;
        const P = [[s0.x, s0.y], [s0.x + W * .14, s0.y - H * .24], [w.x + W * .2, w.y - H * .16], [w.x, w.y - w.h * .08]];
        const ck = document.createElement('div');
        ck.className = 'bs-ck';
        fx.appendChild(ck);
        snd.sparkle(true);
        const dur = 2600, t0 = performance.now();
        let lastSpark = 0;
        const step = now => {
          if (!alive) return;
          const u = Math.min(1, (now - t0) / dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, q = 1 - e;
          const bz = k => q * q * q * P[0][k] + 3 * q * q * e * P[1][k] + 3 * q * e * e * P[2][k] + e * e * e * P[3][k];
          const x = bz(0), y = bz(1), sc = u > .8 ? 1 - (u - .8) / .2 * .85 : Math.min(1, u * 6);
          ck.style.transform = `translate(${f1(x)}px, ${f1(y)}px) scale(${sc.toFixed(3)})`;
          ck.style.opacity = u > .92 ? ((1 - u) / .08).toFixed(3) : '1';
          if (now - lastSpark > 45 && u < .95) { lastSpark = now; sparks(x, y, 1, 14, 6 + Math.random() * 5); }
          if (u < 1) raf = requestAnimationFrame(step);
          else { ck.remove(); arrive(); }
        };
        raf = requestAnimationFrame(step);
      }

      /* ---- Im Wohnzimmer: Geschenke, Stern, Kugeln ---- */
      const GREET = 'Frohe Weihnachten, Maus ❤️';
      const TIPS = {
        gift: 'Unterm Baum liegt was für dich 🎁',   // kurz halten: die Leiste soll einzeilig bleiben
        star: 'Und der Stern? Tipp ihn mal an ✨',
        orn: 'Die Kugeln hängen locker … 😉',
        tv: 'Im Fernseher läuft was … 📺'
      };
      const OOPS = ['Hoppla! 😅', 'Ups – die war locker 🙈', 'Pling! 🔔', 'Nicht alle runterwerfen, Maus! 😄', 'Huch! 😳', 'Na sowas … 😇'];
      const GTXT = Array.isArray(cfg.geschenke) && cfg.geschenke.length ? cfg.geschenke : [
        'Psst … das bekommst du, wenn wir uns das nächste Mal sehen ❤️',
        'Das hier auch – das packen wir beim nächsten Wiedersehen gemeinsam aus ✨',
        'Und das kleine? Gibt’s auch beim nächsten Mal – gegen ein Bussi 😘'
      ];
      const tsvg = $('.bs-tree svg'), ornG = tsvg.querySelector('.bs-orns'), frontG = tsvg.querySelector('.bs-front');
      const gifts = [...tsvg.querySelectorAll('.bs-gift')];
      const card = $('.bs-card');
      const ORN = BALLS.map(([x, y, k], i) => {
        const g = tsvg.querySelector(`.bs-orn[data-o="${i}"]`);
        return { i, k, x0: x, y0: y, x, y, vx: 0, vy: 0, a: 0, t: 0, ph: 0, floor: 0, mode: 'hang', el: g, thr: g.querySelector('.bs-thr') };
      });
      const found = new Set();
      let tipI = -1, hintUntil = 0, flashT = 0, cardT = 0, twT = 0, wigI = 0, drops = 0, lifted = false, ornRaf = 0, lastT = 0;

      function baseHint() {
        const open = Object.keys(TIPS).filter(k => !found.has(k));
        if (!open.length || tipI < 0) return GREET;
        const list = [...open.map(k => TIPS[k]), GREET];
        return list[tipI % list.length];
      }
      function flash(s, ms) {
        setHint(s);
        hintUntil = performance.now() + (ms || 2600);
        clearTimeout(flashT); timers.delete(flashT);
        flashT = later(() => { hintUntil = 0; setHint(baseHint()); }, ms || 2600);
      }
      function tipLoop() {
        if (phase !== 'room') return;
        tipI++;
        if (performance.now() >= hintUntil && !zoomed) setHint(baseHint());
        if (Object.keys(TIPS).some(k => !found.has(k))) later(tipLoop, 4500);
      }
      // ab und zu wackelt ein noch zugeklebtes Geschenk
      function wigLoop() {
        if (phase !== 'room') return;
        const shut = gifts.filter(g => !g.classList.contains('open'));
        if (!shut.length) return;
        const g = shut[wigI++ % shut.length];
        g.classList.remove('bs-wig'); void g.getBoundingClientRect(); g.classList.add('bs-wig');
        later(() => g.classList.remove('bs-wig'), 850);
        later(wigLoop, 3200);
      }

      // Geschenk auf: Deckel springt hoch, Licht kommt raus, Kärtchen erzählt den Rest
      function openGift(i) {
        const g = gifts[i];
        found.add('gift');
        if (!g.classList.contains('open')) {
          g.classList.remove('bs-wig');
          g.classList.add('open');
          getAC(); playback();
          snd.pop();
          const p = pos(g.querySelector('rect'));
          later(() => sparks(p.x, p.y - p.h / 2, 12, p.w * .9), 120);
        }
        showCard(i);
      }
      function showCard(i) {
        card.querySelector('span').textContent = GTXT[i % GTXT.length];
        card.hidden = false;
        card.classList.remove('bs-pop'); void card.offsetWidth; card.classList.add('bs-pop');
        const S = stage.getBoundingClientRect(), r = gifts[i].querySelector('rect').getBoundingClientRect();
        const cw = card.offsetWidth, ch = card.offsetHeight, cx = r.left - S.left + r.width / 2;
        const left = clamp(cx - cw / 2, 8, S.width - cw - 8);
        card.style.left = left.toFixed(0) + 'px';
        card.style.top = Math.max(8, r.top - S.top - ch - 30).toFixed(0) + 'px';
        card.style.setProperty('--ax', clamp(cx - left, 22, cw - 22).toFixed(0) + 'px');
        clearTimeout(cardT); timers.delete(cardT);
        cardT = later(hideCard, 9000);
      }
      function hideCard() { card.hidden = true; }

      // Stern: dreht sich, leuchtet auf, Goldregen über den Baum
      function twinkleStar() {
        found.add('star');
        getAC(); playback();
        snd.twinkle();
        stage.classList.remove('bs-twinkle'); void stage.offsetWidth; stage.classList.add('bs-twinkle');
        clearTimeout(twT); timers.delete(twT);
        twT = later(() => stage.classList.remove('bs-twinkle'), 1400);
        flash('Wünsch dir was! ✨', 3400);
        if (reduced) return;
        const a = pos($('.bs-anchor')), H = tsvg.getBoundingClientRect().height;
        sparks(a.x, a.y, 12, H * .12);
        for (let i = 0; i < 60; i++) {
          const s = document.createElement('span');
          s.className = 'bs-spark bs-glit';
          s.textContent = Math.random() < .65 ? '✦' : '•';
          s.style.left = a.x + 'px'; s.style.top = a.y + 'px';
          s.style.fontSize = (7 + Math.random() * 7).toFixed(1) + 'px';
          fx.appendChild(s);
          const dy = H * (.3 + Math.random() * .65), dx = (Math.random() * 2 - 1) * dy * .46;
          const an = s.animate([
            { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 },
            { transform: `translate(calc(-50% + ${f1(dx * .15)}px), calc(-50% + ${f1(dy * .08)}px)) scale(1.1)`, opacity: 1, offset: .1 },
            { transform: `translate(calc(-50% + ${f1(dx * .7)}px), calc(-50% + ${f1(dy * .6)}px)) scale(.9)`, opacity: 1, offset: .65 },
            { transform: `translate(calc(-50% + ${f1(dx)}px), calc(-50% + ${f1(dy)}px)) scale(.6)`, opacity: 0 }
          ], { duration: 1700 + Math.random() * 1100, delay: Math.random() * 350, easing: 'cubic-bezier(.3,.3,.6,1)', fill: 'backwards' });
          an.onfinish = () => s.remove();
        }
      }

      // Kugeln: runterfallen, hüpfen, rollen – am Boden antippen, dann schweben sie zurück
      const setT = o => o.el.setAttribute('transform', `translate(${f1(o.x)} ${f1(o.y)})${o.a ? ` rotate(${f1(o.a)})` : ''}`);
      const hanging = () => ORN.filter(o => o.mode === 'hang').length;
      function hang(o) {
        o.mode = 'hang'; o.x = o.x0; o.y = o.y0; o.a = 0; o.vx = o.vy = 0;
        setT(o);
        o.thr.style.visibility = '';
        ornG.appendChild(o.el);
      }
      function drop(o) {
        found.add('orn');
        getAC(); playback();
        snd.tick();
        o.thr.style.visibility = 'hidden';
        frontG.appendChild(o.el);
        o.floor = 297 + Math.random() * 4;   // vor den Geschenken, knapp über der Leiste
        drops++;
        if (reduced) { o.mode = 'rest'; o.y = o.floor; setT(o); snd.pling(.7, o.k === 'g'); }
        else {
          o.mode = 'fall'; o.t = 0; o.ph = Math.random() * 6;
          o.vy = o.k === 's' ? 10 : -55; o.vx = (Math.random() - .5) * 50;
          kick();
        }
        if (!hanging()) flash('Jetzt ist der Baum ganz nackt 😅', 4000);
        else if (drops === 4 && !lifted) flash('Antippen – und sie hängen wieder 😉', 4200);
        else flash(OOPS[(drops - 1) % OOPS.length], 2200);
      }
      function lift(o) {
        lifted = true;
        snd.up();
        const p = pos(o.el.querySelector('.bs-ornb'));
        sparks(p.x, p.y, 6, 22, 7);
        if (reduced) { hang(o); return; }
        o.mode = 'lift'; o.t = performance.now(); o.lx = o.x; o.ly = o.y; o.la = o.a;
        kick();
      }
      function kick() { if (!ornRaf) { lastT = performance.now(); ornRaf = requestAnimationFrame(physics); } }
      function physics(now) {
        ornRaf = 0;
        if (!alive) return;
        const dt = Math.min(.033, (now - lastT) / 1000);
        lastT = now;
        let busy = false;
        for (const o of ORN) {
          if (o.mode === 'fall' && o.k === 's') {   // Strohstern segelt wie ein Blatt
            busy = true;
            o.t += dt;
            o.vy += (95 - o.vy) * Math.min(1, dt * 2.5);
            o.y += o.vy * dt;
            o.x += Math.cos(o.t * 3.4 + o.ph) * 32 * dt;
            o.a = Math.sin(o.t * 3.4 + o.ph) * 38;
            if (o.y >= o.floor) { o.y = o.floor; o.mode = 'rest'; snd.tick(1500, .12); }
          } else if (o.mode === 'fall') {           // Glaskugel fällt und hüpft
            busy = true;
            o.vy += 950 * dt; o.y += o.vy * dt; o.x += o.vx * dt;
            if (o.y >= o.floor && o.vy > 0) {
              o.y = o.floor;
              if (o.vy > 60) {
                snd.pling(Math.min(1, o.vy / 380), o.k === 'g');
                o.vy *= -.42;
                o.vx = o.vx * .7 + (Math.random() - .5) * 40;
              } else { o.vy = 0; o.mode = 'roll'; }
            }
            if (o.x < 8 || o.x > 232) { o.x = clamp(o.x, 8, 232); o.vx *= -.5; }
          } else if (o.mode === 'roll') {
            busy = true;
            o.x += o.vx * dt;
            o.vx *= Math.pow(.08, dt);
            if (o.x < 8 || o.x > 232) { o.x = clamp(o.x, 8, 232); o.vx *= -.5; }
            if (Math.abs(o.vx) < 3) o.mode = 'rest';
          } else if (o.mode === 'lift') {
            const u = Math.min(1, (now - o.t) / 800), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
            o.x = o.lx + (o.x0 - o.lx) * e;
            o.y = o.ly + (o.y0 - o.ly) * e - Math.sin(u * Math.PI) * 26;
            o.a = o.la * (1 - e);
            if (u >= 1) { hang(o); continue; }
            busy = true;
          } else continue;
          setT(o);
        }
        if (busy) ornRaf = requestAnimationFrame(physics);
      }

      // Tippen im Baum: was liegt am nächsten am Finger? Stern vor Kugel vor Geschenk
      function treePick(e, hit) {
        const r = tsvg.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width * 240, y = (e.clientY - r.top) / r.height * 300;
        if (Math.hypot(x - 120, y - 17) < 20) { twinkleStar(); return 'star'; }
        let best = null, bd = 11;
        for (const o of ORN) {
          if (o.mode === 'fall' || o.mode === 'lift') continue;
          const d = Math.hypot(x - o.x, y - o.y);
          if (d < bd) { bd = d; best = o; }
        }
        if (best) { if (best.mode === 'hang') drop(best); else { best.mode = 'rest'; lift(best); } return 'orn'; }
        const g = hit.closest('.bs-gift');
        if (g) { openGift(+g.dataset.g); return 'gift'; }
        return null;
      }
      // Fernseher: die Kamera fährt auf den Bildschirm, bis er fast die ganze Bühne füllt.
      // Darin läuft der Film (shy-film.js). Er wird in der Größe des herangezoomten Bildschirms gesetzt und
      // um 1/Zoom verkleinert, damit er nach dem Zoom gestochen scharf ist. Ist der Bildschirm auch
      // herangezoomt schmaler als FILM_MIN (am Handy), geht der Film danach über die ganze Bühne.
      const tv = $('.bs-tv'), screen = $('.bs-screen'), bug = $('.bs-bug');
      const PROG = 'Ein kleiner Film für dich 🎬', FILM_MIN = 560;
      let zoomed = false, zoomT = 0, ovlT = 0, film = null, ovl = null;
      function zoomScale() {   // Layout-Maße (offset*) – stimmen auch, wenn gerade noch rausgezoomt wird
        const W = stage.clientWidth, H = stage.clientHeight, bar = Math.round(H * .03) + 50;
        const tw = tv.offsetWidth, th = tv.offsetHeight;
        return { W, H, bar, tw, th, s: Math.min(W * .94 / tw, (H - bar) * .9 / th) };
      }
      const phoneFilm = () => screen.clientWidth * zoomScale().s < FILM_MIN;
      function sizeFilm() {
        if (!film) return;
        if (ovl) { film.size(stage.clientWidth, stage.clientHeight, 1, { top: 48, l: 48, r: 48 }); return; }
        const z = zoomScale(), sw = screen.clientWidth, sh = screen.clientHeight;
        if (sw && sh) film.size(sw * z.s, sh * z.s, 1 / z.s);
      }
      function loadFilm() {
        const add = f => new Promise((ok, no) => {
          const sc = document.createElement('script');
          sc.src = new URL(f, SELF).href; sc.onload = ok; sc.onerror = no;
          document.head.appendChild(sc);
        });
        return (window.SHY_FIGUREN ? Promise.resolve() : add('shy-figuren.js?v=1'))
          .then(() => window.ShyFilm || add('shy-film.js?v=1'));
      }
      let filmLoading = false;
      function mountFilm() {
        if (film || filmLoading || !alive) return;
        filmLoading = true;
        loadFilm().then(() => {
          filmLoading = false;
          if (!alive || film || !window.ShyFilm) return;
          film = window.ShyFilm.mount(screen, { reduced, audio: () => snd.outs(), onStart: filmMusic });
          bug.hidden = true;
          sizeFilm();
          if (zoomed) { if (phoneFilm()) openFilm(); else film.active(true); }
        }).catch(err => { filmLoading = false; console.error('Film konnte nicht geladen werden', err); });
      }
      function openFilm() {   // Handy: der Film wächst aus dem Bildschirm über die ganze Bühne
        if (ovl || !film || !zoomed) return;
        const sr = stage.getBoundingClientRect(), r = screen.getBoundingClientRect();
        ovl = document.createElement('div');
        ovl.className = 'bs-film';
        ovl.innerHTML = '<button class="bs-fclose" type="button" aria-label="Zurück ins Wohnzimmer">✕</button>';
        ovl.insertBefore(film.root, ovl.firstChild);
        ovl.style.clipPath = `inset(${f1(r.top - sr.top)}px ${f1(sr.right - r.right)}px ${f1(sr.bottom - r.bottom)}px ${f1(r.left - sr.left)}px round 2px)`;
        stage.appendChild(ovl);
        stage.classList.add('bs-filmon');
        sizeFilm();
        void ovl.offsetWidth;
        ovl.classList.add('on');
        ovl.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';
        film.active(true);
      }
      function closeFilm() {
        if (!ovl) return;
        film.active(false);
        screen.appendChild(film.root);
        ovl.remove(); ovl = null;
        stage.classList.remove('bs-filmon');
        sizeFilm();
      }
      function tvAria(on) {
        if (on) { tv.setAttribute('role', 'button'); tv.setAttribute('tabindex', phase === 'room' ? '0' : '-1'); tv.setAttribute('aria-label', 'Fernseher – Film anschauen'); }
        else { tv.removeAttribute('role'); tv.removeAttribute('tabindex'); tv.removeAttribute('aria-label'); }
      }
      function tvZoom(on) {
        if (on === zoomed || (on && phase !== 'room')) return;
        zoomed = on;
        clearTimeout(zoomT); timers.delete(zoomT);
        clearTimeout(ovlT); timers.delete(ovlT);
        if (on) {
          found.add('tv');
          hideCard();
          getAC(); playback();
          const z = zoomScale();
          const cx = tv.offsetLeft + z.tw / 2, cy = tv.offsetTop + z.th / 2;
          setVar('--zs', z.s.toFixed(4));
          setVar('--zx', (z.W / 2 - z.s * cx).toFixed(1) + 'px');
          setVar('--zy', ((z.H - z.bar) / 2 - z.s * cy).toFixed(1) + 'px');
          stage.classList.add('bs-tvo');
          void stage.offsetWidth;
          stage.classList.add('bs-tvz');
          tvAria(false);
          hideBtns();
          setHint(PROG);
          btn(b2, '✕', () => tvZoom(false), 'Zurück ins Wohnzimmer');
          mountFilm();
          if (film) {
            if (filmWants()) filmMusic();   // zurück in einen laufenden Film: die Spieluhr spielt weiter
            sizeFilm();
            if (phoneFilm()) ovlT = later(openFilm, reduced ? 0 : 1000);
            else film.active(true);
          }
        } else {
          closeFilm();
          if (film) film.active(false);
          stage.classList.remove('bs-tvz');
          zoomT = later(() => stage.classList.remove('bs-tvo'), reduced ? 0 : 1150);
          tvAria(true);
          roomUI();
          hintUntil = 0;
          setHint(baseHint());
          try { tv.focus({ preventScroll: true }); } catch {}
        }
      }
      const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
        if (!film) return;
        if (zoomed && !ovl) {
          const z = zoomScale(), cx = tv.offsetLeft + z.tw / 2, cy = tv.offsetTop + z.th / 2;
          setVar('--zs', z.s.toFixed(4)); setVar('--zx', (z.W / 2 - z.s * cx).toFixed(1) + 'px'); setVar('--zy', ((z.H - z.bar) / 2 - z.s * cy).toFixed(1) + 'px');
        }
        sizeFilm();
      }) : null;
      if (ro) ro.observe(stage);
      // Escape geht zurück ins Zimmer (statt das Türchen zu schließen); Leertaste und Pfeile steuern den Film
      const onKeyCap = e => {
        if (!zoomed || !alive) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tvZoom(false); return; }
        if (film && film.key(e)) { e.preventDefault(); e.stopPropagation(); }
      };
      window.addEventListener('keydown', onKeyCap, true);

      stage.addEventListener('click', e => {
        if (phase !== 'room') return;
        if (zoomed) {   // reingezoomt: Tippen neben den Film (außer auf die Knöpfe) geht zurück ins Zimmer
          if (e.target.closest('.bs-bar, .bs-mus')) return;
          if (e.target.closest('.bs-fclose')) { tvZoom(false); return; }
          if (e.target.closest('.bs-film') || (film && film.root.contains(e.target))) return;
          tvZoom(false);
          return;
        }
        if (e.target.closest('.bs-tv')) { tvZoom(true); return; }
        const hit = e.target.closest && e.target.closest('.bs-hit');
        const kind = hit && tsvg.contains(hit) ? treePick(e, hit) : null;
        if (kind !== 'gift') hideCard();
      });
      tv.addEventListener('keydown', e => {
        if (zoomed || phase !== 'room' || e.target !== tv || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault(); e.stopPropagation();
        tvZoom(true);
      });
      stage.addEventListener('keydown', e => {
        if (phase !== 'room' || (e.key !== 'Enter' && e.key !== ' ')) return;
        const hit = e.target.closest && e.target.closest('.bs-hit');
        if (!hit || !tsvg.contains(hit)) return;
        e.preventDefault();
        if (hit.classList.contains('bs-starhit')) { hideCard(); twinkleStar(); }
        else if (hit.closest('.bs-gift')) openGift(+hit.closest('.bs-gift').dataset.g);
      });
      const roomHits = [...tsvg.querySelectorAll('.bs-gift .bs-hit, .bs-starhit')];

      function roomUI() {
        hideBtns();
        setHint(GREET);
        btn(b2, '🔔', replay, 'Nochmal läuten');
      }
      function arrive() {
        phase = 'room';
        stage.classList.add('bs-done');
        mus.hidden = false;
        musUI();
        roomUI();
        roomHits.forEach(h => h.setAttribute('tabindex', '0'));
        if (!zoomed) tv.setAttribute('tabindex', '0');
        mountFilm();
        tipI = -1;
        later(tipLoop, 4500);
        later(wigLoop, 1800);
        if (!st.opened) { st.opened = true; ctx.save && ctx.save(); ctx.repaintDoor && ctx.repaintDoor(); }
      }

      function replay() {
        timers.forEach(clearTimeout); timers.clear();
        cancelAnimationFrame(raf);
        cancelAnimationFrame(ornRaf); ornRaf = 0;
        snd.musicStop();
        fx.textContent = '';
        hideCard();
        closeFilm();
        if (film) film.active(false);
        zoomed = false;
        stage.classList.remove('bs-tvz', 'bs-tvo');
        phase = 'hall';
        tvAria(true);
        ORN.forEach(hang);
        gifts.forEach(g => g.classList.remove('open', 'bs-wig'));
        roomHits.forEach(h => h.setAttribute('tabindex', '-1'));
        hintUntil = 0;
        stage.classList.add('bs-snap');
        stage.classList.remove('bs-open', 'bs-in', 'bs-done', 'bs-star', 'bs-twinkle');
        unlight();
        setVar('--lit', 0); setVar('--glow', .12);
        hall.hidden = false;
        void stage.offsetWidth;
        stage.classList.remove('bs-snap');
        phase = 'hall'; rings = 0; lastRing = 0;
        bell.disabled = false;
        bell.classList.add('bs-nudge');
        mus.hidden = true;
        if (motionReady()) startShake();
        hallUI();
      }

      /* ---- Start ---- */
      if (st.opened) {   // schon einmal drin gewesen: gleich ins warme Wohnzimmer
        stage.classList.add('bs-snap', 'bs-open', 'bs-in', 'bs-star');
        hall.hidden = true;
        light(CANDLES.length, 0);
        setVar('--lit', 1); setVar('--glow', 1);
        void stage.offsetWidth;
        stage.classList.remove('bs-snap');
        arrive();
      } else {
        bell.classList.add('bs-nudge');
        if (motionReady()) startShake();
        hallUI();
      }

      return () => {
        alive = false;
        timers.forEach(clearTimeout); timers.clear();
        cancelAnimationFrame(raf);
        cancelAnimationFrame(ornRaf);
        snd.musicStop();
        window.removeEventListener('keydown', onKeyCap, true);
        if (ro) ro.disconnect();
        if (film) film.destroy();
        stopShake();
      };
    }
  });
})();
