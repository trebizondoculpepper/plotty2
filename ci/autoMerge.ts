import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  type Ask,
  at,
  commentsOf,
  get,
  github,
  graphql,
  nodesOf,
  note,
  ownComment,
  pullRequests,
  type Query,
  words,
  writeComment,
} from "./issues.ts";

/*
 * Moves main forward to a pull request that has passed the tests and both reviews, and says on each
 * pull request what it still waits for. It judges all open ones each time, by what GitHub says at
 * that moment, so it doesn't matter what started it. Without a number in AUTO_MERGE_FROM it only
 * says what it would do.
 */

/** What is known about a pull request. */
export interface PullRequest {
  number: number;
  head: string;
  draft: boolean;
  /** From a fork, or into another branch than main. */
  foreign: boolean;
  labels: string[];
  commits: string[];
  files: string[];
  /** More commits, files, threads or checks than were read. */
  cut: boolean;
  changesRequested: boolean;
  /** Whether main is part of it. */
  current: boolean;
  /** The checks of the head. */
  checks: { name: string; app: string; result: string; title: string }[];
  comments: { by: string; body: string }[];
  /** The review threads that nobody has resolved. */
  threads: { by: string; body: string; outdated: boolean }[];
}

/** A condition for a merge. One that `stops` needs somebody, and one that waits comes by itself. */
export interface Condition {
  state: "met" | "waits" | "stops";
  words: string;
}

const HOLD = "hold";
const CODEX = "chatgpt-codex-connector";
const RABBIT = "coderabbitai";

/** All conditions of a pull request. It may be merged when every one is met. */
export function conditions(pull: PullRequest, open: readonly PullRequest[]): Condition[] {
  const below = open.filter(
    (other) => other.number !== pull.number && pull.commits.includes(other.head),
  );
  const own = [
    [pull.foreign, "It comes from a fork or doesn't go into `main`."],
    [pull.draft, "It is a draft."],
    [pull.labels.includes(HOLD), `It has the label \`${HOLD}\`.`],
    [pull.cut, "It is too large to be read in one go."],
    [
      pull.files.some((file) => file.startsWith(".github/workflows/")),
      "It changes a workflow, which GitHub lets only a person merge.",
    ],
    [pull.changesRequested, "Somebody has requested changes."],
    [
      pull.threads.some(({ by }) => by !== RABBIT && by !== CODEX),
      "A review thread is still open.",
    ],
  ] as const;
  return [
    ...own.filter(([stops]) => stops).map(([, text]) => ({ state: "stops" as const, words: text })),
    pull.current
      ? { state: "met", words: "It has everything that is in `main`." }
      : { state: "stops", words: "`main` has moved on. Bring the branch up to date." },
    ...below.map(({ number }) => ({ state: "waits" as const, words: `It stands on #${number}.` })),
    tests(pull),
    claude(pull),
    codex(pull),
    rabbit(pull),
  ];
}

function tests({ checks }: PullRequest): Condition {
  const found = checks.filter(({ name, app }) => name === "checks" && app === "github-actions");
  const results = new Set(found.map(({ result }) => result));
  if (results.size === 1 && results.has("SUCCESS")) {
    return { state: "met", words: "The tests have passed." };
  }
  // Without a result, one of them is still running.
  return results.size === 0 || results.has("")
    ? { state: "waits", words: "The tests haven't finished." }
    : { state: "stops", words: "The tests haven't passed." };
}

function claude({ head, comments }: PullRequest): Condition {
  const start = `Claude's review of ${head}: **`;
  const verdict = comments
    .filter(({ by, body }) => by === "claude" && body.startsWith(start))
    .map(({ body }) => body.slice(start.length).split("**")[0])
    .at(-1);
  if (verdict === undefined) {
    return { state: "waits", words: "Claude hasn't reviewed the newest commit." };
  }
  return verdict === "Approve"
    ? { state: "met", words: "Claude approves the newest commit." }
    : { state: "stops", words: `Claude says “${verdict}”.` };
}

