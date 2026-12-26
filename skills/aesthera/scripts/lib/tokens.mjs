// Turns the design contract into CSS, Tailwind 4 or design-token JSON, and refuses unreadable colours.
import { contrast, nudge, parse, toHex } from './color.mjs';
import { load } from './library.mjs';

const NEEDS = [
  ['ink', 'ground', 4.5, 'main text on the page'],
  ['ink', 'surface', 4.5, 'main text on panels'],
  ['muted', 'ground', 4.5, 'secondary text on the page'],
  ['muted', 'surface', 4.5, 'secondary text on panels'],
  ['on-accent', 'accent', 4.5, 'text on the accent'],
  ['accent', 'ground', 3, 'the accent against the page'],
  ['edge', 'ground', 3, 'borders of controls'],
  ['focus', 'ground', 3, 'the focus ring'],
  ['focus', 'surface', 3, 'the focus ring on panels'],
  ['positive', 'ground', 4.5, 'success text'],
  ['warning', 'ground', 4.5, 'warning text'],
  ['danger', 'ground', 4.5, 'error text'],
];
const REQUIRED = ['ground', 'surface', 'ink', 'muted', 'accent', 'on-accent', 'focus'];

export function validate(contract) {
  const errors = []; const notes = []; let checked = 0; const unsure = new Set(); const known = new Set([...NEEDS.flat().filter((v) => typeof v === 'string' && !v.includes(' ')), 'line']);
  const color = contract.color ?? {};
  if (!color.light) errors.push('color.light is missing.');
  if (!['system', 'chosen', undefined].includes(color.darkWhen)) errors.push('color.darkWhen is "system" (follows the computer) or "chosen" (only with data-theme="dark").');
  if (color.dark && !color.darkWhen) notes.push('The dark colours appear by themselves on computers set to dark. If nobody has agreed to that look, set color.darkWhen to "chosen".');
  const under = color.accentOn ?? 'ground';
  for (const theme of ['light', 'dark']) {
    const set = color[theme];
    if (!set) continue;
    for (const [role, value] of Object.entries(set)) if (!parse(value)) errors.push(`${theme}.${role}: cannot read the colour "${value}".`);
    for (const role of REQUIRED) if (!set[role]) errors.push(`${theme}.${role} is missing.`);
    if (!set[under]) errors.push(`${theme}: color.accentOn names "${under}", which is not a colour here.`);
    if (errors.length) continue;
    // Extras: "on-stripe" is text on "stripe". "pairs" names any other combination that is used.
    const extra = Object.keys(set).filter((k) => !known.has(k) && !(color.decor ?? []).includes(k)); const pairs = (color.pairs ?? []).map(([fg, bg, need = 4.5]) => [fg, bg, need, `${fg} on ${bg}`]);
    for (const [fg, bg] of pairs) for (const k of [fg, bg]) if (!set[k]) errors.push(`${theme}: color.pairs names "${k}", which is not a colour here.`);
    const ons = extra.filter((k) => k.startsWith('on-') && set[k.slice(3)]).map((k) => [k, k.slice(3), 4.5, `text on ${k.slice(3)}`]);
    for (const k of extra) if (![...ons, ...pairs].some((p) => p.slice(0, 2).includes(k))) unsure.add(k);
    for (const [fg, bg, need, what] of [...NEEDS.map((n) => (n[0] === 'accent' && under !== 'ground' ? ['accent', under, n[2], `the accent against ${under}`] : n)), ...ons, ...pairs]) {
      if (!set[fg] || !set[bg]) continue;
      checked++;
      const got = contrast(set[fg], set[bg]);
      if (got < need) {
        const fix = nudge(set[fg], set[bg], need);
        errors.push(`${theme}: ${what} has contrast ${got.toFixed(2)}, needs ${need}. ${fg} ${set[fg]} on ${bg} ${set[bg]}.${fix ? ` Nearest that passes: ${fix}` : ` No shade of this hue passes; change ${bg}.`}`);
      }
    }
    const link = contrast(set.accent, set[under]);
    if (link >= 3 && link < 4.5) notes.push(`${theme}: the accent reaches ${link.toFixed(2)} on ${under === 'ground' ? 'the page' : under}. Fine for buttons and large type, not for small text or links.`);
  }
  for (const slot of ['display', 'text']) if (!contract.type?.[slot]?.family) errors.push(`type.${slot}.family is missing.`);
  if (!contract.type?.scale?.small || !contract.type?.scale?.large) errors.push('type.scale needs "small" and "large", each with a base and a ratio.');
  if (unsure.size) notes.push(`Not checked, because nothing says what sits on them: ${[...unsure].join(', ')}. If text sits on it, add "pairs": [["ink", "${[...unsure][0]}"]] to color. If it only decorates, add "decor": ["${[...unsure][0]}"].`);
  const small = contract.type?.scale?.small;
  if (small) { const least = small.base * small.ratio ** Math.min(...(contract.type.scale.steps ?? [-1])); const floor = contract.type.min ?? 12; if (least < floor) (contract.type.min ? errors : notes).push(`The smallest size is ${least.toFixed(1)} px on a phone, under ${floor}. Raise the base, or drop the lowest step.`); }
  const ids = new Set(load('references').items.map((r) => r.id));
  for (const r of contract.references ?? []) if (r.id && !r.url && !ids.has(r.id)) notes.push(`Reference "${r.id}" is not in the library. Use an id that "find references" prints, or give a url.`);
  return { errors, notes, checked };
}

