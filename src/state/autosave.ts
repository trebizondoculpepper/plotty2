import { newId } from "../model/id.ts";
import { withUtilityTags } from "../model/utilityTags.ts";
import { newStory, renameStory, type Story } from "../model/story.ts";
import { freeTitle, storyTitle } from "../model/titles.ts";
import {
  dropTabOriginals,
  dropLastMoment,
  dropTabCopy,
  isFull,
  isReplaced,
  keepCopy,
  keepInPlace,
  keepLastMoment,
  keepLeftOut,
  keepTab,
  keepTabCopy,
  keepWhatFits,
  noteDownload,
  readCopies,
  readTab,
  readTabCopy,
  readTabOriginals,
  setTabCopyAside,
  type Copy,
} from "../storage/copies.ts";
import {
  keepChoice,
  keepList,
  keepSwitch,
  readChoice,
  readList,
  readSwitch,
} from "../storage/device.ts";
import { isSavedVersion, type SavedVersion } from "../storage/copy.ts";
import {
  isSame,
  keepSafetyCopy,
  keepVersion,
  lastVersion,
  lastVersions,
  versionTimes,
  versionsIn,
  versionWith,
  deleteVersion,
  type Version,
} from "../storage/versions.ts";
import { deleteStories } from "../storage/deleteStories.ts";
import {
  markEmptied,
  putInTrash,
  readTrash,
  takeFromTrash,
  trashedAs,
  type Trashed,
} from "../storage/trash.ts";
import { keepSnapshot, snapshotsIn, snapshotWith } from "../storage/snapshots.ts";
import { bringIn, type Skipped } from "../storage/olderCopies.ts";
import {
  keepScreen,
  keepTabScreen,
  readScreen,
  readTabScreen,
  UNTURNED,
  type Screen,
  type Turns,
} from "../storage/screens.ts";
import type { Entry, Save } from "../storage/saves.ts";
import { readStory, type Mistake } from "../storage/readStory.ts";
import { writeStory } from "../storage/writeStory.ts";
import {
  deleteUndo,
  followsFrom,
  tidyUndo,
  undoMarks,
  dropLastUndo,
  dropTabUndo,
  dropUndo,
  keepLastUndo,
  keepTabUndo,
  keepUndo,
  readUndo,
  type KeptSteps,
  type Steps,
} from "../storage/undo.ts";
import { changeStory, newHistory, ofThisBook, restoredHistory, type History } from "./history.ts";
import { Pages } from "./pages.ts";
import {
  bookOf,
  latestFirst,
  type Book,
  type Earlier,
  type Renaming,
  type Replacing,
  type Restored,
  type TrashedBook,
} from "./shelf.ts";
import { detailsOf } from "../reports/details.ts";
import type { Details } from "../storage/saves.ts";
import { asking, type Try } from "./asking.ts";
import { cleanAttempt, type Asked } from "../storage/attempts.ts";
import { SaveLog } from "./saveLog.ts";
import { entriesOf, keepEntries } from "./stepEntries.ts";

/** Where copies are kept: in this browser, only as long as this tab is open, or nowhere. */
export const PLACES = ["browser", "tab", "off"] as const;
export type AutosavePlace = (typeof PLACES)[number];

interface Refusal {
  readonly isFull: boolean;
  readonly at: number;
}

function refusal(error: unknown): Refusal {
  return { isFull: isFull(error), at: Date.now() };
}

/** Requests that the browser downloads the story. A page can't know what became of one. */
interface Downloads {
  /** When the last one was, or null if there was none, as far as that is known. */
  readonly at: number | null | "unknown";
  /** When the browser couldn't make the file, if that was after the last one that it could. */
  readonly failedAt: number | null;
}

export interface AutosaveState {
  readonly place: AutosavePlace;
  /** When the last copy was kept, or null before the first. */
  readonly savedAt: number | null;
  /** The browser refused the last copy: why, and since when. */
  readonly failed: Refusal | null;
  /** The ids of the pictures that the last copy lacks, because the browser has no room for them. */
  readonly leftOut: readonly string[];
  /** How many of the oldest steps can't be undone any more once the page closes. */
  readonly unkept: number;
  /** How often steps went that were kept until then. Each time is news. */
  readonly trims: number;
  /** The browser refused the last earlier state: why, and since when. The story itself is kept. */
  readonly noSnapshot: Refusal | null;
  /** How often this page has saved the story in full. */
  readonly saves: number;
  /** The story has changed since the last copy. */
  readonly isPending: boolean;
  /** A copy is in the browser, and the author hasn't been told yet that copies are kept. */
  readonly isNews: boolean;
  /** The name of the file that holds the story as it is now, or null if no file does. */
  readonly inFile: string | null;
  readonly downloads: Downloads;
  /** The last version that the author saved, or null before the first. */
  readonly version: SavedVersion | null;
  /** The copies were deleted, and none was made since. */
  readonly isDeleted: boolean;
  /** Another tab moved the story to Trash, or deleted it for good there. Nothing is kept then. */
  readonly gone: "trash" | "deleted" | null;
}

/** What came of saving a version. */
export type VersionOutcome =
  | {
      /** "same" when nothing had changed since the last one, so that is still the last. */
      readonly how: "saved" | "same";
      readonly at: number;
      readonly isFirst: boolean;
    }
  | { readonly how: "failed"; readonly isFull: boolean; readonly details: Details };

/**
 * Whether some of the story is only in this page: in no copy, no version and no file. That can be a
 * picture that the copy lacks.
 */
export const isUnsaved = ({ isPending, isDeleted, inFile, leftOut, version }: AutosaveState) =>
  (isPending || isDeleted || leftOut.length > 0) && inFile === null && version?.isNow !== true;

/** A copy that couldn't be opened, or not all of it. */
export interface CopyProblem {
  /** The title of its story. */
  readonly name: string;
  /** Where the copy still is, as it was, or null if the next change takes its place. */
  readonly stays: "browser" | "tab" | null;
  /**
   * Why nothing of it opened, or else what isn't as it was. Null when nothing is wrong with it, but
   * the browser has no room for it beside the others.
   */
  readonly why: string | readonly Mistake[] | null;
}

/** What can be undone and redone in a story that opens. The story in it is the one to go on with. */
export interface OpenedSteps {
  readonly history: History;
  /** What the browser has of it. */
  readonly kept: KeptSteps | null;
  /** How many steps were there when its copy was kept, and are gone. */
  readonly lost: number;
  /** What the author last saved of it. */
  readonly version?: Own["version"];
}

interface DidOptions {
  readonly at?: number;
  readonly isDone?: boolean;
  /** For what failed. */
  readonly details?: Details;
}

/** How far the author has turned the wheel of the story that is open. Each story has its own. */
export interface TurnsStore {
  readonly subscribe: (listener: () => void) => () => void;
  readonly get: () => Turns;
  readonly set: (turns: Turns) => void;
}

type Past = Pick<History, "past" | "story" | "future">;

export interface OpenedStory {
  readonly story: Story;
  readonly steps: OpenedSteps;
  readonly autosave: Autosave;
  /** What is wrong with copies that couldn't be opened as they were. */
  readonly problems: readonly CopyProblem[];
  /** What the author last looked at in this story, or null if that isn't known. */
  readonly screen: Screen | null;
  /** The browser had no story, so this is a blank one. */
  readonly isNew: boolean;
}

/** A copy of the browser is left alone. That of this tab would be replaced, so it is set aside. */
function staysIn(copy: Copy, ofTab: Copy | null): CopyProblem["stays"] {
  if (copy !== ofTab) return "browser";
  return setTabCopyAside(copy) ? "tab" : null;
}

const nameOf = (copy: Copy) => storyTitle(copy);

/** Those that the author hasn't been told about. Each is told once. */
function newlySkipped(skipped: readonly Skipped[]): readonly Skipped[] {
  const told = readList("skipped-copies");
  const left = skipped.filter(({ copy }) => !told.includes(copy.mark));
  if (left.length > 0) keepList("skipped-copies", [...told, ...left.map(({ copy }) => copy.mark)]);
  return left;
}

/** How long after the last change a copy is kept, in milliseconds. */
const PAUSE = 1200;

/** An earlier state is kept after so much time of changing the story, in milliseconds. */
const SNAPSHOT_AFTER = 5 * 60_000;
/** A longer pause between two changes isn't counted. */
const IDLE = 2 * 60_000;