function codex({ head, comments, threads }: PullRequest): Condition {
  const waits = { state: "waits", words: "Codex hasn't reviewed the newest commit." } as const;
  const receipt = comments
    .filter(({ by }) => by === CODEX)
    .map(({ body }) => /<!-- codex-review-state:v1 (\{.*\}) -->/.exec(body)?.[1])
    .findLast((json) => json !== undefined);
  if (receipt === undefined) return waits;
  let review: unknown;
  try {
    review = get(JSON.parse(receipt), "code_review");
  } catch {
    return waits;
  }
  if (get(review, "commit_sha") !== head || get(review, "status") !== "completed") return waits;
  // Codex counts only its own findings, and an older one can still be open.
  return get(review, "has_unresolved_findings") !== false || threads.some(({ by }) => by === CODEX)
    ? { state: "stops", words: "A finding of Codex is still open." }
    : { state: "met", words: "Codex has nothing open on the newest commit." };
}

/** CodeRabbit is never waited for. Only what it has said already can stop a merge. */
function rabbit({ checks, threads }: PullRequest): Condition {
  const failed = checks.some(
    ({ app, result, title }) =>
      app === RABBIT &&
      result === "FAILURE" &&
      !/limit|unavailable|timed? ?out|(?:internal|unexpected|an) error/i.test(title),
  );
  const serious = threads.some(
    ({ by, outdated, body }) =>
      by === RABBIT && !outdated && /\b(?:Critical|Major)\*\*/.test(body.slice(0, 1000)),
  );
  return failed || serious
    ? { state: "stops", words: "CodeRabbit has flagged something serious." }
    : { state: "met", words: "CodeRabbit has flagged nothing serious." };
}

export const mayMerge = (all: readonly Condition[]) => all.every(({ state }) => state === "met");

const SIGNS = { met: "✓ Met", waits: "… Waits", stops: "✗ Needs somebody" };
const NAME = "auto-merge";

/** The comment on a pull request. */
export function comment(all: readonly Condition[], live: boolean): string {
  const ready = mayMerge(all);
  const first = live
    ? ready
      ? "**Everything is met, so this is being merged.**"
      : "**This merges by itself once everything is met.**"
    : ready
      ? "**This would be merged now.** Merging by itself isn't switched on, so somebody has to do it."
      : "**This would not be merged yet.** Merging by itself isn't switched on: this only tries it out.";
  const text = `${first}\n\n${all.map(({ state, words: said }) => `- ${SIGNS[state]}: ${said}`).join("\n")}\n\n_To keep it from merging, give it the label \`${HOLD}\` or make it a draft._`;
  return `${note(NAME, createHash("sha256").update(text).digest("hex").slice(0, 16))}\n${text}`;
}

const QUERY = `query($owner: String!, $name: String!, $after: String) {
  repository(owner: $owner, name: $name) {
    pullRequests(states: OPEN, first: 30, after: $after, orderBy: { field: CREATED_AT, direction: ASC }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number headRefOid baseRefName isDraft isCrossRepository reviewDecision
        labels(first: 50) { nodes { name } }
        files(first: 100) { nodes { path } pageInfo { hasNextPage } }
        reviewThreads(first: 100) {
          nodes { isResolved isOutdated comments(first: 1) { nodes { author { login } body } } }
          pageInfo { hasNextPage }
        }
        comments(last: 100) { nodes { author { login __typename } body } }
        commits(last: 100) { totalCount nodes { commit { oid } } }
        head: commits(last: 1) { nodes { commit { statusCheckRollup { contexts(first: 100) {
          nodes { ... on CheckRun { name title conclusion checkSuite { app { slug } } } }
          pageInfo { hasNextPage }
        } } } } }
      }
    }
  }
}`;

