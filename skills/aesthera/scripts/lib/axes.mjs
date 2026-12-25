// Comparing directions with each other, with worn looks, and with earlier projects.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export const AXES = {
  opening: ['statement', 'object', 'scene', 'tool', 'index', 'document', 'split', 'film', 'type-wall'],
  structure: ['column', 'grid', 'broken-grid', 'rail', 'canvas', 'ledger', 'bands', 'horizontal'],
  type: ['grotesque', 'geometric', 'humanist', 'rounded', 'serif', 'slab', 'mono', 'condensed', 'wide', 'blackletter', 'script', 'pixel'],
  ground: ['white', 'pale-warm', 'pale-cool', 'mid-tone', 'saturated', 'dark-warm', 'dark-cool', 'black', 'photographic'],
  accent: ['none', 'red', 'orange', 'brown', 'yellow', 'green', 'teal', 'blue', 'violet', 'pink'],
  shape: ['square', 'soft', 'round', 'cut', 'irregular'],
  density: ['sparse', 'balanced', 'dense'],
  motion: ['still', 'responsive', 'choreographed', 'scroll-told'],
  imagery: ['none', 'photo', 'illustration', '3d', 'data', 'product', 'type', 'pattern'],
};
const KEYS = Object.keys(AXES);
export const MIN_DIFFERENT = 5;

const is = (...v) => (x) => v.includes(x);
const WORN = [
  { id: 'W1', name: 'the violet gradient kit', test: { accent: is('violet', 'pink'), type: is('grotesque', 'geometric'), shape: is('soft', 'round') } },
  { id: 'W2', name: 'cream, serif and clay', test: { ground: is('pale-warm'), type: is('serif'), accent: is('orange', 'red', 'brown') } },
  { id: 'W3', name: 'near-black with one acid accent', test: { ground: is('black', 'dark-cool'), type: is('grotesque', 'geometric', 'mono'), accent: is('green', 'teal', 'yellow', 'orange') } },
  { id: 'W4', name: 'the instant newspaper', test: { ground: is('white', 'pale-warm'), structure: is('ledger', 'grid'), type: is('serif', 'mono'), shape: is('square'), imagery: is('none', 'type') } },
  { id: 'L1', name: 'the standard product page', test: { opening: is('statement'), structure: is('column', 'bands', 'grid'), type: is('grotesque', 'geometric'), shape: is('soft', 'round'), imagery: is('product') } },
];

export function checkAxes(axes, label) {
  const problems = [];
  for (const key of KEYS) {
    if (!axes?.[key]) problems.push(`${label}: "${key}" is missing. Choose from: ${AXES[key].join(', ')}.`);
    else if (!AXES[key].includes(axes[key])) problems.push(`${label}: "${axes[key]}" is not a value for "${key}". Choose from: ${AXES[key].join(', ')}.`);
  }
  return problems;
}
export const differing = (a, b) => KEYS.filter((k) => a[k] !== b[k]);
export const wornLooks = (axes) => WORN.filter((w) => Object.entries(w.test).every(([k, ok]) => ok(axes[k])));

export function compare(file, past = []) {
  const directions = file.directions ?? [];
  const errors = []; const warnings = []; const pairs = [];
  if (directions.length < 2) errors.push('Give at least two directions; three is the aim.');
  directions.forEach((d, i) => errors.push(...checkAxes(d.axes, d.name ?? `Direction ${i + 1}`)));
  if (errors.length) return { ok: false, errors, warnings, pairs };

  for (let i = 0; i < directions.length; i++) {
    const a = directions[i];
    for (const b of directions.slice(i + 1)) {
      const diff = differing(a.axes, b.axes);
      pairs.push({ a: a.name, b: b.name, different: diff.length, same: KEYS.filter((k) => !diff.includes(k)) });
      if (diff.length < MIN_DIFFERENT) errors.push(`"${a.name}" and "${b.name}" differ on only ${diff.length} of 9 axes. They share ${KEYS.filter((k) => !diff.includes(k)).join(', ')}. Start one of them from a different material.`);
      else if (a.axes.opening === b.axes.opening && a.axes.structure === b.axes.structure) errors.push(`"${a.name}" and "${b.name}" have the same opening and structure, so they are one layout in two outfits.`);
    }
    for (const w of wornLooks(a.axes)) {
      if (a.worn_ok) warnings.push(`"${a.name}" matches ${w.name} (${w.id}). Accepted: ${a.worn_ok}`);
      else warnings.push(`"${a.name}" matches ${w.name} (${w.id}). Change it, or explain in "worn_ok" why this subject needs it.`);
    }
    for (const p of past) {
      if (p.label === file.project) continue;
      const diff = differing(a.axes, p.axes);
      if (diff.length <= 2) warnings.push(`"${a.name}" is nearly the same as your earlier project "${p.label}" (only ${diff.join(', ') || 'nothing'} differs).`);
    }
  }
  // A choice that keeps coming back in unrelated projects is a habit, even when each project looks different.
  const recent = [...past].filter((p) => p.label !== file.project).slice(-6);
  if (recent.length >= 3) for (const key of ['opening', 'type', 'ground', 'accent', 'shape']) for (const value of new Set(directions.map((d) => d.axes[key]))) {
    const n = recent.filter((p) => p.axes[key] === value).length;
    if (n >= 2 && n / recent.length >= 0.5) warnings.push(`${key} "${value}" was also used in ${n} of your last ${recent.length} projects (here: ${directions.filter((d) => d.axes[key] === value).map((d) => d.name).join(', ')}). Keep it only if this subject asks for it.`);
  }
  return { ok: errors.length === 0, errors, warnings, pairs };
}

export const ledgerPath = () => process.env.AESTHERA_LEDGER ?? join(homedir(), '.aesthera', 'ledger.json');
export function readLedger() {
  const path = ledgerPath();
  if (!existsSync(path)) return [];
  try { const list = JSON.parse(readFileSync(path, 'utf8')); return Array.isArray(list) ? list : []; } catch { throw new Error(`${path} is not valid JSON. Fix or delete it.`); }
}
export function writeLedger(list) {
  const path = ledgerPath();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(list, null, 1) + '\n');
}
