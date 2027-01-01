// @vitest-environment jsdom
import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { addIdea, endBelonging, linkToStory, resolveIdeas } from "./ideas.ts";
import { addNote, notesOn } from "./passages.ts";
import {
  findMatches,
  REPLACE_FIELDS,
  replaceMatches,
  stillLeftOut,
  type Match,
  type Wanted,
} from "./replaceWords.ts";
import { addChapter, addScene, newStory, WHOLE_BOOK, type Belonging, type Story } from "./story.ts";

const BOOK = { kind: "book", hasUnplaced: false } as const;

const look = (words: string, more: Partial<Wanted> = {}): Wanted => ({
  ...{ words, to: "bell", isCaseMatched: false, isWholeWords: false },
  ...{ scope: BOOK, fields: ["text"], ...more },
});

/** What is found, as "text Ash: The [clock] struck". */
function shown(story: Story, wanted: Wanted): readonly string[] {
  const titles = new Map(
    [...story.scenes, ...story.chapters, ...story.unplacedChapters].map(({ id, title }) => [
      id,
      title,
    ]),
  );
  return findMatches(story, wanted).map(
    ({ place, before, words, after, danger }) =>
      `${place.field} ${titles.get(place.on.id) ?? "book"}: ${before}[${words}]${after}${danger ? ` (${danger.kind})` : ""}`,
  );
}

/** Two chapters, each with a scene, and a scene without one. */
function start() {
  const first = { ...newStory("Cinder") };
  const one = { ...first, chapters: [{ ...first.chapters[0], title: "One" }] };
  const two = addChapter(one, { title: "Two" });
  const ash = done(
    addScene(two.story, one.chapters[0].id, {
      ...{ title: "Ash", precis: "<p>A clock.</p>", text: "<p>The <b>clock</b> struck.</p>" },
    }),
  );
  const rose = done(
    addScene(ash.story, two.thing.id, {
      ...{ title: "Rose", text: "<p>Clocks</p><p>and a clock.</p>" },
    }),
  );
  const fog = done(addScene(rose.story, null, { title: "Fog", text: "<p>No clock.</p>" }));
  return {
    ...{ story: fog.story, ash: ash.thing.id, rose: rose.thing.id, fog: fog.thing.id },
    ...{ one: one.chapters[0].id, two: two.thing.id },
  };
}

/** A note in the Jotter on all of these. */
function withNote(story: Story, text: string, ...on: readonly Belonging[]) {
  const added = done(addIdea(story, text, "event", null));
  const linked = on.reduce(
    (now, thing) => done(linkToStory(now, added.thing.id, thing)).story,
    added.story,
  );
  return { story: linked, id: added.thing.id };
}

const textOf = ({ scenes }: Story, id: string) => scenes.find((scene) => scene.id === id)?.text;

/** Replaces these matches, or else all that are found. */
const replaced = (story: Story, wanted: Wanted, which: (match: Match, at: number) => boolean) =>
  done(replaceMatches(story, findMatches(story, wanted).filter(which), wanted.to)).story;
const all = () => true;

test("the main texts of the placed scenes are searched unless more is asked for", () => {
  const { story } = start();
  const found = [
    "text Ash: The [clock] struck.",
    "text Rose: [Clock]s",
    "text Rose: and a [clock].",
  ];
  expect(shown(story, look("clock"))).toEqual(found);
  expect(shown(story, look("clock", { scope: { kind: "book", hasUnplaced: true } }))).toEqual([
    ...found,
    "text Fog: No [clock].",
  ]);
  expect(shown(story, look(""))).toEqual([]);
  expect(shown(story, look("clock", { fields: [] }))).toEqual([]);
  // Words are never found across two paragraphs.
  expect(shown(story, look("clocksand"))).toEqual([]);
});

