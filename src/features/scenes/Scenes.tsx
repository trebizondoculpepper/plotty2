import { useState } from "react";
import type { ViewProps } from "../../view.ts";
import { Cards } from "./Cards.tsx";
import { Overview } from "./Overview.tsx";
import styles from "./Scenes.module.css";
import { TagFilterRow } from "./TagFilterRow.tsx";
import { useFolded } from "./useFolded.ts";

/** Every scene under its chapter: on a board, or in full. */
export function Scenes(props: ViewProps) {
  const { story, current } = props;
  const [isDetail, setIsDetail] = useState(false);
  const [folded, fold] = useFolded();

  /** Detail opens at the scene that was last clicked. */
  function showDetail(id: string | null) {
    const chapter = story.scenes.find((scene) => scene.id === id)?.chapter;
    if (chapter) fold(chapter, false);
    setIsDetail(true);
  }

  return (
    <div className={styles.scenes}>
      <fieldset aria-label="Show scenes as" className={styles.forms}>
        <button type="button" aria-pressed={!isDetail} onClick={() => setIsDetail(false)}>
          Overview
        </button>
        <button
          type="button"
          aria-pressed={isDetail}
          onClick={() => {
            if (!isDetail) showDetail(current);
          }}
        >
          Detail
        </button>
      </fieldset>
      <TagFilterRow {...props} />
      {isDetail ? (
        <Cards {...props} folded={folded} onFold={fold} />
      ) : (
        <Overview {...props} onDetail={showDetail} />
      )}
    </div>
  );
}
