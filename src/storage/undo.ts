/*
 * What can be undone and redone in each story, beside the copies in this browser. It is kept as the
 * first version of the story and what each step changed. It never leaves the device, and no story
 * file has it. Whatever is wrong with it, the copy of the story is somewhere else and stays whole.
 */
import type { Story } from "../model/story.ts";
import type { Copy, Follows } from "./copy.ts";
import { answer, inStore, type StoreName } from "./database.ts";
import {
  fromFirstShape,
  fromFifthShape,
  fromFourthShape,
  fromSecondShape,
  fromThirdShape,
  type OldStories,
} from "./oldSteps.ts";
import { diff, patched, type Patch } from "./patch.ts";
import { writeStory } from "./writeStory.ts";

/** The versions of one story, from the oldest to the newest, and which of them is there now. */
export interface Steps {
  readonly stories: readonly Story[];
  readonly at: number;
  /** For each version but the last, the ids of what History says about the step that follows it. */
  readonly entries: readonly (readonly string[])[];
}

/** What is kept of a story, for the next time to add only what is new. */
export interface KeptSteps extends Steps {
  /** The mark of the copy that it belongs to. */
  readonly mark: string;
  /** What is there has an older shape, so nothing can be added to it. All of it is written again. */
  readonly isOld?: boolean;
}

/** Where it belongs: the copy, and the page that wrote both. */
export type Belongs = Pick<Copy, "id" | "mark" | "writer" | "savedAt" | "before">;

/**
 * Which fields a story has. Raise this whenever they change, or old steps would bring back stories
 * that the app can't show, and turn those into the new shape, since they can hold what is nowhere
 * else. A test notices when that was forgotten.
 */
const SHAPE = 6;
/** Before an idea could be a note on several passages. */
const FIRST_SHAPE = 1;
/** Before the words of an idea could have formatting. */
const SECOND_SHAPE = 2;
/** Before each note in the Jotter was an idea. */
const THIRD_SHAPE = 3;
/** Before a stamp on a scene was a link to a tag. */
const FOURTH_SHAPE = 4;
/** Before ideas had the types of tags. */
const FIFTH_SHAPE = 5;

interface Row {
  readonly id: string;
  /** The id of the copy. */
  readonly story: string;
  readonly text: string;
  /** Tells whether the text is still what it was. */
  readonly sum: number;
}

interface Head {
  readonly mark: string;
  readonly writer: string;
  readonly savedAt: number;
  readonly shape: number;
  readonly at: number;
  readonly last: number;
}

/** What has to happen in the store. */
interface Changes {
  readonly story: string;
  /** The mark of what was there, or null when nothing was. */
  readonly from: string | null;
  /** It takes the place of all that is there. Otherwise it only adds to it. */
  readonly isWhole: boolean;
  readonly drop: readonly string[];
  readonly put: readonly Row[];
}

const UNDO: StoreName = { database: "plotty-undo", store: "steps", key: "id", group: "story" };
/** In the store of this tab, for a story that only the tab keeps. */
const TAB_UNDO = "plotty.tab-undo";
/** In the store of all tabs: what a page still had to keep when it closed. */
const LAST_UNDO = "plotty.last-undo.";

const headOf = (story: string) => `${story}/head`;
const stepOf = (story: string, number: number) => `${story}/${number}`;

/**
 * Keeps them in this browser. `kept` is what is there already. Throws when the browser refuses, and
 * gives null when another page has gone on from the copy and has kept its own there.
 */
export async function keepUndo(
  to: Belongs,
  steps: Steps,
  kept: KeptSteps | null,
): Promise<KeptSteps | null> {
  // Another page can have changed what was there. Then all of it is written again.
  const isAdded = kept !== null && (await make(changesTo(to, steps, kept)));
  const isFree = (there: Head | null) =>
    there === null ||
    there.writer === to.writer ||
    there.mark === to.before ||
    there.savedAt <= to.savedAt;
  if (!isAdded && !(await make(changesTo(to, steps, null), isFree))) return null;
  return { ...steps, mark: to.mark };
}

