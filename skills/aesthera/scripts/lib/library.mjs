// Searching and re-checking the knowledge library.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SETS = ['styles', 'fonts', 'references', 'components', 'trends', 'moves', 'platform', 'sources', 'tells'];
const pathOf = (set) => fileURLToPath(new URL(`../../knowledge/data/${set}.json`, import.meta.url));
export const load = (set) => JSON.parse(readFileSync(pathOf(set), 'utf8'));

const ALIAS = { axis: 'axes', script: 'scripts', framework: 'frameworks', style: 'styles', license: 'licence', language: 'languages', licensekind: 'licenceKind', type: 'kind' };
// Words people use, mapped to words the library uses.
const SAME = {
  food: ['restaurant', 'hospitality', 'ecommerce'], bakery: ['food', 'restaurant', 'shop'], cake: ['food', 'bakery', 'shop'], cafe: ['food', 'restaurant', 'hospitality'], restaurant: ['food', 'hospitality'], bar: ['food', 'hospitality'],
  health: ['healthcare', 'medical'], careful: ['precise', 'sober', 'exact'], archivist: ['archives', 'archive', 'libraries', 'old'], patient: ['calm', 'quiet'], honest: ['plain', 'straightforward'], official: ['civic', 'formal', 'legal'], engraved: ['carved', 'flared', 'inscriptional'], quiet: ['calm', 'gentle', 'restrained'], gentle: ['calm', 'soft', 'quiet'],
  retail: ['ecommerce', 'shop'], shops: ['ecommerce', 'retail'], shopping: ['ecommerce'], stores: ['ecommerce'], software: ['saas'], app: ['saas'], bicycle: ['ecommerce', 'configurator'], bike: ['bicycle', 'ecommerce', 'configurator'], '3d': ['webgl', 'three.js'], webgl: ['3d', 'three.js'], 'three.js': ['webgl', '3d'], configurator: ['3d', 'turntable'], developer: ['devtools'], developers: ['devtools'], studios: ['agency'], agencies: ['agency'], publishing: ['media'], charity: ['government'], places: ['food', 'hospitality'], events: ['food', 'hospitality'],
  warehouse: ['operate', 'dense', 'industrial', 'practical'], operations: ['operate', 'dense', 'practical'], internal: ['operate', 'dense', 'practical'], admin: ['operate', 'dense', 'dashboard', 'practical'], tool: ['operate', 'practical'], backoffice: ['operate', 'dense'],
  numbers: ['tabular'], number: ['tabular'], figures: ['tabular'], digits: ['tabular'], table: ['tabular'], tables: ['tabular'], finance: ['tabular', 'forms'],
  shop: ['ecommerce', 'retail'], store: ['ecommerce', 'retail'], clinic: ['healthcare', 'health'], medical: ['healthcare', 'health'], hospital: ['healthcare', 'health'],
  bank: ['finance'], fintech: ['finance'], money: ['finance'], agency: ['studio', 'studios'], studio: ['agency'], school: ['education'], learning: ['education'],
  news: ['media', 'editorial'], magazine: ['media', 'editorial'], animation: ['motion'], animated: ['motion'], license: ['licence'], color: ['colour'], gray: ['grey'],
  dashboard: ['data', 'operate'], government: ['service'], brutalist: ['brutalism'], minimal: ['minimalism', 'minimalist'], minimalist: ['minimalism'], futuristic: ['futurist'],
  industrial: ['factory', 'machine', 'signage', 'engineering', 'engineered', 'hardware', 'transport'], sturdy: ['solid', 'strong', 'heavy', 'robust', 'stout'],
  elegant: ['refined', 'graceful', 'delicate', 'fashion'], luxury: ['fashion', 'refined', 'elegant'], playful: ['fun', 'quirky', 'cheerful', 'bouncy', 'odd'],
  technical: ['engineering', 'precise', 'engineered', 'software'], warm: ['friendly', 'soft', 'humanist'], friendly: ['warm', 'sociable', 'soft'], serious: ['sober', 'formal', 'authority'],
  calm: ['quiet', 'gentle', 'hours'], bold: ['loud', 'heavy', 'strong', 'poster'], loud: ['bold', 'heavy', 'poster'], vintage: ['historic', 'old', 'revival', 'antique'], historic: ['old', 'revival', 'antique'],
  shader: ['shaders'], particles: ['shader', 'webgl'], monospace: ['mono'], handwritten: ['handwriting', 'scribble'], unstyled: ['accessible'],
};

