/* =========================================================
   Sean Zhang — Minimalist interactions, Light/Dark & Scroll Audio
   (Web Audio API synthesis — no external audio files needed)
   ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
$('#yr').textContent = new Date().getFullYear();

/* ---------- TOAST ---------- */
const toast = $('#toast');
let toastT;
function say(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => toast.classList.remove('show'), 2500);
}
window.szSay = say;

/* ---------- THEME: LIGHT / DARK ---------- */
const root = document.documentElement;
const themeToggle = $('#themeToggle');
const isDark = () => root.dataset.theme === 'dark';

function syncTheme() {
  const dark = isDark();
  themeToggle.setAttribute('aria-checked', dark);
  try { localStorage.setItem('sz-theme', dark ? 'dark' : 'light'); } catch (e) {}
  if (lastSec) {
    updateSoundLabel(lastSec);
    if (ctx && soundOn) { current = null; play(soundFor(lastSec)); }
  }
}

function setTheme(next, x, y) {
  const apply = () => {
    if (next === 'dark') root.dataset.theme = 'dark';
    else root.removeAttribute('data-theme');
    syncTheme();
  };
  if (document.startViewTransition && !reduced) {
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() =>
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 600, easing: 'cubic-bezier(.5,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
      )
    );
  } else apply();
}

function flipTheme(e) {
  const b = themeToggle.getBoundingClientRect();
  setTheme(isDark() ? 'light' : 'dark', e?.clientX || b.left + b.width / 2, e?.clientY || b.top + b.height / 2);
}
themeToggle.addEventListener('click', flipTheme);

/* ---------- SCROLL AUDIO ENGINE ---------- */
let ctx, master, soundOn = false;
const stations = {};
let current = null;
const USER_VOL = .65;

function noiseBuffer(sec = 2) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function loopNoise(dest) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer(); s.loop = true; s.connect(dest); s.start();
  return s;
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function tone(dest, freq, t, dur, { type = 'sine', vol = .2, attack = .01 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05);
}

function makeStation(build) {
  const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
  const st = { gain: g };
  build(st, g);
  return st;
}

function scheduler(st, interval, fn) {
  let next = ctx.currentTime + .1, step = 0;
  setInterval(() => {
    if (st.gain.gain.value < .01 && current !== st) { next = ctx.currentTime + .1; return; }
    while (next < ctx.currentTime + .3) { fn(next, step++); next += interval; }
  }, 60);
}

