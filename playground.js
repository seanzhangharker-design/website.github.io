/* =========================================================
   playground.js — Interactive Pet Playground (Park · Aquarium · Sandbox)
   Feed treats, jump pad, agility rings, fetch orb, aquarium bubbles/coral,
   sandbox sandcastle/treasure digging to grow & evolve your creature!
   ========================================================= */
(() => {
  const arena = $('#pgArena');
  if (!arena) return;

  const { render } = window.SZ_CREATURES;
  const thumb = $('#pgThumb'), nameEl = $('#pgName'), metaEl = $('#pgMeta');
  const xpText = $('#pgXpText'), stageText = $('#pgStageText'), barEl = $('#pgBar');
  const emptyEl = $('#pgEmpty');
  const rings = $$('.pg-ring', arena);
  const zoneBtns = $$('.pg-zone');
  const sfx = () => typeof ensureSfx === 'function' ? ensureSfx() : null;

  let zone = 'park';
  let castleLv = 0;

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

  function setZone(next) {
    zone = next;
    arena.dataset.zone = next;
    zoneBtns.forEach(b => b.classList.toggle('active', b.dataset.zone === next));
    window.SZ_ROAM?.setZone(next);
    if (next === 'aquarium') {
      window.SZ_ROAM?.playSplash();
      spawnAmbientBubbles(6);
    }
  }

  /* Ambient gentle rising bubbles in Aquarium */
  function spawnAmbientBubbles(count = 1) {
    if (zone !== 'aquarium') return;
    const r = arena.getBoundingClientRect();
    if (r.width < 80) return;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('span');
      const sz = 6 + Math.random() * 10;
      b.className = 'pg-bubble';
      b.style.width = sz + 'px'; b.style.height = sz + 'px';
      b.style.left = (10 + Math.random() * 80) + '%';
      b.style.bottom = (10 + Math.random() * 40) + 'px';
      arena.appendChild(b);
      b.animate([
        { transform: 'translate(0,0) scale(.6)', opacity: 0 },
        { opacity: .65, offset: .2 },
        { transform: `translate(${(Math.random() - .5) * 32}px,${-(r.height - 60)}px) scale(1.1)`, opacity: 0 }
      ], { duration: 2400 + Math.random() * 1800, easing: 'ease-out' }).onfinish = () => b.remove();
    }
  }
  setInterval(() => { if (zone === 'aquarium' && $('#playground').classList.contains('active')) spawnAmbientBubbles(2); }, 900);

  function requirePet() {
    const p = window.SZ_PETS?.getActive();
    if (!p) { window.SZ_PETS?.openSummon(); return false; }
    if (window.SZ_ROAM?.isBusy()) return false;
    return p;
  }

  /* ---------- FEED TREAT (works in all 3 zones) ---------- */
  async function feed(icon, xp, label) {
    if (!requirePet()) return;
    const r = arena.getBoundingClientRect();
    const rx = r.width * (.22 + Math.random() * .56);
    const ry = r.height * (.32 + Math.random() * .4);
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

  /* ---------- PARK: JUMP PAD ---------- */
  async function jumpPad() {
    if (!requirePet()) return;
    if (zone !== 'park') setZone('park');
    const pad = $('#pgPad'), pr = pad.getBoundingClientRect();
    pad.classList.add('lit');
    const ok = await window.SZ_ROAM.doJumpPad(pr.left + pr.width / 2, pr.top - 10);
    pad.classList.remove('lit');
    if (ok) window.SZ_PETS.addXp(15, 'jump');
  }

  /* ---------- PARK: AGILITY RINGS ---------- */
  async function ringCourse() {
    if (!requirePet()) return;
    if (zone !== 'park') setZone('park');
    const ok = await window.SZ_ROAM.runSequence(async ({ travel, fxAt, getSize }) => {
      const sz = getSize();
      const notes = [64, 69, 76];
      for (let i = 0; i < rings.length; i++) {
        const rg = rings[i], rr = rg.getBoundingClientRect();
        await travel(rr.left + rr.width / 2 - sz / 2, rr.top + rr.height / 2 - sz / 2, { speed: 1.35 });
        rg.classList.add('lit');
        const bus = sfx();
        if (bus) tone(bus, mtof(notes[i]), ctx.currentTime, .35, { type: 'triangle', vol: .07 });
        fxAt('✦', 0, -sz * .38, { dy: -26, size: 16, dur: 650 });
        setTimeout(() => rg.classList.remove('lit'), 700);
      }
      fxAt('COURSE +20 XP', 0, -sz * .48, { dy: -44, size: 13, dur: 1150 });
    });
    if (ok) window.SZ_PETS.addXp(20, 'rings');
  }

  /* ---------- AQUARIUM: BUBBLE STREAM ---------- */
  async function bubbleRide() {
    if (!requirePet()) return;
    const btn = $('#pgBubbles'), br = btn.getBoundingClientRect(), r = arena.getBoundingClientRect();
    btn.classList.add('lit');
    spawnAmbientBubbles(10);
    const ok = await window.SZ_ROAM.runSequence(async ({ travel, fxAt, getSize }) => {
      const sz = getSize();
      await travel(br.left + br.width / 2 - sz / 2, br.top - sz * .6, { speed: 1.3 });
      spawnAmbientBubbles(12);
      await travel(r.left + r.width * .35 - sz / 2, r.top + 48, { speed: 1.15 });
      fxAt('BUBBLES +16 XP', 0, -sz * .45, { dy: -40, size: 13, dur: 1100 });
    });
    btn.classList.remove('lit');
    if (ok) window.SZ_PETS.addXp(16, 'bubbles');
  }

  /* ---------- AQUARIUM: CORAL ARCH ---------- */
  async function coralSwim() {
    if (!requirePet()) return;
    const btn = $('#pgCoral'), r = arena.getBoundingClientRect();
    btn.classList.add('lit');
    const ok = await window.SZ_ROAM.runSequence(async ({ travel, fxAt, getSize }) => {
      const sz = getSize();
      await travel(r.left + r.width * .22 - sz / 2, r.top + r.height * .65 - sz / 2, { speed: 1.35 });
      await travel(r.left + r.width * .5 - sz / 2, r.top + r.height * .32 - sz / 2, { speed: 1.25 });
      await travel(r.left + r.width * .78 - sz / 2, r.top + r.height * .65 - sz / 2, { speed: 1.35 });
      fxAt('CORAL LOOP +20 XP', 0, -sz * .45, { dy: -40, size: 13, dur: 1100 });
    });
    btn.classList.remove('lit');
    if (ok) window.SZ_PETS.addXp(20, 'coral');
  }

  /* ---------- SANDBOX: BUILD SANDCASTLE ---------- */
  async function buildCastle() {
    if (!requirePet()) return;
    const btn = $('#pgCastle'), br = btn.getBoundingClientRect();
    btn.classList.add('lit');
    const nextLv = (castleLv % 5) + 1;
    const ok = await window.SZ_ROAM.doDig(br.left + br.width / 2 + 24, br.top - 12, `CASTLE LV.${nextLv} +18 XP`);
    btn.classList.remove('lit');
    if (ok) {
      castleLv = nextLv;
      $('#pgCastleLabel').textContent = `Castle Lv.${castleLv}`;
      window.SZ_PETS.addXp(18, 'castle');
    }
  }

  /* ---------- SANDBOX: DIG TREASURE ---------- */
  const FINDS = ['🐚 Shell', '✦ Star Shard', '💎 Crystal', '🦴 Ancient Fossil', '🪙 Relic'];
  async function digTreasure() {
    if (!requirePet()) return;
    const btn = $('#pgDig'), br = btn.getBoundingClientRect();
    btn.classList.add('lit');
    const found = FINDS[Math.floor(Math.random() * FINDS.length)];
    const ok = await window.SZ_ROAM.doDig(br.left + br.width / 2, br.top - 16, `${found} +22 XP`);
    btn.classList.remove('lit');
    if (ok) {
      const bus = sfx();
      if (bus) { tone(bus, 740, ctx.currentTime, .2, { type: 'triangle', vol: .06 }); tone(bus, 987, ctx.currentTime + .09, .3, { type: 'triangle', vol: .06 }); }
      window.szSay && window.szSay(`Found ${found} in the sandbox!`);
      window.SZ_PETS.addXp(22, 'dig');
    }
  }

  /* ---------- SANDBOX: SAND ROLL ---------- */
  async function sandRoll() {
    if (!requirePet()) return;
    const btn = $('#pgRoll'), r = arena.getBoundingClientRect();
    btn.classList.add('lit');
    const ok = await window.SZ_ROAM.runSequence(async ({ travel, fxAt, getSize }) => {
      const sz = getSize();
      await travel(r.left + r.width * .28 - sz / 2, r.top + r.height * .52 - sz / 2, { speed: 1.4 });
      await travel(r.left + r.width * .72 - sz / 2, r.top + r.height * .52 - sz / 2, { speed: 1.4 });
      fxAt('SAND ROLL +15 XP', 0, -sz * .45, { dy: -40, size: 13, dur: 1100 });
    });
    btn.classList.remove('lit');
    if (ok) window.SZ_PETS.addXp(15, 'sandroll');
  }

  /* ---------- PLAY FETCH (works in all zones) ---------- */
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
    const bus = sfx();
    if (bus) tone(bus, 440, ctx.currentTime, .12, { type: 'sine', vol: .05 });

    const ok = await window.SZ_ROAM.runSequence(async ({ travel, fxAt, sleep, getSize }) => {
      const sz = getSize();
      await sleep(360);
      await travel(r.left + x3 - sz / 2, r.top + y3 - sz / 2, { speed: 1.55 });
      orb.remove();
      const b2 = sfx();
      if (b2) tone(b2, 780, ctx.currentTime, .2, { type: 'triangle', vol: .06 });
      fxAt('CAUGHT! +20 XP', 0, -sz * .48, { dy: -42, size: 13, dur: 1100 });
    });
    orb.remove();
    if (ok) window.SZ_PETS.addXp(20, 'fetch');
  }

  /* ---------- HABITAT LAP ---------- */
  async function habitatLap() {
    if (!requirePet()) return;
    const r = arena.getBoundingClientRect();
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
    if (ok) window.SZ_PETS.addXp(18, 'lap');
  }

  /* ---------- WIRING ---------- */
  zoneBtns.forEach(b => b.addEventListener('click', () => setZone(b.dataset.zone)));
  $('#pgSummonBtn').onclick = () => window.SZ_PETS?.openSummon();
  $('#pgFeedBerry').onclick = () => feed('🍓', 15, 'BERRY');
  $('#pgFeedStar').onclick = () => feed('✦', 25, 'STARFRUIT');
  $('#pgFeedAmbrosia').onclick = () => feed('🍯', 40, 'AMBROSIA');
  $('#pgBowl').onclick = () => feed('🍓', 15, 'TREAT');
  $('#pgFlakes').onclick = () => feed('✧', 15, 'FLAKES');
  $('#pgPad').onclick = jumpPad;
  $('#pgPadBtn').onclick = jumpPad;
  $('#pgRingsBtn').onclick = ringCourse;
  rings.forEach(rg => rg.addEventListener('click', ringCourse));
  $('#pgBubbles').onclick = bubbleRide;
  $('#pgCoral').onclick = coralSwim;
  $('#pgCastle').onclick = buildCastle;
  $('#pgDig').onclick = digTreasure;
  $('#pgRoll').onclick = sandRoll;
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
