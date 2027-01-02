# Text: accessibility

The [plan and evidence](index.md) for [Text](../spec/text.md).

## Reading and the contents

> Read from The Ball. Open "Midnight", change its last sentence and resume reading.

### Actions

| Spoken intent              | Target                                                                  | Path                                                                      | Spoken result                                                                                                                  | How it is shown |
| -------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| "Read from The Ball"       | The text, with a heading for each chapter and, below it, for each scene | The headings of a screen reader. Or "Contents", and `Return` on the scene | "Midnight, heading", described as "2 of 3 in The Ball". The focus is there, and reading goes on from it                        | Test            |
| "Which of the two?"        | The rows of the contents, "Scene Inspector, Midnight" and the headings  | Reading                                                                   | The place of each in its chapter, since titles can be the same                                                                 | Test            |
| "Open Midnight"            | "Scene Inspector, Midnight", which comes after the heading              | `Tab`, then `Return`, a click or a tap                                    | The region "Scene Inspector" opens                                                                                             | Test            |
| "Change its last sentence" | "Main text" in it                                                       | Type. Words such as "Delete" or "Undo" are only words there               | The page follows                                                                                                               | Test            |
| "Resume reading"           | The Scene Inspector                                                     | `Escape`, or "Close Scene Inspector"                                      | The focus is on "Scene Inspector, Midnight". After a double click it is on the title of the scene. The page stays where it was | Test            |
| "Move Midnight to Storm"   | "Move Midnight to…" in the contents                                     | `Return`, a click or a tap on the grip, then the chapter and the position | "Midnight moved: 1 of 2 in Storm". The focus is on its row, and the text is in the new order                                   | Test            |
| "One step on"              | The row of the scene                                                    | `Cmd`+`→`                                                                 | The same message                                                                                                               | Test            |
| "Fold all", "Unfold all"   | The buttons of that name                                                | `Return`, a click or a tap                                                | "All chapters are folded."                                                                                                     | Test            |
| "Make the contents wider"  | "Wider" and "Narrower", or the separator "Width of the contents"        | `Return`, a click or a tap. The arrow keys on the separator               | The separator has the new width                                                                                                | Test            |

The tests are in [e2e/textByName.spec.ts](../../e2e/textByName.spec.ts), [e2e/contents.spec.ts](../../e2e/contents.spec.ts) and [e2e/text.spec.ts](../../e2e/text.spec.ts).

### Writing on the page

> Write in Snow. What was the plan? Make this bold. Take that back.

| Spoken intent                 | Target                                                        | Path                                                                                                 | Spoken result                                                                                                        | How it is shown                                                 |
| ----------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| "Write in Snow"               | The field "Main text of Snow", right after the heading "Snow" | `Tab`, a click or a tap                                                                              | Its name, and its place as its description, such as "2 of 3 in Arrival"                                              | Test                                                            |
| "What was the plan?"          | The heading "Précis" below the title                          | Reading on, or by headings                                                                           | The words of the précis                                                                                              | Test                                                            |
| "Make this bold"              | The toolbar "Format of Main text of Snow"                     | `Cmd`+`B`, or `Shift`+`Tab` from the text to the tools                                               | "Bold" is pressed                                                                                                    | Test                                                            |
| "Take that back"              | The text, or "Undo" in the menu                               | `Cmd`+`Z`, or the menu                                                                               | The words are as before                                                                                              | Test                                                            |
| "Change its title or précis"  | "Scene Inspector, Snow"                                       | `Return`, a click or a tap                                                                           | The region "Scene Inspector" opens. After closing it, the focus is on the button                                     | Test                                                            |
| "Note on this"                | "+ Add note" in the toolbar                                   | Select words, then `Return`, a click or a tap. `Option`+`Return` on a highlight later                | The Scene Inspector opens, and the field "Note on “It snows.”" has the focus                                         | Test                                                            |
| "What did I note about Snow?" | The Jotter, when it is open                                   | The caret in a text of Snow, `Return` on its row in the contents, or a click or a tap anywhere in it | The heading in the Jotter is "Snow", and "Jotter notes" has its notes. The focus stays where it was. Nothing is said | Test, in [e2e/textJotter.spec.ts](../../e2e/textJotter.spec.ts) |

