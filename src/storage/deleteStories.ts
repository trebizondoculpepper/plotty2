import { deleteCopiesOf, readTab, readTabCopy } from "./copies.ts";
import { deleteSavesOf } from "./saves.ts";
import { dropScreensOf, dropTabScreen } from "./screens.ts";
import { deleteSnapshotsOf } from "./snapshots.ts";
import { dropLastUndosOf, dropTabUndo, dropUndo } from "./undo.ts";
import { deleteVersionsOf } from "./versions.ts";

/**
 * Deletes everything that the browser has of these stories, for good. The copies go last, so that
 * what is left after a failure still shows, and can be deleted again. Throws when something is left.
 */
export async function deleteStories(ids: readonly string[]): Promise<void> {
  if (ids.includes(readTabCopy()?.id ?? "")) dropTabUndo();
  dropLastUndosOf(ids);
  dropScreensOf(ids);
  if (ids.includes(readTab() ?? "")) dropTabScreen();
  await Promise.all([
    deleteVersionsOf(ids),
    deleteSnapshotsOf(ids),
    deleteSavesOf(ids),
    ...ids.map(dropUndo),
  ]);
  await deleteCopiesOf(ids);
}
