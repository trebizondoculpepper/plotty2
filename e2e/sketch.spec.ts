import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { FULL, writeDrawing, type Stroke } from "../src/model/drawing.ts";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const card = (page: Page, words: string) =>
  page.getByRole("region", { name: "Board" }).getByRole("button", { name: words });
const tab = (page: Page) => button(page, "SKETCH");
const sheet = (page: Page) =>
  page.getByRole("region", { name: "Selected ideas" }).getByRole("img", { name: /^Sketch of/ });
const strokes = (page: Page) => sheet(page).locator("path");

const stroke = (more: Partial<Stroke> = {}): Stroke => ({
  tool: "pen",
  ink: 0,
  width: 3,
  points: [
    { x: 100, y: 100 },
    { x: 300, y: 200 },
  ],
  ...more,
});

function withIdeas(...ideas: readonly Partial<Idea>[]): Story {
  return {
    ...example(),
    ideas: ideas.map((idea, i) => ({
      id: `i${i}`,
      text: `Idea ${i}`,
      type: "event",
      x: 14 + 146 * i,
      y: 14,
      where: "board",
      reason: "",
      tags: [],
      became: [],
      belongsTo: [],
      color: null,
      drawing: "",
      about: null,
      ...idea,
    })),
  };
}

async function open(page: Page, story: Story) {
  await page.clock.install();
  await openScenes(page, story);
  await page.getByRole("tab", { name: "Ideas" }).click();
  await page.clock.runFor(1000);
}

/** The place on the page of a point of the sheet. */
async function on(page: Page, x: number, y: number) {
  await sheet(page).scrollIntoViewIfNeeded();
  const box = await sheet(page).boundingBox();
  if (!box) throw new Error("Not on the page");
  return { x: box.x + (x / 620) * box.width, y: box.y + (y / 520) * box.height };
}

async function draw(page: Page, ...points: readonly (readonly [number, number])[]) {
  const [first, ...rest] = points;
  const start = await on(page, ...first);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (const point of rest) {
    const { x, y } = await on(page, ...point);
    await page.mouse.move(x, y, { steps: 4 });
  }
  await page.mouse.up();
  await page.clock.runFor(1000);
}

/** What the browser shows at a point of the sheet, as red, green and blue. */
async function colorAt(page: Page, x: number, y: number): Promise<readonly number[]> {
  const at = await on(page, x, y);
  const picture = await page.screenshot({
    clip: { x: Math.round(at.x), y: Math.round(at.y), width: 1, height: 1 },
  });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas").getContext("2d")!;
    canvas.drawImage(image, 0, 0);
    return [...canvas.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, picture.toString("base64"));
}

