import type { Autosave } from "../state/autosave.ts";

/** Moves every story to Trash and empties it, also the one that is open. */
export async function deleteAll(autosave: Autosave): Promise<boolean> {
  const ids = (await autosave.shelf()).books.map(({ id }) => id);
  const moved = await autosave.moveToTrash(ids);
  return moved !== null && autosave.emptyTrash(moved);
}
