import { expect, test } from "vite-plus/test";
import { countKinds, notesToBrowse, searchable, searchStory, type Found } from "./search.ts";
import { FIRST_PROMPT, newStory, type Idea, type Scene, type Story } from "./story.ts";

const plainScene: Scene = {
  ...{ id: "", chapter: null, title: "", prompt: FIRST_PROMPT, precis: "", text: "", notes: "" },
  ...{ tags: [], color: null, stamps: [], importance: 2, target: null, angle: null },
};
const plainIdea: Idea = {
  ...{ id: "", text: "", type: "event", x: 0, y: 0, where: "board", reason: "", color: null },
  ...{ drawing: "", tags: [], became: [], belongsTo: [], passages: [] },
};

/** A story that has the word "rain" once in every place that can be searched. */
function rainy(): Story {
  return {
    ...newStory(),
    title: "Rain town",
    synopsis: "<p>All the rain</p>",
    notes: "<p>Book rain</p>",
    chapters: [
      { id: "c1", title: "Dry", color: null, notes: "" },
      { id: "c2", title: "Rain falls", color: null, notes: "<p>Chapter rain</p>" },
    ],
    scenes: [
      { ...plainScene, id: "loose", title: "Rain, loose", prompt: "Will rain come?" },
      {
        ...plainScene,
        ...{ id: "late", chapter: "c2", title: "Rain late" },
        precis: '<p>A <mark data-n="n1">ra<strong>in</strong></mark> &amp; more</p>',
        text: "<p>First line</p><p>Then RAIN and rain</p>",
        notes: "<p>Scene rain</p>",
        stamps: [{ kind: "words", words: "more rain" }],
        tags: [{ tag: "t1", intensity: 5, role: "Brings rain" }],
      },
      { ...plainScene, id: "early", chapter: "c1", title: "Early rain" },
    ],
    tags: [
      {
        ...{ id: "t1", name: "Rainmaker", type: "character", icon: null, color: null },
        ...{ otherNames: ["Mr Rain"], description: "<p>Rain man</p>", notes: "Rain notes" },
      },
    ],
    ideas: [
      { ...plainIdea, id: "i1", text: "Rain dance\nSecond line" },
      { ...plainIdea, id: "i2", text: "Old", where: "retired", reason: "Too much rain" },
      { ...plainIdea, id: "i3", text: "Wet street" },
      {
        ...plainIdea,
        id: "n1",
        text: "Why rain?",
        passages: [{ id: "n1", scene: "late", words: "rain" }],
      },
    ],
    links: [
      { between: ["i1", "i2"], label: "rain that is over" },
      { between: ["i1", "i3"], label: "rain link" },
    ],
  };
}

const find = (story: Story, words: string) => searchStory(searchable(story), words);
const shape = ({ kind, title, where, place }: Found) => [kind, title, where, place].join(" | ");

test("every text of the story is found, by kind and in story order", () => {
  expect(find(rainy(), " RAIN ").map(shape)).toEqual([
    "scenes | Early rain | Title | Dry",
    "scenes | Rain late | Title | Rain falls",
    "scenes | Rain late | Précis | Rain falls",
    "scenes | Rain late | Stamp | Rain falls",
    "scenes | Rain, loose | Title | Unplaced",
    "scenes | Rain, loose | Prompt | Unplaced",
    "text | Rain late | Main text | Rain falls",
    "chapters | Rain falls | Chapter | ",
    "tags | Rain late | Role of Rainmaker | Rain falls",
    "tags | Rainmaker | Name | ",
    "tags | Rainmaker | Other name | ",
    "tags | Rainmaker | Description | ",
    "tags | Rainmaker | Notes | ",
    "ideas | Rain dance | Idea | ",
    "ideas | Old | Reason | ",
    "ideas | Rain dance – Wet street | Link | ",
    "notes | “rain” | Note | Rain late",
    "notes | “rain” | Passage | Rain late",
    "jotter | Rain late | Jotter | Rain falls",
    "jotter | Rain falls | Jotter | ",
    "jotter | Rain town | Jotter | ",
    "story | Rain town | Title | ",
    "story | Rain town | Synopsis | ",
  ]);
});

