# Changelog

## 1.1.1, 26 December 2026

After building a chosen mock-up from start to finish for the first time.

- The installer also works for Google Antigravity: `node install.mjs --antigravity`.
- `render` now holds scripts back, as a slow connection does, and reports a page that jumps when they arrive.
- `render` reports text that runs over the edge of its own button or card. Addresses such as `#/tasks` are no longer called dead links.
- Dark colours can wait until somebody chooses them (`darkWhen`), and the accent can be checked on another surface (`accentOn`).
- `mockup` with one page and `--before` makes a before-and-after, and no longer writes over the mock-ups.
- The guides now say what to do with buttons that never worked, pages that come later, and small changes to a chosen mock-up.

## 1.1.0, 26 December 2026

After the first feedback: a redesign had come out plainer than the page it replaced.

- **Mock-ups first.** For a new page or a redesign, the skill now shows working mock-ups of the real screen beside the current page, and builds nothing until one is chosen. New command: `mockup`.
- **A redesign has to beat the old page.** It lists what is alive in the current page before it changes anything, and measures lost colour, contrast of size, content and movement.
- **Movement.** A library of 23 working examples (`find moves`), a new motion guide, a way to research motion, and a command that films a page and reports what moved, for how long and with which curve: `film`.
- Checks can press single letters and drag things: `--do "press j"`, `--do "drag .card to .lane"`.
- Movement counts for more in the score. A redesign that is plainer than the original cannot pass 60.
- Library: 15 sources for motion, 4 reference sites, 1 component and 1 trend added.

## 1.0.0, 25 December 2026

First version.

- Workflows: starting from nothing, direction, design system, build, audit, critique, research, 3D, teaching.
- Library, checked on this date: 38 styles, 112 fonts, 47 reference sites, 52 components, 14 trends, browser support, sources and default patterns.
- Twelve helper commands with no packages to install: `find`, `specimen`, `directions`, `tokens`, `contrast`, `scan`, `render`, `survive`, `dna`, `score`, `ledger`, `verify`.
- Installer for Claude Code, Codex and Cursor.
- Six example sites. See [what was tested](docs/TESTING.md).
