import { useRef, useState } from "react";
import { Button } from "react-aria-components/Button";
import { Menu, MenuItem, MenuTrigger } from "react-aria-components/Menu";
import { Popover } from "react-aria-components/Popover";
import menu from "../ui/SceneMenu.module.css";
import { useAfterClosing } from "../ui/useAfterClosing.ts";
import { FileChooser } from "./Files.tsx";

interface MainMenuProps {
  readonly onNew: () => void;
  readonly onLoad: (file: File) => void;
  readonly onSave: () => void;
  readonly onExport: () => void;
  readonly onStorySettings: () => void;
  readonly onSettings: () => void;
}

/** What is done to the story as a whole or to the app, and not all the time. */
export function MainMenu(props: MainMenuProps) {
  const { onNew, onLoad, onSave, onExport, onStorySettings, onSettings } = props;
  const [isOpen, setIsOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const chooser = useRef<HTMLInputElement>(null);
  const afterClosing = useAfterClosing(isOpen);

  function choose(run: () => void) {
    afterClosing(() => {
      // A window that opens now gives the focus back to what has it.
      button.current?.focus();
      run();
    });
  }

  return (
    <>
      <MenuTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
        <Button ref={button}>
          <span aria-hidden="true">☰ </span>Menu
        </Button>
        <Popover placement="bottom end" className={menu.popover}>
          <Menu className={menu.menu}>
            <MenuItem className={menu.item} onAction={() => choose(onNew)}>
              New story
            </MenuItem>
            <MenuItem className={menu.item} onAction={() => choose(() => chooser.current?.click())}>
              Load story
            </MenuItem>
            <MenuItem className={menu.item} onAction={() => choose(onSave)}>
              Save story
            </MenuItem>
            <MenuItem className={menu.item} onAction={() => choose(onExport)}>
              Export Markdown
            </MenuItem>
            <MenuItem className={menu.item} onAction={() => choose(onStorySettings)}>
              Story settings
            </MenuItem>
            <MenuItem className={menu.item} onAction={() => choose(onSettings)}>
              System settings
            </MenuItem>
          </Menu>
        </Popover>
      </MenuTrigger>
      <FileChooser ref={chooser} onLoad={onLoad} />
    </>
  );
}
