/* =========================================================
   roam.js — 3D Mythical Companion Engine
   • Sculpted 3D creature with perspective banking & grounded shadow
   • Natural habitat movement:
       - land: running/bounding strides + ground dashes + soft footsteps
       - sea:  sinusoidal swimming + minimal temporary river lines & ripples + river audio
       - sky:  soaring flight + minimal temporary line clouds & slipstreams + breeze audio
   • Idle -> Laying down / Resting -> Sleeping when not interacted with
   • Click/tap anywhere to move · Moves playfully on scroll · Space = unique trick
   ========================================================= */
(() => {
  const { svg } = window.SZ_CREATURES;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SZ = 116;

  const el = document.createElement('div');
  el.id = 'roamPet'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="rp-shadow"></div><div class="rp-lift"><div class="rp-tilt"><div class="rp-trick"><div class="rp-face"></div></div></div></div>`;
  document.body.appendChild(el);
  const LIFT = el.querySelector('.rp-lift');
  const TILT = el.querySelector('.rp-tilt');
  const T = el.querySelector('.rp-trick');
  const F = el.querySelector('.rp-face');

  let pet = null, px = 0, py = 0, busy = false, moveId = 0, moveRaf = 0;
  let idleSince = performance.now(), state = 'idle', hinted = false, facing = -1;

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const C = () => ({ x: px + SZ / 2, y: py + SZ / 2 });
  const bounds = (x, y) => [clamp(x, 12, innerWidth - SZ - 12), clamp(y, 72, innerHeight - SZ - 84)];
  const live = () => typeof ctx !== 'undefined' && ctx && soundOn;

  function place() { el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`; }
  function face(dx) {
    if (Math.abs(dx) > 3) {
      facing = dx > 0 ? 1 : -1;
      F.style.transform = facing > 0 ? 'scaleX(-1)' : 'scaleX(1)';
    }
  }
  function setTilt(rx = 0, ry = 0, rz = 0) {
    TILT.style.transform = `perspective(260px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg)`;
  }
  function setState(next) {
    if (state === next) return;
    state = next;
    el.dataset.state = next;
    if (next !== 'moving') setTilt(0, 0, 0);
  }
  function wake() {
    idleSince = performance.now();
    if (state === 'rest' || state === 'sleep') setState('idle');
  }

  /* ---------- HABITAT MOVEMENT SOUNDS (Web Audio) ---------- */
  let moveSfx = null;
  function startMoveSound(hab) {
    stopMoveSound();
    if (!live()) return;
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, now);
    out.connect(master);

    if (hab === 'sea') {
      // Gentle flowing river stream: dual bandpass water murmur + occasional water plips
      const src = ctx.createBufferSource(); src.buffer = noiseBuffer(2); src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 680; bp.Q.value = 1.4;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 2.6;
      const lg = ctx.createGain(); lg.gain.value = 260; lfo.connect(lg).connect(bp.frequency);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      src.connect(bp).connect(lp).connect(out);
      src.start(now); lfo.start(now);
      out.gain.linearRampToValueAtTime(.22, now + .22);
      const plip = setInterval(() => {
        if (!live()) return;
        if (Math.random() < .55) tone(out, 700 + Math.random() * 900, ctx.currentTime, .07, { type: 'sine', vol: .06, attack: .005 });
      }, 170);
      moveSfx = { out, stop() { clearInterval(plip); try { src.stop(ctx.currentTime + .28); lfo.stop(ctx.currentTime + .28); } catch (e) {} } };
    } else if (hab === 'sky') {
      // Soft airy breeze + rhythmic wingbeats
      const src = ctx.createBufferSource(); src.buffer = noiseBuffer(2); src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 440; bp.Q.value = .9;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 3.6;
      const lg = ctx.createGain(); lg.gain.value = .07;
      const env = ctx.createGain(); env.gain.value = .11;
      lfo.connect(lg).connect(env.gain);
      src.connect(bp).connect(env).connect(out);
      src.start(now); lfo.start(now);
      out.gain.linearRampToValueAtTime(.85, now + .25);
      moveSfx = { out, stop() { try { src.stop(ctx.currentTime + .28); lfo.stop(ctx.currentTime + .28); } catch (e) {} } };
    } else {
      // Soft rhythmic paw taps / bounce steps
      out.gain.setValueAtTime(1, now);
      let step = 0;
      const iv = setInterval(() => {
        if (!live()) return;
        const f = pet?.id === 'slime' ? 240 + (step % 2) * 70 : 140 + (step % 2) * 35;
        tone(out, f, ctx.currentTime, .055, { type: pet?.id === 'slime' ? 'sine' : 'triangle', vol: .055, attack: .004 });
        step++;
      }, pet?.id === 'slime' ? 250 : 145);
      moveSfx = { out, stop() { clearInterval(iv); } };
    }
  }
  function stopMoveSound() {
    if (!moveSfx) return;
    const s = moveSfx; moveSfx = null;
    try {
      const t = ctx.currentTime;
      s.out.gain.cancelScheduledValues(t);
      s.out.gain.setValueAtTime(Math.max(0.0001, s.out.gain.value), t);
      s.out.gain.linearRampToValueAtTime(0.0001, t + .24);
      s.stop();
      setTimeout(() => { try { s.out.disconnect(); } catch (e) {} }, 320);
    } catch (e) {}
  }

  /* ---------- MINIMAL TEMPORARY ENVIRONMENT TRAILS ---------- */
  function spawnTrail(svgMarkup, x, y, w, h, { dx = 0, dy = 0, rot = 0, dur = 1050, cls = '' } = {}) {
    const d = document.createElement('div');
    d.className = 'rp-trail ' + cls;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    d.style.width = w + 'px'; d.style.height = h + 'px';
    d.innerHTML = svgMarkup;
    document.body.appendChild(d);
    d.animate([
      { transform: `translate(-50%,-50%) rotate(${rot}deg) scale(.75)`, opacity: 0 },
      { transform: `translate(-50%,-50%) rotate(${rot}deg) scale(1)`, opacity: .82, offset: .18 },
      { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${rot}deg) scale(1.06)`, opacity: 0 }
    ], { duration: dur, easing: 'ease-out' }).onfinish = () => d.remove();
  }

  function spawnRiver(x, y, angDeg) {
    // Minimal temporary twin river flow lines + occasional ripple
    spawnTrail(
      `<svg viewBox="0 0 92 30" width="92" height="30">
         <path d="M2 12 Q24 3 46 12 T90 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
         <path d="M12 22 Q32 15 52 22 T84 22" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>
       </svg>`,
      x, y, 92, 30, { rot: angDeg, dur: 1200, cls: 'river' }
    );
    if (Math.random() < .45) {
      spawnTrail(
        `<svg viewBox="0 0 48 20" width="48" height="20"><ellipse cx="24" cy="10" rx="20" ry="6.5" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".6"/></svg>`,
        x + rand(-18, 18), y + rand(6, 18), 48, 20, { dur: 980, cls: 'river' }
      );
    }
  }

  function spawnCloud(x, y, angDeg) {
    // Minimal temporary line-art cloud puff + thin slipstream
    if (Math.random() < .64) {
      spawnTrail(
        `<svg viewBox="0 0 74 34" width="74" height="34">
           <path d="M15 27 H59 C65 27 69 22 68 17 C66 12 60 11 56 12 C53 6 44 4 38 7 C33 5 24 7 22 14 C16 14 11 17 11 22 C11 25 13 27 15 27Z"
                 fill="var(--bg)" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
         </svg>`,
        x + rand(-14, 14), y + rand(-8, 18), 74, 34, { dx: rand(-22, 22), dy: rand(-10, 8), dur: 1350, cls: 'cloud' }
      );
    } else {
      spawnTrail(
        `<svg viewBox="0 0 68 16" width="68" height="16">
           <path d="M2 8 Q34 2 66 8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity=".65"/>
         </svg>`,
        x, y, 68, 16, { rot: angDeg, dur: 900, cls: 'cloud' }
      );
    }
  }

  function spawnDust(x, y, dir) {
    // Minimal ground stride dashes / tiny puffs
    spawnTrail(
      `<svg viewBox="0 0 46 20" width="46" height="20">
         <path d="M4 14 H24 M16 7 H38" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" opacity=".6"/>
       </svg>`,
      x, y, 46, 20, { dx: -dir * 20, dy: -5, dur: 700, cls: 'dust' }
    );
  }

  function fx(ch, x, y, { dx = 0, dy = -60, rot = 0, dur = 950, size = 18, scale = 1 } = {}) {
    const s = document.createElement('span');
    s.className = 'rp-fx'; s.textContent = ch; s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.fontSize = size + 'px';
    document.body.appendChild(s);
    s.animate([
      { transform: 'translate(-50%,-50%) scale(.6)', opacity: 1 },
      { opacity: 1, offset: .6 },
      { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${rot}deg) scale(${scale})`, opacity: 0 }
    ], { duration: dur, easing: 'ease-out' }).onfinish = () => s.remove();
  }
  const fxAt = (ch, ox, oy, o) => { const c = C(); fx(ch, c.x + ox, c.y + oy, o); };
  function ping(x, y) {
    const d = document.createElement('i'); d.className = 'rp-ping'; d.style.left = x + 'px'; d.style.top = y + 'px';
    document.body.appendChild(d);
    d.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: .75 }, { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }], { duration: 480, easing: 'ease-out' }).onfinish = () => d.remove();
  }
  const tAnim = (kf, o) => T.animate(kf, o).finished;

  /* ---------- HABITAT-AWARE MOVEMENT ---------- */
  function stopMove() {
    ++moveId;
    if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
    stopMoveSound();
  }

  function travel(tx, ty, { raw = false, speed = 1 } = {}) {
    if (!pet) return Promise.resolve(false);
    stopMove();
    const my = moveId;
    if (!raw) [tx, ty] = bounds(tx, ty);
    const sx = px, sy = py, dx = tx - sx, dy = ty - sy, dist = Math.hypot(dx, dy);
    if (dist < 4) { wake(); return Promise.resolve(true); }

    face(dx);
    wake();
    setState('moving');
    const hab = pet.h;

    if (reduced) {
      px = tx; py = ty; place(); setState('idle');
      return Promise.resolve(true);
    }

    const baseSpeed = hab === 'sky' ? .42 : hab === 'sea' ? .34 : .46;
    const dur = clamp(dist / (baseSpeed * speed), 420, 1900);
    const t0 = performance.now();
    let lastTrail = 0;
    const angDeg = Math.atan2(dy, dx) * 180 / Math.PI;
    startMoveSound(hab);

    return new Promise(res => {
      function step(now) {
        if (my !== moveId) { res(false); return; }
        const u = clamp((now - t0) / dur, 0, 1);
        const ease = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

        let x = sx + dx * ease;
        let y = sy + dy * ease;

        if (hab === 'sea') {
          // Smooth sinusoidal river swim
          const wave = Math.sin(u * Math.PI * 3.5) * Math.min(18, dist * .08) * Math.sin(u * Math.PI);
          const nx = -dy / (dist || 1), ny = dx / (dist || 1);
          x += nx * wave; y += ny * wave;
          setTilt(Math.sin(u * Math.PI * 3.5) * 8, facing * 14, Math.cos(u * Math.PI * 3.5) * 6);
          if (now - lastTrail > 85 && u < .95) {
            lastTrail = now;
            spawnRiver(x + SZ / 2 - (dx / dist) * 18, y + SZ * .68, angDeg);
          }
        } else if (hab === 'sky') {
          // Sweeping aerial arc with 3D banking
          const liftArc = Math.sin(u * Math.PI) * Math.min(72, 24 + dist * .14);
          y -= liftArc;
          setTilt(-10 + Math.cos(u * Math.PI) * 12, facing * 18, clamp(dy / (dist || 1) * 16 * facing, -16, 16));
          if (now - lastTrail > 110 && u < .95) {
            lastTrail = now;
            spawnCloud(x + SZ / 2 - (dx / dist) * 20, y + SZ * .65, angDeg);
          }
        } else {
          // Land: bounding run strides (or elastic bouncy hops for slime)
          const strides = Math.max(2, Math.round(dist / (pet.id === 'slime' ? 95 : 70)));
          const phase = Math.abs(Math.sin(u * Math.PI * strides));
          const hopH = pet.id === 'slime' ? 36 : 16;
          y -= phase * hopH;
          setTilt(phase * 10, facing * 12, -facing * phase * 5);
          if (now - lastTrail > 130 && u < .92) {
            lastTrail = now;
            spawnDust(x + SZ / 2 - facing * 18, y + SZ * .84, facing);
          }
        }

        px = x; py = y; place();

        if (u < 1) {
          moveRaf = requestAnimationFrame(step);
        } else {
          moveRaf = 0;
          px = tx; py = ty; place();
          stopMoveSound();
          idleSince = performance.now();
          setState('idle');
          res(true);
        }
      }
      moveRaf = requestAnimationFrame(step);
    });
  }

  /* ---------- SCROLL: natural movement on scroll ---------- */
  let lastScrollMove = 0;
  addEventListener('scroll', () => {
    if (!pet || busy || reduced) return;
    const now = performance.now();
    if (now - lastScrollMove < 950) return;
    lastScrollMove = now;
    const x = clamp(px + rand(-280, 280), 24, innerWidth - SZ - 24);
    const y = clamp(rand(96, innerHeight - 170), 80, innerHeight - SZ - 96);
    travel(x, y, { speed: .9 });
  }, { passive: true });

  /* ---------- CLICK / TAP ANYWHERE TO MOVE ---------- */
  const UI = 'a,button,input,label,select,textarea,[data-lightbox],.pets,.topbar,.lightbox';
  document.addEventListener('pointerdown', e => {
    if (!pet || busy || e.button > 0 || el.hidden) return;
    if (e.target.closest(UI)) return;
    if (e.target.closest('#roamPet')) { poke(); return; }
    ping(e.clientX, e.clientY);
    travel(e.clientX - SZ / 2, e.clientY - SZ / 2, { speed: 1.1 });
  });

  function poke() {
    stopMove(); wake();
    tAnim([{ transform: 'scale(1)' }, { transform: 'scale(1.16,.86)', offset: .3 }, { transform: 'translateY(-18px) scale(.95,1.1)', offset: .6 }, { transform: 'none' }], { duration: 420 });
    if (live()) tone(master, 620, ctx.currentTime, .18, { type: 'sine', vol: .05 });
    window.szSay && window.szSay(pet.n + ': “' + pet.q + '”');
  }

  /* ---------- IDLE -> LAYING DOWN -> SLEEPING ---------- */
  let lastZ = 0;
  setInterval(() => {
    if (!pet || busy || el.hidden || state === 'moving') return;
    const idleMs = performance.now() - idleSince;
    if (idleMs > 9500) {
      if (state !== 'sleep') setState('sleep');
      if (performance.now() - lastZ > 2400) {
        lastZ = performance.now();
        fxAt('z', 20, -14, { dx: 12, dy: -32, size: 13, dur: 2000 });
      }
    } else if (idleMs > 3800 && state === 'idle') {
      setState('rest');
    }
  }, 500);

  /* ---------- SPACE: 16 UNIQUE MYTHICAL TRICKS ---------- */
  const TRICKS = {
    async kitsune() { // Foxfire spirit teleport
      for (let i = 0; i < 6; i++) fxAt('✦', Math.cos(i) * 26, Math.sin(i) * 20, { dy: -28, size: 16, dur: 800 });
      await tAnim([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.15) rotate(360deg)' }], { duration: 360, fill: 'forwards' });
      [px, py] = bounds(rand(40, innerWidth - SZ - 40), rand(110, innerHeight - 180)); place();
      for (let i = 0; i < 6; i++) fxAt('✧', rand(-26, 26), rand(-20, 20), { dy: -36, size: 16, dur: 900 });
      await tAnim([{ opacity: 0, transform: 'scale(.15) rotate(-360deg)' }, { opacity: 1, transform: 'scale(1.25)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420 });
    },
    async slime() { // Elastic super bounce + ripple
      for (let i = 0; i < 3; i++) {
        await tAnim([
          { transform: 'scale(1.35,.65) translateY(8px)' },
          { transform: `scale(.75,1.35) translateY(${-42 - i * 24}px)`, offset: .45 },
          { transform: 'scale(1.25,.75) translateY(4px)', offset: .85 },
          { transform: 'none' }
        ], { duration: 460 });
        const c = C(); spawnDust(c.x, c.y + 24, 1);
      }
    },
    async jackalope() { // Antler leap + double flip
      const dir = px < innerWidth / 2 ? 1 : -1;
      await Promise.all([
        travel(px + dir * 180, py, { speed: 1.4 }),
        tAnim([{ transform: 'rotate(0)' }, { transform: `translateY(-54px) rotate(${dir * 720}deg)`, offset: .5 }, { transform: 'none' }], { duration: 680 })
      ]);
    },
    async kelpie() { // Tidal river surge across screen
      const tx = px < innerWidth / 2 ? innerWidth - SZ - 36 : 36;
      await travel(tx, py, { speed: 1.7 });
      const c = C(); spawnRiver(c.x, c.y + 12, 0);
    },
    async sylph() { // Cloud spiral swirl
      const c = C();
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        spawnCloud(c.x + Math.cos(a) * 44, c.y + Math.sin(a) * 24, a * 57);
      }
      await tAnim([{ transform: 'rotate(0) translateY(0)' }, { transform: 'rotate(360deg) translateY(-34px)', offset: .5 }, { transform: 'rotate(720deg) translateY(0)' }], { duration: 950, easing: 'ease-in-out' });
    },
    async gryphon() { // Skyward swoop & landing
      const hx = px, hy = py;
      await travel(clamp(hx + (hx < innerWidth / 2 ? 160 : -160), 30, innerWidth - SZ - 30), 80, { speed: 1.3 });
      await tAnim([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 300 });
      await travel(hx, hy, { speed: 1.5 });
    },
    async selkie() { // Barrel roll through river ripples
      const c = C();
      for (let i = 0; i < 3; i++) setTimeout(() => spawnRiver(c.x + (i - 1) * 28, c.y + 16, 0), i * 160);
      await tAnim([{ transform: 'rotate(0) translateY(0)' }, { transform: 'rotate(-360deg) translateY(-28px)', offset: .55 }, { transform: 'rotate(-720deg) translateY(0)' }], { duration: 900 });
    },
    async hippogriff() { // Noble mid-air bow & glide
      await tAnim([{ transform: 'rotate(0)' }, { transform: `rotate(${-facing * 24}deg) translateY(8px)`, offset: .4 }, { transform: 'rotate(0)' }], { duration: 600 });
      const tx = px < innerWidth / 2 ? px + 200 : px - 200;
      await travel(tx, py, { speed: 1.25 });
    },
    async tanuki() { // Leaf-spin somersault
      fxAt('🍃', 0, -28, { dx: -24, dy: -34, size: 20 }); fxAt('🍃', 0, -28, { dx: 24, dy: -34, size: 20 });
      await tAnim([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(540deg) scale(1.2)', offset: .5 }, { transform: 'rotate(1080deg) scale(1)' }], { duration: 820 });
    },
    async pegasus() { // High cloud arc across the viewport
      const tx = px < innerWidth / 2 ? innerWidth - SZ - 36 : 36;
      await travel(tx, clamp(py - 40, 90, innerHeight - 160), { speed: 1.5 });
    },
    async leviathan() { // Figure-8 river coil
      const hx = px, hy = py;
      await travel(hx + 120, hy - 35, { speed: 1.3 });
      await travel(hx - 120, hy + 35, { speed: 1.3 });
      await travel(hx, hy, { speed: 1.2 });
    },
    async cerberus() { // Triple energetic dash
      const hx = px, hy = py;
      await travel(hx + 90, hy - 20, { speed: 1.8 });
      await travel(hx - 90, hy + 20, { speed: 1.8 });
      await travel(hx, hy, { speed: 1.8 });
      fxAt('✦', 0, -34, { size: 18 });
    },
    async phoenix() { // Solar flare spiral rise
      for (let i = 0; i < 6; i++) fxAt('✦', rand(-34, 34), rand(-20, 20), { dy: -55, size: 16, dur: 1100 });
      const c = C(); spawnCloud(c.x, c.y + 12, 0);
      await tAnim([{ transform: 'scale(1)' }, { transform: 'translateY(-48px) rotate(360deg) scale(1.3)', offset: .55 }, { transform: 'none' }], { duration: 950 });
    },
    async kraken() { // Jet-propulsion swirl
      const c = C();
      for (let i = 0; i < 4; i++) spawnRiver(c.x + rand(-24, 24), c.y + rand(-12, 20), rand(-30, 30));
      const [tx, ty] = bounds(rand(40, innerWidth - SZ - 40), rand(100, innerHeight - 180));
      await travel(tx, ty, { speed: 1.85 });
    },
    async thunderbird() { // Storm swoop + minimalist lightning flash
      const c = C();
      spawnTrail(
        `<svg viewBox="0 0 32 70" width="32" height="70"><path d="M18 2 L6 34 H17 L12 68 L28 28 H17 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
        c.x, c.y - 34, 32, 70, { dur: 520, cls: 'cloud' }
      );
      const tx = px < innerWidth / 2 ? innerWidth - SZ - 36 : 36;
      await travel(tx, py, { speed: 1.75 });
    },
    async dragon() { // Breathes digits of π
      await tAnim([{ transform: 'rotate(0)' }, { transform: `rotate(${-facing * 14}deg) scale(1.15)` }], { duration: 280, fill: 'forwards' });
      [...'3.14159265'].forEach((d, i) => setTimeout(() => {
        fxAt(d, facing * (34 + i * 22), -10 - i * 3, { dx: facing * 20, dy: -52, size: 18, dur: 1400 });
      }, i * 95));
      await sleep(1450);
    },
  };

  function trickSfx() {
    if (!live()) return;
    const t = ctx.currentTime, base = 60 + ([...pet.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 9);
    [0, 4, 7, 12].forEach((n, i) => tone(master, mtof(base + n), t + i * .07, .35, { type: 'triangle', vol: .05 }));
  }

  async function runTrick() {
    if (!pet || busy || el.hidden) return;
    busy = true; stopMove(); wake(); setState('trick'); trickSfx();
    try { await (TRICKS[pet.id] || TRICKS.kitsune)(); } catch (e) {}
    T.getAnimations().forEach(a => a.cancel());
    [px, py] = bounds(px, py); place();
    idleSince = performance.now(); setState('idle'); busy = false;
  }

  addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (/^(input|textarea|select|button|a)$/i.test(e.target.tagName) || e.target.isContentEditable) return;
    if (!pet) {
      if (!hinted) { hinted = true; window.szSay && window.szSay('Summon a mythical creature (bottom right) — then press Space'); }
      return;
    }
    e.preventDefault();
    if (!e.repeat) runTrick();
  });

  addEventListener('resize', () => { [px, py] = bounds(px, py); place(); });

  /* ---------- EQUIP HOOK ---------- */
  function setPet(p) {
    stopMove();
    if (!p) { pet = null; el.hidden = true; return; }
    const first = !pet;
    pet = p;
    el.dataset.habitat = p.h;
    el.dataset.id = p.id;
    F.innerHTML = svg(p.id, 108);
    el.title = p.n + ' · Click to pet · Space for trick';
    el.hidden = false;
    if (first) { px = innerWidth - 170; py = innerHeight - 205; [px, py] = bounds(px, py); place(); }
    wake(); setState('idle');
    T.animate([{ transform: 'scale(.35) translateY(16px)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
  }

  addEventListener('sztab', () => {
    if (!pet || busy || reduced) return;
    const x = clamp(px + rand(-180, 180), 28, innerWidth - SZ - 28);
    const y = clamp(rand(110, innerHeight - 190), 84, innerHeight - SZ - 96);
    travel(x, y, { speed: .95 });
  });

  addEventListener('szpet', e => setPet(e.detail));
  if (window.szActivePet) setPet(window.szActivePet);
})();