| Criterion                         | Result     | Evidence                                                                                     |
| --------------------------------- | ---------- | -------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | Chapters, scenes and "Précis" are headings of levels 2, 3 and 4, in the test                 |
| 1.4.10 Reflow                     | Pass       | The test writes at 320 pixels, and nothing is wider than the window                          |
| 2.1.2 No keyboard trap            | Pass       | `Tab` and `Shift`+`Tab` leave the text, in the test                                          |
| 2.4.7 Focus visible               | Pass       | The caret, and a line beside the text, seen in pictures in Parchment, Paper and Turbo Pascal |
| 2.4.11 Focus not obscured         | Pass       | The test goes up a long text and finds the caret below the tools                             |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` with the focus in a text, and at 320 pixels                               |
| By voice, or with a screen reader | Unverified | No screen reader, speech input or real touch screen was tried                                |

A text far from the window has no editor yet. It is a text field with the same name and words, and gets the editor as soon as it has the focus. Whether a screen reader says it twice then wasn't tried.

### Moving words

| Spoken intent            | Target                                                           | Path                                                                                              | Spoken result                                                                                                     | How it is shown                                                               |
| ------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| "Move this"              | "Move to…" in the tools of the main text                         | Select with `Shift` and the arrow keys, `Shift`+`Tab` to the tools and `Return`. A click or a tap | The window "Move 2 words", with the focus on the first place that is possible                                     | [e2e/moveProse.spec.ts](../../e2e/moveProse.spec.ts), which selects by script |
| "To the end of Ash"      | The radio buttons "Move to", with the titles of the scenes       | Arrow keys, a click or a tap                                                                      | "The end of the previous scene, “Ash”", and that it is chosen                                                     | The same                                                                      |
| "Why not to the Jotter?" | The same radio button, which is off                              | Reading                                                                                           | "It can’t hold the note on “shoe” on these words. A new unplaced scene can" is part of its name                   | The same                                                                      |
| "To another scene"       | "Another scene", and the lists "Chapter", "Scene" and "Position" | `Tab` and arrow keys, or taps                                                                     | As with every list                                                                                                | The same, with taps at 320 pixels                                             |
| "Move"                   | The button "Move"                                                | `Return`, a click or a tap                                                                        | "2 words moved to the end of “Ash”. Undo brings them back." The focus is on the title of the scene that they left | The same                                                                      |
| "Leave it"               | "Cancel" or `Escape`                                             | The same                                                                                          | The focus is in the text, and the words are still selected                                                        | The same                                                                      |

A radio button that is off doesn't get the focus from the keys, so its reason is found by reading the window. No screen reader, speech input or real phone was tried.

### Notes and format in the Scene Inspector

| Spoken intent                            | Target                                                                                                  | Path                                                                                              | Spoken result                                                                                                        | How it is shown                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| "Note on this"                           | "+ Add note" in the tools of the text                                                                   | Select words with `Shift` and the arrow keys, then `Return`, a click or a tap                     | The field "Note on “It is cold.”" has the focus                                                                      | Test                                             |
| "What is the note here?"                 | The highlighted words                                                                                   | `Option`+`Return` with the caret on them. Or "Notes (1)", which lists every note with its passage | The same field has the focus                                                                                         | Test                                             |
| "Delete it"                              | "Delete the note on “It is cold.”"                                                                      | `Return`, a click or a tap                                                                        | "Note deleted. Undo brings it back." The focus is on "Notes"                                                         | Test                                             |
| "Resolve it"                             | "Resolve the note on “It is cold.”"                                                                     | The same                                                                                          | "Note resolved. All notes can reopen it." The focus is on "Notes", or in the text when it was in the margin of Text  | [e2e/resolve.spec.ts](../../e2e/resolve.spec.ts) |
| "Which notes are resolved?", "Reopen it" | The list "Show" in All notes, and "Reopen the note on “It is cold.”" there                              | Arrow keys in the list, then `Tab` and `Return`, or a tap                                         | "Note reopened." The focus is on the button of the next note, or on "Show". A resolved one says "Resolved" as a word | The same                                         |
| "Make it red"                            | "Quick colours", then "Red text". Or "Text colour" and "Highlight", which open [all colours](colors.md) | The same, with words selected                                                                     | "Red text" is pressed                                                                                                | Test                                             |
| "Clear the format"                       | "Clear the format"                                                                                      | The same                                                                                          | "Red text" is no longer pressed                                                                                      | Test                                             |

### Results

| Criterion                         | Result     | Evidence                                                                                               |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------ |
| 1.3.1 Info and relationships      | Pass       | Chapters and scenes are headings in order, in the test                                                 |
| 1.3.2 Meaningful sequence         | Pass       | The test reads the headings again after a move                                                         |
| 1.4.10 Reflow                     | Pass       | The test opens the contents and goes to a scene at 320 pixels, and a picture in Paper was looked at    |
| 1.4.4 Resize text                 | Unverified | No page was zoomed. 320 pixels is what 1280 are at 400%                                                |
| 1.4.13 Content on hover or focus  | Pass       | Nothing shows on hover alone any more                                                                  |
| 2.1.1 Keyboard                    | Pass       | The tests go through the journey with keys only                                                        |
| 2.3.3 Animation from interactions | Pass       | The bar has no transition with reduced motion, and going to a scene never glides. Seen in the code     |
| 2.4.3 Focus order                 | Pass       | The focus goes to the scene, and back after editing, in the tests                                      |
| 2.5.7 Dragging movements          | Pass       | Moving a scene and the width of the contents both work with clicks                                     |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` in the text, with the contents, the window for a place, a note and the colours open |
| 4.1.3 Status messages             | Pass       | Moving, folding and deleting a note are said, in the tests                                             |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                         |

