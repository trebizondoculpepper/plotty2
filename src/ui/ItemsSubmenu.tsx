import { Menu, MenuItem, SubmenuTrigger } from "react-aria-components/Menu";
import { Popover } from "react-aria-components/Popover";
import type { Item } from "./SceneMenu.tsx";
import menuStyles from "./SceneMenu.module.css";
import { MenuFocus } from "./MenuFocus.tsx";
import { useIsNarrow } from "./useIsNarrow.ts";

export interface Items {
  readonly label: string;
  readonly items: readonly Item[];
}

interface ItemsSubmenuProps {
  readonly of: Items;
  /** Closes the whole menu. */
  readonly onClose: () => void;
}

/** An item of a menu that opens a few more beside it. */
export function ItemsSubmenu({ of: { label, items }, onClose }: ItemsSubmenuProps) {
  const isNarrow = useIsNarrow();
  return (
    <SubmenuTrigger>
      <MenuItem id={label} textValue={label} className={`${menuStyles.item} ${menuStyles.opener}`}>
        {label}
        <span aria-hidden="true">▸</span>
      </MenuItem>
      <Popover placement={isNarrow ? "bottom start" : "end top"} className={menuStyles.popover}>
        <Menu data-part="menu" className={menuStyles.menu}>
          {items.map((item) => (
            <MenuItem
              key={item.label}
              id={item.label}
              isDisabled={item.isDisabled}
              onAction={() => {
                item.run();
                onClose();
              }}
              className={menuStyles.item}
            >
              {item.label}
            </MenuItem>
          ))}
        </Menu>
        <MenuFocus />
      </Popover>
    </SubmenuTrigger>
  );
}
