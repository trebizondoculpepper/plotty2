import type { Idea, Story } from "../../model/story.ts";
import { tagType } from "../../model/tagTypes.ts";
import { sceneTitle } from "../../model/titles.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Ideas.module.css";

interface BecameLinksProps extends Pick<ViewProps, "onOpen" | "onLibrary"> {
  readonly story: Story;
  readonly idea: Idea;
}

/** The scenes and tags that an idea became, under the names that they have now. */
export function BecameLinks({ story, idea, onOpen, onLibrary }: BecameLinksProps) {
  if (idea.became.length === 0) return null;
  return (
    <ul aria-label="What it became" className={styles.became}>
      {idea.became.map(({ kind, id }) => {
        const scene = story.scenes.find((each) => each.id === id);
        const tag = story.tags.find((each) => each.id === id);
        const type = tag && tagType(tag.type);
        return (
          <li key={id}>
            <button
              type="button"
              title={type && `Type: ${type.name}`}
              onClick={() => (kind === "scene" ? onOpen(id) : onLibrary(id))}
            >
              {scene && `Scene: ${sceneTitle(scene)}`}
              {tag && `Tag: ${tag.name}`}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
