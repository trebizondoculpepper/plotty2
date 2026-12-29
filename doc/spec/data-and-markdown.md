# Data and Markdown

How a story is represented: a formal record, saved as TypeScript, and a readable outline in Markdown that is made from it. What isn't decided yet is at the [end](#what-isnt-decided).

## Two things with different purposes

|                      | The data structure                                                   | The Markdown                                                          |
| -------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **What it is**       | A formal description of the whole state of the story                 | A readable outline of the book, compiled from the data structure      |
| **Who it is for**    | The app                                                              | A person, or an AI, who writes the book                               |
| **What it holds**    | Everything in [Story model](story-model.md), also what no view shows | What a writer needs: headings, and what the plan says about each part |
| **Which one counts** | It is the record of the story                                        | It is made from the record, and can be made again at any time         |

**Why:** a plan should be useful outside the app. With the outline in hand, a writer can fill in the book under its headings. An AI could also write chapters from it, which are then rewritten to match the author's plan. For that, the outline must be easy to read. The record has another task, which is to lose nothing. One file can't do both well.

## The data structure

_High priority: saving and loading stories is built early, and depends on this._

- **It is formal.** It says exactly which things a story can have, which values are allowed and how things refer to each other. So a story can be checked, and one that breaks the rules is found at once.
- **It is complete.** The views and the Markdown are all made from it, and nothing in the story is kept only somewhere else.
- **It is saved as TypeScript** that only defines the story, and holds no logic. [Story file](story-file.md) says exactly how.
- **It keeps what is in the background.** Some data matters although no view shows it, such as a [link between two ideas](ideas.md#linking-ideas) that have become tags.

### Saving and loading

- Saving and then loading gives back the same story, and saving it again gives the same file.
- Nothing in a file is run or fetched. Rich text is [cleaned](writing-text.md#cleaning-rich-text).
- A mistake in a file doesn't make the rest unreadable, and the author is told what was wrong. See [Loading](story-file.md#loading).
- What follows from other data, such as [threads](story-model.md#threads), is worked out again when loading.

**The new app doesn't open stories saved by the prototype or the old app.** The owner decided this, because it is a new system. So the old format isn't described here, and nothing in the new one has to fit it.

## The Markdown

- It is ordinary Markdown, which can be read as it stands in any text editor.
- Its headings follow the book, in [story order](story-model.md#scenes-and-their-order), so that they can be written under.
- Under a heading is what the plan says about that part, in words and not in codes.
- A plan without any written text gives a complete outline.
- Making it never changes the story. The same story always gives the same Markdown.
- Going the other way is an [import](starting-a-story.md#importing-an-existing-story), which works the structure out and isn't an exact reverse.

### What it shows

The author chooses this for each [export](page-frame.md#export-markdown). What is empty is left out, apart from the headings.

| Choice                            | In the outline                                                                                                                                                                                                                                                                                                                           | At first |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Story title                       | A heading `#`. "Untitled plot" without one                                                                                                                                                                                                                                                                                               | On       |
| Chapter headings, or act headings | A heading `##` for each, also for one without scenes                                                                                                                                                                                                                                                                                     | On       |
| Scene headings                    | A heading `###` for each                                                                                                                                                                                                                                                                                                                 | On       |
| Précis                            | Ordinary paragraphs under the scene                                                                                                                                                                                                                                                                                                      | On       |
| Written text                      | The whole text of the scene, under "**Text**"                                                                                                                                                                                                                                                                                            | Off      |
| Tags                              | Under each scene, a list with the intensity, also when it is zero, and the role: "- Glass slipper, intensity 2.5: left behind". After the last chapter, "## Tags" has the [description](story-model.md#what-a-tag-has) of each tag that has one and is on a scene in the outline, so that whoever writes from it knows who Cinderella is | Off      |
| Notes on passages                 | Under the scene, a list with each passage and what the note says                                                                                                                                                                                                                                                                         | Off      |
| Jotter notes                      | "**Notes**" on the book, on each chapter and on each scene, below its heading                                                                                                                                                                                                                                                            | Off      |
| Unplaced scenes                   | At the very end, under "## Unplaced scenes", in their order and with the same parts as the others                                                                                                                                                                                                                                        | Off      |

```markdown
# Cinderella

## The Ball

### Midnight

Cinderella flees as the clock strikes twelve, leaving a glass slipper behind.
```

The layout of the tags is a first experiment, to look at again once authors have used it.

**Formats:** bold, italic, lists and line breaks stay. Underlining and colours have no form in Markdown, so only their words stay. A character that Markdown would take for a sign gets a `\` before it. Where the signs for bold and italic wouldn't be understood, such as in the middle of a word beside a quote, it has `<b>` and `<i>`, which Markdown allows.

## What isn't decided

No AI service has been chosen. How importing an outline works is open too. Both are in [Open questions](open-questions.md#still-open).

## Checks

- Saving and loading a story that uses every field gives the same story.
- Exporting the outline doesn't change the story, and doing it twice gives the same text.
- The outline has no ids in it, and its headings are in story order.
- Export a story with nothing written, one with some scenes written and one with all of them.
- Anything typed in a story is read back from the outline as it was typed.
