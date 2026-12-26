import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SETS, load, print, search } from '../skills/aesthera/scripts/lib/library.mjs';

const all = Object.fromEntries(SETS.map((s) => [s, load(s).items]));
const url = (u) => /^https:\/\/[\w.-]+\.\w+/.test(u);

test('ids are unique in every set', () => { for (const [set, items] of Object.entries(all)) { const keys = items.map((i) => i.id ?? i.name); assert.equal(new Set(keys).size, keys.length, set); } });
test('every outside claim has an address and a date', () => {
  for (const set of ['references', 'fonts', 'platform']) for (const i of all[set]) { assert.ok(url(i.url), `${set}: ${i.name}`); assert.match(i.checked ?? '', /^\d{4}-\d\d-\d\d$/, `${set}: ${i.name}`); }
  for (const i of all.components) { assert.ok(url(i.docs ?? i.repo), i.name); assert.ok(i.licence && ['open', 'check', 'restricted', 'service'].includes(i.licenceKind), i.name); assert.match(i.checked, /^\d{4}-/); }
  for (const i of all.sources) assert.ok(url(i.url), i.name);
});
test('references inside the library lead somewhere', () => {
  const fonts = new Set(all.fonts.map((f) => f.name)); const refs = new Set(all.references.map((r) => r.id)); const styles = new Set(all.styles.map((s) => s.id));
  for (const s of all.styles) { for (const f of s.faces) assert.ok(fonts.has(f), `${s.id}: ${f}`); for (const r of s.refs) assert.ok(refs.has(r), `${s.id}: ${r}`); for (const m of s.mixes) assert.ok(styles.has(m), `${s.id}: ${m}`); }
  for (const r of all.references) for (const s of r.styles) assert.ok(styles.has(s), `${r.id}: ${s}`);
});
test('reference data teaches: what it does, the principle, and the caution', () => { for (const r of all.references) for (const k of ['does', 'learn', 'watch']) assert.ok(r[k]?.length > 15, `${r.id}.${k}`); });
test('search ranks the obvious match first', () => {
  assert.equal(search('components', ['three.js'], {}).results[0].name, 'Three.js'); assert.equal(search('tells', ['newspaper'], {}).results[0].id, 'W4');
  assert.ok(search('references', ['healthcare'], {}).results.length >= 1);
});
test('filters hold and wrong ones explain themselves', () => {
  for (const f of search('fonts', [], { filters: { use: 'fresh', role: 'display' }, limit: 50 }).results) { assert.equal(f.use, 'fresh'); assert.ok(f.role.includes('display')); }
  assert.throws(() => search('fonts', [], { filters: { colour: 'red' } }), /no field "colour"/); assert.throws(() => search('fonts', [], { filters: { use: 'zebra' } }), /Values in use/);
});
test('the project name changes the order, and the same name repeats it', () => {
  const top = (seed) => search('fonts', [], { filters: { role: 'display' }, limit: 6, seed }).results.map((f) => f.name).join();
  assert.equal(top('Kiln'), top('Kiln')); assert.equal(new Set(['Kiln', 'Harbour', 'Ledger', 'Orchard'].map(top)).size, 4);
});
test('every record prints in short and full form', () => { for (const s of SETS) for (const full of [false, true]) { const text = print(s, all[s], { full }); assert.ok(!/undefined|\[object [A-Z]/.test(text), `${s}: ${text.match(/.*(undefined|\[object [A-Z]).*/)?.[0]}`); } });

test('font records say whether numbers line up, and languages are found by name', () => {
  const tabular = search('fonts', ['dashboard'], { filters: { figures: 'tabular', script: 'ukrainian' }, limit: 50 });
  const all = [...tabular.results, ...tabular.also];
  assert.ok(all.some((f) => f.name === 'IBM Plex Sans')); assert.ok(!all.some((f) => f.name === 'Wix Madefor Text' || f.figures.startsWith('uneven')));
  assert.ok(search('fonts', ['calm'], { filters: { industry: 'finance' } }).results.length, 'a field filter works on fonts too');
  assert.ok(search('fonts', ['bakery']).results.length, 'singular and plural match');
});
test('search admits a poor match and names the words it could not place', () => {
  const r = search('references', ['product', 'configurator', 'zeppelin']); assert.ok(r.unmatched.includes('zeppelin'));
  assert.ok(search('styles', ['warehouse', 'zeppelin', 'quokka']).weak); assert.ok(!search('fonts', ['calm']).weak);
  assert.ok(search('references', ['3d'], { filters: { industry: 'shops' } }).results.some((i) => i.id === 'thoemus-configurator'));
});
