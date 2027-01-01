// @vitest-environment jsdom
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { newStory, type Story } from "../model/story.ts";
import { FIRST_HUB } from "../model/hub.ts";
import { anyEdit } from "../testing/edits.ts";
import { writeStory } from "./writeStory.ts";

const CINDER: Story = {
  pictures: [],
  title: "Cinder",
  kind: "play",
  synopsis: "<p>She loses a <b>shoe</b>.</p>",
  chapters: [
    { id: "a1", title: "The Ball", color: "#c9dcf5", notes: "" },
    { id: "a2", title: "", color: null, notes: "<p>Later.</p>" },
  ],
  unplacedChapters: [],
  tags: [
    {
      id: "k1",
      name: "Glass slippers",
      type: "thing",
      icon: "👠",
      description: "<p>Made by magic.</p>",
      color: "#d8eed8",
      otherNames: ["the slipper"],
      notes: "",
    },
    {
      id: "k2",
      name: "Midnight",
      type: "unknown",
      icon: null,
      description: "",
      color: null,
      otherNames: ["twelve", "the last stroke"],
      notes: "Two\nlines",
    },
  ],
  scenes: [
    {
      id: "m3",
      chapter: null,
      title: "",
      prompt: "",
      precis: "",
      text: "",
      notes: "",
      tags: [],
      color: null,
      stamps: [],
      importance: 2,
      target: 0,
      angle: null,
    },
    {
      id: "m1",
      chapter: "a1",
      title: "The Gift",
      prompt: "What changes?",
      color: "#f6c9c9",
      precis: "<p>The slippers are made.</p>",
      text: "<p>Once.</p>",
      notes: "<p>Short.</p>",
      tags: [
        { tag: "k1", intensity: 1, role: "made" },
        { tag: "k2", intensity: 0, role: "" },
      ],
      stamps: [
        { kind: "keep", words: "" },
        { kind: "words", words: 'too "slow"' },
      ],
      importance: 4,
      target: 1200,
      angle: null,
    },
    {
      id: "m2",
      chapter: "a1",
      title: "Midnight",
      prompt: "",
      color: null,
      precis: '<p>Then <mark data-n="p3">the "last" stroke</mark>. &lt;mark data-n="p3"&gt;</p>',
      text: "",
      notes: "",
      tags: [{ tag: "k1", intensity: -2.5, role: "lost" }],
      stamps: [{ kind: "star", words: "" }],
      importance: 2,
      target: null,
      angle: null,
    },
  ],
  ideas: [
    {
      id: "p1",
      text: "<p>Fog</p>",
      type: "event",
      x: 14,
      y: 0,
      where: "board",
      reason: "",
      color: null,
      drawing: "",
      tags: [],
      became: [],
      belongsTo: [],
      passages: [],
    },
    {
      id: "p2",
      text: "<p>Shoes made of glass</p>",
      type: "object",
      x: -20,
      y: 112,
      where: "board",
      reason: "",
      color: "#e4d3f0",
      drawing: "p0:u:2s.1e.5.-3/e0:64:0.0",
      tags: ["k2"],
      became: [
        { kind: "tag", id: "k1" },
        { kind: "scene", id: "m1" },
      ],
      belongsTo: [
        { kind: "scene", id: "m2" },
        { kind: "chapter", id: "a1" },
      ],
      passages: [],
    },
    {
      id: "p3",
      text: "",
      type: "event",
      x: 0,
      y: 0,
      where: "board",
      reason: "",
      color: null,
      drawing: "",
      tags: [],
      became: [],
      belongsTo: [],
      passages: [{ id: "p3", scene: "m2", words: 'the "last" stroke' }],
    },
  ],
  links: [
    { between: ["p1", "p2"], label: "hides" },
    { between: ["p2", "p3"], label: "" },
  ],
  notes: "",
  hub: FIRST_HUB,
  guide: null,
};

