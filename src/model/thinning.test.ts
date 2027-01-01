import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { outdated } from "./thinning.ts";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const at = (text: string) => Date.parse(`${text}Z`);

/** What stays, as it would be read on a clock of UTC. */
function left(times: readonly string[], now: string): readonly string[] {
  const gone = outdated(times.map(at), at(now));
  return times.filter((time) => !gone.includes(at(time)));
}

test("all of the last hour stay, and then the last one of each hour", () => {
  const times = ["2027-01-31T10:05", "2027-01-31T10:10", "2027-01-31T10:55", "2027-01-31T11:00"];
  expect(left(times, "2027-01-31T11:04")).toEqual(times);
  // From one hour on, to the millisecond.
  expect(left(times, "2027-01-31T11:09:59.999")).toEqual(times);
  expect(left(times, "2027-01-31T11:10")).toEqual(times.slice(1));
  expect(left(times, "2027-01-31T11:54")).toEqual(times.slice(1));
  expect(left(times, "2027-01-31T11:55")).toEqual(times.slice(2));
  expect(left(times, "2027-01-31T13:00")).toEqual(times.slice(2));
});

test("after a day the last one of each day stays, also over the end of a month and a year", () => {
  const times = ["2026-12-31T20:30", "2026-12-31T23:59", "2027-01-01T00:00", "2027-01-01T09:00"];
  expect(left(times, "2027-01-01T20:29")).toEqual(times);
  expect(left(times, "2027-01-01T23:58")).toEqual(times);
  expect(left(times, "2027-01-01T23:59")).toEqual(times.slice(1));
  expect(left(times, "2027-01-02T08:59")).toEqual(times.slice(1));
  expect(left(times, "2027-01-02T09:00")).toEqual([times[1], times[3]]);
});

test("after 30 days it goes", () => {
  const times = ["2027-02-01T12:00"];
  expect(left(times, "2027-03-03T11:59:59.999")).toEqual(times);
  expect(left(times, "2027-03-03T12:00")).toEqual([]);
});

test("the last of what is younger than 30 days never goes, nor one from the last hour or the future", async () => {
  const now = at("2027-03-15T12:34");
  const ages = fc.array(fc.integer({ min: -2 * DAY, max: 40 * DAY }), { maxLength: 60 });
  await fc.assert(
    fc.property(ages, (all) => {
      const times = all.map((age) => now - age);
      const gone = new Set(outdated(times, now));
      const young = times.filter((time) => now - time < 30 * DAY);
      if (young.length > 0) expect(gone.has(Math.max(...young))).toBe(false);
      for (const time of times) {
        if (now - time < HOUR) expect(gone.has(time)).toBe(false);
        if (now - time >= 30 * DAY) expect(gone.has(time)).toBe(true);
      }
      // Doing it twice takes nothing more.
      expect(
        outdated(
          times.filter((time) => !gone.has(time)),
          now,
        ),
      ).toEqual([]);
    }),
  );
});

test("thinning often or seldom leaves the same once all is old enough", () => {
  const start = at("2027-03-01T08:00");
  const times = Array.from({ length: 200 }, (_, i) => start + i * 7 * MINUTE);
  const now = start + 3 * DAY;
  let often: readonly number[] = times;
  for (let then = start; then <= now; then += 11 * MINUTE) {
    const there = often.filter((time) => time <= then);
    const gone = new Set(outdated(there, then));
    often = often.filter((time) => !gone.has(time));
  }
  const gone = new Set(outdated(times, now));
  expect(often).toEqual(times.filter((time) => !gone.has(time)));
  expect(often).toHaveLength(2);
});
