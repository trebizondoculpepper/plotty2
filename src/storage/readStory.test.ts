// @vitest-environment jsdom
import * as fc from "fast-check";
import { describe, expect, test } from "vite-plus/test";
import { goalOf, goalOfScene, setGoal, type GoalOf } from "../model/goal.ts";
import { FIRST_HUB } from "../model/hub.ts";
import { storyOrder } from "../model/sceneOrder.ts";
import { chooseKind } from "../model/storyKind.ts";
import { addScene, newStory, type Story } from "../model/story.ts";
import { usualTag } from "../model/utilityTags.ts";
import { stampTags } from "../model/stamps.ts";
import { brokenContracts } from "../testing/contracts.ts";
import { done } from "../testing/done.ts";
import { anyEdit } from "../testing/edits.ts";
import { readStory } from "./readStory.ts";
import { writeStory } from "./writeStory.ts";

const FILE = `import type { Chapter, Idea, Scene, Story, Tag } from "plotty";

// A comment, and an unknown sign in it: \`
const chapter_a1: Chapter = { title: 'The "Ball"' };
// A line,
// and another.
const tag_k1: Tag = {
  name: "Slippers",
  type: "thing",
  color: "#D8EED8",
  otherNames: ["the slipper"],
};
/* Two
   lines */
const scene_m1: Scene = {
  chapter: chapter_a1,
  title: "The Gift",
  precis: "<p onclick='x()'>Made.</p>",
  tags: [{ tag: tag_k1, intensity: -2.5, role: "made" }], stamps: [{ words: " too slow" }, "star"], importance: 4, target: 1200,
};
const scene_m2: Scene = { title: "Midnight" }
const idea_p1: Idea = { type: "object", text: "Glass", became: [tag_k1, scene_m1] };

export const story: Story = {
  format: 1,
  title: "Cinder",
  chapters: [chapter_a1],
  // The lists.
  tags: [tag_k1],
  scenes: [scene_m1, scene_m2],
  ideas: [idea_p1],
};
`;

/** The story after a change to the file, and what was wrong with it. */
function read(from = "", to = "") {
  if (!FILE.includes(from)) throw new Error(`Not in the file: ${from}`);
  const result = readStory(FILE.replace(from, () => to));
  if (!result.ok) throw new Error(result.message);
  expect(brokenContracts(result.story)).toEqual([]);
  const mistakes = result.mistakes.map(
    ({ line, problem, result: done }) => `${line}: ${problem} ${done}`,
  );
  return { story: result.story, mistakes };
}

function refusal(file: string): string {
  const result = readStory(file);
  if (result.ok) throw new Error("It opened");
  return result.message;
}

test("a file that was written by hand opens, and its formatted text is cleaned", () => {
  const { story, mistakes } = read();
  expect(mistakes).toEqual([]);
  expect(story).toEqual({
    title: "Cinder",
    chapters: [{ id: "a1", title: 'The "Ball"', color: null }],
    unplacedChapters: [],
    tags: [
      {
        id: "k1",
        name: "Slippers",
        type: "thing",
        icon: null,
        description: "",
        color: "#d8eed8",
        otherNames: ["the slipper"],
        notes: "",
      },
      usualTag("star", "stamp_star"),
      usualTag("words", "stamp_words"),
    ],
    scenes: [
      {
        id: "m1",
        chapter: "a1",
        title: "The Gift",
        prompt: "",
        color: null,
        precis: "<p>Made.</p>",
        text: "",
        tags: [
          { tag: "k1", intensity: -2.5, role: "made" },
          { tag: "stamp_star", intensity: 1, role: "" },
          { tag: "stamp_words", intensity: 1, role: "", words: "too slow" },
        ],
        importance: 4,
        target: 1200,
        angle: null,
      },
      {
        id: "m2",
        chapter: null,
        title: "Midnight",
        prompt: "",
        precis: "",
        text: "",
        tags: [],
        color: null,
        importance: 2,
        target: null,
        angle: null,
      },
    ],
    ideas: [
      {
        id: "p1",
        text: "<p>Glass</p>",
        type: "thing",
        x: 14,
        y: 14,
        where: "board",
        reason: "",
        color: null,
        drawing: "",
        tags: [],
        became: [
          { kind: "tag", id: "k1" },
          { kind: "scene", id: "m1" },
        ],
        belongsTo: [],
        passages: [],
      },
    ],
    links: [],
    pictures: [],
    hub: FIRST_HUB,
    goal: null,
    guide: null,
    kind: "novel",
    synopsis: "",
  } satisfies Story);
});

test("saving, loading and saving again gives the same story and the same file", async () => {
  await fc.assert(
    fc.property(fc.array(anyEdit, { maxLength: 60, size: "max" }), (edits) => {
      const story = edits.reduce((now, { run }) => run(now), newStory());
      const file = writeStory(story);
      const result = readStory(file);
      // The file has the scenes in story order.
      expect(result).toEqual({
        ok: true,
        story: { ...story, scenes: storyOrder(story) },
        mistakes: [],
      });
      expect(result.ok && writeStory(result.story)).toBe(file);
    }),
  );
});

test("a play is read as one, and any other kind is a novel", () => {
  const play = writeStory(chooseKind(newStory(), "play"));
  expect(play).toContain('kind: "play"');
  const read = readStory(play);
  expect(read.ok && read.story.kind).toBe("play");
  expect(writeStory(newStory())).not.toContain("kind");
  const poem = readStory(play.replace('"play"', '"poem"'));
  expect(poem.ok && [poem.story.kind, poem.mistakes.length]).toEqual(["novel", 1]);
});

test("the synopsis is read, and cleaned", () => {
  const text = "\"<p onclick='x()'>She loses a <b>shoe</b>.</p>\"";
  const { story } = read("  // The lists.\n", `  synopsis: ${text},\n`);
  expect(story.synopsis).toBe("<p>She loses a <b>shoe</b>.</p>");
});

