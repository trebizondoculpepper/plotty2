import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_departure: Chapter = {
  title: "The Farm",
  notes: "<p>Departure: The call to Swallowed.</p>",
};

const chapter_initiation: Chapter = {
  title: "The Death Star",
  notes: "<p>Initiation, and the escape that Campbell puts in the Return.</p>",
};

const chapter_return: Chapter = {
  title: "The Battle",
  notes: "<p>Return: how Luke brings back what he has learnt.</p>",
};

const tag_luke: Tag = {
  name: "Luke",
  type: "character",
  description:
    "<p>He lives with his aunt and uncle on a farm, and would rather be anywhere else.</p>",
  color: "#9abdef",
};

const tag_leia: Tag = {
  name: "Leia",
  type: "character",
  description:
    "<p>A princess and a leader of the rebels. She is a prisoner, and nobody’s victim.</p>",
  color: "#d99aef",
};

const tag_ben: Tag = {
  name: "Obi-Wan Kenobi",
  type: "character",
  description: "<p>An old knight who has been hiding in the desert as Ben.</p>",
  color: "#9aef9a",
};

const tag_han: Tag = {
  name: "Han Solo",
  type: "character",
  description:
    "<p>A smuggler with a fast ship and a debt. He says that he only believes in money.</p>",
  color: "#efd59a",
};

const tag_vader: Tag = {
  name: "Darth Vader",
  type: "character",
  description: "<p>He was Obi-Wan’s pupil. Now he serves the Empire.</p>",
  color: "#ef9a9a",
};

const tag_droids: Tag = {
  name: "R2-D2 and C-3PO",
  type: "character",
  description: "<p>Two droids. One carries the secret, and the other worries about it.</p>",
  color: "#9aefd9",
};

const tag_tatooine: Tag = {
  name: "Tatooine",
  type: "location",
  description: "<p>A desert planet with two suns, far from everything.</p>",
};

const tag_station: Tag = {
  name: "The Death Star",
  type: "location",
  description: "<p>A station as large as a moon, which can destroy a planet.</p>",
};

const tag_yavin: Tag = {
  name: "The rebel base",
  type: "location",
  description: "<p>Hidden on a moon.</p>",
};

const tag_plans: Tag = {
  name: "The stolen plans",
  type: "macguffin",
  icon: "💾",
  description: "<p>They show how the Death Star is built. Everyone wants them.</p>",
};

const tag_sabre: Tag = {
  name: "The lightsaber",
  type: "thing",
  icon: "🗡️",
  description: "<p>It belonged to Luke’s father, as Obi-Wan tells it.</p>",
};

const tag_restless: Tag = {
  name: "Restlessness",
  type: "emotion",
  description: "<p>Luke’s. He looks to the horizon, and doesn’t know for what.</p>",
};

const tag_force: Tag = {
  name: "Trust in the Force",
  type: "emotion",
  description: "<p>Luke’s. First it is a word, then a game, and at the end all he has.</p>",
};

const tag_others: Tag = {
  name: "For others",
  type: "theme",
  description: "<p>Someone gives up what is safe for people whom they needn’t help.</p>",
};

