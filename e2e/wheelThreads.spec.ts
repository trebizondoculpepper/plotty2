import { chooseShown } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { drag, example, openScenes } from "./scenes.ts";
import { swipe } from "./touch.ts";
import type { Story } from "../src/model/story.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const dot = (page: Page, name: string) =>
  page.getByRole("group", { name: "Tags in the hub" }).getByRole("button", { name, exact: true });
const panel = (page: Page) => page.getByRole("region", { name: "Threads on the wheel" });
const row = (page: Page, name: string) =>
  panel(page).getByRole("listitem").filter({ hasText: name });
const lines = (page: Page, look: string) => page.locator(`path[data-look="${look}"]`);

/** The shoe is in Ash, Snow, Rose and Fog, and the clock in Rose alone. */
function tagged(): Story {
  const story = example();
  const look = { type: "thing" as const, icon: "", description: "", otherNames: [], notes: "" };
  const shoe = ["Ash", "Snow", "Rose", "Fog"];
  const link = (tag: string) => ({ tag, intensity: 1, role: "" });
  return {
    ...story,
    tags: [
      { ...look, id: "tshoe", name: "Shoe", color: "#1565c0" },
      { ...look, id: "tclock", name: "Clock", color: "#aa3333" },
    ],
    scenes: story.scenes.map((one) => ({
      ...one,
      tags: [
        ...(shoe.includes(one.title) ? [link("tshoe")] : []),
        ...(one.title === "Rose" ? [link("tclock")] : []),
      ],
    })),
  };
}

async function open(page: Page, story: Story) {
  await page.clock.install();
  await openScenes(page, story);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await chooseShown(page, "Threads");
  await page.clock.runFor(1000);
}

