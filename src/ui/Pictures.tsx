import { useRef, useState } from "react";
import { pictureName, picturesOf, pictureWords } from "../model/pictures.ts";
import type { ViewProps } from "../view.ts";
import { usePartName } from "./partName.ts";
import styles from "./Pictures.module.css";
import { PictureTools } from "./PictureTools.tsx";
import { Said } from "./Said.tsx";
import { useSaid } from "./useSaid.ts";

interface PicturesProps extends Pick<ViewProps, "story" | "change"> {
  /** The id of the tag or the idea that they are of. */
  readonly of: string;
  /** Its heading comes below others in a window, and stands on its own in a view. */
  readonly heading: "h2" | "h3";
}

/** The pictures of a tag or an idea, side by side with what each shows. Without any it isn't there. */
export function Pictures({ story, change, of, heading: Heading }: PicturesProps) {
  const own = usePartName("Pictures");
  const list = useRef<HTMLUListElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const [said, setSaid] = useSaid();
  const pictures = picturesOf(story, of);
  // It stays after the last one is removed, since the focus is in it.
  const [hadSome, setHadSome] = useState(false);
  if (pictures.length > 0 && !hadSome) setHadSome(true);
  if (pictures.length === 0 && !hadSome) return null;
  return (
    <section aria-label={own} className={styles.pictures}>
      <Heading ref={top} tabIndex={-1}>
        Pictures
      </Heading>
      {pictures.length === 0 && <p>None any more.</p>}
      <ul ref={list}>
        {pictures.map((picture, i) => (
          <li key={picture.id} aria-label={pictureName(picture, i)}>
            {/* The words below it say what it shows. */}
            <img src={picture.image} alt="" />
            <p>{pictureWords(picture)}</p>
            <PictureTools
              story={story}
              change={change}
              picture={picture}
              list={list}
              rest={top}
              onSay={setSaid}
            />
          </li>
        ))}
      </ul>
      <Said>{said}</Said>
    </section>
  );
}
