import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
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
