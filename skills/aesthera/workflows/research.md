# Research

Find things that are real, current and useful, and say what each one teaches. A list of links is not research.

## The rule

**Open it or look it up before you name it.** Library records were checked on the date they carry: the link, and for packages the version and the licence stated in the package registry. Anything else must be opened in this session. If someone asked for things they can open, or for commercial use, open the library's entries again too, and read the licence file itself. If you cannot open something, leave it out or say plainly that you only found it by search. Never fill a gap from memory with a likely-looking address.

Order of trust: official documentation and specifications, then the repository or package record, then the live site itself, then respected design communities, then articles. Popular lists of "trends" mostly copy each other; use them for leads, not as evidence.

## References for a project

1. Search the library: `find references <idea> --industry <field>`. Search by idea as well as field. A clinic can learn more from a transport timetable than from another clinic.
2. Look wider with web search and the galleries in `find sources gallery`.
3. Open three to five candidates. Go past the first screen, and check the phone size.
4. Measure the ones you will rely on: `dna <url>`, with `--wait 10000` for slow or 3D pages and `--shot page.png` for a picture. If it reports an error or robot-check page, nothing was measured.
   - Product configurators and shops often sit behind a cookie banner, a category and a start button. Use an interactive browser, refuse optional cookies, and give the person the **direct link** to the interesting state.
5. For each, write:

| | |
|---|---|
| **What it does** | the structural idea, not "clean and modern" |
| **Why it works** | for its audience |
| **What we take** | one principle, applied to our content |
| **What we leave** | the parts that belong to them, or that fail |

Look for variety: if all your references share a look, you have found one reference.

## Design DNA

`dna <url>` returns measured facts: painted colours by area, faces, sizes, tracking, corners, section shapes, motion, weight. Turn facts into principles before using them:

> *Fact*: 104 px at weight 800, line height 0.87, dark green on bright green.
> *Principle*: one flat pair and extreme weight make a quiet category loud.
> *For us*: a tide-table site could set the next high tide this heavily, in the colours of harbour paint.

Keep the relationship, change the ingredients. Do not carry over exact palettes, custom fonts, artwork, wording or a whole page order. If someone asks for a copy of a site, explain that you will take its principles, and ask which quality they like most.

## Trends

Start with `find trends`. For fresh research, look at current award galleries, new font releases, browser release notes and the sites of admired studios. Record each finding in this shape:

name · what it looks like · why it is appearing · where it helps · where it hurts · live examples you opened, with date · how to build it · browser support · accessibility and speed cost · **status**

| Status | Evidence needed |
|---|---|
| emerging | several strong, unrelated examples, or a newly available browser feature |
| established | common, and still chosen for good reasons |
| worn | the default in templates and generated pages |

Say how many sites you looked at and how you chose them. Advise on whether to use a trend for **this** project; often the answer is no.

## Movement

People ask for "better animation" when they mean one of three things: the page feels dead, the product is hard to picture, or they saw something they envy. Find out which, then look.

1. **Start from the subject's verb**, not from an effect. `knowledge/motion.md` explains how.
2. **Search the moves**: `find moves <verb, need or subject>`, with `--level calm|expressive|showpiece` or `--where dashboard`. Each has code that was filmed and works.
3. **Look outside**: `find sources motion` lists galleries of recorded interactions, working demos and the best writing on the subject. For apps, look at phone interactions too, and translate the gesture to a pointer and a key.
4. **Film three to five live examples.** Screenshots of a moving page teach nothing.

   ```
   film <address>                         the arrival
   film <address> --on "scroll 3000" --for 2500
   film <address> --on "hover <part>" --near "<part>"
   ```

   Go beyond the obvious field. A bank can learn from a game's reward, a tool from an instrument panel.
5. **Write each one down as a scene**:

| | |
|---|---|
| **What leads** | the one thing the eye follows |
| **Order** | what starts when, in milliseconds |
| **Curve and time** | from the report, not from memory |
| **What it tells the visitor** | if it is nothing, look elsewhere |
| **For us** | the same mechanism, drawn with our material |
| **Cost** | libraries, weight, what happens with reduced motion |

6. **Choose one moment and a quiet layer**, and say what you left out.

If a site answers with a robot check or a sign-in page, nothing was filmed. Say so and use another.

## Components and libraries

`find components <need> --category <3d|motion|effects|foundation|scroll|transition|data|icons>`

Before recommending one, check five things: does the project already have something that does this, does the browser do it natively, is the licence suitable, is it maintained, and what does it weigh. Licences marked `restricted` or `check` must be mentioned to the person.

Give: name, what for, link, licence, install command, frameworks, cost, one caution, and a short example that fits their code. One good recommendation with a runner-up is better than ten options.

Versions move. Before installing, compare the peer dependency ranges, especially for Three.js helpers.

## Answer in this shape

1. **The recommendation** in one or two sentences, with the runner-up and when it would win.
2. **Three to five references**, closest to their case first: link, what to look at, what to take, what to avoid.
3. **Libraries as a table**: use, licence, commercial use yes or no, link. Say what you read to know that.
4. **Install lines that work together**, for their framework version.
5. **What you could not check.**
6. **One next step.**

For 3D references, read this file and sections 1 to 3 of `3d.md`. The rest of that file is for building.

## Keeping the library fresh

`verify` re-checks links, versions and licences; add `--write` to save what it can confirm. To add a reference, open and measure it, look at it, then write the record in `knowledge/data/references.json` with today's date. Records that have not been checked for six months should be treated as leads.
