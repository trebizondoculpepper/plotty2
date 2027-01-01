import { isAutosave, isRequest, isSave, type Entry } from "../storage/saves.ts";

/** What History shows as one: an entry, or a failure that went on. */
export interface HistoryRow {
  /** The newest of them. */
  readonly entry: Entry;
  readonly times: number;
  /** The first of them. */
  readonly first: Entry;
}

/**
 * Makes one row of a failure that goes on. An autosave that fails, or that lacks pictures, belongs to
 * the one before it if none has worked in between, whatever else was done. Any other error does if
 * nothing was in between. Takes the newest first, and gives them so.
 */
export function rowsOf(entries: readonly Entry[]): readonly HistoryRow[] {
  const rows: HistoryRow[] = [];
  /** Where the row of each kind of autosave that fails is, until one that worked. */
  const failing = new Map<string, number>();
  let last: Entry | undefined;
  for (const entry of entries) {
    let at: number | undefined;
    if (isSave(entry) && isAutosave(entry)) {
      const { to, outcome } = entry;
      if (outcome === "saved") failing.clear();
      // It was kept, so what failed before is over, apart from the pictures.
      if (outcome === "partly") {
        for (const kind of failing.keys()) if (!kind.endsWith(" partly")) failing.delete(kind);
      }
      if (outcome !== "saved") {
        const kind = `${to} ${outcome}`;
        at = failing.get(kind);
        if (at === undefined) failing.set(kind, rows.length);
      }
    } else if (last && isAgain(last, entry)) at = rows.length - 1;
    const row = at === undefined ? undefined : rows[at];
    if (at === undefined || !row) rows.push({ entry, times: 1, first: entry });
    else rows[at] = { ...row, times: row.times + 1, first: entry };
    last = entry;
  }
  return rows;
}

/** A request has none, since each try is a row of its own. */
const nameOf = (entry: Entry) => (isRequest(entry) ? null : isSave(entry) ? entry.to : entry.words);

const isAgain = (one: Entry, other: Entry) =>
  one.details !== undefined &&
  nameOf(one) === nameOf(other) &&
  one.details.failure === other.details?.failure;
