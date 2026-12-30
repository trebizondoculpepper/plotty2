import { expect, test } from "vite-plus/test";
import { type Ask, get, words } from "./issues.ts";
import {
  type Assessment,
  comment,
  discussion,
  fingerprint,
  prepare,
  readAssessments,
  tell,
} from "./questionReplies.ts";

/** A comment as GitHub gives it. */
const said = (
  id: number,
  body: string,
  login = "owner",
  association = login === "owner" ? "OWNER" : "NONE",
) => ({ id, body, user: { login }, author_association: association });

const asks = (id: number, ...questions: string[]) =>
  said(
    id,
    `**Why:** It matters.\n\n${questions.map((text, index) => `${index + 1}. ${text}`).join("\n")}\n\n<!-- github-triage:needs-human:abc v2 {"v":2} -->\n\n<!-- github-triage:write:1 -->`,
  );
const resolves = (id: number, question: number) =>
  said(
    id,
    `Resolved.\n\n<!-- github-triage:question-resolution v1 {"v":1,"op":"resolve","questionCommentId":"${question}"} -->`,
  );
const own = (id: number, body: string) => said(id, body, "github-actions[bot]");

/** An issue with some comments, which keeps what is written to it. */
function project(...comments: ReturnType<typeof said>[]) {
  const written: { path: string; method: string; body: string }[] = [];
  const pages: Record<string, unknown> = {
    "issues/5": { number: 5, title: "Menus", body: "Add one." },
    "issues/6": { number: 6, title: "Menus", pull_request: {} },
    "issues/5/comments?per_page=100&page=1": comments,
  };
  const ask: Ask = (path, change) => {
    if (change) written.push({ path, ...change });
    return path in pages || change
      ? Promise.resolve(pages[path] ?? {})
      : Promise.reject(new Error("404"));
  };
  return { ask, written };
}

const found = (...comments: ReturnType<typeof said>[]) =>
  discussion(
    comments.map(({ id, body, user, author_association }) => ({
      id,
      body,
      author: user.login,
      trusted: author_association === "OWNER",
    })),
  );
const yes: Assessment = {
  comment: 10,
  part: 1,
  state: "answered",
  summary: "Below.",
  evidence: [11],
};

test("open questions are read with their numbers, and replies without PDB's own notes", () => {
  const { questions, replies } = found(
    said(9, "Before the question"),
    asks(10, "Above or below?", "In which colour?"),
    said(11, "Below."),
    said(12, "Claimed. <!-- github-triage:claim -->"),
    said(13, "Above!", "stranger"),
    own(14, "Something"),
  );
  expect(questions).toMatchObject([{ comment: 10, parts: [1, 2] }]);
  expect(questions[0]?.text).not.toContain("github-triage");
  expect(replies).toEqual([{ comment: 11, author: "owner", text: "Below." }]);
});

test("a question that PDB has resolved is not open, and a stranger can't resolve one", () => {
  expect(found(asks(10, "One?"), asks(12, "Two?"), resolves(13, 10)).questions).toMatchObject([
    { comment: 12 },
  ]);
  const { body } = resolves(13, 10);
  expect(found(asks(10, "One?"), said(13, body, "stranger")).questions).toHaveLength(1);
});

test("Claude is asked only about a question with a reply, and only once", async () => {
  expect(await prepare(project().ask, 5)).toHaveProperty("skipped");
  expect(await prepare(project(asks(10, "One?")).ask, 5)).toHaveProperty("skipped");
  expect(await prepare(project().ask, 6)).toHaveProperty("skipped");

  const talk = [asks(10, "One?"), said(11, "Below.")];
  const { ask, written } = project(...talk);
  const ready = await prepare(ask, 5);
  expect(ready).toHaveProperty("about", expect.stringContaining("Below."));
  if (!("print" in ready)) throw new Error("skipped");
  await tell(ask, 5, ready.print, [yes]);
  expect(written).toMatchObject([{ path: "issues/5/comments", method: "POST" }]);

  const body = words(get(JSON.parse(written[0]?.body ?? ""), "body"));
  expect(await prepare(project(...talk, own(12, body)).ask, 5)).toHaveProperty("skipped");
});

