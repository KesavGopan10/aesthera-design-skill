#!/usr/bin/env node
// Copies the AESTHERA skill to where your coding agent looks for skills. Changes nothing else.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE = join(dirname(fileURLToPath(import.meta.url)), 'skills', 'aesthera');
const HELP = `Install AESTHERA

  node install.mjs --claude            for Claude Code, in all your projects
  node install.mjs --codex             for Codex
  node install.mjs --cursor            for Cursor
  node install.mjs --antigravity       for Google Antigravity
  node install.mjs --claude --codex    more than one

  --project <folder>   only for one project, instead of everywhere
  --dry-run            say what would happen and change nothing
  --uninstall          remove it again
  --force              replace a folder that is not an AESTHERA copy`;

// Codex shows the model only skill names, so its copy gets a name that says what it is for.
// Antigravity reads Codex's folders too. The same name there keeps the skill from showing twice.
const AGENTS = {
  claude: { label: 'Claude Code', dir: '.claude/skills', name: 'aesthera', start: 'Start a new session and ask for a website, or type /aesthera' },
  codex: { label: 'Codex', dir: '.agents/skills', name: 'aesthera-website-design', start: 'Start a new session and ask for a website, or type $aesthera-website-design' },
  cursor: { label: 'Cursor', dir: '.cursor/skills', name: 'aesthera', start: 'Open a new chat and ask for a website, or type /aesthera' },
  antigravity: { label: 'Antigravity', dir: '.gemini/config/skills', projectDir: '.agents/skills', name: 'aesthera-website-design', start: 'Start a new conversation and ask for a website, or type /aesthera-website-design' },
};

const args = process.argv.slice(2);
const has = (f) => args.includes(`--${f}`);
const known = new Set(['--claude', '--codex', '--cursor', '--antigravity', '--project', '--user', '--dry-run', '--uninstall', '--force', '--help']);
const isOurs = (dir) => { try { return /^name: aesthera/m.test(readFileSync(join(dir, 'SKILL.md'), 'utf8')) && existsSync(join(dir, 'scripts', 'aesthera.mjs')); } catch { return false; } };

function main() {
  const at = args.indexOf('--project');
  const project = at >= 0 ? args[at + 1] : null;
  if (at >= 0 && (!project || project.startsWith('--'))) throw new Error('--project needs a folder.');
  const odd = args.filter((a, i) => !known.has(a) && !(at >= 0 && i === at + 1));
  if (odd.length) throw new Error(`Unknown option: ${odd.join(' ')}\n\n${HELP}`);
  let picked = Object.keys(AGENTS).filter(has);
  if (!picked.length || has('help')) { console.log(HELP); return has('help') ? 0 : 1; }
  if (project && !existsSync(project)) throw new Error(`There is no folder at ${project}.`);
  const base = project ? resolve(project) : homedir(); const dry = has('dry-run');

  // Cursor also reads Claude Code's folder, so a second copy would show the skill twice.
  if (picked.includes('claude') && picked.includes('cursor') && !has('uninstall')) {
    picked = picked.filter((p) => p !== 'cursor');
    console.log('Cursor also reads the Claude Code folder, so one copy serves both.');
  }
  let failed = 0; const done = new Map();
  for (const key of picked) {
    const agent = AGENTS[key]; const dest = join(base, ...((project && agent.projectDir) || agent.dir).split('/'), agent.name);
    if (done.has(dest)) { console.log(`${agent.label} reads the same project folder as ${done.get(dest)}, so one copy serves both.`); continue; }
    done.set(dest, agent.label);
    const there = existsSync(dest); const ours = there && isOurs(dest);
    if (has('uninstall')) {
      if (!there) console.log(`${agent.label}: nothing to remove at ${dest}`);
      else if (!ours) { console.error(`${agent.label}: ${dest} is not an AESTHERA copy, so it was left alone.`); failed++; }
      else { if (!dry) rmSync(dest, { recursive: true }); console.log(`${agent.label}: ${dry ? 'would remove' : 'removed'} ${dest}`); }
      continue;
    }
    if (there && !ours && !has('force') && readdirSync(dest).length) { console.error(`${agent.label}: ${dest} already exists and is not an AESTHERA copy. Move it, or add --force to replace it.`); failed++; continue; }
    if (dry) { console.log(`${agent.label}: would ${ours ? 'update' : 'install to'} ${dest}`); continue; }
    // Copy beside the target first, so a failed copy never leaves half a skill behind.
    const fresh = `${dest}.new`;
    mkdirSync(dirname(dest), { recursive: true }); rmSync(fresh, { recursive: true, force: true });
    cpSync(SOURCE, fresh, { recursive: true });
    if (agent.name !== 'aesthera') { const file = join(fresh, 'SKILL.md'); writeFileSync(file, readFileSync(file, 'utf8').replace(/^name: aesthera$/m, `name: ${agent.name}`)); }
    if (there) rmSync(dest, { recursive: true });
    renameSync(fresh, dest);
    const test = spawnSync(process.execPath, [join(dest, 'scripts', 'aesthera.mjs'), 'find', 'tells', 'gradient', '--limit', '1'], { encoding: 'utf8' });
    if (test.status !== 0) { console.error(`${agent.label}: copied, but the helper did not run: ${test.stderr}`); failed++; continue; }
    console.log(`${agent.label}: ${ours ? 'updated' : 'installed'} ${dest}\n  The helper runs. ${agent.start}.`);
  }
  if (Number(process.versions.node.split('.')[0]) < 22) console.log(`Note: page pictures and measurements need Node 22 or newer. This is ${process.version}.`);
  return failed ? 1 : 0;
}
try { process.exitCode = main(); } catch (e) { console.error(e.message); process.exitCode = 2; }