const round = (n, d = 4) => Number(n.toFixed(d));
const PHONE = 360; const DESK = 1280;

/** A size that grows smoothly from phone to desktop, in rem so that browser zoom works. */
export function fluid(scale, step) {
  const lo = scale.small.base * scale.small.ratio ** step;
  const hi = scale.large.base * scale.large.ratio ** step;
  if (Math.abs(hi - lo) < 0.5) return `${round(lo / 16)}rem`;
  const slope = (hi - lo) / (DESK - PHONE);
  const at = lo - slope * PHONE;
  return `clamp(${round(Math.min(lo, hi) / 16)}rem, ${round(at / 16)}rem + ${round(slope * 100, 3)}vw, ${round(Math.max(lo, hi) / 16)}rem)`;
}

const stack = (t) => [`"${t.family}"`, t.fallback].filter(Boolean).join(', ');
const stepName = (s) => (s < 0 ? `down-${-s}` : String(s));

function groups(c) {
  const t = c.type; const steps = t.scale.steps ?? [-1, 0, 1, 2, 3, 4, 5];
  const base = c.space?.base ?? 8;
  return {
    fonts: ['display', 'text', 'mono'].filter((k) => t[k]?.family).map((k) => [k, t[k]]),
    steps: steps.map((s) => [stepName(s), fluid(t.scale, s)]),
    space: (c.space?.steps ?? [0.5, 1, 2, 3, 4, 6, 9]).map((m, i) => [String(i + 1), `${round((m * base) / 16)}rem`]),
    radius: Object.entries(c.shape?.radius ?? {}).map(([k, v]) => [k, typeof v === 'number' ? `${v}px` : v]),
    time: ['fast', 'base', 'slow'].filter((k) => c.motion?.[k] !== undefined).map((k) => [k, c.motion[k]]),
  };
}

const HEAD = '/* Generated by AESTHERA from .aesthera/design.json. Change that file and run "tokens" again. */\n';

function darkCss(c, prefix, indent = '') {
  if (!c.color.dark) return '';
  const body = (pad) => Object.entries(c.color.dark).map(([k, v]) => `${pad}--${prefix}${k}: ${v};`).join('\n');
  const alone = c.color.darkWhen === 'chosen' ? '' : `\n${indent}@media (prefers-color-scheme: dark) {\n${indent}  :root:not([data-theme="light"]) {\n${indent}    color-scheme: dark;\n${body(`${indent}    `)}\n${indent}  }\n${indent}}`;
  return `${alone}\n${indent}:root[data-theme="dark"] {\n${indent}  color-scheme: dark;\n${body(`${indent}  `)}\n${indent}}\n`;
}

export function toCss(c) {
  const g = groups(c); const out = [];
  const put = (k, v) => out.push(`  --${k}: ${v};`);
  out.push(`${HEAD}:root {`, `  color-scheme: light;`);
  for (const [k, v] of Object.entries(c.color.light)) put(`color-${k}`, v);
  for (const [k, t] of g.fonts) {
    put(`font-${k}`, stack(t));
    put(`font-${k}-weight`, t.weight ?? 400); put(`font-${k}-tracking`, `${t.tracking ?? 0}em`); put(`font-${k}-leading`, t.leading ?? 1.5);
    if (t.width) put(`font-${k}-width`, `${t.width}%`); if (t.axes) put(`font-${k}-axes`, Object.entries(t.axes).map(([a, v]) => `"${a}" ${v}`).join(', '));
  }
  for (const [k, v] of g.steps) put(`step-${k}`, v);
  for (const [k, v] of g.space) put(`space-${k}`, v);
  for (const [k, v] of g.radius) put(`radius-${k}`, v);
  if (c.shape?.border !== undefined) put('border-width', `${c.shape.border}px`);
  for (const [k, v] of g.time) put(`duration-${k}`, `${v}ms`);
  if (c.motion?.ease) put('ease', c.motion.ease);
  if (c.layout?.measure) put('measure', c.layout.measure);
  if (c.layout?.page) put('page', `${round(c.layout.page / 16)}rem`);
  if (c.layout?.gutter) put('gutter', `${round(c.layout.gutter / 16)}rem`);
  out.push('}');
  let css = out.join('\n') + '\n' + darkCss(c, 'color-');
  if (g.time.length) css += `\n@media (prefers-reduced-motion: reduce) {\n  :root {\n${g.time.map(([k]) => `    --duration-${k}: 1ms;`).join('\n')}\n  }\n}\n`;
  return css;
}

