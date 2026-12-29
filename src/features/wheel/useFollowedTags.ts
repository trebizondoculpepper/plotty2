import { useMemo, useState } from "react";
import { inThreadOrder, isChosen } from "../../model/tagChoice.ts";
import { threads } from "../../model/threads.ts";
import type { ViewProps } from "../../view.ts";

/** The chosen tags for Threads mode, and which of them stand out. */
export function useFollowedTags(
  { story, tagChoice, pickedTags, onPickTags }: ViewProps,
  hasThreads: boolean,
) {
  /** The tags of what the pointer is over. */
  const [hovered, setHovered] = useState<readonly string[]>([]);
  // Without Threads mode there is nothing to follow.
  const followed = useMemo(
    () =>
      hasThreads
        ? inThreadOrder(threads(story), tagChoice.order).filter((one) => isChosen(tagChoice, one))
        : [],
    [hasThreads, story, tagChoice],
  );
  const picked = followed.map(({ tag }) => tag.id).filter((id) => pickedTags.includes(id));
  const standOut = hovered.length > 0 ? hovered : picked;
  /** The tags of a scene that show. */
  const tagsOf = (id: string) =>
    followed.flatMap(({ tag, scenes: own }) =>
      own.some(({ scene }) => scene.id === id) ? [tag.id] : [],
    );
  /** Picks tags out, or lets them go if all of them were. */
  function toggle(tags: readonly string[]) {
    if (tags.length === 0) return;
    const others = picked.filter((id) => !tags.includes(id));
    onPickTags(tags.every((id) => picked.includes(id)) ? others : [...others, ...tags]);
  }
  return { followed, picked, standOut, tagsOf, toggle, setHovered };
}

export type FollowedTags = ReturnType<typeof useFollowedTags>;