/** The open pull requests as GitHub gives them now. */
export async function openPullRequests(ask: Ask, query: Query): Promise<PullRequest[]> {
  const nodes = await pullRequests(query, QUERY);
  const pulls = await Promise.all(
    nodes.map(async (node) => {
      const head = words(get(node, "headRefOid"));
      const toMain = get(await ask(`compare/main...${head}`), "status");
      // It is in main already, and GitHub hasn't closed it yet.
      if (toMain === "identical" || toMain === "behind") return undefined;
      const contexts = at(nodesOf(node, "head")[0], "commit", "statusCheckRollup", "contexts");
      const commits = nodesOf(node, "commits").map((each) => words(at(each, "commit", "oid")));
      const more = [get(node, "files"), get(node, "reviewThreads"), contexts].some(
        (list) => at(list, "pageInfo", "hasNextPage") === true,
      );
      return {
        number: Number(get(node, "number")),
        head,
        draft: get(node, "isDraft") !== false,
        foreign: get(node, "isCrossRepository") !== false || get(node, "baseRefName") !== "main",
        labels: nodesOf(node, "labels").map((each) => words(get(each, "name"))),
        commits,
        files: nodesOf(node, "files").map((each) => words(get(each, "path"))),
        cut: more || at(node, "commits", "totalCount") !== commits.length,
        changesRequested: get(node, "reviewDecision") === "CHANGES_REQUESTED",
        current: toMain === "ahead",
        checks: nodesOf({ contexts }, "contexts").map((each) => ({
          name: words(get(each, "name")),
          app: words(at(each, "checkSuite", "app", "slug")),
          result: words(get(each, "conclusion")),
          title: words(get(each, "title")),
        })),
        comments: nodesOf(node, "comments")
          // Nobody but an app can have a name of this kind.
          .filter((each) => at(each, "author", "__typename") === "Bot")
          .map((each) => ({
            by: words(at(each, "author", "login")),
            body: words(get(each, "body")),
          })),
        threads: nodesOf(node, "reviewThreads")
          .filter((each) => get(each, "isResolved") !== true)
          .map((each) => {
            const [first] = nodesOf(each, "comments");
            return {
              by: words(at(first, "author", "login")),
              body: words(get(first, "body")),
              outdated: get(each, "isOutdated") === true,
            };
          }),
      };
    }),
  );
  return pulls.filter((pull) => pull !== undefined);
}

/**
 * Judges every open pull request, and merges those that may be. `from` is the number of the first
 * one that it merges, or undefined to merge none. Whatever happens after a merge, the tests and the
 * publishing of main start, since a later run would find nothing to merge and wouldn't know.
 */
export async function run(
  ask: Ask,
  read: () => Promise<PullRequest[]>,
  from: number | undefined,
  say: (line: string) => void,
): Promise<void> {
  let before: string | undefined;
  try {
    // Each merge changes what the others stand on, so all are read again after it.
    for (let was = await mergeNext(ask, read, from, say); was !== undefined;) {
      before ??= was;
      was = await mergeNext(ask, read, from, say);
    }
  } finally {
    if (before !== undefined) {
      // GitHub starts nothing for what a workflow pushes, unless it is asked to.
      await ask("actions/workflows/ci.yml/dispatches", {
        method: "POST",
        body: JSON.stringify({ ref: "main", inputs: { before } }),
      });
    }
  }
}

/** Judges them all and merges the first that may be. Returns what main was before, if it did. */
async function mergeNext(
  ask: Ask,
  read: () => Promise<PullRequest[]>,
  from: number | undefined,
  say: (line: string) => void,
): Promise<string | undefined> {
  const open = await read();
  const judged = open.map((pull) => ({ pull, all: conditions(pull, open) }));
  const live = ({ number }: PullRequest) => from !== undefined && number >= from;
  await Promise.all(
    judged.map(async ({ pull, all }) => {
      const text = comment(all, live(pull));
      const old = ownComment(await commentsOf(ask, pull.number), NAME);
      if (old && text.startsWith(note(NAME, old.note))) return;
      await writeComment(ask, pull.number, NAME, text);
    }),
  );
  for (const { pull, all } of judged) {
    const left = all.filter(({ state }) => state !== "met").map((each) => each.words);
    say(`#${pull.number} ${left.length === 0 ? "may be merged." : left.join(" ")}`);
  }
  const next = judged.find(({ pull, all }) => live(pull) && mayMerge(all));
  if (next === undefined) return undefined;
  const before = words(at(await ask("git/ref/heads/main"), "object", "sha"));
  // Without force, GitHub refuses when main has moved meanwhile. The rules of main hold too, and a
  // commit that was pushed to the branch meanwhile isn't part of this.
  await ask("git/refs/heads/main", {
    method: "PATCH",
    body: JSON.stringify({ sha: next.pull.head, force: false }),
  });
  say(`main is now ${next.pull.head}, with #${next.pull.number}.`);
  return before;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ask = github();
  const { AUTO_MERGE_FROM = "", GITHUB_STEP_SUMMARY } = process.env;
  const from = /^\d+$/.test(AUTO_MERGE_FROM) ? Number(AUTO_MERGE_FROM) : undefined;
  await run(
    ask,
    () => openPullRequests(ask, graphql),
    from,
    (line) => {
      console.log(line);
      if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `- ${line}\n`);
    },
  );
}
