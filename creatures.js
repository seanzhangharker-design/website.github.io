/* =========================================================
   creatures.js — 16 Real-Life Dog Breeds (Realistic Transparent Cutouts)
   Tiers: Common (55%) · Uncommon (28%) · Rare (12%) · Ultra Rare (5%)
   ========================================================= */
(() => {
  const TIERS = [
    { id: 'common', name: 'Common', w: 55 },
    { id: 'uncommon', name: 'Uncommon', w: 28 },
    { id: 'rare', name: 'Rare', w: 12 },
    { id: 'ultra', name: 'Ultra Rare', w: 5 },
  ];

  const LIST = [
    // Common (55%)
    { id: 'golden', n: 'Golden Retriever', en: 'Champion Golden Retriever', t: 0, h: 'land', img: 'assets/img/dogs/golden.webp',
      q: 'Brings back the ball before you even throw it.', eq: 'Loyal golden companion with a gleaming feathered coat.' },
    { id: 'lab', n: 'Yellow Lab', en: 'Champion Labrador', t: 0, h: 'land', img: 'assets/img/dogs/lab.webp',
      q: 'Never met a snack or tennis ball it did not love.', eq: 'Strong, cheerful retriever always ready for fetch.' },
    { id: 'beagle', n: 'Beagle', en: 'Champion Beagle', t: 0, h: 'land', img: 'assets/img/dogs/beagle.webp',
      q: 'Follows every trail straight to the kitchen.', eq: 'Sharp-nosed tricolor tracker with endless energy.' },
    { id: 'corgi', n: 'Pembroke Corgi', en: 'Royal Pembroke Corgi', t: 0, h: 'land', img: 'assets/img/dogs/corgi.webp',
      q: 'Short legs, maximum zoomie velocity.', eq: 'Regal little loaf with unmatched agility and radar ears.' },
    { id: 'pug', n: 'Pug', en: 'Grand Pug', t: 0, h: 'land', img: 'assets/img/dogs/pug.webp',
      q: 'Snorts happily after solving a hard puzzle.', eq: 'Distinguished little pug with a tightly curled tail.' },

    // Uncommon (28%)
    { id: 'shiba', n: 'Shiba Inu', en: 'Noble Shiba Inu', t: 1, h: 'land', img: 'assets/img/dogs/shiba.webp',
      q: 'Gives dignified side-eye, secretly loves fetch.', eq: 'Alert, poised shiba with plush sesame fur.' },
    { id: 'husky', n: 'Siberian Husky', en: 'Alpha Siberian Husky', t: 1, h: 'land', img: 'assets/img/dogs/husky.webp',
      q: 'Always has a dramatic opinion to sing about.', eq: 'Majestic snow-runner with bright icy blue eyes.' },
    { id: 'dachshund', n: 'Dachshund', en: 'Champion Dachshund', t: 1, h: 'land', img: 'assets/img/dogs/dachshund.webp',
      q: 'Long dog, big courage, relentless chaser.', eq: 'Sleek chocolate-and-tan champion sprinter.' },
    { id: 'poodle', n: 'Standard Poodle', en: 'Show Champion Poodle', t: 1, h: 'land', img: 'assets/img/dogs/poodle.webp',
      q: 'Curly coat with a PhD in fetch.', eq: 'Graceful show-cut poodle prancing with effortless style.' },

    // Rare (12%)
    { id: 'samoyed', n: 'Samoyed', en: 'Cloud King Samoyed', t: 2, h: 'land', img: 'assets/img/dogs/samoyed.webp',
      q: '90% marshmallow fluff, 100% happy smile.', eq: 'Radiant snow-white fluff cloud glowing with joy.' },
    { id: 'dalmatian', n: 'Dalmatian', en: 'Champion Dalmatian', t: 2, h: 'land', img: 'assets/img/dogs/dalmatian.webp',
      q: 'Sprints across the page without breaking a sweat.', eq: 'Sleek spotted runner with unmistakable elegance.' },
    { id: 'aussie', n: 'Australian Shepherd', en: 'Agility Aussie', t: 2, h: 'land', img: 'assets/img/dogs/aussie.webp',
      q: 'Catches every thrown ball in record time.', eq: 'Blue-merle champion with lightning reflexes.' },
    { id: 'frenchie', n: 'French Bulldog', en: 'Velvet Frenchie', t: 2, h: 'land', img: 'assets/img/dogs/frenchie.webp',
      q: 'Big bat ears tuned straight to treat bags.', eq: 'Compact, dapper French bulldog with boundless charm.' },

    // Ultra Rare (5%)
    { id: 'bernese', n: 'Bernese Mountain Dog', en: 'Alpine Bernese', t: 3, h: 'land', img: 'assets/img/dogs/bernese.webp',
      q: 'Gentle giant built for mountain trails and naps.', eq: 'Magnificent tricolor Bernese with a snowy white blaze.' },
    { id: 'bordercollie', n: 'Border Collie', en: 'Master Border Collie', t: 3, h: 'land', img: 'assets/img/dogs/bordercollie.webp',
      q: 'Probably smarter than most algorithms.', eq: 'Classic black-and-white herding virtuoso.' },
    { id: 'chow', n: 'Chow Chow', en: 'Imperial Chow Chow', t: 3, h: 'land', img: 'assets/img/dogs/chow.webp',
      q: 'Fluffy lion-dog who takes lounging seriously.', eq: 'Plush cinnamon lion-maned chow with regal poise.' },
  ];

  function render(id, size = 112, evolved = false) {
    const d = LIST.find(x => x.id === id) || LIST[0];
    return `<img class="cr-img${evolved ? ' cr-champ' : ''}" src="${d.img}" width="${size}" height="${size}" alt="${evolved ? d.en : d.n}" draggable="false">`;
  }

  window.SZ_CREATURES = {
    TIERS,
    LIST,
    byId: Object.fromEntries(LIST.map(c => [c.id, c])),
    svg: (id, size) => render(id, size, false),
    render,
  };
})();
