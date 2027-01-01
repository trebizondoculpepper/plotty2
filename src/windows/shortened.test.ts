import { expect, test } from "vite-plus/test";
import { shortened } from "./shortened.ts";

const upTo = (many: number) => (words: string) => Array.from(words).length <= many;

test("what fits stays as it is", () => {
  expect(shortened("Ash", upTo(3))).toBe("Ash");
  expect(shortened("", upTo(0))).toBe("");
});

test("what is too long keeps its start and its end, as much as fits", () => {
  expect(shortened("The storm at the mill, before", upTo(13))).toBe("The st…before");
  expect(shortened("The storm at the mill, after", upTo(13))).toBe("The sto…after");
  // No letter is torn apart.
  expect(shortened("👩‍👩‍👧👩‍👩‍👧👩‍👩‍👧👩‍👩‍👧", (words) => words.length <= 17)).toBe("👩‍👩‍👧…👩‍👩‍👧");
  expect(shortened("Storm", upTo(1))).toBe("…");
});
