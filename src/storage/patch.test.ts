import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { diff, patched } from "./patch.ts";

const thing = fc.record({ id: fc.constantFrom("a", "b", "c", "d"), words: fc.string() });
const value = fc.oneof(
  fc.string(),
  fc.array(fc.oneof(thing, fc.constantFrom("x", "y", 1, null)), { maxLength: 6 }),
  fc.record({ title: fc.string(), list: fc.array(thing, { maxLength: 5 }), n: fc.nat(3) }),
  fc.constantFrom(null, true, 0, 1),
);

test("what a patch makes is always the new value, also after it was kept as text", async () => {
  await fc.assert(
    fc.property(value, value, (from, to) => {
      const patch = diff(from, to);
      if (patch === null) expect(to).toEqual(from);
      // oxlint-disable-next-line typescript/no-unsafe-argument -- the text of a patch
      else expect(patched(from, JSON.parse(JSON.stringify(patch)))).toEqual(to);
    }),
    { numRuns: 3000 },
  );
});

test("the same value has no patch, even when it is another object", () => {
  const story = { title: "Ash", scenes: [{ id: "a", tags: ["x"] }] };
  expect(diff(story, structuredClone(story))).toBeNull();
});

test("a letter in a long text is all that is in its patch, and the rest is shared", () => {
  const text = "It snows. ".repeat(1000);
  const from = {
    scenes: [
      { id: "a", text },
      { id: "b", text },
    ],
    tags: [{ id: "t" }],
  };
  const to = { ...from, scenes: [from.scenes[0], { id: "b", text: `${text}!` }] };
  const patch = diff(from, to);
  expect(JSON.stringify(patch).length).toBeLessThan(80);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape is the one above
  const made = patched(from, patch ?? { v: null }) as typeof from;
  expect(made.scenes[0]).toBe(from.scenes[0]);
  expect(made.tags).toBe(from.tags);
});

test("things that only change places are named by their old places", () => {
  const scenes = ["a", "b", "c"].map((id) => ({ id, text: "Long words" }));
  expect(diff(scenes, [scenes[2], scenes[0], scenes[1]])).toEqual({ a: [0, 0, [2, 0, 1]] });
});

test("a patch for something else is refused", () => {
  expect(() => patched("ab", { s: [2, 1, "x"] })).toThrow("No such text");
  expect(() => patched("ab", { a: [0, 0, []] })).toThrow("No such list");
  expect(() => patched(["a"], { a: [1, 1, []] })).toThrow("No such list");
  expect(() => patched(["a"], { a: [0, 0, [3]] })).toThrow("No such item");
  expect(() => patched(["a"], { o: {} })).toThrow("No such fields");
});
