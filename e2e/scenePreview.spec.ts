import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";

/** Ash has everything, Snow a précis, and Fog, which is unplaced, a tag. */
function detailed(): Story {
  const story = example();
  const tag = (id: string, name: string, icon: string) => ({
    ...{ id, name, icon, color: "#cfe2cf" as const, description: "", otherNames: [], notes: "" },
    type: "location" as const,
  });
  const link = (id: string) => ({ tag: id, intensity: 5 as const, role: "" });
  const more: Record<string, Partial<Story["scenes"][number]>> = {
    sash: {
      precis: "<p>Ash finds a <b>key</b>.</p><p>Nobody sees it.</p>",
      text: "<p>It was cold &amp; dark.</p>",
      tags: [link("tann"), link("tkey")],
    },
    ssnow: { precis: "<p>It snows.</p>" },
    sfog: { tags: [link("tann")] },
  };
  return {
    ...story,
    // Its concepts name the quarters.
    guide: "story-circle",
    tags: [tag("tann", "Ann", "🙂"), tag("tkey", "Key", "🔑")],
    scenes: story.scenes.map((scene) => ({ ...scene, ...more[scene.id] })),
  };
}

async function openWheel(page: Page) {
  await openScenes(page, detailed());
  await page.getByRole("tab", { name: "Wheel" }).click();
}

const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const preview = (page: Page) => page.getByRole("tooltip");
const kept = (page: Page, name: string) =>
  page.getByRole("region", { name: `Details of ${name}`, exact: true });
const allKept = (page: Page) => page.getByRole("region", { name: /^Details of / });
const chosen = (page: Page) =>
  page.getByRole("listbox", { name: "Scenes" }).getByRole("option", { selected: true });
const ASH =
  /^Ash\s*Ash finds a key\.\s*Nobody sees it\.\s*5 words\s*🙂 Ann\s*🔑 Key\s*Arrival · Familiar$/;

/** Which details cover a grip that shows, or come nearer to it than the gap. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const grips = document.querySelectorAll('[data-grip]:not([data-shown="false"])');
    return [...document.querySelectorAll<HTMLElement>("[data-details]")].flatMap((card) => {
      const one = card.getBoundingClientRect();
      const isNear = [...grips].some((grip) => {
        const other = grip.getBoundingClientRect();
        return (
          one.left < other.right + 11 &&
          other.left < one.right + 11 &&
          one.top < other.bottom + 11 &&
          other.top < one.bottom + 11
        );
      });
      return isNear ? [card.dataset.details] : [];
    });
  });
const gripOf = (page: Page, id: string) =>
  page.locator(`[data-part="grip"][data-shown="true"][data-scene="${id}"]`);
const middleOf = async (what: Locator) => {
  const box = await what.boundingBox();
  if (!box) throw new Error("Not on the page");
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};

for (const [width, height] of [
  [1300, 1000],
  [1000, 640],
  [560, 700],
])
  test(`in a window of ${width} by ${height}, the way to each grip is free, and dragging begins`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openWheel(page);
    const turn = page.getByRole("slider", { name: "Rotate Story" });
    // One page has one angle and one scene under the pointer at a time.
    /* oxlint-disable no-await-in-loop */
    for (const angle of ["0", "130"]) {
      await turn.fill(angle);
      await page.getByRole("slider", { name: "Rotate Unplaced" }).fill(angle);
      for (const id of ["sash", "ssnow", "srose", "sfog", "smist"]) {
        const [x, y] = await middleOf(page.locator(`[role="option"][data-scene="${id}"] > path`));
        const isOn = await page.evaluate(
          ([left, top, wanted]) =>
            document
              .elementFromPoint(Number(left), Number(top))
              ?.closest<SVGElement>("[data-scene]")?.dataset.scene === wanted,
          [x, y, id],
        );
        // Out of the window, or under the controls.
        if (!isOn) continue;
        await page.mouse.move(x, y);
        await expect(preview(page)).toHaveAttribute("data-details", id);
        expect(await covered(page), `${id} at ${angle}`).toEqual([]);
        const before = await preview(page).boundingBox();
        const bar = await page.locator('[data-part="top"]').boundingBox();
        expect(before?.y, `${id} at ${angle}`).toBeGreaterThanOrEqual(
          (bar?.y ?? 0) + (bar?.height ?? 0),
        );
        const [gripX, gripY] = await middleOf(gripOf(page, id));
        if (gripX < 0 || gripY < 0 || gripX > width || gripY > height) continue;
        await page.mouse.move(gripX, gripY, { steps: 6 });
        await page.waitForTimeout(350);
        await expect(preview(page)).toHaveAttribute("data-details", id);
        expect(await preview(page).boundingBox(), `${id} at ${angle}`).toEqual(before);
      }
    }
    /* oxlint-enable no-await-in-loop */
    await turn.fill("0");
    const ash = page.locator('[role="option"][data-scene="sash"] > path');
    await ash.scrollIntoViewIfNeeded();
    await page.mouse.move(...(await middleOf(ash)));
    await expect(preview(page)).toBeVisible();
    const [x, y] = await middleOf(gripOf(page, "sash"));
    await page.mouse.move(x, y, { steps: 4 });
    await expect(preview(page)).toBeVisible();
    await page.mouse.down();
    await page.mouse.move(x + 30, y + 30, { steps: 5 });
    await expect(page.locator('[role="option"][data-moving="true"]')).toHaveCount(1);
    await page.keyboard.press("Escape");
    await page.mouse.up();
  });

