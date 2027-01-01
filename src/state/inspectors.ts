import { readAdvice } from "../model/guide.ts";
import { activeIdeas } from "../model/ideas.ts";
import { goalOf, type Goal } from "../model/goal.ts";
import { allChapters } from "../model/placement.ts";
import type { Chapter, Color, Story } from "../model/story.ts";
import { originOf } from "./history.ts";

/** A note on a passage, chosen in the Scene Inspector or from elsewhere. Each choice is a new object. */
export interface NoteChoice {
  /** The id of its passage. */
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

export const DRAFT_FIELDS = ["title", "color", "goal"] as const;

/** The changes to a chapter that its Inspector holds until they are saved. */
export interface ChapterDraft {
  readonly title?: Drafted<string>;
  readonly color?: Drafted<Color | null>;
  readonly goal?: Drafted<Goal | null>;
}

/** What the draft of a chapter can change, as the chapter has it. */
export interface Editable {
  readonly title: string;
  readonly color: Color | null;
  readonly goal: Goal | null;
}

const editable = (chapter: Chapter): Editable => ({
  title: chapter.title,
  color: chapter.color,
  goal: goalOf(chapter),
});

/** Whether two values of a field are the same. A goal is an object, and the others are plain. */
const isSame = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);

/** Whether saving the draft would change the chapter. */
export function isChanged(draft: ChapterDraft, chapter: Chapter): boolean {
  const now = editable(chapter);
  return DRAFT_FIELDS.some((field) => draft[field] && !isSame(draft[field].to, now[field]));
}

export type Side = "left" | "right";

/** A window with the figures of something. It stands and moves like an Inspector, and changes nothing. */
export type InfoKind = "scene-info" | "chapter-info" | "story-info";

export type Inspected = "scene" | "chapter" | "tag" | "idea" | "guidance" | InfoKind;

/** What the window of the whole story is about, since there is only one. */
export const WHOLE_STORY = "story";

/** A note that left the margin of Text, by the id of its passage, or all of them as one list. */
export type NotesKind = "note" | "notes";

/** What is used beside the work, and is about no single thing. */
export type ToolKind = "jotter" | "stamps";

/** What stands in the docks or floats like an Inspector. */
export type Kind = Inspected | NotesKind | ToolKind;

const isTool = (kind: Kind): kind is ToolKind => kind === "jotter" || kind === "stamps";

/** Whether it shows notes of the author or is a tool, and isn't counted among the Inspectors. */
export const isAside = (kind: Kind): kind is NotesKind | ToolKind =>
  isTool(kind) || kind === "note" || kind === "notes";

/** One open Inspector, or the Jotter or Stamps. Whatever happens in another leaves it as it is. */
export interface Inspector {
  readonly key: number;
  readonly kind: Kind;
  /** What it is about. Null for one that waits for a scene to be clicked. */
  readonly id: string | null;
  /** It is about an idea that was resolved when this opened, which can be read, and reopened. */
  readonly isOfResolved: boolean;
  /** It goes to each thing of its kind that is selected. Of each kind there is never more than one. */
  readonly follows: boolean;
  /** What was selected while changes that aren't saved kept it from following. */
  readonly awaited: string | null;
  /** What it showed before it followed the last click, if anything. */
  readonly was: string | null;
  /** The story that it belongs to, as that was when it was opened or begun. */
  readonly origin: Story;
  /** Its place among those that were opened for the same kind, from 0, which is free again once it closes. */
  readonly slot: number;
  /** The kind that it was opened for, whose place on the screen it keeps when it shows another. */
  readonly standsAs: Kind;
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
  /** Only its title is left of it, until it is opened again. */
  readonly isCollapsed: boolean;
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
  /** A scene or chapter whose linked ideas are to be open. Each time it is a new object. */
  readonly wantedIdeas: { readonly id: string } | null;
  readonly draft: ChapterDraft;
  /** Whether the notes of its scene show. */
  readonly showsNotes: boolean;
}

export type Inspectors = readonly Inspector[];

/** How a new one begins. */
type Start = Partial<Pick<Inspector, "showsNotes" | "side" | "floats">>;

type Details = Start &
  Partial<Pick<Inspector, "note" | "wantedText" | "wantedIdeas">> & {
    readonly from: Element | null;
    /** Whether one is in sight, which goes before others about the same thing. */
    readonly isHere?: (one: Inspector) => boolean;
  };

const EMPTY: ChapterDraft = {};

/** More than any has. */
export const nextUse = (all: Inspectors) => Math.max(0, ...all.map(({ used }) => used)) + 1;

