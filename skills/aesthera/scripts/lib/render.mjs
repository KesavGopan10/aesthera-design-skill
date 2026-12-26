// Opens a page at several widths, photographs it and measures what goes wrong.
import { createReadStream, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, toUrl } from './browser.mjs';
import * as checks from './checks.mjs';
import { hueGap, nudge, parse, rgbToOklch } from './color.mjs';
import { load } from './library.mjs';
import { installHelpers, readDna } from './probes.mjs';
import { findContract, phrases } from './scan.mjs';

const MIME = { '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain' };

/** Local files go through a small local server, because browsers block modules and fetch on file:// pages. */
export async function open(target, root, asFile) {
  if (/^[a-z]+:/i.test(target) && !/^[a-z]:[\\/]/i.test(target)) return { url: toUrl(target), stop() {} };
  let path = resolve(target);
  if (!existsSync(path)) return { url: toUrl(target), stop() {} };
  if (statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!existsSync(path)) throw new Error(`There is no index.html in ${target}.`);
  if (asFile) return { url: pathToFileURL(path).href, file: path, stop() {} };
  const base = resolve(root ?? dirname(path)); const real = realpathSync(base); let host;
  // A page may run scripts from other people. It gets the site's files, but no hidden ones such as .env or .git, and nothing outside the folder.
  const server = createServer((req, res) => {
    const refuse = (status) => { if (res.headersSent) res.destroy(); else res.writeHead(status).end(); };
    try {
      if (req.headers.host !== host) return refuse(403);
      let file = normalize(join(base, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
      if (file !== base && !file.startsWith(base.endsWith(sep) ? base : base + sep)) return refuse(403);
      if (file.slice(base.length).split(sep).some((part) => part.startsWith('.') && part !== '.well-known')) return refuse(403);
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!existsSync(file) && existsSync(`${file}.html`)) file += '.html';
      if (!existsSync(file)) return refuse(404);
      if (!realpathSync(file).startsWith(real.endsWith(sep) ? real : real + sep)) return refuse(403);
      const body = createReadStream(file); body.on('error', () => refuse(404));
      body.once('open', () => { res.writeHead(200, { 'content-type': `${MIME[extname(file).toLowerCase()] ?? 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-store' }); body.pipe(res); });
    } catch { refuse(400); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); host = `127.0.0.1:${server.address().port}`;
  const rest = path.slice(base.length).split(sep).filter(Boolean).map(encodeURIComponent).join('/');
  return { url: `http://127.0.0.1:${server.address().port}/${basename(rest) === 'index.html' ? rest.slice(0, -10) : rest}`, file: path, stop() { server.closeAllConnections?.(); server.close(); } };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HEIGHT = { phone: 844, tablet: 1024, desk: 900 };
const heightFor = (w) => (w < 600 ? HEIGHT.phone : w < 1100 ? HEIGHT.tablet : HEIGHT.desk);

/** Waits for entrances to finish, but not for endless loops. */
export const settled = (page, limit = 2500) => page.eval(async (ms) => {
  const end = performance.now() + ms;
  const busy = () => document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity && a.timeline === document.timeline);
  do await new Promise((r) => setTimeout(r, 120)); while (busy() && performance.now() < end);
}, limit);

/** Apps can go quiet between two downloads. Wait until there is something on the page and it stops growing. */
export const appeared = (page, limit = 9000) => page.eval(async (ms) => {
  const end = performance.now() + ms; const size = () => document.body.innerText.trim().length + document.querySelectorAll('body *').length; let last = -1; let same = 0;
  while (performance.now() < end) { const now = size(); const empty = !document.body.innerText.trim() && !document.querySelector('canvas,img,svg,video'); same = now === last && !empty ? same + 1 : 0; if (same >= 3) return true; last = now; await new Promise((r) => setTimeout(r, 150)); }
  return Boolean(document.body.innerText.trim());
}, limit);

/** Folds a long page into side-by-side columns so that it can be read in one picture. */
async function foldedPage(page, width, { positions } = {}) {
  const { cssContentSize: size } = await page.cdp('Page.getLayoutMetrics');
  const vh = heightFor(width); const scale = width < 600 ? 1 : width < 1100 ? 0.6 : 0.5; const shots = [];
  if (positions) {
    for (let i = 0; i < positions; i++) {
      await page.eval((p) => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * p, behavior: 'instant' }), positions === 1 ? 0 : i / (positions - 1));
      await sleep(700);
      shots.push((await page.cdp('Page.captureScreenshot', { format: 'png' }, 45000)).data);
    }
    await page.eval('scrollTo({top:0,behavior:"instant"})');
  } else {
    const longest = width < 600 ? 1700 : Math.round(1700 / scale); const total = Math.min(size.height, longest * 8); const slice = Math.ceil(total / Math.ceil(total / longest));
    for (let y = 0; y < total; y += slice) shots.push((await page.cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y, width, height: Math.min(slice, total - y), scale } }, 45000)).data);
  }
  const data = await page.eval(async ({ shots, scaled, cols }) => {
    const maps = [];
    for (const s of shots) maps.push(await createImageBitmap(new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], { type: 'image/png' })));
    const k = scaled; const w = Math.max(...maps.map((m) => m.width)) * k; const h = Math.max(...maps.map((m) => m.height)) * k; const gap = 16; const perRow = Math.min(cols, maps.length);
    const c = document.createElement('canvas'); c.width = perRow * w + (perRow - 1) * gap; c.height = Math.ceil(maps.length / perRow) * (h + gap) - gap;
    const x = c.getContext('2d'); x.fillStyle = '#8c8c8c'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
    maps.forEach((m, i) => x.drawImage(m, (i % perRow) * (w + gap), Math.floor(i / perRow) * (h + gap), m.width * k, m.height * k));
    return c.toDataURL('image/png').split(',')[1];
  }, { shots, scaled: positions ? scale : 1, cols: positions ? 3 : 8 });
  return { image: Buffer.from(data, 'base64'), covered: positions ? undefined : Math.min(1, (8 * (width < 600 ? 1700 : 1700 / scale)) / size.height), vh };
}

const issue = (level, id, title, places = [], note) => ({ level, id, title, count: places.length || 1, places: places.slice(0, 6), note });
const ready = async (page) => { await page.eval(installHelpers); await page.eval(checks.watchVitals); };

const FONT_FILES = ['*.woff2*', '*.woff*', '*.ttf*', '*.otf*', '*fonts.googleapis.com*', '*api.fontshare.com*'];
const OFFLINE = /ERR_(NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|NETWORK_CHANGED|TIMED_OUT|ADDRESS_UNREACHABLE|CONNECTION_\w+)/;
/** Other people's servers that this computer could not reach. That says nothing about the design. */
const unreachable = (page) => [...new Set([...page.state.requests.values()].filter((r) => OFFLINE.test(r.failed ?? '')).map((r) => new URL(r.url).hostname))].filter((h) => !/^(localhost|127\.)/.test(h));

/** Error and robot-check pages would otherwise be measured as if they were the design. */
const refusal = async (page) => {
  const status = [...page.state.requests.values()].find((r) => r.type === 'Document')?.status ?? 0;
  const seen = await page.eval(() => ({ title: document.title, text: document.body?.innerText.trim().replace(/\s+/g, ' ').slice(0, 700) ?? '' }));
  const words = /access denied|page (?:not found|does not exist)|not found|forbidden|just a moment|attention required|security verification|verify you are human|are you a robot|service unavailable/i.exec(`${seen.title} ${seen.text.length < 600 ? seen.text : ''}`)?.[0];
  return status >= 400 || words ? `This looks like an error or robot-check page${status >= 400 ? ` (status ${status})` : ''}${words ? `: "${words}"` : ''}` : null;
};

/** Why a page stayed empty, in the browser's own words. */
const whyEmpty = (page) => [...[...page.state.requests.values()].filter((r) => r.failed || r.status >= 400).map((r) => `${r.failed ?? r.status} ${r.url}`), ...page.state.console].slice(0, 4).map((l) => `\n    ${l.slice(0, 180)}`).join('');

/** Opens the page. A short network failure gets one more try, so that it does not spoil the pictures. */
async function visit(page, url, opts) {
  if (opts.without?.includes('fonts')) await page.cdp('Network.setBlockedURLs', { urls: FONT_FILES });
  if (opts.without?.includes('webgl')) await page.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `for (const C of [HTMLCanvasElement, globalThis.OffscreenCanvas].filter(Boolean)) { const get = C.prototype.getContext; C.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; }` });
  await page.goto(url);
  if (unreachable(page).length) { await sleep(1500); await page.goto(url); }
  await ready(page);
  return unreachable(page);
}

