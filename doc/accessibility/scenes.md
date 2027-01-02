# Scenes: accessibility

The [plan and evidence](index.md) for [Scenes](../spec/scenes.md): Overview, Cards and List. The windows that open from it, such as the Scene Inspector and the tag library, have their own pages or follow in #148.

## Main journey

> Move "The invitation" to the start of The Ball. Which scene follows it? Undo that.

## Actions

| Spoken intent                      | Target                                                                                                                                                                                                   | Path                                                                                              | Spoken result                                                                                                          | How it is shown                                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| "What is in Storm?"                | The region of the chapter, with its heading "Storm (1)" and a grid or list of its scenes                                                                                                                 | `Tab` to the scenes, then the arrow keys, which go on into the next chapter                       | The title and then "1 of 1 in Storm", which tells two scenes of the same title apart                                   | Test                                                                                                   |
| "Go to Home"                       | The square "3. Home: go to this chapter", or the list "Jump to..."                                                                                                                                       | `Return`, a click or a tap                                                                        | The chapter is unfolded. From the square, the focus goes to its heading                                                | Test                                                                                                   |
| "Fold it", "Fold all"              | The heading, which says whether it is unfolded, and "Collapse all" and "Expand all"                                                                                                                      | The same                                                                                          | The state of the heading, or "All chapters are folded."                                                                | Test                                                                                                   |
| "Add a scene to Home"              | "Add a scene at the end of Home", or "Add a scene before Snow"                                                                                                                                           | The same                                                                                          | "New Card added: 1 of 1 in Home.", and its title is ready to be typed. `Return` ends that, with the focus on the scene | Test                                                                                                   |
| "Open Snow"                        | The scene, in Overview, Cards and List                                                                                                                                                                   | `Return`, a double-click, or "Scene Inspector" in the scene menu, which is on "Scene actions" too | "Scene Inspector: Chapter 1, Scene 2 — Snow", with the focus in "Title". `Escape` goes back to the scene               | [e2e/overview.spec.ts](../../e2e/overview.spec.ts)                                                     |
| "Rename it"                        | The field "Title of New Card" in Overview and Cards. In List, the Scene Inspector                                                                                                                        | Typing                                                                                            | What is typed                                                                                                          | Test                                                                                                   |
| "Move it to the start of The Ball" | "Move to…" in the scene menu, which `Shift`+`F10`, the menu key, a right-click or a long press opens. In Cards, the list "Chapter of The invitation" and the buttons "Move The invitation up" and "down" | Two lists, "Chapter" and "Position", then "Move"                                                  | "The invitation moved: 1 of 2 in Storm. Before The clock." The focus is on the scene                                   | Test, with keys and with a tap                                                                         |
| "Write a note on Snow"             | "Jotter" in the scene menu                                                                                                                                                                               | As above                                                                                          | The window "Jotter", with "Snow" as its heading. Closing it goes back to the scene                                     | Test ([e2e/jotter.spec.ts](../../e2e/jotter.spec.ts))                                                  |
| "Stamp Fog with Fix"               | "Stamps" in the scene menu, and in it "Stamp: ! Fix"                                                                                                                                                     | The arrow keys or first letters, a click or a tap                                                 | The stamp is in the name of the scene on the wheel, and an image with a name on its card. "Undo" takes it back         | Test ([e2e/stamps.spec.ts](../../e2e/stamps.spec.ts)), also on the wheel                               |
| "Stamp these three with Star"      | "Star" in the window "Stamps", which says "3 scenes are selected"                                                                                                                                        | `Return`, `Space`, a click or a tap                                                               | "“Star” put on 3 scenes." The button is pressed, and keeps the focus                                                   | [e2e/stamps.spec.ts](../../e2e/stamps.spec.ts), with keys, and with a finger at 320 pixels             |
| "One place earlier", "Take it out" | The scene                                                                                                                                                                                                | `Cmd`+`←` or `→`, and `U`, or "Unplace" in the menu                                               | The same kind of message                                                                                               | [e2e/overview.spec.ts](../../e2e/overview.spec.ts)                                                     |
| "Never mind"                       | The window "Move"                                                                                                                                                                                        | `Escape` or "Cancel"                                                                              | Nothing moves, and the focus is on the scene                                                                           | Test                                                                                                   |
| "Move these two"                   | Several selected scenes                                                                                                                                                                                  | `Shift`+arrow, then the menu                                                                      | "2 scenes moved."                                                                                                      | Test                                                                                                   |
| "Split the chapter here"           | "Split here" in the menu                                                                                                                                                                                 | The same                                                                                          | "New chapter made: chapter 2 of 4." The focus stays on the scene                                                       | Test                                                                                                   |
| "Move the chapter"                 | Its heading, or "Move earlier" and "Move later" in its menu                                                                                                                                              | `Cmd`+`←` or `→`, or a click or a tap                                                             | "Arrival moved: chapter 2 of 3."                                                                                       | [e2e/overview.spec.ts](../../e2e/overview.spec.ts), [e2e/chapters.spec.ts](../../e2e/chapters.spec.ts) |
| "Delete it"                        | "Delete" in the menu or on a card, which asks once more, or `Delete` on the scene                                                                                                                        | The same                                                                                          | "Deleted “Snow”." with "Undo". The focus is on the next scene                                                          | [e2e/cards.spec.ts](../../e2e/cards.spec.ts), [e2e/list.spec.ts](../../e2e/list.spec.ts)               |
| "Undo that"                        | "Undo"                                                                                                                                                                                                   | `Cmd`+`Z`, or the menu                                                                            | "Undone.", and what came back or went. The focus is on the scene, or on the one after it if it is gone                 | Test, and the words in [e2e/sharedByName.spec.ts](../../e2e/sharedByName.spec.ts)                      |
| "Show only what has Mara"          | The chips of the filter, which say whether they are on                                                                                                                                                   | `Return`, a click or a tap                                                                        | "Filtering: scenes tagged Mara — 4 of 20 shown, others dimmed". Each of the others says "Left out by the filter"       | [e2e/tagFilter.spec.ts](../../e2e/tagFilter.spec.ts)                                                   |

