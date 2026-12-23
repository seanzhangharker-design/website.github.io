/* =========================================================
   roam.js — 3D Mythical Companion Engine (Growth, Evolution & Playground)
   • Sculpted 3D creatures that grow larger with XP and evolve at 100 XP
     into larger studio-rendered 3D artwork
   • Habitat movement: run (land) · swim + river lines/audio (sea) · fly + clouds/wind (sky)
   • Idle -> Laying down / Resting -> Sleeping when untouched
   • Seamlessly enters the Playground arena when on the #playground tab
   ========================================================= */
(() => {
  const { render } = window.SZ_CREATURES;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let SZ = 116;

  const el = document.createElement('div');
  el.id = 'roamPet'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="rp-shadow"></div><div class="rp-lift"><div class="rp-grow"><div class="rp-tilt"><div class="rp-trick"><div class="rp-face"></div></div></div></div></div>`;
  document.body.appendChild(el);
  const GROW = el.querySelector('.rp-grow');
  const TILT = el.querySelector('.rp-tilt');
  const T = el.querySelector('.rp-trick');
  const F = el.querySelector('.rp-face');

  let pet = null, px = 0, py = 0, busy = false, moveId = 0, moveRaf = 0;
  let idleSince = performance.now(), state = 'idle', hinted = false, facing = -1;
  let arenaEl = null, zoneMode = 'park';

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const C = () => ({ x: px + SZ / 2, y: py + SZ / 2 });
  const sfxBus = () => typeof ensureSfx === 'function' ? ensureSfx() : null;

  function activeRect() {
    if (arenaEl) {
      const r = arenaEl.getBoundingClientRect();
      if (r.width > 80 && r.height > 80) {
        return { l: r.left + 14, t: r.top + 14, r: r.right - SZ - 14, b: r.bottom - SZ - 14 };
      }
    }
    return { l: 12, t: 72, r: innerWidth - SZ - 12, b: innerHeight - SZ - 84 };
  }
  function bounds(x, y) {
    const rc = activeRect();
    return [clamp(x, rc.l, Math.max(rc.l, rc.r)), clamp(y, rc.t, Math.max(rc.t, rc.b))];
  }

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

  function applyGrowth(animateBump = false) {
    if (!pet || !window.SZ_PETS) return;
    const st = window.SZ_PETS.getStage(pet.id);
    const evolved = st.evolved;
    SZ = evolved ? 168 : 116;
    el.style.width = SZ + 'px';
    el.style.height = SZ + 'px';
    el.dataset.evolved = evolved ? 'true' : 'false';
    el.dataset.stage = String(st.stage);
    // Base creatures scale smoothly 0.90 -> 1.40; evolved creatures use larger 168px frame at 1.04
    const sc = evolved ? 1.04 : st.scale;
    el.style.setProperty('--pet-scale', sc.toFixed(3));
    GROW.style.transform = `scale(${sc.toFixed(3)})`;
    el.title = window.SZ_PETS.displayName(pet) + ' · Click to pet · Space for trick';
    if (animateBump && !reduced) {
      T.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 360 });
    }
  }

  /* ---------- REALISTIC HABITAT & ZONE MOVEMENT SOUNDS ---------- */
  let moveSfx = null;

  function playSplashBurst(out) {
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuffer(.28);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 + Math.random() * 500, t);
    bp.frequency.exponentialRampToValueAtTime(520, t + .22);
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(.22, t + .02);
    g.gain.exponentialRampToValueAtTime(.0001, t + .24);
    s.connect(bp).connect(g).connect(out); s.start(t); s.stop(t + .26);
    // bubbly gloop
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(340 + Math.random() * 140, t);
    o.frequency.exponentialRampToValueAtTime(760 + Math.random() * 240, t + .09);
    og.gain.setValueAtTime(.0001, t); og.gain.linearRampToValueAtTime(.06, t + .015); og.gain.exponentialRampToValueAtTime(.0001, t + .1);
    o.connect(og).connect(out); o.start(t); o.stop(t + .12);
  }

  function playWingFlap(out) {
    const t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuffer(.24);
    const lp = ctx.createBiquadFilter(); lp.type = 'bandpass';
    lp.frequency.setValueAtTime(240, t);
    lp.frequency.exponentialRampToValueAtTime(680, t + .09);
    lp.frequency.exponentialRampToValueAtTime(190, t + .22);
    lp.Q.value = .9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(.24, t + .07);
    g.gain.exponentialRampToValueAtTime(.0001, t + .23);
    s.connect(lp).connect(g).connect(out); s.start(t); s.stop(t + .24);
  }

  function playFootstep(out, sandy, step) {
    const t = ctx.currentTime;
    if (pet?.id === 'slime' && !sandy) {
      // Soft jelly bounce squish
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(210 + (step % 2) * 35, t);
      o.frequency.exponentialRampToValueAtTime(390 + (step % 2) * 45, t + .08);
      o.frequency.exponentialRampToValueAtTime(240, t + .16);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.09, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .17);
      o.connect(g).connect(out); o.start(t); o.stop(t + .18);
      return;
    }
    // Soft paw thud
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(135 + (step % 2) * 18, t);
    o.frequency.exponentialRampToValueAtTime(52, t + .065);
    og.gain.setValueAtTime(.0001, t); og.gain.linearRampToValueAtTime(sandy ? .08 : .13, t + .006); og.gain.exponentialRampToValueAtTime(.0001, t + .075);
    o.connect(og).connect(out); o.start(t); o.stop(t + .085);
    // Crisp tap or sandy rustle
    const s = ctx.createBufferSource(); s.buffer = noiseBuffer(sandy ? .14 : .05);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = sandy ? 2400 : 1450; bp.Q.value = sandy ? .7 : 1.5;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(.0001, t);
    ng.gain.linearRampToValueAtTime(sandy ? .12 : .07, t + .008);
    ng.gain.exponentialRampToValueAtTime(.0001, t + (sandy ? .12 : .045));
    s.connect(bp).connect(ng).connect(out); s.start(t); s.stop(t + (sandy ? .13 : .05));
  }

  function startMoveSound(hab) {
    stopMoveSound();
    const bus = sfxBus();
    if (!bus) return;
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(1, now);
    out.connect(bus);

    const mode = arenaEl && zoneMode === 'aquarium' ? 'sea' : (arenaEl && zoneMode === 'sandbox' ? 'sand' : hab);

    if (mode === 'sea') {
      // Flowing river murmur + rhythmic splashes
      const src = ctx.createBufferSource(); src.buffer = noiseBuffer(2); src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 720; bp.Q.value = 1.3;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 2.6;
      const lg = ctx.createGain(); lg.gain.value = 240; lfo.connect(lg).connect(bp.frequency);
      const sg = ctx.createGain(); sg.gain.setValueAtTime(.0001, now); sg.gain.linearRampToValueAtTime(.14, now + .18);
      src.connect(bp).connect(sg).connect(out);
      src.start(now); lfo.start(now);
      playSplashBurst(out);
      const iv = setInterval(() => { if (sfxBus()) playSplashBurst(out); }, 290);
      moveSfx = { out, stop() { clearInterval(iv); try { src.stop(ctx.currentTime + .24); lfo.stop(ctx.currentTime + .24); } catch (e) {} } };
    } else if (mode === 'sky') {
      // Rhythmic wing flaps + soft air glide
      playWingFlap(out);
      const iv = setInterval(() => { if (sfxBus()) playWingFlap(out); }, 255);
      moveSfx = { out, stop() { clearInterval(iv); } };
    } else {
      // Crisp paw footsteps (or sandy rustle footsteps in Sandbox!)
      const sandy = mode === 'sand';
      let step = 0;
      playFootstep(out, sandy, step++);
      const iv = setInterval(() => { if (sfxBus()) playFootstep(out, sandy, step++); }, pet?.id === 'slime' && !sandy ? 240 : 145);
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
    spawnTrail(
      `<svg viewBox="0 0 46 20" width="46" height="20">
         <path d="M4 14 H24 M16 7 H38" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" opacity=".6"/>
       </svg>`,
      x, y, 46, 20, { dx: -dir * 20, dy: -5, dur: 700, cls: 'dust' }
    );
  }

  function spawnSandPrint(x, y) {
    spawnTrail(
      `<svg viewBox="0 0 28 16" width="28" height="16">
         <circle cx="9" cy="10" r="2.2" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".65"/>
         <circle cx="18" cy="7" r="2.2" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".55"/>
       </svg>`,
      x, y, 28, 16, { dur: 1100, cls: 'dust' }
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
    const hab = arenaEl && zoneMode === 'aquarium' ? 'sea' : (arenaEl && zoneMode === 'sandbox' ? 'land' : pet.h);
    const inSand = arenaEl && zoneMode === 'sandbox';

    if (reduced) {
      px = tx; py = ty; place(); setState('idle');
      return Promise.resolve(true);
    }

    const baseSpeed = hab === 'sky' ? .44 : hab === 'sea' ? .36 : .48;
    const dur = clamp(dist / (baseSpeed * speed), 380, 1800);
    const t0 = performance.now();
    let lastTrail = 0;
    const angDeg = Math.atan2(dy, dx) * 180 / Math.PI;
    startMoveSound(pet.h);

    return new Promise(res => {
      function step(now) {
        if (my !== moveId) { res(false); return; }
        const u = clamp((now - t0) / dur, 0, 1);
        const ease = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

        let x = sx + dx * ease;
        let y = sy + dy * ease;

        if (hab === 'sea') {
          const wave = Math.sin(u * Math.PI * 3.5) * Math.min(18, dist * .08) * Math.sin(u * Math.PI);
          const nx = -dy / (dist || 1), ny = dx / (dist || 1);
          x += nx * wave; y += ny * wave;
          setTilt(Math.sin(u * Math.PI * 3.5) * 8, facing * 14, Math.cos(u * Math.PI * 3.5) * 6);
          if (now - lastTrail > 85 && u < .95) {
            lastTrail = now;
            spawnRiver(x + SZ / 2 - (dx / dist) * 24, y + SZ * .68, angDeg);
          }
        } else if (hab === 'sky') {
          const liftArc = Math.sin(u * Math.PI) * Math.min(72, 24 + dist * .14);
          y -= liftArc;
          setTilt(-10 + Math.cos(u * Math.PI) * 12, facing * 18, clamp(dy / (dist || 1) * 16 * facing, -16, 16));
          if (now - lastTrail > 110 && u < .95) {
            lastTrail = now;
            spawnCloud(x + SZ / 2 - (dx / dist) * 26, y + SZ * .65, angDeg);
          }
        } else {
          const strides = Math.max(2, Math.round(dist / (pet.id === 'slime' ? 95 : 70)));
          const phase = Math.abs(Math.sin(u * Math.PI * strides));
          const hopH = pet.id === 'slime' ? 38 : 18;
          y -= phase * hopH;
          setTilt(phase * 10, facing * 12, -facing * phase * 5);
          if (now - lastTrail > 130 && u < .92) {
            lastTrail = now;
            if (inSand) spawnSandPrint(x + SZ / 2 - facing * 18, y + SZ * .84);
            else spawnDust(x + SZ / 2 - facing * 24, y + SZ * .84, facing);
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

  const isLocked = () => document.body.classList.contains('locked');

  /* ---------- SCROLL: natural movement on scroll ---------- */
  let lastScrollMove = 0, lastScrollY = scrollY;
  addEventListener('scroll', () => {
    const dy = scrollY - lastScrollY;
    lastScrollY = scrollY;
    if (!pet || reduced || isLocked()) return;
    if (arenaEl) {
      if (!busy) {
        py -= dy;
        [px, py] = bounds(px, py);
        place();
      }
      return;
    }
    if (busy) return;
    const now = performance.now();
    if (now - lastScrollMove < 950) return;
    lastScrollMove = now;
    const x = clamp(px + rand(-280, 280), 24, innerWidth - SZ - 24);
    const y = clamp(rand(96, innerHeight - 170), 80, innerHeight - SZ - 96);
    travel(x, y, { speed: .9 });
  }, { passive: true });

  /* ---------- CLICK / TAP ANYWHERE TO MOVE ---------- */
  const UI = 'a,button,input,label,select,textarea,[data-lightbox],.pets,.topbar,.lightbox,#throwBall,.pz-tile,.pz-card';
  let lastMoveXp = 0;
  document.addEventListener('pointerdown', e => {
    if (!pet || busy || e.button > 0 || el.hidden || isLocked()) return;
    if (e.target.closest(UI)) return;
    if (e.target.closest('#roamPet')) { poke(); return; }
    // On Playground tab, only move when clicking inside the playground arena
    if (arenaEl && !e.target.closest('#pgArena')) return;
    ping(e.clientX, e.clientY);
    travel(e.clientX - SZ / 2, e.clientY - SZ / 2, { speed: 1.1 });
    if (performance.now() - lastMoveXp > 1800 && window.SZ_PETS) {
      lastMoveXp = performance.now();
      window.SZ_PETS.addXp(3, 'walk');
    }
  });

  function poke() {
    stopMove(); wake();
    tAnim([{ transform: 'scale(1)' }, { transform: 'scale(1.16,.86)', offset: .3 }, { transform: 'translateY(-20px) scale(.95,1.1)', offset: .6 }, { transform: 'none' }], { duration: 420 });
    const bus = sfxBus();
    if (bus) tone(bus, 620, ctx.currentTime, .18, { type: 'sine', vol: .05 });
    fxAt('♡', 0, -SZ * .42, { dy: -40, size: 16, dur: 850 });
    if (window.SZ_PETS) {
      window.SZ_PETS.addXp(5, 'pet');
      window.szSay && window.szSay(window.SZ_PETS.displayName(pet) + ': “' + window.SZ_PETS.displayQuote(pet) + '”');
    }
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
        fxAt('z', 26, -24, { dx: 12, dy: -34, size: 14, dur: 2000 });
      }
    } else if (idleMs > 3800 && state === 'idle') {
      setState('rest');
    }
  }, 500);

  /* ---------- EVOLUTION SEQUENCE ---------- */
  async function playEvolution(p) {
    if (!pet || pet.id !== p.id) return;
    busy = true; stopMove(); wake(); setState('trick');
    const c = C();
    // Rising luminous burst rings
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const ring = document.createElement('i');
        ring.className = 'rp-evo-ring';
        ring.style.left = c.x + 'px'; ring.style.top = c.y + 'px';
        document.body.appendChild(ring);
        ring.animate([
          { transform: 'translate(-50%,-50%) scale(.2)', opacity: .95 },
          { transform: 'translate(-50%,-50%) scale(2.8)', opacity: 0 }
        ], { duration: 900, easing: 'ease-out' }).onfinish = () => ring.remove();
      }, i * 180);
    }
    if (!reduced) {
      await tAnim([
        { transform: 'scale(1)', filter: 'brightness(1)' },
        { transform: 'scale(.72) translateY(-18px)', filter: 'brightness(2.4)', offset: .45 },
        { transform: 'scale(1.32) translateY(-28px)', filter: 'brightness(2.8)', offset: .75 },
        { transform: 'scale(1)', filter: 'brightness(1)' }
      ], { duration: 1050, easing: 'ease-in-out' });
    }
    // Swap to the larger 3D evolved render!
    const oldC = C();
    applyGrowth(false);
    F.innerHTML = render(p.id, 158, true);
    [px, py] = bounds(oldC.x - SZ / 2, oldC.y - SZ / 2);
    place();
    fxAt('✦ EVOLVED ✦', 0, -SZ * .52, { dy: -46, size: 14, dur: 1700 });
    if (!reduced) {
      await tAnim([
        { transform: 'scale(.5)', opacity: .2 },
        { transform: 'scale(1.12)', opacity: 1, offset: .65 },
        { transform: 'scale(1)', opacity: 1 }
      ], { duration: 520, easing: 'ease-out' });
    }
    idleSince = performance.now(); setState('idle'); busy = false;
  }

  /* ---------- SPACE: 16 UNIQUE REAL-LIFE DOG TRICKS ---------- */
  const TRICKS = {
    async golden() { // Joyful golden fetch flip
      fxAt('🎾', 0, -48, { dy: -45, size: 20, dur: 950 });
      await tAnim([{ transform: 'scale(1)' }, { transform: 'translateY(-54px) rotate(-360deg) scale(1.1)', offset: .55 }, { transform: 'none' }], { duration: 760 });
    },
    async lab() { // Happy splashy belly flop
      const c = C(); spawnRiver(c.x, c.y + 22, 0);
      await tAnim([{ transform: 'scale(1)' }, { transform: 'translateY(-36px) rotate(12deg)', offset: .4 }, { transform: 'scale(1.25,.75) translateY(8px)', offset: .8 }, { transform: 'none' }], { duration: 680 });
      fxAt('WOOF!', 0, -44, { size: 14, dur: 900 });
    },
    async beagle() { // Nose-down scent trail dash
      const rc = activeRect(), hx = px, hy = py;
      fxAt('sniff…', 0, -34, { size: 13, dur: 700 });
      await travel(clamp(hx + (hx < (rc.l + rc.r) / 2 ? 170 : -170), rc.l, rc.r), hy, { speed: 1.55 });
      fxAt('🦴', 0, -42, { size: 20, dur: 900 });
    },
    async corgi() { // Turbo Corgi zoomies
      const rc = activeRect(), hx = px, hy = py;
      await travel(clamp(hx + 140, rc.l, rc.r), clamp(hy - 30, rc.t, rc.b), { speed: 1.8 });
      await travel(clamp(hx - 140, rc.l, rc.r), clamp(hy + 25, rc.t, rc.b), { speed: 1.8 });
      await travel(hx, hy, { speed: 1.8 });
      await tAnim([{ transform: 'rotate(0)' }, { transform: 'rotate(720deg)' }], { duration: 520 });
    },
    async pug() { // Adorable pug sneeze-hop
      await tAnim([{ transform: 'scale(1.08,.92)' }, { transform: 'scale(1.14,.88)', offset: .4 }, { transform: 'translateY(-32px) rotate(-14deg) scale(.92,1.14)', offset: .7 }, { transform: 'none' }], { duration: 620 });
      fxAt('ACHOO!', -facing * 26, -34, { size: 13, dur: 900 });
    },
    async shiba() { // Dignified 360 spin + side-eye
      await tAnim([{ transform: 'rotate(0)' }, { transform: 'translateY(-24px) rotate(360deg)', offset: .5 }, { transform: 'none' }], { duration: 680 });
      fxAt('much wow', 0, -44, { size: 13, dur: 1100 });
    },
    async husky() { // Dramatic Husky howl
      await tAnim([{ transform: 'rotate(0)' }, { transform: `rotate(${-facing * 22}deg) translateY(-8px) scale(1.1)`, offset: .35 }, { transform: `rotate(${-facing * 22}deg) translateY(-8px) scale(1.1)`, offset: .75 }, { transform: 'none' }], { duration: 1100 });
      fxAt('AWOOOOO!', 0, -52, { dy: -40, size: 15, dur: 1300 });
    },
    async dachshund() { // Tunnel dig & pop-up
      const rc = activeRect();
      await tAnim([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(28px) scale(.6)' }], { duration: 340, fill: 'forwards' });
      [px, py] = bounds(rand(rc.l, rc.r), rand(rc.t, rc.b)); place();
      const c = C(); spawnSandPrint(c.x, c.y + 24);
      await tAnim([{ opacity: 0, transform: 'translateY(28px) scale(.6)' }, { opacity: 1, transform: 'translateY(-22px) scale(1.15)', offset: .6 }, { opacity: 1, transform: 'none' }], { duration: 480 });
    },
    async poodle() { // Show-dog prance & twirl
      for (let i = 0; i < 3; i++) {
        await tAnim([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-26px) rotate(12deg)', offset: .5 }, { transform: 'none' }], { duration: 300 });
      }
      fxAt('✦', 0, -48, { size: 18, dur: 900 });
    },
    async samoyed() { // Fluffy cloud bounce
      const c = C(); spawnCloud(c.x, c.y + 18, 0);
      await tAnim([{ transform: 'scale(1.25,.78)' }, { transform: 'translateY(-58px) scale(1.12)', offset: .5 }, { transform: 'scale(1.2,.82)', offset: .88 }, { transform: 'none' }], { duration: 760 });
      fxAt('☁', 0, -46, { size: 20, dur: 1000 });
    },
    async dalmatian() { // High-speed sprint across the screen
      const rc = activeRect(), tx = px < (rc.l + rc.r) / 2 ? rc.r - 12 : rc.l + 12;
      await travel(tx, py, { speed: 1.95 });
      fxAt('FAST!', 0, -42, { size: 13, dur: 900 });
    },
    async aussie() { // Agility weave hops
      const rc = activeRect(), hx = px, hy = py;
      await travel(clamp(hx + 100, rc.l, rc.r), clamp(hy - 45, rc.t, rc.b), { speed: 1.7 });
      await travel(clamp(hx - 100, rc.l, rc.r), clamp(hy - 45, rc.t, rc.b), { speed: 1.7 });
      await travel(hx, hy, { speed: 1.7 });
    },
    async frenchie() { // Bat-ear happy wiggle
      await tAnim([{ transform: 'rotate(-14deg) scale(1.06)' }, { transform: 'rotate(14deg) scale(1.06)' }], { duration: 130, iterations: 6, direction: 'alternate' });
      fxAt('♡', 0, -44, { size: 18, dur: 900 });
    },
    async bernese() { // Gentle alpine stomp & shake
      await tAnim([{ transform: 'translateY(0)' }, { transform: 'translateY(-28px) scale(1.1)', offset: .45 }, { transform: 'scale(1.2,.82) translateY(8px)', offset: .8 }, { transform: 'none' }], { duration: 680 });
      const c = C(); spawnDust(c.x - 16, c.y + 26, -1); spawnDust(c.x + 16, c.y + 26, 1);
    },
    async bordercollie() { // Precision herding circle
      const rc = activeRect(), hx = px, hy = py;
      await travel(clamp(hx + 120, rc.l, rc.r), clamp(hy - 50, rc.t, rc.b), { speed: 1.85 });
      await travel(clamp(hx + 120, rc.l, rc.r), clamp(hy + 50, rc.t, rc.b), { speed: 1.85 });
      await travel(hx, hy, { speed: 1.85 });
      fxAt('10/10', 0, -46, { size: 13, dur: 1000 });
    },
    async chow() { // Fluffy lion-mane shake
      await tAnim([{ transform: 'rotate(-18deg) scale(1.14)' }, { transform: 'rotate(18deg) scale(1.14)' }], { duration: 110, iterations: 7, direction: 'alternate' });
      fxAt('ROAR (softly)', 0, -46, { size: 13, dur: 1100 });
    },
  };

  function trickSfx() {
    const bus = sfxBus();
    if (!bus) return;
    const t = ctx.currentTime, base = 60 + ([...pet.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 9);
    [0, 4, 7, 12].forEach((n, i) => tone(bus, mtof(base + n), t + i * .07, .35, { type: 'triangle', vol: .05 }));
  }

  async function runTrick() {
    if (!pet || busy || el.hidden || isLocked()) return;
    busy = true; stopMove(); wake(); setState('trick'); trickSfx();
    try { await (TRICKS[pet.id] || TRICKS.golden)(); } catch (e) {}
    T.getAnimations().forEach(a => a.cancel());
    [px, py] = bounds(px, py); place();
    idleSince = performance.now(); setState('idle'); busy = false;
    if (window.SZ_PETS) window.SZ_PETS.addXp(8, 'trick');
  }

  addEventListener('keydown', e => {
    if (isLocked()) return;
    if (e.code !== 'Space' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (/^(input|textarea|select|button|a)$/i.test(e.target.tagName) || e.target.isContentEditable) return;
    if (!pet) {
      if (!hinted) { hinted = true; window.szSay && window.szSay('Adopt a dog (bottom right) — then press Space for a trick!'); }
      return;
    }
    e.preventDefault();
    if (!e.repeat) runTrick();
  });

  addEventListener('resize', () => { [px, py] = bounds(px, py); place(); });

  /* ---------- PLAYGROUND HELPER ACTIONS ---------- */
  async function doJumpPad(padX, padY) {
    if (!pet || busy) return false;
    busy = true;
    await travel(padX - SZ / 2, padY - SZ / 2, { speed: 1.35 });
    setState('trick');
    const bus = sfxBus();
    if (bus) { tone(bus, 340, ctx.currentTime, .18, { vol: .07 }); tone(bus, 680, ctx.currentTime + .08, .25, { vol: .06 }); }
    if (!reduced) {
      await tAnim([
        { transform: 'scale(1.3,.7) translateY(10px)' },
        { transform: 'translateY(-135px) rotate(360deg) scale(1.08)', offset: .5 },
        { transform: 'scale(1.2,.82) translateY(6px)', offset: .9 },
        { transform: 'none' }
      ], { duration: 920, easing: 'cubic-bezier(.25,.9,.35,1)' });
    }
    fxAt('✦ +15 XP', 0, -SZ * .48, { dy: -42, size: 13, dur: 1100 });
    idleSince = performance.now(); setState('idle'); busy = false;
    return true;
  }

  async function doEat(foodX, foodY, xpLabel) {
    if (!pet || busy) return false;
    busy = true;
    await travel(foodX - SZ / 2, foodY - SZ / 2, { speed: 1.35 });
    setState('trick');
    const bus = sfxBus();
    if (bus) {
      tone(bus, 520, ctx.currentTime, .08, { type: 'triangle', vol: .06 });
      tone(bus, 660, ctx.currentTime + .12, .1, { type: 'triangle', vol: .06 });
    }
    if (!reduced) {
      await tAnim([
        { transform: 'scale(1)' },
        { transform: 'scale(1.18,.86) translateY(4px)' },
        { transform: 'scale(.95,1.12) translateY(-8px)' },
        { transform: 'scale(1.14,.88) translateY(4px)' },
        { transform: 'none' }
      ], { duration: 520 });
    }
    fxAt(xpLabel, 0, -SZ * .48, { dy: -44, size: 13, dur: 1100 });
    idleSince = performance.now(); setState('idle'); busy = false;
    return true;
  }

  async function doDig(x, y, xpLabel) {
    if (!pet || busy) return false;
    busy = true;
    await travel(x - SZ / 2, y - SZ / 2, { speed: 1.3 });
    setState('trick');
    const bus = sfxBus();
    for (let i = 0; i < 3; i++) {
      if (bus) playFootstep(bus, true, i);
      spawnSandPrint(x + rand(-22, 22), y + 20);
      await tAnim([{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg) translateY(6px)' }, { transform: 'rotate(12deg) translateY(-4px)' }, { transform: 'none' }], { duration: 220 });
    }
    fxAt(xpLabel, 0, -SZ * .48, { dy: -46, size: 13, dur: 1200 });
    idleSince = performance.now(); setState('idle'); busy = false;
    return true;
  }

  function setZone(z) { zoneMode = z || 'park'; }

  async function runSequence(fn) {
    if (!pet || busy) return false;
    busy = true;
    try { await fn({ travel, fxAt, spawnRiver, spawnCloud, spawnDust, sleep, getPet: () => pet, getCenter: C, getSize: () => SZ }); }
    finally { idleSince = performance.now(); setState('idle'); busy = false; }
    return true;
  }

  function setArena(node) {
    arenaEl = node || null;
    if (!pet) return;
    if (arenaEl) {
      const r = arenaEl.getBoundingClientRect();
      if (r.width > 80 && r.height > 80) {
        [px, py] = bounds(r.left + r.width / 2 - SZ / 2, r.top + r.height / 2 - SZ / 2);
        place();
      }
    } else {
      [px, py] = bounds(px, py);
      place();
    }
  }

  /* ---------- EQUIP & EVENT HOOKS ---------- */
  function setPet(p) {
    stopMove();
    if (!p) { pet = null; el.hidden = true; return; }
    const first = !pet;
    pet = p;
    el.dataset.habitat = p.h;
    el.dataset.id = p.id;
    applyGrowth(false);
    const evolved = window.SZ_PETS && window.SZ_PETS.getStage(p.id).evolved;
    F.innerHTML = render(p.id, evolved ? 158 : 108, evolved);
    el.hidden = false;
    if (arenaEl) {
      setArena(arenaEl);
    } else if (first) {
      px = innerWidth - SZ - 44; py = innerHeight - SZ - 96; [px, py] = bounds(px, py); place();
    } else {
      [px, py] = bounds(px, py); place();
    }
    wake(); setState('idle');
    T.animate([{ transform: 'scale(.35) translateY(16px)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
  }

  addEventListener('szpet', e => setPet(e.detail));
  addEventListener('szgrowth', e => {
    if (!e.detail.justEvolved) applyGrowth(true);
  });
  addEventListener('szevolve', e => playEvolution(e.detail.pet));
  async function chaseBall(getTarget) {
    if (!pet || busy || isLocked()) return false;
    busy = true;
    let caught = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      const t = getTarget();
      if (!t || !t.active) break;
      await travel(t.x - SZ / 2, t.y - SZ * .65, { speed: 1.65 });
      const now = getTarget();
      if (!now || !now.active) break;
      const c = C();
      if (Math.hypot(now.x - c.x, now.y - c.y) < SZ * .95) {
        caught = true;
        setState('trick');
        if (!reduced) {
          await tAnim([
            { transform: 'scale(1)' },
            { transform: 'scale(1.16,.86) translateY(-14px)', offset: .45 },
            { transform: 'none' }
          ], { duration: 360 });
        }
        break;
      }
    }
    idleSince = performance.now(); setState('idle'); busy = false;
    return caught;
  }

  addEventListener('sztab', () => {
    if (!pet || busy || reduced || isLocked()) return;
    const x = clamp(px + rand(-180, 180), 28, innerWidth - SZ - 28);
    const y = clamp(rand(110, innerHeight - 190), 84, innerHeight - SZ - 96);
    travel(x, y, { speed: .95 });
  });

  window.SZ_ROAM = {
    travel,
    chaseBall,
    doTrick: runTrick,
    isBusy: () => busy,
    fxAt,
  };

  if (window.szActivePet) setPet(window.szActivePet);
})();
