import { expect, test } from "vite-plus/test";
import {
  comment,
  conditions,
  mayMerge,
  openPullRequests,
  type PullRequest,
  run,
} from "./autoMerge.ts";
import { type Ask, get, words } from "./issues.ts";

const codex = (head: string, open = false, status = "completed") => ({
  by: "chatgpt-codex-connector",
  body: `<!-- codex-review-state:v1 ${JSON.stringify({ code_review: { commit_sha: head, has_unresolved_findings: open, status } })} -->`,
});
const claude = (head: string, verdict = "Approve") => ({
  by: "claude",
  body: `Claude's review of ${head}: **${verdict}**\n\nNo blockers.`,
});
const checks = (result: string, app = "github-actions") => ({
  name: "checks",
  app,
  result,
  title: "",
});
const rabbit = (result: string, title: string) => ({
  name: "CodeRabbit",
  app: "coderabbitai",
  result,
  title,
});
const thread = (by: string, body = "", outdated = false) => ({ by, body, outdated });

/** A pull request that may be merged, apart from what is given. */
const pull = (other: Partial<PullRequest> = {}): PullRequest => ({
  number: 7,
  head: "new",
  draft: false,
  foreign: false,
  labels: [],
  commits: ["old", "new"],
  files: ["src/App.tsx"],
  cut: false,
  changesRequested: false,
  current: true,
  checks: [checks("SUCCESS")],
  comments: [claude("new"), codex("new")],
  threads: [],
  ...other,
});
const may = (other: Partial<PullRequest>) => mayMerge(conditions(pull(other), [pull(other)]));

test.each<[string, Partial<PullRequest>]>([
  ["everything passed", {}],
  ["CodeRabbit hasn't answered", { checks: [checks("SUCCESS"), rabbit("", "")] }],
  ["CodeRabbit skipped it", { checks: [checks("SUCCESS"), rabbit("NEUTRAL", "Review skipped")] }],
  [
    "CodeRabbit is at its limit",
    { checks: [checks("SUCCESS"), rabbit("FAILURE", "Review rate limited")] },
  ],
  [
    "CodeRabbit has a small remark",
    { threads: [thread("coderabbitai", "**<img> Minor** · **X**")] },
  ],
  [
    "CodeRabbit's serious remark is about older code",
    { threads: [thread("coderabbitai", "**<img> Major** · **X**", true)] },
  ],
  [
    "Claude approved after an earlier refusal",
    { comments: [claude("old", "Request changes"), claude("new"), codex("new")] },
  ],
])("it merges when %s", (_, other) => {
  expect(may(other)).toBe(true);
});

test.each<[string, Partial<PullRequest>]>([
  ["it is a draft", { draft: true }],
  ["it is held", { labels: ["hold"] }],
  ["it comes from a fork", { foreign: true }],
  ["it isn't up to date", { current: false }],
  ["it changes a workflow", { files: [".github/workflows/ci.yml"] }],
  ["not all of it was read", { cut: true }],
  ["a person requested changes", { changesRequested: true }],
  ["the tests are still running", { checks: [checks("")] }],
  ["there are no tests", { checks: [] }],
  ["the tests failed", { checks: [checks("FAILURE")] }],
  ["one of two runs of the tests failed", { checks: [checks("SUCCESS"), checks("FAILURE")] }],
  ["only another app says that the tests passed", { checks: [checks("SUCCESS", "other")] }],
  ["Claude reviewed only an older commit", { comments: [claude("old"), codex("new")] }],
  ["Claude requests changes", { comments: [claude("new", "Request changes"), codex("new")] }],
  ["Claude can't tell", { comments: [claude("new", "Can't tell yet"), codex("new")] }],
  ["somebody else writes like Claude", { comments: [{ ...claude("new"), by: "x" }, codex("new")] }],
  ["Codex reviewed only an older commit", { comments: [claude("new"), codex("old")] }],
  ["Codex is still reading", { comments: [claude("new"), codex("new", false, "in_progress")] }],
  ["Codex has an open finding", { comments: [claude("new"), codex("new", true)] }],
  [
    "Codex left something unreadable",
    {
      comments: [claude("new"), { ...codex("new"), body: "<!-- codex-review-state:v1 {oops} -->" }],
    },
  ],
  ["an older finding of Codex is open", { threads: [thread("chatgpt-codex-connector")] }],
  ["a thread of a person is open", { threads: [thread("owner")] }],
  [
    "CodeRabbit has flagged something serious",
    { threads: [thread("coderabbitai", "**<img> Critical** · **X**")] },
  ],
  [
    "CodeRabbit's review failed",
    { checks: [checks("SUCCESS"), rabbit("FAILURE", "Changes requested")] },
  ],
])("it doesn't merge when %s", (_, other) => {
  expect(may(other)).toBe(false);
});

