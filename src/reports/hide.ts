import type { Breadcrumb, BrowserOptions, ErrorEvent, Event, Log } from "@sentry/react";
import { deviceOf } from "./device.ts";
import { NOTES } from "./notes.ts";
import { USES } from "./uses.ts";

/*
 * What is taken out of a report before it leaves the browser. A story must never be in one, and
 * nobody can list every place where its words turn up: a label, an attribute, the message of an
 * error, the name of a file. So nothing here looks for what is private. Each function makes a new
 * thing from the few parts that are known to be safe, and whatever is new is left out by itself.
 */

type StreamedSpan = Parameters<NonNullable<BrowserOptions["beforeSendSpan"]>>[0];
type Metric = Parameters<NonNullable<BrowserOptions["beforeSendMetric"]>>[0];

const HIDDEN = "[hidden]";

/** Attributes whose values are ours, never an author's. A replay needs them to look like the page. */
const SAFE_ATTRIBUTES: ReadonlySet<string> = new Set([
  ...["class", "role", "type", "rel", "media", "dir", "lang", "charset", "width", "height"],
  ...["hidden", "disabled", "checked", "open", "tabindex", "colspan", "rowspan", "rows", "cols"],
  ...["aria-hidden", "aria-expanded", "aria-selected", "aria-checked", "aria-pressed"],
  ...["aria-disabled", "aria-modal", "aria-orientation", "aria-current", "aria-haspopup"],
  ...["data-part", "data-open", "data-shown", "data-dimmed", "data-faded", "data-selected"],
  ...["data-folded", "data-side", "data-wide", "data-narrow", "data-contents", "data-away"],
]);

export function isSafeAttribute(name: string): boolean {
  return SAFE_ATTRIBUTES.has(name);
}

/** Text of a span or a log that the SDK or the build wrote. Numbers and switches are always kept. */
const SAFE_WORDS: ReadonlySet<string> = new Set([
  ...["sentry.op", "sentry.origin", "sentry.source", "sentry.release", "sentry.environment"],
  ...["sentry.sdk.name", "sentry.sdk.version", "sentry.segment.id", "sentry.replay_id"],
  ...["sentry.trace_lifecycle", "sentry.idle_span_finish_reason", "sentry.span.source"],
  ...["browser.name", "browser.version", "http.request.method"],
]);

function safeAttributes(all: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(all).filter(
      ([name, value]) =>
        typeof value === "number" || typeof value === "boolean" || SAFE_WORDS.has(name),
    ),
  );
}

/** The start of what a browser or React says about a mistake, up to where it may quote something. */
const KNOWN_MESSAGES: readonly RegExp[] = [
  /^Minified React error #\d+/,
  /^Cannot (read|set) properties of (undefined|null)/,
  /^(undefined|null) is not an object/,
  /^Maximum call stack size exceeded/,
  /^Invalid array length/,
  /^Failed to fetch dynamically imported module/,
  /^error loading dynamically imported module/,
  /^Importing a module script failed/,
  /^ResizeObserver loop/,
  /^Script error/,
];

function safeMessage(message = ""): string {
  for (const known of KNOWN_MESSAGES) {
    const [start] = known.exec(message) ?? [];
    if (start !== undefined) return start;
  }
  return HIDDEN;
}

/** An address of Plotty itself, without what comes after its path. Any other one is hidden. */
export function safeAddress(address: string | undefined): string {
  if (address === undefined || !URL.canParse(address, location.href)) return HIDDEN;
  const { origin, pathname } = new URL(address, location.href);
  const isOurs = pathname === "/" || /^\/assets\/[\w.-]+$/.test(pathname);
  return origin === location.origin && isOurs ? `${origin}${pathname}` : HIDDEN;
}

type Exceptions = NonNullable<NonNullable<Event["exception"]>["values"]>;
type Frame = NonNullable<NonNullable<Exceptions[number]["stacktrace"]>["frames"]>[number];

function safeFrame({ filename, function: name, lineno, colno, in_app }: Frame): Frame {
  return {
    filename: safeAddress(filename),
    // A browser can write "Object.x [as y]", where y is any key, such as the name of a tag.
    function: name !== undefined && /^[\w$.?<>]{1,80}$/.test(name) ? name : "?",
    ...(lineno !== undefined && { lineno }),
    ...(colno !== undefined && { colno }),
    ...(in_app !== undefined && { in_app }),
  };
}

