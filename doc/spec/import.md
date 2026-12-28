# Importing a manuscript

Brings in text written in Scrivener or another program, and matches its sections to scenes. It opens with "Import from Scrivener" in Text, and with "Scenes imported from Scrivener" on the [New story screen](starting-a-story.md#the-new-story-screen). Nothing in the story changes until the last step. Working out the structure of a whole story is something else, described in [Starting a story](starting-a-story.md#importing-an-existing-story).

## Choosing the text

The window explains: "Choose one compiled Markdown or text file (each scene under a heading line such as # Scene title), or select several text files at once, one per scene, named by scene title. Nothing changes until you confirm on the next screen."

- Files may end in `.md`, `.markdown` or `.txt`.
- **One file** is split at its headings: a line with one to six `#`, a space and a title. Each heading starts a section. Sections with no text, such as the title of a part, are left out, and so is text before the first heading. A file with no sections becomes one, named after the file.
- **Several files** become one section each, named after the file without its ending. They are sorted by name, with numbers compared as numbers: 2 comes before 10. Empty files are left out.
- **Or paste the text** into a box and press "Read pasted text". It is split like one file.

The text of a section becomes paragraphs, separated by empty lines. A single line break stays one. `**bold**`, `*italic*` and `_italic_` become formatting, and `\*` and `\_` are plain characters. Other Markdown stays as it was typed.

With nothing found: 'No scenes found. Each scene needs a heading line such as "# Scene title" followed by its text.' If a file can't be read: "That file could not be read. Try a .md or .txt file."

## Matching by itself

Each section gets a scene, or becomes a new one. No scene is matched twice.

**Titles are compared** after this preparation: make them lower case; take off a number at the start, with "chapter", "scene", "part" or "section" before it and one of `. : ) - – —` after it; turn everything that isn't a letter, digit or space into a space; and make runs of spaces one.

1. **The same title:** the first scene in story order that isn't taken. The section says "Matched".
2. **A similar title:** for the rest, work out the likeness of every section with every free scene, and take pairs from the most alike down while the likeness is at least 0.6. The section says "Check". Untouched beats of a template are left out of this step.
3. Everything else says "New scene".

The likeness is the highest of these three:

- The number of words both titles have, divided by the number of different words in either.
- If one title contains the other and the shorter has at least 5 characters: the shorter length divided by the longer, but at least 0.65.
- One minus the number of single-character changes that turn one into the other (Levenshtein distance), divided by the longer length.

## Checking the matches

The window says "12 sections found: 8 matched, 1 to check, 3 new." and has "Choose a different file".

Each section is a row with its title, its words, and a menu: "Create new scene", "Skip", and every scene in story order. Scenes that another section has say "(taken)". Choosing one gives it to this section, and the other section becomes a new scene. A row says "Matched", "Check", "Your choice", "New scene" or "Skipped".

Options:

- **"Place the N new scenes on the wheel:"** "Place them, in order" or "Leave them unplaced". It starts on placing them, and shows only when there are new scenes. The window names the chapter they go in, which is the last one.
- **"Rename matched scenes to the Scrivener titles"** starts off.
- **"Remove N unused beats"** that nothing is matched to starts on. It shows only when there are any.
- **A warning,** when it applies: "3 scenes already have text; importing replaces it. Undo restores it."

"Import N sections" does it and closes the window. "Match on the wheel" goes to the wheel instead, and shows only when there are placed scenes. "Cancel", "Close", `Escape` and a click outside change nothing.

## What the import does

- A matched scene gets the section's text in place of its own, and its word count. Its notes, tags, précis and place stay. Ideas about a passage of the old text stay, linked to the scene.
- New scenes take the section's title and text. They go in the last chapter, after its other scenes, in the order of the sections, and are placed or unplaced as chosen.
- Skipped sections leave no trace.
- Untouched beats of a template are removed if that was chosen.
- All of it is one step of Undo.

## Matching on the wheel

The wheel shows the whole book in Story mode, with a panel beside it.

- **"Still to place (N)":** sections that will become new scenes. Hovering shows the first 220 characters. "Skip" leaves one out.
- Drag a section onto a wedge to give it to that scene. Wedges with a section have a green outline and "✓".
- **"Drop onto an unplaced scene":** a list of those scenes.
- **"Drop here to make a new unplaced scene"** undoes a match.
- **"Matched (N)":** each as "section → scene", with "×" to unmatch. They can be dragged elsewhere.
- **"Skipped (N)":** each with "Restore".
- The same options as before. "new unplaced scene" in these texts becomes "new scene" while "Place them, in order" is chosen.
- "Finish import (N)" does the import. "Cancel import" changes nothing.

Each section can also be matched from the keyboard, with a menu of scenes. While this is open, dragging scenes on the wheel is off.

## Checks

- "Chapter 3: The Storm" matches a scene named "the storm" as "Matched".
- "The Great Storm" against "The Storm" gives a likeness of 0.67 and says "Check".
- Importing the same file twice gives the same text and no new scenes.
- Import and one Undo leave the story exactly as it was.
