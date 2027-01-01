import { expect, test } from "vite-plus/test";
import { FIRST_PARTS, OUTLINE_PARTS, outlineOf } from "./outline.ts";
import { done } from "../testing/done.ts";
import { withSix } from "../testing/sixStamps.ts";
import { putStamp } from "./stamps.ts";
import {
  addScene,
  newStory,
  WHOLE_BOOK,
  type Belonging,
  type Idea,
  type Scene,
  type Story,
  type Tag,
} from "./story.ts";

const scene = (id: string, chapter: string | null, title: string, more: Partial<Scene>): Scene => ({
  ...{ id, chapter, title, prompt: "", precis: "", text: "", notes: "", tags: [] },
  ...{ color: null, importance: 2, target: null, angle: null },
  ...more,
});
const tag = (id: string, name: string, description: string): Tag => ({
  ...{ id, name, description, type: "character", color: "#f4bdbd", icon: "" },
  ...{ otherNames: [], notes: "Secret" },
});
const note = (id: string, text: string, passage: string): Idea => ({
  ...{ id, text, type: "event", x: 0, y: 0, where: "board", reason: "", color: null },
  ...{
    tags: [],
    became: [],
    belongsTo: [],
    drawing: "",
    passages: [{ id, scene: "s1", words: passage }],
  },
});
const jotted = (
  id: string,
  text: string,
  link: Belonging,
  where: Idea["where"] = "board",
): Idea => ({
  ...note(id, text, ""),
  ...{ passages: [], belongsTo: [link], where },
});
const link = (id: string, intensity: number, role: string) => ({ tag: id, intensity, role });

test("the words of a stamp stand with the tags, and nowhere else", () => {
  const scene = done(addScene(withSix(newStory()), null, { title: "Ash" }));
  const story = done(putStamp(scene.story, [scene.thing.id], "words", "too *slow*")).story;
  expect(outlineOf(story, ["scenes", "tags", "unplaced"])).toContain(
    "- Text, intensity 1: “too \\*slow\\*”\n",
  );
  const others = OUTLINE_PARTS.filter((part) => part !== "tags");
  expect(outlineOf(story, others)).not.toContain("slow");
});

const story: Story = {
  ...newStory("Cinderella"),
  chapters: [
    { id: "c1", title: "The Ball", color: null },
    { id: "c2", title: "", color: null },
  ],
  // The order in the list isn't that of the story.
  scenes: [
    scene("s3", null, "The *cat*", { precis: "<p>It sleeps.</p>", tags: [link("t3", 1, "")] }),
    scene("s2", "c1", "", { text: "<p>“Wait!”</p>" }),
    scene("s1", "c1", "Midnight", {
      precis:
        '<p><mark data-n="i1">Cinderella</mark> flees.</p><p>A <b>slipper</b> stays <mark data-n="i2">behind</mark>.</p>',
      tags: [link("t1", 2.5, "runs"), link("t2", 0, "")],
    }),
  ],
  tags: [
    tag("t1", "Cinderella", "<p>Kind.</p>"),
    tag("t2", "Clock", ""),
    tag("t3", "Cat", "<p>Grey.</p>"),
  ],
  ideas: [
    note("i1", "<p>Alone?</p><p>Or not</p>", "Cinderella"),
    note("i2", "", "behind"),
    jotted("j1", "<p>For Ann</p>", WHOLE_BOOK),
    jotted("j2", "<p>Slow</p>", { kind: "chapter", id: "c1" }),
    jotted("j3", "<p>Rain?</p>", { kind: "scene", id: "s1" }),
    jotted("j4", "<ul><li><p>Wind</p></li></ul>", { kind: "scene", id: "s1" }),
    jotted("j5", "<p>Done</p>", { kind: "scene", id: "s1" }, "retired"),
    jotted("j6", "", { kind: "scene", id: "s1" }),
    jotted("j7", "<p>Never</p>", { kind: "chapter", id: "cut" }),
  ],
};

test("at first it has the headings and the précis", () => {
  expect(outlineOf(story, FIRST_PARTS)).toBe(`# Cinderella

## The Ball

### Untitled

### Midnight

Cinderella flees.

A **slipper** stays behind.

## Untitled chapter
`);
});

test("everything that is chosen has its place, and unplaced scenes are last", () => {
  const parts = OUTLINE_PARTS.filter((part) => part !== "endnotes");
  expect(outlineOf(story, parts)).toBe(`# Cinderella

**Notes**

- For Ann

## The Ball

**Notes**

- Slow

### Untitled

**Text**

“Wait!”

### Midnight

Cinderella flees.

A **slipper** stays behind.

**Tags**

- Cinderella, intensity 2.5: runs
- Clock, intensity 0

**Notes on passages**

- “Cinderella”: Alone?  
  Or not
- “behind”

**Notes**

- Rain?
-
  - Wind

## Untitled chapter

## Tags

### Cinderella

Kind.

### Cat

Grey.

## Unplaced scenes

### The \\*cat\\*

It sleeps.

**Tags**

- Cat, intensity 1
`);
});

