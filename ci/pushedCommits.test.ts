import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { pushedCommits } from "./pushedCommits.ts";

const NEW_BRANCH = "0".repeat(40);
let folder: string;

function git(...args: string[]): string {
  const who = ["-c", "user.name=Test", "-c", "user.email=test@example.com"];
  // Without the settings of this computer, such as signing or hooks.
  const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
  for (const name of ["GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"])
    Reflect.deleteProperty(env, name);
  return execFileSync("git", [...who, ...args], { cwd: folder, encoding: "utf8", env }).trim();
}

function commit(message: string): string {
  git("commit", "--allow-empty", "--quiet", "--message", message);
  return git("rev-parse", "HEAD");
}

/** Notes where main is on GitHub. */
const publishMain = () => git("update-ref", "refs/remotes/origin/main", "main");

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "pushed-commits-"));
  git("init", "--quiet", "--initial-branch=main");
  commit("start");
  publishMain();
});

afterEach(() => rmSync(folder, { recursive: true }));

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
