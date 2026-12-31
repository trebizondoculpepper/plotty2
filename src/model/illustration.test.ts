import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { addIdea } from "./ideas.ts";
import { illustrationRequest, includedAtFirst, toSend } from "./illustration.ts";
import { addNote } from "./passages.ts";
import { addPicture } from "./pictures.ts";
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
    seen: [],
  });
  const hall = described(newStory(), "The hall", "location", "");
  expect(illustrationRequest(hall.story, hall.id)).toEqual({
    name: "The hall",
    prompt: "An illustration of a location called “The hall”.",
    isDescribed: false,
    seen: [],
  });
  const it = described(newStory(), "It", "unknown", "<p>Grey.</p>");
  expect(illustrationRequest(it.story, it.id)?.prompt).toBe("An illustration of “It”.\n\nGrey.");
  const pin = described(newStory(), "Fix", "utility", "");
  expect(illustrationRequest(pin.story, pin.id)?.prompt).toBe("An illustration of “Fix”.");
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
  const request = illustrationRequest(story, id);
  if (!request) throw new Error("No request");
  expect(request).toMatchObject({
    name: "The ball",
    prompt: "An illustration of a scene called “The ball”.\n\nThey dance.",
    isDescribed: true,
  });
  // A feeling can't be seen. The hall has no description, and so isn't included at first.
  expect(request.seen.map(({ name, isDescribed }) => [name, isDescribed])).toEqual([
    ["Mara", true],
    ["The hall", false],
  ]);
  expect(toSend(request.prompt, request, includedAtFirst(request.seen)).text).toBe(
    `${request.prompt}\n\nIn it is a character called “Mara”. Tall.`,
  );
});

test("only what the author chose about a scene is sent, and nothing of other scenes", () => {
  let { story, id: mara } = described(newStory(), "Mara", "character", "<p>Tall.</p>");
  let tom: string;
  ({ story, id: tom } = described(story, "Tom", "character", "<p>Short.</p>"));
  let stranger: string;
  ({ story, id: stranger } = described(story, "Stranger", "character", "<p>Grey.</p>"));
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const ids: string[] = [];
  for (const [of, name] of [
    [mara, " young "],
    [mara, "old, one leg missing"],
    [tom, "Tom"],
    [stranger, "grey"],
  ] as const) {
    const drawn = done(addPicture(story, of, { name, source: "", image }));
    ({ story } = drawn);
    ids.push(drawn.thing.id);
  }
  const ball = done(addScene(story, null, { title: "The ball" }));
  const road = done(addScene(ball.story, null, { title: "The road" }));
  story = road.story;
  for (const tag of [mara, tom]) story = done(linkTag(story, ball.thing.id, tag)).story;
  story = done(linkTag(story, road.thing.id, stranger)).story;

  const request = illustrationRequest(story, ball.thing.id);
  if (!request) throw new Error("No request");
  expect(request.seen.map(({ name }) => name)).toEqual(["Mara", "Tom"]);
  expect(request.seen[0].pictures.map(({ name }) => name)).toEqual([
    "young",
    "old, one leg missing",
  ]);
  const sent = toSend("A ball.", request, [
    { id: mara, words: "Mara has one leg.", pictures: [ids[1], ids[3]] },
    { id: stranger, words: "Grey.", pictures: [ids[3]] },
  ]);
  expect(sent.text).toBe("A ball.\n\nMara has one leg.");
  expect(sent.pictures.map(({ id }) => id)).toEqual([ids[1]]);
  // Without its words a picture can still go along.
  expect(toSend(" ", request, [{ id: tom, words: "", pictures: [ids[2]] }])).toMatchObject({
    text: "",
    pictures: [{ name: "Tom" }],
  });
});

test("an idea is asked for in its own words, and nothing is asked for what is gone", () => {
  const { story, thing } = done(addIdea(newStory(), "A glass shoe\non a stair"));
  expect(illustrationRequest(story, thing.id)).toEqual({
    name: "A glass shoe",
    prompt: "An illustration of this idea:\n\nA glass shoe\non a stair",
    isDescribed: true,
    seen: [],
  });
  expect(illustrationRequest(story, "gone")).toBeNull();
  const empty = done(addScene(newStory(), null, { title: "" }));
  expect(illustrationRequest(empty.story, empty.thing.id)).toEqual({
    name: "Untitled scene",
    prompt: "An illustration of a scene.",
    isDescribed: false,
    seen: [],
  });
});

test("the main text that a note is on is never asked for", () => {
  const { story, thing } = done(addScene(newStory(), null, { title: "The ball" }));
  const passage = {
    words: "She hid the key.",
    highlighted: () => "<p><mark>She hid the key.</mark></p>",
  };
  const noted = done(addNote(story, thing.id, "text", passage));
  expect(noted.thing.passages[0].words).toBe("She hid the key.");
  const asked = illustrationRequest(noted.story, noted.thing.id);
  expect(asked?.prompt).toBe("An illustration of this idea:");
  expect(asked?.isDescribed).toBe(false);
});
