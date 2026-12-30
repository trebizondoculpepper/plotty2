import { expect, test } from "@playwright/test";
import { asPublished } from "../reports.ts";

test("a view that fails is reported, although the page goes on", async ({ page, baseURL }) => {
  const sent = await asPublished(page, baseURL ?? "");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "New story" })).toHaveCount(0);
  await page.getByRole("tab", { name: /broken/i }).click();
  await expect(page.getByRole("alert").filter({ hasText: "can’t be shown" })).toBeVisible();
  await expect.poll(() => sent.filter(({ kind }) => kind === "event").length).toBeGreaterThan(0);
});
