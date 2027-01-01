import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { USES, type Use } from "../src/reports/uses.ts";
import { get, list } from "./issues.ts";

/*
 * Says how often each feature was used, by the counts that Sentry has. It only reads, and asks for
 * nothing but sums: no single report, no time of one and nothing about who it was. The command line
 * tool of Sentry signs in by itself, so no token is ever here. `doc/usage.md` says how to run it.
 */

const ORGANIZATION = "trebizondoculpepper";
/** The number of the project in Sentry, which its address in the app has too. */
const PROJECT = "4512692157153280";

/** The day on which each one began to be counted. Up to then, nought means nothing. */
const COUNTED_FROM: Readonly<Record<Use, string>> = {
  "app.start": "2026-12-31",
  "view.story": "2026-12-31",
  "view.wheel": "2026-12-31",
  "view.scenes": "2026-12-31",
  "view.ideas": "2026-12-31",
  "view.threads": "2026-12-31",
  "view.encounters": "2027-01-01",
  "view.intensity": "2026-12-31",
  "view.text": "2026-12-31",
  "view.tags": "2026-12-31",
  "scene.open": "2026-12-31",
  "wheel.both": "2027-01-01",
  "wheel.controls": "2027-01-01",
  "wheel.unplaced": "2027-01-01",
  "target.set": "2027-01-01",
  "tags.type": "2027-01-01",
  "tags.color": "2027-01-01",
  "idea.belong.scene": "2026-12-31",
  "idea.belong.chapter": "2026-12-31",
  "idea.belong.book": "2026-12-31",
  "idea.unlink": "2026-12-31",
  "idea.relate": "2027-01-01",
  "jotter.add": "2027-01-01",
  "note.link": "2026-12-31",
  "note.unlink": "2026-12-31",
  "notes.float": "2027-01-01",
  "threads.selection": "2027-01-01",
  "note.detach": "2027-01-01",
  "inspector.keep": "2026-12-31",
  "inspector.follow": "2026-12-31",
  "inspector.collapse": "2026-12-31",
  "info.open": "2027-01-01",
  "inspector.another": "2027-01-01",
  "reminder.download": "2027-01-01",
  "settings.inspectors": "2026-12-31",
  "settings.reminder": "2027-01-01",
  "version.save": "2027-01-01",
  "file.load": "2027-01-01",
  "file.replace": "2027-01-01",
  "version.restore": "2027-01-01",
  "story.open-copy": "2027-01-01",
  "stories.rename": "2027-01-01",
  "stories.trash": "2027-01-01",
  "export.markdown": "2026-12-31",
  "text.replace": "2027-01-01",
  "stamp.use": "2027-01-01",
};

/** A row of the tables in `doc/usage.md`. */
export interface Feature {
  readonly name: string;
  readonly counters: readonly string[];
  /** What the row says about its counter. */
  readonly about: string;
  readonly state: string;
}

const STATES = ["planned", "counted", "gap", "joined", "not counted"];

/** All that an author can do, in the order of the page. */
export function features(page: string): readonly Feature[] {
  return page
    .split("\n")
    .map((line) => line.split("|").map((cell) => cell.trim()))
    .filter((cells) => cells.length === 6 && STATES.includes(cells[4]))
    .map(([, name, , about, state]) => ({
      name,
      about,
      state,
      counters: [...about.matchAll(/`([\w.-]+)`/g)].map(([, counter]) => counter),
    }));
}

export interface Period {
  /** Whole days, as in 2027-01-04. Both are part of it. */
  readonly from: string;
  readonly to: string;
  /** Such as 2.0.231. Without one, all of them. */
  readonly version?: string | undefined;
}

interface Count {
  readonly sum: number;
  /** Sentry had only a part, and worked out the rest. */
  readonly isEstimate: boolean;
}

export interface Counts {
  readonly of: ReadonlyMap<string, Count>;
  /** Sentry looked at everything that it has of these days. */
  readonly isWhole: boolean;
}

const field = (use: Use) => `sum(value,${use},counter,none)`;

/** The path of the one question that is asked. */
export function question({ from, to, version }: Period): string {
  const query = new URLSearchParams({
    dataset: "tracemetrics",
    project: PROJECT,
    environment: "production",
    start: `${from}T00:00:00`,
    end: `${to}T23:59:59`,
    sampling: "HIGHEST_ACCURACY",
    per_page: "1",
  });
  for (const use of USES) query.append("field", field(use));
  if (version !== undefined) query.set("query", `release:plotty@${version}`);
  return `organizations/${ORGANIZATION}/events/?${query}`;
}

