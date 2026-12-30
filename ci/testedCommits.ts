import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/*
 * A commit that has passed all tests isn't tested again when another branch brings it. That counts
 * only for the very same commit, tested by the very same workflow, a short while ago. Whenever
 * something is missing or in doubt, the commit is tested.
 */

const WORKFLOW = ".github/workflows/ci.yml";
/** The jobs of the workflow that test a commit, such as "build abc" and "browser abc 2/4". */
const JOB = /^(?:build|browser) (\w+)(?: (\d\/4))?$/;
/** What a commit must have passed, all in one run. */
const PARTS = ["build", "1/4", "2/4", "3/4", "4/4"];
/** Later than this, GitHub's machines and Node can have changed too much, in milliseconds. */
const FRESH = 24 * 60 * 60 * 1000;

/** How many runs that passed are looked at, since GitHub answers only so often in an hour. */
const LOOKED_AT = 50;
/** How many things GitHub gives at a time. */
const PAGE = 100;

/** Gives GitHub's answer to a path below that of the repository. */
export type Ask = (path: string) => Promise<unknown>;

interface Push {
  /** Such as "owner/name". */
  repository: string;
  /** What the push brought, as `pushedCommits.ts` lists it. */
  commits: readonly string[];
  /** The newest one, whose workflow runs now. */
  head: string;
  branch: string;
  now: number;
}

export interface Tested {
  commit: string;
  /** The page of the run that tested it. */
  link: string;
}

/** Sorts the commits of a push into those to test, and those that have passed. */
export async function sortCommits(
  push: Push,
  ask: Ask,
): Promise<{ toTest: string[]; passed: Tested[] }> {
  const { commits, head, branch } = push;
  let proofs = new Map<string, string>();
  try {
    proofs = await proofsFor(push, ask);
  } catch (error) {
    console.error("Every commit is tested, since it isn't known which have passed:", error);
  }
  // The build of the newest commit of main is what gets published.
  if (branch === "main") proofs.delete(head);
  return {
    toTest: commits.filter((commit) => !proofs.has(commit)),
    passed: commits.flatMap((commit) => {
      const link = proofs.get(commit);
      return link === undefined ? [] : [{ commit, link }];
    }),
  };
}

/** For each commit that has passed, the page of the run that tested it. */
async function proofsFor(
  { repository, commits, head, now }: Push,
  ask: Ask,
): Promise<Map<string, string>> {
  const workflowAt = async (commit: string) =>
    text(await ask(`contents/${WORKFLOW}?ref=${commit}`), "sha");
  const since = encodeURIComponent(`>=${new Date(now - FRESH).toISOString()}`);
  const runs = await everything(`actions/workflows/ci.yml/runs?created=${since}`, "workflow_runs");
  const workflow = await workflowAt(head);
  const passed = new Map<string, string>();
  const failed = new Set<string>();

  /** All of a list. An incomplete one could hide a failure, so it is a mistake. */
  async function everything(path: string, name: string): Promise<unknown[]> {
    const found: unknown[] = [];
    for (let page = 1; ; page++) {
      // oxlint-disable-next-line no-await-in-loop -- only the answer says whether there is more
      const answer = await ask(`${path}&per_page=${PAGE}&page=${page}`);
      const part = list(value(answer, name));
      found.push(...part);
      if (found.length >= number(answer, "total_count")) return found;
      if (part.length === 0) throw new Error(`GitHub gave only a part of the ${name}`);
    }
  }

  async function look(run: unknown) {
    const result = outcomeOf(run);
    if (text(value(run, "head_repository"), "full_name") !== repository) return;
    const jobs = await everything(`actions/runs/${number(run, "id")}/jobs?filter=all`, "jobs");
    const ours = jobs.flatMap((job) => {
      const [, commit, part] = JOB.exec(text(job, "name")) ?? [];
      return commit !== undefined && commits.includes(commit)
        ? [{ commit, part: part ?? "build", conclusion: outcomeOf(job) }]
        : [];
    });
    if (ours.length === 0) return;
    for (const { commit, conclusion } of ours) {
      if (conclusion === "failure" || conclusion === "timed_out") failed.add(commit);
    }
    // Only a run that passed as a whole counts.
    if (result !== "success" || (await workflowAt(text(run, "head_sha"))) !== workflow) return;
    for (const commit of new Set(ours.map((job) => job.commit))) {
      const done = new Set(
        ours
          .filter((job) => job.commit === commit && job.conclusion === "success")
          .map(({ part }) => part),
      );
      if (PARTS.every((part) => done.has(part))) passed.set(commit, text(run, "html_url"));
    }
  }

  // One that passed at the first try has no failure in it.
  const isClean = (run: unknown) =>
    outcomeOf(run) === "success" && number(run, "run_attempt") === 1;
  const clean = runs.filter(isClean).slice(0, LOOKED_AT);
  await Promise.all([...clean, ...runs.filter((run) => !isClean(run))].map(look));
  // A test that fails now and then has to be looked at again.
  for (const commit of failed) passed.delete(commit);
  return passed;
}

function value(answer: unknown, name: string): unknown {
  return typeof answer === "object" && answer !== null ? Reflect.get(answer, name) : undefined;
}

function list(answer: unknown): unknown[] {
  if (!Array.isArray(answer)) throw new Error("GitHub gave no list");
  return answer;
}

function text(answer: unknown, name: string): string {
  const found = value(answer, name);
  if (typeof found !== "string" || found === "") throw new Error(`GitHub gave no ${name}`);
  return found;
}

/** Empty while a run or a job is going on. One that is run again can have failed before. */
function outcomeOf(answer: unknown): string {
  return value(answer, "conclusion") === null ? "" : text(answer, "conclusion");
}

function number(answer: unknown, name: string): number {
  const found = value(answer, name);
  if (typeof found !== "number") throw new Error(`GitHub gave no ${name}`);
  return found;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { COMMITS = "", BRANCH = "", GITHUB_SHA: head = "", GH_TOKEN = "" } = process.env;
  const { GITHUB_REPOSITORY: repository = "", GITHUB_STEP_SUMMARY } = process.env;
  const commits = list(JSON.parse(COMMITS)).map(String);
  const ask: Ask = async (path) => {
    const url = `https://api.github.com/repos/${repository}/${path}`;
    const response = await fetch(url, {
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${GH_TOKEN}` },
    });
    if (!response.ok) throw new Error(`${response.status} from ${url}`);
    return response.json();
  };
  const push = { repository, commits, head, branch: BRANCH, now: Date.now() };
  const { toTest, passed } = await sortCommits(push, ask);
  if (GITHUB_STEP_SUMMARY !== undefined) {
    const lines = passed.map(({ commit, link }) => `- ${commit}: [passed here](${link})`);
    appendFileSync(
      GITHUB_STEP_SUMMARY,
      [`Tested in this run: ${toTest.length} of ${commits.length} commits.`, "", ...lines, ""].join(
        "\n",
      ),
    );
  }
  for (const { commit, link } of passed) console.error(`${commit} has passed: ${link}`);
  console.log(JSON.stringify(toTest));
}
