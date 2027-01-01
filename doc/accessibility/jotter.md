# The Jotter: accessibility

The [plan and evidence](index.md) for the [notes in the Jotter](../spec/finding.md#each-note-is-an-idea), which the card of a scene in Detail has too. Moving and sizing its window is as for every [window that floats](../spec/shared-windows.md).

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
