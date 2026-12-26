// Checks that run INSIDE the rendered page, like the functions in probes.mjs.
// Each one must be self-contained. They rely on window.__a from installHelpers().

/** Starts recording load timing and layout shifts. The buffer includes what happened before this call. */
export function watchVitals() {
  const v = (window.__v = { lcp: 0, cls: 0, lcpAt: '', moved: {} });
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { v.lcp = Math.round(e.startTime); v.lcpAt = e.element ? window.__a.name(e.element) : ''; } }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { v.cls += e.value; for (const s of e.sources ?? []) { const n = s.node?.nodeType === 3 ? s.node.parentElement : s.node; if (!n) continue; const k = window.__a.name(n); v.moved[k] = { at: k, text: window.__a.words(n), by: (v.moved[k]?.by ?? 0) + e.value }; } } }).observe({ type: 'layout-shift', buffered: true });
  } catch { /* not supported */ }
  return true;
}

/** Text that takes up space but cannot be seen: usually waiting for a scroll reveal. */
export function hiddenText() {
  const A = window.__a; const out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!el || seen.has(el) || n.textContent.trim().length < 3 || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION)$/i.test(el.tagName)) continue;
    seen.add(el);
    const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || s.display === 'none' || el.closest('svg,template,dialog,[aria-hidden="true"],[hidden],[inert],details:not([open]),[role="tooltip"],[role="menu"],[role="dialog"]')) continue;
    if (A.srOnly(el)) continue;
    if (A.opacity(el) < 0.06 || s.visibility === 'hidden') out.push({ at: A.name(el), text: A.words(el) || n.textContent.trim().slice(0, 48), detail: `${s.visibility === 'hidden' ? 'visibility: hidden' : 'opacity near 0'}${el.id || el.className ? '' : `, inside ${A.name(el.closest('[id],[class]') ?? document.body)}`}`, y: Math.round(r.top + scrollY) });
  }
  const veiled = out.filter((o) => o.detail.startsWith('visibility')); const faint = out.filter((o) => !veiled.includes(o));
  return { count: faint.length, total: seen.size, places: faint.slice(0, 6), veiled: veiled.slice(0, 6) };
}

