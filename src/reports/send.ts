import { DSN } from "./address.ts";
import type { Details } from "./details.ts";
import { canReport } from "./reports.ts";

/*
 * Sends one report of one error, because the author read it and said so. It doesn't use the SDK of
 * Sentry, which would also start to listen, to record and to send what waits. So this is all that
 * leaves the page, whether the author allows the reports that go by themselves or not.
 */

/** One failure, with a number that nothing else has. */
export interface Report {
  readonly details: Details;
  /** By which Sentry knows it again, also when it comes twice. */
  readonly number: string;
  /** Exactly what is shown and sent. */
  readonly text: string;
}

const WAIT = 15_000;

/** The report of each failure since the page opened, so that it keeps its number. */
const reports = new Map<string, Report>();
/** By the number, since the same failure can be open in two places. */
const sent = new Set<string>();
const underway = new Map<string, Promise<boolean>>();

/** What a report of it would say, or what it said if it was sent already. */
export function reportOf(details: Details): Report {
  const before = reports.get(details.failure);
  if (before && (sent.has(before.number) || underway.has(before.number))) return before;
  const number = before?.number ?? crypto.randomUUID().replaceAll("-", "");
  const report = { details, number, text: `${details.text}\nReport number: ${number}` };
  reports.set(details.failure, report);
  return report;
}

export function wasSent({ number }: Report): boolean {
  return sent.has(number);
}

/** Whether it got there. The same report is never sent twice, and one that failed isn't kept for later. */
export function send(report: Report): Promise<boolean> {
  if (!canReport()) return Promise.resolve(false);
  const { number } = report;
  if (sent.has(number)) return Promise.resolve(true);
  const now = underway.get(number) ?? post(report).finally(() => underway.delete(number));
  underway.set(number, now);
  return now;
}

async function post(report: Report): Promise<boolean> {
  try {
    const { ok } = await fetch(addressOf(DSN), {
      method: "POST",
      body: envelopeOf(report),
      credentials: "omit",
      referrerPolicy: "strict-origin",
      signal: AbortSignal.timeout(WAIT),
    });
    if (ok) {
      sent.add(report.number);
      // What was sent is shown from now on, and not a later preview of the same failure.
      reports.set(report.details.failure, report);
    }
    return ok;
  } catch {
    // No connection, too slow, or something in the browser that blocks Sentry.
    return false;
  }
}

function addressOf(dsn: string): string {
  const { origin, username, pathname } = new URL(dsn);
  const query = new URLSearchParams({ sentry_version: "7", sentry_key: username });
  return `${origin}/api${pathname}/envelope/?${query}`;
}

/** As Sentry takes it: a line about all of it, one about its only part, and that part. */
function envelopeOf({ details, number, text }: Report): string {
  const { code, operation, at } = details;
  const event = {
    event_id: number,
    timestamp: at,
    platform: "javascript",
    level: "error",
    release: `plotty@${__BUILD__.version}`,
    environment: "production",
    message: text,
    // To find these among the others. `ci/sentryBugs.ts` leaves them out by the first one.
    tags: { reported: "by-author", code, operation },
    fingerprint: ["reported-by-author", code, operation],
    // Sentry would otherwise note from which address it came.
    sdk: { name: "plotty.report", version: __BUILD__.version, settings: { infer_ip: "never" } },
  };
  return [{ event_id: number }, { type: "event" }, event]
    .map((part) => JSON.stringify(part))
    .join("\n");
}