/** Opens one more. */
export function add(
  all: Inspectors,
  story: Story,
  one: Pick<Inspector, "kind" | "id" | "follows">,
  { showsNotes = false, side = "right", floats = false }: Start,
) {
  const taken = all.filter(({ standsAs }) => standsAs === one.kind).map(({ slot }) => slot);
  let slot = 0;
  while (taken.includes(slot)) slot += 1;
  const added: Inspector = {
    ...one,
    isOfResolved: isResolvedIdea(story, one),
    key: Math.max(0, ...all.map(({ key }) => key)) + 1,
    origin: originOf(story),
    slot,
    standsAs: one.kind,
    views: [],
    isComing: true,
    isKept: false,
    side,
    floats,
    isCollapsed: false,
    used: nextUse(all),
    focusCount: 0,
    from: null,
    note: null,
    wantedText: null,
    wantedIdeas: null,
    draft: EMPTY,
    was: null,
    awaited: null,
    showsNotes,
  };
  return [...all, added];
}

function isResolvedIdea(story: Story, { kind, id }: Pick<Inspector, "kind" | "id">): boolean {
  return kind === "idea" && story.ideas.some((idea) => idea.id === id && idea.where === "retired");
}

function followerOf(all: Inspectors, kind: Kind): Inspector | undefined {
  return all.find((each) => each.kind === kind && each.follows);
}

/**
 * The one that is about this thing, if there is one. Of several it is one that stays with it, in
 * sight if there is one, and then the one that was used last.
 */
function inspectorOf(
  all: Inspectors,
  story: Story,
  kind: Kind,
  id: string | null,
  isHere: (one: Inspector) => boolean = () => true,
): Inspector | undefined {
  const origin = originOf(story);
  const rank = (each: Inspector) => (each.follows ? 2 : 0) + (isHere(each) ? 0 : 1);
  return all
    .filter((each) => each.kind === kind && each.id === id && each.origin === origin)
    .toSorted((a, b) => rank(a) - rank(b) || b.used - a.used)
    .at(0);
}

type Thing = Pick<Inspector, "kind" | "id" | "origin">;

/** Whether two are about the same thing. Then they show the same changes, also those that aren't saved. */
export function isSameThing(one: Thing, other: Thing): boolean {
  return (
    one.id !== null && one.kind === other.kind && one.id === other.id && one.origin === other.origin
  );
}

/** Whether another one is about the same thing, and keeps what isn't saved when this one closes. */
export function hasTwin(all: Inspectors, one: Inspector): boolean {
  return all.some((each) => each.key !== one.key && isSameThing(each, one));
}

/** Which one it is of those about the same thing, from 1, in the order in which they opened. Null for the only one. */
export function viewOf(all: Inspectors, one: Inspector): number | null {
  if (!hasTwin(all, one)) return null;
  return all.filter((each) => isSameThing(each, one)).findIndex(({ key }) => key === one.key) + 1;
}

/** Opens a second one on the same thing, which stays with it. They share what isn't saved. */
export function openAnother(
  all: Inspectors,
  story: Story,
  key: number,
  { from, ...start }: Start & Pick<Inspector, "from">,
): Inspectors {
  const one = all.find((each) => each.key === key);
  if (!one || one.id === null) return all;
  const { kind, id, draft } = one;
  const now = add(all, story, { kind, id, follows: false }, start);
  const { key: added } = now[now.length - 1];
  return now.map((each) => (each.key === added ? { ...each, draft, from, focusCount: 1 } : each));
}

/**
 * Whether a thing has an Inspector that stays with it. One that only came to it with a click doesn't,
 * unless it holds changes to it that aren't saved.
 */
export function isInspected(all: Inspectors, story: Story, kind: Inspected, id: string): boolean {
  const found = inspectorOf(all, story, kind, id);
  if (!found) return false;
  return !found.follows || found.was === null || isUnsaved(found, story);
}

/**
 * Opens a thing in an Inspector of its own, or gives the focus to the one that has it already. When
 * that is the one that follows, it only came here with a click, so it goes back to what it showed
 * before. Otherwise the next click would take away what was opened. What `start` says is for a new one.
 */
