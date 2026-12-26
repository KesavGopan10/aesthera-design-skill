import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';
import { findBrowser } from '../skills/aesthera/scripts/lib/browser.mjs';
import { render } from '../skills/aesthera/scripts/lib/render.mjs';

let skip = false; try { findBrowser(); } catch (e) { skip = e.message; }
const out = mkdtempSync(join(tmpdir(), 'aesthera-render-')); after(() => rmSync(out, { recursive: true, force: true }));
const run = (n) => render(fileURLToPath(new URL(`fixtures/${n}.html`, import.meta.url)), { out: join(out, n) });
const level = (r, id) => r.issues.find((i) => i.id === id)?.level;

test('every planted fault is found', { skip, timeout: 90000 }, async () => {
  const r = await run('faults'); assert.deepEqual(r.incomplete, []);
  const want = { overflow: 'blocker', contrast: 'blocker', 'contrast-picture': 'blocker', 'broken-image': 'blocker', focus: 'blocker', 'never-shown': 'blocker', clipped: 'fix', veiled: 'look', collision: 'fix', 'target-size': 'fix', 'no-name': 'fix', 'dead-link': 'fix', 'mouse-only': 'fix', 'small-text': 'fix', 'no-alt': 'fix', 'no-h1': 'fix', 'no-main': 'fix', 'no-lang': 'fix', 'no-title': 'fix', 'zoom-blocked': 'fix', 'line-length': 'fix', 'failed-requests': 'fix', console: 'fix', 'font-missing': 'fix', 'reduced-motion': 'fix', 'script-hidden': 'fix' };
  for (const [id, l] of Object.entries(want)) assert.equal(level(r, id), l, id);
  assert.deepEqual(r.issues.find((i) => i.id === 'overflow').widths, [320, 390], 'small sizes are checked without being asked for'); assert.equal(level(r, 'reduced-hidden'), undefined, 'the same hidden text is not reported twice');
});
test('a sound page raises no false alarm', { skip, timeout: 90000 }, async () => {
  const r = await run('considered'); assert.deepEqual(r.issues.map((i) => i.title), []); assert.deepEqual(r.habits, []); assert.equal(r.facts.keyboardStops, 3);
  for (const s of Object.values(r.shots)) for (const p of Object.values(s)) assert.ok(existsSync(p) && statSync(p).size > 4000, p);
  assert.equal(JSON.parse(readFileSync(join(out, 'considered', 'report.json'))).counts.blocker, 0);
});
test('a jump that only a slow connection shows, text outside its button, and addresses for a script', { skip, timeout: 90000 }, async () => {
  const r = await run('late'); assert.ok(level(r, 'late-shift') === 'fix' || level(r, 'layout-shift') === 'fix', 'the board pushes the text down'); assert.equal(level(r, 'spilt'), 'fix'); assert.equal(r.issues.find((i) => i.id === 'spilt').count, 1);
  assert.equal(level(r, 'route'), 'look'); assert.equal(level(r, 'dead-link'), undefined);
});
test('a generic page shows its habits', { skip, timeout: 90000 }, async () => {
  const r = await run('generic'); const ids = r.habits.map((h) => h.id); for (const id of ['L1', 'L2', 'L3', 'L4', 'T3', 'C1', 'W1', 'V1', 'V3']) assert.ok(ids.includes(id), id);
  assert.equal(r.counts.blocker, 0);
});
test('a collapsed column and an unreadable error state are found', { skip, timeout: 90000 }, async () => {
  const file = fileURLToPath(new URL('fixtures/states.html', import.meta.url));
  const [whole, wrong, right] = [await render(file, { out: join(out, 'whole') }), await render(file, { out: join(out, 'wrong'), widths: [390], do: 'click button' }), await render(file, { out: join(out, 'right'), widths: [390], do: 'type #n = Ada; press Enter' })];
  assert.equal(level(whole, 'squeezed'), 'blocker'); assert.deepEqual(whole.issues.find((i) => i.id === 'squeezed').widths, [768, 900]); assert.deepEqual(whole.issues.find((i) => i.id === 'height')?.widths, [768, 900]);
  assert.equal(level(whole, 'contrast'), undefined, 'the message does not exist yet'); assert.equal(level(wrong, 'contrast'), 'blocker'); assert.match(wrong.issues.find((i) => i.id === 'contrast').places[0].text, /Please write/);
  assert.deepEqual(whole.issues.find((i) => i.id === 'focus-cut')?.places.map((p) => p.at), ['a.call'], 'only the covered link'); assert.equal(right.counts.blocker, 0); await assert.rejects(render(file, { out: join(out, 'none'), widths: [390], do: 'click .nothing' }), /matches/);
});
test('quick pictures and the comparison of two pages', { skip, timeout: 60000 }, async () => {
  const at = (n) => fileURLToPath(new URL(`fixtures/${n}.html`, import.meta.url)); const q = await render(at('states'), { out: join(out, 'quick'), quick: true });
  assert.ok(existsSync(q.shots[1440].page) && !existsSync(join(out, 'quick', 'report.json')));
  const { survive } = await import('../skills/aesthera/scripts/lib/survive.mjs'); const same = await survive(at('states'), at('states')); const gone = await survive(at('states'), at('considered'));
  assert.ok(Object.values(same).every((v) => !v.lost.length && !v.added.length)); assert.deepEqual(gone.fields.lost, ['input name="who" type=text']); assert.ok(gone.ids.lost.includes('msg'));
});
