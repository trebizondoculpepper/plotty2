import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_first: Chapter = {
  title: "The First Time",
  notes: "<p>Opening Image to Break into Two.</p>",
};

const chapter_again: Chapter = { title: "Again", notes: "<p>B Story to Midpoint.</p>" };

const chapter_against: Chapter = {
  title: "Against the Day",
  notes: "<p>Bad Guys Close In to Dark Night of the Soul.</p>",
};

const chapter_others: Chapter = {
  title: "For Others",
  notes: "<p>Break into Three to Final Image.</p>",
};

const tag_phil: Tag = {
  name: "Phil Connors",
  type: "character",
  description: "<p>He tells the weather on television, and thinks that he makes it.</p>",
  color: "#9abdef",
};

const tag_rita: Tag = {
  name: "Rita",
  type: "character",
  description: "<p>His new producer. She likes people, and sees through Phil.</p>",
  color: "#ef9a9a",
};

const tag_larry: Tag = {
  name: "Larry",
  type: "character",
  description: "<p>The cameraman, who has worked with Phil for longer.</p>",
  color: "#9aef9a",
};

const tag_ned: Tag = {
  name: "Ned Ryerson",
  type: "character",
  description: "<p>He was at school with Phil, and sells insurance.</p>",
  color: "#efd59a",
};

const tag_oldman: Tag = {
  name: "The old man",
  type: "character",
  description: "<p>He begs on a corner in the cold.</p>",
  color: "#af9aef",
};

const tag_town: Tag = {
  name: "Punxsutawney",
  type: "location",
  description: "<p>A small town that is glad of its groundhog.</p>",
};

const tag_clock: Tag = {
  name: "The clock radio",
  type: "thing",
  icon: "⏰",
  description: "<p>It turns to six, and plays the same song.</p>",
};

const tag_blizzard: Tag = {
  name: "The snowstorm",
  type: "event",
  description: "<p>Phil says that it will miss them.</p>",
};

const tag_contempt: Tag = {
  name: "Contempt",
  type: "emotion",
  description: "<p>Phil’s, for the town, and at the bottom of it for himself.</p>",
};

const tag_care: Tag = {
  name: "Care for others",
  type: "emotion",
  description: "<p>Phil’s. At first it is only pretended.</p>",
};

const tag_what: Tag = {
  name: "What would you do?",
  type: "theme",
  description: "<p>If nothing you did had any consequence, what would you do with a day?</p>",
};

