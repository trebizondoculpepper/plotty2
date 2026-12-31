import { REPOSITORY } from "../ui/repository.ts";

/**
 * The forms on GitHub, by the words in the menu. The addresses are fixed, so that nothing about the
 * story, the app or its author goes with them.
 */
export const FEEDBACK: Readonly<Record<string, string>> = {
  "Give feedback": formAt("feedback.yml"),
  "Report a bug": formAt("bug-report.yml"),
  "Request a feature": formAt("feature-request.yml"),
};

/** What an author must know before one of them opens. */
export const FEEDBACK_NOTE =
  "Opens in a new tab. You sign in to GitHub to send it. It is public, so leave out what is private in your story.";

/** The name of a file in `.github/ISSUE_TEMPLATE`. */
function formAt(file: string): string {
  return `${REPOSITORY}/issues/new?template=${file}`;
}
