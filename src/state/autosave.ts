import { newId } from "../model/id.ts";
import { newStory, type Story } from "../model/story.ts";
import {
  deleteCopies,
  dropLastMoment,
  dropTabCopy,
  isFull,
  keepCopy,
  keepLastMoment,
  keepLeftOut,
  keepTab,
  keepTabCopy,
  keepWhatFits,
  readCopies,
  readTab,
  readTabCopy,
  readTabOriginals,
  setTabCopyAside,
  type Copy,
} from "../storage/copies.ts";
import { keepChoice, keepSwitch, readChoice, readSwitch } from "../storage/device.ts";
import {
  dropScreens,
  keepScreen,
  keepTabScreen,
  readScreen,
  readTabScreen,
  type Screen,
} from "../storage/screens.ts";
import type { Entry, Save } from "../storage/saves.ts";
import { readStory, type Mistake } from "../storage/readStory.ts";
import { writeStory } from "../storage/writeStory.ts";
import { SaveLog } from "./saveLog.ts";

/** Where copies are kept: in this browser, only as long as this tab is open, or nowhere. */
export const PLACES = ["browser", "tab", "off"] as const;
export type AutosavePlace = (typeof PLACES)[number];

export interface AutosaveState {
  readonly place: AutosavePlace;
  /** When the last copy was kept, or null before the first. */
  readonly savedAt: number | null;
  /** The browser refused the last copy. */
  readonly failed: boolean;
  /** The ids of the pictures that the last copy lacks, because the browser has no room for them. */
  readonly leftOut: readonly string[];
  /** The story has changed since the last copy. */
  readonly isPending: boolean;
  /** A copy is in the browser, and the author hasn't been told yet that copies are kept. */
  readonly isNews: boolean;
  /** The name of the file that holds the story as it is now, or null if no file does. */
  readonly inFile: string | null;
}

/** A copy that couldn't be opened, or not all of it. */
export interface CopyProblem {
  /** The title of its story. */
  readonly name: string;
  /** Where the copy still is, as it was, or null if the next change takes its place. */
  readonly stays: "browser" | "tab" | null;
  /** Why nothing of it opened, or else what isn't as it was. */
  readonly why: string | readonly Mistake[];
}