test("a chapter outside the book is found, and leads to another place", () => {
  const { chapters, ...story } = rainy();
  const [dry, rain] = chapters;
  const found = find({ ...story, chapters: [dry], unplacedChapters: [rain] }, "rain falls");
  expect(found.map(shape)).toEqual(["chapters | Rain falls | Chapter | Unplaced"]);
  expect(found[0].source).toEqual({ what: "unplacedChapter", id: rain.id });
  const [late] = find({ ...story, chapters: [dry], unplacedChapters: [rain] }, "rain late");
  expect(late.place).toBe("Unplaced: Rain falls");
});

test("a result says where it leads", () => {
  const found = find(rainy(), "rain");
  const of = (where: string) => found.find((each) => each.where === where)?.source;
  expect(of("Main text")).toEqual({ what: "scene", id: "late", field: "text" });
  expect(of("Role of Rainmaker")).toEqual({ what: "role", id: "late", tag: "t1" });
  expect(of("Note")).toEqual({ what: "note", id: "n1", scene: "late" });
  expect(of("Other name")).toEqual({ what: "otherName", id: "t1", name: "Mr Rain" });
  expect(of("Link")).toEqual({ what: "idea", id: "i1" });
});

test("a result shows the line with the first match, and how many more there are", () => {
  const [text] = find(rainy(), "rain").filter(({ kind }) => kind === "text");
  expect(text).toMatchObject({ excerpt: "Then RAIN and rain", more: 1 });
  // Without the format, a word is whole again.
  expect(find(rainy(), "rain & more")).toHaveLength(1);
});

test("a long line is cut around the match, at a word", () => {
  const long = `${"before ".repeat(20)}needle ${"after ".repeat(40)}`;
  const story = { ...newStory(), notes: `<p>${long}</p>` };
  const [{ excerpt }] = find(story, "needle");
  expect(excerpt).toMatch(/^…before before .*needle after .*…$/);
  expect(excerpt.length).toBeLessThan(145);
  const [{ excerpt: unbroken }] = find(
    { ...story, notes: `<p>${"x".repeat(90)}needle</p>` },
    "needle",
  );
  expect(unbroken).toBe(`…${"x".repeat(40)}needle`);
});

test("signs are only signs, and nothing is found without words", () => {
  expect(find(rainy(), "rain?").map(({ where }) => where)).toEqual(["Note"]);
  expect(find(rainy(), ".*")).toEqual([]);
  expect(find(rainy(), "  ")).toEqual([]);
});

test("the prompt of the app isn't the author's, nor is one that a précis has replaced", () => {
  const scene = { ...plainScene, id: "s", title: "S" };
  expect(find({ ...newStory(), scenes: [scene] }, "change turns")).toEqual([]);
  const written = { ...scene, prompt: "Who falls?", precis: "<p>She does</p>" };
  expect(find({ ...newStory(), scenes: [written] }, "falls")).toEqual([]);
});

test("the results of each kind are counted", () => {
  expect(countKinds(find(rainy(), "rain"))).toEqual({
    ...{ scenes: 6, text: 1, chapters: 1, tags: 5, ideas: 3, notes: 2, jotter: 3, story: 2 },
  });
});

test("without words, each note shows once", () => {
  const story = rainy();
  const bare = { ...plainIdea, id: "n2", passages: [{ id: "n2", scene: "early", words: "drops" }] };
  const notes = notesToBrowse(searchable({ ...story, ideas: [...story.ideas, bare] }));
  expect(notes.map(({ title, excerpt }) => [title, excerpt])).toEqual([
    // Its scene comes first, although the note is newer.
    ["“drops”", ""],
    ["“rain”", "Why rain?"],
  ]);
});

test("a changed scene is read again", () => {
  const story = rainy();
  expect(find(story, "thunder")).toEqual([]);
  const scenes = story.scenes.map((each) => ({ ...each, text: "<p>Thunder</p>" }));
  expect(find({ ...story, scenes }, "thunder")).toHaveLength(3);
});

test("a resolved note is found among the ideas, where it can be reopened", () => {
  const story = rainy();
  const ideas = story.ideas.map((idea) =>
    idea.id === "n1" ? { ...idea, where: "retired" as const } : idea,
  );
  const found = find({ ...story, ideas }, "rain").map(shape);
  expect(found.filter((line) => line.startsWith("notes"))).toEqual([]);
  expect(found.filter((line) => line.includes("Why rain?"))).toEqual([
    "ideas | Why rain? | Resolved idea | ",
    "ideas | Why rain? | Passage | ",
  ]);
});