export function inspect(
  all: Inspectors,
  story: Story,
  kind: Inspected,
  id: string,
  { from, note = null, wantedText = null, wantedIdeas = null, isHere, ...start }: Details,
): Inspectors {
  // There is one place for advice, where it goes from word to word.
  if (kind === "guidance") all = all.map((each) => (each.kind === kind ? { ...each, id } : each));
  const found = inspectorOf(all, story, kind, id, isHere);
  const goesBack = found !== undefined && !isInspected(all, story, kind, id);
  const known = goesBack ? undefined : found;
  const others = goesBack
    ? all.map((each) => (each === found ? goBack(all, story, each) : each))
    : all;
  const now = known ? all : add(others, story, { kind, id, follows: false }, start);
  const { key } = known ?? now[now.length - 1];
  return now.map((each) =>
    each.key === key
      ? {
          ...each,
          isComing: true,
          was: null,
          note,
          wantedText,
          wantedIdeas,
          // A note from a list is to be seen.
          showsNotes: each.showsNotes || note?.why === "list",
          focusCount: each.focusCount + 1,
          used: nextUse(now),
          isCollapsed: false,
          from: opener(each, from),
        }
      : each,
  );
}

/** What gets the focus back. From one of its own fields, it was opened from somewhere else before. */
function opener({ key, from: before }: Inspector, from: Element | null): Element | null {
  return from?.closest(`[data-inspector="${key}"]`) ? before : from;
}

/** The one that follows, at the thing that it had before, or without one when that is gone or open. */
function goBack(all: Inspectors, story: Story, follower: Inspector): Inspector {
  const { kind, was } = follower;
  const isFree =
    was !== null && thingsOf(story, kind).has(was) && !inspectorOf(all, story, kind, was);
  return { ...follower, ...BARE, id: isFree ? was : null, was: null };
}

/** What an Inspector leaves behind when it goes to another thing. A draft can be left that says nothing new. */
const BARE = {
  note: null,
  wantedText: null,
  wantedIdeas: null,
  awaited: null,
  isOfResolved: false,
  draft: EMPTY,
};

/** One at another thing, also of another kind. It leaves everything of the first behind. */
export function goneTo(
  one: Inspector,
  story: Story,
  kind: Inspected,
  id: string | null,
): Inspector {
  const isOfResolved = isResolvedIdea(story, { kind, id });
  return { ...one, ...BARE, kind, id, isOfResolved, origin: originOf(story) };
}

/** The ids of what an Inspector of a kind can be about. */
function thingsOf(story: Story, kind: Kind): ReadonlySet<string> {
  const things = {
    scene: () => story.scenes,
    chapter: () => allChapters(story),
    tag: () => story.tags,
    idea: () => activeIdeas(story),
    jotter: () => [],
    stamps: () => [],
    note: () => notedPassages(story),
    notes: () => story.scenes,
    "scene-info": () => story.scenes,
    "chapter-info": () => allChapters(story),
    "story-info": () => [{ id: WHOLE_STORY }],
    // Its id says which word of the guide it is about, and not that the story has that guide.
    guidance: () => [],
  }[kind]();
  return new Set(things.map(({ id }) => id));
}

/** The passages of the notes that aren't resolved, on scenes that are there. */
function notedPassages(story: Story) {
  const scenes = new Set(story.scenes.map(({ id }) => id));
  return activeIdeas(story)
    .flatMap(({ passages }) => passages)
    .filter(({ scene }) => scenes.has(scene));
}

/** Opens the one that goes to each scene that is clicked, at this scene, or brings it to this view. */
export function inspectClicked(
  all: Inspectors,
  story: Story,
  id: string | null,
  from: Element | null,
  start: Start = {},
): Inspectors {
  const follower = followerOf(all, "scene");
  if (follower) {
    const now = id === null || id === follower.id ? all : followClick(all, story, "scene", id);
    return now.map((each) =>
      each.key === follower.key
        ? {
            ...each,
            from: opener(each, from),
            isComing: true,
            focusCount: each.focusCount + 1,
            used: nextUse(all),
            isCollapsed: false,
          }
        : each,
    );
  }
  // With the page it opens again by itself, and then doesn't take the focus.
  const focusCount = from ? 1 : 0;
  return add(all, story, { kind: "scene", id, follows: true }, start).map((each) =>
    each.kind === "scene" && each.follows ? { ...each, from, focusCount } : each,
  );
}

/** Opens the Jotter or Stamps, or brings it to this view and to the front. It begins in every view. */
export function openTool(
  all: Inspectors,
  story: Story,
  kind: ToolKind,
  { from, side }: Pick<Inspector, "from"> & { readonly side: Side | null },
): Inspectors {
  const known = all.find((each) => each.kind === kind);
  const tool = { kind, id: null, follows: false };
  const now = known ? all : add(all, story, tool, { floats: side === null, side: side ?? "right" });
  return now.map((each) =>
    each.kind === kind
      ? {
          ...each,
          from: opener(each, from),
          isKept: known?.isKept ?? true,
          isComing: true,
          isCollapsed: false,
          // With the page it opens again by itself, and then doesn't take the focus.
          focusCount: each.focusCount + (from ? 1 : 0),
          used: nextUse(now),
        }
      : each,
  );
}

