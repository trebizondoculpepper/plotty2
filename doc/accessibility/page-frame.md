# The page around the views: accessibility

The [plan and evidence](index.md) for [the page around the views](../spec/page-frame.md). So far it covers coming back to a story, the menu, and opening Colours. The rest follows in #148.

## Coming back to the last view

> Open Plotty again. Where am I? Is anything filtered? Clear the filter.

### Actions

| Spoken intent           | Target                                                            | Path                                                  | Spoken result                                                       | How it is shown      |
| ----------------------- | ----------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------- | -------------------- |
| "Where am I?"           | The tab that is selected, in the list of tabs "Views"             | `Tab` reaches the tab of the open view, and no other  | "Ideas, tab, selected". It isn't said by itself: gap 1              | Test                 |
| "Go to the first view"  | The same tabs                                                     | `Home` and the arrow keys, or a click or tap on a tab | The tab that is selected now                                        | Test                 |
| "Is anything filtered?" | A status "Tag filter: scenes tagged Mara (1 of 5); others dimmed" | Reading on from the tabs                              | The words themselves. After opening they aren't said by themselves  | Test, and inspection |
| "Clear the filter"      | "Clear filter" beside it, or "Clear filters" at the top           | `Return`, a click or a tap                            | "Nothing is filtered now." The focus is on the tab of the open view | Test                 |

Nothing new can be clicked or typed, nothing moves, and no colour is new. The focus starts at the top of the page, as before. When the remembered view fails, its place says so in an alert, and the tabs work.

The tests are [e2e/lastView.spec.ts](../../e2e/lastView.spec.ts), and one in [e2e/trial/frame.spec.ts](../../e2e/trial/frame.spec.ts).

### Results

Only the criteria that this touches, of [WCAG 2.2](https://www.w3.org/TR/WCAG22/) at levels A and AA.

| Criterion                         | Result     | Evidence                                                |
| --------------------------------- | ---------- | ------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | The tab is selected, and names its panel                |
| 2.1.1 Keyboard                    | Pass       | The test goes on from the tab that came back, with keys |
| 2.4.2 Page titled                 | Pass       | The title names the story. It doesn't name the view     |
| 3.2.3 Consistent navigation       | Pass       | The tabs keep their order, whichever is open            |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` in the tests                         |
| 4.1.3 Status messages             | Pass       | Clearing a filter says so, in a status                  |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried          |

### Gaps

| Gap | What is missing                                                                                                | Ticket |
| --- | -------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | On opening, nothing says which story and view came back. The title of the page has the story, but not the view | #148   |

## The menu, and opening Colours

> Open the menu. Save the story. Never mind. Clear the filters. Colour this chapter.

### Actions

| Spoken intent           | Target                                                                           | Path                                                              | Spoken result                                                         | How it is shown |
| ----------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------- | --------------- |
| "Open the menu"         | The button "Menu", the last in the top bar                                       | `Return`, `Space` or `↓`, a click or a tap                        | The menu opens on "New story"                                         | Test            |
| "Save the story"        | "Save story" in the menu, beside "New story", "Load story" and "System settings" | The arrow keys, `Home`, `End` or the first letters, then `Return` | What it did as a button. When a window closes, the focus is on "Menu" | Test            |
| "Never mind"            | The open menu                                                                    | `Escape`, or a click beside it                                    | The focus is on "Menu"                                                | Test            |
| "Clear the filters"     | "Clear filters", which is only there while there is something to clear           | `Return`, a click or a tap                                        | "Nothing is filtered now." The focus is on the tab of the open view   | Test            |
| "Colour this scene"     | "Colour of the scene clicked last"                                               | `Return`, a click or a tap                                        | The window Colours takes the focus: "Recolouring: Ash"                | Test            |
| "Colour these chapters" | "Colour" in the group "The chosen chapter" or "The chosen chapters"              | The same                                                          | "Recolouring: Arrival" or "Recolouring: 2 chapters"                   | Test            |
| "Colour these ideas"    | "Colour" in the region "Selected ideas"                                          | The same                                                          | "Recolouring: 1 idea"                                                 | Test            |
| "Close Colours"         | "Close Colours", or `Escape`                                                     | The same                                                          | The focus is on what opened it, or on the tab of the open view        | Test            |

The tests are [e2e/menu.spec.ts](../../e2e/menu.spec.ts), [e2e/colors.spec.ts](../../e2e/colors.spec.ts) and [e2e/tagFilter.spec.ts](../../e2e/tagFilter.spec.ts).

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
