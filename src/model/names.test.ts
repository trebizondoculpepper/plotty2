import { expect, test } from "vite-plus/test";
import { cleanName, sameName } from "./names.ts";

test("a clean name has no spaces at the ends, and keeps those inside", () => {
  expect(cleanName("  Glass  slippers\n")).toBe("Glass  slippers");
});

test("capitals and spaces at the ends make no difference", () => {
  expect(sameName(" Mara", "mARA ")).toBe(true);
  expect(sameName("Mara", "Marathon")).toBe(false);
  expect(sameName("Glass slippers", "Glassslippers")).toBe(false);
});

test("an accented letter is the same however it is written", () => {
  expect(sameName("Zo\u00eb", "ZOE\u0308")).toBe(true);
  expect(sameName("Zoë", "Zoe")).toBe(false);
});
