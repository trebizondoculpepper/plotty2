/** Where an idea can be dropped, besides the board. */
export type DropPlace =
  | { readonly kind: "resolved" }
  /** It becomes a new scene. */
  | { readonly kind: "new" }
  | { readonly kind: "scene"; readonly id: string };

/** Marks what an idea can be dropped on, and whether one is held over it. */
export function dropProps(place: DropPlace, over: DropPlace | null) {
  return {
    "data-drop-idea": place.kind,
    "data-drop-id": idOf(place),
    "data-target": over?.kind === place.kind && idOf(over) === idOf(place),
  };
}

function idOf(place: DropPlace): string | undefined {
  return place.kind === "scene" ? place.id : undefined;
}

/** What can take an idea at a point of the page. A card that is dragged there doesn't cover it. */
export function placeUnder(x: number, y: number): DropPlace | null {
  const found = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-idea]");
  const { dropIdea: kind, dropId: id } = found?.dataset ?? {};
  if (kind === "resolved" || kind === "new") return { kind };
  return id === undefined ? null : { kind: "scene", id };
}
