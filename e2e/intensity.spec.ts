import { expect, test, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { openBlank } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const graph = (page: Page) => page.getByRole("group", { name: "Graph", exact: true });
const line = (page: Page, tag: string) =>
  graph(page).getByRole("group", { name: tag, exact: true });
const point = (page: Page, tag: string, scene: string) =>
  line(page, tag).getByRole("button", { name: new RegExp(`in ${scene}$`) });

/** The two lonely people and the gun of the specification, in two chapters. */
function example(): Story {
  const blank = newStory("Cinderella");
  const look = { otherNames: [], icon: "", description: "", notes: "" };
  const link = (tag: string, intensity: number, role = "") => ({ tag, intensity, role });
  const scene = (title: string, chapter: string | null, ...tags: Scene["tags"]): Scene => ({
    id: `s${title.toLowerCase()}`,
    chapter,
    title,
    prompt: "",
    precis: "",
    text: "",
    notes: "",
    tags,
  });
  return {
    ...blank,
    chapters: [
      { id: "cone", title: "At home", notes: "" },
      { id: "ctwo", title: "The palace", notes: "" },
    ],
    scenes: [
      scene("Morning", "cone", link("tkind", -3), link("tgun", 0, "revealed")),
      scene("Fireplace", "cone", link("tlonely", 4), link("tgun", 0)),
      scene("Search", "ctwo", link("tprince", 3), link("tgun", 5, "fired")),
      scene("Alone", "ctwo", link("tlonely", 5), link("tkind", 4)),
      scene("Dream", null, link("tkind", 1.5)),
    ],
    tags: [
      { ...look, id: "tlonely", name: "Her loneliness", type: "theme", color: "#1565c0" },
      { ...look, id: "tprince", name: "His loneliness", type: "theme", color: "#aa3333" },
      { ...look, id: "tkind", name: "Kindness", type: "theme", color: "#2d7d32" },
      { ...look, id: "tgun", name: "The gun", type: "object", color: "#444444" },
      { ...look, id: "tnone", name: "Hope", type: "theme", color: "#ffee88" },
    ],
  };
}

async function open(page: Page) {
  await openBlank(page);
  const chooser = page.waitForEvent("filechooser");
  await button(page, "Load story").click();
  const buffer = Buffer.from(writeStory(example()));
  await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
  await expect(page).toHaveTitle("Cinderella — Plotty");
  await page.getByRole("tab", { name: "Intensity" }).click();
}

const show = (page: Page) => page.getByRole("combobox", { name: "Show" });

test("without a linked tag it says what to do", async ({ page }) => {
  await openBlank(page);
  await page.getByRole("tab", { name: "Intensity" }).click();
  await expect(page.getByText("No tags yet. Tag a scene to see it here.")).toBeVisible();
  await expectAccessible(page);
});

test("one type of tag shows at a time, with a point for each intensity that is set", async ({
  page,
}) => {
  await open(page);
  await expect(show(page).getByRole("option")).toHaveText(["Object (1)", "Theme (3)"]);
  await expect(line(page, "The gun").getByRole("button")).toHaveCount(3);
  await expect(line(page, "Kindness")).toHaveCount(0);
  // The roles stand by their points.
  await expect(graph(page).getByText("revealed")).toBeVisible();
  await expect(graph(page).getByText("fired")).toBeVisible();

  await show(page).selectOption("Theme (3)");
  await expect(line(page, "The gun")).toHaveCount(0);
  await expect(line(page, "Her loneliness").getByRole("button")).toHaveCount(2);
  await expect(point(page, "Kindness", "Morning")).toHaveAccessibleName(
    "Kindness, intensity -3, in Morning",
  );
  await expect(point(page, "Kindness", "Dream")).toHaveAccessibleName(
    "Kindness, intensity 1.5, in Dream",
  );
  const top = async (tag: string, scene: string) => {
    const box = await point(page, tag, scene).boundingBox();
    if (!box) throw new Error("No point");
    return box.y;
  };
  const zero = (4 * (await top("Kindness", "Morning")) + 3 * (await top("Kindness", "Alone"))) / 7;
  // Three steps below zero and four above it.
  expect(await top("His loneliness", "Search")).toBeCloseTo(
    zero + (3 / 4) * ((await top("Kindness", "Alone")) - zero),
    0,
  );
  await expectAccessible(page);
});

test("the lines follow the ticks, the chapters and the order of the story", async ({ page }) => {
  await open(page);
  await show(page).selectOption("Theme (3)");
  const list = page.getByRole("region", { name: "Tags to show" });
  await list.getByRole("checkbox", { name: "Show Kindness" }).uncheck();
  await expect(line(page, "Kindness")).toHaveCount(0);
  await list.getByRole("button", { name: "None" }).click();
  await expect(page.getByText("Choose a tag to see its line.")).toBeVisible();
  // The same choice as in Threads.
  await page.getByRole("tab", { name: "Threads" }).click();
  await expect(page.getByRole("checkbox", { name: "Show Kindness" })).not.toBeChecked();
  await page.getByRole("checkbox", { name: "Show Kindness" }).check();
  await page.getByRole("tab", { name: "Intensity" }).click();
  await show(page).selectOption("Theme (3)");
  await expect(line(page, "Kindness").getByRole("button")).toHaveCount(3);

  const chapter = (name: string) =>
    page.getByRole("region", { name: "Chapters", exact: true }).getByRole("button", {
      name,
      exact: true,
    });
  await chapter("The palace").click();
  await expect(line(page, "Kindness").getByRole("button")).toHaveCount(2);
  await button(page, "Move earlier").click();
  await chapter("All").click();
  const names = line(page, "Kindness").getByRole("button");
  await expect(names.nth(0)).toHaveAccessibleName("Kindness, intensity 4, in Alone");
  await expect(names.nth(1)).toHaveAccessibleName("Kindness, intensity -3, in Morning");
});

test("a point tells about its scene, and the keys go along the line", async ({ page }) => {
  await open(page);
  await point(page, "The gun", "Morning").hover();
  const popUp = page.getByRole("tooltip");
  await expect(popUp).toContainText("Morning");
  await expect(popUp).toContainText("At home");
  await expect(popUp).toContainText("The gun: Introduced, revealed, intensity 0");
  await expect(popUp).toContainText("Also: Kindness");
  await page.mouse.move(0, 0);
  await expect(popUp).toHaveCount(0);

  await point(page, "The gun", "Morning").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(point(page, "The gun", "Search")).toBeFocused();
  await expect(popUp).toContainText("The gun: Last seen, fired, intensity 5");
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  const editor = page.getByRole("region", { name: "Edit scene" });
  await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue("Search");
  await button(page, "Close Edit scene").click();
  await expect(point(page, "The gun", "Search")).toBeFocused();
});

test("a line is picked out from the list, by its name or by itself", async ({ page }) => {
  await open(page);
  await show(page).selectOption("Theme (3)");
  const inList = page
    .getByRole("region", { name: "Tags to show" })
    .getByRole("button", { name: "Kindness" });
  await graph(page).locator("text", { hasText: "Kindness" }).click();
  await expect(inList).toHaveAttribute("aria-pressed", "true");
  await expect(line(page, "His loneliness")).toHaveAttribute("data-faded", "true");
  await expect(line(page, "Kindness")).toHaveAttribute("data-faded", "false");
  await inList.click();
  await expect(line(page, "His loneliness")).toHaveAttribute("data-faded", "false");
});

test("overall adds up what is set in each scene", async ({ page }) => {
  await open(page);
  await show(page).selectOption("Theme (3)");
  await page.getByRole("checkbox", { name: "Overall" }).check();
  await expect(graph(page).getByRole("img", { name: "Overall: 3, 4, 3, 9" })).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("the graph scrolls by itself, and a tap tells about a point", async ({ page }) => {
    await open(page);
    await show(page).selectOption("Theme (3)");
    await point(page, "Kindness", "Alone").tap();
    await expect(page.getByRole("tooltip")).toContainText("Kindness: Last seen, intensity 4");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await expectAccessible(page);
  });
});
