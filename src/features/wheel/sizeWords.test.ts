import { expect, test } from "vite-plus/test";
import { addScene, newStory } from "../../model/story.ts";
import { done } from "../../testing/done.ts";
import { withSize } from "./sizeWords.ts";

test("a scene says what its width stands for", () => {
  const [blank] = done(addScene(newStory(), null)).story.scenes;
  const scene = {
    ...blank,
    chapter: "c1",
    importance: 3 as const,
    target: 1500,
    text: "<p>One</p>",
  };
  expect(withSize("Ash", scene, "equal")).toBe("Ash");
  expect(withSize("Ash", scene, "importance")).toBe("Ash, importance 3 Major");
  expect(withSize("Ash", scene, "target")).toBe("Ash, target 1,500 words");
  expect(withSize("Ash", scene, "actual")).toBe("Ash, 1 word");
  expect(withSize("Ash", { ...scene, target: null, text: "" }, "target")).toBe("Ash, no target");
  expect(withSize("Ash", { ...scene, target: 0, text: "" }, "target")).toBe("Ash, target 0 words");
  expect(withSize("Ash", { ...scene, chapter: null }, "target")).toBe("Ash");
  expect(withSize("Ash", { ...scene, text: "" }, "actual")).toBe("Ash, 0 words");
});
