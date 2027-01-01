import { viewsIn, type View } from "./view.ts";

interface ViewFile {
  readonly view: View;
}

/**
 * Every view, found by the file `view.ts` in its folder, so that a new one changes no other file. A
 * second view in the same folder has a file such as `encounters.view.ts`.
 * Folders named `trial-…` try out the page for the browser tests, and are only in a trial build.
 */
export const VIEWS = viewsIn(
  import.meta.env.MODE === "trial"
    ? import.meta.glob<ViewFile>(["./features/*/view.ts", "./features/*/*.view.ts"], {
        eager: true,
      })
    : import.meta.glob<ViewFile>(
        ["./features/*/view.ts", "./features/*/*.view.ts", "!./features/trial-*/**"],
        {
          eager: true,
        },
      ),
);