/** Keeps them only as long as this tab is open. Throws when the browser refuses. */
export function keepTabUndo(to: Belongs, steps: Steps): KeptSteps {
  sessionStorage.setItem(TAB_UNDO, JSON.stringify(changesTo(to, steps, null).put));
  return { ...steps, mark: to.mark };
}

/** Keeps them at once, for a page that may be about to close. They go to the database later. */
export function keepLastUndo(to: Belongs, steps: Steps, kept: KeptSteps | null): void {
  const keep = (changes: Changes) => {
    try {
      localStorage.setItem(LAST_UNDO + to.writer, JSON.stringify(changes));
      return true;
    } catch {
      return false;
    }
  };
  // All of them can go with a copy that gets another id, because another tab has written there too.
  if (keep({ ...changesTo(to, steps, null), from: kept?.mark ?? null })) return;
  // Without room for them there, the database may still get them in time.
  if (kept === null || !keep(changesTo(to, steps, kept))) dropLastUndo(to.writer);
}

/**
 * A copy goes on under another id beside the one it had, so what can be undone goes there too. Does
 * nothing when what is there belongs to another copy, or when another tab has gone on under the new id
 * already. `replaced` is the mark of the copy that was there before.
 */
export async function shareUndo(
  from: string,
  to: string,
  mark: string,
  replaced: string | null = null,
): Promise<void> {
  await saveLastUndo();
  const found = await inStore(UNDO, "readonly", (store) =>
    answer<unknown[]>(store.index("story").getAll(from)),
  );
  const rows = found.filter(isRow);
  if (headIn(rows.find(({ id }) => id === headOf(from)))?.mark !== mark) return;
  const put = forStory(to, from, rows);
  await make({ story: to, from: null, isWhole: true, drop: [], put }, (there) =>
    [undefined, mark, replaced].includes(there?.mark),
  );
}

const forStory = (to: string, from: string, rows: readonly Row[]): readonly Row[] =>
  rows.map((each) => ({ ...each, id: to + each.id.slice(from.length), story: to }));

/** The copy that this page left when it closed got another id, so what can be undone goes along. */
export function moveLastUndo(writer: string, story: string): void {
  const changes = lastChanges(LAST_UNDO + writer);
  // What only adds to the steps of the other copy is of no use without them.
  if (!changes?.isWhole) return;
  const put = forStory(story, changes.story, changes.put);
  const moved: Changes = { ...changes, story, from: null, put };
  try {
    localStorage.setItem(LAST_UNDO + writer, JSON.stringify(moved));
  } catch {
    // They are missed when the story opens, and the author is told.
  }
}

export function dropLastUndo(writer: string): void {
  try {
    localStorage.removeItem(LAST_UNDO + writer);
  } catch {
    // Nothing is there, then.
  }
}

/**
 * What could be undone and redone in a story that opens from this copy. Gives null when nothing is
 * there that belongs to it.
 */
export async function readUndo(
  copy: Copy,
  opened: Story,
  isOfTab: boolean,
): Promise<{ readonly steps: Steps; readonly kept: KeptSteps } | null> {
  try {
    if (!isOfTab) await saveLastUndo();
    const rows = isOfTab
      ? parsedRows(sessionStorage.getItem(TAB_UNDO))
      : (
          await inStore(UNDO, "readonly", (store) =>
            answer<unknown[]>(store.index("story").getAll(copy.id)),
          )
        ).filter(isRow);
    const found = readRows(copy.id, rows);
    return found && fitted(found.head, found.steps, copy, opened);
  } catch {
    return null;
  }
}

/** How the versions of a story go on from those that are kept, for its next copy. */
export function followsFrom({ stories, at }: Omit<Steps, "entries">, kept: KeptSteps): Follows {
  const there = new Set(kept.stories);
  const from = stories.slice(0, at + 1).findLastIndex((story) => there.has(story));
  const last = stories.findLast((story) => there.has(story));
  return {
    mark: kept.mark,
    from: from < 0 ? -1 : kept.stories.indexOf(stories[from]),
    more: at - Math.max(from, 0),
    last: last ? kept.stories.indexOf(last) : -1,
  };
}

/** Deletes those of one story, and says whether there were any. */
export async function dropUndo(story: string): Promise<boolean> {
  return (await deleteWhere((each) => each === story)).length > 0;
}

