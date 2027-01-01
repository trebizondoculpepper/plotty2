import { allChapters, partOf } from "./placement.ts";
import { replace, type Chapter, type Scene, type Story, type StoryEdit } from "./story.ts";

export const UNITS = ["words", "minutes"] as const;
export type Unit = (typeof UNITS)[number];

/**
 * How long the story or a part of it is meant to become, which the app calls its target. Those of
 * the parts needn't add up to that of the whole.
 */
export interface Goal {
  readonly unit: Unit;
  readonly number: number;
}

/** What can have a goal. */
export type GoalOf =
  | { readonly kind: "story" }
  | { readonly kind: "chapter" | "scene"; readonly id: string };

/** More than anything needs, so that a slip of the fingers can't pass for a goal. */
export const MOST = 1_000_000;

/** Zero words is a goal, and not the same as none. Zero minutes isn't one. */
export function isGoal({ unit, number }: Goal): boolean {
  return Number.isInteger(number) && number >= (unit === "words" ? 0 : 1) && number <= MOST;
}

/** The goal that was typed, such as "1,500". An empty field is no goal, and "wrong" can't be one. */
export function readGoal(typed: string, unit: Unit): Goal | null | "wrong" {
  const digits = typed.replaceAll(/[\s,]/g, "");
  if (digits === "") return null;
  const goal = { unit, number: Number(digits) };
  return /^\d+$/.test(digits) && isGoal(goal) ? goal : "wrong";
}

export function sameGoal(one: Goal | null, other: Goal | null): boolean {
  return one?.unit === other?.unit && one?.number === other?.number;
}

/** A play is measured on the stage. This is only what an empty field begins with. */
export function firstUnit({ kind }: Pick<Story, "kind">): Unit {
  return kind === "play" ? "minutes" : "words";
}

export function goalOf({ goal }: Pick<Story | Chapter, "goal">): Goal | null {
  return goal ?? null;
}

export function goalOfScene({ target, minutes }: Pick<Scene, "target" | "minutes">): Goal | null {
  if (target !== null) return { unit: "words", number: target };
  return minutes === undefined ? null : { unit: "minutes", number: minutes };
}

/** Sets the one goal that something has, in place of the one from before, or takes it away. */
export function setGoal(
  story: Story,
  of: GoalOf,
  goal: Goal | null,
): StoryEdit<Goal | null, "missing" | "goal"> {
  if (goal && !isGoal(goal)) return { ok: false, problem: "goal" };
  const done = (now: Story) => ({ ok: true, story: now, thing: goal }) as const;
  if (of.kind === "story") return done(sameGoal(goalOf(story), goal) ? story : { ...story, goal });
  if (of.kind === "chapter") {
    const part = partOf(story, of.id);
    const old = allChapters(story).find(({ id }) => id === of.id);
    if (!part || !old) return { ok: false, problem: "missing" };
    if (sameGoal(goalOf(old), goal)) return done(story);
    const { goal: _goal, ...rest } = old;
    return done({ ...story, [part]: replace(story[part], goal ? { ...rest, goal } : rest) });
  }
  const old = story.scenes.find(({ id }) => id === of.id);
  if (!old) return { ok: false, problem: "missing" };
  if (sameGoal(goalOfScene(old), goal)) return done(story);
  const { minutes: _minutes, ...rest } = old;
  const scene: Scene = {
    ...rest,
    target: goal?.unit === "words" ? goal.number : null,
    ...(goal?.unit === "minutes" && { minutes: goal.number }),
  };
  return done({ ...story, scenes: replace(story.scenes, scene) });
}