function initAudio() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = USER_VOL; master.connect(ctx.destination);
  const verb = ctx.createConvolver();
  {
    const len = ctx.sampleRate * 2.4, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    verb.buffer = b; verb.connect(master);
  }

  // Light: gentle warm ambient pad
  stations.ambient = makeStation((st, out) => {
    const wet = ctx.createGain(); wet.gain.value = .65; out.connect(wet).connect(verb);
    const chords = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]];
    scheduler(st, 3.2, (t, i) => {
      chords[i % chords.length].forEach(n => tone(out, mtof(n), t, 4.2, { type: 'sine', vol: .045, attack: .8 }));
    });
  });

  // Light: soft classical arpeggios
  stations.classical = makeStation((st, out) => {
    const wet = ctx.createGain(); wet.gain.value = .6; out.connect(wet).connect(verb);
    const chords = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64]];
    scheduler(st, .46, (t, i) => {
      const ch = chords[Math.floor(i / 8) % chords.length];
      const pat = [0, 2, 3, 4, 3, 2, 1, 2];
      const n = ch[pat[i % 8]];
      tone(out, mtof(n + 12), t, 2.4, { type: 'triangle', vol: .1 });
      tone(out, mtof(n + 24), t, 1.2, { type: 'sine', vol: .025 });
      if (i % 8 === 0) tone(out, mtof(ch[0] - 12), t, 3.5, { type: 'sine', vol: .12 });
    });
  });

  // Light: brushed jazz
  stations.jazz = makeStation((st, out) => {
    const wet = ctx.createGain(); wet.gain.value = .3; out.connect(wet).connect(verb);
    const brush = ctx.createBiquadFilter(); brush.type = 'bandpass'; brush.frequency.value = 6000;
    const bg = ctx.createGain(); bg.gain.value = 0; brush.connect(bg).connect(out); loopNoise(brush);
    const prog = [[38, [53, 57, 60, 64]], [43, [53, 57, 59, 64]], [36, [52, 55, 59, 62]], [45, [55, 57, 61, 64]]];
    const walk = [0, 4, 7, 9], beat = .38;
    scheduler(st, beat / 2, (t, i) => {
      const tt = t + (i % 2 ? beat * .17 : 0);
      bg.gain.setValueAtTime(i % 2 ? .04 : .08, tt); bg.gain.exponentialRampToValueAtTime(.001, tt + .12);
      if (i % 2) return;
      const b = i / 2, [root, ch] = prog[Math.floor(b / 4) % 4];
      tone(out, mtof(root + walk[b % 4]), tt, beat * .95, { type: 'triangle', vol: .25 });
      if (b % 4 === 0 || (b % 4 === 2 && Math.random() < .5))
        ch.forEach(n => tone(out, mtof(n), tt, 1.2, { type: 'sine', vol: .045, attack: .02 }));
    });
  });

  // Light: soft rain
  stations.rain = makeStation((st, out) => {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const g1 = ctx.createGain(); g1.gain.value = .4; lp.connect(g1).connect(out); loopNoise(lp);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000;
    const g2 = ctx.createGain(); g2.gain.value = .06; hp.connect(g2).connect(out); loopNoise(hp);
    scheduler(st, .035, t => { if (Math.random() < .25) tone(out, 1500 + Math.random() * 2800, t, .03, { vol: .025 }); });
  });

  // Dark: deep minimal ambient pads
  const makeDarkPad = (chords, cutoff, vol, every) => makeStation((st, out) => {
    const dly = ctx.createDelay(2); dly.delayTime.value = .65;
    const fb = ctx.createGain(); fb.gain.value = .45; dly.connect(fb).connect(dly);
    const dg = ctx.createGain(); dg.gain.value = .4; out.connect(dly); dly.connect(dg).connect(out);
    const wet = ctx.createGain(); wet.gain.value = .85; out.connect(wet).connect(verb);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .05;
    const lg = ctx.createGain(); lg.gain.value = cutoff * .4; lfo.connect(lg).connect(lp.frequency); lfo.start();
    const g = ctx.createGain(); g.gain.value = vol;
    const voices = chords[0].map((m, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine';
      o.frequency.value = mtof(m); o.detune.value = (i - 2) * 5; o.connect(lp); o.start(); return o;
    });
    lp.connect(g).connect(out);
    scheduler(st, every, (t, i) => {
      const ch = chords[i % chords.length];
      voices.forEach((o, k) => o.frequency.setTargetAtTime(mtof(ch[k]), t, 2.5));
    });
  });

  stations.darkLow = makeDarkPad([[38, 45, 50, 53], [34, 41, 46, 50], [36, 43, 48, 52], [31, 38, 43, 46]], 420, .08, 11);
  stations.darkHigh = makeDarkPad([[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [43, 50, 55, 58]], 900, .05, 9);
}

function play(name) {
  const st = stations[name];
  if (!st || st === current) return;
  const now = ctx.currentTime;
  Object.values(stations).forEach(s => {
    s.gain.gain.cancelScheduledValues(now);
    s.gain.gain.setValueAtTime(s.gain.gain.value, now);
    s.gain.gain.linearRampToValueAtTime(s === st && soundOn ? 1 : 0, now + 1.4);
  });
  current = st;
}

const DARK_MAP = { intro: 'darkLow', about: 'darkLow', honors: 'darkHigh', paragonx: 'darkHigh', research: 'darkHigh', basketball: 'darkLow', moments: 'darkLow', contact: 'darkLow' };
const soundFor = sec => isDark() ? (DARK_MAP[sec.id] || 'darkLow') : sec.dataset.sound;