const words = (v) => String(v ?? '').toLowerCase().normalize('NFKD').split(/[^\p{L}\p{N}.]+/u).filter(Boolean);
const flat = (v) => (v && typeof v === 'object' ? Object.values(v).map(flat).join(' ') : String(v ?? ''));

const WEIGHT = { mood: 6, type: 0.4, build: 0.4, faces: 0.4, motion: 0.4, layout: 0.4, components: 0.4, color: 1.5, look: 1.5, id: 6, name: 6, title: 6, industry: 5, category: 4, group: 3, kind: 4, role: 3, feels: 4, good: 3, suits: 4, where: 4, job: 3, verbs: 5, styles: 4, essence: 3, status: 3, use: 2, frameworks: 3, does: 2 };
const SKIP = new Set(['checked', 'url', 'docs', 'repo', 'install', 'version', 'released', 'peer', 'cliche', 'avoid', 'watch', 'caution', 'measured', 'licence', 'pair', 'mixes', 'refs', 'file', 'play', 'seen']);

/** A small repeatable number from a string, so equal matches come in a different order per project. */
function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function search(set, query, { filters = {}, limit = 5, seed } = {}) {
  let { items } = load(set);
  for (const [rawKey, want] of Object.entries(filters)) {
    let key = ALIAS[rawKey.toLowerCase()] ?? rawKey;
    if (key === 'industry' && !items.some((i) => key in i)) { query = [...query, want]; continue; } // this set describes fields in words
    if (key === 'scripts' && items.some((i) => i.languages?.includes(String(want).toLowerCase()))) key = 'languages';
    if (!items.some((i) => key in i)) {
      const keys = [...new Set(items.flatMap(Object.keys))].filter((k) => !SKIP.has(k));
      throw new Error(`${set} has no field "${rawKey}". Try: ${keys.join(', ')}.`);
    }
    const wants = String(want).toLowerCase().split(',').flatMap((w) => [w, ...(SAME[w] ?? [])]);
    const before = items;
    items = items.filter((i) => { const have = [i[key]].flat().map((v) => String(v).toLowerCase()); return wants.some((w) => have.some((h) => h === w || h.split(/[\s-]+/).includes(w))); });
    if (!items.length) throw new Error(`Nothing in ${set} has ${rawKey} "${want}". Values in use: ${[...new Set(before.flatMap((i) => [i[key]].flat()))].filter(Boolean).slice(0, 40).join(', ')}.`);
  }
  const terms = query.flatMap(words).filter((w) => w.length > 1);
  const matched = new Set();
  const scored = items.map((item) => {
    let score = 0; let hits = 0; let top = 0;
    for (const term of terms) {
      const forms = [[term, 1], ...(SAME[term] ?? []).map((s) => [s, 0.8])];
      let best = 0;
      for (const [key, value] of Object.entries(item)) {
        if (SKIP.has(key)) continue;
        const have = words(flat(value)); const w = WEIGHT[key] ?? 1;
        for (const [form, share] of forms) {
          const stem = form.length > 4 ? form.replace(/(ies|ing|ed|es|s|ly|y)$/, '') : form;
          if (have.includes(form)) best = Math.max(best, w * share);
          else if (stem.length >= 4 && have.some((h) => h.startsWith(stem))) best = Math.max(best, w * share * 0.7);
        }
      }
      if (best) { hits++; if (best >= 1) matched.add(term); }
      score += best; top = Math.max(top, best);
    }
    if (terms.length) score *= 0.5 + hits / terms.length;
    if (seed) score += seeded(seed + (item.id ?? item.name)) * 1.5 * (terms.length ? Math.min(1, score) : 1);
    return { item, score, hits, top };
  }).filter((r) => !terms.length || r.score > 0.4);
  scored.sort((a, b) => b.score - a.score);
  // A chance word in a long entry is not a match when others fit much better.
  if (terms.length) while (scored.length > 1 && scored.at(-1).score < Math.max(1, scored[0].score * 0.2)) scored.pop();
  const results = scored.slice(0, limit).map((r) => r.item);
  // With a filter, a thin word match still leaves useful candidates. Offer them, but say so.
  const also = Object.keys(filters).length && results.length < limit
    ? items.filter((i) => !results.includes(i)).sort((a, b) => seeded(terms.join() + (seed ?? '') + (a.id ?? a.name)) - seeded(terms.join() + (seed ?? '') + (b.id ?? b.name))).slice(0, limit - results.length) : [];
  // Half of the words, or fewer, means that the best entry is only a distant relative.
  return { total: scored.length, results, also, unmatched: terms.filter((t) => !matched.has(t)), weak: terms.length > 1 && scored.length > 0 && (scored[0].hits < terms.length / 2 || (scored[0].hits === terms.length / 2 && scored[0].top < 4)) };
}

