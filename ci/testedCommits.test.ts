import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { passedMeanwhile, sortCommits } from "./testedCommits.ts";

const NOW = Date.parse("2026-12-30T14:00:00Z");
const push = {
  repository: "owner/app",
  commits: ["low", "top"],
  head: "top",
  branch: "ticket-1",
  now: NOW,
  made: 0,
  run: 100,
};

/** What is tested, without how. */
const names = ({ toTest }: Awaited<ReturnType<typeof sortCommits>>) =>
  toTest.map(({ commit }) => commit);

const link = "https://github.com/owner/app/actions/runs/7";
const job = (changes: object = {}) => ({
  name: "test low / build",
  conclusion: "success",
  ...changes,
});
/** The four jobs that share the browser tests. */
const parts = [1, 2, 3, 4].map((part) => job({ name: `test low / browser ${part}/4` }));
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
  created_at: "2026-12-30T13:55:00Z",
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
    "contents/.github/workflows/ci.yml?ref=other": { sha: "ci" },
    "contents/.github/workflows/test.yml?ref=other": { sha: workflow },
    "contents/.github/workflows/ci.yml?ref=top": { sha: "ci" },
    "contents/.github/workflows/test.yml?ref=top": { sha: "same" },
    "contents/.github/workflows/ci.yml?ref=low": { sha: "ci" },
    "contents/.github/workflows/test.yml?ref=low": { sha: "same" },
  };
  return (path: string) =>
    path in pages ? Promise.resolve(pages[path]) : Promise.reject(new Error(`404 ${path}`));
}

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => undefined));
afterEach(() => vi.restoreAllMocks());

test("a commit that has passed isn't tested again, and says where it passed", async () => {
  expect(await sortCommits(push, github())).toEqual({
    toTest: [{ commit: "top", group: "tests top ci-same", since: "" }],
    passed: [{ commit: "low", link }],
  });
});

test("a cancelled run doesn't count against it", async () => {
  const cancelled = { total_count: 1, jobs: [job({ conclusion: "cancelled" })] };
  const answer = github({ runs: [run({ id: 1, conclusion: "cancelled" }), run()] });
  const ask = (path: string) =>
    path.startsWith("actions/runs/1/") ? Promise.resolve(cancelled) : answer(path);
  expect(names(await sortCommits(push, ask))).toEqual(["top"]);
});

test.each([
  // A run that is older than a day isn't in the list either.
  ["never tested", { runs: [] }],
  [
    "tested in no job of that run",
    { jobs: [job({ name: "test lower / build" }), job({ name: "checks" }), ...parts] },
  ],
  ["failed", { jobs: [job({ conclusion: "failure" }), ...parts] }],
  ["tested without one of the parts", { jobs: third() }],
  ["tested with a part twice", { jobs: third(job({ name: "test low / browser 2/4" })) }],
  [
    "failed in one part",
    { jobs: third(job({ name: "test low / browser 3/4", conclusion: "failure" })) },
  ],
  [
    "stopped in one part",
    { jobs: third(job({ name: "test low / browser 3/4", conclusion: "timed_out" })) },
  ],
  [
    "cancelled in one part",
    { jobs: third(job({ name: "test low / browser 3/4", conclusion: "cancelled" })) },
  ],
  ["passed once and failed once", { runs: [run(), run({ id: 9, conclusion: "failure" })] }],
  ["failed on a later page", { more: [run({ id: 9, conclusion: "failure" })] }],
  ["failed in a run that was cancelled then", { more: [run({ id: 9, conclusion: "cancelled" })] }],
  ["still being tested", { runs: [run({ conclusion: null })], jobs: [job({ conclusion: null })] }],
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
  const sorted = await sortCommits(push, github(answers));
  expect(names(sorted)).toEqual(["top", "low"]);
  expect(sorted.passed).toEqual([]);
  const { repository, head } = push;
  const since = "2026-12-29T14:00:00.000Z";
  const asked = { repository, commit: "low", head, since };
  expect(await passedMeanwhile(asked, github(answers))).toBeNull();
});

