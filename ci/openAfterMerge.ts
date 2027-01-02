import { pathToFileURL } from "node:url";
import {
  type Ask,
  at,
  type Comment,
  commentsOf,
  get,
  github,
  graphql,
  isTrusted,
  list,
  nodesOf,
  note,
  ownComment,
  PAGE,
  PartlyAnswered,
  pullRequests,
  type Query,
  setting,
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

/** How many tickets one question holds. */
const AT_ONCE = 50;

interface Left {
  issue: number;
  pull: number;
  why: string;
}

/** What was found, and what couldn't be looked at. With something in `missed` the rest may be more. */
interface Found {
  left: Left[];
  missed: string[];
}

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** The open tickets whose pull request was merged a while ago, and why each should be closed. */
export async function leftOpen(
  ask: Ask,
  query: Query,
  repository: string,
  now: number,
): Promise<Found> {
  const missed: string[] = [];
  const ageOf = (pull: unknown, date: string) => now - Date.parse(words(get(pull, date)));
  // A merge is a change too, so behind the first one that is unchanged for so long there is none.
  const isLast = (page: readonly unknown[]) =>
    page.some((pull) => ageOf(pull, "updatedAt") > RECENT);
  // The pages before one that fails are still worth looking at.
  const pages: Query = (text, after) =>
    query(text, after).catch((error: unknown) => {
      missed.push(`A page of pull requests: ${reason(error)}`);
      return { data: { repository: { pullRequests: { nodes: [] } } } };
    });
  const pulls = (await pullRequests(pages, QUERY, isLast)).filter((pull) => {
    const age = ageOf(pull, "mergedAt");
    return age >= SETTLING && age <= RECENT && get(pull, "baseRefName") === "main";
  });
  const closingOf = (pull: unknown) =>
    nodesOf(pull, "closingIssuesReferences").filter(
      (issue) => at(issue, "repository", "nameWithOwner") === repository,
    );
  const branches = pulls.flatMap((pull) => {
    const issue = ticketOf(pull);
    const isNamed = closingOf(pull).some((each) => Number(get(each, "number")) === issue);
    return issue === undefined || isNamed ? [] : [{ issue, pull }];
  });
  const tickets = await ticketsOf(ask, query, [...new Set(branches.map(({ issue }) => issue))]);
  missed.push(...tickets.missed);
  const named = pulls.flatMap((pull) =>
    closingOf(pull)
      .filter((issue) => get(issue, "state") === "OPEN")
      // One that was closed since the merge has been opened again on purpose.
      .filter((issue) => !nodesOf(issue, "timelineItems").some((event) => isAfter(event, pull)))
      .map((issue) => ({
        issue: Number(get(issue, "number")),
        pull: Number(get(pull, "number")),
        why: "Its description says that it closes this ticket.",
      })),
  );
  const forgotten = branches
    .filter(({ issue, pull }) =>
      isClaimed(tickets.found.get(issue), words(get(pull, "headRefName"))),
    )
    .map(({ issue, pull }) => ({
      issue,
      pull: Number(get(pull, "number")),
      why: "Its description doesn't say “Closes” or “Part of”, but the ticket was claimed for its branch.",
    }));
  return { left: [...named, ...forgotten], missed };
}

function isAfter(event: unknown, pull: unknown): boolean {
  return Date.parse(words(get(event, "createdAt"))) >= Date.parse(words(get(pull, "mergedAt")));
}

/** The ticket that a branch is called after, unless the description says that more is to come. */
function ticketOf(pull: unknown): number | undefined {
  const number = Number(/^ticket-(\d+)-/.exec(words(get(pull, "headRefName")))?.[1]);
  if (Number.isNaN(number) || get(pull, "isCrossRepository") !== false) return undefined;
  const isPart = new RegExp(`\\bpart of #${number}\\b`, "i").test(words(get(pull, "body")));
  return isPart ? undefined : number;
}

/** The comments of an open ticket. */
type Said = readonly Pick<Comment, "trusted" | "body">[];

/** A name alone proves nothing, so a claim in PDB has to name the same branch. */
function isClaimed(comments: Said | undefined, branch: string): boolean {
  return (comments ?? []).some(
    ({ trusted, body }) =>
      trusted &&
      body.startsWith("Claimed by `") &&
      body.includes(` on branch \`${branch}\` `) &&
      body.includes("<!-- github-triage:claim:"),
  );
}

/**
 * The comments of those tickets that are open, many tickets at a time: one question for each would
 * be more than GitHub takes at once. A ticket that doesn't exist is left out, and one that GitHub
 * didn't answer is missed.
 */
async function ticketsOf(ask: Ask, query: Query, numbers: readonly number[]) {
  const found = new Map<number, Said>();
  const missed: string[] = [];
  for (let from = 0; from < numbers.length; from += AT_ONCE) {
    const some = numbers.slice(from, from + AT_ONCE);
    // One after the other, as GitHub limits how much is asked at the same time.
    // oxlint-disable-next-line no-await-in-loop
    const answer = await query(ticketsQuery(some)).catch((error: unknown) => {
      if (error instanceof PartlyAnswered) return error.answer;
      return { errors: [{ message: reason(error) }] };
    });
    const errors = list(get(answer, "errors") ?? []);
    for (const number of some) {
      const ticket = at(answer, "data", "repository", `t${number}`);
      const mine = errors.filter((error) => concerns(error, number));
      if (mine.some((error) => get(error, "type") !== "NOT_FOUND")) {
        missed.push(`#${number}: ${mine.map((error) => words(get(error, "message"))).join(" ")}`);
      } else if (mine.length === 0 && typeof get(ticket, "state") !== "string") {
        missed.push(`#${number}: GitHub said nothing about it.`);
      } else if (get(ticket, "state") === "OPEN" && get(ticket, "stateReason") !== "REOPENED") {
        // One that was closed and opened again has a reason for being open.
        try {
          // oxlint-disable-next-line no-await-in-loop
          found.set(number, await saidOn(ask, number, get(ticket, "comments")));
        } catch (error) {
          missed.push(`#${number}: ${reason(error)}`);
        }
      }
    }
  }
  return { found, missed };
}

const ticketsQuery = (numbers: readonly number[]) => `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    ${numbers
      .map(
        (number) =>
          `t${number}: issue(number: ${number}) { state stateReason comments(first: ${PAGE}) { pageInfo { hasNextPage } nodes { authorAssociation body } } }`,
      )
      .join("\n    ")}
  }
}`;

/** Whether an error is about this ticket. One without a place is about all of them. */
function concerns(error: unknown, number: number): boolean {
  const place = get(error, "path");
  return !Array.isArray(place) || place.length < 2 || place[1] === `t${number}`;
}

async function saidOn(ask: Ask, number: number, comments: unknown): Promise<Said> {
  if (at(comments, "pageInfo", "hasNextPage") === true) return commentsOf(ask, number);
  return list(get(comments, "nodes")).map((each) => ({
    trusted: isTrusted(get(each, "authorAssociation")),
    body: words(get(each, "body")),
  }));
}

/** Says it on each ticket, once for each pull request, also when somebody has opened it again. */
export async function tell(ask: Ask, left: readonly Left[]) {
  const said: string[] = [];
  const missed: string[] = [];
  for (const { issue, pull, why } of left) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- GitHub asks for one comment after the other.
      said.push(await tellOne(ask, { issue, pull, why }));
    } catch (error) {
      missed.push(`#${issue}, still open after #${pull}, wasn't told: ${reason(error)}`);
    }
  }
  return { said, missed };
}

