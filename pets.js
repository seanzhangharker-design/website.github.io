/* =========================================================
   pets.js — Real-Life Dog RNG, Collection, Growth & Evolution
   Tiers: Common 55% · Uncommon 28% · Rare 12% · Ultra Rare 5%
   Growth: 0–39 XP (Puppy) -> 40–99 XP (Junior) -> 100+ XP (Champion Adult)
   ========================================================= */
(() => {
  const { TIERS, LIST: PETS, byId, render } = window.SZ_CREATURES;
  const EVOLVE_XP = 100;

  let S = { owned: {}, xp: {}, active: null, rolls: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem('sz-dogs') || 'null');
    if (saved) S = Object.assign(S, saved);
  } catch (e) {}
  if (!S.xp || typeof S.xp !== 'object') S.xp = {};
  Object.keys(S.owned).forEach(k => { if (!byId[k]) delete S.owned[k]; });
  if (S.active && !byId[S.active]) S.active = Object.keys(S.owned)[0] || null;
  const save = () => { try { localStorage.setItem('sz-dogs', JSON.stringify(S)); } catch (e) {} };

  /* ---------- growth & evolution math ---------- */
  function getXp(id) { return Math.max(0, Math.floor(S.xp[id] || 0)); }
  function getStage(id) {
    const xp = getXp(id);
    if (xp >= EVOLVE_XP) {
      return { stage: 3, label: 'Champion Adult', evolved: true, scale: 1.38, pct: 100, xp, next: EVOLVE_XP };
    }
    if (xp >= 40) {
      return { stage: 2, label: 'Junior', evolved: false, scale: +(1.14 + ((xp - 40) / 60) * .26).toFixed(3), pct: xp, xp, next: EVOLVE_XP };
    }
    return { stage: 1, label: 'Puppy', evolved: false, scale: +(0.90 + (xp / 40) * .24).toFixed(3), pct: xp, xp, next: EVOLVE_XP };
  }
  const displayName = p => (p && getStage(p.id).evolved ? p.en : p?.n || '');
  const displayQuote = p => (p && getStage(p.id).evolved ? p.eq : p?.q || '');

  /* ---------- sound ---------- */
  const bus = () => typeof ensureSfx === 'function' ? ensureSfx() : null;
  const tick = () => { const b = bus(); if (b) tone(b, 460 + Math.random() * 420, ctx.currentTime, .03, { type: 'sine', vol: .02 }); };
  function chime(tier) {
    const b = bus(); if (!b) return;
    const notes = [69, 72, 76, 81, 84], t = ctx.currentTime;
    for (let i = 0; i < tier + 2; i++) tone(b, mtof(notes[i]), t + i * .085, .45, { type: 'triangle', vol: .06 });
  }
  function evolveChime() {
    const b = bus(); if (!b) return;
    const notes = [60, 64, 67, 72, 76, 79, 84], t = ctx.currentTime;
    notes.forEach((n, i) => tone(b, mtof(n), t + i * .09, .75, { type: 'triangle', vol: .08, attack: .02 }));
  }

  /* ---------- markup ---------- */
  const root = document.createElement('div');
  root.className = 'pets'; root.id = 'pets';
  root.innerHTML = `
    <div class="pet-pop" id="petPop" hidden></div>
    <div class="pet-book mono" id="petBook" hidden></div>
    <button class="pet-btn mono" id="ballBtn" aria-label="Throw a ball for your dog" title="Spawn / throw tennis ball (B)">🎾 Ball</button>
    <button class="pet-btn mono" id="petBookBtn" aria-label="Open dog collection" title="Collection">📖 <span id="petCount"></span></button>
    <button class="pet-btn pet-roll mono" id="rollPet" title="Adopt a random dog (P)">🐾 Adopt Dog</button>`;
  document.body.appendChild(root);
  const pop = $('#petPop'), book = $('#petBook');
  const say = m => window.szSay && window.szSay(m);

  /* ---------- views & events ---------- */
  let lastPetId = null;
  function broadcast(force = false) {
    const p = byId[S.active] || null;
    window.szActivePet = p;
    const id = p ? p.id : null;
    if (force || id !== lastPetId) {
      lastPetId = id;
      dispatchEvent(new CustomEvent('szpet', { detail: p }));
    }
  }

  function addXp(amount, reason = '') {
    const p = byId[S.active];
    if (!p || !amount) return null;
    const before = getXp(p.id);
    const after = before + amount;
    S.xp[p.id] = after;
    save();
    const info = getStage(p.id);
    const justEvolved = before < EVOLVE_XP && after >= EVOLVE_XP;
    const grewStage = before < 40 && after >= 40;
    if (!book.hidden) renderBook();

    dispatchEvent(new CustomEvent('szgrowth', {
      detail: { pet: p, xp: after, delta: amount, reason, info, justEvolved, grewStage }
    }));

    if (justEvolved) {
      evolveChime();
      say(`✦ ${p.n} grew into ${p.en}!`);
      dispatchEvent(new CustomEvent('szevolve', { detail: { pet: p, info } }));
    } else if (grewStage) {
      chime(2);
      say(`${p.n} grew larger!`);
    }
    return { xp: after, info, justEvolved, grewStage };
  }

  function renderCount() { $('#petCount').textContent = Object.keys(S.owned).length + '/' + PETS.length; }
  function renderBook() {
    const odds = TIERS.map(t => `${t.name} ${t.w}%`).join(' · ');
    book.innerHTML = `<h4>Dog Collection</h4><div class="pet-grid">` + PETS.map(p => {
      const n = S.owned[p.id], tier = TIERS[p.t].id, st = getStage(p.id);
      if (!n) return `<div class="pet-cell locked" title="Undiscovered"><span>?</span></div>`;
      const name = st.evolved ? p.en : p.n;
      const badge = st.evolved ? `<b class="ev-star" title="Fully Grown">✦</b>` : '';
      return `<button class="pet-cell tier-${tier}${S.active === p.id ? ' on' : ''}${st.evolved ? ' is-evolved' : ''}" data-equip="${p.id}" title="${name} (${TIERS[p.t].name} · ${st.label}) — click to equip">${render(p.id, 56, st.evolved)}${badge}${n > 1 ? `<i>×${n}</i>` : ''}</button>`;
    }).join('') + `</div><p class="small">Rolls: ${S.rolls} · Throw the ball or press Space to grow</p><p class="small odds">${odds}</p>`;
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
    if (busy || document.body.classList.contains('locked')) return;
    busy = true; book.hidden = true;
    pop.hidden = false; pop.className = 'pet-pop rolling';
    pop.innerHTML = `<div class="reel" id="reel">${render(PETS[0].id, 108, false)}</div><p class="mono small">finding a pup…</p>`;
    const reel = $('#reel'); let n = 0;
    const iv = setInterval(() => {
      const randPet = PETS[Math.floor(Math.random() * PETS.length)];
      reel.innerHTML = render(randPet.id, 108, false);
      tick();
      if (++n >= 13) { clearInterval(iv); land(); }
    }, 85);
  }
  function land() {
    const p = pick(), tier = TIERS[p.t], isNew = !S.owned[p.id];
    S.rolls++; S.owned[p.id] = (S.owned[p.id] || 0) + 1;
    S.active = p.id;
    const st = getStage(p.id);
    save(); renderCount(); broadcast(true);
    pop.className = 'pet-pop tier-' + tier.id;
    pop.innerHTML = `
      <div class="reel big">${render(p.id, 128, st.evolved)}</div>
      <p class="mono tier-label">${tier.name.toUpperCase()}${st.evolved ? ' · CHAMPION' : ''}${isNew ? ' · NEW' : ' · ×' + S.owned[p.id]}</p>
      <h4>${displayName(p)}</h4>
      <p class="small">“${displayQuote(p)}”</p>
      <div class="pet-actions">
        <button class="btn mono" data-act="ball">🎾 Throw Ball</button>
        <button class="btn ghost mono" data-act="again">Adopt again</button>
      </div>`;
    chime(p.t);
    if (p.t === 3) say('Ultra Rare pup found: ' + displayName(p) + ' (5% odds)');
    busy = false;
  }

  /* ---------- events ---------- */
  $('#rollPet').onclick = roll;
  $('#ballBtn').onclick = () => window.SZ_BALL && window.SZ_BALL.toss();
  $('#petBookBtn').onclick = () => { pop.hidden = true; renderBook(); book.hidden = !book.hidden; };
  root.addEventListener('click', e => {
    const eq = e.target.closest('[data-equip]');
    if (eq) {
      S.active = eq.dataset.equip; save(); broadcast(true);
      const p = byId[S.active]; say(displayName(p) + ' is with you — click Ball to play fetch!');
      if (!book.hidden) renderBook();
    }
    if (e.target.closest('[data-act="again"]')) roll();
    if (e.target.closest('[data-act="ball"]')) {
      closeAll();
      window.SZ_BALL && window.SZ_BALL.toss();
    }
  });
  document.addEventListener('pointerdown', e => { if (!root.contains(e.target)) closeAll(); });
  addEventListener('keydown', e => {
    if (document.body.classList.contains('locked')) return;
    if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    if (e.key.toLowerCase() === 'p') roll();
    if (e.key.toLowerCase() === 'b') window.SZ_BALL && window.SZ_BALL.toss();
    if (e.key === 'Escape') closeAll();
  });

  window.SZ_PETS = {
    EVOLVE_XP,
    getActive: () => byId[S.active] || null,
    getXp,
    getStage,
    displayName,
    displayQuote,
    addXp,
    openSummon: roll,
  };

  renderCount(); broadcast(true);
})();
