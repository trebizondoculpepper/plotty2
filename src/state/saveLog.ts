import {
  deleteSaves,
  dropEntries,
  isSave,
  keepSaves,
  keepTabSaves,
  markEntries,
  readSaves,
  sharedSaves,
  type Entry,
} from "../storage/saves.ts";
import type { AutosavePlace } from "./autosave.ts";

/**
 * Remembers what happened to each story, where the copies are kept. Only this page knows of what the
 * browser refuses to keep. Nothing here ever holds up the saving itself.
 */
export class SaveLog {
  private ofPage: readonly Entry[] = [];
  private queue: Promise<void> = Promise.resolve();

  readonly add = (save: Entry, place: AutosavePlace) => {
    this.ofPage = [...this.ofPage, save];
    this.keep([save], place);
  };

  /**
   * The story goes on with a copy of its own. What this page knows of the one before is true of both,
   * and so is what came before the last copy that they share, whose mark is `base`. What was done
   * here after that copy was only done to the story that goes on from here.
   */
  readonly part = (from: string, to: string, base: string | null, place: AutosavePlace) => {
    void this.next(async () => {
      const own = this.ofPage.filter(({ story }) => story === from);
      const { past, since } = await sharedSaves(from, to, base, own);
      const done = own.filter((each) => !isSave(each) && each.at > since).map(({ id }) => id);
      this.ofPage = [...this.ofPage.filter(({ id }) => !done.includes(id)), ...past];
      await dropEntries(done);
      if (place === "browser") await keepSaves(past);
      if (place === "tab") keepTabSaves(past);
    });
  };

  /**
   * What was written down with this id was undone, or done again. Where the story went on with a copy
   * of its own, its entry has a longer id, which begins with this one.
   */
  readonly mark = (story: string, id: string, isUndone: boolean) => {
    const isIt = (entry: Entry) =>
      entry.story === story && (entry.id === id || entry.id.startsWith(`${id}.`));
    void this.next(async () => {
      this.ofPage = this.ofPage.map((entry) => (isIt(entry) ? { ...entry, isUndone } : entry));
      const kept = (await readSaves(story)).filter(isIt);
      await markEntries(
        kept.map((entry) => entry.id),
        isUndone,
      );
    });
  };

  /** Lets go of what belongs to stories that have no copy any more. */
  readonly tidy = (stories: readonly string[]) => this.next(() => deleteSaves(stories));

  /** These stories were deleted, and what the browser had of this with them. */
  readonly forget = (stories: readonly string[]) => {
    this.ofPage = this.ofPage.filter(({ story }) => !stories.includes(story));
  };

  /** All that is known of one story, the newest first. */
  readonly of = async (story: string): Promise<readonly Entry[]> => {
    await this.queue;
    const all = this.withPage(story, await readSaves(story));
    // At the same moment, the save is of what was done.
    return all.sort((a, b) => b.at - a.at || Number(isSave(b)) - Number(isSave(a)));
  };

  /** What was written down first counts, since a copy that opens again only says that it is there. */
  private withPage(story: string, kept: readonly Entry[]): Entry[] {
    const all = [...this.ofPage.filter((save) => save.story === story), ...kept];
    return [...new Map(all.map((save) => [save.id, save])).values()];
  }

  private keep(saves: readonly Entry[], place: AutosavePlace) {
    if (place === "browser") void this.next(() => keepSaves(saves));
    if (place === "tab") void this.next(() => keepTabSaves(saves));
  }

  private next(run: () => void | Promise<void>): Promise<void> {
    this.queue = this.queue.then(run).catch(() => undefined);
    return this.queue;
  }
}