const skillFile = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url)).replaceAll('\\', '/');
const line = (label, value) => (value && value.length !== 0 ? `   ${label}: ${Array.isArray(value) ? value.join(', ') : value}` : null);
const FORMAT = {
  styles: (i) => [`${i.name}  [${i.id}, ${i.group}]  ${i.essence}`, line('mood', i.mood), line('look', i.look), line('type', i.type), line('faces to consider', i.faces), line('colour', i.color), line('layout', i.layout), line('parts', i.components), line('motion', i.motion), line('suits', i.suits), line('avoid when', i.avoid), line('build', i.build), line('lazy version', i.cliche), line('seen at', i.refs), line('mixes with', i.mixes)],
  fonts: (i) => [`${i.name}  [${i.source}, ${i.use}${i.rank ? `, rank ${i.rank}` : ''}]  ${i.feels}`, line('role', i.role), line('good for', i.good), line('figures', i.figures), line('pair with', i.pair), line('every letter tested for', i.languages), line('money signs', i.signs && [...i.signs].join(' ')), line('axes', i.axes), line('scripts', i.scripts), line('licence', i.licence), line('page', i.url)],
  references: (i) => [`${i.name}  ${i.url}  [${i.id}; ${i.industry.join(', ')}; ${i.surface}]`, line('does', i.does), line('learn', i.learn), line('watch out', i.watch), line('styles', i.styles), line('measured', JSON.stringify(i.measured)), line('seen on', i.checked)],
  components: (i) => [`${i.name}  [${i.category}; ${i.frameworks.join(', ')}]  ${i.does}`, line('licence', `${i.licence}${i.licenceKind === 'open' ? '' : `  << ${i.licenceKind.toUpperCase()}: tell the person`}`), line('install', i.install), line('version', i.version && `${i.version}, released ${i.released}`), line('needs', i.peer), line('cost', i.cost), line('caution', i.caution), line('docs', i.docs), line('code', i.repo), line('checked', i.checked)],
  trends: (i) => [`${i.name}  [${i.id}, ${i.status}]  ${i.what}`, line('looks like', i.looks), line('why now', i.why), line('use when', i.use), line('avoid when', i.avoid), line('build', i.how), line('tools', i.tech), line('seen at', i.refs), line('care', i.care), line('observed', i.checked)],
  moves: (i) => [`${i.name}  [${i.id}, ${i.level}]  ${i.job}`, line('code', skillFile(i.file)), line('use for', i.use), line('avoid when', i.avoid), line('verbs', i.verbs), line('feels', i.feels), line('where', i.where), line('built with', i.needs), line('see it move', `film ${skillFile(i.file)}${i.play ? ` --on "${i.play}"` : ''}`), line('seen at', i.seen), line('filmed on', i.checked)],
  platform: (i) => [`${i.name}  [${i.baseline}${i.since ? ` since ${i.since}` : ''}; ${i.use}]  ${i.advice}`, line('support', i.url), line('checked', i.checked)],
  sources: (i) => [`${i.name}  ${i.url}  [${i.kind}]  ${i.use}`, line('note', i.caution)],
  tells: (i) => [`${i.id} ${i.title}  [${i.group}, weight ${i.weight}]`, line('why', i.why), line('instead', i.instead), line('fine when', i.ok)],
};
const SHORT = { styles: 5, fonts: 6, references: 4, components: 9, trends: 5, moves: 4, platform: 2, sources: 2, tells: 4 };

