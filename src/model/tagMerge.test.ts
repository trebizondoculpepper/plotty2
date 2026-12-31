import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { nameFinder } from "./findNames.ts";
import { addIdea } from "./ideas.ts";
import { moveChapter } from "./chapters.ts";
import { addPicture } from "./pictures.ts";
import { addChapter, addScene, newStory, type Story } from "./story.ts";
import { linkTag } from "./tagLinks.ts";
import { mergeTags, previewTagMerge } from "./tagMerge.ts";
import { addTag, editTag } from "./tags.ts";

/** Everything in it is frozen, so that a change to it would throw. */
function frozen<Value>(value: Value): Value {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(frozen);
  }
  return value;
}

/** Mara, the stranger and the guest in this order, and four scenes. The last one has none of them. */
function example() {
  let story: Story = newStory("Cinder");
  const tag = (name: string, details: Parameters<typeof editTag>[2]) => {
    const added = done(addTag(story, name));
    ({ story } = done(editTag(added.story, added.thing.id, details)));
    return added.thing.id;
  };
  const mara = tag("Mara", {
    type: "character",
    description: "<p>Tall.</p>",
    otherNames: ["Cinders", "the guest"],
    notes: "Ask Jo.",
  });
  const stranger = tag("The stranger", {
    type: "thing",
    icon: "★",
    color: "#aa3333",
    description: "<p>In grey.</p>",
    otherNames: ["cinders", "Her"],
    notes: "A clue.",
  });
  const guest = tag("The guest", { type: "thing", otherNames: ["MARA"] });
  const scene = (title: string, links: readonly (readonly [string, number, string])[]) => {
    const added = done(addScene(story, null, { title }));
    ({ story } = added);
    for (const [id, intensity, role] of links) {
      ({ story } = done(linkTag(story, added.thing.id, id, { intensity, role })));
    }
    return added.thing.id;
  };
  const ball = scene("Ball", [
    [mara, 2, "dances"],
    [stranger, -4, "is asked for"],
    [guest, 4, " "],
  ]);
  const stair = scene("Stair", [[guest, 0, "runs"]]);
  const yard = scene("Yard", [
    [mara, 0, ""],
    [stranger, -0.5, ""],
  ]);
  scene("Kiln", []);
  return { story: frozen(story), mara, stranger, guest, ball, stair, yard };
}

function preview(story: Story, ids: readonly string[]) {
  const plan = previewTagMerge(story, ids);
  if (!plan.ok) throw new Error(plan.problem);
  return plan.merge;
}

test("the first one chosen stays, with the names and descriptions of all in that order", () => {
  const { story, mara, stranger, guest } = example();
  const before = structuredClone(story);
  const { tags, merged } = preview(story, [stranger, guest, mara]);
  expect(tags.map(({ id }) => id)).toEqual([stranger, guest, mara]);
  expect(merged).toEqual({
    id: stranger,
    name: "The stranger",
    type: "thing",
    icon: "★",
    color: "#aa3333",
    description: "<p>In grey.</p><p>Tall.</p>",
    otherNames: ["cinders", "Her", "The guest", "MARA"],
    notes: "A clue.",
  });
  expect(story).toEqual(before);
});

test("each scene gets one link, with the strongest intensity and the roles in the order chosen", () => {
  const { story, mara, stranger, guest, ball, stair, yard } = example();
  const links = (ids: readonly string[]) =>
    preview(story, ids).scenes.map(({ scene, link }) => [scene.id, link.intensity, link.role]);
  // −4, +2 and +4 give +4.
  expect(links([stranger, mara, guest])).toEqual([
    [ball, 4, "is asked for; dances"],
    [stair, 0, "runs"],
    [yard, -0.5, ""],
  ]);
  // Without the third it is −4.
  expect(links([mara, stranger])).toEqual([
    [ball, -4, "dances; is asked for"],
    [yard, -0.5, ""],
  ]);
  const [first] = preview(story, [stranger, mara, guest]).scenes;
  expect(first.link.tag).toBe(stranger);
  expect(first.before.map(({ tag, intensity }) => [tag, intensity])).toEqual([
    [stranger, -4],
    [mara, 2],
    [guest, 4],
  ]);
});

test("what the others lose is told, and what is the same isn't", () => {
  const { story, mara, stranger, guest } = example();
  const lost = (ids: readonly string[]) =>
    preview(story, ids).discarded.map(({ tag, parts }) => [tag.id, parts]);
  expect(lost([mara, stranger, guest])).toEqual([
    [stranger, ["type", "icon", "color", "notes"]],
    [guest, ["type", "icon", "color"]],
  ]);
  const twin = done(addTag(story, "The twin", "thing"));
  expect(preview(twin.story, [guest, twin.thing.id]).discarded).toEqual([]);
});

test("ideas and pictures of the others go over to the first, and none names it twice", () => {
  const { story, mara, stranger, guest } = example();
  const one = done(addIdea(story, "A shoe"));
  const two = done(addIdea(one.story, "A coach"));
  const three = done(addIdea(two.story, "A clock"));
  const linked: Story = {
    ...three.story,
    ideas: three.story.ideas.map((idea) => {
      if (idea.id === one.thing.id) return { ...idea, tags: [guest, mara, stranger] };
      if (idea.id === two.thing.id) {
        const became = [stranger, mara].map((id) => ({ kind: "tag" as const, id }));
        return { ...idea, tags: [guest], became };
      }
      return { ...idea, tags: [mara] };
    }),
  };
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const drawn = done(addPicture(linked, stranger, { source: "In grey.", image }));
  const { ideas, pictures } = preview(frozen(drawn.story), [mara, stranger, guest]);
  expect(ideas.map(({ id, tags, became }) => ({ id, tags, became }))).toEqual([
    { id: one.thing.id, tags: [mara], became: [] },
    { id: two.thing.id, tags: [], became: [{ kind: "tag", id: mara }] },
  ]);
  expect(pictures).toEqual([drawn.thing]);
});