function safeException({ type, value, mechanism, stacktrace }: Exceptions[number]) {
  return {
    type: /^[A-Z][A-Za-z]{0,40}(Error|Exception)$/.test(type ?? "") ? type : "Error",
    value: safeMessage(value),
    ...(mechanism && {
      mechanism: {
        type: mechanism.type,
        ...(mechanism.handled !== undefined && { handled: mechanism.handled }),
        ...(mechanism.exception_id !== undefined && { exception_id: mechanism.exception_id }),
        ...(mechanism.parent_id !== undefined && { parent_id: mechanism.parent_id }),
      },
    }),
    ...(stacktrace && { stacktrace: { frames: (stacktrace.frames ?? []).map(safeFrame) } }),
  };
}

/** The element of an event, without its names: "button", or "div[role=tab]". */
function elementWords(event: unknown): string {
  const target = event instanceof window.Event ? event.target : null;
  if (!(target instanceof Element)) return HIDDEN;
  const role = target.getAttribute("role");
  return `${target.tagName.toLowerCase()}${role === null ? "" : `[role=${role}]`}`;
}

/** Made while the element is at hand. What the SDK writes about it has its label and its title. */
export function safeBreadcrumb(crumb: Breadcrumb, event: unknown): Breadcrumb | null {
  const { category = "", timestamp, level, type } = crumb;
  if (category === "console") return null;
  return {
    category,
    ...(timestamp !== undefined && { timestamp }),
    ...(level !== undefined && { level }),
    ...(type !== undefined && { type }),
    ...(category.startsWith("ui.") && { message: elementWords(event) }),
  };
}

function safeCrumbAgain({ category = "", timestamp, level, type, message = "" }: Breadcrumb) {
  const isElement = category.startsWith("ui.") && /^[a-z\d]+(\[role=[a-z]+\])?$/.test(message);
  return { category, timestamp, level, type, ...(isElement && { message }) };
}

/** The view that is open, by the name of its folder. A view of another kind of name is left out. */
export function safeView(): { readonly view?: string } {
  const tab = document.querySelector(`[role="tab"][aria-selected="true"][id^="tab-"]`);
  const view = /^tab-([a-z][a-z-]{0,30})$/.exec(tab?.id ?? "")?.[1];
  return view === undefined ? {} : { view };
}

/** A name for the kind of mistake, to search for: "react-185", "null-access", or "other". */
export function codeOf(message = ""): string {
  const [, react] = /^Minified React error #(\d+)/.exec(message) ?? [];
  if (react !== undefined) return `react-${react}`;
  if (/^(Cannot (read|set) properties of|undefined is not|null is not)/.test(message))
    return "null-access";
  if (message.startsWith("Maximum call stack")) return "endless-recursion";
  if (/dynamically imported module|^Importing a module/.test(message)) return "file-not-loaded";
  return "other";
}

/** What the app was doing: drawing the page, something it had put off, or answering an action. */
function operationOf(mechanism = ""): string {
  if (mechanism.includes("react")) return "draw";
  return /unhandledrejection|setTimeout|setInterval|requestAnimationFrame/.test(mechanism)
    ? "background"
    : "action";
}

/** The parts that every report has, and that the SDK and the build made. */
function safeEnvelope(event: Event) {
  const { trace, replay } = event.contexts ?? {};
  return {
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    release: event.release,
    environment: event.environment,
    sdk: event.sdk,
    sdkProcessingMetadata: event.sdkProcessingMetadata,
    contexts: {
      ...(trace && { trace: { trace_id: trace.trace_id, span_id: trace.span_id } }),
      ...(replay && { replay }),
      ...deviceOf(navigator.userAgent),
      build: { version: __BUILD__.version, commit: __BUILD__.commit },
    },
    request: { url: safeAddress(event.request?.url) },
    tags: {
      ...(typeof event.tags?.replayId === "string" && { replayId: event.tags.replayId }),
      ...safeView(),
    },
  };
}

export function safeError(event: ErrorEvent): ErrorEvent {
  const images = event.debug_meta?.images;
  const envelope = safeEnvelope(event);
  // The last one is what was thrown, and those before it are its causes.
  const thrown = event.exception?.values?.at(-1);
  return {
    ...envelope,
    tags: {
      ...envelope.tags,
      code: codeOf(thrown?.value),
      operation: operationOf(thrown?.mechanism?.type),
    },
    type: undefined,
    exception: { values: (event.exception?.values ?? []).map(safeException) },
    breadcrumbs: (event.breadcrumbs ?? []).map(safeCrumbAgain),
    // Which source map belongs to which file.
    ...(images && { debug_meta: { images } }),
  };
}

