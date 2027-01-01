import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, message, tabTo } from "./byName.ts";
import { chooseInMenu, expectCan, openKept } from "./open.ts";
import { asPublished } from "./reports.ts";
import { example } from "./scenes.ts";
import { expectInFile } from "./storyTitle.ts";

/** A browser that has never shown Plotty. */
test.use({ storageState: { cookies: [], origins: [] } });

const welcome = (page: Page) => page.getByRole("dialog", { name: "Welcome to Plotty" });
const newStory = (page: Page) => page.getByRole("dialog", { name: "New story" });
const tour = (page: Page) => page.getByRole("region", { name: "Guided tour" });
const question = (page: Page) => page.getByRole("region", { name: "Help improve Plotty?" });
const kept = (page: Page) =>
  page.evaluate(() => localStorage.getItem("plotty.device.diagnostics-and-uses"));
const skin = (page: Page) =>
  page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--skin-name").replaceAll('"', ""),
  );

test("the guided tour starts on an example, once, by keys alone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./");
  await expect(welcome(page)).toBeVisible();
  await expect(newStory(page)).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Light" })).toBeFocused();
  // Not where nothing can be sent.
  await expect(question(page)).toHaveCount(0);
  await expectAccessible(page);
  await tabTo(page, button(page, "Start guided tour"));
  await expect(button(page, "Start guided tour")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page).toHaveTitle("Plotty: Cinderella");
  await expect(newStory(page)).toHaveCount(0);
  await expect(tour(page)).toContainText("Guided tour · Wheel · 1 of 2");
  await expect(page.getByRole("tab", { name: "Wheel" })).toBeFocused();
  await expectCan(page, "Undo", false);
  await expectAutosaved(page);
  await page.reload();
  await expect(tour(page)).toContainText("Guided tour · Wheel");
  await expect(welcome(page)).toHaveCount(0);
});

test("an example is chosen on the screen for a new story", async ({ page }) => {
  await page.goto("./");
  await button(page, "Open an example").click();
  const cinderella = newStory(page).getByRole("radio", { name: "Cinderella", exact: true });
  await expect(cinderella).toBeChecked();
  await expect(cinderella).toBeFocused();
  await expectAccessible(page);
  await button(page, "Create story").click();
  await expect(page).toHaveTitle("Plotty: Cinderella");
  await expectAutosaved(page);
  await page.reload();
  await expect(page).toHaveTitle("Plotty: Cinderella");
  await expect(welcome(page)).toHaveCount(0);
  // Asked for from the menu, it begins with the blank one as ever.
  await chooseInMenu(page, "New story");
  await expect(newStory(page).getByRole("radio").first()).toBeChecked();
});

for (const way of ["Skip", "Escape"])
  test(`"${way}" goes on without a tour, and it can be started later`, async ({ page }) => {
    await page.goto("./");
    await expect(welcome(page)).toBeVisible();
    if (way === "Skip") await button(page, "Skip").click();
    else await page.keyboard.press("Escape");
    await expect(welcome(page)).toHaveCount(0);
    await newStory(page).getByRole("radio", { name: "Cinderella", exact: true }).check();
    await button(page, "Create story").click();
    await expect(page.getByRole("tabpanel", { name: "Wheel" })).toBeVisible();
    await expect(tour(page)).toHaveCount(0);
    await chooseInMenu(page, "System settings");
    const tours = page.getByRole("switch", { name: "Enable guided tours" });
    await expect(tours).not.toBeChecked();
    await tours.click();
    await button(page, "Reset guided tours").click();
    await page.keyboard.press("Escape");
    await expect(tour(page)).toContainText("Guided tour · Wheel");
    await expectAutosaved(page);
    await page.reload();
    await expect(tour(page)).toContainText("Guided tour · Wheel");
    await expect(welcome(page)).toHaveCount(0);
  });

const KEPT =
  "Plotty keeps autosaved stories in this browser on this device. Clearing browser data can erase them. Use Download story regularly to download a backup file.";
const NOT_KEPT =
  "Plotty is not keeping a copy of your story in this browser. Use Download story to download a file, or your work can be lost.";
