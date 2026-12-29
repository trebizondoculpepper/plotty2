export interface WebAddress {
  readonly href: string;
  /** Short enough for a line of its own in a list. */
  readonly shown: string;
}

const LONGEST = 38;

/** The web addresses in a text, each once. */
export function webAddresses(text: string): readonly WebAddress[] {
  const found = [...text.matchAll(/\bhttps?:\/\/[^\s<>"'“”‘’)\]]+/gi)]
    .map(([address]) => address.replace(/[.,;:!?]+$/, ""))
    .filter((address) => URL.canParse(address));
  return [...new Set(found)].map((href) => {
    const bare = href.replace(/^https?:\/\/(www\.)?/i, "");
    return { href, shown: bare.length > LONGEST ? `${bare.slice(0, LONGEST - 1)}…` : bare };
  });
}