export interface OpenedStory {
  readonly story: Story;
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

/** How long after the last change a copy is kept, in milliseconds. */
const PAUSE = 1200;

/** Opens the story that this tab had last, or else the newest one, or else a blank one. */
export async function openStory(): Promise<OpenedStory> {
  let copies: readonly Copy[] = [];
  let failed = false;
  try {
    copies = await readCopies();
  } catch {
    failed = true;
  }
  const own = readTab();
  const log = new SaveLog();
  const [first] = copies.filter(({ id }) => id === own);
  const ofTab = readTabCopy();
  if (!failed) void log.tidy([...copies, ...(ofTab ? [ofTab] : [])].map(({ id }) => id));
  const candidates = [ofTab, first, ...copies.filter((copy) => copy !== first)];
  const problems: CopyProblem[] = [];
  for (const copy of candidates) {
    if (!copy) continue;
    const name = copy.title.trim() === "" ? "Untitled" : copy.title;
    const isOfTab = copy === ofTab || copy === first;
    const screen = (isOfTab ? readTabScreen() : null) ?? readScreen(copy.id);
    const read = readStory(copy.file, copy.images);
    if (!read.ok) {
      problems.push({ name, stays: staysIn(copy, ofTab), why: read.message });
      continue;
    }
    if (read.mistakes.length === 0) {
      // One that waits is in the browser too, but in a place where pictures have no future.
      const isSafe = copy !== ofTab && !copy.waiting;
      return {
        story: read.story,
        autosave: new Autosave(read.story, copy, { failed, isSafe, log }),
        problems,
        screen,
        isNew: false,
      };
    }
    problems.push({ name, stays: staysIn(copy, ofTab), why: read.mistakes });
    return {
      story: read.story,
      autosave: new Autosave(read.story, null, { failed, log }),
      problems,
      screen,
      isNew: false,
    };
  }
  const story = newStory();
  const autosave = new Autosave(story, null, { failed, isBlank: true, log });
  return { story, autosave, problems, screen: null, isNew: problems.length === 0 };
}

interface Beginning {
  readonly log: SaveLog;
  readonly failed: boolean;
  readonly isBlank?: boolean;
  /** The browser itself keeps the story, and not only this tab. */
  readonly isSafe?: boolean;
}

/** What belongs to one story, from when it opens until another takes its place. */
interface Own {
  /** Of its copy. */
  id: string;
  /** The mark of the copy that the next one takes the place of. */
  base: string | null;
  /** What the author last saved as a file or loaded from one. */
  filed: { readonly story: Story; readonly name: string } | null;
  /** The page that left the copy waiting, until the database has it. */
  waitsFor: string | null;
}

/** Where a story comes from that takes the place of another. */
interface Origin {
  /** The name of the file that holds it. */
  readonly file?: string;
  /** The copy that it was opened from, and that goes on being its own. */
  readonly copy?: Copy;
  /** It has nothing in it yet, not even a name. */
  readonly isBlank?: boolean;
}

/** Keeps copies of the story by itself. */
export class Autosave {
  private state: AutosaveState;
  private readonly listeners = new Set<() => void>();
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
  private screen: Screen | null = null;
  /** The story as it was kept last, or as it was opened. */
  private kept: Story;
  /** The story as the browser itself keeps it, which closing this tab leaves alone. */
  private safe: Story | null;
  /** The copy in the browser lacks pictures, wherever copies are kept now. */
  private lacksPictures = false;
  /** What this page last said about the notice. The browser may have refused to keep that. */
  private isTold: boolean | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** Each page tells the others which copy it has just written. */
  private readonly pages =
    typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("plotty-copies");
  /** The copies that another page has written since, by their ids. They can lack any picture. */
  private readonly replaced = new Set<string>();
  /** One copy is written after another. */
  private queue: Promise<void> = Promise.resolve();

