# Plotty: specification

**Plotty helps authors design the architecture of a story.** An author can plan what happens, follow the choices characters make and explore how a change in one scene affects another. The same questions apply to a novel, a play or a film.

The first test is whether authors can use Plotty to develop a plot of their own. For example, can they spot that a revelation comes too early, move it and check that the clues still make sense? Features that help answer such questions come first. Drafting, production and transfer to specialist tools are lower priorities until that core use is proven.

This is the blueprint for a completely new app. It describes everything the app does and why, so that it can be built from nothing. It says what happens, not how to program it.

**These pages are complete by themselves.** Nobody needs the old app, or a conversation with its owner, to understand them. They only link to each other and to public web pages, so the whole folder can be copied anywhere.

Some words that they use:

- **The owner** is the person whose app this is, and who decides how it works.
- **The author** is anyone who plans a story with it.
- **The prototype** is an earlier app, a single web page, and **the old app** is a version that was later built from it. Both are in the [old repository](https://github.com/naunelle/plotty). They can be looked at as examples, but **none of their code is reused**, apart from the [build tooling](how-it-is-built.md#build-tooling). Where they differ from this specification, the specification is right.

## What the app is

It helps an author plan the plot of a story. The author makes scenes, arranges them in chapters, tags them with people, places and themes, and follows each tag through the story. Once it is clear what happens in a scene, the author writes a rough précis of it, to write the novel from later. The entire scene can be written in it too, but needn't be. The same story can be seen in seven views, such as a wheel, a board and a text to read. The scene ties them together: six views show the same scenes in different ways, and the seventh, Ideas, holds what may become a scene or a tag. [How the views relate](how-views-relate.md) explains this, and is the page to read first.

It is meant as a new take on the architecture of stories. Its owner gives these reasons:

- **The wheel** stands for the arc of the story. One circle represents the entire book. An author can put a beat in any part of it, because the parts of a story may be added in any order. A scene stays where the author puts it. It is a wheel because many models of how stories work describe them as wheels or cycles. [Wheel](wheel.md#where-the-idea-comes-from) says which.
- **Intensity** is one graph of how the intensity of tags changes over time. The author picks a kind of tag, such as emotions, and sees a line for each.
- **An unplaced scene has no place in the circle yet.** A scene can be made first and kept in the wheel's outer track for the time being, until the author places it.
- **Tags are the main way to describe a scene.** A tag is one general idea. Characters and themes are kinds of tag, and not things of their own. Each link between a tag and a scene has an intensity, and can have a role that says what happens to the tag there. So tags can be followed through the story, and what is shown but never matters can be found.
- **A thread is a view of a tag over time.** The author can see the timeline of any character or object, and judge it. It can show someone who helps the hero and then just disappears from the story.
- **Ideas are for free association.** They are a labelled mind map: ideas can be linked, and each link can say what it means. An idea can be as large as a character or as small as a costume. It can be promoted into a scene or a tag, and stays linked to it.
- **It is for experimenting creatively with stories.** A story is just a story, however it [began](starting-a-story.md). It is never marked as a draft or as trusted.
- **The plan is useful outside the app.** A formal data structure is the record of the story, saved as TypeScript that holds no logic. A readable outline in Markdown is made from it, which a person or an AI can write the book from.
- **Colours have no meaning of their own.** The author can give any beat any colour. The automatic colours are only a starting look.
- **When in doubt, keep the feature.** Some parts that are about writing more than planning are [in question](open-questions.md#still-open), and stay until the owner decides. Don't leave out something this specification describes because it seems small or rarely used.
- **Chapters and beats differ in length,** as in any fiction. Nothing in the app may assume that they are equal, or suggest to the writer that they should be.

It is a single web page that works without a server or an account. The story stays on the writer's device: the browser remembers it, so a refresh brings it straight back, and it is saved for good as a file.

## Pages

| Page                                        | What it covers                                                                          |
| ------------------------------------------- | --------------------------------------------------------------------------------------- |
| [How the views relate](how-views-relate.md) | What the views share, what each is for, and what a change shows elsewhere               |
| [Rules for every view](common-rules.md)     | Selection, keys, undo, touch, accessibility, requirements                               |
| [Story model](story-model.md)               | Scenes, chapters, tags, words, and their rules                                          |
| [Starting a story](starting-a-story.md)     | A template, the example, or a saved story                                               |
| [Templates](templates.md)                   | The structures and genres that a new story can start from, with their beats             |
| [Data and Markdown](data-and-markdown.md)   | The formal record of a story, and the readable outline that is made from it             |
| [Story file](story-file.md)                 | How a story is saved as TypeScript, and loaded                                          |
| [The page around the views](page-frame.md)  | Tabs, title, both settings, files, autosave, chapter bar, Set up, tours                 |
| [Shared windows](shared-windows.md)         | The Scene Inspector, Colours, Stamps, filters, the scene menu                           |
| [Writing text](writing-text.md)             | The rich text editor, notes on passages, tags in the editor                             |
| [Finding things](finding.md)                | Search, All notes and the Jotter                                                        |
| [Setup](story-page.md)                      | The title, the synopsis, and what is about the whole story                              |
| [Scenes](scenes.md)                         | Overview, Cards, List and Storyboard                                                    |
| [Text](text.md)                             | The story as one long page, to write on and to read                                     |
| [Wheel](wheel.md)                           | The story as a circle, wheels by chapter                                                |
| [Threads](threads.md)                       | Each tag over time, as rows and as lines that meet, and the Tag Inspector               |
| [Tags](tags.md)                             | The tag library                                                                         |
| [Intensity](intensity.md)                   | One graph of how the intensity of tags changes over time                                |
| [Ideas](ideas.md)                           | Free association: notes and sketches, and promoting them to scenes and tags             |
| [Appearance](appearance.md)                 | The skins, such as Paper and Neon, and every palette                                    |
| [Build order](build-order.md)               | What to build first, how to turn it into tickets, and when a ticket is done             |
| [How it is built](how-it-is-built.md)       | The language, the contracts, and the components to reuse                                |
| [Open questions](open-questions.md)         | What is still to be decided, what was inferred, and how this differs from the prototype |

## How to read it

- **It says how the app works.** Features that the owner hasn't spoken about come from the prototype, which was read from start to finish, without its faults.
- **What isn't decided is marked as open,** and listed in [Open questions](open-questions.md). Ask the owner before building those parts.
- **Words in quotation marks** are the exact words on the screen. The app is in British English. Where a text says "chapter", the word follows from the [kind of story](story-model.md#kind-of-story).
- **Numbers** such as sizes, limits and times are meant exactly, unless they say "about". Sizes are in CSS pixels, and are those of the skins Paper and Neon. Another [skin](appearance.md#what-a-skin-may-change) may have its own.
- **A "skin"** is what the app looks like. **A "theme"** is what a story is about, and is a kind of [tag](story-model.md#tags).
- **"Cmd"** means the Command key on a Mac and Ctrl elsewhere.
- **"Saved in the story"** means it is in the story's file. **"Remembered on this device"** means that the browser keeps it, and that it never reaches the file.
- **"Checks"** at the end of a page say how to tell that it works.

## What to build first

The owner has set one priority so far: **saving and loading stories comes early, with the browser [remembering the story](page-frame.md#coming-back).** How a story is saved is in [Story file](story-file.md). [Build order](build-order.md) suggests an order for everything, and says when a piece of work is done.

## What is free to choose

The language is TypeScript, and the rules of the story are checked as contracts. [How it is built](how-it-is-built.md) says how, and recommends components to reuse. Structure, names in code, and how preferences are stored on the device are all open. So are details of layout that aren't described. These are fixed: the [story file](story-file.md), what each action does, the words on the screen, and the rule that every feature works in every skin.

## Measuring use

The [usage audit](../usage.md) defines one use of each feature. Change a row to “counted” in the same pull request that adds its counter.
