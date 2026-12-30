import { expect, test } from "vite-plus/test";
import { type Ask, get, words } from "./issues.ts";
import { leftOpen, tell } from "./openAfterMerge.ts";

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
const said = (body: string, author_association = "OWNER", login = "owner") => ({
  id: 1,
  body,
  user: { login },
  author_association,
});
const claim = said("Claimed by `a` on branch `ticket-5-menu` with\n<!-- github-triage:claim:1 -->");

/** GitHub with ticket 5 and its comments, which keeps what is written to it. */
function project(comments: unknown[] = [claim], issue: Record<string, unknown> = {}) {
  const all = [...comments];
  const written: string[] = [];
  const ask: Ask = (path, change) => {
    if (change) {
      written.push(path);
      const body = words(get(JSON.parse(change.body), "body"));
      all.push(said(body, "NONE", "github-actions[bot]"));
    }
    return Promise.resolve(path === "issues/5" ? { state: "open", ...issue } : all);
  };
  return { ask, written };
}
const look = (pull: unknown, { ask } = project()) =>
  leftOpen(
    ask,
    () => Promise.resolve({ data: { repository: { pullRequests: nodes(pull) } } }),
    "owner/app",
    NOW,
  );

test("a ticket that GitHub should have closed is found", async () => {
  const pull = merged({ closingIssuesReferences: nodes(closes("OPEN", "2026-12-29T10:00:00Z")) });
  expect(await look(pull)).toMatchObject([{ issue: 5, pull: 9 }]);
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
    return Promise.resolve({ data: { repository: { pullRequests: pages[after] } } });
  };
  expect(await leftOpen(project().ask, query, "owner/app", NOW)).toMatchObject([{ issue: 5 }]);
  expect(asked).toEqual(["first", "second", "third"]);
});

test("a ticket whose link was forgotten is found by its branch and its claim", async () => {
  expect(await look(merged({ body: "Adds a menu" }))).toMatchObject([{ issue: 5, pull: 9 }]);
});

test.each<[string, unknown, ReturnType<typeof project>?]>([
  ["was closed", merged({ closingIssuesReferences: nodes(closes("CLOSED")) })],
  [
    "was opened again on purpose",
    merged({ closingIssuesReferences: nodes(closes("OPEN", "2026-12-30T10:00:01Z")) }),
  ],
  ["is only partly done", merged({ body: "Part of #5" })],
  ["is only mentioned", merged({ headRefName: "other", body: "See #5" })],
  ["has a branch of that name but no claim", merged(), project([])],
  ["was claimed by a stranger", merged(), project([{ ...claim, author_association: "NONE" }])],
  ["was opened again, without a link", merged(), project([claim], { state_reason: "reopened" })],
  ["was closed by hand, without a link", merged(), project([claim], { state: "closed" })],
  ["had its merge a moment ago", merged({ mergedAt: "2026-12-30T11:55:00Z" })],
  ["had its merge long ago", merged({ mergedAt: "2026-12-20T10:00:00Z" })],
  ["was merged into another branch", merged({ baseRefName: "other" })],
  ["belongs to a fork's branch", merged({ isCrossRepository: true })],
])("nothing is said when a ticket %s", async (_, pull, github) => {
  expect(await look(pull, github)).toEqual([]);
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

test("a missing ticket inferred from a branch does not hide the others", async () => {
  const { ask } = project();
  const result = await leftOpen(
    (path, change) =>
      path === "issues/6" ? Promise.reject(new Error("404 from GitHub")) : ask(path, change),
    () =>
      Promise.resolve({
        data: {
          repository: {
            pullRequests: nodes(merged({ headRefName: "ticket-6-missing", number: 10 }), merged()),
          },
        },
      }),
    "owner/app",
    NOW,
  );
  expect(result).toMatchObject([{ issue: 5, pull: 9 }]);
});
