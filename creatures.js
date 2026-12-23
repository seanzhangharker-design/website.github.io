/* =========================================================
   creatures.js — 16 Enhanced Sculpted 3D Mythical Creatures
   ViewBox 0 0 100 100 with multi-stop volumetric gradients,
   rim lighting, ambient occlusion, glossy speculars, articulated
   parts (.wings, .legs, .tail), and .eyes-open / .eyes-closed.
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
    { id: 'kitsune', n: 'Kitsune', t: 0, h: 'land', q: 'Runs faster than a tricky algebra proof.', c: ['#ffb07c', '#e05a20', '#6e2008', '#fff5eb'] },
    { id: 'slime', n: 'Aether Slime', t: 0, h: 'land', q: 'Bounces cleanly over every edge case.', c: ['#bae6fd', '#0ea5e9', '#0c4a6e', '#f0f9ff'] },
    { id: 'jackalope', n: 'Jackalope', t: 0, h: 'land', q: 'Leaps straight to the right theorem.', c: ['#edd5be', '#a97e59', '#4f341d', '#fcf6f0'] },
    { id: 'kelpie', n: 'Kelpie', t: 0, h: 'sea', q: 'Leaves quiet river ripples wherever it glides.', c: ['#6ee7d8', '#0d9488', '#042f2e', '#ccfbf1'] },
    { id: 'sylph', n: 'Sylph', t: 0, h: 'sky', q: 'Drifts on warm San Jose breezes.', c: ['#f3e8ff', '#a855f7', '#3b0764', '#ffffff'] },

    // Uncommon (25%)
    { id: 'gryphon', n: 'Gryphon', t: 1, h: 'sky', q: 'Half eagle, half lion, all focus.', c: ['#fde68a', '#c2680a', '#451a03', '#fffbeb'] },
    { id: 'selkie', n: 'Selkie', t: 1, h: 'sea', q: 'Swims smoothly through deep currents.', c: ['#e2e8f0', '#64748b', '#1e293b', '#ffffff'] },
    { id: 'hippogriff', n: 'Hippogriff', t: 1, h: 'sky', q: 'Respects a clean proof and a clean flight.', c: ['#f1f5f9', '#64748b', '#1f2937', '#ffffff'] },
    { id: 'tanuki', n: 'Tanuki', t: 1, h: 'land', q: 'Clever shapeshifter with a fondness for snacks.', c: ['#e2c6a8', '#8b5a34', '#382010', '#f9f1e8'] },

    // Rare (10%)
    { id: 'pegasus', n: 'Pegasus', t: 2, h: 'sky', q: 'Gallops effortlessly above the clouds.', c: ['#ffffff', '#cbd5e1', '#475569', '#f8fafc'] },
    { id: 'leviathan', n: 'Mini Leviathan', t: 2, h: 'sea', q: 'Tiny ancient ruler of quiet rivers.', c: ['#93c5fd', '#2563eb', '#172554', '#eff6ff'] },
    { id: 'cerberus', n: 'Cerberus Pup', t: 2, h: 'land', q: 'Three heads, three times the brainpower.', c: ['#9ca3af', '#3f3f46', '#111827', '#fb923c'] },

    // Epic (4%)
    { id: 'phoenix', n: 'Phoenix', t: 3, h: 'sky', q: 'Rises stronger after every tough problem.', c: ['#fef08a', '#ea580c', '#7c2d12', '#fffbeb'] },
    { id: 'kraken', n: 'Abyssal Kraken', t: 3, h: 'sea', q: 'Eight arms to solve eight problems at once.', c: ['#d8b4fe', '#7e22ce', '#2e1065', '#faf5ff'] },

    // Legendary (1%)
    { id: 'thunderbird', n: 'Harker Thunderbird', t: 4, h: 'sky', q: 'Commands the storm clouds.', c: ['#c4b5fd', '#4338ca', '#1e1b4b', '#fef08a'] },
    { id: 'dragon', n: 'Pi the Celestial Dragon', t: 4, h: 'sky', q: 'Breathes 3.14159265… and never repeats.', c: ['#e9d5ff', '#7e22ce', '#1e0538', '#fae8ff'] },
  ];

  let uid = 0;

  function eyes(x1, y1, x2, y2, r = 3.2, col = '#111111') {
    const one = x2 == null;
    const dot = (x, y) =>
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>` +
      `<circle cx="${x - r * .32}" cy="${y - r * .34}" r="${r * .4}" fill="#ffffff"/>` +
      `<circle cx="${x + r * .28}" cy="${y + r * .3}" r="${r * .18}" fill="#ffffff" opacity=".65"/>`;
    const shut = (x, y) =>
      `<path d="M${x - r * 1.1} ${y} Q${x} ${y + r * 1.1} ${x + r * 1.1} ${y}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
    return `<g class="eyes-open">${one ? dot(x1, y1) : dot(x1, y1) + dot(x2, y2)}</g>` +
           `<g class="eyes-closed">${one ? shut(x1, y1) : shut(x1, y1) + shut(x2, y2)}</g>`;
  }

  function svg(id, size = 104) {
    const cr = LIST.find(x => x.id === id) || LIST[0];
    const [hi, mid, lo, acc] = cr.c;
    const p = 'c' + (++uid);
    const rim = `stroke="${acc}" stroke-opacity=".42" stroke-width="1"`;

    const defs = `
      <defs>
        <radialGradient id="${p}b" cx="30%" cy="24%" r="74%">
          <stop offset="0%" stop-color="${acc}" stop-opacity=".95"/>
          <stop offset="28%" stop-color="${hi}"/>
          <stop offset="68%" stop-color="${mid}"/>
          <stop offset="100%" stop-color="${lo}"/>
        </radialGradient>
        <radialGradient id="${p}h" cx="28%" cy="22%" r="72%">
          <stop offset="0%" stop-color="${acc}"/>
          <stop offset="48%" stop-color="${hi}"/>
          <stop offset="100%" stop-color="${mid}"/>
        </radialGradient>
        <linearGradient id="${p}w" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${acc}"/>
          <stop offset="45%" stop-color="${hi}"/>
          <stop offset="85%" stop-color="${mid}"/>
          <stop offset="100%" stop-color="${lo}"/>
        </linearGradient>
        <radialGradient id="${p}ao" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${lo}" stop-opacity=".55"/>
          <stop offset="100%" stop-color="${lo}" stop-opacity="0"/>
        </radialGradient>
        <filter id="${p}s" x="-18%" y="-18%" width="136%" height="136%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.2" flood-opacity=".28"/>
        </filter>
      </defs>`;

    let art = '';
    switch (cr.id) {
      case 'kitsune':
        art = `
          <g class="tail">
            <path d="M64 56 C84 52 94 30 83 18 C73 24 72 39 62 49Z" fill="url(#${p}w)" ${rim}/>
            <path d="M77 25 C82 21 86 22 83 18 C79 19 76 22 77 25Z" fill="#ffffff"/>
            <path d="M66 60 C89 61 97 44 90 33 C80 37 77 48 64 55Z" fill="url(#${p}b)" ${rim}/>
            <path d="M64 64 C84 70 93 58 87 49 C78 51 74 58 63 61Z" fill="url(#${p}h)" ${rim}/>
            <circle cx="88" cy="24" r="3.4" fill="#c084fc" opacity=".85"/>
            <circle cx="88" cy="24" r="1.5" fill="#ffffff"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="54" y="65" width="7.5" height="18" rx="3.7" fill="${lo}"/>
            <rect class="leg-f" x="32" y="65" width="7.5" height="18" rx="3.7" fill="${mid}"/>
            <ellipse class="leg-f" cx="35.5" cy="82" rx="4.2" ry="2.5" fill="${lo}"/>
          </g>
          <g class="torso">
            <ellipse cx="49" cy="59" rx="21" ry="14" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="43" cy="54" rx="10" ry="5" fill="#ffffff" opacity=".28"/>
            <path d="M31 54 Q37 64 46 61 Q38 69 29 60Z" fill="${acc}" opacity=".9"/>
            <polygon points="24,34 18,14 34,26" fill="url(#${p}b)" ${rim}/>
            <polygon points="23,28 21,18 29,25" fill="${acc}" opacity=".75"/>
            <polygon points="35,30 41,12 45,30" fill="url(#${p}b)" ${rim}/>
            <polygon points="37,26 40,17 42,26" fill="${acc}" opacity=".75"/>
            <ellipse cx="31" cy="41" rx="15" ry="13" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="26" cy="34" rx="6" ry="3.2" transform="rotate(-18 26 34)" fill="#ffffff" opacity=".45"/>
            <ellipse cx="18" cy="45" rx="7.5" ry="4.5" fill="${acc}"/>
            <circle cx="12" cy="43.5" r="2.3" fill="#18181b"/>
            ${eyes(26, 40, null, null, 3.1)}
          </g>`;
        break;

      case 'slime':
        art = `
          <g class="torso">
            <path d="M16 67 C16 38 28 22 50 22 C72 22 84 38 84 67 C84 78 70 81 50 81 C30 81 16 78 16 67Z" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="50" cy="72" rx="25" ry="6" fill="${acc}" opacity=".45"/>
            <ellipse cx="36" cy="37" rx="13" ry="6.5" transform="rotate(-24 36 37)" fill="#ffffff" opacity=".75"/>
            <ellipse cx="27" cy="48" rx="3.2" ry="2" transform="rotate(-20 27 48)" fill="#ffffff" opacity=".6"/>
            <circle cx="64" cy="42" r="3.4" fill="#ffffff" opacity=".42"/>
            <circle cx="71" cy="54" r="2.2" fill="#ffffff" opacity=".38"/>
            <circle cx="58" cy="58" r="1.8" fill="#ffffff" opacity=".35"/>
            ${eyes(37, 56, 56, 56, 3.5, '#083344')}
            <path d="M43 63 Q46.5 67 50 63" fill="none" stroke="#083344" stroke-width="2" stroke-linecap="round"/>
          </g>`;
        break;

      case 'jackalope':
        art = `
          <g class="tail">
            <circle cx="72" cy="58" r="7.5" fill="${acc}" ${rim}/>
            <circle cx="70" cy="56" r="3" fill="#ffffff" opacity=".7"/>
          </g>
          <g class="legs">
            <ellipse class="leg-b" cx="59" cy="72" rx="8" ry="10.5" fill="${lo}"/>
            <rect class="leg-f" x="32" y="64" width="7" height="18" rx="3.5" fill="${mid}"/>
          </g>
          <g class="torso">
            <ellipse cx="51" cy="59" rx="19" ry="14.5" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="45" cy="53" rx="9" ry="4.5" fill="#ffffff" opacity=".3"/>
            <path d="M29 29 L20 11 M23 19 L14 17 M26 23 L17 24 M38 28 L46 10 M42 18 L51 16 M40 23 L48 23" stroke="#6b4f35" stroke-width="2.6" stroke-linecap="round" fill="none"/>
            <ellipse cx="36" cy="23" rx="4.2" ry="12" transform="rotate(14 36 23)" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="36" cy="23" rx="2" ry="8" transform="rotate(14 36 23)" fill="#f4b8a8" opacity=".6"/>
            <ellipse cx="31" cy="41" rx="13.5" ry="12" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="27" cy="35" rx="5.5" ry="3" transform="rotate(-15 27 35)" fill="#ffffff" opacity=".4"/>
            <circle cx="17.5" cy="43.5" r="2.2" fill="#5c4028"/>
            ${eyes(26, 40, null, null, 3.1)}
          </g>`;
        break;

      case 'kelpie':
        art = `
          <g class="tail">
            <path d="M60 59 C73 56 83 70 92 59 C89 74 73 79 60 70Z" fill="url(#${p}w)" ${rim}/>
            <path d="M86 58 C94 50 97 62 91 70 C84 68 83 62 86 58Z" fill="${hi}" ${rim}/>
          </g>
          <g class="torso">
            <path d="M39 41 C47 28 59 31 55 46 C67 49 72 61 63 70 C51 77 34 72 31 60 C29 51 34 45 39 41Z" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="45" cy="54" rx="9" ry="4.2" transform="rotate(15 45 54)" fill="#ffffff" opacity=".32"/>
            <path d="M38 33 C46 25 56 30 53 40 M43 38 C51 34 57 40 54 47" fill="none" stroke="${acc}" stroke-width="3.2" stroke-linecap="round"/>
            <ellipse cx="29" cy="36" rx="13" ry="9.5" transform="rotate(-12 29 36)" fill="url(#${p}h)" ${rim}/>
            <polygon points="33,27 39,16 42,28" fill="${mid}"/>
            <ellipse cx="36" cy="61" rx="6.5" ry="3.2" transform="rotate(28 36 61)" fill="${acc}" opacity=".75"/>
            <circle cx="48" cy="63" r="1.8" fill="${acc}" opacity=".9"/>
            <circle cx="55" cy="60" r="1.4" fill="${acc}" opacity=".8"/>
            ${eyes(26, 35, null, null, 2.9, '#042f2e')}
          </g>`;
        break;

      case 'sylph':
        art = `
          <g class="wings">
            <ellipse class="wing-b" cx="61" cy="36" rx="19" ry="10.5" transform="rotate(-24 61 36)" fill="url(#${p}w)" opacity=".88" ${rim}/>
            <path class="wing-b" d="M47 42 Q61 34 74 30" stroke="#ffffff" stroke-width="1" fill="none" opacity=".55"/>
            <ellipse class="wing-f" cx="63" cy="52" rx="14.5" ry="8" transform="rotate(18 63 52)" fill="url(#${p}w)" opacity=".78" ${rim}/>
          </g>
          <g class="torso">
            <circle cx="41" cy="48" r="18" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="34" cy="39" rx="7.5" ry="4.2" transform="rotate(-25 34 39)" fill="#ffffff" opacity=".7"/>
            <circle cx="22" cy="27" r="2.6" fill="${acc}"/><circle cx="73" cy="22" r="2" fill="${hi}"/><circle cx="24" cy="67" r="1.8" fill="${hi}"/>
            ${eyes(33, 48, 45, 48, 3, '#3b0764')}
            <path d="M37 54 Q39 57 41 54" fill="none" stroke="#3b0764" stroke-width="1.6" stroke-linecap="round"/>
          </g>`;
        break;

      case 'gryphon':
        art = `
          <g class="tail"><path d="M69 59 C81 56 87 46 81 40" fill="none" stroke="${mid}" stroke-width="3.8" stroke-linecap="round"/><circle cx="81" cy="40" r="4" fill="${lo}"/></g>
          <g class="wings">
            <path class="wing-b" d="M43 46 C55 18 79 12 87 28 C76 36 63 46 47 54Z" fill="url(#${p}w)" ${rim}/>
            <path class="wing-f" d="M46 49 C60 28 76 26 81 36 C70 43 57 49 48 54Z" fill="${acc}" opacity=".75"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="56" y="66" width="7" height="17" rx="3.5" fill="${lo}"/>
            <rect class="leg-f" x="34" y="66" width="7" height="17" rx="3.5" fill="${mid}"/>
          </g>
          <g class="torso">
            <ellipse cx="51" cy="59" rx="20" ry="13.5" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="46" cy="53" rx="9" ry="4.5" fill="#ffffff" opacity=".32"/>
            <circle cx="31" cy="40" r="13.5" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="28" cy="33" rx="5.5" ry="3" fill="#ffffff" opacity=".5"/>
            <polygon points="29,27 35,16 39,28" fill="${mid}"/>
            <path d="M18 39 L8 44 L19 47Z" fill="#f59e0b" stroke="#92400e" stroke-width=".8"/>
            ${eyes(26, 39, null, null, 3.1, '#1c1917')}
          </g>`;
        break;

      case 'selkie':
        art = `
          <g class="tail">
            <path d="M67 59 C80 56 88 49 92 55 C88 65 80 68 67 66Z" fill="url(#${p}w)" ${rim}/>
          </g>
          <g class="torso">
            <path d="M21 54 C21 38 34 33 49 38 C63 43 74 55 71 65 C67 73 42 75 26 68 C21 64 21 59 21 54Z" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="42" cy="46" rx="13" ry="5.5" transform="rotate(14 42 46)" fill="#ffffff" opacity=".5"/>
            <ellipse cx="38" cy="68" rx="9.5" ry="4.2" transform="rotate(-14 38 68)" fill="${lo}"/>
            <path d="M18 55 L11 53 M18 58 L11 60" stroke="${lo}" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>
            <circle cx="21" cy="54" r="2.3" fill="#0f172a"/>
            ${eyes(29, 48, null, null, 3.3, '#0f172a')}
          </g>`;
        break;

      case 'hippogriff':
        art = `
          <g class="wings">
            <path class="wing-b" d="M42 46 C58 15 84 15 90 33 C77 41 61 49 45 56Z" fill="url(#${p}w)" ${rim}/>
            <path class="wing-f" d="M45 50 C60 28 77 27 83 38 C71 45 58 51 47 56Z" fill="#ffffff" opacity=".65"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="57" y="66" width="6.5" height="17" rx="3.2" fill="${lo}"/>
            <rect class="leg-f" x="35" y="66" width="6.5" height="17" rx="3.2" fill="${mid}"/>
          </g>
          <g class="torso">
            <ellipse cx="51" cy="59" rx="19.5" ry="13" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="46" cy="53" rx="9" ry="4" fill="#ffffff" opacity=".38"/>
            <path d="M29 47 L36 31 L47 45Z" fill="url(#${p}h)"/>
            <circle cx="32" cy="34" r="12" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="29" cy="28" rx="5" ry="2.6" fill="#ffffff" opacity=".55"/>
            <path d="M20 34 L10 38 L21 41Z" fill="#d97706"/>
            ${eyes(28, 33, null, null, 3, '#18181b')}
          </g>`;
        break;

      case 'tanuki':
        art = `
          <g class="tail">
            <ellipse cx="75" cy="59" rx="14.5" ry="9.5" transform="rotate(-16 75 59)" fill="url(#${p}b)" ${rim}/>
            <path d="M71 51 Q75 59 71 67 M80 51 Q84 59 80 67" stroke="${lo}" stroke-width="3.2" fill="none"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="53" y="67" width="7.5" height="14" rx="3.7" fill="${lo}"/>
            <rect class="leg-f" x="32" y="67" width="7.5" height="14" rx="3.7" fill="${lo}"/>
          </g>
          <g class="torso">
            <ellipse cx="49" cy="60" rx="19.5" ry="15.5" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="45" cy="64" rx="11.5" ry="9" fill="${acc}" opacity=".85"/>
            <circle cx="27" cy="28" r="5.2" fill="${lo}"/><circle cx="43" cy="28" r="5.2" fill="${lo}"/>
            <ellipse cx="35" cy="41" rx="15" ry="13" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="28" cy="41" rx="6.8" ry="4.8" fill="${lo}" opacity=".85"/>
            <path d="M33 24 Q39 16 46 21 Q39 27 33 24Z" fill="#4ade80" stroke="#15803d" stroke-width="1"/>
            ${eyes(28, 41, null, null, 2.9, '#ffffff')}
          </g>`;
        break;

      case 'pegasus':
        art = `
          <g class="tail"><path d="M69 57 C81 57 89 67 84 76 C77 70 72 64 68 60Z" fill="url(#${p}w)" ${rim}/></g>
          <g class="wings">
            <path class="wing-b" d="M43 49 C53 15 84 10 92 28 C79 39 62 47 47 56Z" fill="url(#${p}w)" ${rim}/>
            <path class="wing-f" d="M46 52 C60 27 79 26 83 37 C71 45 58 50 48 56Z" fill="#ffffff" opacity=".88"/>
          </g>
          <g class="legs">
            <rect class="leg-b" x="57" y="66" width="6" height="18" rx="3" fill="${mid}"/>
            <rect class="leg-f" x="34" y="66" width="6" height="18" rx="3" fill="${hi}"/>
          </g>
          <g class="torso">
            <ellipse cx="51" cy="59" rx="19.5" ry="13" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="46" cy="53" rx="9" ry="4.2" fill="#ffffff" opacity=".7"/>
            <path d="M32 51 L36 31 L48 47Z" fill="url(#${p}h)"/>
            <ellipse cx="29" cy="34" rx="13" ry="8.8" transform="rotate(-14 29 34)" fill="url(#${p}h)" ${rim}/>
            <polygon points="33,25 38,16 41,26" fill="${hi}"/>
            ${eyes(26, 33, null, null, 2.9, '#1e293b')}
          </g>`;
        break;

      case 'leviathan':
        art = `
          <g class="tail">
            <path d="M58 59 C71 51 79 70 92 57 C89 69 76 77 60 68Z" fill="url(#${p}w)" ${rim}/>
          </g>
          <g class="torso">
            <path d="M18 54 C21 38 37 33 50 44 C61 52 69 57 66 66 C61 75 40 73 26 66 C20 62 17 58 18 54Z" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="38" cy="48" rx="10" ry="4" transform="rotate(20 38 48)" fill="#ffffff" opacity=".35"/>
            <path d="M29 36 L34 24 L41 36 L49 28 L53 41" fill="none" stroke="${acc}" stroke-width="2.8" stroke-linejoin="round"/>
            <ellipse cx="32" cy="61" rx="8" ry="3.4" transform="rotate(12 32 61)" fill="${acc}" opacity=".78"/>
            <circle cx="48" cy="60" r="2" fill="${acc}" opacity=".85"/>
            <circle cx="56" cy="62" r="1.6" fill="${acc}" opacity=".75"/>
            ${eyes(26, 50, null, null, 3.2, '#fef08a')}
          </g>`;
        break;

      case 'cerberus':
        art = `
          <g class="tail"><path d="M69 59 Q81 51 84 42" fill="none" stroke="${lo}" stroke-width="4" stroke-linecap="round"/></g>
          <g class="legs">
            <rect class="leg-b" x="56" y="67" width="7" height="16" rx="3.5" fill="${lo}"/>
            <rect class="leg-f" x="34" y="67" width="7" height="16" rx="3.5" fill="${mid}"/>
          </g>
          <g class="torso">
            <ellipse cx="52" cy="60" rx="18.5" ry="13.5" fill="url(#${p}b)" ${rim}/>
            <path d="M35 50 Q42 54 45 64" fill="none" stroke="${acc}" stroke-width="3" stroke-linecap="round"/>
            <circle cx="36" cy="29" r="9.5" fill="url(#${p}b)" ${rim}/>
            <circle cx="28" cy="48" r="9.5" fill="url(#${p}b)" ${rim}/>
            <circle cx="25" cy="38" r="11" fill="url(#${p}h)" ${rim}/>
            <polygon points="20,28 17,18 26,25" fill="${lo}"/>
            <polygon points="29,27 33,17 36,27" fill="${lo}"/>
            <circle cx="15" cy="40" r="2.2" fill="#09090b"/>
            ${eyes(22, 36, 33, 29, 2.5, acc)}
          </g>`;
        break;

      case 'phoenix':
        art = `
          <g class="tail">
            <path d="M62 59 C78 54 91 64 95 54 C88 71 75 75 60 67Z" fill="url(#${p}w)" ${rim}/>
            <path d="M62 63 C75 67 86 78 91 70 C81 80 68 78 58 68Z" fill="${hi}"/>
          </g>
          <g class="wings">
            <path class="wing-b" d="M40 49 C52 13 82 10 89 28 C76 39 60 47 45 57Z" fill="url(#${p}w)" ${rim}/>
            <path class="wing-f" d="M44 53 C60 28 79 28 84 39 C71 47 56 52 47 57Z" fill="${acc}" opacity=".85"/>
          </g>
          <g class="torso">
            <ellipse cx="47" cy="57" rx="18" ry="13" fill="url(#${p}b)" ${rim}/>
            <circle cx="30" cy="40" r="12" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="27" cy="34" rx="5" ry="2.6" fill="#ffffff" opacity=".55"/>
            <path d="M29 28 C32 17 40 14 43 23 C37 25 34 28 33 30Z" fill="${acc}"/>
            <path d="M18 40 L9 44 L20 47Z" fill="#facc15"/>
            <circle cx="76" cy="18" r="2.2" fill="${acc}"/><circle cx="88" cy="42" r="1.8" fill="${hi}"/>
            ${eyes(26, 39, null, null, 3, '#451a03')}
          </g>`;
        break;

      case 'kraken':
        art = `
          <g class="tail">
            <path d="M28 64 C20 78 28 86 36 78" fill="none" stroke="${mid}" stroke-width="5.8" stroke-linecap="round"/>
            <path d="M42 67 C39 82 48 87 54 78" fill="none" stroke="${lo}" stroke-width="5.8" stroke-linecap="round"/>
            <path d="M58 66 C62 80 71 84 75 74" fill="none" stroke="${mid}" stroke-width="5.8" stroke-linecap="round"/>
            <path d="M68 61 C79 70 87 67 86 58" fill="none" stroke="${hi}" stroke-width="5.2" stroke-linecap="round"/>
          </g>
          <g class="torso">
            <path d="M26 54 C24 30 37 18 52 20 C68 23 76 36 72 54 C69 65 60 70 49 70 C36 70 28 65 26 54Z" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="42" cy="32" rx="9.5" ry="5" transform="rotate(-24 42 32)" fill="#ffffff" opacity=".48"/>
            <circle cx="62" cy="34" r="2.6" fill="${acc}" opacity=".6"/>
            <circle cx="66" cy="44" r="1.8" fill="${acc}" opacity=".55"/>
            ${eyes(37, 52, 54, 52, 3.5, '#fef08a')}
          </g>`;
        break;

      case 'thunderbird':
        art = `
          <g class="tail">
            <polygon points="62,58 92,51 84,62 94,70 62,66" fill="url(#${p}w)" ${rim}/>
          </g>
          <g class="wings">
            <path class="wing-b" d="M39 49 C50 10 84 8 94 26 C79 34 63 47 45 57Z" fill="url(#${p}w)" ${rim}/>
            <path d="M58 34 L70 28 L65 38 L78 34" fill="none" stroke="${acc}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </g>
          <g class="torso">
            <ellipse cx="48" cy="57" rx="18.5" ry="13.5" fill="url(#${p}b)" ${rim}/>
            <circle cx="30" cy="39" r="13" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="27" cy="33" rx="5.5" ry="2.8" fill="#ffffff" opacity=".45"/>
            <path d="M29 27 L36 15 L40 27 L47 19 L45 31" fill="none" stroke="${acc}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M17 39 L7 44 L19 47Z" fill="${acc}"/>
            ${eyes(25, 38, null, null, 3.1, '#0f172a')}
          </g>`;
        break;

      case 'dragon':
        art = `
          <g class="tail">
            <path d="M64 58 C80 57 92 41 86 28" fill="none" stroke="${mid}" stroke-width="6.5" stroke-linecap="round"/>
            <polygon points="86,28 96,22 90,35" fill="${acc}"/>
          </g>
          <g class="wings">
            <path class="wing-b" d="M42 46 C52 13 79 13 85 31 C73 37 61 46 47 55Z" fill="url(#${p}w)" ${rim}/>
            <path class="wing-f" d="M46 50 C58 27 74 26 78 36 C68 42 57 48 48 54Z" fill="${acc}" opacity=".55"/>
          </g>
          <g class="torso">
            <path d="M29 54 C32 44 47 44 60 49 C71 54 72 65 60 70 C47 75 29 70 27 60Z" fill="url(#${p}b)" ${rim}/>
            <path d="M33 29 L40 14 M41 31 L49 19" stroke="${acc}" stroke-width="3" stroke-linecap="round"/>
            <ellipse cx="28" cy="39" rx="14.5" ry="11.5" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="25" cy="33" rx="6" ry="3" fill="#ffffff" opacity=".5"/>
            <ellipse cx="16" cy="42" rx="6.5" ry="4.5" fill="${hi}" ${rim}/>
            <path d="M43 56 L53 55 M46 61 L55 60 M49 66 L57 65" stroke="${acc}" stroke-width="2" stroke-linecap="round" opacity=".75"/>
            ${eyes(24, 37, null, null, 3.2, '#fef08a')}
          </g>`;
        break;
    }

    return `<svg class="cr-svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${defs}<g filter="url(#${p}s)">${art}</g></svg>`;
  }

  window.SZ_CREATURES = {
    TIERS,
    LIST,
    byId: Object.fromEntries(LIST.map(c => [c.id, c])),
    svg,
  };
})();
