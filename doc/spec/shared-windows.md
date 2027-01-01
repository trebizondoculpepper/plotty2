# Shared windows

Windows and menus that work the same in several views: the Scene Inspector, Colours, Stamps, the filters and the scene menu.

Colours and Stamps float over the page. So does the [Jotter](finding.md#jotter) until the author docks it, and the [Inspectors](common-rules.md#inspectors) once the author takes them out of their dock. Each is dragged by its title and sized by its lower right corner, or with the arrow keys while one of these has the focus. It stays within reach when the window changes size, and comes to the front when it is clicked. The view behind stays usable.

## Scene Inspector

The [Inspector](common-rules.md#inspectors) of one scene. Double-clicking a scene, `Return`, or "Scene Inspector" in its menu open one that stays with that scene, so several can be open. "Scene Inspector" above the view opens one that shows the scene that was last clicked and follows each click on another. With none it says "Click a scene to edit it here. The panel follows the scene you click." If that scene has an Inspector already, the button shows that one.

Its heading says "Chapter 3, Scene 2 — The ball", or "Act 3, Scene 2 — The ball" in a play, and a screen reader hears it as a part of the name of the window. A scene without a title has only its place. The scenes are counted from 1 in each chapter, as in [Tags](tags.md), and the chapters in the book. An unplaced scene has no number, and the heading says "Unplaced — The ball". Where several unplaced scenes have the same title, or none, they are counted: "Unplaced — The ball (2)". Nobody types these numbers: they follow from the order of the scenes. The window has the scene's colour.

This is where an author works on a scene: its title, its tags, a rough [précis](story-model.md#a-scenes-précis-and-main-text) of what happens, and, if they like, the main text.

It holds, from top to bottom:

- The title and its colour dot, which opens Colours.
- A menu "Chapter" with "Unplaced", every placed chapter, and the unplaced ones, such as "Unplaced: The Ball". Choosing one moves the scene to the end of it.
- "Words". For a scene with text this shows the count and can't be typed in.
- "↑" and "↓" for a placed scene, which move it one place earlier or later, as `Cmd`+arrow keys do.
- Delete, which needs a [second click](common-rules.md#deleting) and closes the window. "“Ash” deleted. Undo brings it back." comes as a [notice](common-rules.md#telling-what-happened).
- "Importance", a menu with "1 Minor", "2 Standard", "3 Major" and "4 Pivotal", and "Target words", a field that can stay empty. Both are described in [Story model](story-model.md#importance-and-target). Anything but a whole number is refused: "Type a whole number of words, up to 1,000,000."
- Its tags, each with its icon, its intensity and its [role](story-model.md#the-role), which can be changed, and "×", and a field "+ tag", as on [a card](scenes.md#a-card). A tag the scene already has isn't added twice.
- The précis, a [note field](writing-text.md) on ruled paper. When empty it shows the scene's own prompt, or a general one.
- "Main text", which can be folded. Unfolded, it is a [page](writing-text.md) for the whole text of the scene, with its tools. It is folded when it is empty, and then says "Write the main text, if you like". Folding never loses anything, and it never folds by itself while the author writes. Whether it is folded is remembered on this device for scenes that have a text.
- For a scene with pictures, "Picture for this scene", where [one of them or none](story-model.md#the-picture-of-a-scene) is chosen, and each can be [named and removed](story-model.md#looking-at-pictures).
- "[Linked ideas](ideas.md#linked-ideas)", those that are linked directly to the scene, with "Add note…" and "Link existing idea…".
- "From idea:" with the ideas it [came from](ideas.md#the-link-back), if any.
- "Notes" and "Tag", for [notes on a passage](writing-text.md#a-note-on-a-passage-becomes-an-idea) of the précis or the main text, which become ideas, and for tags with a passage.

It stands in the [dock](common-rules.md#inspectors) at the right. Where it floats, it starts at 560 by 480 pixels, 24 from the left and 240 from the top. It can then be 320 to 1000 wide and 160 to 1000 high. At least 80 pixels of its width and 40 of its height stay on the screen. Place and size are remembered on this device.

## Colours

One window for every colour in the story. It opens from what it colours:

- a scene's colour dot, which stands above every view for the scene clicked last, in the Scene Inspector and on the cards of Detail,
- a chapter's square in [Scenes](scenes.md#overview),
- "Colour" below the board for several selected cards in [Ideas](ideas.md), in the Idea Inspector, and beside each [note on a passage](writing-text.md#the-notes-column), which is an idea too,
- "Colour…" in the right-click menu of an idea,
- A in the text tools.

Closing it gives the focus back to what opened it, or to the tab of the open view when that is gone. Whether it is open and where it is are remembered on this device. It starts near the top right.

It has four tabs. The heading says what a click will change, and a line below it which colour that has now: "Colour: Teal", "Automatic colour", "Several colours", or "Colour: another one" for a colour from an older file. A screen reader says it when it changes.

Scenes, chapters, ideas and notes share the [32 labels](appearance.md#labels), and so do [tags](tags.md), which have them in their own window. The labels have no meaning of their own. The author decides what each stands for.

| Tab           | What it colours                                                                              | Heading                                                                                                     | To go back         |
| ------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------ |
| **Scene**     | The scene whose dot was clicked, or else the selected scenes, or else the scene last clicked | "Recolouring: The storm" or "Recolouring: 3 scenes", or "Click a scene to choose what to recolour"          | "Automatic colour" |
| **Chapter**   | The chapter whose square was pressed, or else the chosen chapters                            | "Recolouring: Arrival" or "2 chapters", or "Choose a chapter, or press a chapter’s colour square in Scenes" | "No colour"        |
| **Text**      | The selected words                                                                           | "Recolouring: selected text"                                                                                | "Default"          |
| **Highlight** | The background of the selected words, in a main text                                         | "Highlighting: selected text"                                                                               | "No highlight"     |

- In Ideas the first tab is "Idea": "Recolouring: 2 ideas", or "Click an idea to choose what to recolour".
- If the scene whose dot was clicked is one of several that are selected, all of them change.
- Clicking the colour that is already on goes back to automatic or none.
- Selecting words while Scene is open goes to Text. Clicking a scene goes back to Scene.
- The words stay selected while a colour is chosen, so several can be tried.
- With no words selected, Text says "Select words to choose what to recolour", and Highlight "Select words in a main text to highlight them". Whenever there is nothing to colour, the colours can't be clicked.
- The colour that is on has a "✓". With several scenes, chapters or ideas, it shows only when all have the same one.
- `Tab` reaches one colour of the table, and the arrow keys, `Home` and `End` the others. A with the keyboard goes to the window, and `Escape` closes it and goes back. With the pointer, the text keeps the focus.
- The Scene Inspector has the scene's colour round its title. A chapter without a colour has a square with a line across.
- The palettes are in [Appearance](appearance.md#palettes). A chapter's colour shows on its tab, its headings and its squares. It doesn't change its scenes.

Each choice is one step of Undo.

### Colours in a menu

"Colour" in the menu of a [scene](#scene-menu) or a [chapter](page-frame.md#chapter-menu) shows the colour of now in a small square, and opens the 32 labels beside it, with "Automatic colour" or, for chapters, "No colour" as the last choice. A click colours at once and closes the menu. The window Colours doesn't open.

- The colour of now has a "✓". The square is empty, with a dashed line, when several things have different ones.
- The name of the colour under the pointer, or with the focus, stands below the colours.
- `Return` or `→` opens the colours, on the one that is on. The arrow keys, `Home` and `End` go through the rows, and typing "Teal" goes to that one. `Escape`, or `←` at the start of a row, goes back to the menu without a change.
- In a narrow window the colours open below the item.

## Stamps

Small marks on scenes. **Every [tag of the type Utility](story-model.md#utility-tags-are-stamps) is one,** and no other tag is. A new story has six: a question, something to fix, a tick, a star, a rewrite, and one with words of the writer's own. The writer decides what each means, and makes more or removes some in the [tag library](tags.md). A scene has each at most once. Their colours are in [Appearance](appearance.md#stamps).

**They stand in the order of the tags,** in the window, in the menus and on a scene. Each has the icon and the name of its tag. Without an icon, the first letter of the name stands there. When a tag becomes a Utility tag or stops being one, that shows everywhere at once. Its links stay.

They show on the wheel, in Overview, on cards, in List and in the contents of Text. Hovering over one with words shows them. Double-clicking a stamp removes it, when none is picked.

### The window

"Stamps" above the view opens a small sheet, "STAMPS", with "★ POSTAGE ★" and all stamps. Those of the writer's own have their names below their signs, since many have the same sign. It starts near the top left, and its place is remembered on this device.

- **Picking** a stamp says "Click a scene to place this stamp. Click it again to remove it." Then a click on a scene, in any view, or `Return` on it, adds or takes off the stamp and does nothing else: it doesn't select or open. A button on a scene still does its own work, and a scene can still be dragged. A line in the window says what was put on or taken off. Clicking the stamp again, `Escape` or closing the window puts it down. While a stamp is picked, the first `Escape` puts it down and the next one closes the window. A stamp whose tag is deleted, or gets another type, can't be placed.
- **With several scenes selected,** choosing a stamp puts it at once on all whose names stand [above the view](page-frame.md#the-bar-of-the-view), and on no other. The window says so: "3 scenes are selected. Choose a stamp to put it on all of them. If all have it, it is removed." The button is pressed while all have it. The stamp isn't picked up, and the selection stays. Undo takes one step for all of them. With Aa, the words in the field take the place of older ones, and without words those that have an Aa keep theirs. A stamp that was picked before still goes where the author clicks.
- **A story without stamps** says "This story has no stamps. Every tag of the type Utility is one." "Add the usual stamps" adds those that a new story has, in one step of Undo. Nothing else adds any.
- **"Add the usual stamps"** is in the window whenever one of the six is missing, such as in an older story that had only some of them. It adds the missing ones.
- With none picked it says "Pick a stamp, then click scenes. With none picked, double-click a stamp to remove it."
- **"Stamp text (for Aa)"** is there while the story has that stamp. It holds the words for the stamp Aa, which can also have none. Clicking a scene whose Aa has other words gives it the new ones. Without words in the field, the click takes the old one off.
- **"Dim scenes without"** [fades](common-rules.md#how-things-fade) every scene without the chosen stamp, in every view that shows scenes. It starts on "No dimming". It goes on when the window is closed, and then every view says "Stamps: scenes with the stamp “Star” (4 of 20); others dimmed", with "Clear filter".
- The bottom shows how many are "PLACED", and "CLEAR STAMPS". That asks "Remove all 12 stamps?" with "Yes, remove all" and "Cancel", and goes away after 6 seconds. It takes every stamp off every scene, the writer's own too, in one step of Undo. The tags stay, and so does every link to a tag that is no stamp.

### On a card

"+ Stamp" on a card or above a text opens a menu of all stamps, with "✓" on those the scene has. Clicking one adds or removes it and closes the menu. "Text" is Aa. Typing words and pressing `Return` places Aa with them, in place of the one that was there. In a story without stamps the menu has "Add the usual stamps", and then shows them.

## Tag filter

A row above all of Scenes: "Tags", a chip for each tag with the number of scenes that have it, "Add tag…", a menu of types, "Library…" and "Scan for tags…".

- **Clicking a chip** filters by that tag: scenes without it [fade](common-rules.md#how-things-fade). Clicking it again ends that. One tag at a time. A line says "Filtering: scenes tagged Mara — 4 of 20 shown, others dimmed" with "Clear filter". Faded scenes can still be used, and are clear while the pointer or the keyboard is on them. The numbers count the scenes of the chosen chapters and the unplaced ones, and a chip counts those of the whole story.
- With a stamp or a [colour](common-rules.md#by-colour) chosen as well, a scene must have all of them: "Filtering: scenes tagged Mara and coloured Red — 1 of 20 shown, others dimmed".
- The filter works in every view. Views without the row say "Tag filter: scenes tagged Mara (4 of 20); others dimmed", with "Clear filter". That ends the tag, the stamp and the colour together, and gives the focus to the tab of the view.
- **"Add tag…":** `Return` makes a tag with that name, with the type that is chosen in the menu, or Unknown when it shows all. If the name exists, nothing changes, and a line says so for 3 seconds.
- **"×" on a chip** deletes the tag from every scene. A tag in use first asks "delete?". An unused one goes at once.
- **The menu of types,** "Type: all", shows only the tags of one type. It is there when tags have more than one type.
- **"Library…"** opens the [tag library](tags.md) over the view, and "Scan for tags…" opens it with the scan.

To see only the scenes with a tag, and not the others faded, [follow the tag](tags.md#following-a-tag-through-the-story).

The filter isn't saved.

## Scene menu

Right-clicking a scene, or pressing it for 0.55 seconds, opens a menu for it. So does the menu key or `Shift`+`F10` while the scene has the focus. If the scene is one of several that are selected, the menu is for all of them. Otherwise the scene becomes the selection.

| Item                               | When                                                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| "Scene Inspector"                  | One scene                                                                                                                       |
| "Linked ideas (2)"                 | One scene that has any on the board. It opens the Scene Inspector [at them](ideas.md#the-lightbulb)                             |
| "Jotter"                           | One scene. It opens the [Jotter](finding.md#jotter) at the notes of that scene                                                  |
| "Split"                            | On the [wheel](wheel.md#adding-a-scene) only, for one placed scene                                                              |
| "Add before"                       | On the [wheel](wheel.md#adding-a-scene) only, for one placed scene                                                              |
| "Show details" or "Hide details"   | On the [wheel](wheel.md#reading-a-scene) only, for one scene                                                                    |
| "Split here"                       | In [Overview](scenes.md#splitting-a-chapter) only, for one scene that has a chapter and isn't the first in it                   |
| "Add note…"                        | One scene. It [writes down a note](ideas.md#a-note-on-a-scene-a-chapter-or-a-tag), which is an idea that is linked to the scene |
| "Link existing idea…"              | One scene. It [links an idea](ideas.md#belonging-to-a-scene-or-chapter) from the board to the scene                             |
| "Stamps", or "Stamp 3 scenes"      | Always. It opens all [stamps](#stamps) beside the menu                                                                          |
| "Colour", or "Colour 3 scenes"     | Always. It opens the [colours beside the menu](#colours-in-a-menu)                                                              |
| "Move to…", or "Move 3 scenes to…" | Always. It opens a window with two lists, for the chapter and the position                                                      |
| "Unplace", or "Unplace 3 scenes"   | At least one of them is placed                                                                                                  |
| "Delete", or "Delete 3 scenes"     | Always. It becomes "Click again to confirm" and deletes on the second click                                                     |

- **"Move to…"** does with two lists what dragging does. "Chapter", or "Act", is always open and has the groups "In the book" and "Unplaced". The second begins with "Unplaced" itself, for scenes without a chapter. Each chapter has its colour and its title. **A title that several in a group have gets their places,** such as "Cut (2)" and "Cut (5)", which change when the chapters are moved. An arrow key, a click or a tap chooses one, and so does `Return` after its first letters. "Position" has "At the start", and "After 2. Snow" for each scene there. It begins with where the scene is now. After choosing another chapter it is at the end. "Cancel", `Escape` and a click outside change nothing.
- Each stamp stands there with its sign and its name, such as "Stamp: ? Question". It is "Remove stamp: ? Question" when all of the scenes have it. The window "Stamps" isn't needed for this, and stays as it is.
- "Stamp: Aa Text" asks for the words in a dialog. Cancelling it adds nothing.
- Stamping several scenes adds the stamp to those that lack it, and leaves the others.
- In a story without stamps there is only "Add the usual stamps".
- The menu stays inside the window. It closes with `Escape`, on a click outside, and when the page scrolls. One that is too long for the window scrolls, and stays open while it does. The arrow keys move through it.
- A long press doesn't also drag. Moving more than 8 pixels before the time is up cancels it.
- Over a field inside a scene, the menu is the browser's own. A title in [Overview](scenes.md) has the menu of its scene, until the cursor is in it.
- After "Delete", a message names what is gone and offers "Undo", as it does [after the key](common-rules.md#deleting).
- When the menu closes, the focus is on the scene. After deleting, it is on the next scene, which isn't selected.

Overview, List, Storyboard and Wheel have this menu. In [Intensity](intensity.md) it has other items. Text has none.

## Checks

- With scenes A and B selected, clicking A's colour dot and a colour changes both. Clicking C's dot instead changes only C.
- With a stamp picked, clicking a scene in List stamps it and leaves the selection as it was.
- With A, B and C selected and B taken out again, choosing Star stamps A and C, and one Undo takes both off.
- Filtering by a tag, going to Wheel and pressing "Clear filters" shows every scene in full again.
- With the Scene Inspector open that follows the clicks, clicking another scene shows that one, and what was typed in the first is kept.
- With scenes A and B open from their menus, clicking C changes neither. Typing a title for A leaves the Inspector of B as it is, and closing B leaves A open.
- A scene without a main text shows it folded, and nothing says that it is unfinished.
- With three scenes selected, right-clicking one of them opens a menu for all three. Right-clicking another scene opens it for that one only.
