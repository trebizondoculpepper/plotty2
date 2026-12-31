import { useId } from "react";
import { Header } from "react-aria-components/Header";
import { ListBox, ListBoxItem, ListBoxSection } from "react-aria-components/ListBox";
import type { Chapter, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { distinctTitles } from "../model/titles.ts";
import { Dot } from "./ColorDot.tsx";
import styles from "./DestinationChoice.module.css";
import { ownPaint } from "./paint.ts";
import menu from "./SceneMenu.module.css";

interface DestinationChoiceProps {
  readonly story: Story;
  /** The chapter that is chosen, or null for being in none. */
  readonly chapter: string | null;
  readonly onChoose: (chapter: string | null) => void;
}

interface Destination {
  readonly id: string;
  readonly chapter: Chapter | null;
  readonly title: string;
  /** Its name where the group isn't seen. */
  readonly name: string;
}

/** Scenes in no chapter. No chapter has this id, since each of theirs has some letters. */
const NONE = "";

/** A list of all chapters, in the book and outside it, with the colour and the title of each. */
export function DestinationChoice({ story, chapter, onChoose }: DestinationChoiceProps) {
  const label = useId();
  const list = (chapters: readonly Chapter[], before = ""): readonly Destination[] => {
    const titles = distinctTitles(chapters, story);
    return chapters.map((each, i) => ({
      ...{ id: each.id, chapter: each, title: titles[i], name: `${before}${titles[i]}` },
    }));
  };
  const none = { id: NONE, chapter: null, title: "Unplaced", name: "Unplaced" };
  const groups = [
    { name: "In the book", places: list(story.chapters) },
    { name: "Unplaced", places: [none, ...list(story.unplacedChapters, "Unplaced: ")] },
  ];
  return (
    <div className={styles.field}>
      <span id={label}>{divisionOf(story).One}</span>
      <ListBox
        aria-labelledby={label}
        // The window begins here, at the chapter that the scenes are in.
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- only inside a window that takes the focus
        autoFocus
        className={styles.list}
        selectionMode="single"
        selectionBehavior="replace"
        disallowEmptySelection
        selectedKeys={[chapter ?? NONE]}
        onSelectionChange={(keys) => {
          const [id] = keys;
          onChoose(id === NONE ? null : String(id));
        }}
      >
        {groups.map((group) => (
          <ListBoxSection key={group.name} id={group.name}>
            <Header className={styles.group}>{group.name}</Header>
            {group.places.map((place) => (
              <ListBoxItem
                key={place.id}
                id={place.id}
                textValue={place.title}
                aria-label={place.name}
                className={`${menu.item} ${styles.item}`}
              >
                {place.chapter && <Dot paint={ownPaint(place.chapter.color)} />}
                <span className={styles.title}>{place.title}</span>
                {place.id === (chapter ?? NONE) && <span aria-hidden="true">✓</span>}
              </ListBoxItem>
            ))}
          </ListBoxSection>
        ))}
      </ListBox>
    </div>
  );
}
