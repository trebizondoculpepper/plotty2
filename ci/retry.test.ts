import { expect, test, vi } from "vite-plus/test";
import { type Ask, github } from "./issues.ts";
import { retry } from "./retry.ts";

const LOST =
  "The hosted runner lost communication with the server. Anything in your workflow that terminates the runner process can cause this error.";
const job = (id: number, name: string, conclusion = "success", ...steps: (string | null)[]) => ({
  id,
  name,
  conclusion,
  steps: steps.map((each) => ({ conclusion: each })),
});
/** The run of a commit in which GitHub lost the machine of one browser job. */
const jobs = [
  job(1, "commits"),
  job(2, "test abc / build"),
  job(3, "test abc / browser 2/4", "failure", "success", null),
  job(4, "test abc / result", "failure", "failure"),
  job(5, "checks", "failure", "failure"),
  job(6, "publish", "skipped"),
];

interface Case {
  run?: Record<string, unknown>;
  jobs?: unknown[];
  notes?: Record<string, string[]>;
  newest?: string;
}

function project({ run, jobs: all = jobs, notes = { "3": [LOST] }, newest = "abc" }: Case = {}) {
  const started: string[] = [];
  let attempt = 1;
  const ask: Ask = (path, change) => {
    if (change) {
      started.push(path);
      attempt++;
      return Promise.resolve({});
    }
    const noted = /^check-runs\/(\d+)\//.exec(path)?.[1];
    if (noted !== undefined) {
      const messages = notes[noted] ?? [];
      return Promise.resolve(messages.map((message) => ({ annotation_level: "failure", message })));
    }
    if (path.includes("/jobs?")) return Promise.resolve({ jobs: all });
    if (path === "git/ref/heads/work") return Promise.resolve({ object: { sha: newest } });
    return Promise.resolve({
      status: "completed",
      conclusion: "failure",
      run_attempt: attempt,
      head_branch: "work",
      head_sha: "abc",
      html_url: "https://example.com/run",
      ...run,
    });
  };
  return { ask, started };
}

test("a run whose machine GitHub lost starts again once, with the reason written down", async () => {
  const { ask, started } = project();
  expect(await retry(ask, 8)).toContain(`test abc / browser 2/4: ${LOST}`);
  // The same event again, and the end of the second attempt.
  expect(await retry(ask, 8)).toContain("There is no third.");
  expect(started).toEqual(["actions/runs/8/rerun-failed-jobs"]);
});

test.each<[string, Case]>([
  [
    "a test failed",
    {
      jobs: [job(3, "test abc / browser 2/4", "failure", "failure")],
      notes: { "3": ["1 failed"] },
    },
  ],
  [
    "a test failed and wrote what GitHub would",
    { jobs: [job(3, "test abc / browser 2/4", "failure", "failure")] },
  ],
  [
    "a test failed beside it",
    { jobs: [...jobs, job(7, "test abc / build", "failure", "failure")] },
  ],
  ["the reason isn't known", { notes: {} }],
  ["there is a second reason", { notes: { "3": [LOST, "Process completed with exit code 1."] } }],
  [
    "it took too long",
    { notes: { "3": ["The job has exceeded the maximum execution time of 25m"] } },
  ],
  ["a sibling timed out", { jobs: [...jobs, job(7, "test abc / build", "timed_out")] }],
  ["somebody stopped it", { run: { conclusion: "cancelled" } }],
  ["somebody stopped a part of it", { jobs: [...jobs, job(7, "test abc / build", "cancelled")] }],
  ["the branch has a newer commit", { newest: "def" }],
  [
    "publishing lost its machine",
    { jobs: [job(6, "publish", "failure", null)], notes: { "6": [LOST] } },
  ],
  ["only the result failed", { jobs: [job(5, "checks", "failure", "failure")] }],
  ["it is running again", { run: { status: "in_progress", conclusion: null } }],
])("it doesn't start again when %s", async (_, given) => {
  const { ask, started } = project(given);
  expect(await retry(ask, 8)).toContain("isn't started again");
  expect(started).toEqual([]);
});

test("GitHub accepts a rerun with an empty 201 response", async () => {
  vi.stubEnv("GH_TOKEN", "test");
  vi.stubEnv("GITHUB_REPOSITORY", "owner/app");
  vi.stubGlobal("fetch", async () => new Response(null, { status: 201 }));
  try {
    await expect(
      github()("actions/runs/8/rerun-failed-jobs", { method: "POST", body: "{}" }),
    ).resolves.toBeUndefined();
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
