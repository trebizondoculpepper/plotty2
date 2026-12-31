import type { Story } from "../model/story.ts";
import { originOf, type History } from "./history.ts";
import { entriesOf, keepEntries } from "./stepEntries.ts";
import type { Turn } from "./useStory.ts";

/** Changes that are closer together than this, in milliseconds, are one step. See `history.ts`. */
const TOGETHER = 700;
/** The same words again within this time aren't written down again. */
const AGAIN = 5 * 60_000;

interface Now {
  readonly story: Story;
  /** The story before the last step, or null when there was none. */
  readonly before: Story | null;
  readonly turn: Turn | null;
}

interface EditLogOptions {
  /** Writes one down, and gives its id. */
  readonly add: (words: string, options: { readonly at: number }) => string;
  /** Marks one as undone, or takes the mark away. */
  readonly mark: (id: string, isUndone: boolean) => void;
  readonly wordsFor: (before: Story, after: Story, manner: "logged" | "turned") => string;
}

/** Writes down what is done to a story, one entry for each step of Undo. */
export class EditLog {
  private readonly options: EditLogOptions;
  private seen: Story | null = null;
  private step: { readonly before: Story; readonly after: Story; readonly at: number } | null =
    null;
  /** The step that was written down last. When it goes on after all, only what is new counts. */
  private written: { readonly before: Story; readonly after: Story } | null = null;
  /** When each change was written down last, by its words, and its id. */
  private readonly recent = new Map<string, { readonly at: number; readonly id: string }>();
  /**
   * The steps that an entry is about and that aren't undone, by their numbers. Writing in one scene
   * can be several. The stories themselves would stay in memory here after Undo let go of them.
   */
  private readonly stepsOf = new Map<string, Set<number>>();
  /** The number of each step, by the story before it. */
  private readonly numbers = new WeakMap<Story, number>();
  private numbered = 0;
  private lastTurn: { readonly words: string; readonly at: number } | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(options: EditLogOptions) {
    this.options = options;
  }

  /**
   * What was done to a story before it opened, for when that is undone or done again. It can have
   * been open on this page already. Then these steps take the place of the same ones from before.
   */
  readonly know = ({ past, story, future }: Pick<History, "past" | "story" | "future">) => {
    const done = new Set(past);
    const known = new Map<string, Set<number>>();
    for (const before of [...past, story, ...future]) {
      for (const id of entriesOf(before)) {
        const steps = known.get(id) ?? new Set();
        if (done.has(before)) steps.add(this.numberOf(before));
        known.set(id, steps);
      }
    }
    for (const [id, steps] of known) this.stepsOf.set(id, steps);
  };

  /** The story is this now. Another story in its place is for who put it there to write down. */
  readonly follow = ({ story, before, turn }: Now) => {
    const { seen } = this;
    if (seen === story) return;
    this.seen = story;
    if (seen === null) return;
    const at = Date.now();
    if (turn) {
      this.settle();
      this.written = null;
      // What was undone and is done again is news.
      this.recent.clear();
      const words = `${turn.how}. ${this.options.wordsFor(turn.before, turn.after, "turned")}`;
      const { lastTurn } = this;
      this.lastTurn = { words, at };
      if (lastTurn?.words !== words || at - lastTurn.at >= AGAIN) this.options.add(words, { at });
      if (turn.how === "Undone") this.undone(turn.after);
      else this.redone(turn.before);
    } else if (before && originOf(seen) === originOf(story)) {
      if (this.step?.before !== before) this.settle();
      this.step = { before, after: story, at };
      clearTimeout(this.timer);
      this.timer = setTimeout(this.settle, TOGETHER);
    } else {
      this.settle();
      this.written = null;
      this.recent.clear();
      this.lastTurn = null;
    }
  };

  /** An entry is undone once all its steps are. */
  private undone(before: Story) {
    for (const id of entriesOf(before)) {
      const steps = this.stepsOf.get(id);
      if (steps?.delete(this.numberOf(before)) && steps.size === 0) this.options.mark(id, true);
    }
  }

  private redone(before: Story) {
    for (const id of entriesOf(before)) {
      const steps = this.stepsOf.get(id);
      if (steps?.size === 0) this.options.mark(id, false);
      steps?.add(this.numberOf(before));
    }
  }

  /** Remembers which entry a step is in. One that goes on after all can have several. */
  private file(before: Story, id: string, goesOn: boolean) {
    const others = goesOn ? entriesOf(before) : [];
    keepEntries(before, [...new Set([...others, id])]);
    const steps = this.stepsOf.get(id) ?? new Set();
    this.stepsOf.set(id, steps.add(this.numberOf(before)));
  }

  private numberOf(before: Story): number {
    const known = this.numbers.get(before);
    if (known !== undefined) return known;
    this.numbered += 1;
    this.numbers.set(before, this.numbered);
    return this.numbered;
  }

  /** Writes down the step that could still have gone on. */
  readonly settle = () => {
    clearTimeout(this.timer);
    const { step } = this;
    this.step = null;
    if (!step) return;
    const { before, after, at } = step;
    const goesOn = this.written?.before === before;
    const from = goesOn && this.written ? this.written.after : before;
    this.written = { before, after };
    const words = this.options.wordsFor(from, after, "logged");
    const last = this.recent.get(words);
    if (last !== undefined && at - last.at < AGAIN) {
      this.file(before, last.id, goesOn);
      return;
    }
    this.lastTurn = null;
    const id = this.options.add(words, { at });
    this.recent.set(words, { at, id });
    this.file(before, id, goesOn);
  };
}
