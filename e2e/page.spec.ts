import { expect, test } from "@playwright/test";
import { openBlank } from "./open.ts";

test("the built page opens under /plotty2/ with every file it needs", async ({ page, baseURL }) => {
  const requests: string[] = [];
  const problems: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("requestfailed", (request) => problems.push(`failed: ${request.url()}`));
  page.on("response", (response) => {
    if (!response.ok()) problems.push(`${response.status()}: ${response.url()}`);
  });
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  await page.goto("./", { waitUntil: "networkidle" });

  await expect(page).toHaveTitle("Plotty");
  await expect(page.getByRole("heading", { level: 1, name: "Plotty" })).toBeVisible();
  expect(problems).toEqual([]);
  // The page, its script and its style sheet at least, and nothing from another site.
  expect(requests.length).toBeGreaterThanOrEqual(3);
  expect(requests.filter((url) => !url.startsWith(baseURL!))).toEqual([]);
});

test("the page names its version and commit", async ({ page }) => {
  await openBlank(page);
  const label = page.locator("small[data-commit]");
  await expect(label).toHaveText(/^\d+\.\d+\.(\d+|0-dev)$/);
  await expect(label).toHaveAttribute("data-commit", /.+/);
});

test("the page doesn't scroll sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openBlank(page);
  await expect(page.getByRole("heading", { name: "Plotty" })).toBeVisible();
  const { content, room } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    room: document.documentElement.clientWidth,
  }));
  expect(content).toBeLessThanOrEqual(room);
});

test("the trial views aren't in the published page", async ({ page }) => {
  await openBlank(page);
  await expect(page.getByRole("textbox", { name: "Title of the story" })).toBeVisible();
  await expect(page.getByText("Trial")).toHaveCount(0);
});
