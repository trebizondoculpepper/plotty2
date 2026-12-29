import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "../accessible.ts";
import { openBlank } from "../open.ts";

const list = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const scene = (page: Page, n: number) =>
  page.getByRole("option", { name: `Scene ${n}`, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function expectLists(page: Page, one: number[], two: number[], unplaced: number[]) {
  for (const [name, scenes] of [
    ["Chapter 1", one],
    ["Chapter 2", two],
    ["Unplaced", unplaced],
  ] as const) {
    await expect(list(page, name).getByRole("option")).toHaveText(
      scenes.map((n) => new RegExp(`Scene ${n}$`)),
    );
  }
}

/** Where the grip of a scene is, and its top and bottom halves. */
async function places(page: Page, n: number) {
  const box = await scene(page, n).boundingBox();
  if (!box) throw new Error(`Scene ${n} doesn't show`);
  const x = box.x + 14;
  return {
    grip: [x, box.y + box.height / 2] as const,
    top: [x, box.y + box.height * 0.25] as const,
    bottom: [x, box.y + box.height * 0.75] as const,
  };
}

async function emptyPlace(page: Page, name: string) {
  const box = await list(page, name).boundingBox();
  if (!box) throw new Error(`${name} doesn't show`);
  return [box.x + 40, box.y + box.height - 10] as const;
}

/** Drags with the mouse, and leaves the button down. */
async function drag(page: Page, n: number, to: readonly [number, number]) {
  const { grip } = await places(page, n);
  await page.mouse.move(...grip);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 5 });
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await openBlank(page);
  await page.getByRole("tab", { name: "Trial moves" }).click();
  await button(page, "Fill the story").click();
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
  await page.clock.runFor(1000);
  // The message about autosave would push the lists down in the middle of a drag.
  await button(page, "Got it").click();
});

test("a scene is dragged before or after another, and one undo brings it back", async ({
  page,
}) => {
  await drag(page, 1, (await places(page, 4)).bottom);
  await expect(scene(page, 4)).toHaveClass(/after/);
  await expectAccessible(page);
  // Nothing changes before the drop.
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
  await page.mouse.up();
  await expectLists(page, [2, 3], [4, 1, 5], [6]);
  await page.clock.runFor(1000);
  await drag(page, 6, (await places(page, 2)).top);
  await expect(scene(page, 2)).toHaveClass(/before/);
  await page.mouse.up();
  await expectLists(page, [6, 2, 3], [4, 1, 5], []);
  await button(page, "Undo").click();
  await expectLists(page, [2, 3], [4, 1, 5], [6]);
  await button(page, "Undo").click();
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
  await button(page, "Redo").click();
  await expectLists(page, [2, 3], [4, 1, 5], [6]);
});

test("the rest of a list takes a scene at its end", async ({ page }) => {
  await drag(page, 1, await emptyPlace(page, "Unplaced"));
  await expect(list(page, "Unplaced")).toHaveClass(/end/);
  await page.mouse.up();
  await expectLists(page, [2, 3], [4, 5], [6, 1]);
  await drag(page, 6, await emptyPlace(page, "Chapter 2"));
  await page.mouse.up();
  await expectLists(page, [2, 3], [4, 5, 6], [1]);
});

test("selected scenes are dragged together, and another one alone", async ({ page }) => {
  await scene(page, 4).click();
  await scene(page, 1).click({ modifiers: ["ControlOrMeta"] });
  await drag(page, 4, (await places(page, 6)).top);
  await expect(page.getByText("2 scenes", { exact: true })).toBeVisible();
  await page.mouse.up();
  await expectLists(page, [2, 3], [5], [1, 4, 6]);
  await expect(page.getByRole("status").filter({ hasText: "2 scenes moved." })).toHaveCount(1);
  await expect(scene(page, 4)).toHaveAttribute("aria-selected", "true");
  await drag(page, 5, (await places(page, 2)).top);
  await page.mouse.up();
  await expectLists(page, [5, 2, 3], [], [1, 4, 6]);
});

test("Escape stops a drag, and a drop elsewhere or in the same place changes nothing", async ({
  page,
}) => {
  await scene(page, 2).click();
  await drag(page, 1, (await places(page, 5)).top);
  await expect(scene(page, 5)).toHaveClass(/before/);
  await page.keyboard.press("Escape");
  await expect(scene(page, 5)).not.toHaveClass(/before/);
  await page.mouse.up();
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
  // Escape closes one thing at a time.
  await expect(scene(page, 2)).toHaveAttribute("aria-selected", "true");

  await drag(page, 1, [600, 5]);
  await page.mouse.up();
  await drag(page, 1, (await places(page, 2)).top);
  await page.mouse.up();
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
  // The only step is still the one that filled the story.
  await button(page, "Undo").click();
  await expect(page.getByRole("option")).toHaveCount(0);
});

test("a click on the grip selects the scene", async ({ page }) => {
  const { grip } = await places(page, 2);
  await page.mouse.click(...grip);
  await expect(scene(page, 2)).toHaveAttribute("aria-selected", "true");
});

test("the keys move the selected scenes, and the focus goes along", async ({ page }) => {
  await scene(page, 3).click();
  await page.keyboard.press("ControlOrMeta+ArrowRight");
  await expectLists(page, [1, 2], [4, 3, 5], [6]);
  await expect(scene(page, 3)).toBeFocused();
  await expect(page.getByText("Scene 3 moved: 2 of 3 in Untitled chapter.")).toHaveCount(1);
  await page.clock.runFor(1000);
  await page.keyboard.press("ControlOrMeta+ArrowLeft");
  await expectLists(page, [1, 2], [3, 4, 5], [6]);
  await page.clock.runFor(1000);
  await page.keyboard.press("u");
  await expectLists(page, [1, 2], [4, 5], [6, 3]);
  await expect(scene(page, 3)).toBeFocused();
  await expect(page.getByText("Scene 3 moved: 2 of 2 of the unplaced scenes.")).toHaveCount(1);
  await page.keyboard.press("ControlOrMeta+ArrowRight");
  await expect(page.getByText("Nothing moved.")).toHaveCount(1);
  await expectAccessible(page);
  await page.keyboard.press("ControlOrMeta+z");
  await expectLists(page, [1, 2], [3, 4, 5], [6]);
  await page.keyboard.press("ControlOrMeta+z");
  await expectLists(page, [1, 2], [4, 3, 5], [6]);
});

test("while someone types, the keys belong to the text", async ({ page }) => {
  await scene(page, 1).click();
  await page.getByRole("textbox", { name: "Something to type" }).focus();
  await page.keyboard.type("u");
  await page.keyboard.press("ControlOrMeta+ArrowRight");
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true });

  test("a finger drags by the grip, and scrolls elsewhere", async ({ page }) => {
    const finger = await page.context().newCDPSession(page);
    const swipe = async (from: readonly [number, number], to: readonly [number, number]) => {
      const point = (at: number) => [
        { x: from[0] + (to[0] - from[0]) * at, y: from[1] + (to[1] - from[1]) * at },
      ];
      await finger.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(0) });
      for (const at of [0.2, 0.4, 0.6, 0.8, 1]) {
        await finger.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: point(at),
        });
        await page.clock.runFor(50);
      }
      await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    await swipe((await places(page, 1)).grip, (await places(page, 5)).top);
    await expectLists(page, [2, 3], [4, 1, 5], [6]);
    const { grip } = await places(page, 2);
    await swipe([grip[0] + 80, grip[1]], [grip[0] - 40, grip[1]]);
    await expectLists(page, [2, 3], [4, 1, 5], [6]);
    await expectAccessible(page);
  });
});
