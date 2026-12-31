import type { Illustrator } from "./model/illustration.ts";

/**
 * The services that can make a picture. There is none yet, so nothing in the app offers one. A trial
 * build has made-up ones for the tests. They have no address, so nothing can be sent to them.
 */
export const ILLUSTRATORS: readonly Illustrator[] =
  import.meta.env.MODE === "trial"
    ? [
        { id: "trial-priced", name: "Trial Pictures", charge: "about 4 cents for each picture" },
        { id: "trial-unpriced", name: "Trial Sketches", charge: null },
      ]
    : [];
