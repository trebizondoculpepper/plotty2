import { books, myStories, showMyStories } from "./myStories.ts";
import { chooseInMenu, loadFile } from "./open.ts";
import { expectAutosaved } from "./autosaved.ts";
import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { middleOf, SIZE, STORY_RIM, TRACK, UNPLACED_RIM } from "../src/features/wheel/geometry.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { swipe } from "./touch.ts";
import { gripAt } from "./wheelGrip.ts";
import { expectInFile } from "./storyTitle.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const rotate = (page: Page) => page.getByRole("slider", { name: "Rotate Story" });
const unplacedTo = (page: Page) => page.getByRole("slider", { name: "Rotate Unplaced" });
const drawing = (page: Page) => page.getByRole("group", { name: "Wheel", exact: true });
const placed = (page: Page) =>
  page.getByRole("group", { name: "Placed scenes", exact: true }).getByRole("option");
const shape = (page: Page, name: string) =>
  scene(page, name).locator("path").first().getAttribute("d");

/** A point of the wheel, by its distance from the centre and its angle from the top. */
async function on(page: Page, radius: number, angle: number) {
  const box = await drawing(page).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const [unit, radians] = [box.width / SIZE, (angle * Math.PI) / 180];
  return [
    box.x + box.width / 2 + radius * unit * Math.sin(radians),
    box.y + box.height / 2 - radius * unit * Math.cos(radians),
  ] as const;
}

async function expectTop(page: Page, name: string) {
  await page.mouse.click(...(await on(page, 400, 0)));
  await expect(scene(page, name)).toHaveAttribute("aria-selected", "true");
}

