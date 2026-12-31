import { readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";
import { USES } from "../src/reports/uses.ts";
import { features } from "./usageReport.ts";

/** The rows of `doc/usage.md` that say "counted". */
function counted(): readonly string[] {
  return features(readFileSync("doc/usage.md", "utf8"))
    .filter(({ state }) => state === "counted")
    .flatMap(({ counters }) => counters);
}

test("the page about uses says of exactly what is counted that it is", () => {
  expect(counted().toSorted((a, b) => a.localeCompare(b))).toEqual(
    USES.toSorted((a, b) => a.localeCompare(b)),
  );
});
