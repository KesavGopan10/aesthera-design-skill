# Build

Turn the contract into a working site. Read `knowledge/compositions.md` and `knowledge/craft.md`; for one short page, `craft.md` is enough. Read `knowledge/motion.md` as well. **There is a chosen mock-up?** Then it is the agreement: build that, not a new idea. (No choice yet? Go back to `mockup.md`.)

## 1. Fit the project

- Existing project: use its framework, styling, folder layout and component names. Add a dependency only when it replaces real work, and say why.
- Empty folder: choose the simplest thing that fits. One page with little state is plain HTML, CSS and a small script. Many content pages suit Astro. An app with accounts and data suits the framework the person knows.
- Never add a framework to show a single page.

## 2. Compose before you code

Write the page as a list: each section's **job**, its **real content**, and its **shape**. Then check the list:

- Do any two neighbours share a shape? Change one.
- Does the size of each section match its importance?
- Where does the signature appear? Once strongly beats five times weakly.
- What is the first screen on a 390 px phone? Design it on its own terms. It is often a different arrangement, not a narrower one.
- Is there a section with no job? Give it one or drop it. Fewer, better sections win, but an app screen that offers less than the old one does not.

Sketch the opening in text at both sizes:

```
desktop                                   phone
+--------------------------------------+  +------------+
| KILN STREET        Classes  Visit    |  | KILN ST  = |
|                                      |  | [ tile   ] |
| [tile][tile][tile][tile][tile]       |  | [ wall   ] |
| [tile][ 38 glazes, mixed here ][tile]|  | 38 glazes, |
| [tile][tile][tile][tile][tile]       |  | mixed here |
+--------------------------------------+  +------------+
```

## 3. Write the words

Layout follows words. Write real copy for the real subject before styling. Headlines say what it does for whom. Buttons name the result: "Book a wheel for Saturday". The brief talks *about* the visitors ("many of them are nervous"); the page talks *to* one ("It is fine to be nervous"). If there are two ways to act, such as ringing or writing, show both on the first screen, one of them quieter.

When the person gave you little, you may describe the problem and what the product does. You may not claim results, numbers, customers, or a personal story. Text written in someone's voice is a draft, so say so. Example data on a screen is labelled as an example.

**Missing facts** appear as `[confirm: price of a full groom]`: each one specific, so that it can be found and replaced. Use as few as you can. A section where most answers would be marks looks broken: leave it out, and put its questions in your closing message. There are two exceptions:

- **Address, hours and phone always stay**, marked, because a local business is useless without them.
- **How this business works** (who meets the visitor, what happens first, how fast they reply) is a fact too. If the visitor needs it, as a nervous patient does, write what is usual in that trade, in careful words, and ask the person to approve each sentence.

A missing phone number needs a mark in the text and in the `tel:` link. If the number is a large part of the design, show one that is reserved for examples (01632 960 123 in Britain, 555-0123 in the United States) with the mark beside it. `scan` lists everything that is still missing. Put that list in your closing message.

**Stories and history** often come second-hand. Print what two sources agree on, write the doubt into the sentence, link the source on the page, and tell the person which pages you could not open.

**Pictures**: read `knowledge/pictures.md` if there are no photographs. **Tables, forms, baskets and work screens**: read `knowledge/working-parts.md`.

## 4. Build in this order

1. **HTML with no styling.** Landmarks, one `h1`, headings in order, lists, tables, labels, link text that makes sense alone. Read it top to bottom; it should already work.
2. **Tokens.** Import the generated file. No loose colours, fonts or corners in components.
3. **Layout** at phone and desktop together. Grid for structure, container queries for components that appear in different places.
4. **Type.** Set line lengths, balance headlines, check awkward breaks at every width.
5. **Components with all their states**, including empty, loading, error and very long text.
6. **Motion last in the code, not in the idea.** The page must be complete without it. Then build the planned moment and the quiet layer, and give them real time: this is where a page starts to feel alive. `film` each one.
7. **3D only if `3d.md` said yes.**

Use new CSS features by their recorded advice (`find platform <feature>`): "safe" freely, "enhance" only when the page is fine without them.

## 5. Look

Run it, then:

```
render <url or file> --out .aesthera/render
```

While you work, `render <file> --quick` takes one picture in a few seconds. Save the full check for the end of a round: it takes up to a minute, so run one page per command.

**Open the pictures and look at them**, the whole page at every width, not only the first screen. Before reading the report, ask:

1. What do I see first? Is it the right thing?
2. Squint. Are there clear groups, or an even grey texture?
3. Would I know what this is without the logo?
4. Which part looks unfinished or accidental?
5. Is this what the direction promised, or did it drift to the usual?

Then read the report. Fix every **blocker**. Fix or explain each **fix**. Judge each **look** by eye. If the report says NOT FINISHED, run it again: missing checks look like passed ones.

**Go past the first screen.** Most faults hide behind a click. Open every state that matters:

```
render <file> --do "click .menu-button"
render <file> --do "type #email = nonsense; click button[type=submit]"
render <file> --without fonts
```

The last one shows what people see when the fonts are late or blocked. **Content that a script puts on the page** needs its space reserved in the stylesheet, or everything below jumps on a slow connection. `render` holds scripts back to look for this. Pages that visitors scroll through scene by scene also need `--steps 6`.

Run `scan <source folder>` for default patterns and drift from the contract.

## 6. Refine

**First, hold the page against the person's own words.** Take each adjective from the brief, "minimal", "calm", "premium", and ask whether they would use it for this first screen. A strong idea tends to make a page busier, longer and heavier than they asked for. When the idea and the brief disagree, the brief wins: keep the idea in one strong place and calm the rest. Take care that calming does not empty the page. Then check that the main action is still the easiest thing to find, for example that the phone number is the largest thing on a page for people who will ring.

Choose the **three** changes that help most, make them, and render again. Two rounds usually do it. If the first screen still looks ordinary after two rounds, the composition is the problem, not the details: go back to step 2.

For important work, hand the screenshots to a second agent with `critique.md`, without your reasoning.

## 7. Finish

- Test the main task with the keyboard only, from start to finish. `render <file> --do "press Tab; press Tab"` shows what a person sees at each stop.
- For an existing page, run `survive <before> <after>` and account for every loss.
- Put the result beside the chosen mock-up, `mockup <page> --before .aesthera/mockups/b.html`, and fix what was lost on the way.
- **Old saved data still opens**, damaged data does no harm, and going back to the old version loses nothing. Try all three.
- `.aesthera/` holds notes and pictures for the next session. Tell the person that it exists, and that it does not belong on the public server.
- Record new decisions in the contract.
- If the person makes websites regularly, offer `ledger add`, so that their next project starts somewhere else. Skip it for someone who needs one site. It writes the project's name, the date and nine words to a small file in their home folder, outside this project, so run it only if they agree or have used it before.
- Report as described in `SKILL.md`.
