# What would tell which features are used

This is the audit for [#566](https://github.com/trebizondoculpepper/plotty2/issues/566), of 30 December 2026. It lists what an author can do, and what one use of it is. Thirty of them are counted, the first ones since [#564](https://github.com/trebizondoculpepper/plotty2/issues/564), of 31 December 2026, with the names in [uses.ts](../src/reports/uses.ts), and only for an author who has [agreed to diagnostics](spec/common-rules.md#reports). [The report](#the-report) says how often each was used.

## In short

- Of 111 things that an author can do, 30 are counted, 4 are covered by the counter of something else, and 15 should never be counted. The other 62 are gaps.
- The largest gaps are in making a story: adding and moving scenes, saving a file, and making tags and ideas. With what is counted it is known which views are opened, but not whether anyone does anything there.
- Every gap has a signal that is safe, so none needs a new design. They fit in [four small tickets](#tickets-for-the-gaps).

## States

| State       | What it means                                                                      | What a report shows for it                                                                     |
| ----------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| planned     | An open ticket names it. Nothing is, today                                         | "Unknown" until it is built. After that it is "counted"                                        |
| counted     | The published app counts it. It began with the first version from 31 December 2026 | Its number. Nought means that nobody used it, but only for a time in which the counting worked |
| gap         | It could be counted and isn't                                                      | "Not measured", and never nought                                                               |
| joined      | Something else in this table counts it                                             | Nothing of its own, but the name of the other counter                                          |
| not counted | It is left out on purpose, and the table says why                                  | Nothing                                                                                        |

A pull request that adds or changes something that an author can do adds or changes its row here, as the [Definition of Done](definition-of-done.md#say-what-one-use-is) asks. When a counter is built, its row changes to "counted" in the same pull request, with the first version that has it. So a report can tell a nought from a time before the counter was there.

## The report

[ci/usageReport.ts](../ci/usageReport.ts) prints how often each feature was used between two days, both of them included, in UTC. A version can stand behind them, and then only that one counts:

```bash
node ci/usageReport.ts 2027-01-04 2027-01-10 2.0.231
```

It runs on the computer of someone who is signed in to the project with [Sentry's command line tool](https://cli.sentry.dev/) (`sentry auth login`), and asks Sentry one question that only reads. The right `org:read` is enough for it. The tool keeps what it signs in with, so there is no token here, in the report or on GitHub. The answer has only sums. It holds no single report and nothing of an author or a story.

- **It lists everything on this page,** also what isn't measured, so that a gap is never taken for a feature that nobody uses.
- **Nought is said only when it is known:** the feature was counted for the whole time, Sentry looked at all that it has, and something else did arrive in the same days. Otherwise it says "Unknown", and why.
- **When nothing at all arrived,** nobody who had agreed may have used Plotty, or the counting may have failed. That can't be told apart, so everything is unknown.
- **Starts and uses are no people.** One author can have made all of them. Whoever didn't agree to diagnostics is in none, so the numbers compare features and don't say how many authors there are.
- **A new counter** needs the day on which it begins in `COUNTED_FROM`, or the types don't fit.

## What a use is

- **It is something that the author meant to do and that happened.** A window that was cancelled, a file that was refused and a move that changed nothing don't count.
- **It counts once, whichever way it was done.** The mouse, the keyboard, touch and the voice reach the same function, and that is where it counts. The way itself is never counted, since it could tell who has a disability.
- **What the app does by itself doesn't count.** That is drawing again, opening the view of last time, and windows that were left open.
- **One act is one use.** Moving five scenes at once is one move, and dragging a point through ten values is one change.
- **Undo doesn't take a count back.** The feature was used.

## What a counter may hold

A counter has a name from this page. Some have one more word, and only from a list that is fixed in the app, such as the name of a skin, or whether the story is a novel or a play.

It never holds a title, a text, a tag, a colour that was chosen, a word that was searched, a file name, an address, a number from the story, or the id of anything in it. It holds nothing that joins two uses, such as an id of the author, the browser or the visit, and no time more exact than the report needs. It is sent only from the published page, and only after the author has agreed to diagnostics.

**Signals that would be unsafe,** and that nobody should add: the number of scenes or words in a story, since a rare number can tell one story from the others; names that an author gave to tags; the order in which things were used; and everything marked "not counted" for that reason below.

## The features

### The app

| What an author can do                                                        | What is one use                                                                                                                                                | Counter                                                                                                             | State       |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------- |
| Opening Plotty                                                               | The page opened and showed a story or the New story screen. A refresh counts too, so this is no number of people                                               | `app.start`                                                                                                         | counted     |
| Going to a view: Setup, Wheel, Scenes, Ideas, Threads, Intensity, Text, Tags | The author went to another view, by its tab, the search or a link in another view. Not the view that opens with the page, and not the one that is open already | `view.story`, `view.wheel`, `view.scenes`, `view.ideas`, `view.threads`, `view.intensity`, `view.text`, `view.tags` | counted     |
| Searching the story                                                          | A result was opened. Not each letter typed, and never the words                                                                                                | `search.open`                                                                                                       | gap         |
| Finding a command in the search                                              | The command ran. It counts as what it does, and not again as a search                                                                                          | The counter of the command                                                                                          | joined      |
| Undo and Redo                                                                | A change was taken back or made again, by the menu, the keys or the button in a message. Holding the key down counts once for each step                        | `edit.undo`, `edit.redo`                                                                                            | gap         |
| Showing only some chapters                                                   | The choice changed and leaves something out                                                                                                                    | `chapters.choose`                                                                                                   | gap         |
| Clearing filters                                                             | Filters were on, and are off                                                                                                                                   | None. Setting a filter says enough                                                                                  | not counted |
| Skip to the view                                                             | –                                                                                                                                                              | None. It would show who uses a keyboard or a screen reader                                                          | not counted |

### Stories and files

| What an author can do                | What is one use                                                                                                                                                                                                      | Counter                                              | State       |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------- |
| A new blank story                    | It was created                                                                                                                                                                                                       | `story.new-blank`                                    | gap         |
| A new story from a template          | It was created. Which template is a fixed name of the app                                                                                                                                                            | `story.new-template`, with the name of the template  | gap         |
| A new story from an example          | It was created. Which example is a fixed name of the app                                                                                                                                                             | `story.new-example`, with the name of the example    | gap         |
| Opening a story from My Stories      | Another story opened from there. Not on the one that is open, and not when it was given up or failed. Counted since the first version of 1 January 2027                                                              | `story.open-copy`                                    | counted     |
| Renaming a story in My Stories       | It got another title there, the one that is open too. Never the title. Counted since the first version of 1 January 2027                                                                                             | `stories.rename`                                     | counted     |
| Uploading a story file               | It was added and opened. Not when the window for files was cancelled, the file was refused or the author gave it up. Never its name or its size. Counted since the first version of 1 January 2027                   | `file.load`                                          | counted     |
| Uploading a file as a new version    | It took the place of a story in My Stories. Not when the author only looked at the choice, or when nothing was replaced. It isn’t counted as saving a version too. Counted since the first version of 1 January 2027 | `file.replace`                                       | counted     |
| Looking at an earlier version        | It was opened to read. Not when only the list was shown                                                                                                                                                              | none                                                 | gap         |
| Restoring an earlier version         | It took the place of its story. Not when nothing was changed. Never how old it is. Counted since the first version of 1 January 2027                                                                                 | `version.restore`                                    | counted     |
| Deleting an earlier version          | One that the author saved was deleted for good, after the second click                                                                                                                                               | none                                                 | gap         |
| Saving a story file                  | The file was handed to the browser, also from My Stories. Never its name or its size                                                                                                                                 | `file.save`                                          | gap         |
| Saving a version in My Stories       | A new version was kept, from the menu, Setup, the search or the keys. Not when nothing had changed or it failed. Counted since the first version of 1 January 2027                                                   | `version.save`                                       | counted     |
| Exporting Markdown                   | The outline was handed to the browser, and not only its window opened                                                                                                                                                | `export.markdown`                                    | counted     |
| Replacing words in Text              | Words were replaced, with “Replace” or “Replace all”. All at once count once. Not when words were only found, nor when nothing could be replaced. Never the words, their number or where they are                    | `text.replace`                                       | counted     |
| Being reminded to save               | “Download story” was pressed in the reminder. Not that it came, or was closed                                                                                                                                        | `reminder.download`                                  | counted     |
| Choosing where autosave keeps copies | Another place was chosen. The place is one of three fixed words                                                                                                                                                      | `autosave.place`, with the place                     | gap         |
| Deleting autosaved copies            | They were deleted                                                                                                                                                                                                    | None. Someone who removes traces shouldn’t leave one | not counted |
| Looking at what came of saving       | “History” was opened                                                                                                                                                                                                 | `history.open`                                       | gap         |
| Recovering a damaged copy            | “Continue with recovered story” was chosen                                                                                                                                                                           | `story.recover`                                      | gap         |

### Scenes, in every view

| What an author can do                                     | What is one use                                                                                                                                                                                                                                                  | Counter                                                                          | State       |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------- |
| Opening a scene in the Scene Inspector                    | It opened, or shows another scene that the author chose. Not when it opens by itself with the page, not when it follows a selection, not when it was open in this view already, and not from the search, which counts as `search.open`                           | `scene.open`                                                                     | counted     |
| Keeping an Inspector across tabs                          | "Keep across tabs" was turned on in its options. Not when it was let go again, and never what the Inspector is about                                                                                                                                             | `inspector.keep`                                                                 | counted     |
| Letting an Inspector follow the selection                 | "Follow selection" was turned on in its options. Not when it was turned off, not when the Scene Inspector above the view opens with it, and not for what it goes to. Never what kind it is                                                                       | `inspector.follow`                                                               | counted     |
| Collapsing an Inspector                                   | "Collapse" was chosen in its options. Not when it was opened again, and never what it is about                                                                                                                                                                   | `inspector.collapse`                                                             | counted     |
| Opening a second Inspector on the same thing              | "Open another Inspector" was chosen in its options. Not opening the thing in the usual way, and never what it is about                                                                                                                                           | `inspector.another`                                                              | counted     |
| Adding a scene                                            | A scene was added, wherever it was put                                                                                                                                                                                                                           | `scene.add`                                                                      | gap         |
| Moving a scene                                            | Its place or its chapter changed, by dragging, “Move to…”, a key or the list “Chapter”. Several at once count once                                                                                                                                               | `scene.move`                                                                     | gap         |
| Writing in a scene                                        | The first change of its text since it was opened. Never how much, or what                                                                                                                                                                                        | `scene.write`                                                                    | gap         |
| Choosing the picture of a scene, or words only            | Another choice was made. Never which one, nor what it shows                                                                                                                                                                                                      | `scene.picture`                                                                  | gap         |
| Naming or removing a picture of a scene, a tag or an idea | A name was kept, or a picture was removed. Never which one, its name, nor what it shows                                                                                                                                                                          | `picture.name`, `picture.remove`                                                 | gap         |
| Keeping or discarding a new picture                       | A picture that was made was kept or discarded. Only a trial build has it so far, and that reports nothing. Never what was asked for or shown, nor which service made it                                                                                          | `picture.keep`, `picture.discard`                                                | gap         |
| Deleting a scene                                          | It was deleted. Several at once count once                                                                                                                                                                                                                       | `scene.delete`                                                                   | gap         |
| Stamps                                                    | A stamp was put on or taken off, in the window, with a click on a scene, in a menu or with a double click. Several scenes at once count once, and so does clearing all. Never which stamp, since authors make and name their own. Not when one is only picked up | `stamp.use`                                                                      | counted     |
| Colours of scenes, chapters, ideas, notes and tags        | A colour was chosen, or taken away. What was coloured is one of five fixed words. Never which colour                                                                                                                                                             | `color.use`, with the kind of thing                                              | gap         |
| Filtering scenes by a tag, a colour or a stamp            | A filter was put on. Never which tag, colour or stamp                                                                                                                                                                                                            | `filter.tag`, `filter.color`, `filter.stamp`                                     | gap         |
| Selecting scenes                                          | –                                                                                                                                                                                                                                                                | None. It is a step towards something else, and would be close to counting clicks | not counted |
| The scene menu                                            | The chosen item is what counts                                                                                                                                                                                                                                   | The counter of the item                                                          | joined      |

### Chapters

| What an author can do             | What is one use                                                                       | Counter          | State |
| --------------------------------- | ------------------------------------------------------------------------------------- | ---------------- | ----- |
| Adding a chapter or splitting one | There is one more chapter, in the book or outside it                                  | `chapter.add`    | gap   |
| Moving a chapter                  | Its place changed, by dragging or with the menu. Placing and unplacing count here too | `chapter.move`   | gap   |
| Changing a chapter                | Its title was changed and saved. Never what                                           | `chapter.edit`   | gap   |
| Opening the Chapter Inspector     | It opened. Not when it was open already                                               | `chapter.open`   | gap   |
| Deleting a chapter                | It was deleted                                                                        | `chapter.delete` | gap   |

### Setup

| What an author can do                                  | What is one use                                        | Counter                                                                                                                                | State       |
| ------------------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Writing the title or the synopsis                      | The first change since the view was opened. Never what | `story.write`                                                                                                                          | gap         |
| Changing between a novel and a play                    | The other one was chosen                               | `story.kind`, with the kind                                                                                                            | gap         |
| Reading numbers, long chapters and frequent characters | –                                                      | None. They are there without being asked for, so that they are used can’t be seen. Opening a character from there counts as `tag.open` | not counted |

### Wheel

| What an author can do                         | What is one use                                                                                                                                                                                                             | Counter                                                      | State       |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------- |
| One wheel or one for each chapter             | The other layout was chosen                                                                                                                                                                                                 | `wheel.layout`, with the layout                              | gap         |
| Scene size, and chapters in lines or rings    | Another choice was made                                                                                                                                                                                                     | `wheel.options`                                              | gap         |
| Turning the wheel                             | A turn ended, by dragging, the sliders or “Scene to the top”. Not each step of it                                                                                                                                           | `wheel.turn`                                                 | gap         |
| Turning both rings together                   | A drag of a ring with Shift ended and had turned them. Not a drag that was called off, not each step of it, and not the corners beside the wheel, which always turn both. Counted since the first version of 1 January 2027 | `wheel.both`                                                 | counted     |
| Hiding the rotation controls                  | They were hidden, or shown again in the settings. Counted since the first version of 1 January 2027                                                                                                                         | `wheel.controls`                                             | counted     |
| Reading the details of a scene                | They were pinned. What shows while the pointer is over a scene is no deliberate use                                                                                                                                         | `wheel.details`                                              | gap         |
| Choosing story structure guidance             | A guide was chosen. Which one is a fixed name of the app                                                                                                                                                                    | `guidance.choose`, with the name of the guide                | gap         |
| Reading about a stage or a concept of a guide | Its note opened                                                                                                                                                                                                             | `guidance.read`, with the name of the guide                  | gap         |
| Following a link to an article                | –                                                                                                                                                                                                                           | None. The site that opens sees the visit, and Plotty needn’t | not counted |

### Scenes view

| What an author can do                       | What is one use           | Counter                                              | State       |
| ------------------------------------------- | ------------------------- | ---------------------------------------------------- | ----------- |
| Overview, Cards, List and Storyboard        | Another layout was chosen | `scenes.layout`, with the layout                     | gap         |
| Folding, unfolding and jumping to a chapter | –                         | None. It is moving about in the page, like scrolling | not counted |

### Ideas

| What an author can do                             | What is one use                                                                                     | Counter                                                        | State   |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------- |
| Adding an idea                                    | An idea was added in Ideas, also as one that is linked to another                                   | `idea.add`                                                     | gap     |
| Writing many ideas against the clock              | A round was started                                                                                 | `idea.burst`                                                   | gap     |
| Free board and grid                               | The other layout was chosen                                                                         | `idea.layout`, with the layout                                 | gap     |
| Tidy, shuffle and pair                            | The cards were arranged                                                                             | `idea.arrange`                                                 | gap     |
| Opening the Idea Inspector                        | It opened, or came to another idea that the author chose. Not when it was open already              | `idea.open`                                                    | gap     |
| Linking ideas                                     | A link was made. Never its words                                                                    | `idea.link`                                                    | gap     |
| Linking an idea to a scene, a chapter or the book | A direct link was made to an idea that was there, from either side. Never which                     | `idea.belong.scene`, `idea.belong.chapter`, `idea.belong.book` | counted |
| Unlinking an idea from a scene or chapter         | A direct link was ended, from either side. Not when Undo or deleting something does it. Never which | `idea.unlink`                                                  | counted |
| Merging ideas                                     | They were merged                                                                                    | `idea.merge`                                                   | gap     |
| Promoting an idea                                 | It became a tag, a scene, or part of a scene, which are three fixed words                           | `idea.promote`, with what it became                            | gap     |
| Resolving an idea                                 | It was resolved or reopened, anywhere                                                               | `idea.resolve`, with which of the two                          | gap     |
| Drawing a sketch                                  | The first stroke since the Inspector was opened. Never the drawing or its size                      | `idea.sketch`                                                  | gap     |

### Threads and Intensity

| What an author can do                                       | What is one use                                                                                        | Counter                                   | State   |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------- | ------- |
| Swimlanes and Encounters                                    | The author switched to the other one. Not when Threads opens with it                                   | `threads.swimlanes`, `threads.encounters` | counted |
| Choosing the kind of tags, which tags show, and their order | The choice changed. Never which tags                                                                   | `threads.choose`                          | gap     |
| Graph and table in Intensity                                | The other layout was chosen                                                                            | `intensity.layout`, with the layout       | gap     |
| Setting an intensity                                        | It changed, by dragging a point, a key or a field, in any view. One drag counts once. Never the number | `tag.intensity`                           | gap     |

### Text and writing

| What an author can do                                      | What is one use                                                                                                    | Counter                                                                         | State       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ----------- |
| Reading the text of the story                              | –                                                                                                                  | `view.text` says so already                                                     | joined      |
| The contents beside the text                               | They were opened                                                                                                   | `text.contents`                                                                 | gap         |
| Showing or hiding the précis and the notes, and Prose only | One of the three choices changed                                                                                   | `text.show`, with the choice, one of three fixed words                          | gap         |
| Reading only the scenes of a tag                           | It was started. Never the tag                                                                                      | `text.follow`                                                                   | gap         |
| Making text bold, a heading or a list, and the like        | –                                                                                                                  | None. A counter for each button would be close to following what someone writes | not counted |
| Moving words out of a main text                            | They were moved. Never how many, or which                                                                          | `text.move`, with the place, one of five fixed words                            | gap         |
| Adding a note on a passage                                 | A note was added                                                                                                   | `note.add`                                                                      | gap         |
| Linking an idea to a passage                               | An idea that was there became the note on selected words. Not when the note is new. Never which, or the words      | `note.link`                                                                     | counted     |
| Unlinking an idea from a passage                           | The link was ended, in the note or in the Idea Inspector. Not when Undo or deleting something does it. Never which | `note.unlink`                                                                   | counted     |
| Letting the margin notes float as one list                 | They were taken out of the margin. Not when they go back                                                           | `notes.float`                                                                   | counted     |
| Opening one margin note in a window of its own             | It was detached. Not when the author goes to its window again, or puts it back                                     | `note.detach`                                                                   | counted     |
| Checking a source                                          | A note was made a source, or its changed passage was marked as checked. Never the words                            | `note.source`                                                                   | gap         |
| Suggested tags, and names that were found in the text      | A tag was put on a scene from there. It counts here, and not also as `tag.link`                                    | `tag.suggested`                                                                 | gap         |

### Tags

| What an author can do                       | What is one use                                                                                               | Counter                  | State   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------ | ------- |
| Making a tag                                | It was made, in any view. Which type is one of the fixed types                                                | `tag.add`, with the type | gap     |
| Showing the tags of one type in the library | A type was chosen while those of all types showed. Going on to another type is the same use. Never which type | `tags.type`              | counted |
| Opening a tag                               | Its Inspector opened, or came forward                                                                         | `tag.open`               | gap     |
| Putting a tag on a scene, or taking it off  | It was put on or taken off. Several scenes at once count once                                                 | `tag.link`               | gap     |
| Changing a tag                              | The first change since it was opened. Never what                                                              | `tag.edit`               | gap     |
| Merging tags                                | They were merged. Never which or how many                                                                     | `tag.merge`              | gap     |
| Deleting a tag                              | It was deleted                                                                                                | `tag.delete`             | gap     |

### Notes and other windows

| What an author can do                                                          | What is one use                                                                                                                                                                                                                               | Counter                        | State       |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ----------- |
| Jotter                                                                         | It was opened, or went to other notes. Not when it opens by itself with the page                                                                                                                                                              | `jotter.open`                  | gap         |
| Adding a note to a scene, a chapter, the book or a tag                         | A new note was saved, in the Jotter, on the card of a scene, or with "Add note…" in a menu or an Inspector. Never to which of these. Not when it was cancelled or had no words. Never what. Counted since the first version of 1 January 2027 | `jotter.add`                   | counted     |
| Reading all notes                                                              | The list was opened from the search                                                                                                                                                                                                           | `notes.list`                   | gap         |
| Windows of Stamps and Colours                                                  | What was done in them counts                                                                                                                                                                                                                  | `stamp.use` and `color.use`    | joined      |
| Moving, docking and resizing windows, and folding those that aren’t Inspectors | –                                                                                                                                                                                                                                             | None. It is arranging the page | not counted |

### Settings and help

| What an author can do                        | What is one use                                                                                                                                | Counter                                                                                                                               | State       |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Choosing a skin                              | Another one was chosen. Its name is a fixed one of the app                                                                                     | `settings.skin`, with the name of the skin                                                                                            | gap         |
| Themed pointers                              | The switch was changed                                                                                                                         | `settings.pointers`                                                                                                                   | gap         |
| Choosing where Inspectors open, and how many | "Dock new Inspectors" or "Allow several Inspectors" was changed, or another side was chosen. Not restoring the defaults, and never which it is | `settings.inspectors`                                                                                                                 | counted     |
| Turning the reminder to save on or off       | The switch was changed. Never which way                                                                                                        | `settings.reminder`                                                                                                                   | counted     |
| Guided tours                                 | A tour was finished, or skipped. Turning them off or starting them again counts too. All four are fixed words                                  | `tour.end`, `tour.switch`                                                                                                             | gap         |
| The welcome                                  | –                                                                                                                                              | None. It comes once, before the author can have agreed                                                                                | not counted |
| Agreeing to diagnostics, or taking that back | –                                                                                                                                              | None. Before agreeing nothing may be sent, and after taking it back neither. So this can’t be counted, whatever the number would tell | not counted |
| Technical details of an error                | They were opened, or copied                                                                                                                    | None. They show only when something failed, and that is noted already                                                                 | not counted |
| Reporting a bug                              | A report was sent, after its preview                                                                                                           | None. The report itself is in Sentry, and can be counted there                                                                        | not counted |
| The link to the source code                  | –                                                                                                                                              | None, as for every link that leaves Plotty                                                                                            | not counted |
| The links to the forms on GitHub             | –                                                                                                                                              | None, as for every link that leaves Plotty. What was sent is public there                                                             | not counted |

## Counted twice

These would be counted twice if each place had a counter of its own:

- A command in the search is also in the menu or on a tab. Only the command counts.
- A scene opens from seven views and from a note, and `scene.open` counts all of them, also with the [lightbulb](spec/ideas.md#the-lightbulb) or "Linked ideas" in the menu. Opening one from the search is one act too. It counts as `search.open` alone.
- Moving a scene is in the Wheel, Scenes, Text and the Scene Inspector, and setting an intensity in four places. They have one counter each, where the story is changed.
- The tag library opens as the view Tags and as a window over other views. `view.tags` counts the view. Selecting a tag there is no use, and `tag.open` counts its Inspector wherever it is opened from.

## Tickets for the gaps

Each can be built by itself, as [uses.ts](../src/reports/uses.ts) only needs their names. The first one tells the most.

1. **Count what authors make:** `scene.add`, `scene.move`, `scene.write`, `scene.picture`, `scene.delete`, the five of chapters, `idea.add`, `tag.add`, `tag.link`, `note.add`, `note.source`, `story.write`, `edit.undo` and `edit.redo`.
2. **Count how stories begin and are kept:** all under [Stories and files](#stories-and-files) that is a gap.
3. **Count the choices of each view:** the layouts and options of the Wheel, Scenes, Ideas, Threads and Intensity, `wheel.turn`, `wheel.details`, reading a stage, the contents of Text, `text.follow`, filters, chosen chapters and guidance.
4. **Count tools and settings:** search, Colours, the Jotter, all notes, the rest of Ideas and Tags, skins, pointers and tours.

## How the list was made

From the lists of actions in [doc/accessibility](accessibility/index.md), the [commands of the search](../src/frame/commands.ts), the menus, and the pages of the [specification](spec/index.md) for each view. The trial views are left out, since no author has them. What is only in tickets, such as [notes that all become ideas](https://github.com/trebizondoculpepper/plotty2/issues/623), gets its row when it is built. Unplaced chapters on the wheel have none of their own: adding, moving and opening them count like those of any chapter.
