import type { Story } from "../model/story.ts";
import { originOf } from "./history.ts";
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
  /** Writes one down. */
  readonly add: (words: string, options: { readonly at: number }) => void;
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
  /** When each change was written down last, by its words. */
  private readonly recent = new Map<string, number>();
  private lastTurn: { readonly words: string; readonly at: number } | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(options: EditLogOptions) {
    this.options = options;
  }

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
    } else if (before && originOf(before) === originOf(story)) {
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

  /** Writes down the step that could still have gone on. */
  readonly settle = () => {
    clearTimeout(this.timer);
    const { step } = this;
    this.step = null;
    if (!step) return;
    const { before, after, at } = step;
    const from = this.written?.before === before ? this.written.after : before;
    this.written = { before, after };
    const words = this.options.wordsFor(from, after, "logged");
    const last = this.recent.get(words);
    if (last !== undefined && at - last < AGAIN) return;
    this.recent.set(words, at);
    this.lastTurn = null;
    this.options.add(words, { at });
  };
}
