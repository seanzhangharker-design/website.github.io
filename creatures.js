/* =========================================================
   creatures.js — 16 Mythical Creatures with sculpted 3D-shaded SVGs
   Habitats: 'land' (run/bound) · 'sea' (swim + river lines) · 'sky' (fly + clouds)
   Every SVG has volumetric radial shading, specular highlights,
   articulated parts (.wings, .legs, .tail), and .eyes-open / .eyes-closed
   for resting / laying-down states.
   ========================================================= */
(() => {
  const TIERS = [
    { id: 'common', name: 'Common', w: 60 },
    { id: 'uncommon', name: 'Uncommon', w: 25 },
    { id: 'rare', name: 'Rare', w: 10 },
    { id: 'epic', name: 'Epic', w: 4 },
    { id: 'legendary', name: 'Legendary', w: 1 },
  ];

  const LIST = [
    // Common (60%)
    { id: 'kitsune', n: 'Kitsune', t: 0, h: 'land', q: 'Runs faster than a tricky algebra proof.', c: ['#ff9d66', '#d95b26', '#7a250b', '#fff4e6'] },
    { id: 'slime', n: 'Aether Slime', t: 0, h: 'land', q: 'Bounces cleanly over every edge case.', c: ['#a5f3fc', '#22b8cf', '#0c5c73', '#ecfeff'] },
    { id: 'jackalope', n: 'Jackalope', t: 0, h: 'land', q: 'Leaps straight to the right theorem.', c: ['#e6ccb2', '#b08968', '#5c4028', '#faf3eb'] },
    { id: 'kelpie', n: 'Kelpie', t: 0, h: 'sea', q: 'Leaves quiet river ripples wherever it glides.', c: ['#5eead4', '#0f766e', '#083344', '#ccfbf1'] },
    { id: 'sylph', n: 'Sylph', t: 0, h: 'sky', q: 'Drifts on warm San Jose breezes.', c: ['#e9d5ff', '#9333ea', '#3b0764', '#faf5ff'] },

    // Uncommon (25%)
    { id: 'gryphon', n: 'Gryphon', t: 1, h: 'sky', q: 'Half eagle, half lion, all focus.', c: ['#fde68a', '#b45309', '#451a03', '#fef3c7'] },
    { id: 'selkie', n: 'Selkie', t: 1, h: 'sea', q: 'Swims smoothly through deep currents.', c: ['#cbd5e1', '#64748b', '#1e293b', '#f8fafc'] },
    { id: 'hippogriff', n: 'Hippogriff', t: 1, h: 'sky', q: 'Respects a clean proof and a clean jumper.', c: ['#e2e8f0', '#64748b', '#27272a', '#ffffff'] },
    { id: 'tanuki', n: 'Tanuki', t: 1, h: 'land', q: 'Clever shapeshifter with a fondness for snacks.', c: ['#d6b898', '#8c5e3c', '#3d2514', '#f5ebe0'] },

    // Rare (10%)
    { id: 'pegasus', n: 'Pegasus', t: 2, h: 'sky', q: 'Gallops effortlessly above the clouds.', c: ['#ffffff', '#cbd5e1', '#475569', '#f8fafc'] },
    { id: 'leviathan', n: 'Mini Leviathan', t: 2, h: 'sea', q: 'Tiny ancient ruler of quiet rivers.', c: ['#60a5fa', '#1d4ed8', '#172554', '#dbeafe'] },
    { id: 'cerberus', n: 'Cerberus Pup', t: 2, h: 'land', q: 'Three heads, three times the brainpower.', c: ['#9ca3af', '#374151', '#111827', '#f97316'] },

    // Epic (4%)
    { id: 'phoenix', n: 'Phoenix', t: 3, h: 'sky', q: 'Rises stronger after every tough problem.', c: ['#fde047', '#ea580c', '#7c2d12', '#fef9c3'] },
    { id: 'kraken', n: 'Abyssal Kraken', t: 3, h: 'sea', q: 'Eight arms to solve eight problems at once.', c: ['#c084fc', '#6b21a8', '#2e1065', '#f3e8ff'] },

    // Legendary (1%)
    { id: 'thunderbird', n: 'Harker Thunderbird', t: 4, h: 'sky', q: 'Go Eagles — commands the storm clouds.', c: ['#c4b5fd', '#4338ca', '#1e1b4b', '#fef08a'] },
    { id: 'dragon', n: 'Pi the Celestial Dragon', t: 4, h: 'sky', q: 'Breathes 3.14159265… and never repeats.', c: ['#d8b4fe', '#7e22ce', '#1e0638', '#f5d0fe'] },
  ];

  // Shared helpers for volumetric 3D SVG parts (all creatures naturally face LEFT, flipped via scaleX(-1) when moving right)
  let uid = 0;

  function eyes(x1, y1, x2, y2, r = 2.6, col = '#111111') {
    const single = x2 == null;
    const open = single
      ? `<circle cx="${x1}" cy="${y1}" r="${r}" fill="${col}"/><circle cx="${x1 - r * .3}" cy="${y1 - r * .3}" r="${r * .38}" fill="#fff"/>`
      : `<circle cx="${x1}" cy="${y1}" r="${r}" fill="${col}"/><circle cx="${x1 - r * .3}" cy="${y1 - r * .3}" r="${r * .38}" fill="#fff"/>
         <circle cx="${x2}" cy="${y2}" r="${r}" fill="${col}"/><circle cx="${x2 - r * .3}" cy="${y2 - r * .3}" r="${r * .38}" fill="#fff"/>`;
    const closed = single
      ? `<path d="M${x1 - r} ${y1} Q${x1} ${y1 + r * .9} ${x1 + r} ${y1}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>`
      : `<path d="M${x1 - r} ${y1} Q${x1} ${y1 + r * .9} ${x1 + r} ${y1} M${x2 - r} ${y2} Q${x2} ${y2 + r * .9} ${x2 + r} ${y2}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>`;
    return `<g class="eyes-open">${open}</g><g class="eyes-closed">${closed}</g>`;
  }

  function svg(id, size = 64) {
    const cr = LIST.find(x => x.id === id) || LIST[0];
    const [hi, mid, lo, acc] = cr.c;
    const p = 'c' + (++uid);
    const defs = `
      <defs>
        <radialGradient id="${p}b" cx="32%" cy="26%" r="72%">
          <stop offset="0%" stop-color="${hi}"/>
          <stop offset="56%" stop-color="${mid}"/>
          <stop offset="100%" stop-color="${lo}"/>
        </radialGradient>
        <radialGradient id="${p}h" cx="30%" cy="24%" r="68%">
          <stop offset="0%" stop-color="${acc}"/>
          <stop offset="45%" stop-color="${hi}"/>
          <stop offset="100%" stop-color="${mid}"/>
        </radialGradient>
        <linearGradient id="${p}w" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${acc}"/>
          <stop offset="55%" stop-color="${hi}"/>
          <stop offset="100%" stop-color="${lo}"/>
        </linearGradient>
        <filter id="${p}s" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.6" flood-opacity=".28"/>
        </filter>
      </defs>`;

    let art = '';
    switch (cr.id) {
      case 'kitsune':
        art = `
          <g class="tail">
            <path d="M52 46 C66 44 74 28 66 20 C59 24 58 34 50 40Z" fill="url(#${p}w)"/>
            <path d="M54 49 C70 50 76 38 71 30 C64 33 62 40 53 45Z" fill="url(#${p}b)"/>
            <path d="M52 52 C66 56 72 48 68 41 C62 43 58 47 51 49Z" fill="url(#${p}h)"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="42" y="52" width="6" height="14" rx="3" fill="${lo}"/>
            <rect class="leg-f" x="26" y="52" width="6" height="14" rx="3" fill="${mid}"/>
          </g>
          <g class="torso">
            <ellipse cx="40" cy="48" rx="16" ry="11" fill="url(#${p}b)"/>
            <ellipse cx="36" cy="45" rx="7" ry="4" fill="${acc}" opacity=".35"/>
            <polygon points="20,28 16,14 27,23" fill="url(#${p}b)"/>
            <polygon points="28,25 32,12 35,25" fill="url(#${p}b)"/>
            <ellipse cx="25" cy="34" rx="12" ry="10.5" fill="url(#${p}h)"/>
            <ellipse cx="16" cy="37" rx="5.5" ry="3.5" fill="${acc}"/>
            <circle cx="12" cy="36" r="1.8" fill="#18181b"/>
            ${eyes(21, 33, null, null, 2.5)}
          </g>`;
        break;

      case 'slime':
        art = `
          <g class="torso">
            <path d="M16 54 C16 32 25 22 40 22 C55 22 64 32 64 54 C64 62 54 64 40 64 C26 64 16 62 16 54Z" fill="url(#${p}b)"/>
            <ellipse cx="31" cy="33" rx="9" ry="5" transform="rotate(-22 31 33)" fill="#ffffff" opacity=".65"/>
            <circle cx="48" cy="38" r="2.2" fill="#ffffff" opacity=".45"/>
            <circle cx="53" cy="46" r="1.5" fill="#ffffff" opacity=".4"/>
            ${eyes(30, 46, 44, 46, 2.8, '#083344')}
            <path d="M35 51 Q37 54 39 51" fill="none" stroke="#083344" stroke-width="1.6" stroke-linecap="round"/>
          </g>`;
        break;

      case 'jackalope':
        art = `
          <g class="tail"><circle cx="57" cy="48" r="5.5" fill="${acc}"/></g>
          <g class="legs">
            <ellipse class="leg-b" cx="47" cy="58" rx="6" ry="8" fill="${lo}"/>
            <rect class="leg-f" x="26" y="51" width="5.5" height="14" rx="2.7" fill="${mid}"/>
          </g>
          <g class="torso">
            <ellipse cx="41" cy="48" rx="15" ry="11.5" fill="url(#${p}b)"/>
            <path d="M23 24 L17 11 M19 16 L13 15 M30 23 L35 10 M33 15 L39 14" stroke="#6b4f35" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            <ellipse cx="29" cy="19" rx="3.2" ry="9" transform="rotate(14 29 19)" fill="url(#${p}h)"/>
            <ellipse cx="25" cy="34" rx="10.5" ry="9.5" fill="url(#${p}h)"/>
            <circle cx="15" cy="36" r="1.8" fill="#5c4028"/>
            ${eyes(21, 33, null, null, 2.5)}
          </g>`;
        break;

      case 'kelpie':
        art = `
          <g class="tail">
            <path d="M48 48 C58 46 66 56 72 48 C70 59 58 63 48 56Z" fill="url(#${p}w)"/>
            <path d="M68 48 C74 42 76 50 72 56 C67 54 66 50 68 48Z" fill="${hi}"/>
          </g>
          <g class="torso">
            <path d="M32 34 C38 24 47 26 44 38 C53 40 57 49 50 56 C41 61 28 57 26 48 C24 41 28 36 32 34Z" fill="url(#${p}b)"/>
            <path d="M31 28 C37 22 44 26 42 33" fill="none" stroke="${acc}" stroke-width="3" stroke-linecap="round"/>
            <ellipse cx="24" cy="30" rx="10" ry="7.5" transform="rotate(-12 24 30)" fill="url(#${p}h)"/>
            <polygon points="27,23 31,15 33,24" fill="${mid}"/>
            <ellipse cx="29" cy="49" rx="4.5" ry="2.2" transform="rotate(28 29 49)" fill="${acc}" opacity=".7"/>
            ${eyes(22, 29, null, null, 2.3, '#042f2e')}
          </g>`;
        break;

      case 'sylph':
        art = `
          <g class="wings">
            <ellipse class="wing-b" cx="48" cy="30" rx="14" ry="8" transform="rotate(-24 48 30)" fill="url(#${p}w)" opacity=".85"/>
            <ellipse class="wing-f" cx="50" cy="42" rx="11" ry="6.5" transform="rotate(18 50 42)" fill="url(#${p}w)" opacity=".75"/>
          </g>
          <g class="torso">
            <circle cx="34" cy="38" r="14" fill="url(#${p}b)"/>
            <ellipse cx="29" cy="31" rx="5.5" ry="3.2" transform="rotate(-25 29 31)" fill="#fff" opacity=".65"/>
            <circle cx="20" cy="24" r="2" fill="${acc}"/>
            <circle cx="56" cy="20" r="1.6" fill="${hi}"/>
            ${eyes(28, 38, 37, 38, 2.4, '#3b0764')}
          </g>`;
        break;

      case 'gryphon':
        art = `
          <g class="tail"><path d="M55 48 C64 46 68 38 64 34" fill="none" stroke="${mid}" stroke-width="3" stroke-linecap="round"/><circle cx="64" cy="34" r="3" fill="${lo}"/></g>
          <g class="wings">
            <path class="wing-b" d="M35 38 C44 16 62 12 68 24 C60 30 50 38 38 44Z" fill="url(#${p}w)"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="44" y="53" width="5.5" height="13" rx="2.7" fill="${lo}"/>
            <rect class="leg-f" x="28" y="53" width="5.5" height="13" rx="2.7" fill="${mid}"/>
          </g>
          <g class="torso">
            <ellipse cx="41" cy="48" rx="15" ry="10.5" fill="url(#${p}b)"/>
            <circle cx="25" cy="33" r="10.5" fill="url(#${p}h)"/>
            <polygon points="24,23 28,15 31,24" fill="${mid}"/>
            <path d="M15 33 L8 36 L16 39Z" fill="#f59e0b"/>
            ${eyes(21, 32, null, null, 2.5, '#1c1917')}
          </g>`;
        break;

      case 'selkie':
        art = `
          <g class="tail">
            <path d="M53 48 C63 46 69 40 72 45 C69 52 63 54 53 53Z" fill="url(#${p}w)"/>
          </g>
          <g class="torso">
            <path d="M18 44 C18 32 28 28 39 32 C50 36 58 45 56 52 C53 58 34 60 22 55 C18 52 18 48 18 44Z" fill="url(#${p}b)"/>
            <ellipse cx="34" cy="38" rx="9" ry="4" transform="rotate(14 34 38)" fill="#fff" opacity=".4"/>
            <ellipse cx="31" cy="54" rx="7" ry="3.2" transform="rotate(-14 31 54)" fill="${lo}"/>
            <circle cx="18" cy="44" r="1.8" fill="#0f172a"/>
            ${eyes(24, 39, null, null, 2.7, '#0f172a')}
          </g>`;
        break;

      case 'hippogriff':
        art = `
          <g class="wings">
            <path class="wing-b" d="M34 38 C46 14 66 14 70 28 C60 34 48 40 36 45Z" fill="url(#${p}w)"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="45" y="53" width="5" height="13" rx="2.5" fill="${lo}"/>
            <rect class="leg-f" x="28" y="53" width="5" height="13" rx="2.5" fill="${mid}"/>
          </g>
          <g class="torso">
            <ellipse cx="41" cy="48" rx="15" ry="10" fill="url(#${p}b)"/>
            <path d="M24 38 L29 26 L37 36Z" fill="url(#${p}h)"/>
            <circle cx="26" cy="28" r="9.5" fill="url(#${p}h)"/>
            <path d="M17 28 L10 31 L18 33Z" fill="#d97706"/>
            ${eyes(23, 27, null, null, 2.4, '#18181b')}
          </g>`;
        break;

      case 'tanuki':
        art = `
          <g class="tail">
            <ellipse cx="59" cy="48" rx="11" ry="7.5" transform="rotate(-16 59 48)" fill="url(#${p}b)"/>
            <path d="M56 42 Q59 48 56 54 M63 42 Q66 48 63 54" stroke="${lo}" stroke-width="2.5" fill="none"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="42" y="54" width="6" height="11" rx="3" fill="${lo}"/>
            <rect class="leg-f" x="26" y="54" width="6" height="11" rx="3" fill="${lo}"/>
          </g>
          <g class="torso">
            <ellipse cx="39" cy="49" rx="15" ry="12" fill="url(#${p}b)"/>
            <ellipse cx="36" cy="52" rx="9" ry="7" fill="${acc}" opacity=".75"/>
            <circle cx="22" cy="24" r="4" fill="${lo}"/><circle cx="34" cy="24" r="4" fill="${lo}"/>
            <ellipse cx="28" cy="34" rx="12" ry="10" fill="url(#${p}h)"/>
            <ellipse cx="23" cy="34" rx="5.2" ry="3.8" fill="${lo}" opacity=".8"/>
            <path d="M27 21 Q31 15 36 19 Q31 23 27 21Z" fill="#4ade80"/>
            ${eyes(23, 34, null, null, 2.3, '#fff')}
          </g>`;
        break;

      case 'pegasus':
        art = `
          <g class="tail"><path d="M55 46 C64 46 70 54 66 60 C61 56 57 52 54 49Z" fill="url(#${p}w)"/></g>
          <g class="wings">
            <path class="wing-b" d="M35 40 C43 14 66 10 72 24 C62 32 49 38 38 45Z" fill="url(#${p}w)"/>
            <path class="wing-f" d="M37 42 C48 22 62 22 65 30 C56 36 46 40 39 45Z" fill="#ffffff" opacity=".75"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="45" y="53" width="4.8" height="14" rx="2.4" fill="${mid}"/>
            <rect class="leg-f" x="28" y="53" width="4.8" height="14" rx="2.4" fill="${hi}"/>
          </g>
          <g class="torso">
            <ellipse cx="41" cy="48" rx="15" ry="10" fill="url(#${p}b)"/>
            <path d="M26 42 L29 26 L38 38Z" fill="url(#${p}h)"/>
            <ellipse cx="24" cy="28" rx="10" ry="6.8" transform="rotate(-14 24 28)" fill="url(#${p}h)"/>
            <polygon points="27,21 31,14 33,22" fill="${hi}"/>
            ${eyes(22, 27, null, null, 2.3, '#1e293b')}
          </g>`;
        break;

      case 'leviathan':
        art = `
          <g class="tail">
            <path d="M46 48 C56 42 62 56 72 46 C70 55 60 61 48 55Z" fill="url(#${p}w)"/>
          </g>
          <g class="torso">
            <path d="M16 44 C18 32 30 28 40 36 C48 42 54 46 52 53 C48 60 32 58 22 53 C17 50 15 47 16 44Z" fill="url(#${p}b)"/>
            <path d="M24 30 L28 21 L33 30 L39 24 L42 34" fill="none" stroke="${acc}" stroke-width="2.4" stroke-linejoin="round"/>
            <ellipse cx="26" cy="49" rx="6" ry="2.6" transform="rotate(12 26 49)" fill="${acc}" opacity=".7"/>
            ${eyes(22, 41, null, null, 2.6, '#fef08a')}
          </g>`;
        break;

      case 'cerberus':
        art = `
          <g class="tail"><path d="M55 48 Q64 42 66 35" fill="none" stroke="${lo}" stroke-width="3" stroke-linecap="round"/></g>
          <g class="legs">
            <rect class="leg-b" x="45" y="54" width="5.5" height="12" rx="2.7" fill="${lo}"/>
            <rect class="leg-f" x="28" y="54" width="5.5" height="12" rx="2.7" fill="${mid}"/>
          </g>
          <g class="torso">
            <ellipse cx="42" cy="49" rx="14" ry="10.5" fill="url(#${p}b)"/>
            <circle cx="29" cy="25" r="7.5" fill="url(#${p}b)"/>
            <circle cx="23" cy="39" r="7.5" fill="url(#${p}b)"/>
            <circle cx="21" cy="31" r="8.5" fill="url(#${p}h)"/>
            <polygon points="17,24 15,17 22,22" fill="${lo}"/>
            <polygon points="24,23 27,16 29,23" fill="${lo}"/>
            <circle cx="13" cy="33" r="1.7" fill="#09090b"/>
            ${eyes(19, 30, 27, 25, 2, acc)}
          </g>`;
        break;

      case 'phoenix':
        art = `
          <g class="tail">
            <path d="M50 48 C62 44 72 52 75 44 C69 57 59 60 48 54Z" fill="url(#${p}w)"/>
            <path d="M50 51 C60 54 68 62 72 56 C64 64 54 62 46 55Z" fill="${hi}"/>
          </g>
          <g class="wings">
            <path class="wing-b" d="M33 40 C42 12 64 10 70 24 C60 32 48 38 36 46Z" fill="url(#${p}w)"/>
            <path class="wing-f" d="M36 43 C48 24 62 24 66 32 C56 38 45 42 38 46Z" fill="${acc}" opacity=".8"/>
          </g>
          <g class="torso">
            <ellipse cx="38" cy="46" rx="14" ry="10" fill="url(#${p}b)"/>
            <circle cx="25" cy="33" r="9.5" fill="url(#${p}h)"/>
            <path d="M24 24 C26 16 32 14 34 20 C30 22 28 24 27 25Z" fill="${acc}"/>
            <path d="M16 33 L9 36 L17 38Z" fill="#facc15"/>
            ${eyes(22, 32, null, null, 2.4, '#451a03')}
          </g>`;
        break;

      case 'kraken':
        art = `
          <g class="tail">
            <path d="M24 52 C18 62 24 68 30 62" fill="none" stroke="${mid}" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M34 54 C32 65 39 69 43 62" fill="none" stroke="${lo}" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M46 53 C49 64 56 67 59 59" fill="none" stroke="${mid}" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M54 49 C62 56 68 54 67 47" fill="none" stroke="${hi}" stroke-width="4" stroke-linecap="round"/>
          </g>
          <g class="torso">
            <path d="M22 44 C20 26 30 16 42 18 C54 20 60 30 57 44 C55 52 48 56 39 56 C29 56 23 52 22 44Z" fill="url(#${p}b)"/>
            <ellipse cx="34" cy="27" rx="7" ry="4" transform="rotate(-24 34 27)" fill="${acc}" opacity=".55"/>
            ${eyes(30, 42, 43, 42, 2.8, '#fef08a')}
          </g>`;
        break;

      case 'thunderbird':
        art = `
          <g class="tail">
            <polygon points="50,47 72,42 66,50 74,56 50,53" fill="url(#${p}w)"/>
          </g>
          <g class="wings">
            <path class="wing-b" d="M32 40 C40 10 66 8 74 22 C62 28 50 38 36 46Z" fill="url(#${p}w)"/>
            <path d="M46 28 L55 24 L51 31 L60 28" fill="none" stroke="${acc}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </g>
          <g class="torso">
            <ellipse cx="39" cy="46" rx="14" ry="10.5" fill="url(#${p}b)"/>
            <circle cx="25" cy="32" r="10" fill="url(#${p}h)"/>
            <path d="M24 23 L29 14 L32 23 L37 17 L36 26" fill="none" stroke="${acc}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M15 32 L7 36 L16 38Z" fill="${acc}"/>
            ${eyes(21, 31, null, null, 2.5, '#0f172a')}
          </g>`;
        break;

      case 'dragon':
        art = `
          <g class="tail">
            <path d="M52 47 C64 46 72 34 68 24" fill="none" stroke="${mid}" stroke-width="5" stroke-linecap="round"/>
            <polygon points="68,24 75,20 71,29" fill="${acc}"/>
          </g>
          <g class="wings">
            <path class="wing-b" d="M34 38 C42 12 62 12 66 26 C57 30 48 37 38 44Z" fill="url(#${p}w)"/>
          </g>
          <g class="torso">
            <path d="M24 44 C26 36 38 36 48 40 C56 44 57 52 48 56 C38 60 24 56 22 48Z" fill="url(#${p}b)"/>
            <path d="M27 25 L32 14 M33 26 L39 17" stroke="${acc}" stroke-width="2.4" stroke-linecap="round"/>
            <ellipse cx="23" cy="32" rx="11.5" ry="9" fill="url(#${p}h)"/>
            <ellipse cx="14" cy="34" rx="5" ry="3.5" fill="${hi}"/>
            <path d="M35 45 L42 44 M37 49 L44 48" stroke="${acc}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
            ${eyes(20, 30, null, null, 2.6, '#fef08a')}
          </g>`;
        break;
    }

    return `<svg class="cr-svg" viewBox="0 0 80 80" width="${size}" height="${size}" aria-hidden="true">${defs}<g filter="url(#${p}s)">${art}</g></svg>`;
  }

  window.SZ_CREATURES = {
    TIERS,
    LIST,
    byId: Object.fromEntries(LIST.map(c => [c.id, c])),
    svg,
  };
})();
