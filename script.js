/* ===== Sean Zhang — radio site =====
 * All sound is synthesized live with the Web Audio API,
 * so there are no audio files to host or license. */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
let userVol = .8; // set by the volume slider
$('#yr').textContent = new Date().getFullYear();

/* ---------- AUDIO ENGINE ---------- */
let ctx, master, soundOn = false;
const stations = {};
let current = null;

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
  const st = { gain: g, tick: null };
  build(st, g);
  return st;
}

/* simple scheduler: calls fn(time) on a beat grid while station audible */
function scheduler(st, interval, fn) {
  let next = ctx.currentTime + .1, step = 0;
  setInterval(() => {
    if (st.gain.gain.value < .01 && current !== st) { next = ctx.currentTime + .1; return; }
    while (next < ctx.currentTime + .3) { fn(next, step++); next += interval; }
  }, 60);
}

function initAudio() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = userVol; master.connect(ctx.destination);
  const verb = ctx.createConvolver();
  { // cheap reverb impulse
    const len = ctx.sampleRate * 2.5, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = b; verb.connect(master);
  }

  // Vinyl crackle + warm hum
  stations.vinyl = makeStation((st, out) => {
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2000;
    const hg = ctx.createGain(); hg.gain.value = .015; hp.connect(hg).connect(out);
    loopNoise(hp);
    scheduler(st, .05, t => { if (Math.random() < .25) tone(out, 3000 + Math.random() * 4000, t, .015, { type: 'square', vol: .05 * Math.random() }); });
  });

  // Classical: slow piano-ish arpeggios (Satie/Debussy-ish chords)
  stations.classical = makeStation((st, out) => {
    const wet = ctx.createGain(); wet.gain.value = .6; out.connect(wet).connect(verb);
    const chords = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64]];
    scheduler(st, .42, (t, i) => {
      const ch = chords[Math.floor(i / 8) % chords.length];
      const pat = [0, 2, 3, 4, 3, 2, 1, 2];
      const n = ch[pat[i % 8]];
      tone(out, mtof(n + 12), t, 2.4, { type: 'triangle', vol: .12 });
      tone(out, mtof(n + 24), t, 1.2, { type: 'sine', vol: .03 });
      if (i % 8 === 0) tone(out, mtof(ch[0] - 12), t, 3.5, { type: 'sine', vol: .14 });
    });
  });

  // Jazz: walking bass, brushed swing, rhodes ii-V-I
  stations.jazz = makeStation((st, out) => {
    const wet = ctx.createGain(); wet.gain.value = .3; out.connect(wet).connect(verb);
    const brush = ctx.createBiquadFilter(); brush.type = 'bandpass'; brush.frequency.value = 6000;
    const bg = ctx.createGain(); bg.gain.value = 0; brush.connect(bg).connect(out); loopNoise(brush);
    const prog = [ // root, chord tones (Dm7 G7 Cmaj7 A7)
      [38, [53, 57, 60, 64]], [43, [53, 57, 59, 64]], [36, [52, 55, 59, 62]], [45, [55, 57, 61, 64]]];
    const walk = [0, 4, 7, 9];
    const beat = .36;
    scheduler(st, beat / 2, (t, i) => {
      const swing = i % 2 ? beat * .17 : 0; const tt = t + swing;
      // brush swish
      bg.gain.setValueAtTime(i % 2 ? .05 : .1, tt); bg.gain.exponentialRampToValueAtTime(.001, tt + .12);
      if (i % 2) return;
      const b = i / 2, [root, ch] = prog[Math.floor(b / 4) % 4];
      tone(out, mtof(root + walk[b % 4]), tt, beat * .95, { type: 'triangle', vol: .3 });
      if (b % 4 === 0 || (b % 4 === 2 && Math.random() < .5))
        ch.forEach(n => tone(out, mtof(n), tt, 1.2, { type: 'sine', vol: .05, attack: .02 }));
    });
  });

  // Rain: filtered noise + random droplets + distant thunder
  stations.rain = makeStation((st, out) => {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const g1 = ctx.createGain(); g1.gain.value = .5; lp.connect(g1).connect(out); loopNoise(lp);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000;
    const g2 = ctx.createGain(); g2.gain.value = .08; hp.connect(g2).connect(out); loopNoise(hp);
    scheduler(st, .03, t => { if (Math.random() < .3) tone(out, 1500 + Math.random() * 3000, t, .03, { vol: .03 }); });
  });

  // Summer: crowd murmur + carnival organ waltz
  stations.summer = makeStation((st, out) => {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .7;
    const g = ctx.createGain(); g.gain.value = .25; bp.connect(g).connect(out); loopNoise(bp);
    const mel = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 74, 71];
    const bass = [48, 43, 48, 43];
    scheduler(st, .26, (t, i) => {
      tone(out, mtof(mel[i % 16]), t, .25, { type: 'square', vol: .025 });
      if (i % 3 === 0) tone(out, mtof(bass[Math.floor(i / 12) % 4]), t, .3, { type: 'triangle', vol: .12 });
      else tone(out, mtof(bass[Math.floor(i / 12) % 4] + 16), t, .15, { type: 'triangle', vol: .04 });
    });
  });

  // ===== DEEP SPACE (starship) — three ambient "sectors" =====
  const spaceFx = out => { // long echo + big reverb
    const dly = ctx.createDelay(2); dly.delayTime.value = .7;
    const fb = ctx.createGain(); fb.gain.value = .5; dly.connect(fb).connect(dly);
    const dg = ctx.createGain(); dg.gain.value = .45; out.connect(dly); dly.connect(dg).connect(out);
    const wet = ctx.createGain(); wet.gain.value = .9; out.connect(wet).connect(verb);
  };
  const engineHum = (out, vol, cutoff) => { // low engine rumble with slow throb
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff;
    const g = ctx.createGain(); g.gain.value = vol;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .11;
    const lg = ctx.createGain(); lg.gain.value = vol * .35; lfo.connect(lg).connect(g.gain); lfo.start();
    loopNoise(lp); lp.connect(g).connect(out);
    const sub = ctx.createOscillator(); sub.frequency.value = 41;
    const sg = ctx.createGain(); sg.gain.value = .1; sub.connect(sg).connect(out); sub.start();
  };
  const makePad = (out, { type, cutoff, vol, chords, every, oct = 0 }) => { // slowly gliding chord pad
    const n = chords[0].length;
    const voices = chords[0].map((m, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? type : 'sine';
      o.frequency.value = mtof(m + oct); o.detune.value = (i - n / 2) * 5; o.start(); return o;
    });
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; lp.Q.value = .6;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .05;
    const lg = ctx.createGain(); lg.gain.value = cutoff * .5; lfo.connect(lg).connect(lp.frequency); lfo.start();
    const g = ctx.createGain(); g.gain.value = vol;
    voices.forEach(o => o.connect(lp)); lp.connect(g).connect(out);
    return st => scheduler(st, every, (t, i) => {
      const ch = chords[i % chords.length];
      voices.forEach((o, k) => o.frequency.setTargetAtTime(mtof(ch[k] + oct), t, 2.5));
    });
  };
  const breath = (out, freq, vol) => { // slow "solar wind"
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = .5;
    const g = ctx.createGain(); g.gain.value = vol;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .07;
    const lg = ctx.createGain(); lg.gain.value = vol * .8; lfo.connect(lg).connect(g.gain); lfo.start();
    loopNoise(bp); bp.connect(g).connect(out);
  };

  // deep: launch bay / crew quarters / docking — warm rumble + dark pad
  stations.deep = makeStation((st, out) => {
    spaceFx(out); engineHum(out, 1.2, 120); breath(out, 700, .01);
    makePad(out, { type: 'sawtooth', cutoff: 520, vol: .04, every: 12,
      chords: [[38, 45, 50, 53, 57], [34, 41, 46, 50, 53], [36, 43, 48, 52, 55], [31, 38, 43, 46, 50]] })(st);
  });
  // nebula: honors / ParagonX / research — airy shimmering pad + distant bell tones
  stations.nebula = makeStation((st, out) => {
    spaceFx(out); engineHum(out, .7, 90); breath(out, 2500, .012);
    makePad(out, { type: 'triangle', cutoff: 1400, vol: .03, every: 9, oct: 12,
      chords: [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [48, 55, 60, 64, 67], [43, 50, 55, 58, 62]] })(st);
    const pent = [74, 77, 79, 81, 84, 86, 89];
    scheduler(st, .9, t => { if (Math.random() < .5) tone(out, mtof(pent[Math.floor(Math.random() * pent.length)]), t, 5, { vol: .05, attack: .3 }); });
  });
  // void: gravity court / home planet — sub drone, slow sonar pings, cold wind
  stations.void = makeStation((st, out) => {
    spaceFx(out); engineHum(out, 1.6, 70); breath(out, 400, .02);
    makePad(out, { type: 'sine', cutoff: 300, vol: .09, every: 14,
      chords: [[26, 33, 38], [24, 31, 36], [22, 29, 34], [21, 28, 33]] })(st);
    scheduler(st, 6.5, t => tone(out, 1250, t, 2.5, { vol: .045, attack: .005 }));
  });
}


