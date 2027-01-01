import { isOfStory, type TagTypeId } from "../../model/tagTypes.ts";

/** Whether tags of a kind show. Until the author chooses kinds, all do that are about the story. */
export function showsKind(chosen: readonly TagTypeId[], kind: TagTypeId): boolean {
  return chosen.length === 0 ? isOfStory(kind) : chosen.includes(kind);
}
