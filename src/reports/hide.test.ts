// @vitest-environment jsdom
import { expect, test } from "vite-plus/test";
import {
  isSafeAttribute,
  safeAddress,
  safeBreadcrumb,
  safeCounts,
  safeError,
  safeLog,
  safeMetric,
  safeRecorded,
  safeSpan,
} from "./hide.ts";

const OURS = `${location.origin}/assets/index-Ab1.js`;

test("an error keeps its kind and its place, and loses its words and all that is added to it", () => {
  const event = safeError({
    type: undefined,
    message: "Ash",
    transaction: "Ash",
    user: { id: "Ash" },
    extra: { story: "Ash" },
    tags: { scene: "Ash", replayId: "r1" },
    contexts: { story: { title: "Ash" }, trace: { trace_id: "t", span_id: "s" } },
    request: {
      url: `${location.origin}/?story=Ash#Ash`,
      headers: { "User-Agent": "B", Referer: "Ash" },
    },
    breadcrumbs: [
      { category: "ui.click", message: 'button[aria-label="Ash"]', data: { name: "Ash" } },
      { category: "ui.click", message: "div[role=tab]" },
      { category: "sentry.event", message: "Ash" },
    ],
    exception: {
      values: [
        {
          type: "TypeError",
          value: "Cannot read properties of undefined (reading 'Ash')",
          stacktrace: {
            frames: [
              { filename: OURS, function: "draw", lineno: 1, colno: 20, vars: { a: "Ash" } },
              { filename: "blob:Ash", function: "Object.x [as Ash]", context_line: "Ash" },
            ],
          },
        },
        { type: "Ash", value: "There is no scene “Ash”" },
      ],
    },
  });
  expect(JSON.stringify(event)).not.toContain("Ash");
  expect(event.exception?.values).toEqual([
    {
      type: "TypeError",
      value: "Cannot read properties of undefined",
      stacktrace: {
        frames: [
          { filename: OURS, function: "draw", lineno: 1, colno: 20 },
          { filename: "[hidden]", function: "?" },
        ],
      },
    },
    { type: "Error", value: "[hidden]" },
  ]);
  expect(event.breadcrumbs?.map(({ message }) => message)).toEqual([
    undefined,
    "div[role=tab]",
    undefined,
  ]);
  expect(event.request).toEqual({ url: `${location.origin}/` });
  expect(event.contexts?.build).toEqual(__BUILD__);
  expect(event.tags).toEqual({ replayId: "r1", code: "other", operation: "action" });
});

test("only an address of Plotty is kept, without what follows its path", () => {
  expect(safeAddress(`${OURS}?a=Ash`)).toBe(OURS);
  expect(safeAddress(`${location.origin}/Ash`)).toBe("[hidden]");
  expect(safeAddress("https://example.com/assets/a.js")).toBe("[hidden]");
  expect(safeAddress(undefined)).toBe("[hidden]");
});

test("an attribute that nobody has looked at is hidden", () => {
  expect(isSafeAttribute("class")).toBe(true);
  for (const name of ["aria-label", "title", "alt", "id", "data-line", "data-new"])
    expect(isSafeAttribute(name), name).toBe(false);
});

test("a click says which element it was, and nothing that the console says is kept", () => {
  const tab = document.createElement("div");
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-label", "Ash");
  const crumb = { category: "ui.click", message: "Ash", data: { name: "Ash" } };
  const click = new Event("click");
  tab.dispatchEvent(click);
  expect(safeBreadcrumb(crumb, click)).toEqual({ category: "ui.click", message: "div[role=tab]" });
  expect(safeBreadcrumb(crumb, null)).toEqual({ category: "ui.click", message: "[hidden]" });
  expect(safeBreadcrumb({ category: "console", message: "Ash" }, null)).toBeNull();
});

test("a span keeps its times and numbers", () => {
  const span = {
    ...{ trace_id: "t", span_id: "s", start_timestamp: 1, end_timestamp: 2 },
    ...{ status: "ok" as const, is_segment: false },
  };
  const attributes = { "sentry.op": "ui.webvital.lcp", element: "Ash", "lcp.size": 9 };
  expect(safeSpan({ ...span, name: "Ash", attributes })).toEqual({
    ...span,
    name: "ui.webvital.lcp",
    attributes: { "sentry.op": "ui.webvital.lcp", "lcp.size": 9 },
  });
});

