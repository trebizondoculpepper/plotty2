import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/*
 * A commit that has passed all tests isn't tested again when another branch brings it. That counts
 * only for the very same commit, tested by the very same workflows, a short while ago. While another
 * run is testing it, GitHub lets it wait in a group, and afterwards this looks again. Whenever
 * something is missing or in doubt, the commit is tested.
 */

const WORKFLOWS = [".github/workflows/ci.yml", ".github/workflows/test.yml"];
/** The jobs that test a commit, such as "test abc / build" and "test abc / browser 2/4". */
const JOB = /^test (\w+) \/ (?:build|browser (\d\/4))$/;
/** What a commit must have passed, all in one run. */
const PARTS = ["build", "1/4", "2/4", "3/4", "4/4"];
/** Later than this, GitHub's machines and Node can have changed too much, in milliseconds. */
const FRESH = 24 * 60 * 60 * 1000;

/** How many runs that passed are looked at, since GitHub answers only so often in an hour. */
const LOOKED_AT = 50;
/** How many of them at a time. With more, GitHub refuses to answer. */
const AT_ONCE = 8;
/** How far the clocks of two computers can be apart, in milliseconds. */
const CLOCKS = 5 * 60 * 1000;
/** How many things GitHub gives at a time. */
const PAGE = 100;

/** Gives GitHub's answer to a path below that of the repository. */
export type Ask = (path: string) => Promise<unknown>;

/**
 * What the checkout itself knows, which costs no question to GitHub. All workflows together have
 * 1,000 an hour. A commit of a branch that is gone can be missing.
 */
export interface History {
  /** The id of a file as a commit has it, or null if that isn't known here. */
  readonly fileAt: (commit: string, path: string) => string | null;
  /** Whether a commit is surely no part of what a run with this newest commit tests. */
  readonly lacks: (head: string, commit: string) => boolean;
}

const UNKNOWN: History = { fileAt: () => null, lacks: () => false };

interface Push {
  /** Such as "owner/name". */
  repository: string;
  /** What the push brought, as `pushedCommits.ts` lists it. */
  commits: readonly string[];
  /** The newest one, whose workflow runs now. */
  head: string;
  branch: string;
  now: number;
  /** When the oldest of the commits was made. No earlier run can have tested any of them. */
  made: number;
  /** The run that asks. */
  run: number;
}

/** A commit to test, as a job of the workflow takes it. */
export interface ToTest {
  commit: string;
  /** Only one of a group is tested at a time, and the others wait for it. */
  group: string;
  /** When the oldest run began that can test it while this one waits. Empty if there is none. */
  since: string;
}

export interface Tested {
  commit: string;
  /** The page of the run that tested it. */
  link: string;
}

/** Sorts the commits of a push into those to test, the newest first, and those that have passed. */
export async function sortCommits(
  push: Push,
  ask: Ask,
  history = UNKNOWN,
): Promise<{ toTest: ToTest[]; passed: Tested[] }> {
  const { commits, head, branch, now, made, run } = push;
  const alone = (commit: string) => ({ commit, group: `tests ${commit} ${run}`, since: "" });
  try {
    const since = new Date(Math.max(now - FRESH, made - CLOCKS)).toISOString();
    const { passed, failed, configuration, runs } = await proofsFor(push, since, ask, history);
    // The build of the newest commit of main is what gets published.
    if (branch === "main") passed.delete(head);
    const begun = runs
      .filter((each) => outcomeOf(each) === "" && number(each, "id") !== run)
      .map((each) => text(each, "created_at"))
      .toSorted();
    return {
      toTest: commits
        .filter((commit) => !passed.has(commit))
        .toReversed()
        .map((commit) =>
          failed.has(commit) || (branch === "main" && commit === head)
            ? alone(commit)
            : { commit, group: `tests ${commit} ${configuration}`, since: begun[0] ?? "" },
        ),
      passed: commits.flatMap((commit) => {
        const link = passed.get(commit);
        return link === undefined ? [] : [{ commit, link }];
      }),
    };
  } catch (error) {
    console.error("Every commit is tested, since it isn't known which have passed:", error);
    return { toTest: commits.toReversed().map(alone), passed: [] };
  }
}

/** The page of a run since then in which a commit has passed, or null, and then it is tested. */
export async function passedMeanwhile(
  {
    repository,
    commit,
    head,
    since,
  }: Pick<Push, "repository" | "head"> & {
    commit: string;
    since: string;
  },
  ask: Ask,
  history = UNKNOWN,
): Promise<string | null> {
  try {
    const { passed } = await proofsFor(
      { repository, commits: [commit], head },
      since,
      ask,
      history,
    );
    return passed.get(commit) ?? null;
  } catch (error) {
    console.error("It is tested, since it isn't known whether it has passed:", error);
    return null;
  }
}

