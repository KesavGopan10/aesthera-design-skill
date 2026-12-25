# Type and colour

## Choosing type

**Start with a voice, not a name.** Say how the subject would speak: "a patient engineer", "a loud greengrocer", "a careful archivist". Then search with those words:

```
find fonts sturdy industrial --role display --use fresh
find fonts calm reading --role text --script cyrillic
```

Each record has a popularity rank and a `use` label. `worn` faces are the ones generated pages default to. They are fine as quiet text, and weak as a voice.

**Look at the letters you will set.** Check the actual headline: its capitals, its numbers, its odd pairs. A face with a wonderful *g* is no help to a headline without one. This sets several faces in your own words, in one picture, and measures them:

```
specimen "Bitter, IBM Plex Sans" --lines "A slow month, already covered|Body text in every language you need"
```

**Tools and tables: function before freshness.** For dense screens and money, a common face that works beats a rare one that does not.

**How many?** One family with real range is enough for many sites. Two should differ clearly in role: one speaks, one explains. Three need a reason, such as code.

Pairs work when they share proportion and differ in structure, or come from the same period. Two similar sans-serifs look like a mistake.

**Ways to give type character without a rare font**: set it much larger or much smaller than expected, use the width axis, use real small capitals or old-style figures, hang the punctuation, indent instead of spacing, let one line run off the grid.

### Setting it

| | Start with |
|---|---|
| Body size | 16 to 18 px on phones, 17 to 20 px on desktop |
| Line length | 45 to 75 characters |
| Line height | 1.45 to 1.65 for text, 0.9 to 1.15 for large headlines |
| Letter spacing | 0 for text; -0.01 to -0.03 em for large sans; +0.03 to +0.08 em for capitals |
| Weight | At least 200 units between text and emphasis |
| Numbers | `tabular-nums` in tables, prices and counters, after checking that the font obeys it |

Use `text-wrap: balance` on headlines and check for a single word on the last line. Do not justify text on the web. Keep long passages out of capitals. On dark grounds add a little line height and do not go below weight 400.

**Numbers and money.** More than a quarter of the library's Google families ignore `tabular-nums`, so their columns come out crooked. Use `find fonts <words> --figures tabular`, and check that bold digits keep the same width if totals are bold. Beyond the font:

- `Intl.NumberFormat` writes a hyphen for negatives. Replace it with a real minus, `\u2212`, which is as wide as a digit in most faces.
- Some languages leave four-digit amounts ungrouped. `useGrouping: 'always'` keeps a column regular.
- Units can be long ("1 284 500,70 грн"). Test the longest amount at 320 px, and never let an amount break across lines.

**Languages.** Check that the face covers every language used, letter by letter: "Cyrillic" does not promise Ukrainian ґ, ʼ or ₴. `find fonts --script ukrainian` uses tested letters. Set `lang` correctly: `uk` is Ukrainian, `en-GB` is British English. Arabic, Hebrew, Indic and East Asian text need their own faces, larger line height, and no letter spacing. Leave 30 to 40 percent more room for German or Finnish.

**Licences.** Fonts in the library state theirs. SIL OFL allows self-hosting. Fontshare faces are free to use, but their files may not be passed on. For any other font, have the person confirm they hold a web licence.

## Choosing colour

**Take it from something.** Name the source for every main colour: the zinc bar, the inside of a mussel, a 1970s rail ticket. Sample real pictures when you have them. This gives you combinations you would not invent, and a story the person can tell.

**Choose the ground first.** It covers most of the screen and sets the mood more than the accent does. White, cream and near-black are only three of the options. Mid-tones and saturated grounds are rare and memorable; test the contrast early, since the ink must then be very dark or very light.

**Give each colour a job.** Proportion matters more than hue: about 70 percent ground, 20 to 25 percent ink and surface, 5 to 10 percent accent is a safe start. Break it on purpose.

**One accent is often enough.** If links, buttons, icons and headings all use it, it means nothing.

**Neutrals have a temperature.** Tint greys slightly toward the ground or against it. Pure grey beside a coloured ground looks dirty.

### Building a ramp

Work in OKLCH: its lightness steps look even. Hold the hue, change lightness, and let chroma peak in the middle. Drift the hue a few degrees toward blue in shadows, or toward yellow in lights, for a natural feel.

```css
--moss-1: oklch(96% 0.012 128);
--moss-5: oklch(62% 0.090 134);
--moss-9: oklch(28% 0.045 142);
```

### Checking it

- `contrast "#5c6b52" "#e9e4d4"` for a pair; `tokens` for the whole contract.
- Text 4.5:1. Text from 24 px, or 18.7 px bold, 3:1. Edges of controls 3:1.
- Look at the page in grey: is the order still clear?
- Never use colour alone for meaning. Add a word or a shape. About one man in twelve sees red and green differently.

### Reading a palette aloud

Explain colours by job and source, not by name: "The ground is the grey-green of unglazed stoneware. Text is iron oxide, almost black. The one bright colour is the cobalt you brush on before firing, and it only appears on things you can press."
