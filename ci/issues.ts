/* What the workflows that comment on issues share. */

/** Asks GitHub for a path below the repository. With a body it changes something. */
export type Ask = (path: string, change?: { method: string; body: string }) => Promise<unknown>;

/** Who writes for a workflow. */
export const WRITER = "github-actions[bot]";
/** Those whose words count as the project's own. */
const TRUSTED = ["OWNER", "MEMBER", "COLLABORATOR"];
/** How many things GitHub gives at a time. */
export const PAGE = 100;

/** GitHub, for the repository and with the token that the workflow gives. */
export function github(): Ask {
  return (path, change) => send(`repos/${setting("GITHUB_REPOSITORY")}/${path}`, change);
}

/** Asks GitHub in GraphQL. `$owner` and `$name` are those of the repository. */
export async function graphql(query: string, cursor?: string): Promise<unknown> {
  const [owner, name] = setting("GITHUB_REPOSITORY").split("/");
  const body = JSON.stringify({ query, variables: { owner, name, cursor } });
  const answer = await send("graphql", { method: "POST", body });
  if (get(answer, "errors") !== undefined) {
    throw new Error(`GitHub answers: ${JSON.stringify(get(answer, "errors"))}`);
  }
  return answer;
}

async function send(path: string, change?: { method: string; body: string }): Promise<unknown> {
  const url = `https://api.github.com/${path}`;
  const response = await fetch(url, {
    ...change,
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${setting("GH_TOKEN")}`,
    },
  });
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  // Such as after starting a workflow.
  if (response.status === 204) return undefined;
  const body = await response.text();
  if (!body.trim()) return undefined;
  const answer: unknown = JSON.parse(body);
  return answer;
}

export interface Comment {
  id: number;
  author: string;
  trusted: boolean;
  body: string;
}

export async function commentsOf(ask: Ask, issue: number, page = 1): Promise<Comment[]> {
  const comments = list(await ask(`issues/${issue}/comments?per_page=${PAGE}&page=${page}`)).map(
    (each) => ({
      id: Number(get(each, "id")),
      author: String(get(get(each, "user"), "login")),
      trusted: TRUSTED.includes(String(get(each, "author_association"))),
      body: words(get(each, "body")),
    }),
  );
  if (comments.length < PAGE) return comments;
  return [...comments, ...(await commentsOf(ask, issue, page + 1))];
}

/** The comment that a workflow keeps on an issue, with the note at its beginning. */
export function ownComment(comments: readonly Comment[], name: string) {
  for (const { id, author, body } of comments) {
    if (author !== WRITER || !body.startsWith(`<!-- ${name}:`)) continue;
    return { id, note: body.slice(`<!-- ${name}:`.length, body.indexOf(" -->")) };
  }
  return undefined;
}

/** What a comment begins with, so that its workflow finds it again. Nobody sees it. */
export function note(name: string, text: string): string {
  return `<!-- ${name}:${text} -->`;
}

/** Writes the one comment of a workflow, or changes it. */
export async function writeComment(
  ask: Ask,
  issue: number,
  name: string,
  text: string,
): Promise<string> {
  const old = ownComment(await commentsOf(ask, issue), name);
  const body = JSON.stringify({ body: text });
  if (old) await ask(`issues/comments/${old.id}`, { method: "PATCH", body });
  else await ask(`issues/${issue}/comments`, { method: "POST", body });
  return old ? "The comment is changed." : "The comment is written.";
}

/**
 * Text from outside on one line. It calls nobody, and hides nothing that a program could take for
 * a note of its own.
 */
export function plain(words: string): string {
  return words
    .replaceAll("<!--", "")
    .replaceAll("-->", "")
    .replace(/@(?=\w)/g, "@\u200b")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1000);
}

/** GitHub gives null for a text that is empty. */
export function words(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function get(value: unknown, name: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, name) : undefined;
}

/** Follows names into an answer. */
export function at(value: unknown, ...path: string[]): unknown {
  return path.reduce(get, value);
}

/** The list of that name in an answer of GraphQL. */
export function nodesOf(value: unknown, name: string): unknown[] {
  const nodes = at(value, name, "nodes");
  return Array.isArray(nodes) ? nodes : [];
}

export function list(answer: unknown): unknown[] {
  if (!Array.isArray(answer)) throw new Error("GitHub gave no list");
  return answer;
}

/** The value of a variable that the workflow must set. */
export function setting(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") throw new Error(`${name} isn't set`);
  return value;
}

/** Follow the outer pull request connection before judging dependencies across pages. */
export async function pullPages(
  query: (text: string, cursor?: string) => Promise<unknown>,
  text: string,
  since?: number,
): Promise<unknown[]> {
  const pulls: unknown[] = [];
  let cursor: string | undefined;
  const visited = new Set<string>();
  for (;;) {
    const page = at(await query(text, cursor), "data", "repository", "pullRequests");
    const nodes = get(page, "nodes");
    if (!Array.isArray(nodes)) throw new Error("GitHub gave no pull requests");
    const items: unknown[] = nodes;
    pulls.push(...items);
    const info = get(page, "pageInfo");
    if (get(info, "hasNextPage") !== true) return pulls;
    // A merge cannot be newer than its last update. Results run newest first.
    if (since !== undefined && Date.parse(words(get(nodes.at(-1), "updatedAt"))) < since)
      return pulls;
    cursor = words(get(info, "endCursor"));
    if (!cursor || visited.has(cursor)) throw new Error("Missing or repeated pull request cursor");
    visited.add(cursor);
  }
}