test("a chapter and a scene can be searched, also outside the book, and the précis alone", () => {
  const { story, one, ash, fog } = start();
  const chapter = { kind: "chapter", id: one } as const;
  expect(shown(story, look("clock", { scope: chapter }))).toEqual([
    "text Ash: The [clock] struck.",
  ]);
  expect(shown(story, look("clock", { fields: ["precis"] }))).toEqual(["precis Ash: A [clock]."]);
  const scene = { kind: "scene", id: ash } as const;
  expect(shown(story, look("clock", { scope: scene, fields: ["text", "precis"] }))).toEqual([
    "precis Ash: A [clock].",
    "text Ash: The [clock] struck.",
  ]);
  expect(shown(story, look("clock", { scope: { kind: "scene", id: fog } }))).toHaveLength(1);
  expect(shown(story, look("clock", { scope: { kind: "scene", id: "gone" } }))).toEqual([]);
});

test("capitals and whole words count when they are asked for, and quotes never do", () => {
  const { story, ash } = start();
  const wanted = look("clock", { isCaseMatched: true, isWholeWords: true });
  expect(shown(story, wanted)).toHaveLength(2);
  expect(shown(story, look("Clock", { isCaseMatched: true }))).toEqual(["text Rose: [Clock]s"]);
  const text = "<p>“Élan,” she said. Who? It’s a.b &amp; &lt;c&gt;</p>";
  const scenes = story.scenes.map((scene) => (scene.id === ash ? { ...scene, text } : scene));
  const now = { ...story, scenes };
  const count = (words: string, isWholeWords = true) =>
    findMatches(now, look(words, { isWholeWords })).length;
  // An accent is a part of a word, and a sign isn't.
  expect([count("lan"), count("lan", false), count("who?"), count("it's"), count('"élan')]).toEqual(
    [0, 1, 1, 1, 1],
  );
  expect([count("a.b"), count("& <c>"), count("amp"), count("a?b")]).toEqual([1, 1, 0, 0]);
});

test("new words look like the old ones, and the rest of the story stays the same", () => {
  const { story, ash, rose, fog } = start();
  const now = replaced(story, look("clock", { to: "<bell> & co" }), all);
  expect(textOf(now, ash)).toBe("<p>The <b>&lt;bell&gt; &amp; co</b> struck.</p>");
  expect(textOf(now, rose)).toBe(
    "<p>&lt;bell&gt; &amp; cos</p><p>and a &lt;bell&gt; &amp; co.</p>",
  );
  expect(now.scenes.find(({ id }) => id === fog)).toBe(story.scenes.find(({ id }) => id === fog));
  expect(now.scenes[0].precis).toBe(story.scenes[0].precis);
  expect(now.ideas).toBe(story.ideas);
  // Words with two looks take the first.
  expect(textOf(replaced(story, look("he clock s", { to: "-" }), all), ash)).toBe(
    "<p>T-truck.</p>",
  );
  expect(textOf(replaced(story, look("clock ", { to: "" }), all), ash)).toBe("<p>The struck.</p>");
  expect(
    textOf(
      replaced(story, look("clock"), (_, at) => at === 2),
      rose,
    ),
  ).toBe("<p>Clocks</p><p>and a bell.</p>");
});

test("a word that means something in JavaScript is a word like any other", () => {
  const { story } = start();
  const scene = done(addScene(story, null, { title: "Code", text: "<p>constructor</p>" }));
  const wanted = look("tor", { scope: { kind: "scene", id: scene.thing.id }, to: "x & y" });
  expect(textOf(replaced(scene.story, wanted, all), scene.thing.id)).toBe(
    "<p>construcx &amp; y</p>",
  );
});

test("nothing is replaced in a text that changed since it was searched", () => {
  const { story, ash } = start();
  const found = findMatches(story, look("clock"));
  const changed = replaced(story, look("struck"), all);
  expect(replaceMatches(changed, found, "x")).toEqual({ ok: false, problem: "changed" });
  const scenes = story.scenes.filter(({ id }) => id !== ash);
  expect(replaceMatches({ ...story, scenes }, found, "x")).toEqual({
    ok: false,
    problem: "missing",
  });
});

