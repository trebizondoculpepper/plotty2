import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { buildNumber } from "./buildNumber.ts";
import { testFolder } from "./testFolder.ts";

type Folder = ReturnType<typeof testFolder>;
let folder: Folder["folder"];
let git: Folder["git"];
let commit: Folder["commit"];
let remove: Folder["remove"];

function commitVersion(version: string, tool = "1"): string {
  const json = { name: "app", version, tools: { npm: { version: tool } } };
  writeFileSync(join(folder, "package.json"), JSON.stringify(json, null, 2));
  git("add", "package.json");
  return commit(`Version ${version}`);
}

beforeEach(() => {
  ({ folder, git, commit, remove } = testFolder());
});

afterEach(() => remove());

test("the number starts at 1, goes up with each commit, and starts again with a new version", () => {
  commit("before there was a version");
  const commits = [
    commitVersion("2.0.0"),
    commit("one"),
    commitVersion("2.0.0", "2"),
    commitVersion("2.1.0"),
    commit("two"),
  ];
  expect(commits.map((each) => buildNumber(folder, each))).toEqual([1, 2, 3, 1, 2]);
});

test("a branch that was merged leaves main with a higher number than before", () => {
  commitVersion("2.0.0");
  git("switch", "--quiet", "--create", "work");
  commit("on the branch");
  git("switch", "--quiet", "main");
  const before = commit("on main");
  git("merge", "--quiet", "--no-ff", "--message", "Merge", "work");
  expect([buildNumber(folder, before), buildNumber(folder, "HEAD")]).toEqual([2, 4]);
});

test("a history without a version is an error", () => {
  commit("nothing");
  expect(() => buildNumber(folder, "HEAD")).toThrow("No commit sets the version");
});
