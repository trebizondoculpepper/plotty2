# Story model

What a story is made of, and the rules that hold whichever view changes it. How it is represented is in [Data and Markdown](data-and-markdown.md).

## What a story holds

| Thing       | What it has                                                                                                                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Story**   | title, [synopsis](story-page.md#synopsis), [kind of story](#kind-of-story), an optional [target](#targets), scenes, chapters, tags, ideas and the links between them, and the [guide](wheel.md#guidance) in the hub of the wheel |
| **Chapter** | id, title, an optional colour and an optional [target](#targets). Chapters have an order                                                                                                                                         |
| **Scene**   | id, chapter if it is placed, title, prompt, précis, text, words, [importance and target](#importance-and-target), colour, tags, place on the outer track while it is unplaced                                                    |
| **Tag**     | id, name, icon, description, kind, colour, other names, notes                                                                                                                                                                    |
| **Picture** | id, the scene, chapter, tag or idea that it shows, a name, the description that it was made from, what can be seen in it, and the image                                                                                          |
| **Idea**    | id, type, words, drawing, place on the board, status, colour, the passages it is about, links to the scenes and tags it became, and to the scenes and chapters it [belongs to](ideas.md#belonging-to-a-scene-or-chapter)         |

Ids are short, unique and never shown.

"Rich text" below means text with the formatting that [Writing text](writing-text.md) allows.

## Pictures

A picture illustrates one thing in the story: a scene, a chapter, a tag or an idea. So far nothing in the app makes one, and a scene, a tag and an idea show [those that they have](#looking-at-pictures). The story, its file and its copies keep those that are there.

- **It is no sketch.** The strokes that an author draws on an idea are kept apart from it, and a picture changes none of them.
- **It says what can be seen in it,** for someone who can't see it. The author writes this when keeping it. A picture from an older file, which lacks it, is described by what it was made from.
- **It keeps the description that it was made from.** Rewriting the thing's description later changes neither that nor the picture, and adding a picture never changes the thing.
- One thing can have several pictures, in the order in which they were added. Each can have a short name, such as "old, one leg missing", and is "Picture 2" without one.
- **It goes with what it shows.** Undo brings both back. An idea that is resolved, or becomes a scene or a tag, keeps its pictures.
- The image is an AVIF, JPEG, PNG or WebP. One that can hold a program, such as SVG, isn't allowed, nor is an address on the web, since a story has to be whole without one.
- What adds a picture first makes a copy of at most 1024 pixels on the longer side.

### Looking at pictures

A thing shows its pictures with its details, as soon as it has one: a tag in [its Inspector](tags.md#the-tag-inspector), an idea beside its [selected card](ideas.md), and a scene in the [Scene Inspector](shared-windows.md#scene-inspector), where one of them [can stand for it](#the-picture-of-a-scene). They come from the story, so no service and no network is needed.

- Each shows the image, what can be seen in it, and its name in a field, such as "old, one leg missing". So two designs, or an earlier and a later look of one character, stand side by side. Without a name it is "Picture 2", and an empty name goes back to that.
- "Remove" takes one picture out of the story, and leaves the thing and its other pictures as they are. It needs no second click. Undo brings it back, and for a scene also that it stood for the scene.
- A chapter has no such list, because nothing in the app can give it a picture.

### The picture of a scene

The author can choose one of a scene's own pictures to stand for it, such as in the [storyboard](scenes.md#storyboard). Until they do, and after they choose "Words only", the scene has words alone. The others stay as they are, and Undo takes the choice back.

The choice is in the [Scene Inspector](shared-windows.md#scene-inspector), below the texts, as soon as the scene has a picture: "Picture for this scene", with "Words only" and "Picture 1", "Picture 2" and so on. Each shows the image and what can be seen in it.

### Asking for a picture

**This isn't in the app yet.** No service is connected, so no button for it shows. Only a [trial build](../quality.md) has it, with made-up services that have no address.

"Preview an illustration…" is in the [Scene Inspector](shared-windows.md#scene-inspector), in the [Tag Inspector](tags.md#the-tag-inspector) and with a selected idea. It opens "Illustration of Mara", which shows all that would leave the device before anything does.

- **"Text to send"** is made from the author's own description: for a tag its kind, name and description, for an idea its words, and for a scene its title and précis. Notes and the main text are never in it. Without a description it says so, and has only the name. A chapter has no description, and so no preview.
- **"Who and what is in it"** is there for a scene. It lists the characters, places and things that are tagged in it, and the author ticks which go along. Those with a description are ticked at first. A ticked one shows the words about it, which can be changed, and its pictures by name, none of which is ticked at first. What isn't ticked isn't sent, and nothing of other scenes is offered. Plotty doesn't guess which look of a character belongs to a scene, so the author picks the picture. A line below says how many pictures would go along.
- **"Sent to"** is the service. Below it stands what a picture costs. Where the price isn't known it says "Your provider may charge you for this."
- **It changes nothing.** The text can be edited, and "Start again from the description" brings it back. "Cancel" and `Escape` close it, and what was typed is gone. Neither the description nor Undo knows of it, and no service is contacted.

### Keeping or discarding a picture

**This isn't in the app yet** either. Until a service is connected, "Show a sample result" in the preview of a [trial build](../quality.md) draws a sample on the device.

"New picture of Mara" shows the picture before it is part of the story.

- **"What the picture shows"** begins with the text that the picture was made from. The author corrects it, so that it says what is really there. It can't be empty.
- **"Keep"** adds the picture after the others of the same thing, as one step of Undo. **"Discard"** throws it away, and the story stays as it was, with the pictures it has.
- `Escape` and a click outside don't close it, since a picture can have cost money. `Escape` says "Keep or discard the picture first."
- Neither changes the description in the story, or the text that the picture was made from.
- A result that can't be read as a picture keeps nothing. The preview stays open with its text, and says so.

## A scene's précis and main text

A scene has two pieces of writing, and either can be empty.

- **The précis** is the one that matters most. Once the author knows roughly what happens in the scene, they write a rough précis of it here. **It is the source of the scene:** the main text usually follows from it, whether it is written here or elsewhere. It is what the views show, what the plan takes along, and where the app looks first for the names of tags.
- **The main text** is optional, and usually derived from the précis. An author can write the entire scene in the app, and needn't. The two are kept apart: changing one never changes the other. This specification often calls it just the text.

A scene without a main text isn't unfinished, and no view or message says so. Both are written in [the Scene Inspector](shared-windows.md#scene-inspector).

## Identity and placement

Two scenes called “The Bad Beginning” can even have identical text. Each keeps its own id. The same rule applies to chapters and acts. Renaming, moving, saving and reopening preserve those ids.

The story orders its chapters. Each chapter orders its scenes. “Chapter 3, Scene 2” means the second scene in the third placed chapter. A play shows “Act 3, Scene 2”. These numbers are read-only and follow the order in the manuscript. Filtering the view leaves them unchanged.

A move changes only membership and order. The scene keeps its title, prompt, précis, text, notes, stamps, tags, intensities, links and all other authored details. An explicit colour stays with it. An automatic colour can change with position. Moving a chapter keeps its own details and every scene in the same internal order. These rules apply equally to dragging, keyboard commands and other ways of moving.

## Scenes and their order

- A scene is **placed** when it has a place in the story, and **unplaced** when it doesn't have one yet. A writer can make a scene first and keep it unplaced for the time being, in the outer track of the wheel.
- **A chapter is placed or unplaced too,** and its scenes are what it is. The placed chapters are the book. The unplaced ones wait outside it, in an order of their own, and an author can keep an empty one there.
- **Every scene belongs to exactly one chapter, and follows it.** A scene that was unplaced by itself is in the shared unplaced chapter, which the app calls "Unplaced". It has no title, notes or colour of its own, and is there only while it has scenes. A scene is placed by putting it in a placed chapter.
- The story has one list of all scenes. Views show parts of it.
- **Story order** is used wherever this specification says so. It is: for each placed chapter in order, that chapter's scenes in the order of the list. Then come those of the unplaced chapters in the same way, and last those of the shared unplaced chapter.
- In lists that group scenes by chapter, the unplaced ones are a group of their own, after the placed chapters.

### Moving a scene

- **Before or after another scene:** it takes that scene's chapter and moves next to it in the list. It also takes that scene's placing. A placed scene dropped next to an unplaced one becomes unplaced, and the other way round.
- **To a chapter's end:** it takes that chapter and goes after the chapter's last scene.
- **To the unplaced scenes:** it goes into the shared unplaced chapter, after the last scene there, with everything that is written in it.
- **To a point of the outer track:** the same, and it [stands there](wheel.md#where-scenes-go). The others make room. In lists it still comes last.
- **Several at once:** they land together and follow each other in story order, whatever order they were selected in.
- **Becoming placed** clears its place on the outer track.
- Dropping a scene on itself, or on another scene that moves with it, changes nothing.
- **One step earlier or later** (`Cmd`+arrow): the selected placed scenes each swap with the next placed scene in story order, and take that scene's chapter. Several selected scenes move together and keep their order. A scene that would have to pass another selected one, or the end of the story, stays. Unplaced scenes don't move. A step back undoes a step within a chapter. A scene that stepped into another chapter stays in that one when it steps back past the same scene.
- **Up or down inside a group** (arrow buttons on a card): it swaps with its neighbour in the group that is shown.

### Places on the wheel

The [wheel](wheel.md#where-scenes-go) divides the circle among the placed scenes, equally or by a [size](wheel.md#scene-size) that the author chooses to look at, in story order, clockwise from the top. Only a chapter without scenes takes a [small part](wheel.md#chapters-on-the-wheel) for itself. So the place of a placed scene follows from the order, and nothing about it is saved. Only an unplaced scene has a [place of its own](wheel.md#where-scenes-go), on the outer track, which it loses when it is placed. Placing, moving, unplacing or deleting a scene shifts the others, and they share the circle anew.

[Dragging](wheel.md#dragging-scenes) a scene on the wheel changes its place in the story. Between two chapters it joins the one on whose side of the border it is dropped.

### Even spread

Deal the scenes, in story order, over eight sections of 45°. With _n_ scenes, each section gets _n_ divided by 8, rounded down, and the first sections get one more each until the remainder is used up. Scenes in one section share it equally.

Example: with 10 scenes, sections 1 and 2 hold two scenes each and the others one.

It is used for automatic colours. The places on the wheels, also on those by chapter, follow the chosen [size](wheel.md#scene-size) instead.

### A new scene

It has the title "New Card", the prompt "What change turns the plot?", the importance Standard, no colour and nothing else. Where it goes depends on the view.

### Importance and target

Two things say how a scene is meant to weigh in the story. Both are set in [the Scene Inspector](shared-windows.md#scene-inspector), and neither changes anything else.

- **Importance** is 1 Minor, 2 Standard, 3 Major or 4 Pivotal. A new scene is Standard.
- **A target** is how long the author means it to become, as [for the story and a chapter](#targets).

**They are independent of the tags and of what is written.** A scene with a strong [intensity](#linking-a-tag-to-a-scene) can be minor, and a pivotal one can be short. The app never works one out from the other, and says nothing when a text is longer or shorter than its target.

### Targets

A target says how long the story, a chapter or act, or a scene is meant to become. Each of them can have one, and none needs it. It is set in [Setup](story-page.md#target), in the [Chapter Inspector](page-frame.md#chapter-inspector) and in the [Scene Inspector](shared-windows.md#scene-inspector), and every change is one step of Undo.

- **It is in words or in minutes on the stage,** never both. Words are a whole number from 0 to 1,000,000, and minutes one from 1 to 1,000,000. Zero words is a target, and isn't the same as none. Anything else is refused, and the one from before stays.
- **An empty one begins with minutes in a play, and with words in a novel.** Another kind of story changes only that. A target that is there keeps its number and its unit.
- **Another unit keeps the number,** since nothing is converted: 45 words become 45 minutes. Zero words can't, and the unit then stays as it is.
- **Those of the parts needn't add up to that of the whole.** A pantomime of 90 minutes can have two acts of 40.
- It stays when its part is renamed or moved. A chapter that is split keeps it, and the new one has none.
- The [size of scenes on the wheel](wheel.md#scene-size) goes by words alone, so a scene with minutes counts there as one without a target.
- A Markdown export doesn't have it, and [Get Info](shared-windows.md#get-info) doesn't show it.

### Major turning point

A major turning point is a [tag](#tags) like any other, for example one named "Turning point". A scene has no mark of its own for it. It isn't the same as the Star [stamp](shared-windows.md#stamps).

### Deleting a scene

The scene goes, with its text. Ideas that are linked to it stay, without that link. Its tags stay in the story, also when no other scene has them.

## Kind of story

Each story is either a **novel** or a **play**. The author chooses it on the page [Setup](story-page.md#kind-of-story). It belongs to the whole story, like the page setup of a document in a word processor, which says whether the page is portrait or landscape. The owner chose just these two for now.

**The words of the app follow from it.** A novel has chapters and scenes, and a play has acts and scenes. A play shows "Act" where a novel shows "Chapter", in every view, menu, window and message, and in every name for a screen reader. The author doesn't choose the word by itself. Texts quoted in this specification use the words of a novel.

- A new story is a novel, and so is one without the setting, such as an older one.
- The setting is saved in the story. Changing it is one step of Undo.
- Changing it never changes the scenes, their order, links or text, or a title that the author wrote.
- **A single chapter that the app made stays in the background.** It is the only one, and still has the title that a blank story gives it. That title is "Chapter 1" in a novel and "Act 1" in a play, and follows the setting. In [Text](writing-text.md) it has no heading, because the author hasn't divided anything yet. It has its tab above the views, so that it can be renamed and another can be added.

**It may also guide how a story is written.** A play is read and written in another way than a novel. The owner sees this as the direction, but what it means in detail isn't decided. There are no tools for a cast, for staging or for the length of a play.

## Chapters

A chapter and an act are the same concept: a play has acts, and a book has chapters. The app has one such thing, and this specification calls it a chapter. Which word the app shows follows from the [kind of story](#kind-of-story).

- A story always has at least one placed chapter. The last one can't be deleted. When it is moved out of the book, an empty one takes its place.
- **A chapter moves with everything in it.** Moving it within the book, outside it, or from one to the other changes only where it is. Its scenes keep their order, and nothing in the chapter or in them changes.
- **Numbers follow from the order,** and are never saved. Unplaced chapters are counted by themselves: "Unplaced chapter 1". Only the placed ones are in the numbers, the text and the Markdown of the book.
- A new chapter goes at the end and starts empty. It is placed, or made [unplaced on the wheel](wheel.md#unplaced-chapters-on-the-wheel). The structure of a story comes from its [template](templates.md).
- **Deleting a chapter leaves its scenes.** They become unplaced scenes without a chapter, behind those that are there already, and keep their order and everything in them. The title, colour and pictures of the chapter itself go. Ideas that belong to it stay, without that link.
- An empty title shows as "Untitled chapter", or as "Untitled act" in a play.

## Beats of a template

A new story gets the chapters and beats of its [template](templates.md), or none. It has the title that the author gave it, or "". A completely blank one has one chapter, named "Chapter 1", and no scenes. Every new story also has the six [Utility tags](#utility-tags-are-stamps).

A beat of a template is **untouched** when it still has the title and the prompt that the template gave it, is placed, and has no précis, text, ideas about a passage or linked directly to it, tags, colour, words or target, and is of standard importance. A stamp is a tag too. Its chapter doesn't matter. "Clear unused beats" removes only untouched ones.

## Threads

A thread is not a thing in the story. It is a [view of a tag over time](threads.md): the scenes that have the tag, in story order, from the one that introduces it to the one where it is last seen. Only placed scenes count for that, because an unplaced one has no time yet. What a thread shows follows from the tags and the order of the scenes, so it is worked out and never saved.

## Tags

Tags are the main way to describe a scene. A tag is one general idea: a thing with a name, which can stand for a person, an object, an emotion, a theme or anything else that the author wants to follow. A character is a tag, and so is a theme. A story can have many themes.

### What a tag has

- **A name.**
- **An icon:** a single Unicode symbol, which is that of its [type](#types-of-tags) unless the author chooses another. A tag needn't have one.
- **A description** of what it is or means. Any kind of tag can have one, and none needs one. Cinderella and Chekhov's gun deserve a description. "Cinderella's kindness rewarded" says enough in its name. So the app never asks for one, and never marks a tag without one as unfinished.
- **Exactly one [type](#types-of-tags),** such as Character or Theme. A new tag is Unknown unless the author chooses another. Changing it changes nothing that the author wrote or chose. Some pages still call the type the kind of a tag.
- **A colour,** which is that of its type unless the author chooses another, and **other names** (aliases).
- **Notes,** in plain text, for commentary and quotations.

**Every tag has the same shape, whatever its type.** The type groups tags, for example in lists and in [Intensity](intensity.md), and gives them their first look. It never adds fields: a character has no field for age or looks, and an object none for its owner. Such things go into the description, which is one piece of free writing.

**Why:** tags are free-form. Structured details for each type would make the app far too complicated, and the owner doesn't see a need for them yet. Don't add them unless the owner asks.

### Types of tags

A type says why a tag or an [idea](ideas.md#capturing) matters to the plot. There are thirteen, the same in every story, and both have them from one list. An idea can have any but Utility. The author can't add, rename or remove any, and Unknown is always the last.

| Type                       | What it means                                                                                    | Example                                                                                          | Icon and colour |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | --------------- |
| **Location**               | Where the action takes place. It can move, or be imagined.                                       | A jet cabin.                                                                                     | 📍 Green        |
| **Character**              | Someone who takes part in the story.                                                             | Cinderella.                                                                                      | 👤 Blue         |
| **Thing**                  | An object that matters for what it does, what it reveals or how it is used.                      | The glass slipper. Its fit shows who Cinderella is.                                              | 🔑 Orange       |
| **MacGuffin**              | An object that matters because people want to get, protect or destroy it.                        | The briefcase in Pulp Fiction. People risk their lives for it, and we never learn what is in it. | 💼 Yellow       |
| **Scenario**               | A situation in a scene or a sequence that shapes what people do. It needs no danger or conflict. | Two strangers dine in complete darkness, and talk more freely than they would in light.          | 🎬 Teal         |
| **Premise**                | The central idea, which can sustain a whole story.                                               | Unlikely heroes must travel on foot to destroy an artefact powerful enough to change the world.  | 💡 Lime         |
| **Detail**                 | Something small that one could overlook, and that matters to the plot.                           | A strand of thick web across the mouth of a cave.                                                | 🔍 Violet       |
| **Theme**                  | An idea or a question that the whole story explores.                                             | Learning to value ordinary days.                                                                 | 🧭 Purple       |
| **Emotion**                | A feeling worth following as the story goes on.                                                  | Hopefulness at a first meeting.                                                                  | 💗 Pink         |
| **Event**                  | Something that happens and changes the situation.                                                | The monster paralyses the traveller.                                                             | ⚡ Red          |
| **Narrative Relationship** | How parts of the story are connected, and what for.                                              | Cinderella loses the slipper, so that the prince can find her by it.                             | 🔗 Deep blue    |
| **Utility**                | A mark for working on the story, and no part of what happens in it.                              | Fix, on a scene that has to change.                                                              | 📌 Pale grey    |
| **Unknown**                | No type has been chosen yet, or none fits.                                                       | A new tag that waits to be sorted.                                                               | 🏷️ Grey         |

- **Thing or MacGuffin:** both can drive the plot, so choose by the main part that the object plays. A thing matters for what it does or shows. A MacGuffin matters because people are after it, and what it is could almost be anything. It needn't be secret.
- **Scenario or Premise:** a scenario sets up one scene or a sequence, and leaves open how it ends. Three assassins meet in a bar, and slowly see that they have been sent to kill one another. A premise is the broader idea that can bring forth many such scenes. What if a spy agency retired its assassins by setting them on one another?
- **Who, where and what:** Character tags say who is in a scene, and the [role](#the-role) of each link what they do there. Location tags say where it happens. A scene needs none of them.
- **A tag is a [stamp](#utility-tags-are-stamps) exactly when its type is Utility.**
- **The author chooses which feelings matter.** Nobody has to note every feeling in every scene.

**A tag has the icon and the colour of its type** until the author gives it one of its own. Each of the two goes its own way: a tag can have a colour of its own and the icon of its type. When the type changes, only what comes from the type changes. What the author chose stays, also when it is the same as what the type had, or no icon at all.

#### Utility tags are stamps

A stamp is how a tag of the type Utility shows. There is one kind of tag, with one kind of link, and no list of stamps beside it.

- **Any tag becomes a stamp when its type becomes Utility,** and stops being one with any other type. Its links, their intensities, roles and words all stay.
- **A link says that the scene is stamped,** also when its intensity is 0. Only unlinking takes the stamp off. A new link has the intensity 1, as for any tag.
- **Six tags stand for the six [stamps](shared-windows.md#stamps):** Question, Fix, Keep, Star, Rewrite and Text. Each keeps a mark of which one it is, whatever the author calls it or makes of it. So nothing in the app goes by a name. No two tags of a story have the same mark.
- **The one for Text can have words on each link,** such as "too slow" on one scene and "check the date" on another. They aren't the [role](#the-role), and neither changes the other. When it is [merged](#what-merging-tags-gives) into another tag, its words are added to the role there, so that they aren't lost.

**Every new story has the six from the beginning,** whether it starts blank, from a template or from an example. They come after the tags that an example has, in this order:

| Name     | Icon | Description                                       |
| -------- | ---- | ------------------------------------------------- |
| Question | ?    | Something here is still open.                     |
| Fix      | !    | Something here must change.                       |
| Keep     | ✓    | This works. Leave it as it is.                    |
| Star     | ★    | A favourite, or a moment that matters most.       |
| Rewrite  | ↻    | The idea is right, and the words need another go. |
| Text     | Aa   | A remark on the scene, such as “too slow”.        |

- **They are the author's from then on,** to rename, change and delete like any other tag. Each story has its own.
- **They come once.** Opening a story, loading a file or an older file, or reloading the page never adds one, so what was deleted stays away.
- A tag that has one of the names already, in any capitals and of any type, stays as it is, and that one isn't added.
- The icon "Aa" counts as one symbol.

The [Stamps window](shared-windows.md#stamps), the menus and the marks on scenes show all Utility tags, the six and the author's own alike, in the order of the tags. Each puts on a stamp by linking the scene to its tag, and takes it off by ending the link. So a stamped scene also has the tag among its tags, with an intensity and a role that the author can change there.

- **Stamping again leaves the link as it is,** with its intensity and its role. Stamping a scene with another text changes only the words.
- **Stamping never makes a tag.** Only what is there can be chosen. While one of the six is missing, the author can [add the usual stamps](shared-windows.md#the-window): those whose mark no Utility tag has. If a tag with the mark has another type by now, it loses the mark and keeps everything else, with any words in its roles.
- **A tag that only has the name is never taken for one of the six.** The new one is called "Fix (stamp)" beside it, or "Fix (stamp 2)" if that is taken too. Both can be renamed.
- **"CLEAR STAMPS" ends all links to Utility tags** and leaves the tags, and other links.
- [Threads](threads.md#the-list-of-tags) and [Intensity](intensity.md#choosing-what-shows) leave Utility tags out at first.

A story from before this had a list of stamps on each scene. What becomes of it is in [Story file](story-file.md#stamps-beside-the-tags).

#### An example

In _About Time_, two people who have never met are seated next to each other at a dinner in complete darkness. The scene could have these tags:

| Tag                | Type      | Why                                                                                                   |
| ------------------ | --------- | ----------------------------------------------------------------------------------------------------- |
| Dinner in the dark | Scenario  | They can't see each other, so they talk more freely. The setting creates intimacy, without any danger |
| Tim                | Character |                                                                                                       |
| Mary               | Character |                                                                                                       |
| Hopefulness        | Emotion   | The one feeling worth following from here. Others are there too, and need no tag                      |

Learning to value ordinary days is a **Theme** of the whole film. It belongs on the scenes that explore it, and this one needn't be among them.

### Linking a tag to a scene

A new tag isn't linked to any scene. A scene can have any number of tags, or none, and is linked to a tag at most once. A **tag link** can have a **passage**, which is the name as it stands in the précis or the main text, and a rich text **comment**.

Each link has an **intensity**, which says how strongly the tag is at work in the scene. It is 1 until the author changes it:

| Link           | What it says                                                                 | Example                                                                                      |
| -------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **None**       | The tag has nothing to do with the scene                                     |                                                                                              |
| **Above zero** | The tag is at work in the scene. A higher number is stronger                 | "Kindness repaid" where someone kind is rewarded                                             |
| **Zero**       | It is clearly referenced and in view, but plays no part in the narrative yet | A gun on the wall in the first act                                                           |
| **Below zero** | The tag works against itself                                                 | "Kindness repaid" where someone is penalised for their kindness, which may be dramatic irony |

A link means that the tag is present in the story there, which needn't be in person. Someone who is dead or far away [can be present](threads.md#presence-not-life), and strongly.

So zero isn't the same as no link, and every view that shows links must make the difference clear.

### Whose feeling it is

A feeling is a tag like any other, and a tag belongs to nobody by itself. **When two characters have the same feeling, that is two tags.** Cinderella's loneliness is one, and the prince's loneliness is another. Each has its own [thread](threads.md) and its own line in [Intensity](intensity.md#examples). So there is no link between a feeling and a character to fill in.

### The range of an intensity

An intensity goes **from -5 to 5, in steps of 0.5**. Five is an arbitrary number. So the range and the step are defined in one place in the app, and every view, field and check takes them from there. Changing them there is enough.

A field for an intensity that is emptied goes back to 1. The tag stays linked, also at zero, until the author unlinks it.

**Why it can be negative:** stories often defy expectations on purpose. A tag can be at work in a scene by being turned against, such as kindness that is punished. That isn't the same as the tag being weak or missing.

### The role

A link can have a **role**, which says what the tag does in that scene, or what happens to it there. Its field is named "Role in this scene", and it is optional.

- **Without a role,** the link simply says that the tag is there. Chekhov's gun can be linked to every scene where the gun is visible.
- **With a role,** it says what happens. The gun is **revealed** in Act One, Scene One, but only **fired** in Act Three, Scene Three.

The intensity says how much the tag matters there, and the role says what becomes of it. Read along the [thread](threads.md), the roles tell the tag's own story.

A role is one piece of free text, such as "revealed" or "taken down". When more than one thing happens to a tag in a scene, the author writes them together: "drawn and fired". There is no set list. The field suggests roles that are already used in the story. The app draws no conclusions from a role.

[Links between ideas](ideas.md#linking-ideas) have optional labels too, but they join different things. That label says how two ideas belong together: the fairy godmother "creates" the glass slippers. A role says what happens to one tag in one scene: the slippers are "lost". So the two are kept apart, and neither suggests words from the other.

### A gun that never fires

What is shown should matter in the end. This is known as Chekhov's gun. The app **warns** about a tag that stays at zero, which means that its intensity is zero in every scene that has it. From the point of view of the narrative that is a sort of bug.

A tag that falls to zero after it has mattered gets no warning. Cinderella's loneliness is strong at the beginning and zero at the end, and that is the point of the story.

A gun that works is introduced passively, perhaps with a reminder on the way, and then pays off in a pivotal scene. [Intensity](intensity.md#examples) shows what that looks like. A tag that does matter and then disappears from the story is another matter, and gets no warning. [Threads](threads.md#reading-a-timeline) says why.

### Names, merging and deleting

- Names are compared without regard to capitals or spaces at the ends. Two tags can't have the same main name. Adding a tag whose name exists gives the existing tag.
- A new tag takes the next of the six tag colours in [Appearance](appearance.md#tags), going round.
- A tag's **other names** (aliases) are also searched for. Adding one that the tag already has changes nothing. The same alias may belong to two tags, and is then a shared name.
- **Merging** two or more tags makes them [one](#what-merging-tags-gives). References and decisions that named any of them name the one that stays.
- **Deleting** a tag removes its links, takes it out of every reference, and removes decisions that chose it. A reference set to Assign that has no tags left becomes Ignore.

### What merging tags gives

The author sees it in a [window](tags.md#merging-tags) before anything changes. The order in which the tags were chosen counts, not their order in the list.

- **The first one stays,** with its name, type, icon, colour and notes.
- **Its other names** are its own, and then the name and the other names of each of the rest, each once. One that a tag outside the merge has too stays a shared name.
- **Its description** is all of them that aren't empty, one after the other.
- **Each scene that has any of them has it once.** Of the intensities in that scene the one furthest from 0 counts, and of +4 and −4 it is +4. They are never added up. The [roles](#the-role) that aren't empty are joined with "; ".
- **Ideas** linked to any of them are linked to the one that stays, once. It gets the [pictures](#pictures) of all.
- **What would be lost is told:** for each of the rest its type, icon and colour where they look different, and its notes.

### References and decisions

A **reference** is a word or phrase, such as "the keeper", that could mean more than one tag, so it is never tagged by guessing. It has a list of possible tags and a mode:

- **Ignore:** do nothing with it. With no possible tags, this is a dismissed word.
- **Review:** the writer decides scene by scene. Each choice is a **decision**: a tag, or Neither.
- **Assign:** it always means the one possible tag.

There is one reference for each word, compared as names are.

### Finding names

A scene is searched for all names, other names and references at once. **The précis comes first, and then the main text.** The précis matters more, because the main text is usually derived from it, and many scenes have only a précis. Titles and notes aren't searched. **Names of Utility tags aren't looked for or suggested:** "star" and "keep" are ordinary words, and writing one never stamps a scene. A tag that gets another type is found like the rest.

- Only whole words count. The characters next to a match may not be letters, digits or `_`, in any script.
- Capitals don't matter, and neither does the form of an apostrophe or quotation mark.
- Where several names could match at the same place, the longest one does. A stretch of text counts once.
- Formatting is ignored.

Each match belongs to one of three groups: a **tag**, when exactly one tag has that name; a **shared name**, when two or more tags have it; or a **reference**, which wins over both. Only the first group is ever [tagged automatically](writing-text.md#names-in-the-text).

## Words

- A word is a run of characters without spaces. The count of a text is the number of such runs, ignoring formatting.
- When a scene's text changes and has words, the scene's word count becomes that number. When a text that had words is emptied, the count is cleared. A scene with no text keeps a count that was typed by hand.
- A typed count keeps only its digits. No digits means none, which is not the same as zero.
- **Counted scenes** are the placed ones, or all of them when "Include unplaced" is on.

## Quarters

The author can give any scene any colour, and colours have no meaning of their own. A placed scene without a colour of its own takes one of four colours in every view, from its place in its chapter. Deal the chapter's placed scenes, in story order, over eight sections, by the [even spread](#even-spread). Sections 1 and 2 give the first colour, 3 and 4 the second, 5 and 6 the third, and 7 and 8 the fourth. The colours are in [Appearance](appearance.md#quarters). So every chapter starts with the first colour, and a scene's colour doesn't depend on which chapters show.

## Undo

- Every change to the story can be undone and redone, whichever view made it. Opening a story and starting over can be undone too.
- Changes made less than 0.7 seconds apart are undone together. What [Find and Replace](text.md#find-and-replace) changes at one press is always a step of its own.
- A change right after Undo or Redo is a step of its own, and clears what could be redone.
- There is no limit to the steps. They are [kept with the autosaved copy](page-frame.md#what-undo-keeps), so they are still there after the page was closed.
- Selection, filters, open windows and settings aren't part of the story and aren't undone.

## Checks

- Give two scenes the same title and different notes. Move the second to another chapter, then undo and redo. Check both by id. Only placement and derived display values may change.
- With scenes A and B in chapter 1 and C in chapter 2, moving chapter 2 to the front gives the story order C, A, B.
- A tag at 0 in a scene and a tag that isn't on it are told apart, also after saving and loading.
- An intensity of 7 can't be set. It becomes 5. One of 1.3 becomes 1.5.
- Merging tag A into B keeps every scene of both, and an old name of A finds B.
- Deleting a tag leaves every scene, and Undo brings back the tag with all its links.
- "Mara" is found in a précis with "Mara's", and not in "Marathon".
- Two changes 0.3 seconds apart are undone together, and two that are 2 seconds apart one by one.
- After 150 changes with autosaves between them, closing the page and opening it again, all 150 can be undone, and then all done again.
- Changing the kind of a tag changes nothing else about it, and shows no other fields.
- A tag without a description works like any other, and nothing in the app remarks on it.
- A chapter that is added has no scenes. A story always has at least one chapter.