// Ash, Snow and Rose are 116 degrees wide each, and the empty chapter Home has the last 12.
test("each story keeps its angle, also through a refresh and when another one was open", async ({
  page,
}) => {
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await rotate(page).fill("90");
  await expectAutosaved(page);
  await page.reload();
  await expect(rotate(page)).toHaveValue("90");

  // Another one with the same title begins unturned, and keeps its own.
  await loadFile(page, example());
  await expect(rotate(page)).toHaveValue("0");
  await rotate(page).fill("200");
  const other = async () => {
    await showMyStories(page);
    await books(page).filter({ hasNotText: "Open now" }).locator("[data-cover]").press("Enter");
    await expect(myStories(page)).toHaveCount(0);
  };
  await other();
  await expect(rotate(page)).toHaveValue("90");
  await button(page, "Reset").click();
  await other();
  await expect(rotate(page)).toHaveValue("200");
  await other();
  await expect(rotate(page)).toHaveValue("0");
  await expect(button(page, "Reset")).toBeDisabled();
  await other();
  await expectAutosaved(page);
  await page.reload();
  await expect(rotate(page)).toHaveValue("200");
});

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1400 });
    await page.clock.install();
    await openScenes(page);
    await page.getByRole("tab", { name: "Wheel" }).click();
    await expect(placed(page)).toHaveCount(3);
    await page.evaluate(() => scrollTo(0, 0));
  });

  for (const key of ["ArrowLeft", "ArrowRight"]) {
    test(key + " interrupts Reset at the visible angle", async ({ page }) => {
      await rotate(page).fill("120");
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
      await button(page, "Reset").click();
      await page.clock.runFor(144);
      await page.keyboard.press(key);
      const held = Number(await rotate(page).inputValue());
      expect(held).toBeGreaterThan(35);
      expect(held).toBeLessThan(90);
      await page.clock.runFor(500);
      await expect(rotate(page)).toHaveValue(String(held));
    });
  }

  test("one Reset moves both rings and yields to a fresh turn", async ({ page }) => {
    await loadFile(page, example());
    await expect(page.getByRole("button", { name: /^Turn both/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Reset/ })).toHaveCount(1);
    await unplacedTo(page).fill("120");
    await expect(button(page, "Reset")).toBeEnabled();
    await rotate(page).fill("350");
    const before = await shape(page, "Fog");
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
    await button(page, "Reset").click();
    await page.clock.runFor(150);
    expect(await shape(page, "Fog")).not.toBe(before);
    await rotate(page).fill("42");
    const held = await shape(page, "Fog");
    await page.clock.runFor(500);
    expect(await shape(page, "Fog")).toBe(held);
    await expect(rotate(page)).toHaveValue("42");
  });

  test("any scene comes to the top with the keys, and Reset puts the wheel back", async ({
    page,
  }) => {
    await loadFile(page, example());
    const before = await Promise.all(["Ash", "Fog"].map((name) => shape(page, name)));
    await expect(rotate(page)).toHaveAttribute("aria-valuetext", "0°, Ash at the top");
    await expect(button(page, "Reset")).toBeDisabled();
    await expect(button(page, "Scene to the top")).toBeDisabled();

    for (const name of ["Ash", "Snow", "Rose"]) {
      // With none selected, the first one, and then the next of the last that was clicked.
      // The one that Tab reaches.
      await placed(page).and(page.locator('[tabindex="0"]')).focus();
      await page.keyboard.press("ArrowRight");
      await expect(scene(page, name)).toBeFocused();
      await button(page, `Scene to the top: ${name}`).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByText(`${name} is at the top.`)).toBeAttached();
      await expect(rotate(page)).toHaveAttribute(
        "aria-valuetext",
        new RegExp(`, ${name} at the top$`),
      );
      await expect(button(page, `Scene to the top: ${name}`)).toBeFocused();
      // What is drawn there is what a click finds.
      await expectTop(page, name);
      await expect(placed(page)).toHaveText([/Ash/, /Snow/, /Rose/]);
    }
    expect(await shape(page, "Ash")).not.toBe(before[0]);
    // What waits outside stays where it was.
    expect(await shape(page, "Fog")).toBe(before[1]);
    await expect(unplacedTo(page)).toHaveValue("0");
    await expect(button(page, "Reset")).toBeEnabled();
    await expectAccessible(page);

    await button(page, "Reset").focus();
    await page.keyboard.press("Enter");
    await expect(rotate(page)).toBeFocused();
    await expect.poll(() => shape(page, "Ash")).toBe(before[0]);
    expect(await shape(page, "Fog")).toBe(before[1]);
    await page.keyboard.press("ArrowRight");
    await expect(rotate(page)).toHaveValue("1");
    await expect(rotate(page)).toHaveAttribute("aria-valuetext", "1°");

    // An unplaced scene turns only what waits outside. Fog is at 7 degrees and Mist at 21.
    await unplacedTo(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(unplacedTo(page)).toHaveAttribute("aria-valuetext", "1°");
    await scene(page, "Mist").click();
    await button(page, "Scene to the top: Mist").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Mist is at the top.")).toBeAttached();
    await expect(unplacedTo(page)).toHaveAttribute("aria-valuetext", "339°, Mist at the top");
    await expect(rotate(page)).toHaveValue("1");
    await page.mouse.click(...(await on(page, 500, 346)));
    await expect(scene(page, "Fog")).toHaveAttribute("aria-selected", "true");
    await expectAccessible(page);
    await button(page, "Reset").focus();
    await page.keyboard.press("Enter");
    await expect(rotate(page)).toBeFocused();
    await expect.poll(() => shape(page, "Fog")).toBe(before[1]);
    await expect(rotate(page)).toHaveValue("0");
    await expect(button(page, "Reset")).toBeDisabled();

    // One that moves on as another goes isn't at the top any more, though nothing turned.
    await scene(page, "Ash").click();
    await button(page, "Scene to the top: Ash").click();
    await expect(page.getByText("Ash is at the top.")).toBeAttached();
    const angle = await rotate(page).inputValue();
    await scene(page, "Snow").click();
    await page.keyboard.press("Delete");
    await expect(placed(page)).toHaveCount(2);
    await expect(page.getByText("Ash is at the top.")).toHaveCount(0);
    await expect(rotate(page)).toHaveValue(angle);
    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    // None of it changed the story.
    await expectInFile(page, true);
  });

  test("a scene that is dropped lands where it is on the turned wheel", async ({ page }) => {
    await rotate(page).fill("180");
    const [x, y] = await gripAt(page, await on(page, 500, 7));
    // Ash is from 181 to 296 now, and Snow goes on from there.
    const [endX, endY] = await on(page, 400, 285);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 8, y + 8);
    await page.mouse.move(endX, endY, { steps: 4 });
    await expect(page.getByText("In Arrival", { exact: true })).toBeVisible();
    await expect(page.locator('[data-landing="after"]')).toHaveCount(1);
    await expect(page.locator('[data-landing-in="carrival"]')).toHaveCount(1);
    await page.mouse.up();
    await expect(placed(page)).toHaveText([/Ash/, /Fog/, /Snow/, /Rose/]);
    await expect(rotate(page)).toHaveValue("180");
  });

  test("a sideways swipe turns it, and up and down scrolls the page", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.mouse.move(...(await on(page, 300, 0)));
    await page.mouse.wheel(-200, 10);
    await expect(rotate(page)).toHaveValue("50");
    await page.mouse.wheel(400, 0);
    await expect(rotate(page)).toHaveValue("310");
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.mouse.wheel(10, 200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    await expect(rotate(page)).toHaveValue("310");
  });

  test("a twist turns it, but the little one of a pinch doesn’t", async ({ page }) => {
    // Only Safari sends these.
    const twist = (...angles: readonly number[]) =>
      drawing(page).evaluate((wheel, rotations) => {
        wheel.dispatchEvent(new Event("gesturestart"));
        for (const rotation of rotations) {
          wheel.dispatchEvent(Object.assign(new Event("gesturechange"), { rotation }));
        }
      }, angles);
    await twist(2, 6, 9);
    await expect(rotate(page)).toHaveValue("0");
    await twist(5, 12, 40);
    await expect(rotate(page)).toHaveValue("30");
    await twist(-15, -20);
    await expect(rotate(page)).toHaveValue("20");
  });

  test("the angle stays while the author looks at the chapters or at another view", async ({
    page,
  }) => {
    await rotate(page).fill("90");
    await chooseLayout(page, "By chapter");
    await chooseLayout(page, "Book");
    await expect(rotate(page)).toHaveValue("90");
    await page.getByRole("tab", { name: "Scenes" }).click();
    await page.getByRole("tab", { name: "Wheel" }).click();
    await expect(rotate(page)).toHaveValue("90");
  });
});

