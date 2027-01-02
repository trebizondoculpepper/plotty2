# Wheel: accessibility

The [plan and evidence](index.md) for the [Wheel](../spec/wheel.md). It covers reading and placing scenes, the grip that they are dragged by, the size of scenes, turning, the wheels of the chapters, the details of a scene, and adding one.

## Worked example: placing a scene

> Read the wheel. Put "Fog" at the end of Arrival. Move it one place earlier. Undo that.

### Actions

| Spoken intent                               | Target                                                                                                             | Path                                                                                                                           | Spoken result                                                                                                                                               | How it is shown                                                                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| "Which chapters are there?"                 | An image named "Chapters: Arrival, 2 scenes; Storm, 1 scene; Home, 0 scenes."                                      | Reading on                                                                                                                     | The name itself                                                                                                                                             | Test                                                                                          |
| "Which scenes are on the wheel?"            | The list "Scenes", with the groups "Placed scenes" and "Unplaced scenes" in story order                            | `Tab` to the list, then the arrow keys                                                                                         | The title, then "2 of 2 in Arrival" or "1 of 2 of the unplaced scenes", then its details. "Left out by the filter" and "Its details stay open" are said too | Test, in both kinds of wheel, with two scenes of the same title                               |
| "Open Fog"                                  | The option "Fog"                                                                                                   | `Return`, or a double-click                                                                                                    | The Scene Inspector opens. It is a region of that name                                                                                                      | Test                                                                                          |
| "Put it at the end of Arrival"              | The list "Chapter" in the Scene Inspector, with numbered chapters, so that two of the same title can be told apart | Choosing "1. Arrival", by key, click or tap                                                                                    | The list says its new value. "Fog moved: 3 of 3 in Arrival. After Snow."                                                                                    | Test, inspection, and the words in [e2e/sharedByName.spec.ts](../../e2e/sharedByName.spec.ts) |
| "Close"                                     | "Close Scene Inspector"                                                                                            | `Escape`, or the button                                                                                                        | The focus is on "Fog" again                                                                                                                                 | Test                                                                                          |
| "One place earlier"                         | The option "Fog", which still has the focus                                                                        | `Cmd`+`←`                                                                                                                      | "Fog moved: 2 of 3 in Arrival. Between Ash and Snow."                                                                                                       | Test                                                                                          |
| "Put it at the start of Storm", "into Home" | "Move to…" in the scene menu, which `Shift`+`F10`, the menu key, a right-click or a long press opens               | Two lists, "Chapter" and "Position", then "Move"                                                                               | "Fog moved: 1 of 2 in Storm. Before Midnight." The focus is on the scene                                                                                    | Test, on both sides of a border and in an empty chapter                                       |
| "Take it out"                               | "Unplace" in the menu, or `U`                                                                                      | The same                                                                                                                       | The scene, now "3 of 3 of the unplaced scenes"                                                                                                              | Test, with undoing                                                                            |
| "Undo"                                      | "Undo" in the menu                                                                                                 | `Cmd`+`Z`, or the menu                                                                                                         | "Undone.", in place of the last message. The scene is back, and with the keys it keeps the focus                                                            | Test, inspection, and the words in [e2e/sharedByName.spec.ts](../../e2e/sharedByName.spec.ts) |
| "Never mind"                                | Any of these                                                                                                       | `Escape` closes the Scene Inspector. The list "Chapter" changes the story at once, so a wrong choice is taken back with "Undo" | As for "Close" and "Undo"                                                                                                                                   | Test                                                                                          |

The test is [e2e/wheelByName.spec.ts](../../e2e/wheelByName.spec.ts). The inspection was of the accessibility tree in Chromium on 29 December 2026.

### Results

