import { createHash } from "node:crypto";
import { appendFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/*
 * Advice on whether an issue says enough to be built. Claude only reads: this collects what it
 * needs beforehand, and afterwards puts its answer into one comment, which later reviews change.
 * It changes no label and no state, and decides nothing.
 */

/** Asks GitHub for a path below the repository. With a body it changes something. */
export type Ask = (path: string, change?: { method: string; body: string }) => Promise<unknown>;

/** What Claude answers. The same shape stands in `SHAPE`. */
export interface Review {
  kind: "bug" | "feature" | "other" | "unclear";
  /** Why it is that kind, in a sentence. */
  why: string;
  /** The changes that would be better apart. Empty when it is one. */
  parts: string[];
  questions: {
    question: string;
    /** What is missing or contradicts what, with the place. */
    evidence: string;
    /** Words that could go into the issue. */
    suggestion: string;
  }[];
}

const text = { type: "string" };
/** The shape of the answer, as Claude Code's `--json-schema` takes it. */
export const SHAPE = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "why", "parts", "questions"],
  properties: {
    kind: { type: "string", enum: ["bug", "feature", "other", "unclear"] },
    why: text,
    parts: { type: "array", items: text },
    questions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["question", "evidence", "suggestion"],
        properties: { question: text, evidence: text, suggestion: text },
      },
    },
  },
};

const WRITER = "github-actions[bot]";
const MARK = /^<!-- issue-review:([0-9a-f]+) -->/;
/** Those whose words count as the project's own. */
const TRUSTED = ["OWNER", "MEMBER", "COLLABORATOR"];
/** How many issues that this one names are read with it. */
const LINKED = 10;
/** How many things GitHub gives at a time. */
const PAGE = 100;

interface Issue {
  number: number;
  title: string;
  body: string;
  open: boolean;
  isPullRequest: boolean;
}

/** The same for two texts that differ only in their spaces and line breaks. */
export function fingerprint({ title, body }: Pick<Issue, "title" | "body">): string {
  const words = JSON.stringify([title, body].map((part) => part.trim().split(/\s+/)));
  return createHash("sha256").update(words).digest("hex").slice(0, 16);
}

