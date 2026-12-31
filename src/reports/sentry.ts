import type { ErrorInfo } from "react";
import * as Sentry from "@sentry/react";
import {
  isSafeAttribute,
  parts,
  safeBreadcrumb,
  safeCounts,
  safeError,
  safeLog,
  safeMetric,
  safeRecorded,
  safeReplay,
  safeSpan,
} from "./hide.ts";
import type { Note } from "./notes.ts";
import type { Use } from "./uses.ts";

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

/** Everything that leaves the page goes through here, so nothing does once this is closed. */
let isOpen = true;

/** How many counts go at the same time. The SDK takes 40 of all kinds, and forgets any more. */
const AT_ONCE = 10;

const transport: typeof Sentry.makeFetchTransport = (options) => {
  const fetching = Sentry.makeFetchTransport(options);
  return {
    flush: (timeout) => fetching.flush(timeout),
    send: async (envelope) => {
      if (!isOpen) return {};
      const [[about, content] = []] = envelope[1];
      if (parts(about).type !== "trace_metric") return fetching.send(envelope);
      const waiting = safeCounts(content).map((single) => {
        const own = structuredClone(envelope);
        for (const item of own[1]) {
          Object.assign(item[0], { item_count: 1 });
          Object.assign(item[1], single);
        }
        return own;
      });
      while (isOpen && waiting.length > 0) {
        // oxlint-disable-next-line no-await-in-loop -- the SDK drops what comes while too many are on their way
        await Promise.all(waiting.splice(0, AT_ONCE).map((own) => fetching.send(own)));
      }
      return {};
    },
  };
};

export function start(): void {
  Sentry.init({
    dsn: DSN,
    transport,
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
    beforeSendMetric: safeMetric,
    beforeBreadcrumb: (crumb, hint) => safeBreadcrumb(crumb, parts(hint).event),
  });
  Sentry.addEventProcessor((event) =>
    // The type of the SDK for events doesn’t have the parts of a replay.
    event.type === "replay_event" ? safeReplay(event) : event,
  );
}

/** Ends it for good. What wasn’t sent yet is dropped. */
export function stop(): void {
  isOpen = false;
  const client = Sentry.getClient();
  if (client) client.getOptions().enabled = false;
  void Sentry.getReplay()?.stop({ flush: false });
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

export function count(use: Use): void {
  Sentry.metrics.count(use, 1);
}