/** Everything that can be measured without interacting with the page. */
export async function inspect({ phone, layoutOnly }) {
  const A = window.__a; const issues = [];
  const root = document.documentElement; const vw = root.clientWidth;
  const add = (level, id, title, places, note) => { if (places.length) issues.push({ level, id, title, count: places.length, places: places.slice(0, 6), note }); };
  const put = (level, id, title, note) => issues.push({ level, id, title, count: 1, places: [], note });
  const spot = (el, detail) => ({ at: A.name(el), text: A.words(el), detail, y: Math.round(el.getBoundingClientRect().top + scrollY) });
  const chain = (el) => { const l = []; for (let n = el; n instanceof Element; n = n.parentElement) l.push(n); return l; };
  const moving = (el) => chain(el).some((n) => n.getAnimations?.().some((a) => a.playState === 'running') || /marquee|ticker/i.test(typeof n.className === 'string' ? n.className : ''));
  // A clip-path with negative or viewport-sized insets makes the box larger, not smaller.
  const shaped = (n) => { const c = getComputedStyle(n).clipPath; return c !== 'none' && !/-\d|vmax|vw|url\(/.test(c); };
  const clipper = (el) => chain(el.parentElement).find((n) => n !== document.body && n !== root && (/hidden|clip|auto|scroll/.test(getComputedStyle(n).overflowX + getComputedStyle(n).overflowY) || shaped(n)));
  const inScroller = (el) => chain(el.parentElement).some((n) => n !== document.body && n !== root && /auto|scroll/.test(getComputedStyle(n).overflowX));
  const all = A.texts().filter((t) => A.opacity(t.el) > 0.06 && !A.srOnly(t.el));

  // ---- fits the screen
  // "overflow: hidden" on html, or on body when html is untouched, stops sideways scrolling but still cuts content off.
  const ox = getComputedStyle(root).overflowX; const held = /hidden|clip/.test(ox) || (ox === 'visible' && /hidden|clip/.test(getComputedStyle(document.body).overflowX));
  const sideways = root.scrollWidth > vw + 1 && !held;
  if (sideways) {
    const wide = [...document.body.querySelectorAll('*')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right + scrollX > vw + 1 && A.shown(el) && !clipper(el) && getComputedStyle(el).position !== 'fixed'; });
    const deepest = wide.filter((el) => ![...el.children].some((c) => wide.includes(c)));
    issues.push({ level: 'blocker', id: 'overflow', title: `The page is ${root.scrollWidth - vw} px wider than the screen, so it scrolls sideways`, count: Math.max(1, deepest.length), places: deepest.slice(0, 6).map((el) => spot(el, `reaches ${Math.round(el.getBoundingClientRect().right + scrollX)} px of ${vw}`)) });
  }
  const cut = [];
  for (const t of all) {
    if (moving(t.el) || t.el.closest('[aria-hidden="true"]')) continue;
    const s = getComputedStyle(t.el);
    if (s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none')) continue;
    const range = document.createRange(); range.selectNodeContents(t.el);
    const own = /hidden|clip/.test(s.overflowX + s.overflowY) && s.display !== 'inline'; const box = own ? t.el : clipper(t.el); const b = box?.getBoundingClientRect();
    const scrolls = box && /auto|scroll/.test(getComputedStyle(box).overflowX + getComputedStyle(box).overflowY);
    for (const r of range.getClientRects()) {
      if (r.width < 6) continue;
      const pad = r.height * 0.22; const top = r.top + pad; const bottom = r.bottom - pad;
      let lost = 0; let by = '';
      if (box && !scrolls) {
        const w = Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)); const h = Math.max(0, Math.min(bottom, b.bottom) - Math.max(top, b.top));
        lost = 1 - (w * h) / (r.width * (bottom - top)); by = A.name(box);
      } else if (!box && r.right + scrollX > vw + 2 && r.left + scrollX < vw && !sideways) { lost = (r.right + scrollX - vw) / r.width; by = 'the edge of the screen'; }
      if (lost > 0.06 && lost < 0.98) { cut.push(spot(t.el, `${Math.round(lost * 100)}% cut off by ${by}`)); break; }
    }
  }
  add('fix', 'clipped', 'Text is cut off', cut);

  // ---- stays inside its own button, key or card
  const clear = /^(transparent|rgba\(.*, 0(\.0\d*)?\))$/;
  const drawn = (n) => { const s = getComputedStyle(n); return !/^(inline|contents)$/.test(s.display) && (!clear.test(s.backgroundColor) || s.backgroundImage !== 'none' || (parseFloat(s.borderLeftWidth) > 0 && parseFloat(s.borderRightWidth) > 0 && !clear.test(s.borderLeftColor))); };
  const spilt = [];
  for (const t of all) {
    if (moving(t.el) || t.el.closest('[aria-hidden="true"]')) continue;
    const up = chain(t.el); const i = up.findIndex((n) => n === document.body || n === root || drawn(n)); const box = up[i]; if (!box || box === document.body || box === root) continue;
    if (up.slice(0, i).some((n) => /absolute|fixed/.test(getComputedStyle(n).position)) || /hidden|clip|auto|scroll/.test(getComputedStyle(box).overflowX)) continue;
    const b = box.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(t.el);
    for (const r of range.getClientRects()) { const over = Math.max(r.right - b.right, b.left - r.left); if (r.width > 6 && over > 2 && over < r.width * 0.7 && r.top + r.height / 2 > b.top && r.top + r.height / 2 < b.bottom) { spilt.push(spot(t.el, `${Math.round(over)} px past the edge of ${A.name(box)}`)); break; } }
  }
  add('fix', 'spilt', 'Text runs over the edge of its own box', spilt);

  // ---- columns that have collapsed
  const thin = [];
  for (const t of all) {
    if (t.own.length < 24 || t.el.closest('svg,[aria-hidden="true"]') || getComputedStyle(t.el).writingMode !== 'horizontal-tb') continue;
    const range = document.createRange(); range.selectNodeContents(t.el); const size = parseFloat(getComputedStyle(t.el).fontSize);
    const rows = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top / (size * 0.8)))).size; const letters = (t.el.innerText ?? t.own).length / Math.max(1, rows);
    if (rows >= 5 && letters < (size < 24 ? 9 : 5.5)) thin.push({ ...spot(t.el, `about ${Math.max(1, Math.round(letters))} letters a line over ${rows} lines`), letters });
  }
  if (thin.length) add(thin.some((t) => t.letters < 5.5) ? 'blocker' : 'fix', 'squeezed', 'Text is squeezed into a column a few letters wide', thin);

  // ---- text collisions
  const lines = [];
  for (const t of all) {
    if (moving(t.el) || chain(t.el).some((n) => /fixed|sticky/.test(getComputedStyle(n).position)) || t.el.closest('svg')) continue;
    const range = document.createRange(); range.selectNodeContents(t.el);
    for (const r of range.getClientRects()) if (r.width > 6 && r.height > 6) { const p = r.height * 0.24; lines.push({ el: t.el, l: r.left, r: r.right, t: r.top + p + scrollY, b: r.bottom - p + scrollY }); }
  }
  lines.sort((a, b) => a.t - b.t);
  const hits = new Map();
  for (let i = 0; i < lines.length && hits.size < 12; i++) {
    const a = lines[i];
    for (let j = i + 1; j < lines.length && lines[j].t < a.b; j++) {
      const b = lines[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r, b.r) - Math.max(a.l, b.l); const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (w < 4 || h < 3 || (w * h) / Math.min((a.r - a.l) * (a.b - a.t), (b.r - b.l) * (b.b - b.t)) < 0.1) continue;
      const x = (Math.min(a.r, b.r) + Math.max(a.l, b.l)) / 2; const y = (Math.min(a.b, b.b) + Math.max(a.t, b.t)) / 2;
      scrollTo({ top: y - innerHeight / 2, behavior: 'instant' });
      const stack = document.elementsFromPoint(x, y - scrollY);
      const ia = stack.findIndex((n) => n === a.el || a.el.contains(n)); const ib = stack.findIndex((n) => n === b.el || b.el.contains(n));
      if (ia < 0 || ib < 0) continue;
      const hides = stack.slice(Math.min(ia, ib), Math.max(ia, ib)).some((n) => A.rgba(getComputedStyle(n).backgroundColor)[3] > 0.8 || /^(IMG|VIDEO|CANVAS)$/.test(n.tagName));
      const [front, back] = ia < ib ? [a.el, b.el] : [b.el, a.el];
      hits.set(front, { ...spot(front, `${hides ? 'covers' : 'runs into'} "${A.words(back, 30)}"`) });
    }
  }
  add('fix', 'collision', 'Pieces of text overlap', [...hits.values()]);
  if (layoutOnly) { scrollTo({ top: 0, behavior: 'instant' }); return { issues, height: root.scrollHeight }; }

  // ---- contrast
  const force = document.createElement('style'); force.textContent = '*{pointer-events:auto!important}'; document.head.append(force);
  const pairs = new Map(); const overPicture = []; let measured = 0; let unmeasured = 0;
  const judge = (el, colour, need, size, start) => {
    let ink = A.rgba(colour).slice(); const layers = [];
    for (const n of start) {
      const s = getComputedStyle(n);
      if (/^(IMG|VIDEO|CANVAS|PICTURE|IFRAME)$/.test(n.tagName) || (n !== el && n.tagName === 'svg') || s.backgroundImage !== 'none' || s.mixBlendMode !== 'normal') { layers.push('picture'); break; }
      const bg = A.rgba(s.backgroundColor);
      if (bg[3] > 0.01) { layers.push(bg); if (bg[3] > 0.99) break; }
    }
    if (layers.includes('picture')) return 'picture';
    let ground = [255, 255, 255, 1];
    for (const l of layers.reverse()) ground = A.over(l, ground);
    const fade = A.opacity(el);
    ink[3] *= fade;
    const seen = A.over(ink, ground); const ratio = A.ratio(seen, ground);
    if (ratio >= need - 0.005) return 'ok';
    const animated = fade < 0.99 && chain(el).some((n) => n.style?.opacity !== '' || n.getAnimations?.().length);
    const key = `${A.hex(seen)} on ${A.hex(ground)} ${need}${animated ? ' moving' : ''}`;
    const e = pairs.get(key) ?? { ink: A.hex(seen), ground: A.hex(ground), ratio: Math.round(ratio * 100) / 100, need, animated, places: [] };
    e.places.push(spot(el, `${Math.round(size)} px`)); pairs.set(key, e);
    return 'low';
  };
  for (const t of all) {
    const el = t.el; const s = getComputedStyle(el);
    if (!/[\p{L}\p{N}]/u.test(t.own) || el.closest('[disabled],[aria-disabled="true"],svg') || s.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || s.backgroundClip === 'text') continue;
    const range = document.createRange(); range.selectNodeContents(el);
    let r = range.getClientRects()[0];
    if (!r) continue;
    if (r.top < 60 || r.bottom > innerHeight - 60) { scrollTo({ top: r.top + scrollY - innerHeight / 2, behavior: 'instant' }); r = range.getClientRects()[0]; }
    if (r.top < 0 || r.bottom > innerHeight) { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); r = range.getClientRects()[0]; }
    const x = Math.min(vw - 1, Math.max(0, r.left + Math.min(r.width / 2, 40))); const y = r.top + r.height / 2;
    const stack = document.elementsFromPoint(x, y); const at = stack.indexOf(el);
    if (at < 0) { unmeasured++; continue; }
    const size = parseFloat(s.fontSize); const need = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5;
    const verdict = judge(el, s.color, need, size, stack.slice(at));
    if (verdict === 'picture') { if (overPicture.length < 14) { el.setAttribute('data-aesthera-n', overPicture.length); overPicture.push({ n: overPicture.length, need, size, rgb: A.rgba(s.color), fade: A.opacity(el), ...spot(el) }); } else unmeasured++; } else measured++;
  }
  for (const f of document.querySelectorAll('input[placeholder],textarea[placeholder]')) {
    if (!A.shown(f) || f.value) continue;
    const s = getComputedStyle(f, '::placeholder'); const c = A.rgba(s.color).slice(); c[3] *= +s.opacity || 1;
    judge(f, `rgba(${c.join(',')})`, 4.5, parseFloat(s.fontSize), chain(f));
  }
  force.remove(); scrollTo({ top: 0, behavior: 'instant' });
  const contrast = [...pairs.values()].sort((a, b) => a.ratio - b.ratio);

  // ---- targets
  const controls = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=checkbox],[role=switch]')].filter((el) => A.shown(el) && !A.srOnly(el) && A.opacity(el) > 0.05 && !el.closest('[inert],[aria-hidden="true"]'));
  if (phone) {
    const boxOf = (el) => { const l = /^(checkbox|radio)$/.test(el.type) && el.labels?.[0]; const a = el.getBoundingClientRect(); if (!l) return a; const b = l.getBoundingClientRect(); return new DOMRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.right, b.right) - Math.min(a.x, b.x), Math.max(a.bottom, b.bottom) - Math.min(a.y, b.y)); };
    const boxes = controls.map((el) => ({ el, r: boxOf(el) })); const tiny = []; const snug = [];
    for (const { el, r } of boxes) {
      const inline = getComputedStyle(el).display === 'inline' && [...(el.parentElement?.childNodes ?? [])].some((n) => n !== el && n.nodeType === 3 && n.textContent.trim().length > 2);
      if (inline) continue;
      const size = `${Math.round(r.width)}×${Math.round(r.height)} px`;
      if (r.width < 23.5 || r.height < 23.5) {
        const cx = r.x + r.width / 2; const cy = r.y + r.height / 2;
        const crowded = boxes.some((o) => { if (o.el === el || o.el.contains(el) || el.contains(o.el)) return false; const dx = Math.max(o.r.x - cx, 0, cx - o.r.right); const dy = Math.max(o.r.y - cy, 0, cy - o.r.bottom); return Math.hypot(dx, dy) < 12; });
        (crowded ? tiny : snug).push(spot(el, size));
      } else if (r.height < 40) snug.push(spot(el, size));
    }
    add('fix', 'target-size', 'Controls are too small and too close together to tap reliably', tiny);
    add('look', 'target-comfort', 'Controls pass the minimum but are under 40 px tall on a phone', snug);
  }
  const nameOf = (el) => {
    const by = el.getAttribute('aria-labelledby')?.split(/\s+/).map((i) => document.getElementById(i)?.textContent).join(' ');
    return (el.getAttribute('aria-label') || by || [...(el.labels ?? [])].map((l) => l.textContent).join(' ') || el.title || (/^(submit|button|reset)$/.test(el.type) && el.value) || (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) ? el.alt ?? '' : `${el.textContent}${[...el.querySelectorAll('img[alt],[aria-label],svg title')].map((i) => i.alt ?? i.getAttribute('aria-label') ?? i.textContent).join(' ')}`) || (el.tagName === 'INPUT' && /^(submit|reset)$/.test(el.type) ? el.type : '')).trim();
  };
  add('fix', 'no-name', 'Controls have no name for screen readers', controls.filter((el) => !nameOf(el)).map((el) => spot(el, el.outerHTML.slice(0, 90))));
  // "#/tasks" is an address that a script answers. Only trying it shows whether it opens anything.
  add('look', 'route', 'Links use addresses that a script has to answer, so nobody checked that they open something', controls.filter((el) => el.tagName === 'A' && /^#!?\//.test(el.getAttribute('href'))).map((el) => spot(el, el.getAttribute('href'))), 'Try them with --do. A page that does not exist yet should say so when its link is used.');
  add('fix', 'dead-link', 'Links lead nowhere', controls.filter((el) => el.tagName === 'A' && !/^#!?\//.test(el.getAttribute('href')) && (/^(#|javascript:.*)$/.test(el.getAttribute('href').trim()) || (/^#./.test(el.getAttribute('href')) && !document.getElementById(decodeURIComponent(el.getAttribute('href').slice(1))) && el.getAttribute('href') !== '#top'))).map((el) => spot(el, el.getAttribute('href'))));

  const reach = 'a[href],button,input,select,textarea,summary,label,option,[tabindex],[contenteditable],iframe,video,audio';
  add('fix', 'mouse-only', 'These look clickable but the keyboard cannot reach them', [...document.querySelectorAll('body *')].slice(0, 6000).filter((el) => getComputedStyle(el).cursor === 'pointer' && getComputedStyle(el.parentElement).cursor !== 'pointer' && !el.closest(reach) && !el.querySelector(reach) && A.shown(el)).map((el) => spot(el)));

  // ---- reading
  const small = all.filter((t) => t.own.length > 3 && parseFloat(getComputedStyle(t.el).fontSize) < 11.8 && !t.el.closest('sup,sub,svg'));
  add('fix', 'small-text', 'Text is smaller than 12 px', small.map((t) => spot(t.el, getComputedStyle(t.el).fontSize)));
  const crooked = new Map(); const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; document.body.append(probe);
  for (const t of all) {
    const s = getComputedStyle(t.el); const inColumn = t.el.closest('td,[role=cell]') && /^[-−+£€$¥₹₴₺₽\s]*\d[\d.,\s]*\S{0,4}$/.test(t.own);
    if (!/\d/.test(t.own) || !(inColumn || /tabular/.test(s.fontVariantNumeric))) continue;
    const key = `${s.fontFamily}|${s.fontWeight}|${s.fontVariantNumeric}|${s.fontFeatureSettings}`;
    if (!crooked.has(key)) { for (const k of ['fontFamily', 'fontWeight', 'fontStyle', 'fontStretch', 'fontVariantNumeric', 'fontFeatureSettings']) probe.style[k] = s[k]; probe.style.fontSize = '100px'; const w = [...'0123456789'].map((c) => { probe.textContent = c.repeat(8); return probe.getBoundingClientRect().width / 8; }); crooked.set(key, { off: Math.max(...w) - Math.min(...w), asked: /tabular/.test(s.fontVariantNumeric), places: [] }); }
    crooked.get(key).places.push(spot(t.el));
  }
  probe.remove(); const bent = [...crooked.values()].filter((c) => c.off > 2.5); // under 5% of a digit nobody can see it
  add('fix', 'figures', 'This font ignores tabular-nums: its digits have different widths, so numbers do not line up', bent.filter((c) => c.asked).flatMap((c) => c.places));
  add('look', 'figures-off', 'Numbers in a table use digits of different widths. Try font-variant-numeric: tabular-nums', bent.filter((c) => !c.asked).flatMap((c) => c.places));
  const long = []; const reading = [];
  for (const t of all) {
    if (t.own.length < 100) continue;
    const s = getComputedStyle(t.el); const size = parseFloat(s.fontSize);
    reading.push(size);
    const range = document.createRange(); range.selectNodeContents(t.el);
    const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top / (size * 0.8))));
    const measure = (t.el.innerText ?? t.own).length / Math.max(1, tops.size);
    if (tops.size >= 2 && measure > 88) long.push(spot(t.el, `about ${Math.round(measure)} characters a line`));
  }
  add('fix', 'line-length', 'Lines are too long to read comfortably (aim for 45 to 75 characters)', long);
  if (phone && reading.length > 2) { const mid = reading.sort((a, b) => a - b)[reading.length >> 1]; if (mid < 15.5) put('look', 'body-size', `Body text is ${mid} px on a phone. 16 px or more reads better`); }
  if (phone) add('look', 'input-zoom', 'iPhones zoom the page when these fields are focused, because their text is under 16 px', [...document.querySelectorAll('input,select,textarea')].filter((f) => A.shown(f) && !/checkbox|radio|range|submit|button|color|file/.test(f.type) && parseFloat(getComputedStyle(f).fontSize) < 16).map((f) => spot(f, getComputedStyle(f).fontSize)));

  // ---- what the first drawing waits for
  const gate = performance.getEntriesByType('resource').filter((r) => r.renderBlockingStatus === 'blocking' && new URL(r.name).hostname !== location.hostname).map((r) => new URL(r.name).hostname);
  add('look', 'blocking', `The page stays blank until another company's server answers: ${[...new Set(gate)].join(', ')}`, [...new Set(gate)].map((h) => ({ at: h })), 'Host those files yourself, or load them without blocking. See "Fonts" in workflows/system.md.');

  // ---- pictures
  const pics = [...document.images];
  add('blocker', 'broken-image', 'Pictures did not load', pics.filter((i) => i.complete && !i.naturalWidth && (i.currentSrc || i.getAttribute('src')) && A.shown(i)).map((i) => spot(i, (i.currentSrc || i.src).slice(0, 100))));
  add('fix', 'no-alt', 'Pictures have no alt attribute (use alt="" if only decorative)', pics.filter((i) => !i.hasAttribute('alt') && !i.closest('[aria-hidden="true"]')).map((i) => spot(i, (i.currentSrc || i.src).slice(0, 100))));
  add('fix', 'stretched', 'Pictures are stretched', pics.filter((i) => { const r = { width: i.offsetWidth, height: i.offsetHeight }; return i.naturalWidth > 40 && r.width > 40 && r.height > 40 && getComputedStyle(i).objectFit === 'fill' && Math.abs(Math.log((r.width / r.height) / (i.naturalWidth / i.naturalHeight))) > 0.06; }).map((i) => spot(i, `${(i.currentSrc || i.src).split('/').pop().slice(0, 60)}: file ${i.naturalWidth}×${i.naturalHeight}, shown ${i.offsetWidth}×${i.offsetHeight}`)));

  // ---- document
  const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((h) => A.shown(h) || A.srOnly(h)); const h1 = heads.filter((h) => h.tagName === 'H1');
  if (!h1.length) put('fix', 'no-h1', 'There is no main heading (h1)');
  if (h1.length > 1) add('look', 'many-h1', 'There is more than one h1', h1.map((h) => spot(h)));
  add('look', 'heading-order', 'Heading levels are skipped', heads.filter((h, i) => i && +h.tagName[1] - +heads[i - 1].tagName[1] > 1).map((h) => spot(h, h.tagName)));
  if (!document.querySelector('main,[role=main]')) put('fix', 'no-main', 'There is no main landmark, so screen-reader users cannot skip to the content');
  if (!root.lang) put('fix', 'no-lang', 'The page does not state its language (html lang)');
  if (!document.title.trim()) put('fix', 'no-title', 'The page has no title');
  const vp = document.querySelector('meta[name=viewport]')?.content ?? '';
  if (!vp) put('blocker', 'no-viewport', 'There is no viewport tag, so phones show a shrunken desktop page');
  if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/.test(vp)) put('fix', 'zoom-blocked', 'Pinch zoom is switched off');
  return { issues, contrast, overPicture, measured, unmeasured, vitals: { ...window.__v, cls: Math.round((window.__v?.cls ?? 0) * 1000) / 1000 }, height: root.scrollHeight };
}