The test is [e2e/scenesByName.spec.ts](../../e2e/scenesByName.spec.ts), where no other is named.

## Results

| Criterion                         | Result     | Evidence                                                                                                                                                     |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1.3.1 Info and relationships      | Pass       | Every scene is in a region named after its chapter, and its description says which chapter and place                                                         |
| 1.4.1 Use of color                | Pass       | A scene that the filter leaves out is paler, and its description says "Left out by the filter"                                                               |
| 1.4.3 Contrast (minimum)          | Pass       | `expectAccessible` in the tests, in Paper and Neon                                                                                                           |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels, and pictures in Paper and Neon. The board scrolls sideways by itself, as a board may                                                 |
| 2.1.1 Keyboard                    | Pass       | The tests go through every row with keys, except for choosing from the browser’s own lists                                                                   |
| 2.4.3 Focus order                 | Pass       | The focus follows a scene to another chapter and back, and stays near when undoing takes it away                                                             |
| 2.5.3 Label in name               | Pass       | The names begin with or contain what shows                                                                                                                   |
| 2.5.7 Dragging movements          | Pass       | "Move to…" and the menu of a chapter do what dragging does                                                                                                   |
| 2.5.8 Target size (minimum)       | Pass       | `expectAccessible` in the tests                                                                                                                              |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, and the names in the tests                                                                                                               |
| 4.1.3 Status messages             | Pass       | Moving, adding, splitting, folding all and deleting are said by a status. Undoing is said too, in [e2e/sharedByName.spec.ts](../../e2e/sharedByName.spec.ts) |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                                                               |

## Gaps

| Gap | What is missing                                                                                                                         | Ticket |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | Mended with #148: "Undo" and "Redo" didn't say what came back                                                                           |        |
| 2   | Mended with #148: the scene menu had no button of its own. It needed the menu key, a right-click or a long press                        |        |
| 3   | Mended with #148: scenes that aren't next to each other could be selected together only with `Cmd`+click. Each could be moved by itself |        |

