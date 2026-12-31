import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { resolveIdeas } from "./ideas.ts";
import { allNotes, searchNotes, type NoteSearch } from "./allNotes.ts";
import { partsOf } from "./words.ts";
import { newStory, type Idea, type Scene, type Story, type Tag } from "./story.ts";

const mark = (id: string, words: string) => `<mark data-n="${id}">${words}</mark>`;

function example(): Story {
  const blank = newStory();
  const scene = (id: string, chapter: string | null, title: string, precis: string): Scene => ({
    ...{ id, chapter, title, precis },
    ...{
      prompt: "",
      text: "",
      notes: "",
      tags: [],
      color: null,
      stamps: [],
      importance: 2,
      target: null,
      angle: null,
    },
  });
  const note = (
    id: string,
    about: string,
    passage: string,
    text = "",
    ...tags: string[]
  ): Idea => ({
    ...{
      id,
      text,
      type: "event",
      x: 0,
      y: 0,
      where: "board",
      reason: "",
      color: null,
      drawing: "",
    },
    tags: [],
    became: tags.map((tag) => ({ kind: "tag", id: tag })),
    belongsTo: [],
    passages: [{ id, scene: about, words: passage }],
  });
  const tag = (id: string, name: string): Tag => ({
    ...{ id, name, type: "location", icon: "", description: "", color: "#aa0000" },
    ...{ otherNames: [], notes: "" },
  });
  return {
    ...blank,
    chapters: ["one", "two"].map((id) => ({ id, title: id, color: null, notes: "" })),
    // Not in story order.
    scenes: [
      scene("loose", null, "", `<p>${mark("n1", "rain")}</p>`),
      scene(
        "late",
        "two",
        "The search",
        `<p>${mark("n2", "a shoe")} and ${mark("n3", "a foot")}</p>`,
      ),
      scene("early", "one", "The ball", `<p>${mark("n4", "midnight")}</p>`),
      scene("bare", "one", "Home", "<p>Nothing</p>"),
    ],
    tags: [tag("t1", "Zeal"), tag("t2", "Glass")],
    ideas: [
      note("n3", "late", "a foot", "Whose?"),
      note("n1", "loose", "rain"),
      note("n2", "late", "a shoe", "Of GLASS (really)", "t1", "t2"),
      note("n4", "early", "midnight", "Too late", "t1"),
      note("n5", "early", "the stairs", "Why there?"),
      { ...note("n6", "early", "", "Free"), passages: [] },
    ],
  };
}

const look = (search: Partial<NoteSearch>) =>
  searchNotes(allNotes(example()), {
    ...{ words: "", chapter: null, tags: [], color: null, order: "story", where: null },
    ...search,
  }).map(({ idea }) => idea.id);

test("all notes are in story order, with the unplaced scenes last and lost passages after the rest", () => {
  expect(look({})).toEqual(["n4", "n5", "n2", "n3", "n1"]);
});

test("a note is found by its words, its passage, its scene and its tags", () => {
  expect(look({ words: " whose " })).toEqual(["n3"]);
  expect(look({ words: "MIDNIGHT" })).toEqual(["n4"]);
  expect(look({ words: "search" })).toEqual(["n2", "n3"]);
  expect(look({ words: "zeal" })).toEqual(["n4", "n2"]);
  expect(look({ words: "untitled" })).toEqual(["n1"]);
  expect(look({ words: "nowhere" })).toEqual([]);
  // Signs are only signs.
  expect(look({ words: "(really)" })).toEqual(["n2"]);
  expect(look({ words: "." })).toEqual([]);
});

test("a chapter and tags narrow the notes down", () => {
  expect(look({ chapter: "one" })).toEqual(["n4", "n5"]);
  expect(look({ tags: ["t2"] })).toEqual(["n2"]);
  expect(look({ tags: ["t2", "t1"], chapter: "one" })).toEqual(["n4"]);
});

test("resolved notes stay in the list, and can be left out or shown alone", () => {
  const story = done(resolveIdeas(example(), ["n5", "n2"])).story;
  const shown = (where: NoteSearch["where"]) =>
    searchNotes(allNotes(story), {
      ...{ words: "", chapter: null, tags: [], color: null, order: "story", where },
    }).map(({ idea }) => idea.id);
  expect(shown("board")).toEqual(["n4", "n3", "n1"]);
  expect(shown("retired")).toEqual(["n5", "n2"]);
  expect(shown(null)).toEqual(look({}));
});

test("by tag, notes go by the first name, and those without one are last in story order", () => {
  expect(look({ color: "#bdf4e7" })).toEqual([]);
  expect(look({ order: "tag" })).toEqual(["n2", "n4", "n5", "n3", "n1"]);
});

test("what was found stands apart, with its own capitals", () => {
  expect(partsOf("Rain, rain", "RAIN ")).toEqual(["", "Rain", ", ", "rain", ""]);
  expect(partsOf("Rain", "")).toEqual(["Rain"]);
  expect(partsOf("a.b", ".")).toEqual(["a", ".", "b"]);
});
