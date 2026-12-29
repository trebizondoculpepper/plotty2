import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { openBlank } from "../open.ts";
import { expectAccessible } from "../accessible.ts";

test("the page starts in Paper", async ({ page }) => {
  await openBlank(page);
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(253, 253, 252)");
  await expect(page.locator("body")).toHaveCSS("color", "rgb(34, 34, 34)");
  await expect(page.locator("body")).toHaveCSS("font-family", "system-ui, sans-serif");
  await expect(page.getByRole("banner")).toHaveCSS("background-color", "rgb(189, 185, 176)");
  await expect(page.getByRole("tab", { selected: true })).toHaveCSS(
    "background-color",
    "rgb(240, 245, 233)",
  );
});

test("another skin needs only other values", async ({ page }) => {
  await openBlank(page);
  await page.addStyleTag({
    content: ":root:root { --page: #102030; --font-page: monospace; --view-tab-open: #ffee00 }",
  });
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(16, 32, 48)");
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCSS("font-family", "monospace");
  await expect(page.getByRole("tab", { selected: true })).toHaveCSS(
    "background-color",
    "rgb(255, 238, 0)",
  );
});

test("every view of the page is accessible", async ({ page }) => {
  await openBlank(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Add a scene" }).click();
  for (const name of ["Trial notes", "Trial broken"]) {
    await page.getByRole("tab", { name }).click();
    await expectAccessible(page);
  }
});

test("once it is loaded, the page works without a connection", async ({ page, context }) => {
  await openBlank(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Add a scene" }).click();
  await page.getByRole("tab", { name: "Trial notes" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("1 scenes");
});

test("only the skin names colours and fonts", () => {
  const sheets = readdirSync("src", { recursive: true, encoding: "utf8" }).filter(
    (path) => path.endsWith(".css") && !path.endsWith("paper.css"),
  );
  expect(sheets.length).toBeGreaterThan(3);
  for (const sheet of sheets) {
    const css = readFileSync(`src/${sheet}`, "utf8");
    expect(css, sheet).not.toMatch(
      /#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch|url)a?\(|@font-face|@import/i,
    );
    for (const [, font] of css.matchAll(/font(?:-family)?: ([^;]+);/g)) {
      expect(font, sheet).toMatch(/^(inherit|var\(--font-)/);
    }
  }
});
