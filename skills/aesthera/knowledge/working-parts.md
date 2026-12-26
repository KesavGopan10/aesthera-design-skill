# Working parts

Tables, panels, forms, baskets and tools that people use all day. Here the expected answer is usually the right one, and craft shows in the details. Read this before building or changing any of them.

## Screens people work in

Returns desks, back offices, dashboards, booking lists. The visitor is a trained person doing the same thing two hundred times.

- **Put the work first.** On a screen with a queue, slogans and pictures shrink or go, and the list starts near the top.
- **A home screen is not a queue.** People arrive there, look around and leave for somewhere else. It should greet them, show the state of things at a glance, make the likely next step large and the rest easy to find. Give it colour, one strong focus and a planned moment. Do not turn it into an even list of links; that is what the navigation is for.
- **Zero is a design.** "0 tasks" four times says nothing. Show what the space is for, or let it stay small until it has something to say.
- **Watch one full round of the task** before you judge the screen: find a row, open it, change it, go to the next. The worst faults hide behind the first click.
- **Say what just happened.** After every action the changed thing shows its new state where the person is looking, in words.
- **Nothing moves under the pointer.** Opening a panel must not shift the row that was pressed or cover the column it changes.
- **Separate what cannot be undone.** Refund and delete sit apart from daily buttons, and offer undo or a check.
- **State is a word plus a colour**, never a coloured dot alone.
- **Learned habits are worth more than a better layout.** Keep positions unless moving one solves a real fault, and list what moved.

### Tables

- Text 14 to 16 px, near-black. Rows at least 40 px tall for a mouse and 44 px for a finger.
- Numbers right-aligned, with digits of one width. Dates and codes never wrap; names and descriptions may.
- The header stays visible in a long list. It says what is sorted, using a real button.
- Test the longest name you can imagine, an empty value, no rows, one row, and three hundred.
- On a phone, choose: scroll sideways inside a labelled frame, or turn each row into a small block with its labels. Do not squeeze the columns.
- A whole row may react to clicks only if a link or button inside it does the same.

### Panels and dialogs

Beside the list when there is room, over it when there is not. Focus moves in, Escape closes, focus returns to the row. A half-filled form survives an accidental close.

## Forms

- Ask only for what is needed to answer. Every extra field costs replies.
- Label above, hint below the label, error beside the field in words, with the field focused. Nothing typed is ever lost.
- Show three states you designed: sending, sent, and **failed**. Failure gives another way to reach a person.
- **A form with nowhere to send is not finished.** Without a server, use a phone or email link, a form service, or the host's own forms (`find sources hosting`). Never show a thank-you for a message that went nowhere. If the address is still missing, say so on the page while testing, and in your closing message.
- Health, money and identity details need more care than a plain form service gives. Ask for a name and a number to call back, and say why there is no box for symptoms.

## Baskets

A basket is finished when all of these work: empty, one item, many, zero, 99, nonsense typed as a number, a reload, a second page, damaged storage, and a price that changes in the shop. Also:

- Prices are kept in whole pence or cents, and in one place in the code.
- Postage and the total are visible before anyone gives an address.
- Adding says what was added and leaves the person where they were. The count is announced (`role="status"`).
- **No payment provider yet?** Say so where the button is, and leave one clearly named function where it will connect. Never imitate a card form.
- The final price must be worked out again by the shop's server or payment provider. Prices in a page can be edited by its visitor.