test("an unplaced chapter isn’t part of the book, and its scenes are among the unplaced ones", () => {
  const cut = { id: "cut", title: "Cut", color: null };
  const [first] = story.scenes;
  const out = { ...story, unplacedChapters: [cut] };
  // Whatever is chosen, an empty one changes nothing.
  expect(outlineOf(out, OUTLINE_PARTS)).toBe(outlineOf(story, OUTLINE_PARTS));
  const scenes = [...story.scenes, { ...first, id: "s-cut", title: "Pumpkin", chapter: "cut" }];
  expect(outlineOf({ ...out, scenes }, FIRST_PARTS)).toBe(outlineOf(story, FIRST_PARTS));
  const all = outlineOf({ ...out, scenes }, ["chapters", "scenes", "unplaced"]);
  expect(all.split("## Unplaced scenes")[1]).toMatch(/### Pumpkin[^]*### The/);
  expect(all).not.toMatch(/Cut|Never/);
});

test("a tag that only an omitted scene has isn’t explained", () => {
  expect(outlineOf(story, ["tags"])).toBe(
    "**Tags**\n\n- Cinderella, intensity 2.5: runs\n- Clock, intensity 0\n\n## Tags\n\n### Cinderella\n\nKind.\n",
  );
});

test("nothing chosen or nothing there gives nothing", () => {
  expect(outlineOf(story, [])).toBe("");
  const blank = newStory("");
  expect(outlineOf(blank, ["precis", "text", "tags", "notes", "jotter", "unplaced"])).toBe("");
  expect(outlineOf(blank, ["title"])).toBe("# Unnamed story\n");
  expect(outlineOf({ ...blank, title: "In C #" }, ["title"])).toBe("# In C \\#\n");
  expect(outlineOf({ ...story, kind: "play" }, ["chapters"])).toContain("## Untitled act\n");
});

test("the synopsis stands below the title, before the first chapter", () => {
  const told = { ...story, title: "Cinder", synopsis: "<p>She loses a <b>shoe</b>.</p>" };
  expect(outlineOf(told, ["title", "chapters", "precis"])).toMatch(
    /^# Cinder\n\nShe loses a \*\*shoe\*\*\.\n\n## /,
  );
  expect(outlineOf(told, ["title", "chapters"])).not.toContain("shoe");
});

test("a note that begins with a list keeps all of it", () => {
  const list = (tag: string) => `<${tag}><li><p>Cold</p></li><li><p>Wet</p></li></${tag}><p>So</p>`;
  const noted = {
    ...story,
    ideas: [note("n1", list("ul"), "ball"), note("n2", list("ol"), "clock")],
  };
  expect(outlineOf(noted, ["notes"])).toContain(`- “ball”:
  - Cold
  - Wet

  So
- “clock”:
  1. Cold
  2. Wet

  So
`);
});

test("as endnotes, each idea has its words once at the very end, and all its passages refer to it", () => {
  const at = (sceneId: string, ...words: readonly string[]) =>
    words.map((each) => ({ id: `${sceneId}-${each}`, scene: sceneId, words: each }));
  const linked = (id: string, text: string, passages: Idea["passages"]): Idea => ({
    ...note(id, text, ""),
    passages,
  });
  const noted: Story = {
    ...story,
    scenes: [
      scene("s3", null, "Cat", { tags: [link("t3", 1, "")] }),
      scene("s2", "c2", "Dawn", { text: "<p>See [^1] here.</p>" }),
      scene("s1", "c1", "Midnight", {
        text: '<p>The <mark data-n="s1-clock">clock</mark> and the <mark data-n="s1-shoe">shoe</mark>.</p>',
      }),
    ],
    ideas: [
      linked("i3", "<p>Only there</p>", at("s3", "cat")),
      linked("i2", "<p>Same</p>", at("s2", "door")),
      // Its passage in Dawn is gone from the text, and is listed all the same.
      linked("i1", "<p>Same</p>", [...at("s1", "shoe"), ...at("s2", "slipper")]),
      linked("i4", "<ul><li><p>One</p></li><li><p>Two</p></li></ul><p>So</p>", at("s1", "clock")),
      linked("i5", "", at("s2", "gate")),
      { ...linked("i6", "<p>Done</p>", at("s1", "hall")), where: "retired" },
    ],
  };
  const parts = ["scenes", "text", "tags", "notes", "endnotes", "unplaced"] as const;
  expect(outlineOf(noted, parts)).toBe(`### Midnight

**Notes on passages**

- “clock”[^1]
- “shoe”[^2]

**Text**

The clock and the shoe.

### Dawn

**Notes on passages**

- “door”[^3]
- “slipper”[^2]
- “gate”

**Text**

See \\[^1] here.

## Tags

### Cat

Grey.

## Unplaced scenes

### Cat

**Tags**

- Cat, intensity 1

**Notes on passages**

- “cat”[^4]

[^1]: - One
    - Two

    So

[^2]: Same

[^3]: Same

[^4]: Only there
`);
  // What isn't shown has no note at the end.
  const book = outlineOf(noted, ["notes", "endnotes"]);
  expect(book).toContain("[^3]: Same");
  expect(book).not.toContain("Only there");
  expect(outlineOf(noted, ["scenes", "endnotes"])).toBe(outlineOf(noted, ["scenes"]));
  expect(outlineOf(noted, ["notes"])).not.toContain("[^");
});
