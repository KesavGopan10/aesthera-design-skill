import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { load } from '../skills/aesthera/scripts/lib/library.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)); const skill = join(root, 'skills', 'aesthera');
const read = (p) => readFileSync(join(skill, p), 'utf8'); const main = read('SKILL.md');
const front = main.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? main.replaceAll('\r\n', '\n').match(/^---\n([\s\S]*?)\n---\n/)[1];
const field = (k) => front.match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1];
const guides = ['workflows', 'knowledge'].flatMap((d) => readdirSync(join(skill, d)).filter((f) => f.endsWith('.md')).map((f) => `${d}/${f}`));

test('the header follows the Agent Skills specification', () => {
  assert.equal(field('name'), 'aesthera'); assert.ok(field('description').length <= 1024, `${field('description').length} characters`); assert.ok(field('compatibility').length <= 500);
  for (const line of front.split('\n')) assert.match(line, /^(name|description|license|compatibility|metadata|  \w+):/, line);
  // An unquoted ": " would end the value early in YAML.
  for (const k of ['description', 'compatibility']) assert.doesNotMatch(field(k), /: | #/, k);
});
test('SKILL.md stays short enough to load every time', () => { assert.ok(main.split('\n').length < 200); assert.ok(main.split(/\s+/).length < 1800); });
test('every file it points to exists, and every guide is pointed to', () => {
  const all = [main, ...guides.map(read)].join('\n');
  for (const [, p] of all.matchAll(/`((?:workflows|knowledge|templates|scripts)\/[\w./-]+)`/g)) assert.ok(existsSync(join(skill, p)), p);
  for (const g of guides) assert.ok(main.includes(g) || main.includes(`\`${g.split('/')[1]}\``), g);
});
test('every pattern id is explained in the guide', () => { const text = read('knowledge/anti-slop.md'); for (const t of load('tells').items) assert.match(text, new RegExp(`\\b${t.id}\\b`), t.id); });
test('every command named in the guides exists', () => {
  const cli = read('scripts/aesthera.mjs'); const names = [...cli.matchAll(/^  async (\w+)\(/gm)].map((m) => m[1]); assert.equal(names.length, 12);
  for (const n of names) assert.ok(main.includes(`\`${n}`), `${n} is missing from SKILL.md`);
});
test('plugin files agree with the skill', () => {
  const plugin = JSON.parse(readFileSync(join(root, '.claude-plugin/plugin.json'))); const market = JSON.parse(readFileSync(join(root, '.claude-plugin/marketplace.json'))); const pkg = JSON.parse(readFileSync(join(root, 'package.json')));
  assert.equal(plugin.name, market.plugins[0].name); assert.ok(market.owner.name && market.name); assert.equal(plugin.version, pkg.version); assert.ok(front.includes(`version: "${plugin.version}"`));
  assert.ok(existsSync(join(root, market.plugins[0].source, 'skills/aesthera/SKILL.md'))); assert.equal(pkg.dependencies, undefined);
});