## Chapters outside the book

A chapter can wait outside the book with its scenes (#572). Every list of chapters has them by name.

| Spoken intent                               | Target                                                                 | Path                              | Spoken result                                            | How it is shown |
| ------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------- | -------------------------------------------------------- | --------------- |
| "Put Pumpkin in the unplaced chapter Later" | The list "Chapter" in the Scene Inspector, on a card and in "Move to…" | The letter `U`, or the arrow keys | "Pumpkin moved: 1 of 1 in the unplaced Later."           | Test            |
| "Where is Pumpkin?"                         | The scene in any view                                                  | As for every scene                | Its place in words, such as "1 of 1 in the unplaced Cut" | Test            |
| "Undo that"                                 | "Undo"                                                                 | `Cmd`+`Z`                         | The scene is back in its chapter                         | Test            |

[The test](../../e2e/unplacedChapters.spec.ts) reads the places and the list, and runs axe. A screen reader, speech input, touch and browser zoom weren't tried.

### Their columns in Overview

The board has a group for the book and one for what is outside it (#578).

> What is outside the book? Take Storm out. Put Cut after Arrival. Undo that.

| Spoken intent                | Target                                                      | Path                                                        | Spoken result                                                       | How it is shown |
| ---------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------- | --------------- |
| "What is outside the book?"  | The region "Unplaced", with a region for each chapter in it | By region or heading, or `Tab`                              | "Unplaced", then "Cut (2)"                                          | Test            |
| "Go to Cut"                  | "Jump to..." and in it "Unplaced: Cut"                      | The arrow keys, a click or a tap                            | The column is unfolded and in sight                                 | Test            |
| "Take Storm out of the book" | "Menu of Storm"                                             | "Move to…" and "Unplaced". With a pointer: drag its heading | "Storm moved: unplaced chapter 2 of 3." The focus is on its heading | Test            |
| "Put Cut after Arrival"      | "Menu of Cut", or its heading with `Shift`+`F10`            | The same, with "In the book"                                | "Cut moved: chapter 2 of 4." The focus is on its heading            | Test            |
| "Cut later"                  | The heading of Cut                                          | `Cmd`+`→`, or "Move later" in its menu                      | "Cut moved: unplaced chapter 2 of 2."                               | Test            |
| "Split it here"              | "Split here" in the menu of the scene                       | `Shift`+`F10`, a right-click or a long press                | "New chapter made: unplaced chapter 2 of 3."                        | Test            |
| "Undo that"                  | "Undo"                                                      | `Cmd`+`Z`                                                   | It is back in its group                                             | Test            |

| Criterion                                   | Result     | Evidence                                                                                                      |
| ------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships                | Pass       | A test finds each group by its name, and its columns in it                                                    |
| 1.3.2 Meaningful sequence                   | Pass       | The columns are on the page in the order in which they show                                                   |
| 1.4.1 Use of color                          | Pass       | Each group has its name above it, and stands apart                                                            |
| 1.4.3 Contrast (minimum)                    | Pass       | A test runs axe in every skin, with both labels on their tints                                                |
| 1.4.10 Reflow                               | Pass       | At 320 pixels a test reaches the heading and the menu of an unplaced chapter. Only the board scrolls sideways |
| 2.1.1 Keyboard                              | Pass       | A test moves a chapter within its group and to the other one, folds it and splits it with keys                |
| 2.4.3 Focus order                           | Pass       | Tests look where the focus is after a move to the other group, and after Undo and Redo of it                  |
| 2.5.7 Dragging movements                    | Pass       | "Move to…" does what dragging does                                                                            |
| By voice, by touch, or with a screen reader | Unverified | None of them was tried                                                                                        |

The test is [e2e/columnGroups.spec.ts](../../e2e/columnGroups.spec.ts).

### Where scenes can go

The window of "Move to…" lists every chapter with its colour (#580). It is the same in every view.

> Put Fog in the second Cut. Move these three to Later. Take it out of every chapter.

| Spoken intent                  | Target                                                           | Path                                                                        | Spoken result                                                       | How it is shown |
| ------------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------- |
| "Where can it go?"             | The list "Chapter", with the groups "In the book" and "Unplaced" | It has the focus when the window opens, on the chapter that the scene is in | The chapter and its group                                           | Test            |
| "The second Cut"               | "Cut (2)", and outside the book "Unplaced: Cut (2)"              | The arrow keys, the first letters and `Return`, a click or a tap            | It is selected                                                      | Test            |
| "Take it out of every chapter" | "Unplaced"                                                       | The same                                                                    | It is selected                                                      | Test            |
| "Move"                         | "Move"                                                           | `Tab`, then `Return`                                                        | "Rose moved: 1 of 1 in the unplaced Cut." The focus is on the scene | Test            |

| Criterion                                          | Result     | Evidence                                                                                    |
| -------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------- |
| 1.4.1 Use of color                                 | Pass       | The title stands beside each dot. The chosen one has a tick                                 |
| 1.4.3 Contrast (minimum)                           | Pass       | A test runs axe on the window in every skin                                                 |
| 1.4.10 Reflow                                      | Pass       | At 320 pixels a test scrolls to the last chapter and chooses it with a tap                  |
| 2.1.1 Keyboard                                     | Pass       | A test moves two scenes with keys alone                                                     |
| 2.4.3 Focus order                                  | Pass       | A test finds the focus on the chosen chapter, also when it had to be scrolled to            |
| 2.5.3 Label in name                                | Pass       | The name of a chapter outside the book begins with its group, and has its title as it shows |
| By voice, on a real phone, or with a screen reader | Unverified | None of them was tried                                                                      |

The test is [e2e/moveTo.spec.ts](../../e2e/moveTo.spec.ts).

## Storyboard

The story one scene at a time, for [#229](https://github.com/trebizondoculpepper/plotty2/issues/229).

| Spoken intent                 | Target                                        | Path                            | Spoken result                         | How it is shown      |
| ----------------------------- | --------------------------------------------- | ------------------------------- | ------------------------------------- | -------------------- |
| "Show the storyboard"         | "Storyboard" in "Show scenes as"              | `Return`, a click or a tap      | It is pressed                         | Test                 |
| "Next scene"                  | The button "Next scene"                       | The same. The focus stays on it | "Scene 2 of 3: Snow. Words only."     | Test                 |
| "What does the picture show?" | The image                                     | Reading on                      | The description that it was made from | Test                 |
| "Go to Rose"                  | "Rose" in the list "Scenes of the storyboard" | The arrow keys                  | Its title and place                   | Test                 |
| "Move it one place on"        | "Move to…", or `Cmd`+`→`                      | As in Overview                  | Where it is now                       | Test, with `Cmd`+`→` |
| "Open it"                     | "Open"                                        | `Return`, a click or a tap      | The Scene Inspector                   | Test                 |

[The test](../../e2e/storyboard.spec.ts) goes by names and keys, runs axe in every skin, and looks at 320 pixels. A screen reader, speech input, touch and browser zoom weren't tried.

## Opening a menu with the keys

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/968#issuecomment-8309524210) is on the ticket. It is for every menu, also those outside Scenes.

> Open the menu of this scene, and do the first thing in it.

| Spoken intent        | Target                                        | Path                                               | Spoken result                                          | How it is shown                                                                                    |
| -------------------- | --------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| "Open the menu"      | "Scene actions", "Menu of Storm" and the like | `Return`, `Space`, or the press of a screen reader | The first item that can be chosen, which has the focus | Test in the menus of scenes, a chapter, a scene in the table of Intensity, Plotty and an Inspector |
| "Open the chapter's" | A chapter on the Wheel                        | `Return`                                           | The same                                               | Test                                                                                               |
| "Do the first thing" | That item                                     | `Return` again                                     | What the item opens                                    | The same tests. Holding the key down runs nothing                                                  |

2.1.1 Keyboard, 2.4.3 Focus order and 4.1.2 Name, role, value pass in [the tests](../../e2e/menuKeys.spec.ts). The press of a screen reader is imitated by a click without a pointer. No screen reader was tried, and no speech input.
