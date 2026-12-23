/* =========================================================
   ball.js — Grab-and-throw tennis ball with real bounce physics
   • Click "🎾 Ball" (bottom right) to spawn / toss a tennis ball
   • Grab and flick it anywhere on screen — bounces off walls & floor
   • Your adopted dog automatically chases and catches the ball (+12 XP)!
   ========================================================= */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = 19; // radius (38px ball)
  const GRAV = 0.56;
  const BOUNCE = 0.68;
  const FRIC = 0.986;

  const ball = document.createElement('div');
  ball.id = 'throwBall';
  ball.hidden = true;
  ball.title = 'Grab & throw! Double-click to put away';
  ball.innerHTML = `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
    <defs>
      <radialGradient id="tbGrad" cx="32%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#f3ff7a"/>
        <stop offset="55%" stop-color="#c4e629"/>
        <stop offset="100%" stop-color="#769c0c"/>
      </radialGradient>
    </defs>
    <circle cx="20" cy="20" r="18.5" fill="url(#tbGrad)" stroke="#4c6607" stroke-width="1"/>
    <path d="M8 7 C16 14 16 26 8 33 M32 7 C24 14 24 26 32 33" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
  </svg>`;
  document.body.appendChild(ball);

  let active = false, grabbing = false, raf = 0;
  let x = 200, y = 200, vx = 0, vy = 0, rot = 0;
  let lastPtrX = 0, lastPtrY = 0, lastPtrT = 0, chaseTimer = 0, catching = false;

  const sfx = () => typeof ensureSfx === 'function' ? ensureSfx() : null;
  function bounceSfx(speed) {
    const b = sfx();
    if (!b || speed < 2.2) return;
    const t = ctx.currentTime;
    const vol = Math.min(.14, speed * .009);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(190 + Math.min(120, speed * 6), t);
    o.frequency.exponentialRampToValueAtTime(75, t + .09);
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + .005);
    g.gain.exponentialRampToValueAtTime(.0001, t + .1);
    o.connect(g).connect(b); o.start(t); o.stop(t + .11);
  }

  function renderBall() {
    ball.style.transform = `translate3d(${(x - R).toFixed(1)}px,${(y - R).toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg)`;
  }

  function triggerChase() {
    clearTimeout(chaseTimer);
    if (!active || grabbing || catching || !window.SZ_PETS?.getActive() || !window.SZ_ROAM) return;
    chaseTimer = setTimeout(async () => {
      if (!active || grabbing || catching) return;
      catching = true;
      const ok = await window.SZ_ROAM.chaseBall(() => ({ x, y, active: active && !grabbing }));
      if (ok && active && !grabbing) {
        // Happy catch bounce & pop the ball gently up!
        vy = -10 - Math.random() * 4;
        vx = (Math.random() - .5) * 9;
        bounceSfx(10);
        window.SZ_PETS?.addXp(12, 'fetch');
        window.SZ_ROAM?.fxAt('CAUGHT! +12 XP', 0, -56, { dy: -40, size: 12, dur: 1100 });
      }
      catching = false;
    }, 320);
  }

  function step() {
    if (!active) { raf = 0; return; }
    if (!grabbing) {
      vy += GRAV;
      x += vx;
      y += vy;
      rot += vx * 2.4;

      const minX = R + 8, maxX = innerWidth - R - 8;
      const minY = R + 62, maxY = innerHeight - R - 76;

      if (x < minX) { x = minX; vx = Math.abs(vx) * BOUNCE; bounceSfx(Math.abs(vx)); }
      else if (x > maxX) { x = maxX; vx = -Math.abs(vx) * BOUNCE; bounceSfx(Math.abs(vx)); }

      if (y < minY) { y = minY; vy = Math.abs(vy) * BOUNCE; bounceSfx(Math.abs(vy)); }
      else if (y > maxY) {
        y = maxY;
        if (Math.abs(vy) > 1.8) bounceSfx(Math.abs(vy));
        vy = -Math.abs(vy) * BOUNCE;
        if (Math.abs(vy) < 1.2) vy = 0;
        vx *= FRIC;
        if (Math.abs(vx) < .08) vx = 0;
      }
      renderBall();
    }
    raf = requestAnimationFrame(step);
  }

  function spawnOrToss() {
    if (document.body.classList.contains('locked')) return;
    if (!active) {
      active = true;
      ball.hidden = false;
      x = innerWidth * .5;
      y = Math.min(180, innerHeight * .3);
      vx = (Math.random() < .5 ? -1 : 1) * (6 + Math.random() * 6);
      vy = -7 - Math.random() * 4;
      renderBall();
      if (!raf) raf = requestAnimationFrame(step);
      window.szSay && window.szSay('Grab & throw the ball! (Double-click to put away)');
    } else {
      // Fresh toss across screen!
      vx = (x < innerWidth / 2 ? 1 : -1) * (10 + Math.random() * 8);
      vy = -13 - Math.random() * 5;
      bounceSfx(12);
    }
    triggerChase();
  }

  function stow() {
    active = false; grabbing = false; catching = false;
    clearTimeout(chaseTimer);
    ball.hidden = true;
  }

  ball.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.stopPropagation();
    grabbing = true; catching = false; clearTimeout(chaseTimer);
    ball.setPointerCapture(e.pointerId);
    ball.classList.add('grabbing');
    x = e.clientX; y = e.clientY; vx = 0; vy = 0;
    lastPtrX = e.clientX; lastPtrY = e.clientY; lastPtrT = e.timeStamp;
    renderBall();
  });

  ball.addEventListener('pointermove', e => {
    if (!grabbing) return;
    const dt = Math.max(8, e.timeStamp - lastPtrT);
    const nvx = (e.clientX - lastPtrX) / dt * 16;
    const nvy = (e.clientY - lastPtrY) / dt * 16;
    vx = vx * .4 + nvx * .6;
    vy = vy * .4 + nvy * .6;
    x = e.clientX; y = e.clientY;
    lastPtrX = e.clientX; lastPtrY = e.clientY; lastPtrT = e.timeStamp;
    renderBall();
  });

  ball.addEventListener('pointerup', e => {
    if (!grabbing) return;
    grabbing = false;
    ball.classList.remove('grabbing');
    // Clamp max throw velocity so it stays crisp and playful
    vx = Math.max(-28, Math.min(28, vx));
    vy = Math.max(-28, Math.min(28, vy));
    if (Math.hypot(vx, vy) < 2) { vy = -8; vx = (Math.random() - .5) * 6; }
    if (!raf) raf = requestAnimationFrame(step);
    triggerChase();
  });

  ball.addEventListener('dblclick', e => { e.stopPropagation(); stow(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && active) stow(); });

  window.SZ_BALL = { toss: spawnOrToss, stow, isActive: () => active };
})();
