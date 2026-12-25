// Functions in this file are serialised and run INSIDE the page being measured.
// Each one must be self-contained: no imports, no references to outer variables.

/** Installs shared helpers on window.__a. Run once after every navigation. */
export function installHelpers() {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  /** Any CSS colour, including oklch() and color(), to [r,g,b,a] with 0..255 channels and 0..1 alpha. */
  const rgba = (css) => {
    if (cache.has(css)) return cache.get(css);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    const out = [d[0], d[1], d[2], d[3] / 255];
    cache.set(css, out);
    return out;
  };
  const hex = ([r, g, b]) => '#' + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
  const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
  const lum = (c) => {
    const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const shown = (el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility !== 'visible') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const opacity = (el) => { let o = 1; for (let n = el; n instanceof Element; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; };
  /** Hidden for sighted users on purpose, such as a skip link or a screen-reader label. */
  const srOnly = (el) => {
    for (let n = el; n instanceof Element && n !== document.body; n = n.parentElement) {
      const s = getComputedStyle(n); const r = n.getBoundingClientRect();
      if ((r.width <= 2 || r.height <= 2) && s.overflow !== 'visible') return true;
      if (s.clip !== 'auto' && s.position === 'absolute' && s.clip.startsWith('rect(0')) return true;
      if (s.clipPath === 'inset(50%)' || s.clipPath === 'inset(100%)') return true;
      if (r.right + scrollX <= 0 || r.bottom + scrollY <= 0) return true;
    }
    return false;
  };
  const name = (el) => {
    const id = el.id ? `#${el.id}` : '';
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter((c) => c && c.length < 28).slice(0, 2).map((c) => `.${c}`).join('') : '';
    return el.tagName.toLowerCase() + id + cls;
  };
  const words = (el, n = 48) => (el.innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  /** Elements that directly hold readable text, with the box of the text itself. */
  const texts = () => {
    const out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n = walk.nextNode(); n && out.length < 1500; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!el || seen.has(el) || !n.textContent.trim() || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION|TITLE)$/i.test(el.tagName)) continue;
      seen.add(el);
      if (!shown(el)) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const own = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(' ').replace(/\s+/g, ' ').trim();
      out.push({ el, own, x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height });
    }
    return out;
  };

  /** The page as a stack of full-width bands, top to bottom. */
  const bands = () => {
    const vw = document.documentElement.clientWidth;
    const big = (el) => {
      if (!shown(el) || /^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) return false;
      const s = getComputedStyle(el); const r = el.getBoundingClientRect();
      return s.position !== 'fixed' && r.height >= 70 && r.width >= vw * 0.5;
    };
    const total = document.documentElement.scrollHeight;
    const open = (node, depth) => {
      let kids = [...node.children].filter(big).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      // Absolutely placed children are usually backdrops; the flow is the content.
      const flow = kids.filter((k) => getComputedStyle(k).position !== 'absolute');
      if (flow.length) kids = flow;
      if (!kids.length || depth > 14) return [node];
      const tall = (el) => el.getBoundingClientRect().height > Math.max(total * 0.45, innerHeight * 2.2);
      if (kids.length === 1) {
        const share = kids[0].getBoundingClientRect().height / Math.max(1, node.getBoundingClientRect().height);
        if (tall(kids[0])) return open(kids[0], depth + 1);
        return share > 0.7 && !/^(SECTION|HEADER|FOOTER|ARTICLE|FORM)$/.test(node.tagName) ? open(kids[0], depth + 1) : [node];
      }
      // Children that mostly overlap are one composition, not a stack. A few may tuck under each other.
      const tucked = kids.filter((k, i) => i > 0 && k.getBoundingClientRect().top < kids[i - 1].getBoundingClientRect().bottom - 40).length;
      if (tucked > (kids.length - 1) / 3) return [node];
      return kids.flatMap((k) => (tall(k) ? open(k, depth + 1) : [k]));
    };
    return open(document.body, 0).slice(0, 40);
  };

  /** Describes how one band is composed. */
  const shape = (band) => {
    const vw = document.documentElement.clientWidth;
    const box = band.getBoundingClientRect();
    const area = Math.max(1, box.width * box.height);
    let row = { cols: 1, rows: 1, equal: false, cards: false, icons: false, area: 0 };
    for (const el of [band, ...band.querySelectorAll('*')].slice(0, 500)) {
      if (!shown(el) || el.closest('nav,svg,p')) continue;
      const kids = [...el.children].filter((k) => { const r = k.getBoundingClientRect(); return shown(k) && r.width >= vw * 0.1 && r.height >= 40; });
      if (kids.length < 2) continue;
      const first = kids[0].getBoundingClientRect();
      const line = kids.filter((k) => Math.abs(k.getBoundingClientRect().top - first.top) < 12);
      if (line.length < 2) continue;
      const span = el.getBoundingClientRect().width * el.getBoundingClientRect().height;
      if (span <= row.area) continue;
      const widths = line.map((k) => k.getBoundingClientRect().width);
      const boxed = line.filter((k) => {
        const s = getComputedStyle(k);
        return s.boxShadow !== 'none' || parseFloat(s.borderTopWidth) > 0 || rgba(s.backgroundColor)[3] > 0.02;
      });
      const headed = line.filter((k) => k.querySelector('h2,h3,h4,strong') && k.querySelector('p') && k.querySelector('svg,i,img'));
      row = {
        cols: line.length, rows: Math.ceil(kids.length / line.length), area: span,
        equal: Math.max(...widths) - Math.min(...widths) < Math.max(...widths) * 0.08,
        cards: boxed.length === line.length, icons: headed.length === line.length,
      };
    }
    const media = [...band.querySelectorAll('img,video,canvas,svg,picture,iframe')].filter(shown).map((m) => m.getBoundingClientRect())
      .filter((r) => r.width * r.height > area * 0.08);
    const bleed = media.some((r) => r.width >= vw * 0.96 && r.width * r.height > area * 0.45);
    const head = band.querySelector('h1,h2,h3');
    const align = head ? getComputedStyle(head).textAlign : getComputedStyle(band).textAlign;
    let headAlign = align === 'center' ? 'center' : align === 'right' || (align === 'end') ? 'right' : 'left';
    if (head && headAlign === 'left') {
      const r = document.createRange(); r.selectNodeContents(head); const b = r.getBoundingClientRect();
      if (b.left > vw * 0.42) headAlign = 'right';
    }
    let kind = 'column';
    if (band.querySelector('table') || band.matches('table')) kind = 'table';
    else if (bleed) kind = 'bleed';
    else if (row.cols >= 3 && row.equal && row.area > area * 0.2) kind = `grid${Math.min(row.cols, 6)}`;
    else if (row.cols >= 3 && row.area > area * 0.2) kind = 'mosaic';
    else if (row.cols === 2 && row.area > area * 0.2) kind = row.equal ? 'halves' : 'split';
    else if (band.querySelectorAll('li,dt,details').length >= 4) kind = 'list';
    else if (media.length) kind = 'column+media';
    return { el: band, tag: band.tagName.toLowerCase(), kind, align: headAlign, ...row, area: undefined, media: media.length, bleed, height: Math.round(box.height), top: Math.round(box.top + scrollY), heading: head ? words(head, 60) : '' };
  };
  window.__a = { rgba, hex, over, lum, ratio, shown, opacity, srOnly, name, words, texts, bands, shape };
  return true;
}