/** A file as it was while the book, each chapter and each scene had one page of notes. */
const withPages = (book: string, ball: string, gift: string) =>
  FILE.replace("  ideas: [idea_p1],\n", () => `  ideas: [idea_p1],\n  notes: ${book},\n`)
    .replace("const chapter_a1: Chapter = {", (start) => `${start}\n  notes: ${ball},`)
    .replace("const scene_m1: Scene = {", (start) => `${start}\n  notes: ${gift},`);

const loaded = (file: string) => {
  const result = readStory(file);
  if (!result.ok) throw new Error(result.message);
  expect(result.mistakes).toEqual([]);
  expect(brokenContracts(result.story)).toEqual([]);
  return result.story;
};

test("a target in words or in minutes comes back as it was, for each part", () => {
  const blank = newStory();
  const [{ id }] = blank.chapters;
  const made = done(addScene(blank, id));
  const parts: readonly GoalOf[] = [
    { kind: "story" },
    { kind: "chapter", id },
    { kind: "scene", id: made.thing.id },
  ];
  for (const [unit, number] of [
    ["words", 0],
    ["words", 1_000_000],
    ["minutes", 45],
  ] as const) {
    for (const of of parts) {
      const story = done(setGoal(made.story, of, { unit, number })).story;
      const file = writeStory(story);
      expect(file.match(/^ {2}(target|minutes): \d+,$/gm)).toEqual([
        `  ${unit === "words" ? "target" : unit}: ${number},`,
      ]);
      expect(readStory(file)).toEqual({ ok: true, story, mistakes: [] });
    }
  }
});

test("a target in an older file is in words, also in a play", () => {
  const { story, mistakes } = read('title: "Cinder"', 'title: "Cinder", kind: "play"');
  expect(mistakes).toEqual([]);
  expect(story.scenes.map(goalOfScene)).toEqual([{ unit: "words", number: 1200 }, null]);
  expect(goalOf(story)).toBeNull();
});

test("each page of notes in an older file becomes one idea, linked to what it was about", () => {
  const list =
    '<p><b>Warm</b> <span style=\\"color: #aa0000\\">red</span></p><ul><li><p>Glass</p></li></ul>';
  const file = withPages("\"<p><i onclick='x()'>Slower.</i></p>\"", '"<p>Loud</p>"', `"${list}"`);
  const plain = loaded(FILE);
  const story = loaded(file);
  const [own, ...made] = story.ideas;
  // What was there stays as it was, and nothing else of the story changes.
  expect({ ...story, ideas: [own] }).toEqual(plain);
  expect(made.map(({ id, text, belongsTo }) => [id, text, belongsTo])).toEqual([
    ["book_jotter", "<p><i>Slower.</i></p>", [{ kind: "book", id: "" }]],
    ["a1_jotter", "<p>Loud</p>", [{ kind: "chapter", id: "a1" }]],
    [
      "m1_jotter",
      '<p><b>Warm</b> <span style="color:#aa0000">red</span></p><ul><li>Glass</li></ul>',
      [{ kind: "scene", id: "m1" }],
    ],
  ]);
  for (const idea of made) expect(idea).toMatchObject({ x: null, y: null, where: "board" });

  // Reading the old file again gives the same, and a new file is read without a second copy.
  expect(loaded(file)).toEqual(story);
  const saved = writeStory(story);
  expect(saved).not.toContain("notes:");
  expect(loaded(saved)).toEqual(story);
  expect(writeStory(loaded(saved))).toBe(saved);
});

test("a page without words becomes nothing", () => {
  const file = withPages('""', '"<p></p>"', '"<ul><li><p> </p></li></ul>"');
  expect(loaded(file)).toEqual(loaded(FILE));
});

test("what an older version of the app wrote in a page later is an idea of its own", () => {
  const saved = writeStory(loaded(withPages('"<p>First</p>"', '""', '""')));
  const later = saved.replace("  ideas: [", '  notes: "<p>Second</p>",\n  ideas: [');
  expect(later).not.toBe(saved);
  const made = loaded(later).ideas.slice(1);
  expect(made.map(({ id, text }) => [id, text])).toEqual([
    ["book_jotter", "<p>First</p>"],
    ["book_jotter2", "<p>Second</p>"],
  ]);
});

test("a mistake has the name of its tag, unless another one shares the line", () => {
  const things = (tags: string) => {
    const file = `${tags}\nexport const story: Story = { format: 1, title: "S", tags: [tag_a, tag_b] };`;
    const result = readStory(file);
    return result.ok ? result.mistakes.map(({ thing }) => thing) : result.message;
  };
  const mara = 'const tag_a: Tag = { name: "Mara", type: "nonsense" };';
  const ash = 'const tag_b: Tag = { name: "Ash", type: "character" };';
  expect(things(`${mara}\n${ash}`)).toContain("Tag “Mara”");
  const shared = things(`${mara} ${ash}`);
  expect(shared).toContain(null);
  expect(shared).not.toContain("Tag “Ash”");
});

test("a stamp keeps what it is and its words, and what doesn't fit is told", () => {
  const more = (tag: string, link: string) => {
    const file = FILE.replace('type: "thing",', `type: "utility", ${tag}`).replace(
      'role: "made" }',
      `role: "made", ${link} }`,
    );
    const result = readStory(file);
    if (!result.ok) throw new Error(result.message);
    expect(brokenContracts(result.story)).toEqual([]);
    const { mistakes, story } = result;
    return { told: mistakes.map(({ problem }) => problem), story };
  };
  const good = more('stamp: "words",', 'words: " too slow"');
  expect(good.told).toEqual([]);
  expect(good.story.tags[0]).toMatchObject({ type: "utility", stamp: "words" });
  const link = { tag: "k1", intensity: -2.5, role: "made" };
  expect(good.story.scenes[0].tags).toContainEqual({ ...link, words: "too slow" });
  expect(readStory(writeStory(good.story))).toEqual({ ok: true, story: good.story, mistakes: [] });
  // Words are never lost.
  const other = more('stamp: "fix",', 'words: "too slow"');
  expect(other.told).toEqual(["Only the stamp “words” has words."]);
  expect(other.story.scenes[0].tags).toContainEqual({ ...link, role: "made; too slow" });
  const strange = more('stamp: "tick",', 'words: ""');
  expect(strange.told).toHaveLength(1);
  expect(strange.story.tags[0].stamp).toBeUndefined();
});