const soundBtn = $('#soundBtn');
function updateSoundLabel(sec) {
  soundBtn.setAttribute('aria-pressed', soundOn);
  if (!soundOn) { soundBtn.textContent = '♪ Sound'; return; }
  soundBtn.textContent = isDark() ? '♪ Deep Ambient' : '♪ ' + (sec?.dataset.soundLabel || 'On');
}

soundBtn.addEventListener('click', () => {
  if (!ctx) initAudio();
  soundOn = !soundOn;
  ctx.resume();
  master.gain.linearRampToValueAtTime(soundOn ? USER_VOL : 0, ctx.currentTime + .4);
  if (soundOn && lastSec) { current = null; play(soundFor(lastSec)); }
  updateSoundLabel(lastSec);
});

/* ---------- SCROLL PROGRESS, NAV HIGHLIGHT & SOUND SWITCH ---------- */
const secs = $$('.sec');
const navLinks = $$('.nav a');
const fill = $('#progressFill');
let lastSec = secs[0], ticking = false;

function onScroll() {
  const y = scrollY, max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  fill.style.width = (Math.min(1, y / max) * 100) + '%';
  const mid = innerHeight * .45;
  const sec = secs.find(s => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }) || lastSec;
  if (sec && sec !== lastSec) {
    lastSec = sec;
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + sec.id));
    updateSoundLabel(sec);
    if (ctx && soundOn) play(soundFor(sec));
  }
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
onScroll();

/* ---------- REVEAL & COUNT-UP ---------- */
if (!reduced) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .02 });
  $$('.sec:not(.hero)').forEach(el => { el.classList.add('reveal'); io.observe(el); });

  const counter = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, to = +el.dataset.to, dec = +(el.dataset.dec || 0), t0 = performance.now();
    counter.unobserve(el);
    (function step(t) {
      const p = Math.min(1, (t - t0) / 1100), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }), { threshold: .6 });
  $$('.count').forEach(el => counter.observe(el));
}

/* ---------- LIGHTBOX FOR PHOTOS / CERTIFICATE / POSTER ---------- */
$$('[data-lightbox]').forEach(fig => fig.addEventListener('click', () => {
  const img = $('img', fig);
  if (!img) return;
  const lb = document.createElement('div'); lb.className = 'lightbox';
  const full = document.createElement('img'); full.src = img.src; full.alt = img.alt;
  lb.appendChild(full);
  lb.addEventListener('click', () => lb.remove());
  document.body.appendChild(lb);
}));

/* ---------- COPY EMAIL ---------- */
$('#copyEmail').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText('seanzhangharker@gmail.com'); say('Email copied'); }
  catch { say('seanzhangharker@gmail.com'); }
});

/* ---------- FREE THROW ---------- */
let made = 0, tries = 0;
$('#shoot').addEventListener('click', e => {
  const ball = $('#ball'), r = e.target.getBoundingClientRect();
  const make = Math.random() < .72;
  tries++; if (make) made++;
  if (!reduced) {
    ball.animate([
      { left: r.left + 'px', top: r.top + 'px', opacity: 1, transform: 'rotate(0)' },
      { left: r.left + 120 + 'px', top: r.top - 220 + 'px', opacity: 1, transform: 'rotate(360deg)', offset: .5 },
      { left: r.left + (make ? 240 : 280) + 'px', top: r.top - (make ? 50 : 140) + 'px', opacity: 0, transform: 'rotate(720deg)' }
    ], { duration: 950, easing: 'ease-in-out' });
  }
  setTimeout(() => {
    $('#made').textContent = made; $('#tries').textContent = tries;
    e.target.textContent = make ? 'Swish! Again? 🏀' : 'Clank. Again? 🏀';
    if (ctx && soundOn) {
      const t = ctx.currentTime;
      if (make) { tone(master, 1200, t, .25, { vol: .04 }); tone(master, 1600, t + .08, .3, { vol: .035 }); }
      else tone(master, 180, t, .35, { type: 'square', vol: .05 });
    }
  }, reduced ? 0 : 750);
});

/* ---------- KEYBOARD SHORTCUTS ---------- */
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (e.key === 'Escape') $('.lightbox')?.remove();
  else if (k === 't') flipTheme();
  else if (k === 'm') soundBtn.click();
});

syncTheme();
