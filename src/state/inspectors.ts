import { activeIdeas } from "../model/ideas.ts";
import { allChapters } from "../model/placement.ts";
import type { Chapter, Color, Story } from "../model/story.ts";
import { originOf } from "./history.ts";

/** A note on a passage, chosen in the Scene Inspector or from elsewhere. Each choice is a new object. */
export interface NoteChoice {
  /** The id of its idea. */
  readonly id: string;
  /**
   * What was clicked, which "list" is a list of all notes for and "margin" its button in Text, that
   * the author went from the note to its "passage", or that it was just added.
   */
  readonly why: "highlight" | "note" | "list" | "margin" | "passage" | "new";
}

/** What was typed or chosen and isn't saved yet, and what it began from. */
interface Drafted<Value> {
  readonly from: Value;
  readonly to: Value;
}

/** The changes to a chapter that its Inspector holds until they are saved. */
export interface ChapterDraft {
  readonly title?: Drafted<string>;
  readonly notes?: Drafted<string>;
  readonly color?: Drafted<Color | null>;
}

export type Side = "left" | "right";

export type Inspected = "scene" | "chapter" | "tag" | "idea";

/** One open Inspector. Whatever happens in another leaves it as it is. */
export interface Inspector {
  readonly key: number;
  readonly kind: Inspected;
  /** What it is about. Null for one that waits for a scene to be clicked. */
  readonly id: string | null;
  /** It is about an idea that was resolved when this opened, which can be read, and reopened. */
  readonly isOfResolved: boolean;
  /** It goes to each scene that is clicked. There is never more than one of these. */
  readonly follows: boolean;
  /** What the one that follows showed before the last click, if anything. */
  readonly was: string | null;
  /** The story that it belongs to, as that was when it was opened or begun. */
  readonly origin: Story;
  /** Its place among those of its kind, from 0, which is free again once it closes. */
  readonly slot: number;
  /** The views that it shows in, which are those where it was opened. */
  readonly views: readonly string[];
  /** It is to show in the view that is open once this is drawn, which can be another by then. */
  readonly isComing: boolean;
  /** The author keeps it in every view. */
  readonly isKept: boolean;
  /** Where it is docked, when there is room. */
  readonly side: Side;
  /** The author took it out of the dock, so that it lies over the page also where there is room. */
  readonly floats: boolean;
  /**
   * Grows when it is opened, moved or chosen. Of those on one side, the highest shows, and of those
   * that float it lies over the others.
   */
  readonly used: number;
  /** Each time this grows, it takes the focus. */
  readonly focusCount: number;
  /** What had the focus before, and gets it back. */
  readonly from: Element | null;
  readonly note: NoteChoice | null;
  /** A scene whose main text is to be open. Each time it is a new object. */
  readonly wantedText: { readonly id: string } | null;
  readonly draft: ChapterDraft;
  /** Whether the notes of its scene show. */
  readonly showsNotes: boolean;
}

export type Inspectors = readonly Inspector[];

type Details = Partial<Pick<Inspector, "note" | "wantedText" | "showsNotes">> & {
  readonly from: Element | null;
};

const EMPTY: ChapterDraft = {};

const nextUse = (all: Inspectors) => Math.max(0, ...all.map(({ used }) => used)) + 1;

function add(all: Inspectors, story: Story, one: Pick<Inspector, "kind" | "id" | "follows">) {
  const taken = all.filter(({ kind }) => kind === one.kind).map(({ slot }) => slot);
  let slot = 0;
  while (taken.includes(slot)) slot += 1;
  const added: Inspector = {
    ...one,
    isOfResolved:
      one.kind === "idea" &&
      story.ideas.some(({ id, where }) => id === one.id && where === "retired"),
    key: Math.max(0, ...all.map(({ key }) => key)) + 1,
    origin: originOf(story),
    slot,
    views: [],
    isComing: true,
    isKept: false,
    side: "right",
    floats: false,
    used: nextUse(all),
    focusCount: 0,
    from: null,
    note: null,
    wantedText: null,
    draft: EMPTY,
    was: null,
    showsNotes: false,
  };
  return [...all, added];
}

/** The one that is about this thing, if there is one. */
function inspectorOf(
  all: Inspectors,
  story: Story,
  kind: Inspected,
  id: string | null,
): Inspector | undefined {
  const origin = originOf(story);
  return all.find((each) => each.kind === kind && each.id === id && each.origin === origin);
}

/** Whether a thing has an Inspector that stays with it. One that only came to it with a click doesn't. */
export function isInspected(all: Inspectors, story: Story, kind: Inspected, id: string): boolean {
  const found = inspectorOf(all, story, kind, id);
  return found !== undefined && !(found.follows && found.was !== null);
}

/**
 * Opens a thing in an Inspector of its own, or gives the focus to the one that has it already. When
 * that is the one that follows, it only came here with a click, so it goes back to what it showed
 * before. Otherwise the next click would take away what was opened. `showsNotes` is for a new one.
 */