test("a list that isn't complete proves nothing", async () => {
  const answer = github();
  const ask = (path: string) =>
    path === `${RUNS}&page=1`
      ? Promise.resolve({ total_count: 9, workflow_runs: [run()] })
      : path.startsWith(RUNS)
        ? Promise.resolve({ total_count: 9, workflow_runs: [] })
        : answer(path);
  expect(names(await sortCommits(push, ask))).toEqual(["top", "low"]);
});

test("without an answer from GitHub everything is tested, and waits for nothing", async () => {
  const { toTest } = await sortCommits(push, () => Promise.reject(new Error("500")));
  expect(toTest).toEqual([
    { commit: "top", group: "tests top 100", since: "" },
    { commit: "low", group: "tests low 100", since: "" },
  ]);
  expect(names(await sortCommits(push, () => Promise.resolve({})))).toEqual(["top", "low"]);
});

test("the newest commit of main is always tested, since it is published", async () => {
  const alone = { ...push, commits: ["low"], head: "low" };
  expect((await sortCommits(alone, github())).toTest).toEqual([]);
  const going = [run({ conclusion: null }), run({ id: 8, conclusion: null })];
  for (const runs of [undefined, going]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other says which is wrong
    const { toTest } = await sortCommits({ ...alone, branch: "main" }, github({ runs }));
    expect(toTest).toEqual([{ commit: "low", group: "tests low 100", since: "" }]);
  }
});

test("what another run is testing waits for it in the same group", async () => {
  const going = { runs: [run({ conclusion: null })], jobs: [job(), ...parts.slice(1)] };
  const { toTest } = await sortCommits(push, github(going));
  const since = "2026-12-30T13:55:00Z";
  expect(toTest).toEqual([
    { commit: "top", group: "tests top ci-same", since },
    { commit: "low", group: "tests low ci-same", since },
  ]);
  // The run itself is going on as well.
  const own = await sortCommits({ ...push, run: 7 }, github(going));
  expect(own.toTest.map((each) => each.since)).toEqual(["", ""]);
});

test("only runs since the oldest commit was made are looked at", async () => {
  const asked: string[] = [];
  const ask = (path: string) => {
    asked.push(decodeURIComponent(path));
    return Promise.reject(new Error("404"));
  };
  await sortCommits({ ...push, made: Date.parse("2026-12-30T13:00:00Z") }, ask);
  expect(asked[0]).toContain("created=>=2026-12-30T12:55:00.000Z&");
});

test("GitHub gets only a few questions at a time", async () => {
  const answer = github({ runs: Array.from({ length: 30 }, () => run()) });
  let [going, most] = [0, 0];
  const ask = async (path: string) => {
    going += 1;
    most = Math.max(most, going);
    await Promise.resolve();
    going -= 1;
    return answer(path);
  };
  expect((await sortCommits(push, ask)).passed).toHaveLength(1);
  expect(most).toBeLessThanOrEqual(16);
});

test("a commit that failed before waits for nothing", async () => {
  const runs = [run({ id: 9, conclusion: "failure" }), run({ id: 7, conclusion: null })];
  const { toTest } = await sortCommits(push, github({ runs, jobs: [] }));
  expect(toTest.at(-1)).toEqual({ commit: "low", group: "tests low 100", since: "" });
});

test("a run that isn't over counts for the commits that it is done with", async () => {
  const answer = github({ runs: [run({ conclusion: null })] });
  expect((await sortCommits(push, answer)).passed).toEqual([{ commit: "low", link }]);
});

test("what the checkout knows isn't asked of GitHub", async () => {
  const asked: string[] = [];
  const answer = github({ runs: [run({ id: 8, head_sha: "elsewhere" }), run()] });
  const ask = (path: string) => {
    asked.push(path);
    return answer(path);
  };
  const history = {
    fileAt: (_: string, path: string) => (path.endsWith("ci.yml") ? "ci" : "same"),
    lacks: (head: string) => head === "elsewhere",
  };
  const { passed } = await sortCommits(push, ask, history);
  expect(passed).toEqual([{ commit: "low", link }]);
  expect(asked).toEqual([`${RUNS}&page=1`, "actions/runs/7/jobs?filter=all&per_page=100&page=1"]);
});

test("GitHub is asked about what the checkout doesn't know", async () => {
  const history = { fileAt: () => null, lacks: () => false };
  const { passed } = await sortCommits(push, github({ workflow: "changed" }), history);
  expect(passed).toEqual([]);
});
