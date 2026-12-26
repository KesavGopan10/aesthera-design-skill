# Audit and improve an existing page

Make what exists better, keep what works, and change only what was asked. Read `knowledge/anti-slop.md` first, and `knowledge/working-parts.md` if it is a tool, a table, a form or a shop.

**Which route?** "Is it any good?" ends at step 3. "Fix it" goes to the end. "Redesign it", "make it ours" or "start again with the same content" is a redesign: gather evidence and write both lists here, then follow `direction.md` and `mockup.md`, **stop for their choice**, then `system.md` and `build.md`, and come back for step 6. A tune or restyle needs no contract file; put the values in the project's own variables.

## 1. Gather evidence

Use whatever is available:

- **Running site or file**: `render <url>`, then open the pictures. Pick widths for the audience: an office tool needs 1280, 1366 and 1920 more than 390. For a project that is served live, send the pictures elsewhere with `--out`.
- **Code**: `scan <folder>`, then read the main components and styles
- **Only a screenshot**: look closely, and say that behaviour, contrast values and code were not checked
- **Only a description**: ask for a screenshot or address

**Use it.** Do the main task once from start to finish. Open the menu, a panel, a form with a mistake in it, an empty list and a very long name: `render <url> --do "click .row"`, or your own browser tools. The worst fault is often not on the first screen.

Note what the page is for and what already works. **List what must survive**: links, routes, form names, ids, analytics attributes, stored data, hooks that other programs read, tests. Keep a copy of the original.

**List what is alive.** Before you name one fault, write down what a regular visitor would miss: colour, depth, a greeting, numbers seen at a glance, shortcuts, pictures, movement (`film <address>` shows what a screenshot hides). This list is a promise. Each item stays, or is replaced by something better. Owners are attached to these things, and they are right to be.

### If people are using it right now

- Work on a copy when the server reads the files directly, and move the finished version over in one step.
- Leave a way back, in one command or one copied folder, and write it down.
- Check that data saved by the old version opens in the new one.
- Tell them when to switch, and which things moved.

## 2. Diagnose

Read the screenshots before the reports. Name the **main problem in one sentence**: "Everything is the same size, so nothing is important." Usually one cause sits behind many symptoms:

| Symptom | Common cause |
|---|---|
| "Looks AI-made" | No subject in the design; it would suit any company |
| "Looks messy" | Too many sizes, edges and gaps with no system |
| "Looks boring" | Everything has equal weight, and nothing answers or moves |
| "Average", "plain", "I liked the old one" | Things were removed and nothing took their place |
| "Looks cheap" | Weak type, poor pictures, effects covering for both |
| "Hard to use" | The main action competes with everything else, or nothing answers a click |

Rate the ten categories in `critique.md` if a score is wanted. One or two default patterns are normal; do not punish a page for being conventional when that suits its job.

## 3. Report

For a redesign, skip the report: put the main problem in one sentence above the mock-ups. Otherwise use `templates/audit.md`. Keep to **three main improvements**, ranked by effect for the visitor. For each: what is wrong and where, why it matters to a person using the page, the change, and how big a job it is. List serious accessibility and performance faults separately; they are not a matter of taste. Mention what is good and should stay.

If the page is already good, say so and offer small refinements. Do not redesign for the sake of it.

## 4. Agree on the depth

| Depth | Changes | Keeps |
|---|---|---|
| **Tune** | Spacing, type scale, contrast, states | Layout, identity |
| **Restyle** | Colour, type, surfaces, section shapes | Content, order, function |
| **Redesign** | Composition and identity, through `direction.md` | Content, function, addresses |

Use the depth asked for. "Make it look less AI" usually means restyle. A tune needs no mock-up. **For a restyle or a redesign, show mock-ups and stop** (`mockup.md`), even if they asked for the finished thing in the same sentence, unless they told you not to ask.

## 5. Improve in passes

Work in this order, because each pass changes what the next one needs:

1. **Clear.** Decoration without a job, repeated labels, duplicate sections. Clearing makes room; it is not the improvement. For each thing you take out, say what earns the space now.
2. **Rank.** Decide what is first, second and the rest. Change size and position to match.
3. **Ground it.** Bring in the subject: its colours, objects, real words, real interface. By the end of this pass the page should have more to look at than before, not less.
4. **Type and spacing.** One scale and one spacing system, tighter within groups and wider between them.
5. **Colour and surface.** Every colour has a role. Shadows and corners follow a rule.
6. **States and motion.** One planned moment and a quiet answer for every action, from `knowledge/motion.md`. Film them.
7. **Accessibility and speed**, checked throughout and again at the end.

Make small, readable edits in the project's own style.

**Their words.** Slogans, filler and empty labels may be rewritten when they asked for a better page. Sentences that state a fact, a price, a promise or a legal point stay as they are. List every wording change.

**Claims that nobody can vouch for**: ratings, customer counts, quotes, "99.9%". Do not polish them and do not delete them silently. Take them off the new version, keep the old wording in your message, and make "are these true?" your first question. They go back the moment the person confirms them.

## 6. Prove it

- `mockup <new page> --before <old page or its picture>`: both side by side, and what the new one lost. Ask the owner's question: *would I swap?* If not, you are not finished.
- `survive <before> <after>`: links, fields, ids, attributes, figures. Explain each loss.
- Do the main task again in the new version, including the mistake and the empty state.
- Run the project's own tests and build if it has them.

Close with: the problem in a sentence, the three changes and what each does for the visitor, what moved, how to go back, what you checked, what you could not check, and one question. Skip the contract, tokens and scores unless they matter to the reader.
