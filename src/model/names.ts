/** A name as the author sees it: without spaces at the ends. */
export function cleanName(name: string): string {
  return name.trim();
}

/** Whether two names count as the same. Capitals and spaces at the ends make no difference. */
export function sameName(a: string, b: string): boolean {
  return comparable(a) === comparable(b);
}

function comparable(name: string): string {
  // The same accented letter can be written in two ways, which look alike.
  return cleanName(name).normalize("NFC").toLowerCase();
}
