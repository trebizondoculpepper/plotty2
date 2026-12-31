import type { Illustrator } from "./model/illustration.ts";

/**
 * The services that can make a picture. There is none yet, so nothing in the app offers one. A trial
 * build has made-up ones for the tests. They have no address, so nothing can be sent to them.
 */
export const ILLUSTRATORS: readonly Illustrator[] =
  import.meta.env.MODE === "trial"
    ? [
        {
          id: "trial-priced",
          name: "Trial Pictures",
          charge: "about 4 cents for each picture",
          sample: () => drawSample(1600, 1200),
        },
        {
          id: "trial-unpriced",
          name: "Trial Sketches",
          charge: null,
          // It can't be read as an image.
          sample: () => Promise.resolve(new Blob(["Not an image"], { type: "image/png" })),
        },
        {
          id: "trial-slow",
          name: "Trial Paintings",
          charge: null,
          // Long enough to cancel before it is there.
          sample: () => new Promise((done) => setTimeout(() => done(drawSample(400, 300)), 1000)),
        },
      ]
    : [];

/** A figure in front of a hill, larger than what a story keeps. */
async function drawSample(width: number, height: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("Nothing can be drawn here.");
  // The colours of a picture, and none of the page.
  for (const [color, x, y, wide, high] of [
    ["lightsteelblue", 0, 0, 1, 1],
    ["seagreen", 0, 0.65, 1, 0.35],
    ["maroon", 0.44, 0.35, 0.12, 0.4],
  ] as const) {
    pen.fillStyle = color;
    pen.fillRect(x * width, y * height, wide * width, high * height);
  }
  // A canvas makes a blob only while the browser is idle, which can take seconds on a busy computer.
  const [, words] = canvas.toDataURL().split(",");
  const bytes = Uint8Array.from(atob(words), (letter) => letter.charCodeAt(0));
  return new Blob([bytes], { type: "image/png" });
}