/** Tailwind 4 reads tokens from CSS. With strict, the framework's own palette, corners and shadows are removed. */
export function toTailwind(c, { strict = false } = {}) {
  const g = groups(c); const out = [];
  const put = (k, v) => out.push(`  --${k}: ${v};`);
  if (strict) for (const k of ['color', 'font', 'text', 'radius', 'shadow']) put(`${k}-*`, 'initial');
  for (const [k, v] of Object.entries(c.color.light)) put(`color-${k}`, v);
  for (const [k, t] of g.fonts) put(`font-${k}`, stack(t));
  for (const [k, v] of g.steps) {
    put(`text-step-${k}`, v);
    if (!k.startsWith('down') && Number(k) >= 2) { put(`text-step-${k}--line-height`, c.type.display.leading ?? 1.1); put(`text-step-${k}--letter-spacing`, `${c.type.display.tracking ?? 0}em`); }
    else put(`text-step-${k}--line-height`, c.type.text.leading ?? 1.5);
  }
  for (const [k, v] of g.radius) put(`radius-${k}`, v);
  if (c.motion?.ease) put('ease-settle', c.motion.ease);
  if (c.layout?.page) put('container-page', `${round(c.layout.page / 16)}rem`);
  if (c.layout?.measure) put('container-measure', c.layout.measure);
  return `${HEAD}/* Import after: @import "tailwindcss"; */\n@theme {\n${out.join('\n')}\n}\n${darkCss(c, 'color-')}`;
}

/** Design Tokens Community Group format. */
export function toJson(c) {
  const g = groups(c);
  const colour = (v) => { const p = parse(v); return { $value: { colorSpace: 'srgb', components: [p.r, p.g, p.b].map((n) => round(n)), alpha: p.a, hex: toHex(p) } }; };
  const px = (n) => ({ value: round(n, 2), unit: 'px' });
  const doc = { $description: `${c.project?.name ?? 'Project'}: ${c.direction?.idea ?? ''}`.trim(), color: { $type: 'color' }, font: {}, size: { $type: 'dimension' }, space: { $type: 'dimension' }, radius: { $type: 'dimension' }, duration: { $type: 'duration' } };
  for (const theme of ['light', 'dark']) if (c.color[theme]) doc.color[theme] = Object.fromEntries(Object.entries(c.color[theme]).map(([k, v]) => [k, { ...colour(v), ...(c.color.names?.[k] ? { $description: c.color.names[k] } : {}) }]));
  for (const [k, t] of g.fonts) doc.font[k] = { family: { $type: 'fontFamily', $value: [t.family, ...(t.fallback ?? '').split(',').map((f) => f.trim()).filter(Boolean)] }, weight: { $type: 'fontWeight', $value: t.weight ?? 400 } };
  for (const width of ['small', 'large']) doc.size[width] = Object.fromEntries((c.type.scale.steps ?? [-1, 0, 1, 2, 3, 4, 5]).map((s) => [stepName(s), { $value: px(c.type.scale[width].base * c.type.scale[width].ratio ** s) }]));
  doc.space = { $type: 'dimension', ...Object.fromEntries((c.space?.steps ?? []).map((m, i) => [String(i + 1), { $value: px(m * (c.space.base ?? 8)) }])) };
  for (const [k, v] of Object.entries(c.shape?.radius ?? {})) if (typeof v === 'number') doc.radius[k] = { $value: px(v) };
  for (const [k, v] of g.time) doc.duration[k] = { $value: { value: v, unit: 'ms' } };
  const curve = c.motion?.ease?.match(/cubic-bezier\(([^)]+)\)/);
  if (curve) doc.easing = { settle: { $type: 'cubicBezier', $value: curve[1].split(',').map(Number) } };
  return JSON.stringify(doc, null, 2) + '\n';
}
