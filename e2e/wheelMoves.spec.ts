import { expect, test, type Page } from "@playwright/test";
import { SIZE } from "../src/features/wheel/geometry.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { swipe } from "./touch.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const within = (page: Page, name: string) =>
  page.getByRole("group", { name, exact: true }).getByRole("option");

async function expectWheel(page: Page, placed: readonly string[], unplaced: readonly string[]) {
  for (const [name, titles] of [
    ["Placed scenes", placed],
    ["Unplaced scenes", unplaced],
  ] as const) {
    await expect(within(page, name)).toHaveCount(titles.length);
    for (const [i, title] of titles.entries()) {
      await expect(within(page, name).nth(i)).toHaveAccessibleName(title);
    }
  }
}

/** A point of the wheel, by its distance from the centre and its angle from the top. */
async function on(page: Page, radius: number, angle: number) {
  const box = await page.getByRole("group", { name: "Wheel" }).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const [unit, radians] = [box.width / SIZE, (angle * Math.PI) / 180];
  return [
    box.x + box.width / 2 + radius * unit * Math.sin(radians),
    box.y + box.height / 2 - radius * unit * Math.cos(radians),
  ] as const;
}

async function hold(page: Page, from: readonly [number, number], to: readonly [number, number]) {
  const [x, y] = await on(page, ...from);
  const [endX, endY] = await on(page, ...to);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 8, y + 8);
  await page.mouse.move((x + endX) / 2, (y + endY) / 2);
  await page.mouse.move(endX, endY, { steps: 3 });
}

async function drag(page: Page, from: readonly [number, number], to: readonly [number, number]) {
  await hold(page, from, to);
  await expect(page.locator('[data-moving="true"]')).not.toHaveCount(0);
  await page.mouse.up();
  await expectEnded(page);
}

/** A drag that comes too soon after another doesn't begin. */
async function expectEnded(page: Page) {
  await expect(page.locator('[data-moving="true"], [data-dnd-dragging]')).toHaveCount(0);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)));
}