/** The scene Ash with a note on some of its words. */
function noted(words: string, text = "<p>The old clock struck.</p>") {
  const begun = start();
  const scenes = begun.story.scenes.map((each) =>
    each.id === begun.ash ? { ...each, text } : each,
  );
  const passage = {
    words,
    highlighted: (id: string) => text.replace(words, `<mark data-n="${id}">${words}</mark>`),
  };
  const edit = done(addNote({ ...begun.story, scenes }, begun.ash, "text", passage));
  const scope = { kind: "scene", id: begun.ash } as const;
  return { ...begun, story: edit.story, note: edit.thing.id, scope };
}

test("a note stays on words that are replaced inside its passage", () => {
  const { story, ash, note, scope } = noted("old clock");
  expect(shown(story, look("clock", { scope }))).toEqual(["text Ash: The old [clock] struck."]);
  expect(textOf(replaced(story, look("clock", { scope }), all), ash)).toBe(
    `<p>The <mark data-n="${note}">old bell</mark> struck.</p>`,
  );
  expect(shown(story, look("old clock", { scope }))).toEqual(["text Ash: The [old clock] struck."]);
});

test("words across the edge of a passage are marked, and keep the note when they are replaced", () => {
  const { story, ash, note, scope } = noted("old clock");
  for (const [words, after] of [
    ["the old", `<p><mark data-n="${note}">bell clock</mark> struck.</p>`],
    ["clock struck", `<p>The <mark data-n="${note}">old bell</mark>.</p>`],
    ["the old clock struck", `<p><mark data-n="${note}">bell</mark>.</p>`],
  ]) {
    expect(shown(story, look(words, { scope }))[0]).toContain("(crosses)");
    expect(textOf(replaced(story, look(words, { scope }), all), ash)).toBe(after);
  }
});

test("words in a gap of a passage stay outside it, and belong to it when they reach into it", () => {
  const { story, ash, note, scope } = noted("old clock struck");
  const marked = (words: string) => `<mark data-n="${note}">${words}</mark>`;
  const gap = (text: string) => ({
    ...story,
    scenes: story.scenes.map((each) => (each.id === ash ? { ...each, text } : each)),
  });
  const now = gap(`<p>The ${marked("old")} clock ${marked("struck")}.</p>`);
  const kinds = (words: string, to = "bell") =>
    findMatches(now, look(words, { scope, to })).map(({ danger }) => danger?.kind ?? null);
  expect(kinds("clock")).toEqual([null]);
  expect(textOf(replaced(now, look("clock", { scope }), all), ash)).toBe(
    `<p>The ${marked("old")} bell ${marked("struck")}.</p>`,
  );
  // The other words of the note are left.
  expect(kinds("old", "")).toEqual([null]);
  expect(kinds("old clock struck")).toEqual(["crosses"]);
  expect(textOf(replaced(now, look("old clock struck", { scope }), all), ash)).toBe(
    `<p>The ${marked("bell")}.</p>`,
  );
});

test("deleting all words of a passage is marked, also when several matches do it together", () => {
  const { story, ash, scope } = noted("old clock");
  const kinds = (words: string, to = "") =>
    findMatches(story, look(words, { scope, to })).map(({ danger }) => danger?.kind ?? null);
  expect(kinds("old clock")).toEqual(["empties"]);
  expect(kinds("old")).toEqual([null]);
  expect(kinds("old clock", "bell")).toEqual([null]);
  const twice = noted("tick tick", "<p>A tick tick.</p>");
  const wanted = look("tick", { scope: twice.scope, to: "" });
  expect(findMatches(twice.story, wanted).map(({ danger }) => danger?.kind)).toEqual([
    "empties",
    "empties",
  ]);
  // On its own it is done. The note has no passage then, and is still there.
  const now = replaced(story, look("old clock", { scope, to: "" }), all);
  expect(textOf(now, ash)).toBe("<p>The  struck.</p>");
  expect(notesOn(now, now.scenes[0]).map(({ place }) => place)).toEqual([null]);
});

