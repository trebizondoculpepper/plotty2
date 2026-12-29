# Build order

A suggested order for building the app, the basic version first. It is written for whoever turns this specification into tickets. The owner has fixed three things: saving and loading come early, the browser remembering the story comes early, and importing comes late. The rest of the order is a suggestion.

## How to turn this into tickets

- **One ticket is one feature** that can be seen or tested by itself, usually one section of a page. A row in the tables below is several tickets.
- **A ticket links to its section** and doesn't retell it. The specification stays the one place that says how the app works.
- **Accessibility comes before coding.** A ticket for something that an author sees or does has its [plan](../accessibility/index.md#before-coding-the-plan) first: every action, and how it is done and heard without sight or a pointer.
- **A ticket is done when:**
  1. every item under "Checks" that concerns it is an automatic test, and passes,
  2. the behaviour in its section that no check names has a test too,
  3. it meets the [requirements for every view](common-rules.md#requirements-for-every-view) and works by touch and with the keyboard alone,
  4. the [evidence](../accessibility/index.md#before-review-the-evidence) shows that it meets the rules on [accessibility](common-rules.md#accessibility), or names a ticket for each gap,
  5. the [rules of the story](how-it-is-built.md#the-rules-of-the-story) still hold,
  6. all other tests still pass.
- **Don't guess at what is open.** When a section says that something is [open](open-questions.md#still-open), build the rest and leave that part out. Collect the questions for the owner.
- **What is [inferred](open-questions.md#inferred) can be built.** It is a reading of what the owner wants, and may change.
- **When the specification is wrong or silent,** change it in the same piece of work as the code, and note under "Inferred" what was assumed.

## First: the foundations

Everything else stands on these, so they come one after another, and only a few agents can work on them at once.

| Step | What to build                                                                                                                                                          | Pages                                                                                                                                    | Done when, besides its checks                                                                               |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1    | **The project.** The tooling, the packages, an empty page that is published, and the protection of main                                                                | [How it is built](how-it-is-built.md)                                                                                                    | A merge publishes the page with a new version number. A failing test stops a merge                          |
| 2    | **The story's data.** Scenes, chapters, tags, links, ideas, the order of scenes, places on the wheel, undo, and the rules as tests. No screen yet                      | [Story model](story-model.md)                                                                                                            | The rules hold for stories made at random                                                                   |
| 3    | **The story file.** Writing, reading, checking, and mistakes in a file                                                                                                 | [Story file](story-file.md), [Data and Markdown](data-and-markdown.md#the-data-structure)                                                | Any story that is made at random comes back the same                                                        |
| 4    | **The page around the views.** Tabs that find their views, title, Save story, Load story, undo, the chapter bar, and the browser remembering the story. The skin Paper | [The page around the views](page-frame.md), [Rules for every view](common-rules.md), [Appearance](appearance.md)                         | A story survives a refresh, and saving and loading. Adding an empty view changes no file outside its folder |
| 5    | **Shared parts.** Selecting, dragging, the scene menu, a tag with its intensity and role, and Edit scene with the text editor                                          | [Rules for every view](common-rules.md), [Shared windows](shared-windows.md), [Writing text](writing-text.md) up to "Cleaning rich text" | A trial view can use each of them without changing it                                                       |

Steps 2 and 4 can start together, if the types of the story are agreed first. The parts of step 5 can be built side by side.

## Then: side by side

Each row can have an agent of its own. The first four make the basic version: with them, an author can start a story, plan it and keep it.

| What to build                                                                  | Pages                                                                                   | Needs, besides the foundations          |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | --------------------------------------- |
| **Starting a story,** completely blank first and then the other templates      | [Starting a story](starting-a-story.md#the-new-story-screen), [Templates](templates.md) |                                         |
| **Scenes:** Overview first, then Cards and List                                | [Scenes](scenes.md)                                                                     |                                         |
| **Tags** and the tag filter, without references, unassigned words and scanning | [Tags](tags.md), [Shared windows](shared-windows.md#tag-filter)                         |                                         |
| **Wheel,** without Threads mode and wheels by chapter                          | [Wheel](wheel.md)                                                                       |                                         |
| **Threads,** with the choice of tags that Intensity and the wheel share        | [Threads](threads.md)                                                                   |                                         |
| **Intensity**                                                                  | [Intensity](intensity.md)                                                               | The shared choice of tags, from Threads |
| **Ideas:** the board, links and promoting, then the Sketch panel               | [Ideas](ideas.md)                                                                       |                                         |
| **Text**                                                                       | [Text](text.md)                                                                         |                                         |
| **Colours and Stamps**                                                         | [Shared windows](shared-windows.md#colours)                                             |                                         |
| **The Jotter**                                                                 | [Finding things](finding.md#jotter)                                                     |                                         |

## After those

| What to build                                                | Pages                                                                                                       | Needs          |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | -------------- |
| **The wheel's Threads mode,** and wheels by chapter          | [Wheel](wheel.md#threads-mode)                                                                              | Wheel, Threads |
| **Notes on passages,** then All notes                        | [Writing text](writing-text.md#a-note-on-a-passage-becomes-an-idea), [Finding things](finding.md#all-notes) | Ideas          |
| **Finding names,** references, unassigned words and scanning | [Tags](tags.md#by-reference), [Writing text](writing-text.md#detect-tags)                                   | Tags           |
| **The skin Neon,** Set up and tips                           | [Appearance](appearance.md), [The page around the views](page-frame.md#set-up)                              | The views      |

## Late, or waiting for an answer

| What                                                                           | What it waits for                                                                            |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| The [outline in Markdown](data-and-markdown.md#the-markdown)                   | What it shows is open                                                                        |
| The [kind of story](story-model.md#kind-of-story) and its words                | The list of kinds and their words are open. Until then every story uses the words of a novel |
| The [scene text panel](writing-text.md#the-scene-text-panel)                   | Whether it is needed is open                                                                 |
| [Importing a manuscript](import.md)                                            | Whether it is needed is open                                                                 |
| [Importing an existing story](starting-a-story.md#importing-an-existing-story) | The owner wants it late, and most of how it works is open                                    |

[Later ideas](open-questions.md#later-ideas) aren't part of this version at all.
