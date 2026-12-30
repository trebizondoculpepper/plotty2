import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_departure: Chapter = {
  title: "The Swamp",
  notes: "<p>Departure: the Ordinary World to Crossing the Threshold.</p>",
};

const chapter_initiation: Chapter = {
  title: "The Rescue",
  notes: "<p>Initiation: Tests, Allies, Enemies to the Reward.</p>",
};

const chapter_return: Chapter = {
  title: "The Wedding",
  notes: "<p>Return: the Road Back to the Return with the Elixir.</p>",
};

const tag_shrek: Tag = {
  name: "Shrek",
  type: "character",
  description: "<p>An ogre who says that he wants to be left alone.</p>",
  color: "#9aef9a",
};

const tag_donkey: Tag = {
  name: "Donkey",
  type: "character",
  description: "<p>He talks without a pause, and doesn’t let himself be sent away.</p>",
  color: "#9abdef",
};

const tag_fiona: Tag = {
  name: "Fiona",
  type: "character",
  description: "<p>A princess in a tower. After sunset she is an ogre, which she hides.</p>",
  color: "#efb99a",
};

const tag_farquaad: Tag = {
  name: "Lord Farquaad",
  type: "character",
  description: "<p>The ruler of Duloc. To be king he needs a princess.</p>",
  color: "#ef9a9a",
};

const tag_dragon: Tag = {
  name: "The dragon",
  type: "character",
  icon: "🐉",
  description: "<p>She guards the tower.</p>",
  color: "#af9aef",
};

const tag_swamp: Tag = {
  name: "The swamp",
  type: "location",
  description: "<p>Shrek’s home. First nobody else may be there, and at the end everybody is.</p>",
};

const tag_duloc: Tag = {
  name: "Duloc",
  type: "location",
  description: "<p>A spotless town where nobody may be different.</p>",
};

const tag_castle: Tag = {
  name: "The dragon’s castle",
  type: "location",
  description: "<p>A ruin over a lake of lava.</p>",
};

const tag_road: Tag = {
  name: "The road",
  type: "location",
  description: "<p>Between the castle and Duloc, where the three get to know each other.</p>",
};

const tag_alone: Tag = {
  name: "Wish to be alone",
  type: "emotion",
  description: "<p>Shrek’s. It is strong at the start, and what it protects shows only slowly.</p>",
};

const tag_trust: Tag = {
  name: "Trust in others",
  type: "emotion",
  description: "<p>Shrek’s. It grows, breaks, and comes back.</p>",
};

const tag_looks: Tag = {
  name: "Judged by looks",
  type: "theme",
  description: "<p>People decide who someone is before they know them.</p>",
};

const tag_secret: Tag = {
  name: "Fiona’s secret",
  type: "detail",
  icon: "🌙",
  description: "<p>What happens to her at sunset.</p>",
};

