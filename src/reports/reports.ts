import type { ErrorInfo } from "react";
import { areDiagnosticsAllowed, onDiagnosticsChange } from "../state/diagnostics.ts";
import type { Note } from "./notes.ts";
import type { Use } from "./uses.ts";

/** Only the published page reports. A copy on a computer, a test and a fork send nothing. */
const PUBLISHED = "plotty.stodge.org";

type Sender = typeof import("./sentry.ts");

/** Is nothing where nothing is reported, and where the part that reports couldn’t be loaded. */
let sender: Promise<Sender | null> = Promise.resolve(null);

/** Whether this copy of the page is one that can report at all. */
export function canReport(): boolean {
  return location.hostname === PUBLISHED;
}

/**
 * Once stopped, a page stays silent until it is opened again. The SDK can't be taken off a page, and
 * would otherwise tell what happened while it was off.
 */
let state: "not started" | "on" | "stopped" = "not started";

/** Whether the author wants reports again, which this page no longer sends. */
export function areReportsWaiting(): boolean {
  return state === "stopped" && areDiagnosticsAllowed();
}

/** Reports from now on whenever the author allows it. */
export function followChoice(): void {
  if (!canReport()) return;
  const follow = () => {
    if (areDiagnosticsAllowed() && state === "not started") start();
    if (!areDiagnosticsAllowed() && state === "on") stop();
  };
  onDiagnosticsChange(follow);
  follow();
}

/** Loads what reports beside the page, which doesn’t wait for it and works the same without it. */
function start(): void {
  state = "on";
  const early = holdMistakes();
  sender = import("./sentry.ts").then(
    (loaded) => {
      const mistakes = early.release();
      // The author may have changed their mind since.
      if (state !== "on") return null;
      loaded.start();
      for (const { error, isPromise } of mistakes) loaded.uncaught(error, isPromise);
      return loaded;
    },
    () => {
      early.release();
      return null;
    },
  );
}

function stop(): void {
  state = "stopped";
  void sender.then((loaded) => loaded?.stop());
  sender = Promise.resolve(null);
}

interface Early {
  readonly error: unknown;
  readonly isPromise: boolean;
}

/** Keeps the mistakes that nothing catches, until the part that reports is there to listen. */
function holdMistakes(): { readonly release: () => readonly Early[] } {
  const held: Early[] = [];
  const onError = ({ error, message }: ErrorEvent) => {
    held.push({ error: error ?? new Error(message), isPromise: false });
  };
  const onRejection = ({ reason }: PromiseRejectionEvent) => {
    held.push({ error: reason, isPromise: true });
  };
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return {
    release: () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      return held;
    },
  };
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

/** Counts one use, once for each thing that the author did, whichever way it was done. */
export function count(use: Use): void {
  void sender.then((loaded) => loaded?.count(use));
}