/** Deletes those of every story. Gives the stories that had any. */
export function deleteUndo(): Promise<readonly string[]> {
  return deleteWhere(() => true);
}

/** Which stories have any, with the mark of the copy that they belong to. */
export function undoMarks(): Promise<ReadonlyMap<string, string | null>> {
  return inStore(UNDO, "readonly", marksIn);
}

/**
 * Deletes those of stories that have no copy any more. `marks` are from before the copies were
 * read: another tab writes a copy first and its steps after, so what is newer than that stays.
 */
export async function tidyUndo(
  marks: ReadonlyMap<string, string | null>,
  copies: readonly string[],
): Promise<void> {
  if ([...marks.keys()].every((story) => copies.includes(story))) return;
  await inStore(UNDO, "readwrite", async (store) => {
    const now = await marksIn(store);
    const gone = [...marks].filter(
      ([story, mark]) => !copies.includes(story) && now.get(story) === mark,
    );
    await deleteIn(
      store,
      gone.map(([story]) => story),
    );
  });
}

async function marksIn(store: IDBObjectStore): Promise<ReadonlyMap<string, string | null>> {
  const stories = storiesOf(await answer(store.getAllKeys()));
  const heads = stories.map(async (story) => {
    const head = headIn(await answer<unknown>(store.get(headOf(story))));
    return [story, head?.mark ?? null] as const;
  });
  return new Map(await Promise.all(heads));
}

async function deleteIn(store: IDBObjectStore, stories: readonly string[]): Promise<void> {
  const keys = await Promise.all(
    stories.map((story) => answer(store.index("story").getAllKeys(story))),
  );
  await Promise.all(keys.flat().map((key) => answer(store.delete(key))));
}

const storiesOf = (keys: readonly IDBValidKey[]) => [
  ...new Set(
    keys.flatMap((key) => (typeof key === "string" ? [key.slice(0, key.lastIndexOf("/"))] : [])),
  ),
];

export function dropTabUndo(): void {
  sessionStorage.removeItem(TAB_UNDO);
}

/** Deletes what pages left of these stories when they closed. */
export function dropLastUndosOf(stories: readonly string[]): void {
  for (const key of lastUndos()) {
    if (stories.includes(lastChanges(key)?.story ?? "")) localStorage.removeItem(key);
  }
}

async function deleteWhere(isGone: (story: string) => boolean): Promise<readonly string[]> {
  return inStore(UNDO, "readwrite", async (store) => {
    const gone = storiesOf(await answer(store.getAllKeys())).filter(isGone);
    await deleteIn(store, gone);
    return gone;
  });
}

/** The text of each step, by the version after it, since a tab writes all of them every time. */
const texts = new WeakMap<Story, { readonly before: Story; readonly patch: Patch | null }>();

function changesTo(
  { id: story, mark, writer, savedAt }: Belongs,
  { stories, at, entries }: Steps,
  kept: KeptSteps | null,
): Changes {
  const from = kept?.stories[0] === stories[0] && !kept.isOld ? kept : null;
  let same = 0;
  while (from && same < stories.length && stories[same] === from.stories[same]) same += 1;
  const put = stories.flatMap((after, i): Row[] => {
    if (i === 0) return from ? [] : [row(story, stepOf(story, 0), after)];
    const before = stories[i - 1];
    const ofStep = entries[i - 1] ?? [];
    if (i < same && String(ofStep) === String(from?.entries[i - 1] ?? [])) return [];
    const known = texts.get(after);
    const patch = known?.before === before ? known.patch : diff(before, after);
    texts.set(after, { before, patch });
    return [row(story, stepOf(story, i), { patch, entries: ofStep })];
  });
  const head: Head = { mark, writer, savedAt, shape: SHAPE, at, last: stories.length - 1 };
  const many = Math.max(0, (from?.stories.length ?? 0) - stories.length);
  return {
    story,
    from: from?.mark ?? null,
    isWhole: from === null,
    drop: Array.from({ length: many }, (_, i) => stepOf(story, stories.length + i)),
    put: [...put, row(story, headOf(story), head)],
  };
}