for (const [how, words] of [
  ["browser", KEPT],
  [
    "tab",
    "Plotty keeps your story only while this tab is open. Use Download story regularly to download a backup file.",
  ],
  ["off", NOT_KEPT],
  ["refused", NOT_KEPT],
]) {
  test(`it says how work can be lost, and how to back it up: ${how}`, async ({ page }) => {
    await page.addInitScript((choice) => {
      if (choice !== "refused") return localStorage.setItem("plotty.device.autosave", choice);
      IDBFactory.prototype.open = () => {
        throw new DOMException("No", "QuotaExceededError");
      };
    }, how);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("./");
    // The focus goes past it, so a screen reader gets it with the dialog.
    await expect(welcome(page)).toHaveAccessibleDescription(words);
    await expect(page.getByRole("radio", { name: "Light" })).toBeFocused();
    await expect(welcome(page).getByText(/^Plotty (keeps|is not)/)).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);

    // It is there whichever way the author leaves, and the menu has what it names.
    await button(page, "Skip").click();
    await button(page, "Create story").click();
    await page.getByRole("button", { name: /Menu$/ }).click();
    await expect(page.getByRole("menuitem", { name: "Download story", exact: true })).toBeVisible();
  });
}

test("a story that the browser kept stays as it is behind it", async ({ page }) => {
  await openKept(page, example());
  await expect(welcome(page)).toBeVisible();
  await expect(page).toHaveTitle("Plotty: Cinder");
  await page.getByRole("radio", { name: "Dark" }).check();
  await button(page, "Start guided tour").click();
  await expect(welcome(page)).toHaveCount(0);
  await expect(message(page, "The guided tour is on.")).toBeVisible();
  await expect(page).toHaveTitle("Plotty: Cinder");
  await expect(page.getByRole("tab", { name: "Wheel" })).toBeFocused();
  await expectCan(page, "Undo", false);
  await expectInFile(page, true);
});

test("its appearance is that of System settings, and follows the device", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("./");
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
  await page.getByRole("radio", { name: "Dark" }).check();
  expect(await skin(page)).toBe("Neon");
  await expectAccessible(page);
  await page.getByRole("radio", { name: "System" }).check();
  expect(await skin(page)).toBe("Paper");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(() => skin(page)).toBe("Neon");
  await page.reload();
  expect(await skin(page)).toBe("Neon");
  // Choosing it isn't going on.
  await expect(welcome(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "System settings");
  await expect(page.getByRole("radio", { name: "System", exact: true })).toBeChecked();
  await page.getByRole("radio", { name: "Paper", exact: true }).check();
  expect(await skin(page)).toBe("Paper");
});

test.describe("on the published page", () => {
  const first = { isAllowed: false, isWelcomed: false };

  test("nothing is sent before a yes, and the yes closes nothing", async ({ page, baseURL }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 320, height: 640 });
    const asked: string[] = [];
    page.on("request", (request) => asked.push(request.url()));
    const sent = await asPublished(page, baseURL ?? "", first);
    const yes = button(page, "Enable telemetry");
    const no = button(page, "No thanks");
    await expect(yes).toHaveAttribute("aria-pressed", "false");
    await expect(no).toHaveAttribute("aria-pressed", "false");
    await expectAccessible(page);
    await page.getByRole("radio", { name: "Dark" }).check();
    await page.waitForTimeout(6000);
    expect(sent).toEqual([]);
    expect(asked.filter((url) => /sentry/i.test(url))).toEqual([]);
    expect(await kept(page)).toBeNull();

    await tabTo(page, yes);
    await page.keyboard.press("Enter");
    await expect(yes).toHaveAttribute("aria-pressed", "true");
    await expect(yes).toBeFocused();
    await expect(question(page)).toContainText("Telemetry is on.");
    await expect(welcome(page)).toBeVisible();
    await expectAccessible(page);
    await expect.poll(() => sent.length, { timeout: 20_000 }).toBeGreaterThan(0);
    await page.keyboard.press("Escape");
    // A way out isn't another answer.
    expect(await kept(page)).toBe("on");
  });

  for (const way of ["No thanks", "Skip", "Escape", "Start guided tour", "Open an example"])
    test(`"${way}" sends nothing, also later`, async ({ page, baseURL }) => {
      const asked: string[] = [];
      page.on("request", (request) => asked.push(request.url()));
      const sent = await asPublished(page, baseURL ?? "", first);
      if (way === "Escape") await page.keyboard.press("Escape");
      else await button(page, way).click();
      if (way === "No thanks") {
        await expect(question(page)).toContainText("Telemetry is off.");
        await button(page, "Skip").click();
      }
      await expect(welcome(page)).toHaveCount(0);
      // Those two say nothing about it, so it is off without an answer.
      const isAnswer = way !== "Start guided tour" && way !== "Open an example";
      expect(await kept(page)).toBe(isAnswer ? "off" : null);
      await page.reload();
      await expect(page.getByRole("tablist").first()).toBeVisible();
      await expect(welcome(page)).toHaveCount(0);
      await page.waitForTimeout(3000);
      expect(sent).toEqual([]);
      expect(asked.filter((url) => /sentry/i.test(url))).toEqual([]);
    });
});
