import { expect, test } from "vite-plus/test";
import { mayPublish, shows } from "./publishing.ts";

const build = { repository: "owner/app", token: "t", commit: "mine" };
const API = "https://api.github.com/repos/owner/app";
const DEPLOYMENTS = `${API}/deployments?environment=github-pages&per_page=30`;

/** Answers with what is given for each address, and fails for any other. */
function site(pages: Record<string, unknown>) {
  return (url: string) => {
    if (!(url in pages)) return Promise.resolve(new Response("", { status: 404 }));
    const page = pages[url];
    return Promise.resolve(new Response(typeof page === "string" ? page : JSON.stringify(page)));
  };
}

/** The newest deployment failed, and the one before it is live. */
const live = (status: string) =>
  site({
    [DEPLOYMENTS]: [
      { id: 3, sha: "failed" },
      { id: 2, sha: "live" },
      { id: 1, sha: "old" },
    ],
    [`${API}/deployments/3/statuses?per_page=1`]: [{ state: "failure" }],
    [`${API}/deployments/2/statuses?per_page=1`]: [{ state: "success" }],
    [`${API}/compare/live...mine?per_page=1`]: { status },
  });

test("the first build of all is published", async () => {
  expect(await mayPublish(build, site({ [DEPLOYMENTS]: [] }))).toBe(true);
});

test("nothing that failed or waits counts as live", async () => {
  const none = site({
    [DEPLOYMENTS]: [
      { id: 2, sha: "a" },
      { id: 1, sha: "b" },
    ],
    [`${API}/deployments/2/statuses?per_page=1`]: [],
    [`${API}/deployments/1/statuses?per_page=1`]: [{ state: "failure" }],
  });
  expect(await mayPublish(build, none)).toBe(true);
});

test.each([
  ["ahead", true],
  // The same build may be published again.
  ["identical", true],
  // The history of main was replaced.
  ["diverged", true],
  ["behind", false],
])("a build that is %s of what is live: %s", async (status, expected) => {
  expect(await mayPublish(build, live(status))).toBe(expected);
});

test("without an answer from GitHub nothing is published", async () => {
  await expect(mayPublish(build, site({}))).rejects.toThrow("404");
  await expect(mayPublish(build, site({ [DEPLOYMENTS]: {} }))).rejects.toThrow("no list");
  await expect(mayPublish(build, site({ [DEPLOYMENTS]: [{}] }))).rejects.toThrow("no id");
});

/** Refuses the first requests, and then answers as the site does. */
function busy(refusals: readonly Record<string, string>[], status = 403) {
  const pages = live("ahead");
  let asked = 0;
  return (url: string) => {
    const headers = refusals.at(asked);
    asked += 1;
    return headers
      ? Promise.resolve(new Response("API rate limit exceeded", { status, headers }))
      : pages(url);
  };
}

function waiting() {
  const waits: number[] = [];
  return { waits, wait: (seconds: number) => Promise.resolve(waits.push(seconds)) };
}

test("when GitHub takes no more requests, it waits as long as GitHub says", async () => {
  const { waits, wait } = waiting();
  const reset = String(Math.floor(Date.now() / 1000) + 300);
  const get = busy([
    { "retry-after": "60" },
    { "x-ratelimit-remaining": "0", "x-ratelimit-reset": reset },
  ]);
  expect(await mayPublish(build, get, wait)).toBe(true);
  expect(waits[0]).toBe(60);
  expect(waits[1]).toBeGreaterThan(295);
  expect(waits[1]).toBeLessThan(303);
  expect(await mayPublish(build, busy([{ "retry-after": "5" }], 429), wait)).toBe(true);
});

test("it doesn't wait for longer than the job has, and says what GitHub said", async () => {
  const { waits, wait } = waiting();
  const long = busy([{ "retry-after": "600" }, { "retry-after": "600" }]);
  await expect(mayPublish(build, long, wait)).rejects.toThrow("API rate limit exceeded");
  expect(waits).toEqual([600]);
  // Some other reason, which waiting doesn't mend.
  const other = busy([{ "x-ratelimit-remaining": "12" }]);
  await expect(mayPublish(build, other, wait)).rejects.toThrow("403");
  await expect(mayPublish(build, busy([{ "x-ratelimit-remaining": "0" }]), wait)).rejects.toThrow(
    "403",
  );
});

const PAGE = "https://owner.github.io/app/";
const html = '<script type="module" crossorigin src="/app/assets/index-1.js"></script>';

test("a page shows a commit when its script names it", async () => {
  const page = site({ [PAGE]: html, [`${PAGE}assets/index-1.js`]: 'commit:"mine"' });
  expect(await shows(PAGE, "mine", page)).toBe(true);
  expect(await shows(PAGE, "other", page)).toBe(false);
});

test("a page that is missing, or misses its script, shows nothing", async () => {
  expect(await shows(PAGE, "mine", site({}))).toBe(false);
  expect(await shows(PAGE, "mine", site({ [PAGE]: "<p>mine</p>" }))).toBe(false);
  expect(await shows(PAGE, "mine", site({ [PAGE]: html }))).toBe(false);
});
