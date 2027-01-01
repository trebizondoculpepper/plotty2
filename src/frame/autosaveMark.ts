import type { AutosaveState } from "../state/autosave.ts";
import type { TabMark } from "./Tabs.tsx";

/** What there is to know about the copies from any view, or null while all is kept. */
export function autosaveMark({
  place,
  failed,
  leftOut,
  noSnapshot,
  isPending,
  gone,
}: AutosaveState): Pick<TabMark, "kind" | "words"> | null {
  if (gone === "trash") return { kind: "warning", words: "This story is in Trash." };
  if (gone === "deleted") return { kind: "warning", words: "This story was deleted." };
  if (place === "off") return { kind: "warning", words: "Autosave is off." };
  if (failed) return { kind: "warning", words: "Autosave is unavailable." };
  if (leftOut.length > 0) return { kind: "warning", words: "Not every picture is autosaved." };
  if (noSnapshot) return { kind: "warning", words: "No earlier state could be kept." };
  return isPending ? { kind: "waiting", words: "Changes are waiting to be autosaved." } : null;
}
