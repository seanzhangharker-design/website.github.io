/* =========================================================
   pets.js — bottom-right Mythical Creature RNG with saved collection
   Odds: Common 60% · Uncommon 25% · Rare 10% · Epic 4% · Legendary 1%
   ========================================================= */
(() => {
  const { TIERS, LIST: PETS, byId, svg } = window.SZ_CREATURES;
  const HAB_LABEL = { land: 'Land · Runs', sea: 'Sea · Swims', sky: 'Sky · Flies' };

  let S = { owned: {}, active: null, rolls: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem('sz-myth-pets') || 'null');
    if (saved) S = Object.assign(S, saved);
    else {
      // Carry over dragon & roll count if returning from previous version
      const old = JSON.parse(localStorage.getItem('sz-pets') || 'null');
      if (old?.owned?.dragon) { S.owned.dragon = old.owned.dragon; S.active = 'dragon'; }
      if (old?.rolls) S.rolls = old.rolls;
    }
  } catch (e) {}
  // Sanitize in case of stale IDs
  Object.keys(S.owned).forEach(k => { if (!byId[k]) delete S.owned[k]; });
  if (S.active && !byId[S.active]) S.active = Object.keys(S.owned)[0] || null;
  const save = () => { try { localStorage.setItem('sz-myth-pets', JSON.stringify(S)); } catch (e) {} };

  /* ---------- markup ---------- */
  const root = document.createElement('div');
  root.className = 'pets'; root.id = 'pets';
  root.innerHTML = `
    <div class="pet-pop" id="petPop" hidden></div>
    <div class="pet-book mono" id="petBook" hidden></div>
    <button class="pet-btn mono" id="petBookBtn" aria-label="Open creature collection" title="Collection">📖 <span id="petCount"></span></button>
    <button class="pet-btn pet-roll mono" id="rollPet" title="Summon a mythical creature (P)">✦ Summon</button>`;
  document.body.appendChild(root);
  const pop = $('#petPop'), book = $('#petBook');
  const say = m => window.szSay && window.szSay(m);

  /* ---------- sound ---------- */
  const live = () => typeof ctx !== 'undefined' && ctx && soundOn;
  const tick = () => live() && tone(master, 460 + Math.random() * 420, ctx.currentTime, .03, { type: 'sine', vol: .02 });
  function chime(tier) {
    if (!live()) return;
    const notes = [69, 72, 76, 81, 84, 88], t = ctx.currentTime;
    for (let i = 0; i < tier + 2; i++) tone(master, mtof(notes[i]), t + i * .085, .45, { type: 'triangle', vol: .06 });
  }

  /* ---------- views ---------- */
  let lastPetId = null;
  function broadcast() {
    const p = byId[S.active] || null;
    window.szActivePet = p;
    const id = p ? p.id : null;
    if (id !== lastPetId) {
      lastPetId = id;
      dispatchEvent(new CustomEvent('szpet', { detail: p }));
    }
  }

  function renderCount() { $('#petCount').textContent = Object.keys(S.owned).length + '/' + PETS.length; }
  function renderBook() {
    const odds = TIERS.map(t => `${t.name} ${t.w}%`).join(' · ');
    book.innerHTML = `<h4>Mythical Compendium</h4><div class="pet-grid">` + PETS.map(p => {
      const n = S.owned[p.id], tier = TIERS[p.t].id;
      return n
        ? `<button class="pet-cell tier-${tier}${S.active === p.id ? ' on' : ''}" data-equip="${p.id}" title="${p.n} (${TIERS[p.t].name} · ${HAB_LABEL[p.h]}) — click to equip">${svg(p.id, 56)}${n > 1 ? `<i>×${n}</i>` : ''}</button>`
        : `<div class="pet-cell locked" title="Undiscovered"><span>?</span></div>`;
    }).join('') + `</div><p class="small">Summons: ${S.rolls} · Click anywhere to move · Space for trick</p><p class="small odds">${odds}</p>`;
  }
  const closeAll = () => { pop.hidden = true; book.hidden = true; };

  /* ---------- the summon roll ---------- */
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
    pop.innerHTML = `<div class="reel" id="reel">${svg(PETS[0].id, 108)}</div><p class="mono small">summoning…</p>`;
    const reel = $('#reel'); let n = 0;
    const iv = setInterval(() => {
      const randPet = PETS[Math.floor(Math.random() * PETS.length)];
      reel.innerHTML = svg(randPet.id, 108);
      tick();
      if (++n >= 13) { clearInterval(iv); land(); }
    }, 85);
  }
  function land() {
    const p = pick(), tier = TIERS[p.t], isNew = !S.owned[p.id];
    S.rolls++; S.owned[p.id] = (S.owned[p.id] || 0) + 1;
    S.active = p.id; // auto-equip newly summoned creature so user sees it right away
    save(); renderCount(); broadcast();
    pop.className = 'pet-pop tier-' + tier.id;
    pop.innerHTML = `
      <div class="reel big">${svg(p.id, 128)}</div>
      <p class="mono tier-label">${tier.name.toUpperCase()}${isNew ? ' · NEW' : ' · ×' + S.owned[p.id]}</p>
      <h4>${p.n}</h4>
      <p class="mono hab-tag">${HAB_LABEL[p.h]}</p>
      <p class="small">“${p.q}”</p>
      <div class="pet-actions">
        <button class="btn mono" data-equip="${p.id}">Active ✓</button>
        <button class="btn ghost mono" data-act="again">Summon again</button>
      </div>`;
    chime(p.t);
    if (p.t === 4) say('Legendary summoned: ' + p.n + ' (1% odds)');
    busy = false;
  }

  /* ---------- events ---------- */
  $('#rollPet').onclick = roll;
  $('#petBookBtn').onclick = () => { pop.hidden = true; renderBook(); book.hidden = !book.hidden; };
  root.addEventListener('click', e => {
    const eq = e.target.closest('[data-equip]');
    if (eq) {
      S.active = eq.dataset.equip; save(); broadcast();
      const p = byId[S.active]; say(p.n + ' summoned — click anywhere or press Space');
      if (!book.hidden) renderBook(); else eq.textContent = 'Active ✓';
    }
    if (e.target.closest('[data-act="again"]')) roll();
  });
  document.addEventListener('pointerdown', e => { if (!root.contains(e.target)) closeAll(); });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    if (e.key.toLowerCase() === 'p') roll();
    if (e.key === 'Escape') closeAll();
  });

  renderCount(); broadcast();
})();
