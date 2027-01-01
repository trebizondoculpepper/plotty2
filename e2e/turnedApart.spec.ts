import { expect, test, type Page } from "@playwright/test";
import { SIZE } from "../src/features/wheel/geometry.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button } from "./byName.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { gripAt } from "./wheelGrip.ts";

const RING = 400;
const TRACK = 500;

const wheel = (page: Page) => page.getByRole("group", { name: "Wheel", exact: true });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const unplaced = (page: Page) =>
  page.getByRole("group", { name: "Unplaced scenes" }).getByRole("option");

/** A point of the wheel, by its distance from the centre and its angle from the top of the window. */
async function on(page: Page, radius: number, angle: number) {
  const box = await wheel(page).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const [unit, radians] = [box.width / SIZE, (angle * Math.PI) / 180];
  return [
    box.x + box.width / 2 + radius * unit * Math.sin(radians),
    box.y + box.height / 2 - radius * unit * Math.cos(radians),
  ] as const;
}

/** Which scene is seen on the outer track at an angle. */
const seenAt = async (page: Page, angle: number) => {
  const point = await on(page, TRACK, angle);
  return page.evaluate(([x, y]) => {
    const part = document.elementFromPoint(x, y)?.closest<SVGElement>("[data-scene]");
    const option = document.querySelector(`[role="option"][data-scene="${part?.dataset.scene}"]`);
    return option?.getAttribute("aria-label") ?? "";
  }, point);
};

const expectAt = (page: Page, angle: number, name: string) =>
  expect.poll(() => seenAt(page, angle)).toBe(name);

async function drag(page: Page, from: readonly [number, number], to: readonly [number, number]) {
  const [x, y] = await gripAt(page, await on(page, ...from));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 8, y + 8);
  await page.mouse.move(...(await on(page, ...to)), { steps: 4 });
  await expect(page.locator('[data-moving="true"]')).not.toHaveCount(0);
  await page.mouse.up();
  await expect(page.locator('[data-moving="true"], [data-dnd-dragging]')).toHaveCount(0);
  await page.mouse.move(0, 0);
}

/** One step takes it back. */
async function undo(page: Page) {
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(unplaced(page)).toHaveCount(2);
}

/** Opens the example with the two rings turned by these angles, as this device could have kept them. */
async function openTurned(page: Page, story: number, outer: number) {
  await page.setViewportSize({ width: 1000, height: 1400 });
  await page.clock.install();
  await openScenes(page, example());
  await page.getByRole("tab", { name: "Wheel" }).click();
  await page.getByRole("slider", { name: "Rotate Story" }).fill("5");
  await page.clock.runFor(3000);
  await expectAutosaved(page);
  await page.evaluate(
    (turns) => {
      const kept: unknown = JSON.parse(sessionStorage.getItem("plotty.tab-screen") ?? "null");
      if (typeof kept !== "object") throw new Error("Nothing is kept");
      sessionStorage.setItem("plotty.tab-screen", JSON.stringify({ ...kept, turns }));
    },
    { story, unplaced: outer },
  );
  await page.reload();
  await expect(page.getByRole("slider", { name: "Rotate Story" })).toHaveValue(String(story));
  await page.evaluate(() => scrollTo(0, 0));
}