/** Opens the story that this tab had last, or else the newest one, or else a blank one. */
export async function openStory(): Promise<OpenedStory> {
  let copies: readonly Copy[] = [];
  let failed: Refusal | null = null;
  let trash: ReadonlyMap<string, Trashed> = new Map<string, Trashed>();
  // Before the copies are read, or another tab could have written both in between.
  const marks = await undoMarks().catch(() => null);
  let skipped: readonly Skipped[] = [];
  try {
    skipped = await bringIn();
    const all = await readCopies();
    // After them, since one that a page left in a hurry can go to Trash while they are read.
    trash = await readTrash();
    copies = all;
  } catch (error) {
    failed = refusal(error);
  }
  const own = readTab();
  const log = new SaveLog();
  const [first] = copies.filter(({ id }) => id === own);
  const ofTab = readTabCopy();
  if (!failed) {
    const known = [...copies, ...(ofTab ? [ofTab] : [])].map(({ id }) => id);
    void log.tidy(known);
    if (marks) void tidyUndo(marks, known).catch(() => undefined);
  }
  // A page that closed too early can have left something of them. What another one left since, and
  // that there is no room for yet, waits under the same id, and stays until it is a story of its own.
  const deleted = copies
    .filter(({ id, waiting }) => trash.get(id)?.isEmptied && !waiting)
    .map(({ id }) => id);
  if (deleted.length > 0) void deleteStories(deleted).catch(() => undefined);
  const left = newlySkipped(skipped.filter(({ copy }) => !trash.has(copy.id)));
  const candidates = [ofTab, first, ...copies.filter((copy) => copy !== first)].filter(
    // What only this tab has stays open in it, and the author is told that the story is in Trash.
    (copy) => copy && (copy === ofTab || !trash.has(copy.id)),
  );
  const problems: CopyProblem[] = left.map(({ copy, why }) => ({
    name: nameOf(copy),
    stays: "browser",
    why,
  }));
  for (const copy of candidates) {
    if (!copy) continue;
    const name = nameOf(copy);
    const isOfTab = copy === ofTab || copy === first;
    const screen = (isOfTab ? readTabScreen() : null) ?? readScreen(copy.id);
    const read = readStory(copy.file, copy.images);
    if (!read.ok) {
      const isSaid = skipped.some(({ copy: { mark } }) => mark === copy.mark);
      if (!isSaid) problems.push({ name, stays: staysIn(copy, ofTab), why: read.message });
      continue;
    }
    if (read.mistakes.length === 0) {
      // One that waits is in the browser too, but in a place where pictures have no future.
      const isSafe = copy !== ofTab && !copy.waiting;
      // oxlint-disable-next-line eslint/no-await-in-loop -- only for the one that opens
      const steps = await stepsOf(copy, read.story, copy === ofTab);
      const { story } = steps.history;
      const turns = screen?.turns;
      const autosave = new Autosave(story, copy, { failed, isSafe, log, steps, turns });
      if (trash.has(copy.id)) void autosave.checkTrash();
      return {
        story,
        steps,
        autosave,
        problems,
        screen,
        isNew: false,
      };
    }
    problems.push({ name, stays: staysIn(copy, ofTab), why: read.mistakes });
    // What was done before belongs to the whole story, and this isn't all of it.
    const steps = { ...noSteps(read.story), lost: copy.steps ?? 0 };
    return {
      story: read.story,
      steps,
      autosave: new Autosave(read.story, null, { failed, log, steps, turns: screen?.turns }),
      problems,
      screen,
      isNew: false,
    };
  }
  const story = withUtilityTags(newStory());
  const autosave = new Autosave(story, null, { failed, isBlank: true, log });
  const steps = noSteps(story);
  return {
    story,
    steps,
    autosave,
    problems,
    screen: null,
    isNew: problems.length === 0 && skipped.length === 0,
  };
}

const noSteps = (story: Story): OpenedSteps => ({
  history: newHistory(story),
  kept: null,
  lost: 0,
});

/** Finds what could be undone in a story that was read from this copy. */
async function stepsOf(copy: Copy, story: Story, isOfTab: boolean): Promise<OpenedSteps> {
  const found = await readUndo(copy, story, isOfTab);
  const expected = copy.steps ?? 0;
  if (!found) {
    const version = await versionIn(copy, [story], 0);
    return { ...noSteps(story), lost: expected, version };
  }
  const { stories, at, entries } = found.steps;
  entries.forEach((ids, i) => keepEntries(stories[i], ids));
  const lost = Math.max(0, expected - (stories.length - 1));
  const version = await versionIn(copy, stories, at);
  return { history: restoredHistory(stories, at), kept: found.kept, lost, version };
}

/** What a copy says of the last version, for the story in it. */
function saidOf(copy: Copy | null, story: Story): Own["version"] {
  const said = isSavedVersion(copy?.version) ? copy.version : null;
  return said && { at: said.at, story: said.isNow ? story : null };
}

/** The same version in the words of today, since an older Plotty can have saved it. */
function asWrittenNow({ file, images }: Version): Pick<Version, "file" | "images"> | null {
  const read = readStory(file, images);
  return read.ok ? { file: writeStory(read.story, true), images: imagesOf(read.story) } : null;
}

/**
 * The last version that was saved of a story that opens, and which of these it is. What the browser
 * really has counts. The copy can be from before it, when the page closed at that moment.
 */
async function versionIn(
  copy: Copy,
  stories: readonly Story[],
  at: number,
): Promise<Own["version"]> {
  const last = await lastVersion(copy.id).catch(() => "unknown" as const);
  if (last === "unknown") return saidOf(copy, stories[at]);
  if (!last) return null;
  // Another Plotty can have written the same story in other words.
  if (copy.version?.at === last.savedAt && copy.version.isNow)
    return { at: last.savedAt, story: stories[at] };
  const now = asWrittenNow(last);
  const isIt = (story: Story | undefined) => {
    if (!story) return false;
    const written = { file: writeStory(story, true), images: imagesOf(story) };
    return isSame(last, written) || (now !== null && isSame(now, written));
  };
  const story = [stories[at], stories[at + (copy.version?.away ?? 0)]].find(isIt) ?? null;
  return { at: last.savedAt, story };
}

interface Beginning {
  readonly log: SaveLog;
  readonly failed: Refusal | null;
  readonly isBlank?: boolean;
  /** The browser itself keeps the story, and not only this tab. */
  readonly isSafe?: boolean;
  readonly steps?: OpenedSteps;
  readonly turns?: Turns;
}

/** All versions are kept, or those from this one on, or none. */
type KeptFrom = Story | "all" | "none";

/** What belongs to one story, from when it opens until another takes its place. */
interface Own {
  /** Of its copy. */
  id: string;
  /** The mark of the copy that the next one takes the place of. */
  base: string | null;
  /** The copy of an older version that it came from. */
  readonly from: Copy["from"];
  /** What the author last saved as a file or loaded from one. */
  filed: { readonly story: Story; readonly name: string } | null;
  downloads: Downloads;
  /** The last version that the author saved. The story is null when it has changed since. */
  version: { readonly at: number; readonly story: Story | null } | null;
  /** The mark of the copy in the browser that the story goes on from, also while a tab keeps it. */
  inBrowser: string | null;
  /** The page that left the copy waiting, until the database has it. */
  waitsFor: string | null;
  /** What the browser or the tab has of its undo. */
  steps: KeptSteps | null;
  /** The browser refused to add to that, so all of it is written again. */
  isRefused: boolean;
  /** The oldest version that there was room for, or null as long as there is room for all. */
  oldest: Story | null;
  /** The oldest version that is kept now, and the one that was when the author was told last. */
  keptFrom: KeptFrom;
  toldFrom: KeptFrom;
  /** How many of the oldest steps aren't kept. */
  unkept: number;
  /** When the author last changed it here, or when it opened. */
  changedAt: number;
  /** When that was while the page was open, or null before the first change. */
  editedAt: number | null;
  /** How long the author has been changing it since the last earlier state was kept. */
  active: number;
  /** What the last copy that was asked for has, whether it is made yet or not. */
  asked: Past | null;
  /** It is in Trash, or was deleted for good there. */
  gone: AutosaveState["gone"];
  /** This page moved it to Trash and keeps nothing more of it, also not in the tab. */
  isMoved: boolean;
  /** It is on its way back from there, and still counts as gone. */
  comesBack: Promise<Restored> | null;
  turns: Turns;
}

/** Where a story comes from that takes the place of another. */
interface Origin {
  /** The name of the file that holds it. */
  readonly file?: string;
  /** The copy that it was opened from, and that goes on being its own. */
  readonly copy?: Copy;
  /** What `stepsBefore` found for that copy. */
  readonly steps?: OpenedSteps;
  /** It has nothing in it yet, not even a name. */
  readonly isBlank?: boolean;
  /** It is made here just now, so there can be no file of it. */
  readonly isBegun?: boolean;
}

/** Gives the story that is open another title. */
interface TitleChange {
  readonly rename: (title: string) => void;
  /** Undoes that, with what it did to Undo and Redo, unless something else was done since. */
  readonly takeBack: () => void;
}

const NO_DOWNLOAD: Downloads = { at: null, failedAt: null };