const plain = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Every font the page asks for, and what was really drawn. */
async function fontsUsed(page) {
  const fonts = [];
  for (const f of await page.eval(checks.facesAsked)) {
    const drawn = (await page.fontsDrawn(`[data-aesthera-face="${f.n}"]`))[0]; if (!drawn?.family) continue;
    const same = drawn.web || /^(system-ui|-apple-system|blinkmacsystemfont|ui-[a-z-]+|serif|sans-serif|monospace|cursive|fantasy)$/i.test(f.family) || plain(drawn.family).includes(plain(f.family)) || plain(f.family).includes(plain(drawn.family));
    fonts.push({ asked: f.family, drawn: drawn.family, web: drawn.web, missing: !same || undefined, at: f.at, chars: f.chars });
  }
  return fonts;
}

/** Photographs the focused control with and without its ring. */
async function ringSeen(page) {
  await page.eval(async () => { let last = NaN; for (let i = 0; i < 20 && scrollY !== last; i++) { last = scrollY; await new Promise((r) => setTimeout(r, 40)); }
    // Browsers scroll until the box shows, not its ring. That is not the page's fault.
    const r = document.activeElement.getBoundingClientRect(); if (r.bottom > innerHeight - 16) scrollBy({ top: r.bottom - innerHeight + 16, behavior: 'instant' }); else if (r.top < 16) scrollBy({ top: r.top - 16, behavior: 'instant' }); });
  const f = await page.eval(checks.focusReport); if (!f?.box) return undefined;
  const { box } = f; const size = await page.eval('[innerWidth, innerHeight, scrollY]'); const room = Math.max(0, box.off) + box.line + 3;
  const x = Math.max(0, box.x - room); const y = Math.max(0, box.y - room);
  const clip = { x, y, width: Math.min(size[0], box.x + box.w + room) - x, height: Math.min(size[1], box.y + box.h + room) - y };
  if (clip.width < 8 || clip.height < 8) return undefined;
  const shot = async () => (await page.cdp('Page.captureScreenshot', { format: 'png', clip: { ...clip, y: clip.y + size[2], scale: 1 } })).data;
  const lit = await shot();
  await page.eval(() => { const css = document.createElement('style'); css.id = 'aesthera-ring'; css.textContent = '*,*::before,*::after{transition:none!important}:focus,:focus-visible{outline-style:none!important;box-shadow:none!important}'; document.head.append(css); });
  const plain = await shot(); await page.eval(() => document.getElementById('aesthera-ring')?.remove());
  return page.eval(checks.ringShare, { lit, plain, clip, box });
}

