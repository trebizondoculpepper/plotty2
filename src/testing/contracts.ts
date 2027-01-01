import { FULL, readDrawing, writeDrawing } from "../model/drawing.ts";
import { CIRCLES, cleanHub, FIRST_HUB, sameHub } from "../model/hub.ts";
import { cleanName, sameName } from "../model/names.ts";
import { highlightsIn, PASSAGE_FIELDS } from "../model/passages.ts";
import { isColor } from "../model/recolor.ts";
import { allChapters, placedIn } from "../model/placement.ts";
import { storyOrder } from "../model/sceneOrder.ts";
import { goalOf, isGoal } from "../model/goal.ts";
import type { Story } from "../model/story.ts";
import { importanceOf } from "../model/sceneWeight.ts";
import { INTENSITY } from "../model/tagLinks.ts";
import { firstSymbol } from "../model/tags.ts";
import { TAG_TYPE_IDS } from "../model/tagTypes.ts";
import { SCENE_SIZES } from "../model/sceneSizes.ts";
import { bookCircle } from "../model/wheelPlaces.ts";
import { PARTS, type AnyEdit } from "./edits.ts";

/** What is wrong with a story that every story must have right, whatever was done to it. */
export function brokenContracts(story: Story): string[] {
  const { scenes, tags, ideas, links } = story;
  const chapters = allChapters(story);
  const broken: string[] = [];
  const expect = (holds: boolean, contract: string) => {
    if (!holds) broken.push(contract);
  };
  const ids = (things: readonly { readonly id: string }[]) => new Set(things.map(({ id }) => id));
  const [chapterIds, sceneIds, tagIds] = [chapters, scenes, tags].map(ids);

  const all = [...chapters, ...scenes, ...tags, ...ideas];
  expect(ids(all).size === all.length, "no two things have the same id");
  expect(story.chapters.length > 0, "a story has a chapter");
  expect(
    [story, ...chapters].map(goalOf).every((goal) => goal === null || isGoal(goal)),
    "the story and its chapters have targets that can be, or none",
  );
  for (const { id, color } of [...chapters, ...scenes, ...ideas]) {
    expect(color === null || isColor(color), `${id} has a colour, or none`);
  }

  const isPlaced = placedIn(story);
  for (const { id, chapter, tags: links, importance, target, minutes, angle } of scenes) {
    expect(importanceOf(importance) !== null, `scene ${id} has an importance that exists`);
    expect(
      (target === null || isGoal({ unit: "words", number: target })) &&
        (minutes === undefined ||
          (target === null && isGoal({ unit: "minutes", number: minutes }))),
      `scene ${id} has one target that can be, or none`,
    );
    expect(chapter === null || chapterIds.has(chapter), `scene ${id} is in a chapter of the story`);
    expect(angle === null || !isPlaced({ chapter }), `scene ${id} has an angle only when unplaced`);
    expect(
      new Set(links.map(({ tag }) => tag)).size === links.length,
      `scene ${id} has a tag once`,
    );
    for (const { tag, intensity, role, words } of links) {
      expect(tagIds.has(tag), `scene ${id} has tags of the story`);
      const { min, max, step } = INTENSITY;
      expect(
        intensity >= min && intensity <= max && Number.isInteger((intensity - min) / step),
        `scene ${id} has an intensity that exists`,
      );
      expect(role === cleanName(role), `scene ${id} has a clean role`);
      const isText = tags.find((each) => each.id === tag)?.stamp === "words";
      expect(
        words === undefined || (isText && words !== "" && words === cleanName(words)),
        `scene ${id} has clean words, and only on the stamp Text`,
      );
    }
  }

  tags.forEach(({ id, name, type, stamp, icon, color }, i) => {
    expect(name !== "" && name === cleanName(name), `${id} has a clean name`);
    expect(!tags.slice(0, i).some((other) => sameName(other.name, name)), `${id} has its own name`);
    expect(TAG_TYPE_IDS.includes(type), `tag ${id} has a type that exists`);
    expect(
      stamp === undefined || !tags.slice(0, i).some((other) => other.stamp === stamp),
      `tag ${id} is a stamp that no other tag is`,
    );
    expect(icon === null || icon === firstSymbol(icon), `tag ${id} has one symbol as an icon`);
    expect(color === null || isColor(color), `tag ${id} has a colour, or that of its type`);
  });

  for (const scene of scenes) {
    const about = new Map(
      ideas.flatMap(({ passages }) => passages.map((each) => [each.id, each.scene])),
    );
    const found = PASSAGE_FIELDS.flatMap((field) => highlightsIn(scene[field]));
    const areNotes = found.every((id) => about.get(id) === scene.id);
    expect(areNotes, `scene ${scene.id} has highlights only of its own notes`);
  }
  for (const { id, became, belongsTo, x, y, passages, drawing } of ideas) {
    expect(
      drawing === writeDrawing(readDrawing(drawing)) && drawing.length <= FULL,
      `idea ${id} has a clean sketch that isn't too large`,
    );
    expect(
      passages.every(({ scene }) => sceneIds.has(scene)),
      `idea ${id} is about scenes of the story`,
    );
    expect(
      (x === null && y === null) || (Number.isInteger(x) && Number.isInteger(y)),
      `idea ${id} lies on whole pixels or nowhere`,
    );
    const links = became.map((link) => `${link.kind} ${link.id}`);
    expect(new Set(links).size === links.length, `idea ${id} became each thing once`);
    for (const link of became) {
      const there = link.kind === "scene" ? sceneIds : tagIds;
      expect(there.has(link.id), `idea ${id} became things of the story`);
    }
    const owners = belongsTo.map((link) => link.id);
    expect(new Set(owners).size === owners.length, `idea ${id} belongs to each thing once`);
    for (const link of belongsTo) {
      const there = { scene: sceneIds, chapter: chapterIds, book: new Set([""]) }[link.kind];
      expect(there.has(link.id), `idea ${id} belongs to things of the story`);
    }
  }

  for (const { id, tags: own, became } of ideas) {
    const all = [...own, ...became.map((link) => link.id)];
    expect(new Set(all).size === all.length, `idea ${id} has each tag once`);
    expect(
      own.every((tag) => tagIds.has(tag)),
      `idea ${id} has tags of the story`,
    );
  }
  for (const idea of ideas) {
    const { id, where, reason } = idea;
    expect(
      where === "retired" || reason === "",
      `idea ${id} has a reason only when it is resolved`,
    );
  }

  const ideaIds = ids(ideas);
  const pairs = links.map(({ between }) => between.toSorted().join(" "));
  expect(new Set(pairs).size === pairs.length, "two ideas have one link at most");
  for (const { between, label } of links) {
    expect(between[0] !== between[1], "no idea is linked to itself");
    expect(
      between.every((id) => ideaIds.has(id)),
      "links join ideas of the story",
    );
    expect(label === cleanName(label), "links have clean labels");
  }

  for (const circle of CIRCLES) {
    const words = story.hub[circle];
    expect(words.length === FIRST_HUB[circle].length, `the ${circle} circle has all its words`);
  }
  expect(sameHub(story.hub, cleanHub(story.hub)), "the hub has clean words");

  const order = storyOrder(story);
  expect(order.length === scenes.length, "story order has every scene once");
  const placed = order.filter(placedIn(story)).map(({ id }) => id);
  const near = (one: number, other: number) => Math.abs(one - other) < 1e-9;
  for (const size of SCENE_SIZES) {
    const circle = bookCircle(story, size);
    expect(
      circle.scenes.map(({ scene }) => scene).join() === placed.join(),
      "the circle has story order",
    );
    let end = 0;
    for (const { chapter, start, width, isEmpty } of circle.chapters) {
      expect(near(start, end), "chapters on the circle don't overlap or leave gaps");
      expect(width > 0, "every chapter has a part of the circle");
      const own = circle.scenes.filter(({ scene }) =>
        scenes.some(({ id, chapter: its }) => id === scene && its === chapter),
      );
      expect(isEmpty === (own.length === 0), "the circle knows which chapters have no scenes");
      for (const scene of own) {
        expect(scene.width > 0, "every scene on the circle can be seen");
        if (size === "equal") {
          expect(
            near(scene.width, circle.scenes[0].width),
            "scenes on the circle are equally wide",
          );
        }
        expect(near(scene.start, end), "scenes fill the part of their chapter");
        end = scene.start + scene.width;
      }
      if (!isEmpty) expect(near(start + width, end), "a chapter ends with its scenes");
      end = start + width;
    }
    expect(near(end, 360), "the chapters fill the circle");
  }
  return [...new Set(broken)];
}

/** What an edit added or removed that it shouldn't have. */
export function brokenByEdit(before: Story, after: Story, { mayChange }: AnyEdit): string[] {
  return PARTS.flatMap((part) => {
    const [old, now] = [before, after].map((story) =>
      (part === "chapters" ? allChapters(story) : story[part]).map(({ id }) => id),
    );
    const changed =
      old.filter((id) => !now.includes(id)).length + now.filter((id) => !old.includes(id)).length;
    return changed <= (part === mayChange ? 1 : 0) ? [] : [`the edit leaves the other ${part}`];
  });
}
