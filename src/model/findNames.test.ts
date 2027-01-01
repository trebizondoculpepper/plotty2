import { expect, test } from "vite-plus/test";
import { completed, nameFinder } from "./findNames.ts";

const tag = (id: string, name: string, ...otherNames: string[]) => ({
  id,
  name,
  otherNames,
  type: "character" as const,
});
const TAGS = [
  tag("tella", "Cinderella", "Ella"),
  tag("tshoe", "Magic Slippers", "Slippers", "Shoes"),
  tag("tann", "Ann", "The keeper"),
  tag("tanna", "Annabel", "the keeper"),
];
const found = (text: string, tags = TAGS) =>
  nameFinder(tags)
    .find(text)
    .map(({ from, to, tags: ids }) => `${text.slice(from, to)}: ${ids.join(" ")}`);

test("finds names and other names as whole words, whatever their capitals", () => {
  expect(found("cinderella met ELLA’s aunt, not Cinderellas or ella_2.")).toEqual([
    "cinderella: tella",
    "ELLA: tella",
  ]);
  expect(found("Annabel and Ann")).toEqual(["Annabel: tanna", "Ann: tann"]);
  expect(found("")).toEqual([]);
  expect(found("Ella", [])).toEqual([]);
});

test("takes the longest of the names at a place, and counts the words once", () => {
  expect(found("Her magic  slippers, the slippers, her shoes")).toEqual([
    "magic  slippers: tshoe",
    "slippers: tshoe",
    "shoes: tshoe",
  ]);
  expect(found("magic\nslippers")).toEqual(["slippers: tshoe"]);
});

test("gives every tag that has a name", () => {
  expect(found("The Keeper sleeps")).toEqual(["The Keeper: tann tanna"]);
  // The name of one tag can be another name of a second.
  const tags = [tag("ta", "Rose"), tag("tb", "Briar", "rose", "Rose")];
  expect(found("A rose", tags)).toEqual(["rose: ta tb"]);
});

test("looks past accents that are written in another way, quotation marks and signs", () => {
  const tags = [tag("ta", "Zoé"), tag("tb", "O'Brien"), tag("tc", "Mr. (X)"), tag("td", " ")];
  expect(found("Zoe\u0301 and Zoé, O’Brien, O'BRIEN, mr. (x)!", tags)).toHaveLength(5);
  expect(found("Zoe, OBrien, mrs (x)", tags)).toEqual([]);
  expect(found("Zoe\u0301", [tag("ta", "Zoe")])).toEqual([]);
});

test("suggests the names that the last letters begin", () => {
  const { suggest } = nameFinder(TAGS);
  expect(suggest("Then Cin")).toEqual({ from: 5, options: [{ name: "Cinderella", tag: "tella" }] });
  expect(suggest("Ann")).toEqual({ from: 0, options: [{ name: "Annabel", tag: "tanna" }] });
  expect(suggest("her magic s")?.from).toBe(4);
  expect(suggest("the k")?.options).toEqual([
    { name: "The keeper", tag: "tann" },
    { name: "the keeper", tag: "tanna" },
  ]);
  for (const nothing of ["C", "Cinderella", "xCin", "Cin.", "Cinx", ""]) {
    expect(suggest(nothing)).toBeNull();
  }
  const many = Array.from({ length: 12 }, (_, i) => tag(`t${i}`, `Guard ${i}`));
  expect(nameFinder(many).suggest("gua")?.options).toHaveLength(8);
});

test("knows whether some words can become a longer name", () => {
  const { canGrow } = nameFinder(TAGS);
  expect(canGrow("magic ")).toBe(true);
  expect(canGrow("Ann")).toBe(true);
  expect(canGrow("Ann ")).toBe(false);
  expect(canGrow("Slippers")).toBe(false);
});

test("completing a name keeps the capitals that the author typed", () => {
  expect(completed("cin", "Cinderella")).toBe("Cinderella");
  expect(completed("The", "the keeper")).toBe("The keeper");
  expect(completed("SLIP", "Slippers")).toBe("SLIPpers");
});