test("a pull request waits for those that it stands on", () => {
  const below = pull({ number: 6, head: "old", commits: ["old"] });
  expect(conditions(pull(), [below, pull()])).toContainEqual({
    state: "waits",
    words: "It stands on #6.",
  });
  expect(mayMerge(conditions(below, [below, pull()]))).toBe(false);
});

/** GitHub, which keeps what is written, and takes a pull request away when main reaches it. */
function project(...pulls: PullRequest[]) {
  const written: { path: string; method: string; body: string }[] = [];
  const comments: Record<string, unknown[]> = {};
  let open = pulls;
  const ask: Ask = (path, change) => {
    if (change) {
      written.push({ path, ...change });
      const body: unknown = JSON.parse(change.body);
      if (path === "git/refs/heads/main") {
        open = open.filter(({ head }) => head !== get(body, "sha"));
      }
      const issue = /^issues\/(\d+)\/comments$/.exec(path)?.[1];
      if (issue !== undefined) {
        comments[issue] = [
          { id: 1, user: { login: "github-actions[bot]" }, body: get(body, "body") },
        ];
      }
      return Promise.resolve({});
    }
    if (path === "git/ref/heads/main") return Promise.resolve({ object: { sha: "main" } });
    return Promise.resolve(comments[/^issues\/(\d+)\//.exec(path)?.[1] ?? ""] ?? []);
  };
  return { ask, read: () => Promise.resolve(open), written };
}
const quiet = () => undefined;

test("without being switched on it merges nothing, and says once what it would do", async () => {
  const { ask, read, written } = project(pull());
  await run(ask, read, undefined, quiet);
  await run(ask, read, undefined, quiet);
  expect(written).toMatchObject([{ path: "issues/7/comments", method: "POST" }]);
  expect(written[0]?.body).toContain("This would be merged now.");
});

test("switched on, it moves main forward without force, once for each of a stack", async () => {
  const { ask, read, written } = project(
    pull({ number: 6, head: "old", commits: ["old"], comments: [claude("old"), codex("old")] }),
    pull(),
    pull({ number: 8, head: "vague", commits: ["vague"] }),
  );
  await run(ask, read, 6, quiet);
  const merges = written.filter(({ path }) => path === "git/refs/heads/main");
  expect(merges.map(({ body }): unknown => JSON.parse(body))).toEqual([
    { sha: "old", force: false },
    { sha: "new", force: false },
  ]);
  // Main is then tested and published once, from where it was.
  expect(written.filter(({ path }) => path.startsWith("actions/"))).toMatchObject([
    {
      path: "actions/workflows/ci.yml/dispatches",
      body: JSON.stringify({ ref: "main", inputs: { before: "main" } }),
    },
  ]);
});

test("when something fails after a merge, main is tested and published all the same", async () => {
  const { ask, read, written } = project(pull());
  let reads = 0;
  const breaks = () => (reads++ === 0 ? read() : Promise.reject(new Error("503")));
  await expect(run(ask, breaks, 1, quiet)).rejects.toThrow("503");
  expect(written.at(-1)?.path).toBe("actions/workflows/ci.yml/dispatches");
});

test("pull requests from before it was switched on are left alone", async () => {
  const { ask, read, written } = project(pull());
  await run(ask, read, 8, quiet);
  expect(written.filter(({ path }) => path.startsWith("git/"))).toEqual([]);
});

test("when main has moved meanwhile, nothing is merged", async () => {
  const { ask, read, written } = project(pull());
  const refuses: Ask = (path, change) =>
    path === "git/refs/heads/main" ? Promise.reject(new Error("422")) : ask(path, change);
  await expect(run(refuses, read, 1, quiet)).rejects.toThrow("422");
  expect(written.filter(({ path }) => path.startsWith("actions/"))).toEqual([]);
});

test("the pull requests come from every page", async () => {
  const page = (number: number, endCursor: string | null) => ({
    nodes: [{ number, headRefOid: `head${number}` }],
    pageInfo: { hasNextPage: endCursor !== null, endCursor },
  });
  const found = await openPullRequests(
    () => Promise.resolve({ status: "ahead" }),
    (_, after) => {
      const pulls = after === "here" ? page(2, null) : page(1, "here");
      return Promise.resolve({ data: { repository: { pullRequests: pulls } } });
    },
  );
  expect(found.map(({ number }) => number)).toEqual([1, 2]);
});

test("the comment names what is missing", () => {
  const text = comment(conditions(pull({ checks: [checks("")] }), []), true);
  expect(text).toContain("- … Waits: The tests haven't finished.");
  expect(text).toContain("- ✓ Met: Claude approves the newest commit.");
});

test("a pull request is read from GitHub's answer", async () => {
  const nodes = (...all: unknown[]) => ({ nodes: all, pageInfo: { hasNextPage: false } });
  const node = {
    number: 7,
    headRefOid: "new",
    baseRefName: "main",
    isDraft: false,
    isCrossRepository: false,
    reviewDecision: null,
    labels: nodes({ name: "bug" }),
    files: nodes({ path: "src/App.tsx" }),
    reviewThreads: nodes(
      { isResolved: true, isOutdated: false, comments: nodes() },
      {
        isResolved: false,
        isOutdated: false,
        comments: nodes({ author: { login: "coderabbitai" }, body: "Minor**" }),
      },
    ),
    comments: nodes(
      { author: { login: "claude", __typename: "Bot" }, body: claude("new").body },
      { author: { login: "claude", __typename: "User" }, body: "not the app" },
      { author: { login: "chatgpt-codex-connector", __typename: "Bot" }, body: codex("new").body },
    ),
    commits: { totalCount: 1, nodes: [{ commit: { oid: "new" } }] },
    head: nodes({
      commit: {
        statusCheckRollup: {
          contexts: nodes({
            name: "checks",
            title: null,
            conclusion: "SUCCESS",
            checkSuite: { app: { slug: "github-actions" } },
          }),
        },
      },
    }),
  };
  const read = (status: string) =>
    openPullRequests(
      (path) => Promise.resolve(path === "compare/main...new" ? { status } : undefined),
      () => Promise.resolve({ data: { repository: { pullRequests: { nodes: [node] } } } }),
    );
  const [found] = await read("ahead");
  expect(found).toEqual(
    pull({
      labels: ["bug"],
      commits: ["new"],
      checks: [checks("SUCCESS")],
      threads: [thread("coderabbitai", "Minor**")],
    }),
  );
  expect(await read("diverged")).toMatchObject([{ current: false }]);
  // Merged a moment ago.
  expect(await read("identical")).toEqual([]);
});

test("words of the comment that change make a new one", () => {
  const mark = (all: Parameters<typeof comment>[0]) => words(comment(all, false).split("\n")[0]);
  const all = conditions(pull(), []);
  expect(mark(all)).toBe(mark(all));
  expect(mark(all)).not.toBe(mark(conditions(pull({ draft: true }), [])));
});
