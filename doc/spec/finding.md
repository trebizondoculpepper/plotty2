# Finding things

Search, All notes and the Jotter. All can be used from any view.

## Search

"Search", with a magnifying glass, is a field at the top of every page. It grows when it gets the focus, by a click, a tap or `Tab`, and lies over the page, so that nothing moves. `Cmd`+`K`, or `Ctrl`+`K` on other computers, goes to it from anywhere but a text, a menu or a dialog, where the keys keep what they do there. On a Mac, `Ctrl`+`K` stays the key that deletes the rest of a line.

The results show while the author types. Capitals don't matter, and signs are only signs. Straight and curly quotes and apostrophes find each other. Everything stays in the browser. Searching changes nothing in the story, and no filter. Opening a result keeps the chapters that are chosen, except for a note, which shows as from All notes.

### What is searched

The results are in groups, in this order. In a group they are in the order of the story, and commands in that of the page.

| Group    | What it finds                                                                                                       | Where a result leads                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Scenes   | Titles, précis, the words of stamps, and prompts that the app didn't write                                          | The field in [the Scene Inspector](shared-windows.md#scene-inspector)                                                 |
| Text     | The main texts                                                                                                      | "Main text" in the Scene Inspector, which opens if it is folded                                                       |
| Chapters | Titles. In a play the group is "Acts"                                                                               | The tab of the chapter, which gets the focus and isn't chosen. One that is unplaced opens its Inspector, on the title |
| Tags     | Names, each other name, descriptions and notes of tags, and their roles in scenes                                   | The field in the [library](tags.md#by-tag), or in the Scene Inspector                                                 |
| Ideas    | Ideas, among them the notes in the [Jotter](#jotter), also resolved ones and their passages, and the words on links | The card in [Ideas](ideas.md), or its place in Resolved                                                               |
| Notes    | [Notes on passages](writing-text.md#a-note-on-a-passage-becomes-an-idea), and the passages                          | The note or its passage, in the list of notes in the Scene Inspector                                                  |
| Story    | The title and the synopsis                                                                                          | The page [Setup](story-page.md)                                                                                       |
| Commands | [What Plotty can do](#commands)                                                                                     | It is done, or what it opens has the focus                                                                            |

A prompt is found only while the scene has no précis, since it doesn't show otherwise. The words in the hub of the wheel and in sketches aren't searched.

Each text that matches is one result. It shows what the text belongs to, which text it is, the chapter, and the line with the first match, cut around it if it is long. The words are marked. "and 3 more" says how often the same text has them besides. In the field that it leads to, the first match is selected. Two texts don't show in a field: a prompt leads to the empty précis, and the words of a stamp lead to the title of its scene, since the Scene Inspector doesn't show stamps.

### Commands

The last group has what can be done at any time, whatever is selected. Each shows its name and where it is found without the search.

- The **views**, such as "Wheel". The tab of the view gets the focus.
- The **windows** the Scene Inspector, Jotter, Stamps, All notes and Tag library, and [Get Info](shared-windows.md#get-info) about the story.
- The items of the [menu](page-frame.md#menu). **Undo** and **Redo** are there only while there is something to undo or redo.
- The [forms on GitHub](page-frame.md#menu): "Give feedback on GitHub", "Report a bug on GitHub" and "Request a feature on GitHub". The line below each says what the menu says about them, before anything opens, and opening one shows its form in a new tab.
- Each of the [System settings](page-frame.md#system-settings), also found by what it offers, so "Neon" finds "Skin". It opens the settings with the focus on that one, and changes nothing yet.

Typing never does anything. A command runs when it is clicked, tapped or opened with `Return`. It does and asks the same as its own button, and can be undone in the same way. The windows and the settings differ in one thing: a command opens them or goes to them, and never closes a window or changes a setting. What needs something selected, such as deleting a scene, isn't here. **Why last:** what the author wrote comes first, so `Return` right after typing opens that if there is any.

### Narrowing it down

Above the results are "All" and a button for each group, with the number of its results. Choosing one keeps the words and shows only that group. Under All, a group shows four results, with "Show all 23 in Scenes" below. A group on its own shows 50, with "Show more of 120".

With nothing typed, "Notes" lists every note that isn’t [resolved](ideas.md#resolved). "Filter and sort notes…" below them opens [All notes](#all-notes). "Commands" lists every command.

### Keys

- `↓` and `↑` go through the results and round, and `Option`+`Home` and `End` to the first and the last. The focus stays in the field. `Return` opens the active result, or the first one if none is. Right after a letter all of them go by what is typed, also when the results on the page are a moment behind.
- `Tab` goes on to "Clear search" and the groups.
- What a result opens takes the focus, unless the author has gone on with something else by then, such as typing the next search.
- `Escape` closes the results, makes the field small again, and gives the focus back to what had it. The words stay for the next time. Clicking elsewhere closes the results too.

When nothing fits it says "Nothing found.", or "Nothing in Ideas. 7 elsewhere."

## All notes

"Filter and sort notes…" in the group Notes of the [search](#search) opens a list of every [note on a passage](writing-text.md#a-note-on-a-passage-becomes-an-idea), which are ideas. Its heading counts them: "All notes: 12 notes in 5 scenes". The tags of a note are those that its idea [was made into or added to](ideas.md).

Once tags of a scene can have a comment or a passage, those are in the list too, with tabs All, Notes and Tags. A row then says "Tagged for the whole scene" for a tag without a passage.

- **"Search notes":** keeps notes where the words typed are in the note, its passage, the scene's title or the tag. Capitals don't matter, nor whether quotes are straight or curly. What was found is marked. The field has the focus when the list opens.
- **"Show":** "Active", "[Resolved](ideas.md#resolved)" or "All", each with how many there are. It begins with Active each time the list opens, and the heading counts what it shows.
- **"Filter by colour":** keeps notes with [that colour](common-rules.md#by-colour).
- **Chapter:** "All chapters", with the unplaced scenes, or one of them. The unplaced chapters follow those of the book, such as "Unplaced: Cut". This is separate from the chapter bar.
- **Order:** "Story order" or "By tag". The second sorts by the tag's name, with notes that have none at the end, and keeps story order within a name. A note with several tags goes by the first of their names. The menu shows only when a note has a tag.
- **Tags:** a button for each tag that has a note. Choosing some shows the notes that have at least one of them. A chosen one stays when its last note is resolved or left out, so that it can be turned off.

A row shows the scene's title, its chapter, or "Unplaced", or "Unplaced: Cut" in a chapter outside the book; the passage, with "· passage gone" if it is; the note as plain text; and "Tag: name".

Clicking a row closes the list, opens the scene in [the Scene Inspector](shared-windows.md#scene-inspector) with the Notes column, and selects the note. If the scene's chapter isn't showing, every chapter is shown first.

Beside each row is "Resolve", or "Reopen" for one that is resolved. Such a row says "Resolved", and doesn’t lead to the scene until it is reopened.

With no notes it says "No notes yet. Highlight a passage in a scene and use + Add note." When nothing is left it says "No notes match." "Close", `Escape` or a click outside closes the list.

## Jotter

A notepad for notes on a scene, a chapter or the whole book. "Jotter" in the bar above the view opens it, brings it forward when it is collapsed or behind a tab, and closes it when it can be seen. Whether it is open is remembered on this device.

### Where it stands

It floats over the page at first, wherever new [Inspectors](common-rules.md#inspectors) open. "⋮" in its title opens the [same menu](common-rules.md#inspectors) as theirs:

- **"Dock left"**, **"Dock right"** and **"Float"**, with a check mark at the present place. In a dock with an Inspector it shares the row of tabs. Dragging its title takes it out too.
- **"Keep across tabs"** is on at first, so it shows in every view. Turned off, the Jotter belongs to the view that is open. In another view it is out of sight, with what was begun in it, and "Jotter" in the bar or in the menu of a scene shows it there too.
- **"Collapse"** and **"Expand"**.

It has no "Follow selection", since it [always follows](#whose-notes-it-shows) the scene that was clicked. Nor is there a second one.

Where it stood last, with its place and size where it floated, is remembered on this device. It opens there the next time, also when Plotty is opened again, and is kept across tabs again. In a window below 760 pixels it is in the dock at the bottom, and goes back when there is room. Moving it changes nothing in the notes: what is being written stays as it is.

### Whose notes it shows

It has three tabs: Scene, Chapter and Book. It chooses one itself:

1. If a scene was clicked, that scene.
2. Otherwise, if a single chapter is chosen, that chapter.
3. Otherwise, the whole book.

It follows each click on another scene, and in [Text](text.md#the-scene-that-was-clicked) also the caret. Choosing a tab by hand holds until another scene is clicked or other chapters are chosen. Scrolling changes nothing. With a scene clicked, the Chapter tab is that scene's chapter. An unplaced scene has none, and then it is the only chapter that is chosen, if there is one.

A tab that doesn't apply is off and says why:

| Tab     | When it is off                            |
| ------- | ----------------------------------------- |
| Scene   | "Click a scene first"                     |
| Chapter | "Choose a chapter or click a scene first" |

Clicking a tab that is off says why, for 3 seconds. "Jotter" on a [chapter's wheel](wheel.md) opens the window at that chapter, also when a scene was clicked, and opens it again if it was collapsed.

Below the tabs is the name of the scene or chapter, or the story's title or "Whole book". Then come the [notes](#each-note-is-an-idea).

### Each note is an idea

The Jotter lists every [idea](ideas.md) that is linked directly to the scene, the chapter or the book, whichever way it was linked, in the order in which they were made. Notes on passages aren't among them, unless they are linked directly too.

- **A note is a [note field](writing-text.md),** and each key is kept at once. It is the same idea in Ideas, with the same words.
- **"Add note"** opens an empty field below the others, which says "Jot something down...". "Save" makes one idea of the type Event, without a place on the board, and links it, which is one step for Undo. The note has the focus then. "Cancel" makes nothing, and neither does "Save" without words.
- **A new note that isn't saved waits** while the Jotter shows something else or is closed, for as long as the page is open. It waits for its own story when another one opens, and Undo leads back to it. The browser asks before the page closes with it. While the author writes in it, the keys of ["Save story"](page-frame.md#save-story) save it first. One that waits elsewhere isn't in what is saved, since only "Save" makes it part of the story, and the browser still asks about it.
- **"Resolve"** marks the note "Resolved". It stays in the list, where it can be read but not written in, and "Reopen" lets the author write in it again. In Ideas it goes to [Resolved](ideas.md#resolved).
- **"Unlink"** ends the link with this scene, this chapter or the book, and no other. The idea stays.

**Why ideas:** a thought about a scene can grow, get tags and links, and go on the board, without being written twice.

The card of a scene in [Detail](scenes.md) has the same list.

### Pages of older versions

Until 1 January 2027 a scene, a chapter and the book each had one page of notes. When a story with such pages opens, each page with words becomes one idea, with its formatting and colours, and is linked to what it was about. That holds for story files, for copies in the browser and for the steps of Undo. [The story file](story-file.md#pages-of-notes) says how it is read.

### The window

Where it floats, it starts at 310 by 330 pixels, near the bottom left. It is dragged by its title. At least 80 pixels of its width and 40 of its height stay on the screen. It can be 240 to 720 pixels wide, and from 180 pixels high to almost the height of the window. Docking and collapsing it are in [Where it stands](#where-it-stands).

### Links

Under each note in the Jotter, also on the card of a scene, and under notes on passages, the web addresses in the text are listed. Each opens in a new tab, without telling the other site where it came from.

- Only `http://` and `https://` count. An address ends at a space, `<`, `>`, a quote, `)` or `]`. `. , ; : ! ?` at its end are left out. Each address is listed once.
- It is shown without `https://` and `www.`, and cut with "…" when longer than 38 characters.

## Checks

- Searching for a name finds it in a title, a main text, a role, an idea and a note, those in the Jotter among them, and each result leads to its own field, with the name selected.
- Choosing a group keeps the words, and All brings the other results back.
- A note that is resolved in the margin of Text leaves the Ideas board too, and is in All notes under Resolved. Reopening it there brings back the card, its links and the highlight.
- A note added to a passage shows in All notes at once, and clicking it goes to the passage.
- The Jotter follows a click on another scene.
- Of "See https://example.org/a." the link is `https://example.org/a`.
