import { expect, test } from "vite-plus/test";
import { hiddenPaths } from "./ideaPaths.ts";

/** "ab bc" is a link between a and b, and one between b and c. */
function paths(links: string, shown: string) {
  const all = links
    .split(" ")
    .map(([one, other]) => ({ between: [one, other], label: "" }) as const);
  return hiddenPaths(all, new Set(shown))
    .map(({ between, hidden }) => `${between.toSorted().join("")}${hidden}`)
    .toSorted();
}

test("a hidden idea joins the two beside it", () => {
  expect(paths("ab bc", "ac")).toEqual(["ac1"]);
  expect(paths("ab bc", "abc")).toEqual([]);
  expect(paths("ab bc", "a")).toEqual([]);
});

test("a hidden idea with three beside it joins each two of them", () => {
  expect(paths("ab bc bd", "acd")).toEqual(["ac1", "ad1", "cd1"]);
});

test("hidden ideas in a chain join its ends, and the way stops at an idea that shows", () => {
  expect(paths("ab bc cd", "ad")).toEqual(["ad2"]);
  expect(paths("ab bc cd de", "ace")).toEqual(["ac1", "ce1"]);
});

test("several ways between two ideas are one, as long as the shortest", () => {
  expect(paths("ab bc ax xy yc", "ac")).toEqual(["ac1"]);
  expect(paths("ab bc ac", "ac")).toEqual(["ac1"]);
  // A ring of hidden ideas ends too.
  expect(paths("ab bx xy yb yc", "ac")).toEqual(["ac2"]);
});
