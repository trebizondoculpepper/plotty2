import type { ErrorInfo } from "react";
import type { Note } from "./notes.ts";

/** Only the published page reports. A copy on a computer, a test and a fork send nothing. */
const PUBLISHED = "plotty.stodge.org";

type Sender = typeof import("./sentry.ts");

/** Is nothing where nothing is reported, and where the part that reports couldn’t be loaded. */
let sender: Promise<Sender | null> = Promise.resolve(null);

/** Loads what reports beside the page, which doesn’t wait for it and works the same without it. */
export function startReports(): void {
  if (location.hostname !== PUBLISHED) return;
  sender = import("./sentry.ts").then(
    (loaded) => {
      loaded.start();
      return loaded;
    },
    () => null,
  );
}

/** Reports a mistake that React caught, such as in a view that then says that it can’t be shown. */
export function reportCaught(error: unknown, info: ErrorInfo): void {
  // As React does by itself when nobody listens.
  console.error(error);
  void sender.then((loaded) => loaded?.caught(error, info));
}

/** Notes that something went wrong which the page has dealt with. */
export function note(words: Note): void {
  void sender.then((loaded) => loaded?.log(words));
}
