import { tagType } from "../model/tagTypes.ts";
import { useMemo } from "react";
import type { NameProps } from "../editor/RichTextEditor.tsx";
import { nameFinder } from "../model/findNames.ts";
import type { Scene } from "../model/story.ts";
import { linkTag, unlinkTag } from "../model/tagLinks.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";

/** What a text of a scene has to know to find the names of tags in it. */
export function useSceneNames(
  { story, change }: Pick<ViewProps, "story" | "change">,
  scene: Scene,
): NameProps {
  const finder = useMemo(() => nameFinder(story.tags), [story.tags]);
  const linked = useMemo(() => new Set(scene.tags.map(({ tag }) => tag)), [scene.tags]);
  const tags = story.tags.map(({ id, name, type }) => ({
    id,
    name,
    type: tagType(type).name,
  }));
  return {
    finder,
    linked,
    tags,
    onTurn: (tag, on) =>
      void attempt(story, change, (now) =>
        on ? linkTag(now, scene.id, tag) : unlinkTag(now, scene.id, tag),
      ),
  };
}