/** Walks through the page with the Tab key. */
async function keyboard(page) {
  const issues = []; const count = await page.eval(checks.focusPrepare); const stops = []; let stuck = 0;
  for (let i = 0; i < Math.min(30, count + 1); i++) {
    await page.press('Tab', 'Tab', 9);
    const f = await page.eval(checks.focusReport);
    if (!f) break;
    if (stops.length && f.n === stops.at(-1).n && f.n >= 0) { if (++stuck >= 2) break; } else { stuck = 0; if (stops.some((s) => s.n === f.n && f.n >= 0)) break; stops.push(f); if (f.risk && stops.filter((s) => s.share !== undefined).length < 10) f.share = await ringSeen(page); }
  }
  const dim = stops.filter((s) => !s.visible && !s.unseen); const lost = stops.filter((s) => s.unseen);
  if (count && !stops.length) issues.push(issue('blocker', 'keyboard', 'The Tab key reaches nothing on this page'));
  if (stuck >= 2) issues.push(issue('blocker', 'keyboard-trap', 'The keyboard gets stuck on one control', [stops.at(-1)]));
  if (dim.length) issues.push(issue('blocker', 'focus', 'Nothing shows where the keyboard is', dim));
  const cut = stops.filter((s) => s.share < 0.7).map((s) => ({ at: s.at, text: s.text, detail: `${Math.round(s.share * 100)}% of the ring shows` }));
  if (cut.length) issues.push(issue(stops.some((s) => s.share < 0.1) ? 'blocker' : 'fix', 'focus-cut', 'Something covers or cuts off the ring that shows where the keyboard is', cut));
  if (lost.length) issues.push(issue('fix', 'focus-hidden', 'The keyboard lands on things that cannot be seen', lost));
  return { issues, stops: stops.length };
}

/** Only the layout, at sizes that people rarely look at: a small phone, between tablet and desktop, a low laptop window, a big screen. */
const EDGES = [[320, 640], [900, 700], [1280, 620], [1920, 900]];
/** Holds the first scripts back, as a slow connection does. A page that jumps when they arrive looks perfect on a fast computer. */
async function lateScripts(page, hold = 600) {
  let until = null; page.on('Fetch.requestPaused', ({ requestId }) => { until ??= Date.now() + hold; setTimeout(() => page.cdp('Fetch.continueRequest', { requestId }).catch(() => {}), Math.max(0, until - Date.now())); });
  await page.cdp('Fetch.enable', { patterns: [{ urlPattern: '*', resourceType: 'Script', requestStage: 'Request' }] });
}

