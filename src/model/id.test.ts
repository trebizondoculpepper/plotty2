import { afterEach, expect, test, vi } from "vite-plus/test";
import { newId } from "./id.ts";

afterEach(() => vi.restoreAllMocks());

test("an id is short and has only small letters and digits", () => {
  expect(newId([])).toMatch(/^[0-9a-z]{6}$/);
});

test("an id that is taken is never given again", () => {
  let call = 0;
  vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
    // The first two tries give the same id, and the third another one.
    if (array instanceof Uint8Array) array.fill(call++ < 2 ? 0 : 1);
    return array;
  });
  expect(newId(["000000"])).toBe("111111");
  expect(call).toBe(3);
});