/** Keeps copies of the story by itself. */
export class Autosave {
  private state: AutosaveState;
  private readonly listeners = new Set<() => void>();
  /** When the last copy was made. */
  private latest = 0;
  private readonly log: SaveLog;
  private deeds = 0;
  private readonly writer = newId([]);
  private written = 0;
  private own: Own;
  /** Where a story took the place of another, both of them. Undo and redo come back to these. */
  private readonly openedAs = new WeakMap<Story, Own>();
  /** Blank stories to which nothing has happened, which aren't worth a copy. */
  private readonly blanks = new WeakSet<Story>();
  private story: Story;
  /** The story with what can be undone and redone. */
  private history: Past;
  /** What that was when it was kept last. */
  private keptHistory: Past;
  private screen: Omit<Screen, "turns"> | null = null;
  /** The story as it was kept last, or as it was opened. */
  private kept: Story | null;
  /** The story as the browser itself keeps it, which closing this tab leaves alone. */
  private safe: Story | null;
  /** The copy in the browser lacks pictures, wherever copies are kept now. */
  private lacksPictures = false;
  /** What this page last said about the notice. The browser may have refused to keep that. */
  private isTold: boolean | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** The page may be closing, and what wasn't kept by then waits in the simpler store. */
  private isLeft = false;
  /** Each page tells the others which copy it has just written. */
  private readonly pages: Pages;
  /** Gives the story that is open another title, for another page. */
  private renameOpen: TitleChange | null = null;
  /** Tells the author that a story went on in two tabs, and is two stories now. */
  private tellApart: ((title: string) => void) | null = null;
  /** Stories that only Undo or Redo leads to, whose last changes are nowhere else. */
  private readonly behind = new Map<Own, Story>();
  /** How often those were forgotten. */
  private forgotten = 0;
  /** The copies that another page has written since, by their ids. They can lack any picture. */
  private readonly replaced = new Set<string>();
  /** Has the step that could still go on written down. */
  private settle: () => void = () => {};
  /** One copy is written after another. */
  private queue: Promise<void> = Promise.resolve();

  constructor(
    story: Story,
    origin: Copy | null,
    {
      failed,
      log,
      isBlank = false,
      isSafe = isBlank,
      steps = noSteps(story),
      turns = UNTURNED,
    }: Beginning,
  ) {
    this.log = log;
    this.story = story;
    this.kept = story;
    this.history = steps.history;
    this.keptHistory = steps.history;
    this.own = { ...ownFrom(story, origin, steps), turns };
    if (isBlank) this.own.downloads = NO_DOWNLOAD;
    this.pages = new Pages(this.writer, {
      onWritten: (id) => this.replaced.add(id),
      onTrashed: () => void this.checkTrash(),
      holds: (id) =>
        id === this.own.id &&
        this.own.gone === null &&
        this.state.place === "browser" &&
        !!this.renameOpen,
      rename: this.renameThis,
    });
    if (isBlank) this.blanks.add(story);
    this.safe = isSafe ? story : null;
    const state = {
      place: readChoice("autosave", PLACES, "browser"),
      savedAt: origin?.savedAt ?? null,
      failed,
      leftOut: [],
      unkept: 0,
      trims: 0,
      noSnapshot: null,
      saves: 0,
      isPending: false,
      inFile: origin?.inFile ?? null,
      downloads: this.own.downloads,
      version: versionNow(this.own, story),
      isDeleted: false,
      gone: null,
    };
    this.state = { ...state, isNews: isNews(state) };
    if (origin) {
      keepTab(origin.id);
      this.remember(origin, isSafe ? "browser" : "tab");
      this.noteLost(origin.mark, steps);
    } else {
      // Recovered from a damaged copy, which isn't its own.
      this.noteLost(this.own.id, steps);
    }
  }

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getState = () => this.state;

  /** The story that the state is about. */
  readonly storyNow = () => this.story;

  /** `settle` is called before each copy, so that its steps go with what History says about them. */
  readonly settleFirst = (settle: () => void) => {
    this.settle = settle;
  };

  /** Tells it how the story is now. */
  readonly follow = (story: Story, history: Past = newHistory(story)) => {
    const own = this.openedAs.get(story) ?? this.own;
    if (own !== this.own) this.leaveBehind();
    this.behind.delete(own);
    // Undo or Redo leads to another story, and this one may not be saved yet.
    if (own !== this.own && this.hasNews() && this.state.place !== "off") void this.save();
    this.history = history;
    if (story === this.story) return;
    if (own === this.own) noteEdit(own, Date.now());
    this.story = story;
    // What was said about the other story is no news about this one.
    const noSnapshot = own === this.own ? this.state.noSnapshot : null;
    this.own = own;
    this.keepScreen();
    this.lookAtFile();
    this.set({ unkept: this.own.unkept, noSnapshot, gone: own.gone });
    this.stopWaiting();
    this.saveSoon();
  };

  /** Tells it what the author looks at now, for when the story opens again. */
  readonly look = (screen: Omit<Screen, "turns">) => {
    this.screen = screen;
    this.keepScreen();
  };

  /** They go with the screen, and are no change of the story. */
  readonly turns: TurnsStore = {
    subscribe: this.subscribe,
    get: () => this.own.turns,
    set: (turns) => {
      this.own.turns = turns;
      this.keepScreen();
      for (const listener of this.listeners) listener();
    },
  };

  /** What the author last looked at in a story that has a copy. */
  readonly screenOf = ({ id }: Copy) => readScreen(id);

  /** Keeps what there is at once, because the page may be about to close. */
  readonly hurry = () => {
    if (this.own.gone !== null) return;
    if (this.state.place === "off" || !(this.hasNews() || this.own.isRefused)) return;
    if (this.state.place === "browser") this.leave();
    void this.save();
  };

  /** Whether closing the page would lose something. */
  readonly wouldLose = () => {
    const { story, state } = this;
    const isKept = state.place === "browser" && !state.failed && !this.lacksPictures;
    if (isKept && state.gone === null && !this.hasNewPictures()) return false;
    // A version that the author saved is in the browser, wherever the copies are.
    if (state.version?.isNow) return false;
    return story !== this.safe && !this.isUntouched() && state.inFile === null;
  };

  /** The author has saved a story as a file. */
  readonly inFile = (story: Story, name: string) => {
    this.note("download", "saved");
    this.own.filed = { story, name };
    this.own.downloads = { at: Date.now(), failedAt: null };
    this.lookAtFile();
    // The copy says so too, for when the page opens again.
    if (this.state.place !== "off" && !this.isUntouched()) void this.save();
  };

  /** The browser couldn't make a file of the story. */
  readonly notInFile = (details: Details) => {
    this.note("download", "refused", { details });
    this.own.downloads = { ...this.own.downloads, failedAt: Date.now() };
    this.lookAtFile();
  };

  /**
   * Something was done to this story, or failed. The words name things by their titles alone. Gives
   * the id of what was written down.
   */
  readonly did = (words: string, { at = Date.now(), isDone = true, details }: DidOptions = {}) => {
    this.deeds += 1;
    const id = `${this.writer}-did-${this.deeds}`;
    this.log.add(
      { id, story: this.own.id, at, words, isDone, ...(details && { details }) },
      this.state.place,
    );
    return id;
  };

  /**
   * For a request to a service about this story. It is written down for this one, also when it ends
   * while another is open.
   */
  readonly asking = (asked: Asked): Try => {
    const { own } = this;
    return asking(asked, (attempt) => {
      this.deeds += 1;
      const id = `${this.writer}-asked-${this.deeds}`;
      this.log.add(cleanAttempt({ ...attempt, id, story: own.id }), this.state.place);
      // History can be open, and nothing of the story changed.
      this.state = { ...this.state };
      for (const listener of this.listeners) listener();
    });
  };

  /** What was written down with this id was undone, or is done again. */
  readonly didUndo = (id: string, isUndone: boolean) => this.log.mark(this.own.id, id, isUndone);

  /** What happened to this story, the newest first. */
  readonly entries = (): Promise<readonly Entry[]> => this.log.of(this.own.id);

  /**
   * Keeps the story as it is now as a version of its own, in the browser wherever copies are kept,
   * since the author asks for it. Only what is really there counts as saved.
   */
  readonly saveVersion = async (): Promise<VersionOutcome> => {
    this.settle();
    const { story, own } = this;
    try {
      // The story needs its place in the browser first, and can get another one there.
      await this.keepInBrowser(story, own);
      const { version, isNew, isFirst } = await keepVersion({
        story: own.id,
        title: story.title,
        savedAt: Date.now(),
        file: writeStory(story, true),
        images: imagesOf(story),
      });
      own.version = { at: version.savedAt, story };
      if (isNew) this.note("version", "saved", { own });
      this.lookAtFile();
      // The copy says so too, for when the page opens again.
      if (this.state.place !== "browser") await this.keepInBrowser(story, own).catch(() => null);
      if (this.state.place !== "off" && own === this.own) {
        const saving = this.save();
        // What the tab has would open first. It is older than the version, or lacks pictures of it.
        if (this.state.place === "tab") {
          await saving;
          if (this.state.failed || this.state.leftOut.length > 0) this.dropOfTab(own);
        }
      }
      return { how: isNew ? "saved" : "same", at: version.savedAt, isFirst };
    } catch (error) {
      const full = isFull(error);
      const reason = full ? "browser-full" : "browser-refused";
      const details = detailsOf({ operation: "save a version", reason });
      this.note("version", full ? "full" : "refused", { own, details });
      return { how: "failed", isFull: full, details };
    }
  };

  /** Whether the story is blank, and nothing has happened to it. */
  readonly isUntouched = () => this.blanks.has(this.story);

