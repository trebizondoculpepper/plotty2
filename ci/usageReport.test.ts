import { readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";
import { USES } from "../src/reports/uses.ts";
import { countsIn, features, periodOf, question, report } from "./usageReport.ts";

const WEEK = { from: "2027-01-04", to: "2027-01-10" };
const all = features(readFileSync("doc/usage.md", "utf8"));

/** An answer as Sentry gives it. What isn't named has none. */
function answer(
  sums: Readonly<Record<string, number>>,
  { low = [] as readonly string[], scanned = "full" } = {},
) {
  const row = (of: (use: string) => unknown) =>
    Object.fromEntries(USES.map((use) => [`sum(value,${use},counter,none)`, of(use)]));
  return {
    data: [row((use) => sums[use] ?? null)],
    confidence: [row((use) => (low.includes(use) ? "low" : null))],
    meta: { dataScanned: scanned },
  };
}

/** What the report says about a counter, or about a feature without one. */
function said(words: string, about: string): string | undefined {
  const row = words.split("\n").find((line) => line.startsWith("|") && line.includes(about));
  return row?.split("|").at(-2)?.trim();
}

test("a feature that was used has its number, and one that wasn't has nought", () => {
  const words = report(all, WEEK, countsIn(answer({ "app.start": 1200, "view.wheel": 7 })));
  expect(words).toContain("had agreed to reports: 1,200.");
  expect(said(words, "`view.wheel`")).toBe("7");
  expect(said(words, "`export.markdown`")).toBe("0");
});

test("what isn't measured says so, and is never nought", () => {
  const words = report(all, WEEK, countsIn(answer({ "app.start": 3 })));
  expect(said(words, "| Adding a scene |")).toBe("Not measured");
  expect(said(words, "| Finding a command in the search |")).toContain("Counted elsewhere");
  for (const { name, state } of all) {
    expect(words.includes(`| ${name} |`), name).toBe(state !== "not counted");
  }
});

test("without anything that arrived, nothing is nought", () => {
  for (const counts of [countsIn(answer({})), countsIn({ data: [], confidence: [] }), null]) {
    const words = report(all, WEEK, counts);
    expect(words).toContain("had agreed to reports: Unknown.");
    expect(said(words, "`view.wheel`")).toBe("Unknown");
    expect(words).not.toMatch(/\| 0/);
  }
});

test("nought is unknown for a time before the counting, and when only a part was looked at", () => {
  const some = { "app.start": 3, "view.wheel": 2 };
  const early = report(all, { from: "2026-12-01", to: "2027-01-10" }, countsIn(answer(some)));
  expect(said(early, "`view.wheel`")).toBe("2, counted only from 2026-12-31");
  expect(said(early, "`view.text`")).toBe("Unknown, counted only from 2026-12-31");
  const before = report(all, { from: "2026-12-01", to: "2026-12-30" }, countsIn(answer(some)));
  expect(said(before, "`view.wheel`")).toBe("Unknown, counted only from 2026-12-31");

  const part = report(all, WEEK, countsIn(answer(some, { scanned: "partial" })));
  expect(said(part, "`view.wheel`")).toBe("2, at least, only a part was looked at");
  expect(said(part, "`view.text`")).toBe("Unknown, only a part was looked at");
  expect(part).toContain("had agreed to reports: 3, at least, only a part was looked at.");
  const noStart = countsIn(answer({ "view.wheel": 2 }, { scanned: "partial" }));
  expect(report(all, WEEK, noStart)).toContain("to reports: Unknown, only a part was looked at.");
  const low = report(all, WEEK, countsIn(answer(some, { low: ["view.wheel", "view.text"] })));
  expect(said(low, "`view.wheel`")).toBe("About 2, an estimate from a part");
  expect(said(low, "`view.text`")).toBe("Unknown, only a part was looked at");
});

test("it asks for sums of the published page alone, and for nothing else", () => {
  const asked = new URL(question({ ...WEEK, version: "2.0.231" }), "https://sentry.io/")
    .searchParams;
  expect(asked.getAll("field")).toEqual(USES.map((use) => `sum(value,${use},counter,none)`));
  expect(asked.get("environment")).toBe("production");
  expect(asked.get("query")).toBe("release:plotty@2.0.231");
  expect(asked.get("start")).toBe("2027-01-04T00:00:00");
  expect(asked.get("end")).toBe("2027-01-10T23:59:59");
  expect(new URL(question(WEEK), "https://sentry.io/").searchParams.has("query")).toBe(false);
});

test("an answer that looks different is refused", () => {
  const wrong = answer({});
  expect(() => countsIn({ ...wrong, data: [{ title: "Something" }] })).toThrow("looks different");
  expect(() => countsIn({ detail: "No" })).toThrow();
});

test("days and a version that make no sense are refused", () => {
  expect(periodOf(["2027-01-04", "2027-01-10"])).toEqual(WEEK);
  expect(periodOf(["2027-01-04", "2027-01-10", "2.0.231"])).toMatchObject({ version: "2.0.231" });
  for (const wrong of [
    [],
    ["2027-01-04"],
    ["2027-01-10", "2027-01-04"],
    ["2027-13-04", "2027-13-05"],
    ["2027-01-04", "2027-01-10", "x OR y"],
    ["2027-01-04", "2027-01-10", "2.0.231", "more"],
  ]) {
    expect(() => periodOf(wrong)).toThrow("Say it as");
  }
});
