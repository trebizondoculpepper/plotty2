import { isRecord } from "../storage/copy.ts";

/** How long the other pages get to say that they have a story open, in milliseconds. */
const PATIENCE = 300;
/** How long the one that has it gets to rename and keep it. */
const MORE_PATIENCE = 5000;

interface PagesOptions {
  /** Another page has written the copy with this id. */
  readonly onWritten: (id: string) => void;
  /** Another page moved something to Trash or out of it, or deleted it there. */
  readonly onTrashed: () => void;
  /** Whether this page has the story open, and keeps it in the browser. */
  readonly holds: (id: string) => boolean;
  /** Gives the story that is open another title, and says whether it is kept. */
  readonly rename: (id: string, title: string) => Promise<boolean>;
}

/**
 * What the open pages of Plotty tell each other. A story that another page has open is renamed
 * there, since each of the two would otherwise go on with a copy of its own.
 */
export class Pages {
  private readonly channel =
    typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("plotty-copies");
  private asked = 0;
  private readonly page: string;

  constructor(page: string, { onWritten, onTrashed, holds, rename }: PagesOptions) {
    this.page = page;
    this.channel?.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
      // Pages with an older Plotty know only this.
      if (typeof data === "string") onWritten(data);
      if (!isRecord(data)) return;
      if (data.what === "trash") onTrashed();
      const { ask, id, title, of } = data;
      if (typeof ask !== "string" || typeof id !== "string") return;
      if (data.what === "who has it" && holds(id)) {
        this.channel?.postMessage({ what: "here", ask, id, of: page });
      }
      if (data.what === "rename" && of === page && typeof title === "string") {
        void rename(id, title).then((isDone) =>
          this.channel?.postMessage({ what: "done", ask, id, isDone }),
        );
      }
    });
  }

  readonly written = (id: string) => this.channel?.postMessage(id);

  readonly trashed = () => this.channel?.postMessage({ what: "trash" });

  /** Has one of the other pages rename a story. Gives null when none has it open. */
  readonly rename = async (id: string, title: string): Promise<boolean | null> => {
    const { channel } = this;
    if (!channel) return null;
    this.asked += 1;
    const ask = `${this.page}-${this.asked}`;
    // Of several, the first one that answers.
    const here = this.hear(ask, "here", PATIENCE);
    channel.postMessage({ what: "who has it", ask, id });
    const found = await here;
    if (!found) return null;
    const done = this.hear(ask, "done", MORE_PATIENCE);
    channel.postMessage({ what: "rename", ask, id, title, of: found.of });
    return (await done)?.isDone === true;
  };

  private hear(ask: string, what: string, patience: number) {
    return new Promise<Readonly<Record<string, unknown>> | null>((resolve) => {
      const end = (found: Readonly<Record<string, unknown>> | null) => {
        clearTimeout(late);
        this.channel?.removeEventListener("message", onMessage);
        resolve(found);
      };
      const onMessage = ({ data }: MessageEvent<unknown>) => {
        if (isRecord(data) && data.ask === ask && data.what === what) end(data);
      };
      const late = setTimeout(() => end(null), patience);
      this.channel?.addEventListener("message", onMessage);
    });
  }
}
