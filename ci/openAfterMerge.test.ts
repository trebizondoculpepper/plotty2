import { expect, test } from "vite-plus/test";
import { type Ask, get, PartlyAnswered, type Query, words } from "./issues.ts";
import { leftOpen, report, tell } from "./openAfterMerge.ts";

const NOW = Date.parse("2026-12-30T12:00:00Z");
const nodes = (...all: unknown[]) => ({ nodes: all });

/** A ticket that a description closes. */
const closes = (state: string, ...closed: string[]) => ({
  number: 5,
  state,
  repository: { nameWithOwner: "owner/app" },
  timelineItems: nodes(...closed.map((createdAt) => ({ createdAt }))),
});
const merged = (other: Record<string, unknown> = {}) => ({
  number: 9,
  mergedAt: "2026-12-30T10:00:00Z",
  headRefName: "ticket-5-menu",
  baseRefName: "main",
  isCrossRepository: false,
  body: "Closes #5",
  closingIssuesReferences: nodes(),
  ...other,
});
const said = (body: string, authorAssociation = "OWNER") => ({ body, authorAssociation });
const claim = said("Claimed by `a` on branch `ticket-5-menu` with\n<!-- github-triage:claim:1 -->");

const ticket = (comments: unknown[] = [claim], other: Record<string, unknown> = {}) => ({
  state: "OPEN",
  stateReason: null,
  comments: { pageInfo: { hasNextPage: false }, nodes: comments },
  ...other,
});
const repository = (answer: unknown) => ({ data: { repository: answer } });

/** GitHub in GraphQL, with these pull requests and tickets. It keeps what it is asked for tickets. */
function answering(pulls: unknown[], tickets: unknown = { t5: ticket() }) {
  const asked: string[] = [];
  const query: Query = (text) => {
    if (text.includes("pullRequests(")) {
      return Promise.resolve(repository({ pullRequests: nodes(...pulls) }));
    }
    asked.push(text);
    return tickets instanceof Error
      ? Promise.reject(tickets)
      : Promise.resolve(repository(tickets));
  };
  return { query, asked };
}

const nothing: Ask = (path) => Promise.reject(new Error(`500 from ${path}`));
const look = async (pull: unknown, tickets?: unknown) =>
  leftOpen(nothing, answering([pull], tickets).query, "owner/app", NOW);

/** GitHub with the comments of a ticket, which keeps what is written to it. */
function project() {
  const all: unknown[] = [];
  const written: string[] = [];
  const ask: Ask = (path, change) => {
    if (change) {
      written.push(path);
      const body = words(get(JSON.parse(change.body), "body"));
      all.push({ id: 1, body, user: { login: "github-actions[bot]" }, author_association: "NONE" });
    }
    return Promise.resolve(all);
  };
  return { ask, written };
}

test("a ticket that GitHub should have closed is found", async () => {
  const pull = merged({ closingIssuesReferences: nodes(closes("OPEN", "2026-12-29T10:00:00Z")) });
  expect(await look(pull)).toMatchObject({ left: [{ issue: 5, pull: 9 }], missed: [] });
});

test("recent merges are found on every page, and older pages aren't asked for", async () => {
  const left = merged({ closingIssuesReferences: nodes(closes("OPEN")) });
  const page = (updatedAt: string, endCursor: string, pull = merged({ body: "" })) => ({
    nodes: [{ ...pull, updatedAt }],
    pageInfo: { hasNextPage: true, endCursor },
  });
  const pages: Record<string, unknown> = {
    first: page("2026-12-30T11:50:00Z", "second", merged({ headRefName: "other", body: "" })),
    second: page("2026-12-30T10:00:00Z", "third", left),
    third: page("2026-12-20T10:00:00Z", "fourth", merged({ mergedAt: "2026-12-20T10:00:00Z" })),
  };
  const asked: string[] = [];
  const query = (_: string, after = "first") => {
    asked.push(after);
    return Promise.resolve(repository({ pullRequests: pages[after] }));
  };
  const found = await leftOpen(nothing, query, "owner/app", NOW);
  expect(found).toMatchObject({ left: [{ issue: 5 }], missed: [] });
  expect(asked).toEqual(["first", "second", "third"]);
});

test("a ticket whose link was forgotten is found by its branch and its claim", async () => {
  const found = await look(merged({ body: "Adds a menu" }));
  expect(found).toMatchObject({ left: [{ issue: 5, pull: 9 }], missed: [] });
});

test.each<[string, unknown, unknown?]>([
  ["was closed", merged({ closingIssuesReferences: nodes(closes("CLOSED")) })],
  [
    "was opened again on purpose",
    merged({ closingIssuesReferences: nodes(closes("OPEN", "2026-12-30T10:00:01Z")) }),
  ],
  ["is only partly done", merged({ body: "Part of #5" })],
  ["is only mentioned", merged({ headRefName: "other", body: "See #5" })],
  ["has a branch of that name but no claim", merged(), { t5: ticket([]) }],
  ["was claimed by a stranger", merged(), { t5: ticket([said(claim.body, "NONE")]) }],
  [
    "was opened again, without a link",
    merged(),
    { t5: ticket([claim], { stateReason: "REOPENED" }) },
  ],
  ["was closed by hand, without a link", merged(), { t5: ticket([claim], { state: "CLOSED" }) }],
  ["had its merge a moment ago", merged({ mergedAt: "2026-12-30T11:55:00Z" })],
  ["had its merge long ago", merged({ mergedAt: "2026-12-20T10:00:00Z" })],
  ["was merged into another branch", merged({ baseRefName: "other" })],
  ["belongs to a fork's branch", merged({ isCrossRepository: true })],
])("nothing is said when a ticket %s", async (_, pull, tickets) => {
  expect(await look(pull, tickets)).toEqual({ left: [], missed: [] });
});