test("two tags can't be the same stamp", () => {
  const [one, two] = ["Fix", "Mend"].map(
    (name, i) => `const tag_t${i}: Tag = { name: "${name}", type: "utility", stamp: "fix" };`,
  );
  const result = readStory(
    `${one}\n${two}\nexport const story: Story = { format: 1, title: "S", tags: [tag_t0, tag_t1] };`,
  );
  if (!result.ok) throw new Error(result.message);
  expect(result.story.tags.map(({ stamp }) => stamp)).toEqual(["fix", undefined]);
  expect(result.mistakes.map(({ problem }) => problem)).toContain(
    "Another tag is this stamp already.",
  );
});

test("a guide is read, and one that isn't known is off", () => {
  const file = writeStory({ ...newStory(), guide: "story-circle" });
  expect(file).toContain('guide: "story-circle"');
  const known = readStory(file);
  expect(known.ok && known.story.guide).toBe("story-circle");
  const other = readStory(file.replace("story-circle", "tarot"));
  expect(other.ok && [other.story.guide, other.mistakes.length]).toEqual([null, 1]);
  expect(writeStory(newStory())).not.toContain("guide");
});

test("the hub is read, and what is wrong in it is what a new story has", () => {
  const hub = (fields: string) =>
    read("  ideas: [idea_p1],\n", `  ideas: [idea_p1],\n  hub: ${fields},\n`);
  const [middle, outer] = ['middle: ["a", "b", "c", "d"]', 'outer: ["N", "E", "S", ""]'];
  const inner = 'inner: ["1", "2", "3", "4", "5", "6", "7", "8"]';
  const good = hub(`{ ${inner}, ${middle}, ${outer}, hidden: ["outer", "inner"] }`);
  expect(good.mistakes).toEqual([]);
  expect(good.story.hub).toEqual({
    inner: ["1", "2", "3", "4", "5", "6", "7", "8"],
    middle: ["a", "b", "c", "d"],
    outer: ["N", "E", "S", "Untitled"],
    hidden: ["inner", "outer"],
  });
  const bad = hub(
    '{ inner: ["1", 2], middle: ["a", "b", "c", "d", "e"], hidden: ["all", "middle"] }',
  );
  expect(bad.mistakes.map((mistake) => mistake.replace(/^\d+: /, ""))).toEqual([
    "“hidden” isn't what it should be. It was left out.",
    "“inner” needs 8 words, and has 2. The missing ones are the first ones of the app.",
    "A word of “inner” isn't text. It is “Need”.",
    "“middle” needs 4 words, and has 5. The rest was left out.",
    "The hub has no “outer”. It has the words it began with.",
  ]);
  expect(bad.story.hub).toEqual({
    ...FIRST_HUB,
    inner: ["1", ...FIRST_HUB.inner.slice(1)],
    middle: ["a", "b", "c", "d"],
    hidden: ["middle"],
  });
  expect(hub("7").story.hub).toEqual(FIRST_HUB);
});

test("any text comes back unchanged", async () => {
  const check = (title: string) => {
    expect(readStory(writeStory({ ...newStory(), title }))).toMatchObject({ story: { title } });
  };
  check("\" ' \\ ${x} `a` */ // \n\r\n\t\0 👩‍👧 \u2028 \ud800");
  await fc.assert(fc.property(fc.string({ unit: "binary" }), check));
});

test("the escapes of TypeScript are read as TypeScript reads them", () => {
  const { story } = read(
    '"Cinder"',
    String.raw`'\x41\u0042\u{1F460}\'\"\
\q\0'`,
  );
  expect(story.title).toBe("AB👠'\"q\0");
});

test("lines count whichever way they end, and a sign before the text does no harm", () => {
  const mistake = FILE.replace("chapter: chapter_a1", "chapter: chapter_x");
  for (const file of [mistake, mistake.replaceAll("\n", "\r\n"), `\ufeff${mistake}`]) {
    expect(readStory(file)).toMatchObject({ ok: true, mistakes: [{ line: 16 }] });
  }
});

test.each([
  ["", "This isn't a story file."],
  ["Once upon a time", "This isn't a story file."],
  ["const story: Story = {};", "This isn't a story file."],
  ["export const story: Story = {", "This isn't a story file. The problem is on line 1."],
  [
    "\nexport const story: Story = { title: }",
    "This isn't a story file. The problem is on line 2.",
  ],
  [
    'export const story: Story = {\n title: "a\n };',
    "This isn't a story file. The problem is on line 2.",
  ],
  [
    'export const story: Story = { title: "\\u12" };',
    "This isn't a story file. The problem is on line 1.",
  ],
  [
    'export const story: Story = { title: "\\u{110000}" };',
    "This isn't a story file. The problem is on line 1.",
  ],
  [
    "export const story: Story = { a: 1 b: 2 };",
    "This isn't a story file. The problem is on line 1.",
  ],
  ["export const story: Story = { a: 1x };", "This isn't a story file. The problem is on line 1."],
  [
    'import type { A } of "b"; export const story: Story = {};',
    "This isn't a story file. The problem is on line 1.",
  ],
  [
    "export const story: Story = { format: 3, new: [1] };",
    "This story was saved by a newer version of the app.",
  ],
])("a file that isn't a story is refused: %s", (file, message) => {
  expect(refusal(file)).toBe(message);
});