// Ash and Snow are in Arrival, Rose is in Storm, each 116 degrees wide. Home has 12 degrees at the
// end, from 348, and no scenes. Fog and Mist are unplaced.
const RING = 400;
const TRACK = 500;

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1400 });
    await page.clock.install();
    await openScenes(page);
    await page.getByRole("tab", { name: "Wheel" }).click();
    await expectWheel(page, ["Ash", "Snow", "Rose"], ["Fog", "Mist"]);
    await page.evaluate(() => scrollTo(0, 0));
  });

  test("a scene goes between two others, and all are equally wide again", async ({ page }) => {
    // From the track into the ring, after Ash.
    await drag(page, [TRACK, 7], [RING, 100]);
    await expectWheel(page, ["Ash", "Fog", "Snow", "Rose"], ["Mist"]);
    await expect(page.getByText("Fog moved: 2 of 3 in Arrival.")).toBeAttached();
    await page.mouse.move(0, 0);
    await expectAccessible(page);
    // Each has a quarter now, and what is at 135 degrees is the second.
    await page.mouse.click(...(await on(page, RING, 135)));
    await expect(scene(page, "Fog")).toHaveAttribute("aria-selected", "true");
    await page.clock.runFor(1000);

    // Round the ring, before Ash, in the same chapter.
    await drag(page, [RING, 225], [RING, 20]);
    await expectWheel(page, ["Snow", "Ash", "Fog", "Rose"], ["Mist"]);
    await page.getByRole("tab", { name: "Scenes" }).click();
    const names = page.getByRole("region", { name: /^Arrival \(3\)/ }).getByRole("row");
    for (const [i, name] of ["Snow", "Ash", "Fog"].entries()) {
      await expect(names.nth(i)).toHaveAccessibleName(name);
    }
    await button(page, "Undo").click();
    await page.getByRole("tab", { name: "Wheel" }).click();
    await expectWheel(page, ["Ash", "Fog", "Snow", "Rose"], ["Mist"]);
    await button(page, "Undo").click();
    await expectWheel(page, ["Ash", "Snow", "Rose"], ["Fog", "Mist"]);
  });

  test("dragged out onto the track, a scene is in no chapter any more", async ({ page }) => {
    await drag(page, [RING, 180], [TRACK, 200]);
    await expectWheel(page, ["Ash", "Rose"], ["Fog", "Mist", "Snow"]);
    // Along the track.
    await drag(page, [TRACK, 35], [TRACK, 10]);
    await expectWheel(page, ["Ash", "Rose"], ["Fog", "Snow", "Mist"]);
    await page.getByRole("tab", { name: "Scenes" }).click();
    await expect(page.getByRole("region", { name: /^Arrival \(1\)/ })).toBeVisible();
    await expect(page.getByRole("region", { name: /^Unplaced \(3\)/ })).toContainText("Snow");
  });

  test("while it is dragged, a line shows where it would land", async ({ page }) => {
    const landing = page.locator("[data-landing]");
    await expect(landing).toHaveCount(0);
    await hold(page, [TRACK, 7], [RING, 100]);
    await expect(landing).toHaveAttribute("data-landing", "after");
    // Into the hub, where nothing lands.
    await page.mouse.move(...(await on(page, 100, 100)));
    await expect(landing).toHaveCount(0);
    await page.mouse.up();
    await hold(page, [TRACK, 7], [RING, 100]);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expectEnded(page);
    await expectWheel(page, ["Ash", "Snow", "Rose"], ["Fog", "Mist"]);
  });

  test("where two chapters meet, a scene joins the one that is shown while dragging", async ({
    page,
  }) => {
    const landing = (chapter: string) => page.locator(`[data-landing-in="${chapter}"]`);
    // On both sides of 232 degrees, where Arrival ends and Storm begins.
    await hold(page, [TRACK, 7], [RING, 228]);
    await expect(landing("carrival")).toBeVisible();
    await expect(page.getByText("End of Arrival")).toBeVisible();
    await page.mouse.move(...(await on(page, RING, 236)));
    await expect(landing("cstorm")).toBeVisible();
    await expect(landing("carrival")).toHaveCount(0);
    await expect(page.getByText("Start of Storm")).toBeVisible();
    await page.mouse.up();
    await expect(page.getByText("Fog moved: 1 of 2 in Storm.")).toBeAttached();
    await expectWheel(page, ["Ash", "Snow", "Fog", "Rose"], ["Mist"]);
    await page.clock.runFor(1000);
    await button(page, "Undo").click();

    await drag(page, [TRACK, 7], [RING, 228]);
    await expect(page.getByText("Fog moved: 3 of 3 in Arrival.")).toBeAttached();
    await expectWheel(page, ["Ash", "Snow", "Fog", "Rose"], ["Mist"]);
  });

  test("a chapter without scenes has a place for some, also beside the top", async ({ page }) => {
    const chapters = page.getByRole("img", { name: /^Chapters: / });
    await expect(chapters).toHaveAccessibleName(
      "Chapters: Arrival, 2 scenes; Storm, 1 scene; Home, 0 scenes.",
    );
    await hold(page, [TRACK, 7], [RING, 356]);
    await expect(page.locator('[data-landing-in="chome"]')).toBeVisible();
    await expect(page.getByText("Into Home")).toBeVisible();
    // On the other side of the top the first chapter begins.
    await page.mouse.move(...(await on(page, RING, 3)));
    await expect(page.getByText("Start of Arrival")).toBeVisible();
    // Given up, nothing has changed.
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expectEnded(page);
    await expectWheel(page, ["Ash", "Snow", "Rose"], ["Fog", "Mist"]);
    await expect(page.locator("[data-landing-in]")).toHaveCount(0);

    await drag(page, [TRACK, 7], [RING, 354]);
    await expect(page.getByText("Fog moved: 1 of 1 in Home.")).toBeAttached();
    await expectWheel(page, ["Ash", "Snow", "Rose", "Fog"], ["Mist"]);
    await page.clock.runFor(1000);
    // The last scene of a chapter leaves its place behind. Rose is the third of four.
    await drag(page, [RING, 225], [TRACK, 200]);
    await expect(chapters).toHaveAccessibleName(/Storm, 0 scenes; Home, 1 scene/);
    await page.clock.runFor(1000);
    await button(page, "Undo").click();
    await button(page, "Undo").click();
    await expectWheel(page, ["Ash", "Snow", "Rose"], ["Fog", "Mist"]);
  });

  test("the keyboard puts a scene in a chapter without any", async ({ page }) => {
    await scene(page, "Fog").focus();
    await page.keyboard.press("Enter");
    const list = page.getByRole("combobox", { name: "Chapter", exact: true });
    await list.focus();
    await list.selectOption("chome");
    await page.keyboard.press("Escape");
    await expectWheel(page, ["Ash", "Snow", "Rose", "Fog"], ["Mist"]);
  });

  test("selected scenes move together", async ({ page }) => {
    await scene(page, "Fog").click();
    await scene(page, "Mist").click({ modifiers: ["Shift"] });
    await drag(page, [TRACK, 7], [RING, 335]);
    await expectWheel(page, ["Ash", "Snow", "Rose", "Fog", "Mist"], []);
    await expect(page.getByText("2 scenes moved.")).toBeAttached();
  });

  test("with some chapters chosen, scenes land only among theirs", async ({ page }) => {
    const bar = page.getByRole("region", { name: "Chapters", exact: true });
    await bar.getByRole("button", { name: "Storm", exact: true }).click();
    await drag(page, [TRACK, 7], [RING, 100]);
    await expect(within(page, "Unplaced scenes")).toHaveCount(2);
    await drag(page, [TRACK, 7], [RING, 250]);
    await expectWheel(page, ["Fog", "Rose"], ["Mist"]);
    await bar.getByRole("button", { name: "Home", exact: true }).click();
    await drag(page, [TRACK, 7], [RING, 100]);
    await expect(within(page, "Unplaced scenes")).toHaveCount(1);
    await drag(page, [TRACK, 7], [RING, 354]);
    await expect(page.getByText("Mist moved: 1 of 1 in Home.")).toBeAttached();
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true });

  test("a finger drags a scene once it is selected", async ({ page }) => {
    await page.clock.install();
    await openScenes(page, example());
    await page.getByRole("tab", { name: "Wheel" }).tap();
    await swipe(page, await on(page, RING, 180), await on(page, RING, 20));
    await expectWheel(page, ["Ash", "Snow", "Rose"], ["Fog", "Mist"]);
    await scene(page, "Snow").tap();
    await swipe(page, await on(page, RING, 180), await on(page, RING, 20));
    await expectWheel(page, ["Snow", "Ash", "Rose"], ["Fog", "Mist"]);
    await expectAccessible(page);
    // Into the chapter without scenes.
    await swipe(page, await on(page, RING, 60), await on(page, RING, 354));
    await expect(page.getByText("Snow moved: 1 of 1 in Home.")).toBeAttached();
  });

  test("chapters share the wheel while none has scenes", async ({ page }) => {
    await page.clock.install();
    await openScenes(page, {
      ...example(),
      scenes: example().scenes.filter(({ chapter }) => !chapter),
    });
    await page.getByRole("tab", { name: "Wheel" }).tap();
    await expectAccessible(page);
    await scene(page, "Fog").tap();
    // Near an edge of the window the page would scroll under the finger.
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await swipe(page, await on(page, TRACK, 7), await on(page, RING, 180));
    await expect(page.getByText("Fog moved: 1 of 1 in Storm.")).toBeAttached();
  });
});
