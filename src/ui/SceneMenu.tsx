import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Menu, MenuItem } from "react-aria-components/Menu";
import { Popover } from "react-aria-components/Popover";
import { ColorSubmenu, type ColorItem } from "./ColorSubmenu.tsx";
import { ItemsSubmenu, type Items } from "./ItemsSubmenu.tsx";
import styles from "./SceneMenu.module.css";
import { Said } from "./Said.tsx";
import { MenuFocus } from "./MenuFocus.tsx";
import { useConfirm } from "./useConfirm.ts";

export interface Item {
  readonly label: string;
  readonly run: () => void;
  readonly isDisabled?: boolean;
  /** Why it does nothing now. It can still be reached with the keys, so that this is heard. */
  readonly why?: string;
}

export interface MenuItems {
  readonly actions: readonly (Item | Items | ColorItem)[];
  /** Needs a second click. */
  readonly remove?: Item;
}

interface SceneMenuProps {
  /** What it is the menu of. */
  readonly of?: string;
  /** Where the pointer is in the window. */
  readonly x: number;
  readonly y: number;
  readonly items: MenuItems;
  readonly onClose: () => void;
  /** What gets the focus when the menu closes. With nothing, the focus stays where it went. */
  readonly focusAfter: () => HTMLElement | SVGElement | null;
}

/** The menu of one or more scenes, of a chapter, of points in a graph, or of an idea, beside the pointer. */
export function SceneMenu({ of = "Scene", x, y, items, onClose, focusAfter }: SceneMenuProps) {
  // The library wants an element, although the menu stands beside a point.
  const page = useRef(document.body);
  // Nothing outside an open dialog can be used.
  const [dialog] = useState(() => document.querySelector("dialog[open]") ?? undefined);
  const { asking, press, leave } = useConfirm(() => {
    items.remove?.run();
    onClose();
  });

  const close = useEffectEvent(onClose);
  useEffect(() => {
    // The page itself can't scroll while a menu is open, so this goes by what would scroll it.
    const listen = ({ target }: Event) => {
      const box = target instanceof Element && target.closest("[data-part=menu]")?.parentElement;
      // A menu that is cut off by a small window scrolls itself.
      if (!box || box.scrollHeight <= box.clientHeight) close();
    };
    window.addEventListener("wheel", listen, { passive: true });
    window.addEventListener("resize", listen);
    return () => {
      window.removeEventListener("wheel", listen);
      window.removeEventListener("resize", listen);
    };
  }, []);

  return (
    <Popover
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      aria-label={`${of} menu`}
      triggerRef={page}
      getTargetRect={() => new DOMRect(x, y, 0, 0)}
      placement="bottom start"
      // Otherwise letting go of the button would already choose the first item.
      offset={4}
      restoreFocus={focusAfter}
      UNSTABLE_portalContainer={dialog}
      className={styles.popover}
    >
      {/* A menu that opens takes the focus, and gives it back. */}
      <Menu
        aria-label={of}
        // oxlint-disable-next-line jsx-a11y/no-autofocus
        autoFocus="first"
        onClose={onClose}
        data-part="menu"
        className={styles.menu}
      >
        {items.actions.map((item) => {
          if ("pick" in item) {
            return <ColorSubmenu key={item.label} item={item} onClose={onClose} />;
          }
          if ("items" in item) {
            return <ItemsSubmenu key={item.label} of={item} onClose={onClose} />;
          }
          const { label, run, isDisabled, why } = item;
          if (why !== undefined) {
            return (
              <MenuItem
                key={label}
                id={label}
                textValue={label}
                shouldCloseOnSelect={false}
                render={(props) =>
                  "href" in props ? (
                    <a {...props} aria-disabled>
                      {props.children}
                    </a>
                  ) : (
                    <div {...props} aria-disabled />
                  )
                }
                className={`${styles.item} ${styles.off}`}
              >
                {/* Both are its name, which begins with what a voice calls it. */}
                <span>{label}</span> <span>{why}</span>
              </MenuItem>
            );
          }
          return (
            <MenuItem
              key={label}
              id={label}
              isDisabled={isDisabled}
              onAction={run}
              className={styles.item}
            >
              {label}
            </MenuItem>
          );
        })}
        {items.remove && (
          <MenuItem
            id="delete"
            textValue={items.remove.label}
            shouldCloseOnSelect={false}
            onAction={press}
            onBlur={leave}
            className={styles.item}
          >
            {asking ? "Click again to confirm" : items.remove.label}
          </MenuItem>
        )}
      </Menu>
      <MenuFocus />
      {/* The new words of an item aren’t always read. */}
      <Said>{asking ? `${items.remove?.label}? Choose it again to confirm.` : ""}</Said>
    </Popover>
  );
}
