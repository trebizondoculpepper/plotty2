# Intensity

One graph of how the intensity of tags changes over time. The author picks a [kind](story-model.md#what-a-tag-has) of tag, such as characters, objects, themes or emotions. The story runs from left to right, scene by scene, and each tag of that kind has a line.

It shows where each tag is strong, weak or turned against, and how they rise and fall together. [Threads](threads.md) is a view of its own beside it: it shows where a tag appears and what is left hanging. Intensity shows how much it matters there.

The height of a line is the [intensity](story-model.md#linking-a-tag-to-a-scene) of the tag in that scene. All lines share the same axes, with zero in the middle: what is above it is positive, and what is below it is negative.

### Examples

**The themes of Cinderella.** Each theme is a tag, and each changes over time. The numbers are only examples.

| Theme                   | Near the beginning               | Towards the end              | The line                                       |
| ----------------------- | -------------------------------- | ---------------------------- | ---------------------------------------------- |
| Cinderella's loneliness | She is lonely: 5                 | She isn't lonely any more: 0 | Starts high and falls to zero                  |
| Cinderella's kindness   | Her kind nature is penalised: -3 | Her kindness is rewarded: 4  | Starts below zero, crosses it and climbs above |

The reward for her kindness can also be a theme of its own, which rises only towards the end.

**Two people who are lonely.** Cinderella's loneliness is one tag, and the prince's loneliness is another. Each has its own line.

| Scene                                                                | Cinderella's loneliness         | The prince's loneliness |
| -------------------------------------------------------------------- | ------------------------------- | ----------------------- |
| Two: her sisters treat her badly, and she has to clean the fireplace | Set at 4                        | No line yet             |
| Three: at the palace, the prince begins his search for a partner     | Not tagged: goes on dotted at 4 | Starts, set at 3        |
| Four: back to Cinderella, alone again                                | Set at 5                        | Goes on dotted at 3     |

**Chekhov's gun,** as a tag:

| Scene                                         | Intensity | [Role](story-model.md#the-role) | What the line does          |
| --------------------------------------------- | --------- | ------------------------------- | --------------------------- |
| Act One, Scene One: the gun hangs on the wall | 0         | revealed                        | Starts at zero              |
| It is in the room, unremarked                 | 0         |                                 | Runs flat                   |
| Someone takes it down and looks               | 2         | taken down                      | Rises once: foreshadowing   |
| It is back on the wall                        | 0         |                                 | Falls back                  |
| Act Three, Scene Three: it is used            | 5         | fired                           | Peaks, in the pivotal scene |

It plays almost no role at all, until one point of foreshadowing and one point where it is finally fired. A line that stays at zero to the end is a [gun that never fires](story-model.md#a-gun-that-never-fires).

## The row above the graph

**Nothing stands above the graph but what is for the graph.** The view has no [chapter bar](page-frame.md#chapter-bar) and no row for the scene that was clicked last. Chapters are added in the other views. **Why:** a writer comes here to compare scenes, and needs the height for it.

- **"Graph" and "Table"** switch between [two ways to see the same](#the-table). What is filtered, picked out and selected stays.
- **"Filters"** opens the same kind of menu as in the [tag library](tags.md#the-list), with the [list of chapters](page-frame.md#chapter-bar) in it. It is the same choice as in the other views, and has the same keys. A chapter that is found with the search opens it, with the focus on that chapter.
- **A chip** says which chapters show while that isn't all of them: "Chapters: The palace", or "Chapters: 2 of 5", whose name for a screen reader and hint have the titles. Clicking it shows all again, and gives the focus to "Filters". Several chapters have one chip, so that they don't push the graph down.
- **"Scene actions"**, with the graph, opens the [menu of the selected points](#changing-points). Without any it is dimmed and says "Select a point first."

## Choosing what shows

- **"Show"** at the top is a menu of the [types](story-model.md#types-of-tags) that are in use, with the number of tags in each. One type shows at a time. It opens on the first type in the list that has a tag linked to a scene, and never on [Utility](threads.md#the-list-of-tags), which the author can choose. When no other type is in use, it says "Choose a type".
- Every tag of that type that is linked to a scene has a line. Beside the graph is the list of them, each with a tick box, its icon, its colour and its name. Unticking one hides its line. This is the same choice as in [Threads](threads.md#the-list-of-tags).
- Clicking a line, its name on the graph or its name in the list **picks it out:** the others fade. Clicking it again, or "Clear filters", ends that. "✎" beside the name in the list then opens the [Tag Inspector](tags.md#the-tag-inspector).

With no tags that are linked to scenes it says "No tags yet. Tag a scene to see it here." With every line hidden it says "Choose a tag to see its line." With only Utility tags it says "All tags here are of the type Utility. Choose it in “Show” to see them."

## The graph

- Scenes of the chosen chapters run from left to right in story order, one column of at least 44 pixels each. A short story fills the width. Their numbers are at the bottom, with the title on hover. The graph scrolls sideways when it is wide, and the axis stays in sight.
- Upright lines separate chapters, with the chapter's title above.
- The axis goes over the whole [range](story-model.md#the-range-of-an-intensity), so that the same height always means the same. Zero is a heavier line in the middle, and each whole step has a thin one.
- Each line has the colour of its tag, and the tag's icon and name stand beside its right end. Names are moved apart so that they don't cover each other.
- Lines that run at the same height are drawn beside each other, so that each can be seen. All together they take up less than half a step.
- A colour that is too light for a line is drawn in a darker shade of itself.
- Unplaced scenes stand apart at the right, with points and no lines, because they have no place in time yet.

### Solid and dotted

**A point is an intensity that the author set. Between points, the app only assumes.**

- **Solid:** the line joins two scenes next to each other that both have the tag.
- **Dotted:** where a scene doesn't have the tag, the intensity is assumed to stay the same. The line goes on, level and dotted, from the last scene that has it, and then to the next one that has it.
- **Before the first scene with the tag** there is no line.
- **After the last one** it goes on dotted to the end of the story.
- When only some chapters show, a line that began in an earlier chapter comes in dotted at the height it had. Scenes that only stand next to each other because a chapter between them is hidden are joined by a dotted line. The numbers of the scenes stay those of the whole story.

A dotted line says nothing about a scene. The scene doesn't have the tag, and nothing is saved.

### Points

| [Place in the thread](threads.md#the-places-in-a-thread) | Looks                     |
| -------------------------------------------------------- | ------------------------- |
| Introduced                                               | Hollow                    |
| Step                                                     | Small and filled          |
| Last seen                                                | Larger, filled and ringed |
| Unplaced                                                 | Dashed outline            |

A link whose intensity was never set is at 1. An intensity of 0 is a point on the zero line, so that it can be told from a scene without the tag, which has no point.

The [role](story-model.md#the-role) of a link stands in small letters above its point. When there is no room for all of them, those of the tag that is hovered, picked out or whose point is selected show, and the others don't. A role that stands where the arrows of a point are gives way to them, and is back when they go. The pop-up says it meanwhile, if it is the role of that point.

Hovering a point shows a small arrow just above it, which points up, and one just below it, which points down, and a pop-up: the scene's title; its chapter, and "Unplaced" if it is; the tag, its place in the thread, its role and "intensity N"; and "Also:" with the scene's other tags. Where several points are in the same spot, the pop-up lists them all. It also shows for a point that has the focus or was tapped.

`Tab` goes from line to line, and `←` and `→` go along one. `Return` opens the scene. A click or `Space` makes it the scene that was last clicked.

### Overall

"Overall" shows or hides a band below the graph, which is hidden at first. It adds up the intensities that are set in each scene, for the lines that show. A negative one counts by its size, because a theme that is turned against also stirs the story. The highest point fills the band. Whether this stays is [open](open-questions.md#still-open).

## The table

"Graph" and "Table" above the graph switch between two ways to see the same. The table has the numbers, for those who can't see the graph or would rather type.

- A row for each scene that the graph has, in story order, with its number, its title and its chapter. The unplaced ones come last. Clicking a title opens the scene.
- A column for each tag that shows. Its heading has the colour, the icon and the name of the tag side by side. Below are the intensity in a field and the role under it. A scene without the tag says "not tagged", so that it can be told from 0.
- Typing a number sets the intensity. In a field that says "not tagged" it links the tag. `Escape` cancels. Anything outside the [range](story-model.md#the-range-of-an-intensity), also an emptied field, gives "From -5 to 5, in steps of 0.5." and changes nothing.
- "×" takes the tag off the scene.
- **"⋮" beside a title opens the menu of the scene,** as in every view. So do a right-click and a long press anywhere in the row but in a field, and the menu key or `Shift`+`F10`. The focus comes back to what opened it. While a [stamp](shared-windows.md#stamps) is picked, a click on a title stamps the scene.
- "Overall" adds a column with the sums.

## Changing points

- Dragging a point up or down by 4 pixels or more sets its intensity, in the steps and within the range. The graph follows while dragging, and one Undo reverts it. `Escape` puts it back. A finger drags a point that is selected, and scrolls on the others.
- With a point focused, `Up` and `Down` change its intensity by one step.
- Click selects a point, and so does `Space`. `Cmd`+click, `Shift`+click or `Shift`+`Space` adds or removes one. A selected point has a ring. There is no range of scenes to select here. `Escape` or a click on empty space clears the selection.
- Double-click opens the scene in the Scene Inspector.
- `Delete` takes the tags of the selected points off their scenes. The scenes stay.
- Right-click, or press and hold, opens a menu, and so does "Scene actions" above the graph. It has all that the [menu of a scene](shared-windows.md#scene-menu) has, such as "Scene Inspector", "Jotter", "Stamps", "Change colour" and "Get Info", for the scenes of the selected points. In place of "Delete" it has "Untag" or "Untag N scenes", which needs a second click.
- On a dotted stretch, hovering a scene's column shows "+" on the line. Clicking it links the tag to that scene, with the intensity that was assumed. With a finger, a tap on the column shows it. With the keys, a tag is linked in the [table](#the-table).

The first point has a message of the [guided tour](page-frame.md#guided-tours).

## Checks

- Dragging a point to the top sets 5 and never more. Dragging it to the zero line sets 0, and the tag stays on the scene.
- A tag at -3 in the first scene and 4 in the last has a line that crosses zero.
- With a tag at 4 in scene 2 and at 5 in scene 4, the line is dotted and level at 4 through scene 3, and scene 3 has no point.
- A tag that is first in scene 3 has nothing to the left of it.
- Choosing Emotion shows no line for a character.
- With two lines in one scene, one at 2 and one never set, the overall band adds up to 3 there.
