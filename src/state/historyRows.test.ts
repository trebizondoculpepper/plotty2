import { expect, test } from "vite-plus/test";
import type { Entry, Save } from "../storage/saves.ts";
import { rowsOf } from "./historyRows.ts";

let at = 0;
const save = (outcome: Save["outcome"], to: Save["to"] = "browser"): Save => {
  at += 1;
  return { id: `s${at}`, story: "one", at, to, outcome };
};
const notInFile = (failure: string): Entry => ({
  ...save("refused", "file"),
  details: { text: "", code: "", operation: "", version: "", at, number: "", failure },
});
const deed = (words: string, failure?: string): Entry => {
  at += 1;
  const details = {
    text: "",
    code: "",
    operation: "",
    version: "",
    at,
    number: "",
    failure: failure ?? "",
  };
  const more = failure === undefined ? { isDone: true } : { isDone: false, details };
  return { id: `d${at}`, story: "one", at, words, ...more };
};
/** Each row with how often it was, the newest first. They are given in the order in which they happened. */
const rows = (...entries: readonly Entry[]) =>
  rowsOf(entries.toReversed()).map(({ entry, times, first }) => {
    const what =
      "words" in entry ? entry.words : `${"to" in entry ? entry.to : "request"} ${entry.outcome}`;
    return times === 1 ? what : `${what} ${times} from ${first.id} to ${entry.id}`;
  });

test("autosaves that fail are one row until one works, whatever is done meanwhile", () => {
  at = 0;
  expect(
    rows(save("full"), save("saved"), save("full"), deed("Ash"), save("full"), save("full")),
  ).toEqual(["browser full 3 from s3 to s6", "Ash", "browser saved", "browser full"]);
});

test("another reason, or a file, is a row of its own", () => {
  at = 0;
  expect(rows(save("full"), save("refused", "file"), save("refused"), save("full"))).toEqual([
    "browser full 2 from s1 to s4",
    "browser refused",
    "file refused",
  ]);
  // A file that worked says nothing about autosave.
  expect(rows(save("full"), save("saved", "file"), save("full"))[0]).toMatch(/^browser full 2/);
});

test("autosaves without some pictures are one row until a whole one, and end a failure", () => {
  at = 0;
  expect(rows(save("partly"), save("full"), save("partly"), save("full"))).toEqual([
    "browser full",
    "browser partly 2 from s1 to s3",
    "browser full",
  ]);
  expect(rows(save("partly"), save("saved"), save("partly"))).toEqual([
    "browser partly",
    "browser saved",
    "browser partly",
  ]);
});

test("the same error is one row only while nothing comes between", () => {
  at = 0;
  expect(
    rows(
      deed("Wheel", "a"),
      deed("Wheel", "a"),
      deed("Ash"),
      deed("Ash"),
      deed("Wheel", "a"),
      deed("Wheel", "b"),
    ),
  ).toEqual(["Wheel", "Wheel", "Ash", "Ash", "Wheel 2 from d1 to d2"]);
  // Also when that is an autosave which belongs to an older row.
  at = 0;
  expect(
    rows(deed("Open", "a"), save("full"), deed("Open", "a"), save("full"), deed("Open", "a")),
  ).toEqual(["Open", "browser full 2 from s2 to s4", "Open", "Open"]);
});

test("files that couldn’t be saved are one row only while nothing comes between", () => {
  at = 0;
  expect(rows(notInFile("a"), deed("Ash"), notInFile("a"), notInFile("a"), notInFile("b"))).toEqual(
    ["file refused", "file refused 2 from s3 to s4", "Ash", "file refused"],
  );
});
