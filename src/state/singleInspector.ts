import type { Story } from "../model/story.ts";
import {
  goneTo,
  inspect,
  inspectClicked,
  isAside,
  isSameThing,
  isShown,
  isUnsaved,
  setInspector,
  type Inspected,
  type Inspector,
  type Inspectors,
} from "./inspectors.ts";

/** What an author opens. Without an id it is the Scene Inspector, which waits for a scene. */
export interface Wanted {
  readonly kind: Inspected;
  readonly id: string | null;
}

/**
 * The one that shows when only one may. The Jotter, Stamps and the notes of Text aren't counted. One that waited for Undo with changes can have come back
 * beside it, and goes first, since these changes are nowhere else.
 */
export function onlyOne(all: Inspectors, story: Story): Inspector | null {
  const shown = all
    .filter((each) => !isAside(each.kind) && isShown(each, story))
    .toSorted((a, b) => b.used - a.used);
  return shown.find((each) => isUnsaved(each, story)) ?? shown.at(0) ?? null;
}

/**
 * Closes the others, apart from those with changes that aren't saved. These wait for their turn,
 * unless the one that stays has the same changes.
 */
export function onlyOneOpen(all: Inspectors, story: Story): Inspectors {
  const one = onlyOne(all, story);
  const stays = (each: Inspector) =>
    each === one ||
    isAside(each.kind) ||
    !isShown(each, story) ||
    (isUnsaved(each, story) && !(one && isSameThing(each, one)));
  return all.every(stays) ? all : all.filter(stays);
}

/** Whether opening this would take away changes that aren't saved. */
export function wouldLose(all: Inspectors, story: Story, { kind, id }: Wanted): boolean {
  const one = onlyOne(all, story);
  return one !== null && isUnsaved(one, story) && !(one.kind === kind && one.id === id);
}

/** Opens a thing in the one that there is, where it is. Its changes are given up. */
export function inspectAlone(
  all: Inspectors,
  story: Story,
  kind: Inspected,
  id: string,
  details: Parameters<typeof inspect>[4],
): Inspectors {
  return inspect(turned(all, story, { kind, id }, details.showsNotes), story, kind, id, details);
}

/** The same for the one that goes to each scene that is clicked. */
export function inspectClickedAlone(
  all: Inspectors,
  story: Story,
  id: string | null,
  from: Element | null,
  start: Parameters<typeof inspectClicked>[4],
): Inspectors {
  const now = turned(all, story, { kind: "scene", id }, start?.showsNotes, true);
  return inspectClicked(now, story, id, from, start);
}

/** All of them, with the one that shows at another thing. It follows on only to things of its kind. */
function turned(
  all: Inspectors,
  story: Story,
  { kind, id }: Wanted,
  showsNotes = false,
  follows?: boolean,
): Inspectors {
  const one = onlyOne(all, story);
  if (!one) return all;
  const isSameKind = one.kind === kind;
  const isSame = isSameKind && one.id === id;
  const next: Inspector = {
    ...(isSame ? one : goneTo(one, story, kind, id)),
    was: null,
    follows: follows ?? (isSameKind && one.follows),
    showsNotes: isSameKind ? one.showsNotes : showsNotes,
    // It belongs to the view where it was opened last.
    views: isSame ? one.views : [],
  };
  return all.map((each) => (each === one ? next : each));
}

/** Lets one show in the view that is open, wherever it was before. */
export function letCome(all: Inspectors, key: number): Inspectors {
  return all.map((each) => (each.key === key ? { ...each, isComing: true } : each));
}

/** Only this one stays open, and shows in the view that is open. Those that wait for Undo go on waiting. */
export function keepOnly(all: Inspectors, story: Story, key: number): Inspectors {
  return letCome(
    all.filter((each) => each.key === key || isAside(each.kind) || !isShown(each, story)),
    key,
  );
}

/** The same Inspectors, when the changes of one are given up or are in the story by now. */
export function withoutDraft(all: Inspectors, one: Inspector): Inspectors {
  return setInspector(all, one.key, { draft: {} });
}
