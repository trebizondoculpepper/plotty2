import { SHEET } from "../model/drawing.ts";
import { wordsWithPassages } from "../model/ideas.ts";
import type { Idea } from "../model/story.ts";
import { Drawing } from "./Drawing.tsx";
import { FormattedText } from "./FormattedText.tsx";
import { tagType } from "../model/tagTypes.ts";
import styles from "./ResolvedIdea.module.css";

interface ResolvedIdeaProps {
  readonly idea: Idea;
  readonly name: string;
}

/** What can be read of an idea that is dealt with. */
export function ResolvedIdea({ idea, name }: ResolvedIdeaProps) {
  return (
    <>
      <FormattedText className={styles.words} text={wordsWithPassages(idea)} />
      {idea.drawing !== "" && (
        <svg
          className={styles.sketch}
          viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
          role="img"
          aria-label={`Sketch of ${name}`}
        >
          <Drawing drawing={idea.drawing} isSmall />
        </svg>
      )}
      <small>
        <span aria-hidden="true">{tagType(idea.type).icon} </span>
        {tagType(idea.type).name}
        {idea.reason !== "" && ` · ${idea.reason}`}
      </small>
    </>
  );
}