const jumped = (vitals, id, when) => { const shift = Math.round(vitals.cls * 1000) / 1000; return vitals.cls > 0.1 ? [issue('fix', id, `Content jumps while the page loads${when} (shift ${shift}, should be under 0.1)`, Object.values(vitals.moved ?? {}).sort((a, b) => b.by - a.by).map(({ at, text }) => ({ at, text })), 'Usual causes: a late font with other proportions (also when max-width is in "ch"), pictures without a width and height, or content added by a script. Reserve the space.')] : []; };

async function edge(browser, url, [width, height], opts) {
  const page = await browser.newPage();
  try {
    await page.viewport(width, height); await lateScripts(page); await visit(page, url, opts);
    if (!(await appeared(page))) return { width, issues: [] };
    await settled(page); const vitals = await page.eval('({...window.__v})'); const seen = await page.eval(checks.inspect, { phone: width < 600, layoutOnly: true });
    return { width, height: seen.height, issues: [...seen.issues, ...jumped(vitals, 'late-shift', ' on a slow connection')] };
  } finally { await page.close(); }
}

async function measure(browser, url, width, opts) {
  const page = await browser.newPage(); const phone = width < 600; const out = { width, issues: [], shots: {} };
  try {
    await page.viewport(width, heightFor(width));
    await page.media({ 'prefers-color-scheme': opts.dark ? 'dark' : 'light', 'prefers-reduced-motion': opts.without?.includes('motion') ? 'reduce' : 'no-preference' });
    out.unreachable = await visit(page, url, opts);
    if (!(await appeared(page, 9000 + opts.wait))) throw new Error(`Nothing appeared at ${width} px within ${Math.round(9 + opts.wait / 1000)} seconds.${whyEmpty(page)}`);
    const refused = await refusal(page); if (refused) out.issues.push(issue('blocker', 'error-page', refused, [], 'Everything below describes that page. Open the address in an interactive browser, or check it.'));
    const waiting = await page.eval(checks.hiddenText);
    if (opts.waitFor) await page.until(opts.waitFor); if (opts.wait) await sleep(opts.wait);
    await settled(page);
    const vitals = await page.eval('({...window.__v})');
    if (opts.do) { await page.wake(); await page.act(opts.do); await sleep(500); await settled(page); }
    out.shots.first = join(opts.out, `${width}.png`); writeFileSync(out.shots.first, await page.screenshot());
    if (opts.quick) { const f = await foldedPage(page, width); out.shots.page = join(opts.out, `${width}-page.png`); writeFileSync(out.shots.page, f.image); return out; }
    if (!opts.do) { await page.wake(); await settled(page, 1500); }
    const still = await page.eval(checks.hiddenText);
    if (still.veiled.length) out.issues.push(issue('look', 'veiled', 'Text is hidden with visibility: hidden. Fine if something on the page reveals it', still.veiled));
    if (still.count) out.issues.push(issue('blocker', 'never-shown', 'Text stays invisible even after scrolling past it', still.places, page.state.inflight.size || [...page.state.requests.values()].some((r) => r.failed) ? 'Some files were late or failed in this run, which may be the cause. Visitors have bad connections too, so do not make text wait for a file.' : undefined));
    else if (waiting.count >= 6) out.issues.push(issue('look', 'M1', `${waiting.count} pieces of text start invisible and wait for a script or scroll`, waiting.places));

    const seen = await page.eval(checks.inspect, { phone });
    out.issues.push(...seen.issues);
    for (const p of seen.contrast) {
      const level = p.animated ? 'look' : p.ratio < (p.need === 3 ? 2 : 3) ? 'blocker' : 'fix';
      out.issues.push({ level, id: 'contrast', title: `Text contrast is ${p.ratio}:1, needs ${p.need}:1 (${p.ink} on ${p.ground})`, count: p.places.length, places: p.places.slice(0, 4), note: p.animated ? 'It was measured while fading, so check by eye.' : `Nearest colour that passes: ${nudge(p.ink, p.ground, p.need) ?? 'none in this hue'}` });
    }
    for (const t of seen.overPicture) {
      const clip = await page.eval((n) => {
        const el = document.querySelector(`[data-aesthera-n="${n}"]`); el.scrollIntoView({ block: 'center', behavior: 'instant' });
        // Only the letters go, so that a button keeps its own background.
        const css = document.createElement('style'); css.id = 'aesthera-ink'; const at = `[data-aesthera-n="${n}"]`;
        css.textContent = `${at},${at} *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}`; document.head.append(css);
        const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect();
        return { x: Math.max(0, b.left), y: Math.max(0, b.top), width: Math.min(b.width, innerWidth - Math.max(0, b.left)), height: Math.min(b.height, innerHeight) };
      }, t.n);
      if (clip.width > 2 && clip.height > 2) {
        await sleep(50);
        const shot = async () => (await page.cdp('Page.captureScreenshot', { format: 'png', clip: { x: clip.x, y: clip.y + (await page.eval('scrollY')), width: clip.width, height: clip.height, scale: 1 } })).data;
        const image = await shot(); // Letters in a loud colour show which pixels they cover.
        await page.eval((s) => { const css = document.getElementById('aesthera-ink'); css.textContent = css.textContent.replaceAll('fill-color:transparent', `fill-color:${s}`); }, t.rgb[1] > 128 ? '#f0f' : '#0f0'); const marked = await shot();
        const got = await page.eval(checks.pixelContrast, { image, marked, rgb: t.rgb, fade: t.fade, need: t.need });
        if (got.failing > 0.12) { const e = out.issues.find((i) => i.id === 'contrast-picture'); const level = got.failing > 0.5 && got.low < t.need * 0.66 ? 'blocker' : 'fix'; const place = { at: t.at, text: t.text, y: t.y, detail: `${got.low}:1 at its weakest, needs ${t.need}:1; ${Math.round(got.failing * 100)}% of the letters` }; if (!e) out.issues.push(issue(level, 'contrast-picture', 'Text over a picture or gradient is hard to read', [place])); else { e.count++; if (level === 'blocker') e.level = level; if (e.places.length < 6) e.places.push(place); } }
      }
      await page.eval((n) => { document.getElementById('aesthera-ink')?.remove(); document.querySelector(`[data-aesthera-n="${n}"]`)?.removeAttribute('data-aesthera-n'); }, t.n);
    }
    await page.eval('scrollTo({top:0,behavior:"instant"})'); await sleep(200);
    const folded = await foldedPage(page, width);
    out.shots.page = join(opts.out, `${width}-page.png`); writeFileSync(out.shots.page, folded.image);
    if (folded.covered < 1) out.note = `The page picture covers the first ${Math.round(folded.covered * 100)}%.`;
    if (opts.full) { out.shots.full = join(opts.out, `${width}-full.png`); writeFileSync(out.shots.full, await page.screenshot({ full: true })); }
    if (opts.steps) { out.shots.scroll = join(opts.out, `${width}-scroll.png`); writeFileSync(out.shots.scroll, (await foldedPage(page, width, { positions: opts.steps })).image); }
    out.facts = { height: seen.height, textMeasured: seen.measured, textNotMeasured: seen.unmeasured, overPictures: seen.overPicture.length, lcp: vitals.lcp, lcpAt: vitals.lcpAt, cls: Math.round(vitals.cls * 1000) / 1000 };
    out.issues.push(...jumped(vitals, 'layout-shift', ''));
    out.fonts = await fontsUsed(page);
    if (!opts.without?.includes('fonts') && !out.unreachable.length) for (const f of out.fonts.filter((x) => x.missing)) out.issues.push(issue('fix', 'font-missing', `The font "${f.asked}" did not load. This computer drew ${f.drawn} instead`, [{ at: f.at, text: `${f.chars} characters use it` }]));
    if (opts.deep || opts.tab) { const k = await keyboard(page); out.issues.push(...k.issues); out.stops = k.stops; }
    if (opts.deep) Object.assign(out, await deep(page, url, opts));
  } finally { await page.close(); }
  return out;
}

