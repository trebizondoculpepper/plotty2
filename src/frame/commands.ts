import type { FoundView } from "../view.ts";
import { isIn } from "../model/words.ts";
import { FEEDBACK, FEEDBACK_NOTE } from "./feedback.ts";
import type { Setting } from "./SystemSettings.tsx";

/** Something that the app can do at any time, whatever is selected. */
export interface Command {
  /** The words on its button or its window. */
  readonly name: string;
  /** Where it is found without the search. */
  readonly where: string;
  /** More about it, which is searched too. */
  readonly about?: string;
  readonly run: () => void;
}

/** A command in the results, which have the same parts as something from the story. */
export interface FoundCommand {
  readonly kind: "commands";
  readonly title: string;
  readonly where: string;
  readonly place: "";
  readonly excerpt: string;
  readonly more: 0;
  readonly run: () => void;
}

/** The commands with these words, in their own order. Without any words, that is all of them. */
export function findCommands(commands: readonly Command[], words: string): readonly FoundCommand[] {
  return commands
    .filter(({ name, about = "" }) => isIn(name, words) || isIn(about, words))
    .map(({ name, where, about = "", run }) => ({
      ...{ kind: "commands", title: name, where, place: "", excerpt: about, more: 0, run },
    }));
}

const DOWNLOAD = "Download story";

interface AppActions {
  readonly views: readonly Pick<FoundView, "id" | "name">[];
  readonly skins: readonly string[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly onView: (id: string) => void;
  readonly onSetting: (setting: Setting) => void;
  /** What is in the menu and which windows there are, by the words on them. */
  readonly menu: Readonly<Record<string, () => void>>;
  readonly windows: Readonly<Record<string, () => void>>;
}

/** All that can be done now, in the order of the page. */
export function appCommands(actions: AppActions): readonly Command[] {
  const { views, skins, canUndo, canRedo, undo, redo, onView, onSetting, menu, windows } = actions;
  const named = (where: string, all: Readonly<Record<string, () => void>>) =>
    Object.entries(all).map(([name, run]) => ({ name, where, run }));
  const setting = (name: string, about: string, id: Setting) => ({
    ...{ name, about, where: "System settings", run: () => onSetting(id) },
  });
  return [
    ...views.map(({ id, name }) => ({ name, where: "View", run: () => onView(id) })),
    ...named("Window", windows),
    ...(canUndo ? named("Menu", { Undo: undo }) : []),
    ...(canRedo ? named("Menu", { Redo: redo }) : []),
    ...named("Menu", menu).map((command) =>
      // Whoever looks for its older name finds it too.
      command.name === DOWNLOAD ? { ...command, about: "Save story as a file" } : command,
    ),
    ...Object.entries(FEEDBACK).map(([name, address]) => ({
      ...{ name: `${name} on GitHub`, where: "Menu", about: FEEDBACK_NOTE },
      run: () => window.open(address, "_blank", "noopener,noreferrer"),
    })),
    setting("Skin", skins.join(", "), "skin"),
    setting("Themed pointers", "A mouse pointer of its own for each skin", "pointers"),
    setting("Enable guided tours", "Messages that explain each view once", "tours"),
    setting("Reset guided tours", "Shows all their messages again", "resetTours"),
    setting("Dock new Inspectors", "Where Inspectors open: left, right or floating", "inspectors"),
    setting(
      "Allow several Inspectors",
      "Or one that shows what you open next",
      "severalInspectors",
    ),
    setting("Autosave", "Where copies of your stories are kept, or none", "autosave"),
    setting("Send diagnostics to Sentry", "Privacy, error reports and recordings", "diagnostics"),
  ];
}
