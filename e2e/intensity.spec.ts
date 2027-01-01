import { chooseFromElsewhere } from "./chapterMenu.ts";
import { filterChapters } from "./filters.ts";
import { expect, test, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, loadFile, openBlank, openKept } from "./open.ts";
import { swipe } from "./touch.ts";
import { expectInFile } from "./storyTitle.ts";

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
    tags,
    color: null,
    importance: 2,
    target: null,
    angle: null,
  });
  return {
    ...blank,
    chapters: [
      { id: "cone", title: "At home", color: null },
      { id: "ctwo", title: "The palace", color: null },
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
      { ...look, id: "tgun", name: "The gun", type: "thing", color: "#444444", icon: null },
      { ...look, id: "tnone", name: "Hope", type: "theme", color: "#ffee88" },
    ],
  };
}

async function open(page: Page, story = example()) {
  await openKept(page, story);
  await expect(page).toHaveTitle("Plotty: Cinderella");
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
  await expect(show(page).getByRole("option")).toHaveText(["Thing (1)", "Theme (3)"]);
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

test("it opens on no Utility tag, and shows them when they are chosen", async ({ page }) => {
  const story = example();
  const utility = (ids: readonly string[]): Story => ({
    ...story,
    tags: story.tags.map((tag) => (ids.includes(tag.id) ? { ...tag, type: "utility" } : tag)),
  });
  await open(page, utility(["tlonely"]));
  await expect(show(page)).toHaveValue("thing");
  await loadFile(page, utility(["tlonely", "tgun"]));
  await expect(show(page)).toHaveValue("theme");
  await expect(line(page, "Her loneliness")).toHaveCount(0);
  await show(page).selectOption("Utility (2)");
  await expect(line(page, "Her loneliness").getByRole("button")).toHaveCount(2);

  await loadFile(page, utility(story.tags.map(({ id }) => id)), "One more file");
  await page.getByRole("tab", { name: "Text" }).click();
  await page.getByRole("tab", { name: "Intensity" }).click();
  await expect(show(page).getByRole("option", { selected: true })).toHaveText("Choose a type");
  await expect(page.getByText("All tags here are of the type Utility.")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 720 });
  await expectAccessible(page);
  await show(page).selectOption("Utility (4)");
  await expect(line(page, "The gun")).toBeVisible();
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

  await filterChapters(page, "Chapters", "The palace");
  await expect(line(page, "Kindness").getByRole("button")).toHaveCount(2);
  await chooseFromElsewhere(page, "The palace", "Move earlier");
  await show(page).selectOption("Theme (3)");
  await filterChapters(page, "Chapters");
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
  const editor = page.getByRole("region", { name: "Scene Inspector" });
  await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue("Search");
  await button(page, "Close Scene Inspector").click();
  await expect(point(page, "The gun", "Search")).toBeFocused();
});

// At 750 the lowest edge of the window goes through a point, until that is scrolled into sight.
for (const [width, height] of [
  [1280, 800],
  [320, 800],
  [320, 750],
] as const) {
  test(`the arrows of a point stand just above and below it, also at the ends, ${width} by ${height}`, async ({
    page,
  }) => {
    // The narrow one is what 400% zoom gives on a page of 1280.
    await page.setViewportSize({ width, height });
    const story = example();
    const levels = [5, 5, 0, -5];
    const scenes = story.scenes.map((scene, i) => ({
      ...scene,
      tags: ["tkind", "tlonely"].flatMap((tag) =>
        i < levels.length ? [{ tag, intensity: levels[i], role: "seen" }] : [],
      ),
    }));
    await open(page, { ...story, scenes });
    await show(page).selectOption("Theme (2)");
    const arrows = graph(page).locator('[data-part="arrows"]');
    for (const [i, { title }] of scenes.slice(0, levels.length).entries()) {
      for (const by of ["pointer", "keys"]) {
        await page.mouse.move(0, 0);
        await expect(arrows).toHaveCount(0);
        const own = point(page, "Kindness", title);
        if (by === "keys") await own.focus();
        else await own.hover();
        await expect(arrows).toHaveCount(1);
        const seen = await arrows.evaluate((path) => {
          const box = path.getBoundingClientRect();
          // The middle of the point, which is round it by the same distance everywhere.
          const node = path.parentElement?.querySelector("circle")?.getBoundingClientRect();
          const words = [...document.querySelectorAll('[aria-label="Graph"] text')];
          const sheet = path.closest("svg")?.getBoundingClientRect();
          const covers = (one: Element) => {
            const { left, right, top, bottom } = one.getBoundingClientRect();
            return left < box.right && right > box.left && top < box.bottom && bottom > box.top;
          };
          return {
            aside: box.x + box.width / 2 - (node ? node.x + node.width / 2 : 0),
            above: node ? node.top - box.top : 0,
            below: node ? box.bottom - node.bottom : 0,
            isSeen:
              box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight,
            isInside: !!sheet && box.top >= sheet.top && box.bottom <= sheet.bottom,
            covered: words.filter(covers).map((word) => word.textContent),
          };
        });
        expect(seen.aside).toBeCloseTo(0, 1);
        expect(seen.above).toBeCloseTo(seen.below, 1);
        expect(seen.above).toBeGreaterThan(6);
        expect(seen.above).toBeLessThan(16);
        expect(seen, `${title}, ${levels[i]}`).toMatchObject({
          isInside: true,
          isSeen: true,
          covered: [],
        });
        if (by === "keys") await own.blur();
      }
    }
  });
}

