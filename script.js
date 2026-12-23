/* =========================================================
   Sean Zhang — Multi-Tab Navigation, Light/Dark & Ambient Audio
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
  if (activeSec) {
    updateSoundLabel(activeSec);
    if (ctx && soundOn) { current = null; play(soundFor(activeSec)); }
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

/* ---------- AMBIENT & SFX AUDIO ENGINE ---------- */
let ctx, master, sfxMaster, soundOn = false, sfxMuted = false;
const stations = {};
let current = null;
const USER_VOL = .65;

function ensureSfx() {
  if (sfxMuted) return null;
  if (!ctx) initAudio();
  if (ctx.state === 'suspended') ctx.resume();
  return sfxMaster;
}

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
  master = ctx.createGain(); master.gain.value = soundOn ? USER_VOL : 0; master.connect(ctx.destination);
  sfxMaster = ctx.createGain(); sfxMaster.gain.value = sfxMuted ? 0 : .85; sfxMaster.connect(ctx.destination);
  const verb = ctx.createConvolver();
  {
    const len = ctx.sampleRate * 2.6, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    verb.buffer = b; verb.connect(master);
  }

  // Light: silky warm ambient pad
  stations.ambient = makeStation((st, out) => {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    lp.connect(out);
    const wet = ctx.createGain(); wet.gain.value = .75; out.connect(wet).connect(verb);
    const chords = [[48, 55, 59, 64], [45, 52, 57, 60], [41, 48, 52, 57], [43, 50, 55, 59]];
    scheduler(st, 4.2, (t, i) => {
      chords[i % chords.length].forEach(n => tone(lp, mtof(n), t, 5.4, { type: 'sine', vol: .042, attack: 1.2 }));
    });
  });

  // Light: warm felt piano arpeggios
  stations.classical = makeStation((st, out) => {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1350;
    lp.connect(out);
    const wet = ctx.createGain(); wet.gain.value = .7; out.connect(wet).connect(verb);
    const chords = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64]];
    scheduler(st, .62, (t, i) => {
      const ch = chords[Math.floor(i / 8) % chords.length];
      const pat = [0, 2, 3, 4, 3, 2, 1, 2];
      const n = ch[pat[i % 8]];
      tone(lp, mtof(n + 12), t, 2.8, { type: 'triangle', vol: .085, attack: .04 });
      tone(lp, mtof(n + 24), t, 1.6, { type: 'sine', vol: .02, attack: .06 });
      if (i % 8 === 0) tone(lp, mtof(ch[0] - 12), t, 4.2, { type: 'sine', vol: .1, attack: .12 });
    });
  });

  // Light: smooth calm Rhodes / lullaby chords (replaces jazz)
  stations.calm = makeStation((st, out) => {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
    lp.connect(out);
    const wet = ctx.createGain(); wet.gain.value = .8; out.connect(wet).connect(verb);
    const chords = [
      [53, 57, 60, 64, 67], // Fmaj9
      [52, 55, 59, 62, 67], // Em9
      [50, 53, 57, 60, 64], // Dm9
      [48, 52, 55, 59, 62], // Cmaj9
    ];
    scheduler(st, 3.6, (t, i) => {
      const ch = chords[i % chords.length];
      ch.forEach((n, idx) => {
        tone(lp, mtof(n), t + idx * .18, 4.6, { type: 'sine', vol: .038, attack: .45 });
        if (idx === 0) tone(lp, mtof(n - 12), t, 4.8, { type: 'sine', vol: .05, attack: .6 });
      });
    });
  });

  // Light: soft gentle rain
  stations.rain = makeStation((st, out) => {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200;
    const g1 = ctx.createGain(); g1.gain.value = .36; lp.connect(g1).connect(out); loopNoise(lp);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5200;
    const g2 = ctx.createGain(); g2.gain.value = .045; hp.connect(g2).connect(out); loopNoise(hp);
    scheduler(st, .045, t => { if (Math.random() < .2) tone(out, 1400 + Math.random() * 2400, t, .035, { vol: .02 }); });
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

const DARK_MAP = { home: 'darkLow', about: 'darkLow', honors: 'darkHigh', paragonx: 'darkHigh', research: 'darkHigh', potw: 'darkHigh', puzzles: 'darkHigh', gallery: 'darkLow', contact: 'darkLow' };
const soundFor = sec => isDark() ? (DARK_MAP[sec.id] || 'darkLow') : (sec.dataset.sound || 'ambient');

const soundBtn = $('#soundBtn');
function updateSoundLabel(sec) {
  soundBtn.setAttribute('aria-pressed', soundOn);
  if (!soundOn) { soundBtn.textContent = '♪ Sound'; return; }
  soundBtn.textContent = isDark() ? '♪ Deep Ambient' : '♪ ' + (sec?.dataset.soundLabel || 'On');
}

soundBtn.addEventListener('click', () => {
  if (!ctx) initAudio();
  soundOn = !soundOn;
  sfxMuted = !soundOn;
  ctx.resume();
  master.gain.linearRampToValueAtTime(soundOn ? USER_VOL : 0, ctx.currentTime + .4);
  sfxMaster.gain.linearRampToValueAtTime(sfxMuted ? 0 : .85, ctx.currentTime + .2);
  if (soundOn && activeSec) { current = null; play(soundFor(activeSec)); }
  updateSoundLabel(activeSec);
});

/* ---------- MULTI-TAB ROUTING ---------- */
const secs = $$('.sec');
const tabIds = secs.map(s => s.id);
const navTabs = $$('.nav [data-tab]');
let activeSec = secs[0];

function showTab(id, pushHash = true) {
  const target = tabIds.includes(id) ? id : 'home';
  const sec = $('#' + target);
  if (!sec) return;
  activeSec = sec;
  secs.forEach(s => s.classList.toggle('active', s === sec));
  navTabs.forEach(a => {
    const on = a.dataset.tab === target;
    a.classList.toggle('active', on);
    a.setAttribute('aria-selected', on);
  });
  if (pushHash && location.hash !== '#' + target) {
    history.pushState(null, '', '#' + target);
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
  updateSoundLabel(sec);
  if (ctx && soundOn) play(soundFor(sec));
  dispatchEvent(new CustomEvent('sztab', { detail: target }));
}

document.addEventListener('click', e => {
  const link = e.target.closest('[data-tab]');
  if (!link) return;
  e.preventDefault();
  showTab(link.dataset.tab, true);
});
addEventListener('hashchange', () => showTab(location.hash.slice(1) || 'home', false));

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

/* ---------- 10-DIGIT PI ENTRY GATE (with 1-minute lockout on wrong input) ---------- */
(() => {
  const gate = $('#piGate'), input = $('#piInput'), slots = $$('#piSlots i'), msg = $('#piMsg'), wrap = $('#piSlots');
  if (!gate || !input) return;
  const PI10 = '3141592653';
  const LOCK_KEY = 'sz-pi-lock';
  let unlocked = false, lockTimer = 0;

  function renderSlots(digits, state = '') {
    slots.forEach((el, i) => {
      el.textContent = digits[i] || '';
      el.className = '';
      if (state === 'ok') el.classList.add('ok');
      else if (state === 'bad') el.classList.add(digits[i] === PI10[i] ? 'filled' : 'bad');
      else if (digits[i]) el.classList.add('filled');
      else if (i === digits.length && !input.disabled) el.classList.add('cur');
    });
  }

  function startLockout(untilMs, badDigits = '') {
    clearInterval(lockTimer);
    input.disabled = true;
    msg.classList.add('err');
    if (badDigits) renderSlots(badDigits, 'bad');
    else renderSlots('');

    const tick = () => {
      const rem = Math.ceil((untilMs - Date.now()) / 1000);
      if (rem <= 0) {
        clearInterval(lockTimer);
        try { localStorage.removeItem(LOCK_KEY); } catch (e) {}
        input.disabled = false;
        input.value = '';
        msg.classList.remove('err');
        msg.textContent = '0 / 10 digits';
        renderSlots('');
        input.focus();
        return;
      }
      const m = Math.floor(rem / 60), s = String(rem % 60).padStart(2, '0');
      msg.textContent = `Wrong digits — locked out for ${m}:${s}`;
    };
    tick();
    lockTimer = setInterval(tick, 250);
  }

  wrap.addEventListener('click', () => !input.disabled && input.focus());

  // Resume existing 1-minute lockout if user refreshes during lockout
  let savedLock = 0;
  try { savedLock = +(localStorage.getItem(LOCK_KEY) || 0); } catch (e) {}
  if (savedLock > Date.now()) {
    startLockout(savedLock);
  } else {
    renderSlots('');
    setTimeout(() => input.focus(), 60);
  }

  input.addEventListener('input', () => {
    if (unlocked || input.disabled) return;
    const digits = input.value.replace(/[^0-9]/g, '').slice(0, 10);
    const formatted = digits.length > 1 ? digits[0] + '.' + digits.slice(1) : digits;
    if (input.value !== formatted) input.value = formatted;

    msg.classList.remove('err');
    if (digits.length < 10) {
      renderSlots(digits);
      msg.textContent = `${digits.length} / 10 digits`;
      return;
    }

    if (digits === PI10) {
      unlocked = true;
      try { localStorage.removeItem(LOCK_KEY); } catch (e) {}
      renderSlots(digits, 'ok');
      msg.textContent = 'Correct — welcome.';
      const b = ensureSfx();
      if (b) {
        const t = ctx.currentTime;
        [64, 69, 76].forEach((n, i) => tone(b, mtof(n), t + i * .075, .45, { type: 'triangle', vol: .06 }));
      }
      setTimeout(() => {
        gate.classList.add('open');
        document.body.classList.remove('locked');
        input.blur();
        setTimeout(() => gate.remove(), 500);
      }, 360);
    } else {
      const until = Date.now() + 60_000;
      try { localStorage.setItem(LOCK_KEY, String(until)); } catch (e) {}
      wrap.classList.remove('shake');
      void wrap.offsetWidth;
      wrap.classList.add('shake');
      const b = ensureSfx();
      if (b) tone(b, 190, ctx.currentTime, .22, { type: 'triangle', vol: .06 });
      startLockout(until, digits);
    }
  });
})();

/* ---------- KEYBOARD SHORTCUTS ---------- */
addEventListener('keydown', e => {
  if (document.body.classList.contains('locked')) return;
  if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (e.key === 'Escape') $('.lightbox')?.remove();
  else if (k === 't') flipTheme();
  else if (k === 'm') soundBtn.click();
});

showTab(location.hash.slice(1) || 'home', false);
syncTheme();
