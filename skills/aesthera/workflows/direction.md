# Creative direction

Turn a loose idea into three real choices and a recommendation. Read `knowledge/anti-slop.md` first.

## 1. Write the brief in six lines

What it is. Who it is for, in a specific situation. The one thing the page must achieve. The personality, as three words that could be wrong for a competitor. The content that exists. The limits: framework, languages, devices, deadline.

Guess what is missing and label the guesses. "A dental clinic" becomes "assumed: families in one neighbourhood, mostly on phones, many nervous".

**Kind of surface.** This sets how far you can go.

| Surface | Visitor is | So |
|---|---|---|
| Persuade | deciding | One bold idea. The offer is clear in five seconds |
| Operate | doing a task | Familiar patterns. Character comes from precision |
| Read | following an argument | Text leads. Everything else serves it |
| Experience | exploring | The work is the page. Controls step back |

## 2. Find the material

This step makes the difference. Spend your effort here.

Write **twelve concrete things** from the subject's world, two for each prompt:

1. Objects and materials people handle there
2. Documents they use: forms, labels, tickets, charts, manuals
3. Places, light and weather
4. Words and measurements only insiders use
5. History, or a craft it descends from
6. What it looks like when it goes wrong

Then **cross out the four most obvious**, wherever they stand in the list. They come first to everyone's mind. Coffee gives beans, steam, cups and kraft paper; keep going to moisture meters, cupping score sheets, jute sack stencils and the sound of first crack.

An obvious idea may stay if the name or the brief makes it impossible for anyone else to use: a bean shop called Orrery may have planets made of beans.

Use facts you are confident of, or look them up. A wrong detail is worse than none. If the subject holds a tragedy, an illness or a dispute, let the design go quiet there: plain words, no jokes, no spectacle.

## 3. Search with intent

Run a few searches using words from your material and personality, not only the category:

```
find styles <mood or material words>
find fonts <voice words> --role display --use fresh
find references <idea words> --industry <field>
find trends <idea>
```

Open live references if you have a browser or web access; sites change. For each one you use, write what you take from it in one line. See `research.md` for deeper research.

## 4. Draft three directions

**If nobody is choosing** ("just build it"), write only the one you will build in full. For the other two, a sentence each is enough (idea, source, opening, why not), plus their nine words for step 5. Skip the sheet in step 6.

Each starts from a **different material**, not a different colour. For each write, **in your own notes** (the person gets a much shorter version, see step 6):

- **Name and idea**: one sentence that a non-designer would repeat to a friend
- **Source**: which material it comes from, and what is taken: a proportion, a colour, a way of ordering things
- **Opening**: exactly what fills the first screen, using real words
- **Page**: the order of sections, each with its job
- **Type**: named faces, with the reason
- **Colour**: ground, ink and accent as hex values, with where they come from
- **Shape and surface**, **motion**, **pictures** (nobody has photographs? read `knowledge/pictures.md` now, not later)
- **Signature**: the one thing people will remember
- **Risk**: what could go wrong, and for whom it is a poor choice
- **References**: one or two, with the lesson taken

Make one direction the **clear and dependable** choice, one the **expressive** choice, and one that **changes the format**: a tool, an index, a document, a map. Do not pad with a weak option. Drop any idea that needs something this person cannot supply, such as fine photographs or daily updates.

## 5. Check that they differ

Describe each on nine axes and save as `.aesthera/directions.json`:

```json
{
  "project": "Kiln Street Pottery",
  "directions": [
    { "name": "Glaze Library", "worn_ok": "",
      "axes": { "opening": "index", "structure": "grid", "type": "slab", "ground": "mid-tone", "accent": "none",
                "shape": "irregular", "density": "dense", "motion": "responsive", "imagery": "photo" } }
  ]
}
```

| Axis | Choose from |
|---|---|
| opening | statement, object, scene, tool, index, document, split, film, type-wall |
| structure | column, grid, broken-grid, rail, canvas, ledger, bands, horizontal |
| type | grotesque, geometric, humanist, rounded, serif, slab, mono, condensed, wide, blackletter, script, pixel |
| ground | white, pale-warm, pale-cool, mid-tone, saturated, dark-warm, dark-cool, black, photographic |
| accent | none, red, orange, brown, yellow, green, teal, blue, violet, pink |
| shape | square, soft, round, cut, irregular |
| density | sparse, balanced, dense |
| motion | still, responsive, choreographed, scroll-told |
| imagery | none, photo, illustration, 3d, data, product, type, pattern |

If one design has two values on an axis, record the one that a visitor notices first.

Run `directions .aesthera/directions.json`. It compares your descriptions, not the designs, so describe honestly. It fails if two proposals are too close, warns about worn combinations, and warns when one repeats an earlier project. Fix the idea, not just the label. If a worn combination is truly right, say why in `worn_ok`.

Then do the **swap test** by hand: put a competitor's name on the page. If nothing would look wrong, the direction is not specific enough.

## 6. Present and choose

Show the three briefly and side by side: for each, a name, one sentence and "best if". Lead with your recommendation and the reason. Most people cannot picture a description, so make **one small HTML sheet** showing each opening with its real fonts, colours and words, unless they asked only for text. (`render` will note many type sizes on such a sheet; ignore that.) Keep hex values, axes and reference notes out of the message unless they are asked for.

If the person is deciding, stop and wait. If they asked for the finished thing, go ahead with your recommendation and say so.

Save the choice and the two rejected ideas, with reasons, in the contract. Then read `system.md`.

## Mixing styles

People ask for combinations: "brutalist but editorial, with subtle 3D". Let **one style lead** (structure and type) and let each guest bring **one trait only**. Write it as a sentence: "Editorial leads; from brutalism we take raw tables; 3D appears once, as the turnable product." If two styles want the same job, choose.
