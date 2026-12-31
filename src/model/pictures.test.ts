import { expect, test } from "vite-plus/test";
import { deleteChapter } from "./chapters.ts";
import { addIdea, addStroke, deleteIdea } from "./ideas.ts";
import {
  addPicture,
  chooseScenePicture,
  isImage,
  namePicture,
  pictureName,
  pictureWords,
  picturedNames,
  picturesOf,
  removePicture,
} from "./pictures.ts";
import { addChapter, addScene, deleteScenes, newStory, type StoryEdit } from "./story.ts";
import { addTag, deleteTag, editTag } from "./tags.ts";

const ONE = "data:image/png;base64,iVBORw0KGgo=";
const OTHER = "data:image/webp;base64,UklGRg==";

function done<Thing, Problem>(edit: StoryEdit<Thing, Problem>) {
  if (!edit.ok) throw new Error(String(edit.problem));
  return edit;
}

test("a tag can have two pictures, and rewriting it changes neither", () => {
  const { story, thing: tag } = done(addTag(newStory(), "Mara"));
  const first = done(addPicture(story, tag.id, { source: "Tall", image: ONE }));
  const second = done(addPicture(first.story, tag.id, { source: "Tall, older", image: OTHER }));
  expect(second.story.pictures).toEqual([
    {
      id: first.thing.id,
      of: tag.id,
      name: "",
      source: "Tall",
      shows: "",
      image: ONE,
      standsForScene: false,
    },
    {
      id: second.thing.id,
      of: tag.id,
      name: "",
      source: "Tall, older",
      shows: "",
      image: OTHER,
      standsForScene: false,
    },
  ]);
  expect(second.story.tags).toBe(story.tags);
  const rewritten = done(editTag(second.story, tag.id, { description: "<p>Small</p>" }));
  expect(rewritten.story.pictures).toBe(second.story.pictures);
});

test("a picture is described by what it shows, or else by what it was made from", () => {
  const { story, thing: tag } = done(addTag(newStory(), "Mara"));
  const add = (source: string, shows?: string) =>
    done(addPicture(story, tag.id, { source, shows, image: ONE })).thing;
  expect(pictureWords(add("Tall", " Tall, with a hat. "))).toBe("Tall, with a hat.");
  expect(pictureWords(add("Tall"))).toBe("Tall");
  expect(pictureWords(add(" "))).toBe("Without a description");
  expect(pictureName({ name: "" }, 1)).toBe("Picture 2");
  expect(pictureName({ name: "old" }, 1)).toBe("old");
});

test("a picture of an idea leaves its words and its sketch alone", () => {
  const { story, thing } = done(addIdea(newStory(), "A lighthouse"));
  const drawn = done(
    addStroke(story, thing.id, { tool: "pen", ink: 0, width: 2, points: [{ x: 1, y: 1 }] }),
  );
  const { story: after } = done(addPicture(drawn.story, thing.id, { source: "", image: ONE }));
  expect(after.ideas).toBe(drawn.story.ideas);
  expect(after.ideas[0].drawing).not.toBe("");
});

test("only something in the story can have a picture, and only an image is one", () => {
  const { story, thing } = done(addTag(newStory(), "Mara"));
  expect(addPicture(story, "gone", { source: "", image: ONE })).toEqual({
    ok: false,
    problem: "missing",
  });
  for (const image of [
    "",
    "https://example.org/mara.png",
    "data:image/svg+xml;base64,PHN2Zz4=",
    "data:text/html;base64,PGI+",
    'data:image/png;base64,iVBO" onerror="x',
  ]) {
    expect(isImage(image)).toBe(false);
    expect(addPicture(story, thing.id, { source: "", image })).toEqual({
      ok: false,
      problem: "image",
    });
  }
});

