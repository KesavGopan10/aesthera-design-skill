import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { after, test } from 'node:test';
import { findBrowser, launch } from '../skills/aesthera/scripts/lib/browser.mjs';
import { film, groupMoves, pick } from '../skills/aesthera/scripts/lib/film.mjs';
import { load } from '../skills/aesthera/scripts/lib/library.mjs';
import { alike, mockup, poorer } from '../skills/aesthera/scripts/lib/mockup.mjs';

const skill = fileURLToPath(new URL('../skills/aesthera/', import.meta.url)); const { items: moves } = load('moves'); const dir = mkdtempSync(join(tmpdir(), 'aesthera-test-')); after(() => rmSync(dir, { recursive: true, force: true }));
let skip = false; try { findBrowser(); } catch { skip = 'no browser on this computer'; }
const page = (name, body, css = '', head = '') => { const p = join(dir, name); writeFileSync(p, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">${head}<style>body{margin:0;font:16px sans-serif}${css}</style>${body}`); return p; };

test('every move has a record and a file, and every file a record', () => {
  assert.deepEqual(readdirSync(join(skill, 'knowledge/moves')).sort(), moves.map((m) => m.file.split('/').pop()).sort());
  for (const m of moves) { assert.ok(existsSync(join(skill, m.file)), m.id); assert.ok(['calm', 'expressive', 'showpiece'].includes(m.level), m.id); assert.match(m.checked, /^\d{4}-\d\d-\d\d$/); for (const k of ['job', 'use', 'avoid', 'needs']) assert.ok(m[k].length > 5, `${m.id}.${k}`); }
});
test('every move respects people who avoid motion, stands alone and loads nothing from elsewhere', () => {
  for (const m of moves) { const code = readFileSync(join(skill, m.file), 'utf8'); assert.match(code, /prefers-reduced-motion/, m.id); assert.doesNotMatch(code, /https?:\/\/(?!www\.w3\.org)/, m.id); assert.match(code, /<title>.+<\/title>/, m.id); }
});
test('the guides name only moves that exist, and all of them', () => {
  const guide = readFileSync(join(skill, 'knowledge/motion.md'), 'utf8'); for (const m of moves) assert.ok(guide.includes(`\`${m.id}\``), m.id);
});
test('like movements are counted together, with their stagger', () => {
  const card = (start) => ({ at: 'div.card', kind: 'animation', name: 'rise', props: ['transform'], ms: 400, delay: 0, curve: 'ease', loops: false, scroll: false, start });
  const [g, ...rest] = groupMoves([card(0), card(50), card(100)]); assert.equal(rest.length, 0); assert.equal(g.count, 3); assert.equal(g.stagger, 50); assert.deepEqual(g.heavy, []);
  assert.deepEqual(groupMoves([{ ...card(0), props: ['height', 'opacity'] }])[0].heavy, ['height']);
});
test('the strip keeps the first and last moment', () => { const f = Array.from({ length: 60 }, (_, i) => ({ t: i * 20, change: i })); const p = pick(f, 6, 1180); assert.equal(p.length, 6); assert.equal(p[0].t, 0); assert.equal(p.at(-1).t, 1180); });
test('a redesign that gives less of everything is reported', () => {
  const old = { colour: 38, contrast: 2.8, actions: 40, texts: 65, moves: 9 };
  assert.equal(poorer({ colour: 10, contrast: 1.4, actions: 20, texts: 30, moves: 0 }, old).length, 5); assert.deepEqual(poorer({ colour: 30, contrast: 3, actions: 30, texts: 50, moves: 4 }, old), []);
  assert.deepEqual(poorer({ colour: 5 }, { colour: 38 }).length, 1, 'a picture gives only its colour');
});
test('the same layout in other colours counts as alike', () => { const a = [9, 0, 0, 9, 0, 3, 0, 9]; assert.ok(alike(a, a.map((x) => x * 0.7 + 1)) > 0.95); assert.ok(alike(a, [0, 9, 9, 0, 5, 0, 9, 0]) < 0.2); });

test('every move really moves', { skip, timeout: 110000 }, async () => {
  const browser = await launch(); const still = [];
  try {
  let next = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (next < moves.length) { const m = moves[next++]; const r = await film(join(skill, m.file), { browser, on: m.play || undefined, length: 1300, count: 4, width: 900 }); if (!(r.moves.length || r.scripted.length || r.changed)) still.push(`${m.id} stayed still`); for (const g of r.moves) if (g.heavy.length) still.push(`${m.id} moves ${g.heavy}`); } }));
  } finally { await browser.close(); }
  assert.deepEqual(still, []);
});
test('a script that compares two clocks is filmed at its real speed', { skip, timeout: 60000 }, async () => {
  const r = await film(fileURLToPath(new URL('fixtures/two-clocks.html', import.meta.url)), { length: 1700, count: 5, width: 900 }); assert.equal(r.scripted[0]?.at, 'div#bar'); assert.ok(r.changed > 25, `${r.changed}% changed`); assert.ok(r.times.at(-1) < 900, `the bar takes 600 ms, but was filmed until ${r.times.at(-1)} ms`);
});
test('letters can be pressed and things can be dragged', { skip, timeout: 60000 }, async () => {
  const file = page('act.html', '<input id="q"><b id="k"></b><button class="a">A</button><button class="b">B</button>', '.a,.b{position:absolute;top:200px;left:40px;width:80px;height:80px}.b{left:400px}', '<script>addEventListener("keydown",(e)=>{document.querySelector("#k").textContent+=e.key+e.code});addEventListener("pointerup",(e)=>{document.body.dataset.up=`${e.clientX},${e.clientY}`})</script>');
  const browser = await launch(); try {
    const p = await browser.newPage(); await p.viewport(900, 600); await p.goto(pathToFileURL(file).href); await p.act('press j; focus #q; press 7; drag .a to .b'); assert.equal(await p.eval('document.querySelector("#k").textContent'), 'jKeyJ7Digit7'); assert.equal(await p.eval('document.querySelector("#q").value'), '7'); assert.equal(await p.eval('document.body.dataset.up'), '440,240');
    await p.act('type #q = ;'); assert.equal(await p.eval('document.querySelector("#q").value'), '', 'a field can be emptied'); await p.act('drag .a to 10,-20'); assert.equal(await p.eval('document.body.dataset.up'), '90,220'); await assert.rejects(p.act('drag .a'), /Write it as/); await assert.rejects(p.act('press jj'), /single letters/);
  } finally { await browser.close(); }
});
test('with reduced motion nothing travels', { skip, timeout: 60000 }, async () => {
  await Promise.all(['deal-the-cards', 'day-arc', 'count-roll', 'row-leaves'].map(async (id) => { const m = moves.find((x) => x.id === id); const r = await film(join(skill, m.file), { on: m.play || undefined, length: 700, count: 3, width: 900, reduced: true }); assert.deepEqual(r.moves.filter((g) => g.ms > 250 && g.props.some((p) => /transform|now/.test(p))), [], id); }));
});
test('mock-ups are compared with the page of today, and the page for choosing is safe', { skip, timeout: 60000 }, async () => {
  const cards = '<main>' + '<a href="#x">One thing to use here</a>'.repeat(12) + '</main>'; const grid = 'main{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;padding:40px}a{height:150px;padding:20px}';
  const now = page('now.html', `<h1>Good evening</h1>${cards}`, `${grid}body{background:#4a2be0;color:#fff}h1{font-size:60px}a{background:#f06;color:#fff;animation:up .4s}@keyframes up{from{transform:translateY(9px)}}a:nth-child(2){animation-name:down;animation-duration:.6s}@keyframes down{from{opacity:0}}`);
  const plain = page('a.html', '<p>All tools</p><p>JSON</p>', '', '<title>Quiet</title><meta name="description" content="Less of everything.">');
  const b = page('b.html', cards, `${grid}body{background:#fc0}a{background:#06c;color:#fff}`, '<title>Green &lt;img src=x onerror=alert(1)&gt;</title>'); const c = page('c.html', cards, `${grid}body{background:#0c8}a{background:#702;color:#fff}`, '<title>Red</title>');
  const out = join(dir, 'mock'); const r = await mockup([plain, b, c], { before: now, out });
  assert.deepEqual(r.items[0].lost.map((l) => l.split(' ')[0]), ['PLAINER', 'FLATTER', 'EMPTIER', 'EMPTIER', 'STILLER']); assert.ok(!r.items[1].lost.some((l) => l.startsWith('PLAINER')));
  assert.ok(r.pairs.find((p) => p.a === 'B' && p.b === 'C').share > 0.9); assert.ok(r.pairs.find((p) => p.a === 'A' && p.b === 'C').share < 0.6);
  await assert.rejects(mockup([b], { before: now, out: join(dir, 'x.png') }), /folder/); assert.equal(r.pair, false);
  for (const f of ['sheet.png', 'index.html', 'now.png', 'a.png', 'b-phone.png']) assert.ok(existsSync(join(out, f)), f); assert.doesNotMatch(readFileSync(join(out, 'index.html'), 'utf8'), /<img src=x/);
});
