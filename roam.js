/* =========================================================
   roam.js — Real-Time Animated 3D-Mesh Real Dog Companion
   • Loads real transparent dog cutouts onto a 60fps <canvas> mesh
     that smoothly animates:
       - Full rotary gallop: front & hind leg swing, spine arch/stretch,
         ear bounce, tail stream, synced paw footsteps & dust puffs
       - Idle: continuous happy tail wag, gentle breathing, head tracking
       - Resting / Sleeping: natural un-squished posture nestled in a
         minimalist dog bed with a tucked blanket, slow breath & floating z's
   • Continuous real-time 60fps pursuit when chasing the thrown ball,
     holding the tennis ball visibly in its mouth on catch!
   ========================================================= */
(() => {
  const { byId } = window.SZ_CREATURES;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let SZ = 128;

  const el = document.createElement('div');
  el.id = 'roamPet'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="rp-shadow"></div><div class="rp-lift"><div class="rp-grow"><div class="rp-tilt"><div class="rp-trick"><div class="rp-face"><canvas class="rp-canvas" width="240" height="240"></canvas></div></div></div></div></div><span class="rp-nametag mono" hidden></span>`;
  document.body.appendChild(el);

  const SHADOW = el.querySelector('.rp-shadow');
  const GROW = el.querySelector('.rp-grow');
  const TILT = el.querySelector('.rp-tilt');
  const T = el.querySelector('.rp-trick');
  const F = el.querySelector('.rp-face');
  const CV = el.querySelector('.rp-canvas');
  const TAG = el.querySelector('.rp-nametag');
  const G = CV.getContext('2d');

  let pet = null, px = 0, py = 0, busy = false, moveId = 0;
  let idleSince = performance.now(), state = 'idle', hinted = false, facing = -1;
  let pointerX = innerWidth / 2, pointerY = innerHeight / 2;
  let holdingBall = false;

  /* ---------- REAL-TIME MESH ANIMATOR STATE ---------- */
  const COLS = 10, ROWS = 8;
  const imgCache = {};
  let activeImg = null; // { img, bx, by, bw, bh, scale, ox, oy }
  let gallopPhase = 0;
  let runBlend = 0;     // 0 = idle, 1 = full gallop
  let restBlend = 0;    // 0 = standing, 1 = resting on bed
  let sleepBlend = 0;   // 0 = awake/resting, 1 = deeply asleep under blanket
  let curSpeed = 0;     // normalized 0..1.5
  let lastStepHalf = 0; // tracks footstrike triggers for synced footsteps + dust
  let animRaf = 0, lastFrame = performance.now();

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const C = () => ({ x: px + SZ / 2, y: py + SZ / 2 });
  const isLocked = () => document.body.classList.contains('locked');
  const sfxBus = () => typeof ensureSfx === 'function' ? ensureSfx() : null;

  function activeRect() {
    return { l: 12, t: 70, r: innerWidth - SZ - 12, b: innerHeight - SZ - 78 };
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
    TILT.style.transform = `perspective(280px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg)`;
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

  /* ---------- LOAD DOG IMAGE + COMPUTE TIGHT ANATOMICAL BOUNDS ---------- */
  function loadDogImage(src) {
    if (imgCache[src]) return Promise.resolve(imgCache[src]);
    return new Promise(res => {
      const im = new Image();
      im.onload = () => {
        const w = im.naturalWidth || 384, h = im.naturalHeight || 384;
        const off = document.createElement('canvas');
        off.width = w; off.height = h;
        const og = off.getContext('2d');
        og.drawImage(im, 0, 0);
        let minX = w, minY = h, maxX = 0, maxY = 0;
        try {
          const data = og.getImageData(0, 0, w, h).data;
          for (let y = 0; y < h; y += 2) {
            for (let x = 0; x < w; x += 2) {
              if (data[(y * w + x) * 4 + 3] > 20) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
        } catch (e) {
          minX = 10; minY = 10; maxX = w - 10; maxY = h - 10;
        }
        if (maxX <= minX || maxY <= minY) { minX = 10; minY = 10; maxX = w - 10; maxY = h - 10; }
        const bw = maxX - minX, bh = maxY - minY;
        // Fit comfortably inside 240x240 canvas with generous padding for limb swings & tail wag
        const fit = Math.min(164 / bw, 152 / bh);
        const info = { img: im, bx: minX, by: minY, bw, bh, fit, ox: (240 - bw * fit) / 2, oy: 204 - bh * fit };
        imgCache[src] = info;
        res(info);
      };
      im.onerror = () => res(null);
      im.src = src;
    });
  }

  /* ---------- TEXTURED TRIANGLE DRAW (with 0.65px bleed to eliminate seams) ---------- */
  function drawTri(im, x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2) {
    const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3;
    const pad = (x, y) => {
      const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1;
      return [x + (dx / l) * .75, y + (dy / l) * .75];
    };
    const [px0, py0] = pad(x0, y0), [px1, py1] = pad(x1, y1), [px2, py2] = pad(x2, y2);

    G.save();
    G.beginPath();
    G.moveTo(px0, py0); G.lineTo(px1, py1); G.lineTo(px2, py2);
    G.closePath();
    G.clip();

    const denom = u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1);
    if (Math.abs(denom) > 1e-4) {
      const a = (x0 * (v1 - v2) + x1 * (v2 - v0) + x2 * (v0 - v1)) / denom;
      const b = (y0 * (v1 - v2) + y1 * (v2 - v0) + y2 * (v0 - v1)) / denom;
      const c = (x0 * (u2 - u1) + x1 * (u0 - u2) + x2 * (u1 - u0)) / denom;
      const d = (y0 * (u2 - u1) + y1 * (u0 - u2) + y2 * (u1 - u0)) / denom;
      const e = (x0 * (u1 * v2 - u2 * v1) + x1 * (u2 * v0 - u0 * v2) + x2 * (u0 * v1 - u1 * v0)) / denom;
      const f = (y0 * (u1 * v2 - u2 * v1) + y1 * (u2 * v0 - u0 * v2) + y2 * (u0 * v1 - u1 * v0)) / denom;
      G.transform(a, b, c, d, e, f);
      G.drawImage(im, 0, 0);
    }
    G.restore();
  }

  /* ---------- DRAW TENNIS BALL IN MOUTH & COZY SLEEP BED ---------- */
  function getMouthCanvasPos(d, rb, liftY, headY) {
    const [mu, mv] = pet?.mouth || [.07, .27];
    const mx = d.ox + mu * d.bw * d.fit - rb * 5;
    const my = d.oy + mv * d.bh * d.fit - liftY + headY;
    return [mx, my];
  }

  function getMouthScreenPos() {
    if (!activeImg) return C();
    const d = activeImg;
    const [mx, my] = getMouthCanvasPos(d, 0, 0, 0);
    const rect = CV.getBoundingClientRect();
    const nx = mx / 240;
    const sx = facing > 0 ? rect.right - nx * rect.width : rect.left + nx * rect.width;
    const sy = rect.top + (my / 240) * rect.height;
    return { x: sx, y: sy };
  }

  function drawMouthBall(mx, my) {
    const r = 11.5;
    G.save();
    G.translate(mx, my);
    // Soft contact shadow where jaws grip the ball
    G.fillStyle = 'rgba(0,0,0,.3)';
    G.beginPath(); G.ellipse(2.5, 2, r * .92, r * .82, 0, 0, Math.PI * 2); G.fill();
    // 3D shaded tennis ball
    const gr = G.createRadialGradient(-3.5, -3.5, 1.2, 0, 0, r);
    gr.addColorStop(0, '#f3ff7a');
    gr.addColorStop(.55, '#c4e629');
    gr.addColorStop(1, '#769c0c');
    G.fillStyle = gr;
    G.beginPath(); G.arc(0, 0, r, 0, Math.PI * 2); G.fill();
    G.strokeStyle = '#4c6607'; G.lineWidth = 1; G.stroke();
    // Classic white tennis seam
    G.strokeStyle = 'rgba(255,255,255,.92)'; G.lineWidth = 1.6; G.lineCap = 'round';
    G.beginPath();
    G.moveTo(-r * .58, -r * .65); G.bezierCurveTo(-r * .1, -r * .2, -r * .1, r * .2, -r * .58, r * .65);
    G.moveTo(r * .58, -r * .65); G.bezierCurveTo(r * .1, -r * .2, r * .1, r * .2, r * .58, r * .65);
    G.stroke();
    G.restore();
  }

  function bedMetrics(d) {
    const cx = 120;
    const footY = d.oy + d.bh * d.fit;
    const rx = clamp(d.bw * d.fit * .58, 66, 98);
    return { cx, cy: footY - 4, footY, rx, ry: 22 };
  }

  function drawSleepBedBack(d, alpha) {
    if (alpha <= .02) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    const { cx, cy, rx, ry } = bedMetrics(d);
    G.save();
    G.globalAlpha = alpha * .95;
    // Soft outer cushion base + back bolster rim
    G.fillStyle = dark ? '#0b0713' : '#f5f5f5';
    G.strokeStyle = dark ? '#a855f7' : '#111111';
    G.lineWidth = 1.6;
    G.beginPath(); G.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); G.fill(); G.stroke();
    // Inner cushion seam
    G.globalAlpha = alpha * .42;
    G.lineWidth = 1;
    G.setLineDash([4, 4]);
    G.beginPath(); G.ellipse(cx, cy - 1, rx * .80, ry * .68, 0, 0, Math.PI * 2); G.stroke();
    G.restore();
  }

  function drawSleepForeground(d, restA, sleepA, breathLift) {
    if (restA <= .02 && sleepA <= .02) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    const { cx, cy, footY, rx, ry } = bedMetrics(d);
    const strokeCol = dark ? '#a855f7' : '#111111';

    // Cozy tucked minimalist blanket rising gently with slow sleep breath
    if (sleepA > .02) {
      const topY = footY - d.bh * d.fit * .33 - breathLift;
      const lx = cx - rx * .70, rx2 = cx + rx * .74;
      G.save();
      G.globalAlpha = sleepA * .96;
      G.fillStyle = dark ? '#110a1e' : '#ffffff';
      G.strokeStyle = strokeCol;
      G.lineWidth = 1.5;
      G.beginPath();
      G.moveTo(lx, cy + 4);
      G.quadraticCurveTo(lx + 4, topY + 2, cx - rx * .32, topY - 4);
      G.quadraticCurveTo(cx + rx * .12, topY - 8, rx2 - 6, topY + 6);
      G.quadraticCurveTo(rx2 + 4, cy + 2, rx2 - 8, cy + ry * .72);
      G.quadraticCurveTo(cx, cy + ry * 1.08, lx + 8, cy + ry * .72);
      G.closePath();
      G.fill();
      G.stroke();
      // Folded top cuff line on the blanket
      G.globalAlpha = sleepA * .45;
      G.lineWidth = 1;
      G.beginPath();
      G.moveTo(lx + 10, topY + 8);
      G.quadraticCurveTo(cx, topY + 1, rx2 - 14, topY + 13);
      G.stroke();
      G.restore();
    }

    // Crisp front lip of the dog bed bolster wrapping around paws/blanket
    if (restA > .02) {
      G.save();
      G.globalAlpha = restA * .95;
      G.fillStyle = dark ? '#08050f' : '#efefef';
      G.strokeStyle = strokeCol;
      G.lineWidth = 1.6;
      G.beginPath();
      G.ellipse(cx, cy, rx, ry, 0, 0.08 * Math.PI, 0.92 * Math.PI);
      G.ellipse(cx, cy + 7, rx * .97, ry * .92, 0, 0.92 * Math.PI, 0.08 * Math.PI, true);
      G.closePath();
      G.fill();
      G.stroke();
      G.restore();
    }
  }

  /* ---------- BIOMECHANICAL DOG RENDER LOOP (60fps) ---------- */
  function renderFrame(now) {
    const dt = Math.min(.05, (now - lastFrame) / 1000);
    lastFrame = now;

    if (pet && activeImg && !el.hidden && !isLocked()) {
      const targetRun = state === 'moving' ? clamp(curSpeed, .55, 1.35) : 0;
      const targetRest = (state === 'rest' || state === 'sleep') ? 1 : 0;
      const targetSleep = state === 'sleep' ? 1 : 0;
      runBlend += (targetRun - runBlend) * Math.min(1, dt * 10);
      restBlend += (targetRest - restBlend) * Math.min(1, dt * 3.5);
      sleepBlend += (targetSleep - sleepBlend) * Math.min(1, dt * 2.8);

      if (runBlend > .02) {
        gallopPhase += dt * (9.5 + runBlend * 6.5);
        const half = Math.floor(gallopPhase / Math.PI);
        if (half !== lastStepHalf && state === 'moving') {
          lastStepHalf = half;
          const bus = sfxBus();
          if (bus) playFootstep(bus, half);
          if (!reduced) {
            const c = C();
            spawnDust(c.x - facing * (SZ * .18), py + SZ * .84, facing);
          }
        }
      }

      const tSec = now / 1000;
      const d = activeImg;
      const isSitting = pet.id === 'dalmatian';

      // Subtle look-at tilt toward ball or cursor when idle
      let lookY = 0;
      if (state === 'idle' && !reduced) {
        const c = C();
        const ballPos = window.SZ_BALL?.getPos?.();
        const lx = ballPos ? ballPos.x : pointerX;
        const ly = ballPos ? ballPos.y : pointerY;
        if (ballPos && Math.abs(lx - c.x) > 16) face(lx - c.x);
        lookY = clamp((ly - c.y) / 260, -1, 1) * 5;
      }

      const pts = [];
      const uvs = [];
      const rb = reduced ? 0 : runBlend;
      const rst = reduced ? 0 : restBlend;
      const slp = reduced ? 0 : sleepBlend;
      const sleepBreath = Math.sin(tSec * 1.45) * 2.6 * slp;

      const liftY = rb * (Math.max(0, Math.sin(gallopPhase)) * 14 + 4);
      if (SHADOW) {
        const shScale = (1 - rb * .18 * Math.max(0, Math.sin(gallopPhase)));
        const scBase = parseFloat(el.style.getPropertyValue('--pet-scale') || '1');
        SHADOW.style.transform = `translateX(-50%) scale(${(scBase * shScale).toFixed(3)})`;
        // Hide floor shadow when cozy bed is underneath so it looks crisp
        SHADOW.style.opacity = ((0.85 - rb * 0.28 * Math.max(0, Math.sin(gallopPhase))) * (1 - rst * .75)).toFixed(2);
      }

      const headBobY = rb > .01 ? Math.sin(gallopPhase - .85) * 7 * rb : (lookY * (1 - rst) + 3.5 * rst);

      for (let j = 0; j <= ROWS; j++) {
        const vn = j / ROWS;
        const vSrc = d.by + vn * d.bh;
        for (let i = 0; i <= COLS; i++) {
          const un = i / COLS;
          const uSrc = d.bx + un * d.bw;
          let x = d.ox + un * d.bw * d.fit;
          let y = d.oy + vn * d.bh * d.fit;

          // 1. Calm breathing (slower & deeper while asleep — zero squishing!)
          const breathRate = rst > .5 ? 1.5 : 3.0;
          const breathW = smoothstep(0.90, 0.25, vn) * smoothstep(0.10, 0.36, un) * smoothstep(0.90, 0.64, un);
          y -= Math.sin(tSec * breathRate) * (rst > .5 ? 3.2 : 2.2) * breathW;

          // 2. Tail wag (happy when awake/running, calm soft rest when asleep)
          const tailW = smoothstep(0.70, 0.98, un) * smoothstep(0.75, 0.20, vn);
          const wagFreq = rb > .2 ? 18 : (rst > .5 ? 1.6 : 9.5);
          const wagAmp = rb > .2 ? 12 : (rst > .5 ? 1.2 : 8.5);
          y += tailW * Math.sin(tSec * wagFreq) * wagAmp;
          x += tailW * Math.cos(tSec * wagFreq) * (wagAmp * .35);

          // 3. Head curiosity / gentle sleepy chin-dip (no vertical squishing!)
          const headW = smoothstep(0.42, 0.10, un) * smoothstep(0.62, 0.12, vn);
          y += headW * (lookY * (1 - rb) * (1 - rst));
          if (rst > .01) {
            // Peaceful rigid settle into the dog bed with natural un-squished proportions
            y += 6 * rst;
            y += headW * (3.5 * rst + 2.5 * slp);
          }

          // 4. Rotary Gallop biomechanics (running!)
          if (rb > .01) {
            y -= liftY;
            if (isSitting) {
              const stretch = Math.sin(gallopPhase);
              y += (vn - .5) * -stretch * 12 * rb;
              x += (un - .5) * stretch * 8 * rb;
            } else {
              const arch = Math.sin(gallopPhase);
              const spineW = 4 * un * (1 - un);
              y -= spineW * arch * 12 * rb;
              x += (0.5 - un) * arch * 14 * rb;

              const fLegW = smoothstep(0.50, 0.90, vn) * smoothstep(0.58, 0.28, un);
              x += fLegW * (-Math.cos(gallopPhase) * 26) * rb;
              y -= fLegW * (Math.max(0, Math.sin(gallopPhase)) * 16) * rb;

              const bLegW = smoothstep(0.50, 0.90, vn) * smoothstep(0.46, 0.72, un);
              const bp = gallopPhase - 2.35;
              x += bLegW * (-Math.cos(bp) * 28) * rb;
              y -= bLegW * (Math.max(0, Math.sin(bp)) * 17) * rb;

              y += headW * Math.sin(gallopPhase - .85) * 7 * rb;
              x -= headW * 5 * rb;
            }
          }

          pts.push([x, y]);
          uvs.push([uSrc, vSrc]);
        }
      }

      G.clearRect(0, 0, 240, 240);
      // Layer 1: Cozy minimalist dog bed cushion behind the dog
      if (rst > .02) drawSleepBedBack(d, rst);

      // Layer 2: Natural, un-squished dog photo (gentle dimming only when deeply asleep)
      G.save();
      if (slp > .05) G.filter = `brightness(${(1 - slp * .08).toFixed(2)})`;
      const stride = COLS + 1;
      for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < COLS; i++) {
          const i00 = j * stride + i;
          const i10 = i00 + 1;
          const i01 = i00 + stride;
          const i11 = i01 + 1;
          const p00 = pts[i00], p10 = pts[i10], p01 = pts[i01], p11 = pts[i11];
          const t00 = uvs[i00], t10 = uvs[i10], t01 = uvs[i01], t11 = uvs[i11];
          drawTri(d.img, p00[0], p00[1], p10[0], p10[1], p11[0], p11[1], t00[0], t00[1], t10[0], t10[1], t11[0], t11[1]);
          drawTri(d.img, p00[0], p00[1], p11[0], p11[1], p01[0], p01[1], t00[0], t00[1], t11[0], t11[1], t01[0], t01[1]);
        }
      }
      G.restore();

      // Layer 3: Front bed bolster rim + tucked blanket when sleeping
      if (rst > .02 || slp > .02) drawSleepForeground(d, rst, slp, sleepBreath);

      // Draw the tennis ball right in the dog's mouth when caught!
      if (holdingBall) {
        const [mx, my] = getMouthCanvasPos(d, rb, liftY, headBobY);
        drawMouthBall(mx, my);
      }
    }

    animRaf = requestAnimationFrame(renderFrame);
  }
  animRaf = requestAnimationFrame(renderFrame);

  /* ---------- GROWTH, SCALE & CUSTOM NAME TAG ---------- */
  function syncNameTag() {
    if (!pet || !window.SZ_PETS) return;
    const custom = window.SZ_PETS.getCustomName(pet.id);
    const label = window.SZ_PETS.displayName(pet);
    el.title = label + ' · Click to pet · Space for trick';
    if (custom) {
      TAG.textContent = custom;
      TAG.hidden = false;
    } else {
      TAG.hidden = true;
    }
  }

  function applyGrowth(animateBump = false) {
    if (!pet || !window.SZ_PETS) return;
    const st = window.SZ_PETS.getStage(pet.id);
    const evolved = st.evolved;
    SZ = evolved ? 168 : 128;
    el.style.width = SZ + 'px';
    el.style.height = SZ + 'px';
    el.dataset.evolved = evolved ? 'true' : 'false';
    el.dataset.stage = String(st.stage);
    const sc = evolved ? 1.05 : st.scale;
    el.style.setProperty('--pet-scale', sc.toFixed(3));
    GROW.style.transform = `scale(${sc.toFixed(3)})`;
    syncNameTag();
    if (animateBump && !reduced) {
      T.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 360 });
    }
  }

  /* ---------- REALISTIC FOOTSTEP & PLAYFUL BARK SFX ---------- */
  function playFootstep(out, step) {
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(132 + (step % 2) * 20, t);
    o.frequency.exponentialRampToValueAtTime(50, t + .06);
    og.gain.setValueAtTime(.0001, t);
    og.gain.linearRampToValueAtTime(.11, t + .005);
    og.gain.exponentialRampToValueAtTime(.0001, t + .07);
    o.connect(og).connect(out); o.start(t); o.stop(t + .08);

    const s = ctx.createBufferSource(); s.buffer = noiseBuffer(.05);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 1500; bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(.0001, t);
    ng.gain.linearRampToValueAtTime(.06, t + .006);
    ng.gain.exponentialRampToValueAtTime(.0001, t + .045);
    s.connect(bp).connect(ng).connect(out); s.start(t); s.stop(t + .05);
  }

  function playBark() {
    const bus = sfxBus();
    if (!bus) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sawtooth';
    const base = pet?.id === 'pug' || pet?.id === 'corgi' || pet?.id === 'frenchie' ? 420 : 280;
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * 1.45, t + .04);
    o.frequency.exponentialRampToValueAtTime(base * .75, t + .13);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(.08, t + .018);
    g.gain.exponentialRampToValueAtTime(.0001, t + .14);
    o.connect(lp).connect(g).connect(bus); o.start(t); o.stop(t + .15);
  }

  /* ---------- MINIMAL TRAILS & FX ---------- */
  function spawnTrail(svgMarkup, x, y, w, h, { dx = 0, dy = 0, rot = 0, dur = 800, cls = '' } = {}) {
    const d = document.createElement('div');
    d.className = 'rp-trail ' + cls;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    d.style.width = w + 'px'; d.style.height = h + 'px';
    d.innerHTML = svgMarkup;
    document.body.appendChild(d);
    d.animate([
      { transform: `translate(-50%,-50%) rotate(${rot}deg) scale(.7)`, opacity: 0 },
      { transform: `translate(-50%,-50%) rotate(${rot}deg) scale(1)`, opacity: .72, offset: .2 },
      { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${rot}deg) scale(1.08)`, opacity: 0 }
    ], { duration: dur, easing: 'ease-out' }).onfinish = () => d.remove();
  }

  function spawnDust(x, y, dir) {
    spawnTrail(
      `<svg viewBox="0 0 42 18" width="42" height="18">
         <path d="M4 13 H22 M14 7 H34" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>
       </svg>`,
      x, y, 42, 18, { dx: -dir * 22, dy: -5, dur: 620, cls: 'dust' }
    );
  }

  function fx(ch, x, y, { dx = 0, dy = -60, rot = 0, dur = 950, size = 16, scale = 1 } = {}) {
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

  /* ---------- SMOOTH MOVEMENT (click / scroll / tricks) ---------- */
  let moveRaf = 0, chaseCancel = null, carryToken = 0, carryCancel = null;
  function cancelCarry() {
    ++carryToken;
    holdingBall = false;
    if (carryCancel) { const fn = carryCancel; carryCancel = null; fn(); }
  }
  function stopMove() {
    ++moveId;
    if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; }
    curSpeed = 0;
    if (chaseCancel) { const fn = chaseCancel; chaseCancel = null; fn(); }
  }

  function travel(tx, ty, { speed = 1 } = {}) {
    if (!pet) return Promise.resolve(false);
    stopMove();
    const my = moveId;
    [tx, ty] = bounds(tx, ty);
    const sx = px, sy = py, dx = tx - sx, dy = ty - sy, dist = Math.hypot(dx, dy);
    if (dist < 4) { wake(); return Promise.resolve(true); }

    face(dx);
    wake();
    setState('moving');
    curSpeed = speed;

    if (reduced) {
      px = tx; py = ty; place(); curSpeed = 0; setState('idle');
      return Promise.resolve(true);
    }

    const dur = clamp(dist / (.46 * speed), 320, 1750);
    const t0 = performance.now();

    return new Promise(res => {
      function step(now) {
        if (my !== moveId) { res(false); return; }
        const u = clamp((now - t0) / dur, 0, 1);
        const ease = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        px = sx + dx * ease;
        py = sy + dy * ease;
        setTilt(Math.sin(gallopPhase) * 6, facing * 10, -facing * Math.sin(gallopPhase) * 3);
        place();

        if (u < 1) {
          moveRaf = requestAnimationFrame(step);
        } else {
          moveRaf = 0;
          px = tx; py = ty; place();
          curSpeed = 0;
          idleSince = performance.now();
          setState('idle');
          res(true);
        }
      }
      moveRaf = requestAnimationFrame(step);
    });
  }

  /* ---------- CONTINUOUS REAL-TIME BALL PURSUIT (MULTI-BOUNCE RALLY!) ---------- */
  function chaseBall(getTarget, onBoop, onCatch) {
    if (!pet || isLocked()) return Promise.resolve(false);
    cancelCarry();
    stopMove();
    const my = moveId;
    busy = true;
    wake();
    setState('moving');

    let vx = 0, vy = 0;
    let boopsLeft = 2 + Math.floor(Math.random() * 2); // 2-3 playful bats before final catch!
    let lastBoopAt = 0;
    const startAt = performance.now();
    let prev = startAt;

    return new Promise(res => {
      chaseCancel = () => { holdingBall = false; curSpeed = 0; busy = false; setState('idle'); res(false); };
      function pursue(now) {
        if (my !== moveId || !pet || isLocked()) {
          chaseCancel = null; curSpeed = 0; busy = false; setState('idle'); res(false); return;
        }
        const dt = Math.min(.04, (now - prev) / 1000);
        prev = now;

        const target = getTarget();
        if (!target || !target.active || now - startAt > 16000) {
          chaseCancel = null; curSpeed = 0; busy = false; idleSince = performance.now(); setState('idle'); res(false); return;
        }

        const c = C();
        const tx = target.x, ty = target.y;
        const dx = tx - c.x, dy = (ty - SZ * .15) - c.y;
        const dist = Math.hypot(dx, dy);

        const maxSpd = 460 + (pet.id === 'bordercollie' || pet.id === 'dalmatian' || pet.id === 'corgi' ? 95 : 0);
        const desiredVx = (dx / (dist || 1)) * maxSpd;
        const desiredVy = (dy / (dist || 1)) * maxSpd;
        const steer = Math.min(1, dt * 6.5);
        vx += (desiredVx - vx) * steer;
        vy += (desiredVy - vy) * steer;

        px += vx * dt;
        py += vy * dt;
        [px, py] = bounds(px, py);
        place();

        const spd = Math.hypot(vx, vy);
        curSpeed = clamp(spd / 320, .45, 1.45);
        face(vx);
        setTilt(Math.sin(gallopPhase) * 7, facing * 13, clamp(vy / 500 * 14 * facing, -14, 14));

        const catchRadius = SZ * .46;
        if (dist < catchRadius && now - lastBoopAt > 520) {
          lastBoopAt = now;
          if (boopsLeft > 0) {
            boopsLeft--;
            playBark();
            onBoop && onBoop(facing);
            fxAt(boopsLeft === 1 ? 'WOOF!' : 'BOOP!', 0, -SZ * .44, { dy: -36, size: 12, dur: 850 });
            if (!reduced) {
              T.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14,.88) translateY(-10px)', offset: .4 }, { transform: 'none' }], { duration: 260 });
            }
          } else {
            // Final catch: clamp the tennis ball in the dog's mouth & proudly trot back!
            chaseCancel = null;
            const cid = ++carryToken;
            holdingBall = true;
            carryCancel = () => { holdingBall = false; busy = false; res(false); };
            onCatch && onCatch();
            playBark();
            fxAt('CAUGHT! +15 XP', 0, -SZ * .48, { dy: -42, size: 12, dur: 1200 });
            (async () => {
              const homeX = clamp(innerWidth * .5 - SZ / 2 + rand(-90, 90), 28, innerWidth - SZ - 28);
              const homeY = clamp(innerHeight * .62 - SZ / 2, 100, innerHeight - SZ - 96);
              // Trot proudly toward center holding the ball in its mouth!
              await travel(homeX, homeY, { speed: .95 });
              if (cid !== carryToken) return;
              await sleep(1100); // Proud pause with ball still visibly in mouth
              if (cid !== carryToken) return;
              const dropPos = getMouthScreenPos();
              carryCancel = null;
              holdingBall = false;
              busy = false;
              idleSince = performance.now();
              setState('idle');
              res(dropPos);
            })();
            return;
          }
        }

        moveRaf = requestAnimationFrame(pursue);
      }
      moveRaf = requestAnimationFrame(pursue);
    });
  }

  /* ---------- SCROLL & POINTER INTERACTION ---------- */
  addEventListener('pointermove', e => { pointerX = e.clientX; pointerY = e.clientY; }, { passive: true });

  let lastScrollMove = 0;
  addEventListener('scroll', () => {
    if (!pet || busy || reduced || isLocked()) return;
    const now = performance.now();
    if (now - lastScrollMove < 950) return;
    lastScrollMove = now;
    const x = clamp(px + rand(-280, 280), 24, innerWidth - SZ - 24);
    const y = clamp(rand(96, innerHeight - 170), 80, innerHeight - SZ - 96);
    travel(x, y, { speed: .95 });
  }, { passive: true });

  const UI = 'a,button,input,label,select,textarea,[data-lightbox],.pets,.topbar,.lightbox,#throwBall,.pz-tile,.pz-card';
  let lastMoveXp = 0;
  document.addEventListener('pointerdown', e => {
    if (!pet || busy || e.button > 0 || el.hidden || isLocked()) return;
    if (e.target.closest(UI)) return;
    if (e.target.closest('#roamPet')) { poke(); return; }
    ping(e.clientX, e.clientY);
    travel(e.clientX - SZ / 2, e.clientY - SZ / 2, { speed: 1.15 });
    if (performance.now() - lastMoveXp > 1800 && window.SZ_PETS) {
      lastMoveXp = performance.now();
      window.SZ_PETS.addXp(3, 'walk');
    }
  });

  function poke() {
    stopMove(); wake(); playBark();
    tAnim([{ transform: 'scale(1)' }, { transform: 'scale(1.16,.86)', offset: .3 }, { transform: 'translateY(-20px) scale(.95,1.1)', offset: .6 }, { transform: 'none' }], { duration: 420 });
    fxAt('♡', 0, -SZ * .42, { dy: -40, size: 16, dur: 850 });
    if (window.SZ_PETS) {
      window.SZ_PETS.addXp(5, 'pet');
      window.szSay && window.szSay(window.SZ_PETS.displayName(pet) + ': “' + window.SZ_PETS.displayQuote(pet) + '”');
    }
  }

  /* ---------- IDLE -> LAYING DOWN -> SLEEPING ---------- */
  let lastZ = 0;
  setInterval(() => {
    if (!pet || busy || el.hidden || state === 'moving' || isLocked()) return;
    const idleMs = performance.now() - idleSince;
    if (idleMs > 9500) {
      if (state !== 'sleep') setState('sleep');
      if (performance.now() - lastZ > 2400) {
        lastZ = performance.now();
        fxAt('z', 26, -24, { dx: 12, dy: -34, size: 14, dur: 2000 });
      }
    } else if (idleMs > 4000 && state === 'idle') {
      setState('rest');
    }
  }, 500);

  /* ---------- EVOLUTION SEQUENCE ---------- */
  async function playEvolution(p) {
    if (!pet || pet.id !== p.id) return;
    busy = true; stopMove(); wake(); setState('trick');
    const c = C();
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
        { transform: 'scale(.75) translateY(-18px)', filter: 'brightness(2)', offset: .45 },
        { transform: 'scale(1.28) translateY(-26px)', filter: 'brightness(2.2)', offset: .75 },
        { transform: 'scale(1)', filter: 'brightness(1)' }
      ], { duration: 950, easing: 'ease-in-out' });
    }
    const oldC = C();
    applyGrowth(false);
    [px, py] = bounds(oldC.x - SZ / 2, oldC.y - SZ / 2);
    place();
    fxAt('✦ CHAMPION ✦', 0, -SZ * .52, { dy: -46, size: 14, dur: 1700 });
    idleSince = performance.now(); setState('idle'); busy = false;
  }

  /* ---------- SPACE: 16 UNIQUE REAL-LIFE DOG TRICKS ---------- */
  const TRICKS = {
    async golden() {
      fxAt('🎾', 0, -48, { dy: -45, size: 20, dur: 950 });
      await tAnim([{ transform: 'scale(1)' }, { transform: 'translateY(-54px) rotate(-360deg) scale(1.1)', offset: .55 }, { transform: 'none' }], { duration: 760 });
    },
    async lab() {
      await tAnim([{ transform: 'scale(1)' }, { transform: 'translateY(-36px) rotate(12deg)', offset: .4 }, { transform: 'scale(1.25,.75) translateY(8px)', offset: .8 }, { transform: 'none' }], { duration: 680 });
      fxAt('WOOF!', 0, -44, { size: 14, dur: 900 });
    },
    async beagle() {
      const rc = activeRect(), hx = px, hy = py;
      fxAt('sniff…', 0, -34, { size: 13, dur: 700 });
      await travel(clamp(hx + (hx < (rc.l + rc.r) / 2 ? 170 : -170), rc.l, rc.r), hy, { speed: 1.55 });
      fxAt('🦴', 0, -42, { size: 20, dur: 900 });
    },
    async corgi() {
      const rc = activeRect(), hx = px, hy = py;
      await travel(clamp(hx + 160, rc.l, rc.r), clamp(hy - 30, rc.t, rc.b), { speed: 1.8 });
      await travel(clamp(hx - 160, rc.l, rc.r), clamp(hy + 25, rc.t, rc.b), { speed: 1.8 });
      await travel(hx, hy, { speed: 1.8 });
      await tAnim([{ transform: 'rotate(0)' }, { transform: 'rotate(720deg)' }], { duration: 520 });
    },
    async pug() {
      await tAnim([{ transform: 'scale(1.08,.92)' }, { transform: 'scale(1.14,.88)', offset: .4 }, { transform: 'translateY(-32px) rotate(-14deg) scale(.92,1.14)', offset: .7 }, { transform: 'none' }], { duration: 620 });
      fxAt('ACHOO!', -facing * 26, -34, { size: 13, dur: 900 });
    },
    async shiba() {
      await tAnim([{ transform: 'rotate(0)' }, { transform: 'translateY(-24px) rotate(360deg)', offset: .5 }, { transform: 'none' }], { duration: 680 });
      fxAt('much wow', 0, -44, { size: 13, dur: 1100 });
    },
    async husky() {
      await tAnim([{ transform: 'rotate(0)' }, { transform: `rotate(${-facing * 22}deg) translateY(-8px) scale(1.1)`, offset: .35 }, { transform: `rotate(${-facing * 22}deg) translateY(-8px) scale(1.1)`, offset: .75 }, { transform: 'none' }], { duration: 1100 });
      fxAt('AWOOOOO!', 0, -52, { dy: -40, size: 15, dur: 1300 });
    },
    async dachshund() {
      const rc = activeRect();
      await tAnim([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(28px) scale(.6)' }], { duration: 340, fill: 'forwards' });
      [px, py] = bounds(rand(rc.l, rc.r), rand(rc.t, rc.b)); place();
      await tAnim([{ opacity: 0, transform: 'translateY(28px) scale(.6)' }, { opacity: 1, transform: 'translateY(-22px) scale(1.15)', offset: .6 }, { opacity: 1, transform: 'none' }], { duration: 480 });
    },
    async poodle() {
      for (let i = 0; i < 3; i++) {
        await tAnim([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-26px) rotate(12deg)', offset: .5 }, { transform: 'none' }], { duration: 300 });
      }
      fxAt('✦', 0, -48, { size: 18, dur: 900 });
    },
    async samoyed() {
      await tAnim([{ transform: 'scale(1.25,.78)' }, { transform: 'translateY(-58px) scale(1.12)', offset: .5 }, { transform: 'scale(1.2,.82)', offset: .88 }, { transform: 'none' }], { duration: 760 });
      fxAt('☁', 0, -46, { size: 20, dur: 1000 });
    },
    async dalmatian() {
      const rc = activeRect(), tx = px < (rc.l + rc.r) / 2 ? rc.r - 12 : rc.l + 12;
      await travel(tx, py, { speed: 1.95 });
      fxAt('FAST!', 0, -42, { size: 13, dur: 900 });
    },
    async aussie() {
      const rc = activeRect(), hx = px, hy = py;
      await travel(clamp(hx + 110, rc.l, rc.r), clamp(hy - 45, rc.t, rc.b), { speed: 1.7 });
      await travel(clamp(hx - 110, rc.l, rc.r), clamp(hy - 45, rc.t, rc.b), { speed: 1.7 });
      await travel(hx, hy, { speed: 1.7 });
    },
    async frenchie() {
      await tAnim([{ transform: 'rotate(-14deg) scale(1.06)' }, { transform: 'rotate(14deg) scale(1.06)' }], { duration: 130, iterations: 6, direction: 'alternate' });
      fxAt('♡', 0, -44, { size: 18, dur: 900 });
    },
    async bernese() {
      await tAnim([{ transform: 'translateY(0)' }, { transform: 'translateY(-28px) scale(1.1)', offset: .45 }, { transform: 'scale(1.2,.82) translateY(8px)', offset: .8 }, { transform: 'none' }], { duration: 680 });
      const c = C(); spawnDust(c.x - 16, c.y + 26, -1); spawnDust(c.x + 16, c.y + 26, 1);
    },
    async bordercollie() {
      const rc = activeRect(), hx = px, hy = py;
      await travel(clamp(hx + 130, rc.l, rc.r), clamp(hy - 50, rc.t, rc.b), { speed: 1.85 });
      await travel(clamp(hx + 130, rc.l, rc.r), clamp(hy + 50, rc.t, rc.b), { speed: 1.85 });
      await travel(hx, hy, { speed: 1.85 });
      fxAt('10/10', 0, -46, { size: 13, dur: 1000 });
    },
    async chow() {
      await tAnim([{ transform: 'rotate(-18deg) scale(1.14)' }, { transform: 'rotate(18deg) scale(1.14)' }], { duration: 110, iterations: 7, direction: 'alternate' });
      fxAt('ROAR (softly)', 0, -46, { size: 13, dur: 1100 });
    },
  };

  async function runTrick() {
    if (!pet || busy || el.hidden || isLocked()) return;
    busy = true; stopMove(); wake(); setState('trick'); playBark();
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

  /* ---------- EQUIP HOOK ---------- */
  async function setPet(p) {
    cancelCarry();
    stopMove();
    busy = false;
    if (!p) { pet = null; activeImg = null; el.hidden = true; return; }
    const first = !pet;
    pet = p;
    el.dataset.habitat = p.h;
    el.dataset.id = p.id;
    applyGrowth(false);
    el.hidden = false;
    if (first) { px = innerWidth - SZ - 44; py = innerHeight - SZ - 96; [px, py] = bounds(px, py); place(); }
    else { [px, py] = bounds(px, py); place(); }
    activeImg = await loadDogImage(p.img);
    wake(); setState('idle');
    T.animate([{ transform: 'scale(.35) translateY(16px)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
  }

  addEventListener('szpet', e => setPet(e.detail));
  addEventListener('szrename', () => syncNameTag());
  addEventListener('szgrowth', e => { if (!e.detail.justEvolved) applyGrowth(true); });
  addEventListener('szevolve', e => playEvolution(e.detail.pet));
  addEventListener('sztab', () => {
    if (!pet || busy || reduced || isLocked()) return;
    const x = clamp(px + rand(-180, 180), 28, innerWidth - SZ - 28);
    const y = clamp(rand(110, innerHeight - 190), 84, innerHeight - SZ - 96);
    travel(x, y, { speed: .95 });
  });

  window.SZ_ROAM = {
    travel,
    chaseBall,
    stopChase: () => { cancelCarry(); stopMove(); busy = false; setState('idle'); },
    dropBall: () => { cancelCarry(); },
    isHoldingBall: () => holdingBall,
    getMouthScreenPos,
    doTrick: runTrick,
    isBusy: () => busy,
    fxAt,
  };

  if (window.szActivePet) setPet(window.szActivePet);
})();