/** Reads the page's visual vocabulary: colour by painted area, type, geometry, structure, motion. */
export async function readDna() {
  const { rgba, hex, shown, texts, bands, shape, words, name } = window.__a;
  const vw = document.documentElement.clientWidth;
  const total = document.documentElement.scrollHeight;
  const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

  const painted = new Map(); let samples = 0; let pictures = 0;
  const steps = Math.min(14, Math.ceil(total / innerHeight));
  for (let s = 0; s < steps; s++) {
    scrollTo({ top: s * innerHeight, behavior: 'instant' });
    await new Promise((r) => requestAnimationFrame(r));
    for (let gx = 0.5; gx < 16; gx++) {
      for (let gy = 0.5; gy < 10; gy++) {
        const stack = document.elementsFromPoint((gx / 16) * vw, (gy / 10) * innerHeight);
        samples++;
        let hit = '#ffffff';
        for (const el of stack) {
          if (/^(IMG|VIDEO|CANVAS|PICTURE)$/.test(el.tagName)) { hit = null; break; }
          const c = getComputedStyle(el); const bg = rgba(c.backgroundColor);
          if (c.backgroundImage.includes('url(')) { hit = null; break; }
          if (bg[3] > 0.6) { hit = hex(bg); break; }
        }
        if (hit === null) pictures++; else painted.set(hit, (painted.get(hit) ?? 0) + 1);
      }
    }
  }
  scrollTo({ top: 0, behavior: 'instant' });

  const inks = new Map(); const faces = new Map(); const sizes = new Map();
  let display = null; let chars = 0; let caps = 0; let tracked = 0;
  for (const t of texts()) {
    const s = getComputedStyle(t.el); const n = t.own.length; const size = parseFloat(s.fontSize);
    chars += n;
    const add = (m, k) => m.set(k, (m.get(k) ?? 0) + n);
    add(inks, hex(rgba(s.color)));
    const family = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    add(faces, family); add(sizes, round(size, 0));
    if (s.textTransform === 'uppercase' && n > 2) { caps++; if (parseFloat(s.letterSpacing) > size * 0.04) tracked++; }
    if (n > 2 && t.y < total * 0.98 && (!display || size > display.size) && window.__a.opacity(t.el) > 0.3) {
      display = {
        size: round(size, 0), family, weight: s.fontWeight, style: s.fontStyle, transform: s.textTransform,
        lineHeight: s.lineHeight === 'normal' ? 'normal' : round(parseFloat(s.lineHeight) / size),
        tracking: s.letterSpacing === 'normal' ? 0 : round(parseFloat(s.letterSpacing) / size, 3),
        text: words(t.el, 60), at: name(t.el),
      };
    }
  }
  const top = (m, n, sum) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => ({ value: k, share: round(v / Math.max(1, sum)) }));

  const radii = new Map(); let shadows = 0; let boxes = 0; let gradients = 0; let blurs = 0; const gaps = new Map();
  for (const el of [...document.querySelectorAll('body *')].slice(0, 5000)) {
    if (!shown(el)) continue;
    const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (s.backgroundImage.includes('gradient(')) gradients++;
    if (s.backdropFilter && s.backdropFilter !== 'none') blurs++;
    if (s.rowGap && s.rowGap !== 'normal' && parseFloat(s.rowGap) > 0 && el.children.length > 1) gaps.set(round(parseFloat(s.rowGap), 0), (gaps.get(round(parseFloat(s.rowGap), 0)) ?? 0) + 1);
    const box = rgba(s.backgroundColor)[3] > 0.05 || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none';
    if (!box || r.width < 40 || r.height < 24) continue;
    boxes++;
    if (s.boxShadow !== 'none') shadows++;
    const rad = parseFloat(s.borderTopLeftRadius) || 0;
    const key = rad >= Math.min(r.width, r.height) / 2 - 1 && rad > 0 ? 'pill' : String(round(rad, 0));
    radii.set(key, (radii.get(key) ?? 0) + 1);
  }

  // Web components and frames keep their canvas out of sight of an ordinary search.
  const deep = (root, depth = 0) => [...root.querySelectorAll('canvas'), ...(depth > 4 ? [] : [...root.querySelectorAll('*')].flatMap((e) => { try { const inner = e.shadowRoot ?? (e.tagName === 'IFRAME' ? e.contentDocument : null); return inner ? deep(inner, depth + 1) : []; } catch { return []; } }))];
  const drawn = deep(document); const engines = [...new Set(drawn.map((c) => c.dataset.engine).filter(Boolean))];
  const canvases = drawn.filter((c) => c.getBoundingClientRect().width > 2).map((c) => { const r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), share: round((r.width * r.height) / (vw * innerHeight)) }; });
  const anims = document.getAnimations ? document.getAnimations() : [];
  const paras = texts().filter((t) => t.own.length > 90 && /^(P|LI|DIV|SPAN)$/.test(t.el.tagName));
  const measures = paras.map((t) => t.own.length / Math.max(1, Math.round(t.h / (parseFloat(getComputedStyle(t.el).lineHeight) || parseFloat(getComputedStyle(t.el).fontSize) * 1.2)))).sort((a, b) => a - b);

  return {
    title: document.title, lang: document.documentElement.lang || null,
    pageHeight: total, screens: round(total / innerHeight, 1),
    color: { painted: top(painted, 6, samples), pictures: round(pictures / Math.max(1, samples)), text: top(inks, 5, chars) },
    type: { display, faces: top(faces, 4, chars), sizes: [...sizes].sort((a, b) => b[0] - a[0]).map(([k]) => k).slice(0, 14), distinctSizes: sizes.size, capsLabels: caps, trackedCaps: tracked, measure: measures.length ? Math.round(measures[measures.length >> 1]) : null },
    geometry: { radii: [...radii].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([value, count]) => ({ value, count })), boxes, shadows, gradients, blurs, gaps: [...gaps].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k) },
    structure: bands().map(shape).map(({ el, ...s }) => s),
    motion: {
      running: anims.filter((a) => a.playState === 'running').length,
      libraries: [window.gsap && 'gsap', ...(engines.length ? engines : [window.__THREE__ && `three r${window.__THREE__}`]), document.querySelector('model-viewer') && 'model-viewer', window.Lenis && 'lenis', window.lenis && 'lenis', window.barba && 'barba', window.PIXI && 'pixi', window.BABYLON && 'babylon'].filter(Boolean),
      canvases,
    },
  };
}
