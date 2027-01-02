import { afterEach, expect, test, vi } from "vite-plus/test";
import { github } from "./issues.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

/** GitHub, which gives one answer to everything. */
function answering(text: string | null, status: number) {
  vi.stubEnv("GITHUB_REPOSITORY", "owner/app");
  vi.stubEnv("GH_TOKEN", "none");
  vi.stubGlobal("fetch", () => Promise.resolve(new Response(text, { status })));
  return github();
}

test.each([
  ["a run that starts again", "", 201],
  ["a workflow that starts", null, 204],
])("the empty answer about %s is a success", async (_, text, status) => {
  const ask = answering(text, status);
  expect(await ask("somewhere", { method: "POST", body: "{}" })).toBeUndefined();
});

test("an answer is read, and a refusal is an error", async () => {
  expect(await answering('{"id":1}', 200)("somewhere")).toEqual({ id: 1 });
  await expect(answering("{}", 422)("somewhere")).rejects.toThrow("422");
});

/** GitHub, which refuses so many times and then answers. */
function refusing(times: number, status: number, headers: Record<string, string>, message = "") {
  vi.useFakeTimers({ now: 1_000_000 });
  const ask = answering("{}", 200);
  let asked = 0;
  vi.stubGlobal("fetch", () => {
    asked++;
    const refusal = new Response(JSON.stringify({ message }), { status, headers });
    return Promise.resolve(asked <= times ? refusal : new Response('{"id":1}'));
  });
  return { ask, count: () => asked };
}

test.each<[string, number, Record<string, string>, string, number]>([
  ["the seconds that GitHub names", 429, { "retry-after": "7" }, "", 7],
  [
    "the time when the limit starts again",
    403,
    { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1030" },
    "",
    31,
  ],
  ["a minute without a time", 403, {}, "You have exceeded a secondary rate limit.", 60],
])("at a limit it waits %s, and asks once more", async (_, status, headers, message, seconds) => {
  const { ask, count } = refusing(1, status, headers, message);
  const answer = ask("somewhere");
  await vi.advanceTimersByTimeAsync(seconds * 1000 - 1);
  expect(count()).toBe(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(await answer).toEqual({ id: 1 });
});

test("a limit that lasts is an error after one wait", async () => {
  const { ask, count } = refusing(9, 429, { "retry-after": "1" }, "Slow down.");
  const refused = expect(ask("somewhere")).rejects.toThrow(
    "429 from https://api.github.com/repos/owner/app/somewhere: Slow down.; retry-after 1",
  );
  await vi.advanceTimersByTimeAsync(1000);
  await refused;
  expect(count()).toBe(2);
});

test.each<[string, Record<string, string>, string, string]>([
  ["a missing permission", { "x-ratelimit-remaining": "900" }, "Resource not accessible.", "900"],
  ["a wait of an hour", { "retry-after": "3600" }, "API rate limit exceeded.", "3600"],
])("%s is an error at once, with what GitHub says", async (_, headers, message, number) => {
  const { ask, count } = refusing(1, 403, headers, message);
  const refused = ask("somewhere");
  await expect(refused).rejects.toThrow(message);
  await expect(refused).rejects.toThrow(number);
  expect(count()).toBe(1);
});

test("the log of a refusal has no header that isn't about a limit", async () => {
  const { ask } = refusing(1, 403, { "set-cookie": "secret", "x-github-request-id": "secret" });
  await expect(ask("somewhere")).rejects.not.toThrow("secret");
});
