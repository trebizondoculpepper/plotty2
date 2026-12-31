import { expect, test } from "vite-plus/test";
import { FEEDBACK } from "./feedback.ts";

const FORMS = import.meta.glob("../../.github/ISSUE_TEMPLATE/*.yml");

test("each address is of a form that is there, and holds nothing else", () => {
  const files = Object.keys(FORMS).map((file) => file.split("/").at(-1));
  expect(files.length).toBeGreaterThan(2);
  for (const address of Object.values(FEEDBACK)) {
    const { origin, pathname, searchParams, hash } = new URL(address);
    expect(`${origin}${pathname}${hash}`).toBe(
      "https://github.com/trebizondoculpepper/plotty2/issues/new",
    );
    expect([...searchParams.keys()]).toEqual(["template"]);
    expect(files).toContain(searchParams.get("template"));
  }
});
