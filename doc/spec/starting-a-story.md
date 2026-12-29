# Starting a story

The app is for experimenting creatively with stories. There are four ways to start:

1. **A template.** Begin with the first beats of a known structure, such as the Hero's Journey, or with a completely blank story. [Templates](templates.md) lists them.
2. **The example story.** Begin with a [finished plan](#the-example-story), to look around in and change.
3. **A saved story.** Open a story file that the app saved.
4. **An existing story.** Import one that was written elsewhere, and the app works out its structure.

**A story is just a story.** However it began, it is the same kind of thing and can be changed in the same ways. It has no state such as draft, trusted, checked or finished, and an imported story carries no mark that sets it apart.

**Priority:** saving and loading stories matters more than importing, and is built early. Importing an existing story has a fairly low priority, and is built late.

The first two are chosen in [New story](#the-new-story-screen). The third is in [The page around the views](page-frame.md#load).

## The New story screen

It asks for two things, on one screen:

1. **A name for the story.** It is tentative: it can be left empty, and changed at any time in the [title](page-frame.md#buttons) field.
2. **Whether to start from an existing structure.** "Completely blank" comes first and is chosen at first. Then come the group "Example story", with [Cinderella](#the-example-story), and the [templates](templates.md#the-templates) in two groups, "Structures" and "Genres".

Each of them is a card with:

- its icon,
- its name,
- a short description, and for a template the number of beats,
- "Read more", a link to a page elsewhere that explains it, if there is one. It opens in a new tab, without telling the other site where it came from.

Choosing a card shows its beats in order in it, under the description, and for a genre what it depends on, so that the author knows what they will get. The card of the example shows the titles of its scenes under their chapters, the unplaced ones, and the names of its tags. A line says: "This is only a start. You can change all of it." One card can be chosen.

"Create story" stays in sight while the cards scroll. It makes the story and opens it on the view that opens first, with all its chapters showing.

A group without templates doesn't show. Below the cards are the other ways to start: the stories autosaved in this browser, "Load story", and "Scenes imported from Scrivener", which makes a blank story and opens the [manuscript import](import.md).

**When it shows:**

- **When the app opens and the browser has no story.** Otherwise the app goes [straight back](page-frame.md#coming-back) to the story that was open. `Escape`, or closing the screen, gives a completely blank story without a name, and there is nothing to undo.
- **With "New story" at the top,** at any time. Then it also has "Cancel", which leaves the open story as it is. If that story has changes that aren't saved to a file, the screen says so and offers "Save story". Creating a story takes the place of the open one, and Undo brings that back until the page is closed.

The screen works with the keyboard alone: the arrow keys move between the cards.

### Checks

- Typing "Cinder", choosing Three-act play and pressing "Create story" gives a story named "Cinder" with three chapters and nine scenes.
- Pressing "Create story" at once gives a completely blank story without a name. Undo brings back the one before, if there was one.
- "Cancel" changes nothing.
- Choosing Cinderella without typing a name gives a story named "Cinderella". Changing a scene in it, and starting from the example again, gives the scene as it was.
- Without a connection, everything but the links works.

## The example story

**Cinderella** is a whole plan, made by the owner: three chapters (Household, The Ball and Aftermath) with 41 scenes, three unplaced scenes, and 12 tags linked to them. It lets a new author see every view with something in it.

- **Each choice makes a fresh story.** It is the author's own, and changing it never changes the example.
- **It is a story file,** [examples/cinderella.story.ts](../../examples/cinderella.story.ts) in the [usual format](story-file.md), which is part of the app and needs no connection. The app reads it as it reads any other, and never runs it.
- **It has a name already.** A name that the author types is used instead.
- **It isn't a template.** It has no beats, and its scenes are ordinary scenes.

## Importing an existing story

_Low priority: build this late._

The app reads any story, in Markdown or any other form, and works out how it is built. The owner's example is to put in the screenplay of Star Wars and get its narrative structure.

**Why:** to look at how a story works, and to play with it in every view, without entering it scene by scene.

The import works out:

1. **The scenes.** Each scene in the source becomes a scene, in the same order.
2. **The tags.** It infers which [tags](story-model.md#tags) the story needs, such as its characters and objects, and links each to the scenes it belongs to.
3. **The chapters.** Each act of a play, or chapter of a book, becomes a chapter with its scenes. Acts and chapters are [the same concept](story-model.md#chapters), and the [kind of story](story-model.md#kind-of-story) decides which word is shown.

It probably also gives each scene its place on the wheel, but the owner hasn't settled that.

About the import as a whole:

- **The [kind of story](story-model.md#kind-of-story) may guide it,** because a play is built and written down in another way than a novel. How is still open.
- **It is the reverse of compiling, but looser.** The [outline](data-and-markdown.md#the-markdown) is compiled from the data structure by fixed rules. Going back means working the structure out, because Markdown isn't as formal a language, and other texts are less formal still. The owner calls it decompiling, or reverse engineering.
- **So it isn't an exact reverse.** Compiling a story and importing the result needn't give the same story back. To keep a story exactly, save it.
- **The result is an ordinary story,** which the author can change like any other.
- **It is one step of Undo,** like every other import.

What does the reading, whether it also infers the intensity of each link, and what happens when a story is already open are [open](open-questions.md#still-open).

[Importing a manuscript](import.md) is a different tool, and stays. It brings text into the scenes of a story by its headings, and doesn't work out any structure.
