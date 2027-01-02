# Ideas

A labelled mind map: a place to associate freely, come up with ideas, and join them with links that say how they belong together. An idea can have the story's tags, and can later be **promoted** into a scene or a tag. It stays on the board, with a link to what it became.

An idea can be of any size. It may be as major as a character or the main thrust of the story. It may be as small as a detail of a costume, or of a setting, such as the particular winter in which some historical event happened. So nothing has to be decided when an idea is written down, and the app never asks how important it is or where it belongs.

The view has four areas: the tools at the top, the board, a row below it with what can be done with the selected cards, and a column named "Turn into scenes". Everything about one idea, with its sketch, is in the [Idea Inspector](#the-idea-inspector).

## Capturing

- The box says "Type an idea and press Enter". `Return` adds a card with those words and empties the box, which keeps the focus. Text that is empty or only spaces adds nothing. Words that aren’t added yet are still there after another view was open. They go when another story is opened or begun, and when the page closes.
- "Type of the next idea" beside it chooses what kind of thing comes next. Ideas have the same [types](story-model.md#types-of-tags) as tags, without Utility, since a tag of that type is a stamp. The button shows the sign and the name of the chosen one. Its list has all twelve, each with its sign, its name, what it means and an example, as in the [Tag Inspector](tags.md). It starts on Event, and then keeps what was chosen last until the page closes.
- The new card lands at a random spot in the part of the board that can be seen, at least 20 pixels from its edges.
- With no cards the board says "No ideas yet. Type one above."

A card has the sign and the [colour](appearance.md#ideas) of its type, as a tag of that type has. It can have a colour of its own from the [labels](shared-windows.md#colours). The type stays as it was. "Automatic colour" goes back to the type's colour. Where a card or an entry in a list shows its type by sign or colour, its name or its text says it too.

### From a passage

A note on some words in a scene [becomes an idea](writing-text.md#a-note-on-a-passage-becomes-an-idea). Its card has a small "¶" and the title of the scene. Clicking that opens the scene in the Scene Inspector, at the passage. A button in the [Idea Inspector](#the-idea-inspector) does the same, for the keyboard and for reading the whole passage. An idea can be the note [on several passages](writing-text.md#one-idea-on-several-passages), for example on a hint in the first act and on what comes of it in the third. Its card then names the scene that was linked first, "and 1 more". Otherwise it is an idea like any other. This link isn't changed when the idea is promoted or linked to another, and it makes the idea a [used](#used-and-unused) one, because it leads to a scene. While the idea is [resolved](#resolved), its passage shows no note, and both are there again once it is reopened.

## The board

A card is 132 by 84 pixels and shows its words and a small copy of its sketch, in which the lines of the pen are four times as wide, so that they show.

### Free

Cards lie where they are put.

- The board is as high as its area and twice as wide. It scrolls sideways by swiping, scrolling, or dragging an empty place. Near the left or right edge, a card that is being dragged scrolls the board.
- A small map, 140 pixels wide, shows all cards and the part in view. It stands beside the board, or below it in a narrow window, so that it covers no card. Clicking it centres the board there.
- "Zoom in" and "Zoom out" beside the map, and pinching, show the board from a quarter of its size to twice as large. "Show all cards" fits all of them in view. Scrolling up and down scrolls the page, unless the board is higher than its area.
- The arrow keys move a card that has the focus, and with it the others when it is selected: 10 pixels, 50 with `Shift`, or one place of the grid while snapping.
- "Move to…" in the [menu](#promoting-an-idea) of a card, and below the board while it is selected, moves it without dragging. It asks for "Left of", "Right of", "Above" or "Below", or in Grid "Before" or "After", and for another idea. The card goes to the first place on that side that covers no other.
- A card dropped partly outside the board is moved inside.
- "Snap while dragging" puts a dropped card at the nearest place on a grid. Places are 146 pixels apart across and 98 down, and start 14 pixels from the corner.
- Every card can always be reached. If a card was placed outside the board, for example in a wider window, the board grows to include it.

### Grid

Cards fill rows in the order of the story's list of ideas. "Columns" goes from 2 to 8 and starts at 4. While a card is dragged the others make room, and on dropping the new order is kept. The arrow keys move a card one place, or one row. The places in Free aren't changed by it.

### Tidy, shuffle and pair

- **"Tidy up"** switches to Free and puts every card at the nearest free place on the grid. Cards are taken from top to bottom, and then from left to right. No two overlap.
- **"Shuffle"** switches to Free and scatters the cards over the whole board.
- **"Pair"** picks two different ideas at random and shows "first + second — what connects them?". With fewer than two it says "Add at least two ideas to pair."

Tidy up and Shuffle are each one step of Undo.

### Selecting and merging

- Click selects a card, and opens nothing. A double click opens its [Idea Inspector](#the-idea-inspector). `Cmd`+click or `Shift`+click adds or removes one. A click on the empty board, or `Escape`, clears the selection.
- From the keyboard, `Return` selects the card that has the focus, also while "Select several" is ticked, and again opens its Inspector. `Space` adds or removes it. By touch, while "Select several" is ticked, a tap adds or removes a card.
- With two cards selected that aren't linked, "Link 2 cards" [links](#linking-ideas) them.
- With two or more cards selected, "Resolve N cards" [resolves](#resolved) them all.
- With two or more cards selected, "Colour" opens the [colours](shared-windows.md#colours) for them. For one, "Change colour" is in its menu, and "Colour" in its Inspector.
- What can be done with the selected cards stands in a row below the board, so that nothing moves under the pointer when a card is selected. It keeps its height while a card is dragged, so that the places to drop it stay where they are. For one card it has "Idea Inspector" and "Move to…". With none it says "Click or tap a card to select it. A double click opens it, to write or sketch on it."
- With two or more cards selected, "Merge N cards" makes one new card: the words of all of them on lines of their own, in the order they were selected, their sketches on top of each other, and the type, colour and place of the first. It also gets their tags, and the scenes and tags that they became. The originals are under [Resolved](#resolved), with "Merged" as the reason. An eraser stroke of a later one also takes away from those before it. If the sketches together are too large, only that of the first idea that has one is kept. A line says "N ideas merged. The first ones are under Resolved, and Undo brings them back."

### Linking ideas

Any two ideas can be linked. A link shows as a plain line between their cards on the board. It has no direction.

- **A new idea from a card:** "New linked idea…" in the [menu](#promoting-an-idea) of an idea, or in its [Inspector](#the-idea-inspector), asks for the words of a new idea and, if the author likes, a few words on the line. The new idea has the type that is chosen for the next one. Its card lies near the first, clear of the others and where it can be seen if there is room, and is selected, so that the next one can follow from it. When it was made in the Inspector, the author stays there, the new idea is in its links, and the board moves to its card if that is out of sight.
- **Two cards that are there:** "Link 2 cards" while two are selected, or "Link to…" in the menu or the Inspector, and then the other idea.
- **A link can have a label,** a few words on the line. "The fairy godmother" and "Glass slippers" could be joined by "creates".
- **Changing one:** clicking a line or its label opens the link, with its label and "Delete link", which asks "Sure?". The Inspector of an idea lists its links, and they do the same. That is also the way for the keyboard. Under each stands the type of the other idea, and its scenes and tags, with the type of each tag. "Go to" beside it opens Ideas if another view is open, selects the other card, and shows all ideas again if the [filter](#used-and-unused) hid that one. The Inspector then shows that idea. One that floats closes instead, because it could lie over the card. Deleting a link leaves both ideas as they are.
- An idea can have any number of links. It can't be linked to itself, and two ideas have one link at most.
- Moving a card moves the ends of its links, also while it is dragged and in Grid. Cards lie over the lines. The line to a card that isn't on the board doesn't show, and is there again when the card comes back. The list in the Inspector has the link all the time.
- When ideas are merged, the new card gets their links to other ideas. If two of them were linked to the same one, the first label counts. Deleting an idea deletes its links, and the highlights of its passages.
- Making, changing or deleting a link is one step of Undo, and so is a new idea with its link. Links and labels are saved in the story.

This is the first version, to find out what authors do with it. These wait until then:

- Arrows, kinds of links, and a longer explanation of a label.
- Links between what two linked ideas became. For now a link stays with the ideas.
- Arranging the cards by their links.

### Against the clock

"5-min burst" shows a bar that fills in five minutes, with "1:20 elapsed, 3:40 left", and puts the focus in the box. At the end it says "Time's up" with "Close". "Stop" ends it early.

## Ideas without a place

An idea can be in the story without a place on the board. Then it isn't on the board and its map, takes no part in "Pair", "Tidy up" and "Shuffle", and no line leads to it. It stands in the list "Unplaced ideas (2)" below the board, with its words, its colour and:

- **"Open"**, which opens the [Idea Inspector](#the-idea-inspector). Everything there works as for any other idea.
- **"Put on the board"**, which lays its card in the part of the board that shows, as one step of Undo. The focus goes to the next idea in the list, or to the card when it was the last.

The list is there only when it has any, and shows them all, whatever [Show](#used-and-unused) says. Search and links from elsewhere go to an idea there as they do to a card. Nothing gives an idea a place by itself: linking, unlinking, resolving and reopening leave it as it is. When ideas are merged, the new one lies where the first one with a place was. An idea that is written on the board, or made as a note on a passage, has a place from the start. A [note on a scene, a chapter, the book or a tag](#a-note-on-a-scene-a-chapter-or-a-tag) has none.

## Used and Unused

"Show" above the board filters the ideas on it: "All", "Used" or "Unused", each with how many there are. It starts on All.

- **Used** is an idea with at least one link to something in the story besides other ideas: a tag that it has, a scene or a tag that it became or was added to, a scene or chapter that it [belongs to](#belonging-to-a-scene-or-chapter) or the whole book, or a passage that it is a note on. Links to other ideas don't count.
- It follows from the links as they are now. An idea whose last such link ends, for example because the tag is deleted, is unused again. Undo brings the link back, and with it "Used".
- The filter only changes what shows. The other cards leave the board, and nothing moves, changes or is saved. "All" shows everything as it was, with the links and places.
- [Resolved](#resolved) ideas are never counted or shown by it.
- A line says "3 of 5 ideas shown." If a change makes the filter hide a card, a line says "The filter hides it now." below the board. What has the focus keeps it. A new idea, and one that a link or "Go to" leads to, is always shown: if the filter would hide it, "Show" goes back to All.
- "Tidy up" and "Shuffle" still arrange all cards, so that none lies on a hidden one. "Pair" picks from those that show.

### Links through hidden ideas

Where hidden ideas lie between two that show, a dashed line joins those two, so that the board still says what belongs together.

- If A is linked to B, and B to C, hiding B gives a dashed line between A and C. A hidden idea with three visible ones around it gives a line between each two of them. Several hidden ideas in a row join the visible ones at their ends.
- A line stops at the first idea that shows. Two ideas have one dashed line at most, also when several ways lead from one to the other. Links between visible ideas stay, with their labels.
- A dashed line has no label, can't be clicked, and is never saved.
- In words it is "Through hidden ideas: Clock, via 1 hidden idea.", in the description of the card for a screen reader, and below the board while it is selected. There also stands "Linked to hidden ideas: Mist." for the direct ones. The number is that of the shortest way.

## Tags on ideas

"In the story" in the [Inspector](#the-idea-inspector) of an idea lists its scenes and tags. An idea can have any of the story's tags without being promoted.

- **"Tag" and "Add tag"** give it a tag from a list of those that it hasn't. New tags aren't made here, but in [Tags](tags.md) or with [Promote to tag](#promoting-an-idea).
- **"Tag: Kindness"** opens the tag, and **"Scene: The ball"** opens the scene.
- **"×"** beside each ends that link. The tag or the scene stays, and so does the idea.
- A tag on an idea isn't in any scene by that. It changes no thread, and no number of scenes.
- The page of a tag lists the ideas that have it under "On ideas:". Those that became the tag are under "From idea:".
- Each is one step of Undo, and is saved with the story.

## Belonging to a scene or chapter

An idea can be linked directly to any number of scenes and chapters, and each of these can have any number of ideas. ["Add note…"](#a-note-on-a-scene-a-chapter-or-a-tag) in the [menu of a scene](shared-windows.md#scene-menu) or of a [chapter](page-frame.md#chapter-menu) writes down a new one that is linked to it, and "Link existing idea…" links one that is there. The idea [shows the link](#the-idea-inspector) in its Inspector, and the scene or chapter [has it among its “Linked ideas”](#linked-ideas). The story, its file and its copies keep it.

The window "Link an idea to “The flight”" lists the ideas on the board. "Find an idea" keeps those with the words typed, anywhere in their text, and says how many there are. Those that begin with the same line also show what comes after it, as in "Fog… At the harbour", and a number if that is the same too. One that is linked directly to this scene or chapter already is off, and says "Linked already". "Link" makes the link as one step for Undo, and no second card. An idea that the words leave out isn't linked, even if it was chosen before. "Cancel" and `Escape` change nothing, and a click outside closes it too. The focus is on the scene or chapter again afterwards.

From the idea it goes the other way. Its [Inspector](#the-idea-inspector) has the part "Linked scenes, chapters and book", apart from "In the story" with what it was promoted to and its tags. A direct link and a promotion to the same scene are two things, and each part ends only its own.

- **"Scene: The ball"** and **"Chapter: The flight"** open the Inspector of what they name, also for what is unplaced, and move nothing. The names are those of now. Where several have the same name, they also have their places, and a chapter outside the book is "Chapter: Unplaced: The flight". When that Inspector closes, the focus is on the link again. If the link has gone meanwhile, it is on the heading of the part.
- **"Whole book"** is an idea's link to the book itself. It has no Inspector to open.
- **"Unlink"** beside each ends that link, as one step for Undo. The scene or chapter and the idea stay. The idea also stays when that was its last link, and its card stays where it is.
- **"Link to scene, chapter or book…"** opens a window like that of "Link existing idea…", with "Whole book", all chapters and then all scenes, and "Find a scene, chapter or the book". Those that are linked already are off.

- **It adds no words.** That is what tells it from ["Add to scene…"](#promoting-an-idea), and from what an idea became. An idea can be linked to one scene in both ways, and ending one of these links leaves the other.
- **Only what was linked:** an idea that belongs to a scene doesn't belong to its chapter by that.
- Two things are linked once at most. Renaming, moving and reordering them changes no link.
- Deleting the scene or chapter ends the link. The idea stays, with its other links, and Undo brings the link back.
- **A link is never done by itself.** A [resolved](#resolved) idea keeps its direct links, as all its others. When ideas are merged, the new one gets those of all, and the originals have none.

### A note on a scene, a chapter or a tag

**"Add note…"** is the one way to write down something about one of these, and what it makes is an idea. It is in the menu of a scene and of a chapter, in their Inspectors under [Linked ideas](#linked-ideas), and in the [Tag Inspector](tags.md#the-tag-inspector) under "On ideas". The [Jotter](finding.md#each-note-is-an-idea) and the card of a scene have the same as "Add note" in their list of notes, and the book has it only there. Words of a précis or a main text have ["+ Add note"](writing-text.md#a-note-on-a-passage-becomes-an-idea), which opens the note beside them at once.

The window "Note on “The flight”" has one [note field](writing-text.md) and the buttons "Save" and "Cancel". Of the colours for words it has only the quick ones, since it is for a short note.

- **"Save"** makes one idea of the type Event, [without a place](#ideas-without-a-place) on the board, and links it to the scene or chapter, or gives it the tag. Both are one step for Undo. Its first line is its title, as of every idea.
- **"Save" without words** makes nothing and closes the window, as "Cancel" and `Escape` do. A click outside doesn't close it, since what was typed would be lost.
- The view stays as it is, with its selection, the turn of the wheel and the place on the page. The focus is where it was before.
- **The tag itself doesn't change,** and neither do its scenes. The field "Notes" of a tag is a text of its own beside that, and makes no ideas.

### Connecting several scenes or chapters

**"Create narrative relationship…"** writes down how several parts of the story are connected, and what for, such as why the slipper must be lost in one scene to be found in another. It is in the [menu of several scenes](shared-windows.md#scene-menu) in every view, and in the [menu of several chapters](page-frame.md#several-chapters), or acts. What it makes is an idea like any other, and no thing of its own kind.

The window "New narrative relationship" has three parts:

- **"Connected"** lists what was selected by kind and title, such as "Scene: Ash", in the order of the story. Which one was selected first says nothing about what causes what. Two with the same title have their places too. "Link to scene or chapter…" adds more, also of the other kind, from a window like that of "Link existing idea…". Beside each one that was added so stands "Take out".
- **"How are they connected?"** is a [note field](writing-text.md) for the author's own words. Below it stand some ways in which parts can be connected, as a help. None has to be chosen, and none is kept.
- **"Kind"** is Narrative Relationship at first, and can be any [type](story-model.md#types-of-tags) of an idea.

- **"Save"** makes one idea [without a place](#ideas-without-a-place) on the board, which [belongs](#belonging-to-a-scene-or-chapter) to all of them. That is one step for Undo.
- **"Save" without words** makes nothing. The window stays open and says "Say how they are connected first."
- **"Cancel"** and `Escape` leave nothing behind. A click outside doesn't close it, since what was typed would be lost.
- Afterwards it is among the [linked ideas](#linked-ideas) of each, and in Ideas. It is edited in its [Inspector](#the-idea-inspector), from whichever end it was opened.

### Linked ideas

The Open and Unlink icons sit together at the top right of each card. The words wrap around them so writers can read more ideas without scrolling. Each action names its idea for screen readers and shows a tip on hover or keyboard focus.

The [Scene Inspector](shared-windows.md#scene-inspector) and the [Chapter Inspector](page-frame.md#chapter-inspector) have the part "Linked ideas (2)", with a small card for each idea on the board that is linked directly to this scene or chapter. A chapter doesn't list those of its scenes, and what a scene [came from](#the-link-back) stands apart from them. The heading folds the part, which is remembered on this device for all scenes and chapters together.

- **The title** of a card is the first line of the idea, or its passage. Where several begin alike, what comes next is there too. Pressing it shows the notes, which are the lines below it. An idea without notes has only its title.
- **Its type and its colour** stand below that in words, such as "Event. Coloured Blue", since the colour of the card alone wouldn’t tell everyone.
- **"Open"** opens the [Idea Inspector](#the-idea-inspector). When that closes, the focus is on "Open" again, or on the heading of the part if the card isn't there any more.
- **"Unlink"** ends this one link, as one step for Undo. It resolves and deletes nothing. The focus goes to the next card, or to "Add note…" when none is left.
- **"Add note…"** and **"Link existing idea…"** open the windows of the menu. In the Chapter Inspector these links are made and ended at once, and don't wait for "Save".
- **"Resolved (1)"** at the end is folded each time the Inspector opens, and is there only when a [resolved](#resolved) idea is linked. Its cards are the same.

### The lightbulb

A scene with an idea on the board that is linked directly to it has a small lightbulb. It shows wherever the scene has its stamps: on both layouts of the [wheel](wheel.md#reading-a-scene), on the cards of Overview and Detail, in List, and in the contents of Text. It works the same for an unplaced scene.

- **Using it** opens the Scene Inspector of that scene with "Linked ideas" unfolded and in sight, and with the focus on that heading. It moves, turns and renames nothing.
- **It goes** when the last of these ideas is unlinked, resolved or deleted, and comes back with "Reopen" or Undo. Nothing stands in its place meanwhile. A resolved idea can still be read in the Inspector.
- **Only for the scene itself.** An idea of its chapter doesn't light it.
- On a card and in the contents of Text it is a button, "Linked ideas of Ash (2)". On the wheel and in List a scene is one thing to choose, which can't hold a button. There the bulb is for the pointer, a screen reader says "2 linked ideas" with the scene, and "Linked ideas (2)" in the [menu of the scene](shared-windows.md#scene-menu) does the same for everyone.

**A chapter or an act has one too,** for the ideas that are linked directly to it, and never for those of its scenes. It stands beside the title in Overview, Detail, List and the contents of Text, over the [wheel of a chapter](wheel.md#a-wheel-for-each-chapter), and at the end of the chapter's [band](wheel.md#chapters-on-the-wheel) on the wheel of the book. It opens the [Chapter Inspector](page-frame.md#chapter-inspector) in the same way. A band is a button already, so there the bulb is for the pointer, its name says "Arrival, 2 scenes, 1 linked idea", and the [menu of the chapter](page-frame.md#chapter-menu) has "Linked ideas (1)". "Unplaced" is no chapter and has none.

## Resolved

"Resolved", below the board, holds the ideas that the author has dealt with, and the originals of merged ones.

Any idea on the board can be resolved: with "Resolve" in its menu or its Inspector, with "Resolve N cards" for several, or by dragging its card to "Resolved". An idea that is a [note on a passage](writing-text.md#a-note-on-a-passage-becomes-an-idea) can also be resolved beside its passage. It is one idea in all these places, so it leaves the board and the margin together.

- **It keeps everything:** its words, passage, type, colour, sketch, pictures and tags, its links to other ideas, what it became, and what it [belongs to](#belonging-to-a-scene-or-chapter). Its words, its passage and its sketch can be read under "Resolved".
- **None of that shows elsewhere meanwhile.** The board has no line to it and no path through it, and the Inspectors of other ideas, scenes and tags don't name it, apart from "Resolved" in the [linked ideas](#linked-ideas) of a scene or chapter. The highlight of its passage stays in the text without being seen, so the passage is still right when the words around it have changed. The other notes of the scene are numbered without it.
- **"Reopen"** brings it back, from here or from [All notes](finding.md#all-notes), to the board and to its passage, with all its links. Its card lies where it was, or beside that if another card is there now. One [without a place](#ideas-without-a-place) is in its list again.
- **Undo** and Redo do the same as one step.
- A resolved idea is never on the board, whatever is filtered or reloaded, and takes no part in "Pair".

**Merging is something else.** It hands what the originals were joined to over to the new idea, so they keep only their words, type, colour, sketch and pictures. A note on passages also keeps the words of each, on a line of its own. Reopening one brings that back and no links. The other originals stay under "Resolved", and the merged idea stays as it is.

Older versions called this "Retired" and ended the links of such an idea. A story from then opens with these ideas under "Resolved", without the links that they had lost. The [story file](story-file.md) still has the old word.

## Promoting an idea

Right-clicking an idea opens its menu. A long press does the same by touch, and the menu key or `Shift`+`F10` from the keyboard.

| Item                   | What it does                                                           |
| ---------------------- | ---------------------------------------------------------------------- |
| **"Idea Inspector"**   | Opens [everything about the idea](#the-idea-inspector)                 |
| **"Promote to scene"** | Makes a new unplaced scene from the idea                               |
| **"Promote to tag"**   | Makes a new tag from the idea                                          |
| **"Add to scene…"**    | Offers the story's scenes, and adds the idea's words to the chosen one |
| **"New linked idea…"** | Makes [a new idea that is linked](#linking-ideas) to this one          |
| **"Move to…"**         | Moves the card [beside another](#free)                                 |
| **"Link to…"**         | [Links](#linking-ideas) the idea to another idea                       |
| **"Resolve"**          | [Resolves](#resolved) the idea                                         |

Ideas may be promoted into other things later, so the menu, the links and the story file must have room for more kinds of target. There are none besides scenes and tags now.

- **To a scene:** the scene is unplaced, and goes after the other unplaced ones. Its title is the idea's first line, cut at 80 characters, or "New idea". If the text is longer than 80 characters or has several lines, all of it becomes the précis. A line says "New unplaced scene made: title".
- **To a tag:** the tag has the [type](story-model.md#types-of-tags) of the idea, and with it the same sign and colour. A colour that the author gave the idea isn't handed on. The tag's name is the idea's first line, cut at 80 characters, or "New idea". If the text is longer than 80 characters or has several lines, all of it becomes the description. The tag isn't linked to any scene yet. The idea keeps the tags that it had, and gets this one besides. A line says "New tag made: name. Its type is Location." If a tag with that name exists, no new one is made: the idea is linked to that tag, whose description stays as it is, and the line says "Linked to the tag: name", with its type. Both keep their own type. If the two differ, the line goes on: "The idea stays Location."
- **Added to a scene:** the words become a new paragraph at the end of the précis, whose formatting stays. A line says "Added to title".

"Add to scene…" opens a small window with a list of the scenes, and isn't in the menu while the story has none. After each of these the idea stays on the board where it was, with its links and labels, and the focus stays on it or on the button.

A sketch isn't copied. It stays with the idea, and can be reached through the link. Each of these is one step of Undo.

### The link back

This is the link between an idea and what it became. It isn't one of the labelled links between ideas.

- An idea is linked to every scene and tag that it was promoted into or added to. It can have several, because it stays on the board and can be promoted again.
- In its [Inspector](#tags-on-ideas) stands what it became, as "Scene: The ball" or "Tag: Glass slippers", with the name that this has now. Clicking the name opens the scene in the Scene Inspector, or the tag in the [Tag Inspector](tags.md#the-tag-inspector). "×" ends the link.
- The Scene Inspector and the page of a tag show "From idea:" with the first words of each linked idea. Clicking it opens Ideas with that idea selected and shown. Its own Inspector doesn’t open by itself, so that the one that led there stays in sight.
- The words were copied, so changing one side doesn't change the other.
- Deleting a scene, a tag or an idea ends its links, and leaves the other side as it is.

### Dragging onto a scene

The column "Turn into scenes" has "+ New unplaced scene, drop an idea here", and below it the story's scenes: "Unplaced scenes" and then "Placed scenes". Dropping an idea there does the same as "Promote to scene" or "Add to scene…". The place under a dragged card is marked. Near the top or bottom of the list, a held card scrolls it. Several selected cards that are dropped together each become a scene, or are added one after another in the order they were selected, in one step of Undo. In a window up to 1,100 pixels wide the column is below the board.

## The Idea Inspector

An [Inspector](common-rules.md#inspectors) with everything about one idea on the board, which stands beside the page, or floats over it. The board and every other view can be used meanwhile, and several ideas can be open at once. It opens with a double click on a card, with `Return` on the card that is selected, with "Idea Inspector" in the [menu](#promoting-an-idea), and with the button of that name below the board, for touch and voice. The focus goes to its words. When it closes, the focus goes back to the button that opened it, or else to the card. Selecting another card leaves it as it is, unless it [follows the selection](common-rules.md#inspectors).

It has, from top to bottom:

- Its type, with the same list as for the next idea, and what the chosen one means.
- "Words", a [note field](writing-text.md) with the same tools, keys and colours as the Jotter. They are kept with each key, and show on the card at once, [without their formatting](#formatted-words). An idea can't be left without words: then "An idea needs words." shows, and the last ones come back. A note on a passage can, because it has the passage.
- For a note on a passage, "Passages": each one in quotation marks, in the order of the story and then of the texts, with a [button to its place](#from-a-passage) that has the title of the scene and the number of the note there, and "Unlink". One that is gone says "Passage unavailable", and its button opens the scene at the note, where it can be attached again. After "Unlink" the focus goes to the passage beside it, or to "Words" when none is left. An idea without words of its own keeps those of the last passage that goes, so that its card is never empty.
- "Promote to scene", "Promote to tag" and "Add to scene…", as in the [menu](#promoting-an-idea).
- Its [links](#linking-ideas), the [scenes and chapters](#belonging-to-a-scene-or-chapter) that it is linked to directly, and its [scenes and tags](#tags-on-ideas).
- "Pen", "Marker" and "Eraser", four ink colours, "Undo" and "Clear", then the drawing area, "Finger draws", and the size, as "12.4 KB of 100 KB."
- Its [pictures](story-model.md#looking-at-pictures), if it has any.
- "Colour" and "Resolve".
- "Delete", which asks "Sure?" and deletes on the second click. Undo brings the idea back.

It closes when the idea is resolved, merged or deleted, here or on the board. The focus then goes to the box for the next idea, or in another view to its tab.

**An idea that is [resolved](#resolved)** opens in the same Inspector from the [linked ideas](#linked-ideas) of a scene or chapter. It says "This idea is resolved. Reopen it to change it." There its words, its sketch and its type can be read, as under "Resolved" on the board, and nothing can be changed. "Reopen" brings it back, and the Inspector then has everything, with the focus on the words.

### Formatted words

The words of an idea can be bold, italic, underlined and coloured, and can have lists. They are one text, whether they are written in the Inspector, beside a passage or on the card of a scene in Detail.

- **Where an idea has little room it is plain:** on its card on the board, in lists, menus and names, and in what a screen reader says of them. Each paragraph and item is a line there. [Search](finding.md#search) looks in the same plain words.
- **Under [Resolved](#resolved)** the formatting shows.
- **It goes along** when ideas are merged, when all the words become the précis of a scene or the description of a tag, and when they are added to a scene. A title or a name that is made from the first line is plain.
- **A story from before this** has the same words as it had, with each line as a paragraph, also the empty ones. Several spaces in a row become one, as in every formatted text. The steps that can be undone are taken over in the same way.

### Drawing

- The drawing area is 620 by 520 units and scales to the panel.
- Widths are 3 units for the pen, 14 for the marker and 22 for the eraser. The marker is see-through, at 40%. The eraser takes away only what it touches.
- Choosing an ink colour while the eraser is on switches to the pen.
- A pencil or stylus draws, wider with more pressure: the width times (0.6 + pressure), where pressure is from 0 to 1. A stroke has one width, which goes by the average pressure. A finger scrolls the page, unless "Finger draws" is ticked. A mouse draws.
- A tap makes a dot. Points less than 3 units apart, across and down together, are left out.
- "Undo" here takes back the last stroke only. "Clear" asks "Sure?" and then removes the whole drawing. The words stay.
- Each finished stroke is saved with the story, and can also be undone with the app's Undo.
- A drawing may take 100 KB (102,400 characters) when saved. Above 80% it says "Nearly full." A stroke that would go over isn't kept, and it says "This sketch is full. Undo, erase or clear some of it to keep drawing."
- The ink is saved as a number, so it takes other colours when the skin changes. They are in [Appearance](appearance.md#ideas).

## How a drawing is saved

A drawing is a list of strokes, separated by `/`, in the order they were drawn. A stroke is `kind and colour` `:` `width` `:` `points`.

| Part            | Value                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind and colour | `p` pen, `m` marker or `e` eraser, then the number of the ink colour, from 0 to 3                                                                 |
| Width           | The width in units times 10, rounded, in base 36                                                                                                  |
| Points          | Whole numbers in base 36, separated by `.`: first the x and y of the first point, then for each later point the difference from the one before it |

Base 36 uses the digits 0 to 9 and the small letters a to z. Differences can be negative, with `-` before the digits.

Example: `p0:u:2s.1e.5.-3/e0:64:0.0` is a pen stroke in the first colour, 3 units wide, from (100, 50) to (105, 47), and then an eraser dot of 22 units at (0, 0).

When reading, skip a stroke that has fewer than three parts, another kind, fewer than two numbers, or something that isn't a number. A colour that isn't from 0 to 3 is 0, and a width that isn't a number above 0 is 3. A number beyond a million, up or down, isn't a place, and counts as no number. When a [story file](story-file.md#files-with-mistakes) has such strokes, the window about its mistakes says so.

## Telling ideas apart

Ideas may have the same words. Their cards, and all lists and messages, then call them "Midnight, 1 of 2" and "Midnight, 2 of 2" for screen readers and in lists, in the order of the story’s ideas. The card itself shows only its words.

## Not saved

Free or Grid, the filter, the number of columns, snapping and the selection start again each time the view opens. The tool, the ink and "Finger draws" stay as long as an Idea Inspector is open, also when it goes to another idea.

## Checks

- Linking two ideas with the label "creates", moving both, and saving and loading the story leaves them joined, with the label. Deleting one of them removes the link, and Undo brings back both.
- Promoting the idea "Glass slippers" to a tag makes a tag with that name and no scenes. The tag shows "From idea: Glass slippers", and the idea, still in its place, names the tag. After saving and loading the story, both still do.
- Promoting that idea to a scene too leaves it linked to both. Removing one link leaves it used, and removing the other makes it unused. Undo and loading a saved story agree with that.
- "Add note…" on a scene of a turned wheel adds one idea without a place, and the wheel is turned as before. One Undo removes the idea and its link.
- An idea without a place is in the list after saving and loading. "Put on the board" gives it a card, and Undo takes that away again.
- "Unlink" on one of two chapters leaves the other link, and Undo brings the first back.
- "Link existing idea…" on two chapters and a scene gives one card with three links, and what is changed on that card is changed for all three.
- An idea that belongs to two chapters and a scene still does after renaming and moving them, saving and loading. Deleting one chapter ends that link only, and Undo brings it back.
- With A linked to B, B to C, and only B used, "Unused" shows A and C with a dashed line. "All" shows the three as they were.
- With an idea "Fog" on the board, dropping it on a scene whose précis is one bold paragraph gives that paragraph, still bold, and then "Fog".
- An idea of 81 characters makes a scene whose title has 80, and whose précis has all 81.
- Reading and writing the example drawing gives the same text.
- A note "She will regret this" on a passage in scene 2 is on the board with the title of scene 2. Changing its words on the board changes them beside the passage. Deleting the passage leaves the idea.
- "Blodgett’s disease causes purple spots", linked to "Dr Elizabeth Dowling" in the first act and to "Purple spots" in the third, is one card with two passages. Changing its words at either one changes them at both. Unlinking or deleting one leaves the other, and Undo brings it back.
- Merging three cards and pressing Undo once brings back all three and removes the new one.
