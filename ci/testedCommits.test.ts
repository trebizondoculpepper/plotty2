import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { sortCommits } from "./testedCommits.ts";

const NOW = Date.parse("2026-12-30T14:00:00Z");
const push = {
  repository: "owner/app",
  commits: ["low", "top"],
  head: "top",
  branch: "ticket-1",
  now: NOW,
};

const link = "https://github.com/owner/app/actions/runs/7";
const job = (changes: object = {}) => ({ name: "build low", conclusion: "success", ...changes });
/** The four jobs that share the browser tests. */
const parts = [1, 2, 3, 4].map((part) => job({ name: `browser low ${part}/4` }));
/** The third of them ended in another way, or didn't run. */
const third = (...instead: ReturnType<typeof job>[]) => [
  job(),
  ...parts.toSpliced(2, 1, ...instead),
];
const run = (changes: object = {}) => ({
  id: 7,
  run_attempt: 1,
  conclusion: "success",
  head_sha: "other",
  html_url: link,
  head_repository: { full_name: "owner/app" },
  ...changes,
});

const RUNS =
  "actions/workflows/ci.yml/runs?created=%3E%3D2026-12-29T14%3A00%3A00.000Z&per_page=100";

/** GitHub, with a completed run in which the commit "low" passed, unless something else is given. */
function github({
  jobs = [job(), ...parts],
  runs = [run()],
  more = [] as object[],
  workflow = "same",
} = {}) {
  const pages: Record<string, unknown> = {
    [`${RUNS}&page=1`]: { total_count: runs.length + more.length, workflow_runs: runs },
    [`${RUNS}&page=2`]: { total_count: runs.length + more.length, workflow_runs: more },
    "actions/runs/7/jobs?filter=all&per_page=100&page=1": { total_count: jobs.length, jobs },
    "actions/runs/9/jobs?filter=all&per_page=100&page=1": {
      total_count: 1,
      jobs: [job({ conclusion: "failure" })],
    },
    "contents/.github/workflows/ci.yml?ref=other": { sha: workflow },
    "contents/.github/workflows/ci.yml?ref=top": { sha: "same" },
    "contents/.github/workflows/ci.yml?ref=low": { sha: "same" },
  };
  return (path: string) =>
    path in pages ? Promise.resolve(pages[path]) : Promise.reject(new Error(`404 ${path}`));
}

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => undefined));
afterEach(() => vi.restoreAllMocks());

test("a commit that has passed isn't tested again, and says where it passed", async () => {
  expect(await sortCommits(push, github())).toEqual({
    toTest: ["top"],
    passed: [{ commit: "low", link }],
  });
});

test("a cancelled run doesn't count against it", async () => {
  const cancelled = { total_count: 1, jobs: [job({ conclusion: "cancelled" })] };
  const answer = github({ runs: [run({ id: 1, conclusion: "cancelled" }), run()] });
  const ask = (path: string) =>
    path.startsWith("actions/runs/1/") ? Promise.resolve(cancelled) : answer(path);
  expect((await sortCommits(push, ask)).toTest).toEqual(["top"]);
});

test.each([
  // A run that is older than a day isn't in the list either.
  ["never tested", { runs: [] }],
  [
    "tested in no job of that run",
    { jobs: [job({ name: "build lower" }), job({ name: "checks" }), ...parts] },
  ],
  ["failed", { jobs: [job({ conclusion: "failure" }), ...parts] }],
  ["tested without one of the parts", { jobs: third() }],
  ["tested with a part twice", { jobs: third(job({ name: "browser low 2/4" })) }],
  ["failed in one part", { jobs: third(job({ name: "browser low 3/4", conclusion: "failure" })) }],
  [
    "stopped in one part",
    { jobs: third(job({ name: "browser low 3/4", conclusion: "timed_out" })) },
  ],
  [
    "cancelled in one part",
    { jobs: third(job({ name: "browser low 3/4", conclusion: "cancelled" })) },
  ],
  ["passed once and failed once", { runs: [run(), run({ id: 9, conclusion: "failure" })] }],
  ["failed on a later page", { more: [run({ id: 9, conclusion: "failure" })] }],
  ["failed in a run that was cancelled then", { more: [run({ id: 9, conclusion: "cancelled" })] }],
  ["still being tested", { runs: [run({ conclusion: null })], jobs: [job({ conclusion: null })] }],
  ["passed in a run that isn't over", { runs: [run({ conclusion: null })] }],
  ["failed in a run that is going on again", { more: [run({ id: 9, conclusion: null })] }],
  [
    "failed at the first try",
    { runs: [run({ run_attempt: 2 })], jobs: [job({ conclusion: "failure" }), job(), ...parts] },
  ],
  ["passed in a run that failed", { runs: [run({ conclusion: "failure" })] }],
  ["cancelled", { jobs: [job({ conclusion: "cancelled" }), ...parts] }],
  ["passed in a fork", { runs: [run({ head_repository: { full_name: "stranger/app" } })] }],
  ["passed when the workflow was different", { workflow: "before" }],
])("a commit that was %s is tested", async (_, answers) => {
  const { toTest, passed } = await sortCommits(push, github(answers));
  expect(toTest).toEqual(["low", "top"]);
  expect(passed).toEqual([]);
});

test("a list that isn't complete proves nothing", async () => {
  const answer = github();
  const ask = (path: string) =>
    path === `${RUNS}&page=1`
      ? Promise.resolve({ total_count: 9, workflow_runs: [run()] })
      : path.startsWith(RUNS)
        ? Promise.resolve({ total_count: 9, workflow_runs: [] })
        : answer(path);
  expect((await sortCommits(push, ask)).toTest).toEqual(["low", "top"]);
});

test("without an answer from GitHub everything is tested", async () => {
  const { toTest } = await sortCommits(push, () => Promise.reject(new Error("500")));
  expect(toTest).toEqual(["low", "top"]);
  expect((await sortCommits(push, () => Promise.resolve({}))).toTest).toEqual(["low", "top"]);
});

test("the newest commit of main is always tested, since it is published", async () => {
  const alone = { ...push, commits: ["low"], head: "low" };
  expect((await sortCommits(alone, github())).toTest).toEqual([]);
  expect((await sortCommits({ ...alone, branch: "main" }, github())).toTest).toEqual(["low"]);
});
