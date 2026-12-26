# Critique

Judge a finished page honestly. This works best when done by an agent that did not build it: give that agent the brief, the screenshots and this file, and nothing about how the design was reached.

## Look first

Open the screenshots at each width. Write, before reading any code or report:

1. **What is it?** Answer after five seconds with the first screen.
2. **What did I notice first, second, third?** Is that the right order?
3. **Whose is it?** Cover the logo. Could it belong to a competitor?
4. **What will I remember tomorrow?** If nothing, say so. A page can be free of faults and still be nothing.
5. **Where did attention drop?**

## Then test

- Read the `render` report. Treat blockers as facts, not opinions.
- Compare with the brief and, if there is one, the contract. Did the build deliver the idea? Did the idea push aside something the person asked for, such as "minimal" or "easy to ring"?
- Is there a page it replaces? Look at both. **Would the owner choose the new one?** Name what the old one did better.
- `film` the arrival and the main action. A screenshot cannot show whether a page is alive.
- Check the phone view as its own design.
- Use the page: main task, keyboard, a long name, an empty state.

## Rate

Score each from 0 to 10. 5 is ordinary competent work, 7 is good, 9 is work you would show others. Most first attempts fall between 4 and 7.

| Category | Weight | A high score means |
|---|---:|---|
| originality | 15 | It could only be for this subject |
| typography | 15 | Faces, sizes and spacing have a voice and stay readable |
| layout | 15 | Composition has tension and order; sections differ for reasons |
| hierarchy | 10 | The eye goes where it should |
| color | 10 | A palette with a source and roles; contrast holds |
| consistency | 10 | Parts clearly belong together |
| motion | 10 | It answers, explains, and has one moment that belongs to the subject. Stillness scores above 5 only where it was clearly chosen and suits the job |
| responsive | 5 | Each size looks designed |
| accessibility | 5 | Everyone can use it |
| performance | 5 | It appears quickly on an ordinary phone |

Simple pages can score high when the simplicity is composed: strong type, real contrast of size, a point of view. A page that is only tidy is a 4 for originality and for layout. A redesign that is plainer than the page it replaces cannot pass 60 in total, whatever the table says.

Save as JSON and run `score ratings.json --report .aesthera/render/report.json`. Unfixed blockers cap the total at 59. Accessibility or responsiveness under 5 caps it at 69. Tell the person the score is a structured opinion, not a certificate.

## Deliver

- **Verdict** in two sentences, the first about what works
- **Three changes**, most valuable first, each specific enough to act on: "Drop the four equal cards; show the glaze chart at full width and list the other three beneath it"
- **Faults** that are not a matter of taste, with location
- **Score table** if useful

Avoid "consider improving the hierarchy". Name the element, the change and the reason. Do not soften a weak page with praise, and do not invent faults in a good one.
