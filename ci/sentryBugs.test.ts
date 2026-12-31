import { expect, test } from "vite-plus/test";
import { type Ask, get, words, WRITER } from "./issues.ts";
import { beginning, bug, file, missing, MOST, newGroups } from "./sentryBugs.ts";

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
const look = (...groups: unknown[]) => newGroups(() => Promise.resolve({ data: groups }), FROM);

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

test("what an author sent by hand is left to Sentry", async () => {
  const asked: string[] = [];
  await newGroups((path) => {
    asked.push(new URLSearchParams(path.split("?")[1]).get("query") ?? "");
    return Promise.resolve({ data: [] });
  }, FROM);
  expect(asked).toEqual(["issue.category:error !reported:by-author"]);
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
      // An old one that came back, whose own time counts only the days that were asked for.
      group("5", { lifetime: { firstSeen: "2026-12-01T00:00:00Z" } }),
      group("6", { lifetime: { firstSeen: "2026-12-30T13:00:00Z" } }),
    ),
  ).toEqual([
    { id: "6", name: "PLOTTY-6" },
    { id: "4", name: "PLOTTY-4" },
  ]);
});

test("only errors of the published page are asked for", async () => {
  let asked = "";
  await newGroups((path) => {
    asked = path;
    return Promise.resolve({ data: [] });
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

test("it is off without a time, and a wrong one is a mistake", () => {
  expect(beginning(undefined)).toBeUndefined();
  expect(beginning("")).toBeUndefined();
  expect(beginning("2026-12-30T12:00:00Z")).toBe(FROM);
  expect(() => beginning("soon")).toThrow("isn't a time");
});

test("Sentry pagination keeps the original endpoint, filters and oldest-first order", async () => {
  const link =
    '<https://example.org>; rel="previous"; results="false"; cursor="back", <https://example.org>; rel="next"; results="true"; cursor="2:0:0"';
  const paths: string[] = [];
  const result = await newGroups((path) => {
    paths.push(path);
    return Promise.resolve(
      paths.length === 1
        ? { data: Array.from({ length: 100 }, (_, i) => group(String(101 - i))), link }
        : {
            data: [group("2"), group("1")],
            link: link.replace('results="true"', 'results="false"'),
          },
    );
  }, FROM);
  expect(paths).toEqual([paths[0], paths[0] + "&cursor=2%3A0%3A0"]);
  expect(result).toHaveLength(101);
  expect(result[0]?.id).toBe("1");
});
