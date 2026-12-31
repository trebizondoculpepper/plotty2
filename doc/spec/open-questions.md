# Open questions

What is still to be decided, what is for later, what was inferred, and how this differs from the prototype.

## Still open

Nobody has decided these. Ask the owner before building the parts that depend on them.

1. **Setup and Payoff.** They are kinds of tag. Are a setup and its payoff joined in some way, so that the app can tell when a setup is never paid off?
2. **The warning about a tag that never matters.** Where does it show? Can the author dismiss it?
3. **Tagging by names.** [Names in a text](writing-text.md#names-in-the-text) tag the scene by themselves, with an intensity of 1. This is on trial. Is it a help, and is 1 right for a name that is only mentioned?
4. **Only the scenes of a tag.** [That](tags.md#following-a-tag-through-the-story) works in Text, with one tag. Should other views do it too? Can it take several tags at once?
5. **Links between ideas.** They are plain lines with a label for now. What do authors miss after trying them: [an explanation, a direction, kinds of links, or links between what the ideas became](ideas.md#linking-ideas)?
6. **Editing a story file by hand.** A [story file](story-file.md) can be read and changed in an editor. Does the author want to do that? Then comments might have to be kept when the app saves.
7. **Writing with an AI.** Does it happen in the app, or outside it with the exported Markdown? Writing in the app would send the story to a service, while today [no story is sent anywhere](common-rules.md#reports).
8. **[Templates](templates.md).** The owner chose nine structures and six genres.
   - Does a genre also bring tags to begin with, such as "Clue" and "Red herring" for a murder mystery? This is a suggestion.
   - Are the beats of the genres right? They are in the app for authors to try. They are put together from several sources, and those of body horror follow one film.
   - Save the Cat, Story Circle and others are methods with names that belong to other people. The names, and the use of their beats, need checking before the app has them.
   - Decided: the [guide](wheel.md#guidance) in the hub follows the template (#217), as [Templates](templates.md#the-guide-at-first) says. The designer has settled the guides of the six genres and Cinderella (#314), as suggestions for a new story. They change no story that exists.
   - Do the two templates for plays also set the [kind of story](story-model.md#kind-of-story) to a play?
9. **The [kind of story](story-model.md#kind-of-story).** The owner chose Novel and Play for now. Do lengths, such as those of a novella or a short story, come later as targets or presets? How does the kind guide writing?
10. **[Settings](page-frame.md#settings).** The page [Story](story-page.md) holds the kind of story, and System settings the skin. What else belongs in each? New story, Load story, Save story and System settings are in a menu now. Which other buttons move from the top, and does Set up become a part of System settings?
11. **[Skins](appearance.md#skins).** Which come first, and what does each look like? Do Paper and Neon keep the same layout as each other?
12. **Writing in the [Text](text.md) view.** Decided: the author [writes in the page itself](text.md#writing) (#594).
13. **The overall band in [Intensity](intensity.md#overall).** The owner wants one single graph with a line for each tag. Is a sum of all lines still useful below it? It is hidden at first.
14. **[Components to reuse](how-it-is-built.md#recommended).** The owner agreed to TypeScript with contracts, and asked for popular, well-designed components. The tools and components on that page are recommendations. Are they right?
15. **Selecting several scenes by touch.** `Cmd`, `Shift` and the arrow keys need a keyboard. How does one do it with a finger alone? It could be an item in the menu of a scene.

## Later ideas

These are for a future version. Don't design or build them now.

- **Judging loose ends.** The app could tell a thread that is finished from one that just disappears, perhaps with a mark that the author sets. The owner sees this as a system to design later, because an early end can be right: a character can die in an early scene. Nor is a death the end, because a dead character [can return](threads.md#presence-not-life) or go on shaping the story. The simple warning about a [gun that never fires](story-model.md#a-gun-that-never-fires) is part of the app now.
- **Count.** The prototype has a view for words. It sets a word goal for the book, shares it out over the scenes that aren't written yet, lets each scene have a target of its own, and draws a chart of how the words add up against an even pace. The owner took it out for now. Plain word counts stay.
- **Book and parts.** The prototype has a view with the chapters as cards and without their scenes. The cards can be dragged into another order, and grouped into named parts, such as "Part One", which have notes of their own. The owner took the view out for now. Chapters are moved in [Scenes](scenes.md#moving-chapters) instead. That parts go with it is a reading of this, and still to be confirmed.
- **Find & replace.** The author could change a word across the whole story, such as when a character gets a new name. The prototype has this, and it covers titles, texts, notes and the names of tags. The owner called it a neat idea for the future.
- **Saving a story as a structure.** An author could save a story of their own as a [template](templates.md), and start other stories from it. The owner likes the idea, and wants the basic version to save and load stories only.

## Differences from the prototype

The owner asked for these:

- **The app is called Plotty.** The prototype's page says Story Shape.
- **Tags** have an icon, a description, and an intensity and a role in each scene. There is a warning for what never matters, Intensity plots any tags, and one tag can be followed. In the prototype a tag was only on a scene or not.
- **There is no Book view,** and chapters aren't grouped into parts, [for now](#later-ideas).
- **There is no Count view,** and there are no word goals or targets, [for now](#later-ideas).
- **A new story starts from a [template](templates.md).** The prototype offered its seven starter scenes or an empty story, behind a button "Start Over".
- **[Text](text.md) is one continuous column.** The prototype had a list of scenes beside a page for one of them.
- **[Intensity](intensity.md) is one plain graph.** The prototype drew each thread as a small graph of its own, in the manner of sheet music, and could play it. The owner dropped all of that.
- **A note on a passage is an [idea](writing-text.md#a-note-on-a-passage-becomes-an-idea).** In the prototype it was a thing of its own, could have a tag, and was only possible in the main text.
- **Names of tags** are looked for in the précis first. The prototype only searched the main text.
- **A new chapter starts empty.** In the prototype it got seven starter scenes.
- **There is no Find & replace,** [for now](#later-ideas).
- **A thread is a [view of a tag over time](threads.md).** In the prototype, threads were separate from tags, with an intensity in each scene and a mark for resolved ones, and their Start and End could end up the wrong way round.
- **Ideas** can become tags, and stay linked to what they became. In the prototype they could only become scenes, or be added to one, and nothing joined the two afterwards. Ideas can also be linked to each other, with labels.
- **A formal data structure** is the record, saved as [TypeScript without logic](story-file.md), and the Markdown is an outline made from it. In the prototype, one file in the style of Markdown was both.
- **Stories saved by the prototype,** or by the version built from it, don't open in the new app. Characters, themes and labels from an earlier way of tagging, which only came from such files, are gone.
- **What is about the story and System settings** are two separate places, a page and a window. In the prototype the look had buttons at the top.
- **Skins** can be added, and can differ radically, also in fonts and sizes. The prototype had two fixed looks, Paper and Neon.
- **The kind of story** is a setting, which decides words such as "act" or "chapter". The prototype always said "chapter".
- **Unplaced scenes** have a column of their own in Overview. In the prototype they were in a part of each chapter's column.

### Faults that aren't repeated

- Start Over and clearing threads said that they couldn't be undone. They can.
- Encounters drew scenes in an old order after chapters were moved.
- Ideas could end up out of reach in a narrower window.

### Smaller differences

Here the prototype does something surprising, and this specification has a safer or clearer behaviour. The owner hasn't confirmed them one by one.

| Subject                                       | In the prototype                        | Here                             |
| --------------------------------------------- | --------------------------------------- | -------------------------------- |
| Keys for scenes while typing                  | They sometimes delete scenes            | They never work while typing     |
| The `Delete` key                              | Deletes without a word                  | Deletes, with a message and Undo |
| Right-click menu on the wheel                 | Promised in the help, but missing       | Open, Unplace and Delete         |
| A hidden outer track                          | Still takes clicks                      | Takes none                       |
| Merging tags                                  | Happens at once                         | Needs a second click             |
| Threads and Tags with chapters chosen         | Show the whole story without saying so  | Show the whole story and say so  |
| Folded chapters in Cards                      | Forgotten                               | Remembered on this device        |
| Typing a word count for a scene that has text | Possible, but the next edit replaces it | Not possible                     |

These were added, because everything must work without a mouse:

- Moving chapters in Scenes, and turning ideas into scenes, from the keyboard.
- Changing a point in Intensity with keys.
- Dragging by touch on every device.
- Matching a section to a scene from a menu on the wheel.

## Inferred

Nobody has confirmed these:

- For the [outline in Markdown](data-and-markdown.md#what-it-shows): that a chapter without scenes keeps its heading, that Jotter notes are those on the book, the chapters and the scenes, the labels "Notes", "Text" and "Tags", and that a tag without a description isn't explained at the end.
- For [filters by colour](common-rules.md#by-colour): that a filter of chapters fades only their tabs, that the library and All notes leave out what doesn't match, one colour at a time, and that only labels are offered, not other colours from older files.
- For [names in a text](writing-text.md#names-in-the-text): that a name waits until the author has gone on, that suggestions start at the second letter and that none is chosen at first, `Alt`+`Return`, the lines and the "?", and the button "Names". The owner decided what tags a scene, what never does, and that an ambiguous name is for the author to choose.
- Which 32 [labels](appearance.md#labels) there are, that they are all light, and that an [older colour of a tag](appearance.md#tags) counts as chosen by the author unless it is one of the six that new tags take. The owner decided that there are 32 named colours, the same for everything.
- For the [types of tags](story-model.md#types-of-tags): which icon and which of the named colours each has, that the app keeps the word type for what the tickets call a kind, that an idea of the type Event becomes Unknown, that a tag can be without an icon, and that a file with an older type opens with that tag as Unknown. The owner decided on the eleven types, what they mean, that authors can't change the list, and how icons and colours are inherited.
- That changes [merge by themselves](how-it-is-built.md#what-must-change-in-the-new-repository) once every test has passed, and that `main` takes in only branches that are up to date. The owner said that the app is to be developed autonomously, with tickets, branches, worktrees and several agents at the same time, and that it is published on every merge to main.
- The [build order](build-order.md), apart from the three things that the owner fixed.
- That scenes which move together follow each other in [story order](story-model.md#moving-a-scene), and that a step across the end of a chapter also passes the first scene of the next. The owner decided that a story starts from a template, that beats can be split and inserted, that they needn't line up after one is deleted, that the author decides where each goes, that one circle is the entire book, and later that all scenes on it are equally wide.
- How [templates](templates.md) work: the prompts, that beats share the circle equally at first, that only the two plays have several chapters, their icons, and that the story doesn't remember its template. The owner chose the nine structures and the six genres, and wants to lean into the anatomy of stories.
- How [following a tag](tags.md#following-a-tag-through-the-story) works: that it is read in Text, that scenes without any text are listed too, that the contents list the same scenes, and that it isn't remembered.
- On the [New story screen](starting-a-story.md#the-new-story-screen): that it takes the place of Start Over and shows when the browser has no story, that a chosen card shows its beats, and that loading is offered there too. The owner asked for a tentative name, and then a choice of structures with a title, a description, a link and an icon.
- How the browser [remembers the story](page-frame.md#coming-back): that every change is kept, that each story has a copy of its own and not one for each title, so that no story replaces another, what happens with a damaged copy and with two tabs, which story comes back, and where older copies are listed. The owner decided that a refresh brings the story back by itself. The prototype asked first, in a banner.
- That no scene on the wheel is narrower than [a quarter of its equal width](wheel.md#scene-size) when words are shown. The designer wants to try it out.
- What comes back [with a story](page-frame.md#coming-back) besides its view: the tag filter, but not the scroll position, the selection, dimming by stamp, picked-out tags or chosen chapters.
- The details of the ["Unplaced" column](scenes.md#overview): one for the whole story, last, always in sight, and folded at first in a narrow window.
- That the arrow keys [select scenes](common-rules.md#clicking-and-selecting) in every view, and that `Shift` with them makes a range.
- How [dragging](common-rules.md#dragging) works in every view: 6 pixels, that a selected scene takes the others along, what shows during a drag, and what a screen reader says.
- In the [menu](page-frame.md#menu): the order of its items, that "Colour" in the chapter bar and in Ideas takes the place of the button at the top, and the words "Nothing is filtered now."
- In the [chapter bar](page-frame.md#chapter-bar): that unplaced scenes show whichever chapters are chosen, and the buttons for the chosen chapter that serve touch and the keys.
- That typing never makes a list or a format by itself, such as after "1. " or `**`. Only the tools and their keys do.
- The details of [promoting an idea](ideas.md#promoting-an-idea): what is copied, that events become Unknown tags, where the link shows and how it is saved. The owner decided that an idea can be promoted into a scene or a tag from its right-click menu, that it keeps the link, and that other targets may follow.
- On the [ideas board](ideas.md#the-board): how far it zooms, that the map stands beside it, that a card moves with the arrow keys, and "Select several" for touch.
- How [links between ideas](ideas.md#linking-ideas) are made, changed and shown, where the card of a new linked idea lands, that two ideas have one link at most, that cards lie over the lines, and what merging, retiring and deleting do to links. The owner decided that a new idea can be made from any card, that two cards can be joined by a plain line with an optional label, and that the rest waits for what authors say.
- That every feature works in every skin. The owner decided only that skins can be radically different, and that things needn't stay in the same place.
- The word "skin". The owner said that the appearance should be skinnable, and apart from the themes of a story.
- That changing the [kind of story](story-model.md#kind-of-story) leaves the author's own words alone, that "Chapter 1" of a blank story becomes "Act 1", and that a single chapter with that title has no heading in Text.
- The details of the [story file](story-file.md): one definition for each thing, the names of types and fields, the ending `.story.ts`, that the app reads a file without running it, that a file with anything besides definitions is refused, and what happens with each kind of mistake. The owner decided that it is TypeScript and holds no logic.
- The names "Load story", "Save story" and "Export Markdown", and the messages about saving. The prototype said "Import .md" and "Export .md".
- How [Threads](threads.md) works for tags: the names Introduced, Step and Last seen, the choice of tags that Threads and Intensity share, that a tag linked later joins it, that picking out a tag ticks it, that the threads are ordered as one list and not by type, the words about how long a tag has been gone, that unplaced scenes don't count for that, and that notes and the window went from threads to tags. The owner decided that a thread is a view of a tag over time, and that it is there to see the timeline of anything in the story.
- That a tag which falls to zero after it has mattered gets no warning.
- On the [wheel](wheel.md#parts-of-the-wheel): that the stages stand in the middle of their sections, that unplaced scenes always stand in story order from the top, and that the arrow keys go on from the ring to the track.
- In [Encounters](threads.md#encounters): that titles of chapters and scenes stand above the columns, that lines keep to their own level between scenes, and that a dot moves aside from the line of a tag that its scene doesn't have.
- That clicking a scene in the [window of a tag](threads.md#the-window-of-a-tag) opens the Scene Inspector.
- That a finger drags a point of [Intensity](intensity.md#changing-points) only once it is selected.
- For [turning](wheel.md#turning) the wheel: the button "Scene to the top", that a sideways swipe takes the top of the wheel along with the fingers, and that the first 10° of a twist don't count.
- On the wheels [by chapter](wheel.md#by-chapter): that the unplaced scenes stand above the wheels, that all wheels have one selection, and the "✎" beside the title.
- That a finger drags a scene on the [wheel](wheel.md#dragging-scenes) only once it is selected.
- That a scene which the [tag filter](shared-windows.md#tag-filter) fades is clear again while the pointer or the keyboard is on it, as a faded [thread](threads.md) is.
- That a chapter which is [split off](scenes.md#splitting-a-chapter) is named "New chapter", and that a chapter can't be split at its first scene.
- That [Cards](scenes.md#a-card) has no selection and no menu, that a précis there is opened for writing with a click, and that a card has a list of chapters instead of the words "Placed" and "Unplaced".
- How [Text](text.md) works: unplaced scenes left out, a bar that slides away, and the contents, which come from the prototype's list and start hidden. The owner said that Text is a text-centred view of the same content, one scene after another, that looks continuous and is as close as possible to reading a book. Since #594 it is also the page to write on. Also that the bar says how many scenes are unplaced.
- Moving chapters by their headings in [Scenes](scenes.md#moving-chapters).
- That the menu in the Scene Inspector names the chapters, since a scene is placed by putting it in one, that opening the window puts the cursor in the title, and that closing it goes back to the scene.
- That the main text is folded in the Scene Inspector while it is empty, and how that looks. The owner said that a scene has a title, tags and a précis, and that its main text can be written too.
- How [Intensity](intensity.md) works in detail: that one kind shows at a time, that all lines share the same axes with zero in the middle, that each line is named on the graph in the colour of its tag, that lines can be hidden or picked out, that a line goes on dotted to the end of the story after the last scene with the tag, and the "+" on a dotted line. The owner decided on one single graph for a kind of tag, and on a dotted line where the intensity is assumed to stay the same.
- That what was called the strength of a tag is the same number as its intensity, so that there is one word for it.
- In the [contents](text.md#the-contents) of Text: that the unplaced scenes are a group of their own, that `Cmd`+arrow keys move a scene there, and that on a phone the list lies over the text.
- That several cards dropped on "Turn into scenes" each become a scene, that the tag an idea became opens over Ideas, and that the menu is only on cards on the board, not on retired ideas.
- In the [Sketch panel](ideas.md#sketch-panel): that the width of a stroke goes by its average pressure, that dragging a card doesn't open the panel, and that in merged sketches a later eraser takes away from the earlier ones too.
- In the [Jotter](finding.md#jotter): what the Chapter tab shows for an unplaced scene.
- How [stamps](shared-windows.md#stamps) work in detail: that Aa can be without words, that a click with other words replaces the old ones, that `Return` on a scene stamps it, that dimming goes on after the window closes, and that stamps stand between the hub and the title on the wheel.
- In the [Colours window](shared-windows.md#colours): what it says when no words are selected, that a tick shows only when everything selected has the same colour, that a chapter without a colour has a square with a line across, and that a dark colour from a file is [shown paler](appearance.md#quarters) than it is saved.
- In [All notes](finding.md#all-notes): that the tags of a note are those of its idea, since a note no longer has a tag of its own.
- How a [note on a passage](writing-text.md#a-note-on-a-passage-becomes-an-idea) works: that it is possible in the précis too, that the idea stays, linked to the scene, when the passage goes, that a note without words is known by its passage everywhere, and that such an idea keeps the passage as its words when the scene is deleted. The owner decided that a note becomes an idea, which can be elaborated on and linked.
- Where the role of a link shows and is changed, that it can be any words, and that the field suggests roles already used in the story. The owner decided that it is one optional piece of free text for each link.
- How icons, descriptions and intensities are saved, and where an intensity can be changed.
- The limits for speed and size in [Rules for every view](common-rules.md#speed-and-safety).
- That `Escape` closes one thing at a time.
- How to show story colours in [Neon](appearance.md#story-colours-in-neon): 16% lightness for the card and 64% for its outline, at least 68% for coloured words, and highlights as pale as on Paper. The prototype has a rule for changing any colour, which isn't repeated here.
- How [chapters show on the wheel](wheel.md#chapters-on-the-wheel): a band between the ring and the track, how wide a chapter without scenes is, that such chapters share the circle when there are no scenes, and the words beside the pointer. The owner decided that a chapter spans its scenes, that an empty one has a small usable part and no warning, and that the end of one chapter and the start of the next are two different places.
- For the [importance and target](story-model.md#importance-and-target) of a scene: that both show only in the Scene Inspector, that a target of zero isn't the same as none, and the highest target. The owner chose the four steps, and that they are independent of tags and of length.
- That a skin in [System settings](page-frame.md#system-settings) is put on as soon as it is clicked.
- How the [example story](starting-a-story.md#the-example-stories) was taken over from the owner's older file: that a scene without any words was left out, that "Desdamona" is spelled "Desdemona" everywhere, the order of the first scenes in Aftermath, and the words on its card.
- In the [details of a scene](wheel.md#reading-a-scene) on the wheel: that they begin with the title, that they have the colours of the skin and aren't always dark, how long the pointer rests before they show, that the keyboard shows them too, and that "Show details" is in the scene menu.
- For [adding a scene](wheel.md#adding-a-scene) on the wheel: that the "+" is at the inner edge of the ring, that the one on the track always adds at the end, that it always shows in a chapter without scenes and on the track, that the new scene doesn't open at once, and "Add before" in the scene menu, which a finger needs.
- That the scene menu has ["Move to…"](shared-windows.md#scene-menu), since a place inside another chapter could be reached only by dragging or with many steps, and that a message after moving or adding a scene names the scenes beside it.
- That `Escape` cancels a button that has asked for a second click, that a scene of the same title as another gets its chapter and number in the [tag library](tags.md#its-scenes) names, and that the messages of the library are for screen readers only.
- That the arrow keys go on from the scene that has the focus when it isn’t selected, and `Return` opens that one, since a screen reader can move the focus by itself.
- That "✎" beside a tag that is picked out opens its window from the [list of tags](threads.md#the-list-of-tags), since a double-click was the only way there.
- For the [table of intensities](intensity.md#the-table): that it has a column for each tag, that emptying a field is refused and doesn’t take the tag off, and that Intensity opens with the graph each time.
- For [retired ideas](ideas.md#retired): that a note on a passage ends too and keeps the words of the passage, that a merged idea gets the scenes and tags that the originals became, that an unretired card lies beside its old place when that is taken, and that retiring doesn't ask first, because Undo brings everything back. The owner decided that Retired replaces Parked, that retiring ends all links and keeps the contents, and that merging retires the originals.
- For [ideas](ideas.md): that "Move to…" puts a card at the first clear place on one side of another, that ideas with the same words are numbered, and that an idea becomes a tag of its usual type first, whose type is then changed in Tags.
- For [what every view shares](page-frame.md): the words after saving and undoing, that the question before deleting stays as long as its button has the focus, that "Scene actions" stands in the bar of the view, and that `Option` with an arrow key and `Cmd`+`Return` select scenes that aren't side by side.
- For [Text](text.md): that a grip in the contents also asks for a place when it is clicked, "Narrower" and "Wider", that `Option`+`Return` goes from a highlight to its note, and that the lines below names aren't announced while reading, since "Names" says the same in words.
- For [how things fade](common-rules.md#how-things-fade): the owner chose that only what isn’t text fades. That they lose their colour altogether, stamps and coloured words too, and hollow dots in Encounters, are assumptions.
- For [pointers](appearance.md#pointers): that they start on, that they are off with high-contrast colours, that buttons keep the hand of the computer in every skin, and what each one looks like beyond the few words on its ticket.
- For [used ideas and their tags](ideas.md#used-and-unused): that a note on a passage counts as used because it is linked to a scene, that "Show" goes back to All when something leads to a hidden idea, that Tidy up and Shuffle also arrange the hidden ones, that a dashed line shows beside a direct link too, that a scene can be unlinked like a tag, and that "On ideas" on the page of a tag is apart from "From idea".
- For the [rim](wheel.md#turning) of the wheel: that it is a band of its own round the outer track, which makes the rest of the wheel 4% smaller on a page of the same width, that the corners beside it turn the wheel too, and that the scenes on the track don’t turn.
- For the page [Story](story-page.md): that a story still opens on Wheel, that its title also stands as text above every view, that the synopsis is formatted text of its own in the story file, apart from the notes on the whole book, that the outline shows it together with the précis, that the number of words includes unplaced scenes, that only types of tags in use are listed, besides Location and Character, and that the five first ranks of the most frequent characters show, without those in no placed scene, and that no chapter is marked as the largest while there is only one or no scene is placed.
- For [colours in words](common-rules.md#accessibility): that only a colour the author chose is said and not one that comes by itself, that it comes after the place of a scene, and that the tip of a chapter’s tab and of a colour button says it too.
- For [autosave](page-frame.md#what-the-tabs-say): that the dot has the colour of a skin's buttons, which is blue in Paper, that autosave turned off always shows its sign, that "Try again" is there, and that "● Not saved to a file" stays beside the title because it is about files.
- For [Search](finding.md#search): that each text that matches is a result of its own, that a group shows four results under All, that `Return` opens the first result when none was chosen, that a chapter leads to its tab without choosing it, that the words stay after `Escape`, that stamps, prompts, links of ideas and the synopsis are searched too, and that the window All notes stays for its filters, though its button is gone.
- For [guidance](wheel.md#guidance): that one list has both "Off" and the guides, that choosing one can be undone since it is saved in the story, that a guide shows also when the inner circle is hidden, that the first words of the inner circle count as those of the Story Circle and so don’t show while guidance is off, also in older files, that the diagonals and axes stay in either case, and that the Story Circle is offered before its own ticket is done, because the app had its stages already.
- For the [stages of a guide](wheel.md#guidance): that a stage always opens a note in the app, with the page elsewhere as a link in it, and not that page itself. So a tap also gives the explanation, it works offline, and nobody leaves the app by surprise. Also that more than eight stages share a ring, that the note has “Previous stage” and “Next stage”, that the links go to Reedsy, whose pages have a heading for each stage, the words of the two guides, and where Shrek fits the twelve stages.
- For the example [Shrek](starting-a-story.md#the-example-stories): which scenes it has, which stage each stands for, where Donkey first helps as an ally, and how the intensities run. The onion is its icon.
- For [commands](finding.md#commands) in Search: that a setting is opened and not changed, that Commands with nothing typed lists all of them, that Undo and Redo are left out when they can do nothing, and which windows are in the list.
- For [Kenn Adams’s Story Spine](story-page.md#story-structure-guidance): that the labels in the hub are shorter than Adams’s beginnings of sentences, which stand in the notes, that the three consequences are “Because 1” to “Because 3” so that each has a name of its own to say, and that a link goes to a sentence on the page where that has no headings.
- For [Maureen Murdock’s Heroine’s Journey](story-page.md#story-structure-guidance): the short labels, with Murdock’s own terms in the notes, “Emptiness” for her spiritual aridity, the line that it isn’t only for women.
- For [Three-act structure](story-page.md#story-structure-guidance): how the question of a story changes at the end of each act, that Syd Field is named for the three acts, and that boxes in the hub are wider when there are five stages or fewer.
- For [Freytag’s Pyramid](story-page.md#story-structure-guidance): that the note of the last stage explains Freytag’s “catastrophe”, while the stage is called Resolution.
- For [Save the Cat](story-page.md#story-structure-guidance): the owner approved its name. That the names of the beats stay Snyder’s, that how far into a film each beat falls is left out, and that the line saying Plotty isn’t connected with it stands on the page Story.
- For [Dan Wells’s Seven-point structure](story-page.md#story-structure-guidance): that the points stand in the order of the story and not in the order in which Wells plans them.
- For [Kishōtenketsu](story-page.md#story-structure-guidance): that the stages have English names, with the Japanese ones in their notes, and links to a sentence of the page elsewhere, since the four parts have no headings there.
- For [Joseph Campbell’s Monomyth](story-page.md#story-structure-guidance): the short plain names in the hub, with Campbell’s own terms in the notes, that its three parts are named in the note and on the page Story and not in the hub, the tale chosen for each stage, and that the stages were checked against the page linked to and not against the book.
- For the example [Finding Nemo](starting-a-story.md#the-example-stories): which scenes it has, where the three consequences begin and end, that the scenes in the dentist’s tank run beside the chain, and how the intensities run.
- For the example [Baby Boom](starting-a-story.md#the-example-stories): which scene stands for which stage, that Separation and New values lie before the film begins, that Yearning comes both before and after Descent, and how the intensities run.
- For the example [Back to the Future](starting-a-story.md#the-example-stories): where the acts begin and end, which scenes it has, and how the intensities run. Cinderella stays the example of the Story Circle.
- For the example [Julius Caesar](starting-a-story.md#the-example-stories): that the climax is the murder together with Antony’s speech, which scenes it has, that the play is read as the tragedy of Brutus, and how the intensities run. The guide itself is the same for a novel.
- That the [wheel](wheel.md#tools) has no layer of threads any more (#339), so clicking a scene on it picks out none of its tags elsewhere.
- For the example [Groundhog Day](starting-a-story.md#the-example-stories): which scene stands for which beat, that Theme Stated comes late, that no villain is found for Bad Guys Close In, and how the intensities run.
- For the example [The Silence of the Lambs](starting-a-story.md#the-example-stories): that the points follow Clarice, that the Midpoint is where she goes to Lecter without leave, how much the summaries leave unsaid, and how the intensities run.
- For the example [My Neighbor Totoro](starting-a-story.md#the-example-stories): that the Turn is Mei’s disappearance and not the meeting at the bus stop, which scenes it has, and how the intensities run.
- For the example [Star Wars](starting-a-story.md#the-example-stories): which scene stands for which of Campbell’s stages, that Deep love and Rescue are called uncertain, that some stages stand in another order than his, that the guide keeps its examples from myths and folk tales, and how the intensities run.
- For the [Wheel settings](wheel.md#tools): that the gear is called "View options" as in every view while its drawer says whose settings they are, that it has no words beside it, and that the drawer stays open after a choice, so that several can be tried, and that the line about equal widths stands both in it and below the bar, that "Arrangement" comes before "Scene size", and that the unplaced scenes stand beside the gear by chapter.
- For [turning the wheel](wheel.md#turning): that the controls are in two rows, so that they fit in the corner beside the circle, and that in a narrow window they float over the wheel until the page is scrolled to its end.
- For the [title at the top](page-frame.md#menu): that it takes at most 240 pixels, and that the word "Plotty" is only in the title of the browser's tab.
- For the [story file](story-page.md#story-file): the name of that part of Story, and its place just above "Autosave".
- For [Undo and Redo in the menu](page-frame.md#menu): that they come first, with a line below them, that the menu closes after each step, and that skins have no colour of their own for them.
- For the [list of chapters](page-frame.md#chapter-bar): that a click adds or removes a chapter, so that going from one chapter to another takes two, that "All chapters" is ticked while nothing else is, that "+" and the buttons for the chosen chapter stay beside the list for now, and that "×" is gone, since "Delete" is there.
- For the heading of the [Scene Inspector](shared-windows.md#scene-inspector): that a scene without a title has only its place there.
- For the [Chapter Inspector](page-frame.md#chapter-inspector): that the colour can be changed there too; that the heading that shows has only the place and the title, as in the Scene Inspector, while the name for a screen reader has both; and that the headings in Text, Threads and Intensity don't open it.
- For the [menu of a chapter](page-frame.md#chapter-menu): that "⋯" shows it beside the headings, for those who don't know of a right-click; that a single click on a chapter of the wheel does nothing, since a double click opens the Chapter Inspector; and that Text, Threads and Intensity have no menu for chapters.
- For "Story settings" on the title at the top: that the keys, a screen reader and a voice use the tab "Story", which does the same, so that the title is no extra stop for `Tab`; and that the kind of story stands in the heading of the page, not in the title at the top, which has little room.
- For the [colours in a menu](shared-windows.md#colours-in-a-menu): that "Colour…" of an idea still opens the window, since only scenes and chapters were asked for; and that a click on the colour that is on changes nothing there, while in the window it takes the colour away.
- For the [Scene Inspector](shared-windows.md#scene-inspector): that the window, the button above the view, the command in Search and the item of every menu of a scene have this one name; that a double click in Overview no longer goes to the scene in Cards, for which "Detail" is there; that a title in Overview belongs to its card until the cursor is in it, since it fills most of the card; and that a double click on a scene in the contents of Text and in Ideas stays as it is.
- For "Jotter" and "Stamps" in the [scene menu](shared-windows.md#scene-menu): that they are in it in every view that has the menu, that the stamps stand beside the menu like the colours, since six more items would not fit on a phone, and that the names of the stamps stand beside their signs, so that they can be said.
- For the [tools on the wheel](wheel.md#tools): that all four always show, so that none moves when a scene is chosen, that they stand in two rows of two, which fits in the corner beside the circle, and that they are in both layouts.
- For the way to the [guidance](wheel.md#guidance) in the Wheel settings: that it is there in both layouts, though the wheels by chapter show no guide, and that it doesn’t say which guide is chosen, since Story does.
- For the précis in [Encounters](threads.md#encounters): that a long one is cut after ten lines in the pop-up, and that a tap shows none, because it opens the Scene Inspector, where the précis is.
- For the example [Pride and Prejudice](starting-a-story.md#the-example-stories): that it stands beside the other story with the same guide, that its chapters are the three volumes of the novel, and that the guide’s own examples stay with The Silence of the Lambs. Its reading is the map on the ticket #484.
- For the [two layers of a guide](wheel.md#guidance): that the contrasts, such as Order and Chaos, are the concepts of the Story Circle and of no other guide, and what their explanations say, until its own ticket looks at them again; that they are gone while guidance is off, and with them the names of the quarters in the preview of a scene; and that a guide with concepts alone leaves the middle of the hub empty.
- For [dragging chapters on the wheel](wheel.md#chapters-on-the-wheel): that a finger doesn’t drag them but uses the menu, that a chapter can be dropped anywhere over another one and not only on its band, and that nothing lands beside a chapter that the chapter bar hides.
- For the [reports](common-rules.md#reports): that one visit in ten is timed and recorded, and every mistake; that the wheel is an empty box in a recording; and that most messages of mistakes are left out, since they can quote a story.
- For the [guided tours](page-frame.md#guided-tours): that a message applies exactly while what it is about is on the page, and that only those are counted; that “Next” counts as having read a message; that the notes of a scene have a tour of their own; that `Escape` takes the message only when nothing else has the key; and that a tip that was closed before stays away.
- For the [settings of the guided tours](page-frame.md#system-settings): that the welcome doesn’t come where nothing follows it, that “Skip all for this tab” ends it too, and that “Reset guided tours” still brings back the notice about autosave, as “Reset tips” did.
- For [selecting scenes in Threads](threads.md#selecting-scenes): that a scene is selected in all its lanes at once; that the arrow keys and `Shift` go by the lane; that the selection stays when the layout changes; and that `Delete`, `U` and `Cmd` with the arrow keys work here as in Scenes.
- For [copies that open only in part](page-frame.md#coming-back): that “Continue with recovered story” keeps a new copy at once, and that a damaged copy of only this tab is set aside until the tab closes.
- For the [example stories](starting-a-story.md#the-example-stories): which colour each character has. The deeper labels were chosen because their lines are easiest to tell apart.
- For the drawer of the [Inspectors](common-rules.md#inspectors): that `Escape` and × ask before unsaved changes go, while “Cancel” gives them up at once; that a click beside it closes it when nothing is unsaved; its width; and that it doesn’t slide in.
- For the [kinds of tags in Swimlanes](threads.md#the-list-of-tags): that the choice ends with the view and when a tag is added, and that kinds without tags are in the list.
- For the [switch for reports](common-rules.md#reports): that a page on which it was turned off stays silent until it is opened again, and that it starts off for everybody, also for those who used Plotty while it reported by itself.
- For [unplaced chapters](story-model.md#chapters): that the scenes without a chapter in a file are the shared unplaced chapter, so that old files open as they are and the format keeps its number; that this chapter comes after the author's own unplaced ones; that unplaced chapters are counted by themselves; that they show whichever chapters are chosen, like all that is unplaced; and that the last chapter that leaves the book leaves an empty one behind.
- For [places on the outer track](wheel.md#where-scenes-go): that they turn with the story, although the track stood still before; that lists keep their own order, whatever the angles; that the menu of a scene adds one at the angle of that scene, for whoever has no pointer; that dropping a scene over a loose one puts it there and pushes that one aside, while over one of an unplaced chapter it joins that chapter; and that a scene without a place in the file is no mistake.
- For the [grip of a scene on the wheel](wheel.md#dragging-scenes): where it is, that it lies over the end of a long title while it shows, that selected scenes show it with a mouse too, and that "Unplace" on the wheel leaves a scene beside the part of the story where it was, so that the keys can choose a point of the track as well.
- For [writing in Text](text.md#writing): that a scene without a précis has no empty place for it; that a double-click in the text marks a word, and on the title opens the Scene Inspector; that the ornament between scenes is gone, since titles part them; and that chapters without scenes show.
- For the [names of what is selected](page-frame.md#the-bar-of-the-view): that one row which scrolls is better than one that grows, that one button colours them all in place of a dot for each, and that chosen chapters aren’t listed there, since the list of chapters marks them.
- For ["View options"](common-rules.md#settings-and-views): that the switches of Scenes, Ideas, Threads and Intensity stay in sight, because an author uses them again and again and the gear would add two steps to each, so that only the Wheel has a gear until Text gets its own choices.
- For [pictures](story-model.md#pictures): that a chapter can have them too, that a picture goes with what it shows, that merging ideas leaves them with the originals, that the newest one is left out of a copy first, and that the Markdown export doesn't mention them.
- For the [notice about autosave](page-frame.md#autosave): that choosing a place in System settings answers it as "Got it" does, since the author then knows about it, and that it comes back after a refresh when nobody answered it.
- For [where copies are kept](page-frame.md#where-copies-are-kept): that "Delete autosaved copies" moves with the choice, since it deletes the copies of every story, and that Story keeps a button to it beside the state of its own copy.
- For [what an idea belongs to](ideas.md#belonging-to-a-scene-or-chapter): that a direct link makes an idea "Used", that retiring keeps these links although it still ends the others, and that merging hands them to the new idea.
- For [History](page-frame.md#history): that it goes when the copy of its story goes, so that nothing is left of a story that was deleted; that a story which was recovered from a damaged copy starts a new list, like its new copy; and that handing a file to the browser counts as done, since a page can't know whether it arrived.
- For the [notes in the margin of Text](text.md#notes-in-the-margin): that the précis is written there too, so that its words can be selected with the keys; that one note is open at a time; and the width from which there is a margin. For [sources](writing-text.md#notes-that-are-a-source): that "This is a source" is a tick in the note and not a tag of the story, since those are for people, places and themes; that it is there in the Scene Inspector too; and that a passage which is gone has nothing to compare.