/** Checks that only need doing once, at the widest size. */
async function deep(page, url, opts) {
  const issues = []; const reqs = [...page.state.requests.values()];
  // Weight
  const dev = reqs.some((r) => /\/@vite\/client|webpack-hmr|\/_next\/static\/(development|webpack)|\/@react-refresh/.test(r.url));
  const kb = (list) => Math.round(list.reduce((s, r) => s + r.bytes, 0) / 1024); const total = kb(reqs);
  const byType = Object.fromEntries(['Document', 'Stylesheet', 'Script', 'Font', 'Image', 'Media', 'Fetch', 'XHR', 'Other'].map((t) => [t.toLowerCase(), kb(reqs.filter((r) => r.type === t))]).filter(([, v]) => v));
  const weight = { total, requests: reqs.length, ...byType, development: dev || undefined };
  if (!dev && total > 1600) issues.push(issue(total > 4000 ? 'fix' : 'look', 'weight', `The page downloads ${(total / 1024).toFixed(1)} MB`, reqs.sort((a, b) => b.bytes - a.bytes).slice(0, 4).map((r) => ({ at: r.url.split('/').pop().slice(0, 60) || r.url, text: `${Math.round(r.bytes / 1024)} KB` }))));
  const failed = reqs.filter((r) => (r.status >= 400 || r.failed) && !OFFLINE.test(r.failed ?? '') && !(opts.without?.includes('fonts') && r.failed) && !/favicon\.ico/.test(r.url));
  if (failed.length) issues.push(issue('fix', 'failed-requests', 'Files failed to load', failed.map((r) => ({ at: r.url.slice(0, 110), text: String(r.failed ?? r.status) }))));
  const errors = [...new Set(page.state.console)].filter((e) => !/favicon/.test(e) && !(opts.without?.includes('webgl') && /webgl/i.test(e)));
  if (errors.length) issues.push(issue('fix', 'console', 'The browser reported errors', errors.map((e) => ({ at: 'console', text: e.slice(0, 200) }))));

  const dna = await page.eval(readDna); await page.eval('scrollTo({top:0,behavior:"instant"})');
  const worn = load('fonts').items.filter((f) => f.use === 'worn').map((f) => f.name);
  const tells = await page.eval(checks.renderedTells, { worn });
  tells.push(...looksFromDna(dna, tells));
  const words = await page.eval(() => window.__a.texts().map((t) => t.own).join('\n'));
  for (const [id, re] of Object.entries(phrases)) { const m = words.match(re); if (m) tells.push({ id, sample: m[0].replace(/\s+/g, ' ').slice(0, 80), count: m.length }); }
  const scenes = dna.motion.canvases.filter((c) => c.share > 0.05);
  if (scenes.length) issues.push(issue('look', 'canvas', 'A drawn scene (canvas) was photographed, but nothing in it was checked', scenes.map((c) => ({ at: 'canvas', text: `${c.w}×${c.h} px` })), 'Look at it yourself: turn it, stop it, and run this again with --without webgl and --without motion.'));
  const moving = await page.eval(checks.movers);
  if (moving.loops.length >= 2) tells.push({ id: 'M3', sample: moving.loops.map((l) => l.at).slice(0, 3).join(', '), count: moving.loops.length });

  return { deepIssues: issues, weight, dna, tells };
}

