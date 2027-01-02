# Text

The same story as in the other views, as one long page to write on and to read. One scene follows another in a single scroll.

**What it is for:** to write the story from beginning to end, and to see how it reads. The page is spacious and quiet, and what isn't text stays small or out of sight until the author asks for it.

## The page

- The chosen chapters follow each other in story order, each with its title as a heading. The [single chapter that the app made](story-model.md#kind-of-story) has none. A chapter without scenes says so and has "+ Add scene".
- Under it stand its placed scenes in their order, **also the empty ones,** so that a plan can be filled in from any point. Each has its title as a heading, with "Scene Inspector" beside it, then its [précis](story-model.md#a-scenes-précis-and-main-text) if there is one, under the small heading "Précis" and in a quiet colour, and then its main text.
- **Both are written right there.** A click, a tap or `Tab` puts the caret into them, without a mode and without a window. An empty main text says "Write this scene here...". A scene without a précis shows none, and gets one in the Scene Inspector. The précis is never copied into the main text.
- The text is set like a page of a book. The column is about 65 characters wide, the letters and lines are roomy, and the first line of each paragraph but the first is indented. There are no ruled lines and no boxes. A [skin](appearance.md#what-a-skin-may-change) can change the look, but must keep it comfortable to read for a long time.
- Unplaced scenes aren't part of the page, because they have no place in the story yet. The contents list them, and the bar says how many there are.
- Opening the view scrolls to the scene that was last clicked in any view, or else to the start.
- A long story opens and scrolls without a delay that can be seen.
- Without any scene and without chapters of the author's own, it says "No scenes to write yet." and offers "+ Add scene".

A tag or stamp filter [fades](common-rules.md#how-things-fade) the other scenes. [Following a tag](tags.md#following-a-tag-through-the-story) leaves them out.

## Writing

It is the [editor of the Scene Inspector](writing-text.md) without its paper, so formatting, pasting, names of tags and smart quotes work the same. As there, the précis has no smart quotes.

- **A scene ends where its text ends.** Each précis and each main text is a field of its own. Typing, pasting, `Cmd`+`A`, `Backspace` and `Delete` never reach a heading, a précis or another scene. Marking words across several scenes is for copying only.
- **The format tools** show while a text has the focus, below the bar or, when it is away, at the top of the window. In the order of `Tab` they come right before their text. A line beside the text shows which one has the focus.
- **The page keeps still.** Writing never moves the line that is written on, unless it would leave the window or lie under the tools. While a mouse button, a pen or a finger is down in a text, nothing moves for the tools, and they let the press through, so that it ends as a click on what it began on. The line comes out from under them afterwards. What changes elsewhere, such as in the Scene Inspector, leaves the line being read where it was.
- **Titles and tags** are changed in [the Scene Inspector](shared-windows.md#scene-inspector). "Scene Inspector" beside the title opens it, and so does a double-click on the title. After closing it, the focus is there again. Both can be written in side by side, and each shows at once what the other changes.
- The scene that is written in becomes the one that was last clicked.

## Moving words

"Move to…" among the tools of a main text moves the selected words to another place. It opens a window that says how many words there are, and has these places:

- the start or the end of this scene, the end of the previous scene, or the start of the next one. Those are the placed scenes in story order, also across chapters;
- a new scene right after this one, or a new unplaced scene, which has the words as its main text;
- a new note on this scene in the [Jotter](finding.md#each-note-is-an-idea), for what is cut;
- another scene, chosen by chapter and scene, at the start or the end of its text.

A place where the words can't go is off and says why, such as "This is the first scene" or "They are there already".

- **Nothing is lost or doubled.** Paragraphs, lists and formats stay. Words from the middle of a paragraph become a paragraph of their own, and what was on both sides of them stays one paragraph. Whole paragraphs leave no empty one behind. They take the line breaks at their ends along, and a line inside a paragraph leaves no empty line. When the selection begins in one paragraph and ends in another, what is left of the two stays apart.
- **A [note](writing-text.md#a-note-on-a-passage-becomes-an-idea) goes along** when all of its passage is selected, also a [resolved](ideas.md#resolved) one. It stays the same idea with the same links, and belongs to the new scene. The Jotter can't hold a passage, so it is off then, and the window names a new unplaced scene instead. When the selection cuts through a passage, the window says which, and nothing can be moved.
- **One Undo** takes all of it back, also the new scene. After a move the focus is on the title of the scene that the words left, so that `Cmd`+`Z` does that too, and not what was typed before.
- The tags of both scenes stay as they are. "Cancel" and `Escape` change nothing, and go back to the text with the words still selected.

## Notes in the margin

"+ Add note" makes a [note on the selected words](writing-text.md#a-note-on-a-passage-becomes-an-idea), in the précis or the main text, and opens it beside them with the focus in its field. It is the same note as in the Scene Inspector and the same idea as on the Ideas board, so a change in one place shows in all of them. "Link existing idea…" beside it does the same with [an idea that is there](writing-text.md#one-idea-on-several-passages). Cancelling gives the focus back to the text.

- **Each note stands beside its passage.** Where two passages are close, the later note moves down below the one before, so none covers another. A note shows its number and its first words. The one that is open shows its field and all that can be done with it, as in [the Notes column](writing-text.md#the-notes-column).
- **From one to the other:** a click on a highlight opens its note and leaves the caret in the text, and `Option`+`Return` takes the focus there. The passage at the top of an open note, of which up to four lines show, is "Go to passage", and leads to the words while the note stays open. "Close" and `Escape` give the focus to the note’s own button. When that is outside the window and the passage isn’t, the focus goes to the passage instead, so that it can be seen. Only the format tools can then need room.
- **Opening, writing in and closing a note never scroll the page.** An open note stands where its button was, also when its passage is far away. Only when it wouldn't fit in the window there is it higher, over what is before it. "Go to passage" puts it beside its passage again, or below that paragraph in a narrow window. There the numbers move up when the note before them closes, and a note that opens goes with its number, while the text stays. A note that closes above what is read, such as in the scene before, moves nothing there. One that closes at the very end leaves its room blank until another view opens.
- One note is open at a time. The others are one stop each for `Tab`, after the text of their scene.
- The numbers start at 1 in each scene, first in the précis and then in the main text. A new note changes only those after it in its scene. They stand small before each highlight.
- **Where the page is too narrow for a margin,** the numbers of the notes are a row of buttons below the text of their scene, and a note that is opened there takes the place of its number. One that is opened from its highlight, or was just made, lies directly below the paragraph of its passage. The page has a margin from 880 pixels.
- A note whose passage is gone comes after the others.

### All notes as one list

"Position of margin notes" in the [Text settings](#text-settings) says where the notes are, and is where the author chooses it. They begin "In margin". "Floating", "Dock left" and "Dock right" take all of them out of the margin into the window "Margin notes", which scrolls by itself. The bar has no button for this, as the space above the text is for writing.

- **The list** has the notes that the margin had, in the order of the story, below the title of each scene, since the numbers start at 1 in each. They look and work as in the margin. A scene without notes isn't in it.
- **They are the same notes and not copies.** Each is in one place only. An open note moves with its field, so that what is being written, the caret and what `Cmd`+`Z` takes back in it stay. The numbers and highlights in the text stay too.
- **A highlight opens its note in the list,** and "+ Add note" puts the new one there. The list scrolls to it, and the text stays where it is. "Go to passage" leads to the words as before. A note that closes gives the focus to its own button in the list.
- **It follows the selection if the author wants.** With "Follow selection" on, it has all notes of the scene that is selected, in any view, those on the précis too, also while the précis is hidden. Without a note it says so. Turned off again, it stays with the scene that it has, and "Show all notes" in it brings back the whole list. A click on the highlight of a note in another scene does that too. With each of these the list shows its notes anew, so that `Cmd`+`Z` in a field begins there, and "Undo" of the story takes back what was written before.
- **Back to the margin** go all of them with "In margin" in the [menu of the window](#where-notes-stand), its "×" or `Escape`, which give the focus to the gear, or with the choice behind the gear, which keeps it. The line being read stays where it is, both ways. An open note then stands beside its passage.
- **The list waits while it can't show:** when no note shows any more, such as with "Show margin notes" off, and in a window below 760 pixels unless it is [kept across tabs](#where-notes-stand). As soon as there are notes and room again, it is back where the author had it. A list that is kept needs no room: in a narrow window it is back in the dock at the bottom as soon as the notes show. A list that is collapsed or shows one scene waits for an open note in the margin to close first, as it may have no place for it. One that follows the selection comes back at the scene that is selected by then. The focus and the caret stay in the note that is being written both times, and nothing is lost. When another view opens, a list that isn't kept goes back into the margin, and Text begins with one.
- The window moves and changes its size as [the others](common-rules.md#inspectors) do. The device remembers where it floated and its size, and not that it was open or docked. It is never in the story, nor a step of Undo.

### One note in a window of its own

"Detach note" in an open note of the margin, or of the floating list, opens it in a window, which floats over the page at first, with the focus in its field. The title says the scene and the number. Several notes can have one each, and the author writes on in the text, or opens other notes, meanwhile.

- **In its place** stays a button with its number and "Open elsewhere". It gives the focus to the window, and so does `Option`+`Return` on the highlight. A note never has two windows. A click on the highlight leaves the caret in the text.
- **In the window** is all that the note has in the margin. "In margin" in its [menu](#where-notes-stand), "×" and `Escape` put it back where its button is, in the margin or the list, and the button has the focus. If that is out of sight and the passage isn't, the passage has it. The text stays where it is.
- **When the notes are hidden** with "Show margin notes" or "Prose only", the window stays and its button goes. The note that is put back then is hidden with the others. The same goes for a note whose scene isn't shown any more, or whose précis is hidden. "Go to passage" opens the Scene Inspector at the words there.
- **A note that is deleted, resolved or unlinked** closes its window. Undo brings it back in the margin, and not the window.
- **In a window below 760 pixels** no note can be detached, and those that aren’t kept across tabs go back below the text. The one that had the focus opens there, with the focus in its field.
- **It never goes to another passage,** whatever is selected, and so has no "Follow selection".
- All of them go back when another view opens, unless they are kept across tabs. The device remembers the place and size of the first window, of the second and so on, and not which notes they had.

### Where notes stand

The list and the window of one note have "⋮" and "×" in their title, as [the Inspectors](common-rules.md#inspectors) do. Nothing in the menu changes a note, what is written in it, its passage or the story, and the line being read in the text stays where it is.

- **Where it is:** "Dock left", "Dock right", "Float", or "In margin", where each note stands beside its own passage. In a dock the text has the room beside it, and the window stays even when the page gets too narrow for a margin. A note whose passage is gone has no such place. "In margin" is dimmed then and says so, and "×" puts the note after the others.
- **"Keep across tabs"** is off at first. When it is on, the window stays in every view, and the note can be written in there. The list has the notes that Text had when it was open last. "Go to passage" opens Text at the words. Back in Text the window is still there, and the margin has "Open elsewhere" for a single note. Closing the window in another view puts the note back just the same.
- **"Collapse"** leaves a strip. A click on a highlight opens the list again.
- **In a window below 760 pixels** the ones that are kept stand in the dock at the bottom, with the Inspectors. Their menu has only "In margin" as a place.
- They aren’t counted as [the one Inspector](common-rules.md#one-inspector-at-a-time).

## The bar

It stands above the page, with "Contents", "Find and Replace" and "Total N words", which counts the main texts that are shown. At its right end is the gear for the [Text settings](#text-settings). It slides away as soon as the author scrolls down, and comes back on scrolling up or with `Tab`. When the view opens at a scene by itself, the bar stays.

`Delete`, `U` and the arrow keys never act on scenes here. Outside a text, the arrow keys, `Space` and `Page Down` scroll the page. There is no menu for scenes.

## Text settings

["View options"](common-rules.md#settings-and-views), the gear in the bar, opens a drawer with three switches and the position of the notes. The device remembers the switches, and none of it changes anything in the story.

- **"Show précis"** is on at first. Off, no scene shows its précis, nor the notes on words in it, which would stand beside nothing. `Cmd`+`Z` in a précis still takes back what was written there before it was hidden.
- **"Show margin notes"** is on at first. Off, there is no margin, and the text has no highlights and no numbers. "+ Add note" still works: the new note shows below its paragraph with its highlight, until it is closed. As it has no button, the focus then goes to its words.
- **"Position of margin notes"** has "In margin", "Floating", "Dock left" and "Dock right" for [all notes at once](#all-notes-as-one-list). It counts at once, keeps the focus, and agrees with the menu of the window "Margin notes". A [detached note](#one-note-in-a-window-of-its-own) keeps its own place. When notes can't be anywhere else it is off, still has the author's choice, and a line says why: the notes are hidden, "Prose only" is on, the window is below 760 pixels, or the text has no notes.
- **"Prose only"** is off at first, and stays on until it is switched off. It hides the précis, the notes, and the row above each scene with its title, its intensity and "Scene Inspector". The titles of the chapters stay, and between two scenes of a chapter is a small "* * *". For a screen reader the title of each scene is still a heading there, and the contents lead to it. The two other switches can't be changed meanwhile, and count again afterwards as they were.

The text is written as before with every choice, and **the line being read stays where it is** on the screen. If it was in a précis that goes, the text of its scene comes there.

## The scene that was clicked

A click or a tap anywhere in a scene makes it the scene that was last clicked, which the [Jotter](finding.md#jotter) and the Scene Inspector follow: its title, its texts, its notes in the margin, or the space between them. So does the caret in one of its texts, however it got there, and choosing it in the contents. Scrolling doesn't, nor does the scene that the contents mark as being read. So a page of the Jotter that was chosen by hand stays while the author reads on.

## The contents

A list of chapters and scenes at the left. "Contents" in the bar shows and hides it, and so does its "×". It starts hidden. It is for finding the way and for changing the order. It lists the chosen chapters with their placed scenes, and after them all unplaced scenes under a heading of their own. It stays in sight while the page scrolls. In a window up to 700 pixels wide it lies over the text, and goes when a scene is chosen.

- Clicking a scene scrolls the page to it. The scene being read is marked in the list as the page scrolls. Choosing it with `Return` also takes the focus to its title in the text. Clicking a scene that isn't on the page, because it is unplaced, opens it in the Scene Inspector.
- A row shows the title, the number of words in the main text, and stamps.
- "+ Add scene" on a chapter's heading adds "New Card" after the chapter's last scene and opens it in the Scene Inspector. On the heading of the unplaced scenes it adds an unplaced one.
- Dragging a scene onto the top half of another puts it before that one, and onto the bottom half after it. It takes the other scene's chapter, and is placed or unplaced like that scene. Dropped on the rest of a chapter, it goes to its end. A finger drags it by its grip.
- A click on the grip, or `Return`, asks for a chapter and a position, like ["Move to…"](shared-windows.md#scene-menu).
- `Cmd`+`Left` and `Cmd`+`Right` on a row move its scene one step through the story, [as in every view](common-rules.md). No other key acts on scenes here.
- Clicking a chapter's heading folds or unfolds it in the list. The page isn't folded. "Fold all" and "Unfold all" do it for every chapter.
- The edge of the list can be dragged, and moved with the arrow keys when it has the focus. "Narrower" and "Wider" at the top of the list do the same with a click. The list is 180 to 800 pixels wide and starts at 300. The text always keeps at least 300.
- What is folded, the width, and whether the list shows are remembered on this device.

## Find and Replace

"Find and Replace" in the bar opens a panel at the left, in the place of the contents, and the focus goes to "Find". Opening one of the two closes the other, and the contents come back when the panel closes. Its width is that of the contents. In a window up to 700 pixels wide it lies over the text. "×" and `Escape` close it, and the focus goes back to the button. What was typed and chosen stays while the view is open.

The [search](finding.md#search) in the top bar only reads. This is the one place that changes words in many texts.

**What is searched.** Words are looked for as they were typed, within one text at a time. "Match case" and "Whole words" are off at first.

- **Where:** "The whole book" at first, or this chapter or this scene, each with its title. In a play the chapter is the act. They are those of the [scene that was clicked](#the-scene-that-was-clicked). One that isn't there can't be chosen and says why, and when it goes away later nothing is searched, never something larger. The unplaced scenes are left out, unless "With the unplaced scenes" is ticked for the whole book.
- **Texts:** the main texts at first, the précis, and the notes in the [Jotter](finding.md#jotter) on what is searched, in any combination. A note on several things counts once. Titles, tags, other ideas, resolved notes and notes that are only on a passage are never searched.

The panel says how many matches there are, where, and in which texts. It changes at once with the story and with what is chosen.

**The list** shows each match with its scene, its text and the words around it. It shows 100, and more with a button. A tick takes a match out of "Replace all". Choosing one, "Next" and "Previous" show it in the text, where its words are marked, and the focus stays. `Return` in "Find" is "Next". It goes to the first match also right after the last letter was typed, when a long story still takes a moment to be searched. At the one that was chosen, "Go to these words" takes the focus to them and selects them. Where the text isn't on the page, that is "Open this scene" or "Open this note".

**Replacing.** "Replace" changes the match that was chosen, and goes on to the next. "Replace all" changes every match with a tick, and its name has their number. Each is one step for Undo, with the formats and the passages of notes, however soon it follows another change. The new words have the format of the first letter that they replace. A match inside the passage of a note stays in that passage. After "Replace all" the new words are left out, also when they contain the old ones, so that a second press doesn't change them again. While the list is still being made, "Replace all" waits and says so, since the author hasn't seen yet what it would change.

Some matches are never part of "Replace all". They say why, and "Replace" asks first:

- A match that is only partly in the passage of a note. The note stays, and the new words belong to its passage.
- A match that is all of a passage, when nothing takes its place. The note stays without a passage.
- A match in a note that is also on something which isn't searched. It changes there too.

When a text has changed since the matches were found, nothing is replaced, and the panel says so.

## Checks

- Moving the second of two equal sentences to the scene before takes that one, and one Undo puts it back in its place.
- Moving two paragraphs with a note to a new unplaced scene leaves one card for the note on the Ideas board, which leads to the new scene.
- With notes on two words of one line, both can be read in the margin, and neither covers the other.
- With notes in two scenes, "Floating" shows both scenes with their notes, and none is in the margin. Typing in one and then making the window narrow leaves the caret where it was.
- "Detach note" on two notes opens two windows, and the margin has two buttons "Open elsewhere". Deleting the first note and "Undo" bring it back in the margin, and only the second window is open.
- With a detached note docked at the left and kept across tabs, the author writes in it in Scenes. "Go to passage" opens Text with the focus at the words.
- With "clock" twice in a scene and a note on the second, writing before it leaves the highlight on the second.
- With three scenes of which the second has only a précis, the author clicks below that précis and types. The précis stays, and the story has a main text for the second scene.
- `Cmd`+`A` and `Delete` in the second scene empty its main text, and all else on the page stays. `Backspace` at its start and `Delete` at its end do nothing.
- Moving a scene to another chapter in Scenes moves its text in the page.
- Writing in the Scene Inspector changes the page at once, and the line being read stays where it was.