/** What the runs since a time say about commits. */
interface Proofs {
  /** For each commit that has passed, the page of the run that tested it. */
  passed: Map<string, string>;
  failed: Set<string>;
  /** The same as long as the workflows are. */
  configuration: string;
  runs: unknown[];
}

async function proofsFor(
  { repository, commits, head }: Pick<Push, "repository" | "commits" | "head">,
  since: string,
  ask: Ask,
  history: History,
): Promise<Proofs> {
  const configurationAt = async (commit: string) => {
    const files = WORKFLOWS.map(
      async (path) =>
        history.fileAt(commit, path) ?? text(await ask(`contents/${path}?ref=${commit}`), "sha"),
    );
    return (await Promise.all(files)).join("-");
  };
  const created = encodeURIComponent(`>=${since}`);
  const runs = await everything(
    `actions/workflows/ci.yml/runs?created=${created}`,
    "workflow_runs",
  );
  const configuration = await configurationAt(head);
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
    // One that is going on counts for the commits that it is done with. One that failed or was
    // cancelled counts for nothing.
    if (result !== "success" && result !== "") return;
    if ((await configurationAt(text(run, "head_sha"))) !== configuration) return;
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
  const possible = runs.filter((run) => {
    const newest = text(run, "head_sha");
    return !commits.every((commit) => history.lacks(newest, commit));
  });
  const clean = possible.filter(isClean).slice(0, LOOKED_AT);
  const all = [...clean, ...possible.filter((run) => !isClean(run))];
  for (let at = 0; at < all.length; at += AT_ONCE) {
    // oxlint-disable-next-line no-await-in-loop -- a few at a time
    await Promise.all(all.slice(at, at + AT_ONCE).map(look));
  }
  // A test that fails now and then has to be looked at again.
  for (const commit of failed) passed.delete(commit);
  return { passed, failed, configuration, runs };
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

/** What git says in this folder. */
const checkout: History = {
  fileAt: (commit, path) => {
    const { status, stdout } = git("rev-parse", "--verify", "--quiet", `${commit}:${path}`);
    return status === 0 ? stdout.trim() : null;
  },
  // With 1 it is known not to be there. Any other number means that git doesn't know.
  lacks: (head, commit) => git("merge-base", "--is-ancestor", commit, head).status === 1,
};

function git(...words: string[]) {
  return spawnSync("git", words, { encoding: "utf8" });
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_SHA: head = "", GH_TOKEN = "", GITHUB_REPOSITORY: repository = "" } = process.env;
  const { GITHUB_STEP_SUMMARY, GITHUB_OUTPUT } = process.env;
  const ask: Ask = async (path) => {
    const url = `https://api.github.com/repos/${repository}/${path}`;
    const response = await fetch(url, {
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${GH_TOKEN}` },
    });
    if (!response.ok) throw new Error(`${response.status} from ${url}`);
    return response.json();
  };
  const sum = (...lines: string[]) => {
    if (GITHUB_STEP_SUMMARY !== undefined) {
      appendFileSync(GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
    }
  };
  if (process.argv[2] === "meanwhile") {
    const { COMMIT: commit = "", SINCE: since = "" } = process.env;
    const link = await passedMeanwhile({ repository, commit, head, since }, ask, checkout);
    sum(`- ${commit}: ${link === null ? "tested in this run" : `[passed here](${link})`}`);
    console.log(link ?? "Tested in this run.");
    if (link !== null && GITHUB_OUTPUT !== undefined) {
      appendFileSync(GITHUB_OUTPUT, `link=${link}\n`);
    }
  } else {
    const { COMMITS = "", BRANCH: branch = "", GITHUB_RUN_ID } = process.env;
    const commits = list(JSON.parse(COMMITS)).map(String);
    const times = execFileSync("git", ["show", "-s", "--format=%ct", ...commits, "--"], {
      encoding: "utf8",
    });
    const made = Math.min(...times.trim().split("\n").map(Number)) * 1000;
    const run = Number(GITHUB_RUN_ID);
    const push = { repository, commits, head, branch, now: Date.now(), made, run };
    const { toTest, passed } = await sortCommits(push, ask, checkout);
    const lines = passed.map(({ commit, link }) => `- ${commit}: [passed here](${link})`);
    sum(`Not tested yet: ${toTest.length} of ${commits.length} commits.`, "", ...lines, "");
    for (const { commit, link } of passed) console.error(`${commit} has passed: ${link}`);
    console.log(JSON.stringify(toTest));
  }
}
