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
  const candidates = [readTabCopy(), first, ...copies.filter((copy) => copy !== first)];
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
      return { story: read.story, autosave: new Autosave(read.story, copy, failed), problems };
    }
    problems.push(
      `Parts of the copy of “${name}” in this browser can’t be read. This is the rest of it. The copy itself is still there.`,
    );
    return { story: read.story, autosave: new Autosave(read.story, null, failed), problems };
  }
  const story = newStory();
  return { story, autosave: new Autosave(story, null, failed, true), problems };
}

/** Keeps copies of the story by itself. */
export class Autosave {
  private state: AutosaveState;
  private readonly listeners = new Set<() => void>();
  private readonly writer = newId([]);
  private written = 0;
  private id: string;
  /** The mark of the copy that the next one takes the place of. */
  private base: string | null;
  /** A blank story to which nothing has happened, which isn't worth a copy. */
  private readonly blank: Story | null;
  private story: Story;
  /** The story as it was kept last, or as it was opened. */
  private kept: Story;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** One copy is written after another. */
  private queue: Promise<void> = Promise.resolve();

  constructor(story: Story, origin: Copy | null, failed: boolean, isBlank = false) {
    this.story = story;
    this.kept = story;
    this.id = origin?.id ?? newId([]);
    this.base = origin?.mark ?? null;
    this.blank = isBlank ? story : null;
    this.state = {
      place: readChoice("autosave", PLACES, "browser"),
      savedAt: origin?.savedAt ?? null,
      failed,
      isNews: false,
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
    clearTimeout(this.timer);
    if (this.isBehind() && this.state.place !== "off") {
      this.timer = setTimeout(() => void this.save(), PAUSE);
    }
  };

  /** Keeps what there is at once, because the page may be about to close. */
  readonly hurry = () => {
    if (!this.isBehind() || this.state.place === "off") return;
    if (this.state.place === "browser") {
      keepLastMoment(this.copy(), this.base);
    }
    void this.save();
  };

  /** Whether closing the page would lose something. */
  readonly wouldLose = () => this.isBehind() && (this.state.place === "off" || this.state.failed);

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
      this.base = null;
      this.set({ savedAt: null, failed: false });
    });
  };

  private save(): Promise<void> {
    clearTimeout(this.timer);
    return this.next(async () => {
      const { story, state } = this;
      if (state.place === "off") return;
      const copy = this.copy();
      if (state.place === "tab") {
        keepTabCopy(copy);
        this.base = copy.mark;
      } else {
        const kept = await keepCopy(copy, this.base);
        this.id = kept.id;
        this.base = kept.mark;
        dropTabCopy();
      }
      keepTab(this.id);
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

  private copy(): Copy {
    this.written += 1;
    return {
      id: this.id,
      title: this.story.title,
      savedAt: Date.now(),
      writer: this.writer,
      mark: `${this.writer}-${this.written}`,
      file: writeStory(this.story),
    };
  }

  private isBehind(): boolean {
    return this.story !== this.kept;
  }

  private set(changes: Partial<AutosaveState>): void {
    this.state = { ...this.state, ...changes };
    for (const listener of this.listeners) listener();
  }
}
