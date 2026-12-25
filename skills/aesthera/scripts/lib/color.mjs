// Colour parsing, contrast and OKLCH conversion. Pure functions, no dependencies.

const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

const NAMED = { white: '#ffffff', black: '#000000', red: '#ff0000', green: '#008000', blue: '#0000ff', gray: '#808080', grey: '#808080', transparent: '#00000000' };

function channel(token, scale) {
  if (token === undefined || token === 'none') return 0;
  return token.endsWith('%') ? (parseFloat(token) / 100) * scale : parseFloat(token);
}
const alphaOf = (token) => (token === undefined ? 1 : clamp(channel(token, 1)));

/** Parses hex, rgb(), hsl(), oklch(), oklab() and a few names. Returns {r,g,b,a} in 0..1, or null. */
export function parse(input) {
  if (!input) return null;
  const text = String(input).trim().toLowerCase();
  if (NAMED[text]) return parse(NAMED[text]);
  const hex = text.match(/^#([\da-f]{3,8})$/)?.[1];
  if (hex) {
    if (![3, 4, 6, 8].includes(hex.length)) return null;
    const full = hex.length <= 4 ? [...hex].map((c) => c + c).join('') : hex;
    const at = (i) => parseInt(full.slice(i, i + 2), 16) / 255;
    return { r: at(0), g: at(2), b: at(4), a: full.length === 8 ? at(6) : 1 };
  }
  const fn = text.match(/^(rgba?|hsla?|oklch|oklab)\(([^()]+)\)$/);
  if (!fn) return null;
  const parts = fn[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.slice(0, 3).some((p) => p !== 'none' && Number.isNaN(parseFloat(p)))) return null;
  const a = alphaOf(parts[3]);
  if (fn[1].startsWith('rgb')) {
    return { r: clamp(channel(parts[0], 255) / 255), g: clamp(channel(parts[1], 255) / 255), b: clamp(channel(parts[2], 255) / 255), a };
  }
  if (fn[1].startsWith('hsl')) {
    const h = ((parseFloat(parts[0]) % 360) + 360) % 360;
    const s = clamp(parseFloat(parts[1]) / 100);
    const l = clamp(parseFloat(parts[2]) / 100);
    const k = (n) => (n + h / 30) % 12;
    const f = (n) => l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return { r: f(0), g: f(8), b: f(4), a };
  }
  const L = channel(parts[0], 1);
  if (fn[1] === 'oklab') return { ...oklabToRgb(L, channel(parts[1], 0.4), channel(parts[2], 0.4)), a };
  return { ...oklchToRgb({ l: L, c: channel(parts[1], 0.4), h: parts[2] === 'none' ? 0 : parseFloat(parts[2]) }), a };
}

function oklabToLinear(L, A, B) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
function oklabToRgb(L, A, B) {
  const [r, g, b] = oklabToLinear(L, A, B).map((c) => clamp(toGamma(clamp(c))));
  return { r, g, b };
}
export function oklchToRgb({ l, c, h }) {
  const rad = (h * Math.PI) / 180;
  return oklabToRgb(l, c * Math.cos(rad), c * Math.sin(rad));
}
export function inGamut({ l, c, h }) {
  const rad = (h * Math.PI) / 180;
  return oklabToLinear(l, c * Math.cos(rad), c * Math.sin(rad)).every((v) => v >= -0.0005 && v <= 1.0005);
}
export function rgbToOklch({ r, g, b }) {
  const [lr, lg, lb] = [r, g, b].map(toLinear);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

export function toHex({ r, g, b }) {
  return '#' + [r, g, b].map((c) => Math.round(clamp(c) * 255).toString(16).padStart(2, '0')).join('');
}

/** Paints a translucent colour over an opaque one. */
export function over(top, bottom) {
  const a = top.a ?? 1;
  return { r: top.r * a + bottom.r * (1 - a), g: top.g * a + bottom.g * (1 - a), b: top.b * a + bottom.b * (1 - a), a: 1 };
}

export function luminance({ r, g, b }) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** WCAG 2 contrast ratio, from 1 to 21. Accepts strings or parsed colours. */
export function contrast(fg, bg) {
  const b = typeof bg === 'string' ? parse(bg) : bg;
  let f = typeof fg === 'string' ? parse(fg) : fg;
  if (!f || !b) throw new Error(`Cannot read the colour "${!f ? fg : bg}".`);
  if ((f.a ?? 1) < 1) f = over(f, b);
  const [hi, lo] = [luminance(f), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The closest colour to `fg` that reaches `target` contrast on `bg`. Only lightness
 * moves (chroma eases off if the result would leave sRGB), so the hue keeps its identity.
 */
export function nudge(fg, bg, target = 4.5) {
  const start = rgbToOklch(parse(fg));
  const ground = parse(bg);
  let best = null;
  for (let step = 0; step <= 200; step++) {
    for (const dir of [1, -1]) {
      const l = start.l + dir * step * 0.005;
      if (l < 0 || l > 1) continue;
      let c = start.c;
      while (c > 0.001 && !inGamut({ l, c, h: start.h })) c *= 0.95;
      const hex = toHex(oklchToRgb({ l, c, h: start.h }));
      if (contrast(hex, ground) >= target) { best = hex; break; }
    }
    if (best) return best;
  }
  return null;
}

/** Smallest angle between two hues. */
export const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
