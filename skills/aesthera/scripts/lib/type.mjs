// Loads real fonts in a real browser to compare them, and to measure what they can do.
import { launch } from './browser.mjs';
import { load } from './library.mjs';

export const LANGUAGES = {
  polish: 'ąćęłńóśźżĄŁŻ', czech: 'řůěťďňŘ', romanian: 'șțăâî', turkish: 'ğışİŞ', vietnamese: 'ạấặệịộưỹđ', greek: 'αβγδξψωΩ', cyrillic: 'бвгджзийфцщюя', ukrainian: 'ґєіїҐЄІЇщюя\u02bc',
};
export const SIGNS = '£€¥₹₴₺₽₩₿';

/** Library entry for a family, or a guess that it is on Google Fonts. */
export const entryFor = (name) => load('fonts').items.find((f) => f.name.toLowerCase() === name.trim().toLowerCase()) ?? { name: name.trim(), source: 'Google Fonts', unlisted: true };

function sheets(e) {
  if (e.source === 'Fontshare') return [`https://api.fontshare.com/v2/css?f[]=${(e.url.split('/').pop() || e.name).toLowerCase().replace(/ /g, '-')}@400,700&display=swap`];
  const f = e.name.replace(/ /g, '+');
  return [`https://fonts.googleapis.com/css2?family=${f}:wght@400;700&display=swap`, `https://fonts.googleapis.com/css2?family=${f}&display=swap`];
}

/** Runs in the page. Adds the first stylesheet that works and waits for the letters to arrive. */
async function bring({ name, urls, letters }) {
  for (const href of urls) {
    const ok = await new Promise((r) => { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, onload: () => r(true), onerror: () => r(false) }); document.head.append(l); setTimeout(() => r(false), 12000); });
    if (!ok) continue;
    const got = await Promise.race([Promise.all([400, 700].map((w) => document.fonts.load(`${w} 40px "${name}"`, letters))), new Promise((r) => setTimeout(() => r([]), 15000))]).catch(() => []);
    if (got.flat().length) return true;
  }
  return false;
}

/** Slow connections get a second try. */
const arrive = async (page, e, letters) => { const job = { name: e.name, urls: sheets(e), letters }; return (await page.eval(bring, job)) || page.eval(bring, job); };

/** Runs in the page. Digit widths, and which characters fall through to another font. */
function gauge({ name, languages, signs }) {
  const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:pre;font-size:100px'; document.body.append(box);
  const width = (text, css) => { const s = document.createElement('span'); s.textContent = text; s.style.cssText = css; box.append(s); return () => s.getBoundingClientRect().width; };
  const face = (back, more = '') => `font-family:"${name}",${back};${more}`;
  const digits = (more) => [...'0123456789'].map((d) => width(d.repeat(8), face('monospace', more)));
  const sets = { plain: digits('font-weight:400;font-variant-numeric:normal'), tab: digits('font-weight:400;font-variant-numeric:tabular-nums'), bold: digits('font-weight:700;font-variant-numeric:tabular-nums') };
  const has = (c) => { const [a, b] = ['monospace', 'serif'].map((k) => width(c.repeat(4), face(k))); return () => Math.abs(a() - b()) < 0.5; };
  const tests = Object.fromEntries(Object.entries(languages).map(([k, v]) => [k, [...v].map((c) => [c, has(c)])])); const money = [...signs].map((c) => [c, has(c)]);
  const read = (l) => l.map((f) => f() / 8); const even = (l) => Math.max(...l) - Math.min(...l) < 0.6;
  const w = Object.fromEntries(Object.entries(sets).map(([k, l]) => [k, read(l)]));
  const out = {
    figures: even(w.plain) ? 'by-default' : even(w.tab) ? 'on-request' : 'uneven', range: [Math.min(...w.tab), Math.max(...w.tab)].map((n) => Math.round(n * 10) / 10), boldSame: even([...w.tab, ...w.bold]),
    missing: Object.fromEntries(Object.entries(tests).map(([k, l]) => [k, l.filter(([, ok]) => !ok()).map(([c]) => c).join('')])), signs: money.filter(([, ok]) => ok()).map(([c]) => c).join(''),
  };
  box.remove(); return out;
}

export async function measureFonts(entries, { onDone } = {}) {
  const browser = await launch(); const out = new Map(); const queue = [...entries];
  try {
    await Promise.all([0, 1, 2].map(async () => {
      const page = await browser.newPage();
      while (queue.length) {
        const e = queue.shift(); await page.cdp('Page.navigate', { url: 'about:blank' });
        try { const letters = Object.values(LANGUAGES).join('') + SIGNS + '0123456789abc'; const ok = await arrive(page, e, letters); out.set(e.name, ok ? await page.eval(gauge, { name: e.name, languages: LANGUAGES, signs: SIGNS }) : null); } catch (err) { out.set(e.name, null); }
        onDone?.(e.name, out.get(e.name));
      }
    }));
  } finally { await browser.close(); }
  return out;
}

/** Runs in the page. One block per family, set in the words that will really be used. */
function drawSheet({ families, lines }) {
  document.body.style.cssText = 'margin:0;padding:40px 48px;background:#fff;color:#161616;width:1100px;box-sizing:border-box';
  for (const f of families) {
    const block = document.createElement('section'); block.style.cssText = 'padding:0 0 28px;margin:0 0 28px;border-bottom:1px solid #bbb';
    const tag = document.createElement('p'); tag.textContent = f; tag.style.cssText = 'font:14px system-ui;margin:0 0 12px;color:#555'; block.append(tag);
    const set = (text, css) => { const p = document.createElement('p'); p.textContent = text; p.style.cssText = `font-family:"${f}",monospace;margin:0 0 10px;${css}`; block.append(p); };
    lines.forEach((l, i) => set(l, i === 0 ? 'font-size:52px;line-height:1.1;font-weight:700' : 'font-size:18px;line-height:1.5;max-width:62ch'));
    const row = document.createElement('div'); row.style.cssText = `display:grid;grid-template-columns:repeat(3,max-content);gap:0 40px;font:16px "${f}",monospace;font-variant-numeric:lining-nums tabular-nums;text-align:end;margin-top:12px`;
    for (const n of ['1,117.40', '28,034.96', '111,111.11', '−1,960.08', '+3,428.75', '888,888.88']) { const s = document.createElement('span'); s.textContent = n; row.append(s); } block.append(row);
    const like = document.createElement('p'); like.textContent = 'Il1 O0 rn m  aäåæ  “quotes” – dash'; like.style.cssText = `font:16px "${f}",monospace;margin:12px 0 0`; block.append(like); document.body.append(block);
  }
}
export async function specimen(names, { lines }) {
  const browser = await launch();
  try {
    const page = await browser.newPage(); await page.viewport(1100, 300, { scale: 2 }); await page.cdp('Page.navigate', { url: 'about:blank' }); const results = [];
    for (const e of names.map(entryFor)) { const ok = await arrive(page, e, Object.values(LANGUAGES).join('') + SIGNS + lines.join('') + '0123456789'); results.push({ name: e.name, unlisted: e.unlisted, licence: e.licence, ...(ok ? await page.eval(gauge, { name: e.name, languages: LANGUAGES, signs: SIGNS }) : { failed: true }) }); }
    await page.eval(drawSheet, { families: results.filter((r) => !r.failed).map((r) => r.name), lines });
    return { results, image: await page.screenshot({ full: true }) };
  } finally { await browser.close(); }
}