// Unturned, Ash is in the middle of its part at 58 degrees, Snow at 174 and Rose at 290. Fog is on
// the track at 7 and Mist at 21.
for (const [story, outer] of [
  [350, 200],
  [40, 10],
] as const) {
  test.describe(`with the story at ${story}° and what waits at ${outer}°`, () => {
    test.beforeEach(({ page }) => openTurned(page, story, outer));

    const inRing = (angle: number) => (angle + story) % 360;
    const onTrack = (angle: number) => (angle + outer) % 360;

    test("a scene lands under the pointer in each ring, and one Undo takes it back", async ({
      page,
    }) => {
      const free = (inRing(174) + 90) % 360;
      await expectAt(page, onTrack(7), "Fog");
      // Out of the ring.
      await drag(page, [RING, inRing(174)], [TRACK, free]);
      await expectAt(page, free, "Snow");
      await expectAt(page, onTrack(7), "Fog");
      await undo(page);
      // Along the track.
      await drag(page, [TRACK, onTrack(7)], [TRACK, free]);
      await expectAt(page, free, "Fog");
      await undo(page);
      await expectAt(page, onTrack(7), "Fog");
      // Into the ring, before Rose.
      await drag(page, [TRACK, onTrack(21)], [RING, inRing(250)]);
      const placed = page.getByRole("group", { name: "Placed scenes", exact: true });
      await expect(placed.getByRole("option")).toHaveText([/Ash/, /Snow/, /Mist/, /Rose/]);
      await page.clock.runFor(1000);
      await chooseInMenu(page, "Undo");
      await expect(placed.getByRole("option")).toHaveText([/Ash/, /Snow/, /Rose/]);
      await expectAt(page, onTrack(21), "Mist");
    });

    test("the menus, the keys and a double-click add where the author looks", async ({ page }) => {
      const add = page.getByRole("menuitem", { name: "Add unplaced scene here" });
      const added = async (angle: number) => {
        await page.clock.runFor(1000);
        await page.keyboard.press("Escape");
        await expect(unplaced(page)).toHaveCount(3);
        await expectAt(page, angle, "New Card");
        await undo(page);
      };
      await scene(page, "Snow").press("Shift+F10");
      await add.press("Enter");
      await added(inRing(174));
      // In the menu of one that waits, it is the place of that one.
      await scene(page, "Fog").press("Shift+F10");
      await add.press("Enter");
      await added(onTrack(7));
      const free = (inRing(174) + 90) % 360;
      await page.mouse.dblclick(...(await on(page, TRACK, free)));
      await added(free);
      await page.mouse.click(...(await on(page, TRACK, free)), { button: "right" });
      await add.click();
      await added(free);

      const plus = await button(page, "Add an unplaced scene").boundingBox();
      if (!plus) throw new Error("There is no +");
      await button(page, "Add an unplaced scene").press("Enter");
      await page.clock.runFor(1000);
      await page.keyboard.press("Escape");
      await expect(unplaced(page)).toHaveCount(3);
      const name = await page.evaluate(
        ([x, y]) => {
          const part = document.elementFromPoint(x, y)?.closest<SVGElement>("[data-scene]");
          const option = `[role="option"][data-scene="${part?.dataset.scene}"]`;
          return document.querySelector(option)?.getAttribute("aria-label");
        },
        [plus.x + plus.width / 2, plus.y + plus.height / 2] as const,
      );
      expect(name).toBe("New Card");
      await undo(page);
    });

    test("Unplace leaves a scene beside where it was, and turning moves no place", async ({
      page,
    }) => {
      await scene(page, "Snow").press("Shift+F10");
      await page.getByRole("menuitem", { name: "Unplace", exact: true }).press("Enter");
      await expectAt(page, inRing(174), "Snow");
      await page.getByRole("slider", { name: "Rotate Story" }).fill(String((story + 100) % 360));
      await expectAt(page, inRing(174), "Snow");
      await expectAt(page, onTrack(7), "Fog");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await button(page, "Reset").click();
      await expectAt(page, (174 + story - outer + 360) % 360, "Snow");
      await expectAt(page, 7, "Fog");
      await expect(page.getByRole("slider", { name: "Rotate Story" })).toHaveValue("0");
      await undo(page);
    });

    test("a chapter that leaves the book stands where it is dropped", async ({ page }) => {
      const free = (inRing(174) + 90) % 360;
      const band = page
        .getByRole("listbox", { name: "Chapters", exact: true })
        .getByRole("option", { name: /^Storm/ });
      const start = await band.locator("text").first().boundingBox();
      if (!start) throw new Error("There is no band");
      const [x, y] = [start.x + start.width / 2, start.y + start.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 10, y + 10);
      await page.mouse.move(...(await on(page, TRACK, free)), { steps: 4 });
      await page.mouse.up();
      await page.mouse.move(0, 0);
      await expectAt(page, free, "Rose");
      await undo(page);
    });
  });
}