test("a story becomes definitions, each before it is used, without what goes without saying", () => {
  expect(writeStory(CINDER)).toBe(`import type { Chapter, Idea, Scene, Story, Tag } from "plotty";

const chapter_a1: Chapter = {
  title: "The Ball",
  color: "#c9dcf5",
};

const chapter_a2: Chapter = {
  title: "",
  notes: "<p>Later.</p>",
};

const tag_k1: Tag = {
  name: "Glass slippers",
  type: "thing",
  icon: "👠",
  description: "<p>Made by magic.</p>",
  color: "#d8eed8",
  otherNames: ["the slipper"],
};

const tag_k2: Tag = {
  name: "Midnight",
  type: "unknown",
  otherNames: [
    "twelve",
    "the last stroke",
  ],
  notes: "Two\\nlines",
};

const scene_m1: Scene = {
  chapter: chapter_a1,
  title: "The Gift",
  prompt: "What changes?",
  color: "#f6c9c9",
  precis: "<p>The slippers are made.</p>",
  text: "<p>Once.</p>",
  notes: "<p>Short.</p>",
  tags: [
    { tag: tag_k1, role: "made" },
    { tag: tag_k2, intensity: 0 },
  ],
  stamps: [
    "keep",
    { words: "too \\"slow\\"" },
  ],
  importance: 4,
  target: 1200,
};

const scene_m2: Scene = {
  chapter: chapter_a1,
  title: "Midnight",
  precis: "<p>Then <mark data-n=\\"idea_p3\\">the \\"last\\" stroke</mark>. &lt;mark data-n=\\"p3\\"&gt;</p>",
  tags: [{ tag: tag_k1, intensity: -2.5, role: "lost" }],
  stamps: ["star"],
};

const scene_m3: Scene = {
  title: "",
  target: 0,
};

const idea_p1: Idea = {
  type: "event",
  text: "Fog",
  x: 14,
  y: 0,
};

const idea_p2: Idea = {
  type: "object",
  text: "Shoes made of glass",
  x: -20,
  y: 112,
  color: "#e4d3f0",
  drawing: "p0:u:2s.1e.5.-3/e0:64:0.0",
  tags: [tag_k2],
  became: [
    tag_k1,
    scene_m1,
  ],
  belongsTo: [
    scene_m2,
    chapter_a1,
  ],
};

const idea_p3: Idea = {
  type: "event",
  text: "",
  x: 0,
  y: 0,
  about: { scene: scene_m2, passage: "the \\"last\\" stroke" },
};

export const story: Story = {
  format: 1,
  title: "Cinder",
  kind: "play",
  synopsis: "<p>She loses a <b>shoe</b>.</p>",
  chapters: [
    chapter_a1,
    chapter_a2,
  ],
  tags: [
    tag_k1,
    tag_k2,
  ],
  scenes: [
    scene_m1,
    scene_m2,
    scene_m3,
  ],
  ideas: [
    idea_p1,
    idea_p2,
    idea_p3,
  ],
  links: [
    { between: [idea_p1, idea_p2], label: "hides" },
    { between: [idea_p2, idea_p3] },
  ],
};
`);
});

test("a blank story has only what it can't do without", () => {
  const { chapters, ...rest } = newStory();
  const file = writeStory({ ...rest, chapters: [{ ...chapters[0], id: "a1" }] });
  expect(file).toMatch(/^import type \{ Chapter, Story \} from "plotty";\n/);
  expect(file).toContain('  title: "",\n  chapters: [chapter_a1],\n};\n');
});

test("notes on the whole book are written after the lists", () => {
  const file = writeStory({ ...CINDER, notes: "<p>Slower.</p>" });
  expect(file).toContain('  notes: "<p>Slower.</p>",\n};');
});

test("unplaced chapters are written after those of the book, in a list of their own", () => {
  const cut = { id: "u1", title: "Cut", color: null, notes: "" } as const;
  const file = writeStory({ ...CINDER, unplacedChapters: [cut] });
  expect(file.indexOf("const chapter_u1: Chapter")).toBeGreaterThan(
    file.indexOf("const chapter_a2: Chapter"),
  );
  expect(file).toContain("    chapter_a2,\n  ],\n  unplacedChapters: [chapter_u1],\n");
  // Files without one are as they were.
  expect(writeStory(CINDER)).not.toContain("unplacedChapters");
});

