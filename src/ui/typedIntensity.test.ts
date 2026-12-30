import { expect, test } from "vite-plus/test";
import { INTENSITY_HINT, typedIntensity } from "./typedIntensity.ts";

test("an intensity is read with any minus and any decimal sign", () => {
  expect(["-2.5", " −2,5 ", "0", ""].map(typedIntensity)).toEqual([-2.5, -2.5, 0, null]);
  expect(typedIntensity("much")).toBeNaN();
  expect(INTENSITY_HINT).toBe("From -5 to 5, in steps of 0.5.");
});
