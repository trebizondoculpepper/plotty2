import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/*
 * A commit that changes nothing but documents can't break the app, so it needs no build and no
 * tests. Whenever that isn't certain, it is tested. The commits below it are in the list too, and
 * each of them is looked at by itself. So what is merged is an app that was tested, and documents.
 */

/** Documents that a test reads. `prose.test.ts` finds the ones that are missing here. */
export const READ_BY_TESTS: readonly string[] = [
  "doc/spec/story-file.md",
  "doc/spec/templates.md",
  "doc/usage.md",
];

/** An ordinary file. A link, or a program, could be used by something. */
const FILE = "100644";
/** What Git says when a file wasn't there before, or isn't afterwards. */
const NONE = "000000";

function isDocument(path: string): boolean {
  if (READ_BY_TESTS.includes(path)) return false;
  return /^doc\/.+\.md$/.test(path) || path === "README.md" || path === "AGENTS.md";
}

/** The documents that a commit changes, or nothing when it changes anything else as well. */
export function onlyDocuments(folder: string, commit: string): readonly string[] | null {
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: folder, encoding: "utf8", stdio: "pipe" });
  const [, ...parents] = git("rev-list", "--parents", "-n", "1", commit).trim().split(" ");
  // A merge can hide a change, and the first commit has nothing to be compared with.
  if (parents.length !== 1) return null;
  // Without renames, a file that was moved shows as one that went and one that came.
  const parts = git("diff-tree", "-r", "-z", "--no-renames", parents[0], commit).split("\0");
  const paths: string[] = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const [before, after] = parts[i].replace(/^:/, "").split(" ");
    const isOrdinary = [before, after].every((mode) => mode === FILE || mode === NONE);
    if (!isOrdinary || !isDocument(parts[i + 1])) return null;
    paths.push(parts[i + 1]);
  }
  return paths.length === 0 ? null : paths;
}

interface Push {
  readonly folder: string;
  readonly commits: readonly string[];
  /** The newest one. */
  readonly head: string;
  readonly branch: string;
}

/** Which commits of a push need the tests, and which documents the others change. */
export function sortProse({ folder, commits, head, branch }: Push): {
  toTest: string[];
  prose: ReadonlyMap<string, readonly string[]>;
} {
  const prose = new Map<string, readonly string[]>();
  for (const commit of commits) {
    // What main shows is always built and tested.
    if (branch === "main" && commit === head) continue;
    try {
      const documents = onlyDocuments(folder, commit);
      if (documents !== null) prose.set(commit, documents);
    } catch (error) {
      console.error(`${commit} is tested, since it isn't known what it changes:`, error);
    }
  }
  const toTest = commits.filter((commit) => !prose.has(commit));
  const below = prose.has(head) ? changeBelow(folder, head) : null;
  return { toTest: below === null || toTest.includes(below) ? toTest : [below, ...toTest], prose };
}

/**
 * The newest commit below some documents that needs the tests, unless it is in main. It can have
 * failed after an earlier push, and the documents on top must not hide that.
 */
function changeBelow(folder: string, head: string): string | null {
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: folder, encoding: "utf8", stdio: "pipe" }).trim();
  const own = git("rev-list", "--topo-order", head, "^origin/main").split("\n");
  return own.find((commit) => commit !== "" && onlyDocuments(folder, commit) === null) ?? null;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { COMMITS = "", BRANCH: branch = "", GITHUB_SHA: head = "" } = process.env;
  const { GITHUB_STEP_SUMMARY } = process.env;
  const given: unknown = JSON.parse(COMMITS);
  if (!Array.isArray(given)) throw new Error("COMMITS is no list");
  const { toTest, prose } = sortProse({ folder: ".", commits: given.map(String), head, branch });
  const lines = [...prose].map(
    ([commit, documents]) =>
      `- ${commit} needs no tests, since it changes only documents: ${documents.join(", ")}`,
  );
  for (const line of lines) console.error(line);
  if (GITHUB_STEP_SUMMARY !== undefined && lines.length > 0) {
    appendFileSync(GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n\n`);
  }
  // Two lines for the outputs of the job.
  console.log(`commits=${JSON.stringify(toTest)}`);
  console.log(`documents=${prose.size > 0}`);
}