test.describe("by its rings", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1400 });
    await openScenes(page);
    await page.getByRole("tab", { name: "Wheel" }).click();
    await page.evaluate(() => scrollTo(0, 0));
  });

  const RIM_MIDDLE = middleOf(STORY_RIM);
  const degrees = async (page: Page) => Number(await rotate(page).inputValue());

  test("the story follows the pointer round and round, and stays where it is let go", async ({
    page,
  }) => {
    await loadFile(page, example());
    const before = await shape(page, "Ash");
    await scene(page, "Snow").click();
    await page.mouse.move(...(await on(page, RIM_MIDDLE, 40)));
    await page.mouse.down();
    // Once round and a bit more, and then back past the start.
    for (const angle of [90, 150, 210, 270, 330, 390, 450, 390, 330, 270, 210, 150, 90, 10]) {
      // The pointer doesn't have to stay on the rim.
      // oxlint-disable-next-line no-await-in-loop
      await page.mouse.move(...(await on(page, angle % 60 === 0 ? 300 : RIM_MIDDLE, angle)));
      const expected = (angle - 40 + 360) % 360;
      // oxlint-disable-next-line no-await-in-loop
      await expect.poll(async () => Math.abs((await degrees(page)) - expected)).toBeLessThan(2);
    }
    await page.mouse.up();
    const left = await degrees(page);
    await page.mouse.move(...(await on(page, RIM_MIDDLE, 200)));
    expect(await degrees(page)).toBe(left);
    await expect(rotate(page)).toHaveAttribute("aria-valuetext", /°, .+ at the top$/);
    await expect(unplacedTo(page)).toHaveValue("0");

    // It is only the view that turned, and what was selected still is.
    await expect(scene(page, "Snow")).toHaveAttribute("aria-selected", "true");
    await expect(placed(page)).toHaveText([/Ash/, /Snow/, /Rose/]);
    await expectAccessible(page);
    await button(page, "Reset").click();
    await expect(rotate(page)).toHaveValue("0");
    await expect.poll(() => shape(page, "Ash")).toBe(before);
    await expectInFile(page, true);
  });

  test("a scene that is dragged moves, and doesn’t turn the wheel", async ({ page }) => {
    await page.mouse.move(...(await gripAt(page, await on(page, 500, 7))));
    await page.mouse.down();
    await page.mouse.move(...(await on(page, 480, 20)), { steps: 3 });
    // Over the rim, and then onto the ring.
    await page.mouse.move(...(await on(page, RIM_MIDDLE, 60)), { steps: 3 });
    await page.mouse.move(...(await on(page, 400, 105)), { steps: 3 });
    await page.mouse.up();
    await expect(placed(page)).toHaveCount(4);
    await expect(rotate(page)).toHaveValue("0");
  });

  test("each ring turns its own part, and the corners turn both", async ({ page }) => {
    const hold = async (radius: number, from: number, to: number) => {
      await page.mouse.move(...(await on(page, radius, from)));
      await page.mouse.down();
      await page.mouse.move(...(await on(page, radius, to)), { steps: 4 });
      await page.mouse.up();
    };
    const expectTurns = async (story: number, unplaced: number) => {
      await expect.poll(async () => Math.abs((await degrees(page)) - story)).toBeLessThan(2);
      const other = async () => Number(await unplacedTo(page).inputValue());
      await expect.poll(async () => Math.abs((await other()) - unplaced)).toBeLessThan(2);
    };
    const [ash, fog] = [await shape(page, "Ash"), await shape(page, "Fog")];
    await hold(middleOf(UNPLACED_RIM), 200, 230);
    await expectTurns(0, 30);
    expect(await shape(page, "Ash")).toBe(ash);
    expect(await shape(page, "Fog")).not.toBe(fog);
    await hold(middleOf(STORY_RIM), 200, 260);
    await expectTurns(60, 30);
    // Both across the top, and the distance between them stays.
    await hold(610, 215, 145);
    await expectTurns(350, 320);
    await expectInFile(page, true);
  });

  test("with Shift either ring turns both, and Escape puts both back", async ({ page }) => {
    const both = async () => [await degrees(page), Number(await unplacedTo(page).inputValue())];
    const expectBoth = (story: number, unplaced: number) =>
      expect
        .poll(async () => {
          const [one, other] = await both();
          return Math.max(Math.abs(one - story), Math.abs(other - unplaced));
        })
        .toBeLessThan(2);
    const places = await placed(page).allTextContents();
    await scene(page, "Snow").click();
    await unplacedTo(page).fill("340");

    for (const rim of [STORY_RIM, UNPLACED_RIM]) {
      const [story, unplaced] = await both();
      await page.mouse.move(...(await on(page, middleOf(rim), 200)));
      await page.keyboard.down("Shift");
      await page.mouse.down();
      await page.mouse.move(...(await on(page, middleOf(rim), 215)), { steps: 3 });
      // It counts when the drag begins, and not later.
      await page.keyboard.up("Shift");
      await page.mouse.move(...(await on(page, middleOf(rim), 240)), { steps: 3 });
      await expectBoth((story + 40) % 360, (unplaced + 40) % 360);
      // By as much to the last degree, so each scene is still beside the same place.
      const [one, other] = await both();
      expect((other - one + 360) % 360).toBe(340);
      await page.mouse.up();
      await expect(scene(page, "Snow")).toHaveAttribute("aria-selected", "true");
    }
    expect(await page.evaluate(() => getSelection()?.toString())).toBe("");

    const before = await both();
    await page.mouse.move(...(await on(page, middleOf(STORY_RIM), 200)));
    await page.keyboard.down("Shift");
    await page.mouse.down();
    await page.mouse.move(...(await on(page, middleOf(STORY_RIM), 300)), { steps: 3 });
    expect(await both()).not.toEqual(before);
    await page.keyboard.press("Escape");
    await page.keyboard.up("Shift");
    expect(await both()).toEqual(before);
    // The pointer is still down, and holds nothing any more.
    await page.mouse.move(...(await on(page, middleOf(STORY_RIM), 330)));
    await page.mouse.up();
    expect(await both()).toEqual(before);
    await expect(scene(page, "Snow")).toHaveAttribute("aria-selected", "true");

    // Back where it began, the wheel is too.
    const start = await on(page, middleOf(STORY_RIM), 200);
    await page.mouse.move(...start);
    await page.mouse.down();
    await page.mouse.move(...(await on(page, middleOf(STORY_RIM), 230)), { steps: 3 });
    expect(await both()).not.toEqual(before);
    await page.mouse.move(...start);
    expect(await both()).toEqual(before);
    await page.mouse.up();

    // The next drag without Shift turns one again.
    await page.mouse.move(...(await on(page, middleOf(STORY_RIM), 200)));
    await page.mouse.down();
    await page.mouse.move(...(await on(page, middleOf(STORY_RIM), 230)), { steps: 3 });
    const [story, unplaced] = await both();
    expect(unplaced).toBe(before[1]);
    expect(Math.abs(story - ((before[0] + 30) % 360))).toBeLessThan(2);
    // What turns the other one meanwhile counts, and stays when this drag is called off.
    await unplacedTo(page).fill("5");
    await page.mouse.move(...(await on(page, middleOf(STORY_RIM), 250)));
    expect((await both())[1]).toBe(5);
    // The browser takes the pointer away, as it does when a second finger comes.
    expect(await both()).not.toEqual(before);
    await page
      .locator('[data-rim="the story"]')
      .dispatchEvent("pointercancel", { pointerId: 1, bubbles: true });
    expect(await both()).toEqual([before[0], 5]);
    await page.mouse.up();
    expect(await placed(page).allTextContents()).toEqual(places);
    await expectInFile(page, true);
  });

  test("the band of a chapter and the track beside a ring do what they did", async ({ page }) => {
    // On the very edge of the band, and of the track.
    await page.mouse.click(...(await on(page, 454, 60)), { button: "right" });
    await expect(page.getByRole("menu")).toContainText("Chapter Inspector");
    await page.keyboard.press("Escape");
    await page.mouse.dblclick(...(await on(page, TRACK.inner + 3, 200)));
    await expect(scene(page, "New Card")).toHaveCount(1);
    await expect(rotate(page)).toHaveValue("0");
    await expect(unplacedTo(page)).toHaveValue("0");
  });

  test("a single chapter has no band, and its story still has a ring", async ({ page }) => {
    const { chapters, scenes, ...rest } = example();
    const [arrival] = chapters;
    await loadFile(page, {
      ...rest,
      chapters: [arrival],
      scenes: scenes.filter(({ chapter }) => chapter === arrival.id || chapter === null),
    });
    await expect(scene(page, "Rose")).toHaveCount(0);
    await expect(page.getByRole("group", { name: "Chapters", exact: true })).toHaveCount(0);
    await page.mouse.move(...(await on(page, RIM_MIDDLE, 40)));
    await page.mouse.down();
    await page.mouse.move(...(await on(page, RIM_MIDDLE, 85)), { steps: 3 });
    await page.mouse.up();
    await expect(rotate(page)).toHaveValue(/^4[456]$/);
    await expect(unplacedTo(page)).toHaveValue("0");
  });

  for (const width of [1300, 320])
    test(`at ${width} pixels no ring lies over another part`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1400 });
      await expect
        .poll(async () => (await drawing(page).boundingBox())?.width)
        .toBeLessThanOrEqual(width);
      const readReaches = () =>
        page.locator("[data-reach]").evaluateAll((parts) =>
          parts.map((part) => {
            const [outer, inner] = [...(part.getAttribute("d") ?? "").matchAll(/M 0 -([\d.]+)/g)];
            return { inner: Number(inner[1]), outer: Number(outer[1]) };
          }),
        );
      const pixel = ((await drawing(page).boundingBox())?.width ?? 0) / SIZE;
      // The rings are drawn for the new width a moment after it is there.
      await expect
        .poll(async () => {
          const [, { inner, outer }] = await readReaches();
          return (outer - inner) * pixel;
        })
        .toBeGreaterThanOrEqual(23.9);
      const [corners, unplaced, story] = await readReaches();
      expect(story).toEqual({ inner: 456, outer: TRACK.inner });
      expect(unplaced.inner).toBe(TRACK.outer);
      expect(corners.inner).toBe(unplaced.outer);
      expect((corners.outer - corners.inner) * pixel).toBeGreaterThanOrEqual(23.9);
      if (width === 1300) expect((story.outer - story.inner) * pixel).toBeGreaterThanOrEqual(24);
      // Where a ring is narrower than a finger, these do the same.
      for (const slider of [rotate(page), unplacedTo(page)])
        // oxlint-disable-next-line no-await-in-loop -- one after the other
        expect((await slider.boundingBox())?.height).toBeGreaterThanOrEqual(24);
      await expectAccessible(page);
    });
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a finger on a ring turns its part, and one on the scenes scrolls the page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.clock.install();
    await openScenes(page);
    await page.getByRole("tab", { name: "Wheel" }).tap();
    await drawing(page).evaluate((element) => element.scrollIntoView({ block: "center" }));
    const scrolled = await page.evaluate(() => scrollY);
    const sixty = /^(5[89]|6[012])$/;
    const story = middleOf(STORY_RIM);
    await swipe(page, await on(page, story, 60), await on(page, story, 120));
    await expect(rotate(page)).toHaveValue(sixty);
    await expect(unplacedTo(page)).toHaveValue("0");
    const outside = middleOf(UNPLACED_RIM);
    await swipe(page, await on(page, outside, 60), await on(page, outside, 120));
    await expect(unplacedTo(page)).toHaveValue(sixty);
    await expect(rotate(page)).toHaveValue(sixty);
    expect(await page.evaluate(() => scrollY)).toBe(scrolled);
    await swipe(page, await on(page, 300, 60), await on(page, 300, 120));
    await expect.poll(() => page.evaluate(() => scrollY)).not.toBe(scrolled);
    await expect(rotate(page)).toHaveValue(sixty);
  });

  test("a finger turns the wheel and brings a scene to the top", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openScenes(page);
    await page.getByRole("tab", { name: "Wheel" }).tap();
    const box = await rotate(page).boundingBox();
    await rotate(page).tap({ position: { x: (box?.width ?? 0) / 2, y: (box?.height ?? 0) / 2 } });
    await expect(rotate(page)).not.toHaveValue("0");
    await scene(page, "Rose").tap();
    await button(page, "Scene to the top: Rose").tap();
    await expect(rotate(page)).toHaveAttribute("aria-valuetext", /Rose at the top$/);
    await button(page, "Reset").tap();
    await expect(rotate(page)).toHaveValue("0");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page);
  });
});
