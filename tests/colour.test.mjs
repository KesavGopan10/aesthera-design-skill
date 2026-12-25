import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast, hueGap, nudge, oklchToRgb, parse, rgbToOklch, toHex } from '../skills/aesthera/scripts/lib/color.mjs';

test('contrast matches known WCAG values', () => {
  assert.equal(contrast('#000', '#fff').toFixed(2), '21.00');
  assert.equal(contrast('#777777', '#ffffff').toFixed(2), '4.48');
  assert.equal(contrast('#767676', '#ffffff').toFixed(2), '4.54');
  assert.equal(contrast('#ffffff', '#767676').toFixed(2), '4.54');
});
test('every CSS colour form reads the same red', () => {
  for (const c of ['#f00', '#ff0000', '#ff0000ff', 'rgb(255 0 0)', 'rgb(255, 0, 0)', 'rgb(100% 0% 0%)', 'hsl(0 100% 50%)', 'red']) assert.equal(toHex(parse(c)), '#ff0000', c);
  assert.equal(toHex(parse('oklch(0.628 0.2577 29.23)')), '#ff0000');
  assert.equal(toHex(parse('oklch(62.8% 0.2577 29.23 / 0.5)')), '#ff0000');
});
test('unreadable colours give null instead of a wrong answer', () => {
  for (const c of ['', 'nonsense', '#12', '#12345', 'rgb(a b c)', 'var(--x)', null, undefined]) assert.equal(parse(c), null, String(c));
});
test('OKLCH survives a round trip', () => {
  for (const c of ['#1f3f8f', '#f2c230', '#12302e', '#ffffff', '#010101']) assert.equal(toHex(oklchToRgb(rgbToOklch(parse(c)))), c);
});
test('translucent text is judged as it appears', () => {
  assert.ok(contrast('rgb(0 0 0 / 0.3)', '#fff') < 2.5);
});
test('nudge passes, keeps the hue, and moves little', () => {
  for (const [fg, bg, need] of [['#777', '#fff', 4.5], ['#ff6a3d', '#fff', 4.5], ['#3355ff', '#111', 4.5], ['#99bb00', '#f7f7f2', 3]]) {
    const out = nudge(fg, bg, need);
    assert.ok(contrast(out, bg) >= need, `${fg} on ${bg} gave ${out}`);
    const a = rgbToOklch(parse(fg)); const b = rgbToOklch(parse(out));
    if (a.c > 0.03) assert.ok(hueGap(a.h, b.h) < 8, `${fg} became ${out}`);
  }
  assert.equal(nudge('#000', '#fff', 4.5), '#000000');
});