test("a picture goes with what it shows, and only with that", () => {
  const tagged = done(addTag(newStory(), "Mara"));
  const chapter = addChapter(tagged.story, { title: "The storm" });
  const scene = done(addScene(chapter.story, chapter.thing.id, { title: "Ash" }));
  const idea = done(addIdea(scene.story, "A lighthouse\nby the sea"));
  const things = [tagged.thing.id, chapter.thing.id, scene.thing.id, idea.thing.id];
  const story = things.reduce(
    (now, of) => done(addPicture(now, of, { source: "", image: ONE })).story,
    idea.story,
  );
  const [mara, storm, ash, lighthouse] = story.pictures;
  expect(done(deleteTag(story, tagged.thing.id)).story.pictures).toEqual([storm, ash, lighthouse]);
  expect(done(deleteScenes(story, [scene.thing.id])).story.pictures).toEqual([
    mara,
    storm,
    lighthouse,
  ]);
  expect(done(deleteChapter(story, chapter.thing.id)).story.pictures).toEqual([
    mara,
    ash,
    lighthouse,
  ]);
  expect(done(deleteIdea(story, idea.thing.id)).story.pictures).toEqual([mara, storm, ash]);

  const names = (now: typeof story) =>
    picturedNames(
      now,
      now.pictures.map(({ id }) => id),
    );
  expect(names(story)).toEqual(["Mara", "The storm", "Ash", "A lighthouse"]);
  expect(names(done(deleteTag(story, tagged.thing.id)).story)).toEqual([
    "The storm",
    "Ash",
    "A lighthouse",
  ]);
  expect(names(done(deleteScenes(story, [scene.thing.id])).story)).toEqual([
    "Mara",
    "The storm",
    "A lighthouse",
  ]);
  // Its scene stays.
  expect(names(done(deleteChapter(story, chapter.thing.id)).story)).toEqual([
    "Mara",
    "Ash",
    "A lighthouse",
  ]);
  expect(names(done(deleteIdea(story, idea.thing.id)).story)).toEqual(["Mara", "The storm", "Ash"]);
});

test("one of its own pictures stands for a scene, and taking that back keeps them all", () => {
  const chapter = addChapter(newStory(), { title: "The storm" });
  const ash = done(addScene(chapter.story, chapter.thing.id, { title: "Ash" }));
  const snow = done(addScene(ash.story, chapter.thing.id, { title: "Snow" }));
  const [scene, other] = [ash.thing.id, snow.thing.id];
  const first = done(addPicture(snow.story, scene, { source: "", image: ONE }));
  const second = done(addPicture(first.story, scene, { source: "", image: OTHER }));
  const { story } = done(addPicture(second.story, other, { source: "", image: ONE }));
  const chosen = (now: typeof story) =>
    now.pictures.filter(({ standsForScene }) => standsForScene).map(({ id }) => id);
  expect(chosen(story)).toEqual([]);

  const edit = done(chooseScenePicture(story, scene, first.thing.id));
  const one = edit.story;
  expect(one.pictures).toContain(edit.thing);
  expect(edit.thing?.standsForScene).toBe(true);
  expect(chosen(one)).toEqual([first.thing.id]);
  const two = done(chooseScenePicture(one, scene, second.thing.id)).story;
  expect(chosen(two)).toEqual([second.thing.id]);
  expect(picturesOf(two, scene).map(({ image }) => image)).toEqual([ONE, OTHER]);
  expect(two.scenes).toBe(story.scenes);
  // The same choice again is no change, so that Undo has no empty step.
  expect(done(chooseScenePicture(two, scene, second.thing.id)).story).toBe(two);
  expect(done(chooseScenePicture(story, scene, null)).story).toBe(story);
  expect(done(chooseScenePicture(two, scene, null)).story).toEqual(story);

  const missing = { ok: false, problem: "missing" };
  expect(chooseScenePicture(story, other, first.thing.id)).toEqual(missing);
  expect(chooseScenePicture(story, "gone", null)).toEqual(missing);
});

test("a picture can be named and removed, and the others stay as they are", () => {
  const { story, thing: tag } = done(addTag(newStory(), "Mara"));
  const first = done(addPicture(story, tag.id, { source: "Tall", image: ONE }));
  const second = done(addPicture(first.story, tag.id, { source: "Tall", image: OTHER }));
  const named = done(namePicture(second.story, second.thing.id, " older "));
  expect(named.story.pictures).toEqual([first.thing, { ...second.thing, name: "older" }]);
  expect(done(namePicture(named.story, second.thing.id, "older ")).story).toBe(named.story);
  const removed = done(removePicture(named.story, first.thing.id));
  expect(removed.story.pictures).toEqual([named.thing]);
  expect(removed.story.tags).toBe(story.tags);
  for (const edit of [
    namePicture(removed.story, first.thing.id, "x"),
    removePicture(removed.story, first.thing.id),
  ])
    expect(edit).toEqual({ ok: false, problem: "missing" });
});
