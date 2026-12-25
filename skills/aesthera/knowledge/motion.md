# Motion

Movement is worth having when it answers a question the visitor has. Otherwise stillness is better, and stillness is a style.

| Question | Movement that answers it |
|---|---|
| Did that work? | The button presses; the row confirms |
| Where did it go? | The item travels to the basket |
| Where did this come from? | The panel grows from the button that opened it |
| How far along am I? | Progress tied to scroll or steps |
| How does it work? | A figure that assembles or runs |
| What is this like? | One moment that carries the character, once |

## Plan one moment

Spend the effort on a single idea linked to the subject: a kiln door opening, a page being stamped, a route being drawn. Everything else responds quickly and quietly. A page where every section fades up has no moment at all.

## Timing

| | |
|---|---|
| Press, toggle, hover | 80 to 150 ms |
| Menus, tabs, small panels | 150 to 250 ms |
| Dialogs, page changes | 250 to 400 ms |
| The one planned moment | up to 900 ms, never blocking reading or clicking. Movement that follows the visitor's own scrolling has no limit |

Things enter with a decelerating curve and leave faster than they came. Match the curve to the material: paper is light and quick, a steel door is slow to start and does not bounce. Name the curve in the contract. Springs suit things people drag.

Use a stagger of 20 to 40 ms and no more than six items, or it becomes a queue.

## Building it

Move `transform`, `opacity`, `clip-path` and `filter` on small areas. Avoid moving width, height, top or large blurs.

**The finished state is the default.** Motion is added when it is supported and welcome:

```css
.figure { /* complete and visible as it is */ }

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .figure {
      animation: assemble linear both;
      animation-timeline: view();
      animation-range: entry 20% cover 45%;
    }
  }
}
@keyframes assemble { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
```

**Between pages**, with no script:

```css
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
}
.product-hero, .card.is-open img { view-transition-name: product; } /* one element per page */
```

Choose tools in this order: CSS transitions, CSS animation with scroll or view timelines, view transitions, the Web Animations API, then a library. Motion is good for React layout changes and exits. GSAP is good for long, precise sequences; it is free but has its own licence. Smooth-scroll libraries change how the whole page feels, so they need a strong reason.

## Being fair

- `prefers-reduced-motion: reduce` replaces travel, zoom and parallax with an instant change or a short fade. It does not mean removing feedback.
- Anything that moves by itself for more than five seconds needs a visible pause button.
- Nothing flashes more than three times a second.
- Everything that happens on hover also happens on focus and has a touch equivalent.
- Never hide content until a script reveals it.
- Pause loops when they are off screen.
- Do not take over the scroll wheel or the cursor. A scene may follow the page's normal scrolling.
