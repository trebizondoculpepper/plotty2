import type { Story } from "../model/story.ts";
import { isUnsaved, type Autosave, type AutosaveState } from "./autosave.ts";
import { originOf } from "./history.ts";

/** After so much time of changing a story without a save, the author is reminded. In milliseconds. */
const AFTER = 10 * 60_000;
/** The time goes on for this long after each change. */
const IDLE = 60_000;

/** The time since the last save of one story. */
interface Stretch {
  active: number;
  /** The author has closed the reminder. */
  isDismissed: boolean;
  /** Tells one version or file of the story from the next. */
  save: string;
}

/** What the author saved last of the story. */
const saveOf = ({ version, downloads }: AutosaveState) => [version?.at, downloads.at].join(" ");

/** Measures how long the author has been changing a story that is nowhere but in this page. */
export class SaveReminder {
  private readonly autosave: Autosave;
  private readonly listeners = new Set<() => void>();
  private readonly stretches = new WeakMap<Story, Stretch>();
  private story: Story;
  /** How many autosaves there were, of all stories together. */
  private saves: number;
  /** When the last change was, and from when on time isn't counted yet. Null while it stands still. */
  private running: { last: number; from: number } | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private isDue = false;

  constructor(autosave: Autosave) {
    this.autosave = autosave;
    this.story = autosave.storyNow();
    this.saves = autosave.getState().saves;
  }

  /** Begins to measure, and gives what ends it. */
  readonly start = () => {
    const stop = this.autosave.subscribe(this.look);
    document.addEventListener("visibilitychange", this.onVisible);
    this.look();
    return () => {
      stop();
      document.removeEventListener("visibilitychange", this.onVisible);
      this.pause();
    };
  };

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Whether the author should be reminded now. */
  readonly getState = () => this.isDue;

  /** Not again before the next save, and the changes after it. */
  readonly dismiss = () => {
    this.stretch().isDismissed = true;
    this.say();
  };

  private readonly onVisible = () => {
    if (document.visibilityState === "hidden") this.pause();
  };

  private stretch(): Stretch {
    const origin = originOf(this.story);
    const known = this.stretches.get(origin);
    if (known) return known;
    const save = saveOf(this.autosave.getState());
    const stretch = { active: 0, isDismissed: false, save };
    this.stretches.set(origin, stretch);
    return stretch;
  }

  /** Looks at the story and its copies, since one of them may have changed or time has passed. */
  private readonly look = () => {
    const story = this.autosave.storyNow();
    this.measure();
    if (story !== this.story) {
      const isSameBook = originOf(story) === originOf(this.story);
      if (!isSameBook) this.pause();
      this.story = story;
      const now = performance.now();
      // Opening a story, or going back to another one, is no change of it.
      if (isSameBook && document.visibilityState !== "hidden") {
        this.running = { last: now, from: now };
      }
    }
    const state = this.autosave.getState();
    const stretch = this.stretch();
    const save = saveOf(state);
    const isSaved = !isUnsaved(state);
    // Each autosave is told at once, and is one of the story that is open then.
    const isKept = state.saves !== this.saves;
    this.saves = state.saves;
    if (isSaved || isKept || save !== stretch.save) {
      this.stretches.set(originOf(story), { active: 0, isDismissed: false, save });
      // What came after that save is as old as the last change at most.
      if (isSaved) this.pause();
      else if (this.running) this.running.from = this.running.last;
    }
    this.plan();
    this.say();
  };

  /** Counts the time until now. After a minute without a change it stands still. */
  private measure(): void {
    if (!this.running) return;
    const { last, from } = this.running;
    const now = performance.now();
    // A device that slept wakes up much later.
    const end = Math.min(now, last + IDLE);
    this.stretch().active += Math.max(0, end - from);
    this.running = now < last + IDLE ? { last, from: now } : null;
  }

  private pause(): void {
    this.measure();
    this.running = null;
    this.plan();
  }

  private plan(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    if (!this.running) return;
    const { last, from } = this.running;
    const left = AFTER - this.stretch().active;
    if (left > 0) this.timer = setTimeout(this.look, Math.ceil(Math.min(left, last + IDLE - from)));
  }

  private say(): void {
    const { place, failed, leftOut } = this.autosave.getState();
    // The warning about that is there already, and says more.
    const isWarned = place !== "off" && (failed !== null || leftOut.length > 0);
    const { active, isDismissed } = this.stretch();
    const isDue = active >= AFTER && !isDismissed && !isWarned;
    if (isDue === this.isDue) return;
    this.isDue = isDue;
    for (const listener of this.listeners) listener();
  }
}
