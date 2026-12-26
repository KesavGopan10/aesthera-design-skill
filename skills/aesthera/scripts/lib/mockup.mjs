// Puts mock-ups beside each other and beside the page they would replace, so that a person can choose before anything is built.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { launch } from './browser.mjs';
import { groupMoves, watch } from './film.mjs';
import { appeared, open, settled } from './render.mjs';

const PICTURE = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const html = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Runs in the page: what a visitor gets from the first screen without doing anything. */
function firstScreen() {
  const seen = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight * 0.98 && r.right > 0 && r.left < innerWidth && s.visibility !== 'hidden' && s.opacity !== '0'; };
  const texts = [...document.querySelectorAll('body *')].filter((el) => !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE)$/.test(el.tagName) && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && seen(el));
  const sizes = texts.map((el) => ({ size: parseFloat(getComputedStyle(el).fontSize), n: el.textContent.trim().length })).sort((a, b) => a.size - b.size);
  const total = sizes.reduce((s, x) => s + x.n, 0); let run = 0; const body = sizes.find((x) => (run += x.n) >= total / 2)?.size ?? 16;
  return {
    title: document.title.trim(), idea: document.querySelector('meta[name=description]')?.content.trim() ?? '',
    texts: texts.length, actions: [...document.querySelectorAll('a[href],button,input,select,textarea,[role=button],[role=tab]')].filter(seen).length,
    contrast: Math.round(((sizes.at(-1)?.size ?? body) / body) * 10) / 10, wide: document.documentElement.scrollWidth > innerWidth + 1,
  };
}

/** Runs in the page: how colourful a picture is (Hasler and Süsstrunk), how much of it is coloured, and where its shapes stand. */
async function readPicture({ data, type }) {
  const m = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type }));
  const at = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  const p = at(320, 200); const rg = []; const yb = []; let coloured = 0;
  for (let i = 0; i < p.length; i += 4) { const [r, g, b] = [p[i], p[i + 1], p[i + 2]]; rg.push(r - g); yb.push((r + g) / 2 - b); if (Math.max(r, g, b) - Math.min(r, g, b) > 40) coloured++; }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length; const sd = (a) => { const k = mean(a); return Math.sqrt(mean(a.map((v) => (v - k) ** 2))); };
  const W = 96; const H = 60; const q = at(W, H); const light = (x, y) => { const i = (y * W + x) * 4; return 0.3 * q[i] + 0.59 * q[i + 1] + 0.11 * q[i + 2]; }; const cell = Array(24 * 15).fill(0);
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) cell[Math.floor(y / 4) * 24 + Math.floor(x / 4)] += Math.min(40, Math.abs(light(x + 1, y) - light(x, y)) + Math.abs(light(x, y + 1) - light(x, y)));
  return { colour: Math.round(Math.hypot(sd(rg), sd(yb)) + 0.3 * Math.hypot(mean(rg), mean(yb))), coloured: Math.round((coloured / (p.length / 4)) * 100), shapes: cell.map(Math.round), w: m.width, h: m.height };
}

/** 1 means that shapes stand in the same places, whatever their colours are. */
export function alike(a, b) {
  const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length; const [ma, mb] = [mean(a), mean(b)]; let ab = 0; let aa = 0; let bb = 0;
  for (let i = 0; i < a.length; i++) { ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) ** 2; bb += (b[i] - mb) ** 2; }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

/** What the new page lost against the old one. A redesign that gives less of everything is not an improvement. */
export function poorer(now, then) {
  const out = []; const less = (k, share) => then[k] !== undefined && now[k] < then[k] * share;
  if (then.colour >= 12 && less('colour', 0.6)) out.push(`PLAINER  Colour strength ${now.colour}, before ${then.colour}.`);
  if (then.contrast >= 1.8 && less('contrast', 0.75)) out.push(`FLATTER  The largest words are ${now.contrast} times the body text, before ${then.contrast} times.`);
  if (then.actions >= 6 && less('actions', 0.6)) out.push(`EMPTIER  ${now.actions} things to use on the first screen, before ${then.actions}.`);
  if (then.texts >= 12 && less('texts', 0.55)) out.push(`EMPTIER  ${now.texts} pieces of text on the first screen, before ${then.texts}.`);
  if (then.moves >= 2 && now.moves < then.moves / 3) out.push(`STILLER  ${now.moves ? `${now.moves} kinds of` : 'No'} movement on arrival, before ${then.moves}.`);
  return out;
}

