# Search: accessibility

The [plan and evidence](index.md) for [Search](../spec/finding.md#search), which finds anything in the story from any view.

> Search. Cinders. Scenes. Down. Return. Where am I? Escape.

## Actions

| Spoken intent                     | Target                                                               | Path                                                                         | Spoken result                                                                                                  | How it is shown |
| --------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------- |
| "Search for Cinders"              | "Search", a field with a list, first in the top bar                  | `Tab`, `Cmd`+`K` or `Ctrl`+`K` outside a text, a click or a tap. Then typing | A moment after the typing ends: "12 results: 5 in Scenes, 7 in Ideas." Nothing at each key                     | Test            |
| "Only scenes", "Everything again" | "Scenes 5", "All 12" and so on, in the group "Search in"             | `Tab` from the field and `Return`, a click or a tap                          | The button is pressed. "5 results in Scenes."                                                                  | Test            |
| "The next result"                 | The list "Results", in groups with the names of the buttons          | `↓` and `↑`, `Option`+`Home` and `End`. The focus stays in the field         | The title, which text of it, the chapter and the words around the match                                        | Test            |
| "Open it"                         | The active result, or the first                                      | `Return`, a click or a tap                                                   | The field that it leads to has the focus, and says its name. The match is selected in it                       | Test            |
| "Show all in Scenes", "Show more" | The last line of a group that is cut                                 | As a result                                                                  | As for the buttons. The focus stays in the field                                                               | Test            |
| "Clear the search"                | "Clear search"                                                       | `Return`, a click or a tap                                                   | The field is empty and has the focus                                                                           | Test            |
| "What can I do here?"             | "Commands", the last of the groups, with nothing typed               | `Tab` from the field and `Return`, a click or a tap                          | "17 commands." and the list                                                                                    | Test            |
| "Undo", "Export", "Go to Tags"    | The command in the list                                              | As a result                                                                  | What its own button says. A window that opens has the focus, and gives it back to where the author was         | Test            |
| "Change the skin"                 | "Skin", also found by "Neon"                                         | As a result                                                                  | System settings, with the focus on that setting. Nothing is changed yet                                        | Test            |
| "Never mind"                      | Anything in it                                                       | `Escape`                                                                     | The field says that it is closed, and the focus is where it was. If that is gone, it is on the tab of the view | Test            |
| "Show me all notes"               | "Notes" with nothing typed, and "Filter and sort notes…" in its list | As above                                                                     | "12 notes."                                                                                                    | Test            |

When nothing fits, "Nothing found." or "Nothing in Ideas. 7 elsewhere." is said and shown. Undo has nothing to do with it, since searching changes nothing. A command that changes the story is undone like its button. When Undo takes away what had the focus, the focus goes to the tab of the view.

The tests are in [e2e/search.spec.ts](../../e2e/search.spec.ts). One of them presses the arrow keys and `Return` right after the last letter, before the new results show. They go by what was typed (#717).

## Results

| Criterion                         | Result     | Evidence                                                                                                        |
| --------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | The results are a list with named groups. `expectAccessible` in each state                                      |
| 1.4.1 Use of colour               | Pass       | The active result has a bar at its side besides its colour, and a match is said as part of its text             |
| 1.4.3 Contrast                    | Pass       | `expectAccessible` in every skin, with results and an active one                                                |
| 1.4.10 Reflow                     | Pass       | Tests at 390 and 320 pixels: the list is below the field, and nothing is wider than the window                  |
| 2.1.1 Keyboard                    | Pass       | A test goes through all of it with keys alone                                                                   |
| 2.1.4 Character key shortcuts     | Pass       | The shortcut has `Cmd` or `Ctrl`, and leaves texts, menus and dialogs alone                                     |
| 2.4.3 Focus order                 | Pass       | Field, "Clear search", groups. `Escape` goes back to where the author was, and a result to its place            |
| 2.4.11 Focus not obscured         | Pass       | The active result scrolls into sight. The list closes when the focus goes elsewhere                             |
| 2.5.8 Target size                 | Pass       | Everything is at least 34 pixels high and wide                                                                  |
| 3.2.1 On focus                    | Pass       | The field grows and shows its groups. The focus doesn't move, and nothing behind it does                        |
| 4.1.2 Name, role, value           | Pass       | The field says whether it is open, which list it controls and which result is active                            |
| 4.1.3 Status messages             | Pass       | The number of results is a status, once it has been the same for 0.7 seconds                                    |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried. How each reads the groups and the active result isn't known     |
| Touch                             | Unverified | Tests tap in an emulated phone. No real one was tried, so neither was how its keyboard leaves room for the list |

## Gaps

None found besides what is unverified.
