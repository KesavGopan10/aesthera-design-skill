# Design system

**Only asked about fonts?** Read the type half of `knowledge/type-and-colour.md`, choose with `find fonts` and `specimen`, and use section 4 below. Deliver the choice, the loading code and the CSS. No contract, palette or directions.

Turn the chosen direction into a contract, then into code. Read `knowledge/type-and-colour.md` first.

## 1. If the project already has a system

Find it before writing anything: CSS variables, a Tailwind theme, a token file, a component library, a brand guide. Extend it and keep its names. Record what exists in the contract so later work follows it. Propose changes; do not replace silently.

## 2. Write the contract

Save as `.aesthera/design.json`. Start from `templates/design.json`. Everything the site needs to stay consistent lives here.

- **project**: name, what it is, audience, the job of the page, surface
- **direction**: name, idea, source, signature, axes, lead style and guest trait
- **color**: roles, not hues. `light` is required; add `dark` when the audience will want it
- **type**: display, text and, only if needed, mono, with fallbacks and scale
- **space, shape, motion, layout**
- **references**: `id` from the library or `url` for any other page, and what was taken
- **rejected**, **decisions**, **open**: with reasons, so the next session does not reopen them

### Colour roles

| Role | For | Contrast needed |
|---|---|---|
| `ground` | page | - |
| `surface` | anything raised or set apart | - |
| `ink` | main text | 4.5 on ground and surface; aim for 7 |
| `muted` | secondary text | 4.5 on ground and surface |
| `line` | decorative rules | none, but never the only sign of a control |
| `edge` | borders of inputs and controls | 3 on ground |
| `accent` | the main action and one signature use | 3 on ground |
| `on-accent` | text on the accent | 4.5 on accent |
| `focus` | keyboard focus ring | 3 on ground |
| `positive`, `warning`, `danger` | states, always with words | 4.5 on ground |

Add named extras when the idea needs them, such as `glaze-ash`. Name them for what they are. `tokens` checks only the pairs it knows: add `on-glaze-ash` for text on that colour, or list others under `color.pairs`, such as `["ink", "glaze-ash", 4.5]`.

**When does dark appear?** By default the generated file follows the computer, so a person whose computer is dark will never see the light page they chose. If they have not agreed to a dark look, set `"darkWhen": "chosen"` in `color`; it then appears only with `data-theme="dark"`.

**Does the accent sit on something else?** On a coloured page the main button may stand on a panel. Name that colour in `"accentOn": "panel"`, and the accent is checked there instead.

A dark theme is a second design, not an inversion. Lower the chroma of large areas, raise the lightness of text and accent, and check every pair again.

### Type scale

Give the body size and a ratio for small and large screens. `tokens` produces fluid sizes from them. Quiet tools suit 1.15 to 1.2. Pages that persuade suit 1.25 to 1.5. The opening headline may sit outside the scale if the idea needs it. For older or tired eyes, start at 18 px and set `type.min`, so that nothing falls below it.

### Shape and motion

Write radius as a **rule**: "controls 4, panels 0, photographs keep their natural edge". Give three durations and one curve with a reason: "settles like a heavy drawer".

## 3. Generate the tokens

```
tokens .aesthera/design.json --format css --out src/styles/tokens.css
tokens .aesthera/design.json --format tailwind --out src/styles/theme.css
tokens .aesthera/design.json --format json --out tokens.json
```

It stops when text contrast fails, and suggests the nearest colour that passes. Change the contract, not the generated file. For a site in a single HTML file, paste the result into the page and run `scan` at the end, because the two can drift apart.

Use the format the project already uses. Tailwind 4 reads tokens from CSS with `@theme`. For Tailwind 3, use the CSS file and refer to the variables in the config.

## 4. Fonts

- Choose with `find fonts`. Each record carries its licence.
- Prefer self-hosted `woff2` files, only the weights used, with `font-display: swap`. Preload the one used in the opening.
- Hosting them yourself means downloading files. If you need permission for that, load them from the service as shown below, and offer the download as a next step.
- **An ordinary stylesheet link to a font service blocks the page.** Visitors see nothing until that server answers. If you do not host the files yourself, load it without blocking:

  ```html
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="FONT_URL" media="print" onload="this.media='all'">
  <noscript><link rel="stylesheet" href="FONT_URL"></noscript>
  ```

- **Then make the swap invisible.** Choose a fallback of similar width: a condensed or very wide display face needs Impact, Arial Narrow or a scaled fallback, not plain Arial. Tune it with `@font-face { font-family: "Name fallback"; src: local("Arial"); size-adjust: 92%; ascent-override: 95% }`, and compare `render` with `render --without fonts` until the lines break alike.
- Set line lengths in `em` or `rem`. `ch` depends on the font, so the text rewraps when the font arrives.
- Check that every language on the site is covered, and that numbers line up if there are any (`knowledge/type-and-colour.md`).
- For a build with npm, the `@fontsource` packages hold most Google families; check that the package exists. The variable ones call themselves "<Name> Variable", so put both names in the font stack.
- Copying files by hand: take every subset you need. Polish letters and most currency signs are in `latin-ext`, not in `latin`.
- Make form controls inherit: `button, input, select, textarea { font: inherit }`.
- Loading from a font service sends visitors' addresses to it. Mention that if the site serves the EU, or privacy matters.

## 5. Component rules

Write rules for the pieces this site has, not for a full catalogue. Each rule covers anatomy, states, spacing and one thing that makes it belong to this design. Buttons, links, inputs, navigation and the main repeated item are usually enough.

Where behaviour is hard (menus, dialogs, date pickers, combo boxes), use native elements or an unstyled accessible library (`find components unstyled --category foundation`) and design the look yourself.

## 6. Hand over

Show the person a short summary: the palette with each colour's job, the type with a sample line, the rule for corners, and how things move. Explain each in one plain sentence. Then go to `build.md`.