/** Compares one text colour with the real pixels behind it. */
export async function pixelContrast({ image, marked, rgb, fade, need }) {
  const A = window.__a;
  const read = async (data) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: 'image/png' }));
    const c = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height }); const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0); return ctx.getImageData(0, 0, c.width, c.height).data;
  };
  // Only the ground right behind the letters counts. The second picture shows where they are.
  const d = await read(image); const m = await read(marked); const ratios = []; const step = 4 * Math.max(1, Math.floor(d.length / 4 / 60000));
  for (let i = 0; i < d.length; i += step) {
    if (Math.abs(d[i] - m[i]) + Math.abs(d[i + 1] - m[i + 1]) + Math.abs(d[i + 2] - m[i + 2]) < 150 * fade) continue;
    const g = [d[i], d[i + 1], d[i + 2], 1]; ratios.push(A.ratio(A.over([rgb[0], rgb[1], rgb[2], rgb[3] * fade], g), g));
  }
  if (ratios.length < 12) return { low: 21, failing: 0 };
  ratios.sort((a, b) => a - b);
  return { low: Math.round(ratios[Math.floor(ratios.length * 0.08)] * 100) / 100, failing: ratios.filter((r) => r < need).length / ratios.length };
}

/** Remembers how every focusable element looks before the keyboard reaches it. */
export function focusPrepare() {
  const near = (el) => [...new Set([el.parentElement, el.parentElement?.parentElement, el.nextElementSibling, el.labels?.[0]].filter((n) => n && n !== document.body && n !== document.documentElement))];
  // A drawn control may show its ring on a parent, a label or the next element.
  const look = (el) => [el, ...near(el)].map((n) => ['', '::before', '::after'].map((p) => { const s = getComputedStyle(n, p || undefined); return [s.boxShadow, s.borderColor, s.borderWidth, s.backgroundColor, s.backgroundImage, s.color, s.textDecorationLine, s.textDecorationThickness, s.textDecorationColor, s.opacity, s.transform, s.outlineStyle, s.outlineWidth, s.outlineColor].join('|'); }).join('~')).join('^');
  window.__f = { look, near, before: new Map([...document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex],iframe,video[controls],[contenteditable]')].map((el) => [el, look(el)])) };
  document.activeElement?.blur?.(); scrollTo({ top: 0, behavior: 'instant' });
  return window.__f.before.size;
}
export async function focusReport() {
  await new Promise((r) => setTimeout(r, 40));
  const A = window.__a; let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  const s = getComputedStyle(el);
  const ring = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1 && A.rgba(s.outlineColor)[3] > 0.2;
  const changed = window.__f.before.has(el) ? window.__f.before.get(el) !== window.__f.look(el) : true;
  const r = el.getBoundingClientRect();
  const hidden = !A.shown(el) || A.opacity(el) < 0.06 || (r.width <= 2 && r.height <= 2);
  // A picture settles whether something covers the ring, but pictures are slow. Take one only if anything else lies there.
  const ringAtRisk = (target, b) => {
    const o = Math.max(0, b.off) + b.line; const edge = { l: b.x - o, t: b.y - o, r: b.x + b.w + o, b: b.y + b.h + o };
    for (let n = target.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) { const p = getComputedStyle(n); if (p.overflowX === 'visible' && p.overflowY === 'visible' && p.clipPath === 'none') continue; const q = n.getBoundingClientRect(); if (q.left > edge.l || q.top > edge.t || q.right < edge.r || q.bottom < edge.b) return true; }
    const css = document.createElement('style'); css.textContent = '*{pointer-events:auto!important}'; document.head.append(css);
    const mid = b.off + b.line / 2; const other = (x, y) => { const top = document.elementFromPoint(x, y); return top && !top.contains(target); }; // its own contents can spill over it too
    let risk = false; for (let i = 0; i <= 12 && !risk; i++) { const x = b.x + b.w * i / 12; const y = b.y + b.h * i / 12; risk = other(x, b.y - mid) || other(x, b.y + b.h + mid) || other(b.x - mid, y) || other(b.x + b.w + mid, y); }
    css.remove(); return risk;
  };
  // The box around a plain ring.
  const box = ring && !hidden && el.getClientRects().length === 1 && getComputedStyle(el).transform === 'none' && r.width > 12 && r.height > 12 && r.width <= innerWidth && r.height < innerHeight * 0.8 ? { x: r.left, y: r.top, w: r.width, h: r.height, off: parseFloat(s.outlineOffset) || 0, line: Math.max(2, parseFloat(s.outlineWidth)), round: [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map((v) => Math.min(r.width / 2, r.height / 2, /%/.test(v) ? parseFloat(v) / 100 * Math.min(r.width, r.height) : parseFloat(v) || 0)).reduce((a, b) => Math.max(a, b)) } : undefined;
  return { box, risk: box && ringAtRisk(el, box), at: A.name(el), text: A.words(el) || el.getAttribute('aria-label') || '', visible: ring || changed, unseen: hidden && !(changed && window.__f.near(el).some((n) => A.shown(n) && A.opacity(n) > 0.06)), n: [...window.__f.before.keys()].indexOf(el) };
}

/** Compares the control with and without its ring. Returns the share of the ring that can be seen. */
export async function ringShare({ lit, plain, clip, box }) {
  const read = async (data) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: 'image/png' }));
    const c = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height }); const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0); return { d: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
  };
  const a = await read(lit); const b = await read(plain); const k = a.w / clip.width; let seen = 0; let all = 0;
  const differs = (x, y) => { const px = Math.round((x - clip.x) * k); const py = Math.round((y - clip.y) * k); if (px < 0 || py < 0 || px >= a.w || py >= a.h) return false; const i = 4 * (py * a.w + px); return Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 60; };
  // Straight stretches inside the window only: corners may be round. A second ring made with a shadow counts too.
  const walk = (length, point) => { const from = Math.min(box.round, length / 2 - 2); for (let t = from; t <= length - from; t += 2) { const [x, y] = point(t, box.off + box.line / 2); if (x < clip.x || y < clip.y || x > clip.x + clip.width || y > clip.y + clip.height) continue; all++; for (let n = Math.min(-1, -box.off); n <= box.line + 1; n += 0.5) if (differs(...point(t, box.off + n))) { seen++; break; } } };
  walk(box.w, (t, o) => [box.x + t, box.y - o]); walk(box.w, (t, o) => [box.x + t, box.y + box.h + o]);
  walk(box.h, (t, o) => [box.x - o, box.y + t]); walk(box.h, (t, o) => [box.x + box.w + o, box.y + t]);
  return all ? seen / all : 1;
}

