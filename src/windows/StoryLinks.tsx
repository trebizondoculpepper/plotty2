import { useState } from "react";
import { tagsOfIdea } from "../model/ideas.ts";
import type { Became, Idea, Story } from "../model/story.ts";
import { tagWords } from "../model/tags.ts";
import { tagType } from "../model/tagTypes.ts";
import { sceneTitle } from "../model/titles.ts";
import { focusBeside } from "../ui/focusBeside.ts";
import { usePartName } from "../ui/partName.ts";
import type { ViewProps } from "../view.ts";
import styles from "./IdeaInspector.module.css";
import { Tip } from "../ui/Tip.tsx";
import { TouchWord } from "../ui/TouchWord.tsx";

interface StoryLinksProps extends Pick<ViewProps, "onOpen" | "onOpenTag"> {
  readonly story: Story;
  readonly idea: Idea;
  readonly onTag: (tag: string) => void;
  /** Also gets the words for what is unlinked. */
  readonly onUnlink: (link: Became, name: string) => void;
}

/** The scenes and tags that an idea is linked to, under the names that they have now. */
export function StoryLinks({ story, idea, onOpen, onOpenTag, onTag, onUnlink }: StoryLinksProps) {
  const [chosen, setChosen] = useState("");
  const part = usePartName("In the story");
  const tags = tagsOfIdea(idea);
  const others = story.tags
    .filter(({ id }) => !tags.includes(id))
    .toSorted((a, b) => a.name.localeCompare(b.name));
  const links: readonly Became[] = [
    ...idea.tags.map((id): Became => ({ kind: "tag", id })),
    ...idea.became,
  ];
  if (links.length === 0 && story.tags.length === 0) return null;
  return (
    <section aria-label={part} className={styles.links}>
      <h3>In the story</h3>
      {links.length > 0 && (
        <ul>
          {links.map((link, at) => {
            const { kind, id } = link;
            const scene = story.scenes.find((each) => each.id === id);
            const tag = story.tags.find((each) => each.id === id);
            const name = scene ? sceneTitle(scene) : (tag?.name ?? "");
            return (
              <li key={id}>
                <button
                  type="button"
                  title={tag && `Type: ${tagType(tag.type).name}`}
                  onClick={() => (kind === "scene" ? onOpen(id) : onOpenTag(id))}
                >
                  {kind === "scene" ? "Scene" : "Tag"}: {name}
                </button>
                <Tip>
                  <button
                    type="button"
                    aria-label={
                      kind === "scene" ? `Unlink the scene ${name}` : `Remove the tag ${name}`
                    }
                    onClick={({ currentTarget }) => {
                      const section = currentTarget.closest("section");
                      if (!focusBeside(currentTarget.closest("ul"), at)) {
                        section?.querySelector("select")?.focus();
                      }
                      onUnlink(link, kind === "scene" ? `the scene ${name}` : `the tag ${name}`);
                    }}
                  >
                    ×<TouchWord>{kind === "scene" ? "Unlink" : "Remove"}</TouchWord>
                  </button>
                </Tip>
              </li>
            );
          })}
        </ul>
      )}
      {story.tags.length > 0 && (
        <form
          className={styles.row}
          onSubmit={(event) => {
            event.preventDefault();
            if (chosen === "") return;
            onTag(chosen);
            setChosen("");
          }}
        >
          <label>
            Tag{" "}
            <select required value={chosen} onChange={({ target }) => setChosen(target.value)}>
              <option value="">{others.length === 0 ? "It has every tag" : "Choose a tag…"}</option>
              {others.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tagWords(tag)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit">Add tag</button>
        </form>
      )}
    </section>
  );
}