  /**
   * The copies of other stories in this browser, the newest first. `onFailed` is called when the
   * browser doesn't give all of them.
   */
  readonly otherCopies = async (onFailed?: () => void): Promise<readonly Copy[]> => {
    const { copies, trash } = await this.allCopies(onFailed);
    return copies.filter(({ id }) => id !== this.own.id && !trash.has(id));
  };

  /** All stories in this browser, also those in Trash. None when it isn't known which are there. */
  private async allCopies(onFailed: () => void = () => {}): Promise<{
    readonly copies: readonly Copy[];
    readonly trash: ReadonlyMap<string, Trashed>;
  }> {
    const none = () => {
      onFailed();
      return [];
    };
    const kept = await readCopies().catch(none);
    const versions = await lastVersions(kept.map(({ id }) => id)).catch(none);
    // After the copies, as when the page opens.
    const trash = await readTrash().catch(() => null);
    if (!trash) return { copies: none(), trash: new Map<string, Trashed>() };
    const copies = [...readTabOriginals(), ...kept, ...versions].sort(
      (a, b) => b.savedAt - a.savedAt,
    );
    return { copies, trash };
  }

  /** All stories in this browser with the one that is open, the one that changed last first. */
  readonly shelf = async (): Promise<{
    readonly books: readonly Book[];
    readonly isWhole: boolean;
  }> => {
    let isWhole = true;
    const others = await this.otherCopies(() => {
      isWhole = false;
    });
    const times = await versionTimes().catch(() => new Map<string, number>());
    const { story, state, own } = this;
    const at = times.get(own.id);
    const isSaved = state.version?.isNow === true && state.version.at === at;
    const open = {
      ...{ id: own.id, title: story.title, isOpen: true, isOnlyHere: this.wouldLose() },
      changedAt: (this.hasNews() ? null : state.savedAt) ?? own.changedAt,
      saved: at === undefined ? null : { at, isNow: isSaved },
    };
    const books = others.map((copy) => bookOf(copy, times));
    const isThere = !this.isUntouched() && own.gone === null;
    return { books: latestFirst(isThere ? [open, ...books] : books), isWhole };
  };

  private readonly isInPlace = () => this.state.place === "browser";

  /** The newest copy of another story by now, or null when it is gone. */
  readonly copyOf = async (id: string): Promise<Copy | null> => {
    // It can be a story that was open here, whose last changes are on their way.
    await this.queue;
    return (await this.otherCopies()).find((copy) => copy.id === id) ?? null;
  };

  /** The earlier states of a story, the newest first. `isWhole` is false when some can't be read. */
  readonly earlier = async (
    id: string,
  ): Promise<{ readonly all: readonly Earlier[]; readonly isWhole: boolean }> => {
    const [versions, snapshots] = await Promise.allSettled([versionsIn(id), snapshotsIn(id)]);
    const all: readonly Earlier[] = [
      ...(versions.status === "fulfilled" ? versions.value : []).map(({ key, at, isSafety }) => ({
        ...{ key, at },
        kind: isSafety ? ("before" as const) : ("saved" as const),
      })),
      ...(snapshots.status === "fulfilled" ? snapshots.value : []).map((each) => ({
        ...each,
        kind: "kept" as const,
      })),
    ];
    return {
      all: all.toSorted((a, b) => b.at - a.at),
      isWhole: [versions, snapshots].every(({ status }) => status === "fulfilled"),
    };
  };

  /** What is in one of them, or null when it is gone or can't be read. */
  readonly earlierState = ({ key, kind }: Earlier) =>
    (kind === "kept" ? snapshotWith(key) : versionWith(key)).catch(() => null);

  /**
   * Deletes a version that the author saved, for good. The last thing that the browser has of a story
   * stays, or the story would be gone.
   */
  readonly deleteEarlier = async (
    id: string,
    { key, at }: Earlier,
  ): Promise<"deleted" | "last" | "refused"> => {
    try {
      const hasCopy = (await readCopies()).some((copy) => copy.id === id);
      if (!(await deleteVersion(id, key, hasCopy))) return "last";
      const { own } = this;
      if (own.id === id && own.version?.at === at) {
        const last = await lastVersion(id);
        own.version = last && { at: last.savedAt, story: null };
        this.lookAtFile();
      }
      return "deleted";
    } catch {
      return "refused";
    }
  };

  /**
   * Keeps what there is before another story opens. Gives whether nothing would be lost by that,
   * which depends on the author when copies aren't kept in the browser.
   */
  readonly secure = async (): Promise<boolean> => {
    this.settle();
    if (this.state.place === "browser" && !this.isUntouched()) {
      if (this.hasNews() || this.state.failed || this.lacksPictures) await this.save();
      else await this.queue;
      // The author can go on while that is being saved.
      while (this.hasNews() && !this.state.failed && !this.state.gone && this.isInPlace()) {
        // oxlint-disable-next-line eslint/no-await-in-loop -- one after the other
        await this.save();
      }
    }
    return !this.wouldLose();
  };

  /** Keeps the story, and gives whether it is among the copies in the browser then. */
  readonly isInBrowser = async (): Promise<boolean> => {
    await this.secure();
    return this.state.place === "browser" && !this.state.failed;
  };

  /** The titles of the stories that only Undo or Redo leads to, and that would be lost. */
  readonly leftBehind = (): readonly string[] =>
    [...this.behind.values()].map((story) => storyTitle(story));

  /**
   * The titles of those of them that only Redo leads to. They would be lost when something takes the
   * place of the story that is open, which ends Redo.
   */
  readonly leftAhead = (): readonly string[] => {
    const before = new Set(this.history.past.map((story) => this.openedAs.get(story)));
    return [...this.behind].flatMap(([own, story]) => (before.has(own) ? [] : [storyTitle(story)]));
  };

  /** Undo and Redo don't lead there any more. */
  readonly forgetBehind = () => {
    this.forgotten += 1;
    this.behind.clear();
  };

  private leaveBehind(): void {
    const { place, failed } = this.state;
    const isKept = place === "browser" && !failed && !this.lacksPictures && this.own.gone === null;
    // What is still being saved turns out later.
    if (!isKept && this.wouldLose()) this.behind.set(this.own, this.story);
  }

  /** Another story took its place before the browser refused it, or some of its pictures. */
  private leftWithout(own: Own, story: Story): void {
    if (own.filed?.story !== story && own.version?.story !== story) this.behind.set(own, story);
  }

  /** `change` is used when another page gives the story that is open here another title. */
  readonly renameWith = (change: TitleChange) => {
    this.renameOpen = change;
    return () => {
      this.renameOpen = null;
    };
  };

  /** `tell` is called with the title when this page gets a copy of its own. */
  readonly whenApart = (tell: (title: string) => void) => {
    this.tellApart = tell;
    return () => {
      this.tellApart = null;
    };
  };

  /** Another page wrote the copy that this story goes on from, so it has one of its own now. */
  private apart(own: Own, kept: Copy, before: string | null): void {
    this.log.part(own.id, kept.id, before, this.state.place);
    own.id = kept.id;
    this.deeds += 1;
    const id = `${this.writer}-did-${this.deeds}`;
    const words = "The story changed in another tab too, and is a story of its own from here on.";
    this.log.add({ id, story: own.id, at: Date.now(), words, isDone: true }, this.state.place);
    this.tellApart?.(storyTitle(kept));
  }

  private readonly renameThis = async (id: string, title: string): Promise<boolean> => {
    if (id !== this.own.id || !this.renameOpen) return false;
    const was = this.story.title;
    this.renameOpen.rename(title);
    await this.save();
    if (!this.state.failed && this.own.id === id && this.kept?.title === title) return true;
    // Who asked is told that the title stays. What was changed meanwhile stays as well.
    if (this.own.id === id) this.renameOpen?.takeBack();
    if (this.own.id === id && this.story.title === title) this.renameOpen?.rename(was);
    return false;
  };

  /**
   * Gives a story in this browser another title. It stays the same story, with its versions and
   * with what can be undone. A page that has it open does this there.
   */
  readonly rename = async (id: string, title: string): Promise<Renaming> => {
    if (id === this.own.id && this.renameOpen) {
      if (this.state.place === "browser") {
        return (await this.renameThis(id, title)) ? "renamed" : "refused";
      }
      // Nothing is kept there by itself, so nothing can refuse it.
      this.renameOpen.rename(title);
      return "renamed";
    }
    const there = await this.pages.rename(id, title);
    if (there !== null) return there ? "renamed" : "refused";
    const copy = await this.copyOf(id);
    if (!copy) return "gone";
    if (copy.title === title) return "renamed";
    const read = readStory(copy.file, copy.images);
    if (!read.ok || read.mistakes.length > 0) return "damaged";
    const change = (now: Story) => renameStory(now, title);
    const came = await this.changeStored(
      copy,
      read.story,
      change,
      "The title of the story changed.",
    );
    return came === "done" ? "renamed" : came;
  };

