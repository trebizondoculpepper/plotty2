import { expect, test } from "vite-plus/test";
import { whenWords } from "./words.ts";

test("a time of today has no day, and any other has", () => {
  const now = new Date(2027, 0, 1, 0, 5);
  expect(whenWords(new Date(2027, 0, 1, 0, 1).getTime(), now)).toBe("at 00:01");
  expect(whenWords(new Date(2026, 11, 31, 23, 59).getTime(), now)).toBe("on 31 Dec 2026 at 23:59");
});
