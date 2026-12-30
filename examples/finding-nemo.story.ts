import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_reef: Chapter = { title: "The Reef", notes: "<p>Once, Every day and One day.</p>" };

const chapter_ocean: Chapter = {
  title: "The Open Sea",
  notes: "<p>The three consequences, from the search to the current.</p>",
};

const chapter_sydney: Chapter = { title: "Sydney", notes: "<p>Finally, and Since then.</p>" };

const tag_marlin: Tag = {
  name: "Marlin",
  type: "character",
  description: "<p>A clownfish and a father. He expects the worst, because it has happened.</p>",
  color: "#efb99a",
};

const tag_nemo: Tag = {
  name: "Nemo",
  type: "character",
  description: "<p>His son, who has one small fin and wants to see the world.</p>",
  color: "#d99aef",
};

const tag_dory: Tag = {
  name: "Dory",
  type: "character",
  description: "<p>She forgets nearly everything, and trusts nearly everybody.</p>",
  color: "#9abdef",
};

const tag_gill: Tag = {
  name: "Gill",
  type: "character",
  description: "<p>The leader of the fish in the tank. He has tried to escape before.</p>",
  color: "#9aef9a",
};

const tag_darla: Tag = {
  name: "Darla",
  type: "character",
  description: "<p>The dentist’s niece. Fish don’t live long with her.</p>",
  color: "#ef9a9a",
};

const tag_reef: Tag = {
  name: "The reef",
  type: "location",
  description: "<p>Home, with a drop at its edge where the open sea begins.</p>",
};

const tag_sea: Tag = {
  name: "The open sea",
  type: "location",
  description: "<p>All that Marlin has kept away from.</p>",
};

const tag_tank: Tag = {
  name: "The dentist’s tank",
  type: "location",
  description: "<p>A small, clean world with a window onto the harbour.</p>",
};

const tag_mask: Tag = {
  name: "The diver’s mask",
  type: "macguffin",
  icon: "🤿",
  description: "<p>It has the address on it.</p>",
};

const tag_fear: Tag = {
  name: "Marlin’s fear",
  type: "emotion",
  description: "<p>It begins as love, and becomes a cage for both of them.</p>",
};

const tag_trust: Tag = {
  name: "Trust",
  type: "emotion",
  description: "<p>Marlin’s trust in others, and most of all in his son.</p>",
};

const tag_letting: Tag = {
  name: "Letting go",
  type: "theme",
  description: "<p>Someone who is never at risk never grows.</p>",
};

