// Records a page while it moves, and lays the moments side by side, because movement cannot be judged from one picture.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { launch } from './browser.mjs';
import { open } from './render.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Moving these makes the browser lay out the page again for every frame. */
const HEAVY = /^(width|height|top|left|right|bottom|margin.*|padding.*|inset.*|font-size|line-height|gap|row-gap|column-gap|grid-template.*|flex-basis|min-.*|max-.*)$/;

/** Runs in the page while its movement is held. Holding also stops the clock that animation frames get, but not performance.now(), and scripts compare the two. This keeps them together. */
function oneClock() {
  const real = performance.now.bind(performance); const frame = () => document.timeline.currentTime ?? 0; let lag = null;
  performance.now = () => (lag === null ? frame() : real() - lag);
  window.__release = () => requestAnimationFrame(() => { lag = real() - frame(); });
}

/** Runs in the page, before its own scripts. Notes every animation that starts, and every style or text that a script keeps changing. */
export function watch() {
  const w = window.__film = { from: null, seen: new Map(), styled: new Map(), longest: 0, late: 0, frames: 0, shift: 0, canvas: 0 };
  const name = (el) => { if (!el?.tagName) return '?'; const c = [...(el.classList ?? [])].filter((x) => !/[:[\]/]/.test(x)).slice(0, 2).join('.'); return el.tagName.toLowerCase() + (el.id ? `#${el.id}` : c ? `.${c}` : ''); };
  const note = () => {
    for (const a of document.getAnimations?.() ?? []) {
      if (w.seen.has(a) || !a.effect?.target || /view-transition-(group|image-pair)\(root\)/.test(a.effect.pseudoElement ?? '')) continue;
      const t = a.effect.getComputedTiming(); const props = [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)).filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)))].map((k) => k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`));
      const css = getComputedStyle(a.effect.target); const inner = a.effect.getKeyframes()[0]?.easing;
      w.seen.set(a, { at: name(a.effect.target) + (a.effect.pseudoElement ?? ''), kind: a.transitionProperty ? 'transition' : a.animationName ? 'animation' : 'script', name: a.animationName, props, ms: typeof t.duration === 'number' ? Math.round(t.duration) : null, delay: Math.round(t.delay ?? 0), curve: t.easing !== 'linear' ? t.easing : inner ?? css.animationTimingFunction, loops: t.iterations === Infinity, scroll: Boolean(a.timeline && a.timeline !== document.timeline), start: Math.round(performance.now()) });
    }
  };
  let last = null;
  const tick = (now) => { if (w.from !== null) { if (last !== null) { const gap = now - last; w.frames++; w.longest = Math.max(w.longest, gap); if (gap > 50) w.late++; } last = now; note(); } requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  new MutationObserver((list) => { if (w.from === null) return; for (const m of list) { const text = m.type !== 'attributes'; if (text && [...m.addedNodes].some((n) => n.nodeType !== 3)) continue; const el = m.target.nodeType === 3 ? m.target.parentElement : m.target; if (!el) continue; const s = w.styled.get(el) ?? { at: name(el), n: 0, props: new Set() }; s.n++; if (text) s.props.add('text'); else for (const p of el.style ?? []) s.props.add(p); w.styled.set(el, s); } }).observe(document, { subtree: true, attributes: true, attributeFilter: ['style'], childList: true, characterData: true });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (w.from !== null && !e.hadRecentInput) w.shift += e.value; }).observe({ type: 'layout-shift', buffered: false }); } catch { /* not supported */ }
  w.start = () => { w.from = performance.now(); last = null; };
  w.report = () => { note(); return { from: w.from, longest: Math.round(w.longest), late: w.late, frames: w.frames, shift: Math.round(w.shift * 1000) / 1000, moves: [...w.seen.values()], scripted: [...w.styled.values()].filter((s) => s.n >= 4).map((s) => ({ at: s.at, n: s.n, props: [...s.props] })), canvas: [...document.querySelectorAll('canvas,video')].filter((c) => c.getBoundingClientRect().width > 80).length }; };
}

/** Puts like movements together: ten cards that arrive one after another are one movement with a stagger. */
export function groupMoves(moves) {
  const groups = new Map();
  for (const m of moves) {
    const key = [m.at.replace(/#.*$/, ''), m.kind, m.name, m.ms, m.loops, m.scroll].join('|');
    const g = groups.get(key) ?? { ...m, props: new Set(), starts: [], count: 0 }; for (const p of m.props) g.props.add(p); g.starts.push(m.start + m.delay); g.count++; groups.set(key, g);
  }
  return [...groups.values()].map((g) => {
    const starts = [...new Set(g.starts)].sort((a, b) => a - b); const gaps = starts.slice(1).map((s, i) => s - starts[i]).filter((x) => x > 8);
    return { at: g.at, kind: g.kind, name: g.name, ms: g.ms, curve: /^linear\(.*,.*,/.test(g.curve ?? '') ? 'drawn curve (spring)' : g.curve, loops: g.loops, scroll: g.scroll, count: g.count, props: [...g.props], stagger: gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : 0, heavy: /::view-transition/.test(g.at) ? [] : [...g.props].filter((p) => HEAVY.test(p)) };
  });
}

/** Picks the moments worth seeing: evenly spread, but never two that look the same while others are left out. */
export function pick(frames, n, length) {
  if (frames.length <= n) return frames;
  const out = [];
  for (let i = 0; i < n; i++) { const t = (length * i) / (n - 1); const f = frames.reduce((best, x) => (Math.abs(x.t - t) < Math.abs(best.t - t) ? x : best)); if (!out.includes(f)) out.push(f); }
  for (const f of [...frames].sort((a, b) => b.change - a.change)) { if (out.length >= n) break; if (!out.includes(f)) out.push(f); }
  return out.sort((a, b) => a.t - b.t);
}

export async function film(target, { on, setup, length = 1600, count = 9, width = 1280, height, out, near, wait = 0, reduced, root, browser: shared } = {}) {
  const site = await open(target, root); const browser = shared ?? await launch(); let page;
  try {
    page = await browser.newPage(); const vh = height ?? (width < 600 ? 844 : 800); await page.viewport(width, vh);
    if (shared) await page.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
    if (reduced) await page.media({ 'prefers-reduced-motion': 'reduce' });
    if (!on) await page.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(${oneClock})()` });
    await page.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(${watch})()` });
    const frames = []; let t0 = null;
    const stop = page.on('Page.screencastFrame', (p) => { page.cdp('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => {}); frames.push({ at: p.metadata.timestamp * 1000, data: p.data }); });
    const roll = () => page.cdp('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: Math.min(width, 1280), maxHeight: vh, everyNthFrame: 1 });
    let box = null;
    if (!on) {
      // The arrival itself. Movement is held until the camera runs, or the first moments would be missed.
      await page.cdp('Animation.enable'); await page.cdp('Animation.setPlaybackRate', { playbackRate: 0 }); await roll(); const nav = page.goto(site.url, { settle: 100 }).catch(() => {});
      for (let i = 0; i < 400 && !(await page.eval('Boolean(window.__film && document.readyState !== "loading" && performance.getEntriesByName(document.readyState === "complete" ? "first-paint" : "first-contentful-paint").length)').catch(() => false)); i++) await sleep(20);
      await page.eval('window.__film?.start()'); await sleep(60); t0 = Date.now(); await page.cdp('Animation.setPlaybackRate', { playbackRate: 1 }); await page.eval('window.__release?.()'); await sleep(length); await nav;
    } else {
      await page.goto(site.url, { settle: 6000 }); await sleep(1200 + wait); if (setup) { await page.act(setup); await sleep(700); }
      if (near) { await page.until(near, 5000); box = await page.eval((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, near); }
      await page.eval('window.__film.start()'); await roll(); await sleep(120); t0 = Date.now();
      if (/^scroll(\s+\d+)?$/.test(on)) {
        const far = Number(on.split(/\s+/)[1]) || vh * 2.5; const steps = Math.round(length / 16);
        for (let i = 0; i < steps; i++) { page.cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: width / 2, y: vh / 2, deltaX: 0, deltaY: far / steps }).catch(() => {}); await sleep(Math.max(0, t0 + (i + 1) * 16 - Date.now())); }
        await sleep(300);
      } else { await page.act(on); await sleep(Math.max(0, t0 + length - Date.now())); }
    }
    await page.cdp('Page.stopScreencast').catch(() => {}); stop();
    const report = await page.eval('window.__film?.report()');
    // Several clocks are involved. The last frame before the start is what the page looked like before anything happened.
    const before = frames.filter((f) => f.at <= t0).at(-1); const during = frames.filter((f) => f.at > t0); const all = [...(before ? [{ ...before, at: t0 }] : []), ...during].map((f) => ({ ...f, t: Math.max(0, Math.round(f.at - t0)), change: 0 }));
    for (let i = 1; i < all.length; i++) all[i].change = Math.abs(all[i].data.length - all[i - 1].data.length);
    const chosen = pick(all, count, length); let sheet = null; let changed = 0;
    if (chosen.length) {
      const r = await page.eval(sheetOf, { shots: chosen.map((f) => f.data), times: chosen.map((f) => f.t), box, vw: width, vh, cols: width < 600 ? 5 : 3 });
      changed = r.changed; sheet = Buffer.from(r.data, 'base64');
      if (out) { mkdirSync(dirname(resolve(out)), { recursive: true }); writeFileSync(out, sheet); }
    }
    const moves = groupMoves(report?.moves ?? []);
    return { out, sheet, times: chosen.map((f) => f.t), frames: all.length, changed, moves, scripted: report?.scripted ?? [], canvas: report?.canvas ?? 0, longest: report?.longest ?? 0, late: report?.late ?? 0, shift: report?.shift ?? 0, reduced: Boolean(reduced) };
  } finally { await (shared ? page?.close() : browser.close()); site.stop(); }
}

/** Runs in the page: draws the chosen moments with their times, and says how much of the picture changed. */
async function sheetOf({ shots, times, box, vw, vh, cols }) {
  const maps = []; for (const s of shots) maps.push(await createImageBitmap(new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], { type: 'image/jpeg' })));
  const k = maps[0].width / vw; const pad = 90; let cut = { x: 0, y: 0, w: vw, h: vh };
  if (box) { const w = Math.min(vw, Math.max(box.w + pad * 2, 320)); const h = Math.min(vh, Math.max(box.h + pad * 2, 200)); cut = { x: Math.max(0, Math.min(vw - w, box.x + box.w / 2 - w / 2)), y: Math.max(0, Math.min(vh - h, box.y + box.h / 2 - h / 2)), w, h }; }
  const per = Math.min(cols, maps.length); const cell = box ? Math.min(560, cut.w) : vw < 600 ? 300 : 560; const high = Math.round((cell * cut.h) / cut.w); const bar = 24; const gap = 10;
  const c = document.createElement('canvas'); c.width = per * cell + (per - 1) * gap; c.height = Math.ceil(maps.length / per) * (high + bar + gap) - gap; const x = c.getContext('2d');
  x.fillStyle = '#2b2b2b'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.font = '600 14px system-ui, sans-serif'; x.textBaseline = 'middle';
  maps.forEach((m, i) => { const px = (i % per) * (cell + gap); const py = Math.floor(i / per) * (high + bar + gap); x.fillStyle = '#fff'; x.fillText(`${times[i]} ms`, px + 6, py + bar / 2); x.drawImage(m, cut.x * k, cut.y * k, cut.w * k, cut.h * k, px, py + bar, cell, high); });
  const small = (m) => { const s = document.createElement('canvas'); s.width = 64; s.height = 40; const y = s.getContext('2d', { willReadFrequently: true }); y.drawImage(m, cut.x * k, cut.y * k, cut.w * k, cut.h * k, 0, 0, 64, 40); return y.getImageData(0, 0, 64, 40).data; };
  const all = maps.map(small); let hit = 0; for (let p = 0; p < 64 * 40 * 4; p += 4) if (all.some((d) => Math.abs(d[p] - all[0][p]) + Math.abs(d[p + 1] - all[0][p + 1]) + Math.abs(d[p + 2] - all[0][p + 2]) > 36)) hit++;
  return { data: c.toDataURL('image/png').split(',')[1], changed: Math.round((hit / (64 * 40)) * 100) };
}
