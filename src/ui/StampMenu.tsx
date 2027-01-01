import { useRef, useState } from "react";
import { Popover } from "react-aria-components/Popover";
import { clickStamp, putStamp, stampsOf } from "../model/stampLinks.ts";
import { newStamp, STAMP_LOOKS, STAMPS } from "../model/stamps.ts";
import type { Scene } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";
import menu from "./SceneMenu.module.css";
import styles from "./StampMenu.module.css";

interface StampMenuProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
}

/** "+ Stamp" on a card, with the six kinds to put on or take off. */
export function StampMenu({ story, change, scene }: StampMenuProps) {
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { id } = scene;
  const stamps = stampsOf(story, scene);
  const old = stamps.find(({ kind }) => kind === "words");
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`+ Stamp on ${sceneTitle(scene)}`}
        onClick={() => setIsOpen(true)}
      >
        + Stamp
      </button>
      <Popover
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        triggerRef={button}
        aria-label={`Stamps of ${sceneTitle(scene)}`}
        className={menu.popover}
      >
        <div className={styles.kinds}>
          {STAMPS.map((kind) => {
            const isOn = stamps.some((stamp) => stamp.kind === kind);
            const { name, sign } = STAMP_LOOKS[kind];
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={isOn}
                onClick={() => {
                  attempt(story, change, (now) => clickStamp(now, [id], newStamp(kind)));
                  setIsOpen(false);
                }}
              >
                <span aria-hidden="true" className={styles.on}>
                  {isOn && "✓"}
                </span>
                <span aria-hidden="true" className={styles.sign}>
                  {sign}
                </span>{" "}
                {name}
              </button>
            );
          })}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const words = new FormData(event.currentTarget).get("words");
              if (typeof words !== "string" || words.trim() === "") return;
              attempt(story, change, (now) => putStamp(now, [id], newStamp("words", words)));
              setIsOpen(false);
            }}
          >
            <label>
              Words for Aa, then Return
              <input type="text" name="words" autoComplete="off" defaultValue={old?.words} />
            </label>
          </form>
        </div>
      </Popover>
    </>
  );
}
