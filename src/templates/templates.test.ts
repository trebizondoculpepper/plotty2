// @vitest-environment jsdom
import { expect, test } from "vite-plus/test";
import { chooseGuide, GUIDE_IDS } from "../model/guide.ts";
import { storyOrder } from "../model/sceneOrder.ts";
import { firstSymbol } from "../model/tags.ts";
import { newStory, type Story } from "../model/story.ts";
import { storyFrom, templatesOf, type Template } from "../model/template.ts";
import { bookCircle } from "../model/wheelPlaces.ts";
import { readStory } from "../storage/readStory.ts";
import { writeStory } from "../storage/writeStory.ts";
import { TEMPLATES } from "../templates.ts";
import specification from "../../doc/spec/templates.md?raw";

const files = import.meta.glob<{ readonly template: Template }>("./*.template.ts", { eager: true });
const all = Object.values(files).map(({ template }) => template);
const trial = (name: string) => {
  const found = files[`./trial-${name}.template.ts`];
  return found.template;
};

test("no template is in the app that was only made up for the tests", () => {
  expect(TEMPLATES.filter(({ name }) => name.startsWith("Trial"))).toEqual([]);
});

/** The rows of the first table in a part of the specification, with the signs that the app uses. */
function tableUnder(heading: string): string[][] {
  const part = specification.split(`\n${heading}\n`)[1].split(/\n#+ /)[0];
  return [...part.replaceAll("'", "’").matchAll(/^\|(.*)\|$/gm)]
    .slice(2)
    .map(([, row]) => row.split("|").map((cell) => cell.trim()));
}

test("the genres are those of the specification, with its beats in its order", () => {
  const genres = tableUnder("### Genres");
  expect(genres).toHaveLength(6);
  const inApp = templatesOf(TEMPLATES, "genre");
  expect(
    inApp.map(({ name, icon, chapters, scenes, description }) => [
      `**${name}**`,
      icon,
      String(chapters.length),
      String(scenes.length),
      description,
    ]),
  ).toEqual(genres.map((row) => row.slice(0, 5)));
  inApp.forEach(({ name, chapters, scenes, link }, i) => {
    expect(genres[i][5]).toContain(`(${link})`);
    expect(chapters).toEqual([{ title: "Chapter 1" }]);
    expect(scenes.map(({ title, prompt }) => [title, prompt])).toEqual(
      tableUnder(`### ${name}`).map(([title, prompt]) => [title, prompt]),
    );
  });
});

test.each(all.map((template) => [template.name, template] as const))(
  "%s has all that the New story screen shows, and gives a story that can be saved",
  (_, template) => {
    expect(all.filter(({ name }) => name === template.name)).toEqual([template]);
    expect(template.description).not.toBe("");
    expect(template.icon).toBe(firstSymbol(template.icon));
    expect(template.link ?? "https://").toMatch(/^https:\/\//);
    expect(template.dependsOn !== undefined).toBe(template.group === "genre");
    expect(template.chapters.length).toBeGreaterThan(0);

    expect([null, ...GUIDE_IDS]).toContain(template.guide);

    const story = storyFrom(template, "Cinder");
    expect(story.guide).toBe(template.guide);
    expect(story.title).toBe("Cinder");
    expect(story.chapters.map(({ title }) => title)).toEqual(
      template.chapters.map(({ title }) => title),
    );
    // Its list of beats is in story order already, and none is unplaced.
    expect(
      storyOrder(story).map(({ chapter, title, prompt }) => [
        story.chapters.find(({ id }) => id === chapter)?.title,
        title,
        prompt,
      ]),
    ).toEqual(template.scenes.map(({ chapter, title, prompt }) => [chapter.title, title, prompt]));
    expect(readStory(writeStory(story))).toEqual({ ok: true, story, mistakes: [] });
  },
);

test("the beats share the circle equally, from the top", () => {
  const story = storyFrom(trial("walk"), "");
  expect(bookCircle(story).scenes.map(({ start, width }) => [start, width])).toEqual([
    [0, 120],
    [120, 120],
    [240, 120],
  ]);
});

test.each(all)("two stories from $name have nothing in common", (template) => {
  const before = structuredClone(template);
  const [one, two] = [storyFrom(template, "One"), storyFrom(template, "Two")];
  const ids = [one, two].flatMap(({ chapters, scenes }) => [...chapters, ...scenes]);
  const count = 2 * (template.chapters.length + template.scenes.length);
  expect(new Set(ids.map(({ id }) => id)).size).toBe(count);
  expect(new Set(ids).size).toBe(count);
  expect(template).toEqual(before);
});

test("the guide of a template is only where a story begins", () => {
  expect(newStory().guide).toBeNull();
  expect(Object.fromEntries(TEMPLATES.map(({ name, guide }) => [name, guide]))).toEqual({
    "Murder mystery": "three-acts",
    "Romantic Comedy": "three-acts",
    Tragedy: "freytags-pyramid",
    Horror: "three-acts",
    "Body horror": null,
    Heist: "save-the-cat",
  });
  const again = (story: Story) => {
    const read = readStory(writeStory(story));
    if (!read.ok) throw new Error(read.message);
    return read.story;
  };
  const template = trial("walk");
  const off = chooseGuide(storyFrom(template, "One"), null);
  const other = chooseGuide(storyFrom(template, "Two"), "story-circle");
  expect([again(off).guide, again(other).guide]).toEqual([null, "story-circle"]);
  expect(storyFrom(template, "Three").guide).toBe("heros-journey");
});

test("structures and genres are listed apart, each in their order", () => {
  const names = (group: Template["group"]) =>
    templatesOf([trial("play"), trial("errand"), trial("walk")], group).map(({ name }) => name);
  expect(names("structure")).toEqual(["Trial walk", "Trial play"]);
  expect(names("genre")).toEqual(["Trial errand"]);
});

test("a murder mystery that was begun before keeps its prompts, as they came or as they were changed", () => {
  const template = TEMPLATES.find(({ name }) => name === "Murder mystery");
  if (!template) throw new Error("There is no such template");
  const fresh = storyFrom(template, "");
  const at = fresh.scenes.findIndex(({ title }) => title === "The False Lead");
  for (const prompt of [
    "What points to the wrong person, and what innocent secret explains it?",
    "Who lies, and for whom?",
  ]) {
    const old = { ...fresh, scenes: fresh.scenes.with(at, { ...fresh.scenes[at], prompt }) };
    expect(readStory(writeStory(old))).toEqual({ ok: true, story: old, mistakes: [] });
  }
});
