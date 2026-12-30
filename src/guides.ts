import type { GuideId } from "./model/guide.ts";

/** One stage of a guide. */
interface Stage {
  readonly name: string;
  /** In one sentence, what the stage is for. */
  readonly hint: string;
}

/** A way to look at the shape of a story. It only reminds the author of it. */
export interface Guide {
  readonly name: string;
  readonly purpose: string;
  /** Who thought of it, and from what. */
  readonly background: string;
  /** Clockwise from the top of the wheel. */
  readonly stages: readonly Stage[];
}

export const GUIDES: Readonly<Record<GuideId, Guide>> = {
  "story-circle": {
    name: "Dan Harmon’s Story Circle",
    purpose:
      "Follows someone who wants something, leaves what they know to get it, pays for it, and comes home changed.",
    background:
      "Dan Harmon, who writes for television, drew it from Joseph Campbell’s hero’s journey. The top half is the familiar world and the bottom half the unfamiliar one.",
    stages: [
      { name: "You", hint: "Someone is in a place that they know." },
      { name: "Need", hint: "Something is missing, or they want something." },
      { name: "Go", hint: "They cross into a situation that is new to them." },
      { name: "Search", hint: "They try, fail and adapt." },
      { name: "Find", hint: "They get what they wanted." },
      { name: "Take", hint: "They pay a heavy price for it." },
      { name: "Return", hint: "They go back to where they began." },
      { name: "Change", hint: "They are no longer who they were." },
    ],
  },
};
