import { expect, test, type Page } from "@playwright/test";
import { chooseInMenu, knowsAutosave, openBlank } from "./open.ts";
import { expectAccessible } from "./accessible.ts";

const wheel = (page: Page) => page.getByRole("group", { name: "Wheel" });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const ring = (page: Page) =>
  page.getByRole("group", { name: "Placed scenes", exact: true }).getByRole("option");
const track = (page: Page) =>
  page.getByRole("group", { name: "Unplaced scenes" }).getByRole("option");

/** Opens a story that has scenes with these titles, the first of them in its chapter. */
async function open(page: Page, placed: readonly string[], unplaced: readonly string[] = []) {
  const titles = [...placed, ...unplaced];
  const scenes = titles.map(
    (title, i) =>
      `const s${i}: Scene = { ${i < placed.length ? "chapter: one, " : ""}title: ${JSON.stringify(title)} };`,
  );
  const file = [
    'import type { Chapter, Scene, Story } from "plotty";',
    'const one: Chapter = { title: "One" };',
    ...scenes,
    `export const story: Story = { format: 1, title: "Ball", chapters: [one], scenes: [${titles.map((_, i) => `s${i}`).join(", ")}] };`,
  ];
  await knowsAutosave(page);
  await openBlank(page);
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Load story");
  await (
    await chooser
  ).setFiles({ name: "a.ts", mimeType: "text/plain", buffer: Buffer.from(file.join("\n")) });
  await expect(page).toHaveTitle("Plotty: Ball");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

const numbers = (count: number, name: string) =>
  Array.from({ length: count }, (_, i) => `${name} ${i + 1}`);

test("a story opens on the wheel, which draws without any scene", async ({ page }) => {
  await openBlank(page);
  await expect(page.getByRole("tab", { name: "Wheel" })).toHaveAttribute("aria-selected", "true");
  await expect(wheel(page).getByRole("img", { name: /^The hub. Story: Untitled/ })).toBeVisible();
  await expect(page.getByText("No scenes yet.")).toBeVisible();
  await expect(wheel(page).getByRole("option")).toHaveCount(0);
  await expectAccessible(page);
});

test("placed scenes stand in the ring, and those without a chapter on the track", async ({
  page,
}) => {
  await open(page, numbers(4, "Scene"), ["Loose"]);
  await expect(ring(page)).toHaveText(numbers(4, "Scene").map((name) => new RegExp(name)));
  await expect(track(page)).toHaveCount(1);
  // Four quarters of the circle, clockwise from the top right.
  const box = await wheel(page).boundingBox();
  const centers = await Promise.all(
    numbers(4, "Scene").map(async (name) => {
      const own = await scene(page, name).boundingBox();
      if (!box || !own) throw new Error("Nothing is drawn");
      const x = own.x + own.width / 2 > box.x + box.width / 2 ? "right" : "left";
      const y = own.y + own.height / 2 > box.y + box.height / 2 ? "bottom" : "top";
      return `${y} ${x}`;
    }),
  );
  expect(centers).toEqual(["top right", "bottom right", "bottom left", "top left"]);
  await expectAccessible(page);
});

test("a single scene takes the whole ring", async ({ page }) => {
  await open(page, ["Alone"]);
  const whole = await wheel(page).boundingBox();
  const own = await scene(page, "Alone").boundingBox();
  // 880 of 1140 units.
  expect((own?.width ?? 0) / (whole?.width ?? 1)).toBeCloseTo(880 / 1140, 1);
  await expectAccessible(page);
});

test("scenes are selected and opened with the pointer and the keyboard", async ({ page }) => {
  await open(page, numbers(3, "Scene"), ["Loose"]);
  await scene(page, "Scene 2").click();
  await expect(scene(page, "Scene 2")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(scene(page, "Scene 3")).toBeFocused();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(wheel(page).getByRole("option", { selected: true })).toHaveCount(2);
  await expect(scene(page, "Loose")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowRight");
  await expect(scene(page, "Scene 3")).toHaveAttribute("aria-selected", "false");
  await page.keyboard.press("Enter");
  const title = page.getByRole("textbox", { name: "Title", exact: true });
  await expect(title).toHaveValue("Loose");
  await title.fill("Found");
  await title.press("Enter");
  await expect(scene(page, "Found")).toBeVisible();
  await page.getByRole("button", { name: "Close Scene Inspector" }).click();
  await expect(scene(page, "Found")).toBeFocused();
  await page.evaluate(() => scrollTo(0, 0));
  await wheel(page).click({ position: { x: 5, y: 5 } });
  await expect(wheel(page).getByRole("option", { selected: true })).toHaveCount(0);
});

test("long titles stay inside their wedges, also when there are many", async ({ page }) => {
  const long = "The fairy godmother turns a pumpkin into a coach, and six mice into horses";
  await open(
    page,
    Array.from({ length: 60 }, () => long),
    Array.from({ length: 30 }, () => long),
  );
  const widest = (part: string) =>
    page
      .getByRole("group", { name: part, exact: true })
      .locator("text")
      .evaluateAll((texts) =>
        Math.max(
          ...texts.flatMap((text) =>
            [...text.querySelectorAll("tspan, textPath")].map((line) =>
              line instanceof SVGTextContentElement ? line.getComputedTextLength() : 0,
            ),
          ),
        ),
      );
  // The ring is 270 units deep, and a slot 99 units long.
  expect(await widest("Placed scenes")).toBeGreaterThan(150);
  expect(await widest("Placed scenes")).toBeLessThan(268);
  expect(await widest("Unplaced scenes")).toBeLessThan(99);
});

test("the wheel grows and shrinks with the page", async ({ page }) => {
  await open(page, ["Alone"]);
  const width = async () => (await wheel(page).boundingBox())?.width;
  await page.setViewportSize({ width: 1600, height: 900 });
  await expect.poll(width).toBe(1140);
  await page.setViewportSize({ width: 700, height: 900 });
  await expect.poll(width).toBe(668);
  await page.setViewportSize({ width: 280, height: 900 });
  await expect.poll(width).toBe(300);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a scene is chosen by touch, and nothing is wider than the page", async ({ page }) => {
    await open(page, numbers(12, "Scene"), ["Loose"]);
    await scene(page, "Scene 3").tap();
    await expect(page.getByRole("region", { name: "This view" })).toContainText("Scene 3");
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
    await expectAccessible(page);
  });
});

test("the menu on the wheel splits, unplaces and deletes", async ({ page }) => {
  await page.clock.install();
  await open(page, numbers(3, "Scene"), ["Loose"]);
  await page.clock.runFor(1000);
  const items = page.getByRole("menuitem");
  await scene(page, "Scene 1").click({ button: "right" });
  await expect(items).toHaveText([
    "Scene Inspector",
    "Jotter",
    "Split",
    "Add before",
    "Show details",
    /^Stamps/,
    /^Colour/,
    "Move to…",
    "Unplace",
    "Delete",
  ]);
  await items.getByText("Split").click();
  await expect(ring(page)).toHaveText([/Scene 1/, /New Card/, /Scene 2/, /Scene 3/]);
  await expect(scene(page, "Scene 1")).toBeFocused();
  await page.clock.runFor(1000);
  await scene(page, "Scene 2").click({ button: "right" });
  await items.getByText("Unplace").click();
  await expect(track(page)).toHaveText([/Loose/, /Scene 2/]);
  await expect(scene(page, "Scene 2")).toBeFocused();
  await scene(page, "Loose").click({ button: "right" });
  await expect(items).toHaveText([
    "Scene Inspector",
    "Jotter",
    "Show details",
    /^Stamps/,
    /^Colour/,
    "Move to…",
    "Delete",
  ]);
  await page.keyboard.press("Escape");
  await page.clock.runFor(1000);
  await page.keyboard.press("Delete");
  await expect(track(page)).toHaveCount(1);
  await page.locator("output").getByRole("button", { name: "Undo" }).click();
  await expect(track(page)).toHaveCount(2);
  await expectAccessible(page);
});
