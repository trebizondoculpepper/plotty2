import { useRef, useState } from "react";
import { Button } from "react-aria-components/Button";
import { Menu, MenuItem, MenuTrigger } from "react-aria-components/Menu";
import { Separator } from "react-aria-components/Separator";
import { Popover } from "react-aria-components/Popover";
import menu from "../ui/SceneMenu.module.css";
import { useAfterClosing } from "../ui/useAfterClosing.ts";

interface MainMenuProps {
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly onNew: () => void;
  readonly onLoad: () => void;
  readonly onSave: () => void;
  readonly onExport: () => void;
  readonly onSettings: () => void;
  readonly onHistory: () => void;
}

/** Undo and Redo, and what is done to the story as a whole or to the app, and not all the time. */
export function MainMenu(props: MainMenuProps) {
  const { canUndo, canRedo, undo, redo } = props;
  const { onNew, onLoad, onSave, onExport, onSettings, onHistory } = props;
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
      <Button ref={button}>
        <span aria-hidden="true">☰ </span>Menu
      </Button>
      <Popover placement="bottom end" className={menu.popover}>
        <Menu className={menu.menu}>
          <MenuItem className={menu.item} isDisabled={!canUndo} onAction={() => choose(undo)}>
            Undo
          </MenuItem>
          <MenuItem className={menu.item} isDisabled={!canRedo} onAction={() => choose(redo)}>
            Redo
          </MenuItem>
          <Separator className={menu.line} />
          <MenuItem className={menu.item} onAction={() => choose(onNew)}>
            New story
          </MenuItem>
          <MenuItem className={menu.item} onAction={() => choose(onLoad)}>
            Load story
          </MenuItem>
          <MenuItem className={menu.item} onAction={() => choose(onSave)}>
            Save story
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
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