Only the criteria that this journey touches, of [WCAG 2.2](https://www.w3.org/TR/WCAG22/) at levels A and AA.

| Criterion                         | Result     | Evidence                                                                                                                                         |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1.3.1 Info and relationships      | Pass       | The description of a scene says its chapter and place. Chapters of the same title add their number                                               |
| 1.4.3 Contrast (minimum)          | Pass       | `expectAccessible` in the test, in Paper and Neon. Axe can't judge every text over a drawing                                                     |
| 1.4.10 Reflow                     | Pass       | At 320 pixels nothing scrolls sideways ([e2e/page.spec.ts](../../e2e/page.spec.ts))                                                              |
| 2.1.1 Keyboard                    | Pass       | The test runs with keys, except for the list "Chapter", which is the browser’s own and chosen by script                                          |
| 2.4.3 Focus order                 | Pass       | The focus comes back to the scene after closing, moving and undoing with the keys                                                                |
| 2.4.11 Focus not obscured         | Pass       | The test goes through all scenes in a window of 1000 × 420 and of 320 × 500 pixels, and some of each always shows                                |
| 2.5.3 Label in name               | Pass       | The name of a wedge is its whole title, also where the drawing cuts it short                                                                     |
| 2.5.7 Dragging movements          | Pass       | "Move to…" in the scene menu reaches every place ([e2e/scenesByName.spec.ts](../../e2e/scenesByName.spec.ts)). The menu is the same on the wheel |
| 2.5.8 Target size (minimum)       | Pass       | `expectAccessible` in the test. A very narrow wedge isn't covered by it                                                                          |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, and the inspection                                                                                                           |
| 4.1.3 Status messages             | Pass       | Choosing a chapter, moving and undoing are said, in [e2e/sharedByName.spec.ts](../../e2e/sharedByName.spec.ts)                                   |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                                                   |

### Gaps

| Gap | What is missing                                                                                                                            | Ticket |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| 1   | Mended with #144: a scene said only its title                                                                                              |        |
| 2   | Mended with #148: choosing a chapter in the Scene Inspector didn't say where the scene is now                                              |        |
| 3   | Mended with #142: a place inside a chapter could be reached only by dragging or with keys                                                  |        |
| 4   | Mended with #148: "Undo" and "Redo" didn't say what came back, and an older message such as "Fog moved" stayed for a screen reader to find |        |

## Scene size

> Show the scenes by importance. How large is Snow? Why are they all the same?

### Actions

| Spoken intent                   | Target                                                                               | Path                                                                        | Spoken result                                                                                  | How it is shown |
| ------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------- |
| "What do the widths stand for?" | The list "Scene size" in the "Wheel settings", whose description says the choice too | `Enter` on the gear, then `Tab`                                             | Its name and value                                                                             | Test            |
| "Show them by importance"       | The same list                                                                        | The arrow keys or the first letter, a click or a tap                        | Its new value. The focus stays on it                                                           | Test            |
| "How large is Snow?"            | The scene, whose name still begins with its title                                    | The arrow keys along the scenes                                             | "Snow, importance 4 Pivotal", "Snow, target 2,700 words", "Snow, no target" or "Snow, 0 words" | Test            |
| "Why are they all the same?"    | A status in the options, and the same line under the bar once they are closed        | It is said when it appears, and can be read                                 | "No placed scene has a target yet, so all are equally wide."                                   | Test            |
| "Go back to how it was"         | The list "Scene size"                                                                | Choosing "Equal". It is no change of the story, so "Undo" has no part in it | Its value                                                                                      | Test            |

The test is [e2e/sceneSizes.spec.ts](../../e2e/sceneSizes.spec.ts). The order of the scenes and what can be done with them are the same in every size.

### Results

| Criterion                         | Result     | Evidence                                                                                                                                                                                                                     |
| --------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1.1 Non-text content            | Pass       | What a width stands for is in the name of the scene                                                                                                                                                                          |
| 1.4.10 Reflow                     | Pass       | At 320 pixels nothing scrolls sideways ([e2e/page.spec.ts](../../e2e/page.spec.ts))                                                                                                                                          |
| 2.1.1 Keyboard                    | Pass       | The test chooses a size with a key                                                                                                                                                                                           |
| 2.5.8 Target size (minimum)       | Unverified | In a long story the narrowest wedges are less than 24 pixels wide. The same scenes can be opened in Scenes, but nobody judged if that is enough                                                                              |
| 3.2.2 On input                    | Pass       | Only the drawing changes, and the focus stays                                                                                                                                                                                |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, and the names in the test                                                                                                                                                                                |
| 4.1.3 Status messages             | Pass       | The line about equal widths is a status in the options, since what is behind them is hidden from a screen reader while they are open. The line under the bar is one too, for an edit that takes the last target or text away |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                                                                                                                               |

No new gaps.

## Turning

> Turn the wheel. Bring Rose to the top. Put it back.

### Actions

| Spoken intent                                                   | Target                                                                                                                                        | Path                                                                                                                                        | Spoken result                                                                                                             | How it is shown |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------- |
| "Turn the story", "Turn what is unplaced"                       | The sliders "Rotate Story" and "Rotate Unplaced" at the bottom right, after the wheel                                                         | The arrow keys, a click or a tap on it. Dragging its ring with marks is an extra. So are the corners, swiping and twisting, which turn both | "90°, Snow at the top"                                                                                                    | Test            |
| "Bring Rose to the top"                                         | "Scene to the top: Rose", after selecting Rose, in the ring or outside it                                                                     | `Return`, a click or a tap                                                                                                                  | "Rose is at the top." The focus stays on the button                                                                       | Test            |
| "Put it back"                                                   | "Reset" for both rings                                                                                                                        | `Return`, a click or a tap                                                                                                                  | The focus goes to the Story slider, because the button is off now: "0°, Ash at the top"                                   | Test            |
| "Hide rotation controls"                                        | The "×" of that name, last in the box                                                                                                         | `Return`, `Space`, a click or a tap                                                                                                         | The focus is on "View options". "Rotation controls are hidden. Show them again in View options."                          | Test            |
| "Show rotation controls"                                        | The switch of that name in "Wheel settings". While the box is hidden, the description of "View options" ends with "Rotation controls: Hidden" | `Return` on "View options", then `Tab` and `Space`. A click or a tap                                                                        | The switch is on. After closing, the focus is on "View options" and the box is back after the wheel                       | Test            |
| "Show unplaced ring"                                            | The switch of that name in "Wheel settings". While the ring is hidden, the description of "View options" ends with "Unplaced ring: Hidden"    | `Return` on "View options", then `Tab` and `Space`. A click or a tap                                                                        | The switch is off or on, and keeps the focus. After closing, the focus is on "View options"                               | Test            |
| "Open the Jotter", "Stamps", "Scene Inspector", "Scene actions" | The button of that name in the group "Scene tools" at the bottom left, after the wheel                                                        | `Return`, a click or a tap                                                                                                                  | As in other views, and closing goes back to the button. "Scene actions" without a selected scene: "Select a scene first." | Test            |
| "Read the scenes"                                               | The list "Scenes"                                                                                                                             | The arrow keys                                                                                                                              | The same scenes in the same order, whatever the angle                                                                     | Test            |

**2.4.11 Focus not obscured: Pass.** The controls and the tools for scenes float over the wheel while the page scrolls. [e2e/wheelCorner.spec.ts](../../e2e/wheelCorner.spec.ts) gives the focus to everything on a wheel with forty narrow scenes, also to what lay behind the controls, in three sizes of window. None stays behind them, and at the end of the page nothing of the circle does. Browser zoom, a screen reader and voice control were not tried.

**1.4.3 Contrast: Pass, also while the box is translucent.** Left alone it lets the wheel behind it through. [e2e/wheelIdle.spec.ts](../../e2e/wheelIdle.spec.ts) works out the contrast of its words in every skin with the darkest and the lightest that can be behind it, and it is never less than 4.5 to 1. The focus of the keys and any use make it opaque at once, and with less motion it changes without a transition. The slider is drawn by the browser, and nobody measured its contrast in that state.

When the two rings are turned by different angles, "Add unplaced scene here", "Unplace" and "+" still put a scene where the author sees the one that they were on, so the keys, a finger and a voice reach the same places as dragging. [e2e/turnedApart.spec.ts](../../e2e/turnedApart.spec.ts) does each with keys.

[e2e/hideTurning.spec.ts](../../e2e/hideTurning.spec.ts) hides the box and brings it back with keys, with a mouse and with taps at 320 pixels. Closed with a pointer, the page stays where it is, although the focus is on the gear further up. Closed with the keys, the page scrolls so that the focus can be seen. Whoever can't drag a ring turns the wheel again by showing the box first. Real fingers, a screen reader and speech input were not tried.

[e2e/unplacedRing.spec.ts](../../e2e/unplacedRing.spec.ts) hides the unplaced ring and brings it back with keys, and with taps at 320 pixels. It checks that nothing of the ring is left for the keys, a pointer or a drop, and where the focus goes when a scene leaves the book meanwhile, also by the keys of Undo and Redo ([plan](https://github.com/trebizondoculpepper/plotty2/issues/955#issuecomment-8309683037)). What is unplaced can be read and moved in Scenes then. No screen reader was tried.

![Without the unplaced ring the story fills the room, and only "Story" has a slider](pictures/unplaced-ring-1300.png)

![The switch in the settings of the Wheel at 320 pixels](pictures/unplaced-ring-320.png)

The angles are kept on this device beside the copy of the story, so after a refresh the sliders say them again, and the shared "Reset" is on when either angle isn't 0°. Nothing is said by itself.

The test is [e2e/turn.spec.ts](../../e2e/turn.spec.ts), and [e2e/chapterWheels.spec.ts](../../e2e/chapterWheels.spec.ts) for the ring of a chapter. The rings with marks are hidden from screen readers, since the sliders say the angle and the scene at the top after a drag too.

### Results

| Criterion                         | Result     | Evidence                                                                                                                                                                                                                    |
| --------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.2 Meaningful sequence         | Pass       | The order of the scenes in the page doesn't change with the angle                                                                                                                                                           |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels, and pictures in Paper and Neon                                                                                                                                                                      |
| 1.4.11 Non-text contrast          | Pass       | The marks on both rings have the colour of quiet text, which every skin has at 4.5:1 on its surface                                                                                                                         |
| 2.1.1 Keyboard                    | Pass       | The test brings each scene to the top and resets with keys                                                                                                                                                                  |
| 2.4.3 Focus order                 | Pass       | The focus is never lost, also after "Reset"                                                                                                                                                                                 |
| 2.5.1 Pointer gestures            | Pass       | The slider and the buttons do all that swiping and twisting do                                                                                                                                                              |
| 2.5.7 Dragging movements          | Pass       | A click on the sliders, and "Scene to the top", do what dragging a ring does, and both sliders can be set in succession                                                                                                     |
| 2.5.8 Target size                 | Pass       | The ring of the story is 32 pixels wide in a wide window and 8 on a page of 320. The other one is 24 there, except at the four edges. The sliders and buttons do the same and are at least 24 high, which the test measures |
| 2.5.3 Label in name               | Pass       | "Scene to the top: Rose" begins with the words that show                                                                                                                                                                    |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, and the values in the test                                                                                                                                                                              |
| 4.1.3 Status messages             | Pass       | "Rose is at the top." is a status                                                                                                                                                                                           |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried. Twisting was tried only with made-up events, not in Safari, and the rings with no real finger                                                                               |

No new gaps.

## The wheels of the chapters

> Show each chapter by itself. Turn the wheel of Arrival. Put it back.

### Actions

| Spoken intent                           | Target                                                                                                                       | Path                                                              | Spoken result                                                                     | How it is shown                                                                           |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| "Which layout is it?"                   | The gear "View options"                                                                                                      | `Tab`                                                             | "View options, Layout: Book. Scene size: Equal", and whether it is open           | [e2e/wheelBar.spec.ts](../../e2e/wheelBar.spec.ts), in both formats                       |
| "Show each chapter by itself"           | "By chapter" in the list "Layout", in the drawer that the gear opens. `Escape` closes it, and the focus is on the gear again | Arrow keys or the first letter, a click or a tap. The focus stays | Its value                                                                         | [e2e/wheelBar.spec.ts](../../e2e/wheelBar.spec.ts), in both formats                       |
| "Read the scenes"                       | The lists "Unplaced scenes", "Scenes of Arrival" and so on                                                                   | `Tab`, then the arrow keys, which go on from wheel to wheel       | The title, its place and its details                                              | Test                                                                                      |
| "Turn the wheel of Arrival"             | The slider "Rotate Arrival"                                                                                                  | The arrow keys, a click or a tap                                  | "90°, Snow at the top"                                                            | Test                                                                                      |
| "Put it back"                           | "Reset Arrival"                                                                                                              | `Return`, a click or a tap                                        | The focus goes to the slider, because the button is off now: "0°, Ash at the top" | Test                                                                                      |
| "Settings of Arrival", "Open its notes" | "Menu of Arrival" and "Jotter of Arrival"                                                                                    | The same                                                          | The menu, with "Chapter Inspector" first, or the Jotter                           | [e2e/chapterWheels.spec.ts](../../e2e/chapterWheels.spec.ts)                              |
| "Put Fog into Storm"                    | "Move to…" in the scene menu                                                                                                 | As on the whole wheel                                             | As on the whole wheel                                                             | [e2e/scenesByName.spec.ts](../../e2e/scenesByName.spec.ts), for the same window in Scenes |

The test is [e2e/wheelByName.spec.ts](../../e2e/wheelByName.spec.ts), where no other is named. The criteria are those of the whole wheel, with the same results.

## Details of a scene

> What happens in Snow? Keep that open. Show me the next one too. Close them.

### Actions

| Spoken intent           | Target                                                 | Path                                                                                                  | Spoken result                                                                    | How it is shown                |
| ----------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------ |
| "What happens in Snow?" | The scene, in either kind of wheel                     | `Tab` and the arrow keys, or resting the pointer on it                                                | The details as the description of the scene: title, précis, words, tags, chapter | Test                           |
| "Keep that open"        | The same scene                                         | `Space`, or "Show details" in the scene menu, which a right-click, a long press or the menu key opens | "Details of Snow stay open." The focus stays on the scene                        | Test, with keys and with a tap |
| "Read them"             | A region "Details of Snow" after the wheel             | Reading on                                                                                            | The same words                                                                   | Test                           |
| "Close them"            | "Close details of Snow", or "Hide details" in the menu | `Return`, a click or a tap, or `Space` on the scene again                                             | "Details of Snow are closed." The focus is on the scene                          | Test                           |
| "Never mind"            | Whatever shows                                         | `Escape`, without moving the pointer                                                                  | They are gone, and so is the selection                                           | Test                           |

The test is [e2e/scenePreview.spec.ts](../../e2e/scenePreview.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                                       |
| --------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | The details describe their scene, and those that stay open are regions named after it          |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels, and pictures in Paper and Neon                                         |
| 1.4.13 Content on hover or focus  | Pass       | The test moves the pointer onto the details, where they stay, and closes them with `Escape`    |
| 2.1.1 Keyboard                    | Pass       | The test shows, keeps and closes details with keys                                             |
| 2.4.3 Focus order                 | Pass       | Closing with the button gives the focus back to the scene                                      |
| 2.5.8 Target size (minimum)       | Pass       | `expectAccessible` in the test. The button is larger for a finger                              |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, and the names in the test                                                  |
| 4.1.3 Status messages             | Pass       | Keeping open and closing are said by a status                                                  |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried. The long press was tried only as a right-click |

### Gaps

| Gap | What is missing                                                 | Ticket |
| --- | --------------------------------------------------------------- | ------ |
| 5   | Mended with #144: a scene didn’t say that its details stay open |        |

## Adding a scene

> Add a scene between Ash and Snow. Put one into Home. Add one that has no place yet. Take that back.

### Actions

| Spoken intent                           | Target                                             | Path                                              | Spoken result                                                                                                                 | How it is shown                                                                   |
| --------------------------------------- | -------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| "Where can I add a scene?"              | The toolbar "Add a scene" after the list of scenes | `Tab` once, then the arrow keys, `Home` and `End` | Each place by name, such as "Add a scene between Ash and Snow, in Arrival" or "Add a scene after Snow, at the end of Arrival" | Test                                                                              |
| "Insert here"                           | One of its buttons                                 | `Return`, `Space` or a click                      | "New Card added: 2 of 3 in Arrival." The new scene is selected and has the focus                                              | Test, on both sides of a border                                                   |
| "Put one into Home"                     | "Add the first scene of Home"                      | The same, or a tap                                | "New Card added: 1 of 1 in Home."                                                                                             | Test                                                                              |
| "One without a place"                   | "Add an unplaced scene"                            | The same, or a tap                                | "New Card added: 3 of 3 of the unplaced scenes."                                                                              | Test                                                                              |
| "Insert before this one", with a finger | "Add before" in the scene menu                     | Press and hold, then a tap                        | "New Card added: 1 of 2 in Storm."                                                                                            | Test, with a right-click in place of the long press                               |
| "Take that back"                        | "Undo"                                             | `Cmd`+`Z`                                         | The focus goes back to the button that added the scene. "Undone.", and that the scene is gone                                 | Test, and the words in [e2e/sharedByName.spec.ts](../../e2e/sharedByName.spec.ts) |

The test is [e2e/addOnWheel.spec.ts](../../e2e/addOnWheel.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                                   |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| 1.4.1 Use of color                | Pass       | The chapter that gets the scene is outlined, and the button names it                       |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels, and a picture in Neon                                              |
| 2.1.1 Keyboard                    | Pass       | The test adds scenes with keys alone                                                       |
| 2.4.3 Focus order                 | Pass       | The buttons come after the scenes. The focus goes to the new scene, and back after undoing |
| 2.4.7 Focus visible               | Pass       | A button that is hidden shows while it has the focus                                       |
| 2.5.8 Target size (minimum)       | Pass       | The test measures the buttons at 320 pixels                                                |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, and the names in the test                                              |
| 4.1.3 Status messages             | Pass       | Adding is said by a status                                                                 |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                             |

No new gaps.

## A scene at any point of the outer ring

> Add an unplaced scene here, beside Snow. Put another at nine o’clock. Take that back.

### Actions

| Spoken intent                       | Target                                                          | Path                                                                                   | Spoken result                                                                             | How it is shown                                                   |
| ----------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| "Add an unplaced scene beside Snow" | "Add unplaced scene here" in the menu of any scene on the wheel | The menu key, `Shift`+`F10`, a right-click or a long press on the scene, then the item | "New Card added: 3 of 3 of the unplaced scenes." The Scene Inspector opens with its title | Test, with a right-click, also at 320 pixels                      |
| "Put one here", with a pointer      | The empty track                                                 | A double-click                                                                         | The same                                                                                  | Test, on a turned wheel                                           |
| "Put one here", with a finger       | "Add unplaced scene here" in the menu of the track              | Press and hold on the empty track, then a tap                                          | The same                                                                                  | Test at 320 pixels, with a right-click in place of the long press |
| "Go back to the wheel"              | The new scene                                                   | `Escape` closes the Scene Inspector                                                    | The new scene has the focus                                                               | Test                                                              |
| "Take that back"                    | "Undo"                                                          | `Cmd`+`Z` or the menu                                                                  | The arrangement is as before                                                              | Test                                                              |

The test is [e2e/outerRing.spec.ts](../../e2e/outerRing.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                                                                                                         |
| --------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels                                                                                                                                           |
| 2.1.1 Keyboard                    | Pass       | Every scene has the menu with the item, and "+" adds one without choosing a place                                                                                |
| 2.4.3 Focus order                 | Pass       | The focus goes to the title of the new scene, and to that scene after closing                                                                                    |
| 2.5.7 Dragging movements          | Pass       | A place is chosen with a double-click or a menu                                                                                                                  |
| 2.5.8 Target size (minimum)       | Pass       | Measured: the track is 14 pixels wide at a page width of 320, and 46 at 1,000. On the small page the menus of the scenes and "+" do the same with larger targets |
| 4.1.3 Status messages             | Pass       | The same status as for every added scene                                                                                                                         |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                                                                   |

**Gap:** the angle of an unplaced scene isn't said. A screen reader hears the order round the track, but not which part of the story a scene is beside.

## The grip of a scene

> Take Rose out of its chapter, and leave it beside the end of the story. Then put it in Arrival. Take that back.

The grip is for pointers alone and hidden from screen readers. Everything that it does has another way.

### Actions

| Spoken intent                | Target                                      | Path                                                                                                       | Spoken result                                                          | How it is shown                                                                                |
| ---------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| "Take Rose out"              | The option "Rose", or "Unplace" in its menu | `U`, or the menu. With a pointer: hovering, or a tap, shows the grip, which is dragged onto the outer ring | "Rose moved: 4 of 4 of the unplaced scenes." It is beside where it was | Test, with `U` and with a mouse                                                                |
| "Put it in Arrival"          | "Move to…" in the scene menu                | Two lists and "Move". With a pointer: dragging the grip into the chapter, whose name shows before the drop | "Rose moved: 1 of 3 in Arrival."                                       | [e2e/scenesByName.spec.ts](../../e2e/scenesByName.spec.ts) for the menu, the test for the grip |
| "Never mind", while dragging | None                                        | `Escape`                                                                                                   | Nothing has moved                                                      | Test                                                                                           |
| "Take that back"             | "Undo"                                      | `Cmd`+`Z` or the menu                                                                                      | "Undone." The scene is where it was, in one step                       | Test                                                                                           |

The test is [e2e/wheelMoves.spec.ts](../../e2e/wheelMoves.spec.ts), under "by its grip alone".

### Results

| Criterion                                          | Result     | Evidence                                                                                                                                                   |
| -------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.10 Reflow                                      | Pass       | The test drags at 320 pixels, with touch events                                                                                                            |
| 2.1.1 Keyboard                                     | Pass       | `U`, `Cmd`+arrow and "Move to…"                                                                                                                            |
| 2.4.3 Focus order                                  | Pass       | A click on the grip leaves the focus on its scene                                                                                                          |
| 2.5.2 Pointer cancellation                         | Pass       | The story changes only at the drop, and `Escape` before it cancels                                                                                         |
| 2.5.7 Dragging movements                           | Pass       | "Move to…" and "Unplace" need no dragging. For a scene that is on the outer ring already, the two after each other put it beside another part of the story |
| 2.5.8 Target size (minimum)                        | Pass       | Measured: the disc is at least 24 pixels wide at 320, and with 60 scenes the next one covers no part of it. A finger has 44 pixels                         |
| 4.1.2 Name, role, value                            | Pass       | `expectAccessible` with a grip in sight. It adds no element for a screen reader                                                                            |
| Speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                                                                                     |

**Gap:** for a scene that is on the outer ring already, another angle takes these two steps without dragging, and the angle is that of the scenes that it was put beside. Only dragging reaches every angle in one step.

## Guidance in the hub

> Which story is this? Choose story guidance. Story Circle. Off.

### Actions

| Spoken intent                                   | Target                                                                                     | Path                                                                                       | Spoken result                                                                                          | How it is shown |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | --------------- |
| "What is in the middle?"                        | An image named "The hub. Story: Cinder."                                                   | Reading on                                                                                 | The whole title, also where it is drawn short. With a guide, its stages in order and then its concepts | Test            |
| "View options", then "Story structure guidance" | The list of that name in the "Wheel settings", also while a guide is chosen and by chapter | `Tab` past the other lists; a click or a tap                                               | The list with what is chosen. The description of the gear says it too                                  | Test            |
| "Choose story guidance"                         | The link of that name                                                                      | `Tab`, after the scenes and the places to add one. `Return`, a click, a tap                | The list "Story structure guidance", with what is chosen. Nothing else has changed                     | Test            |
| "Story Circle", "Off"                           | That list                                                                                  | The arrow keys and first letters, or the list of the browser. `Escape` closes the settings | The browser says the choice. The stages are a list below it                                            | Test            |
| "Undo"                                          | "Undo" in the menu                                                                         | `Cmd`+`Z`, or the menu                                                                     | "Story structure guidance is off."                                                                     | Test            |

The tests are in [e2e/guidance.spec.ts](../../e2e/guidance.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                                                                                                                                               |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1.3.1 Info and relationships      | Pass       | The stages below the list are a numbered list with a name. A guide in parts has a heading and a list for each part, named "Setup: stages of …", and the numbers go on from one to the next             |
| 1.4.3 Contrast                    | Pass       | `expectAccessible` in every skin. Axe can't judge every text over a drawing                                                                                                                            |
| 1.4.4 Resize text                 | Unverified | The words in the drawing get larger with the browser's zoom, which wasn't tried. On a phone they are as small as all others on the wheel. The settings have the list in full size, and Setup the title |
| 2.1.1 Keyboard                    | Pass       | A test goes from the hub to a guide with keys                                                                                                                                                          |
| 2.4.3 Focus order                 | Pass       | The focus goes to the list that the link names. Closing gives it back to the link, or to the gear once the link is gone                                                                                |
| 2.5.3 Label in name               | Pass       | The link is named as it reads                                                                                                                                                                          |
| 2.5.8 Target size                 | Pass       | The whole middle is the target, which is over 24 pixels wide in a window of 320. The settings fit there, also when it is only 256 pixels high                                                          |
| 3.2.2 On input                    | Pass       | Choosing a guide moves nothing but the lines below it                                                                                                                                                  |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                                                                                                         |

## The stages of a guide

> What does Need mean? And the next one? Read more about it. Close.

### Actions

| Spoken intent                | Target                                                                    | Path                                                                      | Spoken result                                                                                                                                            | How it is shown |
| ---------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| "Which stages?"              | The toolbar "Stages of Dan Harmon’s Story Circle", with a button for each | `Tab` once, then the arrow keys, `Home` and `End`                         | The name of the stage, and its hint as the description. With parts, the name of the part is around them in the drawing, and in the lists in the settings | Test            |
| "What is Need?"              | The button "Need"                                                         | Hover or focus for the hint. `Return`, `Space`, a click or a tap for more | The window "Guidance: Dan Harmon’s Story Circle — Need", which has the focus, with "Stage 2 of 8", its purpose and an example                            | Test            |
| "What is Chaos?"             | The button "Chaos" in the toolbar "Concepts of Dan Harmon’s Story Circle" | `Tab` after the stages, then as for them                                  | Its hint, and "Guidance: Dan Harmon’s Story Circle — Chaos" with "Concept 5 of 8"                                                                        | Test            |
| "Next stage", "Next concept" | The button of that name in the window                                     | The same                                                                  | The new words are read, since they are in a live region                                                                                                  | Test            |
| "Read about Need"            | The link "Read about “Need” at Reedsy (opens in a new tab)"               | The same                                                                  | A new tab. The story stays open                                                                                                                          | Test            |
| "Close"                      | The button "Close Guidance"                                               | `Escape`, or the button                                                   | The focus is back on the stage, or on the tab of another view                                                                                            | Test            |

Seven guides have such concepts. Those of the other six, such as "Departure", each say in their advice which stages they go with, since only the drawing shows that otherwise. The thin line where one begins is hidden from a screen reader.

The advice can be moved, kept and collapsed like any [Inspector](common-rules.md#inspectors), with the keys and with touch, and the Wheel stays usable beside it. In a window of 320 pixels it is in the dock at the bottom. There the buttons "Scene Inspector" and "Jotter" lie over the gear of the Wheel until the page is scrolled, as with every Inspector. The tests of this are in [e2e/advice.spec.ts](../../e2e/advice.spec.ts).

![The advice about the climax in the dock at the right, with the Wheel beside it](pictures/advice-1300.png)

![At 320 pixels the advice is in the dock at the bottom](pictures/advice-320.png)

The other tests are in [e2e/stages.spec.ts](../../e2e/stages.spec.ts), all but one without a connection to other sites. One of them goes through every guide, and checks its names, hints and links, and that no word in the hub is cut or lies over another. So a new guide is tested as soon as it is in the list.

### Results

| Criterion                         | Result     | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | A toolbar with a name, and buttons that are described by their hints                                                                                                                                                                                                                                                                                                                                                         |
| 1.4.3 Contrast                    | Pass       | `expectAccessible` in every skin, with a hint and with the advice open. Its link has the colour of the text                                                                                                                                                                                                                                                                                                                  |
| 1.4.13 Content on hover or focus  | Pass       | A test moves the pointer onto the hint, which stays. `Escape` hides it, and the focus stays                                                                                                                                                                                                                                                                                                                                  |
| 2.1.1 Keyboard                    | Pass       | A test does all of it with keys                                                                                                                                                                                                                                                                                                                                                                                              |
| 2.4.3 Focus order                 | Pass       | The advice takes the focus, and gives it back to the stage, or to the tab of the view that is open by then. Its own buttons keep it                                                                                                                                                                                                                                                                                          |
| 2.5.3 Label in name               | Pass       | The words in the drawing are the name                                                                                                                                                                                                                                                                                                                                                                                        |
| 2.5.8 Target size                 | Unverified | In a window of 320 pixels the parts of twelve stages and more are smaller than 24 pixels. Save the Cat has fifteen and Campbell’s monomyth seventeen, so theirs are the smallest. All advice is reached from any other with "Next stage", which is large enough. The concepts round the edge are about 10 pixels high there. The advice about any stage leads to all of theirs, with "Go to the concepts" and "Next concept" |
| 3.2.5 Change on request           | Pass       | The link says that it opens a new tab                                                                                                                                                                                                                                                                                                                                                                                        |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                                                                                                                                                                                                                                                                                                                               |

## Moving a chapter

Band by band, as on the headings in Overview (#434).

> Move Storm before Arrival. No, put it back.

| Spoken intent                | Target                                                | Path                                                                                                      | Spoken result                                           | How it is shown |
| ---------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | --------------- |
| "Move Storm earlier"         | The button "Storm, 1 scene" in the toolbar "Chapters" | `Cmd`+`Left`, or `Return` and "Move earlier" in its menu, which a right-click or press and hold opens too | "Storm moved: chapter 1 of 3." The focus stays on Storm | Test            |
| "Never mind", while dragging | The band that is being dragged                        | `Escape`                                                                                                  | The old order                                           | Test            |
| "Undo"                       | "Undo" in the menu                                    | `Cmd`+`Z`                                                                                                 | The old order                                           | Test            |

The test is [e2e/chapterDrag.spec.ts](../../e2e/chapterDrag.spec.ts), and [e2e/chapters.spec.ts](../../e2e/chapters.spec.ts) for the menu.

| Criterion                                   | Result     | Evidence                                                                     |
| ------------------------------------------- | ---------- | ---------------------------------------------------------------------------- |
| 2.1.1 Keyboard                              | Pass       | A test moves a chapter both ways with the keys                               |
| 2.4.3 Focus order                           | Pass       | The same test: the focus stays on the chapter                                |
| 2.5.2 Pointer cancellation                  | Pass       | Nothing moves before the drop, and `Escape` cancels it                       |
| 2.5.7 Dragging movements                    | Pass       | "Move earlier" and "Move later" in the menu of the chapter reach every place |
| 4.1.3 Status messages                       | Pass       | A test reads what is said                                                    |
| By touch, by voice, or with a screen reader | Unverified | None of them was tried                                                       |

### From one ring to the other

A chapter leaves the book, or comes into it, when its band is dragged to the other ring (#577).

> Take Storm out of the book. Put Cut after Arrival.

| Spoken intent                | Target                               | Path                                                                                                          | Spoken result                                                                                             | How it is shown |
| ---------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------- |
| "Take Storm out of the book" | The button "Storm, 1 scene"          | `Return` for its menu, "Move to…", "Unplaced" and the position. With a mouse: drag its band to the outer ring | "Storm moved: unplaced chapter 2 of 2." The focus is on its band, or on its first scene if that is hidden | Test            |
| "Put Cut after Arrival"      | The button "Unplaced: Cut, 2 scenes" | The same, with "In the book"                                                                                  | "Cut moved: chapter 2 of 4." The focus is on its band                                                     | Test            |
| "Move Cut to 200 degrees"    | The button "Unplaced: Cut, 2 scenes" | `Return` for its menu, "Move to…" and 200 in "Track angle". With a mouse: drag its band along the ring        | "Cut moved: unplaced chapter 1 of 1." The focus is on its band                                            | Test            |
| "Never mind", while dragging | The band that is being dragged       | `Escape`                                                                                                      | The old order                                                                                             | Test            |

The tests are [e2e/chapterRings.spec.ts](../../e2e/chapterRings.spec.ts) for dragging, and [e2e/outerChapters.spec.ts](../../e2e/outerChapters.spec.ts) for the menu with keys.

| Criterion                                   | Result     | Evidence                                                                                       |
| ------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------- |
| 1.4.1 Use of color                          | Pass       | A line shows the place, and words beside the pointer name it                                   |
| 2.1.1 Keyboard                              | Pass       | "Move to…" reaches both rings with keys alone, and any angle of the outer one. A test sets one |
| 2.4.3 Focus order                           | Pass       | Tests look where the focus is after a drop in each direction                                   |
| 2.5.2 Pointer cancellation                  | Pass       | Nothing moves before the drop, and `Escape` cancels it                                         |
| 2.5.7 Dragging movements                    | Pass       | "Move to…" in the menu does it without dragging                                                |
| 4.1.3 Status messages                       | Pass       | A test reads what is said                                                                      |
| By touch, by voice, or with a screen reader | Unverified | None of them was tried                                                                         |

## Without the threads

The list "Show" and all that belonged to its choice "Threads" are gone (#339).

> Which scenes have the shoe? Open its tag. Link Rose to it. Back to the wheel.

| Spoken intent                      | Target                                                                           | Path                                                  | Spoken result                                        | How it is shown |
| ---------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------- | --------------- |
| "Which scenes have this tag?"      | The tab "Threads", or the [Tag Inspector](tags.md)                               | As described there                                    | As described there                                   | Test            |
| "Which tags has this scene?"       | "Show details" in the scene menu, or the Scene Inspector                         | `Space` on the scene, the menu key, or press and hold | Its tags by name                                     | Test            |
| "Put the chapters in one line"     | The list "Arrangement" in the "Wheel settings", only when "Layout" is by chapter | `Tab` from "Layout", then a letter or the arrow keys  | "Continuum". The description of the gear says it too | Test            |
| "Scene size", after "View options" | The next list in the options                                                     | `Tab` from the list before it                         | Its name and value                                   | Test            |

**2.4.11 Focus not obscured: Pass.** A scene that is reached with the arrow keys is moved out from under the bar at the top. [A test](../../e2e/wheelByName.spec.ts) goes to scenes in the ring and on the track in two sizes of window. With a screen reader or by voice nothing was tried.

## The name of the scene beside the chapters

The row above the wheel is gone, and the name of the scene that was clicked last stands beside the chapters (#554).

| Spoken intent                       | Target                                         | Path                                        | Spoken result                     | How it is shown |
| ----------------------------------- | ---------------------------------------------- | ------------------------------------------- | --------------------------------- | --------------- |
| "Which scene did I choose?"         | The region "This view", right after "Chapters" | The next region, or `Tab` past the chapters | The title of the scene            | Test            |
| "Color of the scene I clicked last" | The button with its colour, before the name    | `Tab` from the last button of the chapters  | "Color of the scene clicked last" | Test            |

[A test](../../e2e/topRows.spec.ts) goes from the chapters to the name with `Tab` at 1300, 390 and 320 pixels, in Paper and Neon. Another one looks at the row in every skin at the same widths, with a long chapter chosen: both parts are on one surface, and the page is no wider than the window. **1.4.3, 2.4.3 and 4.1.2: Pass** there, and **1.4.10 Reflow: Pass**, since nothing is wider than the page and the button is seen whole. Browser zoom, a screen reader, speech input and touch weren't tried.

## The list of selected scenes

> 3 scenes selected. Deselect Ash. Close.

Where the titles of the selected scenes don’t fit beside the chapters, a button opens them as a list (#819). The plan is in [the frame of the page](page-frame.md#the-menu-and-opening-the-colours), with the rows "Which, on the Wheel?", "Not Ash" and "Close the list".

- [The tests](../../e2e/selectedNames.spec.ts) let scenes go by keys at 800 and 320 pixels, and with a finger at 320, and check where the focus is after each. They check that the Wheel keeps its place and size, and that Undo has nothing to take back.
- The buttons are 36 pixels high, and 44 for a finger. At 320 pixels long titles take more lines. Pictures with the list open: [1100 pixels](pictures/selected-list-1100.png), [320 pixels](pictures/selected-list-320.png).
- Two scenes of the same title are called "Ash, 1 of 2 in Arrival" and "Ash, 2 of 2 in Arrival", in the list and in the names of the buttons.
- **Unverified:** no screen reader, speech input, real phone or zoom of a browser was used.

## The settings in a drawer

> View options. By chapter. Scene size, importance. Close.

The window of the gear became a drawer, with the same lists (#545). The gear itself is drawn, 44 pixels large and 40 in the narrowest window, and is called "View options", as it will be in every view that gets one (#621). [A test](../../e2e/wheelBar.spec.ts) looks at it in every skin: its lines have a contrast of at least 3:1, and none is cut off (**1.4.11 and 2.5.8: Pass**). In Parchment, 1000 pixels wide, it looked like [this before](pictures/gear-before-1000.png) and like [this after](pictures/gear-after-1000.png), and 320 pixels wide like [this before](pictures/gear-before-320.png) and [this after](pictures/gear-after-320.png).

| Spoken intent  | Target                                   | Path                                            | Spoken result                                                       | How it is shown |
| -------------- | ---------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------- | --------------- |
| "View options" | The gear, a button of that name          | `Tab`, then `Return`. A click or a tap          | A dialog "Wheel settings". The focus is on its first list, "Layout" | Test            |
| "By chapter"   | The list "Layout"                        | A letter or the arrow keys, a click or a tap    | Its value. The focus stays                                          | Test            |
| "Close"        | "Close Wheel settings", the × at its top | `Return`, `Escape`, a tap, or a click beside it | The focus is on the gear, whose description says what is chosen now | Test            |

| Criterion                                                        | Result     | Evidence                                                                                                                                                                                                       |
| ---------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.3 Contrast                                                   | Pass       | `expectAccessible` with the drawer open in Paper. Its parts are those of the Chapter Inspector, which is checked in every skin                                                                                 |
| 1.4.10 Reflow                                                    | Pass       | A test at 320 pixels: the drawer is as wide as the page and nothing is wider                                                                                                                                   |
| 2.1.2 No keyboard trap                                           | Pass       | `Escape` closes it from every list                                                                                                                                                                             |
| 2.3.3 Animation from interactions                                | Pass       | The drawer slides in for 180 ms, and not where the device asks for less motion. During the slide the focus is in it and `Escape` closes it at once: [e2e/drawerSlides.spec.ts](../../e2e/drawerSlides.spec.ts) |
| 2.4.3 Focus order                                                | Pass       | A test presses `Tab` past the end, and nothing behind the drawer gets the focus. After closing it is on the gear                                                                                               |
| 4.1.3 Status messages                                            | Pass       | A status in the drawer says when no scene has a size yet, as before                                                                                                                                            |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                                                                                                                                         |

The gear moved to the top right of the view (#544). Its name, its place in the order of `Tab` and what it does are the same, so the table above holds. **1.4.10 Reflow and 2.5.8 Target size: Pass.** [A test](../../e2e/chapterWheels.spec.ts) measures it at 1300 and 320 pixels by chapter, and [another](../../e2e/wheelCorner.spec.ts) that it is outside the circle of the book and stays when a scene is chosen. Browser zoom and touch weren't tried.

### Moving an unplaced scene by angle

Plan for #593. Offer a labelled number field in Move to when Unplaced is selected. A keyboard, touch or voice user can enter the angle clockwise from the start of the story, submit Move and return to the scene. Keep the existing position list available with the angle blank. Check the label, keyboard submission and Undo in a browser. Real voice and touch input remain unverified.

Browser evidence. The keyboard test in e2e/wheelByName.spec.ts passed in Chromium. It enters 180 degrees, checks that the Position list is disabled, submits with Enter, checks scene focus and undoes the move.

## Unplaced chapters on the outer ring

> Add an unplaced chapter. Call it Cut. Add a scene to it. Move it into the book, after Arrival.

| Spoken intent             | Target                                                                                         | Path                                                                                                          | Spoken result                                                                                         | How it is shown                        |
| ------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------- |
| "Add an unplaced chapter" | The square "+" on the outer ring, "Add an unplaced chapter", last in the toolbar "Add a scene" | `Tab` to that toolbar, `End`, `Return`. A click or a tap. Also "Add unplaced chapter" in the menu of the ring | "New chapter added: unplaced chapter 1 of 1." The Chapter Inspector opens with the focus on its title | Test, with the keys, a click and a tap |
| "Which chapters wait?"    | The toolbar "Unplaced chapters", with a button for each                                        | `Tab`, then the arrow keys, `Home` and `End`                                                                  | "Unplaced: Cut, 1 scene"                                                                              | Test                                   |
| "Add a scene to Cut"      | "Add scene" in the menu of the chapter                                                         | `Return` or `Shift`+`F10` on the chapter, a right-click, or press and hold                                    | The Scene Inspector opens on the new scene, with the focus on its title                               | Test, with the keys                    |
| "Move Cut after Arrival"  | "Move to…" in the same menu, with the lists "Where" and "Position"                             | The menu, then the lists, `Return`                                                                            | "Cut moved: chapter 2 of 4." The focus is on the band of the chapter in the ring                      | Test, with the keys and with a tap     |
| "Delete Cut"              | "Delete…" in the same menu, also for the only unplaced one                                     | As in the book                                                                                                | The focus goes to the next chapter, or to "Chapters"                                                  | Test, with a mouse                     |
| "Undo that"               | Undo                                                                                           | As everywhere                                                                                                 | The chapter is as it was                                                                              | Test                                   |

The band "Unplaced" is only drawn, and hidden from screen readers. The description of each scene says the same: "of the unplaced scenes", or "in the unplaced Cut". When there is one chapter in a ring and its band is hidden, the chapter is still reached in Scenes, with the search, and in the lists of chapters.

| Criterion                                                        | Result     | Evidence                                                                                                                                        |
| ---------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.1 Use of colour                                              | Pass       | Each band has its title and an edge, and an empty chapter a dashed outline                                                                      |
| 1.4.3 and 1.4.11 Contrast                                        | Pass       | A test looks at the bands, an empty chapter and the two "+" in every skin with axe. The edge of the square "+" has the colours of the round one |
| 2.1.1 Keyboard                                                   | Pass       | The first test makes, names, fills and moves a chapter with keys alone, apart from the two lists, which it sets directly                        |
| 2.4.3 Focus order                                                | Pass       | The same test says where the focus is after each step                                                                                           |
| 2.5.7 Dragging movements                                         | Pass       | "Move to…", "Add scene" and the menu of a scene need no dragging                                                                                |
| 2.5.8 Target size                                                | Pass       | The square "+" is measured at 320 pixels: 24 or more. The bands there are thinner. The same can be done in Scenes and in the search             |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                                                                          |

The test is [e2e/outerChapters.spec.ts](../../e2e/outerChapters.spec.ts).

## Details beside the grip

The plan is on [#710](https://github.com/trebizondoculpepper/plotty2/issues/710). No action, name or place in the order of the focus changes.

> Rest the pointer on Ash. Read its details. Take its grip, and drag Ash.

| Criterion                                                        | Result     | Evidence                                                                                                                                                                       |
| ---------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1.4.13 Content on hover or focus                                 | Pass       | Tests: the details stay while the pointer goes to them or to the grip, `Escape` closes them, and they cover no grip in three sizes of the window, with the wheel at two angles |
| 1.3.1 Info and relationships                                     | Pass       | Where the window is so low that they are cut to the title, a test reads the whole description of the scene                                                                     |
| 2.1.1 Keyboard                                                   | Pass       | The tests for `Space`, the arrow keys and `Escape` are as before. Details of five selected scenes leave all five grips free                                                    |
| 2.5.7 Dragging movements                                         | Pass       | "Move to…" and the keys do the same, as before                                                                                                                                 |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried. A window 560 pixels wide stands for a zoom of 230%                                                                                                     |

The tests are in [e2e/scenePreview.spec.ts](../../e2e/scenePreview.spec.ts), and [previewPlaces.test.ts](../../src/features/wheel/previewPlaces.test.ts) tries grips and pointers anywhere in the window.

## The row of stamps

The stamps of a scene stand along its outer edge and no longer between the hub and the title (#783). Names, menus, keys and a double click on a stamp are as before.

| Criterion                                                        | Result     | Evidence                                                                                                                                                                                                                                                         |
| ---------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nothing is covered                                               | Pass       | [stampPlaces.test.ts](../../src/features/wheel/stampPlaces.test.ts) measures each mark against the title, the grip's whole area, its neighbour and the sides of its scene, for eleven widths. [stamps.spec.ts](../../e2e/stamps.spec.ts) measures it on the page |
| Nothing moves                                                    | Pass       | The same test points at a scene and selects it. The stamps stay where they were when the grip shows                                                                                                                                                              |
| 1.1.1, 4.1.2 Names                                               | Pass       | The name of the scene has every stamp, also those without room. Its details have them as tags, with the words of Text                                                                                                                                            |
| 2.5.7, 2.5.8 The grip of a finger                                | Pass       | At 320 pixels with touch, the stamps leave its 44 pixels free                                                                                                                                                                                                    |
| 1.4.10 Reflow                                                    | Pass       | The same test. A narrow wedge has only a number there, or nothing, and its menu and details have the stamps                                                                                                                                                      |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                                                                                                                                                                                           |

| Looked at, in Parchment | Before                                            | After                                            |
| ----------------------- | ------------------------------------------------- | ------------------------------------------------ |
| 12 scenes               | [Picture](pictures/stamps-row-before-few.png)     | [Picture](pictures/stamps-row-after-few.png)     |
| 32 scenes               | [Picture](pictures/stamps-row-before-many.png)    | [Picture](pictures/stamps-row-after-many.png)    |
| By chapter              | [Picture](pictures/stamps-row-before-chapter.png) | [Picture](pictures/stamps-row-after-chapter.png) |

## The edge of a stamp

A stamp on a scene has a white edge with a fine grey line around it, on the wheels as on cards and in lists (#753). Names, hints, places and every action are as before.

| Criterion                | Result | Evidence                                                                                                                                              |
| ------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.3 Contrast           | Pass   | The sign has its ink on its own paper, which `skins.test.ts` measures in every skin. On the wheel it had the colour of the titles until now           |
| 1.4.11 Non-text contrast | Pass   | The line, `#6b6b6b`, has 5.3:1 against the white of the edge, and `skins.test.ts` asks for 3:1                                                        |
| Forced colours           | Pass   | [A test](../../e2e/stamps.spec.ts) reads the system's colours from all four parts on the wheel                                                        |
| Nothing is covered       | Pass   | The same test measures that neighbours touch at most                                                                                                  |
| By eye                   | Seen   | Narrow scenes, Neon, a pale scene and forced colours, in the pictures below. No other skin but Noir was looked at, and no browser’s own zoom was used |

| Looked at      | Before                                             | After                                             |
| -------------- | -------------------------------------------------- | ------------------------------------------------- |
| Narrow scenes  | [Picture](pictures/stamps-before-small-wheel.png)  | [Picture](pictures/stamps-after-small-wheel.png)  |
| Neon           | [Picture](pictures/stamps-before-dark-wheel.png)   | [Picture](pictures/stamps-after-dark-wheel.png)   |
| Pale scenes    | [Picture](pictures/stamps-before-pale-cards.png)   | [Picture](pictures/stamps-after-pale-cards.png)   |
| Forced colours | [Picture](pictures/stamps-before-forced-wheel.png) | [Picture](pictures/stamps-after-forced-wheel.png) |

## The sign that hides the rotation controls

It is small and has no edge until the pointer or the focus is on it (#931). Its name, its place in the order, its keys and the way back are as before.

| Criterion                                                        | Result     | Evidence                                                                                                                                                                               |
| ---------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.3 Contrast                                                   | Pass       | The sign has the colour of the text on the field of the box, which `skins.test.ts` measures in every skin, and [wheelIdle.spec.ts](../../e2e/wheelIdle.spec.ts) while the box is faded |
| 2.4.7 Focus visible                                              | Pass       | The ring of every button, and an edge around the sign. [A test](../../e2e/hideTurning.spec.ts) and the pictures                                                                        |
| 2.5.8 Target size                                                | Pass       | The same test measures at least 28 by 28 pixels at 1400 and 320 pixels, and 44 by 44 with touch. It lies over no slider and no button                                                  |
| 1.4.10 Reflow                                                    | Pass       | The same test at 320 pixels                                                                                                                                                            |
| Speech input, a screen reader, a real touch screen, browser zoom | Unverified | None of them was tried                                                                                                                                                                 |

| Looked at             | Before                                                   | After                                                   |
| --------------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| At rest, 1400 pixels  | [Picture](pictures/hide-rotation-before-wide.png)        | [Picture](pictures/hide-rotation-after-wide.png)        |
| With the focus        | [Picture](pictures/hide-rotation-before-wide-focus.png)  | [Picture](pictures/hide-rotation-after-wide-focus.png)  |
| At rest, 320 pixels   | [Picture](pictures/hide-rotation-before-narrow.png)      | [Picture](pictures/hide-rotation-after-narrow.png)      |
| Touch, 320 pixels     | [Picture](pictures/hide-rotation-before-touch.png)       | [Picture](pictures/hide-rotation-after-touch.png)       |
| Touch, with the focus | [Picture](pictures/hide-rotation-before-touch-focus.png) | [Picture](pictures/hide-rotation-after-touch-focus.png) |

One Reset returns focus to Rotate Story. The sliders report the final angles immediately. Keyboard steps interrupt from the visible position. See e2e/turn.spec.ts and e2e/outerRing.spec.ts for keyboard, touch and reduced motion checks.

## Selecting chapters

> Select the second chapter. Add the third. Colour both. Delete them. Never mind.

### Actions

| Spoken intent     | Target                                                                                                 | Path                                                                                                  | Spoken result                                                                                                                            | How it is shown            |
| ----------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| "Select Storm"    | "Storm, 1 scene", an option of the list "Chapters", or "Unplaced: Cut, 1 scene" in "Unplaced chapters" | `Tab` and the arrow keys, a click or a tap                                                            | It is selected, and the focus is on it. The button says "Chapter actions"                                                                | Test                       |
| "Add Home"        | The same list, where several can be selected                                                           | `Shift` and an arrow key, or `Option` and an arrow key and then `Space`. `Cmd`+click or `Shift`+click | Both are selected                                                                                                                        | Test with keys and a mouse |
| "Select several"  | "Select several chapters" in the menu of a selected one                                                | A tap, a click or `Return`. Then each chapter that is pressed                                         | "Each chapter that you press is added or taken out. An empty place ends it."                                                             | Test with taps             |
| "Chapter actions" | The button of that name in the group "Scene tools", or "Act actions" in a play                         | `Return`, a click or a tap. `Return` on the chapter itself, a right-click or a long press             | The menu "Chapter". Closing it gives the focus back to what opened it                                                                    | Test                       |
| "Colour both"     | "Change colour of 2 chapters" in that menu                                                             | The arrow keys and `Return`, a click or a tap                                                         | As for [one chapter](colors.md)                                                                                                          | Test                       |
| "Delete them"     | "Delete 2 chapters…"                                                                                   | The same. Then "Delete 2 chapters" in the dialog, or "Cancel", which has the focus                    | The dialog "Delete 2 chapters?", described by which ones they are and what stays. After deleting, the focus is on a chapter that is left | Test                       |
| "Never mind"      | The page                                                                                               | `Escape`, or a click on an empty place                                                                | None is selected. "Scene actions" is there again, and off                                                                                | Test                       |

The test is [e2e/chapterSelection.spec.ts](../../e2e/chapterSelection.spec.ts).

![Two chapters are selected on the wheel, and the button says "Chapter actions"](pictures/select-chapters-1300.png)

![The menu of two chapters](pictures/select-chapters-menu-1300.png)

![A selected chapter at 320 pixels](pictures/select-chapters-320.png)

### Results

| Criterion                         | Result     | Evidence                                                                                                              |
| --------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------- |
| 1.4.1 Use of colour               | Pass       | A selected band has an outline of its own, all round and thicker than the others, in each of its pieces               |
| 1.4.11 Non-text contrast          | Pass       | The outline has the colour of a selected scene, which is the one of buttons in each skin                              |
| 2.1.1 Keyboard                    | Pass       | "the keys select, add, extend and clear"                                                                              |
| 2.4.3 Focus order                 | Pass       | The focus goes back to the button or the band after the menu, a window and the question                               |
| 2.5.7 Dragging movements          | Pass       | Nothing here needs a drag                                                                                             |
| 2.5.8 Target size (minimum)       | Unverified | At 320 pixels a band is less than 24 pixels high, as before. Each chapter can be reached in Scenes too, one at a time |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` with one and with several selected, and the roles in the test                                      |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried, and no real finger                                                    |

A finger selects several with "Select several chapters" in the menu, and so does a voice. The test does it with taps alone.
