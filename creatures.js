/* =========================================================
   creatures.js — 16 Real-Life Dog Breeds (Sculpted 3D SVGs)
   Tiers: Common (55%) · Uncommon (28%) · Rare (12%) · Ultra Rare (5%)
   Every breed has:
     • Base form (Puppy): cute big-eyed 3D puppy SVG
     • Evolved form (100+ XP): larger full-grown Champion Dog SVG
       with sleeker adult coat, collar & shiny tag
   ========================================================= */
(() => {
  const TIERS = [
    { id: 'common', name: 'Common', w: 55 },
    { id: 'uncommon', name: 'Uncommon', w: 28 },
    { id: 'rare', name: 'Rare', w: 12 },
    { id: 'ultra', name: 'Ultra Rare', w: 5 },
  ];

  // Coat styles: [highlight, midtone, shadow, secondary/chest/mark, nose/collar]
  // ear: 'flop' | 'perk' | 'long' | 'bat' | 'pom' | 'small'
  // tail: 'plume' | 'curl' | 'short' | 'wag' | 'pom'
  // body: 'std' | 'long' | 'stout' | 'fluff'
  const LIST = [
    // Common (55%)
    { id: 'golden', n: 'Golden Retriever', en: 'Champion Golden Retriever', t: 0, h: 'land',
      q: 'Brings back the ball before you even throw it.', eq: 'Loyal golden companion with a gleaming feathered coat.',
      ear: 'flop', tail: 'plume', body: 'std', mark: 'chest', c: ['#fde68a', '#d99b38', '#8a5612', '#fff7db', '#1e1b18'] },
    { id: 'lab', n: 'Yellow Lab', en: 'Champion Labrador', t: 0, h: 'land',
      q: 'Never met a snack or puddle it did not love.', eq: 'Strong, cheerful retriever ready for any adventure.',
      ear: 'flop', tail: 'wag', body: 'std', mark: 'chest', c: ['#fef3c7', '#e5c17b', '#9e7a3b', '#fffbeb', '#231f1b'] },
    { id: 'beagle', n: 'Beagle', en: 'Champion Beagle', t: 0, h: 'land',
      q: 'Follows every trail straight to the kitchen.', eq: 'Sharp-nosed tricolor tracker with endless energy.',
      ear: 'long', tail: 'wag', body: 'std', mark: 'saddle', c: ['#f5d0a9', '#c48143', '#272320', '#ffffff', '#18181b'] },
    { id: 'corgi', n: 'Pembroke Corgi', en: 'Royal Pembroke Corgi', t: 0, h: 'land',
      q: 'Short legs, maximum zoomie velocity.', eq: 'Regal little loaf with unmatched agility and radar ears.',
      ear: 'perk', tail: 'short', body: 'long', mark: 'corgi', c: ['#fdba74', '#d97724', '#853c0c', '#ffffff', '#1c1917'] },
    { id: 'pug', n: 'Pug', en: 'Grand Pug', t: 0, h: 'land',
      q: 'Snorts happily after solving a hard problem.', eq: 'Distinguished little pug with a tightly curled tail.',
      ear: 'small', tail: 'curl', body: 'stout', mark: 'mask', c: ['#f3dfc1', '#cbb089', '#7d6647', '#2b2420', '#18181b'] },

    // Uncommon (28%)
    { id: 'shiba', n: 'Shiba Inu', en: 'Noble Shiba Inu', t: 1, h: 'land',
      q: 'Gives dignified side-eye, secretly loves treats.', eq: 'Alert, poised shiba with plush sesame fur and curled tail.',
      ear: 'perk', tail: 'curl', body: 'std', mark: 'corgi', c: ['#fed7aa', '#d87228', '#7c360c', '#fff7ed', '#18181b'] },
    { id: 'husky', n: 'Siberian Husky', en: 'Alpha Siberian Husky', t: 1, h: 'land',
      q: 'Always has a dramatic opinion to sing about.', eq: 'Majestic snow-runner with bright icy blue eyes.',
      ear: 'perk', tail: 'plume', body: 'fluff', mark: 'husky', eye: '#38bdf8', c: ['#cbd5e1', '#52525b', '#18181b', '#ffffff', '#09090b'] },
    { id: 'dachshund', n: 'Dachshund', en: 'Champion Dachshund', t: 1, h: 'land',
      q: 'Long dog, big courage, relentless digger.', eq: 'Sleek chocolate-and-tan tunneling legend.',
      ear: 'long', tail: 'wag', body: 'long', mark: 'tanpts', c: ['#a86b42', '#6b3a1e', '#361a0b', '#e6a566', '#1c120c'] },
    { id: 'poodle', n: 'Toy Poodle', en: 'Show Champion Poodle', t: 1, h: 'land',
      q: 'Curly cloud with a PhD in fetch.', eq: 'Graceful show-cut poodle prancing with effortless style.',
      ear: 'pom', tail: 'pom', body: 'fluff', mark: 'none', c: ['#ffedd5', '#e2a36f', '#9a5b2c', '#fff7ed', '#271c16'] },

    // Rare (12%)
    { id: 'samoyed', n: 'Samoyed', en: 'Cloud King Samoyed', t: 2, h: 'land',
      q: '90% marshmallow fluff, 100% happy smile.', eq: 'Radiant snow-white fluff cloud glowing with joy.',
      ear: 'perk', tail: 'curl', body: 'fluff', mark: 'none', c: ['#ffffff', '#e2e8f0', '#94a3b8', '#ffffff', '#1e293b'] },
    { id: 'dalmatian', n: 'Dalmatian', en: 'Champion Dalmatian', t: 2, h: 'land',
      q: 'Sprints across the park without breaking a sweat.', eq: 'Sleek spotted runner with unmistakable elegance.',
      ear: 'flop', tail: 'wag', body: 'std', mark: 'spots', c: ['#ffffff', '#e5e7eb', '#9ca3af', '#18181b', '#111111'] },
    { id: 'aussie', n: 'Australian Shepherd', en: 'Agility Aussie', t: 2, h: 'land',
      q: 'Clears every agility ring in record time.', eq: 'Blue-merle champion with lightning reflexes.',
      ear: 'flop', tail: 'short', body: 'fluff', mark: 'merle', eye: '#38bdf8', c: ['#cbd5e1', '#64748b', '#1e293b', '#e29558', '#111827'] },
    { id: 'frenchie', n: 'French Bulldog', en: 'Velvet Frenchie', t: 2, h: 'land',
      q: 'Big bat ears tuned straight to treat bags.', eq: 'Compact, dapper French bulldog with boundless charm.',
      ear: 'bat', tail: 'short', body: 'stout', mark: 'chest', c: ['#f5e6d3', '#bfa68a', '#6b5844', '#fffaf5', '#1c1917'] },

    // Ultra Rare (5%)
    { id: 'bernese', n: 'Bernese Mountain Dog', en: 'Alpine Bernese', t: 3, h: 'land',
      q: 'Gentle giant built for mountain trails and naps.', eq: 'Magnificent tricolor Bernese with a snowy white blaze.',
      ear: 'flop', tail: 'plume', body: 'fluff', mark: 'bernese', c: ['#52525b', '#27272a', '#09090b', '#ffffff', '#d97724'] },
    { id: 'bordercollie', n: 'Border Collie', en: 'Master Border Collie', t: 3, h: 'land',
      q: 'Probably smarter than most algorithms.', eq: 'Classic black-and-white herding virtuoso.',
      ear: 'perk', tail: 'plume', body: 'std', mark: 'collie', c: ['#52525b', '#232329', '#09090b', '#ffffff', '#111111'] },
    { id: 'chow', n: 'Chow Chow', en: 'Imperial Chow Chow', t: 3, h: 'land',
      q: 'Fluffy lion-dog who takes lounging seriously.', eq: 'Plush cinnamon lion-maned chow with regal poise.',
      ear: 'small', tail: 'curl', body: 'fluff', mark: 'mane', c: ['#fdba74', '#c26024', '#6b2c0a', '#ffedd5', '#1c120c'] },
  ];

  let uid = 0;

  function drawEyes(x1, y1, r, col) {
    return `
      <g class="eyes-open">
        <circle cx="${x1}" cy="${y1}" r="${r}" fill="${col}"/>
        <circle cx="${x1 - r * .3}" cy="${y1 - r * .34}" r="${r * .42}" fill="#ffffff"/>
        <circle cx="${x1 + r * .28}" cy="${y1 + r * .28}" r="${r * .18}" fill="#ffffff" opacity=".65"/>
      </g>
      <g class="eyes-closed">
        <path d="M${x1 - r * 1.15} ${y1} Q${x1} ${y1 + r * 1.1} ${x1 + r * 1.15} ${y1}" fill="none" stroke="#18181b" stroke-width="2" stroke-linecap="round"/>
      </g>`;
  }

  function render(id, size = 108, evolved = false) {
    const d = LIST.find(x => x.id === id) || LIST[0];
    const [hi, mid, lo, sec, nose] = d.c;
    const p = 'd' + (++uid);
    const eyeCol = d.eye || '#18181b';
    const rim = `stroke="${hi}" stroke-opacity=".45" stroke-width="1"`;

    // Proportions: Puppies have larger round heads & shorter legs; Evolved Adults are sleeker, fuller & wear a collar + shiny tag!
    const isLong = d.body === 'long';
    const isStout = d.body === 'stout';
    const isFluff = d.body === 'fluff';

    const bx = isLong ? 53 : 51;
    const by = evolved ? 58 : 61;
    const brx = (isLong ? 25 : isStout ? 19 : 21) * (evolved ? 1.07 : .94);
    const bry = (isLong ? 12 : isFluff ? 16 : 14) * (evolved ? 1.04 : .96);

    const hx = isLong ? 25 : 28;
    const hy = evolved ? 37 : 41;
    const hrx = (isStout ? 14.5 : 13.5) * (evolved ? 1.02 : 1.08);
    const hry = (isStout ? 13 : 12) * (evolved ? 1.02 : 1.08);

    const legTop = by + bry * .48;
    const legH = (isLong ? 12 : isStout ? 14 : 18) * (evolved ? 1.12 : .85);
    const legW = isStout ? 7.8 : 6.6;
    const frontX = hx + 4;
    const backX = bx + brx * .44;

    // Tail shapes
    let tailArt = '';
    const tx = bx + brx - 3, ty = by - 2;
    if (d.tail === 'curl') {
      tailArt = `<path d="M${tx} ${ty} C${tx + 14} ${ty - 6} ${tx + 17} ${ty - 24} ${tx + 4} ${ty - 24} C${tx - 4} ${ty - 24} ${tx - 2} ${ty - 13} ${tx + 5} ${ty - 14}" fill="none" stroke="url(#${p}b)" stroke-width="${evolved ? 9 : 7.5}" stroke-linecap="round"/>`;
    } else if (d.tail === 'plume') {
      tailArt = `<path d="M${tx} ${ty + 2} C${tx + 16} ${ty - 2} ${tx + 24} ${ty - 20} ${tx + 14} ${ty - 28} C${tx + 6} ${ty - 20} ${tx + 6} ${ty - 8} ${tx - 2} ${ty - 3}Z" fill="url(#${p}b)" ${rim}/>`;
    } else if (d.tail === 'short') {
      tailArt = `<ellipse cx="${tx + 4}" cy="${ty - 2}" rx="${evolved ? 6.5 : 5.5}" ry="${evolved ? 5 : 4.2}" fill="url(#${p}h)" ${rim}/>`;
    } else if (d.tail === 'pom') {
      tailArt = `<path d="M${tx} ${ty} L${tx + 10} ${ty - 14}" stroke="${mid}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${tx + 12}" cy="${ty - 17}" r="${evolved ? 7.5 : 6}" fill="url(#${p}h)" ${rim}/>`;
    } else {
      tailArt = `<path d="M${tx - 1} ${ty + 1} Q${tx + 16} ${ty - 8} ${tx + 18} ${ty - 22}" fill="none" stroke="url(#${p}b)" stroke-width="${evolved ? 6.5 : 5.5}" stroke-linecap="round"/>`;
    }

    // Ear shapes
    let earArt = '';
    if (d.ear === 'perk') {
      earArt = `
        <polygon points="${hx - 5},${hy - hry + 3} ${hx - 10},${hy - hry - (evolved ? 14 : 11)} ${hx + 4},${hy - hry + 1}" fill="url(#${p}b)" ${rim}/>
        <polygon points="${hx + 3},${hy - hry + 2} ${hx + 10},${hy - hry - (evolved ? 15 : 11)} ${hx + 13},${hy - hry + 6}" fill="url(#${p}b)" ${rim}/>
        <polygon points="${hx + 5},${hy - hry + 2} ${hx + 9},${hy - hry - 9} ${hx + 11},${hy - hry + 4}" fill="#f5b8b8" opacity=".55"/>`;
    } else if (d.ear === 'bat') {
      earArt = `
        <ellipse cx="${hx - 6}" cy="${hy - hry - 4}" rx="5.5" ry="10.5" transform="rotate(-16 ${hx - 6} ${hy - hry - 4})" fill="url(#${p}b)" ${rim}/>
        <ellipse cx="${hx + 8}" cy="${hy - hry - 5}" rx="5.8" ry="11" transform="rotate(14 ${hx + 8} ${hy - hry - 5})" fill="url(#${p}b)" ${rim}/>
        <ellipse cx="${hx + 8}" cy="${hy - hry - 4}" rx="2.8" ry="6.5" transform="rotate(14 ${hx + 8} ${hy - hry - 4})" fill="#f5b8b8" opacity=".55"/>`;
    } else if (d.ear === 'long') {
      earArt = `<ellipse cx="${hx + 8}" cy="${hy + 4}" rx="6.8" ry="${evolved ? 14 : 12.5}" transform="rotate(-10 ${hx + 8} ${hy + 4})" fill="${lo}" ${rim}/>`;
    } else if (d.ear === 'pom') {
      earArt = `
        <circle cx="${hx + 9}" cy="${hy + 1}" r="7" fill="url(#${p}h)" ${rim}/>
        <circle cx="${hx + 10}" cy="${hy + 9}" r="6" fill="url(#${p}b)" ${rim}/>
        <circle cx="${hx - 1}" cy="${hy - hry + 1}" r="8.5" fill="url(#${p}h)" ${rim}/>`;
    } else if (d.ear === 'small') {
      earArt = `
        <ellipse cx="${hx - 6}" cy="${hy - hry + 4}" rx="4.8" ry="4.5" fill="${d.mark === 'mask' ? sec : lo}"/>
        <ellipse cx="${hx + 9}" cy="${hy - hry + 4}" rx="5.2" ry="5" fill="${d.mark === 'mask' ? sec : lo}"/>`;
    } else {
      // Floppy classic retriever / spaniel / dalmatian ear
      earArt = `<path d="M${hx + 4} ${hy - 7} C${hx + 15} ${hy - 5} ${hx + 16} ${hy + 11} ${hx + 8} ${hy + 13} C${hx + 2} ${hy + 12} ${hx + 2} ${hy + 1} ${hx + 4} ${hy - 7}Z" fill="${d.mark === 'spots' ? '#18181b' : lo}" ${rim}/>`;
    }

    // Breed-specific coat markings
    let markBody = '', markHead = '';
    if (d.mark === 'chest' || d.mark === 'corgi') {
      markBody = `<ellipse cx="${bx - brx * .45}" cy="${by + 3}" rx="${brx * .42}" ry="${bry * .68}" fill="${sec}" opacity=".9"/>`;
      if (d.mark === 'corgi') {
        markHead = `<ellipse cx="${hx - 4}" cy="${hy + 5}" rx="8" ry="5.5" fill="${sec}" opacity=".95"/>`;
      }
    } else if (d.mark === 'saddle') {
      markBody = `
        <ellipse cx="${bx + 2}" cy="${by - 2}" rx="${brx * .62}" ry="${bry * .68}" fill="${lo}"/>
        <ellipse cx="${bx - brx * .5}" cy="${by + 4}" rx="${brx * .38}" ry="${bry * .58}" fill="${sec}"/>`;
      markHead = `<ellipse cx="${hx - 7}" cy="${hy + 4}" rx="7.5" ry="5" fill="${sec}"/>`;
    } else if (d.mark === 'mask') {
      markHead = `<ellipse cx="${hx - 7}" cy="${hy + 3.5}" rx="7.5" ry="5.8" fill="${sec}" opacity=".92"/>`;
    } else if (d.mark === 'husky') {
      markBody = `<ellipse cx="${bx - 2}" cy="${by + 5}" rx="${brx * .72}" ry="${bry * .55}" fill="${sec}" opacity=".95"/>`;
      markHead = `<ellipse cx="${hx - 4}" cy="${hy + 4}" rx="10" ry="7.2" fill="${sec}" opacity=".95"/>`;
    } else if (d.mark === 'spots') {
      markBody = `
        <circle cx="${bx - 6}" cy="${by - 3}" r="3.4" fill="${sec}"/>
        <circle cx="${bx + 6}" cy="${by + 3}" r="4.1" fill="${sec}"/>
        <circle cx="${bx + 12}" cy="${by - 4}" r="2.6" fill="${sec}"/>
        <circle cx="${bx - 12}" cy="${by + 5}" r="2.4" fill="${sec}"/>`;
      markHead = `<circle cx="${hx - 2}" cy="${hy - 6}" r="2.5" fill="${sec}"/>`;
    } else if (d.mark === 'merle') {
      markBody = `
        <ellipse cx="${bx + 5}" cy="${by - 2}" rx="7" ry="5" fill="#1e293b" opacity=".55"/>
        <ellipse cx="${bx - brx * .45}" cy="${by + 4}" rx="8" ry="7" fill="#ffffff" opacity=".9"/>
        <circle cx="${bx - 3}" cy="${by + 4}" r="3.5" fill="${sec}" opacity=".85"/>`;
      markHead = `<ellipse cx="${hx - 6}" cy="${hy + 4}" rx="6.5" ry="4.5" fill="${sec}" opacity=".85"/>`;
    } else if (d.mark === 'bernese') {
      markBody = `<ellipse cx="${bx - brx * .48}" cy="${by + 4}" rx="8.5" ry="9" fill="#ffffff" opacity=".95"/>`;
      markHead = `
        <ellipse cx="${hx - 6}" cy="${hy + 5}" rx="6" ry="4" fill="#d97724" opacity=".95"/>
        <circle cx="${hx - 3}" cy="${hy - 5}" r="2.2" fill="#d97724"/>
        <path d="M${hx - 9} ${hy + 3} L${hx - 3} ${hy - 7}" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>`;
    } else if (d.mark === 'collie') {
      markBody = `<ellipse cx="${bx - brx * .48}" cy="${by + 2}" rx="9" ry="10" fill="#ffffff" opacity=".96"/>`;
      markHead = `<path d="M${hx - 10} ${hy + 4} Q${hx - 4} ${hy} ${hx - 1} ${hy - 9}" stroke="#ffffff" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    } else if (d.mark === 'tanpts') {
      markBody = `<ellipse cx="${bx - brx * .48}" cy="${by + 5}" rx="6.5" ry="5.5" fill="${sec}" opacity=".85"/>`;
      markHead = `<ellipse cx="${hx - 7}" cy="${hy + 5}" rx="5.5" ry="3.5" fill="${sec}" opacity=".9"/>`;
    } else if (d.mark === 'mane') {
      markBody = `<circle cx="${hx + 6}" cy="${hy + 10}" r="${evolved ? 17 : 14}" fill="url(#${p}h)" ${rim}/>`;
    }

    // Evolved Adult upgrades: sleek collar + gleaming medal tag + subtle chest fluff!
    const collar = evolved ? `
      <path d="M${hx + 1} ${hy + hry - 2} Q${hx + 10} ${hy + hry + 5} ${hx + 18} ${hy + hry - 3}" fill="none" stroke="#a855f7" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="${hx + 6}" cy="${hy + hry + 4}" r="3.8" fill="url(#${p}tag)" stroke="#92400e" stroke-width=".7"/>` : '';

    // Cute snout & nose
    const sx = hx - hrx * .78, sy = hy + 3;
    const snout = `
      <ellipse cx="${sx + 2}" cy="${sy + 1}" rx="${isStout ? 5.8 : 7.5}" ry="${isStout ? 4.4 : 4.8}" fill="${d.mark === 'mask' ? sec : (d.mark === 'corgi' || d.mark === 'husky' ? sec : hi)}"/>
      <ellipse cx="${sx - 3}" cy="${sy - 1}" rx="3.2" ry="2.4" fill="${nose === '#d97724' ? '#18181b' : nose}"/>
      <path d="M${sx - 2} ${sy + 2.5} Q${sx + 1} ${sy + 5.2} ${sx + 4} ${sy + 2.5}" fill="none" stroke="#18181b" stroke-width="1.3" stroke-linecap="round"/>`;

    const defs = `
      <defs>
        <radialGradient id="${p}b" cx="30%" cy="24%" r="74%">
          <stop offset="0%" stop-color="${hi}"/>
          <stop offset="58%" stop-color="${mid}"/>
          <stop offset="100%" stop-color="${lo}"/>
        </radialGradient>
        <radialGradient id="${p}h" cx="28%" cy="22%" r="72%">
          <stop offset="0%" stop-color="${hi}"/>
          <stop offset="62%" stop-color="${mid}"/>
          <stop offset="100%" stop-color="${lo}"/>
        </radialGradient>
        <radialGradient id="${p}tag" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#fef9c3"/><stop offset="55%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/>
        </radialGradient>
        <filter id="${p}s" x="-18%" y="-18%" width="136%" height="136%">
          <feDropShadow dx="0" dy="${evolved ? 4 : 3}" stdDeviation="${evolved ? 2.8 : 2}" flood-opacity=".26"/>
        </filter>
      </defs>`;

    const pawCol = d.mark === 'corgi' || d.mark === 'collie' || d.mark === 'bernese' || d.mark === 'husky' ? '#ffffff' : lo;
    const legCol = d.mark === 'spots' ? '#ffffff' : mid;

    const art = `
      <g class="tail">${tailArt}</g>
      <g class="legs">
        <rect class="leg-b" x="${backX - 4}" y="${legTop}" width="${legW}" height="${legH}" rx="${legW / 2}" fill="${lo}"/>
        <rect class="leg-b" x="${backX + 3}" y="${legTop}" width="${legW}" height="${legH}" rx="${legW / 2}" fill="${legCol}" ${rim}/>
        <ellipse class="leg-b" cx="${backX + 3 + legW / 2}" cy="${legTop + legH - 1}" rx="${legW * .58}" ry="2.8" fill="${pawCol}"/>
        <rect class="leg-f" x="${frontX - 4}" y="${legTop}" width="${legW}" height="${legH}" rx="${legW / 2}" fill="${lo}"/>
        <rect class="leg-f" x="${frontX + 2}" y="${legTop}" width="${legW}" height="${legH}" rx="${legW / 2}" fill="${legCol}" ${rim}/>
        <ellipse class="leg-f" cx="${frontX + 2 + legW / 2}" cy="${legTop + legH - 1}" rx="${legW * .58}" ry="2.8" fill="${pawCol}"/>
      </g>
      <g class="torso">
        <ellipse cx="${bx}" cy="${by}" rx="${brx}" ry="${bry}" fill="url(#${p}b)" ${rim}/>
        <ellipse cx="${bx - 4}" cy="${by - bry * .45}" rx="${brx * .48}" ry="${bry * .28}" fill="#ffffff" opacity=".26"/>
        ${markBody}
        ${collar}
        <ellipse cx="${hx}" cy="${hy}" rx="${hrx}" ry="${hry}" fill="url(#${p}h)" ${rim}/>
        <ellipse cx="${hx - 2}" cy="${hy - hry * .45}" rx="${hrx * .45}" ry="${hry * .25}" fill="#ffffff" opacity=".32"/>
        ${markHead}
        ${snout}
        ${drawEyes(hx - 4.5, hy - 1.5, evolved ? 3.1 : 3.5, eyeCol)}
        ${earArt}
      </g>`;

    return `<svg class="cr-svg${evolved ? ' cr-evolved-svg' : ''}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${defs}<g filter="url(#${p}s)">${art}</g></svg>`;
  }

  window.SZ_CREATURES = {
    TIERS,
    LIST,
    byId: Object.fromEntries(LIST.map(c => [c.id, c])),
    svg: (id, size) => render(id, size, false),
    render,
  };
})();
