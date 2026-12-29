import { webAddresses } from "../model/links.ts";

/** The web addresses in a plain text. The other site isn't told where a visitor came from. */
export function WebLinks({ text }: { readonly text: string }) {
  const links = webAddresses(text);
  if (links.length === 0) return null;
  return (
    <ul>
      {links.map(({ href, shown }) => (
        <li key={href}>
          <a href={href} target="_blank" rel="noopener noreferrer">
            {shown}
          </a>
        </li>
      ))}
    </ul>
  );
}