  constructor(
    story: Story,
    origin: Copy | null,
    { failed, log, isBlank = false, isSafe = isBlank }: Beginning,
  ) {
    this.log = log;
    this.story = story;
    this.kept = story;
    this.own = ownFrom(story, origin);
    this.pages?.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
      if (typeof data === "string") this.replaced.add(data);
    });
    if (isBlank) this.blanks.add(story);
    this.safe = isSafe ? story : null;
    const state = {
      place: readChoice("autosave", PLACES, "browser"),
      savedAt: origin?.savedAt ?? null,
      failed,
      leftOut: [],
      isPending: false,
      inFile: origin?.inFile ?? null,
    };
    this.state = { ...state, isNews: isNews(state) };
    if (origin) {
      keepTab(origin.id);
      this.remember(origin, isSafe ? "browser" : "tab");
    }
  }

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getState = () => this.state;

  /** Tells it how the story is now. */
  readonly follow = (story: Story) => {
    if (story === this.story) return;
    this.story = story;
    this.own = this.openedAs.get(story) ?? this.own;
    this.keepScreen();
    this.lookAtFile();
    this.set({});
    clearTimeout(this.timer);
    if (this.isBehind() && this.state.place !== "off") {
      this.timer = setTimeout(() => void this.save(), PAUSE);
    }
  };

  /** Tells it what the author looks at now, for when the story opens again. */
  readonly look = (screen: Screen) => {
    this.screen = screen;
    this.keepScreen();
  };

  /** What the author last looked at in a story that has a copy. */
  readonly screenOf = ({ id }: Copy) => readScreen(id);

  /** Keeps what there is at once, because the page may be about to close. */
  readonly hurry = () => {
    if (!this.isBehind() || this.state.place === "off") return;
    if (this.state.place === "browser") {
      keepLastMoment(this.copy(this.story, this.own), this.own.base);
      this.keepScreen(true);
    }
    void this.save();
  };

  /** Whether closing the page would lose something. */
  readonly wouldLose = () => {
    const { story, state } = this;
    const isKept = state.place === "browser" && !state.failed && !this.lacksPictures;
    if (isKept && !this.hasNewPictures()) return false;
    return story !== this.safe && !this.isUntouched() && state.inFile === null;
  };

  /** The author has saved a story as a file. */
  readonly inFile = (story: Story, name: string) => {
    this.note("file", "saved");
    this.own.filed = { story, name };
    this.lookAtFile();
    // The copy says so too, for when the page opens again.
    if (this.state.place !== "off" && !this.isUntouched()) void this.save();
  };

  /** The browser couldn't make a file of the story. */
  readonly notInFile = () => this.note("file", "refused");

  /**
   * Something was done to this story, or failed. The words name things by their titles alone. Gives
   * the id of what was written down.
   */
  readonly did = (words: string, { at = Date.now(), isDone = true } = {}) => {
    this.deeds += 1;
    const id = `${this.writer}-did-${this.deeds}`;
    this.log.add({ id, story: this.own.id, at, words, isDone }, this.state.place);
    return id;
  };

  /** What was written down with this id was undone, or is done again. */
  readonly didUndo = (id: string, isUndone: boolean) => this.log.mark(this.own.id, id, isUndone);

  /** What happened to this story, the newest first. */
  readonly entries = (): Promise<readonly Entry[]> => this.log.of(this.own.id);

  /** Whether the story is blank, and nothing has happened to it. */
  readonly isUntouched = () => this.blanks.has(this.story);

  /** The copies of other stories in this browser, the newest first. */
  readonly otherCopies = async (): Promise<readonly Copy[]> => {
    const kept = await readCopies().catch(() => []);
    const copies = [...readTabOriginals(), ...kept].sort((a, b) => b.savedAt - a.savedAt);
    return copies.filter(({ id }) => id !== this.own.id);
  };

  /** Another story is about to take the place of this one, whose last copy stays. */
  readonly begin = (story: Story, { file, copy, isBlank = false }: Origin = {}) => {
    if (this.isBehind() && this.state.place !== "off") void this.save();
    clearTimeout(this.timer);
    const own = ownFrom(story, copy ?? null);
    if (file !== undefined) own.filed = { story, name: file };
    this.openedAs.set(this.story, this.own);
    this.openedAs.set(story, own);
    this.own = own;
    this.story = story;
    this.lacksPictures = false;
    if (isBlank) this.blanks.add(story);
    if (copy) this.remember(copy, "browser");
    this.set({ savedAt: copy?.savedAt ?? null, leftOut: [] });
    this.lookAtFile();
    const { place } = this.state;
    if (copy && place !== "tab") {
      this.kept = story;
      this.safe = story;
      keepTab(copy.id);
    } else if (isBlank) {
      this.kept = story;
    } else if (place !== "off") {
      void this.save();
    }
    this.set({});
  };

  readonly choosePlace = (place: AutosavePlace) => {
    keepChoice("autosave", place);
    clearTimeout(this.timer);
    this.set({ place, savedAt: null, failed: false, leftOut: [] });
    this.tell();
    if (place !== "off" && !this.isUntouched()) void this.save();
  };

  /** Tries again after a failure, and says whether there is a whole copy now. */
  readonly retry = async (): Promise<boolean> => {
    await this.save();
    return !this.state.failed && this.state.leftOut.length === 0;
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

  /** Deletes every copy. The story stays open, and is kept again after its next change. */
  readonly deleteAll = (): Promise<void> => {
    clearTimeout(this.timer);
    return this.next(async () => {
      dropScreens();
      await Promise.all([deleteCopies(), this.log.clear()]);
      this.own.base = null;
      this.own.waitsFor = null;
      this.safe = null;
      this.lacksPictures = false;
      this.set({ savedAt: null, failed: false, leftOut: [] });
    });
  };

  private save(): Promise<void> {
    clearTimeout(this.timer);
    const { story, own } = this;
    return this.next(async () => {
      const { place } = this.state;
      if (place === "off") return;
      const copy = this.copy(story, own);
      const isOfTab = place === "tab";
      const { kept, leftOut } = await keepWhatFits(copy, (each) =>
        isOfTab ? keepTabCopy(each) : keepCopy(each, own.base),
      ).catch((error: unknown) => {
        this.log.add(asSave(copy, place, isFull(error) ? "full" : "refused"), place);
        throw error;
      });
      if (kept.id !== own.id) this.log.part(own.id, kept.id, own.base, place);
      own.id = kept.id;
      const outcome = leftOut.length === 0 ? "saved" : "partly";
      this.log.add(asSave({ ...copy, id: own.id }, place, outcome), place);
      own.base = kept.mark;
      if (!isOfTab) {
        if (own === this.own) {
          this.safe = leftOut.length === 0 ? story : null;
          this.lacksPictures = leftOut.length > 0;
        }
        const waiting = own.waitsFor === null ? [] : [own.waitsFor];
        own.waitsFor = null;
        // What this page left in a hurry can be later than this copy.
        if (story === this.story) waiting.push(this.writer);
        const images = copy.images?.filter(({ id }) => leftOut.includes(id)) ?? [];
        keepLeftOut(own.id, images, waiting);
        dropTabCopy();
        this.replaced.delete(own.id);
        this.pages?.postMessage(own.id);
      }
      // Another story has taken its place in the meantime.
      if (own !== this.own) return;
      keepTab(own.id);
      this.keepScreen();
      this.kept = story;
      this.set({ savedAt: copy.savedAt, failed: false, leftOut });
      // Only now is it safe to let go of what was written in a hurry.
      if (!this.isBehind()) dropLastMoment(this.writer);
    });
  }

  /** A copy that is there was saved once, even if nobody wrote that down. */
  private remember(copy: Copy, to: Save["to"]): void {
    this.log.add(asSave(copy, to, "saved"), this.state.place);
  }

  private note(to: Save["to"], outcome: Save["outcome"]): void {
    this.written += 1;
    const mark = `${this.writer}-${this.written}`;
    const save = asSave({ id: this.own.id, mark, savedAt: Date.now() }, to, outcome);
    this.log.add(save, this.state.place);
  }

  private next(run: () => Promise<void>): Promise<void> {
    this.queue = this.queue.then(run).catch(() => this.set({ failed: true }));
    return this.queue;
  }

  private copy(story: Story, { id, filed }: Own): Copy {
    this.written += 1;
    return {
      id,
      title: story.title,
      savedAt: Date.now(),
      writer: this.writer,
      mark: `${this.writer}-${this.written}`,
      file: writeStory(story, true),
      images: story.pictures.map((picture) => ({ id: picture.id, image: picture.image })),
      ...(filed?.story === story && { inFile: filed.name }),
    };
  }

  /** Only beside a copy, and in the same place as that. Without one there is nothing to open. */
  private keepScreen(hasCopy = this.own.base !== null): void {
    const { screen, own, state } = this;
    if (!screen || !hasCopy || state.place === "off") return;
    keepTabScreen(screen);
    if (state.place === "browser") keepScreen(own.id, screen);
  }

  private lookAtFile(): void {
    const inFile = this.own.filed?.story === this.story ? this.own.filed.name : null;
    if (inFile !== this.state.inFile) this.set({ inFile });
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

function isNews(
  { place, savedAt, failed, leftOut }: Omit<AutosaveState, "isNews">,
  isTold: boolean | null = null,
) {
  const isKept = place === "browser" && savedAt !== null && !failed && leftOut.length === 0;
  return isKept && !(isTold ?? readSwitch("autosave-told", false));
}

function asSave(
  { id, mark, savedAt }: Pick<Copy, "id" | "mark" | "savedAt">,
  to: Save["to"],
  outcome: Save["outcome"],
): Save {
  return { id: mark, story: id, at: savedAt, to, outcome };
}

function ownFrom(story: Story, copy: Copy | null): Own {
  return {
    id: copy?.id ?? newId([]),
    base: (copy?.waiting ? copy.waiting.base : copy?.mark) ?? null,
    waitsFor: copy?.waiting ? copy.writer : null,
    filed: copy?.inFile === undefined ? null : { story, name: copy.inFile },
  };
}
