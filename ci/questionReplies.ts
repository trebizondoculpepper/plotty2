import { createHash } from "node:crypto";
import { appendFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  type Ask,
  type Comment,
  commentsOf,
  get,
  github,
  note,
  ownComment,
  plain,
  setting,
  words,
  WRITER,
  writeComment,
} from "./issues.ts";

/*
 * Says which of the questions that PDB keeps on an issue have been answered, and where. Claude only
 * reads: this collects the questions and the replies beforehand, and afterwards puts the answer into
 * one comment. It resolves no question and changes no label.
 */

/** A comment in which PDB asks one or more numbered questions. */
export interface Question {
  comment: number;
  text: string;
  /** The numbers in it. */
  parts: number[];
}

type State = "answered" | "partial" | "unresolved";

/** What Claude found out about one numbered question. */
export interface Assessment {
  comment: number;
  part: number;
  state: State;
  /** What was decided, or what is still missing. */
  summary: string;
  /** The comments that say so. */
  evidence: number[];
}

/** The shape of the answer, as Claude Code's `--json-schema` takes it. */
export const SHAPE = {
  type: "object",
  additionalProperties: false,
  required: ["assessments"],
  properties: {
    assessments: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["comment", "part", "state", "summary", "evidence"],
        properties: {
          comment: { type: "integer" },
          part: { type: "integer" },
          state: { type: "string", enum: ["answered", "partial", "unresolved"] },
          summary: { type: "string" },
          evidence: { type: "array", items: { type: "integer" } },
        },
      },
    },
  },
};

const NAME = "question-replies";
/** What PDB puts into each comment that it writes, and into one that asks. */
const PDB = "<!-- github-triage:";
const ASKS = "<!-- github-triage:needs-human:";
/** PDB's note that a question was resolved or withdrawn. */
const SETTLES = /<!-- github-triage:question-resolution v1 (\{.*\}) -->/;

/** The questions that are still open, and what people wrote after the first of them. */
export function discussion(comments: readonly Comment[]) {
  const trusted = comments.filter((comment) => comment.trusted);
  const settled = new Set(trusted.map(({ body }) => settles(body)));
  const questions: Question[] = trusted
    .filter(({ id, body }) => body.includes(ASKS) && !settled.has(String(id)))
    .map(({ id, body }) => {
      const text = body.slice(0, body.indexOf(PDB)).trim();
      const parts = [...text.matchAll(/^(\d+)\. /gm)].map((match) => Number(match[1]));
      return { comment: id, text, parts };
    });
  const first = Math.min(...questions.map(({ comment }) => comment));
  const replies = trusted
    // What a workflow wrote is no reply, and would start this again each time it changes.
    .filter(({ id, author, body }) => id > first && author !== WRITER && !body.includes(PDB))
    .map(({ id, author, body }) => ({ comment: id, author, text: body }));
  return { questions, replies };
}

/** The question that a comment of PDB resolves or withdraws. */
function settles(body: string): string | undefined {
  const json = SETTLES.exec(body)?.[1];
  if (json === undefined) return undefined;
  try {
    return words(get(JSON.parse(json), "questionCommentId"));
  } catch {
    return undefined;
  }
}

/** The same for the same questions and replies. */
export function fingerprint(of: ReturnType<typeof discussion>): string {
  return createHash("sha256").update(JSON.stringify(of)).digest("hex").slice(0, 16);
}

/**
 * All that Claude reads. Without a question or a reply there is nothing to judge, and no `about`.
 * Then something is told only if an earlier comment has to be put right.
 */
export async function prepare(
  ask: Ask,
  number: number,
): Promise<{ print: string; about?: string } | { skipped: string }> {
  const issue = await ask(`issues/${number}`);
  if (get(issue, "pull_request") !== undefined) return { skipped: "It is a pull request." };
  const comments = await commentsOf(ask, number);
  const found = discussion(comments);
  const print = fingerprint(found);
  const old = ownComment(comments, NAME);
  if (old?.note === print) return { skipped: "Nothing has changed since the last time." };
  if (found.questions.length > 0 && found.replies.length > 0) {
    const about = {
      issue: { number, title: get(issue, "title"), body: get(issue, "body") },
      ...found,
    };
    return { print, about: JSON.stringify(about, null, 2) };
  }
  if (!old) return { skipped: "There is no question with a reply." };
  return { print };
}