### Gaps

| Gap | What is missing                                                               | Ticket |
| --- | ----------------------------------------------------------------------------- | ------ |
| 1   | Mended with #224: The words of a scene that a filter fades had a low contrast |        |

## Reading only the scenes of a tag

> Read only the slipper's scenes. Next scene. Edit this one. Show the tag over time. Back to the whole story.

### Actions

| Spoken intent                    | Target                                                                            | Path                                                                         | Spoken result                                                                                                                                  | How it is shown                  |
| -------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| "Read only the slipper's scenes" | "Read only its scenes" in the region "Tag Inspector"                              | `Return`, a click or a tap                                                   | The Inspector closes, and the focus is on the region "Following a tag": "Only 3 scenes tagged Slipper, in story order"                         | Test                             |
| "Next scene"                     | The scenes, each with its title as a heading of level 3 under that of its chapter | The headings of a screen reader and reading on, or `Tab` from field to field | The heading says "The ball", and what follows it "Intensity 0, hangs on the wall". That is also the description of "Scene Inspector, The ball" | Test, and the accessibility tree |
| "Edit this one"                  | "Scene Inspector, The ball"                                                       | `Return`, a click or a tap. It always shows, so there is no hovering         | The Scene Inspector opens                                                                                                                      | Test                             |
| "Show the tag over time"         | The tabs "Threads" and "Intensity"                                                | As always                                                                    | The tag is pressed in the region "Tags to show"                                                                                                | Test                             |
| "Back to the whole story"        | "Show the whole story" in the same region, or "Clear filters" at the top          | `Return`, a click or a tap                                                   | "Nothing is filtered now." The focus is on the tab "Text", or on that of the open view                                                         | Test                             |
| "Why is there nothing?"          | The region "Following a tag"                                                      | It has the focus after opening                                               | "No placed scene is tagged Slipper yet."                                                                                                       | Test                             |

