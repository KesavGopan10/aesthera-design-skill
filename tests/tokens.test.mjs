import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fluid, toCss, toJson, toTailwind, validate } from '../skills/aesthera/scripts/lib/tokens.mjs';

const example = () => JSON.parse(readFileSync(new URL('../skills/aesthera/templates/design.json', import.meta.url)));

test('the example contract passes its own rules', () => assert.deepEqual(validate(example()).errors, []));
test('weak contrast is refused, with a fix that works', () => {
  const c = example(); c.color.light.muted = '#9a958a';
  const { errors } = validate(c);
  assert.ok(errors.some((e) => /secondary text on the page/.test(e)));
  c.color.light.muted = errors[0].match(/passes: (#\w+)/)[1];
  assert.ok(!validate(c).errors.some((e) => /secondary text on the page/.test(e)));
});
test('missing parts are named', () => {
  const c = example(); delete c.color.light.focus; delete c.type.text;
  const { errors } = validate(c);
  assert.ok(errors.includes('light.focus is missing.')); assert.ok(errors.includes('type.text.family is missing.'));
});
test('an empty contract explains itself instead of crashing', () => assert.ok(validate({}).errors.length >= 3));
test('CSS holds every colour, and dark mode can be forced either way', () => {
  const c = example(); c.color.dark = { ...c.color.light, ground: '#1b1613', surface: '#2a231e', ink: '#eee7d8', muted: '#b9ae9c', accent: '#9db4ff', 'on-accent': '#0e1430', focus: '#9db4ff', edge: '#8d8272', positive: '#8fcf94', warning: '#e5b565', danger: '#ff9d92' };
  assert.deepEqual(validate(c).errors, []);
  const css = toCss(c);
  for (const [k, v] of Object.entries(c.color.light)) assert.ok(css.includes(`--color-${k}: ${v};`));
  assert.match(css, /prefers-color-scheme: dark[\s\S]*:not\(\[data-theme="light"\]\)/); assert.match(css, /\[data-theme="dark"\]/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.equal(css.split('{').length, css.split('}').length);
});
test('type sizes use rem, so browser zoom keeps working', () => {
  const size = fluid({ small: { base: 16, ratio: 1.2 }, large: { base: 18, ratio: 1.4 } }, 4);
  const [min, , max] = size.match(/[\d.]+rem/g).map(parseFloat);
  assert.ok(size.startsWith('clamp(') && min < max);
});
test('Tailwind output is a v4 theme, and strict removes the stock palette', () => {
  assert.match(toTailwind(example()), /@theme \{/); assert.doesNotMatch(toTailwind(example()), /--color-\*/);
  assert.match(toTailwind(example(), { strict: true }), /--color-\*: initial;[\s\S]*--color-ground/);
});
test('JSON is valid design-token format', () => {
  const t = JSON.parse(toJson(example()));
  assert.equal(t.color.$type, 'color'); assert.equal(t.color.light.ink.$value.hex, '#2b1f1a'); assert.equal(t.color.light.accent.$value.components.length, 3);
  assert.equal(t.duration.fast.$value.unit, 'ms'); assert.equal(t.space['1'].$value.value, 4);
});
test('extra colours are checked when the contract says how they are used', () => {
  const c = example(); const before = validate(c); Object.assign(c.color.light, { ash: '#8f8a80' });
  assert.ok(validate(c).notes.some((n) => /ash/.test(n)), 'an unchecked extra is mentioned');
  c.color.pairs = [['muted', 'ash', 4.5]]; assert.ok(validate(c).errors.some((e) => /ash/.test(e)));
  c.color.light.ash = '#e4e1d8'; const after = validate(c); assert.deepEqual(after.errors, []); assert.ok(after.checked > before.checked);
});
test('dark colours can wait to be chosen, and the accent can sit on another surface', () => {
  const c = example(); c.color.dark = { ...c.color.light }; assert.ok(validate(c).notes.some((n) => /darkWhen/.test(n)));
  c.color.darkWhen = 'chosen'; assert.ok(!validate(c).notes.some((n) => /darkWhen/.test(n))); const css = toCss(c); assert.doesNotMatch(css, /prefers-color-scheme/); assert.match(css, /\[data-theme="dark"\]/);
  c.color.darkWhen = 'night'; assert.ok(validate(c).errors.some((e) => /darkWhen/.test(e)));
  const k = example(); Object.assign(k.color.light, { ground: '#f7b637', accent: '#ffcb47', 'on-accent': '#2b1320', case: '#43212f' }); assert.ok(validate(k).errors.some((e) => /the accent against the page/.test(e)));
  k.color.accentOn = 'case'; assert.ok(!validate(k).errors.some((e) => /accent against/.test(e))); k.color.accentOn = 'nothing'; assert.ok(validate(k).errors.some((e) => /accentOn/.test(e)));
});
