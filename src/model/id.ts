const LETTERS = "0123456789abcdefghijklmnopqrstuvwxyz";
const LENGTH = 6;

/** A short id that nothing in `taken` has. The author never sees it. */
export function newId(taken: Iterable<string>): string {
  const used = new Set(taken);
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(LENGTH));
    const id = Array.from(bytes, (byte) => LETTERS[byte % LETTERS.length]).join("");
    if (!used.has(id)) return id;
  }
}