const scene_s01: Scene = {
  chapter: chapter_first,
  title: "A map that isn’t there",
  precis:
    "<p>Phil waves his arms before an empty wall, and only the viewers see a map. He says that the snow will miss them, and that he will soon be gone to something better.</p>",
  notes:
    "<p>Opening Image. A man alone, in front of nothing, who thinks that he controls the weather.</p>",
  importance: 2,
  tags: [
    { tag: tag_phil, intensity: 4, role: "introduced" },
    { tag: tag_larry },
    { tag: tag_blizzard, role: "setup" },
    { tag: tag_contempt, intensity: 4, role: "setup" },
    { tag: tag_care, intensity: -4 },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_first,
  title: "A town full of hicks",
  precis:
    "<p>On the way to Punxsutawney Phil makes fun of the town, the feast and his colleagues. Rita laughs with the people whom he laughs at.</p>",
  notes:
    "<p>Set-Up. It shows all that he will have to unlearn, and somebody who can do it already.</p>",
  importance: 2,
  tags: [
    { tag: tag_phil, intensity: 4 },
    { tag: tag_rita, intensity: 3, role: "introduced" },
    { tag: tag_larry, intensity: 2 },
    { tag: tag_town },
    { tag: tag_contempt, intensity: 5 },
    { tag: tag_care, intensity: -4 },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_first,
  title: "Rise and shine",
  precis:
    "<p>The radio wakes him. He passes the old man, steps into a puddle as he flees from Ned, and gets his report over with. Rita asks him to be a little kinder.</p>",
  notes:
    "<p>Set-Up. Every detail of this morning comes back. Theme Stated lies in a talk that follows in the bar on another day, when he asks what they would do if nothing they did mattered.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 4 },
    { tag: tag_rita, intensity: 2 },
    { tag: tag_ned, intensity: 4, role: "introduced" },
    { tag: tag_oldman, role: "setup" },
    { tag: tag_clock, role: "setup" },
    { tag: tag_town },
    { tag: tag_contempt, intensity: 5 },
    { tag: tag_care, intensity: -5 },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_first,
  title: "The road is closed",
  precis:
    "<p>The storm that he ruled out comes after all. Nobody gets out of the valley, and Phil has to spend one more night there.</p>",
  notes: "<p>Catalyst, first half. His own mistake holds him.</p>",
  importance: 2,
  tags: [
    { tag: tag_phil, intensity: 2 },
    { tag: tag_rita },
    { tag: tag_larry },
    { tag: tag_blizzard, role: "payoff" },
    { tag: tag_town },
    { tag: tag_contempt, intensity: 5 },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_first,
  title: "The same song",
  precis:
    "<p>The radio wakes him with the same song and the same jokes. In the street the same people go to the same feast.</p>",
  notes: "<p>Catalyst. Something has happened that can’t be, and nobody else notices.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 3 },
    { tag: tag_clock },
    { tag: tag_town },
    { tag: tag_ned },
    { tag: tag_oldman },
    { tag: tag_contempt, intensity: 3 },
    { tag: tag_care, intensity: -4 },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_first,
  title: "Nobody can help",
  precis:
    "<p>Phil tells Rita, sees a doctor and then another. They ask him to come back tomorrow.</p>",
  notes: "<p>Debate. He looks for somebody who will say that it isn’t true.</p>",
  tags: [
    { tag: tag_phil, intensity: 3 },
    { tag: tag_rita, intensity: 2 },
    { tag: tag_town },
    { tag: tag_contempt, intensity: 2 },
    { tag: tag_care, intensity: -4 },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_first,
  title: "What if there were no tomorrow?",
  precis:
    "<p>In the bar he asks two drinkers what they would do if every day were the same. One says that this sums it up for him. Then Phil drives along the railway, is locked up, and wakes in his bed.</p>",
  notes:
    "<p>Theme Stated, late, and Break into Two. He has understood the rule, and decides to use it.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 4, role: "decides" },
    { tag: tag_town },
    { tag: tag_clock },
    { tag: tag_contempt, intensity: 3 },
    { tag: tag_what, role: "setup" },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_again,
  title: "No consequences",
  precis:
    "<p>He eats whatever he likes, robs a van whose guards he has watched, and learns from a woman one day what he needs to know the next.</p>",
  notes: "<p>Fun and Games. The idea of the film shows all that it can do.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 4 },
    { tag: tag_ned, intensity: 3, role: "is hit" },
    { tag: tag_town },
    { tag: tag_contempt, intensity: 4 },
    { tag: tag_care, intensity: -5 },
    { tag: tag_what },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_again,
  title: "The perfect evening",
  precis:
    "<p>Phil finds out what Rita likes, and learns it by heart, day by day: her drink, her toast, a line in French.</p>",
  notes: "<p>B Story. It is about love, and he treats it as another robbery.</p>",
  importance: 2,
  tags: [
    { tag: tag_phil, intensity: 4 },
    { tag: tag_rita, intensity: 3 },
    { tag: tag_town },
    { tag: tag_contempt, intensity: 2 },
    { tag: tag_care, intensity: -3 },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_again,
  title: "Slapped, and slapped again",
  precis:
    "<p>The evening gets better each time, up to the point where she sees that it has been planned. He says that he loves her. She says that he doesn’t even know her.</p>",
  notes:
    "<p>Midpoint. It looks like a victory, and is a defeat. He can have everything here but her.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 4 },
    { tag: tag_rita, intensity: 5, role: "sees through him" },
    { tag: tag_contempt, intensity: 1 },
    { tag: tag_care, intensity: -2 },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_against,
  title: "It will be cold and grey",
  precis:
    "<p>His reports get darker. He smashes the radio, and in the morning it is whole again.</p>",
  notes:
    "<p>Bad Guys Close In. There is no villain. What closes in is the day, and he himself.</p>",
  importance: 2,
  tags: [
    { tag: tag_phil, intensity: 3 },
    { tag: tag_rita },
    { tag: tag_larry },
    { tag: tag_clock },
    { tag: tag_town },
    { tag: tag_contempt, intensity: -1 },
    { tag: tag_care, intensity: -3 },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_against,
  title: "Off the cliff",
  precis:
    "<p>Phil steals the groundhog, and drives over the edge with it. He tries other ways too. At six the radio plays.</p>",
  notes:
    "<p>All Is Lost. The beat often has a death in it. Here it has many, and not even they count.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 5 },
    { tag: tag_larry, intensity: 2 },
    { tag: tag_clock },
    { tag: tag_contempt, intensity: -4 },
    { tag: tag_care, intensity: -4 },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_against,
  title: "I am a god",
  precis:
    "<p>He proves it to Rita: he knows everyone in the café and what will fall next. She stays with him for the day, to see what happens at midnight. She says that perhaps it isn’t a curse.</p>",
  notes:
    "<p>Dark Night of the Soul. He has stopped trying to win her, and tells her the truth.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 4 },
    { tag: tag_rita, intensity: 5 },
    { tag: tag_ned },
    { tag: tag_town },
    { tag: tag_clock },
    { tag: tag_contempt, intensity: -3 },
    { tag: tag_care, intensity: 1 },
    { tag: tag_what, role: "turning point" },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_others,
  title: "Coffee for the crew",
  precis:
    "<p>He wakes alone, and it is still today. He gives the old man his money, brings coffee, and asks what he can carry. Then he takes his first piano lesson.</p>",
  notes:
    "<p>Break into Three. What Rita said, from the B Story, shows him what to do with the main one.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 5, role: "changes" },
    { tag: tag_rita, intensity: 2 },
    { tag: tag_larry, intensity: 2 },
    { tag: tag_oldman, intensity: 2 },
    { tag: tag_town },
    { tag: tag_contempt, intensity: -3 },
    { tag: tag_care, intensity: 3 },
  ],
};

const scene_s15: Scene = {
  chapter: chapter_others,
  title: "The old man dies",
  precis:
    "<p>Phil feeds him, warms him and brings him to the hospital. He dies all the same, each time.</p>",
  notes: "<p>Finale begins. He learns the limit: he isn’t a god, and does it anyway.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 5 },
    { tag: tag_oldman, intensity: 5, role: "payoff" },
    { tag: tag_town },
    { tag: tag_care, intensity: 5 },
    { tag: tag_contempt, intensity: -4 },
  ],
};

const scene_s16: Scene = {
  chapter: chapter_others,
  title: "A boy falls from a tree",
  precis:
    "<p>He catches a boy who never says thank you, changes a tyre for old ladies, and saves a man at dinner. It takes all day, every day.</p>",
  notes: "<p>Finale. The same day as at the start, and now he knows it for the sake of others.</p>",
  importance: 2,
  tags: [
    { tag: tag_phil, intensity: 4 },
    { tag: tag_town },
    { tag: tag_ned },
    { tag: tag_care, intensity: 5, role: "payoff" },
    { tag: tag_contempt, intensity: -5 },
    { tag: tag_what, role: "payoff" },
  ],
};

const scene_s17: Scene = {
  chapter: chapter_others,
  title: "The whole town knows him",
  precis:
    "<p>At the party Phil plays the piano. One after another comes to thank him. Rita, who met him yesterday, gives all the money in her purse for him at an auction.</p>",
  notes: "<p>Finale. He wins her on the evening when he isn’t trying to.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 3 },
    { tag: tag_rita, intensity: 4 },
    { tag: tag_ned, intensity: 2 },
    { tag: tag_larry },
    { tag: tag_town },
    { tag: tag_care, intensity: 5 },
    { tag: tag_contempt, intensity: -5 },
  ],
};

const scene_s18: Scene = {
  chapter: chapter_others,
  title: "Something is different",
  precis:
    "<p>The radio plays the same song, and Rita is there. There is snow outside, and nobody in the street. Phil says that they should live here.</p>",
  notes:
    "<p>Final Image. It mirrors the first: a man at a window, looking at the real weather, and not alone.</p>",
  importance: 3,
  tags: [
    { tag: tag_phil, intensity: 4 },
    { tag: tag_rita, intensity: 4 },
    { tag: tag_clock, role: "payoff" },
    { tag: tag_blizzard },
    { tag: tag_town },
    { tag: tag_contempt, intensity: -5, role: "payoff" },
    { tag: tag_care, intensity: 5 },
  ],
};

export const story: Story = {
  format: 1,
  title: "Groundhog Day",
  synopsis:
    "<p>A weatherman who looks down on everyone must live the same day in a small town again and again. He uses it for his pleasure, then to win a woman, then to die. Only when he uses it for others does another morning come.</p>",
  chapters: [chapter_first, chapter_again, chapter_against, chapter_others],
  tags: [
    tag_phil,
    tag_rita,
    tag_larry,
    tag_ned,
    tag_oldman,
    tag_town,
    tag_clock,
    tag_blizzard,
    tag_contempt,
    tag_care,
    tag_what,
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
    "<p>This is one reading of the film from 1993, in words of its own.</p><p>The notes of each scene say which beat of the Save the Cat beat sheet it stands for. The film is older than the sheet, so the beats are found in it afterwards. The Catalyst and Break into Two are close together, and Fun and Games is long, since that is what the film is known for. The film never says why it happens, or how often.</p><p>In Intensity, “Contempt” falls and “Care for others” rises.</p>",
  guide: "save-the-cat",
};
