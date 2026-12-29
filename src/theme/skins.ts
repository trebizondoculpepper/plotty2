/*
 * A skin is a style sheet in the folder `skins`, which names itself with `--skin-name`. Adding a file
 * there adds a skin. The one that the author chose is remembered on this device.
 */
import { useSyncExternalStore } from "react";
import { keepChoice, readChoice } from "../storage/device.ts";

interface Skin {
  /** The name of the file, which is remembered. */
  readonly id: string;
  readonly name: string;
  readonly styles: string;
}

const FIRST = "paper";
const CHOICE = "skin";

const files = import.meta.glob<string>("./skins/*.css", {
  query: "?inline",
  import: "default",
  eager: true,
});

/** The one that the app starts with, and then the others by name. */
export const SKINS: readonly Skin[] = Object.entries(files)
  .map(([path, styles]) => {
    const id = path.replace(/^.*\/|\.css$/g, "");
    return { id, name: /--skin-name: *"([^"]+)"/.exec(styles)?.[1] ?? id, styles };
  })
  .toSorted(
    (a, b) => Number(b.id === FIRST) - Number(a.id === FIRST) || a.name.localeCompare(b.name, "en"),
  );

const listeners = new Set<() => void>();
let worn = FIRST;

/** Puts a skin under the page, in place of the one before. */
function wear(id: string) {
  const skin = SKINS.find((each) => each.id === id) ?? SKINS[0];
  const sheet = document.getElementById("skin") ?? document.createElement("style");
  sheet.id = "skin";
  sheet.textContent = skin.styles;
  // Last, so that a skin can change every other style.
  document.head.append(sheet);
  worn = skin.id;
  for (const tell of listeners) tell();
}

/** Puts on the skin that this device remembers. */
export function wearChosenSkin(): void {
  wear(
    readChoice(
      CHOICE,
      SKINS.map(({ id }) => id),
      FIRST,
    ),
  );
}

export function chooseSkin(id: string): void {
  keepChoice(CHOICE, id);
  wear(id);
}

export function onSkinChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The id of the skin that is on. */
export function useSkin(): string {
  return useSyncExternalStore(onSkinChange, () => worn);
}
