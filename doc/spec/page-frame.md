# The page around the views

Everything that stays the same while the views change: the tabs, the title of the story, files, autosave, the chapter bar, settings, Set up, help and guided tours.

From top to bottom: the top bar with the title of the story, tabs and buttons, the chapter bar, the bar of the view, and the view.

## What goes where

The further down the page, the more a control is about one thing. A new control goes to the lowest place that covers all it acts on.

| Place                                                  | What belongs there                                                                                                         | What doesn't                                            |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **Top bar**                                            | Which story this is, [Search](finding.md#search), the [tabs](#tabs) that lead to the views, and "☰ Menu"                  | A tool or setting of one view, or of something selected |
| **Warnings**, below it                                 | What needs the author now, whichever view is open, such as [autosave](#what-the-tabs-say) that failed. Only while it lasts | News that can wait, and hints                           |
| **[Chapter bar](#chapter-bar)**                        | Which chapters show. It is always in sight, in every view that has it, and never among the options of a view               | Changing, moving or opening a chapter                   |
| **[Bar of the view](#the-bar-of-the-view)**            | The view's own switches and options, and what is selected in it                                                            | A setting of the whole app, which is in System settings |
| **The view**                                           | The work itself, and next to each thing what is only about that thing                                                      |                                                         |
| **Menus and [Inspectors](common-rules.md#inspectors)** | What can be done with one thing or with those that are selected, and everything about it                                   | Anything that acts on more than what it was opened from |

"Clear filters" is in the top bar although it isn't navigation, because it ends filters of every view at once and shows only while there are some. "? Help", "↔ Full width", "Set up" and "About" are among the [buttons](#buttons) of the top bar in this specification, and none of them is built. Where each goes is [still open](open-questions.md), so none is added to the bar before that is decided.

## Tabs

One tab for each view. At first they are in this order: [Setup](story-page.md), Scenes, Wheel, Ideas, Threads, Encounters, Intensity, Text, Tags. Where they don't fit in one line, they wrap. A story opens on Wheel. Which tabs show, their order and the one that opens first can be changed in [Set up](#set-up).

A hidden view is in the menu "More ▾". While it is open, it shows as a tab too. On a device whose main input is touch, only Wheel and Ideas show at first.

A view has a tab as soon as it is built, and none before. "More ▾" comes with Set up, so until then every view shows as a tab, also on touch.

With the keyboard, `Tab` reaches the tab of the open view, and `←`, `→`, `Home` and `End` open the others.

The top bar stays at the top of the window while the page scrolls. In a window lower than 400 pixels, as with a zoom of 400% or a phone on its side, it scrolls away with the page instead, and what stands below it, such as the tools of [Text](text.md) and the docks, has the top of the window. It is still the first with `Tab`, and comes into sight when something in it gets the focus. A view that opens while the focus is in it doesn't scroll to its scene then. **Why:** there it took half of the window, and lay over what had the focus.

The title of the page, which shows on the browser's own tab, is "Plotty: Cinderella", or "Plotty — A visual story planner for writers" while the story has no title, which is also what a bookmark is called then. It is the same in every view. Its icon is a pencil with a face that leans over a short stroke of its own, clear at 16 pixels on a pale and on a dark tab. It is the same in every skin. After each autosave that kept the whole story it writes its stroke once, in less than a second, and rests again. It stays still when the page opens, when nothing was saved or not all of it, while the page is hidden, and when the device asks for less motion. What it shows is said in words on the page [Setup](story-page.md#autosave) too. The first thing on the page is a link "Skip to the view", which shows only while it has the focus.

**What others see of Plotty.** A shared link and a search engine get what stands in `index.html` before anything runs: that title, the description "Arrange scenes on a story wheel, follow characters and plot threads, and see how each part fits into the whole.", the address https://plotty.stodge.org/ and the same as Open Graph fields, for a large card with a picture. The picture is the bundled Julius Caesar in the skin Typewriter: the Wheel with the scene “Two speeches”, and smaller the cards of three acts and the thread of Mark Antony. It is at https://plotty.stodge.org/social-preview.png, has 1200 by 630 pixels, and says in words what it shows, for who can’t see it. It is the same for everybody and never holds anything of a story. The name of a story is only in the title of the page that is open.

## Buttons

| Button            | What it does                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **? Help**        | Shows or hides an explanation in every view and window. Starts off                                                                                                                                                                                                                                                                                                                               |
| **↔ Full width**  | The page uses the whole window. Off, it is at most 1400 pixels wide, in the middle. Starts on, and is remembered on this device                                                                                                                                                                                                                                                                  |
| **Set up**        | Opens or closes [Set up](#set-up). Says "Set-up on" while open                                                                                                                                                                                                                                                                                                                                   |
| **Clear filters** | Ends every way of narrowing down: the tag filter, dimming by stamp, filters by colour, [following a tag](tags.md#following-a-tag-through-the-story), "Show only unplaced", and the picked-out tag or scene. Only there while there is something to end. It takes no room until then. If the bar gets another row for it, the page scrolls by as much, so that nothing moves under a double click |
| **☰ Menu**       | Opens the [menu](#menu)                                                                                                                                                                                                                                                                                                                                                                          |
| **About**         | A small window with "Plotty", "Created by Nardle, built with the help of Claude (Anthropic)." and "Close"                                                                                                                                                                                                                                                                                        |

### Menu

"☰ Menu" is the last button in the top bar, at every width of the window. When the bar takes several lines, it shares the last one with the tabs if there is room. **Why:** the page belongs to the author's work, and these are not needed all the time.

| Item                | What it does                                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Undo**, **Redo**  | [Undo the last change](common-rules.md#undo), or do it again. Off when there is nothing to undo or redo. A line stands below them |
| **New story**       | [Begins a new story](#new-story)                                                                                                  |
| **Open story**      | [Shows all stories in this browser](#open-story)                                                                                  |
| **Upload story**    | [Adds a story file to My Stories and opens it](#upload)                                                                           |
| **Save story**      | [Keeps a version in My Stories](#save-story)                                                                                      |
| **Download story**  | [Gives the story as a file](#download)                                                                                            |
| **Export Markdown** | [Makes the readable outline](#export-markdown)                                                                                    |
| **System settings** | Opens the [settings of the app](#system-settings)                                                                                 |
| **History**         | Lists [what was done to the story, and what came of saving](#history)                                                             |

**"Feedback on GitHub"** stands at its end, below a line: "Give feedback ↗", "Report a bug ↗" and "Request a feature ↗". Each opens its form on GitHub in a new tab, and the story stays open as it is. Before that the menu says: "Opens in a new tab. You sign in to GitHub to send it. It is public, so leave out what is private in your story." For a screen reader this is the description of each of the three. The addresses are fixed, and nothing about the story, the app or the author goes with them. The author writes, reviews and sends the form on GitHub. The [search](finding.md#commands) finds the three as well.

- `Return`, `Space` or `↓` opens it, on its first item. The arrow keys, `Home`, `End` and the first letters go to the others, and `Return` or `Space` chooses.
- **Undo and Redo** go back and forth in the story as a whole, whichever view is open and whatever is selected. The menu closes after each step, since the message about it is on the page. For several steps in a row there are the [keys](common-rules.md#undo).
- `Escape` or a click beside it closes it. The focus is then on "☰ Menu", also after a window that was opened from it has closed.

[Search](finding.md#search) stands first in the top bar, and is there in every view.

When "Clear filters" or "Clear filter" is pressed, it goes away with the filter. Then "Nothing is filtered now." is said for a screen reader, and the focus is on the tab of the open view.

There is no button for [colours](shared-windows.md#colours) at the top. They open from what has the colour.

- The **title** of the story is the main heading, at the top left, or "Unnamed story" while it is empty. It takes at most 240 pixels, so that the search, the tabs and the buttons keep their places. A longer one is cut off with "…", and shows whole while the pointer rests on it. It is changed in [Setup](story-page.md#title). The word "Plotty" isn't on the page.
- **"Clear unused beats (N)"** has a row of its own below the top bar. It removes the beats of a template that weren't touched, as defined in [Story model](story-model.md#beats-of-a-template). It shows only when there are any. Undo brings them back.
- A small label in the bottom right corner names the version of the app. With Inspectors docked at the right it is beside them. Beside it "Source code ↗" leads to the public repository on GitHub, in a new tab. Its name for a screen reader says so.

## Settings

Choices that are made once in a while. **Why:** too many buttons stood at the top, so what isn't needed all the time moves into settings. There are two separate places, because a choice about one story and a choice about the app are different things.

### Story settings

What is about this story is on its own page, [Setup](story-page.md), which is the first tab. It is saved in the story, and changing it is one step of Undo. "☰ Menu" has no item for it. Double-clicking the title at the top opens the page with the focus in "Title". Right-clicking the title, or pressing and holding it, opens a menu with "Story settings", which does the same. "[Get Info](shared-windows.md#get-info)" below it says how long the story is.

### System settings

About the app. They are remembered on this device, apply to every story and aren't undone.

- The [skin](appearance.md#skins), such as Paper or Neon, or "System", which is Paper on a light device and Neon on a dark one, also when the device changes.
- **"Themed pointers"**, a switch: whether each skin has a [mouse pointer of its own](appearance.md#pointers).
- **"Enable guided tours"**, a switch, on at first. Off, no message of the [guided tours](#guided-tours) shows. Which ones the author has seen stays known, so on again they go on where they were.
- **"Reset guided tours"** shows all their messages again, and the notice about the [first copy](#autosave). It neither turns the tours on, nor changes the story, nor brings back the [welcome](#the-welcome).
- **"Dock new Inspectors"**, a switch under "Inspectors", on at first, and **"Side for new Inspectors"**, "Left" or "Right", which is "Right" at first: [where an Inspector opens](common-rules.md#inspectors). "Restore defaults for Inspectors" sets both back, and the next one.
- **"Allow several Inspectors"**, a switch below them, on at first. Off, there is [only one](common-rules.md#one-inspector-at-a-time). With several open it first asks which one stays.
- **"Autosave"**: [where copies of the stories are kept](#where-copies-are-kept), or that none is.
- **"Remind me to save"**, a switch below that choice, on at first: the [reminder](#the-reminder-to-save) after ten minutes of changes that nothing keeps.
- **"Send diagnostics to Sentry"**, a switch under "Privacy and diagnostics", off at first: whether the published page sends [reports](common-rules.md#reports) about itself. Below it stands what they are, and that the story is never in them. Another copy of Plotty says that it never sends any. Then follows, always in sight, why Plotty uses Sentry, a list of [everything that is sent](common-rules.md#reports), what stays private, how a [report of one bug](common-rules.md#reporting-a-bug) and a public one on GitHub differ from it, and what turning it off does. "Privacy" in the search leads here.

A click on a skin changes the page at once, and "Close" closes the window. Which other buttons move from the top is [open](open-questions.md#still-open), and so is whether [Set up](#set-up) becomes a part of System settings. Until that is decided, they stay where this page describes them.

## Files

### Save story

Keeps the story as it is now in **My Stories**, in this browser. "Save story" in the [menu](#menu) and in the [search](finding.md#commands) does it, and so does `Cmd`+`S`, also while the author writes. The key does nothing while a dialog is open. **Why:** autosave keeps only the newest state. This is a state that the author chose.

- **Each version stays as it was.** No change, no autosave and no later save takes its place, and Plotty deletes none by itself. If nothing has changed since the last one there is no second: "“Cinder” is saved already. Nothing has changed since you saved it at 14:05."
- **It belongs to its story, and not to a title.** Two stories can have the same title, and neither touches what was saved of the other. A story keeps its versions when its title changes.
- **It works whatever is chosen for [autosave](#where-copies-are-kept),** since the author asks for it. With "This tab only" and "Off" the story then has a copy in the browser too, as it was when it was saved. Later changes stay out of it until the next save.
- **It says so when it is really there.** The first time: "Saved “Cinder” in My Stories on this browser." With "This tab only" it goes on "It stays there when this tab closes. Later changes don’t, until you save again.", and with "Off" "Autosave is off, so later changes aren’t kept there until you save again." After that: "Saved “Cinder”. What you saved before is kept too." The focus stays where it was.
- **When it fails** an error stays until it is closed: "“Cinder” couldn’t be saved in this browser.", with the reason, "Your story is still open, and what you saved before is as it was.", "Try again" and "Download story". Opening another story closes it, since the two buttons are about the story that is open.
- **A story without a name is asked for one,** in "Name your story". Spaces alone aren't a name, and those at the ends are left out. "Save story" there gives the story its name and saves it, in one go. "Cancel" and `Escape` save nothing. A story that has a name is never asked.
- What was saved goes only with its story, when the author empties [Trash](#trash). If a story has no other copy left, its last version is in [My Stories](#open-story), and opens from there. Clearing the site's data in the browser removes all of it, so it is no backup. That is a [download](#download).
- All of them are in the list of [versions](#versions) of the story.

### Open story

Opens **My Stories**, all the stories in this browser as books on a shelf. "Open story" is in the [menu](#menu), in the [search](finding.md#commands), and on the [New story screen](starting-a-story.md#the-new-story-screen) once there is another story. It is a dialog over the page. `Escape` and "Close" go back to what was there, with the focus where it was.

- **The story that changed last comes first.** The one that is open is among them, and says "Open now". A story is there before it was ever saved by the author. Only a blank one to which nothing has happened isn't. There is no limit to how many there are. The shelf looks again each time that it opens.
- **A cover has the title in words,** on a dark colour that comes from the story's own id. The colour stays when the title changes. A story without a title is "Unnamed story". A long title makes its cover higher.
- **Below it stands when the story changed last,** and how it is kept: "Draft" as long as the browser has no [version](#save-story) that the author saved, "Saved" when nothing has changed since, or "Changed since you saved it at 14:05". When the last changes of the story that is open are in no copy, no version and no file, it says "Only in this page".
- **Two stories can have the same title.** The time tells them apart, in what is seen and in the name of the button. Those with the same time as well have "no. 1" and "no. 2".
- **Clicking a cover opens the story,** as it was last, with the view that it was left on and with [its own steps](#what-undo-keeps). "“Cinder” is open." is said. On the one that is open it only closes My Stories.
- **"⋮" beside each book** opens "Rename", "Download story", ["Versions"](#versions) and ["Move to Trash"](#trash) below it, and never the story. `Escape` closes them first.
- **"Rename"** asks for the name of the story, with the present one selected. It stays the same story, with its colour, its versions and its steps, and the new title is a step that Undo takes back. If another tab has the story open, it gets the new title there. Otherwise each of the two would go on with a copy of its own. A tab that the browser has put to sleep doesn't answer, and its next change then starts a copy of its own, as [with any other change](#autosave). When the browser refuses, or when not all of the story can be read, an error says so and the title stays.
- **"Download story"** makes a [file](#download) of that story without opening it. One that can't be read as a whole isn't downloaded, since the file would lack something: it has to be opened first, which says what is missing.

**Nothing is lost by opening another story.** What isn't kept yet is kept first. Only when that isn't possible does Plotty ask, and "Cancel" or `Escape` leaves everything as it is.

- **The browser refuses, or is full:** "This browser has no room for all of the story. What you changed in “Cinder” would be lost when “Ash” opens." with "Cancel", "Download story" and "Try again". After a download it can be opened, since the author can see whether the file is there and Plotty can't.
- **Autosave is ["Off" or "This tab only"](#where-copies-are-kept):** it says so, and offers "Cancel", "Download story", "Open without saving", and "Save story" if the story has a name.
- **Something was begun and isn't in the story yet:** changes in an Inspector, a new note in the Jotter or a new idea. Each is named, and so is another story that only Undo or Redo leads to and that is kept nowhere. Plotty looks for all of that again once the open story is kept, since a note can be begun and a last save can fail that late. "Go on without it" lets go of them.

### Versions

"Versions" in the "⋮" of a book in My Stories lists the earlier states of that story in this browser, the newest first. ["Open story"](#open-story) always opens a story as it is now.

- **Each says how it came to be, and when:** "Saved by you, at 14:07", "Kept while you wrote, at 14:02" for one that [Plotty kept by itself](#earlier-states-that-plotty-keeps), and "Kept before another version took its place, at 13:50" for a [safety copy](#autosave). Those with the same words get a number.
- **"Look at" shows the state to read,** on one page: how much there is of everything, then the synopsis, the chapters with their scenes, précis and main texts, the tags and the ideas. Nothing in it can be changed, and looking isn't a change. "Cancel" and `Escape` lead back to the list.
- **"Restore this version"** puts that state in the place of the story, which stays the same book with its versions.
  - First a copy of how the story is now is kept and read back, with what only the page has, and wherever autosave keeps copies. It is in the list from then on. If the browser refuses that, or something else changed the story in the meantime, nothing is changed. The window says why, and the same button tries again.
  - It is one step, and Undo brings back what was there before. The story is then open, and a notice says from when it is. It isn't saved as with "Save story" by that.
  - What was begun and isn't in the story yet is asked about first.
- A state of which not everything can be read can be looked at, and not restored.
- **"Delete" is there only for what the author saved,** and needs a second click: "Delete for good?" The story as it is now stays. What Plotty kept by itself goes [by its age](#earlier-states-that-plotty-keeps), and safety copies stay. The last thing that this browser has of a story can't be deleted here. The story itself goes to [Trash](#trash).

### Trash

The author deletes a story in two steps. First it goes from [My Stories](#open-story) to Trash, which can be taken back. Only emptying Trash deletes it. Nothing goes from there by itself, however long it was there and however full the browser is.

- **"Move to Trash"** in the "⋮" of a book asks nothing, since it deletes nothing. "Moved “Cinder” to Trash." is said, with "Undo" beside it until something else is done there. The focus goes to the next book, or to the heading "My Stories" when there is none.
- **"Move all 3 stories to Trash"** stands below the books when there are at least two. Its "Undo" brings back exactly those, and nothing that was in Trash before.
- **A story in Trash is as it was,** with its versions, its earlier states and its steps. It isn't in My Stories or on the New story screen, and doesn't open when Plotty comes back.
- **The story that is open can go too.** What only the page has is kept first. If that isn’t possible, for example because the browser has no room for one of its pictures or for what can be undone in it, or if something was begun that isn't in the story yet, nothing is moved and it says why. My Stories can't be closed while the story is on its way, and stays afterwards, with "New story" beside "Close". Both lead to the [New story screen](starting-a-story.md#the-new-story-screen), and Undo never leads back to the story in Trash.
- **"Trash (2)"** below the books opens the window "Trash". It lists the stories, the one that went last first, each with when it was moved and "Restore".
  - The story is then in My Stories again. It doesn't open by that.
  - If another story there has its title by now, it gets the next free number: "Restored as “Cinder (2)”, because “Cinder” is already in My Stories." No story takes the place of another. One that can't be read as a whole keeps its title, since writing it anew would lose what can't be read.
- **"Empty Trash"** asks in a window of its own, "Delete 2 stories for good?", with their titles and that every version in this browser goes too. The focus is on "Cancel", which leads back to "Empty Trash". If the browser refuses to delete all of it, it says so, and what is left is still in Trash.
- **Another tab that has the story open** never brings it back by itself. It writes nothing more, keeps what is in it, and says "Another tab moved this story to Trash.", with "Restore" and "Download story". "Restore" brings the story back as it is in that tab. What was in Trash is then a step that Undo leads to, as far as the tab has it. Once Trash was emptied it says "Another tab deleted this story for good.", with "Keep it as a story" in place of "Restore". That makes another story of it, without the versions that were deleted. While the browser is at it, the message stays and says "Keeping the story…", and the button does nothing more. It goes once the story is kept. When the browser refuses, everything stays as it was, "It still can’t be kept." says so, and it can be tried again. As long as it is kept nowhere, the browser [asks before the page closes](#leaving-the-page).
- **A tab that closed in a hurry, before it heard of this,** can have left changes of its own. They go to Trash too, as a story beside the other one if that had changed as well.
- With autosave ["Off"](#where-copies-are-kept) all of this works too, since the author asks for it. The story that is open goes there with what can be undone and redone in it, and nothing of it stays in the tab.

Which stories are in Trash is kept on this device and in no file. Of a story that was deleted for good, its id and the time stay, and they aren't cleaned up, so that no tab can bring it back. They say nothing about the story.

### Download

Saves the story as a file that the browser downloads, as described in [Story file](story-file.md). The name is the title with `.story.ts`. The characters `\ / : * ? " < > |` and control characters are left out, and runs of spaces become one. A very long title is cut off, since computers allow only about 255 characters. Without a title it is `untitled.story.ts`.

"Cinderella.story.ts was handed to the browser to download." comes as a [notice](common-rules.md#telling-what-happened). If the browser can't make the file, an error says "The download couldn't start.", with "Try again" and "OK", and the story counts as not in a file.

If nothing changed since the story was last downloaded or loaded, it first asks. "No changes since your last file": "Nothing has changed since you last downloaded or loaded the story, so a new file would be identical to name." with "Cancel" and "Download anyway".

### Upload

Reads a story file, adds it to [My Stories](#open-story) as another story, and opens it. "Upload story" is in the [menu](#menu), in the [search](finding.md#commands) and on the [New story screen](starting-a-story.md#the-new-story-screen). **Nothing is sent anywhere.** The file stays as it is, and the story is then in this browser. The New story screen says so.

- **It never takes the place of a story,** whatever its title is and wherever the file came from. The same file can be chosen twice, and is two stories then, if the author wants both. My Stories [tells them apart](#open-story). Only the author can [put it in the place of one](#when-the-title-is-there-already).
- **The file is checked first.** One that isn't a story, such as a Markdown export, or that holds more than definitions, gives a message and changes nothing. One with mistakes opens, and a message has them in its details. Both are in [Story file](story-file.md#loading).
- **Then the story that is open is made safe,** as before [opening another one](#open-story), with the same questions when that isn't possible.
- **Undo doesn't lead back** to the story that was open before. That one has its own copy and its own steps. Only a file that is put [in the place of a story](#when-the-title-is-there-already) is a step of that story, which Undo takes back.
- "“Cinder” was added to My Stories and is open." is said once the browser has it. When autosave keeps no copies there, or the browser refuses, it only says "“Cinder” is open."
- If the file has no title, the title is the file's name without its ending.
- All chapters are shown.
- The story counts as saved in a file until it is changed. One that got another title for its number doesn't.

#### When the title is there already

When a story in My Stories has the title of the file, Plotty asks: "“Cinder” is already in My Stories". Capitals and spaces at the ends make no difference. The same title is no proof that it is the same story, so it asks also when the two are alike. Each story with that title is there with the time of its last change, and "open now" for the one that is open.

- **"Keep both" is chosen at first.** The file is added as another story, with the first number that is free: "Cinder (2)", and then "Cinder (3)". A title that ends with such a number of up to three digits goes on from it. A longer number belongs to the title, such as a year: "Emma (1815)" becomes "Emma (1815) (2)". The title is shown before anything happens, and the file and the other stories stay as they are. Once the browser has it, a notice says "Added as “Cinder (2)”, because “Cinder” is already in My Stories." When not everything in the file could be read, the message about that says "It is called “Cinder (2)”, because “Cinder” is already in My Stories."
- **"Save as a new version"** puts the file in the place of that story, which stays the same book with its versions, its steps and its colour. With several of that title, the author chooses which. Without that "Upload" only says "Choose first which story it belongs to."
  - **First a copy of how the story is now is kept and read back.** If the browser refuses that, nothing is replaced.
  - **It is one step, and Undo brings back what was there before.** The story is then open, and the new state is saved as with ["Save story"](#save-story). "“Cinder” is as in the file now, as a new version. Undo brings back what was there before."
  - **When something else changed the story in the meantime,** such as another tab, nothing is replaced. That is looked at once more after the copy is made, in the same moment as the new state is written. The copy stays, as a version in Versions. When another tab went on with the story that is open, "Keep both" still works. Another tab that has it open goes on with [a story of its own](#autosave).
  - **It ends Redo.** When only Redo leads to another story that is kept nowhere, such as one that was begun with autosave off and then undone, that story is named and asked about first. "Cancel" leaves everything as it is, so that the author can go there with Redo and save it. One that Undo leads to stays within reach, so there is nothing to ask. Putting [an earlier version](#versions) in the place of the open story asks the same.
  - A file of which not everything can be read can't be a new version.
- **When nothing was replaced, the question stays,** and says why: "Nothing was replaced. It changed in the meantime, for example in another tab." "Upload" tries again, with the story as it is by then.
- **"Cancel" and `Escape` change nothing.** What was begun and isn't in the story yet is asked about after the choice, and "Cancel" there leads back to it.

### Export Markdown

Makes the [readable outline](data-and-markdown.md#the-markdown) as a file with the ending `.md`, named like the story file. It isn't a way to save: the story doesn't count as saved after it.

A window first asks what the outline shows, with a checkbox for [each part](data-and-markdown.md#what-it-shows).

- "Export" makes the file and closes the window. "Exported Cinderella.md" comes as a notice.
- The choices are remembered on this device once a file was made, and are there the next time. "Cancel" and `Escape` keep those from before. If they can't be read, they are as at first.
- When the choices leave nothing to show, it says "There is nothing to export with these choices." and makes no file.

### New story

Opens the [New story screen](starting-a-story.md#the-new-story-screen), which asks for a name and a template. It is also what shows when the app opens and the browser has no story.

### State of saving

A change can be in four places, and they are never mixed up: only in the open page, in the [copy](#autosave) that the browser keeps by itself, in a [version](#save-story) that the author saved, or in a file whose download was requested. [Setup](story-page.md#last-saved) shows the last three apart, each with its time. **Why there:** it is seldom needed while writing, and took a row from every view.

- **Unsaved** is what is in no copy, no version and no file. A copy that is kept, a version that is saved, or a download that was requested, ends that if it has the latest changes. One that fails, or a question that is cancelled, doesn't.
- **What isn't known is called unknown.** A page can't know whether a download arrived, and says so.
- **A failure is told when it happens,** with a way to try again and to get a file, and nothing else repeats it as a message.

## Autosave

The browser remembers the story. Every change is kept in it by itself, so that refreshing or closing the page loses nothing.

- It saves 1.2 seconds after the last change, and at once when the page is hidden or closed. A new story from a template is saved at once. A completely blank one without a name is saved once something changes.
- Each story has one copy, which stays the same one when its title changes. Two stories can have the same title, and neither replaces the other.
- If the same story is open in two tabs, the first change in the second one starts a copy of its own, so that neither tab writes over the other. Plotty looks for that in the same moment in which it writes, so a tab that was asleep for a day can't put its older story over the newer one either. "Save story" in a tab that is behind does the same, so that its older state is no version of the other story.
- **The author is told when one story became two,** in a [notice](common-rules.md#telling-what-happened): "“Cinder” changed in another tab too. Your changes here are kept as a story of their own. Both are in My Stories." The tab whose story got the new copy says it, once, and History of that story has it too. When a page closes before it could save, the two are in My Stories without a word.
- **Nothing takes the place of a stored story that isn't open without a safety copy.** Plotty first keeps exactly what is there, and reads it back. Only then does the new story take its place, as a step that Undo takes back, and only if nobody has changed the old one since the author decided. Otherwise nothing is replaced, and the author can try again or leave it. A safety copy stays, isn't what the author saved, and never shows as "Saved". Saving an upload as a new version ([#807](https://github.com/trebizondoculpepper/plotty2/issues/807)) and restoring a version ([#809](https://github.com/trebizondoculpepper/plotty2/issues/809)) use this. Another title needs no safety copy, since it changes nothing else.
- When the page closes before the browser's database is ready, the last change waits in the simpler store and goes to the database when the app opens next.
- **Every story stays,** however many there are. When the browser is full, no other story goes to make room for one.
- **Stories that an older version of Plotty kept** are [brought in](#stories-from-an-older-version) when the app opens.
- If storing fails, for example because the browser is full, [that is said](#what-the-tabs-say). The app keeps working. A copy that is kept says nothing by itself, however often, and its time can be read in [Setup](story-page.md#autosave).

### Stories from an older version

Versions of Plotty from before [#803](https://github.com/trebizondoculpepper/plotty2/issues/803) kept the newest 8 stories in another place of the same browser. The app brings them in when it opens, with what can be undone in them, their History and the view that they were left on.

- **Each comes in once,** and what is there stays as it was. A tab with an older version can still be open and go on writing there. What it wrote comes in at the next opening, and takes the place of that story only if it hasn't changed here in the meantime. Otherwise both are kept.
- **Stories with the same title are told apart.** Of those that come in together, the one that changed last keeps it, and one that is here already keeps its title in any case. The others get the first number that is free: "Cinderella (2)", "Cinderella (3)". That is a step which Undo takes back. As after any other change, what could be redone before it can’t be any more. Capitals and spaces at the ends make no difference. This happens only here. Later two stories can have the same title, and so can one that an older version was still saving when its tab closed.
- One without a title stays without, and so does one of which not everything can be read. Its title stays as it is.
- **What doesn't come in stays where it was, and is named once,** in the notice for [copies that can't be opened](#coming-back): one that can't be read, with the reason, and one that the browser refuses, with "“Cinderella” is still where older versions of Plotty kept it. This browser refuses to keep it beside your other stories, for example because it is full. Plotty tries again each time it opens." The second opens all the same. Both are in [My Stories](#open-story). When everything came in, nothing is said.
- When the other place can’t be read at all, the stories that are here open as always, and the next opening looks there again.
- They go when their story is deleted for good, by emptying [Trash](#trash).

### Earlier states that Plotty keeps

While the author writes, Plotty keeps how the story was, so that a day of wrong turns can be taken back later. It asks nothing and says nothing about it. They are in the list of [versions](#versions).

- **One is kept after every five minutes of changing the story,** with the autosave that comes next. The time between two changes counts if it is less than two minutes. A longer pause doesn't. Looking around changes nothing and never leads to one, and neither does a story that is again as it was in the last state.
- **They are thinned out by age, for each story by itself:**

| Age               | What stays                                    |
| ----------------- | --------------------------------------------- |
| Less than an hour | All of them                                   |
| Less than a day   | The last one of each hour                     |
| Less than 30 days | The last one of each day                      |
| 30 days and more  | None. What the author saved stays in any case |

- Hours and days are those of UTC, so travelling and summer time change nothing. One that is still in the youngest group never stands for an hour, so none goes before its time.
- **None goes before a new one of the same story is there,** and was read back. So a story that nobody writes in keeps all of its states, and so does one that the browser has no more room for.
- **What the author saved is never touched.** [Saved versions](#save-story), and the safety copies that Plotty makes before it replaces a story, are in another database, which the thinning doesn't know.
- **Only with "Save in this browser".** With "This tab only" and "Off" none is kept, and none goes.
- Two tabs with the same state keep it once. A picture is kept once for each story, and goes with the last state that shows it. While a copy [lacks a picture](#pictures-without-room), no state is kept.
- **When the browser refuses one, that is said** like [any failure](#what-the-tabs-say): "No earlier state could be kept. While you write, Plotty keeps how your story was every few minutes. This browser is full, or refuses to keep that. Your story itself is kept as it is now." It is in [History](#history) once. Each later autosave tries again, and so does "Try again".
- They go when their story is deleted for good, by emptying [Trash](#trash).

### What Undo keeps

Every step that can be undone or redone is kept in the same place as the copy, with what History says about it. After a refresh, or after the browser was closed, Undo goes on where it was.

- **Each story has its own steps.** They belong to one copy, as it was saved last. A tab that gets a copy of its own gets its own steps with it. That holds too when it closes before the browser's database has answered.
- **A new version of Plotty keeps the steps** from the one before. Where a story has changed its form in between, they are turned into the new one as the story opens.
- **A story that is opened from [My Stories](#open-story) comes with its steps,** and with no others. Undo never leads out of it to the story that was open before, since opening is a way to go somewhere and no change. That story has its own steps, for when it opens again. The same holds for one that was [uploaded](#upload). After [New story](#new-story), Undo still leads back.
- **What is kept is small:** the first version of the story, and for each step only what it changed. A thousand sentences added to a novel of 100,000 words take about a fifth of the room of the novel itself.
- **The story comes first.** The copy is saved before its steps. When the browser has no room for the copy, the steps go: those of this story, then those of the others, and only after that a [picture](#pictures-without-room). When there is no room for all the steps, the oldest go, a quarter of them at a time, until the others fit. On the open page all of them can still be undone.
- **A loss is always said,** above every view, for a screen reader, and in [History](#history). While it can still be helped: "Not every step of Undo is kept. This browser is full, or refuses to keep them. Once Plotty closes, the oldest 12 steps can’t be undone any more. Your story itself is kept." with the same buttons as [any failure](#what-the-tabs-say). When steps are gone or damaged as a story opens: "12 steps from before can’t be undone or redone any more. This browser doesn’t have them any more, or can’t read them. Your story opened from its copy." with "OK". That message is there only while its story is. When pictures are missing as well, both are said. It is said again once more steps go that were kept until then.
- **Nothing about the steps can keep a story from opening.** If they don't fit the copy, they are left out.
- A story file never has any of this. Saving a file leaves the steps as they are, and a file that is opened starts without any.
- **The place among the steps** is in the copy as well. When a page is gone right after Undo or Redo, the story opens at that step, and the later ones can still be redone. When it is gone after another change, before the steps were saved, what came after the last saved one is a single step, and Undo goes from there to the version before it. Then nothing can be redone that the author had left behind.
- Emptying [Trash](#trash) deletes the steps of those stories too, and says so when the browser refuses. The words on privacy say that deleted words can be among them.
- A new version of Plotty in which a story has other fields can't read older steps, and says so in the same way.

### What the tabs say

The tab [Setup](story-page.md#autosave) says in every view when there is something to know about autosave. Its name stays the same, so that it can always be opened by its name. The words below are its description for a screen reader.

| State                               | Sign on the tab            | Description                            |
| ----------------------------------- | -------------------------- | -------------------------------------- |
| Everything is kept                  | None                       | None                                   |
| A change is waiting to be kept      | A small dot, blue in Paper | "Changes are waiting to be autosaved." |
| Autosave is off                     | A square with "!"          | "Autosave is off."                     |
| Autosave is on, but no copy is kept | A square with "!"          | "Autosave is unavailable."             |
| The copy lacks a picture            | A square with "!"          | "Not every picture is autosaved."      |
| An earlier state couldn't be kept   | A square with "!"          | "No earlier state could be kept."      |

- The dot goes without a word, and only when the latest change is kept. A copy that is older than that leaves it there.
- The sign lies over the corner of the tab, so nothing moves when it comes or goes.

**A failure is also said at once, above every view,** as a [warning of a loss](common-rules.md#telling-what-happened): "Autosave is unavailable. This browser refuses to keep a copy, for example because it is full. Download the story to keep your work." It has "Try again", "Download story" and "Hide details", and stands in the region "Warnings".

- "Hide details" leaves one line with "Autosave is unavailable.", "Try again", "Download story" and "Show details". The line stays in every view, like the sign on the tab, for as long as the danger does.
- It also comes when the browser doesn't answer: after 4 seconds when it doesn't open the place for the copies, and after 30 seconds when it doesn't finish writing one. That can happen when its data is cleared while Plotty is open. What was begun is taken back, and each later change tries again. Some browsers answer only after the page was loaded again. The last change comes back then, since it waits in the simpler store when the page closes.
- It goes only when all of the story has been kept again, which is said for a screen reader as "Autosave works again.", or when autosave is turned off. Choosing another place for the copies, or deleting them, isn't enough.
- It is told once. Something new, such as another picture without room, is told again and shows the details. Whether they are hidden isn't remembered after a reload.
- If the focus is on one of its buttons when it goes, the focus goes to the first button of the next warning, or to the tab of the view if there is none.

### The reminder to save

After ten minutes of changes that are only in this page, a message near the bottom of the window says: "You have made changes for ten minutes, and none of them is saved. They are only in this page, and are lost when it closes. Download the story to keep them." It has "Download story", which does what the menu does, and "OK". It is a [reminder](common-rules.md#telling-what-happened), since nothing has failed, and it stands there because an author who writes far down in [Text](text.md) doesn't see what is above the view.

- **Only the time of changing counts.** Each change counts for the time until the next, and for a minute at most. So a pause doesn't count, nor does the time while the tab is hidden, and the next change goes on from there. Undo and Redo are changes. Opening a story isn't, and each story has its own time.
- **Any save ends it, and the ten minutes begin again with the next change:** an autosave, also "This tab only", a version in My Stories, and a file that was handed to the browser. A save that failed is none, nor is one without all pictures. When only the older part of the changes was saved, they begin again with what came after.
- **So it hardly comes with autosave on.** It is for an author who turned that off, and for a browser that never answers.
- **While a [warning about autosave](#what-the-tabs-say) shows, it doesn't.** The warning comes at once, says more, and has the same button.
- "OK" closes it until the next save and ten more minutes of changes.
- It waits until a dialog has closed. It takes no focus. When it goes and had it, the focus goes back to where it was.
- "Remind me to save" in [System settings](#system-settings) turns it off, for every story on this device. The time goes on behind that, so turned on again it can come at once. The switch changes nothing about autosave, and a failure is told as always.

When another tab deletes the story [for good](#trash), it counts as unsaved until it is kept somewhere again.

### Pictures without room

The words of a story come first. When the browser has no room for a copy with all its [pictures](story-model.md#pictures), the copy is kept without the newest of them, and without as few as possible.

- **It is said at once, above every view:** "Not every picture is autosaved. This browser has no room for a picture of “Mara”. Everything else is kept. Download the story to keep all of it." It has the same buttons as a failure, and the same sign on the tab. Another picture without room shows it again.
- Until a copy or a file has every picture, the browser [asks before the page closes](#leaving-the-page). If it is closed all the same, the story opens without the picture, and says so as for any [copy that can't be read whole](#coming-back).
- What is kept in the last moment, while the page closes, can be the words alone. They then go with the pictures of the copy before. If the browser has no room for it when the page opens again, it follows the same rule, and it never keeps other stories from opening. The pictures without room then stay where they waited, so the story opens with them. If the browser refuses it altogether, it goes on waiting there, and Plotty asks before the page closes until its pictures are in a copy. Once later words are autosaved, only those pictures wait on, and never the older words. When another tab has written the copy that had the pictures, closing the page asks first if the last change isn't autosaved yet.

### Where copies are kept

"Autosave" in [System settings](#system-settings) has the choice, "Keep copies of your stories". It is one for every story, and is no change to any of them. "Autosave settings…" in [Setup](story-page.md#autosave), beside the state of the copy, and "Autosave" in the search lead to it.

| Choice                   | Description shown                                                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| **Save in this browser** | "Kept on this device until you delete it. Survives closing the tab and restarting the computer."                             |
| **This tab only**        | "Kept only while this tab stays open. It survives a refresh, and is gone when you close the tab. Best on a shared computer." |
| **Off**                  | "Nothing is stored. Download the story to keep your work."                                                                   |

It starts on the first, and the choice is remembered on this device. Changing it doesn't delete copies that were saved before. Below the choices is a paragraph "Privacy.": saved copies stay on this device, inside this browser; anyone who can open this browser can read them; private windows don't keep them; and switching to another choice doesn't delete them. "Earlier states." says how long the [states that Plotty keeps by itself](#earlier-states-that-plotty-keeps) stay. A paragraph "Reports." says that [reports](common-rules.md#reports) are sent by themselves only if they are turned on below, where they are explained, and that the story is never in them. A paragraph "Save story." says that what the author [saves](#save-story) is kept in this browser whatever is chosen here. A paragraph "Deleting stories." says that stories are deleted in [My Stories](#open-story), by moving them to [Trash](#trash) and emptying it. There is no second way here, since one that deletes only what autosave kept would leave the rest of a story behind.

The first time a copy is saved, a notice at the top says: "Autosave is on. A copy of your work is saved in this browser on this device. You can turn autosave off in System settings."

- "System settings" is a link that opens [the choice](#where-copies-are-kept) with the focus on it. Closing it gives the focus back.
- "Got it" is the only button. After it the notice doesn't come back, whichever story is open.
- It shows only while there is a copy in the browser. So it isn't there when autosave is off, when it keeps copies in the tab only, when a copy fails or lacks a picture, or in a new story that has nothing to keep yet. Until "Got it" it comes back with the next copy. Choosing where copies are kept answers it too.

### History

"History", last in the [menu](#menu), is for an author who wants to know what happened to their work. It is a window about the story that is open.

- **First it says the most important thing:** "The last autosave that worked was at 31 Dec 2026, 14:03:12." When later ones failed, it goes on: "2 later ones failed, the last at 31 Dec 2026, 14:10:40."
- **Then comes all that happened, the newest first,** each with its time.
- **A save** says whether it was an autosave, "Save story" or "Download story", where it went, and what came of it. An autosave was saved, saved without some pictures, or not saved because the browser had no room or refused. A file was handed to the browser, or couldn't be made. A file from before it was called that keeps the name that it had then, "Save story, to a file".
- **An error** is in it too, also after its message was closed: a story that couldn't be opened, an autosave or a file that failed, steps of Undo that couldn't be kept, and a view, a window or an Inspector that couldn't be shown, such as "Wheel couldn’t be shown." It has the [technical details](common-rules.md#technical-details) as they were at that moment, to copy, and on the published page to [report](common-rules.md#reporting-a-bug). Entries from before 31 December 2026 have none.
- **A failure that goes on is one entry,** with how often it happened and since when: "Not saved. The browser had no room left. 12 times since 31 Dec 2026, 14:03:12." For autosave that is until one works, whatever the author does meanwhile, and each reason has its own. Copies without some pictures are one entry in the same way, until a whole one. Another error is one entry as long as nothing comes in between. Its time and its details are those of the last one.
- **A request to a service that makes pictures** is an entry when it is over. No service is connected yet, so there are none. It says "Request for a picture: Succeeded.", "Cancelled. It can still have cost something." or "Failed." with one of four reasons: "There was no connection.", "The service refused it.", "A limit was reached." or "The reason isn’t known." Below that is which attempt it was, the model, how many pictures of which size were asked for, how long it took, the usage in tokens, the cost in US dollars and the request ID. What the service didn't say is "unknown" or "unavailable", and never nought.
  - **Each attempt is an entry of its own,** also when it fails like the one before, and is never counted together with others. The first is attempt 1, and trying the same request again is the next. When a story opens twice and the two go on apart, both have the attempts from before that, as with all else here, so the same cost stands in both.
  - **Nothing else about it is written down:** not the words or pictures that were sent, no key, and nothing of the answer. A name of a model or an ID that doesn't look like one is left out.
- 50 show at first. "Show older" adds 50 more, and the focus goes to the first of those.
- What is saved while the window is open comes into the list without being announced. [Autosave](#what-the-tabs-say) itself says when something is wrong.
- **A change** is one entry for each step of Undo: "The scene “Ash” was added.", "The précis of “Ash” changed.", "Ash moved: 1 of 2 in Arrival. Before Snow." Undo and Redo are entries too: "Undone. “Ash” is back." The same words again within five minutes aren't listed again, so that writing in one scene isn't an entry for every pause. Undo and Redo begin that anew. When the page is hidden in the middle of a step, what was done is written down at once, and the rest of the step is one more entry.
- **What is undone keeps its place and is marked "Undone."** The mark goes when it is done again, and stays when the author makes another change instead, since the list is never rewritten. An entry that stands for several steps, such as writing with pauses, is marked once all of them are undone.
- **Opening and beginning a story:** "“Cinder” was opened from a file.", "“Cinder” was opened from its autosaved copy.", "“Cinder” was begun." Each story has its own list. One from a file starts a new list, and one from its copy goes on with its own. When a story couldn't be opened, the list of the one that stays open says so. Refreshing the page is no entry.
- **It has titles and names, as they were at that time, and none of the author's texts:** no main text, précis, notes or description, and an idea is only "an idea". It has no name of a file, and no error in the browser's own words. It is never in the story file, and never leaves the device, apart from the technical details of one error when the author reports it.
- **It is kept where the copy is:** in the browser, or only in this tab. With autosave off it is gone when the page closes, and the window says so. It has no limit of its own, and goes when its story is [deleted for good](#trash).
- When a story opens twice and the two [go on apart](#autosave), both have what they had in common, and each only its own changes after that.

### Coming back

**When the page is refreshed, or closed and opened again, the story is simply there.** The app opens the copy that this tab last had, or else the newest one, with nothing to ask or press. The state of saving is as it was before, and so is [what can be undone](#what-undo-keeps).

**The story opens on the view that the author had open last in it,** filtered by the same [tag](shared-windows.md#tag-filter), which the line about the filter says, and with the [Wheel turned](wheel.md#turning) as it was. The same goes for opening one of the other copies below.

- Each story has its own, for as long as it has a copy. A tab that is refreshed comes back to its own view, also when another tab shows the same story.
- A view that is gone, or a tag that was deleted, is left out: the story then opens on the view that opens first, or without a filter. A new story always opens on that view, and a story that is loaded from a file on the view that is open.
- It follows the [choice for autosave](#where-copies-are-kept): with "This tab only" it goes with the tab, and with "Off" nothing is remembered. It goes when the story is [deleted for good](#trash).
- It is kept apart from the copies and holds no words of the story. If it is damaged, the story opens all the same, and no copy changes.

**A copy that can't be opened** isn't deleted or replaced. A notice names it and says why, and the next newest copy opens.

**If only parts of a copy can't be read,** the rest opens, and a notice says so:

- which story it is, how many chapters, scenes, tags and ideas opened, and how many things were left out or replaced. It never says that the story is whole;
- "Show details": each of those things with its chapter, tag, scene or idea, its line, and what became of it, as when a [file has mistakes](story-file.md#files-with-mistakes);
- where the copy itself still is. It stays as it was, and is listed in [My Stories](#open-story). Those that only this tab keeps are set aside until the tab closes, one beside the other. If the browser has no room for that, the notice says that the next change replaces it;
- "Continue with recovered story" closes the notice, and keeps the story in a new copy, which then comes back without a notice. A change does the same. Until then a refresh recovers the first copy again.

The [New story screen](starting-a-story.md#the-new-story-screen) shows only when no copy is kept, or when the author asks for it. The other stories are in [My Stories](#open-story).

**A copy in the browser isn't a file.** It lives in this one browser on this one device, and is gone when the browser's data is cleared. The [saved file](#download) is what an author keeps, and moves to another computer. With autosave [off](#where-copies-are-kept), no change is remembered by itself, and only what the author [saved](#save-story) is there. Setup says when a download was last requested, and whether the story has changed since.

### Leaving the page

The browser asks before the page is closed if there are changes that are in no file and in no [version](#save-story), and aren't safe either: autosave is off, set to this tab only, or failed, or its copy lacks a picture.

## Chapter bar

Chooses which chapters the views show. It has a button that says the choice and opens a list, and "+". The button says "Chapters: All", "Chapters: The storm" or "Chapters: 2 of 8", and with several its tooltip and description have their titles. In a play it says "Acts". It is always in sight, and not in the options of a view. Only [Tags](tags.md) is without it, and without the tools for scenes below it, because neither changes anything there. [Intensity](intensity.md#the-row-above-the-graph) has the same list among its "Filters", so that the graph has the room, and no "+". The choice stays for the other views.

The list has a checkbox for "All chapters" and one for each chapter, in its colour.

- A click on a chapter adds or removes it. `Shift`+click takes all from the last one clicked to this one. "All chapters" is ticked while nothing else is, and ticking it takes the others away. Unplaced scenes are in no chapter, and show whichever chapters are chosen. The list stays open until `Escape` or a click beside it.
- **Adding:** "+" becomes a field "Chapter title...". `Return` or leaving the field adds the chapter at the end, without scenes. The chapters that show stay as they were. `Escape` cancels, and so does an empty title.
- The list only chooses. Dragging in it moves nothing, and double-clicking opens nothing. All else that can be done with a chapter is in [its menu](#chapter-menu).
- **With the keys:** the list opens on the first chosen chapter. The arrow keys, `Home` and `End` go to the others. `Space` or `Return` chooses, and with `Shift` takes all from the last one to this one. A chapter found by the [search](finding.md) opens the list there.
- The choice isn't saved. A chapter that is deleted leaves the choice.

What Threads, Encounters and Tags do with the choice: they show the whole story and say so. Wheels By chapter, Overview and the rest follow it.

### Chapter menu

Right-click the heading of a chapter in Scenes, or its band on the wheel, in the ring or on the outer track, or press and hold it. The menu key or `Shift`+`F10` does the same while the heading has the focus. In Scenes and on the wheels by chapter, "⋯" beside the heading opens it too, also on a folded chapter. On the whole wheel `Tab` reaches the chapters, the arrow keys [select the next one](wheel.md#selecting-chapters), and `Return` or "Chapter actions" opens the menu. In a play it says "act".

| Item                             | What it does                                                                                                                                                                                                                                             |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Chapter Inspector"              | Opens the [Chapter Inspector](#chapter-inspector)                                                                                                                                                                                                        |
| "Linked ideas (2)"               | Only when any on the board is linked directly to the chapter. Opens the Chapter Inspector [at them](ideas.md#the-lightbulb)                                                                                                                              |
| "Add scene"                      | Only for an [unplaced chapter](story-model.md#chapters): adds a "New Card" at its end, selects it, and opens it                                                                                                                                          |
| "Add note…"                      | [Writes down a note](ideas.md#a-note-on-a-scene-a-chapter-or-a-tag), which is an idea that is linked to the chapter. The chapter keeps the focus                                                                                                         |
| "Link existing idea…"            | [Links an idea](ideas.md#belonging-to-a-scene-or-chapter) from the board to the chapter                                                                                                                                                                  |
| "Create narrative relationship…" | Only when the chapter is one of several chosen ones. It [connects all of them](ideas.md#connecting-several-scenes-or-chapters) with one idea                                                                                                             |
| "Change colour"                  | Opens the [colours beside the menu](shared-windows.md#colours-in-a-menu). When the chapter is one of several chosen ones, it says "Change colour of 3 chapters" and is for all of them                                                                   |
| "Move earlier", "Move later"     | Moves it one place in the order of the story, with its scenes. It says where it is now, and the chapter keeps the focus                                                                                                                                  |
| "Select several chapters"        | Only on the whole wheel, when there is another one: each tap or click on a chapter then [adds it or takes it out](wheel.md#selecting-chapters). It says so                                                                                               |
| "Move to…"                       | Asks with two lists where it goes: "In the book" or "Unplaced", and at the start or after which other one. Unplaced and with scenes, it can also get an [angle on the outer track](wheel.md#unplaced-chapters-on-the-wheel). The chapter keeps the focus |
| "Get Info"                       | Opens [its figures](shared-windows.md#get-info): scenes, words, characters and reading time. Dimmed when the chapter is one of several chosen ones                                                                                                       |
| "Delete…"                        | Opens the [question](#deleting-a-chapter)                                                                                                                                                                                                                |

The items are always in this order. What can't be done now is off: the first chapter can't go earlier, the last one can't go later, and the only one of the book can't be deleted. Opening the menu doesn't change what is folded, nor which scenes are selected. On the whole wheel it selects the chapter that it is for.

#### Several chapters

When [several are selected on the Wheel](wheel.md#selecting-chapters), the menu has only what can be done to all of them:

| Item                             | What it does                                                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Create narrative relationship…" | [Connects them](ideas.md#connecting-several-scenes-or-chapters) with one idea                                                                                        |
| "Change colour of 3 chapters"    | The same as for one                                                                                                                                                  |
| "Delete 3 chapters…"             | Opens [one question](#deleting-a-chapter) for all of them, and is one step of Undo. It is off when all chapters of the book are among them, since the book keeps one |

### Chapter Inspector

In a play it is the "Act Inspector". An [Inspector](common-rules.md#inspectors) with what belongs to one chapter: its title, its [target](story-model.md#targets), its [colour](shared-windows.md#colours) and its linked ideas.

- It opens with "Chapter Inspector" in the [menu](#chapter-menu), and with a double click on the heading of a chapter in Scenes, or on its band or heading on the wheel. Over these the pointer shows "The storm. Double-click for the Chapter Inspector".
- Its heading says which chapter it is, such as "Chapter 3 — The storm", or "Act 3 — The storm" in a play. The number follows the order of the story and can't be typed. Without a title, or with one that says the same, the heading is only "Chapter 3". The name of the window begins with "Chapter Inspector:", which a screen reader hears.
- It opens [in a dock at the right](common-rules.md#inspectors). Nothing changes until it is saved: "Save", or `Return` in the title or the target, keeps everything as one step for Undo. When the target can't be one, "Save" goes to it instead, where the message is, and the window stays open. "Cancel" changes nothing. Until then the changes [wait](common-rules.md#inspectors), also while something else is done.
- "[Linked ideas](ideas.md#linked-ideas)" has those that are linked directly to the chapter, which are its notes in the [Jotter](finding.md#each-note-is-an-idea), and not those of its scenes. Linking and unlinking doesn't wait for "Save".

### Deleting a chapter

**A chapter goes without its scenes.** They stay with everything in them, in their order, and go to the end of "Unplaced", behind those that are there already. On the [wheel](wheel.md#unplaced-chapters-on-the-wheel) the scenes of an unplaced chapter stay at their angles. This is the same for an act, in the book or outside it.

A dialog "Delete “title”?" says so. One without a title is named by where it is: "Delete the untitled chapter 2?", or "Delete the untitled unplaced chapter 1?".

- "Its 5 scenes stay, with everything in them, and go to the end of “Unplaced”.", or "This chapter has no scenes."
- "This removes its title and its colour.", with "its pictures" if the chapter itself has any.
- "Undo brings the chapter back. Once this page is closed or reloaded, it can only do that if autosave is on."
- "Cancel" and "Delete chapter". No name has to be typed. **Why:** nothing that was written in a scene is lost.

For several the dialog is "Delete 3 chapters?". It names them, and then says "Their 5 scenes stay, with everything in them, and go to the end of “Unplaced”." Their scenes keep the order that they had in the story. The focus is then on the chapter after the first of them, or else on the one before.

One Undo brings back the chapter with its title, colour and notes, in its place and with its scenes. The last chapter of the book can't be deleted, and neither can "Unplaced", which is no chapter.

"Cancel" has the focus at first. Afterwards the focus is on the next chapter, or on "Chapters" when none is left in its list.

## The bar of the view

Above every view: "This view" and its name, the view's own switches, and these tools. On the [Wheel](wheel.md#tools) only the scene name is there, in the row of the chapters, or in a row between them and the wheel where the page is too narrow for both, so that the wheel begins close below it, and the buttons for scenes float at the bottom left. [Threads and Encounters](threads.md#what-is-selected) have no such bar. "Scene actions" comes with the selection there, and its menu has the Scene Inspector, the Jotter and the stamps. In [Intensity](intensity.md#the-row-above-the-graph), which has no such bar either, the menu of a point and of a row of the table has them. [Setup](story-page.md) isn't about scenes and has no such bar either. In these, a window that closes gives the focus to what opened it, or else to the open tab:

| Tool                    | What it does                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Bring back**          | Moves the Jotter and the Scene Inspector back inside the window, and to the front. There while either is open |
| **Scene name**          | The scene that was last clicked, with a dot in its colour, or "click a scene"                                 |
| **Jotter**              | Opens the [Jotter](finding.md#jotter)                                                                         |
| **Stamps**              | Opens the [Stamps window](shared-windows.md#stamps)                                                           |
| **Scene actions**       | Opens the [scene menu](shared-windows.md#scene-menu) for the selected scenes, in views where scenes have one  |
| **The Scene Inspector** | Opens the one that [follows the clicks](shared-windows.md#scene-inspector), or closes it                      |
| **Word meter**          | See below                                                                                                     |

While more than one scene or idea is selected in the view, all of them stand in the place of the scene name, scenes in the order of the view and ideas in the order in which they were made, each with its whole title and a dot in its own colour. Before them, "Colour 3 scenes" opens the [colours](shared-windows.md#colours) for all of them. The names stay in one row, so that selecting moves nothing on the page. Where they need more space, the row scrolls sideways, also with the arrow keys once it has the focus.

**On the [Wheel](wheel.md)** it doesn't scroll. Where the names don't fit in one line, a button stands for them, "12 scenes selected ▾", and opens a list of them below it. What fits is measured against the row itself, again whenever the window or the zoom changes, and what the Wheel shows of a title has nothing to do with it.

- The list lies over the page, so the Wheel neither moves nor changes its size. It scrolls when it is long. Each scene has its colour, its whole title, and "Deselect". The order is that of the story, and then that of the outer track, however the rings are turned. Scenes of the same title have their places with it.
- **"Deselect"** takes that scene out at once, also from what "Colour 3 scenes" and "Scene actions" are about. It is no step of Undo. If it was the scene that was clicked last, the last one that is left takes its place there.
- The focus goes to the next "Deselect", or to the one before at the end. The list stays open with one scene, so that this can be taken out too. With none it closes, and the focus is on that scene on the Wheel.
- `Escape` or a click outside closes the list and changes no selection. The focus goes back to the button. When the names fit again there is none, and it goes to the last selected scene.

The scene that was last clicked is shared by all views. Changing the view keeps it.

### Word meter

"12,400 words": the words of the whole story. "Include unplaced" counts unplaced scenes too. While it is off, "(+800 not counted)" says how many words they have. It starts off and isn't remembered.

## Set up

A bar for arranging the app. Everything in it is remembered on this device. While it is open:

- **"⚙ Tabs"** opens a list of the views: "Drag a row or use the arrows to reorder. Untick to move a tab into the More menu. The dot marks the tab that opens first. Saved in this browser." It has "Reset to default" and "Done". A view in the More menu can still be the one that opens first.
- **Wheel:** "Left", "Centre", "Right" and a size from 40% to 160%. While Set up is open the wheel can also be dragged on the Wheel tab, as described in [Wheel](wheel.md#place-and-size).
- **Show:** "Outer track" and "Word meter". Hiding a part of the page never changes the story.
- **"Reset layout"** puts the wheel, the Jotter, the Scene Inspector, Stamps, the Tag Inspector, the Idea Inspector and the hidden parts back as they were at first. It doesn't touch the tabs or the story.
- **"Done"** closes it.

## The welcome

The first thing that an author sees, once in each browser, is the dialog "Welcome to Plotty". It lies over the story that the browser kept, which stays as it is, or comes before the screen for a [new story](starting-a-story.md#the-new-story-screen). It has three ways on:

- **"Start guided tour"** turns the [tours](#guided-tours) on. Without a story it opens the example Cinderella, since a blank one has nothing to explain. Otherwise the story that is open stays, and a notice says that each view explains itself.
- **"Open an example"** opens the screen for a new story with the first example chosen. The others stand beside it, and nothing happens before "Create story".
- **"Skip"**, `Escape` or a click beside it goes on without a tour, and turns the tours off. System settings turns them on.

**"See Plotty in action"** is a small link above them, and no way on. It opens a window over the welcome with four slides of the example Julius Caesar: the whole story on the Wheel, the scene “Two speeches” in Scenes, Mark Antony in Threads, and that scene in Text with a note in the margin that asks what changed the crowd’s mind. Each has a picture, a heading, a caption, and words for who can't see it. "Previous" and "Next" turn them, and nothing moves by itself. "Close", `Escape` and a click beside it lead back to the welcome, with the focus on the link. It chooses nothing, opens no story, and neither starts a tour nor counts one as seen. It is only here. Each picture loads when its slide shows. **Why:** a play that many know shows what each view is for, before anything has to be decided.

The pictures are the same for everybody. `npm run welcome-slides` makes them from the example in a browser of its own, in the skin Typewriter, and writes the note only there. It is to be run again when one of these views looks different.

Above the three it says how the work can be lost, and how to have a copy of it elsewhere. It names the item of the menu, "Download story", and needs no answer. It follows what [Autosave](#autosave) does while the dialog is open:

- **In this browser:** "Plotty keeps autosaved stories in this browser on this device. Clearing browser data can erase them. Use **Download story** regularly to download a backup file."
- **In this tab only:** "Plotty keeps your story only while this tab is open. Use **Download story** regularly to download a backup file."
- **Off, or when the browser refuses a copy:** "Plotty is not keeping a copy of your story in this browser. Use **Download story** to download a file, or your work can be lost."

Below that stand two choices that can be left alone, and that close nothing:

- **"Appearance":** Light, which is Paper, Dark, which is Neon, or System. It is the [skin](appearance.md#skins), as in System settings, and shows at once.
- **"Help improve Plotty?"** asks whether [reports](common-rules.md#reports) may be sent. It says what they are and where to change the answer. "Enable telemetry" and "No thanks" look the same, and neither is chosen at first. It is there only on the published page and while nothing is decided. Going on with "Skip" without an answer is a no. The other two ways decide nothing, and then nothing is sent either. The question doesn't come again.

## Guided tours

Messages that explain the parts of the page, one at a time and each once. Every view can have a tour of its own, and so can a window. The messages are in [src/tours/tours.ts](../../src/tours/tours.ts).

- **A message floats beside what it is about,** with an arrow. It has "Dismiss". It lies over the page, so nothing moves, fades or is blocked, and it stays in sight while the page scrolls.
- **At the bottom of the window** a bar says "Guided tour · Wheel · 1 of 9". It has "Show message", which brings the message and what it is about into sight and gives it the focus, "Previous", "Next", which is "Finish" on the last one, and **"Skip all for this tab"**. For a window that is "Skip all for Notes". Where the bar would cover the end of the page, the page is longer until another view opens.
- **They come after the [welcome](#the-welcome),** where the author can start them or leave them off.
- **A message comes back until it is dismissed,** or left with "Next". Showing it, or going to another tab, is not enough. The device remembers each by its own name, whichever story is open.
- **"Skip all for this tab"** ends the messages that this tour has now, also those about things that don't show yet. The other tabs keep theirs, and a new feature still introduces itself.
- **A message waits until what it is about is on the page.** Those that wait aren't counted. While a dialog is open, all of them wait. The tour of an open window goes before that of the view, and the one about the menu comes last. That order lets an author first hear what there is to try in the view.
- **`Escape`** dismisses the message that shows, and nothing else. An open menu, an open window, a field and a drag take the key first, so the message about notes goes with "Dismiss".
- A screen reader hears each message once when it comes, and the focus stays where it is. When a tour ends, the focus goes back to where it was before.
- No message changes the story.

| Tour                      | Message                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Beside                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Wheel                     | "Point at or tap a scene on the outer track, then drag its dots onto the wheel."                                                                                                                                                                                                                                                                                                                                                                                                                                            | The first scene on the track                                  |
| Wheel                     | "This adds a chapter outside the book, for scenes that belong together but have no place yet. “Move to…” in its menu takes it into the book."                                                                                                                                                                                                                                                                                                                                                                               | The square "+" on the outer track                             |
| Wheel                     | "Click a chapter on the wheel to select it, and another with ⌘, Ctrl or Shift. “Chapter actions” then has what you can do with them, such as a colour for all."                                                                                                                                                                                                                                                                                                                                                             | The first chapter on the wheel                                |
| Wheel                     | "Select two or more scenes, or chapters, and choose “Create narrative relationship…” here to say how they are connected. It makes one idea that is linked to all of them."                                                                                                                                                                                                                                                                                                                                                  | "Scene actions", or "Chapter actions"                         |
| Setup                     | "Say here how long the story should become, in words or in minutes on the stage. Each scene, chapter and act can have a target of its own, in its Inspector."                                                                                                                                                                                                                                                                                                                                                               | The target                                                    |
| Threads                   | "Click a scene to select it; double-click it for the Scene Inspector. Right-click it for what else you can do. What you select is listed in a panel. Close it to see all of the chart; your selection stays."                                                                                                                                                                                                                                                                                                               | The first scene of the first lane                             |
| Encounters                | "Each line is a tag, and a grey dot is a scene where some of them meet. Your tags and the selected scenes come along when you go to Threads and back."                                                                                                                                                                                                                                                                                                                                                                      | The first dot                                                 |
| Scenes, Storyboard        | "The storyboard shows one scene at a time, in the order of the story. “Next scene” goes on, and a click on a small panel goes straight to its scene."                                                                                                                                                                                                                                                                                                                                                                       | The row with "Previous scene" and "Next scene"                |
| Ideas                     | "Click a card to select it; double-click it for its Idea Inspector, to write, sketch and link. It stands beside the page, so you can go on with the board meanwhile."                                                                                                                                                                                                                                                                                                                                                       | The first card on the board                                   |
| Ideas                     | "Ideas and tags share their types now. Choose one here before you type an idea, such as MacGuffin or Emotion. Its card shows the sign, and a tag made from it has the same type."                                                                                                                                                                                                                                                                                                                                           | The button for the type of the next idea                      |
| Tags                      | "Double-click a tag, or right-click it, for its Tag Inspector: its type, description, names, scenes and notes. It stands beside the page, so you can go on with the list meanwhile."                                                                                                                                                                                                                                                                                                                                        | The first tag in the list                                     |
| Intensity                 | "Drag a point up or down to set its intensity; double-click it for the Scene Inspector. Right-click it for what else you can do with its scene. “Filters” above the graph has the chapters to show."                                                                                                                                                                                                                                                                                                                        | The first point in the graph                                  |
| Text                      | "Click below a scene’s title and write its text right here. The tools for bold, lists and notes show while you write."                                                                                                                                                                                                                                                                                                                                                                                                      | The first main text on the page                               |
| Text                      | "This is a note on the words with the same number. Click it to write in it, or click the highlighted words to find it. It shows in Ideas too."                                                                                                                                                                                                                                                                                                                                                                              | The first [note in the margin](text.md#notes-in-the-margin)   |
| Text                      | "The gear opens where these notes are: beside their passages, or all in one list that floats or docks. “Detach note” in an open note takes out that one alone, and “⋮” in its window moves it."                                                                                                                                                                                                                                                                                                                             |
| Text                      | "“Find and Replace” changes a word in a scene, a chapter or the whole book. You see each place first, and can leave some out."                                                                                                                                                                                                                                                                                                                                                                                              | "Find and Replace" in the bar                                 |
| Notes                     | "Each note is an idea too, and has a card in Ideas. Click a highlight to find its note, or the words of a note to find its passage. With “Link existing idea…” one idea is the note on several."                                                                                                                                                                                                                                                                                                                            | The first note of a scene                                     |
| Jotter                    | "Each note in the Jotter is an idea of its own now, and is in Ideas too. “Add note” begins another. “Resolve” marks it as done, and “Unlink” takes it off this list and keeps the idea."                                                                                                                                                                                                                                                                                                                                    | "Add note", in the open Jotter                                |
| Jotter, its place         | "“⋮” docks the Jotter beside the page, lets it float again, collapses it, or keeps it to this tab. Plotty remembers where it stood." Below 760 pixels: "“⋮” collapses the Jotter, or keeps it to this tab. Docking and floating need a wider window."                                                                                                                                                                                                                                                                       | "⋮" of the open Jotter                                        |
| Stamps, its place         | "“⋮” docks the stamps beside the page, lets them float again, collapses them, or keeps them to this tab. The title says which stamp you have picked, so you can go on stamping while they are collapsed." Below 760 pixels: "“⋮” collapses the stamps, or keeps them to this tab. The title says which stamp you have picked, so you can go on stamping while they are collapsed."                                                                                                                                          |
| Inspectors                | "Several Inspectors can be open at once. Double-click another scene, or choose “Scene Inspector” in its menu, and it gets one of its own that stays."                                                                                                                                                                                                                                                                                                                                                                       | The first [Inspector](common-rules.md#inspectors)             |
| Menu                      | "“Save story” in this menu keeps the story as it is now, and nothing that you change later touches that. Or press Ctrl+S, on a Mac ⌘S. Autosave goes on beside it."                                                                                                                                                                                                                                                                                                                                                         | The closed button "Menu", in every view                       |
| Menu                      | "“Open story” in this menu shows all stories in this browser as books on a shelf. There you can also rename and download them, get an earlier version back, and move them to Trash."                                                                                                                                                                                                                                                                                                                                        | The closed button "Menu", in every view                       |
| Menu, the title beside it | "“Get Info” in the menu of a scene, of a chapter or of this title says how many words it has and how long it takes to read, and keeps up while you write. Right-click one. Searching for “Get Info” opens that of the story."                                                                                                                                                                                                                                                                                               |
| Undo                      | "Every step can still be undone, also those from before you closed Plotty. “Undo” is in this menu, or press Ctrl+Z, on a Mac ⌘Z. “History” lists what you did."                                                                                                                                                                                                                                                                                                                                                             | "Menu", in a story that opened with steps of an earlier visit |
| Inspectors, options       | "“⋮” in the title of an Inspector has all that you can do with it: dock it left or right, let it float over the page, keep it across tabs, let it follow what you select, or collapse it. Dragging its title takes it out of its place too." Below 760 pixels, where all are in the dock at the bottom: "Open Inspector options (⋮) to see available actions. Moving and floating need a wider window." It changes at once with the width of the window, as the same message: the focus stays, and nothing is spoken again. | "⋮" of the first Inspector that shows                         |
| Inspectors, a second one  | "“Open another Inspector” in the same menu opens a second one on the same thing, for example to read the main text in one while you write the précis in the other. What you change in one is in the other at once."                                                                                                                                                                                                                                                                                                         | The same "⋮", once its menu has that item                     |

[System settings](#system-settings) turns the tours off, and starts them again.

## Remembered on this device

- **What the author saved:** each [version](#save-story) of each story, until the site's data is cleared.
- **Earlier states** of each story, which [Plotty keeps by itself](#earlier-states-that-plotty-keeps) for up to 30 days.
- **The page:** the skin, full width, tabs, hidden parts, whether the guided tours are on and which of their messages were seen, whether reports are sent, whether the author is reminded to save, how autosave works, and the copies.
- **Each story that has a copy:** the view that was open last, the tag it was filtered by, and the two angles of the [Wheel](wheel.md#turning), as in [Coming back](#coming-back), what came of [saving it](#history), and [what can be undone](#what-undo-keeps).
- **Windows and panels:** place and size of the Jotter, Stamps, the floating [margin notes](text.md#all-notes-as-one-list) and [single ones](text.md#one-note-in-a-window-of-its-own) and the [Inspectors](common-rules.md#inspectors) where they float, and which of them are open. Whether the Jotter and Stamps are docked, at which side, and whether they are collapsed are kept too. Where an Inspector is docked, or whether it floats, isn’t: each opens where [System settings](#system-settings) say. Of the Inspectors only a Scene Inspector that follows opens again with the page, and waits for a scene. No Inspector is kept across tabs then, and the Jotter and Stamps are. No stamp is picked then. All notes and dialogs always start closed.
- **Scenes:** folded chapters in Cards and List.
- **The Scene Inspector:** whether the main text is folded.
- **The Scene and Chapter Inspectors:** whether the [linked ideas](ideas.md#linked-ideas) are folded.
- **Text:** folded chapters in the contents, their width and whether they show, and the three [Text settings](text.md#text-settings).
- **Export Markdown:** what the last outline showed.
- **Writing text:** smart quotes, the strip of quick colours, whether Notes is open.
- **Threads and Encounters:** whether the [list of what is selected](threads.md#what-is-selected) shows.
- **Wheel:** its place and size, and what the [size of a scene](wheel.md#scene-size) stands for, and whether the [rotation controls](wheel.md#turning) and the [unplaced ring](wheel.md#without-the-unplaced-ring) show.

Everything else starts afresh: the selection, where the page was scrolled to, dimming by stamp, a followed tag, picked-out tags, chosen chapters, "Include unplaced", and the switches inside a view, such as Overview or List.

If the browser gives nothing back, or something that makes no sense, use the starting values. Windows remembered in a place that is now off the screen open inside it.

## Checks

- Type a title "A/B: the _end_". The saved file is named "AB the _end_.story.ts".
- Change something, wait two seconds, refresh the page: the same story is open, with the change.
- Change something and refresh at once: the change is there too.
- Open Ideas and refresh: Ideas is open. With a tag filter, that is there again too. After the tag is deleted it isn't.
- With nonsense in place of the remembered view, the story opens on Wheel, and its copy is as it was.
- Create nine stories, one after the other: My Stories has the first of them too.
- With no copies in the browser, the app opens on the New story screen.
- `Return` on "☰ Menu", `End` and `Return` open System settings, and after `Escape` the focus is on "☰ Menu" again.
- With autosave off, changing something and closing the page makes the browser ask.
- In Tags, change something: a dot is on the tab Setup, and goes about a second later. With autosave off, it is a square with "!".
- Make the browser refuse copies while Tags is open: the warning is there at once, and goes after "Try again" once there is room.
- Uploading a file adds a story, and Undo doesn't lead out of it. The story from before is in My Stories as it was. After starting a new story, Undo brings back the one from before.
- Change something, close the page and open it again: Undo takes it back, and Redo after another refresh does it again.
- Delete the browser's database "plotty-undo" and refresh: the story opens whole, and a message says how many steps are gone.
- Creating a new story and then Undo brings everything back.
- Adding a chapter gives an empty one at the end, and the chapters that show stay as they were.
- Deleting a chapter leaves its scenes in "Unplaced", and Undo brings it back with them.
- A tab that is unticked in Set up is in the More menu, also after a refresh.
