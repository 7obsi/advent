/* =====================================================================
   Türchen-Baustein „kaffeehaus“ – ein Tisch für zwei im Wiener Kaffeehaus.
   Der Herr Ober nimmt die Bestellung auf: erst Kaffee, dann Mehlspeise.
   Was sie wählt, landet auf dem Marmortischerl, und am Ende gibt's einen
   Bon, der am selben Tag im echten Kaffeehaus eingelöst wird.
   Bezahlt wird in Bussis 😘
   cfg: {
     date: "Montag, 21. Dezember 2026",
     where: "…",      // welches Kaffeehaus (oder „verrat ich noch nicht“)
     after: "…",      // was danach kommt
     evening: "…",    // und am Abend
     coffees: [{ k, name, desc, price, say }],   // optional, sonst die Standardkarte
     cakes:   [{ k, name, desc, price, say }]
   }
   Gespeichert: coffee, cake, done
   ===================================================================== */
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const bussi = n => `${n} ${n === 1 ? 'Bussi' : 'Bussis'}`;

  const COFFEES = [
    { k: 'melange', name: 'Wiener Melange', desc: 'Mocca mit Milch und Milchschaum', price: 1,
      say: 'Eine Melange, sehr wohl. Die Klassikerin – passt zur gnä’ Frau.' },
    { k: 'einspaenner', name: 'Einspänner', desc: 'Mocca im Glas mit Schlagobers', price: 2,
      say: 'Ein Einspänner! Im Glas, mit an Berg Schlagobers. Sie kennen sich aus.' },
    { k: 'verlaengerter', name: 'Verlängerter', desc: 'Mocca, mit heißem Wasser verlängert', price: 1,
      say: 'Ein Verlängerter, kommt sofort. Also … sofort im Wiener Sinn.' },
    { k: 'kapuziner', name: 'Kapuziner', desc: 'Mocca mit einem Schuss Obers', price: 1,
      say: 'Ein Kapuziner – braun wie a Mönchskutte. Sehr gute Wahl.' },
    { k: 'schoko', name: 'Heiße Schokolade', desc: 'mit Schlagobers', price: 2,
      say: 'Kaa Kaffee? Na guat … weil Sie’s san. Mit Schlag, versteht sich.' }
  ];
  const CAKES = [
    { k: 'sacher', name: 'Sachertorte', desc: 'mit Schlag, eh klar', price: 3,
      say: 'Sachertorte mit Schlag. Ohne Schlag wär’s ja a Beleidigung.' },
    { k: 'apfel', name: 'Apfelstrudel', desc: 'warm, mit Vanillesauce', price: 2,
      say: 'Apfelstrudel, warm, mit Vanillesauce. Hausgemacht, wie si’s g’hört.' },
    { k: 'topfen', name: 'Topfenstrudel', desc: 'mit Rosinen', price: 2,
      say: 'Topfenstrudel! Da bestellt a Kennerin.' },
    { k: 'kardinal', name: 'Kardinalschnitte', desc: 'Biskuit und Baiser', price: 2,
      say: 'Kardinalschnitte – leicht wie a Wolkerl. Sehr fein.' },
    { k: 'gugelhupf', name: 'Marmorgugelhupf', desc: 'wie bei der Oma', price: 1,
      say: 'A Gugelhupf, wie bei der Oma. Sehr wohl.' }
  ];
  const HELLO = 'Grüß Gott, gnä’ Frau! A Tischerl für zwei, sehr wohl. Was darf’s sein?';
  const ASK_CAKE = 'Und dazu a Mehlspeis’? Ohne Mehlspeis’ lass i Sie ned geh’n.';
  const DONE = 'Sehr wohl. Kommt sofort – in Kaffeehaus-Zeit. Ihr Bon, gnä’ Frau!';
  const BACK = 'Ah, die gnä’ Frau! Ihr Bon liegt schon bereit.';
  const AGAIN = 'Bestellung ändern? Selbstverständlich. Also: Was darf’s sein?';

  /* ---------- Bilder (Seitenansicht, Fuß bei y = 0) ---------- */
  function drinkSvg(k) {
    if (k === 'einspaenner') {   // im Glas mit Henkel, unten Mocca, oben ein Berg Schlag
      return `
        <path d="M17 -46 q11 1 10 13 q-1 10 -10 9" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2.6"/>
        <rect x="-15" y="-52" width="32" height="51" rx="3" fill="rgba(230,240,255,.22)" stroke="rgba(255,255,255,.8)" stroke-width="1.2"/>
        <rect x="-13.5" y="-30" width="29" height="27.5" rx="2" fill="#2b170d"/>
        <path d="M-14 -30 q-2 -9 6 -11 q2 -9 11 -7 q8 -5 12 4 q6 3 0 14 Z" fill="#fffaf0" stroke="#e9dfcd" stroke-width=".8"/>
        <path d="M-6 -44 q4 -3 8 0" fill="none" stroke="#e9dfcd" stroke-width=".8"/>
        <ellipse cx="1" cy="-1" rx="16" ry="2.4" fill="rgba(0,0,0,.18)"/>`;
    }
    const top = { melange: '#c89b6d', verlaengerter: '#3b2314', kapuziner: '#6b4226', schoko: '#5a3220' }[k] || '#6b4226';
    const crown = k === 'melange'
      ? `<path d="M-18 -33 q18 -10 36 0 q-18 5 -36 0Z" fill="#fbf3e6"/><path d="M-4 -35 q4 -3 4 0 q0 -3 4 0 q0 3 -4 5 q-4 -2 -4 -5Z" fill="#a7774c" opacity=".75"/>`
      : k === 'schoko'
        ? `<path d="M-15 -34 q-2 -8 6 -9 q3 -8 10 -5 q8 -3 10 4 q6 2 3 10 Z" fill="#fffaf0" stroke="#e9dfcd" stroke-width=".8"/>`
        : k === 'kapuziner'
          ? `<path d="M-8 -35 q8 -6 16 0 q-8 3 -16 0Z" fill="#f3e6d2"/>`
          : `<ellipse cx="0" cy="-33.5" rx="14" ry="2.4" fill="none" stroke="#8a5a32" stroke-width="1.4" opacity=".8"/>`;
    return `
      <ellipse cx="0" cy="0" rx="30" ry="6.5" fill="#fffdf8" stroke="#d9d2c7" stroke-width="1"/>
      <ellipse cx="0" cy="-.5" rx="18" ry="3.4" fill="#efe8dc"/>
      <path d="M18 -28 q12 1 9 12 q-3 6 -11 4" fill="none" stroke="#d9d2c7" stroke-width="5"/>
      <path d="M18 -28 q12 1 9 12 q-3 6 -11 4" fill="none" stroke="#fffaf2" stroke-width="3"/>
      <path d="M-20 -34 L20 -34 Q19 -7 10 -2 L-10 -2 Q-19 -7 -20 -34 Z" fill="#fffaf2" stroke="#d9d2c7" stroke-width="1"/>
      <path d="M-17 -27 Q-15 -9 -8 -5" fill="none" stroke="#fff" stroke-width="2.4" opacity=".9"/>
      <ellipse cx="0" cy="-34" rx="20" ry="5" fill="${top}" stroke="#c9a24a" stroke-width="1.1"/>
      ${crown}`;
  }
  function waterSvg() {
    return `
      <rect x="-8" y="-38" width="16" height="37" rx="2" fill="rgba(210,230,255,.2)" stroke="rgba(255,255,255,.8)" stroke-width="1"/>
      <rect x="-7" y="-27" width="14" height="25" rx="1.5" fill="rgba(170,210,245,.35)"/>
      <path d="M-5 -34 v24" stroke="rgba(255,255,255,.7)" stroke-width="1.4"/>`;
  }
  function cakeSvg(k) {
    const plate = `<ellipse cx="0" cy="0" rx="38" ry="8" fill="#fffdf8" stroke="#d9d2c7" stroke-width="1"/><ellipse cx="0" cy="-.6" rx="26" ry="4.6" fill="#f1ebe1"/>
      <path d="M24 -3 l14 -6" stroke="#b9b9bd" stroke-width="2" stroke-linecap="round"/>`;
    const schlag = (x, y) => `<path d="M${x - 9} ${y} q-2 -7 4 -8 q2 -7 8 -5 q6 -2 7 4 q4 3 0 9 Z" fill="#fffaf0" stroke="#e9dfcd" stroke-width=".8"/>`;
    const sugar = (x0, x1, y) => { let s = ''; for (let x = x0; x <= x1; x += 4) s += `<circle cx="${x + (Math.abs(x) % 3)}" cy="${y + (Math.abs(x) % 2)}" r=".9" fill="#fff"/>`; return s; };
    if (k === 'sacher') {
      return `${plate}
        <path d="M-22 -3 L8 -3 L8 -24 L-22 -24 Z" fill="#3d1f12"/>
        <rect x="-22" y="-14.5" width="30" height="1.8" fill="#e09a3a"/>
        <path d="M-22 -24 L8 -24 L18 -29 L-12 -29 Z" fill="#2a120a"/>
        <path d="M8 -3 L18 -8 L18 -29 L8 -24 Z" fill="#26100a"/>
        <path d="M-20 -26.5 L4 -26.5" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/>
        ${schlag(-30, -2)}`;
    }
    if (k === 'apfel' || k === 'topfen') {
      const fill = k === 'apfel' ? '#e8c66f' : '#fbf3dc';
      const dots = k === 'apfel' ? '' : '<circle cx="-6" cy="-12" r="1.2" fill="#6b3a1e"/><circle cx="3" cy="-9" r="1.2" fill="#6b3a1e"/><circle cx="-1" cy="-16" r="1.1" fill="#6b3a1e"/>';
      const sauce = k === 'apfel' ? '<ellipse cx="-4" cy="-1.5" rx="22" ry="3.6" fill="#f7dc8a"/>' : '';
      return `${plate}${sauce}
        <rect x="-20" y="-25" width="34" height="22" rx="10" fill="#d9a35a" stroke="#b9823e" stroke-width="1"/>
        <ellipse cx="-3" cy="-14" rx="13" ry="7.5" fill="${fill}"/>
        <path d="M-12 -14 q3 -6 9 -4 q6 2 3 7 q-3 4 -8 1" fill="none" stroke="#c08a45" stroke-width="1.2"/>
        ${dots}${sugar(-18, 12, -26)}`;
    }
    if (k === 'kardinal') {
      return `${plate}
        <rect x="-22" y="-26" width="38" height="23" rx="3" fill="#f7ecd6"/>
        <rect x="-22" y="-20" width="38" height="5" fill="#f2c75a"/>
        <rect x="-22" y="-10" width="38" height="5" fill="#f2c75a"/>
        <path d="M-22 -26 q19 -5 38 0" fill="#f7ecd6"/>
        ${sugar(-20, 14, -27)}`;
    }
    return `${plate}
      <path d="M-20 -3 L-14 -30 Q-4 -34 6 -30 L12 -3 Z" fill="#e9c27a" stroke="#c99a4a" stroke-width="1"/>
      <path d="M-12 -24 q6 4 3 10 q-3 6 4 10" fill="none" stroke="#6b3a1e" stroke-width="3.2" opacity=".85"/>
      <path d="M-14 -30 q4 -3 6 0 q4 -3 6 0 q4 -3 6 0 q4 -3 2 0" fill="none" stroke="#c99a4a" stroke-width="1.2"/>
      ${sugar(-14, 6, -32)}`;
  }

  function sceneSvg() {
    let snow = '';
    for (let i = 0; i < 14; i++) {
      const x = 36 + (i * 37) % 70, d = ((i * 0.73) % 4).toFixed(2);
      snow += `<circle class="kh-snow" style="animation-delay:-${d}s" cx="${x}" cy="30" r="${1 + (i % 3) * .4}" fill="#fff"/>`;
    }
    let veins = '';
    for (const p of ['M60 205 q50 -10 90 8 t80 -4', 'M150 222 q40 -12 90 -2 t70 6', 'M230 188 q30 8 60 -2']) {
      veins += `<path d="${p}" fill="none" stroke="rgba(140,130,120,.28)" stroke-width="1"/>`;
    }
    return `
      <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id="kh-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2a1c"/><stop offset="1" stop-color="#2a170f"/></linearGradient>
          <radialGradient id="kh-lamp" cx=".55" cy="0" r=".85"><stop offset="0" stop-color="rgba(255,214,150,.42)"/><stop offset="1" stop-color="rgba(255,214,150,0)"/></radialGradient>
          <radialGradient id="kh-marble" cx=".42" cy=".35" r=".75"><stop offset="0" stop-color="#fdfbf7"/><stop offset="1" stop-color="#e2dbd0"/></radialGradient>
          <linearGradient id="kh-silver" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8d8dc"/><stop offset=".45" stop-color="#f7f7f9"/><stop offset="1" stop-color="#a9a9ae"/></linearGradient>
          <linearGradient id="kh-win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6e6f4"/><stop offset="1" stop-color="#9fbcd8"/></linearGradient>
          <clipPath id="kh-winclip"><path d="M30 112 V52 a40 40 0 0 1 80 0 V112 Z"/></clipPath>
        </defs>
        <rect width="400" height="250" fill="url(#kh-wall)"/>
        <rect y="118" width="400" height="132" fill="#341c12"/>
        <g fill="none" stroke="rgba(0,0,0,.28)" stroke-width="2">
          <rect x="12" y="128" width="86" height="60" rx="3"/><rect x="110" y="128" width="86" height="60" rx="3"/>
          <rect x="208" y="128" width="86" height="60" rx="3"/><rect x="306" y="128" width="86" height="60" rx="3"/>
        </g>
        <g clip-path="url(#kh-winclip)">
          <rect x="30" y="10" width="80" height="102" fill="url(#kh-win)"/>
          ${snow}
        </g>
        <path d="M30 112 V52 a40 40 0 0 1 80 0 V112 Z M70 12 V112 M30 70 H110" fill="none" stroke="#5b3523" stroke-width="4"/>
        <g transform="translate(300 18)">
          <rect x="-40" y="0" width="80" height="94" rx="6" fill="#1d120c" stroke="#b08a3c" stroke-width="3"/>
          <rect x="-34" y="6" width="68" height="82" rx="4" fill="#5a4636"/>
          <ellipse cx="-6" cy="38" rx="30" ry="24" fill="rgba(255,225,180,.16)"/>
          <path d="M-26 40 L4 10 M-18 52 L18 16 M-4 70 L24 42" stroke="rgba(255,255,255,.16)" stroke-width="5" stroke-linecap="round"/>
        </g>
        <path d="M200 0 V22" stroke="#6b4a2a" stroke-width="2"/>
        <path d="M184 22 h32 l-6 14 h-20 Z" fill="#e9c27a"/>
        <circle cx="200" cy="38" r="5" fill="#fff6dc"/>
        <rect width="400" height="250" fill="url(#kh-lamp)"/>
        <rect x="0" y="112" width="400" height="50" rx="14" fill="#7a1f2a"/>
        <g fill="rgba(0,0,0,.25)">${Array.from({ length: 13 }, (_, i) => `<circle cx="${16 + i * 31}" cy="132" r="2"/>`).join('')}</g>
        <ellipse cx="200" cy="207" rx="182" ry="50" fill="#b08a3c"/>
        <ellipse cx="200" cy="203" rx="178" ry="47" fill="url(#kh-marble)"/>
        ${veins}
        <g transform="translate(338 186) rotate(-10)">
          <rect x="-26" y="-16" width="52" height="28" rx="1.5" fill="#efe9dc" stroke="#d6ccb8" stroke-width=".8"/>
          <rect x="-29" y="-19" width="58" height="4" rx="2" fill="#6b4a2a"/>
          <g stroke="#b8ab95" stroke-width="1.2"><path d="M-20 -8 h40"/><path d="M-20 -3 h18"/><path d="M4 -3 h16"/><path d="M-20 2 h18"/><path d="M4 2 h16"/><path d="M-20 7 h18"/></g>
        </g>
        <g class="kh-slot kh-drink" transform="translate(150 214)">
          <g transform="scale(1.4)">
            <ellipse cx="2" cy="-1" rx="44" ry="10" fill="url(#kh-silver)" stroke="#9a9aa0" stroke-width="1"/>
            <g class="kh-put" data-slot="drink"></g>
          </g>
        </g>
        <g class="kh-slot kh-cake" transform="translate(262 222)">
          <g transform="scale(1.4)"><g class="kh-put" data-slot="cake"></g></g>
        </g>
      </svg>`;
  }

  const CSS = `
  .w-kaffeehaus { container: kh / size; user-select: none; -webkit-user-select: none; }
  .w-kaffeehaus .kh-wrap { position: relative; height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 8px; }

  .w-kaffeehaus .kh-ober { display: flex; align-items: center; gap: 10px; }
  .w-kaffeehaus .kh-face {
    flex: none; width: 46px; height: 46px; display: grid; place-items: center; border-radius: 50%;
    font-size: 1.8rem; background: #f1e4c8; box-shadow: 0 4px 12px rgba(0,0,0,.3);
  }
  .w-kaffeehaus .kh-say {
    position: relative; flex: 1; margin: 0; padding: 8px 12px; min-height: 3.1em; border-radius: 14px;
    background: #fbf6ea; color: #3a2a1c; box-shadow: 0 4px 14px rgba(0,0,0,.3);
    font-family: 'Fraunces', serif; font-style: italic; font-size: .95rem; line-height: 1.3;
  }
  .w-kaffeehaus .kh-say::before {
    content: ''; position: absolute; left: -6px; top: 50%; width: 12px; height: 12px; margin-top: -6px;
    background: #fbf6ea; transform: rotate(45deg);
  }

  .w-kaffeehaus .kh-scene {
    position: relative; min-height: 0; overflow: hidden; border-radius: 18px; border: 1px solid var(--line);
    background: linear-gradient(#4a2a1c 0 50%, #341c12 50%);   /* passt an die Ränder der Szene, egal wie hoch das Feld ist */
  }
  .w-kaffeehaus .kh-scene svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .w-kaffeehaus .kh-snow { animation: kh-snow 4s linear infinite; }
  @keyframes kh-snow { from { transform: translate(0, -24px); } to { transform: translate(6px, 92px); } }
  .w-kaffeehaus .kh-put > g { animation: kh-down .55s cubic-bezier(.2,.9,.3,1.2) both; }
  @keyframes kh-down { from { transform: translateY(-26px); opacity: 0; } }
  .w-kaffeehaus .kh-steam path { fill: none; stroke: rgba(255,255,255,.55); stroke-width: 2; stroke-linecap: round; animation: kh-steam 2.6s ease-in-out infinite; opacity: 0; }
  .w-kaffeehaus .kh-steam path:nth-child(2) { animation-delay: .9s; }
  .w-kaffeehaus .kh-steam path:nth-child(3) { animation-delay: 1.7s; }
  @keyframes kh-steam { 0% { opacity: 0; transform: translateY(4px); } 40% { opacity: .8; } 100% { opacity: 0; transform: translateY(-14px); } }
  @media (prefers-reduced-motion: reduce) {
    .w-kaffeehaus .kh-snow, .w-kaffeehaus .kh-steam path, .w-kaffeehaus .kh-put > g, .w-kaffeehaus .kh-bon { animation: none; }
    .w-kaffeehaus .kh-steam path { opacity: .5; }
  }

  /* Karte */
  .w-kaffeehaus .kh-menu {
    padding: 10px 12px 12px; border-radius: 14px; color: #3a2a1c;
    background: #fbf6ea; box-shadow: 0 6px 18px rgba(0,0,0,.35), inset 0 0 0 3px #fbf6ea, inset 0 0 0 4px #c9a96a;
  }
  .w-kaffeehaus .kh-menu-head {
    margin: 0 0 6px; text-align: center; font-family: 'Fraunces', serif; font-weight: 500; letter-spacing: .14em;
    text-transform: uppercase; font-size: .78rem; color: #8a6a3a;
  }
  .w-kaffeehaus .kh-items { display: grid; gap: 3px; }
  .w-kaffeehaus .kh-item {
    display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 8px;
    padding: 6px 8px; border: 0; border-radius: 10px; background: transparent; color: inherit; cursor: pointer; text-align: left;
    font: inherit; transition: background .15s, transform .1s, opacity .2s;
  }
  .w-kaffeehaus .kh-item:active { transform: scale(.98); }
  @media (hover: hover) { .w-kaffeehaus .kh-item:hover { background: rgba(201,169,106,.16); } }
  .w-kaffeehaus .kh-item b { font-family: 'Fraunces', serif; font-weight: 500; font-size: 1rem; }
  .w-kaffeehaus .kh-item small { grid-column: 1; font-size: .74rem; color: #8a7560; }
  .w-kaffeehaus .kh-item i { grid-row: 1 / span 2; grid-column: 2; font-style: normal; font-size: .74rem; color: #8a6a3a; white-space: nowrap; }
  .w-kaffeehaus .kh-item.on { background: #e9dcbd; }
  .w-kaffeehaus .kh-items.locked .kh-item:not(.on) { opacity: .35; pointer-events: none; }
  .w-kaffeehaus .kh-actions { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
  .w-kaffeehaus .kh-btn {
    min-height: 44px; padding: 0 18px; border-radius: 999px; border: 0; cursor: pointer;
    font: 600 .95rem 'Inter', system-ui, sans-serif; color: #10121f;
    background: linear-gradient(135deg, var(--aurora1), var(--aurora2) 55%, var(--aurora3));
    box-shadow: 0 6px 22px rgba(120,160,255,.3); transition: transform .12s;
  }
  .w-kaffeehaus .kh-menu .kh-btn.ghost { background: transparent; color: #6b5440; border: 1px solid #c9a96a; box-shadow: none; }
  .w-kaffeehaus .kh-btn:active { transform: scale(.96); }
  @container kh (max-height: 560px) {
    .w-kaffeehaus .kh-items { grid-template-columns: 1fr 1fr; }
    .w-kaffeehaus .kh-item { grid-template-columns: 1fr; padding: 5px 8px; }
    .w-kaffeehaus .kh-item small, .w-kaffeehaus .kh-item i { display: none; }
    .w-kaffeehaus .kh-item b { font-size: .9rem; }
    .w-kaffeehaus .kh-say { font-size: .85rem; }
  }

  /* Bon */
  .w-kaffeehaus .kh-bonbox {
    position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;
    padding: 12px; background: rgba(12,8,6,.78); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px);
    animation: kh-fade .3s ease both;
  }
  .w-kaffeehaus .kh-bonbox[hidden] { display: none; }
  @keyframes kh-fade { from { opacity: 0; } }
  .w-kaffeehaus .kh-bon {
    position: relative; width: min(100%, 320px); max-height: calc(100% - 70px); overflow: auto; padding: 16px 16px 14px;
    background: #fffdf7; color: #2c241c; box-shadow: 0 14px 40px rgba(0,0,0,.5);
    font: 500 .8rem/1.45 ui-monospace, 'SF Mono', Menlo, 'Courier New', monospace;
    animation: kh-print 1.1s steps(14) both;
  }
  @keyframes kh-print { from { clip-path: inset(0 0 100% 0); transform: translateY(-12px); } to { clip-path: inset(0 0 0 0); } }
  .w-kaffeehaus .kh-bon h3 { margin: 0; text-align: center; font: 700 .92rem/1.3 ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: .08em; }
  .w-kaffeehaus .kh-bon .kh-c { text-align: center; color: #7a6a58; }
  .w-kaffeehaus .kh-bon hr { margin: 8px 0; border: 0; border-top: 1px dashed #b9aa94; }
  .w-kaffeehaus .kh-bon .kh-l { display: flex; justify-content: space-between; gap: 10px; }
  .w-kaffeehaus .kh-bon .kh-l span:last-child { text-align: right; white-space: nowrap; }
  .w-kaffeehaus .kh-bon dl { margin: 0; display: grid; grid-template-columns: auto 1fr; column-gap: 10px; row-gap: 3px; }
  .w-kaffeehaus .kh-bon dt { color: #7a6a58; }
  .w-kaffeehaus .kh-bon dd { margin: 0; }
  .w-kaffeehaus .kh-bon .kh-sum { font-weight: 700; font-size: .9rem; }
  .w-kaffeehaus .kh-bon .kh-thanks { margin-top: 8px; text-align: center; font-family: 'Caveat', cursive; font-size: 1.3rem; font-weight: 700; color: #b0453a; }
  `;

  registerWidget('kaffeehaus', {
    css: CSS,
    icon: '☕',

    build(el, ctx) {
      const cfg = Object.assign({
        date: 'Heute',
        where: 'ein Wiener Kaffeehaus – verrat ich noch nicht 😉',
        after: '',
        evening: ''
      }, ctx.cfg || {});
      const coffees = Array.isArray(cfg.coffees) && cfg.coffees.length ? cfg.coffees : COFFEES;
      const cakes = Array.isArray(cfg.cakes) && cfg.cakes.length ? cfg.cakes : CAKES;
      const find = (list, k) => list.find(x => x.k === k);
      const st = ctx.state;
      const reduced = !!ctx.reduced;
      const audio = () => { try { return ctx.audio && ctx.audio(); } catch { return null; } };

      el.innerHTML = `
        <div class="kh-wrap">
          <div class="kh-ober"><span class="kh-face" aria-hidden="true">🤵‍♂️</span><p class="kh-say" aria-live="polite"></p></div>
          <div class="kh-scene">${sceneSvg()}</div>
          <div class="kh-menu"></div>
          <div class="kh-bonbox" hidden></div>
        </div>`;
      const $ = s => el.querySelector(s);
      const sayEl = $('.kh-say'), menu = $('.kh-menu'), bonbox = $('.kh-bonbox');
      const slot = name => el.querySelector(`.kh-put[data-slot="${name}"]`);

      let alive = true, typing = 0;
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); };

      /* ---- Töne: Porzellan-Klirren und die Glocke an der Theke ---- */
      function tone(a, f, dur, vol, at = 0) {
        if (!a) return;
        const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
        o.connect(g).connect(a.destination);
        o.start(t); o.stop(t + dur + .05);
      }
      const clink = () => { const a = audio(); tone(a, 2900, .14, .05); tone(a, 3720, .1, .03, .01); tone(a, 3100, .12, .03, .09); };
      const bell = () => { const a = audio(); tone(a, 1760, .9, .06); tone(a, 3520, .5, .015); };

      /* ---- Herr Ober spricht (Buchstabe für Buchstabe) ---- */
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

      /* ---- Auf den Tisch stellen ---- */
      function putDrink(k) {
        slot('drink').innerHTML = k ? `<g>
          <g transform="translate(-14 0)">${drinkSvg(k)}
            <g class="kh-steam" transform="translate(0 ${k === 'einspaenner' ? -56 : -40})"><path d="M-6 0 q-3 -5 0 -9 q3 -4 0 -9"/><path d="M0 0 q-3 -5 0 -9 q3 -4 0 -9"/><path d="M6 0 q-3 -5 0 -9 q3 -4 0 -9"/></g>
          </g>
          <g transform="translate(28 -2)">${waterSvg()}</g>
          <path d="M8 3 l14 2" stroke="#b9b9bd" stroke-width="2" stroke-linecap="round"/>
        </g>` : '';
      }
      function putCake(k) {
        slot('cake').innerHTML = k ? `<g>${cakeSvg(k)}</g>` : '';
      }

      /* ---- Karte ---- */
      function showMenu(kind) {
        const list = kind === 'coffee' ? coffees : cakes;
        menu.innerHTML = `
          <p class="kh-menu-head">${kind === 'coffee' ? '☕ Kaffee' : '🍰 Mehlspeisen'}</p>
          <div class="kh-items">${list.map(x => `
            <button class="kh-item" type="button" data-k="${esc(x.k)}">
              <b>${esc(x.name)}</b><small>${esc(x.desc || '')}</small><i>${bussi(x.price || 1)}</i>
            </button>`).join('')}
          </div>`;
        menu.querySelectorAll('.kh-item').forEach(b => b.addEventListener('click', () => choose(kind, b)));
      }
      function choose(kind, btn) {
        const items = menu.querySelector('.kh-items');
        if (items.classList.contains('locked')) return;
        items.classList.add('locked');
        btn.classList.add('on');
        const k = btn.dataset.k;
        audio();
        if (kind === 'coffee') {
          st.coffee = k; ctx.save();
          say(find(coffees, k).say);
          later(() => { putDrink(k); clink(); }, 350);
          later(() => { say(ASK_CAKE); showMenu('cake'); }, 2600);
        } else {
          st.cake = k; ctx.save();
          say(find(cakes, k).say);
          later(() => { putCake(k); clink(); }, 350);
          later(() => {
            st.done = true; ctx.save();
            say(DONE);
            bell();
            showBon(true);
            ctx.repaintDoor && ctx.repaintDoor();
          }, 2600);
        }
      }

      /* ---- Bon ---- */
      function bonHtml() {
        const c = find(coffees, st.coffee) || coffees[0], k = find(cakes, st.cake) || cakes[0];
        const sum = (c.price || 1) + (k.price || 1);
        return `
          <div class="kh-bon" role="document">
            <h3>KAFFEEHAUS</h3>
            <div class="kh-c">✦ Tisch für zwei ✦</div>
            <div class="kh-c">${esc(cfg.date)}</div>
            <hr>
            <div class="kh-l"><span>1 × ${esc(c.name)}</span><span>${bussi(c.price || 1)}</span></div>
            <div class="kh-l"><span>1 × ${esc(k.name)}</span><span>${bussi(k.price || 1)}</span></div>
            <div class="kh-l"><span>1 × Tobsimaus</span><span>gratis</span></div>
            <hr>
            <div class="kh-l kh-sum"><span>SUMME</span><span>${bussi(sum)}</span></div>
            <hr>
            <dl>
              <dt>Wo?</dt><dd>${esc(cfg.where)}</dd>
              ${cfg.after ? `<dt>Danach</dt><dd>${esc(cfg.after)}</dd>` : ''}
              ${cfg.evening ? `<dt>Am Abend</dt><dd>${esc(cfg.evening)}</dd>` : ''}
            </dl>
            <hr>
            <div class="kh-c">Bezahlt wird in Bussis.<br>Einzulösen bei Tobsimaus.</div>
            <div class="kh-thanks">Ich freu mich auf dich ❤️</div>
          </div>
          <div class="kh-actions">
            <button class="kh-btn" type="button" data-a="close">Zum Tischerl</button>
          </div>`;
      }
      function showBon(fresh) {
        bonbox.innerHTML = bonHtml();
        bonbox.hidden = false;
        if (!fresh) bonbox.querySelector('.kh-bon').style.animation = 'none';
        bonbox.querySelector('[data-a="close"]').addEventListener('click', () => { bonbox.hidden = true; doneMenu(); });
        if (fresh) later(() => ctx.confetti(bonbox.querySelector('.kh-bon')), 900);
      }
      function doneMenu() {
        menu.innerHTML = `
          <div class="kh-actions">
            <button class="kh-btn" type="button" data-a="bon">🧾 Mein Bon</button>
            <button class="kh-btn ghost" type="button" data-a="again">Bestellung ändern</button>
          </div>`;
        menu.querySelector('[data-a="bon"]').addEventListener('click', () => showBon(false));
        menu.querySelector('[data-a="again"]').addEventListener('click', () => {
          st.coffee = st.cake = null; st.done = false; ctx.save();
          ctx.repaintDoor && ctx.repaintDoor();
          putDrink(null); putCake(null);
          say(AGAIN);
          showMenu('coffee');
        });
      }

      /* ---- Start ---- */
      if (st.done && find(coffees, st.coffee) && find(cakes, st.cake)) {
        putDrink(st.coffee); putCake(st.cake);
        say(BACK);
        doneMenu();
      } else {
        st.coffee = st.cake = null; st.done = false;
        say(HELLO);
        showMenu('coffee');
      }

      return () => {
        alive = false;
        clearInterval(typing);
        timers.forEach(clearTimeout); timers.clear();
      };
    }
  });
})();
