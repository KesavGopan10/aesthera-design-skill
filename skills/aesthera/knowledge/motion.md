# Motion

Movement does three jobs. It **answers** (did that work, where did it go), it **explains** (how this fits together, what changed), and it **gives character** (this could only be them). A page needs the first everywhere, the second where something is hard to picture, and the third at least once. A page that never moves needs a reason, just like a page that never stops.

## Choose how far to go

| Level | Feels like | Suits |
|---|---|---|
| **Calm** | Everything answers, nothing performs | Work done all day, health, public services, long reading |
| **Expressive** | One planned moment on arrival, a few objects with a life of their own | Most sites, app home screens, shops, portfolios |
| **Showpiece** | The page is worth recording | Launches, studios, games, events, products with a story |

If nobody says, choose **expressive**. Say which one you chose. An app has both: its home screen can be expressive while its tables stay calm.

## Find the movement in the subject

Do not begin with an effect. Begin with a **verb from the subject's world**: kneaded, stamped, tuned, sorted, poured, docked, compiled, folded. Ask how that action starts, how heavy it is, and how it ends. A stamp lands hard and stops. Dough is slow and springs back. A compiler prints line by line. That verb gives you the moment, the curve and the timing, and nobody else will have it.

Then find a mechanism that can carry it:

```
find moves <verb or need> --level expressive
```

Search with the plain verb (*stamp*, *pour*, *sort*), not with the name of the trade.
Each result is a small page that works. Open its file, take the mechanism, and **draw it with your own material**. They are bare on purpose. Used as they are, they look like examples.

| You want to | Moves |
|---|---|
| Make an arrival | `deal-the-cards`, `day-arc`, `lines-from-mask`, `field-of-marks` |
| Make a dashboard feel alive | `count-roll`, `needle`, `draw-line`, `day-arc`, `tile-shows-its-job` |
| Connect one screen to the next | `grow-from-card`, `travelling-marker`, `reorder`, `theme-spread` |
| Reward finishing something | `press-confirm`, `row-leaves`, `split-flap` |
| Show how something works | `window-performs`, `pinned-steps`, `layers-apart` |
| Slow the reader down at one sentence | `words-light-up` |
| Give an object or place presence | `object-reacts`, `rise-and-straighten`, `depth-planes`, `drag-throw` |

## Direct it like a scene

1. **One lead.** Decide what the eye follows. Everything else waits, follows or stays still.
2. **An order of events.** Write it down before coding: *0 ms the sheet lands. 120 ms the stamp comes down. 400 ms the ink spreads. 700 ms the button is ready.* If you cannot write it, it is not planned.
3. **One curve and one distance for the family.** Things that belong together move alike.
4. **An ending.** The last frame must be the best composition, because it is the one that stays.
5. **Then the quiet layer**: hover, focus, press, open, close, sort, save, error, empty. Give each one its own answer. This layer is felt more often than the moment.

**What makes movement look cheap**: every section fading up by 20 px. Everything scaling on hover. Numbers counting up from zero. A grid of cards with the same wiggle. Gradients that crawl for ever. `ease` and `linear` on things that should have weight. Movement that begins before the visitor is looking.

## Timing

| | |
|---|---|
| Press, toggle, hover | 80 to 150 ms |
| Menus, tabs, small panels | 150 to 250 ms |
| Dialogs, page changes, sorted lists | 250 to 450 ms |
| A planned moment | 600 to 1400 ms in all, and clicks work from the first frame |
| Movement that follows the visitor's scrolling | no limit; they are the clock |

- Things **enter** with a decelerating curve and **leave** in about two thirds of the time, more quietly.
- What people do a hundred times a day gets little or no movement. What they see once can have more. Never animate what was started from the keyboard and is repeated.
- Stagger by 20 to 60 ms, for up to eight items. More becomes a queue.
- It must be **possible to interrupt**. Use transitions or springs for anything a person can reverse, and keyframes only for what plays once.
- Scale from 0.9 or more, never from 0. Real things do not come out of nothing.

The browser's own `ease` is weak. Name yours in the contract:

```css
:root {
  --land: cubic-bezier(.22, 1, .36, 1);    /* arrives and settles: panels, rows, cards */
  --travel: cubic-bezier(.65, .05, .36, 1); /* from one place to another: lines, wipes, long moves */
  /* a spring with one small overshoot: needles, tokens, things with weight. Give it 700 to 1000 ms */
  --spring: linear(0, .099, .309, .537, .733, .879, .973, 1.025, 1.047, 1.049, 1.042, 1.031, 1.02, 1.011, 1.004, 1, .998, .998, 1);
}
```

Match the curve to the material: paper is light and quick, a steel door starts slowly and does not bounce.

## Building it

Move `transform`, `opacity`, `clip-path` and small filters. Avoid width, height, top and large blurs.

**The finished state is the default.** Without scripts, support or permission to move, the page is simply complete:

```css
.figure { /* complete and visible as it is */ }
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .figure { animation: assemble linear both; animation-timeline: view(); animation-range: entry 20% cover 45%; }
  }
}
@keyframes assemble { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
```

**Between pages**, with no script:

```css
@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }
.product-hero, .card.is-open img { view-transition-name: product; } /* one element per page */
```

Choose tools in this order: CSS transitions, CSS animation with scroll or view timelines, view transitions, the Web Animations API, then a library (`find components <need> --category motion`). Motion is good for React layout changes and exits. GSAP is good for long, exact sequences; it is free but has its own licence. Rive and Lottie play artwork made elsewhere. In a framework, put the arrival in a hook or a directive that runs once, not in every component.

## See it, do not imagine it

A still picture says nothing about movement. Film it:

```
film page.html                                  the arrival
film page.html --on "hover .tool" --near ".tool"
film page.html --on "click .save" --for 1200
film page.html --on "scroll 2400" --for 2500
film page.html --reduced                        what people get who asked for less
```

Open the strip and look at the **middle** frames. Is there a clear lead? Do the shapes overlap badly on the way? Is something blank for too long? Is it over before anyone could see it, or still going when they want to work? Then read the list: what moved, for how long, with which curve, and what never stops.

Also film the sites you learn from. `film <address> --on "scroll 3000"` tells you the real durations and curves, which are nearly always shorter and stronger than you would guess.

## Being fair

- `prefers-reduced-motion: reduce` replaces travel, zoom and parallax with an instant change or a short fade. It does not mean removing feedback.
- Anything that moves by itself for more than five seconds needs a visible pause button. Pause loops that are out of sight.
- Nothing flashes more than three times a second.
- Whatever happens on hover also happens on focus and has a touch equivalent.
- Never hide content until a script reveals it. Never make people wait for it either.
- Do not take over the scroll wheel or the cursor. A scene may follow the page's normal scrolling.
