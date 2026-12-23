/* =========================================================
   creatures.js — 16 Sculpted 3D Mythical Creatures + Evolved Forms
   Habitats: 'land' (run/bound) · 'sea' (swim + river lines) · 'sky' (fly + clouds)
   • Base forms: volumetric 3D-shaded articulated SVGs (viewBox 0 0 100 100)
   • Evolved forms (100+ XP): larger high-detail 3D studio renders (.webp)
     or dedicated sculpted Evolved 3D SVGs with luminous crests & auras.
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
    { id: 'kitsune', n: 'Kitsune', en: 'Nine-Tailed Kyubi', t: 0, h: 'land', eimg: 'assets/img/evolved/kitsune.webp',
      q: 'Runs faster than a tricky algebra proof.', eq: 'Radiant spirit fox surrounded by celestial foxfire.', c: ['#ffb07c', '#e05a20', '#6e2008', '#fff5eb'] },
    { id: 'slime', n: 'Aether Slime', en: 'Sovereign Aether Slime', t: 0, h: 'land', eimg: 'assets/img/evolved/slime.webp',
      q: 'Bounces cleanly over every edge case.', eq: 'Crowned crystal sovereign containing an entire starfield.', c: ['#bae6fd', '#0ea5e9', '#0c4a6e', '#f0f9ff'] },
    { id: 'jackalope', n: 'Jackalope', en: 'Crownhorn Jackalope', t: 0, h: 'land', eimg: 'assets/img/evolved/jackalope.webp',
      q: 'Leaps straight to the right theorem.', eq: 'Swift mystic hare crowned with crystalline golden antlers.', c: ['#edd5be', '#a97e59', '#4f341d', '#fcf6f0'] },
    { id: 'kelpie', n: 'Kelpie', en: 'Tidecrest Kelpie', t: 0, h: 'sea', eimg: 'assets/img/evolved/kelpie.webp',
      q: 'Leaves quiet river ripples wherever it glides.', eq: 'Lord of foaming currents and shimmering sea-foam tides.', c: ['#6ee7d8', '#0d9488', '#042f2e', '#ccfbf1'] },
    { id: 'sylph', n: 'Sylph', en: 'Arch-Sylph Seraph', t: 0, h: 'sky', eimg: 'assets/img/evolved/sylph.webp',
      q: 'Drifts on warm San Jose breezes.', eq: 'Ascended wind seraph with four crystalline wings.', c: ['#f3e8ff', '#a855f7', '#3b0764', '#ffffff'] },

    // Uncommon (25%)
    { id: 'gryphon', n: 'Gryphon', en: 'Suncrest Gryphon', t: 1, h: 'sky', eimg: 'assets/img/evolved/gryphon.webp',
      q: 'Half eagle, half lion, all focus.', eq: 'Golden-winged guardian crowned in sunlit plumage.', c: ['#fde68a', '#c2680a', '#451a03', '#fffbeb'] },
    { id: 'selkie', n: 'Selkie', en: 'Moonlit Selkie Queen', t: 1, h: 'sea', eimg: 'assets/img/evolved/selkie.webp',
      q: 'Swims smoothly through deep currents.', eq: 'Luminous silver ocean spirit bearing a crescent moon.', c: ['#e2e8f0', '#64748b', '#1e293b', '#ffffff'] },
    { id: 'hippogriff', n: 'Hippogriff', en: 'Stormwing Hippogriff', t: 1, h: 'sky', eimg: 'assets/img/evolved/hippogriff.webp',
      q: 'Respects a clean proof and a clean flight.', eq: 'Armored silver sky-runner riding high-altitude gusts.', c: ['#f1f5f9', '#64748b', '#1f2937', '#ffffff'] },
    { id: 'tanuki', n: 'Tanuki', en: 'Grand Spirit Tanuki', t: 1, h: 'land', eimg: null,
      q: 'Clever shapeshifter with a fondness for snacks.', eq: 'Mythic sage draped in crimson-gold regalia and golden autumn leaves.', c: ['#e2c6a8', '#8b5a34', '#382010', '#f9f1e8'] },

    // Rare (10%)
    { id: 'pegasus', n: 'Pegasus', en: 'Astral Pegasus', t: 2, h: 'sky', eimg: null,
      q: 'Gallops effortlessly above the clouds.', eq: 'Celestial winged steed blazing with sapphire-gold starlight.', c: ['#ffffff', '#cbd5e1', '#475569', '#f8fafc'] },
    { id: 'leviathan', n: 'Mini Leviathan', en: 'Abyssal Elder Leviathan', t: 2, h: 'sea', eimg: 'assets/img/evolved/leviathan.webp',
      q: 'Tiny ancient ruler of quiet rivers.', eq: 'Armored sapphire sea dragon commanding deep ocean swells.', c: ['#93c5fd', '#2563eb', '#172554', '#eff6ff'] },
    { id: 'cerberus', n: 'Cerberus Pup', en: 'Inferno Cerberus', t: 2, h: 'land', eimg: null,
      q: 'Three heads, three times the brainpower.', eq: 'Obsidian triple-headed guardian wreathed in blazing amber collars.', c: ['#9ca3af', '#3f3f46', '#111827', '#fb923c'] },

    // Epic (4%)
    { id: 'phoenix', n: 'Phoenix', en: 'Solar Empress Phoenix', t: 3, h: 'sky', eimg: null,
      q: 'Rises stronger after every tough problem.', eq: 'Immortal golden-crimson firebird ringed in solar flame.', c: ['#fef08a', '#ea580c', '#7c2d12', '#fffbeb'] },
    { id: 'kraken', n: 'Abyssal Kraken', en: 'Void Sovereign Kraken', t: 3, h: 'sea', eimg: 'assets/img/evolved/kraken.webp',
      q: 'Eight arms to solve eight problems at once.', eq: 'Crowned bioluminescent titan of the purple abyss.', c: ['#d8b4fe', '#7e22ce', '#2e1065', '#faf5ff'] },

    // Legendary (1%)
    { id: 'thunderbird', n: 'Harker Thunderbird', en: 'Tempest Thunderbird', t: 4, h: 'sky', eimg: 'assets/img/evolved/thunderbird.webp',
      q: 'Commands the storm clouds.', eq: 'Sovereign storm eagle wreathed in living golden lightning.', c: ['#c4b5fd', '#4338ca', '#1e1b4b', '#fef08a'] },
    { id: 'dragon', n: 'Pi the Celestial Dragon', en: 'Arch-Dragon Pi (∞)', t: 4, h: 'sky', eimg: 'assets/img/evolved/dragon.webp',
      q: 'Breathes 3.14159265… and never repeats.', eq: 'Imperial amethyst dragon ascending through infinite digits.', c: ['#e9d5ff', '#7e22ce', '#1e0538', '#fae8ff'] },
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
            ${eyes(37, 56, 56, 56, 3.5, '#083344')}
            <path d="M43 63 Q46.5 67 50 63" fill="none" stroke="#083344" stroke-width="2" stroke-linecap="round"/>
          </g>`;
        break;
      case 'jackalope':
        art = `
          <g class="tail"><circle cx="72" cy="58" r="7.5" fill="${acc}" ${rim}/><circle cx="70" cy="56" r="3" fill="#ffffff" opacity=".7"/></g>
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
            <path d="M38 33 C46 25 56 30 53 40 M43 38 C51 34 57 40 54 47" fill="none" stroke="${acc}" stroke-width="3.2" stroke-linecap="round"/>
            <ellipse cx="29" cy="36" rx="13" ry="9.5" transform="rotate(-12 29 36)" fill="url(#${p}h)" ${rim}/>
            <polygon points="33,27 39,16 42,28" fill="${mid}"/>
            <ellipse cx="36" cy="61" rx="6.5" ry="3.2" transform="rotate(28 36 61)" fill="${acc}" opacity=".75"/>
            ${eyes(26, 35, null, null, 2.9, '#042f2e')}
          </g>`;
        break;
      case 'sylph':
        art = `
          <g class="wings">
            <ellipse class="wing-b" cx="61" cy="36" rx="19" ry="10.5" transform="rotate(-24 61 36)" fill="url(#${p}w)" opacity=".88" ${rim}/>
            <ellipse class="wing-f" cx="63" cy="52" rx="14.5" ry="8" transform="rotate(18 63 52)" fill="url(#${p}w)" opacity=".78" ${rim}/>
          </g>
          <g class="torso">
            <circle cx="41" cy="48" r="18" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="34" cy="39" rx="7.5" ry="4.2" transform="rotate(-25 34 39)" fill="#ffffff" opacity=".7"/>
            <circle cx="22" cy="27" r="2.6" fill="${acc}"/><circle cx="73" cy="22" r="2" fill="${hi}"/>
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
            <circle cx="31" cy="40" r="13.5" fill="url(#${p}h)" ${rim}/>
            <polygon points="29,27 35,16 39,28" fill="${mid}"/>
            <path d="M18 39 L8 44 L19 47Z" fill="#f59e0b" stroke="#92400e" stroke-width=".8"/>
            ${eyes(26, 39, null, null, 3.1, '#1c1917')}
          </g>`;
        break;
      case 'selkie':
        art = `
          <g class="tail"><path d="M67 59 C80 56 88 49 92 55 C88 65 80 68 67 66Z" fill="url(#${p}w)" ${rim}/></g>
          <g class="torso">
            <path d="M21 54 C21 38 34 33 49 38 C63 43 74 55 71 65 C67 73 42 75 26 68 C21 64 21 59 21 54Z" fill="url(#${p}b)" ${rim}/>
            <ellipse cx="42" cy="46" rx="13" ry="5.5" transform="rotate(14 42 46)" fill="#ffffff" opacity=".5"/>
            <ellipse cx="38" cy="68" rx="9.5" ry="4.2" transform="rotate(-14 38 68)" fill="${lo}"/>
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
            <path d="M29 47 L36 31 L47 45Z" fill="url(#${p}h)"/>
            <circle cx="32" cy="34" r="12" fill="url(#${p}h)" ${rim}/>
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
            <path d="M32 51 L36 31 L48 47Z" fill="url(#${p}h)"/>
            <ellipse cx="29" cy="34" rx="13" ry="8.8" transform="rotate(-14 29 34)" fill="url(#${p}h)" ${rim}/>
            <polygon points="33,25 38,16 41,26" fill="${hi}"/>
            ${eyes(26, 33, null, null, 2.9, '#1e293b')}
          </g>`;
        break;
      case 'leviathan':
        art = `
          <g class="tail"><path d="M58 59 C71 51 79 70 92 57 C89 69 76 77 60 68Z" fill="url(#${p}w)" ${rim}/></g>
          <g class="torso">
            <path d="M18 54 C21 38 37 33 50 44 C61 52 69 57 66 66 C61 75 40 73 26 66 C20 62 17 58 18 54Z" fill="url(#${p}b)" ${rim}/>
            <path d="M29 36 L34 24 L41 36 L49 28 L53 41" fill="none" stroke="${acc}" stroke-width="2.8" stroke-linejoin="round"/>
            <ellipse cx="32" cy="61" rx="8" ry="3.4" transform="rotate(12 32 61)" fill="${acc}" opacity=".78"/>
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
            <path d="M29 28 C32 17 40 14 43 23 C37 25 34 28 33 30Z" fill="${acc}"/>
            <path d="M18 40 L9 44 L20 47Z" fill="#facc15"/>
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
            ${eyes(37, 52, 54, 52, 3.5, '#fef08a')}
          </g>`;
        break;
      case 'thunderbird':
        art = `
          <g class="tail"><polygon points="62,58 92,51 84,62 94,70 62,66" fill="url(#${p}w)" ${rim}/></g>
          <g class="wings">
            <path class="wing-b" d="M39 49 C50 10 84 8 94 26 C79 34 63 47 45 57Z" fill="url(#${p}w)" ${rim}/>
            <path d="M58 34 L70 28 L65 38 L78 34" fill="none" stroke="${acc}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </g>
          <g class="torso">
            <ellipse cx="48" cy="57" rx="18.5" ry="13.5" fill="url(#${p}b)" ${rim}/>
            <circle cx="30" cy="39" r="13" fill="url(#${p}h)" ${rim}/>
            <path d="M29 27 L36 15 L40 27 L47 19 L45 31" fill="none" stroke="${acc}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M17 39 L7 44 L19 47Z" fill="${acc}"/>
            ${eyes(25, 38, null, null, 3.1, '#0f172a')}
          </g>`;
        break;
      case 'dragon':
        art = `
          <g class="tail"><path d="M64 58 C80 57 92 41 86 28" fill="none" stroke="${mid}" stroke-width="6.5" stroke-linecap="round"/><polygon points="86,28 96,22 90,35" fill="${acc}"/></g>
          <g class="wings">
            <path class="wing-b" d="M42 46 C52 13 79 13 85 31 C73 37 61 46 47 55Z" fill="url(#${p}w)" ${rim}/>
            <path class="wing-f" d="M46 50 C58 27 74 26 78 36 C68 42 57 48 48 54Z" fill="${acc}" opacity=".55"/>
          </g>
          <g class="torso">
            <path d="M29 54 C32 44 47 44 60 49 C71 54 72 65 60 70 C47 75 29 70 27 60Z" fill="url(#${p}b)" ${rim}/>
            <path d="M33 29 L40 14 M41 31 L49 19" stroke="${acc}" stroke-width="3" stroke-linecap="round"/>
            <ellipse cx="28" cy="39" rx="14.5" ry="11.5" fill="url(#${p}h)" ${rim}/>
            <ellipse cx="16" cy="42" rx="6.5" ry="4.5" fill="${hi}" ${rim}/>
            <path d="M43 56 L53 55 M46 61 L55 60 M49 66 L57 65" stroke="${acc}" stroke-width="2" stroke-linecap="round" opacity=".75"/>
            ${eyes(24, 37, null, null, 3.2, '#fef08a')}
          </g>`;
        break;
    }

    return `<svg class="cr-svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${defs}<g filter="url(#${p}s)">${art}</g></svg>`;
  }

  /* High-detail sculpted Evolved 3D SVGs for the 4 creatures without .webp renders */
  function evolvedSvg(id, size = 148) {
    const p = 'ev' + (++uid);
    const defs = `
      <defs>
        <radialGradient id="${p}gold" cx="30%" cy="25%" r="72%">
          <stop offset="0%" stop-color="#fffbeb"/><stop offset="45%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#92400e"/>
        </radialGradient>
        <radialGradient id="${p}fire" cx="32%" cy="25%" r="72%">
          <stop offset="0%" stop-color="#fef9c3"/><stop offset="42%" stop-color="#f97316"/><stop offset="78%" stop-color="#dc2626"/><stop offset="100%" stop-color="#450a0a"/>
        </radialGradient>
        <radialGradient id="${p}star" cx="30%" cy="22%" r="74%">
          <stop offset="0%" stop-color="#ffffff"/><stop offset="48%" stop-color="#e0f2fe"/><stop offset="82%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#1e3a8a"/>
        </radialGradient>
        <radialGradient id="${p}obs" cx="30%" cy="25%" r="75%">
          <stop offset="0%" stop-color="#71717a"/><stop offset="50%" stop-color="#27272a"/><stop offset="100%" stop-color="#09090b"/>
        </radialGradient>
        <radialGradient id="${p}tan" cx="30%" cy="24%" r="75%">
          <stop offset="0%" stop-color="#fef3c7"/><stop offset="45%" stop-color="#b47b49"/><stop offset="100%" stop-color="#3f210b"/>
        </radialGradient>
        <filter id="${p}s" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="3" flood-opacity=".35"/>
        </filter>
      </defs>`;

    let art = '';
    if (id === 'tanuki') {
      art = `
        <circle cx="52" cy="48" r="38" fill="none" stroke="url(#${p}gold)" stroke-width="2" stroke-dasharray="6 4" opacity=".65"/>
        <g class="tail">
          <ellipse cx="78" cy="58" rx="19" ry="12" transform="rotate(-18 78 58)" fill="url(#${p}tan)" stroke="#fef3c7" stroke-width="1"/>
          <path d="M72 48 Q77 58 72 68 M83 48 Q88 58 83 68" stroke="#3f210b" stroke-width="4" fill="none"/>
        </g>
        <g class="legs">
          <rect class="leg-b" x="55" y="70" width="8.5" height="16" rx="4" fill="#3f210b"/>
          <rect class="leg-f" x="30" y="70" width="8.5" height="16" rx="4" fill="#5c3114"/>
        </g>
        <g class="torso">
          <ellipse cx="48" cy="61" rx="22" ry="17" fill="url(#${p}tan)" stroke="#fef3c7" stroke-width="1"/>
          <ellipse cx="44" cy="65" rx="13" ry="10" fill="#fef3c7" opacity=".9"/>
          <!-- Ornate crimson & gold shrine scarf -->
          <path d="M23 48 Q38 60 59 50 L66 64 Q44 68 20 56Z" fill="#dc2626" stroke="#fbbf24" stroke-width="1.6"/>
          <circle cx="38" cy="56" r="4.5" fill="url(#${p}gold)"/>
          <circle cx="24" cy="24" r="6" fill="#3f210b"/><circle cx="44" cy="24" r="6" fill="#3f210b"/>
          <ellipse cx="34" cy="39" rx="17" ry="14.5" fill="url(#${p}tan)" stroke="#fef3c7" stroke-width="1"/>
          <ellipse cx="26" cy="39" rx="8" ry="5.5" fill="#3f210b" opacity=".88"/>
          <!-- Glowing golden autumn leaf crown -->
          <path d="M33 21 Q41 6 52 14 Q44 25 33 21Z" fill="url(#${p}gold)" stroke="#fffbeb" stroke-width="1.2"/>
          <circle cx="46" cy="12" r="2.2" fill="#fef08a"/>
          ${eyes(26, 39, null, null, 3.3, '#fef08a')}
        </g>`;
    } else if (id === 'pegasus') {
      art = `
        <g class="tail">
          <path d="M70 55 C86 52 96 68 88 80 C80 72 74 65 69 60Z" fill="url(#${p}star)" stroke="#ffffff" stroke-width="1"/>
        </g>
        <g class="wings">
          <path class="wing-b" d="M38 48 C48 6 88 4 98 25 C84 37 64 47 45 58Z" fill="url(#${p}star)" stroke="#fbbf24" stroke-width="1.4"/>
          <path class="wing-f" d="M43 52 C59 20 84 20 90 34 C76 44 59 50 47 58Z" fill="#ffffff" stroke="#93c5fd" stroke-width="1"/>
          <circle cx="80" cy="18" r="2.2" fill="#fef08a"/><circle cx="91" cy="29" r="1.8" fill="#fef08a"/>
        </g>
        <g class="legs">
          <rect class="leg-b" x="59" y="68" width="6.5" height="20" rx="3.2" fill="#94a3b8"/>
          <rect class="leg-f" x="32" y="68" width="6.5" height="20" rx="3.2" fill="#e2e8f0"/>
          <rect class="leg-f" x="32" y="83" width="6.5" height="5" rx="2" fill="url(#${p}gold)"/>
        </g>
        <g class="torso">
          <ellipse cx="50" cy="59" rx="22" ry="14" fill="url(#${p}star)" stroke="#ffffff" stroke-width="1.2"/>
          <path d="M29 52 L35 28 L49 48Z" fill="url(#${p}star)"/>
          <path d="M35 26 C44 24 52 34 48 44" fill="none" stroke="url(#${p}gold)" stroke-width="3.2" stroke-linecap="round"/>
          <ellipse cx="27" cy="31" rx="14.5" ry="9.5" transform="rotate(-14 27 31)" fill="url(#${p}star)" stroke="#ffffff" stroke-width="1.2"/>
          <!-- Astral golden horn crest -->
          <polygon points="18,22 6,8 25,21" fill="url(#${p}gold)" stroke="#fffbeb" stroke-width="1"/>
          ${eyes(24, 30, null, null, 3.1, '#1d4ed8')}
        </g>`;
    } else if (id === 'cerberus') {
      art = `
        <g class="tail"><path d="M72 58 Q88 48 92 34" fill="none" stroke="url(#${p}fire)" stroke-width="5" stroke-linecap="round"/></g>
        <g class="legs">
          <rect class="leg-b" x="58" y="68" width="8.5" height="19" rx="4" fill="#09090b"/>
          <rect class="leg-f" x="34" y="68" width="8.5" height="19" rx="4" fill="#27272a"/>
        </g>
        <g class="torso">
          <ellipse cx="54" cy="60" rx="21" ry="15" fill="url(#${p}obs)" stroke="#f97316" stroke-width="1.2"/>
          <!-- Blazing amber collar & flame mane -->
          <path d="M30 46 Q42 54 47 68" fill="none" stroke="url(#${p}fire)" stroke-width="5.5" stroke-linecap="round"/>
          <!-- Upper head -->
          <circle cx="38" cy="24" r="11.5" fill="url(#${p}obs)" stroke="#fb923c" stroke-width="1.2"/>
          <polygon points="33,14 31,5 40,12" fill="#18181b"/>
          <!-- Lower head -->
          <circle cx="28" cy="51" r="11" fill="url(#${p}obs)" stroke="#fb923c" stroke-width="1.2"/>
          <!-- Center alpha head -->
          <circle cx="23" cy="37" r="13.5" fill="url(#${p}obs)" stroke="#fbbf24" stroke-width="1.5"/>
          <polygon points="16,25 12,12 24,22" fill="#18181b" stroke="#f97316" stroke-width="1"/>
          <polygon points="27,24 33,12 36,24" fill="#18181b" stroke="#f97316" stroke-width="1"/>
          <circle cx="11" cy="39" r="2.6" fill="#09090b"/>
          ${eyes(19, 35, 34, 24, 3, '#fb923c')}
          ${eyes(24, 50, null, null, 2.5, '#fb923c')}
        </g>`;
    } else {
      // Solar Empress Phoenix
      art = `
        <circle cx="48" cy="46" r="42" fill="none" stroke="url(#${p}gold)" stroke-width="1.6" opacity=".5"/>
        <g class="tail">
          <path d="M62 58 C82 50 96 64 99 48 C92 71 76 78 60 68Z" fill="url(#${p}fire)" stroke="#fef08a" stroke-width="1.2"/>
          <path d="M60 63 C77 69 91 84 96 72 C84 86 68 83 56 70Z" fill="url(#${p}gold)"/>
        </g>
        <g class="wings">
          <path class="wing-b" d="M36 49 C48 6 86 4 97 26 C81 38 62 48 44 59Z" fill="url(#${p}fire)" stroke="#fef08a" stroke-width="1.4"/>
          <path class="wing-f" d="M42 54 C60 22 85 22 91 36 C76 46 58 53 46 60Z" fill="url(#${p}gold)" opacity=".92"/>
        </g>
        <g class="torso">
          <ellipse cx="46" cy="57" rx="20" ry="14" fill="url(#${p}fire)" stroke="#fef08a" stroke-width="1.2"/>
          <circle cx="29" cy="37" r="13.5" fill="url(#${p}gold)" stroke="#fffbeb" stroke-width="1.2"/>
          <!-- Radiant Empress Crown Crest -->
          <path d="M24 24 L27 9 L33 21 L42 10 L40 25 L49 18 L43 29" fill="url(#${p}gold)" stroke="#ea580c" stroke-width="1"/>
          <path d="M16 37 L5 42 L18 46Z" fill="#facc15" stroke="#b45309" stroke-width="1"/>
          ${eyes(24, 36, null, null, 3.2, '#451a03')}
        </g>`;
    }

    return `<svg class="cr-svg cr-evolved-svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${defs}<g filter="url(#${p}s)">${art}</g></svg>`;
  }

  function render(id, size = 104, evolved = false) {
    const cr = LIST.find(x => x.id === id) || LIST[0];
    if (evolved && cr.eimg) {
      return `<img class="cr-img" src="${cr.eimg}" width="${size}" height="${size}" alt="${cr.en}" draggable="false">`;
    }
    if (evolved) return evolvedSvg(id, size);
    return svg(id, size);
  }

  window.SZ_CREATURES = {
    TIERS,
    LIST,
    byId: Object.fromEntries(LIST.map(c => [c.id, c])),
    svg,
    evolvedSvg,
    render,
  };
})();
