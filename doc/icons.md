# Icons

Which sign stands for what in Plotty, and how a button with a sign is made. The [guide](#the-guide) is for whoever adds or changes a button. The [inventory](#the-inventory) says what was there when it was written, for #937.

It is a recommendation until the [tickets](#what-follows) are done. Nothing in the app has changed for it. The icons are from [Lucide](https://lucide.dev/), version 1.98.0, under the ISC licence. Their names are those of that version. Lucide renames icons now and then, and keeps the old names for a while: `unlink-2` is now `link-horizontal-broken`, `trash-2` is `trash`, and `more-vertical` is `ellipsis-vertical`. Use the new ones.

## The guide

### Which icon for what

| What it does                                            | Icon                                      | Words                               | Example                               |
| ------------------------------------------------------- | ----------------------------------------- | ----------------------------------- | ------------------------------------- |
| Close a window, panel or message                        | `x`                                       | Close                               | "×" of the Jotter                     |
| Clear a field, hide controls, take a chip out of a list | `x`                                       | Clear, Hide, or Remove and the name | "×" in Search                         |
| Delete something from the story                         | `trash`, or the word alone                | Delete and the name                 | "×" on a tag in Scenes                |
| Take a link away, and keep both things                  | `link-horizontal-broken`                  | Untag or Unlink, and the name       | "×" on a tag in the Scene Inspector   |
| Open a menu of actions                                  | `ellipsis-vertical`                       | What the menu is for                | "⋮" of an Inspector, "⋯" of a chapter |
| Open a choice or a part below                           | `chevron-down`                            | Always beside words                 | "Acts: All ▾"                         |
| A part that is folded, or a menu inside a menu          | `chevron-right`                           | Always beside words                 | "▸ Jotter"                            |
| Open in an Inspector                                    | `panel-right-open`                        | Open and the name                   | "✎" beside a tag                      |
| Leave Plotty for another page                           | `external-link`                           | Always beside words                 | "Source code ↗"                       |
| Move one place up or down                               | `arrow-up`, `arrow-down`                  | Move and the name                   | "↑" in the Scene Inspector            |
| Drag                                                    | `grip-vertical`                           | Move … to…, where it is a button    | "⠿" on a scene                        |
| Add                                                     | `plus`                                    | Add and what                        | "+" in the chapter bar                |
| Plotty's menu                                           | `menu`                                    | Always with "Menu"                  | "☰ Menu"                             |
| How a view looks                                        | `settings`                                | View options                        | The gear                              |
| Search                                                  | `search`                                  | Search                              | The magnifier                         |
| This one is chosen                                      | `check`                                   | The state is also said              | "✓" in a menu                         |
| Ideas are linked to it                                  | `lightbulb`                               | The number of ideas                 | The bulb on a scene                   |
| A warning                                               | `triangle-exclamation-point`              | Always with what is wrong           | "!" on a tab                          |
| Bold, italic, underlined, a list                        | `letter-b`, `italic`, `underline`, `list` | The same words                      | "B" in the editor                     |

- **One meaning, one icon.** Look here before you choose. When nothing fits, use words, and add a row when an icon is better.
- **An icon is only alone when it is known without words,** or stands in a row of the same kind, as in the title of a window. Everything else has its words beside it. "Resolve", "Scene actions", "Stamps", "Jotter", the layouts and the tabs stay words.
- **What can't be undone is never an icon alone.** "Empty Trash" and "Delete for good" are words.
- **An arrow out of a square means leaving Plotty.** Lucide has two that look nearly the same, `external-link` and `square-arrow-up-right-exit`. For something that opens inside Plotty, `panel-right-open` can't be taken for it.

### How the button is made

|                     | Most places                   | Tight places, such as a card   |
| ------------------- | ----------------------------- | ------------------------------ |
| Icon                | 18 pixels                     | 16 pixels                      |
| Target              | 36 by 36 pixels, as now       | 32 by 32, never under 24 by 24 |
| Between two of them | 8 pixels                      | 4 pixels                       |
| Beside words        | 6 pixels before or after them | The same                       |

- **Stroke:** Lucide's own, 2 on its grid of 24. That is 1.5 pixels at a size of 18. It has no fill.
- **Colour:** `currentColor`, so it is the colour of the words of that button in every skin. It needs 4.5 to 1 against what is behind it, as words do. WCAG asks for 3 to 1 for a sign, but the skins meet 4.5 already.
- **Disabled:** `aria-disabled`, so that it still gets the focus and says why, and the look that the skin gives such a button. The icon isn't dimmed a second time.
- **Focus, hover and pressed:** the skin's own, on the button. The icon doesn't change.
- **Forced colours:** nothing to do, since `currentColor` follows the system.
- **Its name** is on the button, with what it is about: "Untag Brutus", not "Untag". The icon has `aria-hidden="true"`.
- **Its words can be seen** with the pointer and with the focus from the keyboard, by `src/ui/Tip.tsx`. A `title` isn't enough, since the keyboard never shows it. The rules are in [What a sign does](spec/common-rules.md#what-a-sign-does).
- **By touch** neither comes. So a sign that is hard to guess has its word beside it, by `src/ui/TouchWord.tsx`.
- **One component in `src/ui` does all of this.** An icon is never written as a letter or drawn in place. Each icon is imported by its name, so that only those that are used reach the page.

### What stays as it is

| What                                                                 | Why                                                                                       |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| The signs of the kinds of tag and idea, such as 👤 and 📍            | They belong to the story, and stand in its texts and files. They always come with a word. |
| The stamps, such as "?", "!" and "★"                                 | The author puts them on scenes. They are content, and also letters on paper.              |
| "★ POSTAGE ★", ornaments and pointers of the skins                   | Decoration. Screen readers don't get it.                                                  |
| The icons of the templates, such as "⬜"                             | Pictures of a choice that has its name beside it.                                         |
| "1." in the editor                                                   | `list-ordered` is hard to tell from `list` at 18 pixels. "1." is what it makes.           |
| "A" for the text colour                                              | The line under it shows the colour that is chosen.                                        |
| "●" and "✓" in the sentences about saving                            | They are part of a text that says the same in words.                                      |
| "●" after "Jotter" and "More"                                        | A small mark that there is something. The name says "has notes".                          |
| The colour dot, the square of a chapter, the numbers of the chapters | They show a value, not an action.                                                         |
| "+" and the marks that are drawn on the wheel, graphs and the board  | They are part of a drawing, and get larger with it. They use the same shapes.             |
| The buttons of the board of Ideas for zooming                        | They come with React Flow, and look alike among themselves.                               |

## Before and after

Made from the app at the commit below, with the icons put in by hand. Names and targets are as before.

|                        | Before                                                                                                                        | After                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Typewriter             | ![Scenes and the Scene Inspector in Typewriter, with letters as signs](accessibility/pictures/icons-typewriter-before.png)    | ![The same with Lucide icons: bins on the tags, broken links in the Inspector](accessibility/pictures/icons-typewriter-after.png) |
| Penguin                | ![Scenes and the Scene Inspector in Penguin, with letters as signs](accessibility/pictures/icons-penguin-before.png)          | ![The same with Lucide icons](accessibility/pictures/icons-penguin-after.png)                                                     |
| Paper, 320 pixels wide | ![The Scene Inspector below Scenes in a narrow window, with letters as signs](accessibility/pictures/icons-narrow-before.png) | ![The same with Lucide icons, in the same room](accessibility/pictures/icons-narrow-after.png)                                    |

## The inventory

At commit `3a243b74` of 1 January 2027. Places are in `src/`.

### What is wrong

1. **Two signs can't be seen in Amiga Workbench:** "⋯" and the bulb in the head of a chapter, with 1.4 and 1.3 to 1. That is #969.
2. **Most signs say what they do only to a mouse, or not at all.** That is #970. It breaks [a rule that we have](spec/common-rules.md#accessibility).
3. **"×" has six meanings,** from closing a window to deleting a tag from the whole story. That is #972.
4. **A menu is "⋮" in three places and "⋯" in one.** That is #973.
5. **"✎" looks like editing and opens a window,** while a word, "Open", does the same elsewhere.
6. **"✓" and "●" are both marks and parts of sentences.** Nothing has to change, since words stand beside them.
7. **Letters follow the font of the skin,** so the same button is larger, thinner or higher in another skin. That is #971.

### Signs that do something

| Sign         | What it does, and where                                                                                                                                                                                          | Now                                                       | Recommended                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------- |
| ×            | Closes: `windows/FloatingWindow.tsx:339` and `:344`, `ui/Drawer.tsx:51`, `frame/Messages.tsx:213`, `features/text/Contents.tsx:131`, `features/text/FindReplace.tsx:231`, `features/wheel/ScenePreviews.tsx:134` | 36 by 36, the contents 26 by 36. A tip in Inspectors only | `x`                                                               |
| ×            | Clears or hides: `frame/Search.tsx:323`, `features/wheel/Turning.tsx:122`                                                                                                                                        | The second is 28 by 28, and 44 by 44 by touch             | `x`                                                               |
| ×            | Takes out of a list: `ui/Filters.module.css:27`, `features/threads/Selection.tsx:107`, `windows/TagInspector.tsx:268`                                                                                            | The first stands after words                              | `x`                                                               |
| ×            | Takes a tag or a link away: `ui/SceneTags.tsx:61`, `windows/TagLinks.tsx:71`, `windows/StoryLinks.tsx:66`, `features/intensity/IntensityTable.tsx:133`                                                           | 36 by 36. A `title` in the third only                     | `link-horizontal-broken`                                          |
| ×            | Deletes: `features/scenes/TagFilterRow.tsx:101` and `:113`, `ui/NoteFields.tsx:142`                                                                                                                              | 36 by 36. Asks first when the tag is used                 | `trash`                                                           |
| ⋮            | Opens a menu: `windows/InspectorOptions.tsx:125`, `frame/MyStories.tsx:277`, `features/intensity/IntensityTable.tsx:101`                                                                                         | 33 by 36. A tip, a `title` and nothing                    | `ellipsis-vertical`                                               |
| ⋯            | Opens the menu of a chapter: `ui/ChapterMenuButton.tsx:22`                                                                                                                                                       | 42 by 36, no words to be seen                             | `ellipsis-vertical`                                               |
| ☰           | Plotty's menu: `frame/MainMenu.tsx:54`                                                                                                                                                                           | With "Menu"                                               | `menu`                                                            |
| ▾            | Opens a choice: `frame/ChapterBar.tsx:70`, `ui/Filters.tsx:97`, `ui/TypeChoice.tsx:43`, `features/threads/TagKinds.tsx:46`, `frame/SelectedNames.tsx:107`                                                        | With words                                                | `chevron-down`                                                    |
| ▴            | Closes what is open below: `features/threads/Selection.tsx:85`                                                                                                                                                   | With words                                                | `chevron-up`                                                      |
| ▸ ▾          | Folds: `features/scenes/Detail.tsx:219`, `features/scenes/DetailedCard.tsx:360`, `features/text/Contents.tsx:187`, `windows/LinkedIdeas.tsx:99`, `:124` and `:171`, `windows/SceneInspector.tsx:460`             | With words                                                | `chevron-right`, `chevron-down`                                   |
| ▸            | A menu inside a menu: `ui/ColorSubmenu.tsx:67`, `ui/ItemsSubmenu.tsx:25`                                                                                                                                         | With words                                                | `chevron-right`                                                   |
| ▸ ◂          | Shows the quick colours: `editor/Tools.tsx:90`                                                                                                                                                                   | 36 by 36, no words to be seen                             | `chevron-right`, `chevron-left`                                   |
| ↑ ↓          | Moves a scene: `features/scenes/DetailedCard.tsx:100`, `windows/SceneInspector.tsx:265`                                                                                                                          | 36 by 36, `title`                                         | `arrow-up`, `arrow-down`                                          |
| ⠿            | Drags: `ui/SceneGrip.tsx:25` and `:34`                                                                                                                                                                           | The button is 28 by 28, and 44 by 44 by touch             | `grip-vertical`                                                   |
| ✎            | Opens a tag: `ui/OpenTagButton.tsx:17`                                                                                                                                                                           | 41 by 36, `title`                                         | `panel-right-open`                                                |
| ↗            | Leaves Plotty: `frame/MainMenu.tsx:118`, `ui/VersionLabel.tsx:10`                                                                                                                                                | With words                                                | `external-link`                                                   |
| +            | Adds: `frame/ChapterBar.tsx:114`, `features/scenes/AddHere.tsx:17`, and before the words of "+ Add scene", "+ Stamp" and "+ tag"                                                                                 | The first two alone                                       | `plus`. Before words it may stay a letter                         |
| +            | Links in a list, where "✓" is linked: `editor/NameBox.tsx:35`                                                                                                                                                    | With words                                                | `plus`, `check`                                                   |
| B I U • 1. A | The editor: `editor/Tools.tsx:73` to `:82`, `editor/TextColor.tsx:61`                                                                                                                                            | 36 by 36, `title`                                         | `letter-b`, `italic`, `underline`, `list`. "1." and "A" stay      |
| Gear         | View options: `ui/ViewOptionsButton.tsx:52`                                                                                                                                                                      | Drawn, 44 by 44, and 40 by 40 in a narrow window, `title` | `settings`                                                        |
| Magnifier    | Search: `frame/Search.tsx:285`                                                                                                                                                                                   | Drawn, no button                                          | `search`                                                          |
| Bulb         | Shows the linked ideas: `ui/IdeaBulb.tsx:36`, and drawn on the wheel                                                                                                                                             | Drawn, 24 by 24, `title`                                  | `lightbulb` in lists. On the wheel it stays a part of the drawing |

### Signs that say something

| Sign         | What it says, and where                                                                                                                                                                                                    | Recommended                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| ✓            | It is chosen: `windows/InspectorOptions.tsx:71`, `ui/ColorFilter.tsx`, `ui/ColorSubmenu.tsx`, `ui/DestinationChoice.tsx`, `ui/Palette.tsx`, `ui/StampMenu.tsx`, `ui/TypeChoice.tsx`, `features/scenes/TagFilterRow.tsx:96` | `check`                                                      |
| ✓ ●          | Saved, or not: `features/story/SavedVersion.tsx`, `features/story/StoryFile.tsx`                                                                                                                                           | Stay                                                         |
| ●            | There is more, or there are notes: `features/scenes/DetailedCard.tsx:361`, `features/wheel/ChapterWheels.tsx:292`                                                                                                          | Stay                                                         |
| !            | Something on this tab needs a look: `frame/Tabs.module.css:54`                                                                                                                                                             | `triangle-exclamation-point`, or stay where there is no room |
| ?            | A passage that may be a tag: `editor/RichTextEditor.module.css:211`                                                                                                                                                        | Stays, since it stands among letters                         |
| Emoji        | Kinds of tag and idea: `model/tagTypes.ts`                                                                                                                                                                                 | Stay                                                         |
| ? ! ✓ ★ ↻ Aa | Stamps: `model/stampKinds.ts`                                                                                                                                                                                              | Stay                                                         |

There was no icon component and no icon package. Pull request 934 for #933 proposes the first two Lucide icons, on the cards of linked ideas, at 16 pixels in a target of 32. That fits this guide. Its icon for "Open" is the arrow out of a square, which the guide keeps for leaving Plotty.

## What was checked

- **Every skin:** the icons have the colour of the sign that they replace. In Scenes with the Scene Inspector open, the lowest contrast of a sign was 4.99 to 1, in Penguin, in all skins but Amiga Workbench. The icons themselves were only looked at in Typewriter, Penguin and Paper.
- **Size:** every button with only a sign was measured in nine views, the Scene Inspector, the Jotter and the Tag Inspector, at 1300 and at 320 pixels. None is under 24 by 24.
- **Read in the code only:** dialogs, messages, My Stories, Stamps, notes on passages and the guided tours.
- **Not tried:** a screen reader, speech input, a real phone, forced colours with the new icons, and a browser's own zoom.

## What follows

In this order, those that shut somebody out first.

1. #969: the menu and the bulb of a chapter in Amiga Workbench.
2. #970, done: each button with only a sign says what it does, also for the keyboard and touch.
3. #971: one shared button with an icon, for windows, panels and messages. #933 may bring the package.
4. #972: delete, unlink and close look different.
5. #973: lists, menus and the text editor.

#962, a sign of a tag that covers its name in Intensity, and #968, `Return` on the first item of a menu, were found before and have their own tickets.
