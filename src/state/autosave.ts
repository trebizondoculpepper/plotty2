import { newId } from "../model/id.ts";
import { newStory, type Story } from "../model/story.ts";
import {
  deleteCopies,
  dropLastMoment,
  dropTabCopy,
  keepCopy,
  keepLastMoment,
  keepTab,
  keepTabCopy,
  readCopies,
  readTab,
  readTabCopy,
  type Copy,
} from "../storage/copies.ts";
import { keepChoice, keepSwitch, readChoice, readSwitch } from "../storage/device.ts";
import { readStory } from "../storage/readStory.ts";
import { writeStory } from "../storage/writeStory.ts";

/** Where copies are kept: in this browser, only as long as this tab is open, or nowhere. */
export const PLACES = ["browser", "tab", "off"] as const;
export type AutosavePlace = (typeof PLACES)[number];

export interface AutosaveState {
  readonly place: AutosavePlace;
  /** When the last copy was kept, or null before the first. */
  readonly savedAt: number | null;
  /** The browser refused the last copy. */
  readonly failed: boolean;
  /** The author hasn't been told yet that copies are kept. */
  readonly isNews: boolean;
  /** The name of the file that holds the story as it is now, or null if no file does. */
  readonly inFile: string | null;
}

export interface OpenedStory {
  readonly story: Story;
  readonly autosave: Autosave;
  /** What is wrong with copies that couldn't be opened as they were. They are still there. */
  readonly problems: readonly string[];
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
  const [first] = copies.filter(({ id }) => id === own);
  const ofTab = readTabCopy();
  const candidates = [ofTab, first, ...copies.filter((copy) => copy !== first)];
  const problems: string[] = [];
  for (const copy of candidates) {
    if (!copy) continue;
    const name = copy.title.trim() === "" ? "Untitled" : copy.title;
    const read = readStory(copy.file);
    if (!read.ok) {
      problems.push(
        `The copy of “${name}” in this browser can’t be opened, and is still there. ${read.message}`,
      );
      continue;
    }
    if (read.mistakes.length === 0) {
      const isSafe = copy !== ofTab;
      return {
        story: read.story,
        autosave: new Autosave(read.story, copy, { failed, isSafe }),
        problems,
      };
    }
    problems.push(
      `Parts of the copy of “${name}” in this browser can’t be read. This is the rest of it. The copy itself is still there.`,
    );
    return { story: read.story, autosave: new Autosave(read.story, null, { failed }), problems };
  }
  const story = newStory();
  return { story, autosave: new Autosave(story, null, { failed, isBlank: true }), problems };
}

interface Beginning {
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
}

/** Keeps copies of the story by itself. */
export class Autosave {
  private state: AutosaveState;
  private readonly listeners = new Set<() => void>();
  private readonly writer = newId([]);
  private written = 0;
  private own: Own;
  /** Where a story took the place of another, both of them. Undo and redo come back to these. */
  private readonly openedAs = new WeakMap<Story, Own>();
  /** A blank story to which nothing has happened, which isn't worth a copy. */
  private readonly blank: Story | null;
  private story: Story;
  /** The story as it was kept last, or as it was opened. */
  private kept: Story;
  /** The story as the browser itself keeps it, which closing this tab leaves alone. */
  private safe: Story | null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** One copy is written after another. */
  private queue: Promise<void> = Promise.resolve();

  constructor(
    story: Story,
    origin: Copy | null,
    { failed, isBlank = false, isSafe = isBlank }: Beginning,
  ) {
    this.story = story;
    this.kept = story;
    const inFile = origin?.inFile ?? null;
    this.own = {
      id: origin?.id ?? newId([]),
      base: origin?.mark ?? null,
      filed: inFile === null ? null : { story, name: inFile },
    };
    this.blank = isBlank ? story : null;
    this.safe = isSafe ? story : null;
    this.state = {
      place: readChoice("autosave", PLACES, "browser"),
      savedAt: origin?.savedAt ?? null,
      failed,
      isNews: false,
      inFile,
    };
    if (origin) keepTab(origin.id);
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
    this.lookAtFile();
    clearTimeout(this.timer);
    if (this.isBehind() && this.state.place !== "off") {
      this.timer = setTimeout(() => void this.save(), PAUSE);
    }
  };

