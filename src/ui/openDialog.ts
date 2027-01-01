import { useSyncExternalStore } from "react";

let open: readonly HTMLDialogElement[] = [];
const listeners = new Set<() => void>();

function set(next: readonly HTMLDialogElement[]) {
  open = next;
  for (const listener of listeners) listener();
}

/** Shows a dialog, outside of which nothing can be used. Gives what closes it. */
export function openDialog(dialog: HTMLDialogElement): () => void {
  dialog.showModal();
  set([...open, dialog]);
  return () => {
    // Closing gives the focus back, and only works while the dialog is still on the page.
    // Those inside it go first, or what gets the focus then can't take it yet.
    for (const each of open.toReversed()) if (dialog.contains(each)) each.close();
    set(open.filter((each) => each !== dialog));
  };
}

/** The dialog that lies over everything else, if one is open. */
export const topDialog = (): HTMLDialogElement | null => open.at(-1) ?? null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTopDialog(): HTMLDialogElement | null {
  return useSyncExternalStore(subscribe, topDialog);
}
