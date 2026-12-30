import { pathToFileURL } from "node:url";
import { type Ask, get, github, list, PAGE, setting, words, WRITER } from "./issues.ts";

/*
 * Files one bug on GitHub for each new kind of error that the published page has sent to Sentry.
 * The repository is public and what Sentry has is not. So a bug says only which group it is, and
 * where to read about it after signing in. Nothing else of Sentry's answer is ever used.
 */

const ORGANIZATION = "trebizondoculpepper";
const PROJECT = "plotty";
/** How many bugs one run may file. The rest come with the next one. */
export const MOST = 5;

/** All that is taken from Sentry. */
interface Group {
  /** Stays the same for as long as the group exists, also when it is solved and comes back. */
  id: string;
  /** Such as PLOTTY-12. */
  name: string;
}

interface Answer {
  readonly body: unknown;
  /** Where the next page begins, if there is one. */
  readonly next: string | undefined;
}

/** Asks Sentry for a path below the organization. */
export type AskSentry = (path: string) => Promise<Answer>;

/** The next page in the header "Link", which Sentry always gives, also when that page is empty. */
export function nextPage(link: string | null): string | undefined {
  const next = link?.split(/,\s*(?=<)/).find((each) => each.includes('rel="next"'));
  return next?.includes('results="true"') ? /cursor="([^"]+)"/.exec(next)?.[1] : undefined;
}

/** All groups since then, the newest first, which is how Sentry gives them. */
async function found(ask: AskSentry, since: number, cursor?: string): Promise<unknown[]> {
  const query = new URLSearchParams({
    project: PROJECT,
    environment: "production",
    query: "issue.category:error",
    statsPeriod: "14d",
    sort: "new",
    limit: String(PAGE),
    ...(cursor === undefined ? {} : { cursor }),
  });
  const { body, next } = await ask(`issues/?${query}`);
  const groups = list(body);
  const isPast = Date.parse(words(get(groups.at(-1), "firstSeen"))) < since;
  if (next === undefined || next === cursor || groups.length === 0 || isPast) return groups;
  return [...groups, ...(await found(ask, since, next))];
}

/** The groups of errors that were seen for the first time since then, the oldest first. */
export async function newGroups(ask: AskSentry, since: number): Promise<Group[]> {
  const groups = (await found(ask, since))
    .filter((group) => get(group, "issueCategory") === "error")
    .filter((group) => Date.parse(words(get(group, "firstSeen"))) >= since)
    .map((group) => ({ id: words(get(group, "id")), name: words(get(group, "shortId")) }));
  for (const { id, name } of groups) {
    // Both go into a public text, so they must be what they seem. The message doesn't repeat them.
    if (!/^\d+$/.test(id) || !/^PLOTTY-[0-9A-Z]+$/.test(name)) {
      throw new Error("Sentry gave a group whose id or name looks different from what it should");
    }
  }
  return groups.reverse();
}

export function bug({ id, name }: Group) {
  return {
    title: `The published app reported an error (${name})`,
    labels: ["bug", "priority:high"],
    body: `${mark(id)}
Sentry has a new group of errors from the published app: [${name}](https://${ORGANIZATION}.sentry.io/issues/${id}/). Only who has access to the project in Sentry can open it.

**This issue is public, and what Sentry has is not.** Copy nothing from there: no message, stack, recording or feedback. Say in your own words what goes wrong and how to make it happen with a made-up story.

1. Read the group in Sentry. If it isn't a mistake of Plotty, such as one from a browser extension, say so and close this.
2. Look for an issue about the same mistake. If there is one, link it and close this.
3. Otherwise describe the mistake here, so that it can be mended without access to Sentry. The pull request adds a test for it.

A group is filed once. When it happens again, also after it was mended, no other issue comes, and this one can be opened again.
`,
  };
}

function mark(id: string): string {
  return `<!-- sentry-group:${id} -->`;
}

/** The beginnings and titles of all that this has filed, open or closed. */
async function filed(ask: Ask, page = 1): Promise<string[]> {
  const creator = encodeURIComponent(WRITER);
  const path = `issues?state=all&creator=${creator}&per_page=${PAGE}&page=${page}`;
  const issues = list(await ask(path));
  // The title too, in case somebody has written the text anew.
  const known = issues.flatMap((issue) => [
    words(get(issue, "body")).split("\n", 1)[0]?.trim() ?? "",
    words(get(issue, "title")),
  ]);
  return issues.length < PAGE ? known : [...known, ...(await filed(ask, page + 1))];
}

/** The bugs that aren't there yet. */
export async function missing(ask: Ask, groups: readonly Group[]): Promise<Group[]> {
  if (groups.length === 0) return [];
  const known = new Set(await filed(ask));
  return groups.filter((group) => !known.has(mark(group.id)) && !known.has(bug(group).title));
}

/** Files them one after the other, so that a failure leaves the rest to the next run. */
export async function file(ask: Ask, groups: readonly Group[]): Promise<string[]> {
  const said: string[] = [];
  for (const group of groups.slice(0, MOST)) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other is the point
    const issue = await ask("issues", { method: "POST", body: JSON.stringify(bug(group)) });
    said.push(`${group.name} is #${Number(get(issue, "number"))}.`);
  }
  if (groups.length > MOST) said.push(`${groups.length - MOST} more wait for the next run.`);
  return said;
}

/** From when on groups count, or nothing while this is off. */
export function beginning(from: string | undefined): number | undefined {
  if (from === undefined || from === "") return undefined;
  const since = Date.parse(from);
  if (Number.isNaN(since)) throw new Error("SENTRY_BUGS_FROM isn't a time");
  return since;
}

function sentry(): AskSentry {
  const token = setting("SENTRY_READ_TOKEN");
  return async (path) => {
    const response = await fetch(`https://sentry.io/api/0/organizations/${ORGANIZATION}/${path}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    // Without its answer, since the log is public too.
    if (!response.ok) throw new Error(`Sentry answers ${response.status}`);
    const body: unknown = await response.json();
    return { body, next: nextPage(response.headers.get("link")) };
  };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const since = beginning(process.env.SENTRY_BUGS_FROM);
  if (since === undefined) {
    console.log("This is off, since the variable SENTRY_BUGS_FROM isn't set.");
  } else {
    const ask = github();
    const groups = await missing(ask, await newGroups(sentry(), since));
    const said =
      process.argv[2] === "look" ? groups.map(({ name }) => name) : await file(ask, groups);
    console.log(said.length === 0 ? "No new group of errors." : said.join("\n"));
  }
}
