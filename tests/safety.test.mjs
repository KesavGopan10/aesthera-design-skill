import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';
import { open } from '../skills/aesthera/scripts/lib/render.mjs';

const dir = mkdtempSync(join(tmpdir(), 'aesthera-test-')); after(() => rmSync(dir, { recursive: true, force: true }));
for (const [name, text] of Object.entries({ 'site/index.html': '<h1>Hello</h1>', 'site/about.html': 'About', 'site/.env': 'KEY=1', 'site/.git/config': 'x', 'site/.well-known/a.txt': 'ok', 'outside.txt': 'private' })) { mkdirSync(join(dir, name, '..'), { recursive: true }); writeFileSync(join(dir, name), text); }

test('a page under test gets the site and nothing else', async () => {
  const site = await open(join(dir, 'site')); const { port, host } = new URL(site.url);
  const ask = (path, headers = {}) => new Promise((ok, fail) => get({ host: '127.0.0.1', port, path, headers: { host, ...headers } }, (res) => { res.resume(); ok(res.statusCode); }).on('error', fail));
  try {
    for (const path of ['/', '/index.html', '/about', '/.well-known/a.txt']) assert.equal(await ask(path), 200, path);
    for (const path of ['/.env', '/%2eenv', '/.git/config', '/..%2foutside.txt', '/..%5coutside.txt', '/%2e%2e/outside.txt']) assert.notEqual(await ask(path), 200, path);
    assert.equal(await ask('/', { host: 'evil.test' }), 403, 'another name for this computer'); assert.equal(await ask('/%E0%A4%A'), 400, 'a broken address'); assert.equal(await ask('/'), 200, 'and it still answers');
  } finally { site.stop(); }
});
test('text from a page cannot steer the terminal', () => {
  writeFileSync(join(dir, 'bad.html'), '<p>\u001b[2J\u001b]0;owned\u0007 Unleash your potential</p>');
  const run = spawnSync(process.execPath, [fileURLToPath(new URL('../skills/aesthera/scripts/aesthera.mjs', import.meta.url)), 'scan', join(dir, 'bad.html')], { encoding: 'utf8' });
  assert.match(run.stdout, /Unleash/i); assert.doesNotMatch(run.stdout, /[\u001b\u0007]/);
});