test("details that stay open cover no grip of the selected scenes, and follow when the wheel turns", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await openWheel(page);
  await scene(page, "Ash").focus();
  await page.keyboard.press("ArrowRight");
  for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Space");
  await expect(allKept(page)).toHaveCount(5);
  await expect(page.locator('[data-part="grip"][data-shown="true"]')).toHaveCount(5);
  expect(await covered(page)).toEqual([]);
  // One page has one angle at a time.
  /* oxlint-disable no-await-in-loop */
  for (const angle of ["45", "120", "270"]) {
    await page.getByRole("slider", { name: "Rotate Story" }).fill(angle);
    await page.getByRole("slider", { name: "Rotate Unplaced" }).fill(angle);
    expect(await covered(page), angle).toEqual([]);
  }
  /* oxlint-enable no-await-in-loop */
  await page.evaluate(() => scrollTo(0, 200));
  await expect.poll(() => covered(page)).toEqual([]);
});

test("in a very low window the details are cut to the title, and still described in full", async ({
  page,
}) => {
  // Wide enough for the ring to show beside the tools.
  await page.setViewportSize({ width: 1300, height: 140 });
  await openWheel(page);
  const ash = page.locator('[role="option"][data-scene="sash"] > path');
  await ash.scrollIntoViewIfNeeded();
  const [x] = await middleOf(ash);
  await page.mouse.move(x, 110);
  await expect(preview(page)).toBeVisible();
  await expect(preview(page)).toHaveAttribute("data-short", "");
  expect((await preview(page).boundingBox())?.height).toBeLessThan(60);
  await expect(scene(page, "Ash")).toHaveAccessibleDescription(/Ash finds a key.*5 words.*Ann/);
  expect(await covered(page)).toEqual([]);
  // The keys bring all of it, also right after.
  await scene(page, "Ash").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(preview(page)).toHaveAttribute("data-by", "keys");
  await expect(preview(page)).not.toHaveAttribute("data-short");
  await page.keyboard.press("ArrowLeft");
  // One that is kept has a button, and is never cut.
  await page.keyboard.press("Space");
  await expect(kept(page, "Ash")).not.toHaveAttribute("data-short");
  const close = page.getByRole("button", { name: "Close details of Ash" });
  await close.focus();
  expect((await close.boundingBox())?.width).toBeGreaterThanOrEqual(24);
  await page.keyboard.press("Enter");
  await expect(allKept(page)).toHaveCount(0);
});

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1300, height: 1000 } });

  test("the pointer brings the details, which wait for it and close with Escape", async ({
    page,
  }) => {
    await openWheel(page);
    await scene(page, "Ash").hover();
    await expect(preview(page)).toHaveText(ASH);
    await expect(scene(page, "Ash")).toHaveAccessibleDescription(/Ash finds a key.*5 words.*Ann/);
    await expectAccessible(page);
    // The pointer can go to them, and they stay.
    const box = (await preview(page).boundingBox())!;
    await page.mouse.move(box.x + 20, box.y + 20, { steps: 4 });
    await page.waitForTimeout(500);
    await expect(preview(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(preview(page)).toHaveCount(0);

    await scene(page, "Fog").hover();
    await expect(preview(page)).toHaveText(/^Fog\s*🙂 Ann\s*Unplaced$/);
    await page.getByRole("heading", { level: 1 }).hover();
    await expect(preview(page)).toHaveCount(0);
    // A click selects, and the details aren't in its way.
    await scene(page, "Snow").hover();
    await expect(preview(page)).toBeVisible();
    await scene(page, "Snow").click();
    await expect(preview(page)).toHaveCount(0);
    await expect(scene(page, "Snow")).toHaveAttribute("aria-selected", "true");
  });

  test("details of several scenes stay open beside the wheel, and never cover each other", async ({
    page,
  }) => {
    await openWheel(page);
    await scene(page, "Ash").focus();
    await page.keyboard.press("ArrowRight");
    for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+ArrowRight");
    await expect(chosen(page)).toHaveCount(5);
    await page.keyboard.press("Space");
    await expect(allKept(page)).toHaveCount(5);
    const boxes = await allKept(page).evaluateAll((cards) =>
      cards.map((card) => {
        const { left, right, top, bottom } = card.getBoundingClientRect();
        return { left, right, top, bottom };
      }),
    );
    boxes.forEach((one, i) => {
      expect(one.left).toBeGreaterThanOrEqual(0);
      expect(one.right).toBeLessThanOrEqual(1300);
      for (const other of boxes.slice(i + 1)) {
        const isApart =
          one.right <= other.left ||
          other.right <= one.left ||
          one.bottom <= other.top ||
          other.bottom <= one.top;
        expect(isApart).toBe(true);
      }
    });
    await expectAccessible(page);
    await kept(page, "Snow").click({ position: { x: 20, y: 20 } });
    await expect(allKept(page)).toHaveCount(4);
    await page.keyboard.press("Escape");
    await expect(allKept(page)).toHaveCount(0);
    await expect(chosen(page)).toHaveCount(0);
  });

  test("the keys show details, keep them open and close them", async ({ page }) => {
    await openWheel(page);
    await scene(page, "Ash").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(preview(page)).toHaveText(/^Snow/);
    await page.keyboard.press("Escape");
    await expect(preview(page)).toHaveCount(0);
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(preview(page)).toHaveText(/^Snow\s*It snows\.\s*Arrival · Unfamiliar$/);
    await page.keyboard.press("Space");
    await expect(page.getByText("Details of Snow stay open.")).toBeAttached();
    await expect(kept(page, "Snow")).toContainText("It snows.");
    await expect(preview(page)).toHaveCount(0);
    await expect(scene(page, "Snow")).toBeFocused();
    await page.getByRole("button", { name: "Close details of Snow" }).focus();
    await page.keyboard.press("Enter");
    await expect(kept(page, "Snow")).toHaveCount(0);
    await expect(preview(page)).toHaveCount(0);
    await expect(scene(page, "Snow")).toBeFocused();
    await page.keyboard.press("Space");
    await page.keyboard.press("Space");
    await expect(allKept(page)).toHaveCount(0);
    await expect(page.getByText("Details of Snow are closed.")).toBeAttached();
  });

  test("the wheels by chapter show the same, and details go with their scene", async ({ page }) => {
    await openWheel(page);
    await chooseLayout(page, "By chapter");
    await scene(page, "Ash").hover();
    await expect(preview(page)).toContainText("Ash finds a key.");
    await scene(page, "Fog").click();
    await page.keyboard.press("Space");
    await expect(kept(page, "Fog")).toHaveText(/🙂 Ann\s*Unplaced$/);
    await page.keyboard.press("Delete");
    await expect(kept(page, "Fog")).toHaveCount(0);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("the menu of a scene shows its details below the wheel", async ({ page }) => {
    await openWheel(page);
    await scene(page, "Ash").click({ button: "right" });
    await page.getByRole("menuitem", { name: "Show details" }).tap();
    await expect(kept(page, "Ash")).toContainText("Ash finds a key.");
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await scene(page, "Ash").click({ button: "right" });
    await expect(page.getByRole("menuitem", { name: "Hide details" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Close details of Ash" }).tap();
    await expect(allKept(page)).toHaveCount(0);
  });
});
