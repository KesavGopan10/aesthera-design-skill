import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AXES, compare } from '../skills/aesthera/scripts/lib/axes.mjs';
import { score } from '../skills/aesthera/scripts/lib/score.mjs';

const axes = (o = {}) => ({ opening: 'index', structure: 'grid', type: 'slab', ground: 'mid-tone', accent: 'blue', shape: 'irregular', density: 'dense', motion: 'responsive', imagery: 'product', ...o });
const three = () => [
  { name: 'A', axes: axes() },
  { name: 'B', axes: axes({ opening: 'film', structure: 'bands', type: 'humanist', ground: 'dark-warm', imagery: 'photo', density: 'sparse' }) },
  { name: 'C', axes: axes({ opening: 'tool', structure: 'rail', type: 'mono', ground: 'white', accent: 'red', shape: 'square', imagery: 'data' }) },
];
test('three real alternatives pass', () => assert.equal(compare({ directions: three() }).ok, true));
test('a recoloured copy fails and says what is shared', () => {
  const d = three(); d[1] = { name: 'B', axes: axes({ accent: 'red', ground: 'white' }) };
  const r = compare({ directions: d }); assert.equal(r.ok, false); assert.match(r.errors[0], /differ on only 2 of 9/);
});
test('the same layout in two outfits fails even when other axes differ', () => {
  const r = compare({ directions: [three()[0], { name: 'B', axes: { opening: 'index', structure: 'grid', type: 'serif', ground: 'white', accent: 'red', shape: 'square', density: 'sparse', motion: 'still', imagery: 'photo' } }] });
  assert.match(r.errors[0], /one layout in two outfits/);
});
test('worn looks are pointed out, and accepted with a reason', () => {
  const cream = { name: 'Cream', axes: axes({ ground: 'pale-warm', type: 'serif', accent: 'orange', opening: 'document', structure: 'column' }) };
  assert.ok(compare({ directions: [three()[2], cream] }).warnings.some((w) => /W2/.test(w) && /worn_ok/.test(w)));
  cream.worn_ok = 'The client brief names these colours'; assert.ok(compare({ directions: [three()[2], cream] }).warnings.some((w) => /Accepted/.test(w)));
});
test('repeating an earlier project is pointed out', () => {
  assert.ok(compare({ project: 'New', directions: three() }, [{ label: 'Old', axes: axes({ accent: 'red' }) }]).warnings.some((w) => /"Old"/.test(w)));
  assert.equal(compare({ project: 'Old', directions: three() }, [{ label: 'Old', axes: axes() }]).warnings.length, 0);
});
test('unknown words are refused with the choices', () => {
  const d = three(); d[0].axes.type = 'fancy'; assert.match(compare({ directions: d }).errors[0], /"fancy" is not a value for "type".*grotesque/);
});
test('the documents list the same vocabulary as the script', async () => {
  const { readFileSync } = await import('node:fs');
  for (const f of ['../skills/aesthera/workflows/direction.md']) {
    const text = readFileSync(new URL(f, import.meta.url), 'utf8');
    for (const [axis, values] of Object.entries(AXES)) assert.ok(text.includes(`| ${axis} | ${values.join(', ')} |`), `${f}: ${axis}`);
  }
});

const even = (n, o = {}) => ({ originality: n, typography: n, layout: n, hierarchy: n, color: n, consistency: n, motion: n, responsive: n, accessibility: n, performance: n, ...o });
test('weights add up and limits hold', () => {
  assert.equal(score(even(10)).total, 100); assert.equal(score(even(7)).total, 70);
  assert.equal(score(even(9), { counts: { blocker: 2 } }).total, 59);
  assert.equal(score(even(9, { accessibility: 4 })).total, 69);
  assert.equal(score(even(3), { counts: { blocker: 2 } }).total, 30);
  assert.deepEqual(score(even(8, { originality: 2 })).gain[0], 'originality');
  assert.throws(() => score({ originality: 5 }), /typography/); assert.throws(() => score(even(11)), /0 to 10/);
});
test('a choice that keeps coming back is pointed out', () => {
  const past = ['x', 'y', 'z'].map((label, i) => ({ label, axes: axes({ opening: 'document', structure: 'rail', type: 'script', ground: 'black', shape: 'round', accent: i < 2 ? 'red' : 'teal' }) }));
  const { warnings } = compare({ project: 'New', directions: three() }, past); const habits = warnings.filter((w) => /of your last/.test(w));
  assert.equal(habits.length, 1); assert.match(habits[0], /accent "red".*2 of your last 3.*\(here: C\)/);
});
