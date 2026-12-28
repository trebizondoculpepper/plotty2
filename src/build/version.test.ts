import { expect, test } from "vite-plus/test";
import { versionOf } from "./version.ts";

test("a published build takes its number from the workflow run", () => {
  expect(versionOf("0.1.0", "57")).toBe("0.1.57");
  expect(versionOf("2.10.3", "58")).toBe("2.10.58");
});

test("a local build is marked as one", () => {
  expect(versionOf("0.1.0", "0-dev")).toBe("0.1.0-dev");
});
