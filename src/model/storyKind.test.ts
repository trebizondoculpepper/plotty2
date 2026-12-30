import { expect, test } from "vite-plus/test";
import { splitChapterAt } from "./chapters.ts";
import { addChapter, addScene, editChapter, newStory } from "./story.ts";
import { chooseKind, divisionOf } from "./storyKind.ts";
import { done } from "../testing/done.ts";
import { chapterTitle } from "./titles.ts";

const titles = ({ chapters }: ReturnType<typeof newStory>) => chapters.map(({ title }) => title);

test("a new story is a novel, and its only chapter takes the word of a play and back", () => {
  const novel = newStory("Cinder");
  expect(divisionOf(novel).many).toBe("chapters");
  const play = chooseKind(novel, "play");
  expect(divisionOf(play).a).toBe("an act");
  expect(titles(play)).toEqual(["Act 1"]);
  expect(chooseKind(play, "novel")).toEqual(novel);
  expect(chooseKind(play, "play")).toBe(play);
});

test("everything else stays as the author has it", () => {
  const one = newStory();
  const [{ id }] = one.chapters;
  const named = done(editChapter(one, id, { title: "Arrival" })).story;
  expect(chooseKind(named, "play")).toEqual({ ...named, kind: "play" });
  const two = addChapter(one, { title: "Chapter 2" }).story;
  expect(chooseKind(two, "play")).toEqual({ ...two, kind: "play" });
});

test("what the app names itself has the word of the kind", () => {
  const play = chooseKind(newStory(), "play");
  const [{ id }] = play.chapters;
  const two = done(addScene(done(addScene(play, id)).story, id));
  expect(done(splitChapterAt(two.story, two.thing.id)).thing.title).toBe("New act");
  expect(chapterTitle({ title: " " }, play)).toBe("Untitled act");
  expect(chapterTitle({ title: " " }, newStory())).toBe("Untitled chapter");
});
