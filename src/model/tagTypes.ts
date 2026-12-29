import { newId } from "./id.ts";
import { cleanName, sameName } from "./names.ts";

/** What a tag is, such as a character or a theme. It only groups tags. */
export interface TagType {
  /** Stays the same when the author renames the type. */
  readonly id: string;
  readonly name: string;
}

/** The ids of the types that every new story starts with. */
export const BUILT_IN = {
  location: "location",
  character: "character",
  emotion: "emotion",
  sceneType: "sceneType",
  setup: "setup",
  payoff: "payoff",
  object: "object",
  theme: "theme",
  unknown: "unknown",
} as const;

export type TagTypeProblem =
  /** The name is empty. */
  | "blank"
  /** Another type has the name. */
  | "taken"
  /** Unknown can't be renamed or removed. */
  | "permanent"
  /** The story has no such type. */
  | "missing";

export type TagTypeEdit =
  | { readonly ok: true; readonly types: readonly TagType[]; readonly type: TagType }
  | { readonly ok: false; readonly problem: TagTypeProblem };

/** The types of a new story. Each story has a list of its own. Unknown is always the last. */
export function newTagTypes(): readonly TagType[] {
  return [
    { id: BUILT_IN.location, name: "Location" },
    { id: BUILT_IN.character, name: "Character" },
    { id: BUILT_IN.emotion, name: "Emotion" },
    { id: BUILT_IN.sceneType, name: "Scene type" },
    { id: BUILT_IN.setup, name: "Setup" },
    { id: BUILT_IN.payoff, name: "Payoff" },
    { id: BUILT_IN.object, name: "Object" },
    { id: BUILT_IN.theme, name: "Theme" },
    { id: BUILT_IN.unknown, name: "Unknown" },
  ];
}

/** Adds a type before Unknown. A name that exists gives the type that has it. */
export function addTagType(types: readonly TagType[], name: string): TagTypeEdit {
  const clean = cleanName(name);
  if (clean === "") return { ok: false, problem: "blank" };
  const existing = types.find((type) => sameName(type.name, clean));
  if (existing) return { ok: true, types, type: existing };
  // A built-in type that was removed keeps its id to itself, so that a new type is never mistaken
  // for it.
  const type = {
    id: newId([...types.map(({ id }) => id), ...Object.values(BUILT_IN)]),
    name: clean,
  };
  const others = types.filter(({ id }) => id !== BUILT_IN.unknown);
  const unknown = types.filter(({ id }) => id === BUILT_IN.unknown);
  return { ok: true, types: [...others, type, ...unknown], type };
}

export function renameTagType(types: readonly TagType[], id: string, name: string): TagTypeEdit {
  const old = types.find((type) => type.id === id);
  if (!old) return { ok: false, problem: "missing" };
  if (id === BUILT_IN.unknown) return { ok: false, problem: "permanent" };
  const clean = cleanName(name);
  if (clean === "") return { ok: false, problem: "blank" };
  if (types.some((type) => type.id !== id && sameName(type.name, clean))) {
    return { ok: false, problem: "taken" };
  }
  if (clean === old.name) return { ok: true, types, type: old };
  const type = { id, name: clean };
  return { ok: true, types: types.map((other) => (other.id === id ? type : other)), type };
}

/** Takes a type out of the list, and gives the type that went. */
export function removeTagType(types: readonly TagType[], id: string): TagTypeEdit {
  const type = types.find((other) => other.id === id);
  if (!type) return { ok: false, problem: "missing" };
  if (id === BUILT_IN.unknown) return { ok: false, problem: "permanent" };
  return { ok: true, types: types.filter((other) => other.id !== id), type };
}