/** Every face that was asked for, with one element that uses it. */
export function facesAsked() {
  const out = new Map();
  for (const t of window.__a.texts()) {
    const family = getComputedStyle(t.el).fontFamily.split(',')[0].replace(/["']/g, '').trim(); const e = out.get(family) ?? { family, chars: 0, best: 0 };
    e.chars += t.own.length; if (t.own.length > e.best && /[\p{L}\p{N}]/u.test(t.own)) { e.best = t.own.length; e.el = t.el; e.at = window.__a.name(t.el); } out.set(family, e);
  }
  return [...out.values()].filter((e) => e.el).sort((a, b) => b.chars - a.chars).slice(0, 10).map((e, i) => { e.el.setAttribute('data-aesthera-face', i); return { family: e.family, chars: e.chars, at: e.at, n: i }; });
}

/** What still moves, by name. */
export function movers() {
  const A = window.__a; const vis = (el) => el && A.shown(el) && !A.srOnly(el);
  const loops = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity && !(a.timeline && a.timeline.constructor.name !== 'DocumentTimeline') && vis(a.effect.target)).map((a) => ({ at: A.name(a.effect.target), text: a.animationName ?? '', pseudo: a.effect.pseudoElement ?? undefined }));
  const film = [...document.querySelectorAll('video')].filter((v) => vis(v) && !v.paused).map((v) => ({ at: A.name(v), text: 'video is playing' }));
  const canvases = [...document.querySelectorAll('canvas')].filter(vis).map((c) => ({ at: A.name(c), text: 'canvas' }));
  return { loops, film, canvases };
}

/** Patterns that only show once the page is drawn. Ids match knowledge/data/tells.json. */
export function renderedTells({ worn }) {
  const A = window.__a; const vw = document.documentElement.clientWidth; const out = [];
  const add = (id, sample, count = 1) => out.push({ id, sample, count });
  const h1 = [...document.querySelectorAll('h1')].find(A.shown);
  const bands = A.bands().map(A.shape); const textBox = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
  const button = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return A.shown(el) && r.height >= 30 && r.height < 90 && (A.rgba(s.backgroundColor)[3] > 0.1 || parseFloat(s.borderTopWidth) > 0 || s.backgroundImage !== 'none'); };
  if (h1) {
    const b = textBox(h1); const mid = b.left + b.width / 2; const s = getComputedStyle(h1);
    if (Math.abs(mid - vw / 2) < vw * 0.03 && s.textAlign === 'center' && b.top < innerHeight) {
      const under = [...document.querySelectorAll('a,button')].filter(button).map((el) => el.getBoundingClientRect()).filter((r) => r.top > b.bottom && r.top < b.bottom + 320);
      const pair = under.some((r) => under.some((o) => o !== r && Math.abs(o.top - r.top) < 12 && Math.abs((Math.min(r.left, o.left) + Math.max(r.right, o.right)) / 2 - vw / 2) < vw * 0.06));
      if (pair) add('L1', A.words(h1, 60));
    }
    const above = [...document.querySelectorAll('a,span,div,p')].find((el) => { if (el.contains(h1) || !A.shown(el)) return false; const r = el.getBoundingClientRect(); const c = getComputedStyle(el); return r.bottom <= b.top + 6 && b.top - r.bottom < 90 && r.height >= 18 && r.height < 46 && r.width < 420 && r.width > r.height * 1.5 && parseFloat(c.borderTopLeftRadius) >= r.height / 2 - 1 && (parseFloat(c.borderTopWidth) > 0 || A.rgba(c.backgroundColor)[3] > 0.03) && el.textContent.trim().length > 3 && !el.closest('nav,header nav') && !el.matches('button'); });
    if (above) add('L4', A.words(above));
    const face = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    if (worn.includes(face)) add('T1', face);
    const body = A.texts().filter((t) => t.own.length > 60).map((t) => parseFloat(getComputedStyle(t.el).fontSize)).sort((x, y) => x - y);
    const biggest = Math.max(...A.texts().map((t) => parseFloat(getComputedStyle(t.el).fontSize)));
    if (body.length > 2 && vw > 1000 && biggest / body[body.length >> 1] < 2.1) add('T5', `largest type is ${Math.round(biggest)} px beside ${body[body.length >> 1]} px text`);
  }
  for (const b of bands) if (b.cols >= 3 && b.equal && b.icons) { add('L2', `${b.cols} columns: ${b.heading || b.tag}`); break; }
  let run = 1; let best = 1; let kind = '';
  for (let i = 1; i < bands.length; i++) { const same = bands[i].kind === bands[i - 1].kind && bands[i].align === bands[i - 1].align && bands[i].heading && bands[i - 1].heading; run = same ? run + 1 : 1; if (run > best) { best = run; kind = `${bands[i].kind}, ${bands[i].align}-aligned`; } }
  const centred = bands.filter((b) => b.heading && b.align === 'center').length; const headed = bands.filter((b) => b.heading).length;
  if (best >= 4) add('L3', `${best} sections in a row: ${kind}`, best);
  else if (headed >= 5 && centred / headed >= 0.8) add('L3', `${centred} of ${headed} sections have a centred heading`, centred);
  const eyebrows = [...document.querySelectorAll('h1,h2,h3')].filter((h) => {
    let p = h.previousElementSibling; if (!p && h.parentElement?.children[0] === h) p = h.parentElement.previousElementSibling;
    if (!p || !A.shown(p) || p.textContent.trim().length > 48 || !p.textContent.trim()) return false;
    const leaf = p.children.length ? p.querySelector('*') : p; const s = getComputedStyle(leaf); const q = getComputedStyle(p);
    const caps = s.textTransform === 'uppercase' || q.textTransform === 'uppercase' || /^[^a-z]{4,}$/.test(p.textContent.trim());
    return caps && parseFloat(q.letterSpacing) > parseFloat(q.fontSize) * 0.03 && parseFloat(q.fontSize) <= 16;
  });
  if (eyebrows.length >= 3) add('T3', `${eyebrows.length} headings, first above "${A.words(eyebrows[0], 40)}"`, eyebrows.length);
  const clipped = [...document.querySelectorAll('h1,h2,h3,h1 *,h2 *,span,p')].filter((el) => getComputedStyle(el).backgroundClip === 'text' && A.shown(el));
  if (clipped.length) add('C1', A.words(clipped[0]), clipped.length);
  const violet = [...document.querySelectorAll('body, body *')].slice(0, 4000).filter((el) => {
    const g = getComputedStyle(el).backgroundImage; if (!g.includes('gradient(') || !A.shown(el)) return false;
    return (g.match(/(?:rgba?|oklch|oklab|color)\([^()]*\)|#[\da-f]{3,8}/gi) ?? []).filter((c) => { const [r, gg, b, a] = A.rgba(c); const mx = Math.max(r, gg, b); const mn = Math.min(r, gg, b); if (a < 0.08 || mx - mn < 70 || b < gg) return false; const d = mx - mn; const h = mx === r ? ((gg - b) / d) % 6 : mx === b ? (r - gg) / d + 4 : (b - r) / d + 2; const deg = (h * 60 + 360) % 360; return deg > 238 && deg < 318; }).length >= 1;
  });
  if (violet.length) add('W1', A.name(violet[0]), violet.length);
  // 19 and 20 px are one size to the eye.
  const sizes = new Set(); for (const s of A.texts().filter((t) => t.own.length > 1).map((t) => Math.round(parseFloat(getComputedStyle(t.el).fontSize))).sort((a, b) => a - b)) if (!sizes.size || s > [...sizes].at(-1) * 1.07) sizes.add(s);
  if (sizes.size > 11) add('T6', `${sizes.size} sizes in use: ${[...sizes].sort((a, b) => a - b).join(', ')} px`, sizes.size);
  return out;
}
