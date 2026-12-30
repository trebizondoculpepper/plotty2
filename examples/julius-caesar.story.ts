import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_one: Chapter = { title: "Act I", notes: "<p>Exposition.</p>" };

const chapter_two: Chapter = { title: "Act II", notes: "<p>Rising action.</p>" };

const chapter_three: Chapter = { title: "Act III", notes: "<p>Climax.</p>" };

const chapter_four: Chapter = { title: "Act IV", notes: "<p>Falling action.</p>" };

const chapter_five: Chapter = {
  title: "Act V",
  notes: "<p>Resolution. Freytag calls it the catastrophe.</p>",
};

const tag_brutus: Tag = {
  name: "Brutus",
  type: "character",
  description:
    "<p>He loves Caesar, and Rome more. Everyone trusts him, and he trusts his reasons.</p>",
  color: "#9abdef",
};

const tag_cassius: Tag = {
  name: "Cassius",
  type: "character",
  description: "<p>He sees through people, and gives way to Brutus each time that it matters.</p>",
  color: "#9aef9a",
};

const tag_caesar: Tag = {
  name: "Caesar",
  type: "character",
  description: "<p>He speaks of himself as of a monument.</p>",
  color: "#ef9a9a",
};

const tag_antony: Tag = {
  name: "Mark Antony",
  type: "character",
  description: "<p>A friend of Caesar’s, whom the conspirators take for a man of pleasure.</p>",
  color: "#d99aef",
};

const tag_octavius: Tag = {
  name: "Octavius",
  type: "character",
  description: "<p>Caesar’s young heir.</p>",
  color: "#efd59a",
};

const tag_portia: Tag = {
  name: "Portia",
  type: "character",
  description: "<p>The wife of Brutus. She knows that he is hiding something.</p>",
  color: "#9aefd9",
};

const tag_calpurnia: Tag = {
  name: "Calpurnia",
  type: "character",
  description: "<p>Caesar’s wife, who has dreamt of his death.</p>",
  color: "#efb99a",
};

const tag_people: Tag = {
  name: "The people of Rome",
  type: "character",
  description: "<p>They cheer for whoever spoke last.</p>",
  color: "#cfcfcf",
};

const tag_rome: Tag = {
  name: "Rome",
  type: "location",
  description: "<p>Its streets, its houses and its Capitol.</p>",
};

const tag_philippi: Tag = {
  name: "Philippi",
  type: "location",
  description: "<p>A plain in Greece, where the war ends.</p>",
};

const tag_omens: Tag = {
  name: "Omens",
  type: "detail",
  icon: "🦉",
  description: "<p>Warnings that everyone hears and nobody heeds.</p>",
};

const tag_power: Tag = {
  name: "Power of the conspirators",
  type: "emotion",
  description: "<p>How far the plot against Caesar carries those who made it.</p>",
};

const tag_honour: Tag = {
  name: "Honour",
  type: "theme",
  description: "<p>Brutus does wrong for a good reason. Does that make it right?</p>",
};

const tag_words: Tag = {
  name: "The power of words",
  type: "theme",
  description: "<p>Who tells the story of a deed decides what it was.</p>",
};