/**
 * Does it as a whole or not at all. Says no when it adds to something that isn't there any more, or
 * when something is there whose place it may not take.
 */
function make(
  { story, from, isWhole, drop, put }: Changes,
  mayReplace: (there: Head | null) => boolean = () => false,
): Promise<boolean> {
  return inStore(UNDO, "readwrite", async (store) => {
    const head = headIn(await answer<unknown>(store.get(headOf(story))));
    const isAdded = !isWhole && (head?.mark ?? null) === from;
    if (!isAdded && !(isWhole && mayReplace(head))) return false;
    const old = isWhole ? await answer(store.index("story").getAllKeys(story)) : [...drop];
    await Promise.all(old.map((key) => answer(store.delete(key))));
    await Promise.all(put.map((each) => answer(store.put(each))));
    return true;
  });
}

/**
 * Whether what a page left as it closed goes on from what is there. The same page can have written
 * that too, a moment before.
 */
function isFirst({ from, put }: Changes, there: Head | null): boolean {
  if ((there?.mark ?? null) === from) return true;
  const head = headIn(put.find(({ id, story }) => id === headOf(story)));
  return head !== null && head.writer === there?.writer && head.savedAt >= there.savedAt;
}

/** Puts into the database what pages left in the simpler store when they closed. */
async function saveLastUndo(): Promise<void> {
  for (const key of lastUndos()) {
    // One that is damaged goes, and hides none of the others.
    const text = localStorage.getItem(key);
    const changes = lastChanges(key);
    try {
      // One page after another, since two can have had the same story.
      // oxlint-disable-next-line eslint/no-await-in-loop
      if (changes) await make(changes, (there) => isFirst(changes, there));
      // The page that left it can be open still, and have left more in the meantime.
      if (localStorage.getItem(key) === text) localStorage.removeItem(key);
    } catch {
      // The browser has no room for it now. It waits where it is.
    }
  }
}

function lastChanges(key: string): Changes | null {
  try {
    const changes = parsed(localStorage.getItem(key));
    return isChanges(changes) ? changes : null;
  } catch {
    return null;
  }
}

const lastUndos = () => Object.keys(localStorage).filter((key) => key.startsWith(LAST_UNDO));

/** Reads what is there, or throws when any of it is missing or not as it was. */
function readRows(
  story: string,
  rows: readonly Row[],
): { readonly head: Head; readonly steps: Steps } | null {
  const byId = new Map(rows.map((each) => [each.id, each]));
  const head = headIn(byId.get(headOf(story)));
  const shapes = [SHAPE, FIFTH_SHAPE, FOURTH_SHAPE, THIRD_SHAPE, SECOND_SHAPE, FIRST_SHAPE];
  if (!head || !shapes.includes(head.shape)) return null;
  const read = (number: number): unknown => {
    const found = byId.get(stepOf(story, number));
    if (!found || sumOf(found.text) !== found.sum) throw new Error("A step is missing");
    return parsed(found.text);
  };
  // The sum shows that this is the text of a story of this shape, which was written here.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const stories: [Story, ...Story[]] = [read(0) as Story];
  const entries: (readonly string[])[] = [];
  for (let i = 1; i <= head.last; i++) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above
    const step = read(i) as { readonly patch: Patch | null; readonly entries: readonly string[] };
    const before = stories[i - 1];
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above
    stories.push((step.patch ? patched(before, step.patch) : { ...before }) as Story);
    entries.push(step.entries);
  }
  if (!(head.at in stories)) throw new Error("No such version");
  if (head.shape === SHAPE) return { head, steps: { stories, at: head.at, entries } };
  /* oxlint-disable typescript/no-unsafe-type-assertion -- as the shape says */
  const now =
    head.shape === FIRST_SHAPE
      ? fromFirstShape(stories as unknown as readonly OldStories[1][])
      : head.shape === SECOND_SHAPE
        ? fromSecondShape(stories as unknown as readonly OldStories[2][])
        : head.shape === THIRD_SHAPE
          ? fromThirdShape(stories as unknown as readonly OldStories[3][])
          : head.shape === FOURTH_SHAPE
            ? fromFourthShape(stories as unknown as readonly OldStories[4][])
            : fromFifthShape(stories as unknown as readonly OldStories[5][]);
  /* oxlint-enable typescript/no-unsafe-type-assertion */
  return { head, steps: { stories: now, at: head.at, entries } };
}