  /**
   * Puts another story in the place of one in this browser that isn't open here, as a step that Undo
   * takes back. It does so only with a safety copy of exactly what it replaces. `copy` is what the
   * author decided about. If that has changed since, nothing is replaced. A page that has it open
   * loses nothing: its next change gets a copy of its own.
   */
  readonly replaceStored = async (copy: Copy, next: Story, words: string): Promise<Replacing> => {
    const read = readStory(copy.file, copy.images);
    if (!read.ok || read.mistakes.length > 0) return "damaged";
    try {
      await keepSafetyCopy(copy);
    } catch {
      return "no safety copy";
    }
    return this.changeStored(copy, read.story, () => next, words);
  };

  /**
   * Puts another story in the place of the one that is open, as a step that Undo takes back, after
   * keeping a safety copy of what is there. `id` is what the author decided about. `put` does it on
   * the page, and is called only when no other tab has gone on with the story. Where copies are kept
   * in the browser, that is looked at in the same moment as the new one is written there.
   */
  readonly replaceOpen = async (
    id: string,
    next: Story,
    put: () => void,
  ): Promise<Exclude<Replacing, "damaged">> => {
    await this.secure();
    const { story, own, history } = this;
    const isSame = () => story === this.story && own === this.own && own.id === id;
    const isElsewhere = async () =>
      (await this.lookInTrash(own)) ||
      (own.inBrowser !== null && (await isReplaced(own.id, own.inBrowser)));
    try {
      if (!isSame() || (await isElsewhere())) return "changed";
      await keepSafetyCopy(this.copy(story, own, history, this.now()));
    } catch {
      return "no safety copy";
    }
    const run = this.queue.then(async (): Promise<"done" | "changed"> => {
      if ((await isElsewhere()) || !isSame()) return "changed";
      if (this.isInPlace()) {
        const at = this.now();
        const whole = { ...newHistory(story), ...history };
        const after = changeStory(whole, () => next, at, true);
        const { inBrowser: _, ...copy } = this.copy(after.story, own, after, at);
        const kept = await keepInPlace(copy, own.inBrowser);
        if (!kept) return "changed";
        own.base = kept.mark;
        own.inBrowser = kept.mark;
        this.log.add(asSave(kept, "browser", "saved"), "browser");
        this.pages.written(own.id);
        // Another tab gave it a title meanwhile, and that is saved over this one next.
        if (!isSame()) return "changed";
      }
      put();
      return "done";
    });
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    const came = await run.catch(() => "refused" as const);
    // What can be undone goes with it.
    if (this.isInPlace() && this.hasNews()) await this.save();
    return came;
  };

  /** Changes a copy in the browser if it is still the one that was read. */
  private async changeStored(
    copy: Copy,
    story: Story,
    change: (story: Story) => Story,
    words: string,
  ): Promise<"done" | "changed" | "refused"> {
    // The browser has no room for what it has to keep already.
    if (copy.waiting) return "refused";
    const { id } = copy;
    try {
      const steps = await stepsOf(copy, story, false);
      const before = steps.history.story;
      const own = ownFrom(before, copy, steps);
      const at = this.now();
      const history = changeStory(steps.history, change, at, true);
      this.deeds += 1;
      const entry = `${this.writer}-did-${this.deeds}`;
      keepEntries(before, [entry]);
      const { inBrowser: _, ...next } = this.copy(history.story, own, history, at);
      const kept = await keepInPlace(next, own.base);
      if (!kept) return "changed";
      this.log.add({ id: entry, story: id, at, words, isDone: true }, "browser");
      this.log.add(asSave(kept, "browser", "saved"), "browser");
      // Without them the story is whole, and says so when it opens.
      await keepUndo(kept, this.stepsNow(own, history), own.steps).catch(() => null);
      this.pages.written(id);
      return "done";
    } catch {
      return "refused";
    }
  }

  /** A file was made of another story in this browser. */
  readonly copyInFile = async (copy: Copy, name: string): Promise<void> => {
    const at = Date.now();
    this.written += 1;
    const mark = `${this.writer}-${this.written}`;
    this.log.add(asSave({ id: copy.id, mark, savedAt: at }, "download", "saved"), "browser");
    await noteDownload(copy, { inFile: name, downloadedAt: at }).catch(() => undefined);
  };

  /** What could be undone in a story that is about to open from one of those. */
  readonly stepsBefore = async (copy: Copy, story: Story): Promise<OpenedSteps> => {
    // What this page still has to keep can be the same story.
    await this.queue;
    return stepsOf(copy, story, false);
  };

  /** Another story is about to take the place of this one, whose last copy stays. */
  readonly begin = (
    story: Story,
    { file, copy, isBlank = false, isBegun = isBlank, steps = noSteps(story) }: Origin = {},
  ) => {
    this.leaveBehind();
    if (this.hasNews() && this.state.place !== "off") void this.save();
    this.stopWaiting();
    const looked = copy ? this.screenOf(copy) : null;
    const turns = looked?.turns ?? UNTURNED;
    const own = { ...ownFrom(story, copy ?? null, steps), turns };
    if (file !== undefined) own.filed = { story, name: file };
    if (isBegun) own.downloads = NO_DOWNLOAD;
    this.openedAs.set(this.story, this.own);
    this.openedAs.set(story, own);
    // Redo comes back to this one after Undo went all the way to the other story.
    this.openedAs.set(steps.history.past.at(0) ?? story, own);
    this.own = own;
    this.story = story;
    this.history = steps.history;
    this.keptHistory = steps.history;
    this.lacksPictures = false;
    if (isBlank) this.blanks.add(story);
    if (copy) {
      this.remember(copy, copy.isOnlyVersion ? "version" : "browser");
      this.noteLost(copy.mark, steps);
    }
    const isKept = copy && !copy.isOnlyVersion;
    this.set({
      ...{ savedAt: isKept ? copy.savedAt : null, leftOut: [], unkept: 0 },
      ...{ noSnapshot: null, isDeleted: false, gone: null },
    });
    this.lookAtFile();
    const { place } = this.state;
    if (copy && (isKept ? place !== "tab" : place === "off")) {
      this.kept = story;
      this.safe = story;
      keepTab(copy.id);
      // The view can be the same one, and then nobody says so again.
      if (looked) this.screen = { view: looked.view, tag: looked.tag };
      this.keepScreen();
    } else if (isBlank) {
      this.kept = story;
    } else if (place !== "off") {
      void this.save();
    }
    this.set({});
  };

  readonly choosePlace = (place: AutosavePlace) => {
    keepChoice("autosave", place);
    this.stopWaiting();
    // The new place has nothing of it yet.
    this.own.steps = null;
    this.own.oldest = null;
    this.own.unkept = 0;
    const saves = place !== "off" && !this.isUntouched();
    // The copy that stays behind isn't all of it.
    if (!saves && this.lacksPictures) this.kept = null;
    // What failed before is over only when there is a copy in the new place.
    this.set({
      place,
      savedAt: null,
      noSnapshot: null,
      ...(!saves && { failed: null, leftOut: [], unkept: 0 }),
    });
    this.tell();
    if (saves) void this.save();
  };

  /** Tries again after a failure, and says whether all of it is kept now. */
  readonly retry = async (): Promise<boolean> => {
    this.own.oldest = null;
    await this.save();
    const { failed, leftOut, unkept, noSnapshot } = this.state;
    return !failed && leftOut.length === 0 && unkept === 0 && !noSnapshot;
  };

  /** The author knows that steps were lost. A new copy goes with those that are left. */
  readonly acceptLoss = () => {
    if (this.state.place !== "off" && !this.isUntouched()) void this.save();
  };

  /** Keeps a story that was recovered from a copy, so that it comes back and the copy doesn't. */
  readonly accept = () => {
    if (this.own.base === null && this.state.place !== "off" && !this.isUntouched())
      void this.save();
  };

  /** The author knows now that copies are kept. */
  readonly tell = () => {
    keepSwitch("autosave-told", true);
    this.isTold = true;
    this.set({ isNews: false });
  };

  /** Tells the author again, as soon as there is a copy. */
  readonly tellAgain = () => {
    keepSwitch("autosave-told", false);
    this.isTold = false;
    this.set({ isNews: true });
  };

  /** What is in Trash, what went there last first. `isWhole` is false when some can't be read. */
  readonly inTrash = async (): Promise<{
    readonly books: readonly TrashedBook[];
    readonly isWhole: boolean;
  }> => {
    let isWhole = true;
    const { copies, trash } = await this.allCopies(() => {
      isWhole = false;
    });
    const books = copies.flatMap(({ id, title }) => {
      const row = trash.get(id);
      return row && !row.isEmptied ? [{ id, title, at: row.at }] : [];
    });
    return { books: books.toSorted((a, b) => b.at - a.at), isWhole };
  };

