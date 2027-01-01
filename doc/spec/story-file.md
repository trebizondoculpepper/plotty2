# Story file

How a story is saved and loaded. This is the [data structure](data-and-markdown.md#the-data-structure) written down, and the record of the story.

The owner decided three things. A story file is written in **TypeScript** and defines the story. It holds **no logic**, because a story is just a narrative: nothing in it is evaluated beyond what is needed to construct the objects in memory. The app needn't open [stories from before](data-and-markdown.md#saving-and-loading). The rest of this page follows from that, and is this specification's proposal. What the values mean is in [Story model](story-model.md).

## What a file looks like

```ts
import type { Chapter, Idea, Scene, Story, Tag } from "plotty";

const chapter_a1: Chapter = {
  title: "The Ball",
};

const tag_k1: Tag = {
  name: "Glass slippers",
  type: "thing",
  icon: "👠",
  description: "<p>Made by magic. They fit only one foot.</p>",
  color: "#d8eed8",
  otherNames: ["the slipper"],
};

const scene_m1: Scene = {
  chapter: chapter_a1,
  title: "The Gift",
  prompt: "What change turns the plot?",
  precis: "<p>The slippers are made.</p>",
  tags: [{ tag: tag_k1, role: "made" }],
};

const scene_m2: Scene = {
  title: "Midnight",
  tags: [{ tag: tag_k1, intensity: 3, role: "lost" }],
};

const idea_p1: Idea = {
  type: "thing",
  text: "Shoes made of glass",
  became: [tag_k1],
};

export const story: Story = {
  format: 2,
  title: "Cinder",
  chapters: [chapter_a1],
  tags: [tag_k1],
  scenes: [scene_m1, scene_m2],
  ideas: [idea_p1],
};
```

- **Each thing is a definition with a name and a type.** The name is the thing's id. Another thing refers to it by that name, without quotation marks.
- **A scene without a chapter is unplaced,** like Midnight here. So is a scene of a chapter that stands in `unplacedChapters`. The shared unplaced chapter of the scenes without one isn't in the file.
- **`story` is last.** It lists everything that belongs to the story, and the order of each list is the order in the story.
- **Why definitions, and not one long list:** a scene that names a tag which doesn't exist is then a mistake that any editor for TypeScript shows, without the app.

## What a file may contain

Only this:

1. One `import type` line, first. It gives an editor the types. The app skips it and fetches nothing.
2. Definitions: `const`, a name, a type and a value. The last one is `export const story`.
3. Values: text in quotation marks, numbers, `true`, `false`, `null`, lists in `[ ]`, objects in `{ }`, and names that were defined earlier in the file.
4. Comments and empty lines, which mean nothing. The app doesn't keep them when it saves.

**There is nothing else:** no functions or calls, no calculations, conditions or loops, no text put together from pieces, and no other imports.

**The app reads the file and never runs it.** It takes the text apart, checks it against the types, and constructs the objects itself. So a story from someone else can be opened safely.

## The types

These say exactly what a story can have. `?` marks what can be left out. The app's source has them as one file, `src/storage/storyFile.ts`, so that an editor can use them too. It holds what is built so far, and each new part of a story adds its fields there.

```ts
/** Text with the formatting in Writing text, as HTML. */
type RichText = string;
/** Such as "#d8eed8". */
type Color = `#${string}`;

type StoryKind = "novel" | "play";

interface Story {
  format: 2;
  title: string;
  /** A novel when left out. A play has acts where a novel has chapters. */
  kind?: StoryKind;
  /** How many words it is meant to have. */
  target?: number;
  /** Or how many minutes it is meant to take on the stage. Never both, here, in a chapter or a scene. */
  minutes?: number;
  /** What happens in the story as a whole. */
  synopsis?: RichText;
  /** Those of the book, at least one, in their order. */
  chapters: Chapter[];
  /** Those that the author keeps outside the book, in their order. */
  unplacedChapters?: Chapter[];
  tags?: Tag[];
  references?: Reference[];
  /** In story order. Those of unplaced chapters come later, and those without a chapter last. */
  scenes?: Scene[];
  /** In the order of the grid. */
  ideas?: Idea[];
  /** In the order in which they were made. */
  links?: Link[];
  /** In the order in which they were added. */
  pictures?: Picture[];
  /** Those that stand for their scene, at most one for each scene. */
  scenePictures?: Picture[];
  /** Only in older files: see "Pages of notes". */
  notes?: RichText;
  hub?: Hub;
  /** Guidance is off when left out. */
  guide?:
    | "story-circle"
    | "heros-journey"
    | "story-spine"
    | "heroines-journey"
    | "three-acts"
    | "freytags-pyramid"
    | "save-the-cat"
    | "seven-points"
    | "kishotenketsu"
    | "monomyth";
}

interface Chapter {
  title: string;
  color?: Color;
  target?: number;
  minutes?: number;
  /** Only in older files. */
  notes?: RichText;
}

interface Tag {
  /** No two tags have the same name. */
  name: string;
  type:
    | "location"
    | "character"
    | "thing"
    | "macguffin"
    | "scenario"
    | "premise"
    | "detail"
    | "theme"
    | "emotion"
    | "event"
    | "relationship"
    | "utility"
    | "unknown";
  /** Which of the six stamps it is, whatever its name. At most one tag each. "words" is the one with words. */
  stamp?: "question" | "fix" | "keep" | "star" | "rewrite" | "words";
  /** One symbol, or "" for none. That of its type when left out. */
  icon?: string;
  description?: RichText;
  /** That of its type when left out. */
  color?: Color;
  otherNames?: string[];
  notes?: string;
}

interface Reference {
  /** A word or phrase that could mean several tags. */
  text: string;
  mode: "ignore" | "review" | "assign";
  tags?: Tag[];
  /** What the author chose scene by scene. null is "Neither". */
  decisions?: { scene: Scene; tag: Tag | null }[];
}

interface Scene {
  /** A scene without one is unplaced too. */
  chapter?: Chapter;
  title: string;
  prompt?: string;
  color?: Color;
  /** Only in older files: see "Stamps beside the tags". */
  stamps?: Stamp[];
  words?: number;
  /** 1 is minor, 2 standard, 3 major and 4 pivotal. 2 when left out. */
  importance?: 1 | 2 | 3 | 4;
  /** How many words the text is meant to have. */
  target?: number;
  minutes?: number;
  /** Where an unplaced scene stands on the outer track, in degrees clockwise from the start. */
  angle?: number;
  precis?: RichText;
  text?: RichText;
  /** Only in older files. */
  notes?: RichText;
  tags?: TagLink[];
}

type Stamp = "question" | "fix" | "keep" | "star" | "rewrite" | { words: string };

interface TagLink {
  tag: Tag;
  /** From -5 to 5 in steps of 0.5. 1 when left out. */
  intensity?: number;
  /** An optional label: what happens to the tag in the scene, such as "fired". */
  role?: string;
  /** What the stamp "words" says on this scene. No other tag has any. */
  words?: string;
  passage?: string;
  comment?: RichText;
}

interface Idea {
  /** One of a tag. An idea is never a stamp. */
  type: Exclude<Tag["type"], "utility">;
  /** The words, without their formatting. */
  text: string;
  /** The same words with their formatting, if they have any. */
  formatted?: RichText;
  /** The place on the board, in whole pixels. The next free place when left out. */
  x?: number;
  y?: number;
  /** Only for an idea that the author hasn't put on the board yet. It has no x and y. */
  unplaced?: true;
  /** For an idea that is resolved, which older versions called retired. */
  where?: "retired";
  /** Why it is resolved, such as "Merged". */
  reason?: string;
  color?: Color;
  /** Written as described in Ideas. */
  drawing?: string;
  /** Those that it became aren't here too. */
  tags?: Tag[];
  became?: (Scene | Tag)[];
  /** What the author linked it to. A link to a scene is none to its chapter. */
  belongsTo?: (Scene | Chapter | "book")[];
  /** For a note on a passage, or on several. */
  about?: About | About[];
}

/** A passage that an idea is a note on. */
interface About {
  scene: Scene;
  passage: string;
  /** Only when the note is a source: the words of the passage when they were last checked. */
  checked?: string;
  /** The name of its highlight, where that isn't the name of the idea. */
  mark?: string;
}

/** A line between two ideas. It has no direction, and two ideas have one at most. */
interface Link {
  between: [Idea, Idea];
  /** A few words on the line. */
  label?: string;
}

/** An illustration of something in the story. */
interface Picture {
  of: Scene | Chapter | Tag | Idea;
  /** What the author calls it, to tell it from the others. */
  name?: string;
  /** The description that it was made from, as it was then. */
  source?: string;
  /** What can be seen in it, for someone who can't see it. */
  shows?: string;
  /** The image itself, such as "data:image/webp;base64,UklGR…". AVIF, JPEG and PNG work too. */
  image: string;
}

interface Hub {
  /** Eight words, clockwise from the top. */
  inner: string[];
  /** Four words, clockwise from the top right. */
  middle: string[];
  /** Four words, clockwise from the top. */
  outer: string[];
  hidden?: ("inner" | "middle" | "outer")[];
}
```

About some of them:

- **What the app works out** isn't saved, such as the places on the wheel, automatic colours and [threads](story-model.md#threads). It follows from the rest.
- **`links`** holds the [links between ideas](ideas.md#linking-ideas), also those that don't show because an idea isn't on the board.
- **The `icon` and `color` of a tag** are in the file only when the author chose them. So a tag without them takes on the look of another type when its type changes.
- **`image`** is the whole image as text, on one line. So the [picture](story-model.md#pictures) travels with the story, and the file grows by a third more than the image. [Setup](story-page.md#story-file) says by how much.
- **`scenePictures`** has the pictures that the author [chose for their scene](story-model.md#the-picture-of-a-scene). A scene without one there has words alone.
- **A turning point** is a tag, and has no field.
- **`formatted`** is there only for an idea with formatting, or with several spaces in a row, and then it counts and not `text`. An older version of the app says that it doesn’t know it and leaves it out, and still has all the words. Without it, each line of `text` is a paragraph.
- **`drawing`** is described in [Ideas](ideas.md#how-a-drawing-is-saved).
- **`stamp` of a tag** says which of the six [stamps](story-model.md#utility-tags-are-stamps) it is. A tag without it can be a stamp too, since only its type decides that. An older version of the app leaves `stamp` and `words` out and says so.
- **`fix`, `keep` and `rewrite`** are the stamps for something to fix, a tick and a rewrite. `words` is the one with the writer's own words, which stand on the link.

### Targets in minutes

`target` has always been a number of words, and a file from before there were minutes is read like that, also one of a play. Minutes have a field of their own, so that nothing takes 45 minutes for 45 words. A version of Plotty from before 1 January 2027 opens such a file without them, and says of each that it "can't have “minutes”" and that it was left out. When a file has both, the words count, and a message says so.

### Pages of notes

An older version of the app kept one page of `notes` on the book, on each chapter and on each scene. The app still reads them, and no longer writes them.

- **Each page with words becomes one [idea](finding.md#each-note-is-an-idea)** that `belongsTo` what it was about, with its format. A page without words becomes nothing.
- **The idea's name says which page it was,** such as `idea_m1_jotter` or `idea_book_jotter`. So reading the same file again gives the same idea. Once the story is saved, the file has the idea and no page, and nothing is made twice.
- **The file that was opened stays as it was,** until the author saves over it.
- **An older version of the app** opens a new file and shows these notes as ideas. Its Jotter is empty then. What is written there gives the file a page again, which becomes another idea beside the first.

### Stamps beside the tags

An older version of the app kept a list of `stamps` on each scene, beside its tags. The app still reads it, and no longer writes it.

- **Each stamp becomes a [link](story-model.md#utility-tags-are-stamps)** to the tag with the same `stamp`, with the intensity 1 and no role. Each scene keeps its own words.
- **A story without that tag gets it,** but only for the kinds that are on a scene. So a story whose author deleted the six gets none back that nothing needs. Its name in the file is `tag_stamp_fix` and so on, and reading the same file again gives the same tag.
- **A tag of the author's with that name** stays as it is, and the new one is "Fix (stamp)".
- **A scene that has the link already** keeps its intensity and role. If its words differ from those of the stamp, both stay, with "; " between them.
- **The file that was opened stays as it was,** until the author saves over it. The same holds for a copy in the browser and the steps of Undo beside it: they are turned into this form as they are read.
- **An older version of the app** opens a new file with these tags and links as ordinary ones. It shows no stamps on the scenes, and says that it leaves the words out.

## Saving

- The file is UTF-8, with line feeds, and its name ends in `.story.ts`.
- Definitions come in this order: chapters, tags, scenes, ideas, pictures, `story`. Within each group they follow the story. A name is always defined before it is used.
- References and links stand in the lists of `story` as objects, because nothing refers to them.
- Fields come in the order of the types. A field that is empty, or has the value that it would have anyway, is left out.
- The scenes stand in story order.
- Text is in double quotation marks, with `\"`, `\\`, `\n` and the other escapes of JSON. So every text comes back exactly as it was.
- A list with one entry stands on the line of its field. In a longer one, each entry has a line.
- `hub` is only in stories from an older version, whose author changed the words in the [hub](wheel.md#hub). It is kept as it is, and nothing shows it. Each of its circles stands on one line.
- Names are the kind of thing, `_` and a short id, such as `scene_m1`. A thing keeps its name for good, so that two versions of a file can be compared.
- The same story always gives the same file.

## Loading

First the whole file is read and checked. Only then does it take the place of the story that is open.

### Files that don't open

The story that is open stays as it is, and an [error to acknowledge](common-rules.md#telling-what-happened) says why:

| What is wrong                                      | Message                                                                                                            |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| It isn't TypeScript, or has no `story`             | "This isn't a story file." With the line, if there is one: "The problem is on line 12."                            |
| It holds [anything else](#what-a-file-may-contain) | "This file has more than definitions in it, on line 12. A story file only describes a story, so it wasn't opened." |
| Its `format` is higher than the app knows          | "This story was saved by a newer version of the app."                                                              |

The words of TypeScript that a story file never uses, such as `function`, count as anything else, and a file that breaks off or lacks a sign counts as no story file.

A story that was saved before chapters could be unplaced has no `unplacedChapters`. It opens as it was, without a message, and its scenes without a chapter are in the shared unplaced one.

In a story that was saved before unplaced scenes had places, none has an `angle`. They stand one after the other from the top, as they did.

A story that was saved before tags had [fixed types](story-model.md#types-of-tags), on 29 December 2026 or earlier, still has types of its own, as things of the type `TagType` and a list `tagTypes`. They are read without a message: a tag keeps its type where a fixed one has the same name, and "Object" is Thing now. A tag with any other type is Unknown, which counts as a [mistake](#files-with-mistakes).

A story of format 1, which was saved on 1 January 2027 or earlier, has ideas with the older types "place", "person" and "object". They are read without a message as location, character and thing, and so are they in a file of any format. The format went up with this, since an older Plotty would have made an Event of every idea with a type that it didn't know.

The type "relationship" came later on that day. An older Plotty reads a tag or an idea that has it as Unknown, says so, and keeps its words and its links. Saved from there, it stays Unknown.

An idea can't have the type Utility. One that has it in a file is Unknown, and keeps all else. This counts as a [mistake](#files-with-mistakes), as does a type that doesn't exist.

Whoever writes a file by hand has some freedom: single quotation marks, any order of the definitions, and any names. The app then saves it in its own form.

A file with anything else in it is refused as a whole. Leaving that part out could lose a piece of the story without the author knowing.

### Files with mistakes

A file that holds only definitions opens, even if some of them are wrong:

| Mistake                                                       | What happens                                                                  |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| A name that isn't defined, or is another kind of thing        | That link or entry is left out. A scene whose chapter isn't there is unplaced |
| A field that is missing but needed                            | It gets the value that a new thing would have                                 |
| A field of the wrong type, or with a value that isn't allowed | It is treated as missing                                                      |
| An intensity that is too high, too low or between two steps   | The nearest one that is allowed                                               |
| A field that the types don't have                             | It is left out                                                                |
| The highlight of a note that isn't an idea about this scene   | It is left out. The words stay                                                |
| Two passages of ideas with the same highlight                 | The first one has it. The other is a passage that is gone                     |
| Something defined but in no list of `story`                   | It is added at the end of its list                                            |
| Two tags with the same name, or a scene linked to a tag twice | The first link counts. The second tag gets a number after its name            |
| A link that doesn't join two different ideas                  | It is left out                                                                |
| Two ideas that are linked twice                               | The first link counts                                                         |
| A tag without a type, or with one that doesn't exist          | It is Unknown                                                                 |
| Two tags with the same `stamp`                                | The first one counts. The other stays as a tag                                |
| `words` on a link to a tag that isn't the stamp "words"       | They are added to the role                                                    |
| A guide that the app doesn't know                             | Guidance is off                                                               |
| A circle of the hub with too few or too many words            | The missing ones are those of a new story. The rest is left out               |
| A picture of nothing, or without an image that the app knows  | It is left out. What it shows stays                                           |
| A picture in `scenePictures` that isn't one of a scene        | It stands for nothing. The picture stays                                      |
| Two pictures in `scenePictures` for one scene                 | The first one counts. Both pictures stay                                      |
| No chapters                                                   | There is one, named "Chapter 1", or "Act 1" in a play                         |
| A chapter in `chapters` and in `unplacedChapters`             | It is placed                                                                  |
| An `angle` below 0, or 360 or more                            | It is treated as missing                                                      |
| Two unplaced scenes with the same `angle`                     | The first one stands there, and the other gets the next free place            |
| A placed scene with an `angle`                                | The angle is left out                                                         |
| No placed chapter, but unplaced ones                          | There is a new, empty one in the book                                         |

Then an [error to acknowledge](common-rules.md#telling-what-happened) says "The story opened, but N things in the file weren't right." "Show details" lists each one with the chapter, tag, scene or idea that it is in, if it is in one and shares its line with no other, its line, what was wrong and what the app did. The story counts as not saved to a file. The file itself is never changed.

## Checks

- Saving, loading and saving again gives the same file, byte for byte.
- A story whose every title, name and note holds `"`, `\`, `${x}`, `*/`, a line break and an emoji comes back unchanged.
- The example above opens without any mistakes, and the checker of TypeScript accepts it.
- A file with `title: "A" + "B"`, with a call such as `alert(1)`, or with a second import is refused, and nothing in it runs.
- With `tag: tag_x9` for a tag that isn't defined, the story opens without that link, and the details name the line.
- Saving a story, changing one title and saving again gives files that differ in one line.
