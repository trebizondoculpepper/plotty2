import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

type Fetch = (url: string, headers?: Record<string, string>) => Promise<Response>;

interface Build {
  /** Such as "owner/name". */
  repository: string;
  token: string;
  commit: string;
}

type Wait = (seconds: number) => Promise<unknown>;

/** How long to wait in all, in seconds. The job stops after 25 minutes, and has to publish too. */
const PATIENCE = 15 * 60;

/**
 * Whether a build of main may be published. Not when what is live has everything in it and more:
 * a run that ends late, or is started again, must not put an older page over a newer one.
 */
export async function mayPublish(
  { repository, token, commit }: Build,
  get: Fetch = getPage,
  wait: Wait = pause,
): Promise<boolean> {
  let patience = PATIENCE;
  async function ask(path: string): Promise<unknown> {
    const url = `https://api.github.com/repos/${repository}/${path}`;
    const response = await get(url, {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
    });
    if (response.ok) return response.json();
    const seconds = secondsToWait(response);
    if (seconds === null || seconds > patience) {
      const why = (await response.text()).slice(0, 300);
      throw new Error(`${response.status} from ${url}: ${why}`);
    }
    patience -= seconds;
    console.log(`GitHub takes no more requests for now, so this waits ${seconds} seconds.`);
    await wait(seconds);
    return ask(path);
  }

  for (const deployment of list(await ask("deployments?environment=github-pages&per_page=30"))) {
    const id = field(deployment, "id");
    const [latest] = list(await ask(`deployments/${id}/statuses?per_page=1`));
    // The others failed, are still waiting, or were replaced.
    if (latest === undefined || field(latest, "state") !== "success") continue;
    const live = field(deployment, "sha");
    return field(await ask(`compare/${live}...${commit}?per_page=1`), "status") !== "behind";
  }
  return true;
}

/**
 * How long GitHub wants to be left alone, or null when that isn't why it refused. All workflows
 * together have 1,000 requests an hour, so another one can have used them up.
 */
function secondsToWait({ status, headers }: Response): number | null {
  if (status !== 403 && status !== 429) return null;
  const after = Number(headers.get("retry-after") ?? Number.NaN);
  if (after > 0) return after;
  if (headers.get("x-ratelimit-remaining") !== "0") return null;
  const reset = Number(headers.get("x-ratelimit-reset") ?? Number.NaN);
  return Number.isFinite(reset) ? Math.max(1, Math.ceil(reset - Date.now() / 1000) + 1) : null;
}

const pause: Wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

function list(answer: unknown): unknown[] {
  if (!Array.isArray(answer)) throw new Error("GitHub gave no list");
  return answer;
}

function field(answer: unknown, name: string): string {
  const value: unknown =
    typeof answer === "object" && answer !== null ? Reflect.get(answer, name) : undefined;
  if (typeof value !== "string" && typeof value !== "number") {
    throw new Error(`GitHub gave no ${name}`);
  }
  return String(value);
}

/** Whether the page at an address is the build of a commit. */
export async function shows(
  address: string,
  commit: string,
  get: Fetch = getPage,
): Promise<boolean> {
  const page = await get(address);
  const script = /<script[^>]+src="([^"]+)"/.exec(await page.text())?.[1];
  if (!page.ok || script === undefined) return false;
  const code = await get(new URL(script, address).href);
  return code.ok && (await code.text()).includes(commit);
}

function getPage(url: string, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(url, { headers, cache: "no-store" });
}

/** The value of a variable that the workflow must set. */
function setting(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") throw new Error(`${name} isn't set`);
  return value;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const commit = setting("GITHUB_SHA");
  if (process.argv[2] === "may-publish") {
    const repository = setting("GITHUB_REPOSITORY");
    const yes = await mayPublish({ repository, token: setting("GH_TOKEN"), commit });
    console.log(
      yes ? "This build is the newest." : "A newer build is live, so this one isn't put over it.",
    );
    appendFileSync(setting("GITHUB_OUTPUT"), `yes=${yes}\n`);
  } else {
    // GitHub's servers can keep the page from before for a short while.
    const address = setting("ADDRESS");
    let live = await shows(address, commit);
    for (let tries = 0; !live && tries < 30; tries++) {
      await pause(10);
      live = await shows(`${address}?try=${tries}`, commit);
    }
    if (!live) throw new Error(`${address} doesn't show the build of ${commit}`);
    console.log(`${address} shows the build of ${commit}`);
  }
}
