import { type Asked, type Attempt, type Result } from "../storage/attempts.ts";

/** Begins one try, and gives what ends it. Only the first end counts. */
export type Try = () => (result: Result) => void;

/**
 * For whoever asks a service for something. Each call of what it gives is one try, so trying again
 * is an entry of its own with the next number. `add` writes one down once it is over.
 */
export function asking(asked: Asked, add: (attempt: Omit<Attempt, "id" | "story">) => void): Try {
  let tries = 0;
  return () => {
    tries += 1;
    const attempt = tries;
    const at = Date.now();
    // The clock of the device can be set meanwhile.
    const began = performance.now();
    let isOver = false;
    return (result) => {
      // A service can still answer after the author cancelled.
      if (isOver) return;
      isOver = true;
      add({ ...asked, ...result, at, attempt, took: performance.now() - began });
    };
  };
}