test("a hub with words of its own is written, a line for each circle", () => {
  const hub = { ...FIRST_HUB, middle: ["Home", "Away", "Loss", "Gain"] };
  expect(writeStory({ ...CINDER, hub })).toContain(`  hub: {
    inner: ["You", "Need", "Go", "Search", "Find", "Take", "Return", "Change"],
    middle: ["Home", "Away", "Loss", "Gain"],
    outer: ["Order", "Ignorance", "Chaos", "Enlightenment"],
  },
};
`);
  expect(writeStory({ ...CINDER, hub: { ...FIRST_HUB, hidden: ["inner", "outer"] } })).toContain(
    '    hidden: ["inner", "outer"],\n  },\n',
  );
});

test("any text stands on one line and comes back exactly", () => {
  const texts = ['"', "\\", "${x}", "`*/ //", "a\nb\r\n\tc", "👩‍👧", "\u2028\u2029", "\ud800", "\0"];
  for (const title of [...texts, texts.join("")]) {
    const file = writeStory({ ...CINDER, title });
    const [, written] = /^ {2}format: 1,\n {2}title: (.*),\n {2}kind:/m.exec(file) ?? [];
    expect(JSON.parse(written)).toBe(title);
    expect(file).not.toMatch(/[\r\u2028\u2029]/);
  }
});

test("changing one title changes one line", () => {
  const before = writeStory(CINDER).split("\n");
  const [loose, gift, midnight] = CINDER.scenes;
  const scenes = [loose, { ...gift, title: "The Present" }, midnight];
  const after = writeStory({ ...CINDER, scenes }).split("\n");
  expect(after).toHaveLength(before.length);
  expect(after.filter((line, i) => line !== before[i])).toEqual(['  title: "The Present",']);
});

test("the same story always gives the same file, however it was made", async () => {
  await fc.assert(
    fc.property(fc.array(anyEdit, { maxLength: 60, size: "max" }), (edits) => {
      const story = edits.reduce((now, { run }) => run(now), newStory());
      const file = writeStory(story);
      expect(writeStory(story)).toBe(file);
      expect(writeStory(backwards(story))).toBe(file);
    }),
  );
});

/** The same story, with the fields of everything in another order. */
function backwards<Value>(value: Value): Value;
function backwards(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((each: unknown) => backwards(each));
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .reverse()
      .map(([name, each]) => [name, backwards(each)]),
  );
}

test("a picture is a definition of its own, and a copy can keep the image elsewhere", () => {
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const pictures = [
    {
      id: "b1",
      of: "k1",
      name: "Later, cracked",
      source: "Made of glass.",
      shows: "A shoe with a crack.",
      image,
      standsForScene: false,
    },
  ];
  const file = writeStory({ ...CINDER, pictures });
  expect(file).toContain(`const picture_b1: Picture = {
  of: tag_k1,
  name: "Later, cracked",
  source: "Made of glass.",
  shows: "A shoe with a crack.",
  image: "${image}",
};
`);
  expect(file).toContain("  pictures: [picture_b1],\n");
  expect(file.split("\n", 1)[0]).toContain("Picture");
  const words = writeStory({ ...CINDER, pictures }, true);
  expect(words).toContain("picture_b1");
  expect(words).not.toContain("base64");
  expect(words).not.toContain("scenePictures");
  expect(writeStory(CINDER)).not.toContain("icture");
});

test("the format of the words of an idea is in the file beside the plain ones", () => {
  const written = (text: string) => {
    const file = writeStory({ ...CINDER, ideas: [{ ...CINDER.ideas[0], text }] });
    const idea = file.slice(file.indexOf("const idea_p1"));
    return idea.split("\n").filter((line) => /^ {2}(?:text|formatted):/.test(line));
  };
  expect(written("<p>Fog</p><p></p><p>&lt;b&gt;</p>")).toEqual(['  text: "Fog\\n\\n<b>",']);
  expect(written("<p><b>Fog</b></p><p>Rain</p>")).toEqual([
    '  text: "Fog\\nRain",',
    '  formatted: "<p><b>Fog</b></p><p>Rain</p>",',
  ]);
  // The plain words would come back with one space, and the file would change on its own.
  expect(written("<p>a  b </p>")).toEqual(['  text: "a  b ",', '  formatted: "<p>a  b </p>",']);
});