/**
 * Fits it to the story as its copy gives it, or gives null when it belongs to another state of it.
 * The page can have closed with the copy written and the steps not. The copy says which of those
 * that are there it goes on from. What came after that is one step, to a version that equals the
 * opened story. What could be redone from there no longer is what followed then.
 */
function fitted(
  head: Head,
  { stories, at, entries }: Steps,
  copy: Copy,
  opened: Story,
): { readonly steps: Steps; readonly kept: KeptSteps } | null {
  const isOfCopy = head.mark === copy.mark;
  const follows = copy.follows?.mark === head.mark ? copy.follows : null;
  const isRelated = isOfCopy || follows || head.writer === copy.writer;
  if (!isRelated && head.mark !== copy.before) return null;
  const kept = { stories, at, entries, mark: head.mark, isOld: head.shape !== SHAPE };
  const from = isOfCopy ? at : (follows?.from ?? placeOf(copy, stories, opened) ?? at);
  if (!(from in stories)) return null;
  const last = diff(stories[from], opened);
  // The story can have been the same more than once, so the words alone don't tell where it is.
  const isThere = isOfCopy || !follows?.more;
  // A copy that was read can have its scenes in another order, which means nothing.
  if (isThere && (last === null || writeStory(stories[from]) === writeStory(opened))) {
    const end = isOfCopy ? stories.length : (follows?.last ?? stories.length) + 1;
    const steps = { stories: stories.slice(0, end), at: from, entries: entries.slice(0, end - 1) };
    return { steps, kept };
  }
  // It shares what is the same with the version before it, or all of it would seem to have changed.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- it equals the opened story
  const now = (last ? patched(stories[from], last) : { ...stories[from] }) as Story;
  const steps = {
    stories: [...stories.slice(0, from + 1), now],
    at: from + 1,
    entries: [...entries.slice(0, from), []],
  };
  return { steps, kept };
}

/**
 * Where the opened story is among those that are there, or null when it isn't. This is for a copy
 * that was made while others were still being written, and so can't say what it goes on from. It
 * says how many steps came before. The oldest of them can have gone when there was no room.
 */
function placeOf({ steps, at }: Copy, stories: readonly Story[], opened: Story): number | null {
  if (steps === undefined || at === undefined) return null;
  const text = writeStory(opened);
  const places = [at, at - (steps - (stories.length - 1))];
  const found = places.find((place) => place in stories && writeStory(stories[place]) === text);
  return found ?? null;
}

function row(story: string, id: string, value: unknown): Row {
  const text = JSON.stringify(value);
  return { id, story, text, sum: sumOf(text) };
}

/** A number that is almost surely another one when the text is another one. */
function sumOf(text: string): number {
  let sum = 2166136261;
  for (let i = 0; i < text.length; i++) sum = Math.imul(sum ^ text.charCodeAt(i), 16777619);
  return sum >>> 0;
}

const parsed = (text: string | null): unknown => JSON.parse(text ?? "null");

function parsedRows(text: string | null): readonly Row[] {
  const rows = parsed(text);
  return Array.isArray(rows) ? rows.filter(isRow) : [];
}

function headIn(value: unknown): Head | null {
  if (!isRow(value) || sumOf(value.text) !== value.sum) return null;
  // The sum shows that it is what was written here.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return parsed(value.text) as Head;
}

function isRow(value: unknown): value is Row {
  return (
    isRecord(value) &&
    ["id", "story", "text"].every((name) => typeof value[name] === "string") &&
    typeof value.sum === "number"
  );
}

function isChanges(value: unknown): value is Changes {
  return (
    isRecord(value) &&
    typeof value.story === "string" &&
    (value.from === null || typeof value.from === "string") &&
    typeof value.isWhole === "boolean" &&
    Array.isArray(value.drop) &&
    Array.isArray(value.put) &&
    value.put.every(isRow)
  );
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}
