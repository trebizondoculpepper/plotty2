# Text

The same story as in the other views, seen as text. One scene follows another, and it all looks continuous.

**What it is for:** to be as close as possible to reading a book. That decides every detail of this view. Whatever breaks the reading stays out of sight until the author asks for it.

## The page

- Scenes of the chosen chapters follow each other in story order and scroll as one text. There are no boxes, cards, buttons, tags, stamps, colours or word counts in it.
- A chapter begins as in a book: with some space, and its title as a heading. The [single chapter that the app made](story-model.md#kind-of-story) has no heading.
- Between two scenes of a chapter there is only a scene break, as in a printed book: a wider space with a small ornament. The titles of scenes don't show. For a screen reader each scene still has its title as a heading, below that of its chapter.
- The text is set like a page of a book. The column is about 65 characters wide with wide margins, the letters and lines are roomy, and the first line of a paragraph is indented, except after a heading or a scene break. There are no ruled lines. A [skin](appearance.md#what-a-skin-may-change) can change the look, but must keep it comfortable to read for a long time.
- A scene shows its [main text](story-model.md#a-scenes-précis-and-main-text). **Without one, it shows its précis,** in a lighter style, so that a plan of précis can be read from start to finish too. A scene with neither is left out of the reading, and so is a chapter without anything to read.
- Unplaced scenes aren't part of the reading, because they have no place in the story yet. The contents list them, and the bar says how many there are.
- Opening the view scrolls to the scene that was last clicked in any view, or else to the start.
- A long story opens and scrolls without a delay that can be seen.
- With nothing to read it says "Nothing to read yet. Write a précis or a main text for a scene." and offers "+ Add scene".

A tag or stamp filter [fades](common-rules.md#how-things-fade) the other scenes. [Following a tag](tags.md#following-a-tag-through-the-story) leaves them out, and shows the title of each scene.

## What appears when asked for

- **A scene's own line.** Resting the pointer in the margin beside a scene, or reaching the scene with `Tab`, shows its title there with "Edit". It goes when the pointer leaves. A précis is marked as one there. Without room for a margin, where the text has less than about 1,000 pixels, the line stands at the bottom of the window, and a click or tap on the scene shows and hides it. On any touch screen a tap on the scene shows it, and another tap hides it.
- **Editing.** "Edit", or double-clicking in a scene, opens it in [Edit scene](shared-windows.md#edit-scene), where the title, tags, précis and main text are changed. The page follows while the author writes, and keeps its place. After closing Edit scene, the focus is on "Edit" again, or on the title of the scene. Whether the author can also write in the page itself is [open](open-questions.md#still-open). It must not spoil the reading.
- **The bar** above the page has "Contents", "Import text", "Import from Scrivener", which opens the [manuscript import](import.md), and "Total N words", which counts the main texts that are shown. It slides away as soon as the author scrolls down to read, and comes back on scrolling up or with `Tab`.
- **The contents.** See below.

`Delete`, `U` and the arrow keys never act on scenes here. The arrow keys, `Space` and `Page Down` scroll the page. There is no right-click menu.

## The contents

A list of chapters and scenes at the left. "Contents" in the bar shows and hides it, and so does its "×". It starts hidden. It is for finding the way and for changing the order. It lists the chosen chapters with their placed scenes, and after them the unplaced scenes under a heading of their own. It stays in sight while the page scrolls. In a window up to 700 pixels wide it lies over the text, and goes when a scene is chosen.

- Clicking a scene scrolls the page to it. The scene being read is marked in the list as the page scrolls. Choosing it with `Return` also takes the focus to its title in the text. Clicking a scene that isn't in the reading, because it is unplaced or has nothing to read, opens it in Edit scene.
- A row shows the title, the number of words in the main text, and stamps.
- "+ Add scene" on a chapter's heading adds "New Card" after the chapter's last scene and opens it in Edit scene. On the heading of the unplaced scenes it adds an unplaced one.
- Dragging a scene onto the top half of another puts it before that one, and onto the bottom half after it. It takes the other scene's chapter, and is placed or unplaced like that scene. Dropped on the rest of a chapter, it goes to its end. A finger drags it by its grip.
- A click on the grip, or `Return`, asks for a chapter and a position, like ["Move to…"](shared-windows.md#scene-menu).
- `Cmd`+`Left` and `Cmd`+`Right` on a row move its scene one step through the story, [as in every view](common-rules.md). No other key acts on scenes here.
- Clicking a chapter's heading folds or unfolds it in the list. The page isn't folded. "Fold all" and "Unfold all" do it for every chapter.
- The edge of the list can be dragged, and moved with the arrow keys when it has the focus. "Narrower" and "Wider" at the top of the list do the same with a click. The list is 180 to 800 pixels wide and starts at 300. The text always keeps at least 300.
- What is folded, the width, and whether the list shows are remembered on this device.

## Import text

A quick way to paste text for scenes that already exist. "Import text" opens a box that says: "Paste text with each scene under a heading line (# Title) that matches a scene title. Matched scenes get that text; their existing text is replaced."

- A heading is a line with one to six `#`, a space and a title. `#` at the end of the line is ignored. Text before the first heading is ignored.
- A heading matches the first scene in the story, not already matched, whose title is the same without regard to capitals and to extra spaces.
- While typing it shows "N sections found, M matched to scenes." and "Not matched (ignored):" with those titles.
- "Import M scenes" replaces the text of the matched scenes. Empty lines separate paragraphs. A heading with nothing under it leaves its scene as it was. One Undo brings all the old texts back.
- "Cancel" closes the box and changes nothing.

## Checks

- With the bar slid away and the contents hidden, a screenshot of the page shows only chapter titles, text and scene breaks.
- Three scenes of which the second has only a précis read as one text: text, a lighter précis, text.
- Moving a scene to another chapter in Scenes moves its text in the page.
- Writing in Edit scene changes the page at once, and the line being read stays where it was.
- Pasting "# the STORM" matches a scene named "The storm".
