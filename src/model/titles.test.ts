import { expect, test } from "vite-plus/test";
import { chapterTitle, sceneTitle, storyTitle } from "./titles.ts";

test("something without a title still has words to show", () => {
  expect(sceneTitle({ title: "The storm" })).toBe("The storm");
  expect(sceneTitle({ title: " " })).toBe("Untitled");
  expect(chapterTitle({ title: "One" }, { kind: "novel" })).toBe("One");
  expect(chapterTitle({ title: "" }, { kind: "novel" })).toBe("Untitled chapter");
  expect(chapterTitle({ title: "  " }, { kind: "play" })).toBe("Untitled act");
  expect(storyTitle({ title: "Cinderella" })).toBe("Cinderella");
  expect(storyTitle({ title: " " })).toBe("Untitled plot");
});
