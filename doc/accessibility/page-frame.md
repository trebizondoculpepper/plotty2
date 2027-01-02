# The page around the views: accessibility

The [plan and evidence](index.md) for [the page around the views](../spec/page-frame.md). So far it covers coming back to a story, choosing chapters, the menu, the kind of story, Export Markdown, the example stories, and opening the colours. What the views share, such as saving, undo and the question before deleting, is in [the last part](#what-the-views-share).

## Coming back to the last view

> Open Plotty again. Where am I? Is anything filtered? Clear the filter.

### Actions

| Spoken intent           | Target                                                            | Path                                                  | Spoken result                                                           | How it is shown                                                                |
| ----------------------- | ----------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| "Which story is this?"  | The main heading, at the top left                                 | The first heading of the page                         | The whole title, also where only its beginning fits, or "Unnamed story" | [e2e/topRows.spec.ts](../../e2e/topRows.spec.ts), in every skin at four widths |
| "Where am I?"           | The tab that is selected, in the list of tabs "Views"             | `Tab` reaches the tab of the open view, and no other  | "Ideas, tab, selected".                                                 | Test                                                                           |
| "Go to the first view"  | The same tabs                                                     | `Home` and the arrow keys, or a click or tap on a tab | The tab that is selected now                                            | Test                                                                           |
| "Is anything filtered?" | A status "Tag filter: scenes tagged Mara (1 of 5); others dimmed" | Reading on from the tabs                              | The words themselves. After opening they aren't said by themselves      | Test, and inspection                                                           |
| "Clear the filter"      | "Clear filter" beside it, or "Clear filters" at the top           | `Return`, a click or a tap                            | "Nothing is filtered now." The focus is on the tab of the open view     | Test                                                                           |

Nothing new can be clicked or typed, nothing moves, and no colour is new. The focus starts at the top of the page, as before. When the remembered view fails, its place says so in an alert, and the tabs work.

The tests are [e2e/lastView.spec.ts](../../e2e/lastView.spec.ts), and one in [e2e/trial/frame.spec.ts](../../e2e/trial/frame.spec.ts).

### Results

Only the criteria that this touches, of [WCAG 2.2](https://www.w3.org/TR/WCAG22/) at levels A and AA.

| Criterion                         | Result     | Evidence                                                                                                                                      |
| --------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | The tab is selected, and names its panel                                                                                                      |
| 2.1.1 Keyboard                    | Pass       | The test goes on from the tab that came back, with keys                                                                                       |
| 2.4.2 Page titled                 | Pass       | The title is "Plotty: " and the title of the story, or "Plotty — A visual story planner for writers" without one. The view is said by its tab |
| 3.2.3 Consistent navigation       | Pass       | The tabs keep their order, whichever is open                                                                                                  |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` in the tests                                                                                                               |
| 4.1.3 Status messages             | Pass       | Clearing a filter says so, in a status                                                                                                        |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                                                |

### Gaps

| Gap | What is missing                                                                                                                                                                  | Ticket |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | Mended with #148: the title of the page names the story, which a screen reader says when the page opens. It named the view too, until #350 gave it the form "Plotty: Cinderella" |        |

## Choosing chapters

> Which chapters am I looking at? Show only The storm. Show the prologue as well. Everything from here to the ball. All chapters again.

### Actions

| Spoken intent            | Target                                                                                                                                                                      | Path                                                                                                       | Spoken result                                                                                                                                                         | How it is shown                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| "Which chapters show?"   | The button "Chapters: All", "Chapters: The storm" or "Chapters: 2 of 8" in the region "Chapters". In a play, "Acts"                                                         | `Tab`                                                                                                      | Its name. With several, its description has their titles                                                                                                              | Test                                      |
| "Choose chapters"        | The same button, which opens the dialog "Choose chapters"                                                                                                                   | `Return`, a click or a tap                                                                                 | The checkbox that has the focus: "All chapters", or the first chosen chapter                                                                                          | Test                                      |
| "Add The storm"          | The checkbox with that title                                                                                                                                                | The arrow keys, `Home` or `End`, then `Space`; a click or a tap                                            | "Checked" or "not checked". Its colour is in the description                                                                                                          | Test                                      |
| "From here to there"     | The same                                                                                                                                                                    | `Space` or a click, with `Shift`                                                                           | "Checked"                                                                                                                                                             | Test                                      |
| "All chapters"           | The first checkbox                                                                                                                                                          | `Space`, a click or a tap                                                                                  | "Checked". The others are not any more                                                                                                                                | Test                                      |
| "Never mind"             | The dialog                                                                                                                                                                  | `Escape`, or a click beside it                                                                             | The focus is on the button, or where the search was opened from                                                                                                       | Test                                      |
| "Menu of The storm"      | "Menu of The storm" beside its heading in Scenes and on the wheels by chapter. On the whole wheel, "The storm, 5 scenes" in the list "Chapters", and then "Chapter actions" | `Return`, a click or a tap; `Shift`+`F10` on the heading; the arrow keys between the chapters of the wheel | "Chapter Inspector"                                                                                                                                                   | The same menu. In a play, "Act Inspector" | The same | "Chapter Inspector: Chapter 3 — The storm", a dialog, with the focus in "Title" | Test |
| "Move it earlier"        | "Move earlier" and "Move later" in that menu                                                                                                                                | The arrow keys or the first letters, then `Return`                                                         | "The storm moved: chapter 2 of 8." The focus stays with the chapter                                                                                                   | Test                                      |
| "Chapter Inspector"      | "Chapter Inspector" in the same group. In a play, "Act Inspector"                                                                                                           | `Return`, a click or a tap                                                                                 | "Chapter Inspector: Chapter 3 — The storm", a dialog, with the focus in "Title"                                                                                       | Test                                      |
| "Call it The gale. Save" | "Title", "Notes on this chapter" and the colours by name, then "Save"                                                                                                       | `Tab`; the arrow keys between the colours; `Return` in the title saves too                                 | The focus is on what opened it, and its heading has the new title                                                                                                     | Test                                      |
| "Cancel"                 | "Cancel" in the dialog                                                                                                                                                      | The button                                                                                                 | The focus is on what opened it, and nothing has changed                                                                                                               | Test                                      |
| "Close it"               | "Close Chapter Inspector", the × at its top                                                                                                                                 | `Escape`, `Return`, a click or a tap                                                                       | The same. With something unsaved, the alert "Some changes aren’t saved.", with the focus on "Keep editing", beside "Discard changes". `Escape` goes back to the field | Test, also at 320 pixels                  |

The test is [e2e/chapters.spec.ts](../../e2e/chapters.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                          |
| --------------------------------- | ---------- | --------------------------------------------------------------------------------- |
| 1.4.1 Use of color                | Pass       | A chosen chapter has a tick and bold words                                        |
| 1.4.3 Contrast (minimum)          | Pass       | `expectAccessible` with the list open, in every skin                              |
| 1.4.10 Reflow                     | Pass       | At 390 pixels nothing scrolls sideways, and sixty chapters scroll inside the list |
| 2.1.1 Keyboard                    | Pass       | The test chooses, takes a range, renames and moves with keys                      |
| 2.4.3 Focus order                 | Pass       | The list opens on the first chosen chapter and gives the focus back               |
| 2.5.7 Dragging movements          | Pass       | "Move earlier" and "Move later" do the same                                       |
| 2.5.8 Target size (minimum)       | Pass       | A row is 36 pixels high, and 44 for a finger                                      |
| 4.1.2 Name, role, value           | Pass       | Ordinary checkboxes, and `expectAccessible`                                       |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                    |

One gap stays: when a chapter is ticked, nothing says that "All chapters" isn't any more. The button says the choice once the list is closed.

## The menu, and opening the colours

> Open the menu. Save the story. Never mind. Clear the filters. Colour this chapter.

### Actions

| Spoken intent                | Target                                                                                                                      | Path                                                                   | Spoken result                                                                                                                                          | How it is shown |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| "Open the menu"              | The button "Menu", the last in the top bar                                                                                  | `Return`, `Space` or `↓`, a click or a tap                             | The menu opens on "New story"                                                                                                                          | Test            |
| "Download the story"         | "Download story" in the menu, beside "New story", "Upload story", "Export Markdown" and "System settings"                   | The arrow keys, `Home`, `End` or the first letters, then `Return`      | What it did as a button. When a window closes, the focus is on "Menu"                                                                                  | Test            |
| "Never mind"                 | The open menu                                                                                                               | `Escape`, or a click beside it                                         | The focus is on "Menu"                                                                                                                                 | Test            |
| "Clear the filters"          | "Clear filters", which is only there while there is something to clear                                                      | `Return`, a click or a tap                                             | "Nothing is filtered now." The focus is on the tab of the open view                                                                                    | Test            |
| "Colour this scene"          | "Colour of the scene clicked last"                                                                                          | `Return`, a click or a tap                                             | The dialog "Colour of Ash" takes the focus                                                                                                             | Test            |
| "Colour these chapters"      | "Change colour: No colour" in the menu of a chapter, or "Change colour of 2 chapters" in that of one of several chosen ones | The same                                                               | The colours open beside it, as in [Colour labels](colors.md)                                                                                           | Test            |
| "Which scenes are selected?" | The region "3 scenes selected" in "This view", which lists them                                                             | `Tab`, then the arrow keys where it scrolls; reading the list; a swipe | Each title, in a list                                                                                                                                  | Test            |
| "Which, on the Wheel?"       | "3 scenes selected", a button where the names don't fit                                                                     | `Return`, a click or a tap                                             | The window "Selected scenes", with the focus on the first "Deselect"                                                                                   | Test            |
| "Not Ash"                    | "Deselect Ash" in it                                                                                                        | The same                                                               | "Ash is not selected any more. 2 scenes selected." The focus is on the next one, or on the one before. After the last it is on that scene on the Wheel | Test            |
| "Close the list"             | `Escape`, or a click outside                                                                                                | The same                                                               | The selection stays. The focus is on the button, or on a selected scene                                                                                | Test            |
| "Colour them"                | "Colour 3 scenes" before it                                                                                                 | `Return`, a click or a tap                                             | The dialog "Colour of 3 scenes" takes the focus                                                                                                        | Test            |
| "Colour these ideas"         | "Colour" in the region "Selected ideas"                                                                                     | The same                                                               | The dialog "Colour of 2 ideas"                                                                                                                         | Test            |
| "Close the colours"          | `Escape`, or a click outside                                                                                                | The same                                                               | The focus is on what opened it                                                                                                                         | Test            |

The tests are [e2e/menu.spec.ts](../../e2e/menu.spec.ts), [e2e/colors.spec.ts](../../e2e/colors.spec.ts), [e2e/selectedNames.spec.ts](../../e2e/selectedNames.spec.ts) and [e2e/tagFilter.spec.ts](../../e2e/tagFilter.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                               |
| --------------------------------- | ---------- | -------------------------------------------------------------------------------------- |
| 1.4.10 Reflow                     | Pass       | The test opens the menu at 320 pixels, and pictures were looked at in Paper and Neon   |
| 2.1.1 Keyboard                    | Pass       | The tests                                                                              |
| 2.1.2 No keyboard trap            | Pass       | `Escape` leaves the menu                                                               |
| 2.4.3 Focus order                 | Pass       | The focus never stays on something that is gone, in the tests                          |
| 2.5.3 Label in name               | Pass       | The name of the button is the word that shows. The three lines are hidden from readers |
| 3.2.3 Consistent navigation       | Pass       | The menu has the same place and items in every view and at every width                 |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, with the menu open too                                             |
| 4.1.3 Status messages             | Pass       | "Nothing is filtered now." is a status                                                 |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                         |

There are up to two buttons named "Colour" on the page, one for chapters and one for ideas. Each is in a named group or region.

## Novel or play

> Go to the story. Make it a play. Add an act. Undo that.

### Actions

| Spoken intent    | Target                                                                        | Path                                                | Spoken result                                                                    | How it is shown |
| ---------------- | ----------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------- | --------------- |
| "Go to Setup"    | The tab "Setup", and the group "Kind of story"                                | `Home` in the tabs, then `Tab`, or a click or a tap | "Kind of story", and the kind that is chosen                                     | Test            |
| "Make it a play" | "Play, with acts and scenes", one of two choices in the group "Kind of story" | An arrow key, a click or a tap                      | The choice is checked, and applies at once                                       | Test            |
| "Add an act"     | "Add an act" in the region "Acts"                                             | As for a chapter                                    | The same, with the word act. So it is in every view and window                   | Test            |
| "Undo that"      | "Undo"                                                                        | As always                                           | The words are those of a novel again. The author's titles are the same all along | Test            |

The tests are in [e2e/play.spec.ts](../../e2e/play.spec.ts). One goes through every view and the windows of a play, and looks for "chapter" in the text and in the names.

### Results

| Criterion                         | Result     | Evidence                                                                       |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------ |
| 1.3.1 Info and relationships      | Pass       | A group with a name, and two radio buttons                                     |
| 1.4.10 Reflow                     | Pass       | The test runs at 320 pixels too, and pictures were looked at in Paper and Neon |
| 2.1.1 Keyboard                    | Pass       | The test uses only keys                                                        |
| 2.4.3 Focus order                 | Pass       | The choice follows the title and the synopsis, and keeps the focus             |
| 3.2.2 On input                    | Pass       | A choice changes words, and neither the focus nor the place                    |
| 3.2.4 Consistent identification   | Pass       | One word for the same thing in every view                                      |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` after choosing                                              |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                 |

## Export Markdown

> Export the outline. Include the written text. Leave out the scene headings. Export. Never mind.

### Actions

| Spoken intent                               | Target                                                                                                                                                               | Path                                                                 | Spoken result                                                                 | How it is shown |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------- |
| "Export Markdown"                           | "Export Markdown" in the menu                                                                                                                                        | The arrow keys or the first letters, then `Return`. A click or a tap | The dialog "Export Markdown". The focus is on "Story title", which is checked | Test            |
| "Include the written text"                  | The checkbox "Written text" in the group "What the outline shows". Each part has one, and all but the next can always be used                                        | `Space`, a click or a tap                                            | Checked or not checked                                                        | Test            |
| "Put the notes at the end"                  | The checkbox "Notes as endnotes, one for each idea", while "Notes on passages" is checked. Without that it is off, and its name ends with "with “Notes on passages”" | `Space`, a click or a tap                                            | Checked or not checked                                                        | Test            |
| "Export"                                    | "Export"                                                                                                                                                             | `Return`, a click or a tap                                           | "Exported Cinder.md". The focus is on "Menu"                                  | Test            |
| "Export", when that leaves nothing or fails | The same                                                                                                                                                             | The same                                                             | An alert says why. The window and the choices stay                            | Test            |
| "Never mind"                                | "Cancel", `Escape`, or a click beside the window                                                                                                                     | The same                                                             | The focus is on "Menu". The next time, the choices are those of the last file | Test            |

The tests are in [e2e/exportMarkdown.spec.ts](../../e2e/exportMarkdown.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                       |
| --------------------------------- | ---------- | -------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | A group with a name, and a checkbox with a label for each part |
| 1.4.3 Contrast                    | Pass       | `expectAccessible` in Paper and Neon                           |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels, and a look at it in Neon               |
| 2.1.1 Keyboard                    | Pass       | The tests open, choose, export and cancel with keys            |
| 2.4.3 Focus order                 | Pass       | The tests check where the focus is on opening and closing      |
| 3.3.1 Error identification        | Pass       | The alert says why there is no file                            |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` in the tests                                |
| 4.1.3 Status messages             | Pass       | A status names the file. The tests find it by its role         |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                 |

## The example stories

> Start a new story. What is in Cinderella? Create it. Start again with a fresh one.

### Actions

| Spoken intent           | Target                                                                 | Path                                                                   | Spoken result                                                                          | How it is shown |
| ----------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------- |
| "Choose Cinderella"     | The choice "Cinderella" in the group "Example stories", in "New story" | `↓` from "Completely blank", a click or a tap                          | Checked, with its description                                                          | Test            |
| "What is in it?"        | The region "What Cinderella begins with"                               | Reading on from the choice                                             | A heading for each chapter, for the unplaced scenes and for the tags, each with a list | Test            |
| "Create it"             | "Create story"                                                         | `Return`, a click or a tap                                             | The title of the story is "Cinderella", or the name that was typed                     | Test            |
| "Never mind"            | "Cancel"                                                               | A click or a tap, or `Return`                                          | The story from before is unchanged, and the focus is on "Menu"                         | Test            |
| "Start with a new copy" | "New story" in the menu                                                | The same as the first time. The warning about unsaved changes is there | Nothing of the last copy is in the new one. "Undo" brings the replaced story back      | Test            |

Romantic Comedy got other words in #787. In the accessibility tree its region has what it depends on and then a list of eight, each with its title and its question. At 320 pixels all of it wraps and can be read. Since [#845](https://github.com/trebizondoculpepper/plotty2/issues/845) the description of each card has the whole width there, with "Read more" below it, in the same order for the keys and in the accessibility tree. "every card of a new story fits" in [e2e/newStory.spec.ts](../../e2e/newStory.spec.ts) measures all of them at 320 pixels, on both sides of where the layout changes and at 1280 pixels. It also goes through all of them with the arrow keys: the chosen one stays in sight above "Create story", which it didn't before, since the card that closes moved it up. A screen reader was not tried, nor the zoom of the browser itself.

Shrek is chosen and read in the same way, one `↓` further on. The stages of its guide are in [the wheel](wheel.md).

The tests are in [e2e/exampleStory.spec.ts](../../e2e/exampleStory.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                        |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | A group and a region with names, and headings with lists, in the tests          |
| 1.4.3 Contrast                    | Pass       | `expectAccessible` in Paper and Neon, with Cinderella open. Shrek only in Paper |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels, and a look at it in Neon                                |
| 2.1.1 Keyboard                    | Pass       | A test chooses and creates it with keys only                                    |
| 2.4.3 Focus order                 | Pass       | After "Cancel" the focus is on "Menu", in the test                              |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` in the tests                                                 |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                  |

## What the views share

> Open the menu. Open a story. Dictate a précis, save it and tell me whether it succeeded.

### Actions

| Spoken intent                                   | Target                                                                                   | Path                                                                                         | Spoken result                                                                                                                                                                                                                                                               | How it is shown                                                                                                                                                                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Skip to the view"                              | The link of that name, the first thing on the page. It shows only while it has the focus | `Tab` once, then `Return`                                                                    | The name of the view, which gets the focus                                                                                                                                                                                                                                  | Test                                                                                                                                                                                                                        |
| "Open the menu", "Open a story"                 | "Menu", then "Upload story"                                                              | `Return`, and the arrow keys                                                                 | The browser's own window for choosing a file, which Plotty can't see into. Then the title of the page                                                                                                                                                                       | Test, without the window for files                                                                                                                                                                                          |
| "Dictate a précis"                              | The field "Précis" in the region "Scene Inspector"                                       | `Return` on a scene, then `Tab`                                                              | The words, as they are typed                                                                                                                                                                                                                                                | Test                                                                                                                                                                                                                        |
| "Put it in Storm", "One place later"            | "Chapter", and "Move one place later"                                                    | The arrow keys, `Return`                                                                     | "Ash moved: 2 of 2 in Storm."                                                                                                                                                                                                                                               | Test                                                                                                                                                                                                                        |
| "Tag it Kindness. How strong is it?"            | "+ tag", then "Intensity, Kindness" and "Role in this scene, Kindness"                   | Typing and `Return`                                                                          | "Tagged Kindness.", "Kindness taken off."                                                                                                                                                                                                                                   | Test                                                                                                                                                                                                                        |
| "Download the story"                            | "Download story" in the menu                                                             | `Return`                                                                                     | "Cinder.story.ts was handed to the browser to download." If the file couldn't be made, a window says so                                                                                                                                                                     | Test of both                                                                                                                                                                                                                |
| "Is it saved?", "Download it"                   | The region "Story file" in Setup, with "Download story"                                  | Reading. `Return`, a click or a tap                                                          | "Download requested at 14:07. No changes since.", or that the story has changed, that none was requested, or that it isn’t known. "✓" and "●" only repeat the words. It changes silently, since the notice of the download says what happens. The focus stays on the button | Test with keys, also of a failure, and at 320 pixels                                                                                                                                                                        |
| "When was it autosaved, and where?"             | The region "Autosave" in Setup                                                           | Reading                                                                                      | "Last autosaved at 21:47. In this browser, on this device." A copy that is kept says nothing by itself                                                                                                                                                                      | Test of three copies                                                                                                                                                                                                        |
| "Is my last change kept?"                       | The tab "Setup", whose name never changes                                                | Reading, or the arrow keys                                                                   | "Changes are waiting to be autosaved.", "Autosave is off." or "Autosave is unavailable.", as its description. Nothing when all is kept                                                                                                                                      | Test of each, in [e2e/autosave.spec.ts](../../e2e/autosave.spec.ts)                                                                                                                                                         |
| "What is autosave?", "Autosave off"             | The region "About autosave", once, above the view, with "System settings" and "Got it"   | `Tab`, then `Return`, or a tap. `Escape` leads from the settings back to the link            | The two are buttons by name, and the first says that it opens a window. After "Got it", and after autosave is turned off there, the focus is on the tab of the open view. The notice isn’t spoken by itself                                                                 | Test with keys at 320 pixels, and by touch                                                                                                                                                                                  |
| "Keep it to this tab only", "Turn autosave off" | "Autosave settings…" in Setup, then "Keep copies of your stories" in System settings     | `Return`, then the arrow keys, a click or a tap. `Escape` leads back                         | The choice, by its name                                                                                                                                                                                                                                                     | Test, also by touch                                                                                                                                                                                                         |
| Autosave fails during something else            | An alert above every view                                                                | "Try again", "Download story" or "Hide details", which are the next things after the top bar | The warning at once, one time. "Hide details" and "Show details" say whether it is expanded, and the focus stays on them. Then "It still can’t be kept.", or "Autosave works again." with the focus on the tab of the open view                                             | Test of a failure, its details, a second one, and recovery, also at 320 pixels                                                                                                                                              |
| A picture has no room in the autosaved copy     | The same alert, in other words                                                           | The same buttons                                                                             | "Not every picture is autosaved.", with what the picture is of. The tab "Setup" says so too                                                                                                                                                                                 | Test at 320 pixels: named, tried again, saved to a file, and mended                                                                                                                                                         |
| Two warnings at once                            | The region "Warnings". Each is in a box of its own                                       | `Tab` goes through the buttons of the first, then of the second                              | Only the new one is said. The buttons are "Hide details: Autosave is unavailable." and so on. When one goes that had the focus, the focus goes to the other                                                                                                                 | Unit tests with a made-up second warning, in [src/frame/warnings.test.tsx](../../src/frame/warnings.test.tsx). A second one at 320 pixels was only looked at, and checked once with axe, in a build that was changed for it |
| "Undo", "Redo"                                  | The first two items of the menu, or their keys. An item that can do nothing is off       | `Return`, a click or a tap, or the keys. The focus is on "Menu" afterwards                   | "Undone. “Ash” is back." What was said before, such as "Ash moved", ends                                                                                                                                                                                                    | Unit tests of the words, and [e2e/menu.spec.ts](../../e2e/menu.spec.ts), which undoes and redoes a scene from other views                                                                                                   |
| "Delete it"                                     | Every button that deletes                                                                | The same twice. `Escape`, or going elsewhere, cancels                                        | The question, with "Press again to confirm." It stays as long as the button has the focus                                                                                                                                                                                   | Test                                                                                                                                                                                                                        |
| "What can I do with these scenes?"              | "Scene actions" beside "Stamps"                                                          | `Return`, a click or a tap                                                                   | The menu. Without a selected scene, "Select a scene first."                                                                                                                                                                                                                 | Test                                                                                                                                                                                                                        |
| "Ash, and also Rose"                            | The scenes                                                                               | `Option` with `↑` or `↓` moves only the focus. `Cmd`+`Return` adds or takes out              | The scene, and whether it is selected                                                                                                                                                                                                                                       | Test                                                                                                                                                                                                                        |

The focus goes back to what opened a menu or window. After a deleted scene it is on "Scene Inspector", since its window closes. Nothing new moves, and no colour is new. The whole journey runs with keys alone in [e2e/sharedByName.spec.ts](../../e2e/sharedByName.spec.ts), and what such tests share is in [e2e/byName.ts](../../e2e/byName.ts).

### Results

| Criterion                         | Result     | Evidence                                                                                                                                      |
| --------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | Tests by name. The tab "Setup" is described by the state of autosave                                                                          |
| 1.4.10 Reflow                     | Pass       | Looked at a picture 320 pixels wide                                                                                                           |
| 2.1.1 Keyboard                    | Pass       | The journey from an empty page to a saved file, with keys alone                                                                               |
| 2.1.2 No keyboard trap            | Pass       | The same test, through a dialog, a menu, a window and formatted text                                                                          |
| 2.2.1 Timing adjustable           | Pass       | The question before deleting is still there after a minute, while its button has the focus                                                    |
| 2.4.1 Bypass blocks               | Pass       | The link, in the test                                                                                                                         |
| 2.4.2 Page titled                 | Pass       | The title is "Plotty: " and the title of the story, or "Plotty — A visual story planner for writers" without one. The view is said by its tab |
| 2.4.3 Focus order                 | Pass       | The tests say where the focus goes after menus, windows and deleting                                                                          |
| 2.4.7 Focus visible               | Pass       | The skin's outline, looked at in Paper                                                                                                        |
| 2.5.3 Label in name               | Pass       | "Scene actions" and the link are named by what they show                                                                                      |
| 3.3.1 Error identification        | Pass       | A file that can't be made is said in a window, in the test                                                                                    |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` in the tests                                                                                                               |
| 4.1.3 Status messages             | Pass       | Saving, undo, moves, tags and questions, in the tests                                                                                         |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                                                |

### What the browser and the system do

These are outside Plotty, and weren't tested:

- The window for choosing a file belongs to the system. An assistant that only works the page can't go through it, and needs access to the computer too.
- Plotty hands a file to the browser, and can't know whether it arrived, or where. So it never says that a file was saved.
- Some browsers ask before a download, or before a page closes. Those questions are theirs.

## Deleting a chapter

It leaves the scenes, so it asks once and nothing is typed (#582).

> Delete Storm. What happens to its scenes? Yes, delete it. Undo that.

| Spoken intent             | Target                       | Path                                                                    | Spoken result                                                                   | How it is shown                |
| ------------------------- | ---------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------ |
| "Delete Storm"            | "Delete…" in "Menu of Storm" | `Shift`+`F10` on its heading, a right-click, a long press or the button | "Delete “Storm”?", then "Cancel" with the text of the window as its description | Test                           |
| "The one without a title" | The same                     | The same                                                                | "Delete the untitled chapter 2?"                                                | Test                           |
| "Delete it"               | "Delete chapter"             | `Tab`, `Return`                                                         | The focus is on the next chapter                                                | Test, with keys and with a tap |
| "No"                      | "Cancel"                     | `Return` or `Escape`                                                    | The focus is back on the menu of the chapter                                    | Test                           |
| "Undo that"               | "Undo"                       | `Cmd`+`Z`                                                               | The chapter is back with its scenes                                             | Test, with the menu            |

| Criterion                                          | Result     | Evidence                                                              |
| -------------------------------------------------- | ---------- | --------------------------------------------------------------------- |
| 1.4.10 Reflow                                      | Pass       | At 320 pixels the whole window shows, seen in a picture               |
| 2.1.1 Keyboard                                     | Pass       | A test deletes a chapter with keys                                    |
| 2.4.3 Focus order                                  | Pass       | "Cancel" has the focus first, and tests look where it goes afterwards |
| 3.3.4 Error prevention                             | Pass       | It asks first, says what goes, and can be undone                      |
| By voice, on a real phone, or with a screen reader | Unverified | None of them was tried                                                |

The test is [e2e/chapters.spec.ts](../../e2e/chapters.spec.ts).

## The rows of the top bar

"Clear filters" takes no room while there is nothing to clear (#353). Its name, its place in the order of `Tab` and what it says are as before.

| Criterion         | Result     | Evidence                                                                                                                                 |
| ----------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.10 Reflow     | Pass       | [A test](../../e2e/topRows.spec.ts) goes from 1500 to 320 pixels in Paper and Aqua. Nothing is cut off, and no row is there without need |
| 1.4.4 Resize text | Unverified | A narrow window is what zoom comes to, but the browser's zoom itself wasn't tried                                                        |
| 2.5.8 Target size | Pass       | No control got smaller, and none moves between the two clicks of a double click                                                          |

## Guided tours

One message at a time explains a part of the page (#419, with #416, #417, #424 and #425).

> What is this about? Read it again. Dismiss it. Skip all of them here.

### Actions

| Spoken intent                              | Target                                                                                        | Path                                                             | Spoken result                                                                                                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "What is new here?"                        | A status, once when the message comes                                                         | None. The focus stays                                            | "Guided tour, Wheel, 1 of 1. Drag an unplaced scene from the outer track onto the wheel to place it. Escape dismisses it. The region “Guided tour” has more." |
| "Read it again"                            | "Show message" in the region "Guided tour", which is at the end of the page                   | `Tab`, or going to the region, then `Return`, a click or a tap   | The message has the focus, and its name is its words                                                                                                          |
| "Dismiss"                                  | "Dismiss" in the message                                                                      | The button, or `Escape`                                          | The next message is said. After the last, the focus is back where it was                                                                                      |
| "Next", "Previous", "Finish"               | The buttons of these names                                                                    | `Return`, a click or a tap                                       | The other message is said, and the focus stays on the button                                                                                                  |
| "Skip all for this tab"                    | The button of that name                                                                       | The same                                                         | The region is gone, and the focus is back                                                                                                                     |
| "Turn the tours off", "Start them again"   | "Enable guided tours" and "Reset guided tours" in System settings, which the search finds too | The menu or the search, then `Space` or `Return`                 | "off", or "The guided tours start again."                                                                                                                     |
| "How do I place a scene without dragging?" | "Move to…" in the scene menu                                                                  | As in [placing a scene](wheel.md#worked-example-placing-a-scene) | As there                                                                                                                                                      |

The tests are in [e2e/tours.spec.ts](../../e2e/tours.spec.ts).

The message about the options of an Inspector has other words below 760 pixels, where nothing can be moved or float. A test makes the window narrower and wider with the message open: the words follow, the focus and "2 of 3" stay, and nothing is spoken again. At 320 pixels the whole message is in the window.

### Results

| Criterion                         | Result         | Evidence                                                                                                                                      |
| --------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.3 Contrast                    | Pass           | `expectAccessible` with each of the three messages                                                                                            |
| 1.4.10 Reflow                     | Pass           | At 320 pixels the message and its bar are whole and apart, and nothing scrolls sideways                                                       |
| 1.4.13 Content on hover or focus  | Not applicable | Neither brings a message                                                                                                                      |
| 2.1.1 Keyboard                    | Pass           | A test shows, reads and dismisses a message with keys                                                                                         |
| 2.2.1 Timing                      | Pass           | No message goes by itself                                                                                                                     |
| 2.4.3 Focus order                 | Pass           | A test: the focus comes back to the slider that had it                                                                                        |
| 2.4.11 Focus not obscured         | Unverified     | The bar lies over the page, and the page scrolls out from under it. A control that gets the focus while it is under the bar wasn't looked for |
| 2.5.8 Target size                 | Pass           | `expectAccessible`                                                                                                                            |
| 3.2.1 On focus, 3.2.2 On input    | Pass           | A message never takes the focus                                                                                                               |
| 4.1.3 Status messages             | Pass           | A test reads the status                                                                                                                       |
| By voice, or with a screen reader | Unverified     | No screen reader and no speech input was tried                                                                                                |
| With the page zoomed in           | Unverified     | The width of 320 pixels stands for 400%. The zoom of a browser itself wasn't tried                                                            |

**A gap:** the words of the wheel and of Intensity speak only of dragging, as the tips did. The keys and the menus do the same, and a message could say so. The tickets asked for the old words, so new ones are for the tickets with the new lessons.

## A copy that opens only in part

The notice about [coming back](../spec/page-frame.md#coming-back) (#533).

> What happened to my story? What is missing? Go on with it.

| Spoken intent                | Target                                          | Path                       | Spoken result                                                                                                                                                                                                      |
| ---------------------------- | ----------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "What happened to my story?" | An alert, once when the page opens              | None. The focus stays      | "“Cinder” was recovered, but not all of it. It opened with 1 chapter, 1 scene and 1 tag. 2 things were left out or replaced, as the details say. The copy itself is unchanged. “Open story” in the menu lists it." |
| "What is missing?"           | "Show details" in the region "Autosaved copies" | `Return`, a click or a tap | "expanded", and then the list "What wasn’t right", where each entry begins with its tag, scene, chapter or idea                                                                                                    |
| "Go on with it"              | "Continue with recovered story"                 | The same                   | The focus is on the tab of the view                                                                                                                                                                                |

The test in [e2e/autosave.spec.ts](../../e2e/autosave.spec.ts) does this with keys at 320 pixels, and `expectAccessible` finds nothing. No screen reader or speech input was tried, nor the zoom of a browser.

## Stories from an older version

What comes in from [an older version of Plotty](../spec/page-frame.md#stories-from-an-older-version) (#803). The [plan](https://github.com/trebizondoculpepper/plotty2/issues/803#issuecomment-8264754903) is on the ticket.

> Is everything still there? Open the one that I haven't seen for long.

| Spoken intent                                | Target                                                                       | Path                                   | Spoken result                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------- |
| "Is everything still there?"                 | An alert in the region "Autosaved copies", only when something stayed behind | None. The focus stays                  | Which story stayed where it was, why, and that "Open story" lists it |
| "I know"                                     | "OK" there                                                                   | `Return`, a click or a tap             | The focus is on the tab of the view                                  |
| "Open the oldest one, whatever it is called" | Its cover in [My Stories](#my-stories)                                       | `Tab`, then `Return`, a click or a tap | "Snow, changed on 31 Dec 2026 at 16:15". All have the time           |

The first test in [e2e/olderCopies.spec.ts](../../e2e/olderCopies.spec.ts) does this with keys at 320 pixels, with eight stories. The last cover scrolls into sight as it gets the focus. The second shows the words for a browser without room. `expectAccessible` finds nothing in the notice and the list. No screen reader or speech input was tried, nor the zoom of a browser.

## Save story

A version that the author keeps in [My Stories](../spec/page-frame.md#save-story) (#805). The [plan](https://github.com/trebizondoculpepper/plotty2/issues/805#issuecomment-8268395695) is on the ticket.

> Save what I have now. Call it Cinder. Is it saved?

| Spoken intent        | Target                                                           | Path                                                                  | Spoken result                                                                                                                                  |
| -------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| "Save story"         | "Save story" in the menu and in the search                       | A click, a tap, keys, or `Cmd` or `Ctrl` with `S`, also while writing | "Saved “Cinder” in My Stories on this browser." The focus stays                                                                                |
| "It has no name yet" | The dialog "Name your story"                                     | It opens with the focus in "Name of the story". `Return` goes on      | The field and what it is for. After spaces alone an alert, "Type a name first, with at least one letter or sign." The focus stays in the field |
| "Never mind"         | "Cancel" there                                                   | `Escape`, a click or a tap                                            | Nothing is saved, and the focus is back where it was                                                                                           |
| "Why not?"           | An alert that stays, with "Try again", "Download story" and "OK" | `Tab`, then `Return`, a click or a tap                                | Which story, why, and that it is still open                                                                                                    |
| "Is it saved?"       | The region "Last saved" in Setup                                 | Headings, or the region by name                                       | "Saved at 14:05. No changes since." A sign stands before it, and the words say the same                                                        |

The tests in [e2e/saveStory.spec.ts](../../e2e/saveStory.spec.ts) do this with keys, and the dialog and the error at 320 pixels. `expectAccessible` finds nothing in the dialog, with and without its alert, in the error and in Setup. No screen reader or speech input was tried, nor the zoom of a browser.

## My Stories

All stories in this browser as books (#804). The [plan](https://github.com/trebizondoculpepper/plotty2/issues/804#issuecomment-8277214622) is on the ticket, and [Open story](../spec/page-frame.md#open-story) says what it does.

> Open the story about Ash. Which of the two is it? Call it Ashes. Don't lose what I have.

| Spoken intent            | Target                                                                                              | Path                                           | Spoken result                                                                                        | How it is shown                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| "Open story"             | The item in the menu, or the button in New story                                                    | `Return`, a click or a tap                     | The dialog "My Stories", with the focus on the cover of the story that is open, or else on the first | The first test, and "the other stories in the browser open again from the screen" |
| "Open Ash"               | The cover, a button "Ash, changed at 14:05". Its description is "Draft", "Saved" or what else holds | `Tab`, then `Return`, a click or a tap         | "“Ash” is open." The focus is back on what opened My Stories                                         | The first test                                                                    |
| "Which Ash?"             | The same. With the same time as well, "no. 2" comes last                                            | `Tab`                                          | The time, which also stands below the cover                                                          | "the same titles are told apart"                                                  |
| "What can I do with it?" | "⋮", named "More for Ash, changed at 14:05"                                                         | `Return`, a click or a tap                     | "Expanded". "Rename" and "Download story" come next. `Escape` closes them, with the focus on "⋮"     | "what can be done with a book opens beside it"                                    |
| "Rename"                 | That button, and the field "Name of the story"                                                      | `Return`, type, `Return`                       | "“Ash” is called “Ashes” now." The focus is on "Rename" again                                        | The same                                                                          |
| "Don't lose what I have" | The dialog "Keep “Snow” first?" or "Something isn’t saved yet"                                      | It opens by itself, with the focus on "Cancel" | What would be lost and why, and what can be done. `Escape` goes back to the cover                    | The three tests on autosave, room and notes                                       |
| "Go back"                | "Close"                                                                                             | `Escape`, a click or a tap                     | What was there before, with its focus                                                                | The first test                                                                    |

The tests in [e2e/myStories.spec.ts](../../e2e/myStories.spec.ts) do this with keys. `expectAccessible` finds nothing in the shelf, in an open book and in the three questions. At 320 pixels, which is a zoom of 400%, two books stand side by side, and a word of 42 letters in a title doesn't make the dialog wider than the window. The colour of a cover says nothing that the words don't. White on each of the 22 colours has a contrast of at least 4.5, which [a unit test](../../src/theme/colors.test.ts) checks. No screen reader, speech input, real phone, high contrast of a system or zoom of a browser was tried.

![My Stories with six books, two of them with the same title](pictures/my-stories.png)

![The same at 320 pixels, with what can be done with one book](pictures/my-stories-320.png)

## Uploading a story

A story file that is added to My Stories (#806). The [plan](https://github.com/trebizondoculpepper/plotty2/issues/806#issuecomment-8277575148) is on the ticket, and [Upload](../spec/page-frame.md#upload) says what it does.

| Spoken intent                 | Target                                                      | Path                                                                        | Spoken result                                                                           |
| ----------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| "Upload story"                | The item in the menu, or the button on the New story screen | `Return`, a click or a tap                                                  | The browser's own window for choosing a file. After it is cancelled nothing has changed |
| "Where is it now?"            | A notice                                                    | None. The focus stays, or is on "Menu" when the New story screen has closed | "“Snow” was added to My Stories and is open."                                           |
| "What about the story I had?" | The dialog "Keep “Mine” first?", only when it can't be kept | It opens by itself, with the focus on "Cancel"                              | As [above](#my-stories)                                                                 |
| "That was the wrong file"     | An alert that stays                                         | `Tab`, then `Return`, a click or a tap                                      | "The file wasn’t opened.", and why                                                      |

The tests in [e2e/files.spec.ts](../../e2e/files.spec.ts) do this. `expectAccessible` finds nothing in the notice and in the alert. [e2e/menu.spec.ts](../../e2e/menu.spec.ts) has the menu at 320 pixels. Where the focus goes after the browser's own window depends on the browser, and wasn't tried by hand. No screen reader or speech input was tried.

## The welcome

> See Plotty for the first time. Take the tour, or go straight to work.

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/563#issuecomment-8251313983) is on the ticket, and [The welcome](../spec/page-frame.md#the-welcome) says what it does.

| Spoken intent        | Target                                               | Path                                                       | Spoken result                                                                                                                                | How it is shown                                                                                                                                    |
| -------------------- | ---------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| "What is this?"      | The dialog "Welcome to Plotty"                       | It opens by itself, with the focus on the appearance       | Its name, that it is a dialog, and "Light"                                                                                                   | "the guided tour starts on an example, once, by keys alone"                                                                                        |
| "Make it dark"       | The group "Appearance"                               | Arrow keys, a click or a tap                               | "Dark", chosen                                                                                                                               | "its appearance is that of System settings, and follows the device"                                                                                |
| "No thanks"          | The two buttons in the region "Help improve Plotty?" | `Tab`, then `Return`, a click or a tap                     | That the button is pressed, and "Telemetry is off." The focus stays                                                                          | "nothing is sent before a yes, and the yes closes nothing"                                                                                         |
| "Start the tour"     | The button "Start guided tour"                       | `Tab`, then `Return`, a click or a tap                     | The first message of the tour. The focus is on the tab of the view                                                                           | The first test                                                                                                                                     |
| "Open an example"    | The button of that name                              | The same                                                   | The dialog "New story", with the focus on the example that is chosen                                                                         | "an example is chosen on the screen for a new story"                                                                                               |
| "Skip"               | The button of that name                              | The same, or `Escape`                                      | The dialog "New story", or the page                                                                                                          | "“Skip” goes on without a tour, and it can be started later"                                                                                       |
| "Is my work safe?"   | The paragraph above "Appearance" (#800)              | It is there when the dialog opens. It has nothing to press | It is the description of the dialog, since the focus goes past it. When it changes, the new words are said                                   | "it says how work can be lost, and how to back it up", for all four ways of keeping copies. [A picture at 320 pixels](pictures/welcome-backup.png) |
| "Show me what it is" | "See Plotty in action" (#912)                        | `Tab` and `Return`, a click or a tap                       | "Plotty in action", and the focus is on "Next"                                                                                               | "four slides show Plotty before anything is chosen, and lead back to the welcome"                                                                  |
| "Next", "Back"       | "Next", "Previous" in it                             | The same                                                   | The number, heading and caption of the slide. The picture has its own words. At either end the button is dimmed, says so and keeps the focus | The same test                                                                                                                                      |
| "Enough"             | "Close" in it                                        | The same, `Escape`, or a click beside it                   | The focus is on "See Plotty in action"                                                                                                       | The same test                                                                                                                                      |

The tests are in [e2e/welcome.spec.ts](../../e2e/welcome.spec.ts). They check the dialog with `expectAccessible` in Paper and in Neon, at 320 pixels wide, before and after an answer. A chosen button also differs by the words below it. The slides are checked with it too, each at 1300 and at 320 pixels, where the words stand above the picture and the buttons stay in sight. The small words in a picture can't be read there, and the caption says what matters. Pictures: [1300 pixels](pictures/welcome-slides-1300.png), [320 pixels](pictures/welcome-slides-320.png). The [plan](https://github.com/trebizondoculpepper/plotty2/issues/912#issuecomment-8287875568) is on the ticket. No screen reader, speech input, touch screen or browser zoom was tried.

## Diagnostics in System settings

> Does Plotty send anything about itself? Turn it on, and off again.

### Actions

| Spoken intent            | Target                                                                          | Path                                                                | Spoken result                                                                                              | How it is shown                                                                 |
| ------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| "Does it send anything?" | The switch "Send diagnostics to Sentry" in the region "Privacy and diagnostics" | The menu or the search, then `Tab`                                  | Its name, that it is a switch and off. Its description says what is sent and that the story is never in it | "nothing is sent until the author allows it, whatever is kept"                  |
| "What exactly?"          | The headings and the list below the switch                                      | Arrow keys or `Page Down` from the switch, scrolling, or by heading | The words there. It adds no stop for `Tab`                                                                 | "privacy is explained where the search leads, for the keys and a narrow window" |
| "Send them", "Stop"      | The same switch                                                                 | `Space`, a click or a tap                                           | "On" or "off"                                                                                              | "turned off, it stops at once, and later tells nothing of what was before"      |
| "Send them again"        | The same switch, after it was turned off                                        | The same                                                            | "On", and then "Reports start again when you refresh the page or next open Plotty."                        | The same test                                                                   |

The tests are in [e2e/reports.spec.ts](../../e2e/reports.spec.ts), and one of them checks the open window with `expectAccessible`. No screen reader, speech input, touch screen or browser zoom was tried.

## The link to the source code

| Spoken intent     | Target                                                    | Path                                        | Spoken result                                         | How it is shown |
| ----------------- | --------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------- | --------------- |
| "Show the source" | The link "Source code (opens in a new tab)" in the footer | `Tab` to the end of the page, then `Return` | The other page. The story is as it was in its own tab | Test            |

[The test](../../e2e/page.spec.ts) goes there with `Tab` alone at 320 pixels, where the link is the last stop. It looks at the contrast, the ring of the focus and the size, at least 24 pixels, in every skin. No screen reader, speech input or real touch screen was tried.

## Notices and errors

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/534#issuecomment-8248575612) is on the ticket, and [Telling what happened](../spec/common-rules.md#telling-what-happened) has the rules.

| Spoken intent                     | Target                                                                                       | Path                                        | Spoken result                                                                                                                                           | How it is shown                                                                        |
| --------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| "What happened?"                  | The region "Messages"                                                                        | `Tab`, or a screen reader’s list of regions | A notice when the author pauses, an error at once. The focus stays where it was                                                                         | [e2e/messages.spec.ts](../../e2e/messages.spec.ts)                                     |
| "Close it"                        | "Close message", or "OK" in an error. With two of them, each name ends with what it is about | `Return`, a click or a tap                  | The focus goes to the next message, or back to where it came from                                                                                       | The same                                                                               |
| "Try again"                       | The button in the error                                                                      | The same                                    | The file is announced, or the error again                                                                                                               | The same                                                                               |
| "What was wrong in the file?"     | "Show details"                                                                               | The same                                    | "expanded", and the list "What wasn’t right"                                                                                                            | [e2e/files.spec.ts](../../e2e/files.spec.ts)                                           |
| "What are the technical details?" | "Technical details" in an error, a warning about autosave, and a part that can’t be shown    | `Return`, a click, a tap or the name        | "expanded". The field "Text of the technical details" can be read with the arrow keys. The error isn’t said again                                       | [e2e/technicalDetails.spec.ts](../../e2e/technicalDetails.spec.ts), also at 320 pixels |
| "Copy them"                       | "Copy details"                                                                               | The same                                    | "Copied." If the browser refuses, the focus is in the field with everything selected, and it says how to copy it                                        | The same                                                                               |
| "Report it"                       | "Report this bug" beside "Technical details", on the published page                          | The same                                    | "expanded". The field "Text of the report" can be read with the arrow keys                                                                              | [e2e/sendReport.spec.ts](../../e2e/sendReport.spec.ts), also at 320 pixels             |
| "Send it", "Cancel"               | "Send report", "Cancel the report"                                                           | The same                                    | "Sending…", then whether it was sent. The focus goes to "Report this bug" once it was sent or cancelled, and stays on "Send report" when it wasn’t sent | The same                                                                               |

- **2.2.1 Timing adjustable:** an error has no time. A notice stays for 8 seconds, and as long as the pointer or the focus is on it. What it says can be found elsewhere.
- **2.4.11 Focus not obscured:** the end of the page can be scrolled out from under the messages, and what gets the focus scrolls clear of them. The room at the end is as high as the messages are, and the test looks at the last thing on the page with two errors at 320 pixels. In a dialog they stand below its buttons.
- **1.4.10 Reflow and 1.4.3 Contrast:** two messages at 320 pixels, in every skin.
- **Unverified:** no screen reader was tried, so whether each one reads a notice without fail isn't known.

## The reminder to save

The plan is on [#734](https://github.com/trebizondoculpepper/plotty2/issues/734#issuecomment-8273667792). The tests are in [e2e/saveReminder.spec.ts](../../e2e/saveReminder.spec.ts).

| What was checked                                                  | How                                                                 | Result                                                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| It takes no focus and is in a live region that waits for a pause  | Test, while writing in Text                                         | Pass. The focus stays in the text. What a screen reader says: unverified |
| "Download story" and "OK" with the keys, and the focus afterwards | Test                                                                | Pass. After "OK" the focus is in the text again                          |
| It waits for a dialog to close                                    | Test                                                                | Pass                                                                     |
| It doesn't go by itself                                           | Test, a minute and an Undo later                                    | Pass                                                                     |
| "Remind me to save" in System settings, and from the search       | Test, with `Space`                                                  | Pass. The search puts the focus on it                                    |
| Contrast, names and the size of targets                           | `expectAccessible` in every skin at 320 pixels, and of the settings | Pass                                                                     |
| Speech input, touch, browser zoom                                 | –                                                                   | Unverified                                                               |

## The icon of the tab

It is a picture beside the title of the page, which says the same in words, so no action needs it. I looked at it at 16 and 32 pixels on a pale, a white and a dark ground, where its outline or the white behind it keeps it apart. [The test](../../e2e/page.spec.ts) shows that it loads, from an address that is relative to the page. It wasn't looked at in the tabs of other browsers, or in a mode of high contrast.

## History

What was done and what came of saving can be looked up at any time, so nobody has to catch a message as it passes.

| Spoken intent                         | Target                             | Path                                              | Spoken result                                                                                                                                                                 | How it is shown          |
| ------------------------------------- | ---------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| "Open History"                        | The item "History" in "Menu"       | `End` in the menu, then `Return`. Also the search | The window, with the focus on the last autosave that worked                                                                                                                   | Test                     |
| "Show older"                          | The button "Show older"            | `Tab`, then `Return`                              | The focus is on the first of the older entries                                                                                                                                | Test                     |
| "Close"                               | The button "Close"                 | `Tab`, then `Return`, or `Escape`                 | The focus is on "Menu" again                                                                                                                                                  | Test                     |
| "What does Undo do now?"              | "Undo" in "Menu"                   | `Return` on "Menu"                                | "Undo", then "Takes back: An idea was added."                                                                                                                                 | Test                     |
| "Not every step of Undo is kept"      | A message above every view         | It is said by itself. `Tab` to its buttons        | "Try again", "Download story" and "Hide details". After "Try again" it says "It still can’t be kept.", or goes                                                                | Test                     |
| "2 steps from before can’t be undone" | A message when the story opens     | It is said by itself. `Return` on "OK"            | It goes, and the focus is on the tab of the view. History has the same words                                                                                                  | Test                     |
| "What was undone?"                    | An entry in the list               | Reading on                                        | "An idea was added. Undone."                                                                                                                                                  | Test                     |
| "What went wrong before?"             | The row of an error in the list    | Reading on. `Tab` to its buttons                  | "Technical details: A story couldn’t be opened from a file, " and its time, so each can be named. They do the same as in the [error itself](#notices-and-errors)              | Test, also at 320 pixels |
| "What did that picture cost?"         | The entry of a request in the list | Reading on                                        | "Request for a picture: Succeeded. Attempt 3. Model: … Cost: $0.0375." What isn’t known is said as "unknown". Nothing makes a request yet, so the test puts the entries there | Test, also at 320 pixels |

[The test of the messages about Undo](../../e2e/keptUndo.spec.ts) goes to their buttons with `Tab` and presses `Return`. "Try again" keeps the focus while nothing changes. When a message goes, the focus is on the tab of the view.

[The test](../../e2e/history.spec.ts) does the rest with keys at 320 pixels, where nothing is wider than the page, and looks at names, contrast and sizes in every skin. Each outcome is in words, and none in colour alone. New entries aren't announced. No screen reader, speech input or real touch screen was tried.

## Several Inspectors

> Open two scenes and a chapter, change one of them, and close them one after another.

| Spoken intent                   | Target                                                                                                               | Path                                       | Spoken result                                                                          | How it is shown |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------- | --------------- |
| "Open The ball beside this one" | The scene, wherever it shows                                                                                         | `Return`, or "Scene Inspector" in its menu | The focus is on "Title" in the region "Scene Inspector: Chapter 1, Scene 2 — The ball" | Test            |
| "Open The storm", a chapter     | "Chapter Inspector" in its menu                                                                                      | `Return`, a click or a tap                 | The focus is on "Title" in the region "Chapter Inspector: Chapter 2 — The storm"       | Test            |
| "Go back to the first"          | The same scene again                                                                                                 | `Return` on it, or `Tab` through the page  | The focus is on "Title" of the one that is open already                                | Test            |
| "Close The ball"                | "Close Scene Inspector: Chapter 1, Scene 2 — The ball". With one of its kind it is only "Close Scene Inspector"      | `Escape` inside it, or `Return` on "×"     | The focus is where it was opened from. The others stay                                 | Test            |
| "Close them all"                | –                                                                                                                    | `Escape` in the page, once for each        | The one that was opened last closes first                                              | Test            |
| "Which notes are these?"        | The regions "Notes", "Tags of this scene" and the like. With several Inspectors open each ends with what it is about | –                                          | "Notes: Chapter 2 — The storm"                                                         | Test            |
| "Take the newer notes"          | "Use the newer notes" in the alert that the notes changed somewhere else                                             | `Tab`, then `Return`                       | The alert goes, and the focus is on "Title"                                            | Test            |

[The tests](../../e2e/inspectors.spec.ts) open and close them with keys, and look at three open windows with `expectAccessible` in every skin. At 320 pixels they take turns [below the page](#inspectors-in-a-narrow-window), and nothing makes the page wider. In a wide window those that float can cover each other. The one with the focus lies on top, so the focus is never covered by another window.

| Criterion                 | Result     | Evidence                                                                                                                                            |
| ------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.3 Contrast            | Pass       | `expectAccessible` with two scenes and a chapter open, and with the question about unsaved changes, in every skin                                   |
| 2.1.2 No keyboard trap    | Pass       | The Chapter Inspector no longer keeps the focus. A test goes from it to a scene, another view and back                                              |
| 2.4.3 Focus order         | Unverified | Where the focus goes after opening and closing is tested. The windows come after the view in the order of `Tab`, which nobody judged with many open |
| 2.4.11 Focus not obscured | Pass       | The window with the focus lies over the others, by a rule in its styles                                                                             |
| 4.1.2 Name, role, value   | Pass       | Each window is a region with a name of its own, and the tests find every button by its name                                                         |

No screen reader, speech input, real touch screen or browser zoom was tried.

## Two Inspectors on one thing

The plan is on [#726](https://github.com/trebizondoculpepper/plotty2/issues/726).

> Open another Inspector. Let it float. Précis. "The mill stands still." Close it.

| Spoken intent                   | Target                                                                        | Path                                          | Spoken result                                                                                                 | How it is shown             |
| ------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------- |
| "Open another one"              | "Open another Inspector" in its [options](#docks-for-inspectors)              | The arrow keys and `Return`, a click or a tap | The focus is on the first field of the new one, in the region "Scene Inspector: Chapter 1, Scene 1 — Ash (2)" | Test, with keys and a click |
| "Which of the two?"             | The regions, the tabs and the names of the buttons, which end with the number | Reading                                       | "Close Scene Inspector: Chapter 1, Scene 1 — Ash (1)"                                                         | Test                        |
| "Write here while I read there" | The same field in either                                                      | `Tab`, a click or a tap                       | The other has the same words. Its focus, its caret and the line in it stay                                    | Test                        |
| "Undo"                          | The keys in either, or "Undo" in the menu                                     | `Cmd`+`Z`                                     | The last change goes, whichever it was made in. The focus stays                                               | Test                        |
| "Close this one"                | "×" with the number in its name                                               | `Escape` inside it, or `Return` on "×"        | The focus is on the options that it was opened from. The other keeps everything                               | Test                        |

| Criterion                                                        | Result     | Evidence                                                                                            |
| ---------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| 1.4.1 Use of colour                                              | Pass       | They are told apart by a number in words                                                            |
| 1.4.10 Reflow                                                    | Pass       | At 320 pixels they take turns below the page, in a test with `expectAccessible`                     |
| 2.1.1 Keyboard                                                   | Pass       | Opening, writing, undoing and closing are done with keys in the tests                               |
| 2.4.3 Focus order                                                | Pass       | Into the new one, and back to the options of the first                                              |
| 3.2.2 On input                                                   | Pass       | Typing in one moves neither the focus nor the caret of the other                                    |
| 4.1.2 Name, role, value                                          | Pass       | `expectAccessible` with two on one scene, docked and floating                                       |
| The line that is read stays, in Safari                           | Unverified | In the Inspector, the browser keeps it when something above it gets longer. Only Chromium was tried |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                              |

The tests are in [e2e/secondInspector.spec.ts](../../e2e/secondInspector.spec.ts).

## Docks for Inspectors

> Open two scenes, look at the one behind, move it to the left, and close both.

| Spoken intent               | Target                                                                                                                       | Path                                                                         | Spoken result                                                                                                             | How it is shown |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------- |
| "Show Ash"                  | The tab "Ash" in the tab list "Inspectors on the right"                                                                      | `Tab` to the list, then the arrow keys, a click or a tap                     | The tab is selected, and "Scene Inspector: …" is its panel                                                                | Test            |
| "Which Ash?"                | The tabs "Ash Chapter 1, Scene 1" and "Ash Tag"                                                                              | Reading, or the arrow keys                                                   | Each has a name of its own                                                                                                | Test            |
| "What else is open?"        | The same tab list, which scrolls when there are more than fit                                                                | The arrow keys, `Home` and `End`, or a click or a tap on the tab at the edge | The next one is selected and in sight, with a part of the one after it                                                    | Test            |
| "What can I do with it?"    | "Inspector options: Scene Inspector". With several of its kind it says which, as "Scene Inspector: Chapter 1, Scene 1 — Ash" | `Return` or the arrow down, a click or a tap                                 | A menu whose name is the whole title. `Escape` closes only that, and the focus is on the button                           | Test            |
| "Move it to the left"       | "Dock left" in its options                                                                                                   | The arrow keys and `Return`, a click or a tap                                | "Scene Inspector is at the left now." The focus is on the button of the options                                           | Test            |
| "Let it float"              | "Float" in its options                                                                                                       | The same                                                                     | "Scene Inspector floats now." The focus is on the same button                                                             | Test            |
| "Put it at the left"        | "Dock left" in its options                                                                                                   | The same                                                                     | "Scene Inspector is at the left now." The focus is on the same button                                                     | Test            |
| "Move it", "Make it bigger" | Its title, which is a button while it floats, and "Size of Scene Inspector"                                                  | The arrow keys, or dragging                                                  | It moves by 20 pixels, and stays within reach                                                                             | Test            |
| "Close it"                  | "Close Scene Inspector"                                                                                                      | `Escape` inside it, or `Return` on "×"                                       | The page has its whole width again                                                                                        | Test            |
| "Where is it now?"          | The group "Position" in the same menu                                                                                        | Reading, or the arrow keys                                                   | "Dock left", "Dock right" and "Float" are radio items, and one of them is checked. Below 760 pixels the group isn’t there | Test            |

Docks are the landmark "Inspectors". The menu is the same for Inspectors of every kind and for the Jotter, which [windowPositions.spec.ts](../../e2e/windowPositions.spec.ts) checks for each of the five: the order, the checked place, the words that are said, the focus, the keys alone, axe, and 320 pixels (#907). One that is alone in its dock is a region, and one that shares it is the panel of its tab. [The tests](../../e2e/inspectors.spec.ts) check this with `expectAccessible`, on both sides and in every skin. Moving to the other side needs no dragging, and nothing about it moves on the screen but the page making room.

A title that is too long for two lines is cut in the middle, and only for the eye: a screen reader has the whole of it, and the menu shows it. [The tests of the options](../../e2e/inspectorOptions.spec.ts) use two titles that differ only at the end, at 1400 and 320 pixels, and open the menu in every skin. They also go through all skins at one width, and check in each that the end of the long title can be read, that the short one is whole, and that the full name is there.

| Criterion                | Result     | Evidence                                                                                                                                                                |
| ------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.10 Reflow            | Pass       | At 320 pixels they are [below the page](#inspectors-in-a-narrow-window), and nothing makes the page wider. Between the docks the page is never narrower than 440 pixels |
| 2.1.1 Keyboard           | Pass       | Opening, choosing a tab, moving and closing are done with keys in the tests                                                                                             |
| 2.4.3 Focus order        | Unverified | The docks come after the page in the order of `Tab`, also the one at the left. Nobody judged this with a screen reader                                                  |
| 2.5.7 Dragging movements | Pass       | Changing sides, floating and docking are items of a menu, and the arrow keys move and size one that floats                                                              |
| 4.1.3 Status messages    | Pass       | What came of each item is said, in tests. Nobody heard it with a screen reader                                                                                          |
| 4.1.2 Name, role, value  | Pass       | `expectAccessible` with one, with several, and on both sides                                                                                                            |

No screen reader, speech input, real touch screen or browser zoom was tried.

## Inspectors in a narrow window

> On a small screen, open two scenes, put them aside to see the page, and go on where you were.

| Spoken intent        | Target                                                   | Path                                          | Spoken result                                                                    | How it is shown |
| -------------------- | -------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------- | --------------- |
| "Show Ash"           | The tab "Ash" in the tab list "Inspectors at the bottom" | The arrow keys, a click or a tap              | The tab is selected                                                              | Test            |
| "Put it aside"       | "Collapse" in its [options](#docks-for-inspectors)       | The arrow keys and `Return`, a click or a tap | "Scene Inspector is collapsed." The focus is on the button of the options        | Test            |
| "What is put aside?" | The same region, whose name says what it is about        | Reading                                       | "Scene Inspector: Chapter 1, Scene 1 — Ash", "and 1 more"                        | Test            |
| "Go on with it"      | "Expand" in its options, or its scene                    | The same                                      | "Scene Inspector is open again." After opening the scene the focus is on "Title" | Test            |

[The tests](../../e2e/narrowInspectors.spec.ts) do this at 320 × 640 pixels, at 320 × 256, which is what a window of 1280 × 1024 has at a zoom of 400%, at 768 × 1024 and at 1100 × 600. They change the width with a draft and the focus inside, as turning a tablet does, and look at both states in every skin.

| Criterion                 | Result     | Evidence                                                                                                                                                                  |
| ------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.4 Orientation         | Pass       | The same Inspectors, drafts and focus after 1100 × 768, 768 × 1024 and back                                                                                               |
| 1.4.3 Contrast            | Pass       | `expectAccessible`, below the page and collapsed, in every skin                                                                                                           |
| 1.4.10 Reflow             | Pass       | At 320 pixels every button in the title is in the window and under no other, and the page is no wider                                                                     |
| 2.4.11 Focus not obscured | Unverified | What gets the focus in the page scrolls clear of the dock, by a test. In a window lower than about 400 pixels the open dock covers the page, until "Collapse" or `Escape` |
| 2.5.8 Target size         | Pass       | `expectAccessible` checks it                                                                                                                                              |
| 4.1.2 Name, role, value   | Pass       | The menu has "Collapse" or "Expand", so it says which of the two it is                                                                                                    |

No screen reader, speech input, real tablet or phone, on-screen keyboard or browser zoom was tried.

## The preview of an illustration

Only a trial build shows it until a service is connected.

> Look at what would be sent for Mara, change it, and cancel.

| Spoken intent            | Target                                               | Path                      | Spoken result                                                       | How it is shown |
| ------------------------ | ---------------------------------------------------- | ------------------------- | ------------------------------------------------------------------- | --------------- |
| "Preview a picture"      | "Preview an illustration…" in the Tag Inspector      | `Tab`, then `Return`      | The focus is on "Text to send" in the dialog "Illustration of Mara" | Test            |
| "Send it to the other"   | "Sent to"                                            | `Tab`, arrow keys         | The line about the charge is announced                              | Test            |
| "Leave Mara out"         | "Mara" in "Who and what is in it"                    | `Space`, a click or a tap | It isn't ticked, and the words and pictures of Mara are gone        | Test            |
| "Send the old one along" | "old, one leg missing" in "Pictures of Mara to send" | The same                  | It is ticked, and "It would send words and 1 picture." is announced | Test            |
| "Cancel"                 | "Cancel"                                             | `Escape`                  | The focus is back on the button, and the Tag Inspector stays open   | Test            |

[The test](../../e2e/trial/illustrate.spec.ts) does this with keys, at 320 pixels and in every skin. No screen reader, speech input or real touch screen was tried.

## Keeping or discarding a picture

Only a trial build has it until a service is connected.

> Look at the new picture of Mara, say what it shows, and keep it.

| Spoken intent            | Target                   | Path                                   | Spoken result                                                       | How it is shown |
| ------------------------ | ------------------------ | -------------------------------------- | ------------------------------------------------------------------- | --------------- |
| "What does it show?"     | "What the picture shows" | It has the focus when the window opens | The words so far, and that they are to be corrected                 | Test            |
| "Keep it"                | "Keep"                   | `Tab`, then `Return`                   | "The picture is kept with Mara.", with the focus back on the button | Test            |
| "Keep it", without words | "Keep"                   | The same                               | "Say what the picture shows before you keep it."                    | Test            |
| "Throw it away"          | "Discard"                | The same                               | "The picture is discarded."                                         | Test            |
| "Close"                  | –                        | `Escape`                               | "Keep or discard the picture first."                                | Test            |

[The test](../../e2e/trial/illustrate.spec.ts) does this with keys, and at 320 pixels. The image has no text of its own, since the field beside it says what it shows. No screen reader, speech input or real touch screen was tried.

## Looking at pictures

> Tell the two pictures of Mara apart, call the second one "older", and remove the first.

| Spoken intent             | Target                                 | Path                    | Spoken result                                                             | How it is shown |
| ------------------------- | -------------------------------------- | ----------------------- | ------------------------------------------------------------------------- | --------------- |
| "What is the second one?" | The second item of the list "Pictures" | Reading on              | Its name, and what can be seen in it                                      | Test            |
| "Call it older"           | "Name" of "Picture 2"                  | `Tab`, typing, `Return` | The item is called "older"                                                | Test            |
| "Remove the first"        | "Remove" of "Picture 1"                | `Tab`, then `Return`    | "Picture 1 removed. Undo brings it back.", with the focus on the next one | Test            |
| "Remove the last one too" | "Remove" of "older"                    | The same                | The focus is on the heading "Pictures", or on "Words only" for a scene    | Test            |

The images themselves have no text of their own, since the words stand below them. The visible words "Name" and "Remove" begin the names of the field and the button. [The test](../../e2e/pictures.spec.ts) uses keys, and looks at the list at 320 pixels. No screen reader, speech input or real touch screen was tried.

## The picture of a scene

> Let the second picture stand for Ash, and later none.

| Spoken intent         | Target                                            | Path          | Spoken result                                           | How it is shown |
| --------------------- | ------------------------------------------------- | ------------- | ------------------------------------------------------- | --------------- |
| "Take the second one" | "Picture 2" in the group "Picture for this scene" | Arrow keys    | "Picture 2 stands for this scene.", and the focus stays | Test            |
| "What is it?"         | The description of "Picture 2"                    | With its name | What it was made from, or "Without a description"       | Test            |
| "No picture"          | "Words only"                                      | Arrow keys    | "Words only. The pictures stay."                        | Not checked     |

The images themselves have no text of their own, since the description stands beside them. [The test](../../e2e/pictures.spec.ts) uses keys, and looks at the group at 320 pixels in every skin. No screen reader, speech input or real touch screen was tried.

## The pencil after a save

For [#516](https://github.com/trebizondoculpepper/plotty2/issues/516): the icon on the browser's own tab writes its stroke once after an autosave.

| An author wants to … | Finds it by                                          | Does it with | Gets back                                                | Evidence                                     |
| -------------------- | ---------------------------------------------------- | ------------ | -------------------------------------------------------- | -------------------------------------------- |
| "Was that saved?"    | The tab "Setup" and its region "Autosave", as before | Reading      | The words there. The pencil says nothing that they don't | The tests of autosave are unchanged and pass |

| Rule                              | Result | Evidence                                                                      |
| --------------------------------- | ------ | ----------------------------------------------------------------------------- |
| 1.1.1 Non-text content            | Pass   | Nothing depends on the icon. A failure still has its message above every view |
| 2.2.2 Pause, stop, hide           | Pass   | One stroke of less than a second, never in a loop. A test counts the pictures |
| 2.3.1 Three flashes               | Pass   | Nothing flashes: the pencil moves and the line gets longer                    |
| 2.3.3 Animation from interactions | Pass   | With "reduce motion" the icon stays still, in a test                          |

It was tried in Chromium only. Whether the tabs of Safari and Firefox show the movement is unverified. A browser that ignores a new icon keeps the one at rest.

## The forms on GitHub

The plan is on [#550](https://github.com/trebizondoculpepper/plotty2/issues/550).

> Report a bug.

| Spoken intent   | Target                                                                                | Path                                                               | Spoken result                                                                   | How it is shown           |
| --------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ------------------------- |
| "Report a bug"  | The menu item "Report a bug" in the group "Feedback on GitHub", and the two beside it | "☰ Menu", the first letters or the arrow keys, `Return`. Or a tap | Its description says where it leads and that it is public. Then a new tab opens | Test, with keys and a tap |
| "Find feedback" | The search                                                                            | The words, then a click or `Return`                                | The same words, below the name                                                  | Test, with a click        |

| Criterion                                                        | Result     | Evidence                                                                                         |
| ---------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------ |
| 1.4.1 Use of colour                                              | Pass       | An arrow, and not only a colour, says that an item leads away                                    |
| 1.4.3 Contrast                                                   | Pass       | A test opens the menu in every skin and looks at it with axe                                     |
| 1.4.10 Reflow                                                    | Pass       | At 320 by 600 pixels the menu scrolls and the last form is in sight with the focus. In a picture |
| 2.1.1 Keyboard                                                   | Pass       | The test opens all three with keys alone                                                         |
| 2.4.3 Focus order                                                | Pass       | Afterwards the focus is on "☰ Menu", in the tab of Plotty                                       |
| 3.2.5 Change on request                                          | Pass       | The new tab is announced before it opens, to everyone                                            |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried. The forms on GitHub are GitHub's own pages                               |

The tests are in [e2e/menu.spec.ts](../../e2e/menu.spec.ts). They answer in place of GitHub.

## Inspectors across tabs

The plan is on [#614](https://github.com/trebizondoculpepper/plotty2/issues/614).

> Keep the Scene Inspector across tabs. Go to Wheel. Go back to Scenes.

| Spoken intent           | Target                                                     | Path                                          | Spoken result                                                                                                        | How it is shown           |
| ----------------------- | ---------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| "Keep this across tabs" | "Keep across tabs" in its [options](#docks-for-inspectors) | The arrow keys and `Return`, a click or a tap | "“Keep across tabs” is on for Scene Inspector." In the menu it is checked. The focus is on the button of the options | Test, with keys and a tap |
| "Only here again"       | The same item                                              | The same                                      | It is off                                                                                                            | Test                      |
| "Go to Wheel"           | The tab                                                    | As before                                     | The Inspectors of the other tab are gone from the page, also for the keyboard. The focus is on the tab               | Test                      |
| "Go back to Scenes"     | The tab                                                    | As before                                     | They are there again with their place and what isn't saved. The focus stays on the tab                               | Test                      |

| Criterion                                                        | Result     | Evidence                                                                                                              |
| ---------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------- |
| 1.4.1 Use of colour                                              | Pass       | What is checked has a tick. In a picture                                                                              |
| 1.4.3 Contrast                                                   | Pass       | `expectAccessible` with the menu open, in every skin                                                                  |
| 1.4.10 Reflow                                                    | Pass       | At 320 by 640 pixels the options and "×" are beside the title, and the menu is in the window. In a test and a picture |
| 2.1.1 Keyboard                                                   | Pass       | A test turns it on and off with keys alone                                                                            |
| 2.4.3 Focus order                                                | Pass       | The focus is on the options again, or on the tab. A hidden Inspector never has it                                     |
| 2.5.8 Target size                                                | Pass       | At least 24 by 24 pixels, in a test                                                                                   |
| 4.1.2 Name, role, value                                          | Pass       | An item that is checked or not, and whose name stays the same. Checked with axe                                       |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                                                |

The tests are in [e2e/inspectorViews.spec.ts](../../e2e/inspectorViews.spec.ts).

## Inspectors that follow the selection

The plan is on [#615](https://github.com/trebizondoculpepper/plotty2/issues/615).

> Let the Tag Inspector follow. Select Midnight. Hold it there.

| Spoken intent                      | Target                                                     | Path                                          | Spoken result                                                                                                             | How it is shown           |
| ---------------------------------- | ---------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| "Follow what I select"             | "Follow selection" in its [options](#docks-for-inspectors) | The arrow keys and `Return`, a click or a tap | "“Follow selection” is on for Tag Inspector." In the menu it is checked. The focus is on the button of the options        | Test, with keys and a tap |
| "Show that one"                    | A scene, a card, a tag or a chapter, as before             | As before                                     | The Inspector is about it. The focus stays on what was selected, and nothing is said, since that is what the author is on | Test for each kind        |
| "Hold this"                        | The same item                                              | The same                                      | It is off                                                                                                                 | Test                      |
| "Go on", with changes to a chapter | "Save" or "Cancel"                                         | As before                                     | An alert has said that the Inspector stays, and where it goes. The focus is in the title of that chapter then             | Test                      |

| Criterion                                                        | Result     | Evidence                                                                                      |
| ---------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------- |
| 1.4.1 Use of colour                                              | Pass       | What is checked has a tick. In a picture                                                      |
| 1.4.10 Reflow                                                    | Pass       | At 320 by 640 pixels the menu is in the window. In a test and a picture                       |
| 2.1.1 Keyboard                                                   | Pass       | Tests turn it on and off, and select, with keys alone                                         |
| 2.4.3 Focus order                                                | Pass       | The focus never moves by following. After "Save" it is in the next chapter                    |
| 2.5.8 Target size                                                | Pass       | At least 24 by 24 pixels, in a test                                                           |
| 4.1.2 Name, role, value                                          | Pass       | An item that is checked or not, and whose name stays the same. Checked with axe               |
| 4.1.3 Status messages                                            | In part    | The alert about changes is spoken. That another Inspector of the kind stopped following isn't |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                        |

The tests are in [e2e/inspectorFollow.spec.ts](../../e2e/inspectorFollow.spec.ts).

## Where Inspectors open

The plan is on [#617](https://github.com/trebizondoculpepper/plotty2/issues/617).

> Open System settings. Left. Close.

| Spoken intent           | Target                                                                               | Path                                 | Spoken result                                                           | How it is shown           |
| ----------------------- | ------------------------------------------------------------------------------------ | ------------------------------------ | ----------------------------------------------------------------------- | ------------------------- |
| "Let them float"        | The switch "Dock new Inspectors" in System settings, or the same words in the search | `Tab` and `Space`, a click or a tap  | "Off". What it does is its description                                  | Test, with keys and a tap |
| "Open them at the left" | "Left" in the group "Side for new Inspectors"                                        | The arrow keys, a click or a tap     | "Left", chosen                                                          | Test, with keys and a tap |
| "As at first"           | "Restore defaults for Inspectors"                                                    | `Tab` and `Return`, a click or a tap | "New Inspectors are docked at the right." The focus stays on the button | Test, with keys           |

| Criterion                                                        | Result     | Evidence                                                                                  |
| ---------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships                                     | Pass       | A part with a heading, a switch, and a group of two choices with a name. Checked with axe |
| 1.4.3 Contrast                                                   | Pass       | Checked with axe in every skin                                                            |
| 1.4.10 Reflow                                                    | Pass       | At 320 by 640 pixels each control can be scrolled to whole, in a test                     |
| 2.1.1 Keyboard                                                   | Pass       | A test changes each with keys alone                                                       |
| 3.2.2 On input                                                   | Pass       | A choice moves nothing that is open, in a test                                            |
| 4.1.3 Status messages                                            | Pass       | What restoring did is spoken                                                              |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                    |

The tests are in [e2e/inspectorStart.spec.ts](../../e2e/inspectorStart.spec.ts).

## One Inspector at a time

The plan is on [#618](https://github.com/trebizondoculpepper/plotty2/issues/618).

> Open System settings. Allow several Inspectors. Storm. Close the others.

| Spoken intent                         | Target                                                                                    | Path                                 | Spoken result                                                                   | How it is shown           |
| ------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------- | ------------------------- |
| "Only one, please"                    | The switch "Allow several Inspectors" in System settings, or the same words in the search | `Tab` and `Space`, a click or a tap  | "Off". With several open the focus goes to "Which one stays open?" instead      | Test, with keys and a tap |
| "Keep Storm"                          | A choice by kind and name, such as "Chapter: Storm"                                       | The arrow keys, a click or a tap     | The name, chosen, and whether it has changes that aren't saved                  | Test, with keys           |
| "Close the others", "Cancel"          | Buttons by these words, or "Save their changes and close the others"                      | `Tab` and `Return`, a click or a tap | "The others are closed." or "All of them stay open." The focus is on the switch | Test, with keys           |
| "Open Ash", with changes to a chapter | As before                                                                                 | As before                            | The window "Some changes aren’t saved", with the focus on "Keep editing"        | Test                      |

| Criterion                                                        | Result     | Evidence                                                                                        |
| ---------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships                                     | Pass       | The choices are a group with a name. Checked with axe                                           |
| 1.4.10 Reflow                                                    | Pass       | At 320 by 640 pixels all choices and buttons can be scrolled to whole, in a test                |
| 2.1.1 Keyboard                                                   | Pass       | A test chooses, closes and cancels with keys alone                                              |
| 2.4.3 Focus order                                                | Pass       | The focus is on the question, then on the switch. What opens in the Inspector gets it as before |
| 3.3.4 Error prevention                                           | Pass       | Nothing with changes closes before the author chose what becomes of them                        |
| 4.1.3 Status messages                                            | Pass       | What happened is spoken                                                                         |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                          |

The tests are in [e2e/singleInspector.spec.ts](../../e2e/singleInspector.spec.ts).

## The bar in a low window

At a zoom of 400% the bar at the top would take half of the window (#825). The [plan](https://github.com/trebizondoculpepper/plotty2/issues/825#issuecomment-8265492276) is on the ticket.

> Read on in the text, and then go to the tab Tags.

| Spoken intent    | Target               | Path                                                | Spoken result                                 |
| ---------------- | -------------------- | --------------------------------------------------- | --------------------------------------------- |
| "Read on"        | The page             | Scrolling, or `Tab` through it                      | What has the focus. The bar is never over it  |
| "Go to the tabs" | The tab of this view | `Shift`+`Tab`, `Home`, scrolling up or its own name | "Text, tab, selected". The bar is whole again |
| "Open Tags"      | The tab "Tags"       | The arrow keys, a click or a tap                    | "Tags, tab, selected". The bar stays in sight |

[The tests](../../e2e/lowWindow.spec.ts) go through Tags, Text, Ideas and Setup at 320 × 256 with `Tab` and back with `Shift`+`Tab`, and compare each control with the bar. The same test found controls under the bar before the change. They also check both sides of 400 pixels.

| Criterion                               | Result     | Evidence                                                                                                                         |
| --------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 2.1.1 Keyboard                          | Pass       | The bar scrolls into sight as one of its tabs gets the focus, and stays as the arrow keys open views                             |
| 2.4.3 Focus order                       | Pass       | The order is the same at every height                                                                                            |
| 2.4.11 Focus not obscured               | Pass       | By the bar, in the four views above. The open dock below the page is another matter, see [above](#inspectors-in-a-narrow-window) |
| 1.4.10 Reflow                           | Unverified | 320 × 256 stands for a zoom of 400%. The zoom of a browser itself wasn't tried                                                   |
| Screen reader, speech input, real phone | Unverified | None of them was tried                                                                                                           |

## Tips for the signs of an Inspector

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/888#issuecomment-8278554664) is on the ticket.

> What are the three dots? And the cross? Close it.

| Spoken intent              | Target                                                 | Path                        | Spoken result                                                                        | How it is shown               |
| -------------------------- | ------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------ | ----------------------------- |
| "What are the three dots?" | "Inspector options: …", with the name of the Inspector | `Tab`, or the pointer on it | The name, as before. The tip "Inspector options" is only seen                        | Test, with keys and the mouse |
| "What is the cross?"       | "Close …", with the same name                          | `Tab`, or the pointer on it | The name, as before. The tip "Close" is only seen                                    | Test, with keys and the mouse |
| "Take that tip away"       | –                                                      | `Escape`                    | Nothing. The Inspector stays, and the focus too. `Escape` again closes the Inspector | Test, with keys               |

![An Inspector docked at the right. The focus is on the cross, and below it stands “Close” in a small box.](pictures/inspector-tip-close.png)

![A window 320 pixels wide with a collapsed Inspector at the bottom. The focus is on the three dots, and above them stands “Inspector options”.](pictures/inspector-tip-320.png)

| Criterion                                                        | Result     | Evidence                                                                                                                   |
| ---------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1.4.3 Contrast                                                   | Pass       | The colours of text on the page, which every skin has. Checked with axe in the skin that Plotty starts with                |
| 1.4.10 Reflow                                                    | Pass       | At 320 by 800 pixels the tip is whole inside the window, in a test                                                         |
| 1.4.13 Content on hover or focus                                 | Pass       | It can be closed with `Escape`, pointed at, and stays. Tested docked at the left, right and bottom, floating and collapsed |
| 2.1.1 Keyboard                                                   | Pass       | The focus shows the tip at once, in the same test                                                                          |
| 4.1.2 Name, role, value                                          | Pass       | The names are as before, and no description repeats them                                                                   |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried. A tap in an emulated touch window shows no tip                                                     |

The tests are in [e2e/inspectorTips.spec.ts](../../e2e/inspectorTips.spec.ts).

## A story that went on in two tabs

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/812#issuecomment-8278861336) is on the ticket.

> Save the story. Close message. Open story.

| Spoken intent                               | Target                    | Path                                   | Spoken result                                                                                                   | How it is shown |
| ------------------------------------------- | ------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------- |
| "Save the story", in the tab that is behind | –                         | `Cmd`+`S`, or "Save story" in the menu | "“Ash” changed in another tab too. Your changes here are kept as a story of their own. Both are in My Stories." | Test, with keys |
| "Close message"                             | The button with this name | `Tab` and `Return`, a click or a tap   | The message goes. The focus goes back to where it was                                                           | Test, with keys |

| Criterion                                                        | Result     | Evidence                                                       |
| ---------------------------------------------------------------- | ---------- | -------------------------------------------------------------- |
| 1.4.10 Reflow                                                    | Pass       | The message is checked in a window 320 by 640 pixels, with axe |
| 2.2.1 Timing                                                     | Pass       | As for every notice. What it says is in History too            |
| 4.1.3 Status messages                                            | Pass       | It is a status like every notice, and takes no focus           |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                         |

The test is in [e2e/myStories.spec.ts](../../e2e/myStories.spec.ts).

## When no earlier state can be kept

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/808#issuecomment-8279237021) is on the ticket. Keeping the states needs nothing of the author, and nothing is said about it. Only the failure shows.

> Try again. Download story. Hide details.

| Spoken intent             | Target                               | Path                                 | Spoken result                                                                                                    | How it is shown           |
| ------------------------- | ------------------------------------ | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ------------------------- |
| It fails while I write    | An alert above every view            | None                                 | "No earlier state could be kept.", why, and that the story itself is kept. The tab "Setup" has it as description | Test                      |
| "Try again"               | The button with this name            | `Tab` and `Return`, a click or a tap | The warning stays, or it goes and the focus is on the tab of the open view                                       | Test of both, with keys   |
| "How long are they kept?" | "Earlier states." in System settings | Reading                              | The paragraph                                                                                                    | Read in the page, no test |

| Criterion                                                        | Result     | Evidence                                           |
| ---------------------------------------------------------------- | ---------- | -------------------------------------------------- |
| 1.4.10 Reflow                                                    | Pass       | Checked at 320 by 1000 pixels, with axe            |
| 2.1.1 Keyboard                                                   | Pass       | "Try again" is reached and pressed with keys alone |
| 4.1.3 Status messages                                            | Pass       | It is an alert, once, and takes no focus           |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                             |

The test is in [e2e/earlierStates.spec.ts](../../e2e/earlierStates.spec.ts).

## A file whose title is there already

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/807#issuecomment-8279559988) is on the ticket.

> Keep both. Save as a new version. Upload. Cancel.

| Spoken intent           | Target                                                 | Path                                 | Spoken result                                                                                    | How it is shown                           |
| ----------------------- | ------------------------------------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| "Upload story"          | The dialog, called "“Cinder” is already in My Stories" | By itself, after the file was chosen | The title, and "Keep both", which has the focus, with the title that the story gets              | Test with keys                            |
| "Save as a new version" | The radio button with this name                        | `↓`, a click or a tap                | The name, and that it is chosen                                                                  | Test with keys                            |
| "The older one"         | A group of radio buttons, one for each story           | `Tab`, then the arrow keys           | Title, time of the change and state. Without a choice: "Choose first which story it belongs to." | Test                                      |
| "Upload"                | The button with this name                              | `Tab` and `Return`                   | The notice says what happened. The focus is on "Menu" again                                      | Test with keys                            |
| It can't be done        | An alert in the dialog                                 | By itself                            | "Nothing was replaced.", and why. The focus stays on "Upload"                                    | Test of a full browser and of another tab |
| "Cancel"                | The button with this name, or `Escape`                 | `Tab` and `Return`, or `Escape`      | The dialog goes, and the focus is where it was                                                   | Test with `Escape`                        |

| Criterion                                                        | Result     | Evidence                                                                  |
| ---------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------- |
| 1.4.10 Reflow                                                    | Pass       | The dialog with both groups was checked at 320 by 1000 pixels, with axe   |
| 2.1.1 Keyboard                                                   | Pass       | Both choices were made with the keys alone                                |
| 2.4.3 Focus order                                                | Pass       | It begins on the first choice, and goes back to "Menu"                    |
| 4.1.3 Status messages                                            | Pass       | The missing choice is a status, the failure an alert, the result a notice |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                    |

The tests are in [e2e/uploadConflict.spec.ts](../../e2e/uploadConflict.spec.ts).

What was mended since has [a plan of its own](https://github.com/trebizondoculpepper/plotty2/issues/903#issuecomment-8281355620): a story that only Redo leads to is named in the question about unfinished things. The focus is on "Cancel" there, and comes back to "Upload". It was tested with the keys alone and with axe, and not with a screen reader.

## Versions of a story

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/809#issuecomment-8279821715) is on the ticket.

> Versions. Look at. Restore this version. Cancel. Delete.

| Spoken intent                      | Target                                                               | Path                                  | Spoken result                                                                                               | How it is shown                           |
| ---------------------------------- | -------------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| "Show its versions"                | "Versions", in the "⋮" of the book                                   | `Tab` and `Return`                    | "Versions of “Cinder”", and the first "Look at" with its state                                              | Test with keys                            |
| "Look at the one from two o’clock" | "Look at", whose name goes on with how the state came to be and when | `Tab` and `Return`                    | The title and the state, with the focus on "Cancel"                                                         | Test with keys                            |
| "Restore this version"             | The button with this name                                            | `Tab` and `Return`                    | The notice says from when it is. The focus is on "Menu"                                                     | Test with keys                            |
| It can't be done                   | An alert in the window                                               | By itself                             | "Nothing was changed.", and why. The focus stays on the button                                              | Test of a full browser and of another tab |
| "Cancel"                           | The button with this name, or `Escape`                               | `Return`, or `Escape`                 | The list, with the focus on the "Look at" from before                                                       | Test with keys                            |
| "Delete that one"                  | "Delete", whose name goes on with the state                          | `Return` twice. `Escape` calls it off | It asks with the state in words, then says "Deleted: …". The focus goes to the one beside it, or to "Close" | Test with keys                            |

| Criterion                                                        | Result     | Evidence                                                                                                       |
| ---------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships                                     | Pass       | The story has a heading for each chapter and each scene, and the list is a list                                |
| 1.4.10 Reflow                                                    | Pass       | List and preview were checked at 320 by 1000 pixels, with axe. "Restore this version" stays in sight           |
| 2.1.1 Keyboard                                                   | Pass       | Looking, restoring and deleting were done with the keys alone                                                  |
| 2.4.3 Focus order                                                | Pass       | The first "Look at" has the focus as soon as the list is there. It goes back to where it was after each window |
| 2.4.6 Headings and labels                                        | Pass       | No two buttons in the list have the same name                                                                  |
| 4.1.3 Status messages                                            | Pass       | Deleting is a status, the failure an alert, the result a notice                                                |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                                         |

The tests are in [e2e/versions.spec.ts](../../e2e/versions.spec.ts).

## Trash

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/810#issuecomment-8280108192) is on the ticket.

> Move to Trash. Undo. Trash. Restore. Empty Trash. Cancel.

| Spoken intent                | Target                                                             | Path                         | Spoken result                                                                                                                                                          | How it is shown    |
| ---------------------------- | ------------------------------------------------------------------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| "Throw Cinder away"          | "Move to Trash", in the "⋮" of the book                            | `Tab` and `Return`           | "Moved “Cinder” to Trash." The focus is on the next book, or on the heading                                                                                            | Test with keys     |
| "No, undo that"              | "Undo", whose name goes on with what was said                      | `Return`                     | "Restored “Cinder”.", with the focus on the book                                                                                                                       | Test with keys     |
| "All of them"                | "Move all 3 stories to Trash"                                      | `Tab` and `Return`           | "Moved 3 stories to Trash.", with the focus on the heading "My Stories"                                                                                                | Test with a click  |
| "Show the Trash"             | "Trash (2)", below the books                                       | `Tab` and `Return`           | "Trash", with the focus on the first "Restore"                                                                                                                         | Test with keys     |
| "Bring Cinder back"          | "Restore", whose name goes on with the title and when it was moved | `Return`                     | "Restored “Cinder”.", or the number that it got and why. The focus is on the next one, or on "Close"                                                                   | Test with keys     |
| "Empty it"                   | "Empty Trash"                                                      | `Tab` and `Return`           | "Delete 2 stories for good?", with the focus on "Cancel"                                                                                                               | Test with keys     |
| "Cancel"                     | The button with this name, or `Escape`                             | `Return`, or `Escape`        | The list, with the focus on "Empty Trash"                                                                                                                              | Test with keys     |
| "Yes, delete them"           | "Delete 2 stories for good"                                        | `Tab` and `Return`           | "Deleted 2 stories for good.", with the focus on "Close"                                                                                                               | Test with keys     |
| "What happened in this tab?" | An alert above the view                                            | By itself. It takes no focus | "Another tab moved this story to Trash.", with "Restore" and "Download story"                                                                                          | Test with two tabs |
| "Keep it"                    | "Restore" or "Keep it as a story" in that alert                    | `Return`, a click or a tap   | "Keeping the story…", and the focus stays on the button, which is dimmed meanwhile. Then "Restored “Cinder”.", or "It still can’t be kept." with the focus still there | Test with keys     |

| Criterion                                                        | Result     | Evidence                                                                                                                  |
| ---------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1.4.10 Reflow                                                    | Pass       | Trash, the question and the alert of the other tab were checked at 320 by 900 pixels, with axe                            |
| 2.1.1 Keyboard                                                   | Pass       | Moving, taking back, restoring, calling off and emptying were done with the keys alone                                    |
| 2.4.3 Focus order                                                | Pass       | The first "Restore" has the focus as soon as the list is there. It goes to what is next, and back to what opened a window |
| 2.4.6 Headings and labels                                        | Pass       | No two buttons in a list have the same name                                                                               |
| 3.3.4 Error prevention                                           | Pass       | Moving can be taken back. Emptying asks first, with the titles, and begins on "Cancel"                                    |
| 4.1.3 Status messages                                            | Pass       | What was moved and restored is a status, and what another tab did is an alert                                             |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                                                    |

The tests are in [e2e/trash.spec.ts](../../e2e/trash.spec.ts).

## Saving and opening only in the menu

Setup says when the story was saved, and no longer has buttons for it (#896). The [plan](https://github.com/trebizondoculpepper/plotty2/issues/896#issuecomment-8280989319) is on the ticket.

| Spoken intent           | Target                                                             | Path                                     | Spoken result                                                                   |
| ----------------------- | ------------------------------------------------------------------ | ---------------------------------------- | ------------------------------------------------------------------------------- |
| "When was this saved?"  | The region "Last saved" in Setup, with a heading                   | Headings or regions. It holds no control | "You haven’t saved this story yet.", or the time and whether it changed since   |
| "Save this", from Setup | "Save story" in "Menu", as in every view                           | `Tab`, `Return`, a click or a tap        | As before, and the focus is on "Menu" afterwards                                |
| "Where do I save?"      | The messages of the tour "Menu", at the closed button, in any view | Read when they come. "Next", "Finish"    | "“Save story” in this menu keeps the story as it is now…", then "“Open story”…" |

[One test](../../e2e/saveStory.spec.ts) saves from Setup with keys at 320 pixels, and [another](../../e2e/tours.spec.ts) goes through both messages at 320 pixels and opens the menu while the first one shows. `expectAccessible` finds nothing in either. No screen reader or speech input was tried.

![Setup with "Last saved", and the message about "Save story" at the closed menu](pictures/last-saved.png)

## Get Info

The plan is on [#828](https://github.com/trebizondoculpepper/plotty2/issues/828).

> Ash. Scene actions. Get Info. Close Scene info.

| Spoken intent                         | Target                                                | Path                                                                         | Spoken result                                                                                                 | How it is shown           |
| ------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------- |
| "How long is this scene?", or chapter | "Get Info" in its menu                                | The menu key or `Shift`+`F10` and `Return`, a right click, or press and hold | "Scene info: Chapter 1, Scene 1 — Ash", which has the focus. Its figures are a list of names and values       | Test, with keys           |
| "How long is the story?"              | "Get Info" in the search, or in the menu of the title | The search and a choice, or a right click                                    | "Story info: Cinder"                                                                                          | Test, with the pointer    |
| "How much is left to write?"          | The same window                                       | The same                                                                     | "Words, 3. Target, 5 words. Left to write, 2 words." They are in the same list, as words and not as a graphic | Test                      |
| "And this one?"                       | Another scene, with "Follow selection" on             | A click or the keys on the page                                              | The window goes along, and the focus stays on the scene                                                       | Test, with a click        |
| "Why can't I?"                        | "Get Info" with several selected                      | The arrow keys or its first letter                                           | "Get Info", dimmed, "Select one item to get info."                                                            | Test, with keys           |
| "Close it"                            | "Close Scene info", or `Escape`                       | `Tab` and `Return`, a click or a tap                                         | The focus is on the scene, the menu button of the chapter, or the title                                       | Test, with keys and a tap |

| Criterion                                                        | Result     | Evidence                                                                                                                       |
| ---------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1.3.1 Info and relationships                                     | Pass       | A list of names and values with the title as its name. Checked with axe                                                        |
| 1.4.3 Contrast                                                   | Pass       | `expectAccessible` in every skin with one docked, and in Paper also floating. It doesn't measure the dimmed item, which is off |
| 1.4.10 Reflow                                                    | Pass       | At 320 by 700 pixels it is at the bottom, and its figures can be scrolled to, in a test                                        |
| 2.1.1 Keyboard                                                   | Pass       | The tests open and close it with keys. The story has it in the search, since the title can't be reached with `Tab`             |
| 2.4.3 Focus order                                                | Pass       | The focus goes to the window and back to where it was opened from, in a test                                                   |
| 4.1.2 Name, role, value                                          | Pass       | The dimmed item has `aria-disabled`, and its reason is the end of its name, in a test                                          |
| 4.1.3 Status messages                                            | Pass       | The figures are no live region, so writing isn't interrupted                                                                   |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                                                         |

The tests are in [e2e/getInfo.spec.ts](../../e2e/getInfo.spec.ts).

![The figures of a scene in the dock at the right, and those of the story in a window that floats over the page](pictures/get-info-1400.png)

![At 320 pixels the figures of a scene are in the dock at the bottom](pictures/get-info-320.png)

## What a sign does

The [plan](https://github.com/trebizondoculpepper/plotty2/issues/970#issuecomment-8309306718) is on the ticket.

> What does this cross do? And those three dots? Take the words away again.

| Spoken intent           | Target                                                               | Path                                                                                   | Spoken result                                                                                                          | How it is shown                                                       |
| ----------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| "What does this do?"    | Each button with only a sign, such as "Delete Hope", "Menu of Storm" | `Tab` or the arrow keys, the pointer on it, or by touch the word that stands beside it | Its name, once. The tip is hidden from a screen reader. What the name leaves out, such as a colour, is the description | Test over every view and window, with keys. One button with the mouse |
| "Take those words away" | –                                                                    | `Escape`, or go on                                                                     | Nothing. What is open stays open, and `Escape` again closes it                                                         | Test, in a drawer and in an Inspector                                 |
| "Untag it"              | "Untag Fear"                                                         | A tap, where the word "Untag" is to be seen                                            | As before                                                                                                              | Test in an emulated touch window                                      |

![The head of a chapter in Scenes. The focus is on its three dots, and “Menu of Storm” stands below them.](pictures/sign-tip-keys.png)

![The table of Intensity by touch, 320 pixels wide. “Actions” stands beside the three dots, and “Untag” beside the cross.](pictures/sign-words-touch-320.png)

| Criterion                                                        | Result     | Evidence                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.3 Contrast                                                   | Pass       | The tip has the colours of text on the page. The words by touch have those of their button. Checked with axe in the first skin                                                                                                                                                                           |
| 1.4.10 Reflow                                                    | Pass       | At 320 pixels each tip is whole inside the window, in every view, in a Scene Inspector and in a Tag Inspector with a title of 120 letters without a space. By touch the words of six buttons are measured, and for “More” in My Stories only that it is there                                            |
| 1.4.13 Content on hover or focus                                 | Pass       | `Escape` closes only the tip, it can be pointed at, and it stays, also while `Tab` goes on in the same window. A press elsewhere or a menu that opens by key closes it, and one `Escape` then closes that menu. A button that comes to lie under a resting mouse shows none until the mouse moves (#992) |
| 2.1.1 Keyboard                                                   | Pass       | The focus shows each tip at once, in the test over every view                                                                                                                                                                                                                                            |
| 2.5.3 Label in name                                              | Pass       | The same test compares the words with the name                                                                                                                                                                                                                                                           |
| 4.1.2 Name, role, value                                          | Pass       | The names are as before, and no description repeats them                                                                                                                                                                                                                                                 |
| Browser zoom, speech input, a screen reader, a real touch screen | Unverified | None of them was tried                                                                                                                                                                                                                                                                                   |

**A gap:** the zoom buttons of the board in Ideas have the `title` of their package, which the keyboard doesn't show.

The tests are in [e2e/signTips.spec.ts](../../e2e/signTips.spec.ts).
