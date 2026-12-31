/*
 * What makes one plain value into another, as something small that can be kept as text. What didn't
 * change is neither in it nor copied: the new value shares it with the old one.
 */

export type Patch =
  /** Another value in its place. */
  | { readonly v: unknown }
  /** Text: how many letters stay at the start and at the end, and what is between them. */
  | { readonly s: readonly [start: number, end: number, words: string] }
  /** A list: how many items stay at the start and at the end, and those between them. */
  | { readonly a: readonly [start: number, end: number, items: readonly Item[]] }
  /** The fields that changed. */
  | { readonly o: Readonly<Record<string, Patch>> };

/** The place of an old item, or that with what changed in it, or a new item. */
type Item = number | readonly [place: number, patch: Patch] | { readonly v: unknown };

type Fields = Readonly<Record<string, unknown>>;

/** What makes `from` into `to`, or null when they are the same. */
export function diff(from: unknown, to: unknown): Patch | null {
  if (from === to) return null;
  if (typeof from === "string" && typeof to === "string") return textDiff(from, to);
  if (Array.isArray(from) && Array.isArray(to)) return listDiff(from, to);
  if (!isFields(from) || !isFields(to)) return { v: to };
  const names = namesOf(to);
  if (names.length !== namesOf(from).length || names.some((name) => from[name] === undefined)) {
    return { v: to };
  }
  const changed = names.flatMap((name) => {
    const patch = diff(from[name], to[name]);
    return patch ? [[name, patch] as const] : [];
  });
  return changed.length === 0 ? null : { o: Object.fromEntries(changed) };
}

/** Makes the new value. Throws when the patch isn't one for this value. */
export function patched(from: unknown, patch: Patch): unknown {
  if ("v" in patch) return patch.v;
  if ("s" in patch) {
    const [start, end, words] = patch.s;
    if (typeof from !== "string" || start + end > from.length) throw new Error("No such text");
    return from.slice(0, start) + words + from.slice(from.length - end);
  }
  if ("a" in patch) {
    if (!Array.isArray(from)) throw new Error("No such list");
    const old: readonly unknown[] = from;
    const [start, end, items] = patch.a;
    if (start + end > old.length) throw new Error("No such list");
    const between = items.map((item) => {
      if (typeof item === "number") return itemAt(old, item);
      return "v" in item ? item.v : patched(itemAt(old, item[0]), item[1]);
    });
    return [...old.slice(0, start), ...between, ...old.slice(old.length - end)];
  }
  if (!("o" in patch) || !isFields(from)) throw new Error("No such fields");
  const fields = from;
  return {
    ...fields,
    ...Object.fromEntries(
      Object.entries(patch.o).map(([name, each]) => [name, patched(fields[name], each)]),
    ),
  };
}

function textDiff(from: string, to: string): Patch {
  const [start, end] = shared(from.length, to.length, (i, j) => from[i] === to[j]);
  return { s: [start, end, to.slice(start, to.length - end)] };
}

function listDiff(from: readonly unknown[], to: readonly unknown[]): Patch | null {
  const [start, end] = shared(from.length, to.length, (i, j) => from[i] === to[j]);
  const last = from.length - end;
  const places = new Map<unknown, number>();
  const named = new Map<string, number>();
  for (let i = start; i < last; i++) {
    places.set(from[i], i);
    const id = idOf(from[i]);
    if (id !== null) named.set(id, i);
  }
  const items = to.slice(start, to.length - end).map((value, i): Item => {
    const place = places.get(value) ?? named.get(idOf(value) ?? "") ?? start + i;
    if (place >= last) return { v: value };
    const patch = diff(from[place], value);
    return patch === null ? place : "v" in patch ? { v: value } : [place, patch];
  });
  const isSame = from.length === to.length && items.every((item, i) => item === start + i);
  return isSame ? null : { a: [start, end, items] };
}

/** How many are the same at the start and at the end, without counting any twice. */
function shared(
  from: number,
  to: number,
  isSame: (i: number, j: number) => boolean,
): readonly [start: number, end: number] {
  const most = Math.min(from, to);
  let start = 0;
  while (start < most && isSame(start, start)) start += 1;
  let end = 0;
  while (end < most - start && isSame(from - 1 - end, to - 1 - end)) end += 1;
  return [start, end];
}

function itemAt(list: readonly unknown[], place: number): unknown {
  if (!(place in list)) throw new Error("No such item");
  return list[place];
}

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A field without a value isn't kept in text, so it counts as missing. */
const namesOf = (fields: Fields) =>
  Object.keys(fields).filter((name) => fields[name] !== undefined);

function idOf(value: unknown): string | null {
  return isFields(value) && typeof value.id === "string" ? value.id : null;
}