async function look(browser, target, root) {
  const file = resolve(target); const type = existsSync(file) && PICTURE[extname(file).toLowerCase()];
  const page = await browser.newPage();
  try {
    if (type) { const data = readFileSync(file).toString('base64'); return { picture: true, title: '', idea: '', desktop: Buffer.from(data, 'base64'), type, facts: await page.eval(readPicture, { data, type }) }; }
    const site = await open(target, root);
    try {
      await page.viewport(1440, 900); await page.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(${watch})(); window.__film.from = 0;` });
      await page.goto(site.url, { settle: 7000 }); await appeared(page, 6000); await settled(page, 3000);
      const facts = await page.eval(firstScreen); const r = await page.eval('window.__film?.report()'); const moves = groupMoves(r?.moves ?? []);
      // Ten cards that arrive alike are one kind of movement, whatever they are called.
      facts.moves = new Set(moves.map((m) => [m.name ?? m.props.join(), m.ms, m.loops].join('|'))).size + (r?.scripted.length ? 1 : 0) + (r?.canvas ?? 0); facts.moving = moves.slice(0, 4).map((m) => m.at); facts.errors = page.state.console.slice(0, 2);
      const desktop = await page.screenshot(); Object.assign(facts, await page.eval(readPicture, { data: desktop.toString('base64'), type: 'image/png' }));
      await page.viewport(390, 844); await page.goto(site.url, { settle: 5000 }); await settled(page, 3000); const wide = await page.eval('document.documentElement.scrollWidth > innerWidth + 1');
      return { title: facts.title, idea: facts.idea, type: 'image/png', desktop, phone: await page.screenshot(), facts: { ...facts, wide } };
    } finally { site.stop(); }
  } finally { await page.close(); }
}

/** Runs in the page: one labelled sheet, the desktop beside the phone. */
async function sheetOf(rows) {
  const load = async (s) => s && createImageBitmap(new Blob([Uint8Array.from(atob(s.data), (c) => c.charCodeAt(0))], { type: s.type })); const W = 1120; const H = 700; const P = Math.round((H * 390) / 844); const bar = 44; const gap = 22;
  const c = document.createElement('canvas'); c.width = W + gap + P + gap * 2; c.height = rows.length * (H + bar + gap) + gap; const x = c.getContext('2d'); x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.textBaseline = 'middle';
  let y = gap / 2; const fit = (text, room) => { if (x.measureText(text).width <= room) return text; while (text && x.measureText(`${text}…`).width > room) text = text.slice(0, -1); return text ? `${text.trimEnd()}…` : ''; };
  for (const r of rows) {
    x.fillStyle = '#111'; x.font = '700 22px system-ui, sans-serif'; x.fillText(r.label, gap, y + bar / 2); const used = x.measureText(r.label).width; x.font = '17px system-ui, sans-serif'; x.fillText(fit(r.idea, c.width - used - gap * 3), gap + used + 16, y + bar / 2); y += bar;
    for (const [s, px, w] of [[r.desktop, gap, W], [r.phone, gap * 2 + W, P]]) { const m = await load(s); if (!m) continue; const k = Math.min(w / m.width, H / m.height); x.drawImage(m, px, y, m.width * k, m.height * k); }
    y += H + gap;
  }
  return c.toDataURL('image/png').split(',')[1];
}

/** Several mock-ups are a choice. One page beside another is a comparison, and must not write over the choice. */
export async function mockup(files, { before, out, root } = {}) {
  const pair = Boolean(before) && files.length === 1; out ??= join('.aesthera', pair ? 'compare' : 'mockups'); if (/\.(png|jpe?g|webp|html?)$/i.test(out)) throw new Error('--out is a folder here, because several files are written.');
  for (const f of files) if (!existsSync(resolve(f))) throw new Error(`There is no mock-up at ${f}.`);
  mkdirSync(resolve(out), { recursive: true }); const browser = await launch();
  try {
    const [then, ...shown] = await Promise.all([before ? look(browser, before) : null, ...files.map((f) => look(browser, f, root))]);
    const items = shown.map((s, i) => ({ ...s, letter: String.fromCharCode(65 + i), file: files[i] }));
    const save = (name, data) => { writeFileSync(join(resolve(out), name), data); return name; };
    if (then) { then.shot = save(`now${then.picture ? extname(before).toLowerCase() : '.png'}`, then.desktop); if (then.phone) then.phoneShot = save('now-phone.png', then.phone); }
    for (const i of items) { save(`${i.letter.toLowerCase()}.png`, i.desktop); save(`${i.letter.toLowerCase()}-phone.png`, i.phone); }
    const side = (b, type) => b && { data: b.toString('base64'), type }; const page = await browser.newPage();
    const rows = [...(then ? [{ label: pair ? 'Before' : 'Now', idea: pair ? before : 'the page as it is today', desktop: side(then.desktop, then.type), phone: side(then.phone, 'image/png') }] : []), ...items.map((i) => ({ label: pair ? `After  ${i.title}` : `${i.letter}  ${i.title}`, idea: i.idea, desktop: side(i.desktop, 'image/png'), phone: side(i.phone, 'image/png') }))];
    save('sheet.png', Buffer.from(await page.eval(sheetOf, rows), 'base64'));
    save('index.html', chooser(items.map((i) => ({ letter: i.letter, title: i.title, idea: i.idea, src: relative(resolve(out), resolve(i.file)).split(/[\\/]/).map(encodeURIComponent).join('/').replaceAll('%2E%2E', '..') })), then && { shot: then.shot, phone: then.phoneShot }));
    const pairs = []; for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) pairs.push({ a: items[i].letter, b: items[j].letter, share: alike(items[i].facts.shapes, items[j].facts.shapes) });
    return { out, pair, before: then && { ...then.facts, picture: then.picture }, items: items.map((i) => ({ letter: i.letter, title: i.title, idea: i.idea, ...i.facts, lost: then ? poorer(i.facts, then.facts) : [] })), pairs };
  } finally { await browser.close(); }
}

/** A plain page for looking at the mock-ups alive: large, on a phone, again from the start, and beside the current page. */
function chooser(items, now) {
  const tab = (id, name) => `<button type="button" data-show="${id}">${html(name)}</button>`;
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Choose a design</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; height: 100dvh; display: grid; grid-template-rows: auto auto 1fr auto; font: 15px/1.4 system-ui, sans-serif; color: #111; background: #d6d6d6; }
header, footer { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 14px; background: #fff; }
button, input { font: inherit; min-height: 44px; padding: 0 14px; color: inherit; background: #fff; border: 1px solid #767676; border-radius: 6px; }
button { cursor: pointer; } header [data-show] { max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; } button[aria-pressed="true"] { color: #fff; background: #111; border-color: #111; }
:focus-visible { outline: 3px solid #1f5fbf; outline-offset: 2px; }
.tools { display: flex; gap: 8px; margin-left: auto; } footer label { flex: 1 1 340px; display: flex; gap: 10px; align-items: center; } footer input { flex: 1; min-width: 0; }
.stage { min-height: 0; display: grid; place-items: center; padding: 14px; overflow: auto; }
iframe, .stage img { width: 100%; height: 100%; border: 0; background: #fff; } .stage img { object-fit: contain; object-position: top; background: none; } .phone iframe { width: 390px; height: min(844px, 100%); border-radius: 22px; }
.idea { margin: 0; padding: 0 14px 12px; background: #fff; } @media (max-width: 760px) { .tools { margin-left: 0; } }
</style>
<header>${now ? tab('now', 'Now') : ''}${items.map((i) => tab(i.letter, `${i.letter}  ${i.title}`)).join('')}<span class="tools"><button type="button" id="phone" aria-pressed="false">On a phone</button><button type="button" id="again">Play again</button></span></header>
<p class="idea" aria-live="polite"></p>
<main class="stage"></main>
<footer><label>What should change? <input id="wish" placeholder="For example: the colours of A, a larger search box"></label><button type="button" id="copy">Copy my choice</button><span role="status"></span></footer>
<script>
const items = ${JSON.stringify(items).replaceAll('<', '\\u003c')}; const now = ${JSON.stringify(now ?? null)};
const stage = document.querySelector('.stage'); const phone = document.getElementById('phone'); let at = items[0].letter;
function show(id) {
  at = id; const small = phone.getAttribute('aria-pressed') === 'true'; stage.classList.toggle('phone', small);
  for (const b of document.querySelectorAll('[data-show]')) b.setAttribute('aria-pressed', String(b.dataset.show === id));
  const item = items.find((i) => i.letter === id); const el = document.createElement(item ? 'iframe' : 'img');
  if (item) { el.src = item.src; el.title = item.title; } else { el.src = small && now.phone ? now.phone : now.shot; el.alt = 'The page as it is today'; } stage.replaceChildren(el); document.querySelector('.idea').textContent = item ? item.idea : 'The page as it is today.';
}
document.querySelectorAll('[data-show]').forEach((b) => { b.onclick = () => show(b.dataset.show); });
phone.onclick = () => { phone.setAttribute('aria-pressed', String(phone.getAttribute('aria-pressed') !== 'true')); show(at); };
document.getElementById('again').onclick = () => show(at);
document.getElementById('copy').onclick = async () => {
  const wish = document.getElementById('wish').value.trim(); const item = items.find((i) => i.letter === at); const text = (item ? 'I choose ' + item.letter + ' (' + item.title + ').' : 'Keep the current page.') + (wish ? ' Change: ' + wish : ' Build it.');
  try { await navigator.clipboard.writeText(text); document.querySelector('[role=status]').textContent = 'Copied. Paste it in the chat.'; } catch { document.querySelector('[role=status]').textContent = text; }
};
show(at);
</script>
</html>
`;
}
