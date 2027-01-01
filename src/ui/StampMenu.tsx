import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Popover } from "react-aria-components/Popover";
import { clickStamp, putStamp, stampSign, stampsOf, stampTags } from "../model/stamps.ts";
import { isTextStamp } from "../model/tags.ts";
import type { Scene } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { addSix } from "../model/utilityTags.ts";
import type { ViewProps } from "../view.ts";
import menu from "./SceneMenu.module.css";
import { ADD_USUAL, NO_STAMPS, stampScenes } from "./stampScenes.ts";
import styles from "./StampMenu.module.css";

interface StampMenuProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
}

/** "+ Stamp" on a card, with all stamps of the story to put on or take off. */
export function StampMenu({ story, change, scene }: StampMenuProps) {
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { id } = scene;
  const all = stampTags(story);
  const own = stampsOf(story, scene);
  const text = all.find(isTextStamp);
  const old = own.find(({ tag }) => tag === text);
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
        <div ref={list} className={styles.kinds}>
          {all.length === 0 && (
            <>
              <p>{NO_STAMPS}</p>
              <button
                type="button"
                onClick={() => {
                  // The menu stays. This button goes, and the first of them gets the focus.
                  flushSync(() => change(addSix));
                  list.current?.querySelector("button")?.focus();
                }}
              >
                {ADD_USUAL}
              </button>
            </>
          )}
          {all.map((tag) => {
            const isOn = own.some((stamp) => stamp.tag === tag);
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={isOn}
                onClick={() => {
                  stampScenes(story, change, (now) => clickStamp(now, [id], tag.id));
                  setIsOpen(false);
                }}
              >
                <span aria-hidden="true" className={styles.on}>
                  {isOn && "✓"}
                </span>
                <span aria-hidden="true" className={styles.sign}>
                  {stampSign(tag)}
                </span>{" "}
                {tag.name}
              </button>
            );
          })}
          {text && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const words = new FormData(event.currentTarget).get("words");
                if (typeof words !== "string" || words.trim() === "") return;
                stampScenes(story, change, (now) => putStamp(now, [id], text.id, words));
                setIsOpen(false);
              }}
            >
              <label>
                Words for {stampSign(text)}, then Return
                <input type="text" name="words" autoComplete="off" defaultValue={old?.words} />
              </label>
            </form>
          )}
        </div>
      </Popover>
    </>
  );
}
