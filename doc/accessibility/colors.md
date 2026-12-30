# Colour labels: accessibility

The [plan and evidence](index.md) for the [32 labels](../spec/appearance.md#labels) of scenes, chapters, ideas, notes and tags. Colours for words are in [Text](text.md#writing-and-notes).

> Colour this scene. Teal. Undo that. Colour this tag. Automatic.

## Actions

| Spoken intent            | Target                                                                                       | Path                                                                                                  | Spoken result                                                                                                                      | How it is shown                                        |
| ------------------------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| "Colour this scene"      | "Colour: Automatic colour" in the menu of the scene, or "Colour of Ash" on its card          | The menu key or `Shift`+`F10`, a right click, a held finger, or the button                            | From the menu, the colour that is on, such as "Automatic colour, checked", has the focus. From the card, the Colours window has it | Test                                                   |
| "Colour these scenes"    | "Colour 2 scenes" in the menu of one of them                                                 | The same                                                                                              | "Colour 2 scenes: several colours", and then the same                                                                              | Test                                                   |
| "Colour this chapter"    | "Colour: No colour" in the menu of the chapter, or "Colour of Storm"                         | The same, or `Return`, a click or a tap on "Menu of Storm"                                            | The same as for a scene. "Colour of Storm" opens the window with "Recolouring: Storm"                                              | Test                                                   |
| "Colour this idea"       | "Colour…" in its menu, or "Colour" beside the board                                          | The same as for a scene                                                                               | "Recolouring: 1 idea"                                                                                                              | Test                                                   |
| "Colour this note"       | "Colour of the note on “grey”" in the Notes column                                           | `Return`, a click or a tap                                                                            | "Recolouring: 1 idea", since a note is an idea                                                                                     | Test                                                   |
| "Colour this tag"        | "Colour: automatic" in the window of the tag and in the library                              | `Return`, a click or a tap                                                                            | The labels open below it, and the button is expanded                                                                               | Test                                                   |
| "Teal"                   | The item "Teal" in the menu, or the button "Teal" in the group "Colour labels" of the window | The arrow keys, `Home` and `End`, then `Return`, a click or a tap. In the menu also its first letters | In the menu, the scene or chapter has the focus again. In the window, "Colour: Teal", and the button is pressed                    | Test                                                   |
| "Automatic", "No colour" | "Automatic colour", or "No colour" for a chapter                                             | The same                                                                                              | The same words                                                                                                                     | Test                                                   |
| "What colour is Ash?"    | The scene, chapter in the list, or idea card itself                                          | `Tab` and the arrow keys                                                                              | "Coloured Red", after its name and place. Nothing, when the author gave it no colour                                               | [e2e/colorWords.spec.ts](../../e2e/colorWords.spec.ts) |
| "Undo that"              | "Undo"                                                                                       | As always                                                                                             | While the labels are open, the colour that it has again                                                                            | Test                                                   |
| "Close"                  | "Close Colours", or `Escape`                                                                 | The same                                                                                              | The focus is on the scene, card, note or button that opened it                                                                     | Test                                                   |

The tests are [e2e/labels.spec.ts](../../e2e/labels.spec.ts), [e2e/colors.spec.ts](../../e2e/colors.spec.ts) and [e2e/tags.spec.ts](../../e2e/tags.spec.ts).

### Filtering by a colour

| Spoken intent             | Target                                                                                                 | Path                                 | Spoken result                                                                                   | How it is shown |
| ------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------ | ----------------------------------------------------------------------------------------------- | --------------- |
| "Filter scenes by colour" | "Filter by colour, scenes". The same words with chapters, ideas, tags or notes, where those are listed | `Return`, a click or a tap           | The dialog "Colours of the scenes", with a button for each colour in use: "Red, 1"              | Test            |
| "Red"                     | "Red, 1" in that dialog                                                                                | `Tab` and `Return`, a click or a tap | "Filtering: scenes coloured Red — 1 of 5 shown, others dimmed". The focus is back on the button | Test            |
| "All colours"             | The first button in the dialog                                                                         | The same                             | The line about the filter goes, and the button says no colour                                   | Test            |
| "Clear filter"            | "Clear filter" beside the line, or "Clear filters" at the top                                          | The same                             | "Nothing is filtered now." The focus is on the tab of the view                                  | Test            |

The tests are in [e2e/colorFilter.spec.ts](../../e2e/colorFilter.spec.ts).

## Results

| Criterion                         | Result     | Evidence                                                                                   |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| 1.4.1 Use of colour               | Pass       | Each label has a name, the one that is on has a tick, and a line of text names it          |
| 1.4.3 Contrast                    | Pass       | A unit test: black on each label has at least 7 to 1. `expectAccessible` in Paper and Neon |
| 1.4.10 Reflow                     | Pass       | The test colours a tag at 320 pixels, and pictures were looked at in Neon                  |
| 2.1.1 Keyboard                    | Pass       | The tests. Before this, no key opened the menu of a scene                                  |
| 2.4.3 Focus order                 | Pass       | The focus goes into the window and back, in the tests                                      |
| 2.5.8 Target size                 | Pass       | A label is at least 24 by 28 pixels. `expectAccessible` checks it                          |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, with the labels open                                                   |
| 4.1.3 Status messages             | Pass       | The line with the name of the colour is a status                                           |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                             |

## Gaps

| Gap | What is missing                                                                                                  | Ticket |
| --- | ---------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | Mended with #299: on the wheel, on cards and in lists, nothing said the colour of a thing in words               |        |
| 2   | Mended with #142 and #224: a thing that a filter fades had a low contrast, and nothing said that it was left out |        |
