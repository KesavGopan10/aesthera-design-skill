# Mock-ups first

People cannot choose from descriptions, and they should not have to pay for a build to find out that they dislike it. So show it, stop, and build only what they picked.

**Always do this** for a new page, a restyle or a redesign when someone is there to answer. Asking for a redesign is not yet choosing one. Skip it only when they said to go straight ahead, when nobody can reply, or for a small fix. If they said to go ahead, still make the mock-up for yourself and pass it through step 3 before you touch their code.

**Until they choose, change nothing in their project.** Everything lives in `.aesthera/mockups/`.

## 1. Know what you must beat

For an existing page, look at it running and film it before you form an opinion:

```
render <address> --out .aesthera/now
film <address> --out .aesthera/now/arrival.png
```

Write down two lists.

- **What is wrong**, in a sentence or two.
- **What is alive**: everything a visitor would miss if it were gone. Colour, depth, warmth, pictures, movement, a greeting, numbers seen at a glance, shortcuts, small jokes.

The new page must keep each item on the second list, or give the visitor something better in its place. *A clichéd page that is colourful, useful and moves is better than a correct page that is empty.* Taking things away is not an idea.

## 2. Make three that are worth choosing from

Follow `direction.md` steps 1 to 5. Then for each direction:

- **Start with six one-line ideas and keep the best three.** The first two are usually what anyone would have made.
- **Mock up the real main screen**, whole and at full size, with their real words, tools, numbers and names. Not a poster about the page, not a hero alone, no grey boxes. For an app this means its navigation, its lists and its empty states.
- **Make it move.** Each mock-up has one planned moment and quick answers to hover, focus and press. Choose them with `find moves <verb>` and read `knowledge/motion.md`. A mock-up that is still when the idea was movement hides the best part.
- **One working thing.** One interaction can really be used: search, a panel, a sort, a theme switch. Try it yourself: `render a.html --quick --do "press j"`, `"click .key"` or `"drag .plug to .socket"`.
- **Set one apart.** One is the dependable choice, one is expressive, and one is bolder than you are comfortable with.
- One HTML file each, `.aesthera/mockups/a.html` and so on, that opens on its own. The `<title>` is the name of the idea and `<meta name="description">` says it in one sentence.

Fonts from a web address are fine here. Shortcuts in code are fine here. Shortcuts in design are not: this is what they judge you by.

## 3. Judge them before the person does

```
mockup a.html b.html c.html --before <address, file or picture of the current page>
```

It makes `sheet.png`, everything side by side, and `index.html`, where the person can try each one, see it move, see it on a phone, and copy their choice. It also reports what each one lost against the current page and which two look alike.

While you work on them, `render a.html --quick` and `--quick --widths 390` are enough. The full `render` is for the finished page; on a mock-up it reports shortcuts that are allowed here.

Open the sheet. For each mock-up answer these honestly:

1. **Would the owner swap their page for this?** Put yourself in their chair, with their page beside it. "It is cleaner" is not a yes.
2. What would they show to a friend? Point at it.
3. Does the first screen tell and offer at least as much as before?
4. Is there a clear first, second and third thing to look at?
5. Could it belong to any other product?

A no means: improve it or replace it. Expect to redo at least one. `film` each planned moment and look at the frames; if you cannot see it in the strip, the visitor will not feel it either. Fix every `PLAINER`, `FLATTER`, `EMPTIER`, `STILLER` and `ALIKE` line that you cannot defend in a sentence.

Two strong mock-ups are better than three when the third is weak.

## 4. Show, then stop

Send the sheet and the way to open `index.html`. For each one give the name, one sentence, and "choose this if". Say which you would pick and why. Then ask: *which one, and what would you change?* You may add one question about a fact you need before building.

**End your turn there.** Do not start building the one you like while they think.

| They say | You do |
|---|---|
| "B" | Build B |
| "B, but with A's colours" | Change the mock-up, show it once more, then build |
| "Nice, but..." | That is a change, not a yes. Change it and show it |
| "Average", "none of them", "more" | Ask what is closest or what feels wrong, one question at most. Then start from different material, and go bolder. Never send the same ideas in new colours |
| "I liked the old one better" | Believe them. Name what the old one had, and offer to improve that page as it stands |
| "You choose" | Take your recommendation and say so |

## 5. Build what they chose

The mock-up is now the agreement. Save the choice and the rejected ideas in the contract (`system.md`), then build in their framework with `build.md`. At the end put the built page beside the chosen mock-up:

```
mockup <built page> --before .aesthera/mockups/b.html
```

Anything it lost on the way is a fault to fix. Leave the mock-ups in `.aesthera/` and tell the person they can be deleted.
