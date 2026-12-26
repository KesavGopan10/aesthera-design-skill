import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';

const home = mkdtempSync(join(tmpdir(), 'aesthera-home-')); after(() => rmSync(home, { recursive: true, force: true }));
const script = fileURLToPath(new URL('../install.mjs', import.meta.url));
// A made-up home folder, so the tests never touch your real settings.
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home } });

test('a dry run changes nothing', () => { const r = run('--claude', '--dry-run'); assert.equal(r.status, 0); assert.match(r.stdout, /would install/); assert.ok(!existsSync(join(home, '.claude'))); });
test('it installs for Claude Code and Codex, and the helper runs there', () => {
  const r = run('--claude', '--codex'); assert.equal(r.status, 0, r.stderr);
  const c = join(home, '.claude/skills/aesthera'); const x = join(home, '.agents/skills/aesthera-website-design');
  assert.match(readFileSync(join(c, 'SKILL.md'), 'utf8'), /^name: aesthera\r?$/m); assert.match(readFileSync(join(x, 'SKILL.md'), 'utf8'), /^name: aesthera-website-design$/m);
  const helper = spawnSync(process.execPath, [join(x, 'scripts/aesthera.mjs'), 'contrast', '#000', '#fff'], { encoding: 'utf8', cwd: home }); assert.match(helper.stdout, /21\.00:1/);
});
test('running it again updates in place', () => { writeFileSync(join(home, '.claude/skills/aesthera/old.txt'), 'x'); assert.match(run('--claude').stdout, /updated/); assert.ok(!existsSync(join(home, '.claude/skills/aesthera/old.txt'))); });
test('Cursor alone gets a copy; with Claude Code one copy is enough', () => {
  const dir = join(home, 'site'); mkdirSync(dir); assert.equal(run('--cursor', '--project', dir).status, 0); assert.ok(existsSync(join(dir, '.cursor/skills/aesthera/SKILL.md')));
  assert.match(run('--claude', '--cursor', '--dry-run').stdout, /one copy serves both/);
});
test('Antigravity gets its own folder, and shares the project folder with Codex', () => {
  const r = run('--antigravity'); assert.equal(r.status, 0, r.stderr); const g = join(home, '.gemini/config/skills/aesthera-website-design');
  assert.match(readFileSync(join(g, 'SKILL.md'), 'utf8'), /^name: aesthera-website-design$/m); assert.equal(run('--antigravity', '--uninstall').status, 0); assert.ok(!existsSync(g));
  const dir = join(home, 'shared'); mkdirSync(dir); const both = run('--codex', '--antigravity', '--project', dir); assert.equal(both.status, 0, both.stderr); assert.match(both.stdout, /one copy serves both/);
  assert.deepEqual(readdirSync(join(dir, '.agents/skills')), ['aesthera-website-design']); assert.ok(!existsSync(join(dir, '.gemini')));
  assert.equal(run('--codex', '--antigravity', '--project', dir, '--uninstall').status, 0); assert.deepEqual(readdirSync(join(dir, '.agents/skills')), []);
});
test("someone else's folder is never replaced or removed", () => {
  const dir = join(home, 'other'); const theirs = join(dir, '.claude/skills/aesthera'); mkdirSync(theirs, { recursive: true }); writeFileSync(join(theirs, 'SKILL.md'), '---\nname: other\n---\n');
  assert.equal(run('--claude', '--project', dir).status, 1); assert.equal(run('--claude', '--project', dir, '--uninstall').status, 1); assert.match(readFileSync(join(theirs, 'SKILL.md'), 'utf8'), /name: other/);
});
test('uninstall removes only the skill', () => { mkdirSync(join(home, '.claude/skills/mine')); assert.equal(run('--claude', '--uninstall').status, 0); assert.ok(!existsSync(join(home, '.claude/skills/aesthera'))); assert.ok(existsSync(join(home, '.claude/skills/mine'))); });
test('mistakes get a clear answer', () => { assert.equal(run('--claud').status, 2); assert.match(run('--project').stderr, /needs a folder/); assert.equal(run().status, 1); });