/** Lets one follow what is selected, instead of any other of its kind, or stay with what it shows. */
export function turnFollowing(all: Inspectors, key: number): Inspectors {
  const one = all.find((each) => each.key === key);
  if (!one) return all;
  return all.map((each) => {
    if (each.kind !== one.kind) return each;
    return { ...each, follows: each === one && !one.follows, was: null, awaited: null };
  });
}

/** What the one that follows goes to once its changes are saved or given up, if it waits for that. */
export function awaitedBy(all: Inspectors, story: Story, one: Inspector): string | null {
  const { kind, follows, awaited } = one;
  const isWaiting =
    follows &&
    awaited !== null &&
    isUnsaved(one, story) &&
    thingsOf(story, kind).has(awaited) &&
    !inspectorOf(all, story, kind, awaited);
  return isWaiting ? awaited : null;
}

/** Its changes were saved or given up, and it goes to what was selected meanwhile. */
export function goOn(all: Inspectors, story: Story, key: number): Inspectors {
  const one = all.find((each) => each.key === key);
  if (!one || isAside(one.kind) || one.awaited === null) return all;
  const free = setInspector(all, key, { draft: EMPTY });
  return followClick(free, story, one.kind, one.awaited).map((each) =>
    each.key === key ? { ...each, focusCount: each.focusCount + 1 } : each,
  );
}

/**
 * Something was selected. What has an Inspector already isn't shown in a second one. Where the one
 * that follows is in sight and the other is only in another view, that shows here too. One with
 * changes that aren't saved stays where it is.
 */
export function followClick(
  all: Inspectors,
  story: Story,
  kind: Inspected,
  id: string,
  isHere: (one: Inspector) => boolean = () => true,
): Inspectors {
  const follower = followerOf(all, kind);
  const origin = originOf(story);
  if (!follower) return all;
  // One with changes that waits for its own story to come back has nothing to do with this one.
  if (follower.origin !== origin && !canWait(follower)) return all;
  const set = (one: Inspector, changes: Partial<Inspector>) =>
    all.map((each) => (each === one ? { ...each, ...changes } : each));
  const own = inspectorOf(all, story, kind, id, isHere);
  // In another view it stays as it was left.
  if (!isHere(follower)) return all;
  // It can be one of several that are about this, and shows it already.
  if (own && isSameThing(own, follower)) return set(follower, { awaited: null });
  if (own) {
    const isToCome = !isHere(own);
    if (!isToCome && follower.awaited === null) return all;
    const used = nextUse(all);
    return all.map((each) => ({
      ...each,
      ...(each === follower && { awaited: null }),
      ...(each === own && isToCome && { isComing: true, used, isCollapsed: false }),
    }));
  }
  // Another one about the same thing keeps the changes.
  if (isUnsaved(follower, story) && !hasTwin(all, follower)) return set(follower, { awaited: id });
  const was = follower.origin === origin ? follower.id : null;
  return set(follower, { ...BARE, id, was, origin });
}

/** Shows another thing in one of them, such as another tag, unless that is open already. */
export function turnTo(all: Inspectors, story: Story, key: number, id: string): Inspectors {
  const one = all.find((each) => each.key === key);
  if (!one || isAside(one.kind) || one.id === id) return all;
  if (inspectorOf(all, story, one.kind, id)) return inspect(all, story, one.kind, id, one);
  // The author chose it here, so this one stays with it.
  return all.map((each) => (each.key === key ? { ...each, id, was: null, isComing: true } : each));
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
  changes: Partial<
    Pick<Inspector, "note" | "draft" | "showsNotes" | "used" | "side" | "floats" | "isCollapsed">
  >,
): Inspectors {
  // Without changes nothing keeps it from following.
  const isFree = changes.draft !== undefined && Object.keys(changes.draft).length === 0;
  const free = isFree && { awaited: null };
  const one = all.find((each) => each.key === key);
  return all.map((each) => {
    if (each === one) return { ...each, ...changes, ...free };
    // What isn't saved belongs to the thing, and not to one of those that show it.
    const isShared = one !== undefined && changes.draft !== undefined && isSameThing(each, one);
    return isShared ? { ...each, draft: changes.draft, ...free } : each;
  });
}

/** It got the focus. It stays collapsed, if it is. */
export function onTop(all: Inspectors, key: number): Inspectors {
  return setInspector(all, key, { used: nextUse(all) });
}

/** Shows one that is behind another, or collapsed. With a side it goes into the dock there, if it isn't in it. */
export function bringForward(all: Inspectors, key: number, side?: Side): Inspectors {
  return setInspector(onTop(all, key), key, {
    isCollapsed: false,
    ...(side && { side, floats: false }),
  });
}

