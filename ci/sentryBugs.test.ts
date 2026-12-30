import { expect, test } from "vite-plus/test";
import { type Ask, get, words, WRITER } from "./issues.ts";
import { beginning, bug, file, missing, MOST, newGroups, nextPage } from "./sentryBugs.ts";

const FROM = Date.parse("2026-12-30T12:00:00Z");
const SECRET = "Zanzibar";
/** A group with the secret in every field that an error, an author or a visitor can fill. */
const group = (id: string, other: Record<string, unknown> = {}) => ({
  id,
  shortId: `PLOTTY-${id}`,
  firstSeen: "2026-12-30T13:00:00Z",
  issueCategory: "error",
  title: SECRET,
  culprit: SECRET,
  permalink: `https://example.org/${SECRET}`,
  metadata: { type: SECRET, value: SECRET, filename: SECRET },
  annotations: [SECRET],
  ...other,
});
const look = (...groups: unknown[]) =>
  newGroups(() => Promise.resolve({ body: groups, next: undefined }), FROM);

/** The issues of a repository, which can be filed and listed. */
function project() {
  const issues: Record<string, unknown>[] = [];
  const ask: Ask = (path, change) => {
    if (!change) return Promise.resolve(path.endsWith("&page=1") ? [...issues] : []);
    const issue = {
      number: issues.length + 1,
      title: get(JSON.parse(change.body), "title"),
      body: get(JSON.parse(change.body), "body"),
      labels: get(JSON.parse(change.body), "labels"),
    };
    issues.push(issue);
    return Promise.resolve(issue);
  };
  const run = async (...groups: unknown[]) => file(ask, await missing(ask, await look(...groups)));
  return { issues, run, ask };
}

test("a bug says which group it is, and nothing else that Sentry has", async () => {
  const { issues, run } = project();
  await run(group("12"));
  expect(issues).toHaveLength(1);
  expect(issues[0]).toMatchObject({
    title: "The published app reported an error (PLOTTY-12)",
    labels: ["bug", "priority:high"],
  });
  expect(words(issues[0]?.body)).toContain("https://trebizondoculpepper.sentry.io/issues/12/");
  expect(JSON.stringify(issues)).not.toContain(SECRET);
});

test("a group is filed once, however often it happens, and each group by itself", async () => {
  const { issues, run } = project();
  await run(group("12", { count: "1" }));
  await run(group("12", { count: "2" }), group("13"));
  expect(await run(group("12"), group("13"))).toEqual([]);
  expect(issues.map(({ title }) => title)).toEqual([
    bug({ id: "12", name: "PLOTTY-12" }).title,
    bug({ id: "13", name: "PLOTTY-13" }).title,
  ]);
});

test("a bug that is closed or was written anew is still known", async () => {
  const { issues, run } = project();
  await run(group("12"), group("13"));
  Object.assign(issues[0] ?? {}, { state: "closed", title: "Dragging a chapter fails" });
  Object.assign(issues[1] ?? {}, { body: "Written anew" });
  expect(await run(group("12"), group("13"))).toEqual([]);
});

test("closed ones are asked for too, and only those of the workflow", async () => {
  const paths: string[] = [];
  const ask: Ask = (path) => {
    paths.push(path);
    return Promise.resolve([]);
  };
  await missing(ask, [{ id: "12", name: "PLOTTY-12" }]);
  expect(paths[0]).toContain("state=all");
  expect(paths[0]).toContain(`creator=${encodeURIComponent(WRITER)}`);
});

test("what was there before, and what isn't an error, is left out", async () => {
  expect(
    await look(
      group("1", { firstSeen: "2026-12-30T11:59:59Z" }),
      group("2", { issueCategory: "feedback" }),
      group("3", { firstSeen: undefined }),
      group("4"),
    ),
  ).toEqual([{ id: "4", name: "PLOTTY-4" }]);
});

test("only errors of the published page are asked for", async () => {
  let asked = "";
  await newGroups((path) => {
    asked = path;
    return Promise.resolve({ body: [], next: undefined });
  }, FROM);
  const query = new URLSearchParams(asked.split("?")[1]);
  expect(query.get("environment")).toBe("production");
  expect(query.get("project")).toBe("plotty");
});

test.each([
  ["an id", { id: SECRET }],
  ["a name", { shortId: `PLOTTY-1 ${SECRET}` }],
])("%s that looks wrong stops everything, without being repeated", async (_, other) => {
  const error = await look(group("1", other)).catch((caught: unknown) => String(caught));
  expect(error).toContain("looks different");
  expect(error).not.toContain(SECRET);
});

test("many new groups come a few at a time, the oldest first", async () => {
  const { issues, run } = project();
  const many = Array.from({ length: MOST + 2 }, (_, i) => group(String(90 - i)));
  expect(await run(...many)).toContain("2 more wait for the next run.");
  expect(issues).toHaveLength(MOST);
  expect(words(issues[0]?.title)).toContain(`PLOTTY-${90 - MOST - 1}`);
  await run(...many);
  expect(issues).toHaveLength(MOST + 2);
});

test("every page is read, until the groups are older", async () => {
  const pages = [
    [group("9"), group("8")],
    [group("7"), group("1", { firstSeen: "2026-12-29" })],
  ];
  const asked: (string | null)[] = [];
  const groups = await newGroups((path) => {
    asked.push(new URLSearchParams(path.split("?")[1]).get("cursor"));
    return Promise.resolve({ body: pages[asked.length - 1], next: `0:${asked.length}:0` });
  }, FROM);
  expect(groups.map(({ id }) => id)).toEqual(["7", "8", "9"]);
  expect(asked).toEqual([null, "0:1:0"]);
});

test("Sentry says where the next page begins, and whether there is anything on it", () => {
  const link = (results: boolean) =>
    `<https://sentry.io/a?limit=1,2>; rel="previous"; results="false"; cursor="0:0:1", <https://sentry.io/a>; rel="next"; results="${results}"; cursor="0:100:0"`;
  expect(nextPage(link(true))).toBe("0:100:0");
  expect(nextPage(link(false))).toBeUndefined();
  expect(nextPage(null)).toBeUndefined();
});

test("it is off without a time, and a wrong one is a mistake", () => {
  expect(beginning(undefined)).toBeUndefined();
  expect(beginning("")).toBeUndefined();
  expect(beginning("2026-12-30T12:00:00Z")).toBe(FROM);
  expect(() => beginning("soon")).toThrow("isn't a time");
});
