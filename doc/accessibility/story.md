# Setup: accessibility

The [plan and evidence](index.md) for [Setup](../spec/story-page.md), the page about the story as a whole.

## Main journey

> Go to the story. Call it The Ball. Write the synopsis. Which story is this?

## Actions

| Spoken intent                                          | Target                                                                                                               | Path                                                                 | Spoken result                                                                                      | How it is shown                                                            |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| "Go to Setup"                                          | The tab "Setup", the first one                                                                                       | `Home` in the tabs, a click or a tap                                 | "Setup, tab, selected"                                                                             | Test                                                                       |
| "Story settings"                                       | The tab "Setup". With a mouse or a finger also the title at the top: a double click, or "Story settings" in its menu | As above. On the title a double click, a right-click or a long press | "Title of the story", the field, has the focus. `Escape` in the menu gives the focus to the title  | Test                                                                       |
| "Call it The Ball"                                     | The field "Title of the story", with "Title" above it                                                                | Typing                                                               | What is typed. Undo says "The title of the story changed."                                         | Test                                                                       |
| "Write the synopsis"                                   | The field "Synopsis", with the tools of a text                                                                       | Typing, and the keys for bold and so on                              | What is typed. Undo says "The synopsis of the story changed."                                      | Test                                                                       |
| "When did I last download it?", "Is this change safe?" | The regions "Story file" and "Autosave"                                                                              | Reading. "Download story" is a button                                | See [the page around the views](page-frame.md#actions)                                             | See there                                                                  |
| "Which story is this?"                                 | The main heading, at the top of every view, and the title of the page                                                | Reading                                                              | "The Ball", or "Unnamed story"                                                                     | Test                                                                       |
| "What am I changing?"                                  | The heading at the start of the page                                                                                 | Reading                                                              | "Novel — The Ball"                                                                                 | Test                                                                       |
| "Make it a play"                                       | "Play, with acts and scenes" in the group "Kind of story"                                                            | An arrow key, a click or a tap                                       | The choice is checked, and the words change. More is in [The page around the views](page-frame.md) | [e2e/play.spec.ts](../../e2e/play.spec.ts)                                 |
| "How many scenes are unplaced?"                        | The region "In numbers", a list of names with their numbers                                                          | Reading. `Tab` doesn’t stop there                                    | "Unplaced scenes, 2"                                                                               | Test                                                                       |
| "Which chapter is the longest?"                        | The list in the region "Scenes per chapter", or "Scenes per act"                                                     | Reading                                                              | "Arrival, 2 scenes, the most". The bars are hidden from screen readers                             | Test                                                                       |
| "Who is in most scenes?", "Open Mara"                  | The list in the region "Most frequent characters", with a button for each name                                       | Reading, `Tab` and `Return`, a click or a tap                        | "1. Mara, button, 2 scenes". The window of the tag takes the focus                                 | Test                                                                       |
| "Which scene did I choose?"                            | The bar "This view" of another view. Here it isn't, since this page isn't about scenes                               | Another tab                                                          | The name of the scene, as before                                                                   | "the page of the story has no row for a scene, and the scene stays chosen" |
| "What does Plotty send?"                               | The paragraph "Reports." in "Autosave" of System settings                                                            | Reading                                                              | "Plotty sends reports about itself only if “Send diagnostics to Sentry” is on, below."             | [e2e/autosave.spec.ts](../../e2e/autosave.spec.ts)                         |

The test is [e2e/storyPage.spec.ts](../../e2e/storyPage.spec.ts).

## Results

| Criterion                         | Result     | Evidence                                                                                                                             |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1.3.1 Info and relationships      | Pass       | The fields have labels, and the synopsis a heading. Each number belongs to its name in a description list                            |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels, with a very long title                                                                                       |
| 1.4.1 Use of colour               | Pass       | Ranks are numbers, and shared ones are the same number. The largest chapter says so in words                                         |
| 2.1.1 Keyboard                    | Pass       | The test uses keys only. The menu of the title does what the first tab does                                                          |
| 2.4.3 Focus order                 | Pass       | From the tab, `Tab` goes through the rows above the view, and then the title and the synopsis. "Skip to the view" goes there at once |
| 2.5.3 Label in name               | Pass       | "Title of the story" contains "Title"                                                                                                |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` in the tests                                                                                                      |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                                       |

## Gaps

None are known.