export function print(set, results, { full = false } = {}) {
  return results.map((item) => {
    const lines = FORMAT[set](item).filter(Boolean);
    return (full ? lines : lines.slice(0, SHORT[set])).join('\n');
  }).join('\n\n');
}

const today = () => new Date().toISOString().slice(0, 10);
async function pool(jobs, size, run) {
  const out = []; let next = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (next < jobs.length) { const i = next++; out[i] = await run(jobs[i]); } }));
  return out;
}

/** "blocked" means the site answers but refuses scripts; that is not evidence that it is gone. */
export async function checkUrl(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0 (link check)', accept: 'text/html,*/*' } });
      await res.body?.cancel().catch(() => {});
      if (res.ok) return { state: 'ok', status: res.status, moved: new URL(res.url).hostname.replace(/^www\./, '') !== new URL(url).hostname.replace(/^www\./, '') ? res.url : undefined };
      if (method === 'GET') return { state: [401, 403, 405, 406, 429, 503, 999].includes(res.status) ? 'blocked' : 'dead', status: res.status };
    } catch (e) {
      if (method === 'GET') return { state: 'unreachable', status: e.cause?.code ?? e.name };
    }
  }
}

export async function verify(sets, { write = false, olderThan = 0, log = console.log } = {}) {
  const totals = { ok: 0, blocked: 0, dead: 0, unreachable: 0, changed: 0 };
  for (const set of sets) {
    const data = load(set);
    const due = data.items.filter((i) => (i.url || i.docs) && (Date.now() - Date.parse(i.checked ?? 0)) / 864e5 >= olderThan);
    if (!due.length) continue;
    log(`\n${set}: checking ${due.length}`);
    await pool(due, 10, async (item) => {
      const links = [item.url, item.docs, item.repo].filter(Boolean);
      const seen = await Promise.all(links.map(checkUrl));
      const notes = [];
      let worst = 'ok';
      seen.forEach((r, n) => {
        if (r.state !== 'ok') { notes.push(`${r.state} (${r.status}) ${links[n]}`); if (worst === 'ok' || r.state === 'dead') worst = r.state; }
        else if (r.moved) notes.push(`now at ${r.moved}`);
      });
      if (item.npm) {
        try {
          const pkg = await (await fetch(`https://registry.npmjs.org/${item.npm.replace('/', '%2f')}`, { signal: AbortSignal.timeout(20000) })).json();
          const latest = pkg['dist-tags'].latest; const meta = pkg.versions[latest];
          const licence = typeof meta.license === 'object' ? meta.license.type : meta.license;
          if (latest !== item.version) { notes.push(`version ${item.version} is now ${latest}`); totals.changed++; }
          if (licence && item.npmLicence && licence !== item.npmLicence) notes.push(`LICENCE CHANGED from ${item.npmLicence} to ${licence}: read it before use`);
          if (meta.deprecated) notes.push(`DEPRECATED: ${meta.deprecated}`);
          if (write) {
            Object.assign(item, { version: latest, released: pkg.time[latest].slice(0, 10), npmLicence: licence });
            const peer = Object.entries(meta.peerDependencies ?? {}).filter(([k]) => /^(react|three|vue|svelte|@react-three\/fiber)$/.test(k)).map((p) => p.join('@')).join(',');
            if (peer) item.peer = peer;
          }
        } catch (e) { notes.push(`npm not checked (${e.name})`); }
      }
      totals[worst]++;
      if (write && worst === 'ok') item.checked = today();
      if (notes.length) log(`  ${item.name ?? item.id}: ${notes.join('; ')}`);
    });
    if (write) writeFileSync(pathOf(set), JSON.stringify(data, null, 1) + '\n');
  }
  return totals;
}
