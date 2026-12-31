# Threads

A **thread** is a view of a tag over time. It follows one [tag](story-model.md#tags) through the story, from the scene that introduces it to the last scene where it is seen. A thread isn't a thing of its own: every tag that is linked to a scene has one, and there is nothing to make or to fill in.

**What it is for:** to see the timeline of anything in the story, a character or an object, so that the author can judge it. It can show a narrative that never ends. The owner's example is the genie of the ring in Aladdin. He comes in near the beginning, given by the evil vizier, and helps Aladdin. Once the genie of the lamp appears, we never hear from him again. What was supposed to have happened to him? He has just disappeared from the story. A list of scenes hides that. A line that stops halfway shows it at once.

The view always covers the whole story, also when only some chapters are chosen, and says so.

## The places in a thread

Among the placed scenes with the tag, in [story order](story-model.md#scenes-and-their-order), the first is **Introduced**, the last is **Last seen**, and those between are **Step 1**, **Step 2** and so on. A tag in one scene has only Introduced. The app works these out from the order of the scenes, and the author never sets them.

An unplaced scene has no place in time yet. It comes after the others, is called **Unplaced**, and never counts as the introduction or the last sight of a tag. Otherwise a scene that is still waiting could hide a thread that stops halfway.

### Presence, not life

**Death doesn't end a character's narrative.** Mufasa in The Lion King and Obi-Wan in Star Wars come back after they die. A dead character can return as a dream, a ghost or some kind of foreshadowing. Hamlet's father is dead before the play even begins, and yet he plays a pivotal role in it.

So a tag on a scene says that someone or something is **present in the story** there. It doesn't say that they are alive, or in the room. A scene in which everyone acts because of a dead man can have his tag, and a high intensity.

- **The app never assumes that a thread has ended.** A gap, a late return, and a strong influence without an appearance are all normal.
- No view or message calls a tag dead, ended or finished.

### Reading a timeline

"Last seen" says only where the tag is last there. An early one isn't a fault in itself, and the app doesn't call it one. It shows the shape, and the author judges. Where the last scene with the tag isn't the last scene of the story, the view says for how long the tag has been gone, such as "not seen in the last 14 scenes".

Some shapes to know:

- **The genie of the ring** matters for a while, and then is never heard of again. Nothing says what became of him.
- **A mentor** often dies early, and the death normally triggers further adventure. The line may stop early, and that is as it should be. It may also begin again much later, when the mentor returns.
- **Chekhov's gun** has no arc as a character has. It is introduced passively. As time goes on, the audience may be reminded that it is there. Then the foreshadowing pays off in a pivotal scene. Its [intensity](story-model.md#linking-a-tag-to-a-scene) shows this, from zero at first to high at the end. [Intensity](intensity.md#examples) draws it.

A gun that is shown and never fires does get a [warning](story-model.md#a-gun-that-never-fires). Judging other loose ends is an idea for [later](open-questions.md#later-ideas).

## The list of tags

On the left is a list of all tags, grouped by type as in the [library](tags.md#the-list), with a field to search them. Each has a tick box "Show", its icon, its colour and its name.

- **"Show"** chooses the tags whose threads are drawn. Every tag that is linked to a scene starts ticked, and so does one that is linked later, unless the author has unticked it. "All", "None" and the heading of each type tick or untick several at once. While something is searched for, that is only the tags that were found. [Intensity](intensity.md) uses the same choice.
- **"Tag kind: All"** opens a list of the [types](story-model.md#types-of-tags) with a checkbox each, and the number of their tags. It is there in [Swimlanes](#swimlanes) only. With "Character" ticked, the list and the lanes have characters only, and with "Emotion" too they have both. "All kinds" ends it. What is ticked with "Show" stays as it was, and only what is ticked has a lane. It works together with the search. The button says what is chosen: "Tag kind: Character", or "Tag kind: 2 of 11". It ends when another view is opened, or a new tag is added. Encounters shows every kind, and back in Swimlanes the choice is there again.
- **Order:** "By introduction", which is chosen at first, "By last seen", or "By name". "By last seen" puts the tags that disappear earliest at the top. The threads follow it as one list, and the list of tags follows it within each type. Tags that are only in unplaced scenes come after the others, and tags without scenes last.
- Clicking a name **picks out** the tag: the others fade. Clicking it again, or "Clear filters", ends that. Only one can be picked out here. A tag that wasn't ticked is ticked by it. A faded thread is clear again while the pointer or the keyboard is on it.
- Double-clicking a name in the list or in Encounters, or clicking it in Swimlanes, opens the [window of the tag](#the-window-of-a-tag). So does "✎", which stands beside the name in the list while the tag is picked out.
- "+ New tag" asks for a name, and works as in the [library](tags.md#the-list). `Return` or "Add" adds it, and `Escape`, Cancel or a click outside closes the dialog.

With no tags the page says "No tags yet. Tag a scene to follow it here." With none chosen it says "Choose a tag to see its thread.", and when no tag is of the chosen kinds, "No tag is of this kind."

The choice and the order stay when another view is opened, and start afresh when the page is opened again.

## Swimlanes

One row for each chosen tag: its name, and its scenes in story order joined by short lines. A scene is a box in the tag's colour with "Introduced — title", "Step 1 — title" "Last seen — title" or "Unplaced — title". Under that is the [role](story-model.md#the-role), if the link has one: Chekhov's gun reads "revealed" in its first box and "fired" in its last. Hovering shows the place in the chapter, and "no role" for a link without one, and the [intensity](story-model.md#linking-a-tag-to-a-scene).

After the box of Last seen the row says how long the tag has been gone, unless that is the last placed scene of the story. Unplaced boxes come after that, with a dashed outline. A tag without scenes says "No scenes yet". Long rows wrap or scroll inside the page.

## Encounters

"Swimlanes" and "Encounters" above the threads switch between the two. The tags, their order and the one that is picked out stay the same.

Each chosen tag is a line that runs from left to right through its scenes.

- Every placed scene has a column of its own, in story order, and so has every unplaced scene with a chosen tag. Columns are 140 pixels apart. The titles of its chapter and of the scene stand above it. So a line that stops early leaves an empty stretch after it that can be seen.
- Each tag has a level of its own, 64 pixels apart, in the order of the list. Its name is at the left, and stays there while the drawing scrolls. Clicking it picks the tag out. A tag without scenes says "No scenes yet".
- A scene with one of the tags is a dot of radius 6 in the tag's colour, at the tag's level. A scene with several is one grey dot of radius 8, halfway between their levels on average. All their lines run through it. If that would put it on the line of a tag that the scene doesn't have, it stands 20 pixels beside that line.
- A line begins at the scene that introduces the tag, and ends at the one where it is last seen. Between its scenes it runs along its own level. Unplaced scenes stand apart at the right, with dashed dots, and no line runs to them.
- The role stands in small letters above the dot of a scene with one of the tags. In a scene with several it shows on hovering, after the name of each tag.
- Hovering a dot shows "Step 1 — title". For a scene with several of the tags it shows the title. Below it stands the précis of the scene, as text without formatting, if there is one. A long one ends after ten lines, and the Scene Inspector has all of it. The pop-up stays inside the window. A screen reader gets the whole précis with the dot. The keyboard does the same: `Tab` reaches the dots, and the arrow keys go from one to the next.
- With a tag picked out, other lines and dots [fade](common-rules.md#how-things-fade).
- The drawing scrolls sideways when it is wide.

## Selecting scenes

In both layouts scenes are [selected and opened as in every view](common-rules.md#clicking-and-selecting): a click selects, `Cmd`+click adds or takes out, `Shift`+click takes a range, and a double-click or `Return` opens the [Scene Inspector](shared-windows.md#scene-inspector). `Space` does what a click does. A right-click or a long press opens the [scene menu](shared-windows.md#scene-menu), and the [keys for scenes](common-rules.md#keys) work too.

- **A scene in several lanes is one scene.** Selecting it in one lane selects it in all of them, and it counts once.
- **In Swimlanes the arrow keys and `Shift` go by the lane** that they are used in. `Shift`+click in another lane, where the first scene isn't, takes the scenes between the two in story order.
- `Tab` stops once in each lane, and once in Encounters. When a menu or window closes, the focus is back in the same lane.
- The other layout shows the same scenes, so the selection stays when the layout changes.
- `Escape` closes the pop-up of a dot first, and then clears the selection.

## Clearing

"Clear tags…" opens a dialog titled "Clear tags", with a choice of:

- **"Clear links only":** "Takes the chosen tags off every scene. The tags stay, so you can link them again later."
- **"Clear links & tags":** "Removes the links above and deletes the chosen tags from the library." Their notes and colours go too.

It names the tags that are chosen in the list, and works on those only. It starts on "Clear links only". The dialog says that Undo brings them back.

## The window of a tag

Everything about one tag. It is an [Inspector](common-rules.md#inspectors), so it opens in the dock at the right and the windows of several tags can be open at once. Where it floats it is 480 pixels wide and starts near the top in the middle. Any view stays usable behind it, and shows each change at once. It stays open when another view is opened. The wheel opens it too.

It opens from the name at the left of a row in Swimlanes, and with a double-click on a name in the list of tags.

From top to bottom:

1. **A menu of tags** at the top, when there is more than one. Choosing another shows it in the same window, or gives the focus to the window that it has already.
2. **The icon and the name,** in fields. `Return` or leaving the field renames the tag everywhere. An empty name goes back to the one before. The name of another tag is refused, as in the [library](tags.md#one-tag).
3. **"Colour",** as in the library.
4. **"Scenes with this tag":** each with Introduced, Step N, Last seen or Unplaced, its title, its intensity and its role, which can be changed, and "×" to take the tag off. Clicking one opens it in [the Scene Inspector](shared-windows.md#scene-inspector). With none it says "None yet."
5. **"Choose a scene…" and "+ Add scene":** tags a scene. The menu offers only scenes that don't have the tag.
6. **"+ New unplaced card":** asks for a title. `Return` or "Create" makes an unplaced scene with that title, and tags it. A line explains that unplaced scenes wait in Scenes until they are placed.
7. **"Notes / commentary":** plain text, saved as it is typed. When empty it says "Paste a quote and citation, or write commentary about this tag..."
8. **"Pictures",** for a tag that has [some](story-model.md#looking-at-pictures).
9. **"Open in the library"** shows its description, kind and other names.
10. **"Delete this tag":** needs a [second click](common-rules.md#deleting). The scenes stay.

## Checks

- With a tag linked to scenes A, B and C in the order C, A, B, the row shows A Introduced, B Step 1 and C Last seen.
- Giving the tag to an unplaced scene as well leaves Last seen where it was.
- Moving C before A then makes C Introduced and B Last seen.
- In a story of 20 placed scenes, a tag that is only in scenes 2, 4 and 6 says "not seen in the last 14 scenes", and its line in Encounters ends with 14 empty columns after it.
- Moving a chapter to another place changes the order of columns in Encounters.
- Unticking a tag takes it out of Threads and Intensity, and changes nothing in the story.
