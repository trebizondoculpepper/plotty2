import { expect, test } from "vite-plus/test";
import {
  addTagType,
  BUILT_IN,
  newTagTypes,
  removeTagType,
  renameTagType,
  type TagType,
  type TagTypeEdit,
} from "./tagTypes.ts";

function done(edit: TagTypeEdit): { types: readonly TagType[]; type: TagType } {
  if (!edit.ok) throw new Error(`Refused: ${edit.problem}`);
  return edit;
}

const names = (types: readonly TagType[]) => types.map(({ name }) => name);

test("a new story starts with the built-in types, and Unknown last", () => {
  expect(newTagTypes()).toEqual([
    { id: "location", name: "Location" },
    { id: "character", name: "Character" },
    { id: "emotion", name: "Emotion" },
    { id: "sceneType", name: "Scene type" },
    { id: "setup", name: "Setup" },
    { id: "payoff", name: "Payoff" },
    { id: "object", name: "Object" },
    { id: "theme", name: "Theme" },
    { id: "unknown", name: "Unknown" },
  ]);
});

test("an author's own type goes before Unknown, with an id of its own", () => {
  const { types, type } = done(addTagType(newTagTypes(), "  Weapon "));
  expect(type.name).toBe("Weapon");
  expect(names(types).slice(-3)).toEqual(["Theme", "Weapon", "Unknown"]);
  expect(new Set(types.map(({ id }) => id)).size).toBe(types.length);
});

test("adding a name that exists gives the type that has it", () => {
  const before = newTagTypes();
  const { types, type } = done(addTagType(before, " theme "));
  expect(type.id).toBe(BUILT_IN.theme);
  expect(types).toBe(before);
});

test("a type keeps its id and its place through renames", () => {
  const once = done(renameTagType(newTagTypes(), BUILT_IN.character, "Person"));
  const twice = done(renameTagType(once.types, BUILT_IN.character, " Player "));
  expect(twice.type).toEqual({ id: "character", name: "Player" });
  expect(names(twice.types).slice(0, 2)).toEqual(["Location", "Player"]);
});

test("a rename can change only the capitals", () => {
  const { type } = done(renameTagType(newTagTypes(), BUILT_IN.theme, "THEME"));
  expect(type).toEqual({ id: "theme", name: "THEME" });
});

test("a rename to the same name changes nothing", () => {
  const before = newTagTypes();
  expect(done(renameTagType(before, BUILT_IN.theme, "Theme ")).types).toBe(before);
});

test("two types can't have the same name", () => {
  expect(renameTagType(newTagTypes(), BUILT_IN.theme, "object")).toEqual({
    ok: false,
    problem: "taken",
  });
  expect(renameTagType(newTagTypes(), BUILT_IN.theme, " unknown")).toEqual({
    ok: false,
    problem: "taken",
  });
});

test("a type needs a name", () => {
  const refused = { ok: false, problem: "blank" };
  expect(addTagType(newTagTypes(), " \n")).toEqual(refused);
  expect(renameTagType(newTagTypes(), BUILT_IN.theme, "")).toEqual(refused);
});

test("any type but Unknown can be removed", () => {
  let types = newTagTypes();
  for (const { id } of types.slice(0, -1)) types = done(removeTagType(types, id)).types;
  expect(types).toEqual([{ id: "unknown", name: "Unknown" }]);
  expect(removeTagType(types, BUILT_IN.unknown)).toEqual({ ok: false, problem: "permanent" });
});

test("Unknown can't be renamed", () => {
  expect(renameTagType(newTagTypes(), BUILT_IN.unknown, "Other")).toEqual({
    ok: false,
    problem: "permanent",
  });
});

test("a type that isn't in the story can't be renamed or removed", () => {
  const refused = { ok: false, problem: "missing" };
  expect(renameTagType(newTagTypes(), "x9", "Weapon")).toEqual(refused);
  expect(removeTagType(newTagTypes(), "x9")).toEqual(refused);
});

test("a removed built-in type that is added again is a new type", () => {
  const removed = done(removeTagType(newTagTypes(), BUILT_IN.object));
  expect(removed.type).toEqual({ id: "object", name: "Object" });
  const { type } = done(addTagType(removed.types, "Object"));
  expect(type.name).toBe("Object");
  expect(type.id).not.toBe(BUILT_IN.object);
});

test("changing the types of one story leaves another story alone", () => {
  const first = newTagTypes();
  const second = newTagTypes();
  const added = done(addTagType(first, "Weapon"));
  const renamed = done(renameTagType(added.types, BUILT_IN.character, "Person"));
  done(removeTagType(renamed.types, BUILT_IN.theme));
  expect(first).toEqual(newTagTypes());
  expect(second).toEqual(newTagTypes());
  expect(newTagTypes()).not.toBe(newTagTypes());
});