test("a log is one of the fixed lines, or isn’t sent", () => {
  const attributes = { title: "Ash", "sentry.release": "plotty@2" };
  expect(safeLog({ level: "warn", message: "A story couldn’t be opened", attributes })).toEqual({
    ...{ level: "warn", message: "A story couldn’t be opened" },
    attributes: { "sentry.release": "plotty@2" },
  });
  expect(safeLog({ level: "warn", message: "Ash couldn’t be opened" })).toBeNull();
});

test("a replay notes the element and the times, and nothing that it doesn’t know", () => {
  const node = { id: 4, tagName: "button", textContent: "Ash", attributes: { title: "Ash" } };
  const click = { category: "ui.click", message: "Ash", data: { nodeId: 4, node, route: "Ash" } };
  const clicked = safeRecorded({ type: 5, data: { tag: "breadcrumb", payload: click } });
  expect(JSON.stringify(clicked)).not.toContain("Ash");
  expect(clicked).toMatchObject({ data: { payload: { message: "button", data: { nodeId: 4 } } } });
  const load = { op: "resource.img", description: "blob:Ash", data: { size: 3, name: "Ash" } };
  const loaded = safeRecorded({ type: 5, data: { tag: "performanceSpan", payload: load } });
  expect(loaded).toMatchObject({
    data: { payload: { description: "[hidden]", data: { size: 3 } } },
  });
  expect(JSON.stringify(loaded)).not.toContain("Ash");
  expect(safeRecorded({ type: 5, data: { tag: "new", payload: { a: "Ash" } } })).toBeNull();
});

test("a counter is one of the fixed names and a one, or isn’t sent", () => {
  const attributes = {
    "sentry.release": "plotty@2.0.1",
    "sentry.environment": "production",
    "sentry.replay_id": "r1",
    "user.id": "Ash",
    scene: "Ash",
  };
  expect(safeMetric({ name: "view.wheel", type: "counter", value: 1, attributes })).toEqual({
    name: "view.wheel",
    type: "counter",
    value: 1,
    attributes: { "sentry.release": "plotty@2.0.1", "sentry.environment": "production" },
  });
  expect(safeMetric({ name: "view.Ash", type: "counter", value: 1 })).toBeNull();
  expect(safeMetric({ name: "view.wheel", type: "counter", value: 17 })).toBeNull();
  expect(safeMetric({ name: "view.wheel", type: "gauge", value: 1 })).toBeNull();
});

test("two counters of one list are sent apart with nothing in common, and nothing says which came first", () => {
  const counted = (name: string, timestamp: number) => ({
    ...{ name, type: "counter", value: 1, timestamp, trace_id: "t", span_id: "s", unit: "Ash" },
    attributes: {
      "sentry.release": { value: "plotty@2.0.1", type: "string" },
      "sentry.replay_id": { value: "r1", type: "string" },
      "sentry.timestamp.sequence": { value: 4, type: "integer" },
    },
  });
  const ingest_settings = { infer_ip: "never", infer_user_agent: "never" };
  const items = [counted("view.wheel", 7250.5), counted("app.start", 7199)];
  const sent = safeCounts({ version: 2, ingest_settings, items, visit: "v1" });
  const release = { "sentry.release": { value: "plotty@2.0.1", type: "string" } };
  const ids = sent.flatMap(({ items: each }) => each.map(({ trace_id }) => trace_id));
  const alone = (name: string, timestamp: number, trace_id: string | undefined) => ({
    version: 2,
    ingest_settings,
    items: [{ ...once(name, timestamp), attributes: release, trace_id }],
  });
  expect(sent).toEqual([alone("app.start", 3600, ids[0]), alone("view.wheel", 7200, ids[1])]);
  expect(ids).toEqual([
    expect.stringMatching(/^[\da-f]{32}$/),
    expect.stringMatching(/^[\da-f]{32}$/),
  ]);
  expect(ids[0]).not.toBe(ids[1]);
});

const once = (name: string, timestamp: number) => ({ name, type: "counter", value: 1, timestamp });