test("a name that a tag outside the merge has too still means either", () => {
  const { story, mara, stranger, guest } = example();
  const { merged } = preview(story, [stranger, guest]);
  const after = [merged, ...story.tags.filter(({ id }) => id === mara)];
  const { find } = nameFinder(after);
  const [shared] = find("Cinders");
  expect(new Set(shared.tags)).toEqual(new Set([mara, stranger]));
  expect(find("The stranger")).toMatchObject([{ tags: [stranger] }]);
});

test("merging gives what the preview says, and nothing names the others any more", () => {
  const { story: old, mara, stranger, guest, ball } = example();
  const idea = done(addIdea(old, "A shoe"));
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const drawn = done(addPicture(idea.story, guest, { source: "In grey.", image }));
  const fog = done(addTag(drawn.story, "Fog"));
  let { story } = done(linkTag(fog.story, ball, fog.thing.id, { intensity: 1, role: "" }));
  const ideas = story.ideas.map((each) => ({ ...each, tags: [guest, fog.thing.id] }));
  story = frozen({ ...story, ideas });
  const ids = [stranger, guest, mara];
  const { merged, scenes } = preview(story, ids);
  const after = done(mergeTags(story, ids));
  expect(after.thing).toEqual(merged);
  expect(after.story.tags).toEqual([merged, fog.thing]);
  for (const { scene, link } of scenes) {
    const now = after.story.scenes.find(({ id }) => id === scene.id);
    expect(now?.tags.filter(({ tag }) => ids.includes(tag))).toEqual([link]);
  }
  // It stands where the first of them stood, before the fog.
  const tagsOfBall = after.story.scenes.find(({ id }) => id === ball)?.tags;
  expect(tagsOfBall?.map(({ tag }) => tag)).toEqual([stranger, fog.thing.id]);
  expect(after.story.ideas[0].tags).toEqual([stranger, fog.thing.id]);
  expect(after.story.pictures).toEqual([{ ...drawn.thing, of: stranger }]);
  const text = JSON.stringify(after.story);
  expect(text).not.toContain(`"${mara}"`);
  expect(text).not.toContain(`"${guest}"`);
  expect(mergeTags(story, [mara])).toEqual({ ok: false, problem: "too few" });
  expect(mergeTags(story, [mara, "gone"])).toEqual({ ok: false, problem: "missing" });
});

test("the words of the stamp Text stay on it, and otherwise join the role", () => {
  const { story: old, mara, stranger, ball } = example();
  const link = (tag: string, role: string, words?: string) => ({
    ...{ tag, intensity: 1, role },
    ...(words !== undefined && { words }),
  });
  const story: Story = {
    ...old,
    tags: old.tags.map((tag) => (tag.id === mara ? { ...tag, stamp: "words" as const } : tag)),
    scenes: old.scenes.map((scene) =>
      scene.id === ball
        ? { ...scene, tags: [link(mara, "says", "too slow"), link(stranger, "hides")] }
        : scene,
    ),
  };
  const linksOf = (ids: readonly string[]) =>
    done(mergeTags(story, ids)).story.scenes.find(({ id }) => id === ball)?.tags;
  expect(linksOf([mara, stranger])).toEqual([link(mara, "says; hides", "too slow")]);
  expect(linksOf([stranger, mara])).toEqual([link(stranger, "hides; says; too slow")]);
});

test("it takes two different tags of this story", () => {
  const { story, mara } = example();
  const tooFew = { ok: false, problem: "too few" };
  expect(previewTagMerge(story, [])).toEqual(tooFew);
  expect(previewTagMerge(story, [mara])).toEqual(tooFew);
  expect(previewTagMerge(story, [mara, mara])).toEqual(tooFew);
  expect(previewTagMerge(story, [mara, "gone"])).toEqual({ ok: false, problem: "missing" });
});

test("the scenes come in story order, also after a chapter was moved", () => {
  const first = addChapter(newStory(), { title: "First" });
  const second = addChapter(first.story, { title: "Second" });
  let { story }: { story: Story } = second;
  const ids = ["Mara", "Guest"].map((name) => {
    const added = done(addTag(story, name));
    ({ story } = added);
    return added.thing.id;
  });
  for (const chapter of [first, second]) {
    const added = done(addScene(story, chapter.thing.id, { title: chapter.thing.title }));
    ({ story } = done(linkTag(added.story, added.thing.id, ids[1], { intensity: 1, role: "" })));
  }
  const titles = (now: Story) => {
    const plan = previewTagMerge(now, ids);
    return plan.ok ? plan.merge.scenes.map(({ scene }) => scene.title) : [];
  };
  expect(titles(story)).toEqual(["First", "Second"]);
  ({ story } = done(moveChapter(story, second.thing.id, { before: first.thing.id })));
  expect(titles(story)).toEqual(["Second", "First"]);
});
