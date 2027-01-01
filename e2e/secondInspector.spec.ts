import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Idea, Tag } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button } from "./byName.ts";
import {
  chooseIn,
  expectOn,
  expectOptions,
  inspectIdea,
  inspectorNamed,
  inspectorTab,
  optionsOf,
} from "./inspector.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const ANOTHER = "Open another Inspector";
const LINES = Array.from({ length: 60 }, (_, i) => `<p>Line ${i + 1} of the long night.</p>`);

const BELL: Idea = {
  ...{ id: "ibell", text: "A bell", x: 0, y: 0, type: "event", where: "board", reason: "" },
  ...{ color: null, drawing: "", tags: [], passages: [], became: [], belongsTo: [] },
};

const MILL: Tag = {
  ...{ id: "tmill", name: "The mill", type: "location", icon: null, color: null },
  ...{ description: "", otherNames: [], notes: "" },
};

/** One of the two Inspectors of Ash. */
const ash = (page: Page, number: 1 | 2) =>
  inspectorNamed(page, `Scene Inspector: Chapter 1, Scene 1 — Ash (${number})`);
const all = (page: Page) => page.locator("[data-inspector]");
const field = (inspector: Locator, name: string) =>
  inspector.getByRole("textbox", { name, exact: true });

async function open(page: Page) {
  await page.setViewportSize({ width: 1500, height: 900 });
  const story = example();
  await openScenes(page, {
    ...story,
    ideas: [BELL],
    tags: [MILL],
    scenes: story.scenes.map((scene) =>
      scene.id === "sash" ? { ...scene, precis: "<p>It snows.</p>", text: LINES.join("") } : scene,
    ),
  });
}

// The keys that go to an end of a text or a line differ between systems.
const isMac = process.platform === "darwin";
const toEnd = (text: Locator) => text.press(isMac ? "Meta+ArrowDown" : "Control+End");
const toStart = (text: Locator) => text.press(isMac ? "Meta+ArrowUp" : "Control+Home");

/** What is typed after it is a step of its own. The clock has to be there before the page. */
const pause = (page: Page) => page.clock.runFor(1000);

/** Ash in the dock at the right, and again over the page. */
async function openTwo(page: Page) {
  await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
  await chooseIn(optionsOf(page), ANOTHER);
  await expect(field(ash(page, 2), "Title")).toBeFocused();
  await chooseIn(optionsOf(ash(page, 2)), "Float over the page");
  await expect(ash(page, 1)).toBeVisible();
}

/** How far down in the window something is, which a reader sees move. */
const heightOf = async (part: Locator) => (await part.boundingBox())?.y ?? Number.NaN;
const expectAt = async (part: Locator, height: number) =>
  expect(Math.abs((await heightOf(part)) - height)).toBeLessThan(2);

/** Where the caret is, as the words before it in its line. */
const beforeCaret = (page: Page) =>
  page.evaluate(() => {
    const { anchorNode, anchorOffset } = document.getSelection() ?? {};
    return anchorNode?.textContent?.slice(0, anchorOffset);
  });

test("on the wheel the main text stays where it is read while the précis is written", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("tab", { name: "Wheel", exact: true }).click();
  await page.locator('[data-scene="sash"]').first().press("Enter");
  await chooseIn(optionsOf(page), ANOTHER);
  await chooseIn(optionsOf(ash(page, 2)), "Float over the page");
  await expectAccessible(page);

  const line = ash(page, 1).getByText("Line 40 of");
  await line.scrollIntoViewIfNeeded();
  const read = await heightOf(line);
  await toEnd(field(ash(page, 2), "Précis"));
  const precis = field(ash(page, 2), "Précis");
  const written = await heightOf(precis);
  // The name of a tag makes both of them longer above the texts.
  await page.keyboard.type(" The mill stands still.");
  await expect(field(ash(page, 1), "Précis")).toHaveText("It snows. The mill stands still.");
  await expectAt(line, read);
  await expectAt(precis, written);

  await line.click();
  await page.keyboard.press(isMac ? "Meta+ArrowRight" : "End");
  await page.keyboard.type(" Still dark.");
  await expect(ash(page, 2).getByText("Line 40 of the long night. Still dark.")).toHaveCount(1);
  await expectAt(line, read);
  await expectAt(precis, written);
});

