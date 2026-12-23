/* =========================================================
   puzzles.js — 3 Minimalist Memory Puzzles
   1. Sequence Memory (Simon 3x3 with musical tones)
   2. Pattern Grid (Spatial matrix recall, 3x3 -> 5x5)
   3. Card Match (4x4 math symbol pairs)
   ========================================================= */
(() => {
  const sec = $('#puzzles');
  if (!sec) return;

  const sfx = () => typeof ensureSfx === 'function' ? ensureSfx() : null;
  const beep = (midi, dur = .24) => {
    const b = sfx();
    if (b) tone(b, mtof(midi), ctx.currentTime, dur, { type: 'triangle', vol: .065 });
  };
  const errBeep = () => {
    const b = sfx();
    if (b) tone(b, 175, ctx.currentTime, .22, { type: 'sawtooth', vol: .045 });
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- sub-tab switcher ---------- */
  const tabs = $$('.pz-tab', sec), panels = $$('.pz-panel', sec);
  tabs.forEach(t => t.addEventListener('click', () => {
    const id = t.dataset.pz;
    tabs.forEach(x => x.classList.toggle('active', x === t));
    panels.forEach(p => p.classList.toggle('active', p.dataset.pzPanel === id));
  }));

  /* =========================================================
     1. SEQUENCE MEMORY
     ========================================================= */
  (() => {
    const grid = $('#seqGrid'), lvlEl = $('#seqLvl'), bestEl = $('#seqBest'), msg = $('#seqMsg'), startBtn = $('#seqStart');
    const NOTES = [60, 62, 64, 67, 69, 72, 74, 76, 79];
    let best = +(localStorage.getItem('sz-seq-best') || 0);
    bestEl.textContent = best;

    let seq = [], pos = 0, locked = true, runId = 0;
    const tiles = [];
    for (let i = 0; i < 9; i++) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pz-tile'; b.setAttribute('aria-label', `Tile ${i + 1}`);
      b.addEventListener('click', () => handlePick(i));
      grid.appendChild(b); tiles.push(b);
    }

    async function flash(i, ms = 360) {
      tiles[i].classList.add('lit');
      beep(NOTES[i], ms / 1000);
      await sleep(ms);
      tiles[i].classList.remove('lit');
    }

    async function playRound() {
      const my = runId;
      locked = true; pos = 0;
      seq.push(Math.floor(Math.random() * 9));
      lvlEl.textContent = seq.length;
      msg.textContent = 'Watch the sequence…';
      await sleep(420);
      for (const idx of seq) {
        if (my !== runId) return;
        await flash(idx, Math.max(220, 400 - seq.length * 14));
        await sleep(160);
      }
      if (my !== runId) return;
      locked = false;
      msg.textContent = 'Your turn — repeat the pattern.';
    }

    async function handlePick(i) {
      if (locked) return;
      if (i === seq[pos]) {
        flash(i, 200);
        pos++;
        if (pos === seq.length) {
          locked = true;
          if (seq.length > best) {
            best = seq.length; bestEl.textContent = best;
            try { localStorage.setItem('sz-seq-best', String(best)); } catch (e) {}
          }
          msg.textContent = 'Nice! Next level…';
          await sleep(650);
          playRound();
        }
      } else {
        locked = true;
        errBeep();
        tiles[i].classList.add('miss');
        setTimeout(() => tiles[i].classList.remove('miss'), 450);
        msg.textContent = `Missed at level ${seq.length}. Press Start to try again.`;
      }
    }

    startBtn.addEventListener('click', () => {
      runId++; seq = [];
      playRound();
    });
  })();

  /* =========================================================
     2. PATTERN GRID (Visual Spatial Recall)
     ========================================================= */
  (() => {
    const grid = $('#patGrid'), lvlEl = $('#patLvl'), bestEl = $('#patBest'), livesEl = $('#patLives'), msg = $('#patMsg'), startBtn = $('#patStart');
    let best = +(localStorage.getItem('sz-pat-best') || 0);
    bestEl.textContent = best;

    let level = 1, lives = 3, targets = new Set(), found = new Set(), locked = true, runId = 0;

    function build(dim) {
      grid.className = `pz-grid g${dim}`;
      grid.innerHTML = '';
      const total = dim * dim;
      for (let i = 0; i < total; i++) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pz-tile'; b.dataset.i = i;
        b.addEventListener('click', () => pick(i, b));
        grid.appendChild(b);
      }
    }

    async function startRound() {
      const my = runId;
      locked = true;
      const dim = level <= 2 ? 3 : level <= 6 ? 4 : 5;
      const count = Math.min(dim * dim - 2, 2 + level);
      build(dim);
      lvlEl.textContent = level;
      livesEl.textContent = lives;

      targets = new Set(); found = new Set();
      while (targets.size < count) targets.add(Math.floor(Math.random() * dim * dim));

      msg.textContent = `Memorize ${count} squares…`;
      await sleep(320);
      if (my !== runId) return;
      const tiles = $$('.pz-tile', grid);
      targets.forEach(idx => tiles[idx].classList.add('lit'));
      beep(67, .3);
      await sleep(1100 + count * 120);
      if (my !== runId) return;
      tiles.forEach(t => t.classList.remove('lit'));
      locked = false;
      msg.textContent = `Select all ${count} squares.`;
    }

    async function pick(i, btn) {
      if (locked || found.has(i)) return;
      if (targets.has(i)) {
        found.add(i);
        btn.classList.add('hit');
        beep(64 + found.size * 2, .16);
        if (found.size === targets.size) {
          locked = true;
          if (level > best) {
            best = level; bestEl.textContent = best;
            try { localStorage.setItem('sz-pat-best', String(best)); } catch (e) {}
          }
          msg.textContent = 'Clear! Advancing…';
          level++;
          await sleep(700);
          startRound();
        }
      } else {
        errBeep();
        btn.classList.add('miss');
        setTimeout(() => btn.classList.remove('miss'), 380);
        lives--; livesEl.textContent = lives;
        if (lives <= 0) {
          locked = true;
          const tiles = $$('.pz-tile', grid);
          targets.forEach(idx => tiles[idx].classList.add('lit'));
          msg.textContent = `Game over at level ${level}. Press Start to retry.`;
        } else {
          msg.textContent = `Wrong square — ${lives} ${lives === 1 ? 'try' : 'tries'} left.`;
        }
      }
    }

    build(3);
    startBtn.addEventListener('click', () => {
      runId++; level = 1; lives = 3;
      startRound();
    });
  })();

  /* =========================================================
     3. CARD PAIR MATCH (4x4 Math Symbols)
     ========================================================= */
  (() => {
    const board = $('#matchGrid'), movesEl = $('#matchMoves'), timeEl = $('#matchTime'), bestEl = $('#matchBest'), msg = $('#matchMsg'), startBtn = $('#matchStart');
    const SYMS = ['π', '∑', '∞', '√', 'Δ', 'Φ', '∫', 'Ω'];
    let best = +(localStorage.getItem('sz-match-best') || 0);
    bestEl.textContent = best ? `${best} moves` : '—';

    let open = [], matched = 0, moves = 0, locked = false, timer = 0, t0 = 0;

    function stopTimer() { if (timer) { clearInterval(timer); timer = 0; } }
    function reset() {
      stopTimer();
      open = []; matched = 0; moves = 0; locked = false; t0 = 0;
      movesEl.textContent = '0'; timeEl.textContent = '0s';
      msg.textContent = 'Flip two tiles to find all 8 matching pairs.';
      const deck = [...SYMS, ...SYMS].sort(() => Math.random() - .5);
      board.innerHTML = '';
      deck.forEach(sym => {
        const c = document.createElement('button');
        c.type = 'button'; c.className = 'pz-card'; c.dataset.sym = sym;
        c.innerHTML = `<span class="dot"></span><span class="sym">${sym}</span>`;
        c.addEventListener('click', () => flip(c));
        board.appendChild(c);
      });
    }

    async function flip(card) {
      if (locked || card.classList.contains('flipped') || card.classList.contains('matched')) return;
      if (!t0) {
        t0 = Date.now();
        timer = setInterval(() => { timeEl.textContent = Math.floor((Date.now() - t0) / 1000) + 's'; }, 500);
      }
      card.classList.add('flipped');
      beep(66, .12);
      open.push(card);
      if (open.length < 2) return;

      moves++; movesEl.textContent = moves;
      const [a, b] = open; open = [];
      if (a.dataset.sym === b.dataset.sym) {
        a.classList.add('matched'); b.classList.add('matched');
        matched++;
        beep(72 + matched, .22);
        if (matched === SYMS.length) {
          stopTimer();
          const sec = Math.max(1, Math.floor((Date.now() - t0) / 1000));
          msg.textContent = `Solved in ${moves} moves (${sec}s)!`;
          if (!best || moves < best) {
            best = moves; bestEl.textContent = `${best} moves`;
            try { localStorage.setItem('sz-match-best', String(best)); } catch (e) {}
          }
        }
      } else {
        locked = true;
        await sleep(620);
        a.classList.remove('flipped'); b.classList.remove('flipped');
        locked = false;
      }
    }

    startBtn.addEventListener('click', reset);
    reset();
  })();
})();
