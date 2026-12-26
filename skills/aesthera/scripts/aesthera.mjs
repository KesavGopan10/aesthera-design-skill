#!/usr/bin/env node
// AESTHERA helper. One command, no packages to install. Run without arguments for help.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const HELP = `AESTHERA: Beyond templates. Beyond ordinary.

  find <set> <words>          Search the library. Sets: styles fonts references components trends moves platform sources tells
       --limit 5  --full  --json  --for <project name>  and filters: --use fresh --role display --industry finance --category 3d
  specimen <"Font A, Font B">  Set fonts in your own words and measure them. --lines "Headline|Body text" --out specimen.png
  directions <file.json>      Do these directions really differ?
  tokens [contract]           Contract to code. --format css|tailwind|json  --out <file>  --strict (Tailwind: remove its own palette)
  contrast <text> <ground>    Contrast of two colours, and the nearest that passes. --need 4.5
  scan <folder or file>       Find faults, default patterns and missing facts in code, and drift from the contract. --json --all
  render <url, file, folder>  Pictures and measured problems. --out .aesthera/render --widths 390,768,1440 --wait 0
       --steps 6 (pictures at 6 scroll positions)  --full (one unfolded picture per width)  --dark  --root <folder to serve>  --json
       --quick (one size, pictures only)  --do "click .menu; type #email = x; press Enter; wait .done" (also press j, drag .a to .b)
       --without fonts|webgl|motion (as if they failed or were refused)  --wait-for ".stage.is-ready"  --as-file (opened by double-click)
  film <url or file>          See movement: moments side by side, and what moved, for how long. --out .aesthera/film.png
       Without --on it films the arrival. --on "hover .card" | "click .menu" | "scroll 2400"   --do "steps to take first"
       --near ".card" (close-up)  --for 1600  --frames 9  --width 390  --reduced (as people who avoid motion see it)
  mockup <a.html> <b.html>..  Mock-ups side by side for a person to choose from, before anything is built. --out .aesthera/mockups
       --before <address, file or picture of the current page>   Says what each one lost, and which look alike. One page: before and after
  survive <before> <after>    What a redesign lost: links, form fields, ids, data attributes, titles, figures
  dna <url or file>           Colours, type, shapes and structure of a page. --shot <file.png> --wait 8000 (slow or 3D pages) --width 390 --json
  score <ratings.json>        Weighted score. --report .aesthera/render/report.json
  ledger add <contract> | list | forget <name|--all>
  verify [set]                Re-check links, versions and licences. --older-than <days> --write`;

const FLAGS = new Set(['full', 'json', 'strict', 'write', 'all', 'dark', 'help', 'quick', 'as-file', 'reduced']);
function parseArgs(argv) {
  const rest = []; const opts = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { rest.push(argv[i]); continue; }
    const [key, inline] = argv[i].slice(2).split(/=(.*)/s);
    if (FLAGS.has(key)) opts[key] = true;
    else if (inline !== undefined) opts[key] = inline;
    else { if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new Error(`--${key} needs a value.`); opts[key] = argv[++i]; }
  }
  return { rest, opts };
}
const json = (path) => { if (!path) throw new Error('Give the path of a JSON file.'); if (!existsSync(path)) throw new Error(`There is no file at ${path}.`); try { return JSON.parse(readFileSync(path, 'utf8')); } catch (e) { throw new Error(`${path} is not valid JSON: ${e.message}`); } };
// Page titles and file contents are printed too. Without control characters they cannot steer the terminal.
const plain = (text) => String(text).replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '');
const say = (...lines) => console.log(plain(lines.filter((l) => l !== undefined && l !== null).join('\n')));
const number = (v, name) => { const n = Number(v); if (!Number.isFinite(n)) throw new Error(`--${name} needs a number.`); return n; };

const commands = {
  async find([set, ...words], { limit, full, json: asJson, for: seed, ...filters }) {
    const { SETS, search, print } = await import('./lib/library.mjs');
    if (!SETS.includes(set)) throw new Error(`Choose what to search: ${SETS.join(', ')}.`);
    const { total, results, also, unmatched, weak } = search(set, words, { filters, limit: number(limit ?? 5, 'limit'), seed });
    if (asJson) return say(JSON.stringify([...results, ...also], null, 1));
    if (!results.length && !also.length) return say(set === 'moves' ? 'No move matches. Search for a plain verb (press, pour, sort, open, turn), or use a filter alone: --level expressive.' : `Nothing in ${set} matches. Try fewer or broader words, or go without.`);
    if (weak) say('Nothing fits well. These are only loosely related, so trust your own judgement first:', '');
    if (results.length) say(print(set, results, { full }), '');
    if (also.length && results.length) say(`Few entries matched your words. Others that fit only the filter: ${also.map((i) => i.name).join(', ')}.`, '');
    else if (also.length) say('-- No entry matched your words. These only match the filter:', '', print(set, also, { full }), '');
    say(`${results.length} of ${total} matches shown.${full ? '' : ' Add --full for all details.'}${unmatched.length ? ` No entry mentions: ${unmatched.join(', ')}.` : ''}`);
  },

  async specimen(rest, { lines, out = join('.aesthera', 'specimen.png') }) {
    const names = rest.join(' ').split(',').map((s) => s.trim()).filter(Boolean); if (!names.length) throw new Error('Name the fonts, with commas between: specimen "Bitter, IBM Plex Sans" --lines "Your headline|A sentence of body text"');
    if (names.length > 8) throw new Error('Compare at most 8 fonts at a time.');
    const { specimen } = await import('./lib/type.mjs'); const { results, image } = await specimen(names, { lines: (lines ?? 'Every page starts with a sentence|The quick check: read this line at arm’s length, then look for letters that trip you up.').split('|') });
    for (const r of results) {
      if (r.failed) { say(`${r.name}: did not load. Check the spelling and the connection.`, ''); continue; }
      const gaps = Object.entries(r.missing).filter(([, v]) => v).map(([k, v]) => `${k} (${v.length > 8 ? 'most letters' : [...v].join(' ')})`);
      say(`${r.name}${r.unlisted ? '  (not in the library, so check its licence)' : ''}`, `   digits: ${{ 'by-default': 'all one width', 'on-request': 'one width with font-variant-numeric: tabular-nums', uneven: `different widths, and tabular-nums changes nothing (${r.range.join(' to ')} per 100 px)` }[r.figures]}${r.figures !== 'uneven' && !r.boldSame ? '; bold digits have another width' : ''}`,
        `   money signs: ${[...r.signs].join(' ')}`, `   missing letters: ${gaps.join(', ') || 'none in the languages tested'}`, '');
    }
    if (results.every((r) => r.failed)) return 1;
    mkdirSync(dirname(resolve(out)), { recursive: true }); writeFileSync(out, image); say(`Look at ${out.replaceAll('\\', '/')}: your words, a block of amounts and the easily confused letters, at twice the size.`);
    return results.some((r) => r.failed) ? 1 : 0;
  },

  async directions([file]) {
    const { compare, readLedger } = await import('./lib/axes.mjs');
    const out = compare(json(file), readLedger());
    for (const p of out.pairs) say(`${p.a} / ${p.b}: differ on ${p.different} of 9${p.same.length ? ` (same ${p.same.join(', ')})` : ''}`);
    for (const e of out.errors) say(`FAIL  ${e}`);
    for (const w of out.warnings) say(`NOTE  ${w}`);
    say(out.ok ? 'The descriptions differ enough. Now make sure that the designs do.' : 'Not different enough yet.');
    return out.ok ? 0 : 1;
  },

  async tokens([path = join('.aesthera', 'design.json')], { format = 'css', out, strict }) {
    const t = await import('./lib/tokens.mjs');
    const make = { css: t.toCss, tailwind: (c) => t.toTailwind(c, { strict }), json: t.toJson }[format];
    if (!make) throw new Error('--format is css, tailwind or json.');
    const contract = json(path); const { errors, notes, checked } = t.validate(contract);
    for (const e of errors) console.error(`FAIL  ${e}`);
    for (const n of notes) console.error(`NOTE  ${n}`);
    if (errors.length) { console.error('Nothing was written. Fix the contract and run this again.'); return 1; }
    const text = make(contract);
    if (!out) return process.stdout.write(text) && 0;
    mkdirSync(dirname(resolve(out)), { recursive: true }); writeFileSync(out, text); say(`Wrote ${out}. ${checked} colour pairs were checked and pass.`);
  },

  async contrast([fg, bg], { need = 4.5 }) {
    const { contrast, nudge, parse } = await import('./lib/color.mjs');
    if (!fg || !bg) throw new Error('Give two colours, for example: contrast "#666" "#fff"');
    for (const c of [fg, bg]) if (!parse(c)) throw new Error(`Cannot read the colour "${c}". Quote it, and use hex, rgb(), hsl(), oklch() or oklab().`);
    const got = contrast(fg, bg); const want = number(need, 'need');
    say(`${got.toFixed(2)}:1   small text ${got >= 4.5 ? 'passes' : 'fails'} (4.5)   large text and control edges ${got >= 3 ? 'pass' : 'fail'} (3)`);
    if (got < want) { const fix = nudge(fg, bg, want); say(fix ? `Nearest text colour that reaches ${want}: ${fix}` : `No lightness of this hue reaches ${want} on that ground. Change the ground.`); return 1; }
  },

  async scan([root = '.'], { json: asJson, all, contract }) {
    const { scan } = await import('./lib/scan.mjs');
    if (!existsSync(root)) throw new Error(`There is nothing at ${root}.`);
    const r = scan(root, { contract });
    if (asJson) return say(JSON.stringify(r, null, 1));
    if (!r.files) { say('No HTML, CSS or component files found here.'); return 1; }
    const verdict = r.habit < 15 ? 'few default patterns' : r.habit < 40 ? 'some default patterns' : r.habit < 70 ? 'mostly default patterns' : 'almost entirely default patterns';
    say(`Read ${r.files} files. Default-pattern pressure ${r.habit}/100: ${verdict}.`, 'This counts patterns in code. It does not judge taste, so look at the page as well.');
    if (r.faults.length) { say('', 'Faults you can see in the code (fix these before any styling):'); for (const f of r.faults) say(`  ${f.title}  (${f.places.length}x). ${f.why}`, ...f.places.slice(0, all ? 50 : 3).map((p) => `    ${p.file}:${p.line}  ${p.sample}`)); }
    for (const f of r.findings) {
      say('', `${f.id}  ${f.title}  (${f.count}x, weight ${f.weight})  e.g. ${f.sample}`);
      for (const p of f.places.slice(0, all ? 50 : 3)) say(`    ${p.file}:${p.line}  ${p.sample}`);
      say(`    Why: ${f.why}`, `    Instead: ${f.instead}`);
    }
    if (r.missing.length) { say('', `Still missing before launch (${r.missing.length}):`); for (const m of r.missing.slice(0, all ? 200 : 20)) say(`    ${m.file}:${m.line}  ${m.sample}${m.count > 1 ? `  (${m.count}x)` : ''}`); if (!all && r.missing.length > 20) say(`    and ${r.missing.length - 20} more, see --all`); }
    const kept = Object.keys(r.exceptions); if (kept.length) say('', `Accepted in the contract: ${kept.join(', ')}`);
    if (r.drift) {
      const { colours, faces, corners } = r.drift; const n = colours.length + faces.length + corners.length;
      say('', n ? `Drift from ${relative('.', r.contract) || r.contract}:` : 'No drift from the contract.');
      for (const [label, list] of [['colour', colours], ['font', faces], ['corner', corners]]) for (const d of list.slice(0, all ? 100 : 8)) say(`    ${label} ${d.value} is not in the contract (${d.count}x, ${d.at})`);
    }
  },

  async render([target], o) {
    if (!target) throw new Error('Give a web address, an HTML file or a folder with index.html.');
    const { render } = await import('./lib/render.mjs');
    const widths = o.widths?.split(',').map((w) => number(w, 'widths'));
    if (widths?.some((w) => w < 240 || w > 3840)) throw new Error('--widths go from 240 to 3840.');
    const without = o.without?.split(',').map((w) => w.trim()); if (without?.some((w) => !['fonts', 'webgl', 'motion'].includes(w))) throw new Error('--without takes fonts, webgl or motion, with commas between.');
    const r = await render(target, { widths, out: o.out, wait: number(o.wait ?? 0, 'wait'), steps: o.steps && number(o.steps, 'steps'), dark: o.dark, full: o.full, quick: o.quick, without, waitFor: o['wait-for'], asFile: o['as-file'], do: o.do, root: o.root, contract: o.contract });
    if (o.json) return say(JSON.stringify(r, null, 1));
    if (r.quick) { say(`Pictures only, nothing measured. Took ${r.seconds}s.`, ...Object.values(r.shots).flatMap(Object.values).map((p) => `  ${p.replaceAll('\\', '/')}`)); return r.incomplete.length ? (say(...r.incomplete), 1) : 0; }
    const label = { blocker: 'BLOCKER', fix: 'FIX    ', look: 'LOOK   ' };
    if (r.incomplete.length) say('NOT FINISHED. Do not rely on the counts below.', ...r.incomplete.map((m) => `  ${m}`), ...(r.facts.weight ? [] : ['  The keyboard, font, weight and default-pattern checks did not run.']), '');
    say(`${r.counts.blocker} blockers, ${r.counts.fix} to fix, ${r.counts.look} to look at. Took ${r.seconds}s.`);
    for (const i of r.issues) {
      say('', `${label[i.level]} ${i.title}${i.count > 1 ? ` (${i.count}x)` : ''}${i.widths ? `  [${i.widths.join(', ')}]` : ''}`);
      for (const p of i.places.slice(0, 3)) say(`          ${p.at}${p.text ? `  "${p.text}"` : ''}${p.detail ? `  ${p.detail}` : ''}`);
      if (i.note) say(`          ${i.note}`);
    }
    if (r.habits.length) { say('', 'Default patterns seen on the page (fine if you can say why this subject needs them):'); for (const h of r.habits) say(`  ${h.id}  ${h.title}: ${h.sample}`); }
    const f = r.facts; const worst = Object.entries(f.widths).sort((x, y) => (y[1].cls ?? 0) - (x[1].cls ?? 0))[0];
    say('', `Weight ${f.weight?.total ?? '?'} KB in ${f.weight?.requests ?? '?'} files${f.weight?.development ? ' (development server, so not the real size)' : ''}. Worst layout shift ${worst?.[1].cls ?? '?'}${worst?.[1].cls ? ` at ${worst[0]}` : ''}. Keyboard stops checked: ${f.keyboardStopsPhone ?? 0} on the narrowest size, ${f.keyboardStops ?? 0} on the widest.${f.layoutAlsoAt?.length ? ` Layout also checked at ${f.layoutAlsoAt.join(', ')}.` : ''}`);
    if (f.fonts?.length) say(`Fonts drawn: ${f.fonts.map((x) => (x.missing ? `${x.asked} MISSING, drew ${x.drawn}` : x.asked)).join('; ')}`);
    say('', 'Now look at the pictures:', ...Object.entries(r.shots).flatMap(([w, s]) => Object.entries(s).map(([k, p]) => `  ${p.replaceAll('\\', '/')}  ${{ first: `first screen at ${w}`, page: `whole page at ${w}, folded into columns`, full: `whole page at ${w}, unfolded`, scroll: `scroll positions at ${w}` }[k]}`)));
    for (const n of r.notes) say(n);
    say(r.state ? `This is the page after: ${r.state}` : 'Only the page as it first appears was checked. See menus, errors and other states with --do.', 'Not checked: real phones, other browser engines, screen readers, and whether it is any good. "0 blockers" does not mean that the layout works.');
    return r.counts.blocker || r.incomplete.length ? 1 : 0;
  },

  async film([target], o) {
    if (!target) throw new Error('Give a web address, an HTML file or a folder with index.html.');
    const { film } = await import('./lib/film.mjs'); const out = o.out ?? join('.aesthera', 'film.png');
    const r = await film(target, { on: o.on, setup: o.do, near: o.near, out, length: number(o.for ?? 1600, 'for'), count: number(o.frames ?? 9, 'frames'), width: number(o.width ?? 1280, 'width'), wait: number(o.wait ?? 0, 'wait'), reduced: o.reduced, root: o.root });
    if (o.json) return say(JSON.stringify({ ...r, sheet: undefined }, null, 1));
    const what = (m) => `${m.count > 1 ? `${m.count} x ` : ''}${m.at}  ${m.props.slice(0, 5).join(', ')}  ${m.scroll ? 'follows the scroll' : m.ms === null ? '' : `${m.ms} ms`}${m.loops ? ', never stops' : ''}${m.stagger ? `, one every ${m.stagger} ms` : ''}${m.scroll || !m.curve ? '' : `, ${m.curve}`}`;
    const once = r.moves.filter((m) => !m.loops); const loops = r.moves.filter((m) => m.loops);
    say(r.changed ? `${r.changed}% of the picture changed, in ${r.frames} frames.` : r.moves.length || r.scripted.length ? 'Only small things moved: less than 1% of the picture changed.' : `Nothing moved${o.on ? ` after "${o.on}"` : ' while the page arrived'}.`);
    if (once.length) say('', 'Moved once:', ...once.slice(0, 14).map((m) => `  ${what(m)}`), once.length > 14 ? `  and ${once.length - 14} more kinds` : null);
    if (loops.length) say('', 'Never stops:', ...loops.slice(0, 8).map((m) => `  ${what(m)}`));
    if (r.scripted.length) say('', 'Moved by a script, step by step:', ...r.scripted.sort((a, b) => b.n - a.n).slice(0, 8).map((s) => `  ${s.at}  ${s.props.slice(0, 5).join(', ')}  (${s.n} changes)`));
    if (r.canvas) say('', `${r.canvas} canvas or video on the page. What moves inside cannot be measured, only seen.`);
    const heavy = r.moves.filter((m) => m.heavy.length); const notes = [];
    if (heavy.length) notes.push(`HEAVY  ${[...new Set(heavy.map((m) => `${m.at} moves ${m.heavy.join(', ')}`))].slice(0, 4).join('; ')}. The page is laid out again for each frame. Use transform, clip-path or opacity.`);
    if (r.reduced && once.some((m) => m.ms > 250 && m.props.some((p) => /transform|translate|scale|rotate|clip-path/.test(p)))) notes.push('TRAVEL Things still travel for people who asked for less motion.');
    if (r.reduced && loops.length) notes.push('LOOP   Something never stops for people who asked for less motion.');
    if (r.late > 3) notes.push(`LATE   ${r.late} frames took more than 50 ms (longest ${r.longest}). Recording costs time too, so check with a real device.`);
    if (r.shift > 0.02) notes.push(`SHIFT  Content jumped by ${r.shift} while this happened.`);
    if (notes.length) say('', ...notes);
    say('', `Now look at ${out.replaceAll('\\', '/')}: ${r.times.length} moments, from ${r.times[0] ?? 0} to ${r.times.at(-1) ?? 0} ms.`);
  },

  async mockup(files, o) {
    if (!files.length) throw new Error('Give the mock-ups: mockup a.html b.html c.html --before http://localhost:3000');
    if (files.length > 6) throw new Error('Show at most six. Three is easier to choose from.');
    const { mockup } = await import('./lib/mockup.mjs'); const r = await mockup(files, { before: o.before, out: o.out, root: o.root }); if (o.json) return say(JSON.stringify(r, (k, v) => (k === 'shapes' ? undefined : v), 1));
    const facts = (i) => (i.picture ? `colour ${i.colour} (only a picture, so nothing else could be measured)` : `colour ${i.colour}, largest words ${i.contrast} x body, ${i.actions} things to use, ${i.texts} pieces of text, ${i.moves} kinds of movement on arrival`);
    if (r.before) say(`${r.pair ? 'Before' : 'Now'}  ${facts(r.before)}`, ''); let bad = 0;
    for (const i of r.items) { const notes = [...i.lost, i.wide ? 'WIDE     It scrolls sideways on a phone.' : null, i.title ? null : 'NAME     Give it a <title>, and its idea in <meta name="description">.', ...i.errors.map((e) => `ERROR    ${e.slice(0, 160)}`)].filter(Boolean); bad += i.lost.length; say(`${r.pair ? 'After' : i.letter}  ${i.title}: ${facts(i)}`, ...notes.map((n) => `   ${n}`)); }
    const same = r.pairs.filter((p) => p.share > 0.6); if (same.length) say('', ...same.map((p) => `ALIKE    ${p.a} and ${p.b} put the same shapes in the same places (${Math.round(p.share * 100)}%). Give the person a real choice.`));
    if (bad) say('', 'Losing something is allowed when you can say what the visitor gets for it. If you cannot, improve it before you show it.');
    const dir = r.out.replaceAll('\\', '/'); say('', r.pair ? `Look at ${dir}/sheet.png: before above, after below.` : `Look at ${dir}/sheet.png. The person can open ${dir}/index.html to try them, see them move, and copy their choice.`);
  },

  async survive([before, after]) {
    if (!before || !after) throw new Error('Give the page before and after: survive old/index.html new/index.html (files, folders or addresses).');
    const { survive } = await import('./lib/survive.mjs'); const r = await survive(before, after);
    const names = { links: 'link addresses', forms: 'forms', fields: 'form fields', ids: 'ids', data: 'data attributes', head: 'title and meta tags', figures: 'prices and figures' };
    for (const [k, v] of Object.entries(r)) { say(`${v.lost.length ? 'LOST   ' : 'ok     '}  ${names[k]}: ${v.kept} of ${v.before} kept${v.added.length ? `, ${v.added.length} new` : ''}`); for (const l of v.lost.slice(0, 20)) say(`           gone: ${l}${k === 'ids' && v.broken.includes(l) ? '   << still used by a script or link' : ''}`); for (const c of v.changed) say(`           differs: ${c}`); }
    const hard = r.links.lost.length + r.forms.lost.length + r.fields.lost.length + r.data.lost.length + r.ids.broken.length;
    say('', hard ? 'Explain each loss, or restore it.' : 'Nothing that visitors, scripts or analytics rely on was lost.', 'This compares the pages as they load. Also try the form and the menus.'); return hard ? 1 : 0;
  },

  async dna([target], o) {
    if (!target) throw new Error('Give a web address or an HTML file.');
    const { dna } = await import('./lib/render.mjs'); const d = await dna(target, { out: o.shot, wait: number(o.wait ?? 0, 'wait'), width: number(o.width ?? 1440, 'width') });
    if (o.json) return say(JSON.stringify(d, null, 1));
    const share = (l) => l.map((c) => `${c.value} ${Math.round(c.share * 100)}%`).join(', '); const t = d.type.display;
    if (d.refused) say(`${d.refused}. These numbers describe that page, not the design.`, '');
    say(`${d.title}  (${d.screens} screens tall, ${d.loading ? `at least ${d.weightKB} KB and still loading, so use --wait` : `${d.weightKB} KB seen`})`,
      `Painted colour   ${share(d.color.painted)}${d.color.pictures ? `; pictures ${Math.round(d.color.pictures * 100)}%` : ''}`,
      `Text colour      ${share(d.color.text)}`,
      t && `Largest type     ${t.family} ${t.size} px, weight ${t.weight}, line ${t.lineHeight}, tracking ${t.tracking}em${t.transform !== 'none' ? `, ${t.transform}` : ''}  "${t.text}"${d.type.drawn?.[0] ? `  (drawn with ${d.type.drawn[0].family})` : ''}`,
      `Faces            ${share(d.type.faces)}`, `Sizes            ${d.type.sizes.join(', ')}`, d.type.measure && `Line length      about ${d.type.measure} characters`,
      `Corners          ${d.geometry.radii.map((r) => `${r.value} (${r.count})`).join(', ') || 'none'}; ${d.geometry.shadows} shadows and ${d.geometry.gradients} gradients on ${d.geometry.boxes} boxes`,
      `Structure        ${d.structure.map((s) => `${s.kind}${s.align === 'left' ? '' : `/${s.align}`}`).join(' > ')}`,
      `Motion           ${d.motion.running} running; ${d.motion.libraries.join(', ') || 'no known library'}; ${d.motion.canvases.length} canvas${d.motion.canvases.length ? '. 3D often loads its models later or after a click, so the real weight can be much higher' : ''}`,
      'Take one principle from this and use it on different content. Do not copy the arrangement.');
  },

  async score([path], { report, json: asJson }) {
    const { score } = await import('./lib/score.mjs');
    const r = score(json(path), report ? json(report) : null);
    if (asJson) return say(JSON.stringify(r, null, 1));
    for (const c of r.rows) say(`${c.name.padEnd(14)} ${String(c.rating).padStart(4)}/10  x${String(c.weight).padStart(2)}  = ${c.points.toFixed(1)}`);
    say(`Total ${r.total}/100${r.total !== r.raw ? `  (was ${r.raw}, limited)` : ''}`); for (const l of r.limits) say(`  Limited to ${l.cap}: ${l.why}`);
    say(`Most to gain: ${r.gain.join(', ')}`, 'This is a structured opinion, not a certificate.');
  },

  async ledger([action, name], { all, label }) {
    const { readLedger, writeLedger, ledgerPath, checkAxes } = await import('./lib/axes.mjs'); const list = readLedger();
    if (action === 'list' || !action) return say(...(list.length ? list.map((e) => `${e.date}  ${e.label}: ${Object.values(e.axes).join(', ')}`) : ['Nothing remembered yet.']), `Kept in ${ledgerPath()} on this computer only.`);
    if (action === 'add') {
      const c = json(name ?? join('.aesthera', 'design.json')); const axes = c.direction?.axes; const wrong = checkAxes(axes, 'The contract'); if (wrong.length) throw new Error(wrong.join('\n'));
      const entry = { label: label ?? c.project?.name ?? 'Untitled', date: new Date().toISOString().slice(0, 10), axes };
      writeLedger([...list.filter((e) => e.label !== entry.label), entry]); return say(`Remembered "${entry.label}": its name, the date and nine words. Forget it with: ledger forget "${entry.label}"`);
    }
    if (action === 'forget') {
      if (!all && !name) throw new Error('Say which one to forget, or use --all.');
      const left = all ? [] : list.filter((e) => e.label !== name); if (left.length === list.length && !all) throw new Error(`"${name}" is not in the ledger.`);
      writeLedger(left); return say(`Forgot ${list.length - left.length}.`);
    }
    throw new Error('Use: ledger add <contract> | list | forget <name|--all>');
  },

  async verify([set], o) {
    const { SETS, verify } = await import('./lib/library.mjs'); const sets = set ? [set] : SETS.filter((s) => !['styles', 'trends', 'moves', 'tells'].includes(s));
    if (set && !SETS.includes(set)) throw new Error(`Choose from: ${SETS.join(', ')}.`);
    const t = await verify(sets, { write: o.write, olderThan: number(o['older-than'] ?? 0, 'older-than') });
    say('', `${t.ok} answer, ${t.blocked} refuse scripts (open those by hand), ${t.dead} are gone, ${t.unreachable} could not be reached. ${t.changed} packages have a newer version.${o.write ? '' : ' Nothing was changed; add --write to save dates and versions.'}`);
    return t.dead ? 1 : 0;
  },
};

try {
  const { rest: [name, ...rest], opts } = parseArgs(process.argv.slice(2));
  if (!name || opts.help || name === 'help') say(HELP);
  else if (!Object.hasOwn(commands, name)) throw new Error(`There is no command "${name}".\n\n${HELP}`);
  else process.exitCode = (await commands[name](rest, opts)) || 0;
} catch (e) {
  console.error(plain(e.message)); process.exitCode = 2;
}
