import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { type Ask, at, get, github, list, PAGE, setting, words } from "./issues.ts";

/*
 * Starts the tests of a commit once more when GitHub's own machine was lost, and never for anything
 * else. A test that fails now and then has to be mended, and not repeated until it passes.
 */

/** What GitHub itself notes on a job when it lost the machine. */
const LOST = [
  /^The hosted runner lost communication with the server\./,
  /^The runner has received a shutdown signal\./,
  /^GitHub Actions has encountered an internal error when running your job\./,
  /^The job was not acquired by Runner of type hosted even after multiple attempts/,
];
/** The jobs that test a commit. Nothing else is started again by itself. */
const TESTS = /^test \w+ \/ (?:before|build|browser \d\/4)$/;
/** These only say how the others ended. */
const SUMS = /^(?:checks|test \w+ \/ result)$/;

/** Whether a run that failed may start again, and why, or why not. */
export async function judge(ask: Ask, id: number): Promise<{ again: boolean; why: string }> {
  const no = (why: string) => ({ again: false, why });
  const run = await ask(`actions/runs/${id}`);
  if (get(run, "status") !== "completed" || get(run, "conclusion") !== "failure") {
    return no("The run didn't fail, or was stopped by somebody.");
  }
  if (get(run, "run_attempt") !== 1) return no("It was started again before.");
  const jobs = await jobsOf(ask, id);
  if (jobs.some((job) => get(job, "conclusion") === "cancelled")) {
    return no("A job was stopped by somebody, or took too long.");
  }
  // Such as one that took too long, whose cause nobody knows.
  const known = ["success", "skipped", "neutral", "failure"];
  const odd = jobs.filter((job) => !known.includes(words(get(job, "conclusion"))));
  if (odd.length > 0) {
    return no(`Not known to be GitHub's fault: ${odd.map((job) => get(job, "name")).join(", ")}.`);
  }
  const failed = jobs.filter(
    (job) => get(job, "conclusion") === "failure" && !SUMS.test(words(get(job, "name"))),
  );
  if (failed.length === 0) return no("No test failed.");
  const reasons = await Promise.all(failed.map((job) => lost(ask, job)));
  const names = failed.map((job) => words(get(job, "name")));
  const other = names.filter((_, index) => reasons[index] === undefined);
  if (other.length > 0) return no(`Not known to be GitHub's fault: ${other.join(", ")}.`);
  const branch = words(get(run, "head_branch"));
  // Asked last, since it can change at any moment.
  const path = branch.split("/").map(encodeURIComponent).join("/");
  const newest = at(await ask(`git/ref/heads/${path}`), "object", "sha");
  if (newest !== get(run, "head_sha")) return no(`${branch} has a newer commit.`);
  return { again: true, why: names.map((name, index) => `${name}: ${reasons[index]}`).join("\n") };
}

/** What GitHub noted on a test job whose machine it lost, or undefined for any other failure. */
async function lost(ask: Ask, job: unknown): Promise<string | undefined> {
  if (!TESTS.test(words(get(job, "name")))) return undefined;
  // A step that failed is a result. It could also have written a note that only looks like GitHub's.
  const steps = get(job, "steps");
  if (!Array.isArray(steps) || steps.some((step) => get(step, "conclusion") === "failure")) {
    return undefined;
  }
  const notes = list(await ask(`check-runs/${Number(get(job, "id"))}/annotations`))
    .filter((note) => get(note, "annotation_level") === "failure")
    .map((note) => words(get(note, "message")));
  // With a second reason, it isn't clear which one it was.
  const [only] = notes.length === 1 ? notes : [];
  return LOST.some((message) => message.test(only ?? "")) ? only : undefined;
}

async function jobsOf(ask: Ask, id: number, page = 1): Promise<unknown[]> {
  const path = `actions/runs/${id}/jobs?per_page=${PAGE}&page=${page}`;
  const jobs = list(get(await ask(path), "jobs"));
  return jobs.length < PAGE ? jobs : [...jobs, ...(await jobsOf(ask, id, page + 1))];
}

/** Starts a run again if it may. Says what it did, for the record. */
export async function retry(ask: Ask, id: number): Promise<string> {
  const run = await ask(`actions/runs/${id}`);
  const link = `[run ${id}](${words(get(run, "html_url"))})`;
  if (Number(get(run, "run_attempt")) > 1) {
    return `The second attempt of ${link} ended with “${words(get(run, "conclusion"))}”. There is no third.`;
  }
  const { again, why } = await judge(ask, id);
  if (!again) return `The ${link} isn't started again. ${why}`;
  // GitHub takes this only for a run that has ended. A second one at the same time is refused.
  await ask(`actions/runs/${id}/rerun-failed-jobs`, { method: "POST", body: "{}" });
  return `GitHub lost a machine, so what failed in ${link} is started again, once.\n\n${why}`;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const said = await retry(github(), Number(setting("RUN")));
  console.log(said);
  appendFileSync(setting("GITHUB_STEP_SUMMARY"), `${said}\n`);
}
