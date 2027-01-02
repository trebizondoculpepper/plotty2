// A drawing with a name, which no image is needed for.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useContext } from "react";
import type { Belonging } from "../model/story.ts";
import { BulbShape } from "./BulbShape.tsx";
import { IdeaLightsContext, linkedWords } from "./ideaLights.ts";
import styles from "./IdeaBulb.module.css";
import { Tip } from "./Tip.tsx";

interface IdeaBulbProps {
  /** The scene or chapter. */
  readonly link: Belonging;
  /** The title of that. */
  readonly name: string;
  /**
   * It is an option of a list, which can hold no button. There the bulb is for the pointer, and the
   * menu has the same.
   */
  readonly isInOption?: boolean;
}

/** Shows that ideas are linked to a scene or chapter, and opens them. Without any it isn't there. */
export function IdeaBulb({ link, name, isInOption = false }: IdeaBulbProps) {
  const { counts, onOpen } = useContext(IdeaLightsContext);
  const ideas = counts.get(link.id) ?? 0;
  if (ideas === 0) return null;
  const words = linkedWords(ideas);
  const props = {
    "data-bulb": link.id,
    className: styles.bulb,
    onClick: () => onOpen(link),
    // The first click did it already.
    onDoubleClick: (event: { stopPropagation: () => void }) => event.stopPropagation(),
  };
  const shape = (
    <svg viewBox="-8 -8 16 16" aria-hidden="true">
      <BulbShape />
    </svg>
  );
  if (isInOption) {
    return (
      // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- the menu has it for the keys
      <span {...props} title={words} role="img" aria-label={words}>
        {shape}
      </span>
    );
  }
  return (
    <Tip>
      <button {...props} type="button" aria-label={`Linked ideas of ${name} (${ideas})`}>
        {shape}
      </button>
    </Tip>
  );
}
