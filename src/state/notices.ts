import type { Details } from "../storage/saves.ts";
import type { Mistake } from "../storage/readStory.ts";

/** What Plotty tells by itself near the bottom of the page. */
export interface News {
  /** A notice goes by itself. An error and a reminder wait until they are answered. */
  readonly kind: "notice" | "error" | "reminder";
  /** What it is about, such as saving. Later news of the same takes its place. */
  readonly about: string;
  readonly title: string;
  readonly more?: readonly string[];
  readonly mistakes?: readonly Mistake[];
  /** What helps to find a mistake in the app, with nothing of the story in it. */
  readonly details?: Details;
  /** Where in the story and its history it is true, or nothing when it stays so. Without turns it is true of the whole story. */
  readonly at?: Pick<Moment, "story"> & Partial<Moment>;
  /** The dialog that was open when it came, outside of which nothing can be used. */
  readonly dialog?: object | null;
}

export interface Moment {
  /** The story as it was first, which tells one story from another. */
  readonly story: object;
  /** How often something was undone or redone. */
  readonly turns: number;
}

export interface Notice extends News {
  readonly key: number;
  /** Goes up when the same is told again. */
  readonly times: number;
  /** A screen reader was told it, so it isn't told again where it moves to. */
  readonly isHeard: boolean;
}

export type Notices = readonly Notice[];

/** More would cover too much of a small window. */
const MOST = 2;

/** Adds one, or renews the one that says the same already. */
export function tell(all: Notices, news: News): Notices {
  const last = all.find(({ about }) => about === news.about);
  const key = Math.max(0, ...all.map((each) => each.key)) + 1;
  if (!last) return [...all, { ...news, key, times: 1, isHeard: false }];
  const isSame = last.kind === news.kind && last.title === news.title;
  const next = isSame
    ? { ...news, key: last.key, times: last.times + 1, isHeard: false }
    : { ...news, key, times: 1, isHeard: false };
  return all.map((each) => (each === last ? next : each));
}

export function hear(all: Notices, key: number): Notices {
  return all.map((each) => (each.key === key ? { ...each, isHeard: true } : each));
}

export function close(all: Notices, key: number): Notices {
  return all.filter((each) => each.key !== key);
}

/** What it was about works by now. */
export function settle(all: Notices, about: string): Notices {
  return all.some((each) => each.about === about)
    ? all.filter((each) => each.about !== about)
    : all;
}

/** Without those that Undo, Redo or another story made untrue. */
export function stillTrue(all: Notices, now: Moment): Notices {
  const isTrue = ({ at }: Notice) =>
    !at || (at.story === now.story && (at.turns ?? now.turns) === now.turns);
  return all.every(isTrue) ? all : all.filter(isTrue);
}

/** Those that have their turn: errors first, then a reminder, each in the order in which they came. */
export function shown(all: Notices): Notices {
  const of = (kind: News["kind"]) => all.filter((each) => each.kind === kind);
  return [...of("error"), ...of("reminder"), ...of("notice")].slice(0, MOST);
}
