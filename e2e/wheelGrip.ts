import type { Page } from "@playwright/test";

export type Point = readonly [number, number];

/**
 * Where the grip is of the scene that is drawn at a point of the window. With a mouse it shows
 * while the pointer is on the scene. A finger has to select the scene first.
 */
export async function gripAt(page: Page, [x, y]: Point): Promise<Point> {
  const scene = await page.evaluate(
    ([left, top]) =>
      document.elementFromPoint(left, top)?.closest<SVGElement>("[data-scene]")?.dataset.scene,
    [x, y],
  );
  if (scene === undefined) throw new Error("There is no scene");
  await page.mouse.move(x, y);
  const box = await page
    .locator(`[data-part="grip"][data-scene="${scene}"] > circle`)
    .first()
    .boundingBox();
  if (!box) throw new Error("There is no grip");
  return [box.x + box.width / 2, box.y + box.height / 2];
}