test.each([
  ['title: "Cinder"', 'title: "A" + "B"'],
  ['title: "Cinder"', "title: alert(1)"],
  ['title: "Cinder"', "title: `a`"],
  ['title: "Cinder"', "title: `${alert(1)}`"],
  ['title: "Cinder"', "title: () => 1"],
  ['title: "Cinder"', "...chapter_a1"],
  ['title: "Cinder"', 'title: true ? "a" : "b"'],
  ['title: "Cinder"', "title: a.b"],
  ['title: "Cinder"', `title: ${"[".repeat(9999)}`],
  ["export const story", "alert(1);\nexport const story"],
  ["export const story", "function f() {}\nexport const story"],
  ["export const story", 'import type { A } from "b";\nexport const story'],
  ["export const story", "export const other: Tag = {};\nexport const story"],
  ["import type {", "import {"],
  ["// A comment", "let x = 1; //"],
])("a file with more than definitions is refused: %s becomes %s", (from, to) => {
  const at = FILE.slice(0, FILE.indexOf(from)).split("\n").length;
  expect(refusal(FILE.replace(from, () => to))).toBe(
    `This file has more than definitions in it, on line ${at}. A story file only describes a story, so it wasn't opened.`,
  );
});

test.each([
  ["[{ tag: tag_k1,", "[{ tag: tag_x9,", "19: tag_x9 isn't defined. The link was left out."],
  [
    "[{ tag: tag_k1,",
    "[{ tag: scene_m1,",
    "19: scene_m1 is something else. The link was left out.",
  ],
  [
    "[{ tag: tag_k1,",
    '[{ tag: "k1",',
    "19: The name of a definition belongs here. The link was left out.",
  ],
  ["[{ tag: tag_k1,", "[{", "19: A link to a tag names no tag. The link was left out."],
  [
    "[{ tag: tag_k1,",
    "[{ tag: tag_k1 }, { tag: tag_k1,",
    "19: The scene has this tag already. The first link counts.",
  ],
  ["intensity: -2.5", "intensity: 7", "19: There is no intensity of 7. It is 5."],
  ["intensity: -2.5", "intensity: 0.3", "19: There is no intensity of 0.3. It is 0.5."],
  [
    "intensity: -2.5",
    'intensity: "3"',
    "19: “intensity” isn't what it should be. It was left out.",
  ],
  ["importance: 4", "importance: 5", "19: “importance” isn't what it should be. It was left out."],
  [
    "importance: 4",
    "importance: 1.5",
    "19: “importance” isn't what it should be. It was left out.",
  ],
  ["target: 1200", "target: -3", "19: “target” isn't what it should be. It was left out."],
  ["target: 1200", "minutes: 0", "19: “minutes” isn't what it should be. It was left out."],
  ["target: 1200", "minutes: 4.5", "19: “minutes” isn't what it should be. It was left out."],
  [
    "target: 1200",
    "minutes: 45, target: 0",
    "19: There is a target in words too. That one counts.",
  ],
  [
    'title: "Cinder"',
    'title: "a", target: -1',
    "26: “target” isn't what it should be. It was left out.",
  ],
  ["target: 1200", 'target: "many"', "19: “target” isn't what it should be. It was left out."],
  [
    "chapter: chapter_a1",
    "chapter: null",
    "16: The name of a definition belongs here. The scene is unplaced.",
  ],
  ['title: "Midnight"', "", "21: “title” is missing. It is empty."],
  ['title: "Midnight"', "title: 5", "21: “title” isn't what it should be. It was left out."],
  [
    'title: "Midnight"',
    'title: "a", place: 3',
    "21: scene_m2 can't have “place”. It was left out.",
  ],
  [
    'title: "Midnight"',
    'title: "a", title: "b"',
    "21: scene_m2 has “title” twice. The first one counts.",
  ],
  [
    '{ title: "Midnight" }',
    '{ title: "", tags: tag_k1 }',
    "21: “tags” isn't what it should be. It was left out.",
  ],
  ['{ words: " too slow" }', '"loud"', "19: There is no such stamp. It was left out."],
  ['{ words: " too slow" }', '"words"', "19: There is no such stamp. It was left out."],
  [
    '{ words: " too slow" }',
    '"star"',
    "19: The scene has this stamp already. The first one counts.",
  ],
  [
    '{ words: " too slow" }',
    "{ words: 1 }",
    "19: “words” isn't what it should be. It was left out.",
  ],
  ['name: "Slippers"', 'name: " "', "8: A tag needs a name. It is “Tag”."],
  [
    'otherNames: ["the slipper"]',
    "otherNames: [1]",
    "11: “otherNames” isn't what it should be. It was left out.",
  ],
  ['type: "thing"', 'type: "prop"', "9: “type” isn't what it should be. It is Unknown."],
  ['  type: "thing",', "", "7: tag_k1 has no type. It is Unknown."],
  [
    'color: "#D8EED8"',
    'color: "red"',
    "10: “color” isn't a colour such as #d8eed8. It has the one of its type.",
  ],
  [
    '{ title: "Midnight" }',
    '{ title: "Midnight", color: 5 }',
    "21: “color” isn't a colour such as #d8eed8. It has the one of its place.",
  ],
  [
    'text: "Glass",',
    'text: "Glass", color: "#fff",',
    "22: “color” isn't a colour such as #d8eed8. It has the one of its type.",
  ],
  ['type: "object"', 'type: "animal"', "22: “type” isn't what it should be. It is Unknown."],
  ['type: "object", ', "", "22: idea_p1 has no type. It is an event."],
  [
    'type: "object", ',
    'type: "object", x: "left", ',
    "22: “x” isn't what it should be. It was left out.",
  ],
  [
    "became: [tag_k1",
    "became: [chapter_a1, tag_k1",
    "22: chapter_a1 is something else. It was left out.",
  ],
  [
    "became: [tag_k1",
    "became: [tag_k1, tag_k1",
    "22: The idea is linked to this already. The first link counts.",
  ],
  [
    "scenes: [scene_m1, scene_m2]",
    "scenes: [scene_m1]",
    "21: The story doesn't list scene_m2. It is at the end of its list.",
  ],
  [
    "scenes: [scene_m1,",
    "scenes: [scene_m1, scene_m1,",
    "30: scene_m1 is listed twice. The first one counts.",
  ],
  ["format: 1", 'format: "1"', "25: The format isn't right. It was read as 2."],
  [
    "const scene_m2: Scene",
    "const scene_m1: Scene = {};\nconst scene_m2: Scene",
    "21: scene_m1 is defined twice. The first one counts.",
  ],
  [
    "const scene_m2: Scene",
    "const x: Place = {};\nconst scene_m2: Scene",
    "21: x has the type Place, which doesn't exist. It was left out.",
  ],
])("a mistake is named and costs little: %s becomes %s", (from, to, mistake) => {
  expect(read(from, to).mistakes).toEqual([mistake]);
});