test("it is said once, however often this runs", async () => {
  const { ask, written } = project();
  const left = [{ issue: 5, pull: 9, why: "It says so." }];
  await tell(ask, left);
  await tell(ask, left);
  expect(written).toEqual(["issues/5/comments"]);
  // Another pull request for the same ticket is news.
  await tell(ask, [{ issue: 5, pull: 12, why: "It says so." }]);
  expect(written).toHaveLength(2);
});

/** What GitHub answers when it has a part of it. */
const partly = (answer: unknown, ...errors: unknown[]) =>
  new PartlyAnswered({ ...repository(answer), errors });
const two = [merged({ headRefName: "ticket-6-other", number: 10 }), merged()];
const lookAtTwo = (tickets: unknown, ask = nothing) =>
  leftOpen(ask, answering(two, tickets).query, "owner/app", NOW);

test("a ticket that doesn't exist hides nothing, and isn't missed", async () => {
  const error = { type: "NOT_FOUND", path: ["repository", "t6"], message: "No such issue." };
  const found = await lookAtTwo(partly({ t5: ticket(), t6: null }, error));
  expect(found).toMatchObject({ left: [{ issue: 5, pull: 9 }], missed: [] });
});

test.each<[string, unknown, string]>([
  [
    "GitHub gives an error for it",
    partly({ t5: ticket(), t6: null }, { path: ["repository", "t6"], message: "Timed out." }),
    "#6: Timed out.",
  ],
  ["GitHub says nothing about it", { t5: ticket() }, "#6: GitHub said nothing about it."],
  [
    "the rest of its comments can't be read",
    {
      t5: ticket(),
      t6: ticket([], { comments: { pageInfo: { hasNextPage: true }, nodes: [] } }),
    },
    "#6: 500 from issues/6/comments?per_page=100&page=1",
  ],
])("a ticket is missed when %s, and the others are still found", async (_, tickets, missed) => {
  const found = await lookAtTwo(tickets);
  expect(found).toMatchObject({ left: [{ issue: 5, pull: 9 }], missed: [missed] });
});

test("every ticket is missed when GitHub refuses the question", async () => {
  const { left, missed } = await lookAtTwo(new Error("403 from GitHub"));
  expect(left).toEqual([]);
  expect(missed).toEqual(["#6: 403 from GitHub", "#5: 403 from GitHub"]);
});

test("what the pages before a failing one hold is still found", async () => {
  const pull = merged({
    updatedAt: "2026-12-30T10:00:00Z",
    closingIssuesReferences: nodes(closes("OPEN")),
  });
  const query: Query = (_, after) =>
    after === undefined
      ? Promise.resolve(
          repository({
            pullRequests: { ...nodes(pull), pageInfo: { hasNextPage: true, endCursor: "second" } },
          }),
        )
      : Promise.reject(new Error("502 from GitHub"));
  expect(await leftOpen(nothing, query, "owner/app", NOW)).toMatchObject({
    left: [{ issue: 5 }],
    missed: ["A page of pull requests: 502 from GitHub"],
  });
});

test("the claim is found behind the first hundred comments", async () => {
  const comments = { pageInfo: { hasNextPage: true }, nodes: [] };
  const late: Ask = () =>
    Promise.resolve([{ id: 1, body: claim.body, author_association: "OWNER" }]);
  const { query } = answering([merged()], { t5: ticket([], { comments }) });
  expect(await leftOpen(late, query, "owner/app", NOW)).toMatchObject({ left: [{ issue: 5 }] });
});

test("many tickets are asked for in a few questions", async () => {
  const numbers = Array.from({ length: 120 }, (_, at) => at + 1);
  const pulls = numbers.map((number) => merged({ headRefName: `ticket-${number}-menu`, number }));
  const tickets = Object.fromEntries(numbers.map((number) => [`t${number}`, ticket([])]));
  const { query, asked } = answering(pulls, tickets);
  expect(await leftOpen(nothing, query, "owner/app", NOW)).toEqual({ left: [], missed: [] });
  expect(asked.map((text) => text.match(/issue\(number/g)?.length)).toEqual([50, 50, 20]);
});

test("a ticket that can't be told doesn't keep the others from it", async () => {
  const { ask, written } = project();
  const left = [6, 5].map((issue) => ({ issue, pull: 9, why: "It says so." }));
  const told = await tell(
    (path, change) => (path.startsWith("issues/6") ? nothing(path) : ask(path, change)),
    left,
  );
  expect(written).toEqual(["issues/5/comments"]);
  expect(told.said).toEqual(["#5: still open after #9. It says so."]);
  expect(told.missed).toHaveLength(1);
});

test("“No ticket was left open” is said only when everything was looked at", () => {
  expect(report([], [])).toBe("No ticket was left open.");
  expect(report(["#5: still open"], [])).toBe("#5: still open");
  const partial = report(["#5: still open"], ["#6: Timed out."]);
  expect(partial).toMatch(/^#5: still open\nIncomplete.*\n#6: Timed out\.$/);
  expect(report([], ["#6: Timed out."])).not.toContain("No ticket was left open");
});
