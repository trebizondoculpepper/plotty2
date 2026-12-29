import { useRef, type KeyboardEvent } from "react";
import { PANEL_ID, tabId } from "./tabIds.ts";
import styles from "./Tabs.module.css";

interface Tab {
  readonly id: string;
  readonly name: string;
}

interface TabsProps {
  readonly label: string;
  readonly tabs: readonly Tab[];
  readonly open: string;
  /** The id of the part of the page that the tabs belong to. */
  readonly panel?: string;
  readonly onOpen: (id: string) => void;
}

/** One tab for each view, or for each part of a window. `Tab` reaches the open one, and the arrow keys go to the others. */
export function Tabs({ label, tabs, open, panel = PANEL_ID, onOpen }: TabsProps) {
  const list = useRef<HTMLDivElement>(null);

  function onKeyDown(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const at = tabs.findIndex(({ id }) => id === open);
    const next = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const { id } = tabs[(next + tabs.length) % tabs.length];
    onOpen(id);
    list.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(id))}`)?.focus();
  }

  return (
    <div ref={list} role="tablist" aria-label={label} className={styles.tabs}>
      {tabs.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={tabId(id)}
          aria-selected={id === open}
          aria-controls={id === open ? panel : undefined}
          tabIndex={id === open ? 0 : -1}
          onClick={() => onOpen(id)}
          onKeyDown={onKeyDown}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