test("both change one scene, by turns and in the same field, and keep the caret", async ({
  page,
}) => {
  await page.clock.install();
  await open(page);
  await openTwo(page);
  const [first, second] = [ash(page, 1), ash(page, 2)];
  await toEnd(field(first, "Précis"));
  await page.keyboard.type(" One.");
  await pause(page);
  await toStart(field(second, "Précis"));
  await page.keyboard.type("Two. ");
  await pause(page);
  // The one that was left first keeps nothing old to write back.
  await field(first, "Précis").focus();
  expect(await beforeCaret(page)).toBe("Two. It snows. One.");
  await page.keyboard.type(" Half.");
  await pause(page);
  for (const each of [first, second])
    await expect(field(each, "Précis")).toHaveText("Two. It snows. One. Half.");

  await field(second, "Title").fill("Ash and bone");
  await pause(page);
  const named = inspectorNamed(page, "Scene Inspector: Chapter 1, Scene 1 — Ash and bone (1)");
  await expect(field(named, "Title")).toHaveValue("Ash and bone");

  // One order of steps for both, with the keys in either and from the menu.
  const precis = field(named, "Précis");
  await precis.press("ControlOrMeta+z");
  await expect(field(first, "Title")).toHaveValue("Ash");
  await expect(field(first, "Précis")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(field(second, "Précis")).toHaveText("Two. It snows. One.");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(field(second, "Précis")).toHaveText("It snows. One.");
  await field(second, "Title").press("ControlOrMeta+z");
  await expect(field(first, "Précis")).toHaveText("It snows.");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(field(first, "Précis")).toHaveText("It snows. One.");
  await chooseInMenu(page, "Redo");
  for (const each of [first, second])
    await expect(field(each, "Précis")).toHaveText("Two. It snows. One.");
});

test("closing either leaves the other with everything, and the story has the scene once", async ({
  page,
}) => {
  await open(page);
  await openTwo(page);
  await toEnd(field(ash(page, 2), "Précis"));
  await page.keyboard.type(" Two.");
  await page.keyboard.press("Escape");
  await expect(all(page)).toHaveCount(1);
  // It was opened from there, and is the only one again.
  const left = inspectorNamed(page, "Scene Inspector: Chapter 1, Scene 1 — Ash");
  await expect(optionsOf(left, "Scene Inspector")).toBeFocused();
  await expect(field(left, "Précis")).toHaveText("It snows. Two.");

  await chooseIn(optionsOf(left), ANOTHER, "click");
  await chooseIn(optionsOf(ash(page, 2)), "Float over the page");
  await toEnd(field(ash(page, 1), "Précis"));
  await page.keyboard.type(" Three.");
  await button(page, "Close Scene Inspector: Chapter 1, Scene 1 — Ash (1)").click();
  await expect(field(left, "Précis")).toHaveText("It snows. Two. Three.");
  await expectAutosaved(page);
  await page.reload();
  await expect(page.getByRole("row", { name: "Ash", exact: true })).toHaveCount(1);
  await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
  await expect(field(left, "Précis")).toHaveText("It snows. Two. Three.");
});

test("opening the scene again shows one that is there, and each keeps its own options", async ({
  page,
}) => {
  await open(page);
  await openTwo(page);
  await ash(page, 1)
    .getByRole("button", { name: /^Linked ideas/ })
    .click();
  const isOpen = (number: 1 | 2) =>
    ash(page, number).getByRole("button", { name: /^Linked ideas/ });
  await expect(isOpen(1)).toHaveAttribute("aria-expanded", "false");
  await expect(isOpen(2)).toHaveAttribute("aria-expanded", "true");

  await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
  await expect(all(page)).toHaveCount(2);
  await expect(field(ash(page, 1), "Title")).toBeFocused();

  await chooseIn(optionsOf(ash(page, 2)), "Follow selection");
  await expectOn(optionsOf(ash(page, 1)), "Follow selection", false);
  await page.getByRole("row", { name: "Ash", exact: true }).click();
  await expect(all(page)).toHaveCount(2);
  await page.getByRole("row", { name: "Snow", exact: true }).click();
  await expect(inspectorNamed(page, /^Scene Inspector: .*Snow$/)).toBeVisible();
  await expect(inspectorNamed(page, /^Scene Inspector: .*Ash$/)).toBeVisible();
});

test("changes to a chapter that aren’t saved are in both, and only the last one asks", async ({
  page,
}) => {
  await open(page);
  const chapter = (number: 1 | 2) =>
    inspectorNamed(page, new RegExp(`^Chapter Inspector: .*Storm \\(${number}\\)$`));
  const asks = page.getByText("Some changes aren’t saved.");
  await button(page, "Menu of Storm").press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector" }).press("Enter");
  await page.getByRole("textbox", { name: "Title", exact: true }).fill("Thunder");
  await chooseIn(optionsOf(page), ANOTHER);
  await chooseIn(optionsOf(chapter(2)), "Move to the left");
  await expect(field(chapter(2), "Title")).toHaveValue("Thunder");
  await field(chapter(2), "Title").fill("Thunder and hail");
  await expect(field(chapter(1), "Title")).toHaveValue("Thunder and hail");

  await field(chapter(2), "Title").press("Escape");
  await expect(all(page)).toHaveCount(1);
  await expect(asks).toHaveCount(0);
  const left = inspectorNamed(page, /^Chapter Inspector: .*Storm$/);
  await expect(field(left, "Title")).toHaveValue("Thunder and hail");
  await field(left, "Title").press("Escape");
  await expect(asks).toBeVisible();
  await button(page, "Keep editing").press("Enter");

  await chooseIn(optionsOf(left), ANOTHER);
  await chapter(2).getByRole("button", { name: /^Save/ }).press("Enter");
  await expect(button(page, "Menu of Thunder and hail")).toBeVisible();
  // The one that is left has nothing to ask about, and doesn't bring back what was there.
  const saved = inspectorNamed(page, /^Chapter Inspector: .*Thunder and hail$/);
  await expect(field(saved, "Title")).toHaveValue("Thunder and hail");
  await field(saved, "Title").press("Escape");
  await expect(all(page)).toHaveCount(0);
  await expect(button(page, "Menu of Thunder and hail")).toBeVisible();
});

test("a name that is begun in one never replaces a newer one, and tags and ideas have two as well", async ({
  page,
}) => {
  await page.clock.install();
  await open(page);
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  const words = await inspectIdea(page, page.locator(".react-flow__node").first());
  await chooseIn(optionsOf(words), ANOTHER);
  const idea = (number: 1 | 2) => inspectorNamed(page, `Idea Inspector: A bell (${number})`);
  await chooseIn(optionsOf(idea(2)), "Move to the left");
  await toEnd(field(idea(2), "Words"));
  await page.keyboard.type(" rings");
  await expect(field(inspectorNamed(page, "Idea Inspector: A bell rings (1)"), "Words")).toHaveText(
    "A bell rings",
  );

  await page.getByRole("tab", { name: "Tags", exact: true }).click();
  await page.locator("button[data-tag]:not([data-tag='new'])").first().dblclick();
  const name = await field(inspectorNamed(page, "Tag Inspector"), "Name").inputValue();
  await chooseIn(optionsOf(page, "Tag Inspector"), ANOTHER);
  const tag = (number: 1 | 2) =>
    page.locator(`[data-window="tag"][data-view-of-several="${number}"]`);
  await chooseIn(optionsOf(tag(2)), "Move to the left");
  await pause(page);
  await field(tag(1), "Name").fill("Mara");
  await field(tag(1), "Name").press("Enter");
  await expect(field(tag(2), "Name")).toHaveValue("Mara");
  // Undo in a field that isn't kept yet belongs to the field.
  await field(tag(2), "Name").fill("Nobody");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(field(tag(1), "Name")).toHaveValue("Mara");
  await page.keyboard.press("Escape");
  await expect(field(tag(2), "Name")).toHaveValue("Mara");
  await chooseInMenu(page, "Undo");
  await expect(field(tag(2), "Name")).toHaveValue(name);
});

test("Undo in a field that isn’t in the story takes back what was typed there, and nothing else", async ({
  page,
}) => {
  await open(page);
  await openTwo(page);
  const scene = (number: 1 | 2) =>
    inspectorNamed(page, new RegExp(`^Scene Inspector: .*\\(${number}\\)$`));
  await field(scene(1), "Title").fill("Cinder");
  const tag = scene(2).getByRole("combobox", { name: "+ tag" });
  await tag.pressSequentially("Hope");
  await tag.press("ControlOrMeta+z");
  await expect(tag).not.toHaveValue("Hope");
  await expect(field(scene(1), "Title")).toHaveValue("Cinder");
  // In the title they are those of the story.
  await field(scene(2), "Title").press("ControlOrMeta+z");
  await expect(field(scene(1), "Title")).toHaveValue("Ash");
});

test("there is no other one while only one may be open, and none without a scene", async ({
  page,
}) => {
  await open(page);
  await button(page, "Scene Inspector").click();
  await expect(all(page)).toHaveCount(1);
  await page.getByRole("row", { name: "Ash", exact: true }).click();
  await chooseIn(optionsOf(page), ANOTHER);
  await chooseInMenu(page, "System settings");
  await page.getByRole("switch", { name: "Allow several Inspectors" }).press("Space");
  await expect(page.getByRole("radio", { name: /\(1\)/ })).toHaveCount(1);
  await expect(page.getByRole("radio", { name: /\(2\)/ })).toHaveCount(1);
  await expectAccessible(page);
  await button(page, "Close the others").press("Enter");
  await page.keyboard.press("Escape");
  await expect(all(page)).toHaveCount(1);
  await expectOptions(optionsOf(page), [
    ...["Move to the left", "Float over the page", "Collapse"],
    ...["Keep across tabs", "Follow selection"],
  ]);
});

test("at 320 pixels they take turns, and their tabs tell them apart", async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
  await chooseIn(optionsOf(page), ANOTHER, "click");
  await expect(field(ash(page, 2), "Title")).toBeFocused();
  const tabs = page.getByRole("tablist", { name: "Inspectors at the bottom" }).getByRole("tab");
  await expect(tabs).toHaveCount(2);
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(optionsOf(page)).toBeFocused();
  await page.setViewportSize({ width: 1500, height: 900 });
  await chooseIn(optionsOf(page), ANOTHER);
  await expect(inspectorTab(page, "right", "Ash Chapter 1, Scene 1 (2)")).toBeVisible();
});
