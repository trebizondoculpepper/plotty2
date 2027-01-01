// @vitest-environment jsdom
import { expect, test } from "vite-plus/test";
import { EXAMPLES } from "./examples.ts";
import { GUIDES } from "./guides.ts";
import type { Belonging } from "./model/story.ts";
import { firstSymbol } from "./model/tags.ts";
import { readStory } from "./storage/readStory.ts";
import { writeStory } from "./storage/writeStory.ts";
import { TEMPLATES } from "./templates.ts";
import { LABELS } from "./theme/palettes.ts";
import { brokenContracts } from "./testing/contracts.ts";

const [CINDERELLA, SHREK] = EXAMPLES;

const files = import.meta.glob<string>("../examples/*.story.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});

test("each example is a story file without a mistake, and can be saved", () => {
  for (const file of Object.values(files)) {
    expect(readStory(file)).toMatchObject({ ok: true, mistakes: [] });
  }
  for (const { name, icon, read } of EXAMPLES) {
    const story = read();
    expect(story.title).toBe(name);
    expect(brokenContracts(story)).toEqual([]);
    expect(readStory(writeStory(story))).toEqual({ ok: true, story, mistakes: [] });
    expect(icon).toBe(firstSymbol(icon));
  }
});

test("each example is described by its plot, in one or two sentences", () => {
  for (const { name, description } of EXAMPLES) {
    expect(description, name).toMatch(/^[A-Z][^.]+\.( [A-Z][^.]+\.)?$/);
    expect(description.length, name).toBeLessThan(200);
    // What it teaches about planning is in its notes.
    expect(description, name).not.toMatch(
      /\b(film|play|novel|plan|acts?|parts|beats?|points|stages?|structure|scenes?|tags|chapters)\b/i,
    );
  }
});

test("each example begins with the guide that the specification gives it, and all its scenes", () => {
  expect(
    EXAMPLES.map(({ name, read }) => {
      const { guide, scenes } = read();
      return [name, guide, scenes.length];
    }),
  ).toEqual([
    ["Cinderella", "story-circle", 44],
    ["Shrek", "heros-journey", 19],
    ["Finding Nemo", "story-spine", 18],
    ["Baby Boom", "heroines-journey", 16],
    ["Back to the Future", "three-acts", 17],
    ["Julius Caesar", "freytags-pyramid", 18],
    ["Groundhog Day", "save-the-cat", 18],
    ["The Silence of the Lambs", "seven-points", 17],
    ["Pride and Prejudice", "seven-points", 20],
    ["My Neighbor Totoro", "kishotenketsu", 14],
    ["Star Wars", "monomyth", 18],
    ["Murder on the Orient Express", "three-acts", 8],
    ["When Harry Met Sally…", "three-acts", 8],
  ]);
});

test("Cinderella has three chapters, and tags that are used in its scenes", () => {
  const { title, chapters, scenes, tags } = CINDERELLA.read();
  expect(title).toBe("Cinderella");
  expect(
    [...chapters.map(({ id }) => id), null].map(
      (chapter) => scenes.filter((scene) => scene.chapter === chapter).length,
    ),
  ).toEqual([11, 17, 13, 3]);
  expect(chapters.map((chapter) => chapter.title)).toEqual(["Household", "The Ball", "Aftermath"]);
  const used = new Set(scenes.flatMap((scene) => scene.tags.map(({ tag }) => tag)));
  expect(tags).toHaveLength(12);
  expect(tags.filter(({ id }) => !used.has(id))).toEqual([]);
});

test("the characters of an example each have a label of their own as colour", () => {
  const labels = LABELS.colors.map(({ color }) => color);
  for (const { name, read } of EXAMPLES) {
    const colors = read().tags.flatMap(({ type, color }) => (type === "character" ? [color] : []));
    expect(new Set(colors).size, name).toBe(colors.length);
    expect(colors.filter((color) => color === null || !labels.includes(color))).toEqual([]);
  }
});

test("each reading is a story of its own", () => {
  const [one, two] = [CINDERELLA.read(), CINDERELLA.read()];
  expect(one).toEqual(two);
  expect(one.scenes[0]).not.toBe(two.scenes[0]);
});

const ORIENT_EXPRESS = "Murder on the Orient Express";
const HARRY_MET_SALLY = "When Harry Met Sally…";

const WORKED = EXAMPLES.filter((example) => example !== CINDERELLA);

test.each(WORKED)("$name names every stage of its guide, and is worked out", ({ name, read }) => {
  const { scenes, tags, chapters, guide, synopsis, ideas } = read();
  const notesOn = (kind: Belonging["kind"]) =>
    ideas
      .filter(({ belongsTo }) => belongsTo.some((link) => link.kind === kind))
      .map(({ text }) => text)
      .join(" ");
  if (!guide) throw new Error("There is no guide.");
  expect(synopsis).not.toBe("");
  // It says that it is one way to read the story.
  expect(notesOn("book")).toContain("one reading");
  for (const { name } of GUIDES[guide].stages) expect(notesOn("scene")).toContain(name);
  // Two are laid out like the template of their genre, which has one chapter.
  const isOfGenre = name === ORIENT_EXPRESS || name === HARRY_MET_SALLY;
  expect(chapters.length).toBeGreaterThan(isOfGenre ? 0 : 1);
  for (const { chapter, precis, tags: links } of scenes) {
    expect(chapter).not.toBeNull();
    expect(precis).not.toBe("");
    expect(links.length).toBeGreaterThan(1);
  }
  const used = new Set(scenes.flatMap((scene) => scene.tags.map(({ tag }) => tag)));
  expect(tags.filter(({ id }) => !used.has(id))).toEqual([]);
});

test("Murder on the Orient Express has the beats of its genre, and the chooser gives nothing away", () => {
  const example = EXAMPLES.find(({ name }) => name === ORIENT_EXPRESS)!;
  const template = TEMPLATES.find(({ name }) => name === "Murder mystery")!;
  const { scenes, tags, ideas, guide, chapters } = example.read();
  expect(scenes.map(({ title }) => title)).toEqual(template.scenes.map(({ title }) => title));
  expect(chapters).toHaveLength(template.chapters.length);
  expect(guide).toBe(template.guide);
  // The card shows these. What the scenes say is only there once it is open.
  const shown = [example.description, ...tags.map(({ name }) => name)].join(" ");
  expect(shown).not.toMatch(/twelve|jury|together|Cassetti|conspir|all of them/i);
  for (const { id } of scenes) {
    const [note, ...more] = ideas.filter(({ belongsTo }) => belongsTo.some((to) => to.id === id));
    expect(note.text).toMatch(/In the novel:.*As structure:/s);
    expect(more).toEqual([]);
  }
  // What they said is trusted until it is seen in another way.
  const alibis = tags.find(({ name }) => name === "The alibis")?.id;
  const course = scenes.flatMap((scene) =>
    scene.tags.filter(({ tag }) => tag === alibis).map(({ intensity }) => intensity),
  );
  expect(course).toEqual([1, 1, 3, 4, 5, -4, -5]);
});

test("When Harry Met Sally… has the beats of its genre, and a habit that changes its meaning", () => {
  const { scenes, tags, ideas, guide, chapters } = EXAMPLES.find(
    ({ name }) => name === HARRY_MET_SALLY,
  )!.read();
  const template = TEMPLATES.find(({ name }) => name === "Romantic Comedy")!;
  expect(scenes.map(({ title }) => title)).toEqual(template.scenes.map(({ title }) => title));
  expect(chapters).toHaveLength(template.chapters.length);
  expect(guide).toBe(template.guide);
  for (const { id } of scenes) {
    const notes = ideas.filter(({ belongsTo }) => belongsTo.some((to) => to.id === id));
    expect(notes.map(({ text }) => text)).toEqual([
      expect.stringMatching(/In the film:.*As structure:/s),
    ]);
  }
  const orders = tags.find(({ name }) => name === "Sally’s orders")?.id;
  const course = scenes.flatMap(({ title, tags: links }) =>
    links.filter(({ tag }) => tag === orders).map(({ intensity }) => [title, intensity]),
  );
  expect(course).toEqual([
    ["They Meet", -2],
    ["Thrown Together", -1],
    ["Growing Closer", 2],
    ["Love Is Chosen", 5],
  ]);
});

test("Shrek’s wish to be alone gives way to trust", () => {
  const { scenes, tags } = SHREK.read();
  const course = (name: string) => {
    const own = tags.find((tag) => tag.name === name)?.id;
    return scenes.flatMap((scene) =>
      scene.tags.filter(({ tag }) => tag === own).map(({ intensity }) => intensity),
    );
  };
  const [alone, trust] = [course("Wish to be alone"), course("Trust in others")];
  expect([alone[0], alone.at(-1)]).toEqual([5, -5]);
  expect([trust[0], trust.at(-1)]).toEqual([-4, 5]);
});

test("Cinderella’s threads rise and fall with the story", () => {
  const { scenes, tags } = CINDERELLA.read();
  const course = (name: string) => {
    const own = tags.find((tag) => tag.name === name)?.id;
    return scenes.flatMap((scene) =>
      scene.tags.filter(({ tag }) => tag === own).map(({ intensity }) => intensity),
    );
  };
  // The invitation, the refusal, the magic, the dance, midnight, the outhouse, and the slipper fits.
  expect(course("Cinders’ hope")).toEqual([-2, 1, -4, 3, 4, -3, -5, 4, 5]);
  // It matters at midnight, and most when it fits.
  expect(course("Glass slipper")).toEqual([1, 1, 4, 3, 3, 5]);
  expect(course("Stepfamily cruelty")).toEqual([2, 4, 1, 5, 4, 2]);
  expect(course("Desmond’s search for a bride")).toEqual([1, 2, 4, 3, 4, 5]);
  expect(course("Desdemona’s search for a suitable match")).toEqual([3, 2, 4, 3, 5]);
});

// How much a character matters in a scene, from being mentioned to turning the story.
test.each([
  ["Shrek", "Shrek", "I object", "Paid in full"],
  ["Shrek", "Fiona", "The kiss", "Why he lives alone"],
  ["Shrek", "Donkey", "The quiet he asked for", "A meal at the windmill"],
  ["Cinderella", "Cinders", "Cinders and Desmond marry", "Cinders scrubs the floors"],
  [
    "Cinderella",
    "Desdemona",
    "Desdemona gives her blessing",
    "Desdemona scrutinizes Cinders from across the room",
  ],
  ["Baby Boom", "J.C. Wiatt", "No, thank you", "She wants to go back"],
  ["Baby Boom", "Elizabeth", "She doesn’t sign", "A house from a picture"],
  ["Finding Nemo", "Marlin", "Swim down", "The story travels ahead"],
  ["Finding Nemo", "Nemo", "Nemo swims to the boat", "One egg is left"],
  ["Finding Nemo", "Dory", "A light in the deep", "The turtles let their children fall"],
  ["Groundhog Day", "Phil Connors", "Coffee for the crew", "The road is closed"],
  ["Groundhog Day", "Rita", "Slapped, and slapped again", "It will be cold and grey"],
  ["Groundhog Day", "Ned Ryerson", "Rise and shine", "The same song"],
  ["Back to the Future", "Marty McFly", "Earth Angel", "No roads"],
  ["Back to the Future", "Doc Brown", "The cable comes loose", "A letter for later"],
  ["Back to the Future", "George McFly", "You leave her alone", "The car hits the wrong boy"],
  ["Julius Caesar", "Brutus", "Two speeches", "Beware the ides of March"],
  ["Julius Caesar", "Mark Antony", "Two speeches", "Let us be sacrificers"],
  ["Julius Caesar", "Cassius", "Cassius holds up a mirror", "The Capitol"],
  ["Julius Caesar", "Caesar", "The Capitol", "A holiday for Caesar"],
  ["My Neighbor Totoro", "Satsuki", "Please, Totoro", "Corn for Mother"],
  ["My Neighbor Totoro", "Mei", "Mei follows a trail", "The bus stop"],
  ["My Neighbor Totoro", "Totoro", "The bus stop", "The way is gone"],
  ["The Silence of the Lambs", "Clarice Starling", "In the dark", "An offer that isn’t real"],
  ["The Silence of the Lambs", "Hannibal Lecter", "Behind the glass", "The head in the jar"],
  [
    "The Silence of the Lambs",
    "Catherine Martin",
    "The dog at the edge",
    "Chilton has been listening",
  ],
  ["Pride and Prejudice", "Elizabeth Bennet", "Till this moment", "Bingley comes back"],
  ["Pride and Prejudice", "Mr Darcy", "The first proposal", "What Wickham says"],
  ["Pride and Prejudice", "Jane Bennet", "Bingley comes back", "The first proposal"],
  ["Pride and Prejudice", "Mr Wickham", "What Wickham says", "The ball at Netherfield"],
  ["Murder on the Orient Express", "Hercule Poirot", "The Reveal", "The Closed World"],
  ["Murder on the Orient Express", "Ratchett", "The Crime", "The Detective"],
  ["Murder on the Orient Express", "Mrs Hubbard", "The Reveal", "The Closed World"],
  ["When Harry Met Sally…", "Harry Burns", "Love Is Chosen", "Crossed Wires"],
  ["When Harry Met Sally…", "Sally Albright", "They Part", "Crossed Wires"],
  ["When Harry Met Sally…", "Jess", "Crossed Wires", "Bad Timing"],
  ["When Harry Met Sally…", "Marie", "Crossed Wires", "Thrown Together"],
  ["Star Wars", "Luke", "He switches it off", "That’s no moon"],
  ["Star Wars", "Leia", "Into the rubbish", "A cell with a princess in it"],
  ["Star Wars", "Obi-Wan Kenobi", "The old knight stops", "The port"],
  ["Star Wars", "Han Solo", "Han comes back", "That’s no moon"],
] as const)(
  "in $0, $1 matters most in “$2”, and little in “$3”",
  (name, character, most, little) => {
    const { scenes, tags } = EXAMPLES.find((example) => example.name === name)!.read();
    const own = tags.find((tag) => tag.name === character)?.id;
    const course = scenes.flatMap(({ title, tags: links }) =>
      links.filter(({ tag }) => tag === own).map(({ intensity }) => [title, intensity] as const),
    );
    const at = new Map(course);
    expect(at.get(most)).toBe(Math.max(...course.map(([, intensity]) => intensity)));
    expect(at.get(little)).toBeLessThanOrEqual((at.get(most) ?? 0) - 2);
    expect(at.get(little)).toBeGreaterThan(0);
  },
);
