import { afterEach, expect, test, vi } from "vite-plus/test";
import type { Details } from "../storage/saves.ts";
import { onSent, reportOf, send, sentReport } from "./send.ts";

vi.mock("./reports.ts", () => ({ canReport: () => true }));
afterEach(() => vi.unstubAllGlobals());

const failed = (failure: string, at: number): Details => ({
  text: `Time: ${at}`,
  code: "code",
  operation: "operation",
  version: "1.2.3",
  at,
  number: failure,
  failure,
});

test("a failure that is open in two places is sent once, while it is on its way and after that", async () => {
  const post = vi.fn(() => Promise.resolve({ ok: true }));
  vi.stubGlobal("fetch", post);
  const heard = vi.fn();
  const stop = onSent(heard);
  const [one, other] = [reportOf(failed("twice", 1)), reportOf(failed("twice", 2))];
  expect(other.number).toBe(one.number);
  expect(await Promise.all([send(one), send(other)])).toEqual([true, true]);
  // The other place hears of it, and shows what was sent and not what it would have sent.
  expect(heard).toHaveBeenCalledTimes(1);
  stop();
  expect(sentReport(other.number)).toBe(one);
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
  expect(sentReport(one.number)).toBeNull();
  post.mockResolvedValue({ ok: true });
  expect(await send(reportOf(failed("again", 2)))).toBe(true);
  expect(await send(reportOf(failed("another", 3)))).toBe(true);
  expect(post).toHaveBeenCalledTimes(3);
});

test("the same failure from before the page was opened again keeps the number that it had", () => {
  const now = { ...failed("once more", 2), number: "new" };
  expect(reportOf(now).number).toBe("new");
  expect(reportOf({ ...now, at: 1, number: "old" }).number).toBe("old");
});

test("a report names the Plotty that failed, and not the one that sends it", async () => {
  const post = vi.fn((_address: string, _request: RequestInit) => Promise.resolve({ ok: true }));
  vi.stubGlobal("fetch", post);
  await send(reportOf(failed("older", 1)));
  expect(post.mock.calls[0][1].body).toContain('"release":"plotty@1.2.3"');
});
