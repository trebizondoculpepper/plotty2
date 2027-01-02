# Shared windows

Windows and menus that work the same in several views: the Scene Inspector, Get Info, Colours, Stamps, the filters and the scene menu.

Stamps and the [Jotter](finding.md#jotter) float over the page until the author docks them. So do the [Inspectors](common-rules.md#inspectors) once the author takes them out of their dock, and the [notes of Text](text.md#where-notes-stand) once they are out of the margin. Each is dragged by its title and sized by its lower right corner, or with the arrow keys while one of these has the focus. It stays within reach when the window changes size, and comes to the front when it is clicked. The view behind stays usable.

## Scene Inspector

The [Inspector](common-rules.md#inspectors) of one scene. Double-clicking a scene, `Return`, or "Scene Inspector" in its menu open one that stays with that scene, so several can be open. "Scene Inspector" above the view opens one that shows the scene that was last clicked and follows each click on another. With none it says "Click a scene to edit it here. The panel follows the scene you click." If that scene has an Inspector already, the button shows that one.

Its heading says "Chapter 3, Scene 2 — The ball", or "Act 3, Scene 2 — The ball" in a play, and a screen reader hears it as a part of the name of the window. A scene without a title has only its place. The scenes are counted from 1 in each chapter, as in [Tags](tags.md), and the chapters in the book. An unplaced scene has no number, and the heading says "Unplaced — The ball". Where several unplaced scenes have the same title, or none, they are counted: "Unplaced — The ball (2)". Nobody types these numbers: they follow from the order of the scenes. The window has the scene's colour.

This is where an author works on a scene: its title, its tags, a rough [précis](story-model.md#a-scenes-précis-and-main-text) of what happens, and, if they like, the main text.

It holds, from top to bottom:

- The title and its [colour dot](#colours).
- A menu "Chapter" with "Unplaced", every placed chapter, and the unplaced ones, such as "Unplaced: The Ball". Choosing one moves the scene to the end of it.
- "Words". For a scene with text this shows the count and can't be typed in.
- "↑" and "↓" for a placed scene, which move it one place earlier or later, as `Cmd`+arrow keys do.
- Delete, which needs a [second click](common-rules.md#deleting) and closes the window. "“Ash” deleted. Undo brings it back." comes as a [notice](common-rules.md#telling-what-happened).
- "Importance", a menu with "1 Minor", "2 Standard", "3 Major" and "4 Pivotal", and "Target", a number that can stay empty, with "words" or "minutes" beside it. Both are described in [Story model](story-model.md#importance-and-target). A number that can't be one is refused: "Type a whole number of words, up to 1,000,000." or "Type a whole number of minutes, from 1 to 1,000,000." Choosing minutes for 0 words says "0 minutes can’t be a target. Type another number first, or leave the field empty."
- Its tags, each with its icon, its intensity and its [role](story-model.md#the-role), which can be changed, and "×", and a field "+ tag", as on [a card](scenes.md#a-card). A tag the scene already has isn't added twice.
- The précis, a [note field](writing-text.md) on ruled paper. When empty it shows the scene's own prompt, or a general one.
- "Main text", which can be folded. Unfolded, it is a [page](writing-text.md) for the whole text of the scene, with its tools. It is folded when it is empty, and then says "Write the main text, if you like". Folding never loses anything, and it never folds by itself while the author writes. Whether it is folded is remembered on this device for scenes that have a text.
- For a scene with pictures, "Picture for this scene", where [one of them or none](story-model.md#the-picture-of-a-scene) is chosen, and each can be [named and removed](story-model.md#looking-at-pictures).
- "[Linked ideas](ideas.md#linked-ideas)", those that are linked directly to the scene, with "Add note…" and "Link existing idea…".
- "From idea:" with the ideas it [came from](ideas.md#the-link-back), if any.
- "Notes" and "Tag", for [notes on a passage](writing-text.md#a-note-on-a-passage-becomes-an-idea) of the précis or the main text, which become ideas, and for tags with a passage.

It stands in the [dock](common-rules.md#inspectors) at the right. Where it floats, it starts at 560 by 480 pixels, 24 from the left and 240 from the top. It can then be 320 to 1000 wide and 160 to 1000 high. At least 80 pixels of its width and 40 of its height stay on the screen. Place and size are remembered on this device.

## Get Info

Says how long a scene, a chapter or the whole story is, while it is being written. "Get Info" is in the [menu of a scene](#scene-menu), also in [Intensity](intensity.md), in the [menu of a chapter](page-frame.md#chapter-menu) and in the menu of the title at the top. The [search](finding.md#commands) has it for the story.

| Shown                                | Scene                 | Chapter or act        | Story                           |
| ------------------------------------ | --------------------- | --------------------- | ------------------------------- |
| What it is, and its title            | Yes                   | Yes                   | Yes                             |
| "Position"                           | Yes                   | Yes                   | No                              |
| "Chapters" or "Acts"                 | No                    | No                    | Those in the book               |
| "Scenes"                             | No                    | All of its own        | Those in the book               |
| "Words"                              | Yes                   | Yes                   | Yes                             |
| "Target"                             | If set                | If set                | If set                          |
| "Left to write" or "Over the target" | For a target in words | For a target in words | For a target in words           |
| "Characters, with spaces"            | Yes                   | Yes                   | Yes                             |
| "Reading time"                       | Yes                   | Yes                   | Yes                             |
| "Unplaced scenes"                    | No                    | No                    | "2, not counted", if it has any |

- **It only reads.** Opening, moving and closing it changes nothing in the story and is no step for Undo.
- **Only the main text counts.** Titles, précis, prompts, notes and formatting don't. Words are counted as in the Scene Inspector. A letter with its accent is one character, and the end of a paragraph is none.
- **Unplaced things can be asked about too.** They say "Unplaced" as their position, and a chapter outside the book has the figures of all its scenes. Those of the story are of the book alone.
- **No filter changes the figures,** nor which chapters are chosen.
- **Reading time** is an estimate at 200 words a minute, and the window says so: "0 minutes" without a word, "less than a minute" below 200 words, and from there "about 3 minutes", to the nearest minute.
- **A [target](story-model.md#targets) in words** stands below the words, with how many are missing or too many: "Left to write: 300 words", "None, the target is reached", or "Over the target: 20 words". That of the story is compared with the words of the book. Without a target nothing is said.
- **A target in minutes** is only named, below the reading time: "45 minutes on the stage". How long a text takes there isn't known, and how fast it is read says nothing about it. So nothing is said about what is left.
- **It keeps up** with writing, moving, renaming and Undo. A screen reader isn't told of each change.
- **It stands where [Inspectors](common-rules.md#inspectors) stand, and behaves as they do,** with the same options. Several can be open, such as the story beside one of its chapters, unless only one Inspector may be. "Open another Inspector" isn't there, since it would say the same again.
- **"Follow selection"** is there for a scene and for a chapter, and is off at first. Each goes only to others of its own kind, and the Inspector that follows does so beside it. The story has no such item.
- **With several scenes or chapters selected** the item stays, dimmed, with "Select one item to get info." below it. The keys reach it, so that this is heard.
- It closes when its scene or chapter is deleted, and when another story opens.

## Colours

A colour is chosen in a small picker beside the button that was pressed. It opens from what it colours, and says what that is: "Colour of The storm", "Colour of 3 scenes".

| Button                                                                                                                      | What it colours                                             | To go back           |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------- |
| A scene's colour dot: above every view for the scene clicked last, in the Scene Inspector and on the cards of Detail        | That scene alone, also when it is one of several selected   | "Automatic colour"   |
| "Colour 3 scenes", before the [names of what is selected](page-frame.md#the-bar-of-the-view)                                | All selected scenes or ideas                                | "Automatic colour"   |
| A chapter's square in [Scenes](scenes.md#overview)                                                                          | That chapter                                                | "No colour"          |
| "Colour" in the Idea Inspector, and beside each [note on a passage](writing-text.md#the-notes-column), which is an idea too | That idea: its card, its notes and the passages they are on | "Automatic colour"   |
| "Colour" below the board in [Ideas](ideas.md)                                                                               | The selected ideas                                          | "Automatic colour"   |
| "Colour: Teal" in the [Tag Inspector](tags.md)                                                                              | That tag                                                    | "Colour of its type" |
| "Text colour" in the [text tools](writing-text.md)                                                                          | The selected words                                          | "Default"            |
| "Highlight" in the text tools of a main text                                                                                | The background of the selected words                        | "No highlight"       |

- **A choice colours at once and closes the picker.** It is one step of Undo, also for several things. The focus goes back to the button. `Escape` or a click outside closes it without a change.
- Nothing that is clicked or selected changes what an open picker is for, and a choice changes no selection.
- Below its name stands the colour of now: "Colour: Teal", "Automatic colour", "Several colours", or "Colour: another one" for a colour from an older file. The one that is on has a "✓" and the focus at first. When several things have different ones, none is on. Choosing the one that is on changes nothing.
- `Tab` reaches one colour of the table, and the arrow keys, `Home` and `End` the others.
- **In a text** the selected words stay marked while the picker is open, and selected afterwards. After a press with the pointer the focus goes back to the text, and after one with the keys to the button. With no words selected nothing opens, and the tools say "Select some words first".
- Scenes, chapters, ideas, notes and tags share the [32 labels](appearance.md#labels). The labels have no meaning of their own. The author decides what each stands for.
- The Scene Inspector has the scene's colour round its title. A chapter without a colour has a square with a line across.
- The palettes are in [Appearance](appearance.md#palettes). A chapter's colour shows on its tab, its headings and its squares. It doesn't change its scenes.
- The [Chapter Inspector](page-frame.md#chapter-inspector) shows the labels in itself, since "Save" keeps its changes together.

### Colours in a menu

"Change colour" in the menu of a [scene](#scene-menu), a [chapter](page-frame.md#chapter-menu) or an [idea](ideas.md) shows the colour of now in a small square, and opens the 32 labels beside it, with "Automatic colour" or, for chapters, "No colour" as the last choice. A click colours at once and closes the menu. In the menu of one of several selected scenes, or of several chosen chapters, it says "Change colour of 3 scenes" and is for all of them.

- The colour of now has a "✓". The square is empty, with a dashed line, when several things have different ones.
- The name of the colour under the pointer, or with the focus, stands below the colours.
- `Return` or `→` opens the colours, on the one that is on. The arrow keys, `Home` and `End` go through the rows, and typing "Teal" goes to that one. `Escape`, or `←` at the start of a row, goes back to the menu without a change.
- In a narrow window the colours open below the item.

## Stamps

Small marks on scenes. **Every [tag of the type Utility](story-model.md#utility-tags-are-stamps) is one,** and no other tag is. A new story has six: a question, something to fix, a tick, a star, a rewrite, and one with words of the writer's own. The writer decides what each means, and makes more or removes some in the [tag library](tags.md). A scene has each at most once. Their colours are in [Appearance](appearance.md#stamps).

**They stand in the order of the tags,** in the window, in the menus and on a scene. Each has the icon and the name of its tag. Without an icon, the first letter of the name stands there. When a tag becomes a Utility tag or stops being one, that shows everywhere at once. Its links stay.

They show on the wheel, in Overview, on cards, in List and in the contents of Text. Hovering over one with words shows them. Double-clicking a stamp removes it, when none is picked.

### The window

"Stamps" above the view opens a small sheet, "STAMPS", with "★ POSTAGE ★" and all stamps. Those of the writer's own have their names below their signs, since many have the same sign. It floats near the top left at first, and its place is remembered on this device.

- **Where it stands.** "⋮" in its title opens the [same menu](common-rules.md#inspectors) as that of the Jotter: "Dock left", "Dock right" and "Float", "Keep across tabs", and "Collapse" or "Expand". It has no "Follow selection", since it is about no scene. In a narrow window it is in the dock at the bottom, and stands where it stood once there is room again. None of this changes the story or puts down a stamp.
- **"Keep across tabs"** is on at first. Turned off, the window belongs to the view that is open. In another view it is out of sight, and nothing is stamped there. Back in its view the same stamp is still picked. "Stamps" above another view shows it there too.
- **The title says which stamp is picked,** "STAMPS: ★ Star", and so does its tab in a dock. So an author can collapse the window and go on stamping.
- **"Stamps" above the view** opens it, brings it forward when it is collapsed or behind a tab, and closes it when it can be seen. Closing puts the stamp down.
- **Picking** a stamp says "Click a scene to place this stamp. Click it again to remove it." Then a click on a scene, in any view, or `Return` on it, adds or takes off the stamp and does nothing else: it doesn't select or open. A button on a scene still does its own work, and a scene can still be dragged. A line in the window says what was put on or taken off. Clicking the stamp again, `Escape` or closing the window puts it down. While a stamp is picked, the first `Escape` puts it down, wherever the window stands and also while it is collapsed, and before any Inspector closes. With the focus in another window, that one closes first. The next `Escape` closes this window. Collapsed, it only closes with the focus on it. A stamp whose tag is deleted, or gets another type, can't be placed.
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
- **A chip is one shape,** with its icon, its name, its number and "×", in every skin and also while it asks "delete?". It has the corners of the skin's buttons: square where those are square, and round where they are round. Only the focus shows that it has two buttons, with a ring inside the one that has it.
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
| "Create narrative relationship…"   | Several scenes. It [connects them](ideas.md#connecting-several-scenes-or-chapters) with one idea                                |
| "Stamps", or "Stamp 3 scenes"      | Always. It opens all [stamps](#stamps) beside the menu                                                                          |
| "Colour", or "Colour 3 scenes"     | Always. It opens the [colours beside the menu](#colours-in-a-menu)                                                              |
| "Move to…", or "Move 3 scenes to…" | Always. It opens a window with two lists, for the chapter and the position                                                      |
| "Get Info"                         | Always. It opens [its figures](#get-info), and is dimmed for several scenes                                                     |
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

- With scenes A and B selected, A's colour dot changes only A, and both stay selected. "Colour 2 scenes", or "Change colour of 2 scenes" in the menu of either, changes both, and one Undo takes that back.
- With a stamp picked, clicking a scene in List stamps it and leaves the selection as it was.
- With A, B and C selected and B taken out again, choosing Star stamps A and C, and one Undo takes both off.
- Filtering by a tag, going to Wheel and pressing "Clear filters" shows every scene in full again.
- With the Scene Inspector open that follows the clicks, clicking another scene shows that one, and what was typed in the first is kept.
- With scenes A and B open from their menus, clicking C changes neither. Typing a title for A leaves the Inspector of B as it is, and closing B leaves A open.
- A scene without a main text shows it folded, and nothing says that it is unfinished.
- With three scenes selected, right-clicking one of them opens a menu for all three. Right-clicking another scene opens it for that one only.
