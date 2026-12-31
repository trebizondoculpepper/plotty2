import { afterEach, expect, test, vi } from "vite-plus/test";
import type { Details } from "./details.ts";
import { reportOf, send, wasSent } from "./send.ts";

vi.mock("./reports.ts", () => ({ canReport: () => true }));
afterEach(() => vi.unstubAllGlobals());

const failed = (failure: string, at: number): Details => ({
  text: `Time: ${at}`,
  code: "code",
  operation: "operation",
  at,
  failure,
});

test("a failure that is open in two places is sent once, while it is on its way and after that", async () => {
  const post = vi.fn(() => Promise.resolve({ ok: true }));
  vi.stubGlobal("fetch", post);
  const [one, other] = [reportOf(failed("twice", 1)), reportOf(failed("twice", 2))];
  expect(other.number).toBe(one.number);
  expect(await Promise.all([send(one), send(other)])).toEqual([true, true]);
  expect([wasSent(one), wasSent(other)]).toEqual([true, true]);
  expect(await send(other)).toBe(true);
  expect(post).toHaveBeenCalledTimes(1);
  // From now on it says what was sent.
  expect(reportOf(failed("twice", 3))).toBe(one);
});

test("one that failed is sent again when it is asked for, and another failure has its own", async () => {
  const post = vi.fn(() => Promise.resolve({ ok: false }));
  vi.stubGlobal("fetch", post);
  const one = reportOf(failed("again", 1));
  expect(await send(one)).toBe(false);
  expect(wasSent(one)).toBe(false);
  post.mockResolvedValue({ ok: true });
  expect(await send(reportOf(failed("again", 2)))).toBe(true);
  expect(await send(reportOf(failed("another", 3)))).toBe(true);
  expect(post).toHaveBeenCalledTimes(3);
});
