/* =========================================================
   features.js — theme switch, starfield, and little user features
   (relies on globals from script.js: $, $$, ctx, soundOn, current,
    lastSec, secs, play, stationFor, labelFor)
   ========================================================= */
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toast = $('#toast');
  let toastT;
  const say = msg => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('show'), 2600); };

  /* ---------- THEME: retro <-> space ---------- */
  const toggle = $('#themeToggle');
  const isSpaceNow = () => root.dataset.theme === 'space';

  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  function swapWording(space) {
    $$('[data-sp]').forEach(el => {
      if (el.dataset.rt === undefined) el.dataset.rt = el.innerHTML;
      el.innerHTML = space ? el.dataset.sp : el.dataset.rt;
    });
    $$('.kicker').forEach(el => {
      if (el.dataset.rt === undefined) el.dataset.rt = el.textContent;
      el.textContent = space ? el.dataset.rt.replace(/Side A · Track (\d+)/, 'Mission log $1').replace(/Track (\d+)/, 'Mission log $1') : el.dataset.rt;
    });
    $$('.dial-track span[data-go]').forEach((el, i) => {
      if (el.dataset.rt === undefined) el.dataset.rt = el.textContent;
      el.textContent = space ? ROMAN[i] : el.dataset.rt;
    });
  }

  function afterThemeChange() {
    const space = isSpaceNow();
    toggle.setAttribute('aria-checked', space);
    try { localStorage.setItem('sz-theme', space ? 'space' : 'retro'); } catch (e) {}
    $('#ball').textContent = space ? '☄️' : '🏀';
    document.title = space ? 'Sean Zhang — Starship · Departing San Jose' : 'Sean Zhang — Now Broadcasting from San Jose';
    swapWording(space);
    space ? startStars() : stopStars();
    if (lastSec) $('#nowPlaying').textContent = labelFor(lastSec);
    if (typeof ctx !== 'undefined' && ctx && soundOn && lastSec) { current = null; play(stationFor(lastSec)); }
  }


  function setTheme(t, x, y) {
    const apply = () => {
      if (t === 'space') root.dataset.theme = 'space'; else root.removeAttribute('data-theme');
      afterThemeChange();
    };
    if (document.startViewTransition && !reduced) {
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.startViewTransition(apply).ready.then(() =>
        root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 750, easing: 'cubic-bezier(.5,0,.2,1)', pseudoElement: '::view-transition-new(root)' }));
    } else apply();
  }
  function flip(e) {
    const b = toggle.getBoundingClientRect();
    setTheme(isSpaceNow() ? 'retro' : 'space', e?.clientX || b.left + b.width / 2, e?.clientY || b.top + b.height / 2);
  }
  toggle.addEventListener('click', flip);

  /* ---------- STARFIELD ---------- */
  const cv = $('#stars'), c = cv.getContext('2d');
  let stars = [], shooters = [], raf = 0, mx = 0, my = 0, W = 0, H = 0, nextShot = 0;
  function sizeStars() {
    const d = devicePixelRatio || 1; W = innerWidth; H = innerHeight;
    cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.min(380, Math.round(W * H / 5500));
    stars = Array.from({ length: n }, () => {
      const r = Math.random();
      return { x: Math.random() * W, y: Math.random() * H, z: Math.random() * .9 + .1, p: Math.random() * 6.28, col: r < .12 ? '#aab8ff' : r < .3 ? '#6f8cff' : r < .38 ? '#7a5cff' : '#ffffff' };
    });
  }
  let lastY = 0, vel = 0, drift = 0;
  const hudVel = $('#hudVel'), hudDist = $('#hudDist'), hudBar = $('#hudBar');
  function drawStars(t) {
    c.clearRect(0, 0, W, H);
    const sy = scrollY, dy = sy - lastY; lastY = sy;
    vel += (dy - vel) * .12;           // smoothed scroll velocity
    drift += .25;                      // constant cruise speed
    const streak = Math.min(90, Math.abs(vel) * 2.2), dir = vel >= 0 ? 1 : -1;
    for (const s of stars) {
      const x = ((s.x + mx * s.z * 18) % W + W) % W, y = ((s.y - sy * s.z * .3 + drift * s.z + my * s.z * 10) % H + H) % H;
      c.globalAlpha = .35 + .65 * (.5 + .5 * Math.sin(t / 650 + s.p));
      c.fillStyle = c.strokeStyle = s.col;
      if (streak > 3) { c.lineWidth = s.z * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + dir * streak * s.z); c.stroke(); }
      else { const r = s.z * 2.2; c.fillRect(x, y, r, r); }
    }
    c.globalAlpha = 1;
    if (!reduced && t > nextShot) {
      nextShot = t + 4000 + Math.random() * 6000;
      shooters.push({ x: Math.random() * W * .8 + W * .2, y: Math.random() * H * .4, vx: -9 - Math.random() * 5, vy: 4 + Math.random() * 3, life: 1 });
    }
    shooters = shooters.filter(s => s.life > 0);
    for (const s of shooters) {
      const g = c.createLinearGradient(s.x, s.y, s.x - s.vx * 9, s.y - s.vy * 9);
      g.addColorStop(0, `rgba(201,211,245,${s.life * .8})`); g.addColorStop(1, 'rgba(111,140,255,0)');
      c.strokeStyle = g; c.lineWidth = 1.6; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 9, s.y - s.vy * 9); c.stroke();
      s.x += s.vx; s.y += s.vy; s.life -= .018;
    }
    // HUD
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = Math.min(1, sy / max);
    hudVel.textContent = Math.round(7 + Math.abs(vel) * 180).toLocaleString();
    hudDist.textContent = (p * 42.7).toFixed(2);
    hudBar.style.width = (p * 100) + '%';
  }
  function loop(t) { drawStars(t); raf = requestAnimationFrame(loop); }
  function startStars() { lastY = scrollY; vel = 0; sizeStars(); cancelAnimationFrame(raf); reduced ? drawStars(0) : (raf = requestAnimationFrame(loop)); }
  function stopStars() { cancelAnimationFrame(raf); }
  addEventListener('resize', () => isSpaceNow() && startStars());
  addEventListener('pointermove', e => { mx = (e.clientX / innerWidth - .5); my = (e.clientY / innerHeight - .5); }, { passive: true });

  /* ---------- SAN JOSE CLOCK ---------- */
  const clock = $('#sjclock');
  const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' });
  const tick = () => { clock.textContent = 'SJ ' + fmt.format(new Date()); };
  tick(); setInterval(tick, 15000);

  /* ---------- VOLUME ---------- */
  $('#vol').addEventListener('input', e => {
    userVol = +e.target.value;
    if (typeof ctx !== 'undefined' && ctx && soundOn) master.gain.setTargetAtTime(userVol, ctx.currentTime, .05);
  });

  /* ---------- KEYBOARD SHORTCUTS ---------- */
  const help = $('#help');
  const showHelp = on => { help.hidden = !on; };
  $('#helpBtn').onclick = () => showHelp(true);
  $('#helpClose').onclick = () => showHelp(false);
  help.addEventListener('click', e => e.target === help && showHelp(false));
  function step(dir) {
    const i = Math.max(0, secs.indexOf(lastSec)), n = secs[Math.min(secs.length - 1, Math.max(0, i + dir))];
    n.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }
  const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kpos = 0;
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = k === konami[kpos] ? kpos + 1 : (k === konami[0] ? 1 : 0);
    if (kpos === konami.length) { kpos = 0; burst(innerWidth / 2, innerHeight / 2, 90); say('★ KONAMI! +30 lives'); }
    if (k === 'Escape') { showHelp(false); $('.lightbox')?.click(); }
    else if (k === 'j') step(1);
    else if (k === 'k') step(-1);
    else if (k === 't') flip();
    else if (k === 'm') $('#mute').click();
    else if (k === 'h') scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    else if (k === '?') showHelp(help.hidden);
  });

  /* ---------- SPARKLE CURSOR TRAIL ---------- */
  const glyphs = () => isSpaceNow() ? ['✦', '✧', '★', '·'] : ['♪', '♫', '✦', '·'];
  function spark(x, y, spread = 40) {
    const s = document.createElement('span'), g = glyphs();
    s.className = 'spark'; s.textContent = g[Math.floor(Math.random() * g.length)];
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', (Math.random() - .5) * spread + 'px');
    s.style.setProperty('--dy', Math.random() * spread + 10 + 'px');
    s.style.setProperty('--rot', (Math.random() - .5) * 240 + 'deg');
    s.style.color = ['var(--orange)', 'var(--mustard)', 'var(--teal)'][Math.floor(Math.random() * 3)];
    document.body.appendChild(s); setTimeout(() => s.remove(), 950);
  }
  function burst(x, y, n = 24) { for (let i = 0; i < n; i++) spark(x, y, 260); }
  window.szBurst = burst; window.szSay = say;
  let lastSpark = 0;
  if (!reduced) addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.timeStamp - lastSpark < 55) return;
    lastSpark = e.timeStamp; spark(e.clientX, e.clientY);
  }, { passive: true });
  document.addEventListener('pointerdown', e => { if (!reduced && e.pointerType === 'mouse') burst(e.clientX, e.clientY, 6); });

  /* ---------- CLICKABLE SUN / PLANET FUN FACTS ---------- */
  const sunFacts = ['☀ San Jose gets roughly 300 sunny days a year.', '☀ Silicon Valley\'s capital: more sunshine than your average hoop gym.', '☀ Golden hour at Almaden Lake is undefeated.'];
  const planetFacts = ['🪐 A day on Jupiter lasts under 10 hours.', '🪐 Saturn is light enough to float in water (if you had a big enough tub).', '🪐 Venus spins backwards — the sun rises in the west.'];
  let fi = 0;
  $('#sun').addEventListener('click', e => { burst(e.clientX, e.clientY, 30); say(sunFacts[fi++ % 3]); });
  $('#planet').addEventListener('click', e => { burst(e.clientX, e.clientY, 30); say(planetFacts[fi++ % 3]); });

  /* ---------- COPY EMAIL ---------- */
  $('#copyEmail').onclick = async e => {
    try { await navigator.clipboard.writeText('seanzhangharker@gmail.com'); say('✉ Email copied — talk soon!'); burst(e.clientX, e.clientY, 20); }
    catch { say('Email: seanzhangharker@gmail.com'); }
  };

  /* ---------- BACK TO TOP ---------- */
  const top = $('#toTop');
  addEventListener('scroll', () => { top.hidden = scrollY < 700; }, { passive: true });
  top.onclick = () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });

  /* ---------- LIGHTBOX (certificate) ---------- */
  $$('[data-lightbox]').forEach(f => f.addEventListener('click', () => {
    const lb = document.createElement('div'); lb.className = 'lightbox';
    const im = document.createElement('img'); im.src = $('img', f).src; im.alt = $('img', f).alt;
    lb.appendChild(im); lb.onclick = () => lb.remove(); document.body.appendChild(lb);
  }));

  /* ---------- DRAG THE DIAL TO SCRUB THE PAGE ---------- */
  const track = $('.dial-track');
  let dragging = false, dragged = false, sx = 0;
  track.addEventListener('pointerdown', e => { dragging = true; dragged = false; sx = e.clientX; });
  addEventListener('pointermove', e => {
    if (!dragging) return;
    if (Math.abs(e.clientX - sx) > 5) dragged = true;
    if (!dragged) return;
    const r = track.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    scrollTo({ top: f * (document.documentElement.scrollHeight - innerHeight), behavior: 'auto' });
  });
  addEventListener('pointerup', () => { dragging = false; });
  track.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);

  /* ---------- INIT ---------- */
  afterThemeChange();
  setTimeout(() => { if (!isSpaceNow() && !sessionStorage.getItem('sz-hint')) { say('👆 Psst — flip the switch up top for SPACE mode'); try { sessionStorage.setItem('sz-hint', 1); } catch (e) {} } }, 9000);
})();