  /**
   * Moves stories to Trash, all of them or none. They stay as they are in the browser, and what isn't
   * kept yet of the one that is open is kept first. Gives the ids of those that are there now, or null
   * when the browser can't keep all of them.
   */
  readonly moveToTrash = async (ids: readonly string[]): Promise<readonly string[] | null> => {
    this.settle();
    const { own } = this;
    const isOpen = ids.includes(own.id);
    try {
      const { story } = this;
      if (isOpen) {
        await this.keepInBrowser(this.story, own, this.history);
        // It can lack pictures that there is no room for. A file that has them doesn't bring them back.
        if (this.lacksPictures || this.wouldLose()) return null;
      }
      await this.queue;
      const others = (await this.otherCopies()).filter(({ id }) => ids.includes(id));
      if (others.some(({ waiting }) => waiting)) return null;
      // Those of this tab would go with it.
      const aside = readTabOriginals().map(({ id }) => id);
      const moved = await Promise.all(
        others.map(async (copy) =>
          aside.includes(copy.id) ? (await keepCopy(copy, null)).id : copy.id,
        ),
      );
      if (isOpen) moved.push(own.id);
      // Another tab can have given it a title meanwhile, for example.
      const isSame = () => !isOpen || (own === this.own && story === this.story);
      if (!isSame()) return null;
      await putInTrash(moved, Date.now());
      if (!isSame()) {
        await Promise.all(moved.map(takeFromTrash));
        return null;
      }
      dropTabOriginals(others.map(({ id }) => id));
      if (isOpen) {
        this.dropOfTab(own);
        // The author knows, so there is no news about it.
        own.gone = "trash";
        own.isMoved = true;
      }
      this.pages.trashed();
      return moved;
    } catch {
      return null;
    }
  };

  /**
   * Takes a story out of Trash. When one of the others in My Stories has its title, it gets a number,
   * apart from those in `beside`, which had that title before too.
   */
  readonly restore = async (id: string, beside: readonly string[] = []): Promise<Restored> => {
    if (id === this.own.id) return this.bringBack();
    try {
      const copy = (await this.allCopies()).copies.find((each) => each.id === id);
      const row = await trashedAs(id);
      if (!copy || !row || row.isEmptied) return { how: "gone" };
      const title = freeTitle(copy.title, await this.titlesApartFrom([id, ...beside]));
      const read = title === copy.title ? null : readStory(copy.file, copy.images);
      // Writing it anew would lose what can't be read.
      const isNumbered = read?.ok === true && read.mistakes.length === 0;
      if (isNumbered) {
        const change = (now: Story) => renameStory(now, title);
        const words = "The title of the story changed.";
        if ((await this.changeStored(copy, read.story, change, words)) !== "done")
          return { how: "refused" };
      }
      if (!(await takeFromTrash(id))) return { how: "gone" };
      this.pages.trashed();
      return { how: "restored", was: copy.title, title: isNumbered ? title : copy.title };
    } catch {
      return { how: "refused" };
    }
  };

  /**
   * Another tab moved the story that is open to Trash. This takes it out again, with what was changed
   * here since. One that was deleted for good becomes a story of its own.
   */
  readonly bringBack = async (): Promise<Restored> => {
    try {
      return await this.comeBack(this.own, true);
    } catch {
      // It can be tried again.
      return { how: "refused" };
    }
  };

  /** Asked again before it is done, it is done once. */
  private comeBack(own: Own, isNumbered: boolean): Promise<Restored> {
    own.comesBack ??= this.keepAgain(own, isNumbered).finally(() => {
      own.comesBack = null;
    });
    return own.comesBack;
  }

  /**
   * Until the browser has the story, it counts as gone: the page says so, and asks before it closes.
   * It throws when the story isn't kept, and then everything is as it was.
   */
  private async keepAgain(own: Own, isNumbered: boolean): Promise<Restored> {
    const { id, isMoved } = own;
    const was = this.story.title;
    const row = await trashedAs(id);
    const wasTaken = await takeFromTrash(id);
    let title = was;
    try {
      if (!wasTaken && (await trashedAs(id))) {
        this.setGone(own, "deleted");
        own.id = newId([id]);
      }
      own.isMoved = false;
      if (isNumbered) title = freeTitle(was, await this.titlesApartFrom([own.id]));
      if (own !== this.own) throw new Error("Another story is open");
      if (title !== was) this.renameOpen?.rename(title);
      // The author asks for it, so it is in the browser then, wherever autosave keeps copies.
      if (this.state.place === "browser") {
        const before = own.inBrowser;
        await this.save();
        if (own.inBrowser === before) throw this.refused();
      } else {
        await this.putInBrowser(this.story, own);
        if (this.state.place !== "off") await this.save();
      }
    } catch (error) {
      own.id = id;
      own.isMoved = isMoved;
      if (wasTaken && row) await putInTrash([id], row.at).catch(() => undefined);
      if (own === this.own && title !== was) this.renameOpen?.takeBack();
      if (own === this.own && title !== was && this.story.title === title)
        this.renameOpen?.rename(was);
      throw error;
    }
    this.setGone(own, null);
    this.pages.trashed();
    return { how: "restored", was, title };
  }

  private refused(): Error {
    return this.state.failed?.isFull
      ? new DOMException("Full", "QuotaExceededError")
      : new Error("The browser refuses");
  }

  /** Deletes these stories in Trash for good, and gives whether nothing of them is left. */
  readonly emptyTrash = async (ids: readonly string[]): Promise<boolean> => {
    let marked: readonly string[] = [];
    try {
      // What another tab has restored in the meantime stays.
      marked = await markEmptied(ids);
      this.pages.trashed();
      await deleteStories(marked);
      this.log.forget(marked);
      await this.checkTrash();
      return true;
    } catch {
      // What is left is in Trash as before, and can be deleted again.
      await markEmptied(marked, false).catch(() => []);
      this.pages.trashed();
      return false;
    }
  };

  private async titlesApartFrom(ids: readonly string[]): Promise<readonly string[]> {
    const { books } = await this.shelf();
    return books.filter(({ id }) => !ids.includes(id)).map(({ title }) => title);
  }

  /** Looks whether the story that is open is in Trash, where another tab can have moved it. */
  readonly checkTrash = async (): Promise<void> => {
    const { own } = this;
    const was = own.gone;
    // When the browser doesn't say, it is asked again before the next copy.
    await this.lookInTrash(own).catch(() => undefined);
    // Another tab took it out again, and what was changed here waits.
    if (was !== null && own.gone === null && own === this.own) this.saveSoon();
  };

  /**
   * Gives whether nothing may be written for this story, since that would bring it back. It throws
   * when the browser doesn't say, and then nothing may be written either.
   */
  private async lookInTrash(own: Own): Promise<boolean> {
    const row = await trashedAs(own.id);
    const gone = row && (row.isEmptied ? "deleted" : "trash");
    // It isn't in Trash any more, but not kept yet either.
    if (gone === null && own.comesBack) return false;
    if (gone !== own.gone) this.setGone(own, gone);
    return gone !== null;
  }

  private setGone(own: Own, gone: Own["gone"]): void {
    own.gone = gone;
    if (gone === null) own.isMoved = false;
    if (gone === "deleted") {
      // Only this page has it now.
      own.steps = null;
      own.unkept = 0;
      own.base = null;
      own.inBrowser = null;
      own.waitsFor = null;
      own.version = null;
    }
    if (own !== this.own) return;
    if (gone === "deleted") {
      this.safe = null;
      this.lacksPictures = false;
      this.lookAtFile();
    }
    this.set({
      gone,
      ...(gone === "deleted" && {
        ...{ savedAt: null, leftOut: [], unkept: 0, noSnapshot: null },
        isDeleted: !this.isUntouched(),
      }),
    });
  }

