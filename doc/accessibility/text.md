# Text: accessibility

The [plan and evidence](index.md) for [Text](../spec/text.md). So far it covers reading only the scenes of a tag. The rest follows in #149.

## Reading only the scenes of a tag

> Read only the slipper's scenes. Next scene. Edit this one. Show the tag over time. Back to the whole story.

### Actions

| Spoken intent                    | Target                                                                            | Path                                                                           | Spoken result                                                                                                                      | How it is shown                  |
| -------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| "Read only the slipper's scenes" | "Read only its scenes" in the region "Tag window", or in the library              | `Return`, a click or a tap                                                     | The window closes, and the focus is on the region "Following a tag": "Only 3 scenes tagged Slipper, in story order"                | Test                             |
| "Next scene"                     | The scenes, each with its title as a heading of level 3 under that of its chapter | The headings of a screen reader and reading on, or `Tab` from "Edit" to "Edit" | The heading says "The ball", and what follows it "Intensity 0, hangs on the wall". That is also the description of "Edit The ball" | Test, and the accessibility tree |
| "Edit this one"                  | "Edit The ball"                                                                   | `Return`, a click or a tap. It always shows, so there is no hovering           | Edit scene opens                                                                                                                   | Test                             |
| "Show the tag over time"         | The tabs "Threads" and "Intensity"                                                | As always                                                                      | The tag is pressed in the region "Tags to show"                                                                                    | Test                             |
| "Back to the whole story"        | "Show the whole story" in the same region, or "Clear filters" at the top          | `Return`, a click or a tap                                                     | "Nothing is filtered now." The focus is on the tab "Text", or on that of the open view                                             | Test                             |
| "Why is there nothing?"          | The region "Following a tag"                                                      | It has the focus after opening                                                 | "No placed scene is tagged Slipper yet."                                                                                           | Test                             |

The tests are [e2e/follow.spec.ts](../../e2e/follow.spec.ts).

### Results

| Criterion                         | Result     | Evidence                                                                                                                  |
| --------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | Chapters and scenes are headings in order, seen in the accessibility tree                                                 |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels, and pictures in Paper and Neon                                                                    |
| 2.1.1 Keyboard                    | Pass       | The test goes there and back with keys                                                                                    |
| 2.4.3 Focus order                 | Pass       | The focus goes to the new line, and to the tab when the line goes                                                         |
| 2.5.3 Label in name               | Pass       | "Edit The ball" begins with the word that shows                                                                           |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, with and without scenes                                                                               |
| 4.1.3 Status messages             | Pass       | The line is a status, so its new number is said when an edit adds or removes a scene. The test looks for the number in it |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                                            |

No gaps were found.
