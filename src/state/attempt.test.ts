import { expect, test } from "vite-plus/test";
import { newStory, renameStory, type Story } from "../model/story.ts";
import { addTag } from "../model/tags.ts";
import { attempt } from "./attempt.ts";

function store(start: Story) {
  let now = start;
  return {
    change: (edit: (story: Story) => Story) => (now = edit(now)),
    story: () => now,
  };
}

test("an edit that works changes the story, and gives what it made", () => {
  const start = newStory();
  const { change, story } = store(start);
  const edit = attempt(start, change, (now) => addTag(now, "Mara"));
  expect(edit).toEqual({ ok: true, story: story(), thing: story().tags[0] });
});

test("an edit that is refused changes nothing", () => {
  const start = newStory();
  const { change, story } = store(start);
  expect(attempt(start, change, (now) => addTag(now, " "))).toEqual({
    ok: false,
    problem: "blank",
  });
  expect(story()).toBe(start);
});

test("a change that was made in the meantime stays", () => {
  const start = newStory();
  const { change, story } = store(renameStory(start, "Fog"));
  attempt(start, change, (now) => addTag(now, "Mara"));
  expect(story()).toMatchObject({ title: "Fog", tags: [{ name: "Mara" }] });
  const later = story();
  let offered = 0;
  attempt(start, change, (now) => addTag(now, offered++ === 0 ? "Fog" : " "));
  expect(story()).toBe(later);
});
