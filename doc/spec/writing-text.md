# Writing text

The editor for formatted text, the notes on passages, and the tags that a text names.

There are three sizes of the same editor:

- The **page** is for the main text of a scene. It has every tool, and its passages can have notes.
- **Paper** is for the précis and the main text of a scene on the page of [Text](text.md#writing). It has the tools of the note field or of the page, but only while it has the focus, and no lines or frame of its own.
- A **note field** is for the précis, the notes in the Jotter, the words of ideas and comments. It has B, I, U, the two lists, the text colour and Clear in a small bar of its own. Formatting and pasting work the same. It has no smart quotes. Only in the précis can passages have notes.

## Tools

| Tool            | What it does                                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **B I U**       | Bold, italic, underline. Also `Cmd`+`B`, `I` and `U`. Pressing again takes it off                                                                                 |
| **•**           | Turns the paragraphs into a bulleted list, or back                                                                                                                |
| **1.**          | The same with a numbered list                                                                                                                                     |
| **Text colour** | The [colours](shared-windows.md#colours) for the selected words                                                                                                   |
| **Highlight**   | The colours for what is behind the selected words. Only in a main text                                                                                            |
| **▸**           | Shows or hides a strip of six quick colours beside A: Default, Red, Green, Blue, Purple and Grey. Whether it shows is remembered on this device. It starts hidden |
| **Clear**       | Takes the formatting off the selected words                                                                                                                       |
| **“”**          | Turns smart quotes on or off. It starts on and is remembered on this device                                                                                       |

- Tools act on the selection and keep it. The page keeps the focus.
- In a list, `Tab` moves an item in and `Shift`+`Tab` moves it out. Elsewhere `Tab` leaves the editor.
- `Cmd`+`Z` in the editor undoes what was written there. "Undo" in the menu undoes the last change to the story. With [two Inspectors on one thing](common-rules.md#two-inspectors-on-one-thing) the keys do that too.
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

### One idea on several passages

"Link existing idea…" beside "+ Add note", with words selected in the same way, makes an idea that is on the board the note on them. It opens the window of [linking an idea to a scene](ideas.md#belonging-to-a-scene-or-chapter): "Link an idea to “purple spots”". Afterwards the note is open with the focus in its field, and a line says what was linked.

- **It is one idea.** Its words, its type and its colour are the same at each passage, and so are "Resolve", "Reopen" and "Delete". A note on more than one says so: "This note is on 2 passages."
- An idea without a passage gets its first. There is no limit, and several can be in one scene.
- **The same words at the same place** are linked once. Then the idea says "Linked already" in the window and is off. The same words elsewhere are another passage.
- Each passage has its own highlight, its own number in its scene, and its own [source](#notes-that-are-a-source) to check.
- **"Unlink"** in the note or in the [Idea Inspector](ideas.md#the-idea-inspector) ends the link to that passage only. The idea and the words of the scene stay. An idea without words keeps those of its last passage, in quotation marks.
- This is no [direct link](ideas.md#belonging-to-a-scene-or-chapter) to the scene, and doesn't change those.
- Linking and unlinking are one step of Undo each.

### Highlights

- The highlighted words have the colour of the idea, at 30%, with a line below them, and a number. Notes are numbered by the place of their passages, first in the précis and then in the main text, from 1.
- One highlight can lie inside or across another. Deleting a note takes off only its own.
- Clicking a highlight selects its note, and clicking a note scrolls to its passage. Where highlights lie on the same words, a click selects the shortest. A main text that is folded unfolds for it.
- A selected highlight has the colour of a selected note in [Appearance](appearance.md).
- Typing inside a highlight makes it longer, and typing right behind it doesn't.
- In [Text](text.md#notes-in-the-margin) they show too, with the notes in the margin. On cards they don’t.

### The Notes column

"Notes (3)" in the Scene Inspector shows or hides a column with the notes of the scene. Whether it is open is remembered on this device. It starts closed, and opens when a note is added. It stands beside the texts, or below them in a narrow window.

A note shows its number, its passage in quotation marks, and a note field with its words, which is the [same text](ideas.md#formatted-words) as in its Inspector. Each key is kept at once, so `Escape` takes nothing back. The tools stand below the words once the field has had the focus, so that several notes don’t each show a bar, and nothing moves away under a press. It has "Open in Ideas", which selects the idea there, "Unlink", which [leaves the idea](#one-idea-on-several-passages), "Resolve", which takes the note away until it is [reopened](ideas.md#resolved), and "×", which deletes the idea with its highlights. The words of the scene stay. It needs no second click, and Undo brings it back. Web addresses in a note are listed below it, as in the [Jotter](finding.md#links).

`Option`+`Return` (`Alt`+`Return` on Windows) with the caret in a highlight opens the column at its note. Where the caret is on a [name](#names-in-the-text) too, it opens that instead.

Ideas that are used stay in the column too, with a word that says so. One that is [resolved](ideas.md#resolved) leaves it, and [All notes](finding.md#all-notes) can reopen it. With no notes it says "Highlight a passage and press Add note. The note becomes an idea."

### Notes that are a source

A note can hold where a quotation comes from. **"This is a source"** in the note says so, and from then on Plotty watches whether the quoted words change.

- When they do, the note says "The passage was changed." and shows the words as they were quoted beside the words as they are now. A closed note in the margin says "Check the source".
- **"Mark checked"** ends that until the words change again. The original quotation stays in the note. The author can put the words back too.
- Only the words count. Formatting, spaces and changes elsewhere don't, also where the same words stand somewhere else.
- Notes that aren't a source never ask. Taking the tick off ends the watching, and setting it again starts from the original quotation.
- The [story file](story-file.md) keeps the words that were last checked.

### When the passage goes

When the highlighted words are deleted, **the idea stays, and stays linked to the scene.** The column says "· passage gone" and keeps the words as they were. "Re-attach" gives it the words that are selected now, in the text where the author was last. They can be in the other text than before.

When words inside a highlight are edited, the idea keeps the passage as it was when the note was made. A passage is found by its highlight, never by its words. When the scene is deleted, the idea stays on the board without the link. If it had no words and no other passage, it keeps those of its passage, in quotation marks.

## Tags of a scene in the editor

### Names in the text

Plotty finds the [names and other names](story-model.md#finding-names) of the story's tags in the précis and the main text, in the Scene Inspector and on the cards of Detail. This is an experiment: the owner wants to see whether tagging while writing works better than tagging by hand.

**Names of Utility tags are left out.** Writing "star" never stamps a scene.

**A whole name tags the scene by itself.** The new link has the intensity 1 and no role. What the author wrote stays as it is.

- A name counts when the author has finished it. While the caret is right behind it, or while it can still become a longer name, it waits. So "Ann" isn't tagged on the way to "Annabel", nor "Magic" on the way to "Magic Slippers". Leaving the text finishes it too.
- Every edit of a text looks for the names in all of that text. Opening a scene doesn't, and neither does Undo.
- A scene that has the tag already keeps its link as it is, with its intensity, also 0, and its role. Naming a tag again doesn't add a second link.
- **Changing or deleting text never untags a scene.** Only the author does, with "×" or a switch.
- Nothing remembers that a tag was taken off. The next edit of a text that names it can tag the scene again. A name that is too common can be changed, or taken out of the other names.
- The tag and the words that were typed with it are one step of Undo.

**A name of several tags never tags by itself.** The author chooses, and can leave it.

**Suggestions.** From the second letter of a name, a list below the words shows up to 8 names that begin so, each with its type, and with the tag's name when it is another name. The arrow keys choose one and `Return` accepts it. A click or a tap does too. Accepting completes the name and tags the scene, also when several tags have the name. Nothing is chosen at first, so `Return` still makes a new paragraph. `Escape` closes the list and leaves the window open.

**In the text** each name has a line below it: a solid one when the scene has the tag, and a dashed one when it hasn't. A name that waits for a choice has a "?" behind it, which isn't part of the text.

- Clicking a name, or `Alt`+`Return` with the caret on it, opens a box with a switch for each tag that it can mean. A click leaves the focus in the text, and the key takes it to the switches. `Escape` goes back.
- "Names (3, 1 to choose)" among the tools lists all the names in that text with the same switches.
- A screen reader hears "Tagged: Cinderella", how many tags are suggested, and that a name can be several tags.

### By hand

These parts come later. Beside "+ Add note" are two tools for [tags](story-model.md#tags):

- **"Tag"** opens a box "Tag this scene", with the selected words as the passage, if there are any, and "×" to go without one.
- **"Detect tags"** looks for the names of all tags in this scene.

Below the notes, the column lists the tags of the scene. Each shows its icon, name and type, its intensity and [role](story-model.md#the-role), which can be changed, its passage or "Tagged for the whole scene.", a field "Comment on this tag...", and "×" to untag the scene.

### The box for a tag

It has a field "Tag name...".

- Up to 8 tags show that aren't on the scene and whose name or other name contains what is typed. Clicking one links it.
- `Return` links the tag that has exactly that name or other name. If there is none, it makes a new tag. `Escape` cancels.
- For a new name there is also a menu "Type of the new tag", with the [types](story-model.md#types-of-tags), which starts on Unknown, and a button "+ New tag “name”".
- With no tags it says "No tags yet. Type a name to make one."

### Detect tags

A box "Tags found in this scene" lists each tag whose names are in the précis or the main text and that isn't on the scene yet. Those found in the précis come first. Each says what was found and where, such as "Mara ×2 in the précis, Miss Quill ×1 in the main text". All are ticked. "Tag scene with N" links the ticked ones. The passage is the form found most often in the précis, or in the main text if the précis has none.

- A name that belongs to more than one tag is listed as "“Ann” ×2 belongs to more than one tag. Not applied."
- With nothing to add it says "Nothing new found.", or "No tags yet." when the library is empty.

How names are found is in [Story model](story-model.md#finding-names).

## Checks

- With the tag "Cinderella", typing "Cin", `↓` and `Return` gives "Cinderella" and tags the scene with the intensity 1.
- With the tag "Magic Slippers" at 0 and its other names "Slippers" and "Shoes", writing all three keeps one link, at 0.
- With two tags that share the name "The keeper", writing it tags nothing until the author chooses one.
- Deleting all the text of a scene leaves its tags.
- Cleaning `<div onclick="x()">Hi <strong>there</strong><script>y()</script></div>` gives `<p>Hi <b>there</b></p>`.
- Pasting blue text keeps it blue. Pasting text in `#000000` or `#ffffff` leaves out the colour.
- Typing `"It's late..."` gives “It’s late…”.
- Adding a note before note 1 makes the old one number 2.
- Deleting a note whose highlight has another inside it leaves the inner one whole.
- With a scene of 10,000 words, letters appear without a delay that can be seen.
- Detect tags finds a name that is only in the précis. With "Mara" once in the précis and "Miss Quill" three times in the main text, the passage is "Mara".
- Highlighting words in a précis and adding a note makes one idea, and one Undo takes away both the highlight and the idea.