const scene_s01: Scene = {
  chapter: chapter_one,
  title: "A holiday for Caesar",
  precis:
    "<p>Workmen celebrate Caesar’s victory over other Romans. Two officials send them home: they cheered for his enemy not long ago.</p>",
  notes:
    "<p>Exposition. It shows how quickly the people change sides, which will decide everything.</p>",
  importance: 2,
  tags: [
    { tag: tag_people, intensity: 3, role: "setup" },
    { tag: tag_caesar, role: "mentioned" },
    { tag: tag_rome },
    { tag: tag_words },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_one,
  title: "Beware the ides of March",
  precis:
    "<p>At a festival a man in the crowd warns Caesar of a day. Caesar looks at him, and passes on.</p>",
  notes: "<p>Exposition. We meet nearly everyone, and hear the end in one sentence.</p>",
  importance: 3,
  tags: [
    { tag: tag_caesar, intensity: 3, role: "introduced" },
    { tag: tag_antony },
    { tag: tag_brutus },
    { tag: tag_cassius },
    { tag: tag_calpurnia },
    { tag: tag_omens, role: "setup" },
    { tag: tag_rome },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_one,
  title: "Cassius holds up a mirror",
  precis:
    "<p>While the crowd shouts in the distance, Cassius tells Brutus what others see in him, and what Caesar is after all. Brutus says that he will think about it.</p>",
  notes:
    "<p>Exposition ends here: this is what sets it all off. Cassius works on the best in Brutus.</p>",
  importance: 3,
  tags: [
    { tag: tag_cassius, intensity: 4 },
    { tag: tag_brutus, intensity: 3 },
    { tag: tag_caesar, role: "mentioned" },
    { tag: tag_power, intensity: 1, role: "setup" },
    { tag: tag_honour, role: "setup" },
    { tag: tag_words },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_one,
  title: "Three times a crown",
  precis:
    "<p>Casca tells how Antony offered Caesar a crown and how he refused it, each time less gladly. Cassius has letters written, as if from the people, and thrown in at Brutus’s window.</p>",
  notes: "<p>Rising action begins. A trick helps along what an argument began.</p>",
  importance: 2,
  tags: [
    { tag: tag_cassius, intensity: 3, role: "sets a trap" },
    { tag: tag_caesar, intensity: 2 },
    { tag: tag_antony, intensity: 2 },
    { tag: tag_people, intensity: 2 },
    { tag: tag_power, intensity: 2 },
    { tag: tag_words },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_two,
  title: "It must be by his death",
  precis:
    "<p>Brutus can’t sleep. He finds no wrong that Caesar has done, only what he might do with a crown. He reads a letter, and is decided.</p>",
  notes: "<p>Rising action. The thought is laid open before us, with its weak point.</p>",
  importance: 3,
  tags: [
    { tag: tag_brutus, intensity: 4, role: "decides" },
    { tag: tag_caesar, role: "mentioned" },
    { tag: tag_rome },
    { tag: tag_power, intensity: 3 },
    { tag: tag_honour },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_two,
  title: "Let us be sacrificers",
  precis:
    "<p>The conspirators come at night. Cassius wants Antony to die too. Brutus says no: it is to be a sacrifice and not a slaughter.</p>",
  notes: "<p>Rising action. It is a noble decision, and his first great mistake.</p>",
  importance: 3,
  tags: [
    { tag: tag_brutus, intensity: 4 },
    { tag: tag_cassius, intensity: 3 },
    { tag: tag_antony, role: "spared" },
    { tag: tag_power, intensity: 4 },
    { tag: tag_honour },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_two,
  title: "Portia asks",
  precis:
    "<p>Portia asks her husband what weighs on him, and shows him a wound to prove that she can bear it. He promises to tell her.</p>",
  notes: "<p>Rising action. It shows what he is putting at risk.</p>",
  tags: [
    { tag: tag_brutus, intensity: 3 },
    { tag: tag_portia, intensity: 4 },
    { tag: tag_rome },
    { tag: tag_honour },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_two,
  title: "Calpurnia’s dream",
  precis:
    "<p>Calpurnia has dreamt of a statue that runs with blood, and Caesar agrees to stay at home. A conspirator reads the dream in a better way, and he goes.</p>",
  notes: "<p>Rising action. He could still be saved, and is flattered out of it.</p>",
  importance: 2,
  tags: [
    { tag: tag_caesar, intensity: 4 },
    { tag: tag_calpurnia, intensity: 3 },
    { tag: tag_omens },
    { tag: tag_words },
    { tag: tag_power, intensity: 4 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_three,
  title: "The Capitol",
  precis:
    "<p>They kneel before Caesar with a request that they know he will refuse. Casca strikes first, and Brutus last. Caesar sees him, and gives up.</p>",
  notes: "<p>Climax. The plot has reached its goal, and has no plan for what comes next.</p>",
  importance: 3,
  tags: [
    { tag: tag_caesar, intensity: 4, role: "killed" },
    { tag: tag_brutus, intensity: 3 },
    { tag: tag_cassius, intensity: 2 },
    { tag: tag_rome },
    { tag: tag_omens, role: "payoff" },
    { tag: tag_power, intensity: 5 },
    { tag: tag_honour },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_three,
  title: "Antony shakes hands",
  precis:
    "<p>Antony comes, shakes each bloody hand, and asks to speak at the funeral. Cassius warns against it. Brutus allows it. Alone with the body, Antony swears revenge.</p>",
  notes: "<p>Climax. The second great mistake.</p>",
  importance: 2,
  tags: [
    { tag: tag_antony, intensity: 4 },
    { tag: tag_brutus, intensity: 2, role: "allows it" },
    { tag: tag_cassius, intensity: 2 },
    { tag: tag_caesar },
    { tag: tag_power, intensity: 4 },
    { tag: tag_honour },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_three,
  title: "Two speeches",
  precis:
    "<p>Brutus gives reasons, and the crowd wants to crown him. Antony gives them the body, the wounds and the will. He calls Brutus honourable until the word means its opposite.</p>",
  notes:
    "<p>Climax. The story turns here, in the middle of the play, and by nothing but words.</p>",
  importance: 3,
  tags: [
    { tag: tag_brutus, intensity: 4.5 },
    { tag: tag_antony, intensity: 5, role: "turns the crowd" },
    { tag: tag_people, intensity: 4, role: "change sides" },
    { tag: tag_caesar, intensity: 2 },
    { tag: tag_power, intensity: -1 },
    { tag: tag_words, role: "payoff" },
    { tag: tag_honour },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_three,
  title: "The wrong Cinna",
  precis:
    "<p>The crowd meets a poet who has the same name as one of the conspirators. They kill him for his bad verses.</p>",
  notes: "<p>Falling action begins. The first consequence is senseless.</p>",
  tags: [
    { tag: tag_people, intensity: 4 },
    { tag: tag_rome },
    { tag: tag_power, intensity: -2 },
    { tag: tag_words },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_four,
  title: "A list of names",
  precis:
    "<p>Antony, Octavius and a third man mark who has to die, relatives among them. Then Antony talks of getting rid of the third.</p>",
  notes:
    "<p>Falling action. Those who avenge Caesar are no better than what was feared of him.</p>",
  importance: 2,
  tags: [
    { tag: tag_antony, intensity: 3 },
    { tag: tag_octavius, intensity: 2, role: "introduced" },
    { tag: tag_power, intensity: -2 },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_four,
  title: "Brutus and Cassius quarrel",
  precis:
    "<p>Brutus accuses Cassius of taking bribes: did they kill Caesar for that? They come close to drawing their swords, and make it up. Then Brutus says that Portia is dead.</p>",
  notes:
    "<p>Falling action. What was done for honour begins to rot from within, and takes his home.</p>",
  importance: 3,
  tags: [
    { tag: tag_brutus, intensity: 4 },
    { tag: tag_cassius, intensity: 4 },
    { tag: tag_portia, intensity: 2, role: "dead" },
    { tag: tag_power, intensity: -2 },
    { tag: tag_honour },
  ],
};

const scene_s15: Scene = {
  chapter: chapter_four,
  title: "At Philippi",
  precis:
    "<p>Brutus insists that they march to meet the enemy, and Cassius gives way once more. At night the ghost of Caesar comes, and says where they will meet again.</p>",
  notes: "<p>Falling action. The third mistake is made, and the end is named.</p>",
  importance: 3,
  tags: [
    { tag: tag_brutus, intensity: 3 },
    { tag: tag_cassius, intensity: 2 },
    { tag: tag_caesar, intensity: 3, role: "a ghost" },
    { tag: tag_philippi, role: "mentioned" },
    { tag: tag_omens },
    { tag: tag_power, intensity: -3 },
  ],
};

const scene_s16: Scene = {
  chapter: chapter_five,
  title: "Cassius sees it wrong",
  precis:
    "<p>Brutus is winning on his side. Cassius thinks that all is lost and that his friend has been taken, and has himself killed. The friend was among his own people.</p>",
  notes: "<p>Resolution. He saw through everyone, and dies of an error about what he sees.</p>",
  importance: 3,
  tags: [
    { tag: tag_cassius, intensity: 4, role: "dies" },
    { tag: tag_brutus },
    { tag: tag_philippi },
    { tag: tag_octavius },
    { tag: tag_power, intensity: -4 },
  ],
};

const scene_s17: Scene = {
  chapter: chapter_five,
  title: "Brutus runs on his sword",
  precis:
    "<p>The second battle is lost. One friend after another refuses to help him die. At last a servant holds the sword, and Brutus tells Caesar that he may rest.</p>",
  notes: "<p>Resolution. The conflict ends where it began, between Brutus and his friend.</p>",
  importance: 3,
  tags: [
    { tag: tag_brutus, intensity: 4, role: "dies" },
    { tag: tag_caesar, role: "remembered" },
    { tag: tag_philippi },
    { tag: tag_power, intensity: -5, role: "payoff" },
    { tag: tag_honour },
  ],
};

const scene_s18: Scene = {
  chapter: chapter_five,
  title: "The noblest of them all",
  precis:
    "<p>Antony says over the body that Brutus alone meant it for the good of all. Octavius takes over the camp.</p>",
  notes: "<p>Resolution. We see what is left: a kind word, and another Caesar.</p>",
  importance: 2,
  tags: [
    { tag: tag_brutus, role: "remembered" },
    { tag: tag_antony, intensity: 3 },
    { tag: tag_octavius, intensity: 3 },
    { tag: tag_philippi },
    { tag: tag_honour, role: "payoff" },
    { tag: tag_words },
  ],
};

export const story: Story = {
  format: 1,
  title: "Julius Caesar",
  kind: "play",
  synopsis:
    "<p>A man of honour is persuaded that his friend will become a tyrant, and helps to kill him for the good of Rome. A speech turns the people against him, and he loses the war, his wife, his friend and his life to what he meant to prevent.</p>",
  chapters: [chapter_one, chapter_two, chapter_three, chapter_four, chapter_five],
  tags: [
    tag_brutus,
    tag_cassius,
    tag_caesar,
    tag_antony,
    tag_octavius,
    tag_portia,
    tag_calpurnia,
    tag_people,
    tag_rome,
    tag_philippi,
    tag_omens,
    tag_power,
    tag_honour,
    tag_words,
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
    "<p>This is one reading of Shakespeare’s play, in words of its own.</p><p>The acts here are Shakespeare’s five, and the notes say where each scene stands in Freytag’s Pyramid. The two nearly agree. The climax is the murder together with Antony’s speech: there the rise of the conspiracy ends and its fall begins. The play is named after Caesar, and its tragedy is that of Brutus.</p><p>In Intensity, “Power of the conspirators” rises to the murder and falls from the speech on.</p>",
  guide: "freytags-pyramid",
};
