<p align="center">
  <img src=".github/images/aesthera.png" alt="AESTHERA. Each letter is set in the type and colours of a different website." width="100%">
</p>

<h3 align="center">Beyond templates. Beyond ordinary.</h3>

<p align="center">
  A free design skill for Claude Code, Codex and Cursor.<br>
  It finds an idea in your subject, builds it, then opens the page in a real browser and fixes what is wrong.
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> &nbsp;·&nbsp;
  <a href="#six-subjects-six-different-sites"><b>See what it makes</b></a> &nbsp;·&nbsp;
  <a href="#support-aesthera"><b>☕ Buy me a coffee</b></a>
</p>

<br>

## One request, before and after

> everyone says our homepage looks AI generated and honestly they're right. we make appointment software for dog groomers, it's called Pawse. can you make it look like it belongs to us? please keep the signup form working and all the links […]

| Before | After |
|:---:|:---:|
| <img src=".github/images/pawse-before.webp" alt="Before: a white page with a violet gradient headline, Supercharge your grooming business, and two buttons in the middle."> | <img src=".github/images/pawse-after.webp" alt="After: a sky-blue page with a pug one hour long and a doodle three hours long, drawn along a timeline. The headline says: A pug takes an hour. A matted doodle takes three."> |

Dogs drawn as long as their appointment. Nobody else could use that page. The links, the sign-up form and the tracking are all still there. (Pawse is an invented company.)

## Six subjects, six different sites

Each came from one short request. They are unedited, and the businesses are invented.

<table>
  <tr>
    <td width="50%" valign="top"><a href="examples/README.md"><img src="examples/pictures/orrery-beans.webp" alt="Orrery Beans: a giant speckled bean on leaf green, with five smaller beans circling it."></a><br><b>Orrery Beans</b>, an heirloom bean shop.<br>An orrery is a machine of circling planets, so the beans circle the cover.</td>
    <td width="50%" valign="top"><a href="examples/README.md"><img src="examples/pictures/halden-voss.webp" alt="Halden Voss: a 3D timber hut on long legs in deep snow, beside a snow stake."></a><br><b>Halden Voss</b>, architects who build in snow.<br>Pull the snow stake down and see why the hut stands on long legs.</td>
  </tr>
  <tr>
    <td valign="top"><a href="examples/README.md"><img src="examples/pictures/ines-okafor.webp" alt="Ines Okafor: thin wide letters say asleep until it, then heavy red ones say matters, on pink."></a><br><b>Ines Okafor</b>, a firmware developer.<br>Her devices sleep nearly all the time, and so does the page.</td>
    <td valign="top"><a href="examples/README.md"><img src="examples/pictures/tallybird.webp" alt="Tallybird: a payout drawn as a notched tally stick, split into nine invoices."></a><br><b>Tallybird</b>, software for bookkeepers.<br>A tally stick split in two, so that one half proves the other.</td>
  </tr>
  <tr>
    <td valign="top"><a href="examples/README.md"><img src="examples/pictures/norrgate-physio.webp" alt="Norrgate Physio: a wooden handrail runs across a pale page and carries a large phone number."></a><br><b>Norrgate Physio</b>, a clinic for older patients.<br>A wooden handrail carries the phone number and leads down to the form.</td>
    <td valign="top"><a href="examples/README.md"><img src="examples/pictures/pawse.webp" alt="Pawse: a short pug and a very long doodle on a timeline, on sky blue."></a><br><b>Pawse</b>, booking for dog groomers.<br>The redesign above, on a computer and on a phone.</td>
  </tr>
</table>

## Why it looks different

Ask an AI for a website and you get violet gradients and three cards. Forbid those and you get cream paper, a serif and an orange button. Those are templates too. AESTHERA works on the cause:

- **It starts from your subject.** Colours, type and layout come from the pottery studio's test tiles or the bookkeeper's paperwork, not from a style list.
- **Its ideas have to differ.** A script compares every proposal on nine points and rejects recoloured copies.
- **It looks at the finished page.** It takes pictures at three sizes, checks four more, and reports unreadable text, sideways scrolling, lost keyboard focus and more.
- **A redesign keeps what works.** One command compares links, form fields and tracking before and after.
- **It names things that exist.** Its library holds 112 fonts, 47 reference sites and 52 components, with addresses, licences and the date each was checked.

