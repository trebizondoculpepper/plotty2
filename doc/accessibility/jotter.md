# The Jotter: accessibility

The [plan and evidence](index.md) for the [notes in the Jotter](../spec/finding.md#each-note-is-an-idea), which the card of a scene in Detail has too. Where it stands is [below](#where-it-stands).

## Actions

| Spoken intent                       | Target                                                                                       | Path                       | Spoken result                                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| "What did I note on Ash?"           | The list "Notes on Ash", with the fields "Note 1 on Ash" and "Note 2 on Ash"                 | Reading, or `Tab`          | The words. A resolved one begins with "Resolved", and isn't a field                                                             |
| "Add a note"                        | "Add note on Ash", which shows as "Add note"                                                 | `Return`, a click or a tap | The focus is in the field "New note on Ash"                                                                                     |
| "Save it"                           | "Save"                                                                                       | The same                   | "Note added. It is in Ideas too, without a place on the board." The focus is in the note                                        |
| "Never mind"                        | "Cancel"                                                                                     | The same                   | The focus is on "Add note". Saving without words does the same                                                                  |
| "Change it"                         | The field of the note                                                                        | Typing. Each key is kept   | As in every text field                                                                                                          |
| "That is done", "No, bring it back" | "Resolve Is it dusk?", and then "Reopen Is it dusk?". Two with the same words are told apart | `Return`, a click or a tap | "Note resolved. It stays here.", or "Note reopened." The focus stays on the button, whose name has changed                      |
| "Take it off Ash"                   | "Unlink Is it dusk?"                                                                         | The same                   | "The note is no longer linked to “Ash”. It stays in Ideas." The focus is on the first button of the next note, or on "Add note" |
| "Take that back"                    | "Undo" in the menu                                                                           | As everywhere              | As everywhere                                                                                                                   |

## Results

Of 1 January 2027, in Chromium. The tests are in [e2e/jotter.spec.ts](../../e2e/jotter.spec.ts).

| Criterion                         | Result     | Evidence                                                                                   |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| 1.3.1, 4.1.2 Names and roles      | Pass       | "each note is an idea" goes through all of it by role and name                             |
| 1.4.1 Use of colour               | Pass       | A resolved note says "Resolved" in words, and its button says "Reopen"                     |
| 1.4.3 Contrast                    | Pass       | "notes can be read in every skin" measures the notes, a resolved one and a new one in each |
| 1.4.10 Reflow                     | Pass       | "at 320 pixels notes and a new one fit"                                                    |
| 2.1.1 Keyboard, 2.4.3 Focus order | Pass       | The same test as for names uses only keys for the buttons and checks where the focus goes  |
| 4.1.3 Status messages             | Pass       | The words are in a live region. That a screen reader says them is unverified               |
| Touch                             | Pass       | "it fits, and is written in by touch", with a finger that the browser imitates             |
| Screen readers, speech input      | Unverified | None was tried                                                                             |
| 1.4.4 Resize text                 | Unverified | No page was zoomed                                                                         |

## Where it stands

The Jotter docks, floats and stays across tabs with the menu of an Inspector (#901). The [plan](https://github.com/trebizondoculpepper/plotty2/issues/901#issuecomment-8281893460) is on the ticket, and the rules are in [Where it stands](../spec/finding.md#where-it-stands).

| Spoken intent            | Target                                                                                     | Path                        | Spoken result                                          |
| ------------------------ | ------------------------------------------------------------------------------------------ | --------------------------- | ------------------------------------------------------ |
| "Jotter"                 | The button in the bar, the item in the menu of a scene, or the button on a chapter's wheel | `Return`, a click or a tap  | The window "Jotter" has the focus, where it stood last |
| "What can I do with it?" | "Options: Jotter", which shows as "⋮"                                                      | The same                    | The menu, with the present place checked               |
| "Put it on the left"     | "Dock left"                                                                                | The same, or the arrow keys | "Jotter is at the left now." The focus is on "⋮"       |
| "Let it float"           | "Float", or dragging its title                                                             | The same                    | "Jotter floats now." The focus is on "⋮"               |
| "Only here"              | "Keep across tabs"                                                                         | The same                    | "“Keep across tabs” is off for Jotter."                |
| "Smaller", "Back"        | "Collapse", "Expand"                                                                       | The same                    | "Jotter is collapsed.", "Jotter is open again."        |
| "Close"                  | "Close Jotter", or `Escape`                                                                | The same                    | The focus is where it was before                       |

Results of 1 January 2027, in Chromium. The tests are in [e2e/jotterDock.spec.ts](../../e2e/jotterDock.spec.ts).

| Criterion                                                        | Result     | Evidence                                                                                                        |
| ---------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------- |
| 1.4.10 Reflow                                                    | Pass       | At 320 by 800 pixels it is in the dock at the bottom, nothing is wider than the window, and axe found nothing   |
| 2.1.1 Keyboard                                                   | Pass       | Docking at both sides, collapsing, floating and closing were done with the keys alone, with a note half written |
| 2.5.7 Dragging movements                                         | Pass       | Each place has an item in the menu. Moving and sizing have the arrow keys                                       |
| 2.4.3 Focus order                                                | Pass       | The focus is on "⋮" after each item, and on "Jotter" in the bar after closing                                   |
| 4.1.2 Names and roles                                            | Pass       | It is a region, and the panel of a tab where it shares a dock. The tests find it by these                       |
| 4.1.3 Status messages                                            | Pass       | What came of an item is in a live region. That a screen reader says it is unverified                            |
| Touch                                                            | Pass       | Docking, floating and closing, with a finger that the browser imitates                                          |
| A screen reader, speech input, a real touch screen, browser zoom | Unverified | None of them was tried                                                                                          |
