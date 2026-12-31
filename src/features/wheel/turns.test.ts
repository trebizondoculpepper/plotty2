import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { UNTURNED } from "../../storage/screens.ts";
import { besideOnTrack, turnBoth, turnStoryTo } from "./turns.ts";

test("both turn by as much, also over the top in either direction", () => {
  expect(turnBoth({ story: 350, unplaced: 20 }, 30)).toEqual({ story: 20, unplaced: 50 });
  expect(turnBoth({ story: 10, unplaced: 200 }, -30)).toEqual({ story: 340, unplaced: 170 });
  expect(turnStoryTo({ story: 10, unplaced: 350 }, 40)).toEqual({ story: 40, unplaced: 20 });
  expect(turnStoryTo(UNTURNED, 90)).toEqual({ story: 90, unplaced: 90 });
  // Whatever the fractions on the way, both come back to where the wheel wasn't turned.
  const back = [0.1, 33.3, 217.7, 0].reduce(turnStoryTo, turnBoth(UNTURNED, 0.7));
  expect(back).toEqual(UNTURNED);
});

test("what is seen beside a place of the ring stands there on the track", async () => {
  expect(besideOnTrack(58, UNTURNED)).toBe(58);
  expect(besideOnTrack(58, { story: 350, unplaced: 200 })).toBe(208);
  expect(besideOnTrack(10, { story: 10, unplaced: 40 })).toBe(340);
  const angle = fc.integer({ min: 0, max: 359 });
  await fc.assert(
    fc.property(angle, angle, angle, (place, story, unplaced) => {
      const at = besideOnTrack(place, { story, unplaced });
      expect((at + unplaced) % 360).toBeCloseTo((place + story) % 360, 6);
    }),
  );
});

test("the angle between them stays, and each is from 0 up to 360", async () => {
  const angle = fc.integer({ min: 0, max: 359 });
  const by = fc.integer({ min: -1000, max: 1000 });
  await fc.assert(
    fc.property(angle, angle, by, (story, unplaced, way) => {
      const after = turnBoth({ story, unplaced }, way);
      const between = (one: typeof after) => (one.unplaced - one.story + 720) % 360;
      expect(between(after)).toBeCloseTo(between({ story, unplaced }), 6);
      for (const each of [after.story, after.unplaced]) {
        expect(each).toBeGreaterThanOrEqual(0);
        expect(each).toBeLessThan(360);
      }
    }),
  );
});
