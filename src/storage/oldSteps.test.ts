import { expect, test } from "vite-plus/test";
import { addChapter, newStory } from "../model/story.ts";
import { fromThirdShape } from "./oldSteps.ts";

test("a page keeps what it is about when another with the same words goes away", () => {
  const { story, thing } = addChapter(newStory(), { title: "Arrival" });
  // An author can choose the ids in a file, also the one that the page of the whole book uses.
  const chapters = [{ ...thing, id: "book", notes: "<p>Slower</p>" }];
  const both = { ...story, chapters, unplacedChapters: [], scenes: [], notes: "<p>Slower</p>" };
  const about = fromThirdShape([both, { ...both, notes: "" }]).map(({ ideas }) =>
    ideas.map(({ belongsTo }) => belongsTo.map(({ kind }) => kind)),
  );
  expect(about).toEqual([[["book"], ["chapter"]], [["chapter"]]]);
});