/** The pointer must not be over anything that makes tags stand out. */
const leave = (page: Page) => page.mouse.move(2, 2);

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1300, height: 1200 });
    await open(page, tagged());
  });

  test("lines run from each chosen tag to its scenes, and follow the order", async ({ page }) => {
    // Ash, and Rose for both tags; then Snow; then Fog.
    await expect(lines(page, "solid")).toHaveCount(3);
    await expect(lines(page, "dashed")).toHaveCount(1);
    await expect(lines(page, "dotted")).toHaveCount(1);
    await expect(row(page, "Shoe")).toContainText("Linked scenes: Ash, Snow, Rose");
    await expectAccessible(page);

    const before = await lines(page, "dashed").getAttribute("d");
    await scene(page, "Snow").click();
    await page.keyboard.press("Delete");
    await expect(lines(page, "dashed")).toHaveCount(0);
    await expect(lines(page, "solid")).toHaveCount(3);
    await page.clock.runFor(1000);
    // The message about the deletion has one too.
    await button(page, "Undo").first().click();
    await expect(lines(page, "dashed")).toHaveAttribute("d", before ?? "");

    await chooseShown(page, "Story");
    await expect(dot(page, "Shoe")).toHaveCount(0);
    await expect(panel(page)).toHaveCount(0);
  });

  test("a tag is picked out by its dot, its row, or a scene", async ({ page }) => {
    await dot(page, "Clock").click();
    await leave(page);
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "true");
    await expect(row(page, "Shoe")).toHaveAttribute("data-faded", "true");
    await expect(scene(page, "Ash")).toHaveAttribute("data-dimmed", "true");
    await expect(scene(page, "Rose")).toHaveAttribute("data-dimmed", "false");

    // Rose has both tags: first the other one is added, and then both are let go.
    await scene(page, "Rose").click();
    await expect(dot(page, "Shoe")).toHaveAttribute("aria-pressed", "true");
    await scene(page, "Rose").click();
    await expect(dot(page, "Shoe")).toHaveAttribute("aria-pressed", "false");
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "false");

    await row(page, "Clock").getByRole("button").first().click();
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "true");
    await button(page, "All tags").click();
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "false");
    await dot(page, "Clock").click();
    await button(page, "Clear filters").click();
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "false");
  });

  test("tags stand out while the pointer is over them", async ({ page }) => {
    await dot(page, "Clock").hover();
    await expect(scene(page, "Snow")).toHaveAttribute("data-dimmed", "true");
    await leave(page);
    await expect(scene(page, "Snow")).toHaveAttribute("data-dimmed", "false");
    await scene(page, "Snow").hover();
    await expect(dot(page, "Clock")).toHaveAttribute("data-faded", "true");
    await expect(dot(page, "Shoe")).toHaveAttribute("data-faded", "false");
  });

  test("the choice of tags is the one of Threads", async ({ page }) => {
    await page.getByRole("tab", { name: "Threads" }).click();
    await page.getByRole("checkbox", { name: "Show Clock" }).uncheck();
    await page.getByRole("tab", { name: "Wheel" }).click();
    await chooseShown(page, "Threads");
    await expect(dot(page, "Shoe")).toBeVisible();
    await expect(dot(page, "Clock")).toHaveCount(0);
  });

  test("the window of a tag opens from its button, its row and its dot", async ({ page }) => {
    const tagWindow = page.getByRole("region", { name: "Tag window" });
    const name = tagWindow.getByRole("textbox", { name: "Name", exact: true });
    await page
      .getByRole("group", { name: "Tags to follow" })
      .getByRole("button", { name: "Clock" })
      .click();
    await expect(name).toHaveValue("Clock");
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await row(page, "Shoe").getByRole("button", { name: "Open the tag Shoe" }).click();
    await expect(name).toHaveValue("Shoe");
    await page.keyboard.press("Escape");
    await dot(page, "Clock").dblclick();
    await expect(name).toHaveValue("Clock");
  });

  test("dragging a dot onto a scene links them once", async ({ page }) => {
    await expect(lines(page, "dotted")).toHaveCount(1);
    await drag(page, dot(page, "Clock"), scene(page, "Mist"));
    await expect(page.getByText("Mist now has Clock.")).toBeAttached();
    await expect(lines(page, "dotted")).toHaveCount(2);
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "false");
    await page.clock.runFor(1000);
    await drag(page, dot(page, "Clock"), scene(page, "Mist"));
    await expect(page.getByText("Mist already has Clock.")).toBeAttached();
    await expect(lines(page, "dotted")).toHaveCount(2);
    // The second one wasn't a change, so one step takes the link back.
    await button(page, "Undo").click();
    await expect(lines(page, "dotted")).toHaveCount(1);
  });

  test("the dots work with the keyboard", async ({ page }) => {
    await dot(page, "Shoe").focus();
    await page.keyboard.press("ArrowRight");
    await expect(dot(page, "Clock")).toBeFocused();
    await expect(
      page
        .getByRole("group", { name: "Wheel", exact: true })
        .getByRole("option", { selected: true }),
    ).toHaveCount(0);
    await page.keyboard.press("Enter");
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Space");
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "false");
  });
});

test("without tags it says how to get one", async ({ page }) => {
  await open(page, example());
  await expect(page.getByText("No tags yet. Tag a scene to follow it here.")).toBeVisible();
  await expect(button(page, "All tags")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("a finger picks a tag out, and then drags it onto a scene", async ({ page }) => {
    await open(page, tagged());
    await dot(page, "Clock").tap();
    await expect(dot(page, "Clock")).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("group", { name: "Wheel" }).evaluate((wheel) => {
      wheel.scrollIntoView({ block: "center" });
    });
    const [from, to] = [
      await dot(page, "Clock").boundingBox(),
      await scene(page, "Ash").boundingBox(),
    ];
    if (!from || !to) throw new Error("Not on the page");
    await swipe(
      page,
      [from.x + from.width / 2, from.y + from.height / 2],
      [to.x + to.width / 2, to.y + to.height / 2],
    );
    await expect(row(page, "Clock")).toContainText("Linked scenes: Ash and Rose");
    await expectAccessible(page);
  });
});
