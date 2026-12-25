// Compares a page before and after a redesign: what did visitors, scripts and analytics rely on, and is it still there?
import { launch } from './browser.mjs';
import { open } from './render.mjs';

/** Runs in the page. */
async function inventory() {
  const here = (v) => { try { const u = new URL(v, location.href); return u.origin === location.origin ? u.pathname + u.search + u.hash : u.href; } catch { return v; } };
  const all = (s) => [...document.querySelectorAll(s)]; const set = (l) => [...new Set(l.filter(Boolean))];
  const label = (f) => `${f.tagName.toLowerCase()} name="${f.name}"${f.type && f.type !== f.tagName.toLowerCase() && !/^select/.test(f.type) ? ` type=${f.type}` : ''}${f.required ? ' required' : ''}`;
  let scripts = '';
  for (const s of document.scripts) { if (!s.src) scripts += s.textContent; else if (new URL(s.src).origin === location.origin) scripts += await fetch(s.src).then((r) => r.text()).catch(() => ''); }
  const meta = (s, a = 'content') => document.querySelector(s)?.getAttribute(a);
  return {
    links: set(all('a[href]').map((a) => here(a.getAttribute('href')))),
    forms: set(all('form').map((f) => `${(f.getAttribute('method') ?? 'get').toLowerCase()} ${here(f.getAttribute('action') ?? '')}`)),
    fields: set(all('input[name],select[name],textarea[name]').map(label)),
    ids: set(all('[id]').map((e) => e.id)),
    data: set(all('*').flatMap((e) => [...e.attributes].filter((a) => a.name.startsWith('data-') && !/^data-(aesthera|v-|astro)/.test(a.name)).map((a) => `${a.name}="${a.value.slice(0, 60)}"`))),
    head: set([document.title && `title: ${document.title}`, ...['description', 'robots'].map((n) => meta(`meta[name=${n}]`) && `${n}: ${meta(`meta[name=${n}]`)}`), meta('link[rel=canonical]', 'href') && `canonical: ${meta('link[rel=canonical]', 'href')}`, ...all('meta[property^="og:"]').map((m) => `${m.getAttribute('property')}: ${m.content}`)]),
    figures: set((document.body.innerText.match(/[£$€₹¥]\s?\d[\d,.]*\d|[£$€₹¥]\s?\d|\b\d[\d,.]*\s?(?:%|\+|★|[KkM]\+?)(?![\w])/g) ?? []).map((n) => n.replace(/\s/g, ''))),
    scripts,
  };
}

export async function survive(before, after) {
  const browser = await launch();
  try {
    const [a, b] = await Promise.all([before, after].map(async (target) => {
      const site = await open(target);
      try { const page = await browser.newPage(); await page.viewport(1440, 900); await page.goto(site.url); const out = await page.eval(inventory); await page.close(); return out; } finally { site.stop(); }
    }));
    const out = {};
    for (const kind of ['links', 'forms', 'fields', 'ids', 'data', 'head', 'figures']) {
      // A field is the same field when its name is the same. Other differences are changes, not losses.
      const key = (x) => (kind === 'fields' ? x.match(/name="([^"]*)"/)[1] : x); const [ka, kb] = [a[kind].map(key), b[kind].map(key)];
      const lost = a[kind].filter((x) => !kb.includes(key(x))); const added = b[kind].filter((x) => !ka.includes(key(x)));
      const changed = kind === 'fields' ? a.fields.filter((x) => kb.includes(key(x)) && !b.fields.includes(x)).map((x) => `${x}  is now  ${b.fields.find((y) => key(y) === key(x))}`) : [];
      out[kind] = { before: a[kind].length, kept: a[kind].length - lost.length, lost, added, changed };
    }
    // An id matters when something refers to it.
    const used = (id) => new RegExp(`["'#]${id.replace(/[^\w-]/g, '\\$&')}(?![\\w-])`).test(b.scripts + b.links.join('"') + '"');
    out.ids.broken = out.ids.lost.filter(used);
    return out;
  } finally { await browser.close(); }
}
