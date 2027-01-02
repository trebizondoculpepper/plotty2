# Rules for every view

What works the same everywhere, and what every part of the app must meet. A page about one view only says where it differs.

## Reusing shared behaviour

When two tools need the same behaviour, first look for a component they can share. Combine existing components or extend one where that keeps both tools simple. Keep each tool’s own decisions close to its content. Introduce a new option when a real use calls for it.

When two controls do the same job, prefer the simpler one that meets the author’s needs. Keep an advanced option only when it supports a concrete task. For example, use the compact colour picker wherever authors choose a colour. Preserve the ability to colour a whole selection through its context menu. Once the shared picker covers the required actions and accessibility checks, retire the duplicate control.

A tool window can use the same left and right docks, tab strip, floating position, collapse control and keyboard navigation as an Inspector. A read-only information window can use those controls without acquiring an editor. Keeping a window across tabs and following the selection are independent choices. A tool only offers the choices that make sense for its content.

Test shared behaviour in the shared component. A focus fix there should benefit every tool that uses it. In each tool, check its accessible name, its own actions and how it works with the component. For example, check that moving an editor between docks keeps its draft and that moving a read-only window keeps it on the same object.

## Clicking and selecting

| Action                                      | What it does                                                                                                                                                                                                                |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Click a scene                               | Selects it, and makes it the scene that the Scene Inspector, the Jotter and the text panel show                                                                                                                             |
| `Cmd`+click                                 | Adds it to the selection, or takes it out                                                                                                                                                                                   |
| `Shift`+click                               | Selects from the last scene clicked without `Shift` to this one, in the view's order                                                                                                                                        |
| Double-click, or `Return` with one selected | Opens it in the [Scene Inspector](shared-windows.md#scene-inspector)                                                                                                                                                        |
| Right-click, or press for 0.55 seconds      | Opens its [menu](shared-windows.md#scene-menu). "Scene actions" above the view opens it for the selected scenes                                                                                                             |
| Click an empty place, or `Escape`           | Clears the selection                                                                                                                                                                                                        |
| Arrow keys                                  | Select the next or previous scene, and stop at the ends. From a scene that has the focus and isn't selected they go on from there. With none selected and the focus on the first scene, they start at the first or the last |
| `Option`+`↑`, `Option`+`↓`                  | Moves only the focus to the scene before or after                                                                                                                                                                           |
| `Cmd`+`Return`                              | Adds the scene that has the focus to the selection, or takes it out, like `Cmd`+click                                                                                                                                       |
| `Shift`+arrow key                           | Makes the range longer or shorter                                                                                                                                                                                           |
| Drag                                        | Moves it, where the view allows, as in [Dragging](#dragging)                                                                                                                                                                |

Of the scenes in a view, `Tab` reaches only the one that was last clicked, or else the first, and the arrow keys go on from there. Fields and buttons inside scenes are reached as well. In a field or a button inside a scene, keys belong to that field or button.

`Cmd` stands for `Ctrl` on Windows and Linux, here and everywhere in this specification. On a Mac, `Ctrl`+click is a right-click, so it opens the menu.

On the Wheel, [chapters are selected](wheel.md#selecting-chapters) by the same rules, and never together with scenes.

Each view has a selection of its own, which goes when the view changes. The scene that was last clicked stays. `Escape` closes one thing at a time: a menu, dialog or window first, then a picked stamp, then the selection.

## Opening what a thing has

Whatever the thing is, the ways to its details are the same. Anything new follows this too.

- **A click selects. A double click opens** the place with everything about it: an Inspector, a window or a tab.
- **A right-click or a long press opens its menu,** with what can be done quickly. The first item leads to the same place as the double click, never to another one or a second copy. It is named after the place: "Scene Inspector", "Chapter Inspector", "Act Inspector", and "… settings" for something without an Inspector.
- **Neither is the only way.** The menu key or `Shift`+`F10` opens the menu, and a button or command with a name does what the double click does. A menu that is opened with a key or by a screen reader has the focus on its first item that can be chosen, so that `Return` runs it at once. Holding the key down runs nothing. So it can be done with the keyboard, by touch, with a screen reader and [by voice](#using-plotty-by-voice).
- **The heading says what it is and which one:** the kind of thing, and its title or number, such as "Chapter 3 — The storm" or "Chapter 3, Scene 2 — The invitation". The name for a screen reader has both too. Without a title it is the number alone, or "Untitled". An unplaced scene is called unplaced, and gets no number.
- **The heading follows.** It changes with the title, the order and the selection. A number comes from the order and can't be typed.
- **Opening changes nothing.** The story, Undo and Redo, and what isn't saved yet stay as they are. Neither the menu nor the details move the chapter bar out of sight.

| Thing            | Double click                                         | In its menu                             |
| ---------------- | ---------------------------------------------------- | --------------------------------------- |
| Scene            | [Scene Inspector](shared-windows.md#scene-inspector) | "Scene Inspector"                       |
| Chapter or act   | [Chapter Inspector](page-frame.md#chapter-inspector) | "Chapter Inspector", or "Act Inspector" |
| Title of a story | The page [Setup](story-page.md)                      | "Story settings"                        |
| Tag              | [Tag Inspector](tags.md#the-tag-inspector)           | "Tag Inspector"                         |
| Idea             | [Idea Inspector](ideas.md#the-idea-inspector)        | "Idea Inspector"                        |

## Choosing from a list

- **One of several:** a plain dropdown, the `<select>` of the browser. It has a visible label, and shows what is chosen. When the choices need more than a word each, such as the [type of a tag](tags.md#the-tag-inspector) with what it means, a list that works with the same keys takes its place. Two or three short choices that should all be in sight can be a row of buttons, of which one is pressed.
- **Any number of them:** a button that opens a list with a checkbox each. The [chapter bar](page-frame.md#chapter-bar) is the example.
  - The button says what is chosen, as shortly as it can: "Chapters: All", "Chapters: The storm", "Chapters: 2 of 8". Its description names them, for a screen reader and as a tip.
  - The list stays open while the author ticks, until `Escape` or a click beside it. The focus is then on the button.
  - "All …" stands first. It is ticked while nothing else is, and ticking it takes the others away.
  - The arrow keys, `Home` and `End` go through the list, and `Space` ticks. Each checkbox has the name of its thing, so that it can be ticked by voice.
- **Choosing only chooses.** Such a list doesn't move, rename or delete what is in it.
- **When the order counts,** or the result needs a look before it is done, as in [merging tags](tags.md#merging-tags), a window has the checkboxes in sight and no dropdown.

## Keys

| Key                   | What it does to the selected scenes                                                       |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `Cmd`+`←`, `Cmd`+`→`  | Moves them one place earlier or later, as in [Story model](story-model.md#moving-a-scene) |
| `U`                   | Unplaces them                                                                             |
| `Delete`, `Backspace` | Deletes them, and shows a message with "Undo"                                             |

**These keys never act while someone is typing,** in any field or formatted text, or while a dialog is open. Then they belong to the text.

`Cmd`+`Z` undoes, and `Cmd`+`Shift`+`Z` or `Cmd`+`Y` does it again. In a field they act on the typing in that field only.

## Dragging

- A drag begins after 6 pixels. Less than that is a click.
- A selected scene takes the other selected scenes along. A scene that isn't selected moves alone, and the selection stays.
- A line shows where the scene would land, or a dashed outline round a list that takes it at its end. A label beside the pointer says what moves.
- The story changes only at the drop, in one step. `Escape`, a drop outside every list, and a drop where the scene was already change nothing.
- After a move the focus stays on the scene, and a screen reader says where it is now, such as "The mill moved: 2 of 5 in Chapter 3."

## Undo

- Every change to the story can be undone, also deleting and starting over. Opening another story from [My Stories](page-frame.md#open-story) or a [file](page-frame.md#upload) is no change: the one before stays there, and each has steps of its own. What counts as one step, and how many are kept, is in [Story model](story-model.md#undo).
- `Cmd`+`Z` undoes, and `Shift`+`Cmd`+`Z` or `Cmd`+`Y` does it again. In a text that is being written they belong to the text. "Undo" and "Redo" are also in the [menu](page-frame.md#menu), in every view.
- **The menu says what comes next.** While the mouse or the focus is on "Undo" or "Redo", a line beside it says "Takes back: The scene “Ash” was deleted." or "Does again: …". A screen reader hears it with the item. Only the next step can be taken, never an older one by itself. A save isn't a step.
- Changes to the app rather than the story, such as the place of a window, aren't undone.
- What came back or went again is said for a screen reader, such as "Undone. “Ash” is back." Older messages, such as where a scene was moved to, end with it.

## Settings and views

**Settings, guidance and views never change what the author wrote.** An author can try every one of them without thinking about it. **Why:** nobody tries out a setting that might cost them a scene.

- Only an action whose purpose is to edit changes the story: its text, drafts, order of scenes, chapters, links, tags, colours and the guide. Opening a view, filtering, sorting, zooming, and opening or closing a window are never edits.
- A setting changes its own value and nothing else. One that belongs to the app is remembered on the device. One that belongs to the story, such as its kind, is saved in the story, changes only that one field, and is a step of Undo.
- A setting doesn't clear Undo or Redo, and doesn't stop a change that is still to be saved.
- What a template sets, it sets once, when the story is made. Opening a story never applies it again.
- An action that would replace something the author wrote says so before it runs.
- Choices about how a view looks that needn't stay in sight lie behind **"View options"**, a gear at the top right of the view. It is the same button in every view that has one: a drawn gear without words, with that name, what is chosen now as its description and in its [tip](#what-a-sign-does), and the ring of the focus around it. It is 44 pixels large, or 40 in the narrowest window. What it opens says whose settings they are, such as "Wheel settings". The settings of the app are in [System settings](page-frame.md#system-settings) and never behind it.
- They open in a **drawer** at the right of the page, as high as the page and up to 520 pixels wide, so that it fills a phone. It slides in from that edge in 180 milliseconds, with the curve of the [turn back on the Wheel](wheel.md) and without its rebound, and can be used and closed from the first moment. Closing is at once. Where the device asks for less motion, it is there at once too. A choice counts at once, so there is nothing to save. The page behind it waits until the drawer is closed with "×", `Escape` or a click beside it, which does nothing else.
- A view without such choices has no gear. For now only the [Wheel](wheel.md#tools) and [Text](text.md#text-settings) have them. Switches that an author goes back and forth between while working stay in sight, beside what they change: Overview and Detail in Scenes, Free and Grid in Ideas, and Graph and Table in Intensity. What belongs to one of them, such as "Columns" of the grid, stands beside it. Filters stay in sight too, since they say why something is missing.

[e2e/settingsKeepWork.spec.ts](../../e2e/settingsKeepWork.spec.ts) holds every setting and every view to this. A new setting gets a line there.

## Deleting

What can't easily be seen to be gone asks first:

- A button that deletes needs a second click. The first changes its label to a question, which is also said for a screen reader. It stays as long as the button has the focus, so that nobody has to hurry, and otherwise for 3 seconds. `Escape` ends it.
- Deleting a chapter asks in a [dialog](page-frame.md#deleting-a-chapter), which says that its scenes stay.
- Deleting with a key happens at once, with the message above. The message stays until the story changes again, since "Undo" would then take back something else. The focus goes to the next scene, which isn't selected, so that pressing the key again deletes nothing more.

No message may say that something can't be undone when Undo brings it back.

## Telling what happened

Whatever Plotty tells the author by itself is one of these kinds. The question is what the author has to do, and not how bad it was for the app. The kind that asks the least is the right one.

| Kind                     | When                                                            | Example                                                                                                                               | Where                                                                              | Focus                                       | It goes                                                                          |
| ------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------- |
| **Nothing**              | It worked, and what changed can be seen, or it was routine      | An autosave, a scene that was dragged                                                                                                 | Only a screen reader is told what it can't see, such as the new place of the scene | Stays                                       | –                                                                                |
| **Notice**               | It worked, and what came of it is somewhere else                | "New unplaced scene made: The ball"                                                                                                   | Near the bottom of the window, over the page                                       | Stays                                       | By itself, or with its "×"                                                       |
| **Reminder**             | Nothing failed, and work is at risk if it goes on like this     | "You have made changes for ten minutes, and none of them is saved."                                                                   | Where notices are, below errors                                                    | Stays                                       | With its buttons, or when it isn't true any more. Never by itself                |
| **Problem at a field**   | What was typed can't be kept as it is                           | "Another tag is already called “Mara”."                                                                                               | Below the field, which is marked as wrong                                          | Stays where the author went                 | When the field is changed, or has its last value again                           |
| **Error to acknowledge** | Something that was asked for didn't happen, and nothing is lost | "The download couldn’t start. The browser couldn’t make the file. Your story is still open, as it was."                               | Where notices are, above them                                                      | Stays                                       | With "OK", or when the same thing works. Never by itself                         |
| **Warning of a loss**    | Work is lost if nothing is done, or has been lost               | "Autosave is unavailable. This browser refuses to keep a copy, for example because it is full. Download the story to keep your work." | Above every view, in the page and not over it                                      | Stays                                       | When the danger is over. The author can make it smaller, and then one line stays |
| **Question**             | Plotty can't go on without an answer                            | "Delete “Storm”?"                                                                                                                     | A dialog                                                                           | Goes to the dialog, and back when it closes | With an answer. `Escape` is always the answer that changes nothing               |

- **A dialog is only for a question.** One with nothing but "OK" is an error to acknowledge, a notice or a warning instead. A window that the author opened, such as History, isn't a message.
- **A failure says four things,** in this order and in plain words: what happened, what it affected, what is known about the work, and what to do next. "Your story is as it was." is only said when that is certain, and otherwise what isn't known. Technical words are at most in [details that the author can open](#technical-details).
- **The way out stands beside it,** as a button such as "Try again" or "Download story". It works without a connection.
- **Autosaves are silent.** Only a failure is told, and that it works again.
- **Each is said once.** The same thing again renews the message that is there and doesn't add another. A screen reader hears it again only as the answer to something that the author did again, such as "Try again". What works by now takes the error away. Drawing the page again or going to another view says nothing.
- **For a screen reader,** a notice and a reminder wait until the author pauses. A problem, an error and a warning are said at once. None of them takes the focus. The names of the buttons say what they are about where several messages show.
- **All warnings are in one place,** the region "Warnings" above every view, whatever they come from. So far only autosave has one. Each has its own box with what is wrong in bold, what to do, its own buttons, and "Hide details" or "Show details". A new one is told by itself, and neither covers, closes nor repeats another. One that is over once it is read has "Got it", and closes alone. One whose danger lasts has no such button. Where several show, the names of their buttons say which warning they belong to.
- **When a message goes that had the focus,** the focus goes to the next message, or otherwise back to where it came from. It is never lost.
- **A notice has time.** It stays for at least 8 seconds, and as long as the pointer or the focus is on it. Nothing that the author needs is only in a notice: what it tells can also be found on the page or in [History](page-frame.md#history).
- **Messages cover no control that is needed,** also at 320 pixels wide. Notices and errors lie over the page near the bottom, between the docks, and the end of the page can be scrolled out from under them. At most two show, errors first, then a reminder, then notices, and the others wait for their turn.
- **While a dialog is open,** the time of the notices behind it stands still. An error that comes from the dialog stands in it, below its buttons, and moves to the page when it closes. It stays there when another dialog opens.
- **A notice about the story** goes with the next Undo or Redo, which would make it untrue, and when another story opens.
- No message changes the story, and closing one doesn't either. Undo stays as it was.

Not everything is like that yet. Several results are only said to a screen reader or stand beside what was pressed, such as those in Ideas.

### Technical details

Where Plotty or the browser failed, "Technical details" shows what helps to find the mistake. It is closed at first, and nothing of it is sent unless the author [reports the bug](#reporting-a-bug). "Copy details" copies exactly the text that is shown. When the browser refuses, the text is selected, and it says how to copy it by hand.

- **Where:** a story that wasn't saved to a file, a file or a copy that wasn't opened, autosave that can't keep everything, a view or an Inspector that can't be shown, and the entry of each of these in [History](page-frame.md#history). A file with mistakes has its list of them instead.
- **What is in it:** a code such as "browser-full" or "newer-format", what Plotty was doing, the view or the part that failed, the time, the version with its commit, development or production, the browser with its version, the kind of system, for how many minutes the page has been open, and the places in Plotty's own files where an error came from. A copy on a computer is development, however it was built. What isn't known is left out.
- **What never is:** anything of the story, the name of a file, an address, what the browser says about itself in full, and the message of an error, since it can quote any of these. Only parts from this list get in, so nothing has to be found and taken out.

### Reporting a bug

On the published page, "Report this bug" stands beside "Technical details". It opens a preview in the same place, and one of the two is open at a time. Nothing is sent before "Send report" is pressed, and "Cancel" sends nothing. A copy of Plotty at any other address doesn't have the button.

- **The preview** says that one report goes to Sentry, whether the [reports that go by themselves](#reports) are on or off and that they stay so, and that it isn't a public issue on GitHub. Below that stands the text that is sent: the technical details as they were when the preview opened, and a random number for this report.
- **What is sent** is that text and nothing else. A few parts of it are repeated for Sentry to sort by: the number, the time, the version, "production", the code and what Plotty was doing. A mark says that the author sent it. As with every request, Sentry can see from which network address and browser it comes, and is told not to keep the address.
- **It goes by itself.** Sending it loads nothing and starts nothing: no recording, no log, no count, and nothing that waits. It never changes the switch in System settings.
- **Once:** the same failure is sent once for as long as the page is open, wherever its report is opened, and then the preview shows what was sent. While a report is on its way, pressing again does nothing. Once the page was closed, it can be sent again from History, with the number that it had. When the failure comes back then, that is another one, with a number of its own.
- **When it doesn't get there,** for example without a connection, it says so. The author can try again, or copy the text. The report isn't kept for later. A new try has the same number, so that Sentry takes it once even if the first one did arrive.

## Inspectors

An Inspector shows everything about one thing, and changes it. The [Scene Inspector](shared-windows.md#scene-inspector), the [Chapter Inspector](page-frame.md#chapter-inspector), the [Tag Inspector](tags.md#the-tag-inspector) and the [Idea Inspector](ideas.md#the-idea-inspector) are Inspectors. They stand in a dock beside the page, and the page stays usable.

- **Several can be open at once,** also of the same kind, so that two scenes can be compared or worked on together. Each keeps its own fields, its own open note and its own place. Opening, changing or closing one leaves the others as they are.
- **Each belongs to the tab where it was opened.** In another view it is out of sight, also for the keyboard and a screen reader, and has everything as it was left when the author comes back: its side or its place, what it was scrolled to and what isn't saved. If it had the focus, the tab has it.
- **One button in its title has all that can be done with it.** "⋮", the Inspector options, opens a menu. At its top stands the whole title. Below it has three groups, always in this order. **Where it is:** "Dock left", "Dock right" or "Float", with a check mark at the present one. **How it goes along:** "Keep across tabs" and, where it has something to follow, "Follow selection", each checked or not, with what it does below. **The window:** "Collapse" or "Expand", and ["Open another Inspector"](#two-inspectors-on-one-thing). Every window that can be docked has this same menu, as the [Jotter](finding.md#where-it-stands) does, without the items that don’t apply to it. The [notes of Text](text.md#where-notes-stand) have "In margin" as another place. Where there is room for only one place, as below 760 pixels, the first group isn’t there or has only that, and the place that was chosen comes back with the room. Choosing the present place changes nothing. `Escape` closes only the menu. After each item the focus is on the button again, and a screen reader hears what came of it. Only a new Inspector takes the focus itself. Beside it is only "×", which closes the Inspector.
- **Both of these signs say in words what they do:** "Inspector options" and "Close", as [every button with only a sign](#what-a-sign-does) does. The tip lies inside the window and covers neither button: below them, above them at the bottom of the window, and beside the strip of a collapsed one.
- **The title has all the other room,** on two lines at most. A longer one is cut in the middle, as in "Chapter 1, Scene 2 — The long … village, after", so that two that are alike can be told apart. This is so in a dock, floating and collapsed. It is cut anew whenever there is another width or another skin, whose letters can be wider or narrower.
- **One can be kept across tabs.** "Keep across tabs", checked or not, lets that Inspector show in every view for as long as the story is open, beside those of the view. Several can be kept, docked or floating. Chosen again, the Inspector belongs to the view that is open then. It changes nothing about which thing it shows. Where Inspectors are and which are kept is never in the story, and is no step for Undo.
- **One thing is never open twice by itself.** Only ["Open another Inspector"](#two-inspectors-on-one-thing) does that. Opening it again shows the Inspector that it has, and gives that the focus. When that is in another view, it shows in both from then on, with what isn't saved. Closing it closes it everywhere. One change shows at once wherever else the thing is seen.
- **An Inspector stays with its thing, or follows the selection.** "Follow selection", checked or not, lets it go to each thing of its kind that is selected: a scene, a card on the board of Ideas, a tag in the library, in Threads or in Intensity, or a chapter that is chosen in the list above the view. Nothing else moves it: not scrolling, pointing or selecting something of another kind, and not taking something out of the selection. Without it the Inspector stays, so that one thing can be held beside another. It has nothing to do with where the Inspector is and whether it is kept across tabs.
- **Of each kind one follows at most.** Turning it on in another turns it off in the first. The Scene Inspector that opens with the button above the view follows from the start, and every other one stays until the author lets it follow. Switched off, it stays with what it shows.
- **What has an Inspector already isn't shown in the one that follows.** When something is double-clicked, it gets an Inspector of its own, and the one that follows goes back to what it had before it. Without anything before it, it only takes the focus. When something is selected that has its own only in another view, that one shows here too, as long as the one that follows is in the view.
- **One that follows belongs to a view as the others do,** and stays as it is while another view is open. The button "Scene Inspector" brings its own to the view that is open, at the scene that was clicked last.
- **Changes to a chapter that aren't saved keep its Inspector from following.** It says so, and where it goes then. "Save" and "Cancel" take it to the chapter that was selected meanwhile, with the focus in the title, and don't close it. Opening the chapter with the changes from its menu meanwhile shows this Inspector, and no second one. Opening the chapter that was selected gives that an Inspector of its own, and then "Save" and "Cancel" close this one as they do otherwise.
- **They open in a dock at the right.** In [System settings](page-frame.md#system-settings) the author chooses the left instead, or lets new ones float. That is only for those that open afterwards, also when the page opens again, and moves none that is open. The options of each one still move it. In a window without room for a dock at the side all open below the page, whatever was chosen. "Dock left" and "Dock right" move it from one side to the other. It is the same Inspector there: the focus, the place that it was scrolled to and what was typed stay. Both docks can be open at once.
- **The page makes room.** It gets narrower while a dock is open, and what is on it follows its width: the wheel gets smaller, the lines of Text get shorter, and the line that is being read stays where it is. The space comes back when the last Inspector of a dock closes. A dock is as high as the window below the top bar, takes three tenths of its width, and is 320 to 440 pixels wide.
- **Several in one dock take turns.** A row of tabs above them has their names, and the arrow keys, `Home` and `End` go through it. Each dock has a row of its own, and none when it has only one Inspector. The one that was opened, moved or chosen last shows, and when it closes or moves away the one before it does. An Inspector that is behind another keeps all it has, also changes that aren't saved.
- **No two tabs have the same name.** Equal names say where each thing is, such as "Ash Chapter 1, Scene 2" beside "Ash Tag", and those that nothing tells apart are counted. A name that is too long ends in "…", and the whole name is its tip. More tabs than fit make the row scroll. The one that shows is always in sight with a part of its neighbours, so that a click on the last that can be seen goes on to the next.
- **One can float over the page.** "Float" takes it out of its dock, and so does dragging its title. It is the same Inspector there too: the focus, what was typed and what isn't saved stay. "Dock left" and "Dock right" put it into either dock. Several can float beside both docks and the page, and all of it stays usable. Each is dragged by its title and sized by its lower right corner, or with the arrow keys on these, like [every window](shared-windows.md). The one that was used last lies over the others.
- **In a window that is less than 1080 pixels wide** there is one dock for all, on the side of the Inspector that was used last, so that the page keeps at least 440 pixels.
- **Below 760 pixels there is one dock at the bottom,** as wide as the window, also for those that the author took out. They take turns there, so none covers another. It takes three fifths of the height, and at least 360 pixels where the window has them. In a lower one, such as at a zoom of 400%, it takes all of it until it is collapsed. The end of the page can be scrolled out from above it, and what gets the focus in the page scrolls clear of it. A window that gets wider puts each back where it was: in its dock, or floating at its place, which is remembered on this device by its number. One that floats is always within reach, also when the window gets smaller.
- **Another width takes nothing away,** as when a tablet is turned. What was typed, what isn't saved, "Keep across tabs" and "Follow selection" stay. The Inspector that has the focus is the one that shows, and keeps it.
- **"Collapse" puts one aside without closing it.** Of a dock at the side a strip with the title is left, of the one at the bottom a line, and of one that floats its title, which still moves it. In a dock it says how many more are there. The page has the room meanwhile. "Expand", in the same place of its menu, brings everything back as it was, and so does opening its thing again. One that follows the selection goes on following. `Escape` in the page leaves it, and with the focus in it closes it. With changes that aren't saved it opens then, to ask about them. Whether one is collapsed is never in the story and is no step for Undo, and an Inspector never opens collapsed.
- With several of a kind open, the names of their buttons say which one they are of, such as "Close Scene Inspector: Chapter 1, Scene 2 — The ball".
- **An Inspector closes when its thing is deleted,** and only that one. Another story closes all of them, apart from a Scene Inspector that follows, which waits for a scene.
- **`Escape`** closes the one that has the focus. With the focus in the page, it closes the one that was opened last of those that show, one for each press, before the Jotter and Stamps. A [stamp that is picked](shared-windows.md#stamps) is put down before all of these.
- **`Escape` and "×" never lose words.** Where changes have to be saved, they ask first: "Some changes aren’t saved." with "Keep editing" and "Discard changes". `Escape` then goes back to editing. "Cancel" gives the changes up at once. These buttons stay in sight while the rest scrolls.
- **Changes that aren't saved wait.** They stay while other things are done. When the thing is deleted they go with it, a message says so, and Undo brings both back. Closing the page asks first. If the same field changed somewhere else meanwhile, a line in the Inspector says so and offers the newer words, so that saving never replaces them without a warning. Saving changes only the fields that were changed there.
- It gives the focus back to where it was opened from.

### Two Inspectors on one thing

"Open another Inspector" in the options opens a second Inspector on the same scene, chapter, tag or idea, and can be chosen again for a third. So the main text can be read in one while the précis is written in the other.

- **The thing is there once.** Each letter that is typed in one shows in the others at once, and there is one order of steps for Undo. The focus, the caret and the line that is being read stay where they are in the others. Nothing that one of them had before is ever written over something newer: a field that is only kept when the author leaves it gives up what was begun in it when its words change elsewhere.
- **Each has its own place.** Its side or place on the page, whether it is collapsed, kept across tabs or follows the selection, what it is scrolled to, and which of its parts are open belong to it alone. The new one opens where [new ones open](page-frame.md#system-settings), in the view that is open. It stays with its thing until the author lets it follow.
- **They have numbers,** in the order in which they were opened: "Chapter 1, Scene 1 — Ash (1)" and "Chapter 1, Scene 1 — Ash (2)". These are in the titles, the tabs and the names of the buttons. The number goes when only one is left. Where two different things are called the same, the tabs count these first, as in "A bell, Idea 1 (2)" and "A bell, Idea 2".
- **`Cmd`+`Z` in a text of them** takes back the last change of the story, whichever Inspector it was made in, as "Undo" in the menu does. A text by itself knows nothing of what was typed in the other. `Shift`+`Cmd`+`Z` and `Cmd`+`Y` do it again. In a field whose words aren't in the story yet, the keys stay those of the field.
- **Changes to a chapter that aren't saved** are the same in all of them. Closing one keeps them in the others, and only the last one asks. "Save" and "Cancel" are about these changes, wherever they were typed, and close only the Inspector that they are in.
- **Opening the thing again** in the usual way goes to one that stays with it, and not to the one that follows. One that is in the view goes first, and of these the one that was used last.
- **Closing it** gives the focus back to the options that it was opened from, when they are in sight.
- The item isn't there while [only one Inspector](#one-inspector-at-a-time) may be open, nor in a Scene Inspector that waits for a scene.

### Inspectors, dialogs and tools

| What it is                                                     | Such as                                                     | How it behaves                                                                                                                                                                                           |
| -------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **An Inspector:** everything about one thing                   | The Scene, Chapter, Tag and Idea Inspector                  | In a dock or floating. The page and the others stay usable. It can be collapsed, and keeps what isn't saved                                                                                              |
| **A [dialog](#telling-what-happened):** a question or a choice | "Delete “Storm”?", "Some changes aren’t saved", "New story" | Over everything, and keeps the focus until it is answered or closed. Nothing behind it can be used                                                                                                       |
| **The [Jotter](finding.md#jotter):** notes beside the work     | On a scene, a chapter or the book                           | In a dock or floating, with the options of an Inspector. It floats at first, and stays open in every view. It isn’t counted as [the one Inspector](#one-inspector-at-a-time)                             |
| **[Margin notes](text.md#where-notes-stand)**                  | One note, or all as a list                                  | In a dock or floating, with the options of an Inspector, or back in the margin. They float at first, and go back when another view opens, unless they are kept. They aren’t counted as the one Inspector |
| **A tool:** used beside the work                               | [Stamps](shared-windows.md#stamps)                          | In a dock or floating, like the Jotter and with the same options. It floats at first, and stays open in every view. It isn’t counted as the one Inspector                                                |

What belongs to one thing goes into its Inspector, and never into a dialog of its own.

### One Inspector at a time

With "Allow several Inspectors" off in [System settings](page-frame.md#system-settings), what the author opens shows in the one Inspector that there is, in place of what it had. Nothing opens a second one, docked or floating, and a row of tabs shows only with the [Jotter](finding.md#jotter) and the [notes of Text](text.md#where-notes-stand), which aren’t counted. All else is as above.

- **It stays where it is,** docked, or floating at the same place and size, and kept across tabs when it was. That keeps it in every view, and not at its thing. Else it belongs to the view where something was opened in it last.
- **Following** goes on while it shows things of one kind. At a thing of another kind it is off, apart from the button "Scene Inspector", which always opens one that follows.
- **Changes to a chapter that aren't saved** come first. The window "Some changes aren’t saved" names the chapter and what is to open, with "Keep editing", "Discard changes" and "Save changes". `Escape` does what "Keep editing" does: the chapter shows, with the focus in it. Selecting something still only [waits](#inspectors) and asks nothing.
- **Turning it off with several open** asks "Which one stays open?" before anything closes. Those of all views are there by name, the one that was used last first. If others have changes that aren't saved, the author saves these or discards them, both by a button that says so. A line says so when [the same words changed somewhere else](#inspectors) meanwhile. "Cancel" leaves all open, and the switch on. Saving them is one step for Undo.
- **Changes that wait for Undo** are never dropped. When they come back they show in place of what is open. With changes to two chapters the other one shows when the first closes, in the same view, and opening something else asks about both, one after the other.
- Turned on again, new ones open beside the one that is there.

## Filters

A filter fades scenes and never hides them. Only the choice of chapters and [following a tag](tags.md#following-a-tag-through-the-story) hide. Faded scenes can still be [read and used](#how-things-fade). Filters and chosen chapters never change the story, and aren't saved in it.

### How things fade

What a filter leaves out fades. So do the other tags while one is picked out. It looks the same everywhere:

- **It loses its colour.** Its background is that of a card without a colour, its border is a faint line, and its words are in the quiet text colour. That includes its stamps, and the words and highlights that the author coloured. A tag's line turns grey and pale, and its dots or points turn grey. In Encounters, the dots are hollow as well.
- **Its words can always be read.** They have a contrast of at least 4.5:1 in every skin, without pointing at them. So words are never made transparent.
- In [Text](text.md), where a précis is pale already, a line stands beside a faded scene.
- It has its colours again while the pointer or the keyboard is on it. Its buttons, fields and focus outline stay as clear as they were.
- Colour isn't the only sign: a line on the page says what is filtered, with the numbers, and a screen reader hears "Left out by the filter" for each scene.

The story keeps every colour, since this is only how it is drawn.

### By colour

"Filter by colour" opens a list of the [labels](appearance.md#labels) that are in use, each with its name, its swatch and how many things have it. Choosing one narrows down to those things, and "All colours" ends that. The button then says "Filter by colour: Red". What a colour means is up to the author.

- **Only a colour that the author gave counts,** except for tags, where the colour of the type counts as well, and only the thing's own. A scene with a colour that it got by itself doesn't match, nor does one whose tag or chapter is red. Colours of words and highlights don't count.
- Each kind of thing has its own filter, where that kind is listed:

| Things            | Where                                                                | What becomes of the others                         |
| ----------------- | -------------------------------------------------------------------- | -------------------------------------------------- |
| Scenes            | In the row of the [tag filter](shared-windows.md#tag-filter)         | They fade in every view, as with a tag             |
| Chapters          | In the [chapter bar](page-frame.md#chapter-bar), so not in Intensity | They fade in its list. The scenes stay as they are |
| Ideas             | Above the [board](ideas.md#the-board)                                | They fade on the board and in Resolved             |
| Tags              | In the [library](tags.md#the-list), under "Filters"                  | They are left out, as by the search                |
| Notes on passages | In [All notes](finding.md#all-notes)                                 | They are left out, as by the search                |

- It works together with the tag, the stamp and the words that are searched for: a thing must match all of them.
- A line says what is filtered, with the number: "1 of 3 chapters coloured Teal, others dimmed". It follows every change, also Undo. A chosen colour that nothing has any more stays chosen, with 0.
- "Clear filters" ends the filters of scenes, chapters and ideas. So does opening another story. None of them is remembered.
- The button is there only while something of its kind has a label.

## Touch

- Everything can be done by touch: a long press opens menus, and things can be dragged by finger.
- What shows only when the pointer is over it must have another way.
- Scrolling a list with a finger never drags a scene. Drag by the grip, or after a short hold.

The browser's own dragging doesn't work by touch on every device, so don't rely on it.

## Accessibility

These rules are the one place that says what Plotty must meet. How to plan for them and show that they are met is in [Accessibility: plan and evidence](../accessibility/index.md).

**The baseline is [WCAG 2.2](https://www.w3.org/TR/WCAG22/) at level AA,** for whole tasks from beginning to end, with every criterion of levels A and AA that applies. Where a rule below asks for more, it counts.

- Everything works with the keyboard alone: every control can be reached with `Tab`, in an order that makes sense, and the focus can be seen.
- Every control has a name for screen readers, also when it shows only a symbol. Switches, tabs and folded parts say their state. Which symbol stands for what is recommended in [Icons](../icons.md).
- Dialogs take the focus, keep it, close with `Escape`, and give it back. [Inspectors](#inspectors) do the same, but let the focus go to the page and back.
- Whatever can be dragged can also be done with the keyboard, and with clicks or taps alone.
- Whatever shows when the pointer is over it also shows with the keyboard focus, and by touch.
- What is only drawn, such as the wheel or a graph, has the same information as words, and the same ways to change it.
- What an action did is said to a screen reader, also when it failed, and when a story couldn't be saved.
- A target is at least 24 by 24 pixels, or has that much space to itself.
- Colour is never the only sign: a selected, matched or unplaced scene also has a mark, an outline or a word.
- A colour that the author gave a scene, a chapter or an idea is also there in words, such as "Coloured Red", in what a screen reader says after its name.
- Text has a contrast of at least 4.5 to 1 in every skin. So have the three dots of a chapter’s menu and the bulb of linked ideas, against what is drawn behind them.
- With reduced motion set in the system, nothing slides or scrolls smoothly.

### What a sign does

An author should never have to press a button to learn what it does. So each button that shows only a sign, such as "×" or "⋮", says it in words.

- **With the pointer** a tip comes when it rests on the button for half a second. **With the keyboard** it comes at once, when `Tab` or an arrow key takes the focus there. It stays while the pointer is on the button or on the tip, or the focus on the button.
- **Its words are the name of the button, or a part of it,** so that what is seen can also be said. What the name leaves out follows, such as the colour that a scene has, and is the description for a screen reader, which hears nothing twice.
- **`Escape` closes the tip first,** and what the button is in stays open. A click or a key that presses the button closes it too. So does a press of the pointer anywhere else, or a menu or window that opens by key, at once, so that the next `Escape` is for what has opened. When a window closes and gives the focus back, or a button comes to lie under a mouse that rests, no tip comes until the mouse moves, so that the next `Escape` is for what is open.
- **It never covers its button,** and is whole inside the window.
- **By touch** there is no tip, and a tap does what the button does. A sign that is hard to guess has its word beside it instead, as in "× Untag", "⋮ Options" and "✎ Open". Those that close, add or move something, those of the editor and the gear are taken as known.
- The zoom buttons of the board in Ideas come from a package and keep its own tips.

### Using Plotty by voice

A blind author can do everything in Plotty with speech and spoken answers alone. This goes further than WCAG. An app outside Plotty does the listening and speaking, and works the page through its ordinary controls. Plotty has no speech recognition of its own.

- Every action has a control that can be found by its role and name. None needs a place on the screen, a picture or a way in that only a program has.
- The name of a control begins with the words that can be seen on it, so that it can be said.
- Controls that do the same for different things say for which: the name of the scene, and its chapter where two have the same title.
- The author can ask what is there now: the chapters, the scenes and their order, what is selected, and which filters are on.
- An action by voice goes through the same checks, questions and undo as any other.

## Small windows

From 320 pixels wide, every control can be reached, and the page itself doesn't scroll sideways. A wide part, such as the Overview board or Encounters, scrolls inside its own area.

## Numbers and words

- Numbers have a comma for thousands: 12,400.
- One is singular: "1 scene", "2 scenes".
- A scene without a title shows as "Untitled", and a chapter as "Untitled chapter".

## Speed and safety

- A story with 60 chapters, 1,000 scenes and 300,000 words stays usable: typing, dragging and scrolling show no delay that can be seen.
- Nothing from a file, a paste or the browser's storage is ever run as code. Formatted text is always [cleaned](writing-text.md#cleaning-rich-text) before it is shown.
- The app sends no story anywhere, only [reports](#reports) without one. It works without a connection once it is loaded.
- If a view fails, it says so in its place, and the rest of the app, with saving, keeps working.

## Reports

The published page can tell its makers when something goes wrong, through [Sentry](https://sentry.io/). It does so only if the author has turned on "Send diagnostics to Sentry" in [System settings](page-frame.md#system-settings), or said yes in the [welcome](page-frame.md#the-welcome). Until then nothing is collected or sent, and what does it isn't even loaded. Only a [report of one bug](#reporting-a-bug) can be sent without that, by the author's own hand each time. A choice that can't be read counts as no. When more is sent than the switch told of before, everybody is asked again: a yes from before uses were counted has ended. If the browser can't keep a yes, it counts until the page is closed. A copy at any other address never sends anything. The page doesn't wait for this part, and works the same when it is blocked or there is no connection. Mistakes that happen while it loads are kept, and reported once it has.

| What                                     | When                                                                                                                     | What is in it                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mistakes** of the app                  | Each one, also when a view says in its place that it can't be shown                                                      | The kind of mistake, the place in the code, the time, the open view, the name and version of the browser, the kind of system, and the version and commit of Plotty. What was done just before, such as clicks, each with its time and the kind of thing that was clicked, such as "button", and never its name. The message only as far as it is one that browsers and React always use                                     |
| **Visits**                               | Each time that the page is opened, and when an error happens in it                                                       | When it was opened, whether an error happened, the version of Plotty, and how many reports were left out                                                                                                                                                                                                                                                                                                                    |
| **Times**                                | One visit in ten                                                                                                         | How long loading and reacting to a click took                                                                                                                                                                                                                                                                                                                                                                               |
| **Logs**                                 | When a story can't be opened, saved to a file or autosaved                                                               | One of a few fixed sentences                                                                                                                                                                                                                                                                                                                                                                                                |
| **Uses**, as numbers                     | When the page is opened, the author goes to another view, opens a scene in the Scene Inspector, or has exported Markdown | One of the fixed names in [What would tell which features are used](../usage.md), the version of Plotty and the hour. Each goes in a request of its own, and nothing in it joins two of them, neither with each other nor with a mistake or a recording. As with every request, Sentry can see from which network address it comes and when, and is told not to keep the address. What the app does by itself isn't counted |
| **Recordings** of the page, for a replay | One visit in ten, and around each mistake                                                                                | The layout, the pointer and the clicks. Every letter is an asterisk. The wheel and all other drawings, pictures, links and formatted texts are empty boxes. Colours and lengths can be seen                                                                                                                                                                                                                                 |

**A story is never in a report.** That holds for its text, précis, titles, notes, ideas, sketches and pictures, for the names of tags, chapters and files, for what is searched for, and for every label or attribute that repeats one of them. The report is made from the few things that are known to be safe, so whatever is new is left out until somebody says that it is safe. [System settings](page-frame.md#system-settings) explains each kind in the table, and a test fails when something of another kind is sent. The address of the device isn't sent, nor the line in which a browser describes itself.

Turned off, it stops at once: the recording ends, what waits to be sent is dropped, and nothing more leaves the page. Other tabs of the same browser stop too. Turned on again, reports start when the page is refreshed or opened next, and tell nothing of the time before. The switch says so then.

## Requirements for every view

1. Everything in the view works in every [skin](appearance.md#skins), and changing the skin changes nothing in the story.
2. Undo and then redo gives exactly the same story.
3. Changing one thing and saving changes only that thing in the file.
4. After a refresh, the same story is open, with the last change.
5. "? Help" shows an explanation of the view, and hides it.
6. Using the view from start to finish gives no errors.

## Checks

- Every view passes the six requirements above, in every skin.
- In every view, a scene can be opened, moved and deleted with the keyboard alone, and by touch alone, where the view allows it at all.
- Pressing `Delete` or `U` while typing in any field changes only the text.
- With a menu open in a window, `Escape` closes the menu, and the window stays open.
- At a width of 320 pixels the page doesn't scroll sideways, and every control can be reached.
- With the network off, everything works but links to other pages.
- When one view is made to fail, the others and Download story still work.
