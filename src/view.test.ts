import { expect, test } from "vite-plus/test";
import { openingView, viewsIn, type View } from "./view.ts";

const file = (name: string, place: number, more: Partial<View> = {}) => ({
  view: { name, place, Screen: () => null, ...more },
});

test("views stand in the order of their places, whatever order they are found in", () => {
  const views = viewsIn({
    "./features/tags/view.ts": file("Tags", 70),
    "./features/scenes/view.ts": file("Scenes", 10),
    "./features/ideas/view.ts": file("Ideas", 30),
  });
  expect(views.map(({ id, name }) => [id, name])).toEqual([
    ["scenes", "Scenes"],
    ["ideas", "Ideas"],
    ["tags", "Tags"],
  ]);
});

test("views with the same place stand in the order of their folders", () => {
  const views = viewsIn({
    "./features/b/view.ts": file("A", 1),
    "./features/a/view.ts": file("B", 1),
  });
  expect(views.map(({ id }) => id)).toEqual(["a", "b"]);
});

test("a story opens on the view that says so, or else on the first", () => {
  const scenes = { "./features/scenes/view.ts": file("Scenes", 10) };
  const wheel = { "./features/wheel/view.ts": file("Wheel", 20, { opensFirst: true }) };
  expect(openingView(viewsIn({ ...scenes, ...wheel }))?.id).toBe("wheel");
  expect(openingView(viewsIn(scenes))?.id).toBe("scenes");
  expect(openingView([])).toBeUndefined();
});
