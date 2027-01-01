# Tags

The library of every tag in the book: characters, places, objects, themes or whatever the writer wants to follow. Tags are the main way to describe a scene, and a scene can have any number of them, or none. The view finds their names in what is written, in the précis of each scene first and then in the main text, and helps to tag them. What a tag is, how names are found, and what references and decisions are is in [Story model](story-model.md#tags).

It is a view of its own, and also opens over any other view as "Tags library", with "Close" and `Escape`. It always covers the whole story.

**Nothing stands above the tags but what is for tags.** The view has no [chapter bar](page-frame.md#chapter-bar), no scene that was clicked last and no tools for scenes, and no visible heading, since its tab says what it is. What was chosen there is as it was in the other views, and a window that is open, such as the Jotter, stays open. Over another view the library has its heading "Tag library", and says that it shows the whole story while only some chapters are chosen, because those are behind it then.

It has "Tag library", three tabs, "By tag", "By reference" and "Unassigned", which shows a number when there is something, and "Scan for tags…".

## By tag

### The list

**One row above the tags** has "Search tags…", "Filters", a chip for each filter that is on, and "+ New tag". It wraps where the page is too narrow, and the groups begin right below it.

Tags grouped by [type](story-model.md#types-of-tags), in the order of the types, so that Unknown is last. Each shows its icon, its colour and the number of scenes that have it. "Search tags…" looks in names and other names. **"Filters"** opens two groups beside each other, and stays open, so that one can choose in both. "Type" has "All types" at first and then each type with the number of its tags, Utility among them. "Colour" has "All colours" and then each [label](appearance.md#labels) in use, with its swatch and the number of tags that show it, whether it is their own colour or that of their type. One of each can be on, and the search, the type and the colour all have to match. The button then says "Filters (2)", and beside it stand the chips "Type: Character" and "Colour: Blue". A click on a chip takes that filter off and leaves the other and the search. The focus goes to the next chip, or else to "Filters". The button and its chips are made for any list, and Tags is the first to have them. If nothing fits it says "No tag matches.", with "Clear search and filters", which ends all three and gives the focus to the search. Screen readers hear how many match. **The tag that is selected stays when only its type doesn't match,** so that changing a type takes nothing from under the author's hands. It stands under its own type, a line says "“Kindness” stays here until you select another tag.", and it isn't counted as a match. What is chosen here changes no tag, isn't kept in the story, and ends when another view is opened. "+ New tag" opens a field "Tag name, then Enter" in its own place. `Escape` closes it again. A new tag ends the search, the colour and the type, so that the new tag shows. The new tag is then selected and has the focus, and so is the one that has the name already.

A click selects a tag. A double click opens it in the [Tag Inspector](#the-tag-inspector), and so do its [menu](common-rules.md#opening-what-a-thing-has) and "✎", which stands beside the tag that is selected. The [guided tour](page-frame.md#guided-tours) says so, and no line above the list. Where the library lies over another view, it closes when a tag opens, so that the page and the Inspector can be used together. The focus comes back to what opened the library once the Inspector closes.

With no tags it says "No tags yet. Add one with + New tag."

### The Tag Inspector

Everything about one tag, wherever it is opened from: the library, the lists of tags in Threads and Intensity, a name in Threads, Encounters or [Setup](story-page.md), a tag of an idea, or a search. It is an [Inspector](common-rules.md#inspectors), so it stands in the dock beside the page, several can be open at once, and any view stays usable and shows each change at once. Where it floats it is 480 pixels wide and starts near the top in the middle.

What is typed is kept when the author leaves the field, also by choosing another tag or scene, or by closing the Inspector. There is no "Save".

- **A menu of tags** at the top, when there is more than one. Choosing another shows it in the same Inspector, or gives the focus to the one that it has already.
- **"Name":** `Return` or leaving the field saves, and `Escape` cancels. The other fields work the same. The name of another tag is refused: "Another tag is already called “Mara”."
- **"Icon":** a single Unicode symbol, or none. It shows before the tag's name wherever the name shows.
- **"Description":** what the tag is or means, as formatted text. It is [optional](story-model.md#what-a-tag-has), and the field is simply empty without one.
- **"Type":** a button with the icon and name of the tag's [type](story-model.md#types-of-tags), and below it what that type means. It opens a list of all thirteen, each with its icon, what it means and an example. The arrow keys and the first letters move in it, `Return` or a click chooses, and `Escape` leaves the type as it was. A tag always has one.
- **"Colour: Teal":** a button with the name of its colour, or "automatic". It opens the [labels](shared-windows.md#colours) beside it.
- **"Notes":** commentary and quotations, as plain text that is saved as it is typed. When empty it says "Paste a quote and citation, or write commentary about this tag..."
- **"Pictures",** for a tag that has [some](story-model.md#looking-at-pictures), and "Preview an illustration…".
- **"From idea:"** the ideas it [came from](ideas.md#the-link-back), if any, and **"On ideas:"** those that have the tag, with ["Add note…"](ideas.md#a-note-on-a-scene-a-chapter-or-a-tag) for a new one. A click shows the idea in Ideas. The Inspector stays in its dock, and closes where it would lie over the board.
- **"Merge with other tags…":** opens a [window](#merging-tags) that makes this tag and others one. It is there when the story has another tag.
- **"Delete":** becomes "Delete tag from 4 scenes?", and deletes on the second click. The scenes stay.
- **"Names & aliases":** the name and the other names, each with how often it is found in all scenes. "+ alias" adds one and "×" removes one. If another tag has the same name, a line says that it is also a name of that tag, so that scans list it under By reference and don't tag with it.

### Icon and colour of the type

The icon and the colour of a tag are those of its type until the author gives it others. The button then says "Colour: Blue, as its type". "Colour of its type" in the palette goes back for the colour alone. **"Reset to defaults"** goes back for both, and is there only while the tag has one of its own. It changes nothing else about the tag.

The icon stands before the name wherever the tag shows. A screen reader says only the name.

### Its scenes

"Scenes — 4 tagged, 2 found but not tagged".

- Each row shows Introduced, Step N, Last seen or Unplaced, the chapter with the scene's number in it, its title, and the form found most often with its count, such as "Miss Quill ×3". Clicking a row opens the scene in the Scene Inspector.
- **Tagged** scenes come first. Each shows its intensity, its [role](story-model.md#the-role) and the passage of its tag, which can all be edited, and "×" to untag it. An empty passage means the whole scene.
- **Found but not tagged** scenes stand out and have "Tag scene". "Tag all 2" does them all. The passage is the form found most often, in the précis if it is there.
- **"Choose a scene…" and "+ Add scene"** tag a scene. The menu offers only scenes that don't have the tag.
- **"+ New unplaced card"** asks for a title. `Return` or "Create" makes an unplaced scene with that title, and tags it. A line explains that unplaced scenes wait in Scenes until they are placed.
- With none it says "No scene has this tag yet."

### Merging tags

For tags that mean the same, such as "Mara" and "The stranger" once the author knows that they are one person. The window "Merge tags" shows [what merging gives](story-model.md#what-merging-tags-gives) before anything changes.

- **Every tag has a box to tick,** with a search above them. The order of ticking counts, not that of the list. Each chosen tag shows its number, and the first one "1, stays". The tag that was open is the first. To let another one stay, untick those before it. A tag that is ticked again comes last.
- **"What you get"** follows every tick: "3 tags become The stranger, in 4 scenes.", then what the others lose, such as "Mara: its type and notes.", the other names, the description, and each scene with more than one of them with its new intensity, those it comes from, and its role. Scenes with only one of them are counted.
- **"Merge 3 tags"** does it, as one step of Undo. It is off until two are chosen. The tag that stays is then in the Inspector, which has the focus, and "3 tags are now The stranger, in 4 scenes." is said.
- "Cancel" and `Escape` change nothing. Once a second tag is chosen, a click beside the window doesn't close it.

### Following a tag through the story

There are two ways to follow a tag:

- **Its [thread](threads.md)** shows the tag over time, against the whole story: where it is introduced, where it is seen again, and where it disappears. "Show its thread" opens Threads with this tag picked out.
- **"Read only its scenes"** shows the scenes that have the tag, such as those with the fairy godmother in them, and nothing else. They follow each other in story order, each with its intensity and role.

The second is there to check continuity. Every object needs it. The glass slippers of Cinderella are made, one of them is lost, and at the end it is back on her foot. Read one after another, the scenes with that tag show whether each step is there and whether they make sense together.

This is more than the [tag filter](shared-windows.md#tag-filter), which only fades the other scenes.

"Read only its scenes" is in the [Tag Inspector](#the-tag-inspector), which closes then. It opens [Text](text.md), and works like this:

- A line above the text says "Only 3 scenes tagged Slipper, in story order", with "Show the whole story". It gets the focus.
- Each scene has its title, and beside it its intensity, its role and "Scene Inspector", such as "Intensity 0 · hangs on the wall". An intensity of 0 counts like any other. A scene without a main text stands there too, so that no step is missing.
- Only the chosen chapters are read. Chapters without such a scene are left out. Unplaced scenes aren't part of the reading. The bar says how many of them have the tag.
- The contents list only these scenes too, without "+ Add scene".
- With no scene it says "No placed scene is tagged Slipper yet." or, when only some chapters show, "No scene of the chosen chapters is tagged Slipper."
- While a tag is followed, it is picked out in [Threads](threads.md) and [Intensity](intensity.md) whenever one of them is opened, and Intensity opens on its type. No other view hides anything.
- It goes along with every edit. Giving a scene the tag adds it, and taking the tag away removes it.
- "Show the whole story" and "Clear filters" end it, and so do deleting the tag and opening another story. It is one tag at a time, and isn't remembered when the page closes.

### Tags that never matter

The app warns about each tag that stays at zero in every scene that has it, as described in [Story model](story-model.md#a-gun-that-never-fires). A tag that matters and then disappears gets no warning, because that may be meant. [Threads](threads.md#reading-a-timeline) shows it.

## By reference

Words that could mean more than one tag, such as "the girl" or "her". They are never tagged automatically.

"Add a reference, e.g. the girl" and "Add" make one. Each shows the words, the number of scenes with it or "not found", and:

- **"could mean":** the tags it could stand for. "+ tag" adds one and "×" removes one.
- **What to do with it:**
  - **"Ignore":** nothing.
  - **"Review"** starts on: "5 scenes · 2 unresolved". "Review 5 scenes" lists them, each with the first place it occurs and 70 characters on both sides, a button for each tag, and "Neither". Choosing a tag records the decision and tags the scene. Without any tags it says "Add the tags it could mean first."
  - **"Assign":** for a reference that always means one tag. "Tag 3 scenes as Mara" tags all scenes with it. When there is nothing left it says "Every scene with this reference already has the tag." With no tag or several it says "Assign needs exactly one tag under "could mean". Add or remove candidates."
- "×" removes the reference and its decisions. Tags already given stay.

Below them:

- **"Names shared by more than one tag":** each with the number of scenes and its tags, which open on a click. "Not tagged automatically. Remove the duplicate alias to fix."
- **"Dismissed words (3)",** folded, each with "Restore".

With nothing at all it says "No references yet."

## Unassigned

"Capitalised words found in two or more scenes that belong to no tag. Nothing is tagged until you choose." Each has its number of scenes and:

- **"New tag…":** asks for a type, which is Unknown unless another is chosen, and makes the tag.
- **"Add to existing…":** a menu of tags. The word becomes another name of the one chosen.
- **"Dismiss":** hides it for good. It can be restored under By reference.

Making a tag doesn't tag scenes. It then opens under By tag, where the scenes are listed as found but not tagged. With none it says "Nothing to suggest."

How words are found, in the précis and the main text of each scene:

1. Take every run of words that begin with a capital letter, on the same line. An apostrophe may be part of a word. A final "'s" is left out.
2. At the start of a sentence, take off a first word that is a common one, such as "The" or "When". Leave out a run that had only one word, because any word there has a capital.
3. Leave out common words, runs of less than 2 characters, names and other names of tags, and references.
4. Keep those in at least two scenes. Order them by the number of scenes, and then by name. Show at most 60.

The common words are: the, a, an, and, but, so, she, he, it, they, then, when, as, if, in, on, at, of, to, i, we, you, his, her, their, this, that, there, what, why, how, who, after, before, while, with, for, not, no, yes, oh, now, just, one, all, my, me, our, your, its, them, him, us, or, by, from, is, was.

## Scan for tags

A preview of every scene that mentions a tag and doesn't have it: the tag, the scene and the form found. All are ticked. It says "12 of 14 selected", with "All" and "None". "Tag selected" tags the ticked ones, each with the form found most often as its passage, from the précis if it is there, as one step of Undo. With none it says "Every scene that mentions a tag is already tagged."

The précis is searched first and then the main text, as in [Story model](story-model.md#finding-names). Each row says in which of them the name was found. Titles and notes aren't searched.

## Checks

- A tag linked to scene 2 with an intensity of 0 and to nothing after it gives a warning. Linking it to scene 5 with an intensity of 2 ends the warning.
- A tag at 5 in scene 1 and 0 in the last scene gives no warning.
- A scene linked at 0 looks different from a scene that isn't linked.
- Showing only the scenes of a tag that is in scenes 2, 5 and 9 shows those three in that order.
- A scene with only a précis that names Mara is found by the scan.
- "Cinderella's loneliness" and "The prince's loneliness" are two tags of the kind Emotion, each with its own scenes, thread and line in Intensity.
- With tags "Mara" and "Mara Quill", the text "Mara Quill left" counts only for "Mara Quill".
- Merging A into B, where a scene has both, leaves that scene with B once.
- Giving two tags the other name "Ann" moves scenes with "Ann" to "Names shared by more than one tag".
- A name such as "Tidewater" at the start of a sentence in two scenes, and nowhere else, isn't suggested. "Tidewater Inn" is.
