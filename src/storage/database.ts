/** Where things of one kind are in the browser. Each kind has a database of its own. */
export interface StoreName {
  readonly database: string;
  readonly store: string;
  /** The field that tells one thing from another. */
  readonly key: string;
  /** A field to look things up by, which several can have in common. */
  readonly group?: string;
}

/** How long the browser gets to open its database, in milliseconds. */
const PATIENCE = 4000;

/**
 * How long one step may take, in milliseconds. Long, since a story with many pictures can be slow to
 * write. Without a limit everything behind it would wait for ever: when the browser clears its data
 * at the wrong moment, it can leave a step without an end.
 */
const LONGEST_STEP = 30_000;

/** Does something with a store as one step, which happens as a whole or not at all. */
export async function inStore<Result>(
  name: StoreName,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => Promise<Result>,
): Promise<Result> {
  const database = await open(name);
  try {
    const transaction = database.transaction(name.store, mode);
    const finished = new Promise<void>((resolve, reject) => {
      const fail = () => reject(transaction.error ?? new Error("The browser kept nothing"));
      transaction.addEventListener("complete", () => resolve());
      // A request that fails ends in this too, and only then is its reason known here.
      transaction.addEventListener("abort", fail);
    });
    const done = Promise.all([run(transaction.objectStore(name.store)), finished]);
    const [result] = await inTime(transaction, done);
    return result;
  } finally {
    database.close();
  }
}

/** What comes of a step, or an error when it takes too long. Nothing of it is kept then. */
async function inTime<Result>(transaction: IDBTransaction, done: Promise<Result>): Promise<Result> {
  let late: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<never>((_, reject) => {
    late = setTimeout(() => {
      reject(new Error("The browser doesn't finish"));
      try {
        transaction.abort();
      } catch {
        // It is past the point where it can be taken back.
      }
    }, LONGEST_STEP);
  });
  try {
    return await Promise.race([done, tooLong]);
  } finally {
    clearTimeout(late);
  }
}

/*
 * The version stays 1. With a higher one, tabs that are still open on an older Plotty could keep
 * nothing any more. Something new gets a database of its own instead.
 */
function open({ database, store, key, group }: StoreName): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    const late = setTimeout(() => reject(new Error("The browser doesn't answer")), PATIENCE);
    request.addEventListener("upgradeneeded", () => {
      const made = request.result.createObjectStore(store, { keyPath: key });
      if (group !== undefined) made.createIndex(group, group);
    });
    request.addEventListener("success", () => {
      clearTimeout(late);
      resolve(request.result);
    });
    request.addEventListener("error", () => {
      clearTimeout(late);
      reject(request.error ?? new Error("The browser has no database"));
    });
  });
}

export function answer<Result>(request: IDBRequest<Result>): Promise<Result> {
  return new Promise((resolve, reject) => {
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () => reject(request.error ?? new Error("No answer")));
  });
}
