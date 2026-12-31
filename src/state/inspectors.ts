import { allChapters } from "../model/placement.ts";
import type { Chapter, Color, Story } from "../model/story.ts";
import { originOf } from "./history.ts";

/** A note on a passage, chosen in the Scene Inspector or from elsewhere. Each choice is a new object. */
export interface NoteChoice {
  /** The id of its idea. */
  readonly id: string;
  /** What was clicked, which "list" is a list of all notes for, or that the note was just added. */
  readonly why: "highlight" | "note" | "list" | "new";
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

export type Inspected = "scene" | "chapter" | "tag";

/** One open Inspector. Whatever happens in another leaves it as it is. */
export interface Inspector {
  readonly key: number;
  readonly kind: Inspected;
  /** What it is about. Null for one that waits for a scene to be clicked. */
  readonly id: string | null;
  /** It goes to each scene that is clicked. There is never more than one of these. */
  readonly follows: boolean;
  /** The story that it belongs to, as that was when it was opened or begun. */
  readonly origin: Story;
  /** Its place among those of its kind, from 0, which is free again once it closes. */
  readonly slot: number;
  /** Each time this grows, it takes the focus. */
  readonly focusCount: number;
  /** What had the focus before, and gets it back. */
  readonly from: Element | null;
  readonly note: NoteChoice | null;
  /** A scene whose main text is to be open. Each time it is a new object. */
  readonly wantedText: { readonly id: string } | null;
  readonly draft: ChapterDraft;
}

export type Inspectors = readonly Inspector[];

type Details = Partial<Pick<Inspector, "note" | "wantedText">> & { readonly from: Element | null };

const EMPTY: ChapterDraft = {};

function add(all: Inspectors, story: Story, one: Pick<Inspector, "kind" | "id" | "follows">) {
  const taken = all.filter(({ kind }) => kind === one.kind).map(({ slot }) => slot);
  let slot = 0;
  while (taken.includes(slot)) slot += 1;
  const added: Inspector = {
    ...one,
    key: Math.max(0, ...all.map(({ key }) => key)) + 1,
    origin: originOf(story),
    slot,
    focusCount: 0,
    from: null,
    note: null,
    wantedText: null,
    draft: EMPTY,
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

/** Opens a thing in an Inspector of its own, or gives the focus to the one that has it already. */
export function inspect(
  all: Inspectors,
  story: Story,
  kind: Inspected,
  id: string,
  { from, note = null, wantedText = null }: Details,
): Inspectors {
  const known = inspectorOf(all, story, kind, id);
  const now = known ? all : add(all, story, { kind, id, follows: false });
  const { key } = known ?? now[now.length - 1];
  return now.map((each) =>
    each.key === key
      ? {
          ...each,
          note,
          wantedText,
          focusCount: each.focusCount + 1,
          // From one of its own fields, it was opened from somewhere else before.
          from: from?.closest(`[data-inspector="${key}"]`) ? each.from : from,
        }
      : each,
  );
}

/** Opens the one that goes to each scene that is clicked, at this scene. */
export function inspectClicked(
  all: Inspectors,
  story: Story,
  id: string | null,
  from: Element | null,
): Inspectors {
  if (all.some(({ follows }) => follows)) return all;
  // With the page it opens again by itself, and then doesn't take the focus.
  const focusCount = from ? 1 : 0;
  return add(all, story, { kind: "scene", id, follows: true }).map((each) =>
    each.follows ? { ...each, from, focusCount } : each,
  );
}

/** A scene was clicked. One that has an Inspector already isn't shown in a second one. */
export function followClick(all: Inspectors, story: Story, id: string): Inspectors {
  if (inspectorOf(all, story, "scene", id)) return all;
  return all.map((each) =>
    each.follows ? { ...each, id, origin: originOf(story), note: null, wantedText: null } : each,
  );
}

/** Shows another thing in one of them, such as another tag, unless that is open already. */
export function turnTo(all: Inspectors, story: Story, key: number, id: string): Inspectors {
  const one = all.find((each) => each.key === key);
  if (!one || one.id === id) return all;
  if (inspectorOf(all, story, one.kind, id)) return inspect(all, story, one.kind, id, one);
  return all.map((each) => (each.key === key ? { ...each, id } : each));
}

export function setInspector(
  all: Inspectors,
  key: number,
  changes: Partial<Pick<Inspector, "note" | "draft">>,
): Inspectors {
  return all.map((each) => (each.key === key ? { ...each, ...changes } : each));
}

export function closeInspector(all: Inspectors, key: number): Inspectors {
  return all.filter((each) => each.key !== key);
}

/** Whether it is about something in the story that is open. The one that follows clicks can wait. */
export function isShown({ kind, id, follows, origin }: Inspector, story: Story): boolean {
  if (follows) return true;
  const things = { scene: story.scenes, chapter: allChapters(story), tag: story.tags }[kind];
  return origin === originOf(story) && things.some((each) => each.id === id);
}

export function isUnsaved({ draft }: Inspector): boolean {
  return Object.values(draft).some((each: Drafted<unknown>) => each.from !== each.to);
}

/**
 * Those that are left once the story has changed. One whose thing is gone goes too, unless it holds
 * changes that aren't saved: it waits for Undo to bring the thing back, and then takes no focus.
 */
export function stillThere(all: Inspectors, story: Story): Inspectors {
  const isRight = (each: Inspector) =>
    isShown(each, story) || (isUnsaved(each) && each.focusCount === 0);
  if (all.every(isRight)) return all;
  return all
    .filter((each) => isShown(each, story) || isUnsaved(each))
    .map((each) => (isShown(each, story) ? each : { ...each, focusCount: 0, from: null }));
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
