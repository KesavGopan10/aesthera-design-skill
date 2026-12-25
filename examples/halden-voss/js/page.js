/* Page behaviour. The words, links and pictures work without this file. */
(() => {
  const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  if (!root.classList.contains('can-3d')) return;

  const stage = $('[data-stage]'), stops = $$('[data-stop]'), links = $$('[data-go]'), you = $('[data-you]');
  const snow = $('[data-snow]'), pole = $('[data-pole]'), reading = $('[data-reading] b'), word = $('[data-word]'), say = $('[data-say]');
  const turn = $('[data-turn]'), frees = $$('[data-free]'), phone = matchMedia('(max-width: 47.99em)');
  let scene = null, free = false, cameFrom = null, at = -1;

  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });

  /* ---------- snow ---------- */
  const words = [[10, 'July. Twelve steps up'], [60, 'The feet are going under'], [150, 'Half the steps are gone'], [230, 'A few steps left'], [285, 'Level with the door'], [999, 'Over the doorstep']];
  function setSnow(cm) {
    const text = words.find(([top]) => cm <= top)[1];
    snow.value = cm; reading.textContent = cm; word.textContent = text;
    pole.style.setProperty('--t', cm / 320);
    snow.setAttribute('aria-valuetext', `${cm} centimetres. ${text}.`);
    scene?.snow(cm / 100);
  }
  snow.addEventListener('input', () => setSnow(Number(snow.value)));
  const reach = (e) => {
    const r = pole.getBoundingClientRect(), k = 1 - (e.clientY - r.top - 22) / (r.height - 44);
    setSnow(Math.round(Math.min(1, Math.max(0, k)) * 32) * 10);
  };
  pole.addEventListener('pointerdown', (e) => {
    if (snow.disabled || e.button) return;
    e.preventDefault(); pole.setPointerCapture(e.pointerId); snow.focus({ preventScroll: true }); reach(e);
  });
  pole.addEventListener('pointermove', (e) => { if (pole.hasPointerCapture(e.pointerId)) reach(e); });
  $$('[data-set]').forEach((b) => b.addEventListener('click', () => { setSnow(Number(b.dataset.set)); say.textContent = `Snow at ${snow.value} centimetres. ${word.textContent}.`; }));

  /* ---------- the walk follows the page, never the other way round ---------- */
  const ease = (k) => k * k * (3 - 2 * k);
  function where() {
    const y = scrollY, view = innerHeight, top = stage.parentElement.offsetTop;
    const spans = stops.map((s, i) => { const r = i ? s.getBoundingClientRect().top + y - top : 0; return [r, r + s.offsetHeight - view]; });
    let t = 0;
    for (let i = 1; i < spans.length; i++) {
      const from = Math.max(0, spans[i - 1][1]), to = spans[i][0];
      t += ease(Math.min(1, Math.max(0, (y - top - from) / Math.max(1, to - from))));
    }
    return t;
  }
  function mark(t) {
    const i = Math.round(t); if (i === at) return; at = i;
    links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    compose();
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function follow() { if (free) return; let t = where(); mark(t); if (calm.matches) t = Math.round(t); scene?.walk(t); }
  addEventListener('scroll', follow, { passive: true });

  // Keep the building clear of the words: to the right on wide screens, higher up on phones
  function compose() {
    if (!scene) return;
    const small = phone.matches;
    const wide = innerWidth / innerHeight;
    if (free) return scene.compose(0, small ? -0.1 : 0);
    if (small) return scene.compose([-0.06, -0.04, -0.02, 0][at] ?? 0, [innerHeight < 720 ? 0.05 : 0, -0.13, -0.14, -0.12][at] ?? 0);
    if (wide < 1) return scene.compose([0.03, 0.04, 0, 0][at] ?? 0, [0.06, -0.08, -0.08, -0.08][at] ?? 0);
    if (wide < 1.5) return scene.compose([0.17, 0.14, 0.1, 0.1][at] ?? 0, [0.08, -0.04, -0.08, -0.06][at] ?? 0);
    scene.compose([0.16, 0.1, 0.03, 0.08][at] ?? 0, [0.02, 0, -0.04, 0][at] ?? 0);
  }
  addEventListener('resize', () => { compose(); follow(); });

  /* ---------- moving freely ---------- */
  function setFree(on, button) {
    if (!scene || on === free) return;
    free = on; root.classList.toggle('is-free', on); turn.hidden = !on;
    $$('[data-page], .opening, .stops').forEach((e) => { e.inert = on; });
    scene.free(on);
    if (on) { cameFrom = button; $('[data-move]', turn).focus({ preventScroll: true }); say.textContent = 'Drag to move round the hut, or use the buttons. Escape goes back.'; }
    else { cameFrom?.focus({ preventScroll: true }); say.textContent = ''; follow(); }
    compose();
  }
  frees.forEach((b) => b.addEventListener('click', () => setFree(true, b)));
  $('[data-done]').addEventListener('click', () => setFree(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && free) setFree(false); });
  const moves = { left: [-0.45, 0], right: [0.45, 0], up: [0, 0.18], down: [0, -0.18] };
  $$('[data-move]').forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.move;
    if (m === 'in' || m === 'out') scene.closer(m === 'in' ? 0.82 : 1.22); else scene.turn(...moves[m]);
  }));
  links.forEach((a, i) => a.addEventListener('click', (e) => {
    if (!free) return;                                  // on the page these are ordinary links
    e.preventDefault(); scene.walk(i); mark(i);
  }));

  /* ---------- start, after the page itself is ready ---------- */
  function giveUp() {
    if (free) setFree(false);
    scene = null; root.classList.remove('can-3d', 'is-live');
    say.textContent = 'The 3D view could not start, so the walk is shown as still pictures.';
  }
  stage.addEventListener('scene-lost', giveUp);
  async function start() {
    try {
      await Promise.all(['js/kit.js', 'js/hut.js', 'js/stage.js'].map(load));
      scene = await HV.mount(stage, {
        depth: 2.6,
        onView: ({ x, z, heading }) => {
          // Plan: 1 m = 6.2 units near the hut; far positions are pulled in so the marker stays on the drawing
          const r = Math.hypot(x, z), k = r > 6 ? (6 + (r - 6) * 0.32) / r : 1;
          you.setAttribute('transform', `translate(${(80 + x * k * 7.6).toFixed(1)} ${(85 + z * k * 7.6).toFixed(1)}) rotate(${(180 - heading * 57.2958).toFixed(1)})`);
        },
      });
      root.classList.add('is-live');
      frees.forEach((b) => { b.disabled = false; }); snow.disabled = false;
      at = -1; follow(); setSnow(Number(snow.value));
      window.hut = scene; window.hutReady = true;           // handy in the console, and for tests
    } catch (error) { console.warn('3D did not start:', error); giveUp(); }
  }
  const soon = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 200));
  if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
})();