test("a chapter outside the book keeps its place there, with its scenes", () => {
  const cut = `const chapter_u1: Chapter = { title: "Cut", notes: "<p>Later</p>" };
const chapter_u2: Chapter = { title: "Empty" };
const scene_m2: Scene = { chapter: chapter_u1, `;
  const file = FILE.replace("const scene_m2: Scene = {", cut);
  const lists = (fields: string) => {
    const result = readStory(file.replace("  chapters: [chapter_a1],", () => fields));
    if (!result.ok) throw new Error(result.message);
    expect(brokenContracts(result.story)).toEqual([]);
    const { chapters, unplacedChapters, scenes } = result.story;
    return {
      in: chapters.map(({ title }) => title),
      out: unplacedChapters.map(({ title }) => title),
      scene: scenes[1].chapter,
      mistakes: result.mistakes.map(({ problem }) => problem),
    };
  };
  const BALL = 'The "Ball"';
  expect(lists("  chapters: [chapter_a1],\n  unplacedChapters: [chapter_u2, chapter_u1],")).toEqual(
    { in: [BALL], out: ["Empty", "Cut"], scene: "u1", mistakes: [] },
  );
  // Listed in both, it is in the book. Listed in none, it isn't lost.
  expect(lists("  chapters: [chapter_a1, chapter_u1],\n  unplacedChapters: [chapter_u1],")).toEqual(
    {
      in: [BALL, "Cut", "Empty"],
      out: [],
      scene: "u1",
      mistakes: ["The story doesn't list chapter_u2.", "chapter_u1 is listed twice."],
    },
  );
  // The book is never without a chapter.
  const all = lists("  unplacedChapters: [chapter_a1, chapter_u1, chapter_u2],");
  expect([all.in, all.out]).toEqual([["Chapter 1"], [BALL, "Cut", "Empty"]]);
});

test("a tag has the icon and colour of its type when the file has none", () => {
  const tag = (from: string, to: string) => {
    const { story, mistakes } = read(from, to);
    expect(mistakes).toEqual([]);
    const { icon, color } = story.tags[0];
    return { icon, color };
  };
  const line = '  color: "#D8EED8",\n';
  expect(tag(line, "\n")).toEqual({ icon: null, color: null });
  expect(tag(line, '  icon: "★", color: "#d8eed8",\n')).toEqual({ icon: "★", color: "#d8eed8" });
  expect(tag(line, '  icon: "★",\n')).toEqual({ icon: "★", color: null });
  expect(tag(line, '  icon: "",\n')).toEqual({ icon: "", color: null });
});

test("a story from before tags had fixed types keeps the types of its tags", () => {
  const type = (id: string, name: string) => `const type_${id}: TagType = { name: "${name}" };`;
  const tag = (id: string, of: string) =>
    `const tag_${id}: Tag = { name: "${id}", type: type_${of}, color: "#d6e4f7" };`;
  const file = (...tags: readonly string[]) => `
${type("character", "Character")}
${type("object", "Object")}
${type("payoff", "Payoff")}
${type("unknown", "Unknown")}
${tags.join("\n")}
const chapter_a: Chapter = { title: "One" };
export const story: Story = {
  format: 1,
  title: "Embers",
  chapters: [chapter_a],
  tagTypes: [type_character, type_object, type_payoff, type_unknown],
  tags: [${tags.map((one) => one.slice(6, one.indexOf(":"))).join(", ")}],
};`;
  const typesIn = (text: string) => {
    const read = readStory(text);
    return read.ok && [read.story.tags.map((one) => one.type), read.mistakes.length];
  };
  expect(
    typesIn(file(tag("mara", "character"), tag("shoe", "object"), tag("cat", "unknown"))),
  ).toEqual([["character", "thing", "unknown"], 0]);
  // One of the author's own has no place any more, and that is said.
  const read = readStory(file(tag("mara", "payoff")));
  expect(read).toMatchObject({
    story: { tags: [{ type: "unknown" }] },
    mistakes: [
      {
        problem: "The type “Payoff” of tag_mara doesn't exist any more.",
        result: "It is Unknown.",
      },
    ],
  });
});

test("a story without anything but its definition opens as a blank one", () => {
  const result = readStory("export const story: Story = [];");
  expect(result).toMatchObject({
    ok: true,
    story: {
      title: "",
      chapters: [{ title: "Chapter 1" }],
      scenes: [],
    },
  });
  expect(result.ok && result.mistakes).toHaveLength(4);
});

test("a sketch keeps the strokes that make sense, and the rest is mentioned", () => {
  const sketch = (text: string) => {
    const { story, ...rest } = read('type: "object", ', `type: "object", drawing: ${text}, `);
    return { drawing: story.ideas[0].drawing, ...rest };
  };
  const good = "p0:u:2s.1e.5.-3/e0:64:0.0";
  expect(sketch(`"${good}"`)).toEqual({ drawing: good, mistakes: [] });
  const some = sketch(`"${good}/q0:u:1.1"`);
  expect(some.drawing).toBe(good);
  expect(some.mistakes).toEqual([
    expect.stringMatching(/A part of a sketch makes no sense. It was left out.$/),
  ]);
  expect(sketch("5")).toMatchObject({ drawing: "" });
});

test("an idea keeps its place, and one without a place gets a free one", () => {
  const ideas = (fields: string) =>
    read('type: "object", ', `type: "object", ${fields}`).story.ideas.map(({ x, y }) => ({ x, y }));
  expect(ideas("x: -20, y: 112.4, ")).toEqual([{ x: -20, y: 112 }]);
  expect(ideas("x: 300, ")).toEqual([{ x: 14, y: 14 }]);
});

