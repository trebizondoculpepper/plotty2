import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid, message } from "./byName.ts";
import { chooseInMenu, openBlank } from "./open.ts";
import { rename } from "./storyTitle.ts";

/** Words that only the author, a file or a broken browser has. */
const PRIVATE = /Mara|holiday|sesame|HeadlessChrome|Mozilla|story=/;

const text = (within: Locator) =>
  within.getByRole("textbox", { name: "Text of the technical details" });

/** Notes every request from now on that isn’t for the page itself. */
function sent(page: Page): readonly string[] {
  const all: string[] = [];
  page.on("request", (request) => all.push(request.url()));
  return all;
}

async function loadWrong(page: Page) {
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  await (
    await chooser
  ).setFiles({
    name: "holiday of Mara.story.ts",
    mimeType: "text/plain",
    buffer: Buffer.from("password = sesame"),
  });
}

test("the details of an error can be opened and copied, and have nothing private", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openBlank(page);
  await rename(page, "Mara");
  const requests = sent(page);
  await loadWrong(page);
  const error = message(page, "The file wasn’t opened");
  const details = error.getByRole("button", { name: "Technical details" });
  await expect(details).toHaveAttribute("aria-expanded", "false");
  await expect(text(error)).toHaveCount(0);
  // Only the published page can send any.
  await expect(error.getByRole("button", { name: "Report this bug" })).toHaveCount(0);

  await details.press("Enter");
  await expect(details).toBeFocused();
  await expect(details).toHaveAttribute("aria-expanded", "true");
  // Opening them doesn’t tell the error again.
  await expect(error.getByRole("alert")).not.toContainText("Technical");
  const shown = await text(error).inputValue();
  expect(shown).toMatch(/^Code: not-a-story\nOperation: open a file\nView: wheel\nTime: 20/);
  expect(shown).toMatch(/\nPlotty: \S+, build \S+\nDeployment: development\nBrowser: Chrome \d/);
  expect(shown).not.toMatch(PRIVATE);
  await expectAccessible(page);

  await error.getByRole("button", { name: "Copy details" }).press("Enter");
  await expectSaid(page, "Copied.");
  await expect(error.getByRole("button", { name: "Copy details" })).toBeFocused();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shown);
  expect(requests.filter((address) => !address.startsWith("blob:"))).toEqual([]);

  await page.setViewportSize({ width: 320, height: 640 });
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("where the browser refuses to copy, the text is selected to be copied by hand", async ({
  page,
}) => {
  await openBlank(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
    URL.createObjectURL = () => {
      throw new TypeError("No room for the holiday of Mara");
    };
  });
  await rename(page, "Mara");
  await chooseInMenu(page, "Download story");
  const error = message(page, "The download couldn’t start");
  await button(page, "Technical details").click();
  await expect(text(error)).toHaveValue(/^Code: other\nOperation: save to a file\n/);
  await expect(text(error)).toHaveValue(/\nPlaces in the code:\n.*\/assets\/\S+:\d+:\d+/);
  await expect(text(error)).not.toHaveValue(PRIVATE);
  await page.setViewportSize({ width: 320, height: 640 });
  await button(page, "Copy details").click();
  await expect(error.getByText("The details are selected")).toBeInViewport({ ratio: 1 });
  await expect(text(error)).toBeFocused();
  const isAll = await text(error).evaluate(
    (field) =>
      field instanceof HTMLTextAreaElement &&
      field.selectionStart === 0 &&
      field.selectionEnd === field.value.length,
  );
  expect(isAll).toBe(true);
});

test("a failure of autosave has them too, with why it failed", async ({ page }) => {
  await openBlank(page);
  await page.evaluate(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("No", "QuotaExceededError");
    };
  });
  await rename(page, "Mara");
  const trouble = page.getByRole("region", { name: "Autosave problem" });
  await trouble.getByRole("button", { name: "Technical details" }).click();
  await expect(text(trouble)).toHaveValue(/^Code: browser-full\nOperation: autosave\n/);
  await expect(text(trouble)).not.toHaveValue(PRIVATE);
  await expect(trouble.getByRole("alert")).not.toContainText("Code");
  await trouble.getByRole("button", { name: "Hide details" }).click();
  await expect(trouble.getByRole("button", { name: "Technical details" })).toHaveCount(0);
});
