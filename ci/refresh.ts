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
 * Brings a pull request up to date after the one that it stands on was merged, when main has moved
 * on in another way too. It uses GitHub's own "Update branch", which adds a merge and replaces
 * nothing, and only for the very commit that was looked at. A conflict is left to its author.
 */

/** How long a stack is left to its author after a merge, in milliseconds. It is often moved by hand. */
const PATIENCE = 30 * 60 * 1000;
/** How often to look for the new commit, which GitHub makes a moment later. */
const TRIES = 10;
const NAME = "refresh";

const QUERY = `query($owner: String!, $name: String!, $after: String) {
  repository(owner: $owner, name: $name) {
    pullRequests(states: OPEN, first: 100, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number headRefOid headRefName baseRefName isDraft isCrossRepository body
        labels(first: 50) { nodes { name } }
      }
    }
  }
}`;

interface Stale {
  number: number;
  head: string;
  branch: string;
  resume?: string;
}

/** The numbers after "This stands on" in a description. */
export function standsOn(body: string): number[] {
  const [, below = ""] = /\bstands on ((?:#\d+(?:, | and )?)+)/i.exec(body) ?? [];
  return [...below.matchAll(/#(\d+)/g)].map((match) => Number(match[1]));
}

/** The pull requests that stood on others which are all merged, and that lack something of main. */
export async function stale(ask: Ask, query: Query, now: number): Promise<Stale[]> {
  const open = await pullRequests(query, QUERY);
  const found = await Promise.all(
    open.map(async (pull) => {
      const below = standsOn(words(get(pull, "body")));
      const held = nodesOf(pull, "labels").some((label) => get(label, "name") === "hold");
      if (
        below.length === 0 ||
        held ||
        get(pull, "isDraft") !== false ||
        get(pull, "isCrossRepository") !== false ||
        get(pull, "baseRefName") !== "main"
      ) {
        return undefined;
      }
      const merges = await Promise.all(
        // A number that isn't a pull request was never merged.
        below.map((number) => ask(`pulls/${number}`).catch(() => undefined)),
      );
      const all = merges.map((merge) => Date.parse(words(get(merge, "merged_at"))));
      // Without a date it isn't merged, and then nothing is later than it.
      if (!all.every((merged) => now - merged >= PATIENCE)) return undefined;
      const head = words(get(pull, "headRefOid"));
      const status = get(await ask(`compare/main...${head}`), "status");
      if (status === "ahead") {
        const number = Number(get(pull, "number"));
        const pending = ownComment(await commentsOf(ask, number), NAME)?.note;
        if (pending?.startsWith("waiting:")) {
          const resume = pending.slice("waiting:".length);
          const commit = await ask(`commits/${head}`);
          const parents = get(commit, "parents");
          if (Array.isArray(parents) && parents.length === 2 && get(parents[0], "sha") === resume)
            return { number, head, branch: words(get(pull, "headRefName")), resume };
        }
      }
      if (status !== "diverged") return undefined;
      return { number: Number(get(pull, "number")), head, branch: words(get(pull, "headRefName")) };
    }),
  );
  return found.filter((pull) => pull !== undefined);
}

/** Brings one up to date and starts its tests and its review, or asks its author to do it. */
export async function refresh(
  ask: Ask,
  { number, head, branch, resume }: Stale,
  wait: () => Promise<unknown>,
): Promise<string> {
  if (resume) {
    if ((await headOf(ask, number)) !== head) return `#${number} has a newer commit.`;
    const result = await dispatch(ask, number, branch, resume, head, wait);
    await writeComment(ask, number, NAME, note(NAME, "done") + "\nTests and reviews started.");
    return result;
  }
  try {
    await ask(`pulls/${number}/update-branch`, {
      method: "PUT",
      body: JSON.stringify({ expected_head_sha: head }),
    });
  } catch (error) {
    const newest = await headOf(ask, number);
    if (newest !== head) return `#${number} has a newer commit, so it is left alone.`;
    if (!(error instanceof Error && /^(409|422)\b/.test(error.message))) throw error;
    const old = ownComment(await commentsOf(ask, number), NAME);
    if (old?.note === head) return `#${number} still has to be brought up to date by hand.`;
    const text = `**For the implementer: this has to be brought up to date with \`main\` by hand.** What it stood on is merged, and \`main\` has moved on. GitHub couldn't join the two by itself, such as because of a conflict, or because a workflow changed.`;
    await writeComment(ask, number, NAME, `${note(NAME, head)}\n${text}`);
    return `#${number} can't be brought up to date by itself: ${String(error)}`;
  }
  let newest = head;
  try {
    for (let tries = 0; newest === head && tries < TRIES; tries++) {
      await wait();
      newest = await headOf(ask, number);
    }
    if (newest === head) throw new Error(`#${number} got no new commit`);
  } catch (error) {
    await writeComment(
      ask,
      number,
      NAME,
      note(NAME, "waiting:" + head) +
        "\nWaiting for the branch update. The next scan will start checks on its merge commit.",
    );
    throw error;
  }
  return dispatch(ask, number, branch, head, newest, wait);
}

async function dispatch(
  ask: Ask,
  number: number,
  branch: string,
  head: string,
  newest: string,
  wait: () => Promise<unknown>,
) {
  // GitHub starts nothing for what a workflow pushes. Each of these takes the newest commit itself.
  const start = (workflow: string, ref: string, inputs: Record<string, string>) =>
    ask(`actions/workflows/${workflow}/dispatches`, {
      method: "POST",
      body: JSON.stringify({ ref, inputs }),
    });
  // A later run finds the branch up to date and does nothing, so none of these may be forgotten.
  const missing = [
    await started("the tests", wait, () => start("ci.yml", branch, { before: head })),
    await started("Claude's review", wait, () =>
      start("review-refresh.yml", "main", { pull: String(number), commit: newest }),
    ),
    await started("Codex's review", wait, () =>
      ask(`issues/${number}/comments`, {
        method: "POST",
        body: JSON.stringify({
          body: `@codex review\n\n_Brought up to date with \`main\`, so ${newest} needs its own tests and reviews._`,
        }),
      }),
    ),
  ].filter((what) => what !== undefined);
  if (missing.length === 0) {
    return `#${number} is up to date, and ${newest} is being tested and reviewed.`;
  }
  const text = `**For the implementer: start ${missing.join(" and ")} of ${newest} by hand.** This was brought up to date with \`main\`, and GitHub then refused to start that.`;
  await writeComment(ask, number, NAME, `${note(NAME, newest)}\n${text}`);
  throw new Error(`#${number} is up to date, but ${missing.join(" and ")} didn't start`);
}

/** Tries something a few times. Returns its name if it never worked. */
async function started(
  what: string,
  wait: () => Promise<unknown>,
  start: () => Promise<unknown>,
  tries = 3,
): Promise<string | undefined> {
  try {
    await start();
    return undefined;
  } catch {
    if (tries === 1) return what;
    await wait();
    return started(what, wait, start, tries - 1);
  }
}

async function headOf(ask: Ask, number: number): Promise<string> {
  return words(at(await ask(`pulls/${number}`), "head", "sha"));
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ask = github();
  const found = await stale(ask, graphql, Date.now());
  if (found.length === 0) console.log("Nothing has to be brought up to date.");
  const wait = () => new Promise((resolve) => setTimeout(resolve, 3000));
  const said =
    process.argv[2] === "look"
      ? found.map((pull) => JSON.stringify(pull))
      : await Promise.all(
          found.map((pull) =>
            refresh(ask, pull, wait).catch((error: unknown) => {
              // The others go on, and the run says that it failed.
              process.exitCode = 1;
              return String(error);
            }),
          ),
        );
  for (const line of said) console.log(line);
}
