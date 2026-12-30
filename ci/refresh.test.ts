import { expect, test } from "vite-plus/test";
import { type Ask, get, words } from "./issues.ts";
import { refresh, stale, standsOn } from "./refresh.ts";

const NOW = Date.parse("2026-12-30T12:00:00Z");
const node = (other: Record<string, unknown> = {}) => ({
  number: 9,
  headRefOid: "old",
  headRefName: "ticket-5-menu",
  baseRefName: "main",
  isDraft: false,
  isCrossRepository: false,
  body: "This stands on #8.\n\nCloses #5.",
  labels: { nodes: [] },
  ...other,
});
const look = (pull: unknown, merged: string | null = "2026-12-30T11:00:00Z", status = "diverged") =>
  stale(
    (path) =>
      Promise.resolve(
        path.includes("/comments")
          ? []
          : path === "compare/main...old"
            ? { status }
            : { merged_at: merged },
      ),
    () => Promise.resolve({ data: { repository: { pullRequests: { nodes: [pull] } } } }),
    NOW,
  );

test("what a pull request stands on is read from its description", () => {
  expect(standsOn("This stands on #8.")).toEqual([8]);
  expect(standsOn("It stands on #8, #9 and #10. See #11.")).toEqual([8, 9, 10]);
  expect(standsOn("Closes #5. See #8.")).toEqual([]);
});

test("one that stood on a merged one and lacks something of main is found", async () => {
  expect(await look(node())).toEqual([{ number: 9, head: "old", branch: "ticket-5-menu" }]);
});

test.each<[string, Parameters<typeof look>]>([
  ["a draft", [node({ isDraft: true })]],
  ["one that is held", [node({ labels: { nodes: [{ name: "hold" }] } })]],
  ["one from a fork", [node({ isCrossRepository: true })]],
  ["one into another branch", [node({ baseRefName: "other" })]],
  ["one that stands on nothing", [node({ body: "Closes #5." })]],
  ["one that stands on an open one", [node(), null]],
  ["one whose stack is just being moved", [node(), "2026-12-30T11:45:00Z"]],
  ["one that has all of main", [node(), "2026-12-30T11:00:00Z", "ahead"]],
])("%s is left alone", async (_, given) => {
  expect(await look(...given)).toEqual([]);
});

/** Pull request 9 on GitHub, which gets a new commit after a while, or refuses. */
function project({ refuses = false, head = "old" } = {}) {
  const sent: { path: string; body: unknown }[] = [];
  const comments: unknown[] = [];
  let looks = 0;
  const ask: Ask = (path, change) => {
    if (change) {
      const body: unknown = JSON.parse(change.body);
      if (path === "pulls/9/update-branch" && refuses) return Promise.reject(new Error("422"));
      sent.push({ path, body });
      if (path === "issues/9/comments") {
        comments.push({ id: 1, user: { login: "github-actions[bot]" }, body: get(body, "body") });
      }
      return Promise.resolve({});
    }
    if (path !== "pulls/9") return Promise.resolve(comments);
    looks++;
    return Promise.resolve({ head: { sha: refuses || looks < 3 ? head : "new" } });
  };
  return { ask, sent };
}
const pull = { number: 9, head: "old", branch: "ticket-5-menu" };
const wait = () => Promise.resolve();

test("the branch is updated at the commit that was looked at, then tested and reviewed", async () => {
  const { ask, sent } = project();
  await refresh(ask, pull, wait);
  expect(sent).toMatchObject([
    { path: "pulls/9/update-branch", body: { expected_head_sha: "old" } },
    {
      path: "actions/workflows/ci.yml/dispatches",
      body: { ref: "ticket-5-menu", inputs: { before: "old" } },
    },
    {
      path: "actions/workflows/review-refresh.yml/dispatches",
      body: { ref: "main", inputs: { pull: "9", commit: "new" } },
    },
    { path: "issues/9/comments" },
  ]);
  expect(words(get(sent[3]?.body, "body"))).toMatch(/^@codex review/);
});

test("what GitHub refuses to start for a moment is tried again", async () => {
  const { ask, sent } = project();
  let refusals = 2;
  const busy: Ask = (path, change) =>
    path.includes("ci.yml") && refusals-- > 0
      ? Promise.reject(new Error("503"))
      : ask(path, change);
  await refresh(busy, pull, wait);
  expect(sent.filter(({ path }) => path.includes("ci.yml"))).toHaveLength(1);
});

test("what never starts is told to the implementer, and the rest starts all the same", async () => {
  const { ask, sent } = project();
  const broken: Ask = (path, change) =>
    path.includes("ci.yml") ? Promise.reject(new Error("503")) : ask(path, change);
  await expect(refresh(broken, pull, wait)).rejects.toThrow("the tests didn't start");
  expect(sent.map(({ path }) => path)).toContain("actions/workflows/review-refresh.yml/dispatches");
  expect(words(get(sent.at(-1)?.body, "body"))).toContain("start the tests of new by hand");
});

test("a conflict is told to the implementer, once for each commit", async () => {
  const { ask, sent } = project({ refuses: true });
  await refresh(ask, pull, wait);
  await refresh(ask, pull, wait);
  expect(sent).toHaveLength(1);
  expect(words(get(sent[0]?.body, "body"))).toContain("by hand");
});

test("when somebody has pushed meanwhile, nothing is done or said", async () => {
  const { ask, sent } = project({ refuses: true, head: "theirs" });
  expect(await refresh(ask, pull, wait)).toContain("a newer commit");
  expect(sent).toEqual([]);
});

test("without a new commit nothing is tested under an old name", async () => {
  const { ask, sent } = project();
  const stuck: Ask = (path, change) =>
    path === "pulls/9" ? Promise.resolve({ head: { sha: "old" } }) : ask(path, change);
  await expect(refresh(stuck, pull, wait)).rejects.toThrow("no new commit");
  expect(sent.map(({ path }) => path)).toEqual(["pulls/9/update-branch", "issues/9/comments"]);
});

test("an accepted update survives a failed head read and the next run dispatches without another merge", async () => {
  const { ask, sent } = project();
  const broken: Ask = (path, change) =>
    path === "pulls/9" ? Promise.reject(new Error("503")) : ask(path, change);
  await expect(refresh(broken, pull, wait)).rejects.toThrow("503");
  const later: Ask = (path, change) => {
    if (path === "pulls/8") return Promise.resolve({ merged_at: "2026-12-30T11:00:00Z" });
    if (path.startsWith("compare/")) return Promise.resolve({ status: "ahead" });
    if (path === "commits/new")
      return Promise.resolve({ parents: [{ sha: "old" }, { sha: "main" }] });
    if (path === "pulls/9") return Promise.resolve({ head: { sha: "new" } });
    return ask(path, change);
  };
  const [pending] = await stale(
    later,
    () =>
      Promise.resolve({
        data: { repository: { pullRequests: { nodes: [node({ headRefOid: "new" })] } } },
      }),
    NOW,
  );
  if (!pending) throw new Error("Missing recovery");
  await refresh(later, pending, wait);
  expect(sent.filter(({ path }) => path.includes("update-branch"))).toHaveLength(1);
  expect(sent.filter(({ path }) => path.includes("dispatches"))).toHaveLength(2);
});

test("a description that names no pull request stops nothing else", async () => {
  const found = await stale(
    () => Promise.reject(new Error("404")),
    () => Promise.resolve({ data: { repository: { pullRequests: { nodes: [node()] } } } }),
    NOW,
  );
  expect(found).toEqual([]);
});
