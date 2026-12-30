import { afterEach, expect, test, vi } from "vite-plus/test";
import { github } from "./issues.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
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