async function savedDrawing(page: Page): Promise<string> {
  await chooseInMenu(page, "Save story");
  const download = page.waitForEvent("download");
  await page.getByRole("dialog").getByRole("button", { name: /^Save/ }).click();
  return readFile(await (await download).path(), "utf8");
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 1300 });
  });

  test("the panel opens with its tab or a card, and its width changes", async ({ page }) => {
    await open(page, withIdeas({ text: "Fog" }));
    await expect(tab(page)).toHaveAttribute("aria-expanded", "false");
    await tab(page).click();
    await expect(page.getByText("Tap a card to write or sketch on it.")).toBeVisible();
    await expectAccessible(page);
    await tab(page).click();
    await expect(tab(page)).toHaveAttribute("aria-expanded", "false");
    await card(page, "Fog").click();
    await expect(sheet(page)).toBeVisible();
    await expectAccessible(page);

    const panel = page.getByRole("region", { name: "Selected ideas" });
    const width = async () => Math.round((await panel.boundingBox())!.width + 26);
    expect(await width()).toBe(380);
    await tab(page).focus();
    await page.keyboard.press("ArrowLeft");
    expect(await width()).toBe(400);
    const box = (await tab(page).boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x - 50, box.y + 20, { steps: 4 });
    await page.mouse.up();
    expect(Math.abs((await width()) - 460)).toBeLessThanOrEqual(15);
    await expect(tab(page)).toHaveAttribute("aria-expanded", "true");
    await page.mouse.move(box.x - 45, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(100, box.y + 20, { steps: 4 });
    await page.mouse.up();
    expect(await width()).toBe(620);
  });

  test("the pen, the marker and the eraser draw, and a tap makes a dot", async ({ page }) => {
    await open(page, withIdeas({ text: "Fog" }));
    await card(page, "Fog").click();
    await draw(page, [100, 100], [300, 100]);
    await expect(strokes(page)).toHaveCount(1);
    await expect(card(page, "Fog, Event, with a sketch")).toBeVisible();
    await button(page, "Marker").click();
    await page.getByRole("radio", { name: "Ink 2" }).check();
    await draw(page, [100, 300], [300, 300]);
    await expect(strokes(page).last()).toHaveAttribute("data-ink", "1");
    // Red ink at 40% on white.
    const [red, green] = await colorAt(page, 200, 300);
    expect(red).toBeGreaterThan(210);
    expect(green).toBeGreaterThan(150);
    expect(green).toBeLessThan(200);

    await button(page, "Eraser").click();
    await draw(page, [200, 260], [200, 340]);
    expect(await colorAt(page, 200, 300)).toEqual([255, 255, 255]);
    expect((await colorAt(page, 130, 300))[1]).toBeLessThan(200);
    // What is drawn after it shows, and an ink takes the pen again.
    await page.getByRole("radio", { name: "Ink 3" }).check();
    await expect(button(page, "Pen")).toHaveAttribute("aria-pressed", "true");
    await draw(page, [200, 300]);
    expect(await colorAt(page, 200, 300)).not.toEqual([255, 255, 255]);
    await expectAccessible(page);
  });

  test("a stroke can be taken back here and with the app's Undo", async ({ page }) => {
    await open(page, withIdeas({ text: "Fog" }));
    await card(page, "Fog").click();
    await draw(page, [100, 100], [300, 100]);
    await draw(page, [100, 200], [300, 200]);
    await button(page, "Undo the last stroke").click();
    await page.clock.runFor(1000);
    await expect(strokes(page)).toHaveCount(1);
    await chooseInMenu(page, "Undo");
    await expect(strokes(page)).toHaveCount(2);
    await chooseInMenu(page, "Undo");
    await expect(strokes(page)).toHaveCount(1);
    await button(page, "Clear the sketch").click();
    await button(page, "Sure?").click();
    await expect(strokes(page)).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Words" })).toHaveValue("Fog");
    await expect(page.getByText("0.0 KB of 100 KB.")).toBeVisible();
    await expect(button(page, "Undo the last stroke")).toHaveAttribute("aria-disabled", "true");
  });

  test("a sketch comes back from a file, and the tools don't go into it", async ({ page }) => {
    const drawing = writeDrawing([stroke(), stroke({ tool: "marker", ink: 2, width: 14 })]);
    await open(page, withIdeas({ text: "Fog", drawing }, { text: "Rain" }));
    await card(page, "Fog").click();
    await expect(strokes(page)).toHaveCount(2);
    const before = await savedDrawing(page);
    expect(before).toContain(`drawing: "${drawing}"`);
    await button(page, "Marker").click();
    await page.getByRole("radio", { name: "Ink 4" }).check();
    await page.getByRole("checkbox", { name: "Finger draws" }).check();
    // The tools stay for the next card.
    await card(page, "Rain").click();
    await expect(strokes(page)).toHaveCount(0);
    await expect(button(page, "Marker")).toHaveAttribute("aria-pressed", "true");
    expect(await savedDrawing(page)).toBe(before);

    await page.clock.runFor(1000);
    await page.reload();
    await page.getByRole("tab", { name: "Ideas" }).click();
    await expect(tab(page)).toHaveAttribute("aria-expanded", "false");
    await card(page, "Fog").click();
    await expect(strokes(page)).toHaveCount(2);
    await expect(button(page, "Pen")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("radio", { name: "Ink 1" })).toBeChecked();
  });

  test("a sketch that is full takes no more, and says so", async ({ page }) => {
    // Almost no room is left, and few points keep the page fast.
    const long = Array.from({ length: 14_580 }, (_, i) =>
      i % 2 ? { x: 620, y: 520 } : { x: 0, y: 0 },
    );
    const drawing = writeDrawing([stroke({ points: long })]);
    expect(drawing.length).toBeLessThan(FULL);
    expect(drawing.length).toBeGreaterThan(FULL - 1000);
    await open(page, withIdeas({ text: "Fog", drawing }));
    await card(page, "Fog").click();
    await expect(page.getByText("Nearly full.")).toBeVisible();
    const zigzag = Array.from({ length: 40 }, (_, i) => [60 + i * 12, i % 2 ? 100 : 300] as const);
    await draw(page, ...zigzag);
    await expect(page.getByText(/^This sketch is full/)).toBeVisible();
    await button(page, "Undo the last stroke").click();
    await expect(page.getByText(/^This sketch is full/)).toHaveCount(0);
  });

  test("a pencil draws wider with more pressure, and merged ideas share a sheet", async ({
    page,
  }) => {
    await open(
      page,
      withIdeas({ text: "Fog", drawing: writeDrawing([stroke()]) }, { text: "Rain" }),
    );
    await card(page, "Rain").click();
    const at = await on(page, 100, 100);
    await sheet(page).evaluate((element, { x, y }) => {
      element.setPointerCapture = () => {};
      const pen = { pointerId: 9, pointerType: "pen", isPrimary: true, bubbles: true };
      for (const [type, by] of [
        ["pointerdown", 0],
        ["pointermove", 50],
        ["pointerup", 50],
      ] as const) {
        const place = { clientX: x + by, clientY: y, pressure: 0.9, button: 0 };
        element.dispatchEvent(new PointerEvent(type, { ...pen, ...place }));
      }
    }, at);
    await expect(strokes(page)).toHaveAttribute("stroke-width", "4.5");
    await card(page, "Fog").click({ modifiers: ["Shift"] });
    await button(page, "Merge 2 cards").click();
    await expect(strokes(page)).toHaveCount(2);
  });
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("a finger scrolls, and draws when it is told to", async ({ page }) => {
    await open(page, withIdeas({ text: "Fog" }));
    await card(page, "Fog").tap();
    await expectAccessible(page);
    const touch = await page.context().newCDPSession(page);
    const scrolled = () => page.evaluate(() => window.scrollY);
    const swipe = async (start: number, end: number) => {
      // The bar at the top stays in sight, and would cover a sheet that is just below the edge.
      // The page can still glide from the last swipe, so this waits until it stays there.
      await sheet(page).evaluate(async (element) => {
        for (let still = 0, last = Number.NaN; still < 10;) {
          element.scrollIntoView({ block: "center" });
          await new Promise((done) => requestAnimationFrame(done));
          still = scrollY === last ? still + 1 : 0;
          last = scrollY;
        }
      });
      const [from, to] = [await on(page, 200, start), await on(page, 200, end)];
      // Only now, since finding the places can scroll the page.
      const before = await scrolled();
      const move = (part: number) => [{ x: from.x, y: from.y + (to.y - from.y) * part }];
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: move(0) });
      for (const part of [0.2, 0.4, 0.6, 0.8, 1]) {
        await touch.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: move(part),
        });
      }
      await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.clock.runFor(1000);
      return { from: before, to: await scrolled() };
    };
    const { from } = await swipe(400, 100);
    await expect.poll(scrolled).toBeGreaterThan(from);
    await expect(strokes(page)).toHaveCount(0);

    await page.getByRole("checkbox", { name: "Finger draws" }).check();
    // Down, since the page can be at its end already.
    const moved = await swipe(100, 400);
    await expect(strokes(page)).toHaveCount(1);
    // The rows above can get a line more or less when the story changes. The finger went further.
    expect(Math.abs(moved.to - moved.from)).toBeLessThan(40);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