/** The issues of this repository that a text names, such as "#12", without the issue itself. */
export function linked(body: string, own: number): number[] {
  const numbers = [...body.matchAll(/(?<![\w/&])#(\d{1,6})\b/g)].map((match) => Number(match[1]));
  return [...new Set(numbers)].filter((number) => number !== own).slice(0, LINKED);
}

/**
 * All that Claude reads about an issue, or why there is no review. `sender` is who opened or
 * edited it: a review uses the owner's subscription, so strangers can't start one.
 */
export async function prepare(
  ask: Ask,
  number: number,
  sender: string,
): Promise<{ print: string; about: string } | { skipped: string }> {
  const issue = readIssue(await ask(`issues/${number}`));
  if (issue.isPullRequest) return { skipped: "It is a pull request." };
  if (!issue.open) return { skipped: "It is closed." };
  if (!(await mayWrite(ask, sender))) {
    return { skipped: "Only issues and edits by people with write access are reviewed." };
  }
  const comments = await commentsOf(ask, number);
  const print = fingerprint(issue);
  if (ownComment(comments)?.print === print) {
    return { skipped: "Its title and text are as they were at the last review." };
  }
  const others = await Promise.all(
    linked(issue.body, number).map(async (other) => {
      try {
        const { title, body, open } = readIssue(await ask(`issues/${other}`));
        return { number: other, title, open, body };
      } catch {
        return { number: other, missing: true };
      }
    }),
  );
  const open = await openIssues(ask);
  const about = {
    issue: { number, title: issue.title, body: issue.body },
    comments: comments
      .filter(({ author, trusted }) => trusted && author !== WRITER)
      .map(({ author, body }) => ({ author, body })),
    named: others,
    open: open
      .filter((other) => other.number !== number)
      .map((other) => ({ number: other.number, title: other.title })),
  };
  return { print, about: JSON.stringify(about, null, 2) };
}

async function openIssues(ask: Ask, page = 1): Promise<Issue[]> {
  const found = list(await ask(`issues?state=open&per_page=${PAGE}&page=${page}`)).map(readIssue);
  // GitHub counts pull requests among the issues.
  const issues = found.filter((each) => !each.isPullRequest);
  return found.length < PAGE ? issues : [...issues, ...(await openIssues(ask, page + 1))];
}

/** Puts a review into the comment of the issue, unless the issue has changed since. */
export async function tell(
  ask: Ask,
  number: number,
  print: string,
  review: Review,
): Promise<string> {
  const issue = readIssue(await ask(`issues/${number}`));
  if (fingerprint(issue) !== print || !issue.open) {
    return "The issue has changed since, so this review isn't shown.";
  }
  const old = ownComment(await commentsOf(ask, number));
  const body = JSON.stringify({ body: comment(review, print) });
  if (old) await ask(`issues/comments/${old.id}`, { method: "PATCH", body });
  else await ask(`issues/${number}/comments`, { method: "POST", body });
  return old ? "The comment is changed." : "The comment is written.";
}

const KINDS = {
  bug: "a bug, with the label `bug`",
  feature: "a feature, with the label `enhancement`",
  other: "neither a bug nor a feature, so no label",
  unclear: "no single one yet, so no label",
};

/** The comment that shows a review. */
export function comment({ kind, why, parts, questions }: Review, print: string): string {
  const found =
    questions.length === 0
      ? ["**Clear enough to build.** Nothing here would have to be guessed."]
      : [
          `**${questions.length === 1 ? "One thing" : `${questions.length} things`} an implementer would have to guess**`,
          questions
            .map(
              ({ question, evidence, suggestion }, index) =>
                `${index + 1}. ${plain(question)}\n   - Why: ${plain(evidence)}\n   - Suggested words: ${plain(suggestion)}`,
            )
            .join("\n"),
        ];
  return [
    `<!-- issue-review:${print} -->`,
    ...found,
    `**Kind:** ${KINDS[kind]}. ${plain(why)}`,
    ...(parts.length > 1
      ? [`**Better apart:**\n\n${parts.map((part) => `- ${plain(part)}`).join("\n")}`]
      : []),
    "_Advice from an automatic review of the title and the text. It holds up nothing, and it changes with the next edit._",
  ].join("\n\n");
}

/**
 * Text from outside on one line. It calls nobody, and hides nothing that a program could take for
 * a note of its own.
 */
function plain(words: string): string {
  return words
    .replaceAll("<!--", "")
    .replaceAll("-->", "")
    .replace(/@(?=\w)/g, "@\u200b")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1000);
}

/** Claude's answer, if it is one. */
export function readReview(answer: string): Review | undefined {
  let value: unknown;
  try {
    value = JSON.parse(answer);
  } catch {
    return undefined;
  }
  const kind = get(value, "kind");
  const why = get(value, "why");
  const parts = get(value, "parts");
  const questions = get(value, "questions");
  if (kind !== "bug" && kind !== "feature" && kind !== "other" && kind !== "unclear") {
    return undefined;
  }
  if (typeof why !== "string" || !Array.isArray(parts) || !Array.isArray(questions)) {
    return undefined;
  }
  return {
    kind,
    why,
    parts: parts.map(String),
    questions: questions.map((each: unknown) => ({
      question: String(get(each, "question")),
      evidence: String(get(each, "evidence")),
      suggestion: String(get(each, "suggestion")),
    })),
  };
}

async function mayWrite(ask: Ask, person: string): Promise<boolean> {
  if (!/^[\w-]+$/.test(person)) return false;
  try {
    const permission = get(await ask(`collaborators/${person}/permission`), "permission");
    return permission === "admin" || permission === "write";
  } catch {
    return false;
  }
}

interface Comment {
  id: number;
  author: string;
  trusted: boolean;
  body: string;
}

async function commentsOf(ask: Ask, issue: number, page = 1): Promise<Comment[]> {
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

function ownComment(comments: readonly Comment[]) {
  for (const { id, author, body } of comments) {
    const print = MARK.exec(body)?.[1];
    if (author === WRITER && print !== undefined) return { id, print };
  }
  return undefined;
}

function readIssue(answer: unknown): Issue {
  const number = get(answer, "number");
  const title = get(answer, "title");
  if (typeof number !== "number" || typeof title !== "string") throw new Error("No issue");
  return {
    number,
    title,
    body: words(get(answer, "body")),
    open: get(answer, "state") === "open",
    isPullRequest: get(answer, "pull_request") !== undefined,
  };
}

/** GitHub gives null for a text that is empty. */
function words(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function get(value: unknown, name: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, name) : undefined;
}

function list(answer: unknown): unknown[] {
  if (!Array.isArray(answer)) throw new Error("GitHub gave no list");
  return answer;
}

/** The value of a variable that the workflow must set. */
function setting(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") throw new Error(`${name} isn't set`);
  return value;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ask: Ask = async (path, change) => {
    const url = `https://api.github.com/repos/${setting("GITHUB_REPOSITORY")}/${path}`;
    const response = await fetch(url, {
      ...change,
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${setting("GH_TOKEN")}`,
      },
    });
    if (!response.ok) throw new Error(`${response.status} from ${url}`);
    return response.json();
  };
  const number = Number(setting("NUMBER"));
  if (process.argv[2] === "prepare") {
    const ready = await prepare(ask, number, setting("SENDER"));
    if ("skipped" in ready) {
      console.log(`::notice::No review of #${number}. ${ready.skipped}`);
    } else {
      writeFileSync("issue.json", ready.about);
      appendFileSync(
        setting("GITHUB_OUTPUT"),
        `print=${ready.print}\nshape=${JSON.stringify(SHAPE)}\n`,
      );
    }
  } else {
    const review = readReview(process.env.REVIEW ?? "");
    console.log(
      review
        ? await tell(ask, number, setting("PRINT"), review)
        : `::notice::No review of #${number}. Claude gave no answer, such as at the limit of the subscription.`,
    );
  }
}
