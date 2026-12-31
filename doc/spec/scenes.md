# Scenes

Every scene of the story under its chapter, to plan and arrange. It has three forms: **Overview**, a board with a column for each chapter and one for unplaced scenes, **Detail**, a page of scenes in full, and **Storyboard**, which goes through the story one scene at a time. Detail shows either **Cards** or a **List**. It opens on Overview.

The [tag filter](shared-windows.md#tag-filter) is above both. The view follows the chapter bar. Clicking, selecting, keys and the menu are as in [Rules for every view](common-rules.md).

## Overview

The board reads down one column and then on to the next at its right. Chapters run from left to right, and time runs from top to bottom in each.

Each chapter is a column, 280 pixels wide, in the order of the story. When only one chapter shows, its column may be up to 640 wide. The heading has a "⋮⋮" grip, the chapter's title, a square button for its colour, which opens [Colours](shared-windows.md#colours) on that chapter, and the number of placed scenes. The column holds the chapter's placed scenes in story order.

**Unplaced scenes have a column of their own,** "Unplaced", with their number. They are the scenes in the outer ring of the [wheel](wheel.md). They are in no chapter, so they show whichever chapters are chosen. It is the last column, and stays in sight at the right edge while the chapters scroll sideways, so that a scene can always be dragged from it or to it. It shows even when it is empty.

An empty column says "No cards". A long column scrolls by itself.

- A scene is a small card in its colour, with its title, which can be edited there and takes as many lines as it needs. `Return` in a title goes back to the scene. The card also has a "⋮⋮" grip and its stamps.
- Between any two scenes, and above the first, "+" shows when the pointer comes near or it gets the focus. The one below the last scene always shows, and so do all of them on a touch screen. It adds a scene named "New Card" there, placed in a chapter's column and unplaced in "Unplaced". The new scene is selected, and its title is ready to be typed.
- Double-clicking a scene, also on its title, `Return`, and "Scene Inspector" in its [menu](shared-windows.md#scene-menu) open the [Scene Inspector](shared-windows.md#scene-inspector) on that scene. A click with `Cmd` or `Shift` on a title [selects](common-rules.md#clicking-and-selecting) as on the rest of the card. Once the cursor is in a title, `Shift`+click marks letters there, a double click selects a word, and a right-click opens the browser's own menu. "Detail" above the view [goes to the scene](#going-to-a-scene) that was clicked last.

### Folding and moving around

With more than one chapter showing:

- Clicking a heading, also that of "Unplaced", folds the column into an upright strip 40 pixels wide, with its title and number of scenes. Clicking the strip unfolds it. At first every chapter is unfolded. "Unplaced" can also be folded when only one chapter shows. In a window narrower than 600 pixels it starts folded, to leave room for a chapter.
- "Expand all" and "Collapse all" do it for every chapter, and leave "Unplaced" as it is.
- Scenes in a folded column aren't selected, and the arrow keys pass over them.
- Double-clicking the heading of a chapter opens the [Chapter Inspector](page-frame.md#chapter-inspector), and leaves it folded or unfolded as it was.
- "Jump to..." and a row of small squares, one for each chapter with its number, unfold a chapter and scroll to it. A square also gives the focus to its heading.

The board scrolls sideways. `←` and `→` scroll it by 60 pixels, unless a scene has the focus, where they [select](common-rules.md#clicking-and-selecting) the next one, or something else that uses them.

### Dragging

A scene is dragged by its grip.

- Onto the top or bottom half of a scene: before or after it, in that chapter, or unplaced like it. A line shows where.
- Onto the rest of a chapter's column: placed, at the end of that chapter.
- Onto the rest of "Unplaced": unplaced, at the end, and in no chapter any more.
- Onto a folded strip: the same, and the column stays folded.
- Near an edge of the board or a column, it scrolls: within 56 pixels of the sides, or 48 of the top and bottom.

"Move to…" in the [scene menu](shared-windows.md#scene-menu) does the same without dragging.

### Moving chapters

A chapter is moved by dragging its heading, or its folded strip. A finger drags it by the grip, since elsewhere it scrolls and opens the menu. A line between the columns shows where it would land. All its scenes go with it, and it becomes the order of the story in every view. With a heading focused, `Cmd`+`←` and `Cmd`+`→` do the same. Each move is one step of Undo. With only some chapters showing, it goes next to the one it is dropped beside. "Unplaced" can't be moved.

Folding every chapter with "Collapse all" makes a long story easy to rearrange. Chapters can also be moved with their [menu](page-frame.md#chapter-menu).

### Splitting a chapter

"Split here" in the menu of a placed scene makes a new chapter of this scene and those below it in its column. The new chapter is named "New chapter", stands right after the old one, and shows also when only some chapters are chosen. No scene changes its place in the story. The old chapter keeps its title and its notes. One Undo joins them again. The first scene of a chapter doesn't have it, because nothing would be left in the old chapter, and neither do unplaced scenes.

## Cards

Scenes in full, under the headings of their chapters. "Detail" above the view shows them, and "Overview" goes back to the board. Clicking a heading folds or unfolds its chapter, and double-clicking opens the [Chapter Inspector](page-frame.md#chapter-inspector). The heading stays at the top while its chapter scrolls. What is folded is remembered on this device, separately from Overview.

### Wide and narrow

- **Wide,** with at least 735 pixels free: two columns that scroll separately. At the left are the chapters with their placed scenes. A chapter without any says "No placed scenes yet. Drop a scene here." At the right is "Unplaced" with the number of scenes, or "No unplaced scenes."
- **Narrow:** one column. Unplaced scenes are together in a dashed block, "Unplaced (3)", after the last chapter. "Show only unplaced" hides the placed ones.

Once wide, it goes back to narrow only below 685 pixels, so that it doesn't flicker.

### A card

It has the scene's colour, and holds:

- The title, the colour dot, and "↑" and "↓", which swap it with the scene before or after it in the same group.
- The précis, as formatted text. "Edit", or a click on it, opens it for writing, and one précis is open at a time. "+ Add note" puts a [note](writing-text.md#a-note-on-a-passage-becomes-an-idea) on a passage, which is then written on the card.
- "Jotter", folded: the scene's notes, which say "Jot ideas, quotes or citations here..." when empty, and the links in them. "●" after the word means that there are notes.
- "Notes on passages (3)", folded, when there are any. Each is an idea, with its passage, which opens [the Scene Inspector](shared-windows.md#scene-inspector) there, its words, which can be changed, and the links in them.
- "Tags": its tags, each with its icon, its intensity and its [role](story-model.md#the-role), which can be changed, and "×", and a field "+ tag". `Return` adds the tag with that name, and makes a new one if there is none. The field suggests the tags it doesn't have.
- A list to choose its chapter from, or "Unplaced". It moves the scene to the end there.
- The number of words of its main text, with the stamps and "+ Stamp" beside it. For a scene with text the count can't be typed in.
- "Open", which opens the Scene Inspector, where the main text is.
- Delete, which needs a [second click](common-rules.md#deleting).

Everything is saved as it is typed. Cards aren't selected and have no menu, since all of it is on the card. So pressing a key on or inside a card never moves or deletes the scene. Whatever is clicked or gets the focus on a card makes it the scene that was last clicked.

### Adding and moving

- "+ New Card" adds an unplaced scene, "New Card", at the end of "Unplaced", and scrolls to it.
- "+" between cards adds one there, as in Overview.
- Cards are dragged by their grip, onto the top or bottom half of another card, onto "Unplaced", onto the empty strip of a chapter, or onto the heading of a folded chapter, which adds it at the end as placed.

## List

The same as Cards, with the same groups, folding and widths, but one line for each scene: a mark in its colour, its title, its stamps, and "Unplaced" or its chapter. "Cards" and "List" beside "Detail" choose between them, and "Detail" comes back to the last one.

- Lines are [selected](common-rules.md#clicking-and-selecting), and have the keys and the [menu](shared-windows.md#scene-menu). Scenes in a folded chapter aren't selected, and the arrow keys pass over them.
- A line is dragged as a whole. With a finger it is dragged by its grip, since elsewhere a finger scrolls or opens the menu.
- "+ New Card", and "+" at the end of each group, add a scene and open it in the Scene Inspector, where it gets its title.
- With nothing to show it says "No scenes to show."

## Storyboard

For an author who thinks in pictures: the story as it unfolds. One large panel shows a scene, with [the picture that stands for it](story-model.md#the-picture-of-a-scene), its title, where it is and its précis. **A scene without a picture is a panel of words,** and is never left out.

- "Previous scene" and "Next scene" step through the placed scenes in story order, and "Scene 2 of 14" says how far it is. Nothing moves by itself.
- Above the large panel is a strip with a small panel for each scene, which scrolls sideways by itself. It stays where it is, however tall a picture or a précis is. It has the picture and the title, or the title alone in the colour of the scene. A click shows its scene in the large panel. The small panels are [selected](common-rules.md#clicking-and-selecting), and have the keys and the [menu](shared-windows.md#scene-menu).
- **It is the scene that was last clicked,** in any view. When that one is deleted or unplaced, the one that comes in its place shows.
- Moving a scene, with "Move to…" or `Cmd` and an arrow key, changes the order here too, and each picture stays with its scene.
- "Open" opens the Scene Inspector, where the picture is chosen.
- It follows the chapter bar. Scenes that the filter leaves out are paler in the strip, and the large panel says so.
- Unplaced scenes aren't part of the story yet, so they aren't here. A line below says how many there are.
- **Looking at it makes nothing, sends nothing and costs nothing.** It shows only pictures that the story has already.

## Going to a scene

When another part of the app opens a scene here, its chapter is unfolded, the page scrolls to it, and a ring marks it for 1.5 seconds. "Detail" does the same for the scene that was last clicked.

## Checks

- Dragging the first chapter's heading to the end moves its scenes to the end in Text, Encounters and Intensity.
- Dragging an unplaced scene between two placed ones in another chapter places it there, in that chapter.
- In Overview, no chapter's column has an unplaced scene. Dragging a scene of chapter 2 to "Unplaced" takes it out of chapter 2.
- Dropping a scene on a folded chapter puts it last, and the chapter stays folded.
- Pressing `Delete` with two scenes selected in List removes both, and Undo brings both back to their places.
- Moving the second scene to the start puts it first in Storyboard, with its picture.
- Typing "u" in a title doesn't unplace the scene.
- Folding chapter 2 in Cards and reloading keeps it folded.