async function tellOne(ask: Ask, { issue, pull, why }: Left): Promise<string> {
  const name = `open-after-merge-${pull}`;
  if (ownComment(await commentsOf(ask, issue), name)) return `#${issue}: said before.`;
  const text = [
    note(name, "1"),
    `**For the designer: this ticket is still open, and #${pull} was merged.** ${why}`,
    "If the ticket is done, close it. If something is missing, say here what it is, and it stays open. This is said only once.",
  ].join("\n\n");
  await writeComment(ask, issue, name, text);
  return `#${issue}: still open after #${pull}. ${why}`;
}

/** What the log says. "No ticket was left open" only when everything was looked at. */
export function report(said: readonly string[], missed: readonly string[]): string {
  if (missed.length === 0) return said.length === 0 ? "No ticket was left open." : said.join("\n");
  return [...said, "Incomplete: there may be more. This couldn't be looked at:", ...missed].join(
    "\n",
  );
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ask = github();
  const { left, missed } = await leftOpen(ask, graphql, setting("GITHUB_REPOSITORY"), Date.now());
  const told =
    process.argv[2] === "look"
      ? { said: left.map((each) => JSON.stringify(each)), missed: [] }
      : await tell(ask, left);
  const all = [...missed, ...told.missed];
  console.log(report(told.said, all));
  if (all.length > 0) process.exitCode = 1;
}
