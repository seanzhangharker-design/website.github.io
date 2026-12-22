/* =========================================================
   roam.js — your equipped pet roams the screen
   • hops around while you scroll
   • runs/hops to wherever you click or tap
   • Space key = a unique trick for each pet
   Needs: $ (script.js), window.szActivePet + 'szpet' event (pets.js)
   ========================================================= */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SZ = 46;
  const el = document.createElement('div');
  el.id = 'roamPet'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="rp-trick"><div class="rp-face"></div></div>';
  document.body.appendChild(el);
  const T = el.firstChild, F = T.firstChild;

  let pet = null, px = 0, py = 0, busy = false, moving = null, token = 0, idleSince = performance.now(), hinted = false;

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const place = () => { el.style.transform = `translate(${px}px,${py}px)`; };
  const C = () => ({ x: px + SZ / 2, y: py + SZ / 2 });
  const live = () => typeof ctx !== 'undefined' && ctx && soundOn;
  const face = dx => { if (Math.abs(dx) > 4) F.style.transform = dx > 0 ? 'scaleX(-1)' : 'scaleX(1)'; };
  const facingRight = () => F.style.transform.includes('-1');
  const bounds = (x, y) => [clamp(x, 8, innerWidth - SZ - 8), clamp(y, 70, innerHeight - SZ - 100)];

  /* ---------- little effects ---------- */
  function fx(ch, x, y, { dx = 0, dy = -70, rot = 0, dur = 900, size = 22, scale = 1 } = {}) {
    const s = document.createElement('span');
    s.className = 'rp-fx'; s.textContent = ch; s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.fontSize = size + 'px';
    document.body.appendChild(s);
    s.animate([
      { transform: 'translate(-50%,-50%) scale(.5)', opacity: 1 },
      { opacity: 1, offset: .6 },
      { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${rot}deg) scale(${scale})`, opacity: 0 }
    ], { duration: dur, easing: 'ease-out' }).onfinish = () => s.remove();
  }
  const fxAt = (ch, ox, oy, o) => { const c = C(); fx(ch, c.x + ox, c.y + oy, o); };
  function ping(x, y) {
    const d = document.createElement('i'); d.className = 'rp-ping'; d.style.left = x + 'px'; d.style.top = y + 'px';
    document.body.appendChild(d);
    d.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: .7 }, { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }], { duration: 500, easing: 'ease-out' }).onfinish = () => d.remove();
  }
  const tAnim = (kf, o) => T.animate(kf, o).finished;
  const squash = () => T.animate([{ transform: 'scale(1.2,.78)' }, { transform: 'scale(.95,1.08)', offset: .6 }, { transform: 'none' }], { duration: 240 });

  /* ---------- movement primitives ---------- */
  function anim(kf, opts) {
    return new Promise(res => {
      const a = el.animate(kf, opts); moving = a;
      a.onfinish = () => { moving = null; res(true); };
      a.oncancel = () => res(false);
    });
  }
  function stopMove() {
    if (!moving) return;
    const m = new DOMMatrix(getComputedStyle(el).transform);
    px = m.m41; py = m.m42; moving.cancel(); moving = null; place();
  }
  async function hop(tx, ty, dur = 440, h = 70) {
    [tx, ty] = bounds(tx, ty); const sx = px, sy = py; face(tx - sx); idleSince = performance.now();
    if (reduced) { px = tx; py = ty; place(); return true; }
    const ok = await anim([
      { transform: `translate(${sx}px,${sy}px)`, easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: `translate(${(sx + tx) / 2}px,${Math.min(sy, ty) - h}px)`, easing: 'cubic-bezier(.6,0,.8,.4)' },
      { transform: `translate(${tx}px,${ty}px)` }], { duration: dur });
    if (ok) { px = tx; py = ty; place(); squash(); }
    return ok;
  }
  async function glide(tx, ty, dur, easing = 'linear', raw = false) {
    if (!raw) [tx, ty] = bounds(tx, ty);
    const sx = px, sy = py; face(tx - sx); idleSince = performance.now();
    if (reduced) { px = tx; py = ty; place(); return true; }
    const ok = await anim([{ transform: `translate(${sx}px,${sy}px)` }, { transform: `translate(${tx}px,${ty}px)` }], { duration: dur, easing });
    if (ok) { px = tx; py = ty; place(); }
    return ok;
  }
  async function travel(tx, ty) { // hop in several jumps to the target
    stopMove(); const my = ++token;
    [tx, ty] = bounds(tx, ty);
    const d = Math.hypot(tx - px, ty - py), n = Math.max(1, Math.ceil(d / 240));
    for (let i = n; i >= 1; i--) {
      const ok = await hop(px + (tx - px) / i, py + (ty - py) / i, 380, 40 + Math.min(70, d / 8));
      if (!ok || my !== token) return;
    }
  }

  /* ---------- scroll: jump around ---------- */
  let lastHop = 0, lastScroll = scrollY;
  addEventListener('scroll', () => {
    const dir = Math.sign(scrollY - lastScroll) || 1; lastScroll = scrollY;
    if (!pet || busy || reduced) return;
    const now = performance.now(); if (now - lastHop < 700) return; lastHop = now;
    const x = clamp(px + rand(-320, 320), 16, innerWidth - SZ - 16);
    const y = clamp(rand(100, innerHeight - 190) + dir * 0, 80, innerHeight - 160);
    stopMove(); ++token; hop(x, y, rand(380, 520), rand(60, 120));
  }, { passive: true });

  /* ---------- click / tap: run to that spot ---------- */
  const UI = 'a,button,input,label,select,textarea,.dial,.pets,.topbar,.help,.lightbox,.to-top,.power';
  document.addEventListener('pointerdown', e => {
    if (!pet || busy || e.button > 0 || el.hidden) return;
    if (e.target.closest(UI)) return;
    if (e.target.closest('#roamPet')) { poke(); return; }
    ping(e.clientX, e.clientY);
    travel(e.clientX - SZ / 2, e.clientY - SZ / 2);
  });
  function poke() {
    stopMove(); ++token;
    hop(px, py, 380, 60);
    window.szBurst && window.szBurst(px + SZ / 2, py + SZ / 2, 8);
    window.szSay && window.szSay(pet.e + ' ' + pet.n + ': “' + pet.q + '”');
  }

  /* ---------- SPACE: unique trick per pet ---------- */
  const TRICKS = {
    async corgi() { // ZOOMIES
      const c = C(), r = 110, cx = clamp(c.x, r + 40, innerWidth - r - 40), cy = clamp(c.y, r + 90, innerHeight - r - 130), pts = [];
      for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2 + Math.PI / 2; pts.push([cx + Math.cos(a) * r - SZ / 2, cy + Math.sin(a) * r - SZ / 2]); }
      await glide(pts[0][0], pts[0][1], 220, 'ease-out', true);
      for (const [x, y] of pts.slice(1)) { fxAt('💨', 0, 12, { dx: -18, dy: -6, dur: 500, size: 18 }); await glide(x, y, 75, 'linear', true); }
      fxAt('🌀', 0, -40); await tAnim([{ transform: 'rotate(0)' }, { transform: 'rotate(720deg)' }], { duration: 500 });
    },
    async cat() { // KNOCK IT OFF THE TABLE
      const c = C(), cup = document.createElement('span');
      cup.className = 'rp-fx'; cup.textContent = '🥛'; cup.style.cssText = `left:${c.x + 42}px;top:${c.y + 6}px;font-size:22px;opacity:1`;
      document.body.appendChild(cup);
      await tAnim([{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-8deg)' }, { transform: 'translateX(12px) rotate(8deg)' }, { transform: 'none' }], { duration: 550 });
      await cup.animate([{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(calc(-50% + 40px),-50%) rotate(40deg)', offset: .3 }, { transform: `translate(calc(-50% + 70px),${innerHeight - c.y}px) rotate(200deg)` }], { duration: 900, easing: 'ease-in' }).finished;
      cup.remove(); for (let i = 0; i < 3; i++) fx('💦', c.x + 112 + i * 12, innerHeight - 24, { dy: -40, dx: rand(-10, 20), size: 24 });
      fxAt('😼', 0, -42); await sleep(700);
    },
    async hamster() { // WHEEL ROLL
      const dir = px < innerWidth / 2 ? 1 : -1, tx = px + dir * Math.min(420, innerWidth * .4);
      const iv = setInterval(() => fxAt('💨', -dir * 16, 12, { dx: -dir * 16, dy: -8, dur: 500, size: 16 }), 110);
      await Promise.all([glide(tx, py, 1100, 'ease-in-out'), tAnim([{ transform: 'rotate(0)' }, { transform: `rotate(${dir * 1080}deg)` }], { duration: 1100, easing: 'ease-in-out' })]);
      clearInterval(iv); fxAt('💫', 0, -36);
    },
    async bunny() { // TRIPLE HOP + FLIP
      const dir = px < innerWidth / 2 ? 1 : -1;
      for (const h of [90, 140, 210]) await hop(px + dir * 70, py, 420, h);
      fxAt('🥕', 0, -56, { dy: -30, size: 26 });
      await tAnim([{ transform: 'rotate(0)' }, { transform: 'rotate(-360deg) translateY(-60px)', offset: .5 }, { transform: 'none' }], { duration: 650 });
      fxAt('✨', 0, 0, { dy: -40 });
    },
    async frog() { // FLY CATCH
      const c = C(), side = c.x < innerWidth / 2 ? 1 : -1, fx_ = c.x + side * 110, fy = c.y - 60;
      face(side);
      const fly = document.createElement('span'); fly.className = 'rp-fx'; fly.textContent = '🪰';
      fly.style.cssText = `left:${fx_}px;top:${fy}px;font-size:20px;opacity:1`; document.body.appendChild(fly);
      await fly.animate([{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(calc(-50% + 12px),calc(-50% - 14px))' }, { transform: 'translate(-50%,-50%)' }], { duration: 350, iterations: 3 }).finished;
      const len = Math.hypot(fx_ - c.x, fy - c.y), ang = Math.atan2(fy - c.y, fx_ - c.x);
      const tg = document.createElement('div'); tg.className = 'rp-tongue';
      tg.style.cssText = `left:${c.x}px;top:${c.y}px;width:${len}px;transform:rotate(${ang}rad) scaleX(0)`; document.body.appendChild(tg);
      setTimeout(() => fly.remove(), 160);
      await tg.animate([{ transform: `rotate(${ang}rad) scaleX(0)` }, { transform: `rotate(${ang}rad) scaleX(1)`, offset: .45 }, { transform: `rotate(${ang}rad) scaleX(0)` }], { duration: 360 }).finished;
      tg.remove(); fxAt('😋', 0, -40);
      await tAnim([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 500 });
    },
    async fox() { // FOXFIRE TELEPORT
      fxAt('💨', 0, 0, { size: 34, dy: -20 });
      await tAnim([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.1) rotate(360deg)' }], { duration: 350, fill: 'forwards' });
      [px, py] = bounds(rand(30, innerWidth - SZ - 30), rand(110, innerHeight - 190)); place();
      fxAt('🔥', 0, 0, { size: 30, dy: -30 }); fxAt('✨', 16, -10, { dy: -40 });
      await tAnim([{ opacity: 0, transform: 'scale(.1) rotate(-360deg)' }, { opacity: 1, transform: 'scale(1.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 450 });
    },
    async panda() { // ROLL + BAMBOO SNACK
      const dir = px < innerWidth / 2 ? 1 : -1;
      await Promise.all([glide(px + dir * 320, py, 900, 'ease-in-out'), tAnim([{ transform: 'rotate(0)' }, { transform: `rotate(${dir * 720}deg)` }], { duration: 900, easing: 'ease-in-out' })]);
      fxAt('🎋', dir * 40, 0, { dy: -10, size: 28, dur: 1400 });
      await tAnim([{ transform: 'scale(1)' }, { transform: 'scale(1.25,.85)' }, { transform: 'scale(1)' }], { duration: 260, iterations: 4 });
      fxAt('😋', 0, -40);
    },
    async penguin() { // BELLY SLIDE
      const dir = px < innerWidth / 2 ? 1 : -1, tx = dir > 0 ? innerWidth - SZ - 20 : 20;
      await tAnim([{ transform: 'rotate(0)' }, { transform: `rotate(${dir * 90}deg)` }], { duration: 200, fill: 'forwards' });
      const iv = setInterval(() => fxAt('❄️', -dir * 20, 10, { dy: -20, size: 14, dur: 700 }), 70);
      await glide(tx, py, 850, 'cubic-bezier(.2,.8,.3,1)'); clearInterval(iv);
      await tAnim([{ transform: `rotate(${dir * 90}deg)` }, { transform: 'rotate(0)' }], { duration: 260 });
      await tAnim([{ transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }], { duration: 120, iterations: 6, direction: 'alternate' });
    },
    async owl() { // HEAD SPIN + EUREKA
      await tAnim([{ transform: 'perspective(220px) rotateY(0)' }, { transform: 'perspective(220px) rotateY(360deg)' }], { duration: 900 });
      fxAt('💡', 0, -50, { dy: -30, size: 32, dur: 1300 }); fxAt('📚', -34, -20, { dx: -20, dy: -50, size: 24, dur: 1300 }); fxAt('📚', 34, -20, { dx: 20, dy: -50, size: 24, dur: 1300 });
      await tAnim([{ transform: 'perspective(220px) rotateY(0)' }, { transform: 'perspective(220px) rotateY(720deg)' }], { duration: 750 });
    },
    async otter() { // FLOAT ON BACK
      await tAnim([{ transform: 'rotate(0)' }, { transform: 'rotate(180deg)' }], { duration: 350, fill: 'forwards' });
      const iv = setInterval(() => fxAt('🫧', rand(-20, 20), -20, { dy: -70, dx: rand(-20, 20), size: 16, dur: 1100 }), 170);
      fxAt('🐚', 30, 10, { dy: -20, size: 24, dur: 1600 });
      await tAnim([{ transform: 'rotate(180deg) translateY(0)' }, { transform: 'rotate(180deg) translateY(-10px)' }, { transform: 'rotate(180deg) translateY(0)' }], { duration: 700, iterations: 3 });
      clearInterval(iv); await tAnim([{ transform: 'rotate(180deg)' }, { transform: 'rotate(360deg)' }], { duration: 400 });
    },
    async octopus() { // INK JET
      for (let i = 0; i < 8; i++) fxAt(['⚫', '🖤'][i % 2], 0, 0, { dx: rand(-60, 60), dy: rand(-50, 40), size: rand(14, 26), dur: 900 });
      const [tx, ty] = bounds(rand(30, innerWidth - SZ - 30), rand(110, innerHeight - 190));
      await Promise.all([glide(tx, ty, 380, 'cubic-bezier(.1,.9,.3,1)'), tAnim([{ transform: 'scale(.7,1.3)' }, { transform: 'scale(1.2,.8)' }, { transform: 'none' }], { duration: 380 })]);
      for (let i = 0; i < 4; i++) fxAt('🫧', rand(-20, 20), 0, { dy: -50, size: 16 });
      await tAnim([{ transform: 'skewX(-12deg)' }, { transform: 'skewX(12deg)' }], { duration: 120, iterations: 6, direction: 'alternate' });
    },
    async hedgehog() { // SPIN DASH
      const dir = px < innerWidth / 2 ? 1 : -1, tx = dir > 0 ? innerWidth - SZ - 20 : 20;
      await tAnim([{ transform: 'scale(1)' }, { transform: 'scale(.8) translateX(-4px)' }, { transform: 'scale(.8) translateX(4px)' }, { transform: 'scale(.8) translateX(-4px)' }, { transform: 'scale(1)' }], { duration: 450 });
      fxAt('⚡', 0, -40, { size: 26 });
      const iv = setInterval(() => fxAt('💫', -dir * 14, 6, { dy: -10, size: 16, dur: 500 }), 50);
      await Promise.all([glide(tx, py, 650, 'cubic-bezier(.5,0,.2,1)'), tAnim([{ transform: 'rotate(0)' }, { transform: `rotate(${dir * 2160}deg)` }], { duration: 650 })]);
      clearInterval(iv);
    },
    async unicorn() { // RAINBOW DASH
      const dir = px < innerWidth / 2 ? 1 : -1, tx = dir > 0 ? innerWidth - SZ - 16 : 16; let i = 0;
      const iv = setInterval(() => fxAt(['🌈', '✨', '💖'][i++ % 3], -dir * 10, 8, { dy: rand(-14, 14), size: 24, dur: 1000 }), 40);
      await glide(tx, py, 900, 'ease-in-out'); clearInterval(iv);
      await tAnim([{ transform: 'rotate(0)' }, { transform: `rotate(${-dir * 30}deg) translateY(-14px)` }, { transform: 'rotate(0)' }], { duration: 550 });
    },
    async wolf() { // MOON HOWL
      const c = C(), moon = document.createElement('div');
      moon.className = 'rp-moon'; moon.textContent = '🌕'; moon.style.left = c.x + 'px'; moon.style.top = (c.y - 190) + 'px';
      document.body.appendChild(moon);
      moon.animate([{ opacity: 0, transform: 'translate(-50%,0) scale(.4)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1)' }], { duration: 700, fill: 'forwards' });
      await tAnim([{ transform: 'rotate(0)' }, { transform: 'rotate(-25deg) scale(1.2)' }], { duration: 500, fill: 'forwards' });
      fx('AWOOOOO!', c.x, c.y - 56, { dy: -30, size: 20, dur: 1800 });
      for (let i = 0; i < 6; i++) fx('✨', c.x + rand(-80, 80), c.y - 120 + rand(-40, 40), { dy: -20, size: 18, dur: 1400 });
      await sleep(1600);
      await moon.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }).finished; moon.remove();
    },
    async eagle() { // SWOOP
      const hx = px, hy = py;
      const iv = setInterval(() => fxAt('🪶', 0, 8, { dx: rand(-20, 20), dy: 30, size: 14, dur: 900 }), 90);
      await glide(innerWidth * .15, -90, 520, 'ease-in', true);
      await glide(innerWidth + 90, innerHeight * .55, 800, 'ease-in-out', true);
      await glide(hx, hy, 700, 'ease-out', true); clearInterval(iv);
      fxAt('🦅', 0, -44, { size: 20 }); await squash().finished;
    },
    async dragon() { // BREATHES π
      await tAnim([{ transform: 'rotate(0)' }, { transform: 'rotate(-12deg) scale(1.2)' }], { duration: 300, fill: 'forwards' });
      const dir = facingRight() ? 1 : -1;
      [...'3.14159265'].forEach((d, i) => setTimeout(() => {
        fxAt('🔥', dir * (36 + i * 26), -6 - i * 3, { dx: dir * 24, dy: -40, size: 28, dur: 1100 });
        fxAt(d, dir * (36 + i * 26), -26 - i * 4, { dx: dir * 24, dy: -70 - i * 4, size: 22, dur: 1500 });
      }, i * 110));
      await sleep(1700);
    },
    async default() {
      await tAnim([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(360deg) scale(1.4)' }, { transform: 'none' }], { duration: 700 });
      for (let i = 0; i < 5; i++) fxAt('✨', 0, 0, { dx: rand(-50, 50), dy: rand(-60, 0) });
    },
  };

  function sfx() {
    if (!live()) return;
    const t = ctx.currentTime, base = 57 + ([...pet.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 12);
    [0, 4, 7, 12, 16].forEach((n, i) => tone(master, mtof(base + 12 + n), t + i * .07, .3, { type: 'triangle', vol: .06 }));
  }
  async function trick() {
    if (!pet || busy || el.hidden) return;
    busy = true; stopMove(); ++token; sfx();
    try { await (TRICKS[pet.id] || TRICKS.default)(); } catch (e) { console.warn(e); }
    T.getAnimations().forEach(a => a.cancel());
    [px, py] = bounds(px, py); place(); idleSince = performance.now(); busy = false;
  }

  addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (/^(input|textarea|select|button|a)$/i.test(e.target.tagName) || e.target.isContentEditable) return;
    const power = $('#power'); if (power && !power.classList.contains('off')) return;
    if (!pet) {
      if (!hinted) { hinted = true; window.szSay && window.szSay('🎲 Roll a pet (bottom right) — then press Space for a trick!'); }
      return;
    }
    e.preventDefault(); if (!e.repeat) trick();
  });

  /* ---------- sleepy idle + resize ---------- */
  setInterval(() => {
    if (pet && !busy && !moving && !el.hidden && performance.now() - idleSince > 14000) fxAt('💤', 18, -18, { dx: 14, dy: -30, size: 18, dur: 2200 });
  }, 3000);
  addEventListener('resize', () => { [px, py] = bounds(px, py); place(); });

  /* ---------- hook up to the equipped pet ---------- */
  function setPet(p) {
    if (!p) { pet = null; el.hidden = true; return; }
    const first = !pet; pet = p; F.textContent = p.e; el.title = p.n; el.hidden = false;
    if (first) { px = innerWidth - 110; py = innerHeight - 160; [px, py] = bounds(px, py); place(); }
    fxAt('✨', 0, 0, { size: 26, dy: -40 }); fxAt('💫', 10, -10, { size: 20, dy: -50 });
    T.animate([{ transform: 'scale(.2) rotate(-90deg)' }, { transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 450 });
    idleSince = performance.now();
  }
  addEventListener('szpet', e => setPet(e.detail));
  if (window.szActivePet) setPet(window.szActivePet);
})();