function looksFromDna(dna, already) {
  const out = []; const has = (id) => already.some((t) => t.id === id);
  const ground = dna.color.painted[0]; const lch = (h) => rgbToOklch(parse(h));
  const face = dna.type.display?.family ?? ''; const kinds = load('fonts').items.find((f) => f.name === face);
  const serif = kinds ? /serif/.test(kinds.category) && !/sans/.test(kinds.category) : /serif|garamond|playfair|times|georgia/i.test(face) && !/sans/i.test(face);
  const colours = [...dna.color.painted, ...dna.color.text].map((c) => ({ ...lch(c.value), share: c.share })); const vivid = colours.filter((c) => c.c > 0.09);
  if (ground) {
    const g = lch(ground.value);
    if (g.l > 0.93 && g.c > 0.006 && g.c < 0.045 && g.h > 55 && g.h < 112 && serif && vivid.some((c) => c.h > 28 && c.h < 58 && c.c < 0.19)) out.push({ id: 'W2', sample: `${ground.value} ground, ${face}`, count: 1 });
    const loud = vivid.filter((c) => c.l > 0.58 && c.c > 0.12);
    if (g.l < 0.21 && loud.length && loud.every((c) => hueGap(c.h, loud[0].h) < 30) && ((loud[0].h > 95 && loud[0].h < 190) || (loud[0].h > 28 && loud[0].h < 75))) out.push({ id: 'W3', sample: `${ground.value} ground with one loud colour`, count: 1 });
  }
  const { radii, boxes, shadows, blurs } = dna.geometry; const top = radii[0];
  if (boxes >= 8 && top && top.value !== '0' && top.value !== 'pill' && top.count / boxes > 0.85) out.push({ id: 'S1', sample: `${top.value} px on ${top.count} of ${boxes} boxes`, count: top.count });
  const pills = radii.find((r) => r.value === 'pill');
  if (boxes >= 6 && pills && pills.count / boxes > 0.7) out.push({ id: 'S2', sample: `${pills.count} of ${boxes} boxes`, count: pills.count });
  if (boxes >= 6 && shadows / boxes > 0.6) out.push({ id: 'S3', sample: `${shadows} of ${boxes} boxes`, count: shadows });
  if (blurs >= 2 && !has('S5')) out.push({ id: 'S5', sample: `${blurs} blurred panels`, count: blurs });
  return out;
}