const scene_s01: Scene = {
  chapter: chapter_reef,
  title: "One egg is left",
  precis:
    "<p>Marlin and Coral choose a home at the edge of the reef. A barracuda attacks. Marlin wakes alone, with a single egg, and promises that nothing will ever happen to it.</p>",
  notes: "<p>Once. The story says who it is about, and why he is so afraid.</p>",
  importance: 3,
  tags: [
    { tag: tag_marlin, intensity: 5 },
    { tag: tag_nemo, role: "introduced" },
    { tag: tag_reef },
    { tag: tag_fear, intensity: 4, role: "setup" },
    { tag: tag_trust, intensity: -3 },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_reef,
  title: "Out and back in again",
  precis:
    "<p>On the first day of school Marlin checks the way out of the anemone again and again. He tells the teacher about Nemo’s small fin before Nemo can speak.</p>",
  notes:
    "<p>Every day. This is what their life has been like for years. The routine is clear, and so is what is wrong with it.</p>",
  importance: 2,
  tags: [
    { tag: tag_marlin, intensity: 4 },
    { tag: tag_nemo, intensity: 3 },
    { tag: tag_reef },
    { tag: tag_fear, intensity: 4 },
    { tag: tag_trust, intensity: -4 },
    { tag: tag_letting, role: "setup" },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_reef,
  title: "Nemo swims to the boat",
  precis:
    "<p>Marlin follows the class to the edge of the reef and says in front of everyone that Nemo can’t do it. Nemo swims out to touch the boat, to show that he can.</p>",
  notes:
    "<p>One day. The routine breaks because of the routine: Marlin’s fear drives Nemo to where the danger is.</p>",
  importance: 2,
  tags: [
    { tag: tag_marlin, intensity: 4 },
    { tag: tag_nemo, intensity: 5 },
    { tag: tag_reef },
    { tag: tag_fear, intensity: 5 },
    { tag: tag_trust, intensity: -5 },
    { tag: tag_letting },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_reef,
  title: "The divers take him",
  precis:
    "<p>A diver catches Nemo in a net while his father looks on. The boat is gone before Marlin can reach it, and a mask falls into the deep.</p>",
  notes: "<p>One day, second half. All that follows comes from this moment.</p>",
  importance: 3,
  tags: [
    { tag: tag_marlin, intensity: 5 },
    { tag: tag_nemo, intensity: 4, role: "taken" },
    { tag: tag_mask, role: "lost overboard" },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 5 },
    { tag: tag_trust, intensity: -4 },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_ocean,
  title: "Dory saw a boat",
  precis:
    "<p>Marlin swims into the open sea, where he has never been, and runs into Dory. She has seen the boat, and forgets it as she leads him there.</p>",
  notes:
    "<p>Because 1. Because Nemo was taken, Marlin leaves the reef and has to rely on someone who can’t rely on herself.</p>",
  importance: 2,
  tags: [
    { tag: tag_marlin, intensity: 3 },
    { tag: tag_dory, intensity: 4, role: "introduced" },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 5 },
    { tag: tag_trust, intensity: -3 },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_ocean,
  title: "Sharks who don’t eat fish",
  precis:
    "<p>Three sharks take them along to a meeting where they promise to be kind to fish. The mask is there. Then Bruce smells blood, and the promise is over.</p>",
  notes:
    "<p>Because 1. The search leads to the mask, and the mask has writing on it which only Dory can read.</p>",
  tags: [
    { tag: tag_marlin, intensity: 3 },
    { tag: tag_dory, intensity: 3 },
    { tag: tag_mask, role: "found" },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 5 },
    { tag: tag_trust, intensity: -3 },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_ocean,
  title: "A new fish in the tank",
  precis:
    "<p>Nemo wakes in a tank at a dentist’s in Sydney. The others tell him that he is meant as a present for Darla, in a few days.</p>",
  notes:
    "<p>It runs beside the chain. The audience now knows more than Marlin, and there is a day by which he must come.</p>",
  importance: 2,
  tags: [
    { tag: tag_nemo, intensity: 3 },
    { tag: tag_gill, intensity: 2, role: "introduced" },
    { tag: tag_darla, role: "mentioned" },
    { tag: tag_tank },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_ocean,
  title: "A light in the deep",
  precis:
    "<p>The mask sinks into a trench. By the light of a fish that wants to eat them Dory reads the address, while Marlin keeps its teeth busy.</p>",
  notes: "<p>Because 1 ends here. Because they followed the mask, they now know where Nemo is.</p>",
  importance: 2,
  tags: [
    { tag: tag_marlin, intensity: 3 },
    { tag: tag_dory, intensity: 5, role: "reads the address" },
    { tag: tag_mask },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 3 },
    { tag: tag_trust, intensity: -1 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_ocean,
  title: "Gill’s plan",
  precis:
    "<p>Gill has a plan: Nemo jams the filter, the dentist has to clean the tank, and all of them roll out of the window in their bags. The first try nearly kills Nemo.</p>",
  notes:
    "<p>It runs beside the chain. Gill asks of Nemo what his father never would, and goes too far.</p>",
  tags: [
    { tag: tag_nemo, intensity: 4 },
    { tag: tag_gill, intensity: 5, role: "guide" },
    { tag: tag_tank },
    { tag: tag_letting },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_ocean,
  title: "Over the trench, or through it",
  precis:
    "<p>A school of fish shows Dory the way. She remembers that they should swim through a trench and not over it. Marlin doesn’t listen, and they end up among jellyfish.</p>",
  notes:
    "<p>Because 2. Because they know the address, they need the way there. Because Marlin trusts nobody, they take the wrong one.</p>",
  tags: [
    { tag: tag_marlin, intensity: 4, role: "doesn’t listen" },
    { tag: tag_dory, intensity: 3 },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 4 },
    { tag: tag_trust, intensity: -3 },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_ocean,
  title: "A game among the jellyfish",
  precis:
    "<p>Marlin turns the way out into a game, so that Dory isn’t afraid. She is stung all the same, and he goes back in for her.</p>",
  notes: "<p>Because 2. He risks himself for somebody who isn’t his son.</p>",
  importance: 2,
  tags: [
    { tag: tag_marlin, intensity: 4 },
    { tag: tag_dory, intensity: 3 },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 3 },
    { tag: tag_trust, intensity: 1 },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_ocean,
  title: "The turtles let their children fall",
  precis:
    "<p>Marlin wakes on the back of a turtle, in the great current. When a small turtle is thrown out of it, his father waits to see what he does by himself.</p>",
  notes:
    "<p>Because 2 ends here. Because of the jellyfish he meets Crush, who shows him another way to be a father.</p>",
  importance: 3,
  tags: [
    { tag: tag_marlin, intensity: 3 },
    { tag: tag_dory },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 2 },
    { tag: tag_trust, intensity: 2 },
    { tag: tag_letting, role: "turning point" },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_ocean,
  title: "The story travels ahead",
  precis:
    "<p>The young turtles pass on what Marlin has done, and so do lobsters, dolphins and birds. A pelican brings it to the tank. Nemo jams the filter.</p>",
  notes:
    "<p>Because 3. Because Marlin told his story, Nemo hears that his father is coming, and dares to try again.</p>",
  importance: 3,
  tags: [
    { tag: tag_marlin, role: "in a story" },
    { tag: tag_nemo, intensity: 4 },
    { tag: tag_gill, intensity: 2 },
    { tag: tag_tank },
    { tag: tag_trust, intensity: 3 },
    { tag: tag_letting },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_ocean,
  title: "Inside the whale",
  precis:
    "<p>A whale swallows Marlin and Dory. She says that they should let go, and he asks how she can know that nothing bad will happen. She can’t. He lets go.</p>",
  notes:
    "<p>Because 3 ends here. This is the test of all he has learnt, and it brings them to Sydney.</p>",
  importance: 3,
  tags: [
    { tag: tag_marlin, intensity: 5 },
    { tag: tag_dory, intensity: 4, role: "guide" },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 1 },
    { tag: tag_trust, intensity: 4 },
    { tag: tag_letting },
  ],
};

const scene_s15: Scene = {
  chapter: chapter_sydney,
  title: "Nemo plays dead",
  precis:
    "<p>The filter has been replaced and Darla has come. Nemo lies still so that he is thrown away. Marlin sees him through the window and believes it. Gill gets Nemo to the drain.</p>",
  notes: "<p>Finally. The two lines of the story meet, and miss each other.</p>",
  importance: 2,
  tags: [
    { tag: tag_marlin, intensity: 3 },
    { tag: tag_nemo, intensity: 3 },
    { tag: tag_gill, intensity: 4 },
    { tag: tag_darla, intensity: 3, role: "arrives" },
    { tag: tag_tank },
    { tag: tag_fear, intensity: 4 },
    { tag: tag_trust, intensity: 1 },
  ],
};

const scene_s16: Scene = {
  chapter: chapter_sydney,
  title: "Dory remembers",
  precis:
    "<p>Marlin thanks Dory and leaves for home by himself. Without him she forgets. Then she meets a small lost fish, and it all comes back.</p>",
  notes:
    "<p>Finally. She finds Nemo because Marlin has become someone whom she remembers with.</p>",
  importance: 2,
  tags: [
    { tag: tag_marlin, intensity: 3 },
    { tag: tag_nemo, intensity: 2 },
    { tag: tag_dory, intensity: 5, role: "reunites them" },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 2 },
    { tag: tag_trust, intensity: 2 },
  ],
};

const scene_s17: Scene = {
  chapter: chapter_sydney,
  title: "Swim down",
  precis:
    "<p>A net catches Dory with a whole school. Nemo knows how to get them out, and must go in to do it. Marlin wants to say no, and lets him go.</p>",
  notes:
    "<p>Finally. It answers what the first day of school asked. The same danger comes back, and he answers it in another way.</p>",
  importance: 3,
  tags: [
    { tag: tag_marlin, intensity: 5, role: "lets him go" },
    { tag: tag_nemo, intensity: 5, role: "saves them" },
    { tag: tag_dory, intensity: 2 },
    { tag: tag_sea },
    { tag: tag_fear, intensity: 1, role: "payoff" },
    { tag: tag_trust, intensity: 5, role: "payoff" },
    { tag: tag_letting, role: "payoff" },
  ],
};

const scene_s18: Scene = {
  chapter: chapter_sydney,
  title: "Go and have an adventure",
  precis:
    "<p>It is a school day again. Marlin is first at the door, tells a joke, and waves as his son swims off with the class.</p>",
  notes:
    "<p>Since then. It stands beside the first day of school. The place and the people are the same.</p>",
  importance: 2,
  tags: [
    { tag: tag_marlin, intensity: 3 },
    { tag: tag_nemo, intensity: 3 },
    { tag: tag_dory },
    { tag: tag_reef },
    { tag: tag_fear, intensity: 0 },
    { tag: tag_trust, intensity: 5 },
    { tag: tag_letting },
  ],
};

export const story: Story = {
  format: 1,
  title: "Finding Nemo",
  synopsis:
    "<p>A clownfish who has lost nearly everything keeps his only son so close that the boy rebels, and is taken by divers. The father crosses the ocean to find him, and learns on the way that keeping someone safe isn’t the same as letting him live.</p>",
  chapters: [chapter_reef, chapter_ocean, chapter_sydney],
  tags: [
    tag_marlin,
    tag_nemo,
    tag_dory,
    tag_gill,
    tag_darla,
    tag_reef,
    tag_sea,
    tag_tank,
    tag_mask,
    tag_fear,
    tag_trust,
    tag_letting,
  ],
  scenes: [
    scene_s01,
    scene_s02,
    scene_s03,
    scene_s04,
    scene_s05,
    scene_s06,
    scene_s07,
    scene_s08,
    scene_s09,
    scene_s10,
    scene_s11,
    scene_s12,
    scene_s13,
    scene_s14,
    scene_s15,
    scene_s16,
    scene_s17,
    scene_s18,
  ],
  notes:
    "<p>This is one reading of the film from 2003, in words of its own. It shows how each turn in Marlin’s search is caused by the one before.</p><p>The notes of each scene say where it belongs in Kenn Adams’s Story Spine. The spine has eight stages and the story has eighteen scenes. So each “because of that” is a whole stretch of the journey, and a few scenes in the dentist’s tank run beside the chain until it meets them.</p><p>In Intensity, “Marlin’s fear” falls while “Trust” rises.</p>",
  guide: "story-spine",
};