function tuneStatic() { // radio static between stations (retro) / slow engine whoosh between sectors (space)
  if (!soundOn) return;
  const t = ctx.currentTime, space = isSpace();
  const s = ctx.createBufferSource(); s.buffer = noiseBuffer(space ? 2.2 : .4);
  const f = ctx.createBiquadFilter(), g = ctx.createGain();
  if (space) {
    f.type = 'lowpass';
    f.frequency.setValueAtTime(120, t); f.frequency.exponentialRampToValueAtTime(1400, t + 1); f.frequency.exponentialRampToValueAtTime(100, t + 2.1);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.28, t + 1); g.gain.linearRampToValueAtTime(0, t + 2.1);
  } else {
    f.type = 'bandpass'; f.frequency.setValueAtTime(800, t); f.frequency.exponentialRampToValueAtTime(4000, t + .35);
    g.gain.setValueAtTime(.12, t); g.gain.linearRampToValueAtTime(0, t + .4);
  }
  s.connect(f).connect(g).connect(master); s.start();
}

function play(name) {
  const st = stations[name]; if (!st || st === current) return;
  const now = ctx.currentTime;
  Object.values(stations).forEach(s => {
    s.gain.gain.cancelScheduledValues(now);
    s.gain.gain.setValueAtTime(s.gain.gain.value, now);
    s.gain.gain.linearRampToValueAtTime(s === st && soundOn ? 1 : 0, now + 1.5);
  });
  current = st; tuneStatic();
}

