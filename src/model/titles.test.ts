import { expect, test } from "vite-plus/test";
import { chapterTitle, sceneTitle } from "./titles.ts";

test("something without a title still has words to show", () => {
  expect(sceneTitle({ title: "The storm" })).toBe("The storm");
  expect(sceneTitle({ title: " " })).toBe("Untitled");
  expect(chapterTitle({ title: "One" })).toBe("One");
  expect(chapterTitle({ title: "" })).toBe("Untitled chapter");
  expect(chapterTitle({ title: "  " })).toBe("Untitled chapter");
});
