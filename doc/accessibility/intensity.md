# Intensity: accessibility

The [plan and evidence](index.md) for [Intensity](../spec/intensity.md). The list of tags beside the graph is the one of [Threads](threads.md).

## Main journey

> Read Kindness through The Ball. Set its intensity in “Midnight” to minus two and a half. Undo.

The [table](../spec/intensity.md#the-table) is made for this. The graph can be read and changed with the keys as well.

## Actions

| Spoken intent                    | Target                                                                                                                   | Path                                                                      | Spoken result                                                                                               | How it is shown                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| "Show the themes"                | The list "Show", with the number of tags in each type                                                                    | The arrow keys, or the first letters                                      | Its value                                                                                                   | [e2e/intensity.spec.ts](../../e2e/intensity.spec.ts) |
| "Show it as a table"             | "Table" and "Graph" in the group "Layout"                                                                                | `Return`, a click or a tap                                                | Its state                                                                                                   | Test                                                 |
| "Read Kindness through The Ball" | The table "Intensity by scene": a row for each scene in story order, a column for each tag                               | The keys of a screen reader for tables, or `Tab`                          | "Kindness, Midnight, -2.5". 0 is "0", and a scene without the tag has an empty field that says "not tagged" | Test with -3, 0 and no tag                           |
| "Set it to minus two and a half" | The field "Kindness, Midnight". Where a title is there twice, its place follows: "Kindness, The ball, 2 of 2 in Arrival" | Typing and `Return`. `Escape` cancels                                     | "Kindness in Midnight: intensity -2.5.", or the alert "From -5 to 5, in steps of 0.5."                      | Test, with 7, a word and an empty field too          |
| "Undo"                           | "Undo" at the top                                                                                                        | `Return`, a click, a tap or `Cmd`+`Z`                                     | The field has its old value, but nothing says so: gap 2                                                     | Test                                                 |
| "Give Envy to Rose, at 3"        | The field "Envy, Rose", which says "not tagged"                                                                          | Typing and `Return`                                                       | "Rose now has Envy, at intensity 3."                                                                        | Test, by touch too                                   |
| "Take it off"                    | "Untag Rose, Envy"                                                                                                       | `Return`, a click or a tap                                                | "Envy taken off Rose." The focus goes to the field                                                          | Test                                                 |
| "Open the scene"                 | Its title in the table, or its point                                                                                     | `Return`, a click or a tap. For a point, a finger uses "Open" in its menu | Edit scene. `Escape` gives the focus back                                                                   | Test for the table                                   |
| "Which point is this?"           | The points of the graph, in a group for each tag                                                                         | `Tab` from tag to tag, `Left` and `Right` along one                       | "Kindness, intensity -3, in The ball, 1 of 2 in Arrival", then "1 of 2 in Arrival, Introduced, punished"    | Test                                                 |
| "Up one step"                    | The same point                                                                                                           | `Up` and `Down`. Dragging is an extra                                     | "Intensity 4.5"                                                                                             | [e2e/intensity.spec.ts](../../e2e/intensity.spec.ts) |
| "Untag these"                    | The points that are selected with `Space` and `Shift`+`Space`                                                            | `Delete`, or the menu                                                     | "Untagged 2 scenes."                                                                                        | [e2e/intensity.spec.ts](../../e2e/intensity.spec.ts) |
| "How much goes on in Midnight?"  | "Overall"                                                                                                                | `Space`, a click or a tap                                                 | A column in the table. In the graph, a picture whose name has the numbers                                   | Test for the table                                   |

The test is [e2e/intensityByName.spec.ts](../../e2e/intensityByName.spec.ts), where no other is named.

## Results

| Criterion                                          | Result     | Evidence                                                                                                |
| -------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| 1.1.1 Non-text content                             | Pass       | The table has the numbers of the graph as text                                                          |
| 1.3.1 Info and relationships                       | Pass       | A table with a header for each row and column. The test reads them                                      |
| 1.4.1 Use of color                                 | Pass       | Every line and column has its name                                                                      |
| 1.4.3 Contrast (minimum)                           | Fail       | Lines that fade while a tag is picked out: gap 1. The table never fades, and passes `expectAccessible`  |
| 1.4.10 Reflow                                      | Pass       | The test at 320 pixels. The table and the graph scroll sideways by themselves, as both may              |
| 1.4.13 Content on hover or focus                   | Pass       | `Escape` closes the pop-up of a point, which keeps the focus                                            |
| 2.1.1 Keyboard                                     | Pass       | The tests use keys. Linking a tag from the graph needs a pointer, and the table does the same with keys |
| 2.4.3 Focus order                                  | Pass       | The focus comes back after closing a scene, and stays in the cell after untagging                       |
| 2.5.7 Dragging movements                           | Pass       | The table, and the keys on a point                                                                      |
| 3.3.1 Error identification, 3.3.3 Error suggestion | Pass       | The alert names the range and the steps                                                                 |
| 4.1.2 Name, role, value                            | Pass       | `expectAccessible`, and the names in the tests                                                          |
| 4.1.3 Status messages                              | Pass       | Setting, linking and untagging are said by a status                                                     |
| By voice, or with a screen reader                  | Unverified | No screen reader and no speech input was tried                                                          |

## Gaps

| Gap | What is missing                                               | Ticket |
| --- | ------------------------------------------------------------- | ------ |
| 1   | Faded lines, names and roles have too little contrast         | #224   |
| 2   | Mended with #148: "Undo" and "Redo" didn't say what came back |        |
