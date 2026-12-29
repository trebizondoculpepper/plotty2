# Ideas: accessibility

The [plan and evidence](index.md) for [Ideas](../spec/ideas.md): the board, links, promoting, Parked and Used, and the Sketch panel.

## Main journeys

> Create “Midnight”. Connect it to “Slipper”, label the link “deadline” and read its connections.

> What emotions are connected to Cinderella? Promote Cinderella’s kindness repaid to a tag of type Emotion.

Plotty has no assistant of its own. One that works the page finds in each list what the story records, which is the words on the line, the type of the idea, and the tag that it became. Whatever else it says about an idea is its own reading.

## Actions

| Spoken intent                                 | Target                                                                                             | Path                                                                               | Spoken result                                                                                                                | How it is shown                                               |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| "Create Midnight"                             | "New idea", and the choice "Type of the next idea"                                                 | Typing and `Return`                                                                | "Idea added: Midnight."                                                                                                      | Test                                                          |
| "Which Midnight?"                             | The cards, in the region "Board"                                                                   | `Tab`, or a screen reader’s list of buttons                                        | "Midnight, 2 of 2, Event" where the words are there twice                                                                    | Test                                                          |
| "Select it", "and Slipper too"                | The card                                                                                           | `Return` or a click selects it, `Space` adds it. With a finger, "Select several"   | Its state. What can be done is in the region "Selected ideas"                                                                | Test, and [e2e/ideas.spec.ts](../../e2e/ideas.spec.ts)        |
| "Connect it to Slipper, as deadline"          | "Link to…", or "Link 2 cards" for two that are selected                                            | `Return`, a click or a tap, then a list and a field                                | "Linked: Midnight and Slipper". The focus is on the card                                                                     | Test                                                          |
| "Make a new idea from it"                     | "New linked idea…"                                                                                 | The same                                                                           | "Linked idea added: Slipper"                                                                                                 | [e2e/ideaLinks.spec.ts](../../e2e/ideaLinks.spec.ts)          |
| "What is it connected to?"                    | The description of the card, and the region "Links" while it is selected                           | Reading                                                                            | "Linked to 1 idea: Slipper, deadline." In the list also "Event, used. Tag: Kindness repaid, Emotion."                        | Test                                                          |
| "Go there"                                    | "Go to Slipper"                                                                                    | `Return`, a click or a tap                                                         | The card is selected and has the focus, or the idea has it in Parked or Used                                                 | Test                                                          |
| "Change the words", "Delete the link"         | The link in the list, which is named by its words and the other idea                               | `Return`, a click or a tap. `Escape` cancels                                       | "Link saved.", or "Delete this link? The ideas stay. Press again to confirm." and "Link deleted."                            | Test for the question                                         |
| "Put it below Slipper"                        | "Move to…" beside the board or in the menu                                                         | Two lists and "Move". The arrow keys move a card as well, and dragging is an extra | "Midnight, 2 of 2 moved: below Slipper." In Grid "2 of 3, after Midnight, 1 of 2"                                            | Test, in Free and Grid, and by touch                          |
| "Promote it to a tag of type Emotion"         | "Promote to tag" beside the board or in the menu, then "Tag: Kindness repaid" in Used, then "Type" | `Return`, a click or a tap, then the list                                          | "New tag made: Kindness repaid" and "Its type is Unknown." Afterwards the button "Tag: Kindness repaid" says "Type: Emotion" | Test. The idea and its link stay                              |
| "Promote it to a scene", "Add it to The ball" | "Promote to scene", "Add to scene…"                                                                | The same                                                                           | "New unplaced scene made: Slipper", "Added to The ball"                                                                      | Test for the first                                            |
| "Park it", "Bring it back"                    | "Park", and its button in the region "Parked" or "Used"                                            | The same                                                                           | "Fog parked.", "Fog is back on the board." The focus goes to the next one in the list, or to the card                        | Test                                                          |
| "Merge them"                                  | "Merge 2 cards"                                                                                    | The same                                                                           | "2 ideas merged. Undo brings them back."                                                                                     | [e2e/ideas.spec.ts](../../e2e/ideas.spec.ts)                  |
| "Delete it"                                   | "Delete"                                                                                           | The same twice. `Escape` cancels                                                   | "Delete this idea? Press again to confirm.", "Clock deleted. Undo brings it back."                                           | Test                                                          |
| "Tidy up", "Shuffle", "Pair"                  | The buttons above the board                                                                        | The same                                                                           | "3 cards arranged.", or the two ideas and "what connects them?"                                                              | [e2e/ideas.spec.ts](../../e2e/ideas.spec.ts) for what they do |
| "Is anything drawn on it?"                    | The picture in the region "Sketch"                                                                 | Reading                                                                            | "Sketch of Slipper, 2 strokes", or "empty"                                                                                   | Test                                                          |
| "Take back the last stroke", "Clear it"       | "Undo the last stroke", "Clear the sketch"                                                         | `Return`, a click or a tap                                                         | "Last stroke undone. 1 stroke left.", "Sketch cleared."                                                                      | Test for the first                                            |
| "Make the panel wider"                        | "Wider" and "Narrower" at its end                                                                  | The same. The arrow keys on "SKETCH" and dragging do it too                        | Nothing: the width shows                                                                                                     | Test                                                          |

The test is [e2e/ideasByName.spec.ts](../../e2e/ideasByName.spec.ts), where no other is named.

## What needs sight or a pointer

- **Drawing.** A line follows the pointer, and there is no other way to draw one. [WCAG 2.2, 2.1.1](https://www.w3.org/TR/WCAG22/#keyboard) leaves out what depends on the path of a movement.
- **What a drawing shows.** Plotty knows its strokes and not their meaning. The words of the idea are the place to say it.
- **The small map.** It repeats where the cards are. "Go to", the lists and the cards themselves do the same.

## Results

| Criterion                         | Result     | Evidence                                                                                                             |
| --------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------- |
| 1.1.1 Non-text content            | Pass       | A line between cards has its two ideas and its words as a name. A drawing says how much there is, and can’t say what |
| 1.3.1 Info and relationships      | Pass       | Links are in the description of each card, and in a list                                                             |
| 1.4.1 Use of color                | Pass       | Every card says its type                                                                                             |
| 1.4.3 Contrast (minimum)          | Fail       | Cards that the filter by colour leaves out: gap 1. The rest passes `expectAccessible`                                |
| 1.4.10 Reflow                     | Pass       | The test at 320 pixels. The board scrolls by itself                                                                  |
| 2.1.1 Keyboard                    | Pass       | The tests use keys, except for drawing                                                                               |
| 2.4.3 Focus order                 | Pass       | The focus stays on the card after moving and linking, and near an idea that leaves its list                          |
| 2.5.1 Pointer gestures            | Pass       | "Zoom in" and "Zoom out" do what pinching does                                                                       |
| 2.5.7 Dragging movements          | Pass       | "Move to…", "Park", the ways to promote, "Wider" and "Narrower". Drawing is the exception that the criterion allows  |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`, and the names in the tests                                                                       |
| 4.1.3 Status messages             | Pass       | The rows above. The message above the board is now on the page before it has words                                   |
| By voice, or with a screen reader | Unverified | No screen reader, speech input or outside assistant was tried                                                        |

## Gaps

| Gap | What is missing                                               | Ticket |
| --- | ------------------------------------------------------------- | ------ |
| 1   | Faded cards have too little contrast                          | #224   |
| 2   | Mended with #148: "Undo" and "Redo" didn’t say what came back |        |