The tests are [e2e/follow.spec.ts](../../e2e/follow.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                                                                  |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | Chapters and scenes are headings in order, seen in the accessibility tree                                                 |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels, and pictures in Paper and Neon                                                                    |
| 2.1.1 Keyboard                    | Pass       | The test goes there and back with keys                                                                                    |
| 2.4.3 Focus order                 | Pass       | The focus goes to the new line, and to the tab when the line goes                                                         |
| 2.5.3 Label in name               | Pass       | "Scene Inspector, The ball" begins with the word that shows                                                               |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, with and without scenes                                                                               |
| 4.1.3 Status messages             | Pass       | The line is a status, so its new number is said when an edit adds or removes a scene. The test looks for the number in it |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                            |

No gaps were found.

## Which scene is open

> Which scene is this? The next one. And now?

| Spoken intent          | Target                             | Path                                                    | Spoken result                                    | How it is shown                                                                                                                                 |
| ---------------------- | ---------------------------------- | ------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| "Which scene is this?" | The heading of the Scene Inspector | Going into the window, whose name has it, or reading it | "Scene Inspector: Chapter 1, Scene 2 — The ball" | Tests in [exampleStory](../../e2e/exampleStory.spec.ts), [play](../../e2e/play.spec.ts) and [editScene](../../e2e/trial/sceneInspector.spec.ts) |

**2.4.6 Headings and labels: Pass.** The heading names the scene's place, and changes when another scene is clicked or this one is moved. **1.3.1 Info and relationships: Pass.** It describes the window for a screen reader. No screen reader was tried.

### Expanded tools and the caret

Plan. Measure the full formatting header as it changes. At 320 pixels expand Names and Quick colours, move up by keyboard and compare the caret with the bottom of the header. This keeps the existing controls, labels and focus order.

Chromium evidence. The 320-pixel caret test passes with Names and Quick colours expanded. The wide-window caret and long-draft scroll tests also pass.

## Notes in the margin

> Add a note on "midnight". Go back to the words. Is that quotation still right?

| Spoken intent               | Target                                                      | Path                                                                                  | Spoken result                                                                                                                                                                                                                                        | How it is shown                                         |
| --------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| "Add a note on these words" | "+ Add note" among the tools of the précis or the main text | Select with `Shift` and the arrow keys, `Shift`+`Tab` to the tools, `Return`          | The field "Note on “midnight”" has the focus                                                                                                                                                                                                         | Test                                                    |
| "Go to its note"            | The highlighted words                                       | `Option`+`Return` with the caret on them. A click opens the note and leaves the caret | The same field has the focus                                                                                                                                                                                                                         | Test                                                    |
| "Open note 2"               | "Note 2 on “the clock”", in the margin or below the text    | `Tab` and `Return`, a click or a tap                                                  | Its field has the focus. The page doesn't scroll, and the field is in the window                                                                                                                                                                     | Test, in a scene of 80 lines, at 1300 and at 320 pixels |
| "Go to the passage"         | "Go to passage, note 1 “midnight”", above the field         | `Return`, a click or a tap                                                            | The focus is in the text, at the first of the words. The note stays open                                                                                                                                                                             | Test                                                    |
| "Close it"                  | "Close the note on “midnight”"                              | `Return`, a click or a tap. Or `Escape` in the note                                   | The focus is on "Note 1 on “midnight”", or in the text at the passage when only that is in the window. The page doesn't scroll. Where the author has scrolled away from both, the button has the focus out of sight, and the next key brings it back | Test                                                    |
| "Which notes are there?"    | The list "Notes on" the scene, after its text               | `Tab`. Each closed note is one stop                                                   | "Note 2 on “the clock”: See example.com"                                                                                                                                                                                                             | Test                                                    |
| "This is a source"          | The checkbox of that name                                   | `Space`, a click or a tap                                                             | Its state                                                                                                                                                                                                                                            | Test                                                    |
| "Is the quotation right?"   | "The passage was changed.", with "Quoted" and "Now"         | Reading. A closed note says "Check the source"                                        | Both wordings                                                                                                                                                                                                                                        | Test                                                    |
| "Yes"                       | "Mark checked"                                              | `Return`, a click or a tap                                                            | "Checked." The focus is on "This is a source"                                                                                                                                                                                                        | Test                                                    |

### One idea on several passages

The plan is on [#728](https://github.com/trebizondoculpepper/plotty2/issues/728#issuecomment-8262394275). The tests are in [e2e/severalPassages.spec.ts](../../e2e/severalPassages.spec.ts).

| Spoken intent                        | Target                                                                                                                   | Path                                                                                           | Spoken result                                                                                                                                                        | How it is shown |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| "Link these words to an idea I have" | "Link existing idea… to the selected words" among the tools of the text                                                  | Select with `Shift` and the arrow keys, `Shift`+`Tab` to the tools, `Return`, a click or a tap | The window "Link an idea to “Purple spots”", with the focus in "Find an idea"                                                                                        | Test            |
| "That one"                           | A radio button with the name of the idea. "Linked already" is part of the name of one that has these words, which is off | Arrow keys and `Return`, or taps                                                               | "Idea “…” linked to “Purple spots”." The focus is in "Note on “Purple spots”"                                                                                        | Test            |
| "Never mind"                         | "Cancel"                                                                                                                 | `Escape`, `Return`, a click or a tap                                                           | The focus is on the button again. In Text it is in the text, since the tools go with the focus                                                                       | Test            |
| "Nothing is selected"                | The same button                                                                                                          | The same                                                                                       | "Highlight some text first"                                                                                                                                          | Test            |
| "Where is this idea used?"           | "Passages" in the Idea Inspector, a list                                                                                 | Reading                                                                                        | Each quotation with the title of its scene and its number. "Passage unavailable" in words                                                                            | Test            |
| "Take me to the second one"          | "¶ Rose, note 1", described by its quotation                                                                             | `Return`, a click or a tap                                                                     | The Scene Inspector of that scene, at the passage                                                                                                                    | Test            |
| "Unlink it"                          | "Unlink “Purple spots”", or "Unlink the note from “Purple spots”" in the note                                            | The same                                                                                       | "“Purple spots” is unlinked. The idea stays." The focus is on the next passage, or on "Words" after the last. From the note it is on "Notes", or in the text in Text | Test            |

At 320 pixels a passage is linked and unlinked with taps, and nothing scrolls sideways. `expectAccessible` passes for the window, the note and the list. No screen reader, speech input, real phone or other browser than Chromium was tried: unverified.

### All notes as one list that floats

The plan is on [#732](https://github.com/trebizondoculpepper/plotty2/issues/732#issuecomment-8273064166). The tests are in [e2e/floatingNotes.spec.ts](../../e2e/floatingNotes.spec.ts).

| Spoken intent                                  | Target                                                                                             | Path                                    | Spoken result                                              |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------------- |
| "Show me all notes together"                   | "Position of margin notes" behind "View options"                                                   | `Return`, a click or a tap              | The focus stays on the choice, and then on the gear        |
| "Which scene is this note of?"                 | A heading for each scene, and below it the list "Notes on" the scene                               | The keys for headings, or reading       | "Ash", and then the notes as in the margin                 |
| "Open note 2", "Close it", "Go to the passage" | As in the margin                                                                                   | As in the margin                        | The same. The list scrolls to the note, and the text stays |
| "Put them back"                                | "In margin" in "Options: Margin notes", "Close Margin notes", or "In margin" behind "View options" | `Return`, a click or a tap. Or `Escape` | The focus is on "View options"                             |
| "Move it out of the way", "Make it smaller"    | The title "MARGIN NOTES", "Size of Margin notes"                                                   | Dragging, or the arrow keys             | –                                                          |

In a window below 760 pixels the note that is being written goes back to its passage with the focus and the caret, and with more room into the list again: a test types on, and finds the focus both times. `expectAccessible` passes for the list, for an open note in it, and for the narrow page afterwards. At a zoom of 400% the notes are a row of numbers below the text, and the choice of their position is off and says that the window is too small. No screen reader, speech input, real touch screen or browser zoom was tried: unverified.

### One note in a window of its own

The plan is on [#733](https://github.com/trebizondoculpepper/plotty2/issues/733#issuecomment-8273291473). The tests are in [e2e/detachedNote.spec.ts](../../e2e/detachedNote.spec.ts).

| Spoken intent                | Target                                                                                    | Path                                                              | Spoken result                                                                          |
| ---------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| "Detach note"                | "Detach note on “midnight”" in the open note                                              | `Return`, a click or a tap                                        | "Margin note 1 on “midnight”, The Ball", with the focus in its field                   |
| "Where is note 1?"           | "Note 1 on “midnight”, Open elsewhere", in its place                                      | `Return`, a click or a tap. Or `Option`+`Return` on the highlight | The focus is in the field of the window                                                |
| "Put it back"                | "In margin" in "Options: The Ball, note 1", "Close Margin note 1 on “midnight”, The Ball" | `Return`, a click or a tap. Or `Escape`                           | The focus is on "Note 1 on “midnight”", or in the text when only that is in the window |
| "Delete it", "Resolve it"    | As in the margin                                                                          | As in the margin                                                  | The same words. The focus is on the title of its scene                                 |
| "Move it", "Make it smaller" | The title "The Ball, note 1", and "Size of" the window                                    | Dragging, or the arrow keys                                       | –                                                                                      |

`expectAccessible` passes with one and with two windows, with the placeholders in the margin, in the list and below the text, and at 320 pixels after the note went back. There the focus is in the field of the note. No screen reader, speech input, real touch screen or browser zoom was tried: unverified.

### Notes in a dock, and in other views

The plan is on [#902](https://github.com/trebizondoculpepper/plotty2/issues/902#issuecomment-8287121464). The tests are in [e2e/dockedNotes.spec.ts](../../e2e/dockedNotes.spec.ts).

| Spoken intent                               | Target                                                       | Path                                          | Spoken result                                                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| "Put this note beside the text"             | "Options: Ash, note 3", and then "Dock left" or "Dock right" | `Return` and the arrow keys, a click or a tap | "Ash, note 3 is at the left now." or the like. The focus stays on the button                                                          |
| "Keep it while I work in Scenes"            | "Keep across tabs" in the same menu                          | The same                                      | It is checked. The window is in every view                                                                                            |
| "Show me its words in the text"             | "Go to passage, note 3"                                      | `Return`, a click or a tap                    | Text opens, and the focus is in the main text at the words                                                                            |
| "Show the notes of the scene that I select" | "Options: Margin notes", and then "Follow selection"         | The same as for docking                       | A heading with the scene, and the list "Notes on" it. Without any: "No notes on this scene."                                          |
| "All of them again"                         | "Show all notes"                                             | `Return`, a click or a tap                    | The region "Margin notes" has the focus                                                                                               |
| "Back into the margin"                      | "In margin" in the menu, "×", or `Escape`                    | The same                                      | The focus is on the button of the note, or on "View options". From another view it is where the window was opened from, or on the tab |
| "Why can’t it go back?"                     | "In margin", dimmed, which the arrow keys reach              | The arrow keys                                | "In margin Its passage is gone. Re-attach it first.", unavailable                                                                     |

The test "in a small window what is kept is at the bottom, and the rest in the text" does it with taps, and looks at 320 pixels, which is a zoom of 400%. At that width a kept list also comes back after "Show margin notes" or "Prose only" was turned off and on again, which the three tests "at 320 pixels" in [e2e/floatingNotes.spec.ts](../../e2e/floatingNotes.spec.ts) show. The switches are opened with the keys there and turned with a click, the focus is on "View options" afterwards, and a note that is being written keeps the caret until it is closed. The plan is on [#960](https://github.com/trebizondoculpepper/plotty2/issues/960#issuecomment-8309893926). `expectAccessible` passes for a note and the list in docks, for both in other views, for the list that follows, for the open menu, and at 320 pixels. Pictures: [docked beside the text](pictures/notes-docked-1500.png) and [at the bottom at 320 pixels](pictures/notes-docked-320.png). No screen reader, speech input, real touch screen or browser zoom was tried: unverified.

The tests are in [e2e/marginNotes.spec.ts](../../e2e/marginNotes.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                                                                              |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.1 Use of colour               | Pass       | A highlight has a line and a number, and "Check the source" is in words                                                               |
| 1.4.3 Contrast                    | Pass       | `expectAccessible` in every skin, with an open and a closed note. Five skins with a light page in a dark look got a lighter highlight |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels: the note opens below its paragraph, and nothing scrolls sideways                                              |
| 2.1.1 Keyboard                    | Pass       | A note is written, left and found again with keys alone                                                                               |
| 2.4.3 Focus order                 | Pass       | The notes of a scene come right after its text                                                                                        |
| 2.4.11 Focus not obscured         | Pass       | The test compares the boxes of notes on two words of one line: neither covers the other                                               |
| 2.5.8 Target size                 | Pass       | `expectAccessible` at 320 pixels and in every skin                                                                                    |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, and the tests find everything by its name                                                                         |
| 4.1.3 Status messages             | Pass       | "Checked." is a status. The test looks for it                                                                                         |
| By voice, or with a screen reader | Unverified | No screen reader, no speech input and no real touch screen was tried                                                                  |

## Text settings

> View options. Prose only. Close.

| Spoken intent                       | Target                                                      | Path                                       | Spoken result                                                                                  | How it is shown |
| ----------------------------------- | ----------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------- | --------------- |
| "View options"                      | The gear in the bar, with what is chosen as its description | `Tab`, `Return`. A click or a tap          | "Text settings", with the focus on the first switch that can be changed                        | Test            |
| "Hide the précis", "Hide the notes" | "Show précis", "Show margin notes"                          | `Space`, a click or a tap                  | "Off"                                                                                          | Test            |
| "Prose only"                        | The switch of that name                                     | `Space`, a click or a tap                  | "On". The two others are dimmed and keep their state                                           | Test            |
| "Float the notes", "Dock them left" | "Position of margin notes"                                  | The arrow keys, a click or a tap           | The choice, which keeps the focus. When it is off: the reason, such as "The notes are hidden." | Test            |
| "Close"                             | "Close Text settings"                                       | `Escape`, a click or a tap, also beside it | The focus is on the gear                                                                       | Test            |
| "Next scene", in Prose only         | The heading of each scene, which only a screen reader has   | The keys for headings, and the contents    | The title of the scene                                                                         | Test            |

### Results

| Criterion                         | Result     | Evidence                                                                                                                                                                                                                                              |
| --------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | [A test](../../e2e/textOptions.spec.ts) finds every scene as a heading with its title in Prose only. "* * *" is hidden from screen readers                                                                                                            |
| 1.4.3 Contrast                    | Pass       | `expectAccessible` with Prose only in every skin                                                                                                                                                                                                      |
| 1.4.10 Reflow                     | Pass       | The same test at 320 pixels: the drawer and the page fit                                                                                                                                                                                              |
| 1.3.1, 4.1.2 Name, role, value    | Pass       | [A test](../../e2e/floatingNotes.spec.ts) finds the position by its name, with its value, and its reason as the description while it is off. Pictures: [1300 pixels](pictures/notes-position-1300.png), [320 pixels](pictures/notes-position-320.png) |
| 2.1.1 Keyboard                    | Pass       | The test turns "Prose only" off with `Space` and closes with `Escape`                                                                                                                                                                                 |
| 2.4.3 Focus order                 | Pass       | The focus goes to the first switch that can be changed, and back to the gear                                                                                                                                                                          |
| 2.4.7 Focus visible               | Pass       | The heading of a scene keeps its width and a height in Prose only, so its ring shows around the mark                                                                                                                                                  |
| 3.2.2 On input                    | Pass       | A switch moves neither the focus nor the line that is read, at 1300 and at 320 pixels                                                                                                                                                                 |
| 4.1.2 Name, role, value           | Pass       | The tests find each switch by its role, name and state                                                                                                                                                                                                |
| By voice, or with a screen reader | Unverified | No screen reader, no speech input and no real touch screen was tried                                                                                                                                                                                  |

## Find and Replace

> Find "clock" in one chapter, leave one out, replace the others, and take it back.

| Spoken intent                          | Target                                                                                                   | Path                                     | Spoken result                                                                 | How it is shown |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------- | --------------- |
| "Find and replace"                     | The button in the bar, expanded or not                                                                   | `Tab` and `Return`, a click or a tap     | The focus is in "Find"                                                        | Test            |
| "Find clock"                           | The field "Find"                                                                                         | Typing                                   | "5 matches in the whole book. Searched: Manuscript text."                     | Test            |
| "Only this chapter", "also the précis" | Radio buttons with the title of the chapter and the scene, and checkboxes. What can't be chosen says why | Arrow keys and `Space`, a click or a tap | The new number                                                                | Test            |
| "Next", "Previous"                     | Two buttons. `Return` in "Find" is "Next"                                                                | `Return`, a click or a tap               | "2 of 5: " with the scene, the text and the words around. The focus stays     | Test            |
| "Go to these words"                    | The button at the match that was chosen                                                                  | The same                                 | The focus is in the text, with the words selected                             | Test            |
| "Leave this one out"                   | "Include match 3", described by its words                                                                | `Space`, a click or a tap                | Not checked. "Replace all" has a smaller number                               | Test            |
| "Replace", "Replace all"               | Two buttons, which stay where they are when nothing is left                                              | `Return`, a click or a tap               | What was replaced, what was left out, and which is next. The focus stays      | Test            |
| "Why is this left out?"                | The words below the match, which describe it and its checkbox                                            | Reading                                  | That it cuts through the passage of a note, or that the note is elsewhere too | Test            |
| "Close"                                | "Close Find and Replace"                                                                                 | `Escape`, a click or a tap               | The focus is on the button in the bar                                         | Test            |

### Results

| Criterion                         | Result     | Evidence                                                                                                                                                         |
| --------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | [The tests](../../e2e/findReplace.spec.ts) find a region with a heading, three groups with names and a list                                                      |
| 1.4.1 Use of colour               | Pass       | The match that was chosen has a line at its side, `aria-current` and a button of its own                                                                         |
| 1.4.3 Contrast                    | Pass       | `expectAccessible` in every skin, with a match that is left out. It can't measure the words that are marked in the text: these have the colours of a main button |
| 1.4.10 Reflow                     | Pass       | A test at 320 pixels: all four buttons are inside the window, and nothing is cut off at the side. In a low window the panel scrolls as one                       |
| 2.1.1 Keyboard                    | Pass       | The tests open, replace, answer the question and close with keys                                                                                                 |
| 2.4.3 Focus order                 | Pass       | The focus stays on "Replace", also after the question, and goes back to the bar when the panel closes                                                            |
| 3.2.2 On input                    | Pass       | Typing and choosing only change the list                                                                                                                         |
| 3.3.4 Error prevention            | Pass       | Each match can be seen first, and one Undo takes all of them back                                                                                                |
| 4.1.2 Name, role, value           | Pass       | The tests find each control by its role, name and state                                                                                                          |
| 4.1.3 Status messages             | Pass       | Both messages are in live regions, which are on the page before they have words                                                                                  |
| By voice, or with a screen reader | Unverified | No screen reader, no speech input and no real touch screen was tried                                                                                             |