export function inspect(
  all: Inspectors,
  story: Story,
  kind: Inspected,
  id: string,
  { from, note = null, wantedText = null, showsNotes = false }: Details,
): Inspectors {
  const found = inspectorOf(all, story, kind, id);
  const goesBack = found !== undefined && !isInspected(all, story, kind, id);
  const known = goesBack ? undefined : found;
  const others = goesBack
    ? all.map((each) => (each === found ? goBack(all, story, each) : each))
    : all;
  const now = known ? all : add(others, story, { kind, id, follows: false });
  const { key } = known ?? now[now.length - 1];
  return now.map((each) =>
    each.key === key
      ? {
          ...each,
          isComing: true,
          note,
          wantedText,
          // A note from a list is to be seen.
          showsNotes: (known ? each.showsNotes : showsNotes) || note?.why === "list",
          focusCount: each.focusCount + 1,
          used: nextUse(now),
          from: opener(each, from),
        }
      : each,
  );
}

/** What gets the focus back. From one of its own fields, it was opened from somewhere else before. */
function opener({ key, from: before }: Inspector, from: Element | null): Element | null {
  return from?.closest(`[data-inspector="${key}"]`) ? before : from;
}

/** The one that follows, at the scene that it had before, or waiting when that is gone or open. */
function goBack(all: Inspectors, story: Story, follower: Inspector): Inspector {
  const { was } = follower;
  const isFree =
    was !== null &&
    story.scenes.some(({ id }) => id === was) &&
    !inspectorOf(all, story, "scene", was);
  return { ...follower, id: isFree ? was : null, was: null, note: null, wantedText: null };
}

/** Opens the one that goes to each scene that is clicked, at this scene, or brings it to this view. */
export function inspectClicked(
  all: Inspectors,
  story: Story,
  id: string | null,
  from: Element | null,
  showsNotes = false,
): Inspectors {
  const follower = all.find(({ follows }) => follows);
  if (follower) {
    const now = id === null || id === follower.id ? all : followClick(all, story, id);
    return now.map((each) =>
      each.follows
        ? {
            ...each,
            from: opener(each, from),
            isComing: true,
            focusCount: each.focusCount + 1,
            used: nextUse(all),
          }
        : each,
    );
  }
  // With the page it opens again by itself, and then doesn't take the focus.
  const focusCount = from ? 1 : 0;
  return add(all, story, { kind: "scene", id, follows: true }).map((each) =>
    each.follows ? { ...each, from, focusCount, showsNotes } : each,
  );
}

/**
 * A scene was clicked. One that has an Inspector already isn't shown in a second one. Where the one
 * that follows is in sight and the other is only in another view, that shows here too.
 */
export function followClick(
  all: Inspectors,
  story: Story,
  id: string,
  isHere: (one: Inspector) => boolean = () => true,
): Inspectors {
  const own = inspectorOf(all, story, "scene", id);
  if (own) {
    const isMissed = !isHere(own) && all.some((each) => each.follows && isHere(each));
    if (!isMissed) return all;
    return all.map((each) =>
      each === own ? { ...each, isComing: true, used: nextUse(all) } : each,
    );
  }
  const origin = originOf(story);
  return all.map((each) => {
    // In another view it stays as it was left.
    if (!each.follows || !isHere(each)) return each;
    const was = each.origin === origin ? each.id : null;
    return { ...each, id, was, origin, note: null, wantedText: null };
  });
}

/** Shows another thing in one of them, such as another tag, unless that is open already. */
export function turnTo(all: Inspectors, story: Story, key: number, id: string): Inspectors {
  const one = all.find((each) => each.key === key);
  if (!one || one.id === id) return all;
  if (inspectorOf(all, story, one.kind, id)) return inspect(all, story, one.kind, id, one);
  return all.map((each) => (each.key === key ? { ...each, id, isComing: true } : each));
}

/** Whether it shows in a view. */
export function isIn({ isKept, views }: Inspector, view: string | undefined): boolean {
  return isKept || (view !== undefined && views.includes(view));
}

/** Lets those that are to show in the view that is open do so. */
export function arrived(all: Inspectors, view: string | undefined): Inspectors {
  if (view === undefined || !all.some(({ isComing }) => isComing)) return all;
  return all.map((each) =>
    each.isComing ? { ...each, isComing: false, views: [...new Set([...each.views, view])] } : each,
  );
}

/** Keeps one in every view, or only in the one that is open. */
export function turnKept(all: Inspectors, key: number, view: string | undefined): Inspectors {
  return all.map((each) =>
    each.key === key
      ? { ...each, isKept: !each.isKept, views: view === undefined ? [] : [view] }
      : each,
  );
}

export function setInspector(
  all: Inspectors,
  key: number,
  changes: Partial<Pick<Inspector, "note" | "draft" | "showsNotes" | "used" | "side" | "floats">>,
): Inspectors {
  return all.map((each) => (each.key === key ? { ...each, ...changes } : each));
}