const scene_s01: Scene = {
  chapter: chapter_departure,
  title: "The plans get away",
  precis:
    "<p>Darth Vader’s ship catches Leia’s. She hides the stolen plans in a small droid, which drops to the desert below with its worried friend.</p>",
  notes: "<p>It belongs to no stage. It shows the unknown world before the hero knows of it.</p>",
  importance: 3,
  tags: [
    { tag: tag_leia, intensity: 4, role: "taken" },
    { tag: tag_vader, intensity: 4, role: "introduced" },
    { tag: tag_droids, intensity: 3 },
    { tag: tag_plans, role: "setup" },
    { tag: tag_tatooine, role: "mentioned" },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_departure,
  title: "Two suns",
  precis:
    "<p>Luke wants to leave for the academy with his friends. His uncle needs him for one more harvest. Luke watches the suns go down.</p>",
  notes:
    "<p>The hero’s known world. Campbell gives it no stage of its own, and begins with the call.</p>",
  importance: 2,
  tags: [
    { tag: tag_luke, intensity: 4, role: "introduced" },
    { tag: tag_tatooine },
    { tag: tag_restless, intensity: 5, role: "setup" },
    { tag: tag_force, intensity: 0 },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_departure,
  title: "A message for someone else",
  precis:
    "<p>Luke cleans the droid, and a small picture of a woman asks Obi-Wan Kenobi for help.</p>",
  notes: "<p>The call. It isn’t meant for him, and he can’t stop looking at it.</p>",
  importance: 3,
  tags: [
    { tag: tag_luke, intensity: 2 },
    { tag: tag_leia, intensity: 2, role: "in a message" },
    { tag: tag_droids, intensity: 3 },
    { tag: tag_plans },
    { tag: tag_restless, intensity: 5 },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_departure,
  title: "The hermit",
  precis:
    "<p>The droid runs off, and Luke is attacked as he looks for it. An old man saves him, tells him about the knights and the Force, and gives him his father’s sword.</p>",
  notes: "<p>Strange help. It comes before the refusal here, which Campbell puts first.</p>",
  importance: 3,
  tags: [
    { tag: tag_luke, intensity: 3 },
    { tag: tag_ben, intensity: 5, role: "guide" },
    { tag: tag_droids },
    { tag: tag_sabre, role: "given" },
    { tag: tag_tatooine },
    { tag: tag_force, intensity: 1 },
    { tag: tag_restless, intensity: 4 },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_departure,
  title: "I can’t get involved",
  precis:
    "<p>Obi-Wan asks Luke to come with him. Luke talks of the harvest and of his uncle, and says that it is all so far away.</p>",
  notes: "<p>Refusal. He has wanted to leave all along, and says no when somebody asks him to.</p>",
  importance: 2,
  tags: [
    { tag: tag_luke, intensity: 3 },
    { tag: tag_ben, intensity: 3 },
    { tag: tag_tatooine },
    { tag: tag_restless, intensity: 3 },
    { tag: tag_others, role: "refused" },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_departure,
  title: "The farm burns",
  precis:
    "<p>Soldiers have followed the droids. Luke comes home to smoke. There is nothing left to stay for, and he goes back to Obi-Wan.</p>",
  notes: "<p>The end of the refusal. The choice is made for him, and he makes it his own.</p>",
  importance: 3,
  tags: [
    { tag: tag_luke, intensity: 4 },
    { tag: tag_tatooine, role: "lost" },
    { tag: tag_restless, intensity: 2 },
    { tag: tag_force, intensity: 2 },
    { tag: tag_others },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_departure,
  title: "The port",
  precis:
    "<p>In a tavern full of strangers they hire Han and his ship. He asks a high price, and they leave under fire.</p>",
  notes:
    "<p>The border. The guards are soldiers at the gate and drinkers at the bar, and Obi-Wan gets him past both.</p>",
  importance: 2,
  tags: [
    { tag: tag_luke, intensity: 2 },
    { tag: tag_ben, intensity: 2 },
    { tag: tag_han, intensity: 4, role: "introduced" },
    { tag: tag_droids },
    { tag: tag_tatooine },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_departure,
  title: "That’s no moon",
  precis:
    "<p>Where Leia’s planet should be there are only stones. A beam draws the ship into the Death Star.</p>",
  notes:
    "<p>Swallowed. Campbell calls it the belly of the whale, and seldom does it look so much like one.</p>",
  importance: 3,
  tags: [
    { tag: tag_luke },
    { tag: tag_ben, intensity: 2 },
    { tag: tag_han, intensity: 2 },
    { tag: tag_station, role: "introduced" },
    { tag: tag_force, intensity: 1 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_initiation,
  title: "A cell with a princess in it",
  precis:
    "<p>Luke hears that Leia is on board and is to die. He talks Han into helping, with the promise of a reward.</p>",
  notes: "<p>Trials, the first of them. For the first time Luke decides by himself.</p>",
  importance: 3,
  tags: [
    { tag: tag_luke, intensity: 4, role: "decides" },
    { tag: tag_han, intensity: 2, role: "persuaded" },
    { tag: tag_leia, intensity: 2 },
    { tag: tag_station },
    { tag: tag_others, role: "turning point" },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_initiation,
  title: "Into the rubbish",
  precis:
    "<p>The way out is closed. Leia takes over, shoots a hole into the wall, and they land in a pit whose walls begin to move.</p>",
  notes:
    "<p>Trials. Deep love has hardly a scene here. The message made her a vision to Luke, and in person she is somebody who gives orders.</p>",
  tags: [
    { tag: tag_luke, intensity: 2 },
    { tag: tag_leia, intensity: 5, role: "takes over" },
    { tag: tag_han, intensity: 2 },
    { tag: tag_station },
    { tag: tag_droids, intensity: 2, role: "help" },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_initiation,
  title: "The old knight stops",
  precis:
    "<p>Obi-Wan meets Vader, who was his pupil. He sees that Luke is watching, lifts his sword, and lets himself be struck.</p>",
  notes:
    "<p>Power. Vader is the power that Luke must face, and for now Obi-Wan does it for him. The other part, to be at one with a father, waits for a later film.</p>",
  importance: 3,
  tags: [
    { tag: tag_ben, intensity: 5, role: "lost" },
    { tag: tag_vader, intensity: 4 },
    { tag: tag_luke, intensity: 2, role: "looks on" },
    { tag: tag_sabre },
    { tag: tag_station },
    { tag: tag_force, intensity: 2 },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_initiation,
  title: "Away, and followed",
  precis:
    "<p>They shoot their way free. Leia knows that it was too easy. The ship leads the Empire to the rebels.</p>",
  notes: "<p>The escape. In Campbell’s order it comes after the prize, near the end.</p>",
  tags: [
    { tag: tag_luke, intensity: 3 },
    { tag: tag_leia, intensity: 3 },
    { tag: tag_han, intensity: 3 },
    { tag: tag_station },
    { tag: tag_plans },
    { tag: tag_yavin, role: "mentioned" },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_initiation,
  title: "What the plans show",
  precis:
    "<p>The rebels find a weak point: a shaft no wider than a man is tall. The others say that it can’t be hit. Luke has hit smaller things at home.</p>",
  notes:
    "<p>The prize, first half. What the journey began for has arrived, and it is of no use until somebody dares.</p>",
  importance: 2,
  tags: [
    { tag: tag_luke, intensity: 2 },
    { tag: tag_leia, intensity: 2 },
    { tag: tag_plans, role: "payoff" },
    { tag: tag_yavin },
    { tag: tag_droids },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_initiation,
  title: "Han takes his money",
  precis:
    "<p>Han loads his reward. Luke asks him to stay. Han asks him to come along, and says that it is madness.</p>",
  notes:
    "<p>Lure, of the kind that Campbell means: an easier life is on offer. It also has something of Staying, but it is Han who doesn’t want to go back.</p>",
  importance: 2,
  tags: [
    { tag: tag_luke, intensity: 3 },
    { tag: tag_han, intensity: 4, role: "leaves" },
    { tag: tag_yavin },
    { tag: tag_others },
    { tag: tag_restless, intensity: 0 },
  ],
};

const scene_s15: Scene = {
  chapter: chapter_return,
  title: "One after the other",
  precis:
    "<p>The pilots fly into the trench, and one after the other is lost. Vader himself is behind them. Luke is the last.</p>",
  notes: "<p>Both worlds, as a question. He flies as he did at home, in a battle for everyone.</p>",
  importance: 2,
  tags: [
    { tag: tag_luke, intensity: 3 },
    { tag: tag_vader, intensity: 3 },
    { tag: tag_station },
    { tag: tag_plans },
    { tag: tag_force, intensity: 2 },
  ],
};

const scene_s16: Scene = {
  chapter: chapter_return,
  title: "Han comes back",
  precis:
    "<p>Out of the sun comes Han’s ship. It throws Vader off his course, and the way is clear.</p>",
  notes:
    "<p>Rescue. Campbell means help from the world that the hero left. Here it comes from someone who had left the hero.</p>",
  importance: 3,
  tags: [
    { tag: tag_han, intensity: 5, role: "returns" },
    { tag: tag_luke, intensity: 2 },
    { tag: tag_vader, intensity: 2, role: "driven off" },
    { tag: tag_others, role: "payoff" },
  ],
};

const scene_s17: Scene = {
  chapter: chapter_return,
  title: "He switches it off",
  precis:
    "<p>Luke hears Obi-Wan’s voice. He puts the computer that aims for him aside, trusts his feeling, and hits.</p>",
  notes:
    "<p>Insight, and Both worlds. What he learnt from the knight and what he could do as a farm boy become one.</p>",
  importance: 3,
  tags: [
    { tag: tag_luke, intensity: 5 },
    { tag: tag_ben, intensity: 3, role: "a voice" },
    { tag: tag_plans },
    { tag: tag_station, role: "destroyed" },
    { tag: tag_force, intensity: 5, role: "payoff" },
  ],
};

const scene_s18: Scene = {
  chapter: chapter_return,
  title: "A hall full of people",
  precis:
    "<p>Leia gives Luke and Han their medals. The droid has been mended. Everyone who is left stands together.</p>",
  notes:
    "<p>Coming home, and Freedom. He doesn’t go back to the farm. Home is where these people are.</p>",
  importance: 2,
  tags: [
    { tag: tag_luke, intensity: 3 },
    { tag: tag_leia, intensity: 3 },
    { tag: tag_han, intensity: 2 },
    { tag: tag_droids },
    { tag: tag_yavin },
    { tag: tag_restless, intensity: -3, role: "payoff" },
    { tag: tag_others },
  ],
};

export const story: Story = {
  format: 1,
  title: "Star Wars",
  synopsis:
    "<p>A farm boy on a desert planet finds a message in a droid, loses his home to those who are looking for it, and follows an old knight to the stars. He goes to deliver a set of plans, and ends up as the one who must use them.</p>",
  chapters: [chapter_departure, chapter_initiation, chapter_return],
  tags: [
    tag_luke,
    tag_leia,
    tag_ben,
    tag_han,
    tag_vader,
    tag_droids,
    tag_tatooine,
    tag_station,
    tag_yavin,
    tag_plans,
    tag_sabre,
    tag_restless,
    tag_force,
    tag_others,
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
    "<p>This is one reading of the first film, from 1977, also called A New Hope, in words of its own. It follows Luke, and not Leia or Han, who have journeys too.</p><p>The notes of each scene say which of Joseph Campbell’s seventeen stages it stands for. George Lucas knew Campbell’s book, and yet not every stage is here. Deep love and Rescue are uncertain, and Staying and The escape stand elsewhere than in Campbell’s order. No scene was invented to fill a gap.</p><p>In Intensity, “Trust in the Force” rises, and “Restlessness” gives way to purpose.</p>",
  guide: "monomyth",
};