You do not need to know anything about design. It explains its choices in plain words.

## Install

You need [Node 22 or newer](https://nodejs.org), and Chrome, Edge, Brave or Chromium. Nothing else is installed.

**Claude Code.** Type these two lines inside it:

```
/plugin marketplace add KesavGopan10/aesthera-design-skill
/plugin install aesthera@aesthera
```

**Codex or Cursor.** Type these lines in a terminal. For Cursor, end the last one with `--cursor`:

```
git clone https://github.com/KesavGopan10/aesthera-design-skill.git
cd aesthera-design-skill
node install.mjs --codex
```

Add `--project <folder>` for one project only, `--dry-run` to see what would happen, or `--uninstall` to remove it. `--claude` works too, if you prefer it to the plugin. The Codex and Cursor versions follow their documentation, but have not been tried inside those apps yet.

## Use

Start a new session and ask in your own words.

| You could say | You get |
|---|---|
| "Build a website for my violin repair shop" | A direction, a working site and pictures of it |
| "Show me three directions before you build anything" | Three different ideas and a recommendation |
| "Everyone says this page looks AI-made. Fix it" | The three changes that matter most, then the edits |
| "Which fonts suit a budgeting app in Polish and Ukrainian?" | A pairing with licences and CSS |
| "Is this page any good?" | A verdict, a score and what to change |
| "I know nothing about design. Where do I start?" | A plain-language start |

To call it by name, type `/aesthera` in Claude Code and Cursor (`/aesthera:aesthera` if you installed the plugin), or `$aesthera-website-design` in Codex. It keeps its decisions in `.aesthera/design.json` in your project, so the next session continues in the same style.

<details>
<summary><b>Run its checks yourself</b></summary>

<br>

```
node skills/aesthera/scripts/aesthera.mjs render https://example.com
node skills/aesthera/scripts/aesthera.mjs scan ./src
node skills/aesthera/scripts/aesthera.mjs find fonts calm --script cyrillic
```

Run it without arguments to see every command.

</details>

## Good to know

- **It costs more.** In our tests it used about 1.6 times the tokens of the same agent without it, and more time. For a throwaway page you may not need it.
- **Taste stays with you.** The score is a structured opinion, and it checks in one browser engine. Try a real phone before you launch.
- **It does not make photographs or 3D models.** It tells you what to photograph, and can build simple 3D shapes in code.
- **Nothing is uploaded.** The helper opens the pages you name, and loads fonts from Google Fonts or Fontshare to compare them. If you agree, it remembers nine words about each past project on your computer, so that your next site does not look like your last. `ledger forget --all` clears that.

[What was tested, and what was not](docs/TESTING.md) has the details.

## Support AESTHERA

AESTHERA is free, all of it. There is no paid version and no account. If it saved you an evening, or gave you a page you are proud to show, a coffee is a lovely way to say so.

<p align="center">
  <a href="https://www.buymeacoffee.com/kesavgopan"><img src="https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20coffee&amp;emoji=&amp;slug=kesavgopan&amp;button_colour=FFDD00&amp;font_colour=000000&amp;font_family=Cookie&amp;outline_colour=000000&amp;coffee_colour=ffffff" alt="Buy me a coffee"></a>
</p>

<p align="center">
  <a href="https://www.buymeacoffee.com/kesavgopan"><img src=".github/images/buy-me-a-coffee-qr.png" alt="QR code that opens buymeacoffee.com/kesavgopan" width="220"></a><br>
  <sub>Reading this on a computer? Scan it with your phone.</sub>
</p>

<p align="center">You can also press <b>♥ Sponsor</b> at the top of this page.</p>

**No money to spare? These help just as much:**

- ⭐ Star this repository, so that others find it
- 🖼️ Show people what you made with it
- 🐞 [Tell me what went wrong](https://github.com/KesavGopan10/aesthera-design-skill/issues)

Thank you. It means a lot.

<p align="center"><sub>MIT licence · <a href="CHANGELOG.md">Changelog</a> · Run the tests with <code>npm test</code></sub></p>
