import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync } from "node:fs";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { onlyDocuments, READ_BY_TESTS, sortProse } from "./prose.ts";
import { testFolder } from "./testFolder.ts";

type Folder = ReturnType<typeof testFolder>;
let folder: Folder["folder"];
let git: Folder["git"];
let commit: Folder["commit"];
let remove: Folder["remove"];

const at = (path: string) => join(folder, path);
function write(path: string, text: string) {
  mkdirSync(dirname(at(path)), { recursive: true });
  writeFileSync(at(path), text);
}
/** Commits all files as they are, also new ones. */
function save(message = "change"): string {
  git("add", "--all");
  return commit(message);
}

beforeEach(() => {
  ({ folder, git, commit, remove } = testFolder());
  write("doc/a.md", "Some words that are long enough to be found again after a move.\n");
  write("src/a.ts", "export {};\n");
  save();
  git("update-ref", "refs/remotes/origin/main", "main");
  git("switch", "--quiet", "--create", "work");
});
afterEach(() => {
  remove();
  vi.restoreAllMocks();
});

test("documents that are changed, added, removed and moved are only documents", () => {
  write("doc/a.md", "Other words.\n");
  write("README.md", "New.\n");
  write("doc/spec/b.md", "New.\n");
  expect(onlyDocuments(folder, save())).toEqual(["README.md", "doc/a.md", "doc/spec/b.md"]);
  renameSync(at("doc/spec/b.md"), at("doc/c.md"));
  expect(onlyDocuments(folder, save())).toEqual(["doc/c.md", "doc/spec/b.md"]);
  rmSync(at("doc/c.md"));
  expect(onlyDocuments(folder, save())).toEqual(["doc/c.md"]);
});

test.each<[string, () => void]>([
  ["code as well", () => write("src/a.ts", "export const a = 1;\n")],
  ["a workflow", () => write(".github/workflows/ci.yml", "on: push\n")],
  ["a setting", () => write("package.json", "{}\n")],
  ["a document that a test reads", () => write("doc/spec/templates.md", "Words.\n")],
  ["a document beside the code", () => write("src/README.md", "Words.\n")],
  ["another kind of file in doc", () => write("doc/run.ts", "export {};\n")],
  ["a name that only looks right", () => write("doc/a.md.ts", "export {};\n")],
  ["a link", () => symlinkSync("../src/a.ts", at("doc/link.md"))],
  ["code that becomes a document", () => renameSync(at("src/a.ts"), at("doc/b.md"))],
  ["a document that becomes code", () => renameSync(at("doc/a.md"), at("src/b.ts"))],
])("a commit with %s is tested", (_, change) => {
  write("doc/other.md", "Words.\n");
  change();
  expect(onlyDocuments(folder, save())).toBeNull();
});

test("a merge, an empty commit and the first commit are tested", () => {
  const first = git("rev-list", "--max-parents=0", "HEAD");
  expect(onlyDocuments(folder, first)).toBeNull();
  expect(onlyDocuments(folder, commit("nothing"))).toBeNull();
  git("switch", "--quiet", "--create", "other", "main");
  write("doc/b.md", "Words.\n");
  save();
  git("merge", "--quiet", "--no-ff", "--no-edit", "work");
  expect(onlyDocuments(folder, git("rev-parse", "HEAD"))).toBeNull();
});

/** A commit with code, and one with documents on top of it. */
function twoCommits() {
  write("src/a.ts", "export const a = 1;\n");
  const code = save();
  write("doc/a.md", "Other words.\n");
  return { code, words: save() };
}

test("the code below the documents is still tested", () => {
  const { code, words } = twoCommits();
  const push = { folder, commits: [code, words], head: words, branch: "work" };
  expect(sortProse(push)).toEqual({ toTest: [code], prose: new Map([[words, ["doc/a.md"]]]) });
});

test("documents that are pushed later don’t hide that the code below them failed", () => {
  const { code, words } = twoCommits();
  write("doc/a.md", "Yet others.\n");
  const more = save();
  const push = { folder, commits: [more], head: more, branch: "work" };
  expect(sortProse(push).toTest).toEqual([code]);
  expect(sortProse({ ...push, commits: [words, more] }).toTest).toEqual([code]);
});

test("only documents since main need no test at all, and code on top of them does", () => {
  write("doc/a.md", "Other words.\n");
  const words = save();
  expect(sortProse({ folder, commits: [words], head: words, branch: "work" }).toTest).toEqual([]);
  write("src/a.ts", "export const a = 1;\n");
  const code = save();
  expect(sortProse({ folder, commits: [code], head: code, branch: "work" }).toTest).toEqual([code]);
});

test("the newest commit of main is always tested", () => {
  const { code, words } = twoCommits();
  const push = { folder, commits: [code, words], head: words, branch: "main" };
  expect(sortProse(push).toTest).toEqual([code, words]);
});

test("a commit that can’t be looked at is tested", () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const push = { folder, commits: ["gone"], head: "gone", branch: "work" };
  expect(sortProse(push).toTest).toEqual(["gone"]);
});

test("every document that code reads is in the list", () => {
  const code = ["src", "ci", "e2e"].flatMap((top) =>
    readdirSync(top, { recursive: true, encoding: "utf8" })
      .filter((path) => /\.tsx?$/.test(path) && path !== "prose.test.ts")
      .map((path) => readFileSync(join(top, path), "utf8")),
  );
  const read = code.flatMap((text) =>
    [...text.matchAll(/["'`](?:\.\.?\/)*(doc\/[^"'`?\s]+\.md)/g)].map(([, path]) => path),
  );
  expect([...new Set(read)].sort()).toEqual([...READ_BY_TESTS].sort());
});