  private save(): Promise<void> {
    this.stopWaiting();
    this.settle();
    const { story, own, history, forgotten } = this;
    own.asked = history;
    // Not when its turn comes, or it would seem later than what was kept in a hurry meanwhile.
    const at = this.now();
    return this.next(async () => {
      const { place } = this.state;
      if (place === "off" || own.isMoved) return;
      const left = () => {
        if (own !== this.own && forgotten === this.forgotten) this.leftWithout(own, story);
      };
      const look = async () => place === "browser" && (await this.lookInTrash(own));
      const isGone = await look().catch((error: unknown) => {
        left();
        throw error;
      });
      if (isGone) {
        left();
        return;
      }
      const copy = this.copy(story, own, history, at);
      const isOfTab = place === "tab";
      const keep = (each: Copy) => (isOfTab ? keepTabCopy(each) : keepCopy(each, own.inBrowser));
      const { kept, leftOut } = await keepWhatFits(copy, this.beforeUndo(keep, own)).catch(
        (error: unknown) => {
          const [outcome, reason] = isFull(error)
            ? (["full", "browser-full"] as const)
            : (["refused", "browser-refused"] as const);
          const details = detailsOf({ operation: "autosave", reason, at });
          this.log.add({ ...asSave(copy, place, outcome), details }, place);
          left();
          throw error;
        },
      );
      if (kept.id !== own.id) {
        this.apart(own, kept, own.base);
        // What is there belongs to the other tab now.
        own.steps = null;
      }
      const outcome = leftOut.length === 0 ? "saved" : "partly";
      const lack = outcome === "partly" && {
        details: detailsOf({ operation: "autosave pictures", reason: "browser-full", at }),
      };
      this.log.add({ ...asSave({ ...copy, id: own.id }, place, outcome), ...lack }, place);
      own.base = kept.mark;
      if (!isOfTab) {
        own.inBrowser = kept.mark;
        if (own === this.own) {
          this.safe = leftOut.length === 0 ? story : null;
          this.lacksPictures = leftOut.length > 0;
        } else if (leftOut.length === 0) {
          if (this.behind.get(own) === story) this.behind.delete(own);
        } else if (forgotten === this.forgotten) {
          this.leftWithout(own, story);
        }
        const waiting = own.waitsFor === null ? [] : [own.waitsFor];
        own.waitsFor = null;
        // What this page left in a hurry can be later than this copy.
        if (story === this.story) waiting.push(this.writer);
        const images = copy.images?.filter(({ id }) => leftOut.includes(id)) ?? [];
        keepLeftOut(own.id, images, waiting);
        dropTabCopy();
        this.replaced.delete(own.id);
        this.pages.written(own.id);
      }
      if (own === this.own) {
        keepTab(own.id);
        this.keepScreen();
        this.kept = story;
        const saves = this.state.saves + (leftOut.length === 0 ? 1 : 0);
        this.set({ savedAt: copy.savedAt, failed: null, leftOut, saves, isDeleted: false });
        // Only now is it safe to let go of what was written in a hurry.
        if (!this.hasNews(history)) dropLastMoment(this.writer);
      }
      // The story itself is safe by now, whatever comes of this.
      const unkept = await this.keepSteps(own, history, kept, place);
      own.unkept = unkept;
      // One that lacks pictures is no state to go back to.
      if (place === "browser" && leftOut.length === 0) await this.keepSnapshot(own, kept);
      // Another story can have taken its place in the meantime.
      if (own !== this.own) return;
      this.keptHistory = history;
      // The author can have gone back to what was kept before this, which was no news then.
      if (this.timer === null && own.asked === history) this.saveSoon();
      if (this.isLeft && place === "browser" && (this.hasNews() || own.isRefused)) {
        // What was written in a hurry followed the copy before this one, or isn't there otherwise.
        this.leave();
      } else if (!this.hasNews()) {
        dropLastUndo(this.writer);
        this.isLeft = false;
      }
      const { stories } = ofThisBook(history);
      const isLoss = placeIn(stories, own.keptFrom) > placeIn(stories, own.toldFrom);
      own.toldFrom = own.keptFrom;
      if (isLoss) {
        this.set({ trims: this.state.trims + 1 });
        this.did(
          `The oldest ${unkept === 1 ? "step" : count(unkept)} can’t be undone once Plotty closes. ${NO_ROOM}`,
          {
            isDone: false,
            details: undoNotKept(),
          },
        );
      }
      if (unkept !== this.state.unkept) this.set({ unkept });
    });
  }

  /** Keeps what was just saved as an earlier state, if the author has been changing it long enough. */
  private async keepSnapshot(own: Own, copy: Copy): Promise<void> {
    const { active } = own;
    if (active < SNAPSHOT_AFTER) return;
    try {
      await keepSnapshot(copy, Date.now());
      // The author can have gone on meanwhile.
      own.active -= active;
      if (own === this.own && this.state.noSnapshot) this.set({ noSnapshot: null });
    } catch (error) {
      const noSnapshot = refusal(error);
      if (own !== this.own) return;
      // It is tried again with each save. It is said and written down once.
      if (this.state.noSnapshot) return;
      this.set({ noSnapshot });
      const reason = noSnapshot.isFull ? "browser-full" : "browser-refused";
      const details = detailsOf({ operation: "keep an earlier state", reason, at: noSnapshot.at });
      this.did(`An earlier state of the story couldn’t be kept. ${NO_ROOM}`, {
        isDone: false,
        details,
      });
    }
  }

  /**
   * Has the story in the browser itself, where other tabs and later visits find it. What can be undone
   * stays where the author wants copies to be, unless it is given as `steps`.
   */
  private async keepInBrowser(story: Story, own: Own, steps: Past | null = null): Promise<void> {
    // The author asks for it, so it comes back from Trash.
    if (own === this.own && (own.comesBack || (await this.lookInTrash(own))))
      await this.comeBack(own, false);
    if (this.state.place === "browser") {
      // This also tells the author when no copy can be kept.
      const isBehind = this.state.failed || this.lacksPictures || this.hasNews();
      if (own.inBrowser === null || isBehind) await this.save();
      else await this.queue;
      // The story of another tab gets no older version from here.
      if (own.inBrowser !== null && (await isReplaced(own.id, own.inBrowser))) await this.save();
      if (this.state.failed) throw this.refused();
      return;
    }
    await this.putInBrowser(story, own, steps);
  }

  /** The same where autosave keeps its copies elsewhere, without a look in Trash. */
  private async putInBrowser(story: Story, own: Own, steps: Past | null = null): Promise<void> {
    const run = this.queue.then(async () => {
      const {
        before: _,
        follows: __,
        inBrowser: ___,
        ...copy
      } = this.copy(story, own, steps ?? newHistory(story), this.now());
      const kept = await keepCopy(copy, own.inBrowser);
      // Whoever gives them lets go of them here afterwards.
      if (steps && (await this.keepSteps(own, steps, kept, "browser")) > 0)
        throw new DOMException("No room for the steps", "QuotaExceededError");
      // The tab can have an older copy from before autosave was turned off, which would open first.
      if (this.state.place === "off") this.dropOfTab(own);
      if (kept.id !== own.id) this.apart(own, kept, own.inBrowser);
      own.inBrowser = kept.mark;
      this.pages.written(own.id);
      if (own !== this.own) return;
      this.safe = story;
      this.lacksPictures = false;
      keepTab(own.id);
    });
    this.queue = run.catch(() => undefined);
    await run;
  }

  private dropOfTab({ id }: Own): void {
    if (readTabCopy()?.id !== id) return;
    dropTabCopy();
    dropTabUndo();
  }

  /** Never earlier than before, also when the clock of the device is set back. */
  private now(): number {
    this.latest = Math.max(this.latest, Date.now());
    return this.latest;
  }

  /** Saves what isn't kept yet, a while after the last change. */
  private saveSoon(): void {
    if (!this.hasNews() || this.state.place === "off") return;
    this.timer = setTimeout(() => void this.save(), PAUSE);
  }