/** The part of a replay that says what it is about. Its recording is hidden while it is made. */
export function safeReplay(event: Event): Event {
  const kept = parts(event);
  const names = ["replay_id", "segment_id", "replay_type", "replay_start_timestamp"];
  return {
    ...safeEnvelope(event),
    ...Object.fromEntries([...names, "error_ids", "trace_ids"].map((name) => [name, kept[name]])),
    type: event.type,
    ...{ urls: Array.isArray(kept.urls) ? kept.urls.map((url) => safeAddress(String(url))) : [] },
  };
}

export function safeSpan(span: StreamedSpan): StreamedSpan {
  const { "sentry.op": op } = span.attributes;
  const isFile = typeof op === "string" && op.startsWith("resource.");
  return {
    trace_id: span.trace_id,
    span_id: span.span_id,
    ...(span.parent_span_id !== undefined && { parent_span_id: span.parent_span_id }),
    name: isFile ? safeAddress(span.name) : typeof op === "string" ? op : HIDDEN,
    start_timestamp: span.start_timestamp,
    ...(span.end_timestamp !== undefined && { end_timestamp: span.end_timestamp }),
    status: span.status,
    is_segment: span.is_segment,
    attributes: safeAttributes(span.attributes),
  };
}

export function safeLog(log: Log): Log | null {
  const message = String(log.message);
  if (!NOTES.some((note) => note === message)) return null;
  return { level: log.level, message, attributes: safeAttributes(log.attributes ?? {}) };
}

/** A counter is a name of the list and a one. Which version of Plotty it was is all that goes with it. */
export function safeMetric(metric: Metric): Metric | null {
  const { name, type, value, attributes = {} } = metric;
  if (type !== "counter" || value !== 1 || !USES.some((use) => use === name)) return null;
  return {
    name,
    type,
    value,
    attributes: Object.fromEntries(
      Object.entries(attributes).filter(([key]) => COUNTED_WITH.has(key)),
    ),
  };
}

const COUNTED_WITH: ReadonlySet<string> = new Set(["sentry.release", "sentry.environment"]);
const HOUR = 60 * 60;

/**
 * Makes of a list of counters one list for each, to be sent by itself, since those in one request are
 * from one visit. What the SDK adds after `safeMetric` is gone: the visit, the order and the moment.
 * So two of them can't be joined, neither with each other nor with a mistake or a recording.
 */
export function safeCounts(content: unknown) {
  const { version, ingest_settings, items } = parts(content);
  const counts = (Array.isArray(items) ? items : []).map(safeCount);
  counts.sort((one, other) => one.name.localeCompare(other.name));
  return counts.map((count) => ({ version, ingest_settings, items: [count] }));
}

function safeCount(metric: unknown) {
  const { name, type, value, timestamp, attributes } = parts(metric);
  return {
    name: String(name),
    type,
    value,
    // Sentry wants one. This is of nothing else.
    trace_id: crypto.randomUUID().replaceAll("-", ""),
    timestamp: Math.floor(Number(timestamp) / HOUR) * HOUR,
    attributes: Object.fromEntries(
      Object.entries(parts(attributes)).filter(([key]) => COUNTED_WITH.has(key)),
    ),
  };
}

type Parts = Readonly<Record<string, unknown>>;

export function parts(value: unknown): Parts {
  return typeof value === "object" && value !== null ? { ...value } : {};
}

function numbersOf(value: unknown): Parts {
  return Object.fromEntries(
    Object.entries(parts(value)).filter(
      ([, each]) => typeof each === "number" || typeof each === "boolean",
    ),
  );
}

/** What a replay notes beside the page itself, such as a click or a file that was loaded. */
export function safeRecorded<Recorded extends { readonly data?: unknown }>(
  event: Recorded,
): Recorded | null {
  const { tag, payload } = parts(event.data);
  const { type, category, level, timestamp, op, description, data, ...times } = parts(payload);
  // The settings of the recording, which are ours.
  if (tag === "options") return event;
  if (tag === "breadcrumb") {
    if (typeof category !== "string" || category === "console") return null;
    const { id, tagName } = parts(parts(data).node);
    const node =
      tagName === undefined ? {} : { node: { id, tagName, textContent: "", attributes: {} } };
    const message = typeof tagName === "string" ? tagName : "";
    const seen = { ...numbersOf(data), ...node };
    return {
      ...event,
      data: { tag, payload: { type, category, level, timestamp, message, data: seen } },
    };
  }
  if (tag === "performanceSpan") {
    const { startTimestamp, endTimestamp } = times;
    const address = safeAddress(typeof description === "string" ? description : undefined);
    const span = { op, description: address, startTimestamp, endTimestamp, data: numbersOf(data) };
    return { ...event, data: { tag, payload: span } };
  }
  return null;
}