test("notes are those in the Jotter, once each, and say when they are elsewhere too", () => {
  const { story, ash, rose, one, fog } = start();
  const scene = (id: string): Belonging => ({ kind: "scene", id });
  const own = withNote(story, "Ash clock", scene(ash));
  const shared = withNote(own.story, "Two clocks", scene(ash), scene(rose));
  const out = withNote(shared.story, "Fog clock", scene(rose), scene(fog));
  const book = withNote(out.story, "Book clock", WHOLE_BOOK);
  const chapter = withNote(book.story, "One clock", { kind: "chapter", id: one });
  const now = done(addIdea(chapter.story, "A clock on a card", "event", null)).story;
  const fields = ["notes"] as const;
  expect(shown(now, look("clock", { fields }))).toEqual([
    "notes Ash: Ash [clock]",
    "notes Ash: Two [clock]s",
    "notes Rose: Fog [clock] (elsewhere)",
    "notes One: One [clock]",
    "notes book: Book [clock]",
  ]);
  const inOne = look("clock", { fields, scope: { kind: "chapter", id: one } });
  expect(shown(now, inOne)).toEqual([
    "notes Ash: Ash [clock]",
    "notes Ash: Two [clock]s (elsewhere)",
    "notes One: One [clock]",
  ]);
  const [, { danger }] = findMatches(now, inOne);
  expect(danger).toEqual({ kind: "elsewhere", links: [scene(rose)] });
  const after = replaced(now, inOne, ({ danger: why }) => why === null);
  expect(after.ideas.map(({ text }) => text.includes("bell"))).toEqual([
    ...[true, false, false, false, true, false],
  ]);
  // One that is resolved is only read, and one that is taken off is a card like any other.
  const less = done(endBelonging(done(resolveIdeas(now, [own.id])).story, book.id, WHOLE_BOOK.id));
  expect(shown(less.story, look("clock", { fields }))).toHaveLength(3);
});

test("a note of the Jotter that is also on a passage elsewhere says so", () => {
  const { story, note, rose, scope } = noted("old clock");
  const linked = done(linkToStory(story, note, { kind: "scene", id: rose })).story;
  const ideas = linked.ideas.map((idea) => ({ ...idea, text: "<p>My clock</p>" }));
  const fields = ["notes"] as const;
  const now = { ...linked, ideas };
  expect(shown(now, look("clock", { fields, scope: { kind: "scene", id: rose } }))).toEqual([
    "notes Rose: My [clock] (elsewhere)",
  ]);
  // Only in the margin it is no note of the Jotter.
  expect(shown(now, look("clock", { fields, scope }))).toEqual([]);
  expect(shown(now, look("clock", { fields: REPLACE_FIELDS }))).not.toContain("elsewhere");
});

test("what was left out stays so while other words change around it", () => {
  const { story, rose } = start();
  const at = (text: string, words: string) => {
    const scenes = story.scenes.map((each) => (each.id === rose ? { ...each, text } : each));
    return findMatches({ ...story, scenes }, look(words, { scope: { kind: "scene", id: rose } }));
  };
  const text = "<p>a clock, a clock, a clock</p>";
  const starts = at(text, "clock").map(({ from }) => from);
  const left = { text, starts: [starts[1]] };
  const still = (now: string) => {
    const found = at(now, "clock");
    const out = stillLeftOut(left, now, found);
    return found.map(({ from }) => out.includes(from));
  };
  expect(still(text)).toEqual([false, true, false]);
  expect(still("<p>a bell, a clock, a clock</p>")).toEqual([true, false]);
  expect(still("<p>a clock, a clock, a bell</p>")).toEqual([false, true]);
  expect(still("<p>So, a clock, a clock, a clock!</p>")).toContain(true);
  // It was written anew, so nobody can tell.
  expect(still("<p>a clock, the red clock, a clock</p>")).toEqual([false, true, false]);
  expect(still("<p>a clock, a clock</p>")).toContain(true);
});