test("one answer to two questions leaves the other open", () => {
  const talk = found(asks(10, "Above or below?", "In which colour?"), said(11, "Below."));
  const shown = comment(5, talk, [yes], "0abc");
  expect(shown).toContain(
    "**Answered:** [question 1](../issues/5#issuecomment-10). Below. See [reply 1](../issues/5#issuecomment-11).",
  );
  expect(shown).toContain("**Not answered:** [question 2]");
});

test("a later reply asks Claude again, and completes the answer", async () => {
  const asked = asks(10, "Which colour, and where?");
  const before = found(asked, said(11, "Red."));
  const partly = { ...yes, state: "partial" as const, summary: "Red. Where is open." };
  const old = own(12, comment(5, before, [partly], fingerprint(before)));
  expect(old.body).toContain("**Partly answered:**");
  const { ask, written } = project(asked, said(11, "Red."), old, said(13, "Below."));
  const ready = await prepare(ask, 5);
  if (!("print" in ready)) throw new Error("skipped");
  expect(ready).toHaveProperty("about", expect.stringContaining("Below."));
  await tell(ask, 5, ready.print, [{ ...yes, summary: "Red, below.", evidence: [11, 13] }]);
  expect(written).toMatchObject([{ path: "issues/comments/12", method: "PATCH" }]);
  expect(written[0]?.body).toContain("**Answered:**");
});

test("what a workflow wrote is never a reply, whatever GitHub calls its author", () => {
  const { replies } = found(asks(10, "One?"), said(11, "Yes", "github-actions[bot]", "OWNER"));
  expect(replies).toEqual([]);
});

test("a summary can't bring in a link", () => {
  const talk = found(asks(10, "One?"), said(11, "Below."));
  const summary = "Below, see [the rules](https://example.com/a) or https://www.example.com/b.";
  const shown = comment(5, talk, [{ ...yes, summary }], "0abc");
  expect(shown).toContain("Below, see the rules or example.com/b.");
});

test("an answer that is taken back is open again, without asking Claude", async () => {
  const before = found(asks(10, "One?"), said(11, "Below."));
  const old = own(12, comment(5, before, [yes], fingerprint(before)));
  const { ask, written } = project(asks(10, "One?"), old);
  const ready = await prepare(ask, 5);
  expect(ready).not.toHaveProperty("about");
  if (!("print" in ready)) throw new Error("skipped");
  await tell(ask, 5, ready.print, []);
  expect(written).toMatchObject([{ path: "issues/comments/12", method: "PATCH" }]);
  expect(written[0]?.body).toContain("**Not answered:**");
});

test("when PDB resolves the last question, the comment says so", async () => {
  const { ask, written } = project(
    asks(10, "One?"),
    said(11, "Below."),
    own(12, "<!-- question-replies:0abc -->"),
    resolves(13, 10),
  );
  const ready = await prepare(ask, 5);
  if (!("print" in ready)) throw new Error("skipped");
  await tell(ask, 5, ready.print, []);
  expect(written[0]?.body).toContain("No question is open here any more.");
});

test("what was said while Claude was reading makes its answer useless", async () => {
  const { ask, written } = project(asks(10, "One?"), said(11, "Below."), said(12, "No, above."));
  await tell(ask, 5, fingerprint(found(asks(10, "One?"), said(11, "Below."))), [yes]);
  expect(written).toEqual([]);
});

test.each([
  ["without evidence", [{ ...yes, evidence: [] }]],
  ["with a reply that isn't there", [{ ...yes, evidence: [99] }]],
  ["given twice and differently", [yes, { ...yes, state: "unresolved" as const }]],
])("an answer %s doesn't count", (_, assessments) => {
  const talk = found(asks(10, "One?"), said(11, "Below."));
  expect(comment(5, talk, assessments, "0abc")).toContain("**Not answered:**");
});

test("only an answer in the agreed shape is read", () => {
  expect(readAssessments(JSON.stringify({ assessments: [yes] }))).toEqual([yes]);
  expect(readAssessments(JSON.stringify({ assessments: [{}] }))?.[0]?.state).toBe("unresolved");
  expect(readAssessments("")).toBeUndefined();
  expect(readAssessments("{}")).toBeUndefined();
});
