/* =========================================================
   playground.js — Interactive Pet Playground
   Feed treats, jump pad, agility ring course, fetch orb, and habitat laps
   to grow your mythical creature and evolve it at 100 XP!
   ========================================================= */
(() => {
  const arena = $('#pgArena');
  if (!arena) return;

  const { render } = window.SZ_CREATURES;
  const thumb = $('#pgThumb'), nameEl = $('#pgName'), metaEl = $('#pgMeta');
  const xpText = $('#pgXpText'), stageText = $('#pgStageText'), barEl = $('#pgBar');
  const emptyEl = $('#pgEmpty');
  const rings = $$('.pg-ring', arena);
  const live = () => typeof ctx !== 'undefined' && ctx && soundOn;

  function updateUI() {
    if (!window.SZ_PETS) return;
    const p = window.SZ_PETS.getActive();
    if (!p) {
      emptyEl.hidden = false;
      thumb.innerHTML = `<span class="mono muted">?</span>`;
      nameEl.textContent = 'No creature summoned';
      metaEl.innerHTML = 'Summon a mythical creature to play &amp; evolve';
      stageText.textContent = 'STAGE 0';
      xpText.textContent = '0 / 100 XP';
      barEl.style.width = '0%';
      return;
    }
    emptyEl.hidden = true;
    const st = window.SZ_PETS.getStage(p.id);
    thumb.innerHTML = render(p.id, 48, st.evolved);
    nameEl.textContent = window.SZ_PETS.displayName(p);
    metaEl.innerHTML = `<b>${st.label}</b> · ${window.SZ_PETS.HAB_LABEL[p.h]} · Size ${st.evolved ? 'MAX (Evolved)' : st.scale.toFixed(2) + '×'}`;
    stageText.textContent = st.evolved ? '✦ EVOLVED' : `STAGE ${st.stage} · ${st.label.toUpperCase()}`;
    xpText.textContent = st.evolved ? `${st.xp} XP · MAX` : `${st.xp} / ${st.next} XP`;
    barEl.style.width = st.pct + '%';
  }

  function requirePet() {
    const p = window.SZ_PETS?.getActive();
    if (!p) { window.SZ_PETS?.openSummon(); return false; }
    if (window.SZ_ROAM?.isBusy()) return false;
    return p;
  }

  /* ---------- FEED TREAT ---------- */
  async function feed(icon, xp, label) {
    if (!requirePet()) return;
    const r = arena.getBoundingClientRect();
    const rx = r.width * (.22 + Math.random() * .56);
    const ry = r.height * (.36 + Math.random() * .38);
    const treat = document.createElement('span');
    treat.className = 'pg-treat';
    treat.textContent = icon;
    treat.style.left = rx + 'px';
    treat.style.top = ry + 'px';
    arena.appendChild(treat);

    const ok = await window.SZ_ROAM.doEat(r.left + rx, r.top + ry, `${label} +${xp} XP`);
    treat.remove();
    if (ok) window.SZ_PETS.addXp(xp, 'feed');
  }

  /* ---------- JUMP PAD ---------- */
  async function jumpPad() {
    if (!requirePet()) return;
    const pad = $('#pgPad'), pr = pad.getBoundingClientRect();
    pad.classList.add('lit');
    const ok = await window.SZ_ROAM.doJumpPad(pr.left + pr.width / 2, pr.top - 10);
    pad.classList.remove('lit');
    if (ok) window.SZ_PETS.addXp(15, 'jump');
  }

  /* ---------- AGILITY RING COURSE ---------- */
  async function ringCourse() {
    if (!requirePet()) return;
    const ok = await window.SZ_ROAM.runSequence(async ({ travel, fxAt, getSize }) => {
      const sz = getSize();
      const notes = [64, 69, 76];
      for (let i = 0; i < rings.length; i++) {
        const rg = rings[i], rr = rg.getBoundingClientRect();
        await travel(rr.left + rr.width / 2 - sz / 2, rr.top + rr.height / 2 - sz / 2, { speed: 1.35 });
        rg.classList.add('lit');
        if (live()) tone(master, mtof(notes[i]), ctx.currentTime, .35, { type: 'triangle', vol: .07 });
        fxAt('✦', 0, -sz * .38, { dy: -26, size: 16, dur: 650 });
        setTimeout(() => rg.classList.remove('lit'), 700);
      }
      fxAt('COURSE +20 XP', 0, -sz * .48, { dy: -44, size: 13, dur: 1150 });
    });
    if (ok) window.SZ_PETS.addXp(20, 'rings');
  }

  /* ---------- PLAY FETCH ---------- */
  async function playFetch() {
    if (!requirePet()) return;
    const r = arena.getBoundingClientRect();
    const orb = document.createElement('div');
    orb.className = 'pg-orb';
    const x1 = r.width * .18, y1 = r.height * .65;
    const x2 = r.width * (.65 + Math.random() * .2), y2 = r.height * (.25 + Math.random() * .35);
    const x3 = r.width * (.25 + Math.random() * .5), y3 = r.height * (.45 + Math.random() * .28);
    orb.style.left = x1 + 'px'; orb.style.top = y1 + 'px';
    arena.appendChild(orb);

    orb.animate([
      { left: x1 + 'px', top: y1 + 'px' },
      { left: x2 + 'px', top: y2 + 'px', offset: .55 },
      { left: x3 + 'px', top: y3 + 'px' }
    ], { duration: 750, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    if (live()) tone(master, 440, ctx.currentTime, .12, { type: 'sine', vol: .05 });

    const ok = await window.SZ_ROAM.runSequence(async ({ travel, fxAt, sleep, getSize }) => {
      const sz = getSize();
      await sleep(360);
      await travel(r.left + x3 - sz / 2, r.top + y3 - sz / 2, { speed: 1.55 });
      orb.remove();
      if (live()) tone(master, 780, ctx.currentTime, .2, { type: 'triangle', vol: .06 });
      fxAt('CAUGHT! +20 XP', 0, -sz * .48, { dy: -42, size: 13, dur: 1100 });
    });
    orb.remove();
    if (ok) window.SZ_PETS.addXp(20, 'fetch');
  }

  /* ---------- HABITAT LAP ---------- */
  async function habitatLap() {
    if (!requirePet()) return;
    const r = arena.getBoundingClientRect();
    const trackBtn = $('#pgTrack');
    trackBtn.classList.add('lit');
    const ok = await window.SZ_ROAM.runSequence(async ({ travel, fxAt, getSize }) => {
      const sz = getSize();
      const pts = [
        [r.left + r.width * .16 - sz / 2, r.top + r.height * .28 - sz / 2],
        [r.left + r.width * .82 - sz / 2, r.top + r.height * .32 - sz / 2],
        [r.left + r.width * .76 - sz / 2, r.top + r.height * .72 - sz / 2],
        [r.left + r.width * .24 - sz / 2, r.top + r.height * .66 - sz / 2],
      ];
      for (const [tx, ty] of pts) await travel(tx, ty, { speed: 1.45 });
      fxAt('LAP +18 XP', 0, -sz * .48, { dy: -44, size: 13, dur: 1100 });
    });
    trackBtn.classList.remove('lit');
    if (ok) window.SZ_PETS.addXp(18, 'lap');
  }

  /* ---------- WIRING ---------- */
  $('#pgSummonBtn').onclick = () => window.SZ_PETS?.openSummon();
  $('#pgFeedBerry').onclick = () => feed('🍓', 15, 'BERRY');
  $('#pgFeedStar').onclick = () => feed('✦', 25, 'STARFRUIT');
  $('#pgFeedAmbrosia').onclick = () => feed('🍯', 40, 'AMBROSIA');
  $('#pgBowl').onclick = () => feed('🍓', 15, 'TREAT');
  $('#pgPad').onclick = jumpPad;
  $('#pgPadBtn').onclick = jumpPad;
  $('#pgRingsBtn').onclick = ringCourse;
  rings.forEach(rg => rg.addEventListener('click', ringCourse));
  $('#pgFetchBtn').onclick = playFetch;
  $('#pgTrack').onclick = habitatLap;
  $('#pgTrackBtn').onclick = habitatLap;
  $('#pgTrickBtn').onclick = () => { if (requirePet()) window.SZ_ROAM.doTrick(); };

  addEventListener('szpet', updateUI);
  addEventListener('szgrowth', updateUI);
  addEventListener('szevolve', updateUI);
  addEventListener('sztab', e => { if (e.detail === 'playground') updateUI(); });

  updateUI();
})();