/** Takes one out of its dock. */
export function float(all: Inspectors, key: number): Inspectors {
  return setInspector(all, key, { used: nextUse(all), floats: true });
}

/** How many of those that float lie over this one. */
export function countAbove(all: Inspectors, docks: ReadonlyMap<number, Docked>, one: Inspector) {
  return all.filter(({ key, used }) => !docks.has(key) && used > one.used).length;
}

/** How many docks there is room for at the sides of the page. Without any, there is one below it. */
export type DockRoom = 0 | 1 | 2;

/** Where one of them is, and whether it is the one that shows there. */
export interface Docked {
  readonly side: Side | "bottom";
  readonly isFront: boolean;
}

/**
 * Where each is that doesn't float. With room for one dock, all are in it, on the side of the one used
 * last. In the one at the bottom are also those that float in a wider window.
 */
export function dockedIn(all: Inspectors, room: DockRoom): ReadonlyMap<number, Docked> {
  const inside = all.filter(({ floats }) => room === 0 || !floats);
  const byUse = inside.toSorted((a, b) => b.used - a.used);
  const sideOf = (each: Inspector) => {
    if (room === 0) return "bottom";
    return room === 2 ? each.side : byUse[0].side;
  };
  const front = new Map<Docked["side"], number>();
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

/** Only the Scene Inspector that follows can be open without a scene, and wait for one. */
function canWait({ kind, follows }: Inspector): boolean {
  return kind === "scene" && follows;
}

export const isInfo = (kind: Kind): kind is InfoKind => kind.endsWith("-info");

/** Whether it is about something in the story that is open, or waits for that. A tool always is. */
export function isShown(one: Inspector, story: Story): boolean {
  // The list of all notes is about no single scene, and belongs to the story all the same.
  const isWhole = one.kind === "notes" && one.id === null && one.origin === originOf(story);
  return isTool(one.kind) || isWhole || canWait(one) || hasThing(one, story);
}

/** Whether what it is about is in the story that is open. */
export function hasThing({ kind, id, origin, isOfResolved }: Inspector, story: Story): boolean {
  if (id === null || origin !== originOf(story)) return false;
  if (kind === "guidance") return story.guide !== null && readAdvice(id)?.guide === story.guide;
  // One that is resolved on the board takes its Inspector along.
  return isOfResolved ? story.ideas.some((idea) => idea.id === id) : thingsOf(story, kind).has(id);
}

/** Whether it holds changes that the chapter hasn't. Without the chapter all that it holds are. */
export function isUnsaved({ id, draft, origin }: Inspector, story: Story): boolean {
  // Another version of a story can have a chapter with the same id.
  const isOwn = origin === originOf(story);
  const chapter = isOwn ? allChapters(story).find((each) => each.id === id) : undefined;
  return chapter ? isChanged(draft, chapter) : Object.keys(draft).length > 0;
}

/**
 * Those that are left once the story has changed. One whose thing is gone goes too, unless it holds
 * changes that aren't saved: it waits for Undo to bring the thing back, and then takes no focus.
 * A Scene Inspector that follows waits for a click in another story, which can have a scene with the
 * same id.
 */
export function stillThere(all: Inspectors, story: Story): Inspectors {
  const origin = originOf(story);
  const isBack = ({ id, isOfResolved }: Inspector) =>
    isOfResolved && activeIdeas(story).some((idea) => idea.id === id);
  const isRight = (each: Inspector) =>
    !isBack(each) &&
    (!canWait(each) || each.origin === origin) &&
    (isShown(each, story) || (isUnsaved(each, story) && each.focusCount === 0));
  if (all.every(isRight)) return all;
  return all
    .filter((each) => isShown(each, story) || isUnsaved(each, story))
    .map((each) => {
      if (canWait(each) && each.origin !== origin) {
        const waiting = { id: null, was: null, note: null, wantedText: null, wantedIdeas: null };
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
  to: Editable[Field],
): ChapterDraft {
  const now = editable(chapter)[field];
  const from = draft[field] ? draft[field].from : now;
  const { [field]: _, ...others } = draft;
  return isSame(to, now) ? others : { ...others, [field]: { from, to } };
}

/** Whether something else has changed what the draft began from, so that saving would replace it. */
export function isOvertaken(
  draft: ChapterDraft,
  chapter: Chapter,
  field: keyof ChapterDraft,
): boolean {
  const own = draft[field];
  const now = editable(chapter)[field];
  return own !== undefined && !isSame(own.from, now) && !isSame(own.to, now);
}