/** Loads the page as people with other needs get it: less motion, or without scripts. */
async function preferences(browser, url, opts) {
  const page = await browser.newPage(); const issues = [];
  try {
    await page.viewport(390, heightFor(390));
    await page.media({ 'prefers-reduced-motion': 'reduce', 'prefers-color-scheme': opts.dark ? 'dark' : 'light' });
    await visit(page, url, opts); await appeared(page); if (opts.wait) await sleep(opts.wait); await sleep(1200);
    const [a] = [await page.screenshot()]; await sleep(700); const b = await page.screenshot();
    const m = await page.eval(checks.movers);
    if (!a.equals(b)) issues.push(issue('fix', 'reduced-motion', 'Things still move for visitors who asked for less motion', [...m.loops, ...m.film, ...m.canvases]));
    else if (m.loops.length) issues.push(issue('fix', 'reduced-motion', 'Endless animations keep running for visitors who asked for less motion', m.loops));
    await page.wake();
    const hidden = await page.eval(checks.hiddenText);
    if (hidden.count) issues.push(issue('blocker', 'reduced-hidden', 'With less motion, some text never appears', hidden.places));

    const full = await page.eval(() => document.body.innerText.trim().length);
    await page.cdp('Emulation.setScriptExecutionDisabled', { value: true });
    await page.goto(url, { settle: 2500 }); await page.eval(installHelpers);
    const bare = await page.eval(() => document.body.innerText.trim().length); const dark = await page.eval(checks.hiddenText);
    if (full > 200 && bare < full * 0.2) issues.push(issue('look', 'needs-script', 'Without JavaScript the page is nearly empty', [], 'Normal for an app. For a public page, consider rendering the text on the server.'));
    else if (dark.count >= 2) issues.push(issue('fix', 'script-hidden', 'If the script fails, this text stays invisible', dark.places, 'Hide it from the script, not from the stylesheet.'));
  } finally { await page.close(); }
  return issues;
}

const ORDER = { blocker: 0, fix: 1, look: 2 };

