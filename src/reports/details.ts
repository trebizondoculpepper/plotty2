import type { NotAStory } from "../storage/readStory.ts";
import type { Details } from "../storage/saves.ts";
import { deviceOf } from "./device.ts";
import { codeOf, safeAddress, safeView } from "./hide.ts";

/** What Plotty was doing when something failed. */
type Operation =
  | "save to a file"
  | "save a version"
  | "open a file"
  | "open an autosaved copy"
  | "autosave"
  | "autosave pictures"
  | "autosave steps of Undo"
  | "keep an earlier state"
  | "show a part of the page";

/** Why it failed, apart from what the error itself says. */
type Reason =
  | NotAStory
  | "file-unreadable"
  | "browser-full"
  | "browser-refused"
  /** The browser is full or refuses. Which of them it was isn’t kept. */
  | "undo-not-kept";

export interface Failure {
  readonly operation: Operation;
  readonly reason?: Reason;
  /** Only its kind and its places in Plotty's own files are used. */
  readonly error?: unknown;
  /** When it failed, or now. */
  readonly at?: number | null;
  /** The view or window that failed, by the name that it has for everyone. */
  readonly part?: string;
}

const MINUTE = 60_000;
/** The innermost ones say the most. */
const MOST_PLACES = 8;

/**
 * What a maker of Plotty needs to know of a failure, for the author to read and to copy. Like a
 * report, it is made only from parts that are known to be safe, and nothing of the story, of a file
 * or of an address gets in. What isn't known is left out.
 */
export function detailsOf({ operation, reason, error, at: time, part }: Failure): Details {
  const code = reason ?? codeOf(error instanceof Error ? error.message : "");
  const at = time ?? Date.now();
  const { browser, os } = deviceOf(navigator.userAgent);
  const { view } = safeView();
  const minutes = Math.floor(performance.now() / MINUTE);
  const lines: readonly (readonly [string, string | undefined])[] = [
    ["Code", code],
    ["Operation", operation],
    ["Part", part],
    // What is shown can be about to change when a part of the page fails.
    ["View", part === undefined ? view : undefined],
    ["Time", new Date(at).toISOString()],
    ["Plotty", `${__BUILD__.version}, build ${__BUILD__.commit}`],
    ["Deployment", deploymentOf(location)],
    ["Browser", browser && `${browser.name} ${browser.version}`],
    ["System", os?.name],
    ["Page open for", minutes === 1 ? "1 minute" : `${minutes} minutes`],
  ];
  const known = lines.flatMap(([name, value]) =>
    value === undefined ? [] : [`${name}: ${value}`],
  );
  const places = placesOf(error);
  const all = [...known, ...(places.length > 0 ? ["Places in the code:", ...places] : [])];
  const failure = [code, operation, part, ...places].join("\n");
  return {
    text: all.join("\n"),
    code,
    operation,
    version: __BUILD__.version,
    at: at / 1000,
    number: numberOf(failure),
    failure,
  };
}

const numbers = new Map<string, string>();

/**
 * The same failure keeps its number as long as the page is open, so that the message about it and
 * History agree. `randomUUID` isn't there on a page without https.
 */
function numberOf(failure: string): string {
  const known = numbers.get(failure);
  if (known !== undefined) return known;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const number = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  numbers.set(failure, number);
  return number;
}

/** A copy on a computer is for development, however it was built. A published one is for authors. */
export function deploymentOf({
  protocol,
  hostname,
}: Pick<Location, "protocol" | "hostname">): "production" | "development" {
  const isLocal = /^(localhost|.+\.(localhost|local|test)|127(\.\d+){3}|\[::1\])$/.test(hostname);
  return protocol === "https:" && !isLocal ? "production" : "development";
}

/** "    at draw (https://…/x.js:1:2)" in Chrome and Edge, "draw@https://…/x.js:1:2" in the others. */
const PLACE = /^(?:\s*at (?:async )?(?:(.+) \()?|(.*)@)(https?:\/\/[^\s()]+):(\d+):(\d+)\)?$/;

/** Where in Plotty's own files an error came from. */
function placesOf(error: unknown): readonly string[] {
  if (!(error instanceof Error) || error.stack === undefined) return [];
  // In some browsers it begins with the message, which can be anything.
  const { stack } = error;
  const start = stack.indexOf(error.message);
  const calls =
    error.message !== "" && start >= 0 ? stack.slice(start + error.message.length) : stack;
  return calls
    .split("\n")
    .flatMap((line) => {
      const [, chrome, other, address, row, column] = PLACE.exec(line) ?? [];
      const safe = safeAddress(address);
      if (!URL.canParse(safe)) return [];
      const name = chrome ?? other ?? "";
      const known = /^[\w$.?<>]{1,80}$/.test(name) ? `${name} ` : "";
      return [`${known}${new URL(safe).pathname}:${row}:${column}`];
    })
    .slice(0, MOST_PLACES);
}