/* ---------- POWER ON ---------- */
function powerOn(withSound) {
  $('#knob').classList.add('on');
  if (withSound) { initAudio(); soundOn = true; }
  setTimeout(() => $('#power').classList.add('off'), 500);
  $('#led').classList.add('live');
  document.documentElement.style.setProperty('--play', 'running');
  updateMute(); onScroll(true);
}
$('#knob').onclick = () => powerOn(true);
$('#silent').onclick = () => powerOn(false);

function updateMute() { $('#mute').textContent = soundOn ? '♪ ON' : '♪ OFF'; }
$('#mute').onclick = () => {
  if (!ctx) initAudio();
  soundOn = !soundOn; ctx.resume();
  master.gain.linearRampToValueAtTime(soundOn ? userVol : 0, ctx.currentTime + .4);
  if (soundOn && current) { const c = current; current = null; play(sectionStation()); }
  updateMute();
};

/* ---------- SCROLL / DIAL ---------- */
const secs = $$('.sec');
let lastSec = null;
const isSpace = () => document.documentElement.dataset.theme === "space";
const SPACE_BAND = { intro: "deep", about: "deep", honors: "nebula", paragonx: "nebula", research: "nebula", court: "void", sanjose: "void", signoff: "deep" };
const SECTOR_NAME = { intro: "LAUNCH BAY", about: "CREW QUARTERS", honors: "TROPHY VAULT", paragonx: "PARAGONX STATION", research: "RESEARCH LAB", court: "GRAVITY COURT", sanjose: "HOME PLANET · SAN JOSE", signoff: "DOCKING BAY" };
function stationFor(sec) { return isSpace() ? (SPACE_BAND[sec.id] || "deep") : sec.dataset.station; }
function labelFor(sec) { return isSpace() ? "🛰 SECTOR " + (secs.indexOf(sec) + 1) + " · " + SECTOR_NAME[sec.id] : sec.dataset.label; }
function sectionStation() { return lastSec ? stationFor(lastSec) : undefined; }
function onScroll(force) {
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = Math.min(1, scrollY / max);
  $('#needle').style.left = `calc(${p * 100}% - ${p * 3}px)`;
  const mid = innerHeight / 2;
  const sec = secs.find(s => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  if (sec && (sec !== lastSec || force === true)) {
    lastSec = sec;
    $("#nowPlaying").textContent = labelFor(sec);
    if (ctx && soundOn) play(stationFor(sec));
  }
}
addEventListener('scroll', () => onScroll(), { passive: true });
$$('.dial-track span').forEach(s => s.onclick = () => $('#' + s.dataset.go).scrollIntoView());

/* ---------- REVEAL ---------- */
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .15 });
$$('.text, .polaroid:not(.drag)').forEach(el => { el.classList.add('reveal'); io.observe(el); });