export async function render(target, options = {}) {
  const { widths, ...rest } = options; const state = options.do ? 'state' : options.without?.length ? `without-${options.without.join('-')}` : null;
  const opts = { wait: 0, ...rest, widths: widths ?? (options.quick ? [1440] : [390, 768, 1440]), out: options.out ?? join('.aesthera', 'render', ...(state ? [state] : [])) };
  mkdirSync(opts.out, { recursive: true });
  const old = join(opts.out, 'report.json');
  // Pictures from an earlier run at other sizes would be mistaken for new ones.
  if (!opts.quick && existsSync(old)) try { for (const p of Object.values(JSON.parse(readFileSync(old, 'utf8')).shots).flatMap(Object.values)) if (/^\d+(-(page|full|scroll))?\.png$/.test(basename(p))) rmSync(join(opts.out, basename(p)), { force: true }); } catch { /* not one of ours */ }
  const site = await open(target, opts.root, opts.asFile); const browser = await launch(); const started = Date.now();
  try {
    const widest = Math.max(...opts.widths); const narrowest = Math.min(...opts.widths); const results = []; const edges = []; let prefs = []; const failures = [];
    const whole = !opts.quick && !opts.do && !opts.without?.length;
    const jobs = [...opts.widths].sort((a, b) => b - a).map((w) => async () => { results.push(await measure(browser, site.url, w, { ...opts, deep: w === widest && !opts.quick, tab: w === narrowest })); });
    if (whole) jobs.splice(1, 0, async () => { prefs = await preferences(browser, site.url, opts); });
    if (whole && !widths) for (const size of EDGES) jobs.push(async () => { edges.push(await edge(browser, site.url, size, opts)); });
    // Two at a time: more makes pages with 3D scenes compete for the graphics card and time out.
    await Promise.all([0, 1].map(async () => { while (jobs.length) { const job = jobs.shift(); try { await job(); } catch (e) { failures.push(e); } } }));
    if (!results.length) throw failures[0] ?? new Error('Nothing could be measured.');
    results.sort((a, b) => a.width - b.width); const seconds = () => Math.round((Date.now() - started) / 100) / 10;
    const shots = Object.fromEntries(results.map((r) => [r.width, r.shots]));
    if (opts.quick) return { target, quick: true, seconds: seconds(), shots, incomplete: failures.map((e) => e.message) };

    // Pages get shorter as they get wider. One that suddenly grows has usually lost a column.
    const tall = [...results.map((r) => ({ width: r.width, height: r.facts.height, issues: r.issues })), ...edges].filter((r) => r.height).sort((a, b) => a.width - b.width);
    tall.forEach((r, i) => { const least = Math.min(...tall.slice(0, i).map((t) => t.height)); if (i && r.height > least * 1.5 && r.height > 3000) r.issues.push(issue('fix', 'height', `At ${r.width} px the page is ${r.height} px tall, but only ${least} px at a smaller size. A column may have collapsed`)); });

    // The same problem at several widths is one problem.
    const merged = new Map();
    for (const r of [...results, ...edges]) for (const i of r.issues) { const key = i.id + (i.id === 'font-missing' ? i.title : i.id === 'contrast' ? i.title.replace(/is [\d.]+:1, /, '') : ''); const e = merged.get(key); if (e) { if (!e.widths.includes(r.width)) e.widths.push(r.width); if (ORDER[i.level] < ORDER[e.level]) e.level = i.level; if (i.count > e.count) Object.assign(e, { count: i.count, places: i.places, title: i.title }); } else merged.set(key, { ...i, widths: [r.width] }); }
    if (merged.has('layout-shift')) merged.delete('late-shift');
    const main = results.find((r) => r.width === widest); const contractPath = opts.contract ?? findContract(site.file ?? process.cwd());
    const contract = contractPath ? JSON.parse(readFileSync(contractPath, 'utf8')) : null; const owned = new Set((contract?.exceptions ?? []).map((e) => e.id));
    const about = new Map(load('tells').items.map((t) => [t.id, t])); const dedupe = new Map();
    for (const t of main?.tells ?? []) if (!owned.has(t.id) && !(t.id === 'T1' && [contract?.type?.display?.family, contract?.type?.text?.family].includes(t.sample))) dedupe.set(t.id, { ...t, title: about.get(t.id).title, why: about.get(t.id).why, instead: about.get(t.id).instead, weight: about.get(t.id).weight });
    const never = merged.get('never-shown'); const away = [...new Set(results.flatMap((r) => r.unreachable ?? []))];
    if (away.length) merged.set('unreachable', { ...issue('look', 'unreachable', `This computer could not reach ${away.join(', ')}, even on a second try`, [], 'Fonts or files from there are missing in these pictures. If the address is right, the connection is at fault: run this again before judging the type.'), widths: undefined });
    for (const m of merged.values()) m.widths?.sort((a, b) => a - b);
    const issues = [...merged.values(), ...(main?.deepIssues ?? []), ...prefs].filter((i) => !owned.has(i.id) && !(i.id === 'reduced-hidden' && never && never.count >= i.count)).sort((a, b) => ORDER[a.level] - ORDER[b.level]);
    const report = {
      target, checked: new Date().toISOString(), state: opts.do ?? (opts.without?.length ? `without ${opts.without.join(' and ')}` : undefined), seconds: seconds(),
      counts: Object.fromEntries(Object.keys(ORDER).map((l) => [l, issues.filter((i) => i.level === l).length])),
      issues, habits: [...dedupe.values()].sort((a, b) => b.weight - a.weight),
      facts: { weight: main?.weight, fonts: main?.fonts?.map(({ asked, drawn, web, missing }) => ({ asked, drawn, web, missing })), keyboardStops: main?.stops, keyboardStopsPhone: results[0].stops, layoutAlsoAt: edges.map((e) => e.width).sort((a, b) => a - b), widths: Object.fromEntries(results.map((r) => [r.width, r.facts])) },
      dna: main?.dna, shots,
      incomplete: failures.map((e) => e.message), notes: results.map((r) => r.note).filter(Boolean),
    };
    writeFileSync(join(opts.out, 'report.json'), JSON.stringify(report, null, 1) + '\n');
    return report;
  } finally { await browser.close(); site.stop(); }
}

export async function dna(target, { width = 1440, out, wait = 0 } = {}) {
  const site = await open(target); const browser = await launch();
  try {
    const page = await browser.newPage(); await page.viewport(width, heightFor(width)); await page.goto(site.url, { settle: 9000 }); await page.eval(installHelpers); await appeared(page, 9000 + wait);
    const refused = await refusal(page); if (wait) await sleep(wait);
    await settled(page); await page.wake();
    const result = await page.eval(readDna); const drawn = await page.fontsDrawn('h1').catch(() => []);
    result.type.drawn = drawn.slice(0, 2);
    result.weightKB = Math.round([...page.state.requests.values()].reduce((s, r) => s + r.bytes, 0) / 1024);
    result.loading = page.state.inflight.size; result.refused = refused;
    if (out) { mkdirSync(dirname(resolve(out)), { recursive: true }); writeFileSync(out, await page.screenshot()); }
    return result;
  } finally { await browser.close(); site.stop(); }
}
