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
 * Tells the designer about tickets that are still open although their pull request was merged.
 * GitHub closes a ticket itself when a description says "Closes #N", so this finds only what went
 * wrong there. It closes nothing.
 */

/** How long after a merge GitHub may still be closing tickets, in milliseconds. */
const SETTLING = 10 * 60 * 1000;
/** Merges from before this are not looked at. Long enough for a weekend without any run. */
const RECENT = 3 * 24 * 60 * 60 * 1000;

const QUERY = `query($owner: String!, $name: String!, $after: String) {
  repository(owner: $owner, name: $name) {
    pullRequests(states: MERGED, first: 100, after: $after, orderBy: { field: UPDATED_AT, direction: DESC }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number mergedAt updatedAt headRefName baseRefName isCrossRepository body
        closingIssuesReferences(first: 50) {
          nodes {
            number state repository { nameWithOwner }
            timelineItems(last: 50, itemTypes: [CLOSED_EVENT]) {
              nodes { ... on ClosedEvent { createdAt } }
            }
          }
        }
      }
    }
  }
}`;

interface Left {
  issue: number;
  pull: number;
  why: string;
}

/** The open tickets whose pull request was merged a while ago, and why each should be closed. */
export async function leftOpen(
  ask: Ask,
  query: Query,
  repository: string,
  now: number,
): Promise<Left[]> {
  const ageOf = (pull: unknown, date: string) => now - Date.parse(words(get(pull, date)));
  // A merge is a change too, so behind the first one that is unchanged for so long there is none.
  const isLast = (page: readonly unknown[]) =>
    page.some((pull) => ageOf(pull, "updatedAt") > RECENT);
  const pulls = (await pullRequests(query, QUERY, isLast)).filter((pull) => {
    const age = ageOf(pull, "mergedAt");
    return age >= SETTLING && age <= RECENT && get(pull, "baseRefName") === "main";
  });
  const found = await Promise.all(
    pulls.map(async (pull): Promise<Left[]> => {
      const number = Number(get(pull, "number"));
      const closing = nodesOf(pull, "closingIssuesReferences").filter(
        (issue) => at(issue, "repository", "nameWithOwner") === repository,
      );
      const named = closing
        .filter((issue) => get(issue, "state") === "OPEN")
        // One that was closed since the merge has been opened again on purpose.
        .filter((issue) => !nodesOf(issue, "timelineItems").some((event) => isAfter(event, pull)))
        .map((issue) => ({
          issue: Number(get(issue, "number")),
          pull: number,
          why: "Its description says that it closes this ticket.",
        }));
      const forgotten = await claimedFor(ask, pull);
      return forgotten === undefined ||
        closing.some((issue) => Number(get(issue, "number")) === forgotten)
        ? named
        : [
            ...named,
            {
              issue: forgotten,
              pull: number,
              why: "Its description doesn't say “Closes” or “Part of”, but the ticket was claimed for its branch.",
            },
          ];
    }),
  );
  return found.flat();
}

function isAfter(event: unknown, pull: unknown): boolean {
  return Date.parse(words(get(event, "createdAt"))) >= Date.parse(words(get(pull, "mergedAt")));
}

/**
 * The open ticket that a branch was made for, if its description forgot to say so. A name alone
 * proves nothing, so a claim in PDB has to name the same branch.
 */
async function claimedFor(ask: Ask, pull: unknown): Promise<number | undefined> {
  const branch = words(get(pull, "headRefName"));
  const number = Number(/^ticket-(\d+)-/.exec(branch)?.[1]);
  if (Number.isNaN(number) || get(pull, "isCrossRepository") !== false) return undefined;
  if (new RegExp(`\\bpart of #${number}\\b`, "i").test(words(get(pull, "body")))) return undefined;
  const issue = await ask(`issues/${number}`).catch((error: unknown) => {
    if (error instanceof Error && /^(404|410)\b/.test(error.message)) return undefined;
    throw error;
  });
  // One that was closed and opened again has a reason for being open.
  if (get(issue, "state") !== "open" || get(issue, "state_reason") === "reopened") return undefined;
  const claimed = (await commentsOf(ask, number)).some(
    ({ trusted, body }) =>
      trusted &&
      body.startsWith("Claimed by `") &&
      body.includes(` on branch \`${branch}\` `) &&
      body.includes("<!-- github-triage:claim:"),
  );
  return claimed ? number : undefined;
}

/** Says it on each ticket, once for each pull request, also when somebody has opened it again. */
export async function tell(ask: Ask, left: readonly Left[]): Promise<string[]> {
  return Promise.all(
    left.map(async ({ issue, pull, why }) => {
      const name = `open-after-merge-${pull}`;
      if (ownComment(await commentsOf(ask, issue), name)) return `#${issue}: said before.`;
      const text = [
        note(name, "1"),
        `**For the designer: this ticket is still open, and #${pull} was merged.** ${why}`,
        "If the ticket is done, close it. If something is missing, say here what it is, and it stays open. This is said only once.",
      ].join("\n\n");
      await writeComment(ask, issue, name, text);
      return `#${issue}: still open after #${pull}. ${why}`;
    }),
  );
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ask = github();
  const left = await leftOpen(ask, graphql, process.env.GITHUB_REPOSITORY ?? "", Date.now());
  const said =
    process.argv[2] === "look" ? left.map((each) => JSON.stringify(each)) : await tell(ask, left);
  console.log(said.length === 0 ? "No ticket was left open." : said.join("\n"));
}
