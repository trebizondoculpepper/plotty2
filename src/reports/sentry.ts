import type { ErrorInfo } from "react";
import * as Sentry from "@sentry/react";
import {
  isSafeAttribute,
  parts,
  safeBreadcrumb,
  safeError,
  safeLog,
  safeRecorded,
  safeReplay,
  safeSpan,
} from "./hide.ts";
import type { Note } from "./notes.ts";

/** Says where reports go. It isn’t a secret: every page that reports shows it, and it only lets in. */
const DSN = "https://e04bbb5062cce77e4c7ccbda60d427d5@o516097.ingest.us.sentry.io/4512692157153280";

/**
 * The names of the attributes that a replay hides. The SDK takes a list and asks whether a name is in
 * it. A list can’t say "all but these", so this one answers for itself. `e2e/reports.spec.ts` fails if
 * a new version of the SDK asks in another way.
 */
class AllButSafe extends Array<string> {
  override includes(name: string): boolean {
    return !isSafeAttribute(name);
  }
}

export function start(): void {
  Sentry.init({
    dsn: DSN,
    release: `plotty@${__BUILD__.version}`,
    environment: "production",
    // Nothing about who it is, not even the address of the device. `hide.ts` adds the browser.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: false, response: false },
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      hostName: false,
      stackFrameVariables: false,
      frameContextLines: 0,
    },
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: true,
        maskAllInputs: true,
        // Drawings, the wheel and pictures become empty boxes.
        blockAllMedia: true,
        // And so does what an author wrote with formats, and a link, whose address can’t be masked.
        block: ["[data-formatted]", "[contenteditable]", "a[href]", "iframe"],
        maskAttributes: new AllButSafe(),
        beforeAddRecordingEvent: safeRecorded,
      }),
    ],
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1,
    beforeSend: safeError,
    beforeSendSpan: safeSpan,
    beforeSendLog: safeLog,
    beforeSendMetric: () => null,
    beforeBreadcrumb: (crumb, hint) => safeBreadcrumb(crumb, parts(hint).event),
  });
  Sentry.addEventProcessor((event) =>
    // The type of the SDK for events doesn’t have the parts of a replay.
    event.type === "replay_event" ? safeReplay(event) : event,
  );
}

const report = Sentry.reactErrorHandler();

export function caught(error: unknown, info: ErrorInfo): void {
  report(error, info);
}

/** A mistake from before this part was loaded, reported as the SDK does with later ones. */
export function uncaught(error: unknown, isPromise: boolean): void {
  const type = `auto.browser.global_handlers.${isPromise ? "onunhandledrejection" : "onerror"}`;
  Sentry.captureException(error, { mechanism: { type, handled: false } });
}

export function log(words: Note): void {
  Sentry.logger.warn(words);
}