  private stopWaiting(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  /** Keeps what there is where it needs no waiting. */
  private leave(): void {
    const copy = this.copy(this.story, this.own, this.history, this.now());
    keepLastMoment(copy, this.own.inBrowser);
    keepLastUndo(copy, this.stepsNow(this.own, this.history), this.own.steps);
    this.keepScreen(true);
    this.isLeft = true;
  }

  /**
   * Whether something isn't kept yet. After another change and Undo, the story is the same, and what
   * can be redone isn't.
   */
  private hasNews(kept: Past = this.keptHistory): boolean {
    if (this.isBehind()) return true;
    // A blank story gets no copy, whatever was done to it and undone.
    if (this.history === kept || (this.own.steps === null && this.isUntouched())) return false;
    const [now, before] = [this.history, kept].map(ofThisBook);
    return (
      now.at !== before.at ||
      now.stories.length !== before.stories.length ||
      now.stories.some((story, i) => story !== before.stories[i])
    );
  }

  /** The versions of the book that is open, as far back as there was room for. */
  private stepsNow(own: Own, history: Past): Steps {
    const { stories, at } = ofThisBook(history);
    const all = { stories, at, entries: stories.slice(0, -1).map(entriesOf) };
    const oldest = own.oldest ? stories.indexOf(own.oldest) : 0;
    // The author can have gone back further than that.
    return oldest > 0 && oldest <= at ? without(all, oldest) : all;
  }

  /**
   * Keeps what can be undone beside a copy that is there. When there is no room, the oldest steps
   * go. Gives how many couldn't be kept.
   */
  private async keepSteps(own: Own, history: Past, to: Copy, place: "browser" | "tab") {
    const all = ofThisBook(history).stories.length;
    const belongs = { ...to, writer: this.writer };
    const keep = async (steps: Steps, kept: KeptSteps | null) => {
      own.steps =
        place === "tab" ? keepTabUndo(belongs, steps) : await keepUndo(belongs, steps, kept);
      own.isRefused = false;
      // Another page has gone on from this copy. With its next change this one gets a copy of its own.
      if (!own.steps) {
        own.keptFrom = "all";
        return 0;
      }
      own.oldest = steps.stories.length < all ? steps.stories[0] : null;
      own.keptFrom = own.oldest ?? "all";
      if (place === "browser") dropTabUndo();
      return all - steps.stories.length;
    };
    const now = this.stepsNow(own, history);
    // As long as nothing of it is there.
    own.keptFrom = all > 1 ? "none" : "all";
    try {
      return await keep(now, own.isRefused ? null : own.steps);
    } catch (error) {
      own.isRefused = true;
      if (!isFull(error)) return all - 1;
    }
    let rest: Steps | null = now;
    // Only once the old ones are gone is there room for them again.
    await this.dropSteps(own, place).catch(() => false);
    while (rest) {
      try {
        // Each try shows whether fewer are needed.
        // oxlint-disable-next-line eslint/no-await-in-loop
        return await keep(rest, null);
      } catch {
        rest = rest.at === 0 ? null : without(rest, Math.ceil(rest.at / 4));
      }
    }
    return all - 1;
  }

  private async dropSteps(own: Own, place: "browser" | "tab"): Promise<boolean> {
    own.steps = null;
    if (place === "browser") return dropUndo(own.id);
    dropTabUndo();
    return true;
  }

  /**
   * Keeps a copy, and when there is no room, lets go of what can be undone first: in this story, and
   * then in the others. This page still has its own, and keeps them again if there is room after all.
   */
  private beforeUndo(keep: (copy: Copy) => Copy | Promise<Copy>, own: Own) {
    const { place } = this.state;
    const ways = [
      () => this.dropSteps(own, place === "tab" ? "tab" : "browser"),
      async () => {
        const stories = place === "tab" ? [] : await deleteUndo();
        for (const story of stories) {
          const id = `${this.writer}-undo-${story}`;
          const words = `What was done before can’t be undone any more. ${NO_ROOM}`;
          const details = undoNotKept();
          this.log.add(
            { id, story, at: Date.now(), words, isDone: false, details },
            this.state.place,
          );
        }
        return stories.length > 0;
      },
    ];
    return async (copy: Copy): Promise<Copy> => {
      for (;;) {
        try {
          // oxlint-disable-next-line eslint/no-await-in-loop -- each try makes more room
          return await keep(copy);
        } catch (error) {
          if (!isFull(error)) throw error;
          let hasMore = false;
          while (!hasMore) {
            const next = ways.shift();
            if (!next) throw error;
            // oxlint-disable-next-line eslint/no-await-in-loop -- as above
            hasMore = await next().catch(() => false);
          }
        }
      }
    };
  }

  /** Writes down once that steps were gone when the story opened. */
  private noteLost(mark: string, { lost }: OpenedSteps): void {
    if (lost === 0) return;
    const words = `${count(lost)} from before can’t be undone or redone any more.`;
    const id = `${mark}-undo`;
    this.log.add(
      { id, story: this.own.id, at: Date.now(), words, isDone: false, details: undoNotKept() },
      this.state.place,
    );
  }

  /** A copy that is there was saved once, even if nobody wrote that down. */
  private remember(copy: Copy, to: Save["to"]): void {
    this.log.add(asSave(copy, to, "saved"), this.state.place);
  }

  private note(
    to: Save["to"],
    outcome: Save["outcome"],
    { own = this.own, details }: { readonly own?: Own; readonly details?: Details } = {},
  ): void {
    this.written += 1;
    const mark = `${this.writer}-${this.written}`;
    const save = asSave({ id: own.id, mark, savedAt: Date.now() }, to, outcome);
    this.log.add({ ...save, ...(details && { details }) }, this.state.place);
  }

  private next(run: () => Promise<void>): Promise<void> {
    this.queue = this.queue.then(run).catch((error: unknown) => {
      const { failed } = this.state;
      const now = refusal(error);
      // It says since when, however often it is tried. Each failure is told, since History lists it.
      this.set({ failed: failed?.isFull === now.isFull ? failed : now });
    });
    return this.queue;
  }

  private copy(story: Story, own: Own, history: Past, savedAt: number): Copy {
    const { id, filed, downloads, base, from, steps } = own;
    this.written += 1;
    const { stories, at } = ofThisBook(history);
    return {
      id,
      title: story.title,
      savedAt,
      writer: this.writer,
      mark: `${this.writer}-${this.written}`,
      file: writeStory(story, true),
      images: imagesOf(story),
      ...(filed?.story === story && { inFile: filed.name }),
      ...(downloads.at !== "unknown" && { downloadedAt: downloads.at }),
      ...(own.version && {
        version: {
          at: own.version.at,
          isNow: own.version.story === story,
          ...(own.version.story &&
            stories.includes(own.version.story) && {
              away: stories.indexOf(own.version.story) - at,
            }),
        },
      }),
      ...(this.state.place === "tab" && own.inBrowser !== null && { inBrowser: own.inBrowser }),
      ...(base !== null && { before: base }),
      ...(from && { from }),
      steps: stories.length - 1,
      at,
      ...(steps && { follows: followsFrom({ stories, at }, steps) }),
    };
  }

  /** Only beside a copy, and in the same place as that. Without one there is nothing to open. */
  private keepScreen(hasCopy = this.own.base !== null): void {
    const { screen, own, state } = this;
    if (!screen || !hasCopy || state.place === "off") return;
    const whole = { ...screen, turns: own.turns };
    keepTabScreen(whole);
    if (state.place === "browser") keepScreen(own.id, whole);
  }

  private lookAtFile(): void {
    const inFile = this.own.filed?.story === this.story ? this.own.filed.name : null;
    const { downloads } = this.own;
    const { version: was } = this.state;
    const now = versionNow(this.own, this.story);
    const version = was?.at === now?.at && was?.isNow === now?.isNow ? was : now;
    if (
      inFile !== this.state.inFile ||
      downloads !== this.state.downloads ||
      version !== this.state.version
    )
      this.set({ inFile, downloads, version });
  }

  /** Whether the story has pictures that maybe no copy has. What is kept in a hurry may lack them. */
  private hasNewPictures(): boolean {
    const there = new Set(this.replaced.has(this.own.id) ? [] : this.safe?.pictures);
    return this.isBehind() && this.story.pictures.some((picture) => !there.has(picture));
  }

  private isBehind(): boolean {
    return this.story !== this.kept;
  }

  private set(changes: Partial<AutosaveState>): void {
    const isPending = this.isBehind();
    // Nobody has to look again at what is the same.
    if (isPending === this.state.isPending && Object.keys(changes).length === 0) return;
    const next = { ...this.state, ...changes, isPending };
    // It must never say that a copy is kept when none is.
    this.state = { ...next, isNews: isNews(next, this.isTold) };
    for (const listener of this.listeners) listener();
  }
}

const NO_ROOM = "This browser is full, or refuses to keep it.";

/** The place of the oldest version that is kept. One that another change took away is before all. */
function placeIn(stories: readonly Story[], from: KeptFrom): number {
  if (from === "all") return 0;
  return from === "none" ? stories.length : Math.max(0, stories.indexOf(from));
}

const count = (steps: number) => (steps === 1 ? "1 step" : `${steps.toLocaleString("en")} steps`);

/** Without this many of the oldest. */
const without = ({ stories, at, entries }: Steps, many: number): Steps => ({
  stories: stories.slice(many),
  at: at - many,
  entries: entries.slice(many),
});

function isNews(
  { place, savedAt, failed, leftOut }: Omit<AutosaveState, "isNews">,
  isTold: boolean | null = null,
) {
  const isKept = place === "browser" && savedAt !== null && !failed && leftOut.length === 0;
  return isKept && !(isTold ?? readSwitch("autosave-told", false));
}

/** Only the time of changing counts, and not a pause. */
function noteEdit(own: Own, now: number): void {
  const since = own.editedAt === null ? 0 : now - own.editedAt;
  // The clock of the device can be set back.
  if (since > 0 && since < IDLE) own.active += since;
  own.editedAt = now;
  own.changedAt = now;
}

const undoNotKept = () =>
  detailsOf({ operation: "autosave steps of Undo", reason: "undo-not-kept" });

function asSave(
  { id, mark, savedAt }: Pick<Copy, "id" | "mark" | "savedAt">,
  to: Save["to"],
  outcome: Save["outcome"],
): Save {
  return { id: mark, story: id, at: savedAt, to, outcome };
}

/** From a copy that says so. One from before Plotty kept this doesn't. */
const downloadedAt = (copy: Copy | null) =>
  copy?.downloadedAt === null || Number.isFinite(copy?.downloadedAt)
    ? (copy?.downloadedAt ?? null)
    : "unknown";

const imagesOf = ({ pictures }: Story) => pictures.map(({ id, image }) => ({ id, image }));

const versionNow = ({ version }: Own, story: Story): SavedVersion | null =>
  version && { at: version.at, isNow: version.story === story };

function ownFrom(story: Story, copy: Copy | null, { kept, version }: OpenedSteps): Own {
  // A version is no copy that this one could take the place of.
  const from = copy?.isOnlyVersion ? null : copy;
  const base = (from?.waiting ? from.waiting.base : from?.mark) ?? null;
  return {
    id: copy?.id ?? newId([]),
    base,
    inBrowser: copy?.inBrowser ?? base,
    version: version === undefined ? saidOf(copy, story) : version,
    from: copy?.from,
    waitsFor: copy?.waiting ? copy.writer : null,
    filed: copy?.inFile === undefined ? null : { story, name: copy.inFile },
    downloads: { at: downloadedAt(copy), failedAt: null },
    steps: kept,
    isRefused: false,
    oldest: null,
    keptFrom: "all",
    toldFrom: "all",
    unkept: 0,
    changedAt: copy?.savedAt ?? Date.now(),
    editedAt: null,
    active: 0,
    asked: null,
    gone: null,
    isMoved: false,
    comesBack: null,
    turns: UNTURNED,
  };
}
