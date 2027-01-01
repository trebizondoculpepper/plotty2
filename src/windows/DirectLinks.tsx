import { useId, useMemo, useState } from "react";
import type { Belonging, Idea, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { ChooseLink } from "../ui/ChooseLink.tsx";
import { focusBeside } from "../ui/focusBeside.ts";
import { linkThings } from "../ui/linkThings.ts";
import { usePartName } from "../ui/partName.ts";
import styles from "./IdeaInspector.module.css";

interface DirectLinksProps {
  readonly story: Story;
  readonly idea: Idea;
  /** What to call the idea. */
  readonly name: string;
  readonly onOpenScene: (id: string) => void;
  readonly onOpenChapter: (id: string) => void;
  /** Also gets what to call the other side. Says whether it was done. */
  readonly onLink: (link: Belonging, name: string) => boolean;
  readonly onUnlink: (link: Belonging, name: string) => void;
}

/** The scenes and chapters that an idea belongs to, and the book. What it became is in `StoryLinks`. */
export function DirectLinks(props: DirectLinksProps) {
  const { story, idea, name, onOpenScene, onOpenChapter, onLink, onUnlink } = props;
  const [isChoosing, setIsChoosing] = useState(false);
  const heading = useId();
  const { many, one } = divisionOf(story);
  const part = usePartName(`Linked scenes, ${many} and book`);
  const { kind, chapters, unplacedChapters, scenes } = story;
  // Naming them all takes a while in a long story, and they don't change while an idea is written.
  const things = useMemo(
    () => linkThings({ kind, chapters, unplacedChapters, scenes }),
    [kind, chapters, unplacedChapters, scenes],
  );
  const links = idea.belongsTo.flatMap(({ id }) => things.find((thing) => thing.id === id) ?? []);
  return (
    <section aria-label={part} className={styles.links}>
      {/* It gets the focus when the Inspector closes that a link opened, and the link is gone. */}
      <h3 id={heading} tabIndex={-1}>
        Linked scenes, {many} and book
      </h3>
      {links.length > 0 && (
        <ul>
          {links.map((link, at) => (
            <li key={link.id}>
              {link.kind === "book" ? (
                // The book has no Inspector to open.
                <span>{link.name}</span>
              ) : (
                <button
                  type="button"
                  data-or-focus={heading}
                  onClick={() => (link.kind === "scene" ? onOpenScene : onOpenChapter)(link.id)}
                >
                  {link.name}
                </button>
              )}
              <button
                type="button"
                aria-label={`Unlink ${link.name}`}
                onClick={({ currentTarget }) => {
                  const section = currentTarget.closest("section");
                  if (!focusBeside(currentTarget.closest("ul"), at)) {
                    section?.querySelector<HTMLElement>("[data-link-more]")?.focus();
                  }
                  onUnlink(link, link.name);
                }}
              >
                Unlink
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.row}>
        <button type="button" data-link-more onClick={() => setIsChoosing(true)}>
          Link to scene, {one} or book…
        </button>
      </div>
      {isChoosing && (
        <ChooseLink
          title={`Link “${name}” to a scene, ${one} or the book`}
          what={`Scene, ${one} or book`}
          find={`Find a scene or ${one}`}
          choices={things.map((thing) => ({
            ...thing,
            isLinked: idea.belongsTo.some(({ id }) => id === thing.id),
          }))}
          counted={(number) => `${number} found`}
          none={`No scenes or ${many} match.`}
          onLink={({ id, name: chosen }) => {
            const thing = things.find((each) => each.id === id);
            if (thing && onLink(thing, chosen)) setIsChoosing(false);
          }}
          onClose={() => setIsChoosing(false)}
        />
      )}
    </section>
  );
}