/** Puts the assessments into the comment of the issue, unless something was said since. */
export async function tell(
  ask: Ask,
  number: number,
  print: string,
  assessments: readonly Assessment[],
): Promise<string> {
  const found = discussion(await commentsOf(ask, number));
  if (fingerprint(found) !== print) {
    return "Something has been said since, so this isn't shown.";
  }
  return writeComment(ask, number, NAME, comment(number, found, assessments, print));
}

const STATES: Record<State, string> = {
  answered: "Answered",
  partial: "Partly answered",
  unresolved: "Not answered",
};

/** The comment that shows the assessments. A question without one, or without evidence, is open. */
export function comment(
  issue: number,
  { questions, replies }: ReturnType<typeof discussion>,
  assessments: readonly Assessment[],
  print: string,
): string {
  const link = (id: number, name: string) => `[${name}](../issues/${issue}#issuecomment-${id})`;
  const lines = questions.flatMap((question) =>
    question.parts.map((part) => {
      const found = assessments.filter(
        (each) => each.comment === question.comment && each.part === part,
      );
      // Two different answers to one question settle nothing.
      const [one] = found.length === 1 ? found : [];
      const evidence = replies.filter((reply) => one?.evidence.includes(reply.comment));
      const state = one && evidence.length > 0 ? one.state : "unresolved";
      const where = evidence.map((reply, index) => link(reply.comment, `reply ${index + 1}`));
      return [
        `- **${STATES[state]}:** ${link(question.comment, `question ${part}`)}.`,
        ...(one ? [plain(one.summary)] : []),
        ...(where.length > 0 ? [`See ${where.join(", ")}.`] : []),
      ].join(" ");
    }),
  );
  return [
    note(NAME, print),
    lines.length === 0 ? "No question is open here any more." : "**Replies to the open questions**",
    ...(lines.length === 0 ? [] : [lines.join("\n")]),
    "_From an automatic reading of the replies. It decides nothing, and it changes with the next reply._",
  ].join("\n\n");
}

/** Claude's answer, if it is one. */
export function readAssessments(answer: string): Assessment[] | undefined {
  try {
    const all = get(JSON.parse(answer), "assessments");
    if (!Array.isArray(all)) return undefined;
    return all.map((each: unknown) => {
      const state = get(each, "state");
      const evidence = get(each, "evidence");
      return {
        comment: Number(get(each, "comment")),
        part: Number(get(each, "part")),
        state: state === "answered" || state === "partial" ? state : "unresolved",
        summary: words(get(each, "summary")),
        evidence: Array.isArray(evidence) ? evidence.map(Number) : [],
      };
    });
  } catch {
    return undefined;
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ask = github();
  const number = Number(setting("NUMBER"));
  if (process.argv[2] === "prepare") {
    const ready = await prepare(ask, number);
    if ("skipped" in ready) {
      console.log(`::notice::Nothing to do for #${number}. ${ready.skipped}`);
    } else {
      const out = [`print=${ready.print}`];
      if (ready.about === undefined) {
        out.push(`known=${JSON.stringify({ assessments: [] })}`);
      } else {
        writeFileSync("questions.json", ready.about);
        out.push(`shape=${JSON.stringify(SHAPE)}`);
      }
      appendFileSync(setting("GITHUB_OUTPUT"), `${out.join("\n")}\n`);
    }
  } else {
    const assessments = readAssessments(process.env.ANSWER ?? "");
    console.log(
      assessments
        ? await tell(ask, number, setting("PRINT"), assessments)
        : `::notice::Nothing new on #${number}. Claude gave no answer, such as at the limit of the subscription.`,
    );
  }
}