/* ---------- POLAROIDS: flip + drag ---------- */
$$('.polaroid').forEach(p => {
  let sx, sy, ox, oy, moved = false, dragging = false;
  p.addEventListener('pointerdown', e => {
    moved = false;
    if (!p.classList.contains('drag') || innerWidth < 700) return;
    dragging = true; p.setPointerCapture(e.pointerId); p.classList.add('grabbing');
    sx = e.clientX; sy = e.clientY; ox = p.offsetLeft; oy = p.offsetTop;
  });
  p.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    p.style.left = ox + dx + 'px'; p.style.top = oy + dy + 'px';
  });
  p.addEventListener('pointerup', () => {
    dragging = false; p.classList.remove('grabbing');
    if (!moved) {
      p.classList.toggle('flipped');
      if (ctx && soundOn) tone(master, 900, ctx.currentTime, .08, { type: 'triangle', vol: .08 }); // paper flick
    }
  });
});

/* ---------- TYPEWRITER ---------- */
(() => {
  const el = $('#typer'), words = el.dataset.words.split('|');
  let w = 0, c = 0, del = false;
  (function tick() {
    const word = words[w];
    el.textContent = word.slice(0, c);
    if (!del && c === word.length) { del = true; return setTimeout(tick, 1600); }
    if (del && c === 0) { del = false; w = (w + 1) % words.length; }
    c += del ? -1 : 1;
    if (ctx && soundOn && !del && lastSec?.id === 'about') tone(master, 2200, ctx.currentTime, .02, { type: 'square', vol: .015 });
    setTimeout(tick, del ? 50 : 110);
  })();
})();

/* ---------- FREE THROW GAME ---------- */
let made = 0, tries = 0;
$('#shoot').onclick = e => {
  const ball = $('#ball'), r = e.target.getBoundingClientRect();
  const make = Math.random() < .72;
  tries++; if (make) made++;
  ball.animate([
    { left: r.left + 'px', top: r.top + 'px', opacity: 1, transform: 'rotate(0)' },
    { left: r.left + 140 + 'px', top: r.top - 260 + 'px', opacity: 1, transform: 'rotate(360deg)', offset: .5 },
    { left: r.left + (make ? 280 : 320) + 'px', top: r.top - (make ? 60 : 160) + 'px', opacity: 0, transform: 'rotate(720deg)' }
  ], { duration: 1100, easing: 'ease-in-out' });
  setTimeout(() => {
    $('#made').textContent = made; $('#tries').textContent = tries;
    e.target.textContent = make ? 'Swish! Again? 🏀' : 'Clank. Again? 🏀';
    if (ctx && soundOn) {
      const t = ctx.currentTime;
      if (make) { tone(master, 1200, t, .3, { vol: .05 }); tone(master, 1600, t + .08, .4, { vol: .04 }); }
      else tone(master, 180, t, .5, { type: 'square', vol: .06 });
    }
  }, 900);
};

/* ---------- EASTER EGG: type "sean" ---------- */
let buf = '';
addEventListener('keydown', e => {
  buf = (buf + e.key.toLowerCase()).slice(-4);
  if (buf === 'sean') {
    document.body.animate([{ filter: 'hue-rotate(0)' }, { filter: 'hue-rotate(360deg)' }], { duration: 2000 });
    $('#nowPlaying').textContent = '★ YOU FOUND THE SECRET STATION';
  }
});
