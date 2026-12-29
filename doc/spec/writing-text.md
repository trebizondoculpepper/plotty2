# Writing text

> **Partly in question.** Whether there is a [scene text panel](#the-scene-text-panel) beside other views is [open](open-questions.md#still-open). Ask the owner before building it.

The editor for formatted text, the notes on passages, and the panel that shows a scene's text beside other views.

There are two sizes of the same editor:

- The **page** is for the main text of a scene. It has every tool, and its passages can have notes.
- A **note field** is for the précis, Jotter notes and comments. It has B, I, U, the two lists, the text colour and Clear in a small bar of its own. Formatting and pasting work the same. It has no smart quotes. Only in the précis can passages have notes.

## Tools

| Tool      | What it does                                                                                                                                                      |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **B I U** | Bold, italic, underline. Also `Cmd`+`B`, `I` and `U`. Pressing again takes it off                                                                                 |
| **•**     | Turns the paragraphs into a bulleted list, or back                                                                                                                |
| **1.**    | The same with a numbered list                                                                                                                                     |
| **A**     | Opens the [Colours window](shared-windows.md#colours) on Text                                                                                                     |
| **▸**     | Shows or hides a strip of six quick colours beside A: Default, Red, Green, Blue, Purple and Grey. Whether it shows is remembered on this device. It starts hidden |
| **Clear** | Takes the formatting off the selected words                                                                                                                       |
| **“”**    | Turns smart quotes on or off. It starts on and is remembered on this device                                                                                       |

- Tools act on the selection and keep it. The page keeps the focus.
- In a list, `Tab` moves an item in and `Shift`+`Tab` moves it out. Elsewhere `Tab` leaves the editor.
- `Cmd`+`Z` in the editor undoes what was written there. The Undo button undoes the last change to the story.
- With words selected, a small label says "N selected", with the number of words.
- The browser's spell checking is on.
- An empty page says "Write or paste this scene's text here...".
- On the page, the first line of each paragraph is indented by 1.5 em, and there is no space between paragraphs. The page looks like ruled paper.

Text is saved to the story as it is typed.

## Smart quotes

When it is on, these change as they are typed, one character at a time. Pasted text doesn't change.

| Typed | Becomes                                                                                          |
| ----- | ------------------------------------------------------------------------------------------------ |
| `"`   | “ at the start of a paragraph, or after a space, `(`, `[`, `{`, a dash, `/`, “ or ‘. Otherwise ” |
| `'`   | ‘ in the same places. Otherwise ’, also as an apostrophe                                         |
| `--`  | — (a long dash)                                                                                  |
| `...` | … (an ellipsis)                                                                                  |

## Pasting

- **Kept:** paragraphs, line breaks, bold, italic, underline, lists, and text colours that can be read.
- **Dropped:** fonts, sizes, highlights, links (their words stay), images, tables (each row becomes a paragraph) and everything else.
- **Headings** become bold paragraphs.
- Word processors often put their formatting in style sheets in the pasted HTML. Those are applied before cleaning, without running or loading anything.
- A text colour is kept only if its lightness is above 45 and below 225 on a scale to 255. Lightness is (299 × red + 587 × green + 114 × blue) / 1000. So black, white and near-white text takes the colour of the page.
- Plain text is pasted as it is, with a paragraph for each line, also an empty one.
- Several spaces in a row, and spaces at the ends of a paragraph, are only the layout of the HTML and go.

## Rich text

The précis, the main text and all notes can hold only this formatting. It is given here as HTML. The [story file](story-file.md) keeps it in this form.

| Form                                      | Meaning                                                            |
| ----------------------------------------- | ------------------------------------------------------------------ |
| `<p>…</p>`                                | a paragraph                                                        |
| `<br>`                                    | a line break                                                       |
| `<b>`, `<i>`, `<u>`                       | bold, italic, underlined                                           |
| `<ul>`, `<ol>`, `<li>`                    | lists, which can be nested. An item holds lines, not `<p>`         |
| `<span style="color:#rrggbb">`            | text colour                                                        |
| `<span style="background-color:#rrggbb">` | highlight                                                          |
| `<mark data-n="ideaid">`                  | the passage that an idea is about. Only in a précis or a main text |

## Cleaning rich text

Everything that comes from a file, from pasting or from the editor itself is reduced to the [forms of rich text](#rich-text) before it is kept or shown. The rules, for any HTML:

1. Parse it without running scripts or loading anything.
2. Remove `script`, `style`, `meta`, `head`, `title` and `link` with what is in them. Remove other unknown elements but keep what is in them. Remove every attribute.
3. `strong` becomes `b` and `em` becomes `i`. A heading becomes a paragraph in bold.
4. Other blocks, such as `div`, `blockquote` and table rows, become paragraphs. A block inside a block doesn't nest: the outer one ends where the inner one begins.
5. Styles become elements: a font weight of 600 or more is bold, and italic, underlined, colour and background colour likewise. The colour of a `font` element counts too.
6. Drop the text colours `#333333` and `#3b3200`, which are the editor's own defaults, and a white highlight.
7. In a list item, paragraphs become lines separated by `<br>`. A list may hold another list.
8. A `mark` is kept only in a précis or a main text, and only if its id has nothing but letters, digits, `_` and `-`.
9. A no-break space and a line break in the source become ordinary spaces.
10. If no text is left, the result is empty.

Cleaning something that is clean already changes nothing.

The same look is always written the same way: from the outside in, `mark`, `b`, `i`, `u`, the text colour and the highlight. A line break stands inside what the words on both sides share. Colours are written as `#rrggbb`. Of the colours that have names, the twenty most common ones are known, and the others are dropped. A row of a table has a space between its cells. In a list, what follows an inner list is an item of its own.

Pasting adds three rules: no `mark`, no highlight, and the limit on colours above.

## A note on a passage becomes an idea

The author can highlight some words in the précis or the main text and add a note to them. **The note is an [idea](ideas.md).** It is on the Ideas board like any other, where it can be elaborated on, sketched, linked to other ideas and promoted. It keeps a link back to its passage and its scene.

**Why:** a remark about a passage is often the start of something larger. As an idea it can grow, and there is only one kind of thing to learn.

### Adding one

"+ Add note", with words selected in one paragraph, highlights them and opens an empty note beside them, ready to type in. Its words are the words of the idea. Without a selection a hint shows for 3 seconds: "Highlight some text first", or "Highlight within one paragraph".

- The new idea is on the board at the nearest free place, with the type Event, as every new idea has at first.
- An idea without words shows its passage in quotation marks on its card, and wherever else its words would show. When it is merged or promoted, the passage stands in for its words.
- Each of the two texts has its own "+ Add note" among its tools. Spaces at the ends of the selection don't belong to the passage.
- Adding a note is one step of Undo, which takes back the highlight and the idea.

### Highlights

- The highlighted words have the colour of the idea, at 30%, with a line below them, and a number. Notes are numbered by the place of their passages, first in the précis and then in the main text, from 1.
- One highlight can lie inside or across another. Deleting a note takes off only its own.
- Clicking a highlight selects its note, and clicking a note scrolls to its passage. Where highlights lie on the same words, a click selects the shortest. A main text that is folded unfolds for it.
- A selected highlight has the colour of a selected note in [Appearance](appearance.md).
- Typing inside a highlight makes it longer, and typing right behind it doesn't.
- In [Text](text.md) and on cards no highlights show.

### The Notes column

"Notes (3)" in Edit scene and in the scene text panel shows or hides a column with the notes of the scene. Whether it is open is remembered on this device. It starts closed, and opens when a note is added. It stands beside the texts, or below them in a narrow window.

A note shows its number, its passage in quotation marks, and a field with its words, which is the same text as on the board. It has "Open in Ideas", which selects the idea there, and "×", which deletes the idea with its highlight. The words of the scene stay. It needs no second click, and Undo brings it back. Web addresses in a note are listed below it, as in the [Jotter](finding.md#links).

Ideas that are parked or used stay in the column too, with a word that says so. With no notes it says "Highlight a passage and press Add note. The note becomes an idea."

### When the passage goes

When the highlighted words are deleted, **the idea stays, and stays linked to the scene.** The column says "· passage gone" and keeps the words as they were. "Re-attach" gives it the words that are selected now, in the text where the author was last. They can be in the other text than before.

When words inside a highlight are edited, the idea keeps the passage as it was when the note was made. A passage is found by its highlight, never by its words. When the scene is deleted, the idea stays on the board without the link. If it had no words, it keeps those of its passage, in quotation marks.

## Tags of a scene in the editor

Beside "+ Add note" are two tools for [tags](story-model.md#tags):

- **"Tag"** opens a box "Tag this scene", with the selected words as the passage, if there are any, and "×" to go without one.
- **"Detect tags"** looks for the names of all tags in this scene.

Below the notes, the column lists the tags of the scene. Each shows its icon, name and type, its intensity and [role](story-model.md#the-role), which can be changed, its passage or "Tagged for the whole scene.", a field "Comment on this tag...", and "×" to untag the scene.

### The box for a tag

It has a field "Tag name...".

- Up to 8 tags show that aren't on the scene and whose name or other name contains what is typed. Clicking one links it.
- `Return` links the tag that has exactly that name or other name. If there is none, it makes a new tag. `Escape` cancels.
- For a new name there is also a menu "Type of the new tag", with the story's [types](story-model.md#types-of-tags), which starts on Unknown, and a button "+ New tag “name”".
- With no tags it says "No tags yet. Type a name to make one."

### Detect tags

A box "Tags found in this scene" lists each tag whose names are in the précis or the main text and that isn't on the scene yet. Those found in the précis come first. Each says what was found and where, such as "Mara ×2 in the précis, Miss Quill ×1 in the main text". All are ticked. "Tag scene with N" links the ticked ones. The passage is the form found most often in the précis, or in the main text if the précis has none.

- A name that belongs to more than one tag is listed as "“Ann” ×2 belongs to more than one tag. Not applied."
- With nothing to add it says "Nothing new found.", or "No tags yet." when the library is empty.

How names are found is in [Story model](story-model.md#finding-names).

## The scene text panel

A scene's main text beside any other view: Scenes, Wheel (not by chapter), Threads, Tags and Intensity. "Scene text" in the bar above the view opens and closes it. Whether it is open is remembered on this device.

- It shows the scene last clicked in any view, and stays with it when the view changes. With none it says "Click a scene to write or read its text here."
- It has the colour dot, title and chapter, stamps, words, "+ Add note", Notes and all tools.
- When several scenes are selected in the view, or the window of a tag shows several, it shows them one after another in story order, as in [Text](text.md).
- While the text has the focus, keys act on the text only and never on the scenes selected in the view.

### Where it is

- It stands at the right side of the view or in a drawer along the bottom. A button moves it, for every view that isn't locked.
- **Lock** keeps this view's own side, whatever the others do. Unlocking makes it follow the others again. "Reset layout" in [Set up](page-frame.md#set-up) unlocks every view.
- At the side it starts at half the width of the view, and in the drawer at half its height. Its edge can be dragged. It is at least 340 pixels wide, plus 272 while the Notes column is open, and at least 260 high in the drawer.
- Dragging the edge further, or dragging the panel by its heading, slides it out of the way. Dragging back brings it in, and so does pressing "Scene text" again.
- Side, size, sliding and locks are remembered on this device.
- The panel lies over the view and covers part of it. The view keeps its size underneath, and sliding the panel out of the way shows all of it. Only Cards and List use the room that is left, to choose between [wide and narrow](scenes.md#wide-and-narrow).

### Only the text

`Cmd`+`Shift`+`Return`, or the grip at the left of the heading, brings the panel to the middle and dims the rest. The same key, `Escape` or a click outside goes back.

## Checks

- Cleaning `<div onclick="x()">Hi <strong>there</strong><script>y()</script></div>` gives `<p>Hi <b>there</b></p>`.
- Pasting blue text keeps it blue. Pasting text in `#000000` or `#ffffff` leaves out the colour.
- Typing `"It's late..."` gives “It’s late…”.
- Adding a note before note 1 makes the old one number 2.
- Deleting a note whose highlight has another inside it leaves the inner one whole.
- With a scene of 10,000 words, letters appear without a delay that can be seen.
- Detect tags finds a name that is only in the précis. With "Mara" once in the précis and "Miss Quill" three times in the main text, the passage is "Mara".
- Highlighting words in a précis and adding a note makes one idea, and one Undo takes away both the highlight and the idea.
