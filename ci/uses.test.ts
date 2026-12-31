import { readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";
import { USES } from "../src/reports/uses.ts";

/** The rows of `doc/usage.md` that say "counted". The table with the states has none with a counter. */
function counted(): readonly string[] {
  return readFileSync("doc/usage.md", "utf8")
    .split("\n")
    .map((line) => line.split("|").map((cell) => cell.trim()))
    .filter((cells) => cells.at(-2) === "counted")
    .flatMap((cells) => [...(cells.at(-3) ?? "").matchAll(/`([\w.-]+)`/g)].map(([, name]) => name));
}

test("the page about uses says of exactly what is counted that it is", () => {
  expect(counted().toSorted((a, b) => a.localeCompare(b))).toEqual(
    USES.toSorted((a, b) => a.localeCompare(b)),
  );
});
