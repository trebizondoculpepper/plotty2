import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** GitHub refuses a matrix with more jobs than this. */
const MOST = 256;

interface Push {
  /** The folder of the repository, with its whole history. */
  folder: string;
  /** What the branch pointed to before the push. All zeros for a new branch, empty for no push. */
  before: string;
  after: string;
  branch: string;
}

/** Every commit that a push brought, oldest first. GitHub starts only one run for all of them. */
export function pushedCommits({ folder, before, after, branch }: Push): string[] {
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: folder, encoding: "utf8", stdio: "pipe" }).trim();
  const isAncestor = () => {
    try {
      git("merge-base", "--is-ancestor", before, after);
      return true;
    } catch {
      // A new branch, or one whose history was replaced.
      return false;
    }
  };

  // Started by hand. All of main would be every commit there ever was.
  if (before === "" && branch === "main") return [git("rev-parse", after)];

  const without: string[] = [];
  if (isAncestor()) without.push(`^${before}`);
  // What a branch takes in from main has been tested there.
  if (branch !== "main") without.push("^origin/main");
  const commits = git("rev-list", "--reverse", "--topo-order", after, ...without)
    .split("\n")
    .filter((commit) => commit !== "");
  if (commits.length > MOST) {
    throw new Error(`${commits.length} commits in one push. Push at most ${MOST} at a time.`);
  }
  // The newest commit is always tested, also when a run is started by hand.
  return commits.includes(after) ? commits : [...commits, after];
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { BEFORE = "", AFTER = "HEAD", BRANCH = "" } = process.env;
  const commits = pushedCommits({ folder: ".", before: BEFORE, after: AFTER, branch: BRANCH });
  console.log(JSON.stringify(commits));
}
