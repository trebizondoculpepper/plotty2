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
- It includes the [description](story-model.md#what-a-tag-has) of each tag that has one, so that whoever writes from it, a person or an AI, knows who Cinderella is.
- Making it never changes the story. The same story always gives the same Markdown.
- Going the other way is an [import](starting-a-story.md#importing-an-existing-story), which works the structure out and isn't an exact reverse.

## What isn't decided

No AI service has been chosen. Which parts of the plan the outline shows, and how importing it works, are open too. They are all in [Open questions](open-questions.md#still-open).

## Checks

- Saving and loading a story that uses every field gives the same story.
- Exporting the outline doesn't change the story, and doing it twice gives the same text.
- The outline has no ids in it, and its headings are in story order.
