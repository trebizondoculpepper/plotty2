import { tagType } from "../model/tagTypes.ts";
import { useId } from "react";
import { linkable, linksOf } from "../model/ideaLinks.ts";
import type { Idea, Story } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import type { Linking } from "../ui/LinkWindow.tsx";
import { TYPE_WORDS } from "../ui/ideaTypes.ts";
import { usePartName } from "../ui/partName.ts";
import styles from "./IdeaInspector.module.css";

interface IdeaLinksProps {
  readonly story: Story;
  readonly idea: Idea;
  readonly names: ReadonlyMap<string, string>;
  readonly onLink: (linking: Linking) => void;
  /** Goes to a linked idea, wherever it is. */
  readonly onGoTo: (id: string) => void;
}

/** The links of an idea, and the buttons that make new ones. */
export function IdeaLinks(props: IdeaLinksProps) {
  const { story, idea, names, onLink, onGoTo } = props;
  const about = useId();
  const name = usePartName("Links");
  const links = linksOf(story, idea.id);
  return (
    <section aria-label={name} className={styles.links}>
      <div className={styles.row}>
        <button type="button" data-new-linked onClick={() => onLink({ kind: "new", id: idea.id })}>
          New linked idea…
        </button>
        {linkable(story, idea.id).length > 0 && (
          <button type="button" onClick={() => onLink({ kind: "to", id: idea.id })}>
            Link to…
          </button>
        )}
      </div>
      {links.length > 0 && (
        <ul>
          {links.map(({ idea: other, label }) => (
            <li key={other.id}>
              <button
                type="button"
                title="Edit the link"
                aria-describedby={`${about}-${other.id}`}
                onClick={() => onLink({ kind: "link", between: [idea.id, other.id] })}
              >
                {label !== "" && <small>{label}</small>}
                <span>{names.get(other.id)}</span>
              </button>
              <button
                type="button"
                aria-label={`Go to ${names.get(other.id)}`}
                aria-describedby={`${about}-${other.id}`}
                onClick={() => onGoTo(other.id)}
              >
                Go to
              </button>
              <small id={`${about}-${other.id}`}>{kindOf(story, other)}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** "Theme. Tag: Kindness repaid, Emotion." */
function kindOf(story: Story, idea: Idea): string {
  const type = TYPE_WORDS.find(([each]) => each === idea.type)?.[1];
  const things = [...idea.tags, ...idea.became.map(({ id }) => id)].flatMap((id) => {
    const scene = story.scenes.find((each) => each.id === id);
    const tag = story.tags.find((each) => each.id === id);
    if (scene) return ` Scene: ${sceneTitle(scene)}.`;
    return tag ? ` Tag: ${tag.name}, ${tagType(tag.type).name}.` : [];
  });
  return `${type}.${things.join("")}`;
}
