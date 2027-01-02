import { useRef, useState } from "react";
import { Button } from "react-aria-components/Button";
import { Header } from "react-aria-components/Header";
import { Menu, MenuItem, MenuSection, MenuTrigger } from "react-aria-components/Menu";
import { Separator } from "react-aria-components/Separator";
import { Popover } from "react-aria-components/Popover";
import { Text } from "react-aria-components/Text";
import type { Story } from "../model/story.ts";
import { changeWords } from "../ui/changeWords.ts";
import menu from "../ui/SceneMenu.module.css";
import { FEEDBACK, FEEDBACK_NOTE } from "./feedback.ts";
import styles from "./MainMenu.module.css";
import { MenuFocus } from "../ui/MenuFocus.tsx";
import { useAfterClosing } from "../ui/useAfterClosing.ts";

interface MainMenuProps {
  /** What can be undone is from before the page opened. */
  readonly cameBack: boolean;
  readonly story: Story;
  /** What Undo brings back, or null when there is nothing to undo. */
  readonly before: Story | null;
  /** What Redo brings back. */
  readonly after: Story | null;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly onNew: () => void;
  readonly onOpen: () => void;
  readonly onUpload: () => void;
  readonly onSave: () => void;
  readonly onDownload: () => void;
  readonly onExport: () => void;
  readonly onSettings: () => void;
  readonly onHistory: () => void;
}

/** Undo and Redo, and what is done to the story as a whole or to the app, and not all the time. */
export function MainMenu(props: MainMenuProps) {
  const { story, before, after, undo, redo, cameBack } = props;
  const { onNew, onOpen, onUpload, onSave, onDownload, onExport, onSettings, onHistory } = props;
  const [isOpen, setIsOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const afterClosing = useAfterClosing(isOpen);

  function choose(run: () => void) {
    afterClosing(() => {
      // A window that opens now gives the focus back to what has it.
      button.current?.focus();
      run();
    });
  }

  return (
    <MenuTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button ref={button} data-tour={cameBack && before ? "menu undo" : "menu"}>
        <span aria-hidden="true">☰ </span>Menu
      </Button>
      <Popover placement="bottom end" className={menu.popover}>
        <Menu className={menu.menu}>
          <MenuItem
            className={menu.item}
            isDisabled={!before}
            textValue="Undo"
            onAction={() => choose(undo)}
          >
            <Text slot="label">Undo</Text>
            {before && <Next how="Takes back" before={before} after={story} />}
          </MenuItem>
          <MenuItem
            className={menu.item}
            isDisabled={!after}
            textValue="Redo"
            onAction={() => choose(redo)}
          >
            <Text slot="label">Redo</Text>
            {after && <Next how="Does again" before={story} after={after} />}
          </MenuItem>
          <Separator className={menu.line} />
          <MenuItem className={menu.item} onAction={() => choose(onNew)}>
            New story
          </MenuItem>
          <MenuItem className={menu.item} onAction={() => choose(onOpen)}>
            Open story
          </MenuItem>
          <MenuItem className={menu.item} onAction={() => choose(onUpload)}>
            Upload story
          </MenuItem>
          <MenuItem className={menu.item} onAction={() => choose(onSave)}>
            Save story
          </MenuItem>
          <MenuItem className={menu.item} onAction={() => choose(onDownload)}>
            Download story
          </MenuItem>
          <MenuItem className={menu.item} onAction={() => choose(onExport)}>
            Export Markdown
          </MenuItem>
          <MenuItem className={menu.item} onAction={() => choose(onSettings)}>
            System settings
          </MenuItem>
          <MenuItem className={menu.item} onAction={() => choose(onHistory)}>
            History
          </MenuItem>
          <Separator className={menu.line} />
          <MenuSection>
            <Header className={styles.feedback}>
              Feedback on GitHub
              {/* Each item has it as its description. */}
              <span aria-hidden="true">{FEEDBACK_NOTE}</span>
            </Header>
            {Object.entries(FEEDBACK).map(([name, address]) => (
              <MenuItem
                key={name}
                className={menu.item}
                href={address}
                target="_blank"
                rel="noopener noreferrer"
                textValue={name}
              >
                <Text slot="label">{name}</Text>
                <span aria-hidden="true">&nbsp;↗</span>
                <Text slot="description" hidden>
                  {FEEDBACK_NOTE}
                </Text>
              </MenuItem>
            ))}
          </MenuSection>
        </Menu>
        <MenuFocus />
      </Popover>
    </MenuTrigger>
  );
}

interface NextProps {
  readonly how: string;
  readonly before: Story;
  readonly after: Story;
}

/** Says beside the menu which step is next, when the mouse or the focus is on its item. */
function Next({ how, before, after }: NextProps) {
  const words = `${how}: ${changeWords(before, after, "logged")}`;
  return (
    <>
      <Text slot="description" hidden>
        {words}
      </Text>
      {/* The style sheet writes the words, since text in here would be part of what the item is called. */}
      <span aria-hidden="true" data-next={words} className={styles.next} />
    </>
  );
}
