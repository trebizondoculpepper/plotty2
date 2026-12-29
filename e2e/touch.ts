import type { Page } from "@playwright/test";

type Point = readonly [number, number];

/** Moves a finger over the page. The page needs a clock that is installed. */
export async function swipe(page: Page, from: Point, to: Point) {
  const finger = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove", at: number) =>
    finger.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: [{ x: from[0] + (to[0] - from[0]) * at, y: from[1] + (to[1] - from[1]) * at }],
    });
  await send("touchStart", 0);
  for (const at of [0.2, 0.4, 0.6, 0.8, 1]) {
    await send("touchMove", at);
    await page.clock.runFor(50);
  }
  await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