test("a role gives way to the arrows of its point and of the one beside it, and comes back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const story = example();
  const scenes = story.scenes.map((scene, i) => ({
    ...scene,
    tags: i < 2 ? [{ tag: "tkind", intensity: 2, role: i === 0 ? "goes home alone" : "" }] : [],
  }));
  await open(page, { ...story, scenes });
  const role = graph(page).locator("text", { hasText: "goes home alone" });
  for (const { title } of scenes.slice(0, 2)) {
    await expect(role).toHaveCount(1);
    await point(page, "Kindness", title).focus();
    await expect(role).toHaveCount(0);
    await point(page, "Kindness", title).blur();
  }
  await expect(role).toHaveCount(1);
});

test("a name has the icon of the tag’s type, unless the author wants none", async ({ page }) => {
  await open(page);
  await show(page).selectOption("Thing (1)");
  await expect(graph(page).locator("text", { hasText: "The gun" })).toHaveText("🔑 The gun");
  await show(page).selectOption("Theme (3)");
  await expect(graph(page).locator("text", { hasText: "Kindness" })).toHaveText("Kindness");
});

test("a line is picked out from the list, by its name or by itself", async ({ page }) => {
  await open(page);
  await show(page).selectOption("Theme (3)");
  const inList = page
    .getByRole("region", { name: "Tags to show" })
    .getByRole("button", { name: "Kindness", exact: true });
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

/** A whole step of the graph, in pixels. */
const STEP = 44;

/** Presses a point and moves it down by so many pixels, without letting go. */
async function pull(page: Page, tag: string, scene: string, down: number) {
  await point(page, tag, scene).hover();
  const box = await point(page, tag, scene).locator("circle").first().boundingBox();
  if (!box) throw new Error("There is no such point");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  // The pointer can leave the point sideways.
  await page.mouse.move(x + 30, y + down / 2);
  await page.mouse.move(x + 30, y + down);
}

const named = (tag: string, intensity: number, scene: string) =>
  `${tag}, intensity ${intensity}, in ${scene}`;

test.describe("changing points", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 1100 });
    await page.clock.install();
    await open(page);
    await show(page).selectOption("Theme (3)");
    await page.clock.runFor(1000);
  });

  test("a point is dragged by half steps and never out of the range", async ({ page }) => {
    const kindness = point(page, "Kindness", "Morning");
    await pull(page, "Kindness", "Morning", STEP * -1.5);
    // The graph follows, and the story doesn't yet.
    await expect(kindness).toHaveAccessibleName(named("Kindness", -1.5, "Morning"));
    const waiting = "Changes are waiting to be autosaved.";
    const story = page.getByRole("tab", { name: "Setup", exact: true });
    await expect(story).not.toHaveAccessibleDescription(waiting);
    await page.mouse.up();
    await expect(story).toHaveAccessibleDescription(waiting);
    await expect(kindness).toHaveAccessibleName(named("Kindness", -1.5, "Morning"));
    await expect(kindness).toHaveAttribute("aria-pressed", "false");
    await expectAccessible(page);

    // Another view has the same.
    await page.getByRole("tab", { name: "Scenes" }).click();
    await button(page, "Detail").click();
    const card = page.getByRole("article", { name: "Morning" });
    await expect(
      card.getByRole("listitem", { name: "Kindness" }).getByRole("textbox", { name: "Intensity" }),
    ).toHaveValue("-1.5");
    await page.getByRole("tab", { name: "Intensity" }).click();
    await show(page).selectOption("Theme (3)");

    await page.clock.runFor(1000);
    await pull(page, "Kindness", "Morning", -600);
    await page.mouse.up();
    await expect(kindness).toHaveAccessibleName(named("Kindness", 5, "Morning"));
    await page.clock.runFor(1000);
    await pull(page, "Kindness", "Morning", STEP * 5);
    await page.mouse.up();
    // At zero the scene still has the tag.
    await expect(kindness).toHaveAccessibleName(named("Kindness", 0, "Morning"));
    await page.clock.runFor(1000);
    await pull(page, "Kindness", "Morning", 900);
    await page.mouse.up();
    await expect(kindness).toHaveAccessibleName(named("Kindness", -5, "Morning"));

    for (const before of [0, 5, -1.5, -3]) {
      await chooseInMenu(page, "Undo");
      await expect(kindness).toHaveAccessibleName(named("Kindness", before, "Morning"));
    }
  });

  test("Escape, a small movement and the way back change nothing", async ({ page }) => {
    await loadFile(page, example());
    const kindness = point(page, "Kindness", "Alone");
    await pull(page, "Kindness", "Alone", STEP * 2);
    await expect(kindness).toHaveAccessibleName(named("Kindness", 2, "Alone"));
    await page.keyboard.press("Escape");
    await expect(kindness).toHaveAccessibleName(named("Kindness", 4, "Alone"));
    await page.mouse.move(600, 300);
    await page.mouse.up();
    await expect(kindness).toHaveAccessibleName(named("Kindness", 4, "Alone"));
    await expect(kindness).toHaveAttribute("aria-pressed", "false");

    await pull(page, "Kindness", "Alone", STEP * 2);
    await page.mouse.move(600, 0);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    // Not even as a drag, so this is a click.
    await pull(page, "Kindness", "Alone", 3);
    await page.mouse.up();
    await expect(kindness).toHaveAccessibleName(named("Kindness", 4, "Alone"));
    await expectInFile(page, true);
  });

  test("the keys change a point by a step", async ({ page }) => {
    const lonely = point(page, "Her loneliness", "Fireplace");
    await lonely.focus();
    await page.keyboard.press("ArrowUp");
    await expect(lonely).toHaveAccessibleName(named("Her loneliness", 4.5, "Fireplace"));
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(lonely).toHaveAccessibleName(named("Her loneliness", 5, "Fireplace"));
    await expect(page.locator("output", { hasText: "Intensity 5" })).toBeAttached();
    await page.keyboard.press("ArrowDown");
    await expect(lonely).toHaveAccessibleName(named("Her loneliness", 4.5, "Fireplace"));
    await expect(lonely).toBeFocused();
  });

  test("selected points lose their tags, and the scenes stay", async ({ page }) => {
    const pressed = graph(page).locator('[aria-pressed="true"]');
    await point(page, "Kindness", "Morning").click();
    await point(page, "Kindness", "Alone").click({ modifiers: ["Shift"] });
    await point(page, "Kindness", "Dream").click({ modifiers: ["ControlOrMeta"] });
    await expect(pressed).toHaveCount(3);
    await expectAccessible(page);
    await point(page, "Kindness", "Dream").click({ modifiers: ["ControlOrMeta"] });
    await expect(pressed).toHaveCount(2);
    await page.keyboard.press("Escape");
    await expect(pressed).toHaveCount(0);

    await point(page, "Kindness", "Morning").focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Shift+Space");
    await expect(pressed).toHaveCount(2);
    await page.keyboard.press("Delete");
    await expect(line(page, "Kindness").getByRole("button")).toHaveCount(1);
    await expect(point(page, "Kindness", "Dream")).toBeFocused();
    await page.keyboard.press("Delete");
    await expect(line(page, "Kindness").getByRole("button")).toHaveCount(1);
    await chooseInMenu(page, "Undo");
    await expect(line(page, "Kindness").getByRole("button")).toHaveCount(3);

    await point(page, "Kindness", "Morning").click();
    await graph(page).click({ position: { x: 5, y: 60 } });
    await expect(pressed).toHaveCount(0);
  });

  test("the menu opens the scene, or takes the tag off after a second click", async ({ page }) => {
    const items = page.getByRole("menuitem");
    await point(page, "His loneliness", "Search").click({ button: "right" });
    // What the menu of a scene has, and "Untag" in place of "Delete".
    await expect(items).toHaveText([
      "Scene Inspector",
      "Jotter",
      "Add note…",
      "Link existing idea…",
      /^Stamps/,
      /^Change colour/,
      "Move to…",
      "Get Info",
      "Unplace",
      "Untag",
    ]);
    await items.getByText("Scene Inspector").click();
    const editor = page.getByRole("region", { name: "Scene Inspector" });
    await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue("Search");
    await button(page, "Close Scene Inspector").click();

    await point(page, "Kindness", "Morning").click();
    await point(page, "Kindness", "Alone").click({ modifiers: ["Shift"] });
    await point(page, "Kindness", "Alone").click({ button: "right" });
    const both = [
      "Create narrative relationship…",
      /^Stamp 2 scenes/,
      /^Change colour of 2 scenes/,
      "Move 2 scenes to…",
      /^Get Info/,
      "Unplace 2 scenes",
    ];
    await expect(items).toHaveText([...both, "Untag 2 scenes"]);
    await expectAccessible(page);
    await items.last().click();
    await expect(items).toHaveText([...both, "Click again to confirm"]);
    await items.last().click();
    await expect(line(page, "Kindness").getByRole("button")).toHaveCount(1);
    await expect(point(page, "Kindness", "Dream")).toBeFocused();
    await page.getByRole("tab", { name: "Scenes" }).click();
    await expect(page.getByText("Morning").first()).toBeVisible();
  });

  test("a scene that a line only passes gets the tag with a click", async ({ page }) => {
    const add = page.getByRole("button", { name: /^Tag / });
    await expect(add).toHaveCount(0);
    await point(page, "His loneliness", "Search").hover();
    // Two lines pass here, and the third has its first point.
    await expect(add).toHaveCount(2);
    await page.getByRole("button", { name: "Tag Search with Kindness, intensity -3" }).click();
    const kindness = point(page, "Kindness", "Search");
    await expect(kindness).toHaveAccessibleName(named("Kindness", -3, "Search"));
    await expect(kindness).toBeFocused();
    await expect(kindness).toHaveAttribute("aria-pressed", "true");
    await expect(add).toHaveCount(1);
    await page.mouse.move(0, 0);
    await expect(add).toHaveCount(0);
    await chooseInMenu(page, "Undo");
    await expect(kindness).toHaveCount(0);
  });

  test("a double click opens the scene", async ({ page }) => {
    await point(page, "Kindness", "Alone").dblclick();
    const editor = page.getByRole("region", { name: "Scene Inspector" });
    await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue("Alone");
  });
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

  test("a finger drags a point once it is selected", async ({ page }) => {
    await page.clock.install();
    await open(page);
    await show(page).selectOption("Theme (3)");
    const kindness = point(page, "Kindness", "Morning");
    const drag = async () => {
      await kindness.scrollIntoViewIfNeeded();
      const box = await kindness.locator("circle").first().boundingBox();
      if (!box) throw new Error("There is no such point");
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      await swipe(page, [x, y], [x, y - STEP * 2]);
    };
    await drag();
    await expect(kindness).toHaveAccessibleName(named("Kindness", -3, "Morning"));
    await kindness.tap();
    await expect(kindness).toHaveAttribute("aria-pressed", "true");
    await drag();
    await expect(kindness).toHaveAccessibleName(named("Kindness", -1, "Morning"));
    await expectAccessible(page);
  });
});