test("two tags with one name keep their own links", () => {
  const { story, mistakes } = read(
    "const scene_m1: Scene",
    'const tag_k2: Tag = { name: "slippers", type: "unknown" };\nconst scene_m1: Scene',
  );
  expect(story.tags.slice(0, 2).map(({ id, name }) => `${id} ${name}`)).toEqual([
    "k1 Slippers",
    "k2 slippers 2",
  ]);
  expect(mistakes).toHaveLength(2);
});

test("things with names of the author's own open, each with an id of its own", () => {
  const file = FILE.replaceAll("tag_k1", "slippers").replaceAll("scene_m2", "scene_a1");
  const result = readStory(file);
  if (!result.ok) throw new Error(result.message);
  expect(result.mistakes).toEqual([]);
  expect(brokenContracts(result.story)).toEqual([]);
  expect(result.story.tags[0].id).toBe("slippers");
  expect(result.story.scenes[0].tags[0].tag).toBe("slippers");
});

test("names that mean something to JavaScript are only names", () => {
  const { mistakes } = read(
    'title: "Midnight"',
    'title: "a", __proto__: { polluted: 1 }, constructor: 1',
  );
  expect(mistakes).toHaveLength(2);
  expect("polluted" in {}).toBe(false);
});

test("whatever is in a file, reading it ends in a story or a message", async () => {
  const pieces = FILE.split(/(?<=[\s{}[\],;:"])/);
  await fc.assert(
    fc.property(
      fc.array(
        fc.tuple(fc.nat(pieces.length - 1), fc.constantFrom(...pieces, "`", "(", "=>", "\\", "'")),
        {
          minLength: 1,
          maxLength: 4,
        },
      ),
      (changes) => {
        const changed = [...pieces];
        for (const [at, piece] of changes) changed[at] = piece;
        const result = readStory(changed.join(""));
        if (result.ok) expect(brokenContracts(result.story)).toEqual([]);
        else expect(result.message).not.toBe("");
      },
    ),
    { numRuns: 500 },
  );
});

test("a note keeps its passage, and a highlight without a note goes", () => {
  const from = 'text: "Glass", became: [tag_k1, scene_m1] }';
  const note = (fields: string, html: string) => {
    const file = FILE.replace(from, `text: "", about: ${fields} }`).replace(
      "<p onclick='x()'>Made.</p>",
      html,
    );
    const result = readStory(file);
    if (!result.ok) throw new Error(result.message);
    expect(brokenContracts(result.story)).toEqual([]);
    const [{ precis }] = result.story.scenes;
    const problems = result.mistakes.map(({ problem }) => problem);
    return { precis, passages: result.story.ideas[0].passages, problems };
  };
  const html = "<p><mark data-n='idea_p1'>Made</mark>.</p>";
  expect(note('{ scene: scene_m1, passage: "Made" }', html)).toEqual({
    precis: '<p><mark data-n="p1">Made</mark>.</p>',
    passages: [{ id: "p1", scene: "m1", words: "Made" }],
    problems: [],
  });
  expect(note('{ scene: scene_m1, passage: "Made", checked: "Mended" }', html).passages).toEqual([
    { id: "p1", scene: "m1", words: "Made", checked: "Mended" },
  ]);
  const other = note('{ scene: scene_m2, passage: "Made" }', html);
  expect(other.precis).toBe("<p>Made.</p>");
  expect(other.passages[0].scene).toBe("m2");
  expect(other.problems).toEqual(["idea_p1 isn't a note on scene_m1."]);
  expect(note("{ scene: scene_m1 }", html).problems).toEqual(["“passage” is missing."]);
  expect(note('{ passage: "Made" }', html)).toMatchObject({ precis: "<p>Made.</p>", passages: [] });
  expect(note('"scene_m1"', html)).toMatchObject({ precis: "<p>Made.</p>", passages: [] });
  expect(note("{ scene: tag_k1 }", html)).toMatchObject({ precis: "<p>Made.</p>", passages: [] });
  expect(read("became: [tag_k1, scene_m1]", "").mistakes).toEqual([]);
});

test("an idea is about several passages, whose highlights have names of their own", () => {
  const from = 'text: "Glass", became: [tag_k1, scene_m1] }';
  const about = (entries: string, html: string) => {
    const file = FILE.replace(from, `text: "", about: [${entries}] }`).replace(
      "<p onclick='x()'>Made.</p>",
      html,
    );
    const result = readStory(file);
    if (!result.ok) throw new Error(result.message);
    expect(brokenContracts(result.story)).toEqual([]);
    const { story, mistakes } = result;
    expect(readStory(writeStory(story))).toMatchObject({ ok: true, story, mistakes: [] });
    return {
      precis: story.scenes[0].precis,
      passages: story.ideas[0].passages,
      problems: mistakes.map(({ problem }) => problem),
    };
  };
  const html = "<p><mark data-n='idea_p1'>Made</mark> <mark data-n='idea_x7'>up</mark>.</p>";
  const [first, second] = [
    '{ scene: scene_m1, passage: "Made" }',
    '{ scene: scene_m1, passage: "up", mark: "idea_x7" }',
  ];
  expect(about(`${first}, ${second}`, html)).toEqual({
    precis: '<p><mark data-n="p1">Made</mark> <mark data-n="x7">up</mark>.</p>',
    passages: [
      { id: "p1", scene: "m1", words: "Made" },
      { id: "x7", scene: "m1", words: "up" },
    ],
    problems: [],
  });
  // Without a name of its own the second one can't be told from the first.
  const twice = about(`${first}, { scene: scene_m2, passage: "up" }`, html);
  expect(twice.passages.map(({ scene }) => scene)).toEqual(["m1", "m2"]);
  expect(twice.passages[1].id).not.toBe("p1");
  expect(twice.problems).toEqual([
    "idea_x7 isn't a note on scene_m1.",
    "Two passages have the same highlight.",
  ]);
  // One that names no scene is left out alone.
  expect(about(`{ passage: "gone" }, ${second}`, html).passages).toEqual([
    { id: "x7", scene: "m1", words: "up" },
  ]);
});

test("scenes, chapters and ideas can have a colour, and have none without", () => {
  const { story, mistakes } = read(
    '{ title: "Midnight" }',
    '{ title: "Midnight", color: "#F6C9C9" }',
  );
  expect(mistakes).toEqual([]);
  expect(story.scenes.map(({ color }) => color)).toEqual([null, "#f6c9c9"]);
  expect(read('text: "Glass",', 'text: "Glass", color: "#e4d3f0",').story.ideas).toMatchObject([
    { color: "#e4d3f0" },
  ]);
});

test("a link needs two different ideas of the story, and two ideas have one", () => {
  const links = (list: string) => {
    const { story, mistakes } = read(
      "\nexport const story: Story = {\n",
      `const idea_p2: Idea = { type: "event", text: "Fog" };\nexport const story: Story = {\n  links: [${list}],\n`,
    );
    // The file doesn't list the second idea.
    return { links: story.links, mistakes: mistakes.slice(1).map((each) => each.slice(4)) };
  };
  const linked = [{ between: ["p1", "p2"], label: "hides" }];
  const LEFT_OUT = "It was left out.";
  expect(links('{ between: [idea_p1, idea_p2], label: " hides " }').links).toEqual(linked);
  expect(
    links('{ between: [idea_p1, idea_p2], label: "hides" }, { between: [idea_p2, idea_p1] }'),
  ).toEqual({
    links: linked,
    mistakes: ["The two ideas are linked already. The first link counts."],
  });
  for (const between of ["[idea_p1, idea_p1]", "[idea_p1]", "[]"]) {
    expect(links(`{ between: ${between} }`)).toEqual({
      links: [],
      mistakes: [`A link needs two different ideas. ${LEFT_OUT}`],
    });
  }
  expect(links("{ between: [idea_p1, idea_x9] }")).toEqual({
    links: [],
    mistakes: ["idea_x9 isn't defined. The link was left out."],
  });
  expect(links("{ between: [idea_p1, tag_k1] }").mistakes).toEqual([
    "tag_k1 is something else. The link was left out.",
  ]);
});

test("what an idea belongs to is in the file, each once", () => {
  const links = (list: string) => {
    const { story, mistakes } = read("became: [tag_k1, scene_m1]", `belongsTo: [${list}]`);
    return { links: story.ideas[0].belongsTo, mistakes };
  };
  const scene = { kind: "scene", id: "m1" };
  const chapter = { kind: "chapter", id: "a1" };
  expect(links("scene_m1, chapter_a1")).toEqual({ links: [scene, chapter], mistakes: [] });
  expect(links("chapter_a1, chapter_a1")).toEqual({
    links: [chapter],
    mistakes: ["22: The idea belongs to this already. The first link counts."],
  });
  expect(links("tag_k1, scene_x9, scene_m1")).toEqual({
    links: [scene],
    mistakes: [
      "22: tag_k1 is something else. It was left out.",
      "22: scene_x9 isn't defined. It was left out.",
    ],
  });
});

test("an idea can belong to the whole book, in its order among the others", () => {
  const { story, mistakes } = read(
    "became: [tag_k1, scene_m1]",
    'belongsTo: [chapter_a1, "book", scene_m1, "book"]',
  );
  expect(story.ideas[0].belongsTo).toEqual([
    { kind: "chapter", id: "a1" },
    { kind: "book", id: "" },
    { kind: "scene", id: "m1" },
  ]);
  expect(mistakes).toEqual(["22: The idea belongs to this already. The first link counts."]);
  const again = readStory(writeStory(story));
  expect(again).toMatchObject({ ok: true, story, mistakes: [] });
});

test("an idea has no place only when the file says so", () => {
  const spot = (fields: string) => {
    const { story, mistakes } = read("became: [tag_k1, scene_m1]", fields);
    const [{ x, y }] = story.ideas;
    return { x, y, again: readStory(writeStory(story)), story, mistakes };
  };
  const unplaced = spot("unplaced: true");
  expect(unplaced).toMatchObject({ x: null, y: null, mistakes: [] });
  expect(unplaced.again).toMatchObject({ ok: true, story: unplaced.story });
  expect(spot("unplaced: 3").mistakes).toHaveLength(1);
  expect(spot("unplaced: 3").x).not.toBeNull();
});

test("a resolved idea keeps what it belongs to", () => {
  const { story, mistakes } = read(
    "became: [tag_k1, scene_m1]",
    'where: "retired", belongsTo: [scene_m1]',
  );
  expect(story.ideas[0]).toMatchObject({
    where: "retired",
    belongsTo: [{ kind: "scene", id: "m1" }],
  });
  expect(mistakes).toEqual([]);
});

test("an idea that an older version retired opens as resolved, with the links it has", () => {
  const { story, mistakes } = read('type: "object",', 'type: "object", where: "retired",');
  expect(story.ideas[0]).toMatchObject({ text: "<p>Glass</p>", where: "retired" });
  expect(story.ideas[0].became).toHaveLength(2);
  expect(mistakes).toEqual([]);
});

test("the tags of an idea are in the file, each once", () => {
  const { story, mistakes } = read("became: [tag_k1, scene_m1]", "tags: [tag_k1, tag_k1]");
  expect(story.ideas[0]).toMatchObject({ tags: ["k1"], became: [] });
  expect(mistakes).toEqual(["22: The idea has this tag already. The first link counts."]);
});

test("only a resolved idea has a reason", () => {
  const { story, mistakes } = read("became: [tag_k1, scene_m1]", 'reason: "Merged"');
  expect(story.ideas[0]).toMatchObject({ where: "board", reason: "" });
  expect(mistakes).toEqual(["22: Only a resolved idea has a reason. It was left out."]);
});

describe("pictures", () => {
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const withPicture = (fields: string, rest = "") => `
const tag_k1: Tag = { name: "Mara", type: "character" };
const picture_b1: Picture = {${fields}};
export const story: Story = {
  format: 1,
  title: "Cinder",
  chapters: [],
  tags: [tag_k1],
  pictures: [picture_b1],${rest}
};`;
  const readPicture = (fields: string, images?: Parameters<typeof readStory>[1]) => {
    const read = readStory(withPicture(fields), images);
    if (!read.ok) throw new Error(read.message);
    const mistakes = read.mistakes.filter(({ thing }) => thing === "A picture");
    return { pictures: read.story.pictures, tags: read.story.tags, mistakes };
  };

  test("an image can come from beside the text", () => {
    const fields = ` of: tag_k1, source: "Tall" `;
    const whole = [{ id: "b1", of: "k1", source: "Tall", image }];
    expect(readPicture(fields, [{ id: "b1", image }])).toMatchObject({
      pictures: whole,
      mistakes: [],
    });
    expect(readPicture(`${fields}, image: "${image}"`)).toMatchObject({
      pictures: whole,
      mistakes: [],
    });
  });

  test.each([
    [" of: tag_k1 ", "The image of picture_b1 isn't here."],
    [' of: tag_k1, image: "https://a.org/b.png" ', "isn't one that the app knows"],
    [" of: tag_k1, image: 3 ", "isn't one that the app knows"],
    [` image: "${image}" `, "picture_b1 is a picture of nothing."],
    [` of: tag_k9, image: "${image}" `, "tag_k9 isn't defined."],
  ])("a picture with a mistake is left out, and what it shows stays: %s", (fields, problem) => {
    const { pictures, tags, mistakes } = readPicture(fields);
    expect(pictures).toEqual([]);
    expect(tags).toMatchObject([{ name: "Mara" }]);
    expect(mistakes).toMatchObject([{ result: "The picture was left out." }]);
    expect(mistakes[0].problem).toContain(problem);
  });

  test("one picture stands for a scene, and a mistake in that costs no picture", () => {
    const picture = (id: string, of: string) =>
      `const picture_${id}: Picture = { of: ${of}, image: "${image}" };\n`;
    const read = readStory(`
const chapter_c1: Chapter = { title: "One" };
const tag_k1: Tag = { name: "Mara", type: "character" };
const scene_s1: Scene = { chapter: chapter_c1, title: "Ash" };
${picture("b1", "scene_s1")}${picture("b2", "scene_s1")}${picture("b3", "tag_k1")}
export const story: Story = {
  format: 1,
  title: "Cinder",
  chapters: [chapter_c1],
  tags: [tag_k1],
  scenes: [scene_s1],
  pictures: [picture_b1, picture_b2, picture_b3],
  scenePictures: [picture_b3, picture_b2, picture_b1, picture_b9],
};`);
    if (!read.ok) throw new Error(read.message);
    expect(read.story.pictures.map(({ id, standsForScene }) => [id, standsForScene])).toEqual([
      ["b1", false],
      ["b2", true],
      ["b3", false],
    ]);
    expect(read.mistakes.map(({ problem }) => problem)).toEqual([
      "This isn’t a picture of a scene.",
      "The scene has a picture already.",
      "picture_b9 isn't defined.",
    ]);
    const again = readStory(writeStory(read.story));
    expect(again).toMatchObject({ ok: true, story: read.story, mistakes: [] });
  });

  test("an image of many megabytes is read, and a text without its end is refused", () => {
    const large = `data:image/png;base64,${"A".repeat(12_000_000)}`;
    expect(readPicture(` of: tag_k1, image: "${large}" `).pictures[0].image).toBe(large);
    expect(readStory(withPicture(` of: tag_k1, image: "${large} `)).ok).toBe(false);
  });
});

test("the words of an idea are plain, or formatted, and keep their lines and signs", () => {
  const idea = (fields: string) => {
    const { story, mistakes } = read('text: "Glass",', `${fields},`);
    expect(mistakes).toEqual([]);
    return story.ideas[0].text;
  };
  expect(idea('text: " Glass \\n\\nor <b>fur</b>"')).toBe(
    "<p>Glass</p><p></p><p>or &lt;b&gt;fur&lt;/b&gt;</p>",
  );
  const bold = '<p><b>Glass</b> <span style=\\"color:#b3261e\\">slippers</span></p>';
  expect(idea(`text: "Glass slippers", formatted: "${bold}"`)).toBe(bold.replaceAll("\\", ""));
  // Whatever else is in the formatted words is cleaned, and without any the plain ones count.
  expect(idea('text: "Glass", formatted: "<p onclick=\\"x()\\"><i>Fur</i></p>"')).toBe(
    "<p><i>Fur</i></p>",
  );
  expect(idea('text: "Glass", formatted: "<script>x()</script>"')).toBe("<p>Glass</p>");
});

test("the types that ideas had before they shared those of tags are read as what they are now", () => {
  const types = ["place", "person", "object", "event", "theme", "premise", "utility"];
  const ideas = types.map(
    (type, i) => `const idea_i${i}: Idea = { type: "${type}", text: "Mara", color: "#102030" };`,
  );
  const names = types.map((_, i) => `idea_i${i}`).join(", ");
  const file = `const chapter_c: Chapter = { title: "One" };\n${ideas.join("\n")}\nexport const story: Story = { format: 1, title: "S", chapters: [chapter_c], ideas: [${names}] };`;
  const read = readStory(file);
  if (!read.ok) throw new Error(read.message);
  expect(read.story.ideas.map(({ type }) => type)).toEqual([
    ...["location", "character", "thing", "event", "theme", "premise", "unknown"],
  ]);
  expect(read.story.ideas[6]).toMatchObject({ text: "<p>Mara</p>", color: "#102030" });
  // Only the one that no idea can be is a mistake. The older format is none.
  expect(read.mistakes).toMatchObject([
    { problem: "“type” isn't what it should be.", result: "It is Unknown." },
  ]);
  expect(stampTags(read.story).every(({ name }) => name !== "Mara")).toBe(true);
  const again = readStory(writeStory(read.story));
  expect(again).toMatchObject({ ok: true, mistakes: [], story: { ideas: read.story.ideas } });
});
