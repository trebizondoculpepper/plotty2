import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { addIdea } from "./ideas.ts";
import { illustrationRequest } from "./illustration.ts";
import { addNote } from "./passages.ts";
import { addScene, newStory, type Story } from "./story.ts";
import { linkTag } from "./tagLinks.ts";
import { addTag, editTag } from "./tags.ts";
import type { TagTypeId } from "./tagTypes.ts";

function described(story: Story, name: string, type: TagTypeId, description: string) {
  const added = done(addTag(story, name));
  const { id } = added.thing;
  return {
    id,
    story: done(editTag(added.story, id, { type, description, notes: "Secret." })).story,
  };
}

test("a character and a location are asked for by name, kind and description, without the notes", () => {
  const mara = described(
    newStory(),
    "Mara",
    "character",
    "<p>Tall &amp; <b>pale</b>.</p><p>One glove.</p>",
  );
  expect(illustrationRequest(mara.story, mara.id)).toEqual({
    name: "Mara",
    prompt: "An illustration of a character called “Mara”.\n\nTall & pale.\nOne glove.",
    isDescribed: true,
  });
  const hall = described(newStory(), "The hall", "location", "");
  expect(illustrationRequest(hall.story, hall.id)).toEqual({
    name: "The hall",
    prompt: "An illustration of a location called “The hall”.",
    isDescribed: false,
  });
  const it = described(newStory(), "It", "unknown", "<p>Grey.</p>");
  expect(illustrationRequest(it.story, it.id)?.prompt).toBe("An illustration of “It”.\n\nGrey.");
});

test("a scene takes its précis and what can be seen in it, and not its text", () => {
  let { story, id: mara } = described(newStory(), "Mara", "character", "<p>Tall.</p>");
  const fear = described(story, "Fear", "emotion", "<p>Cold.</p>");
  const hall = described(fear.story, "The hall", "location", "");
  const added = done(addScene(hall.story, null, { title: "The ball" }));
  const { id } = added.thing;
  story = added.story;
  for (const tag of [mara, fear.id, hall.id]) story = done(linkTag(story, id, tag)).story;
  story = {
    ...story,
    scenes: story.scenes.map((scene) => ({
      ...scene,
      precis: "<p>They dance.</p>",
      text: "<p>Long.</p>",
    })),
  };
  expect(illustrationRequest(story, id)).toEqual({
    name: "The ball",
    prompt:
      "An illustration of a scene called “The ball”.\n\nThey dance.\n\nIn it is a character called “Mara”. Tall.",
    isDescribed: true,
  });
});

test("an idea is asked for in its own words, and nothing is asked for what is gone", () => {
  const { story, thing } = done(addIdea(newStory(), "A glass shoe\non a stair"));
  expect(illustrationRequest(story, thing.id)).toEqual({
    name: "A glass shoe",
    prompt: "An illustration of this idea:\n\nA glass shoe\non a stair",
    isDescribed: true,
  });
  expect(illustrationRequest(story, "gone")).toBeNull();
  const empty = done(addScene(newStory(), null, { title: "" }));
  expect(illustrationRequest(empty.story, empty.thing.id)).toEqual({
    name: "Untitled scene",
    prompt: "An illustration of a scene.",
    isDescribed: false,
  });
});

test("the main text that a note is on is never asked for", () => {
  const { story, thing } = done(addScene(newStory(), null, { title: "The ball" }));
  const passage = {
    words: "She hid the key.",
    highlighted: () => "<p><mark>She hid the key.</mark></p>",
  };
  const noted = done(addNote(story, thing.id, "text", passage));
  expect(noted.thing.about?.passage).toBe("She hid the key.");
  const asked = illustrationRequest(noted.story, noted.thing.id);
  expect(asked?.prompt).toBe("An illustration of this idea:");
  expect(asked?.isDescribed).toBe(false);
});