/** Shows one that is behind another. With a side it goes into the dock there, if it isn't in it. */
export function bringForward(all: Inspectors, key: number, side?: Side): Inspectors {
  return setInspector(all, key, { used: nextUse(all), ...(side && { side, floats: false }) });
}

/** Takes one out of its dock. */
export function float(all: Inspectors, key: number): Inspectors {
  return setInspector(all, key, { used: nextUse(all), floats: true });
}

/** How many of those that float lie over this one. */
export function countAbove(all: Inspectors, docks: ReadonlyMap<number, Docked>, one: Inspector) {
  return all.filter(({ key, used }) => !docks.has(key) && used > one.used).length;
}

/** How many docks the window has room for. Without any, the Inspectors float. */
export type DockRoom = 0 | 1 | 2;

/** Where one of them is, and whether it is the one that shows there. */
export interface Docked {
  readonly side: Side;
  readonly isFront: boolean;
}

/** Where each is that doesn't float. With room for one dock, all are in it, on the side of the one used last. */
export function dockedIn(all: Inspectors, room: DockRoom): ReadonlyMap<number, Docked> {
  if (room === 0) return new Map();
  const inside = all.filter(({ floats }) => !floats);
  const byUse = inside.toSorted((a, b) => b.used - a.used);
  const sideOf = (each: Inspector) => (room === 2 ? each.side : byUse[0].side);
  const front = new Map<Side, number>();
  for (const each of byUse) if (!front.has(sideOf(each))) front.set(sideOf(each), each.key);
  return new Map(
    inside.map((each) => {
      const side = sideOf(each);
      return [each.key, { side, isFront: front.get(side) === each.key }];
    }),
  );
}

export function closeInspector(all: Inspectors, key: number): Inspectors {
  return all.filter((each) => each.key !== key);
}

/** Whether it is about something in the story that is open. The one that follows clicks can wait. */
export function isShown(
  { kind, id, follows, origin, isOfResolved }: Inspector,
  story: Story,
): boolean {
  if (follows) return true;
  const things = {
    scene: story.scenes,
    chapter: allChapters(story),
    tag: story.tags,
    // One that is resolved on the board takes its Inspector along.
    idea: isOfResolved ? story.ideas : activeIdeas(story),
  }[kind];
  return origin === originOf(story) && things.some((each) => each.id === id);
}

/** Whether it holds changes that the chapter hasn't. Without the chapter all that it holds are. */
export function isUnsaved({ id, draft, origin }: Inspector, story: Story): boolean {
  // Another version of a story can have a chapter with the same id.
  const isOwn = origin === originOf(story);
  const chapter = isOwn ? allChapters(story).find((each) => each.id === id) : undefined;
  const fields = ["title", "notes", "color"] as const;
  return fields.some((field) => {
    const own = draft[field];
    return own !== undefined && own.to !== chapter?.[field];
  });
}

/**
 * Those that are left once the story has changed. One whose thing is gone goes too, unless it holds
 * changes that aren't saved: it waits for Undo to bring the thing back, and then takes no focus.
 * The one that follows waits for a click in another story, which can have a scene with the same id.
 */
export function stillThere(all: Inspectors, story: Story): Inspectors {
  const origin = originOf(story);
  const isBack = ({ id, isOfResolved }: Inspector) =>
    isOfResolved && activeIdeas(story).some((idea) => idea.id === id);
  const isRight = (each: Inspector) =>
    !isBack(each) &&
    (!each.follows || each.origin === origin) &&
    (isShown(each, story) || (isUnsaved(each, story) && each.focusCount === 0));
  if (all.every(isRight)) return all;
  return all
    .filter((each) => isShown(each, story) || isUnsaved(each, story))
    .map((each) => {
      if (each.follows && each.origin !== origin) {
        const waiting = { id: null, was: null, note: null, wantedText: null };
        return { ...each, ...waiting, origin, views: [], isComing: true, isKept: false };
      }
      // Reopened, it is one like the others.
      if (isBack(each)) return { ...each, isOfResolved: false };
      return isShown(each, story) ? each : { ...each, focusCount: 0, from: null };
    });
}

/** Keeps a change to a chapter in its draft. Without a change nothing is left of it. */
export function drafted<Field extends keyof ChapterDraft>(
  draft: ChapterDraft,
  chapter: Chapter,
  field: Field,
  to: Chapter[Field],
): ChapterDraft {
  const from = draft[field] ? draft[field].from : chapter[field];
  const { [field]: _, ...others } = draft;
  return to === chapter[field] ? others : { ...others, [field]: { from, to } };
}

/** Whether something else has changed what the draft began from, so that saving would replace it. */
export function isOvertaken(
  draft: ChapterDraft,
  chapter: Chapter,
  field: keyof ChapterDraft,
): boolean {
  const own = draft[field];
  return own !== undefined && own.from !== chapter[field] && own.to !== chapter[field];
}
