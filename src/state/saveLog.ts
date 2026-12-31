import { deleteSaves, keepSaves, keepTabSaves, readSaves, type Save } from "../storage/saves.ts";
import type { AutosavePlace } from "./autosave.ts";

/**
 * Remembers what came of saving, where the copies are kept. Only this page knows of what the
 * browser refuses to keep. Nothing here ever holds up the saving itself.
 */
export class SaveLog {
  private ofPage: readonly Save[] = [];
  private queue: Promise<void> = Promise.resolve();

  readonly add = (save: Save, place: AutosavePlace) => {
    this.ofPage = [...this.ofPage, save];
    this.keep([save], place);
  };

  /** The story goes on with a copy of its own. What this page knows of the one before is true of both. */
  readonly part = (from: string, to: string, place: AutosavePlace) => {
    const past = this.ofPage
      .filter(({ story }) => story === from)
      .map((save) => ({ ...save, id: `${save.id}.${to}`, story: to }));
    this.ofPage = [...this.ofPage, ...past];
    this.keep(past, place);
  };

  /** Lets go of what belongs to stories that have no copy any more. */
  readonly tidy = (stories: readonly string[]) => this.next(() => deleteSaves(stories));

  readonly clear = () => {
    this.ofPage = [];
    return this.next(() => deleteSaves());
  };

  /** All that is known of one story, the newest first. */
  readonly of = async (story: string): Promise<readonly Save[]> => {
    await this.queue;
    const kept = await readSaves(story);
    // What was written down first counts, since a copy that opens again only says that it is there.
    const all = [...this.ofPage.filter((save) => save.story === story), ...kept];
    const each = new Map(all.map((save) => [save.id, save]));
    return [...each.values()].sort((a, b) => b.at - a.at);
  };

  private keep(saves: readonly Save[], place: AutosavePlace) {
    if (place === "browser") void this.next(() => keepSaves(saves));
    if (place === "tab") void this.next(() => keepTabSaves(saves));
  }

  private next(run: () => void | Promise<void>): Promise<void> {
    this.queue = this.queue.then(run).catch(() => undefined);
    return this.queue;
  }
}