  /** Keeps what there is at once, because the page may be about to close. */
  readonly hurry = () => {
    if (!this.isBehind() || this.state.place === "off") return;
    if (this.state.place === "browser") {
      keepLastMoment(this.copy(this.story, this.own), this.own.base);
    }
    void this.save();
  };

  /** Whether closing the page would lose something. */
  readonly wouldLose = () => {
    const { story, state } = this;
    if (state.place === "browser" && !state.failed) return false;
    return story !== this.safe && story !== this.blank && state.inFile === null;
  };

  /** The author has saved a story as a file, or loaded it from one. */
  readonly inFile = (story: Story, name: string) => {
    this.own.filed = { story, name };
    this.lookAtFile();
    // The copy says so too, for when the page opens again.
    if (this.state.place !== "off" && this.story !== this.blank) void this.save();
  };

  /**
   * Another story is about to take the place of this one. It gets a copy of its own, and the last
   * copy of this one stays. `name` is that of the file which holds it, if one does.
   */
  readonly begin = (story: Story, name: string | null) => {
    if (this.isBehind() && this.state.place !== "off") void this.save();
    const own = { id: newId([]), base: null, filed: name === null ? null : { story, name } };
    this.openedAs.set(this.story, this.own);
    this.openedAs.set(story, own);
    this.own = own;
    this.story = story;
    this.set({ savedAt: null });
    this.lookAtFile();
    if (this.state.place !== "off") void this.save();
  };

  readonly choosePlace = (place: AutosavePlace) => {
    keepChoice("autosave", place);
    clearTimeout(this.timer);
    this.set({ place, savedAt: null, failed: false });
    this.tell();
    if (place !== "off" && this.story !== this.blank) void this.save();
  };

  /** The author knows now that copies are kept. */
  readonly tell = () => {
    keepSwitch("autosave-told", true);
    this.set({ isNews: false });
  };

  /** Deletes every copy. The story stays open, and is kept again after its next change. */
  readonly deleteAll = (): Promise<void> => {
    clearTimeout(this.timer);
    return this.next(async () => {
      await deleteCopies();
      this.own.base = null;
      this.safe = null;
      this.set({ savedAt: null, failed: false });
    });
  };

  private save(): Promise<void> {
    clearTimeout(this.timer);
    const { story, own } = this;
    return this.next(async () => {
      const { state } = this;
      if (state.place === "off") return;
      const copy = this.copy(story, own);
      if (state.place === "tab") {
        keepTabCopy(copy);
        own.base = copy.mark;
      } else {
        const kept = await keepCopy(copy, own.base);
        own.id = kept.id;
        own.base = kept.mark;
        this.safe = story;
        dropTabCopy();
      }
      keepTab(own.id);
      this.kept = story;
      const told = readSwitch("autosave-told", false);
      this.set({
        savedAt: copy.savedAt,
        failed: false,
        isNews: state.place === "browser" && !told,
      });
      // Only now is it safe to let go of what was written in a hurry.
      if (!this.isBehind()) dropLastMoment(this.writer);
    });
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
      file: writeStory(story),
      ...(filed?.story === story && { inFile: filed.name }),
    };
  }

  private lookAtFile(): void {
    const inFile = this.own.filed?.story === this.story ? this.own.filed.name : null;
    if (inFile !== this.state.inFile) this.set({ inFile });
  }

  private isBehind(): boolean {
    return this.story !== this.kept;
  }

  private set(changes: Partial<AutosaveState>): void {
    this.state = { ...this.state, ...changes };
    for (const listener of this.listeners) listener();
  }
}
