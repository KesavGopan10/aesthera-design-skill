# Example sites

Six sites that agents built from one short, casual request each, using test versions of the skill. **They are unedited**, faults included. All businesses are invented. Marks such as `[confirm: phone]` are facts that the request did not give.

To see one, open its `index.html`. You need to be online, because fonts (and Three.js for Halden Voss) load from public servers.

| | The request | The idea it found |
|---|---|---|
| ![](pictures/orrery-beans.webp) | **[Orrery Beans](orrery-beans/index.html)**: a shop for heirloom beans that feels like a magazine | An orrery is a machine of circling planets, so beans circle the cover. The order form on the last page is the basket |
| ![](pictures/halden-voss.webp) | **[Halden Voss](halden-voss/index.html)**: an immersive 3D site for architects of timber buildings in snow | Pull a snow stake down and see why the hut stands on long legs. The hut is a stand-in, labelled as one |
| ![](pictures/ines-okafor.webp) | **[Ines Okafor](ines-okafor/index.html)**: a portfolio for a firmware developer that does not look like one | Her devices sleep nearly all the time, and so does the page |
| ![](pictures/tallybird.webp) | **[Tallybird](tallybird/index.html)**: a premium page for software that matches payouts to invoices | A tally stick, split in two so that one half proves the other |
| ![](pictures/norrgate-physio.webp) | **[Norrgate Physio](norrgate-physio/index.html)**: a calm, minimal site for nervous older patients | A wooden handrail carries the phone number and leads down to the form. The only one made with a nearly final version |
| ![](pictures/pawse.webp) | **[Pawse](pawse/index.html)**: make a generic page for dog-grooming software ours, and keep the form, links and tracking | Dogs drawn as long as their appointment. [The page before](../.github/images/pawse-before.webp) |

Each folder has the `design.json` that recorded its decisions.

## Known faults

Later versions of the checks found these. They are left in, because they show what a first result looks like.

- **Tallybird**: the font has digits of different widths, so amounts do not line up exactly. Two reviewers found the page heavier than "premium" suggests, and its question section too full of `[confirm]` marks.
- **Orrery Beans**: when the keyboard reaches the selected bean, its large picture hides the ring that shows where you are. Two pieces of text touch at 1280 px, and two are cramped at 900 px.
- **Norrgate Physio**: on a wide screen the first view has no button to the form, and the top right is empty. The number shown is reserved for examples.
- **Pawse**: the page jumps a little while the fonts load on a wide screen.
- **Halden Voss**: a caption is cramped at 320 px.
- **Most of them** wait for the font server before they show anything.
