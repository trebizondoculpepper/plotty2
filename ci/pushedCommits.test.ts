import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { pushedCommits } from "./pushedCommits.ts";
import { testFolder } from "./testFolder.ts";

const NEW_BRANCH = "0".repeat(40);
type Folder = ReturnType<typeof testFolder>;
let folder: Folder["folder"];
let git: Folder["git"];
let commit: Folder["commit"];
let remove: Folder["remove"];

/** Notes where main is on GitHub. */
const publishMain = () => git("update-ref", "refs/remotes/origin/main", "main");

beforeEach(() => {
  ({ folder, git, commit, remove } = testFolder());
  commit("start");
  publishMain();
});

afterEach(() => remove());

test("every commit of a push is tested, and none from before it", () => {
  git("switch", "--quiet", "--create", "work");
  const before = commit("pushed earlier");
  const pushed = [commit("one"), commit("two"), commit("three")];
  expect(pushedCommits({ folder, before, after: pushed[2], branch: "work" })).toEqual(pushed);
});

test("a new branch is tested from where it left main", () => {
  git("switch", "--quiet", "--create", "work");
  const pushed = [commit("one"), commit("two")];
  expect(pushedCommits({ folder, before: NEW_BRANCH, after: pushed[1], branch: "work" })).toEqual(
    pushed,
  );
});

test("a branch with a replaced history is tested from where it left main", () => {
  git("switch", "--quiet", "--create", "work");
  const before = commit("replaced");
  git("reset", "--quiet", "--hard", "main");
  const after = commit("instead");
  expect(pushedCommits({ folder, before, after, branch: "work" })).toEqual([after]);
});

test("what a branch takes in from main isn't tested again", () => {
  git("switch", "--quiet", "--create", "work");
  const before = commit("work");
  git("switch", "--quiet", "main");
  commit("someone else's");
  publishMain();
  git("switch", "--quiet", "work");
  git("merge", "--quiet", "--no-edit", "main");
  const after = git("rev-parse", "HEAD");
  expect(pushedCommits({ folder, before, after, branch: "work" })).toEqual([after]);
});

test("on main, every commit of the push is tested", () => {
  const before = git("rev-parse", "main");
  const pushed = [commit("one"), commit("two")];
  // By the time the run starts, main is already there.
  publishMain();
  expect(pushedCommits({ folder, before, after: pushed[1], branch: "main" })).toEqual(pushed);
});

test("a new branch without commits of its own still has its newest one tested", () => {
  const after = git("rev-parse", "main");
  expect(pushedCommits({ folder, before: NEW_BRANCH, after, branch: "work" })).toEqual([after]);
});

test("main started by hand tests its newest commit, and not its whole history", () => {
  const after = commit("one");
  expect(pushedCommits({ folder, before: "", after, branch: "main" })).toEqual([after]);
});
