# Setup

The page about the story as a whole. It is the first tab. What belongs to one scene, chapter, tag or idea is on the other pages.

A story still [opens on Wheel](page-frame.md#tabs), or on the view that was open last.

The page begins with the kind of story and its title, such as "Novel — Cinderella" or "Play — Unnamed story".

## Title

The field "Title" says "Unnamed story" while it is empty. What is typed is there at once at the top of every view, on the browser's tab and in the name of a [saved file](page-frame.md#download).

## Synopsis

What happens in the story as a whole, in a few sentences or paragraphs. It has the same [formatting](writing-text.md) as a précis, and no notes on its passages. While it is empty it says "What happens in the story as a whole?"

It is saved in the [story file](story-file.md), and stands below the title in the [outline](data-and-markdown.md#what-it-shows). It isn't the same as the notes on the whole book in the [Jotter](finding.md#jotter), which are for the author's own thoughts.

Typing in either can be [undone](common-rules.md#undo) as anywhere else.

## Kind of story

"Novel, with chapters and scenes" or "Play, with acts and scenes". It is the [kind of story](story-model.md#kind-of-story), and changes the words of the app at once. Later settings of the story as a whole get their place here too.

## Target

How long the whole story is meant to become: a number, and "words" or "minutes" beside it. It is a [target](story-model.md#targets) as a chapter and a scene can have one, and works as in the [Scene Inspector](shared-windows.md#scene-inspector).

## Last saved

When the author last [saved](page-frame.md#save-story) the story: "● You haven’t saved this story yet.", "✓ Saved at 14:07. No changes since." or "● Saved at 14:07. The story has changed since." Undo back to what was saved counts as no change, also after the page was opened again. Nothing else is here. "Save story" and ["Open story"](page-frame.md#open-story) are about more than this story, and are in the [menu](page-frame.md#menu) in every view.

## Story file

When a download of the story was last requested, and whether the story has changed since. [What counts as saved](page-frame.md#state-of-saving) is told with the rest of saving.

- "✓ Download requested at 14:07. No changes since." or "● Download requested at 14:07. The story has changed since." On another day it says which, as in "on 31 Dec 2026 at 14:07". Undo back to what was in the file counts as no change.
- "● No download requested yet." for a story that was begun here.
- "It isn’t known whether a download was requested before." for a story that came from a file, or that an earlier version of Plotty kept. Before it stands "✓ As in its last file." or "● Not in a file as it is now." Opening a file isn't a download.
- After a request, "Plotty can’t see whether a download arrived. Look for it where your browser puts them." A download that was cancelled looks the same to a page as one that arrived, so Plotty never says "downloaded" or "backed up".
- When the browser couldn't make the file, "The last try, at 14:10, failed. The browser couldn’t make the file." comes below, until a request succeeds or the page is left. What stands above stays.

The button does what "Download story" in the menu does, with the same [question](page-frame.md#download) when nothing has changed. The time belongs to the story, so it is there again after another story was open and after a refresh. With autosave off it is forgotten when the page closes.

If the story has [pictures](story-model.md#pictures), a line says how many a file of it holds and what they take up, such as "A file of it holds 2 pictures, which take up 312 kB."

## Autosave

How the copy of this story in the browser is doing. What autosave does is in [The page around the views](page-frame.md#autosave).

A line says when the last copy was made and where it is, such as "Last autosaved at 14:05. In this browser, on this device." On another day it says which. While a later change waits, "A newer change is waiting." comes between. Before the first copy it says "Not autosaved yet." With "This tab only" the place is "Only in this tab. The copy is gone when the tab closes." If the copy [lacks pictures](page-frame.md#pictures-without-room), "It lacks pictures that there was no room for." follows.

Otherwise it says "Autosave is off. Nothing is kept by itself." or "Autosave is unavailable. This browser refuses to keep a copy.", with the time of the last copy if there is one. If there are changes that are in no version and no file either, "Your latest changes are only in this page, and are lost when it closes." follows.

While copies are kept in the browser, or the story was [saved](#last-saved) there, a second line says what takes them all away at once: "Clearing this site’s data in your browser removes every story that Plotty keeps there, also what you saved, with its history and what Undo can bring back. Files that you downloaded stay."

"Autosave settings…" opens the [choice of where copies are kept](page-frame.md#where-copies-are-kept), which is the same for every story. Closing it gives the focus back.

## In numbers

How much of everything the story has. The numbers follow every change and can't be changed here.

- "Chapters", or "Acts" in a play.
- "Placed scenes" and "Unplaced scenes", apart from each other.
- "Words in the scenes": the words of the main texts of all scenes, placed or not. A précis, a synopsis and notes don't count.
- "Used ideas" and "Unused ideas", as in [Ideas](ideas.md#used-and-unused). Resolved ones are in neither.
- "Tags", and below them how many there are of each [type](story-model.md#types-of-tags). Location and Character are always there, and the others while a tag has them.

## Scenes per chapter

"Scenes per act" in a play. Every chapter with its number of scenes, in story order, also those that have none.

- The chapter with most scenes says "the most". Several with as many say "tied for most" each. With only one chapter, or without placed scenes, none says so.
- A bar shows the same number, from 600 pixels wide.
- Below the list is the number of unplaced scenes, which belong to no chapter.

## Most frequent characters

The [Character](story-model.md#types-of-tags) tags in most placed scenes, each with its rank, its name and its number of scenes. A scene counts once, whatever the [intensity](story-model.md#linking-a-tag-to-a-scene) of the tag in it, also when that is 0. Unplaced scenes don't count.

- Those with most scenes come first. **Those in as many scenes share a rank,** in the order of their names, and the next has the number after all of them: 1, 2, 2, 4.
- The first five ranks show, with everyone who shares the last of them. A character in no placed scene isn't there.
- A click on a name opens the Tag Inspector.
- With none it says "No character is in a placed scene yet."
