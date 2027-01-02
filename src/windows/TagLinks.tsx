import { useId, useRef, useState } from "react";
import { storyOrder } from "../model/sceneOrder.ts";
import { placesOf } from "../model/scenePlace.ts";
import type { Story, Tag } from "../model/story.ts";
import { addTaggedScene, linkTag, unlinkTag } from "../model/tagLinks.ts";
import { threads } from "../model/threads.ts";
import { chapterTitle, sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { focusBeside } from "../ui/focusBeside.ts";
import { LinkFields } from "../ui/LinkFields.tsx";
import { usePartName } from "../ui/partName.ts";
import { distinctTitles, scenePlaces } from "../ui/sceneMoves.ts";
import type { ViewProps } from "../view.ts";
import styles from "./TagInspector.module.css";
import { Tip } from "../ui/Tip.tsx";
import { TouchWord } from "../ui/TouchWord.tsx";

interface TagLinksProps extends Pick<
  ViewProps,
  "story" | "change" | "current" | "onOpen" | "onFollow"
> {
  readonly tag: Tag;
  readonly onSay: (words: string) => void;
}

/** The scenes that have a tag, with what it does in each, and the ways to give it to another. */
export function TagLinks(props: TagLinksProps) {
  const { story, change, tag, current, onOpen, onFollow, onSay } = props;
  const own = usePartName("Scenes with this tag");
  const list = useRef<HTMLUListElement>(null);
  const reading = useRef<HTMLButtonElement>(null);
  const scenes = threads(story).find((thread) => thread.tag.id === tag.id)?.scenes ?? [];
  const places = placesOf(story);
  const names = distinctTitles(
    scenes.map(({ scene }) => scene),
    scenePlaces(story),
  );
  return (
    <section aria-label={own} className={styles.part}>
      <h3>Scenes — {scenes.length} tagged</h3>
      {scenes.length === 0 && <p>No scene has this tag yet.</p>}
      <div>
        <button ref={reading} type="button" onClick={() => onFollow(tag.id)}>
          Read only its scenes
        </button>
      </div>
      <ul ref={list}>
        {scenes.map(({ scene, link, name }, at) => {
          const title = sceneTitle(scene);
          const own = names.get(scene.id) ?? title;
          const place = places.get(scene.id);
          return (
            <li key={scene.id} aria-label={own} className={styles.scene}>
              <div className={styles.row}>
                <button
                  type="button"
                  aria-current={scene.id === current}
                  aria-label={`${name} — ${own}`}
                  className={styles.title}
                  onClick={() => onOpen(scene.id)}
                >
                  {name} — {title}
                </button>
                <Tip>
                  <button
                    type="button"
                    aria-label={`Untag ${own}`}
                    onClick={() => {
                      if (!focusBeside(list.current, at)) reading.current?.focus();
                      attempt(story, change, (now) => unlinkTag(now, scene.id, tag.id));
                      onSay(`${tag.name} taken off ${own}.`);
                    }}
                  >
                    ×<TouchWord>Untag</TouchWord>
                  </button>
                </Tip>
              </div>
              <span className={styles.quiet}>
                {place
                  ? `${chapterTitle(place.chapter, story)}, scene ${place.number}`
                  : "Unplaced"}
              </span>
              <div className={styles.link}>
                <LinkFields
                  story={story}
                  change={change}
                  sceneId={scene.id}
                  link={link}
                  where={own}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <AddScene story={story} change={change} tag={tag} onSay={onSay} />
      <NewCard story={story} change={change} tag={tag} onSay={onSay} />
    </section>
  );
}

interface AddProps extends Pick<ViewProps, "change"> {
  readonly story: Story;
  readonly tag: Tag;
  readonly onSay: (words: string) => void;
}

/** Gives the tag to a scene that doesn't have it. */
function AddScene({ story, change, tag, onSay }: AddProps) {
  const [wanted, setWanted] = useState("");
  const others = storyOrder(story).filter(({ tags }) => tags.every((link) => link.tag !== tag.id));
  const names = distinctTitles(others, scenePlaces(story));
  const chosen = others.find(({ id }) => id === wanted)?.id ?? "";
  return (
    <form
      className={styles.row}
      onSubmit={(event) => {
        event.preventDefault();
        const edit = attempt(story, change, (now) => linkTag(now, chosen, tag.id));
        if (edit.ok) onSay(`${names.get(chosen)} now has ${tag.name}.`);
      }}
    >
      <select
        aria-label="Scene to add"
        className={styles.wide}
        required
        value={chosen}
        onChange={({ target }) => setWanted(target.value)}
      >
        <option value="">Choose a scene…</option>
        {others.map((scene) => (
          <option key={scene.id} value={scene.id}>
            {names.get(scene.id)}
          </option>
        ))}
      </select>
      <button type="submit">+ Add scene</button>
    </form>
  );
}

/** Asks for the title of a new scene that gets the tag. */
function NewCard({ story, change, tag, onSay }: AddProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const id = useId();
  return (
    <div className={styles.part}>
      <div>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? id : undefined}
          onClick={() => setIsOpen(!isOpen)}
        >
          + New unplaced card
        </button>
      </div>
      {isOpen && (
        <form
          id={id}
          className={styles.part}
          onSubmit={(event) => {
            event.preventDefault();
            const words = title.trim();
            if (words === "") return;
            const edit = attempt(story, change, (now) => addTaggedScene(now, tag.id, words));
            if (!edit.ok) return;
            setTitle("");
            onSay(`${words} added, with ${tag.name}.`);
          }}
        >
          <div className={styles.row}>
            <input
              type="text"
              aria-label="Title of the new card"
              placeholder="Title of the new card"
              autoComplete="off"
              required
              className={styles.wide}
              value={title}
              onChange={({ target }) => setTitle(target.value)}
            />
            <button type="submit">Create</button>
          </div>
          <p className={styles.quiet}>Unplaced scenes wait in Scenes until they are placed.</p>
        </form>
      )}
    </div>
  );
}