/** Takes the sums out of the answer, and nothing else. One that looks different is a mistake. */
export function countsIn(answer: unknown): Counts {
  const rows = list(get(answer, "data"));
  const confidence = list(get(answer, "confidence"));
  const of = new Map(
    USES.map((use) => {
      const sum = rows.length === 0 ? null : get(rows[0], field(use));
      // Null is what Sentry says when it has none.
      if (sum !== null && (typeof sum !== "number" || sum < 0)) {
        throw new Error("Sentry’s answer looks different from what it should");
      }
      const isEstimate = get(confidence[0], field(use)) === "low";
      return [use, { sum: sum ?? 0, isEstimate }] as const;
    }),
  );
  return { of, isWhole: get(get(answer, "meta"), "dataScanned") === "full" };
}

/** The report, as Markdown. Without counts, Sentry couldn't be asked. */
export function report(all: readonly Feature[], period: Period, counts: Counts | null): string {
  const { from, to, version } = period;
  // Someone who agreed later in a visit has other counts and no start.
  const works = counts !== null && [...counts.of.values()].some(({ sum }) => sum > 0);
  const starts = uses("app.start", period, works ? counts : null);
  const rows = all.flatMap(({ name, counters, about, state }) => {
    if (state === "counted") {
      return counters.map((counter) => [
        name,
        `\`${counter}\``,
        uses(counter, period, works ? counts : null),
      ]);
    }
    if (state === "gap") return [[name, "–", "Not measured"]];
    if (state === "planned") return [[name, "–", "Unknown, since it isn’t built"]];
    return state === "joined" ? [[name, "–", `Counted elsewhere: ${about}`]] : [];
  });
  const left = all.filter(({ state }) => state === "not counted").length;
  return [
    `# Uses from ${from} to ${to}, ${version === undefined ? "all versions" : `version ${version}`}`,
    "",
    `Starts of Plotty by authors who had agreed to reports: ${starts}. A refresh is a start too.`,
    "",
    "These are uses and not people: one author can have made all of them, and nobody can tell. Authors who didn’t agree are in none.",
    ...(counts === null ? ["", "**Sentry couldn’t be asked,** so nothing is known."] : []),
    ...(counts !== null && !works
      ? [
          "",
          "**Nothing at all arrived.** Either nobody who had agreed used Plotty, or the counting didn’t work. The numbers can’t tell which, so none is given as nought.",
        ]
      : []),
    "",
    "| What an author can do | Counter | Uses |",
    "| --- | --- | --- |",
    ...rows.map((cells) => `| ${cells.join(" | ")} |`),
    "",
    `${left} more are left out on purpose. The page about uses says why.`,
  ].join("\n");
}

function number(count: Count): string {
  const sum = Math.round(count.sum).toLocaleString("en");
  return count.isEstimate ? `About ${sum}, an estimate from a part` : sum;
}

function uses(counter: string, { from, to }: Period, counts: Counts | null): string {
  const use = USES.find((each) => each === counter);
  const count = counts?.of.get(counter);
  if (!use || !counts || !count) return "Unknown";
  const since = COUNTED_FROM[use];
  if (to < since) return `Unknown, counted only from ${since}`;
  // It began in the middle of that day.
  const isPart = from <= since;
  // A nought is only said where all of it was counted and looked at.
  if (count.sum === 0 && (isPart || count.isEstimate || !counts.isWhole)) {
    return isPart ? `Unknown, counted only from ${since}` : "Unknown, only a part was looked at";
  }
  const notes = [
    ...(isPart ? [`counted only from ${since}`] : []),
    ...(counts.isWhole ? [] : ["at least, only a part was looked at"]),
  ];
  return [number(count), ...notes].join(", ");
}

/** Reads what was asked for, or says how to ask. */
export function periodOf([from = "", to = "", version, ...more]: readonly string[]): Period {
  const isDay = (day: string) =>
    /^\d{4}-\d\d-\d\d$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`));
  const isVersion = version === undefined || /^\d+\.\d+\.\d+$/.test(version);
  if (!isDay(from) || !isDay(to) || from > to || !isVersion || more.length > 0) {
    throw new Error("Say it as: node ci/usageReport.ts 2027-01-04 2027-01-10 [2.0.231]");
  }
  return { from, to, version };
}

async function ask(period: Period): Promise<Counts | null> {
  try {
    const { stdout } = await promisify(execFile)("sentry", ["api", question(period)]);
    return countsIn(JSON.parse(stdout));
  } catch {
    // Without its words, which could hold anything of Sentry's.
    console.error(
      "Sentry gave no answer that can be used. Look with `sentry auth status` whether you are signed in. The right `org:read` is enough.",
    );
    process.exitCode = 1;
    return null;
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const period = periodOf(process.argv.slice(2));
  const page = readFileSync(new URL("../doc/usage.md", import.meta.url), "utf8");
  console.log(report(features(page), period, await ask(period)));
}
