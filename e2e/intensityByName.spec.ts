import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

// Everything here goes by roles, names and keys, as a screen reader or an app for speech does it.

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const said = (page: Page, words: string) =>
  expect(page.getByRole("status").filter({ hasText: words })).toHaveText(words);
const table = (page: Page) => page.getByRole("table", { name: "Intensity by scene" });
const field = (page: Page, tag: string, scene: string) =>
  table(page).getByRole("textbox", { name: `${tag}, ${scene}`, exact: true });

/** Kindness is -3 in the first ball, 0 in the second and 2 in Fog. Envy is in the second. */
function tagged(): Story {
  const story = example();
  const look = { type: "theme" as const, icon: "", description: "", otherNames: [], notes: "" };
  const links: Record<string, readonly (readonly [string, number, string])[]> = {
    sash: [["tkind", -3, "punished"]],
    ssnow: [
      ["tkind", 0, ""],
      ["tenvy", 1, ""],
    ],
    sfog: [["tkind", 2, ""]],
  };
  return {
    ...story,
    tags: [
      { ...look, id: "tkind", icon: "🌱", name: "Kindness", color: "#1565c0" },
      { ...look, id: "tenvy", icon: "🐍", name: "Envy", color: "#aa3333" },
    ],
    scenes: story.scenes.map((one) => ({
      ...one,
      title: one.id === "sash" || one.id === "ssnow" ? "The ball" : one.title,
      tags: (links[one.id] ?? []).map(([tag, intensity, role]) => ({ tag, intensity, role })),
    })),
  };
}

const first = "The ball, 1 of 2 in Arrival";
const second = "The ball, 2 of 2 in Arrival";

async function openTable(page: Page) {
  await openScenes(page, tagged());
  await page.getByRole("tab", { name: "Intensity" }).press("Enter");
  await button(page, "Table").press("Enter");
}

test("the table reads every scene in story order, and tells zero from no tag", async ({ page }) => {
  await openTable(page);
  await expect(table(page).getByRole("columnheader")).toHaveText(["Scene", /Kindness/, /Envy/]);
  await expect(table(page).getByRole("rowheader")).toHaveText([
    /1\. The ball\s*⋮\s*Actions\s*Arrival/,
    /2\. The ball\s*⋮\s*Actions\s*Arrival/,
    /3\. Rose\s*⋮\s*Actions\s*Storm/,
    /Fog\s*⋮\s*Actions\s*Unplaced/,
    /Mist\s*⋮\s*Actions\s*Unplaced/,
  ]);
  await expect(field(page, "Kindness", first)).toHaveValue("-3");
  await expect(field(page, "Kindness", second)).toHaveValue("0");
  await expect(field(page, "Kindness", "Rose")).toHaveValue("");
  await expect(field(page, "Kindness", "Rose")).toHaveAttribute("placeholder", "not tagged");
  await expect(table(page).getByText("punished")).toBeVisible();

  await page.getByRole("checkbox", { name: "Overall" }).press("Space");
  await expect(table(page).getByRole("row").nth(1).getByRole("cell").last()).toHaveText("3");
  await expectAccessible(page);
});

for (const width of [1300, 320])
  test(`swatch, icon and name of a tag stand side by side in its heading at ${width} pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openTable(page);
    for (const name of ["Kindness", "Envy"]) {
      const heading = table(page).getByRole("columnheader", { name, exact: true });
      const [swatch, icon] = await heading.locator("span").all();
      if (!swatch || !icon) throw new Error(`${name} has no swatch or no icon`);
      await expect(icon).toHaveText(/\S/);
      await expect(icon).toHaveCSS("border-top-width", "0px");
      const boxes = await heading.evaluate((cell) =>
        [...cell.childNodes].map((part) => {
          const range = document.createRange();
          range.selectNodeContents(part);
          const isEmpty = part instanceof Element && part.childNodes.length === 0;
          const { left, right, top, bottom } = (isEmpty ? part : range).getBoundingClientRect();
          return { left, right, top, bottom };
        }),
      );
      expect(boxes).toHaveLength(3);
      for (const [i, one] of boxes.entries()) {
        const next = boxes[i + 1];
        // Beside each other, or the name on the next line.
        if (next) expect(one.right <= next.left + 0.5 || one.bottom <= next.top + 0.5).toBe(true);
      }
      expect(boxes[0]?.right).toBeLessThan(boxes[1]?.left ?? 0);
    }
    await expectAccessible(page);
  });

test("a value is set, refused, cancelled and undone", async ({ page }) => {
  await page.clock.install();
  await openTable(page);
  const kindness = field(page, "Kindness", second);
  await kindness.fill("-2.5");
  await kindness.press("Enter");
  await said(page, `Kindness in ${second}: intensity -2.5.`);
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(kindness).toHaveValue("0");

  for (const wrong of ["7", "much", ""]) {
    await kindness.fill(wrong);
    await kindness.press("Enter");
    await expect(page.getByRole("alert")).toHaveText("From -5 to 5, in steps of 0.5.");
  }
  await expect(button(page, `Untag ${second}, Kindness`)).toBeVisible();
  await kindness.fill("4");
  await kindness.press("Escape");
  await expect(kindness).toHaveValue("0");
});

test("a tag is given to a scene and taken off it", async ({ page }) => {
  await page.clock.install();
  await openTable(page);
  const rose = field(page, "Envy", "Rose");
  await rose.fill("3");
  await rose.press("Enter");
  await said(page, "Rose now has Envy, at intensity 3.");
  await page.clock.runFor(1000);
  await button(page, "Untag Rose, Envy").press("Enter");
  await said(page, "Envy taken off Rose.");
  await expect(rose).toHaveValue("");
  await expect(rose).toBeFocused();
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(rose).toHaveValue("3");
});

test("a scene opens from the table, and the focus comes back", async ({ page }) => {
  await openTable(page);
  const rose = table(page).getByRole("button", { name: "3. Rose" });
  await rose.press("Enter");
  await expect(
    page.getByRole("region", { name: "Scene Inspector" }).getByRole("textbox", { name: "Title" }),
  ).toHaveValue("Rose");
  await page.keyboard.press("Escape");
  await expect(rose).toBeFocused();
  await expect(button(page, "Table")).toHaveAttribute("aria-pressed", "true");
});

test("the points of the graph tell equal titles apart and say their place", async ({ page }) => {
  await openTable(page);
  await button(page, "Graph").press("Enter");
  const points = page
    .getByRole("group", { name: "Graph", exact: true })
    .getByRole("group", { name: "Kindness", exact: true })
    .getByRole("button");
  await expect(points.first()).toHaveAccessibleName(`Kindness, intensity -3, in ${first}`);
  await expect(points.first()).toHaveAccessibleDescription(
    "1 of 2 in Arrival, Introduced, punished",
  );
  await expect(points.nth(1)).toHaveAccessibleDescription("2 of 2 in Arrival, Last seen, no role");
  await points.first().focus();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect(points.first()).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a value is set in the table, which scrolls by itself", async ({ page }) => {
    await openTable(page);
    await field(page, "Envy", "Rose").tap();
    await page.keyboard.type("1,5");
    await page.keyboard.press("Enter");
    await said(page, "Rose now has Envy, at intensity 1.5.");
    await expectAccessible(page);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });
});
