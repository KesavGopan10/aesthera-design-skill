# Craft

The part visitors feel without noticing. Check it while building, not at the end.

## Structure

- One `h1`. Headings go down one level at a time. `header`, `nav`, `main`, `footer` are present.
- `lang` on `html`; a specific `title`; a useful description; the viewport tag without disabling zoom.
- Links go somewhere, buttons do something. A `div` with a click handler is neither.
- Lists are lists; comparisons are tables with headers. For tables, forms and baskets see `working-parts.md`.
- A skip link comes first when navigation is long.
- Source order matches visual order. Do not rearrange focus order with CSS.

## Everyone can use it

- **Keyboard**: every control is reachable, the order makes sense, the focus ring is obvious (at least 2 px, 3:1) and never hidden under a sticky header (`scroll-margin-top`).
- **Dialogs**: use `<dialog>` with `showModal()`. Focus moves in, Escape closes, focus returns.
- **Names**: every control has text or a label. Icon buttons have `aria-label`. Placeholders are not labels.
- **Pictures**: `alt` says what matters here; decoration gets `alt=""`.
- **Forms**: visible labels, the right `type` and `autocomplete`, errors beside the field in words, nothing lost on error.
- **Status**: messages that appear later use `role="status"`; urgent ones `role="alert"`.
- **Zoom**: usable at 200 percent, and at 320 px wide with no sideways scrolling.
- **Targets**: 24 px at the very least, 44 px for main actions on touch.
- **Forced colours**: borders and focus survive in high-contrast mode. Avoid removing outlines entirely; use `outline: 2px solid transparent` if you draw your own.

Add ARIA only when HTML has no element for the job. Wrong ARIA is worse than none.

## States

Each interactive part has: default, hover, focus-visible, active, disabled, and loading or error where they can happen. Each list has: empty, one item, many, too many. Each text has: very short, very long, and missing. Design the empty state as a first step, not an apology.

## Layout that holds

- Limit text to about 65 characters with a `max-width` in `em` (30 to 34 for most faces). `ch` changes when the font loads, and the text jumps. Use `minmax(0, 1fr)` in grids, so long words cannot push the page wide.
- `overflow-wrap: anywhere` for addresses, code and names from users.
- Reserve space for pictures with `width`, `height` or `aspect-ratio`.
- Use `dvh` or `svh` for full-height areas on phones, and never lock a height around text.
- Use logical properties (`margin-inline`, `inset-inline`) if the site may run right to left.
- `render` tests 320 to 1920 px and one low window. Drag the window yourself too: trouble hides **between** breakpoints and in **low** windows, where full-height openings collide. Let things flow rather than adding breakpoints.
- Alignment by eye: icons beside text usually need a small shift; round shapes should pass the line slightly.

## Speed

| | Aim for |
|---|---|
| Largest content visible | under 2.5 s on an ordinary phone |
| Reaction to a tap | under 200 ms |
| Layout shift | under 0.1 |
| Fonts | two to four files, under 150 KB together |
| Opening picture | under 200 KB as AVIF or WebP, with `fetchpriority="high"` |
| Script for a content page | under 100 KB compressed |

Lazy-load pictures below the first screen, never the opening one. Give `srcset` and `sizes`. Remove libraries used once.

## Details that show care

- Selection colour, underline offset and thickness, and caret colour match the design.
- Straight quotes and double hyphens become proper punctuation.
- Dates, prices and phone numbers follow local form; phone numbers and addresses are links.
- Non-breaking spaces between numbers and units.
- The 404 page and the share image belong to the same design.
- A print style for anything people print: menus, tickets, recipes.
- The favicon is legible at 16 px.

## Dark theme

Only when the audience wants it. Set `color-scheme`, use `light-dark()` or `prefers-color-scheme`, avoid pure black behind large areas of white text, reduce picture brightness slightly, and check every colour role again.