const scene_s01: Scene = {
  chapter: chapter_departure,
  title: "A quiet life behind warning signs",
  precis:
    "<p>Shrek enjoys his mud, his meals and his silence. When villagers come with torches, he roars until they run.</p>",
  notes:
    "<p>Ordinary World. He says that he likes it this way. Nobody has asked him whether it is true.</p>",
  importance: 3,
  tags: [
    { tag: tag_shrek, intensity: 4 },
    { tag: tag_swamp },
    { tag: tag_alone, intensity: 5, role: "setup" },
    { tag: tag_trust, intensity: -4 },
    { tag: tag_looks, intensity: 2, role: "setup" },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_departure,
  title: "A donkey who won’t go away",
  precis:
    "<p>Donkey escapes from the soldiers who round up fairy-tale creatures. Shrek happens to scare them off, and gets a companion he didn’t ask for.</p>",
  notes:
    "<p>Shrek skips Meeting the Mentor. He picks up an ally here instead. Donkey knows the way to Duloc, and his constant chatter puts Shrek’s love of solitude to the test.</p>",
  tags: [
    { tag: tag_donkey, intensity: 4, role: "introduced" },
    { tag: tag_shrek, intensity: 3 },
    { tag: tag_alone, intensity: 4 },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_departure,
  title: "The swamp fills with strangers",
  precis:
    "<p>Overnight, driven-out fairy-tale creatures camp at Shrek’s door. Lord Farquaad has sent them there.</p>",
  notes: "<p>Call to Adventure. What he values is taken away, so he can’t stay as he is.</p>",
  importance: 3,
  tags: [
    { tag: tag_shrek, intensity: 3 },
    { tag: tag_swamp, role: "lost" },
    { tag: tag_farquaad, role: "mentioned" },
    { tag: tag_alone, intensity: 5 },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_departure,
  title: "Only to get rid of them",
  precis:
    "<p>Shrek promises to see Farquaad, not to help anyone but to have his swamp back. The creatures cheer for him anyway.</p>",
  notes:
    "<p>There’s no Refusal of the Call here. Shrek agrees to go at once. The joke is that the creatures see a champion where Shrek sees a way to get rid of them.</p>",
  tags: [
    { tag: tag_shrek, intensity: 4 },
    { tag: tag_donkey, intensity: 2, role: "guide" },
    { tag: tag_swamp },
    { tag: tag_alone, intensity: 5 },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_departure,
  title: "Farquaad needs a princess",
  precis:
    "<p>A magic mirror tells Farquaad that he isn’t a king until he marries one. He picks Fiona, and wants someone else to fetch her.</p>",
  notes: "<p>It belongs to no stage. It tells the audience what the opponent wants.</p>",
  tags: [
    { tag: tag_farquaad, intensity: 4, role: "introduced" },
    { tag: tag_duloc },
    { tag: tag_fiona, role: "mentioned" },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_departure,
  title: "The bargain in Duloc",
  precis:
    "<p>Shrek beats a yard full of knights. Farquaad offers a trade: the swamp for the princess.</p>",
  notes:
    "<p>Crossing the Threshold. From now on there is a task, and the way home leads through it.</p>",
  importance: 3,
  tags: [
    { tag: tag_shrek, intensity: 4 },
    { tag: tag_donkey },
    { tag: tag_farquaad, intensity: 3 },
    { tag: tag_duloc },
    { tag: tag_looks, intensity: 2 },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_initiation,
  title: "Ogres have layers",
  precis:
    "<p>On the way, Donkey asks why Shrek didn’t simply fight for his swamp. Shrek says that there is more to ogres than people think, and then falls silent.</p>",
  notes: "<p>Tests, Allies, Enemies. The test is a conversation, and Shrek half passes it.</p>",
  tags: [
    { tag: tag_shrek, intensity: 3 },
    { tag: tag_donkey, intensity: 3 },
    { tag: tag_road },
    { tag: tag_alone, intensity: 3 },
    { tag: tag_trust, intensity: -2 },
    { tag: tag_looks, intensity: 3 },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_initiation,
  title: "The bridge over the lava",
  precis:
    "<p>Donkey freezes halfway across. Shrek teases him forward, one step after the other, until they are over.</p>",
  notes: "<p>Approach to the Cave. For the first time he looks after someone.</p>",
  tags: [
    { tag: tag_shrek, intensity: 3 },
    { tag: tag_donkey, intensity: 4 },
    { tag: tag_castle },
    { tag: tag_trust, intensity: -1 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_initiation,
  title: "The dragon",
  precis:
    "<p>Donkey is cornered and talks for his life, which charms the dragon. Shrek climbs to the tower in the meantime.</p>",
  notes:
    "<p>Ordeal. It is the greatest danger to his life. What he fears most, to be rejected, still lies ahead, so the stage is divided over two places.</p>",
  importance: 4,
  tags: [
    { tag: tag_shrek, intensity: 3 },
    { tag: tag_donkey, intensity: 5 },
    { tag: tag_dragon, intensity: 4, role: "introduced" },
    { tag: tag_castle },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_initiation,
  title: "Not the knight she expected",
  precis:
    "<p>Fiona has waited for a kiss and a poem. She gets a shake and a run for the exit, and all three get away.</p>",
  notes: "<p>Reward. He has what he came for, and doesn’t yet see what else he has won.</p>",
  importance: 3,
  tags: [
    { tag: tag_shrek, intensity: 3 },
    { tag: tag_fiona, intensity: 4, role: "introduced" },
    { tag: tag_donkey, intensity: 2 },
    { tag: tag_dragon, intensity: 2 },
    { tag: tag_castle },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_initiation,
  title: "Why he lives alone",
  precis:
    "<p>Under the stars Shrek admits that people fear him before they know him, so he keeps them out first. Fiona hears it.</p>",
  notes: "<p>Tests, Allies, Enemies once more. The stages needn’t come one by one.</p>",
  importance: 3,
  tags: [
    { tag: tag_shrek, intensity: 5 },
    { tag: tag_donkey, intensity: 2 },
    { tag: tag_fiona, role: "listens" },
    { tag: tag_road },
    { tag: tag_alone, intensity: 1, role: "explained" },
    { tag: tag_trust, intensity: 1 },
    { tag: tag_looks, intensity: 5 },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_initiation,
  title: "A meal at the windmill",
  precis:
    "<p>Fiona fights off robbers, makes breakfast and laughs at his jokes. Neither of them is in a hurry to reach Duloc.</p>",
  notes: "<p>Reward, the part that matters. His wish to be alone is nearly gone.</p>",
  importance: 3,
  tags: [
    { tag: tag_shrek, intensity: 3 },
    { tag: tag_fiona, intensity: 4 },
    { tag: tag_donkey },
    { tag: tag_road },
    { tag: tag_alone, intensity: -3 },
    { tag: tag_trust, intensity: 4 },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_initiation,
  title: "Fiona after sunset",
  precis:
    "<p>Donkey finds an ogre in the mill, and it is Fiona. A spell changes her each night until true love’s kiss. He promises to say nothing.</p>",
  notes: "<p>It belongs to no stage. The audience now knows more than Shrek.</p>",
  importance: 3,
  tags: [
    { tag: tag_fiona, intensity: 5 },
    { tag: tag_donkey, intensity: 4 },
    { tag: tag_road },
    { tag: tag_secret, intensity: 5, role: "revealed to Donkey" },
    { tag: tag_looks, intensity: 4 },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_return,
  title: "Half a conversation",
  precis:
    "<p>Shrek comes with a flower and hears her ask who could love a beast. He thinks that she means him.</p>",
  notes: "<p>The Road Back. It begins with a mistake that his old belief makes easy.</p>",
  importance: 4,
  tags: [
    { tag: tag_shrek, intensity: 4 },
    { tag: tag_fiona, intensity: 3 },
    { tag: tag_secret, intensity: 3, role: "misunderstood" },
    { tag: tag_alone, intensity: 4 },
    { tag: tag_trust, intensity: -5 },
    { tag: tag_looks, intensity: 5 },
  ],
};

const scene_s15: Scene = {
  chapter: chapter_return,
  title: "Paid in full",
  precis:
    "<p>Farquaad comes for his bride and hands over the swamp. Everyone has what was agreed, and nobody is happy.</p>",
  notes: "<p>The Road Back. He gets what he wanted at the start.</p>",
  tags: [
    { tag: tag_shrek, intensity: 2 },
    { tag: tag_fiona, intensity: 2 },
    { tag: tag_farquaad, intensity: 3 },
    { tag: tag_road },
    { tag: tag_alone, intensity: 5 },
    { tag: tag_trust, intensity: -5 },
  ],
};

const scene_s16: Scene = {
  chapter: chapter_return,
  title: "The quiet he asked for",
  precis:
    "<p>Shrek sits in his empty house. Donkey comes, claims his half of the swamp and tells him that he pushes everyone away.</p>",
  notes:
    "<p>The Road Back ends. Shrek has the empty swamp he wanted. It takes a quarrel with his friend to show him why he’s miserable.</p>",
  importance: 4,
  tags: [
    { tag: tag_shrek, intensity: 3 },
    { tag: tag_donkey, intensity: 5, role: "tells the truth" },
    { tag: tag_swamp, role: "won back" },
    { tag: tag_alone, intensity: 2 },
    { tag: tag_trust, intensity: 0 },
  ],
};

const scene_s17: Scene = {
  chapter: chapter_return,
  title: "I object",
  precis:
    "<p>They fly to Duloc on the dragon. In front of a laughing crowd, Shrek says what he feels.</p>",
  notes: "<p>Resurrection. The one who kept everyone out stands before everyone.</p>",
  importance: 4,
  tags: [
    { tag: tag_shrek, intensity: 5 },
    { tag: tag_donkey, intensity: 2 },
    { tag: tag_fiona, intensity: 2 },
    { tag: tag_farquaad, intensity: 2 },
    { tag: tag_dragon, intensity: 2, role: "helps" },
    { tag: tag_duloc },
    { tag: tag_alone, intensity: -4 },
    { tag: tag_trust, intensity: 4 },
    { tag: tag_looks, intensity: 3 },
  ],
};

const scene_s18: Scene = {
  chapter: chapter_return,
  title: "The kiss",
  precis:
    "<p>The sun sets and Fiona shows who she is. The dragon ends Farquaad’s rule. After the kiss Fiona stays an ogre, and Shrek finds her beautiful.</p>",
  notes: "<p>Resurrection. What each of them hid is seen, and is loved.</p>",
  importance: 4,
  tags: [
    { tag: tag_shrek, intensity: 4 },
    { tag: tag_fiona, intensity: 5 },
    { tag: tag_farquaad, intensity: 3, role: "defeated" },
    { tag: tag_dragon, intensity: 4 },
    { tag: tag_duloc },
    { tag: tag_secret, intensity: 5, role: "payoff" },
    { tag: tag_trust, intensity: 5 },
    { tag: tag_looks, intensity: 5, role: "payoff" },
  ],
};

const scene_s19: Scene = {
  chapter: chapter_return,
  title: "A swamp full of guests",
  precis:
    "<p>The creatures who weren’t welcome at the start dance at the wedding feast. Shrek has his home back, and shares it.</p>",
  notes:
    "<p>Return with the Elixir. The place is the same. He chose to be alone, and now he chooses company.</p>",
  importance: 3,
  tags: [
    { tag: tag_shrek, intensity: 3 },
    { tag: tag_fiona, intensity: 2 },
    { tag: tag_donkey },
    { tag: tag_swamp, role: "shared" },
    { tag: tag_alone, intensity: -5, role: "payoff" },
    { tag: tag_trust, intensity: 5 },
  ],
};

export const story: Story = {
  format: 1,
  title: "Shrek",
  synopsis:
    "<p>An ogre who wants nothing but his quiet swamp must fetch a princess to get it back. On the way he finds friends, loses them through a misunderstanding, and learns that being alone was never what he wanted.</p>",
  chapters: [chapter_departure, chapter_initiation, chapter_return],
  tags: [
    tag_shrek,
    tag_donkey,
    tag_fiona,
    tag_farquaad,
    tag_dragon,
    tag_swamp,
    tag_duloc,
    tag_castle,
    tag_road,
    tag_alone,
    tag_trust,
    tag_looks,
    tag_secret,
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
    scene_s19,
  ],
  notes:
    "<p>This is one reading of the first film, from 2001, in words of its own. It shows how Shrek’s wish to be alone gives way as he comes to trust others.</p><p>Some of Christopher Vogler’s twelve stages are missing. Shrek agrees to go straight away and sets out without a mentor. Donkey joins him as an ally. The Ordeal is divided between the dragon and the conversation that he overhears. The Reward takes two scenes, and two others belong to no stage at all.</p><p>In Intensity, the tags “Wish to be alone” and “Trust in others” show the change.</p>",
  guide: "heros-journey",
};
