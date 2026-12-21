/* ---------- SCROLL GRAPHICS: parallax, marquee, tape progress, counters ---------- */
(() => {
  const q = s => [...document.querySelectorAll(s)];
  const layers = q('[data-speed]'), marquees = q('.marquee-inner'), fill = document.getElementById('tapeFill');
  let ticking = false;
  function render() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    fill.style.width = (y / max * 100) + '%';
    if (y < innerHeight * 1.3) layers.forEach(l => l.style.transform = `translate3d(0,${y * l.dataset.speed}px,0)`);
    marquees.forEach(m => {
      const r = m.parentElement.getBoundingClientRect();
      m.style.transform = `translate3d(${(innerHeight - r.top) * 0.6 * m.dataset.dir - 400}px,0,0)`;
    });
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(render); ticking = true; } }, { passive: true });
  addEventListener('resize', render);
  render();

  const slide = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .3 });
  q('.slide-in').forEach(el => slide.observe(el));

  const counter = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, to = +el.dataset.to, dec = +(el.dataset.dec || 0), t0 = performance.now();
    counter.unobserve(el);
    (function step(t) {
      const p = Math.min(1, (t - t0) / 1400), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }), { threshold: .6 });
  q('.count').forEach(el => counter.observe(el));
})();
