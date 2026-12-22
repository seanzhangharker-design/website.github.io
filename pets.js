/* =========================================================
   pets.js — bottom-right "Roll a Pet" RNG (gacha) with a saved collection
   Odds: Common 60% · Uncommon 25% · Rare 10% · Epic 4% · Legendary 1%
   ========================================================= */
(() => {
  const TIERS = [
    { id: 'common', name: 'Common', w: 60 },
    { id: 'uncommon', name: 'Uncommon', w: 25 },
    { id: 'rare', name: 'Rare', w: 10 },
    { id: 'epic', name: 'Epic', w: 4 },
    { id: 'legendary', name: 'Legendary', w: 1 },
  ];
  const PETS = [
    { id: 'corgi', e: '🐶', n: 'Boba the Corgi', t: 0, q: 'Wiggles at every math problem.' },
    { id: 'cat', e: '🐱', n: 'Mochi', t: 0, q: 'Sleeps on the keyboard. Types in his sleep.' },
    { id: 'hamster', e: '🐹', n: 'Nugget', t: 0, q: 'Runs 40 miles a night, goes nowhere.' },
    { id: 'bunny', e: '🐰', n: 'Clover', t: 0, q: 'Hops to conclusions (correctly).' },
    { id: 'frog', e: '🐸', n: 'Ribbit', t: 0, q: 'Leaps between topics.' },
    { id: 'fox', e: '🦊', n: 'Ember', t: 1, q: 'Clever, quick, and a little sly.' },
    { id: 'panda', e: '🐼', n: 'Bamboo', t: 1, q: 'Snack break at the top of the hour.' },
    { id: 'penguin', e: '🐧', n: 'Waddles', t: 1, q: 'Dressed for the awards ceremony.' },
    { id: 'owl', e: '🦉', n: 'Archimedes', t: 1, q: 'Stays up late for the hard problems.' },
    { id: 'otter', e: '🦦', n: 'Pebble', t: 2, q: 'Holds hands while sleeping. Wholesome.' },
    { id: 'octopus', e: '🐙', n: 'Inky', t: 2, q: 'Eight arms, eight practice sets.' },
    { id: 'hedgehog', e: '🦔', n: 'Sonic', t: 2, q: 'Gotta solve fast.' },
    { id: 'unicorn', e: '🦄', n: 'Stardust', t: 3, q: 'Sparkles when the answer is an integer.' },
    { id: 'wolf', e: '🐺', n: 'Luna', t: 3, q: 'Howls at full-moon proofs.' },
    { id: 'eagle', e: '🦅', n: 'Harker the Eagle', t: 4, q: 'Go Eagles! Soars over every defender.' },
    { id: 'dragon', e: '🐉', n: 'Pi the Dragon', t: 4, q: 'Breathes 3.14159265… and never repeats.' },
  ];
  const byId = Object.fromEntries(PETS.map(p => [p.id, p]));

  let S = { owned: {}, active: null, rolls: 0 };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem('sz-pets') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('sz-pets', JSON.stringify(S)); } catch (e) {} };

  /* ---------- markup ---------- */
  const root = document.createElement('div');
  root.className = 'pets'; root.id = 'pets';
  root.innerHTML = `
    <div class="pet-pop" id="petPop" hidden></div>
    <div class="pet-book mono" id="petBook" hidden></div>
    <button class="pet-friend" id="petFriend" hidden aria-label="Your pet"></button>
    <button class="pet-btn mono" id="petBookBtn" aria-label="Open pet collection" title="Collection">📖 <span id="petCount"></span></button>
    <button class="pet-btn pet-roll mono" id="rollPet" title="Roll a random pet (P)">🎲 ROLL PET</button>`;
  document.body.appendChild(root);
  const pop = $('#petPop'), book = $('#petBook'), friend = $('#petFriend');
  const say = m => window.szSay && window.szSay(m);

  /* ---------- sound ---------- */
  const live = () => typeof ctx !== 'undefined' && ctx && soundOn;
  const tick = () => live() && tone(master, 500 + Math.random() * 500, ctx.currentTime, .03, { type: 'square', vol: .02 });
  function chime(tier) {
    if (!live()) return;
    const notes = [72, 76, 79, 84, 88, 91], t = ctx.currentTime;
    for (let i = 0; i < tier + 2; i++) tone(master, mtof(notes[i]), t + i * .09, .4, { type: 'triangle', vol: .07 });
  }

  /* ---------- views ---------- */
  let lastPetId = null;
  function renderFriend() {
    const p = byId[S.active];
    friend.hidden = true; // the roaming pet (roam.js) replaces the inline friend
    window.szActivePet = p || null;
    if ((p ? p.id : null) !== lastPetId) { lastPetId = p ? p.id : null; dispatchEvent(new CustomEvent('szpet', { detail: p || null })); }
  }

  function renderCount() { $('#petCount').textContent = Object.keys(S.owned).length + '/' + PETS.length; }
  function renderBook() {
    const odds = TIERS.map(t => `${t.name} ${t.w}%`).join(' · ');
    book.innerHTML = `<h4>Pet collection</h4><div class="pet-grid">` + PETS.map(p => {
      const n = S.owned[p.id], tier = TIERS[p.t].id;
      return n ? `<button class="pet-cell tier-${tier}${S.active === p.id ? ' on' : ''}" data-equip="${p.id}" title="${p.n} · ${TIERS[p.t].name} — click to equip"><span>${p.e}</span>${n > 1 ? `<i>×${n}</i>` : ''}</button>`
               : `<div class="pet-cell locked" title="???"><span>❓</span></div>`;
    }).join('') + `</div><p class="small">Rolls: ${S.rolls}</p><p class="small odds">${odds}</p>`;
  }
  const closeAll = () => { pop.hidden = true; book.hidden = true; };

  /* ---------- the roll ---------- */
  let busy = false;
  function pick() {
    let r = Math.random() * 100, ti = 0;
    for (; ti < TIERS.length; ti++) { r -= TIERS[ti].w; if (r < 0) break; }
    ti = Math.min(ti, TIERS.length - 1);
    const pool = PETS.filter(p => p.t === ti);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function roll() {
    if (busy) return; busy = true; book.hidden = true;
    pop.hidden = false; pop.className = 'pet-pop rolling';
    pop.innerHTML = `<div class="reel" id="reel">🎲</div><p class="mono small">rolling…</p>`;
    const reel = $('#reel'); let n = 0;
    const iv = setInterval(() => {
      reel.textContent = PETS[Math.floor(Math.random() * PETS.length)].e; tick();
      if (++n >= 14) { clearInterval(iv); land(); }
    }, 85);
  }
  function land() {
    const p = pick(), tier = TIERS[p.t], isNew = !S.owned[p.id];
    S.rolls++; S.owned[p.id] = (S.owned[p.id] || 0) + 1;
    if (!S.active) S.active = p.id;
    save(); renderCount(); renderFriend();
    pop.className = 'pet-pop tier-' + tier.id;
    pop.innerHTML = `
      <div class="reel big">${p.e}</div>
      <p class="mono tier-label">${tier.name.toUpperCase()}${isNew ? ' · NEW!' : ' · ×' + S.owned[p.id]}</p>
      <h4>${p.n}</h4>
      <p class="small">“${p.q}”</p>
      <div class="pet-actions">
        <button class="btn mono" data-equip="${p.id}">${S.active === p.id ? 'Equipped ✓' : 'Equip'}</button>
        <button class="btn mono" data-act="again">Roll again</button>
      </div>`;
    chime(p.t);
    if (p.t >= 2 && window.szBurst) window.szBurst(innerWidth - 110, innerHeight - 170, p.t * 12);
    if (p.t === 4) say('✨ LEGENDARY! ' + p.n + ' joined the crew (1% odds)');
    busy = false;
  }

  /* ---------- events ---------- */
  $('#rollPet').onclick = roll;
  $('#petBookBtn').onclick = () => { pop.hidden = true; renderBook(); book.hidden = !book.hidden; };
  root.addEventListener('click', e => {
    const eq = e.target.closest('[data-equip]');
    if (eq) {
      S.active = eq.dataset.equip; save(); renderFriend();
      const p = byId[S.active]; say(p.e + ' ' + p.n + ' is now following you!');
      if (!book.hidden) renderBook(); else eq.textContent = 'Equipped ✓';
    }
    if (e.target.closest('[data-act="again"]')) roll();
  });
  friend.onclick = e => {
    const p = byId[S.active]; if (!p) return;
    friend.classList.remove('hop'); void friend.offsetWidth; friend.classList.add('hop');
    window.szBurst && window.szBurst(e.clientX, e.clientY, 8);
    say(p.e + ' ' + p.n + ': “' + p.q + '”');
  };
  document.addEventListener('pointerdown', e => { if (!root.contains(e.target)) closeAll(); });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    if (e.key.toLowerCase() === 'p') roll();
    if (e.key === 'Escape') closeAll();
  });

  renderCount(); renderFriend();
})();
