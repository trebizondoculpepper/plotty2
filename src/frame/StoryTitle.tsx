import { useRef, useState } from "react";
import mark from "../favicon.svg";
import type { Story } from "../model/story.ts";
import { storyTitle } from "../model/titles.ts";
import { getInfoItem } from "../ui/getInfo.ts";
import { SceneMenu } from "../ui/SceneMenu.tsx";
import { useAfterClosing } from "../ui/useAfterClosing.ts";
import { useMenuPress } from "../ui/useMenuPress.ts";

interface StoryTitleProps {
  readonly story: Story;
  /** Goes to the page of the story, where the title is changed. */
  readonly onSettings: () => void;
  readonly onInfo: () => void;
}

/** The title at the top of every view. Its menu and a double click lead to the page of the story, as the first tab does. */
export function StoryTitle({ story, onSettings, onInfo }: StoryTitleProps) {
  const title = storyTitle(story);
  const heading = useRef<HTMLHeadingElement>(null);
  const [menu, setMenu] = useState<{ readonly x: number; readonly y: number } | null>(null);
  const press = useMenuPress(
    () => title,
    (_, x, y) => setMenu({ x, y }),
  );
  const afterMenu = useAfterClosing(menu !== null);
  return (
    <>
      {/* The tab "Setup" does the same for keys, screen readers and voice. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <h1
        ref={heading}
        data-tour="title"
        title={title}
        tabIndex={-1}
        {...press}
        onDoubleClick={onSettings}
      >
        <img src={mark} alt="" width={24} height={24} draggable={false} />
        {title}
      </h1>
      {menu && (
        <SceneMenu
          of="Story"
          {...menu}
          items={{
            actions: [
              { label: "Story settings", run: () => afterMenu(onSettings) },
              {
                ...getInfoItem(),
                run: () =>
                  afterMenu(() => {
                    // The window gives the focus back to it.
                    heading.current?.focus();
                    onInfo();
                  }),
              },
            ],
          }}
          onClose={() => setMenu(null)}
          focusAfter={() => heading.current}
        />
      )}
    </>
  );
}
