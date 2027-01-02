import { tagColor } from "../model/tags.ts";
import { TagName } from "./TagName.tsx";
import { useId, useRef, useState } from "react";
import type { Scene } from "../model/story.ts";
import { linkTagNamed, unlinkTag } from "../model/tagLinks.ts";
import { attempt } from "../state/attempt.ts";
import { LinkFields } from "./LinkFields.tsx";
import { Said } from "./Said.tsx";
import { useSaid } from "./useSaid.ts";
import type { ViewProps } from "../view.ts";
import { usePartName } from "./partName.ts";
import styles from "./SceneTags.module.css";
import { Tip } from "./Tip.tsx";
import { TouchWord } from "./TouchWord.tsx";

interface SceneTagsProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
  /** What tells it from the tags of other scenes on the page. */
  readonly label?: string;
}

/** The tags of a scene, each with what it does there, and a field for one more. */
export function SceneTags({ story, change, scene, label = "Tags" }: SceneTagsProps) {
  const own = usePartName(label);
  const id = useId();
  const [name, setName] = useState("");
  const [said, setSaid] = useSaid();
  const field = useRef<HTMLInputElement>(null);
  const has = (tagId: string) => scene.tags.some(({ tag }) => tag === tagId);
  return (
    <section aria-label={own} className={styles.tags}>
      <h3>Tags</h3>
      {scene.tags.length > 0 && (
        <ul>
          {scene.tags.map((link) => {
            const tag = story.tags.find((each) => each.id === link.tag);
            if (!tag) return null;
            return (
              <li key={tag.id} data-link={tag.id} className={styles.tag} aria-label={tag.name}>
                <span
                  data-tag-border
                  className={styles.name}
                  style={{ borderColor: tagColor(tag) }}
                >
                  <TagName tag={tag} />
                </span>
                <LinkFields
                  story={story}
                  change={change}
                  sceneId={scene.id}
                  link={link}
                  where={tag.name}
                />
                <Tip>
                  <button
                    type="button"
                    aria-label={`Untag ${tag.name}`}
                    onClick={() => {
                      attempt(story, change, (now) => unlinkTag(now, scene.id, tag.id));
                      setSaid(`${tag.name} taken off.`);
                      field.current?.focus();
                    }}
                  >
                    ×<TouchWord>Untag</TouchWord>
                  </button>
                </Tip>
              </li>
            );
          })}
        </ul>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const edit = attempt(story, change, (now) => linkTagNamed(now, scene.id, name));
          if (!edit.ok) return;
          setName("");
          setSaid(`Tagged ${edit.story.tags.find(({ id }) => id === edit.thing.tag)?.name}.`);
        }}
      >
        <input
          ref={field}
          type="text"
          aria-label="+ tag"
          placeholder="+ tag"
          autoComplete="off"
          list={id}
          value={name}
          onChange={({ target }) => setName(target.value)}
        />
        <datalist id={id}>
          {story.tags
            .filter((tag) => !has(tag.id))
            .map((tag) => (
              <option key={tag.id}>{tag.name}</option>
            ))}
        </datalist>
      </form>
      <Said>{said}</Said>
    </section>
  );
}
