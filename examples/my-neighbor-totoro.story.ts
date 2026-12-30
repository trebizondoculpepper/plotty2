import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_ki: Chapter = { title: "The House", notes: "<p>Introduction.</p>" };

const chapter_sho: Chapter = { title: "The Wood", notes: "<p>Development.</p>" };

const chapter_ten: Chapter = { title: "The Telegram", notes: "<p>Turn.</p>" };

const chapter_ketsu: Chapter = { title: "The Catbus", notes: "<p>Conclusion.</p>" };

const tag_satsuki: Tag = {
  name: "Satsuki",
  type: "character",
  description:
    "<p>She is about ten. She cooks, looks after her sister, and seldom says that she is afraid.</p>",
  color: "#9abdef",
};

const tag_mei: Tag = {
  name: "Mei",
  type: "character",
  description: "<p>She is about four, and does what comes into her head.</p>",
  color: "#ef9a9a",
};

const tag_father: Tag = {
  name: "Father",
  type: "character",
  description: "<p>He teaches at a university, and believes his daughters.</p>",
  color: "#af9aef",
};

const tag_mother: Tag = {
  name: "Mother",
  type: "character",
  description: "<p>She has been ill for a long time, and hopes to come home soon.</p>",
  color: "#d99aef",
};

const tag_granny: Tag = {
  name: "Granny",
  type: "character",
  description: "<p>The old neighbour. She could see the soot spirits too, when she was small.</p>",
  color: "#9aefd9",
};

const tag_kanta: Tag = {
  name: "Kanta",
  type: "character",
  description: "<p>A boy from next door, who can’t say what he means.</p>",
  color: "#efd59a",
};

const tag_totoro: Tag = {
  name: "Totoro",
  type: "character",
  icon: "🌳",
  description: "<p>Large, furry and mostly asleep. He is the keeper of the wood.</p>",
  color: "#9aef9a",
};

const tag_catbus: Tag = {
  name: "The Catbus",
  type: "character",
  icon: "🚌",
  description: "<p>A cat with twelve legs, and seats inside.</p>",
  color: "#efb99a",
};

const tag_house: Tag = {
  name: "The old house",
  type: "location",
  description: "<p>It creaks, and is about to fall over, and they love it.</p>",
};

const tag_tree: Tag = {
  name: "The camphor tree",
  type: "location",
  description: "<p>It stands above everything else in the wood.</p>",
};

const tag_umbrella: Tag = {
  name: "The umbrella",
  type: "thing",
  icon: "☂️",
  description: "<p>It is lent, and given back in another form.</p>",
};

const tag_corn: Tag = {
  name: "The ear of corn",
  type: "thing",
  icon: "🌽",
  description: "<p>Mei picked it herself, for Mother.</p>",
};

const tag_worry: Tag = {
  name: "Worry about Mother",
  type: "emotion",
  description: "<p>It is there from the start, and nobody speaks of it.</p>",
};

const tag_wonder: Tag = {
  name: "Wonder",
  type: "emotion",
  description: "<p>What the wood gives to those who look.</p>",
};

const tag_near: Tag = {
  name: "Neighbours",
  type: "theme",
  description: "<p>Help comes from those who live nearby, whoever they are.</p>",
};

const scene_s01: Scene = {
  chapter: chapter_ki,
  title: "Something in the dark",
  precis:
    "<p>The girls run through every room of the old house. In the dark there is something black and soft, which flees from the light.</p>",
  notes:
    "<p>Introduction. We meet the family, and a house where not everything can be seen at once.</p>",
  importance: 3,
  tags: [
    { tag: tag_satsuki, intensity: 3, role: "introduced" },
    { tag: tag_mei, intensity: 3, role: "introduced" },
    { tag: tag_father, intensity: 2 },
    { tag: tag_house },
    { tag: tag_worry, intensity: 1 },
    { tag: tag_wonder, intensity: 2, role: "setup" },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_ki,
  title: "Soot spirits",
  precis:
    "<p>Granny says that they are only soot, and leave if there are good people in the house. In the bath Father has everybody laugh out loud, and up on the roof they move away.</p>",
  notes:
    "<p>Introduction. The grown-ups believe it. That is the ground on which all the rest stands.</p>",
  importance: 2,
  tags: [
    { tag: tag_satsuki, intensity: 2 },
    { tag: tag_mei, intensity: 2 },
    { tag: tag_father, intensity: 3 },
    { tag: tag_granny, intensity: 3, role: "introduced" },
    { tag: tag_house },
    { tag: tag_worry, intensity: 1 },
    { tag: tag_wonder, intensity: 2 },
    { tag: tag_near, role: "setup" },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_ki,
  title: "Three on a bicycle",
  precis:
    "<p>They ride to the hospital. Mother brushes Satsuki’s hair, and wants to know all about the ghosts. She will be home soon.</p>",
  notes:
    "<p>Introduction. It says why they are here. It is said lightly, and everyone knows that it weighs something.</p>",
  importance: 3,
  tags: [
    { tag: tag_satsuki, intensity: 3 },
    { tag: tag_mei, intensity: 2 },
    { tag: tag_father, intensity: 2 },
    { tag: tag_mother, intensity: 4, role: "introduced" },
    { tag: tag_worry, intensity: 2, role: "setup" },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_sho,
  title: "Mei follows a trail",
  precis:
    "<p>While Satsuki is at school, Mei sees two small ears in the grass. She follows them through the bushes and down a hollow, and lands on something large that is asleep.</p>",
  notes: "<p>Development. The world gets larger, and nobody is in danger.</p>",
  importance: 3,
  tags: [
    { tag: tag_mei, intensity: 5 },
    { tag: tag_totoro, intensity: 4, role: "introduced" },
    { tag: tag_tree },
    { tag: tag_wonder, intensity: 4 },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_sho,
  title: "The way is gone",
  precis:
    "<p>Mei wants to show them Totoro, and the path leads back to the garden. Father doesn’t laugh. He takes both girls to the great tree, to pay their respects.</p>",
  notes: "<p>Development. What can’t be shown is believed all the same.</p>",
  importance: 2,
  tags: [
    { tag: tag_mei, intensity: 4 },
    { tag: tag_satsuki, intensity: 2 },
    { tag: tag_father, intensity: 3 },
    { tag: tag_totoro, role: "mentioned" },
    { tag: tag_tree },
    { tag: tag_wonder, intensity: 3 },
    { tag: tag_near },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_sho,
  title: "A boy holds out an umbrella",
  precis:
    "<p>It rains, and Kanta puts his umbrella into Satsuki’s hand and runs off without a word.</p>",
  notes: "<p>Development. The first gift between neighbours, before the second.</p>",
  tags: [
    { tag: tag_satsuki, intensity: 3 },
    { tag: tag_mei },
    { tag: tag_kanta, intensity: 4 },
    { tag: tag_umbrella, role: "setup" },
    { tag: tag_near },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_sho,
  title: "The bus stop",
  precis:
    "<p>Father’s bus doesn’t come. It gets dark, and Mei sleeps on Satsuki’s back. Somebody large stands beside them, with a leaf on his head. Satsuki lends him Father’s umbrella.</p>",
  notes:
    "<p>Development, at its best known. She sees him too now, since she has something to give. A small parcel is the thanks for it.</p>",
  importance: 3,
  tags: [
    { tag: tag_satsuki, intensity: 4 },
    { tag: tag_mei, role: "asleep" },
    { tag: tag_totoro, intensity: 5 },
    { tag: tag_catbus, role: "introduced" },
    { tag: tag_umbrella },
    { tag: tag_worry, intensity: 2 },
    { tag: tag_wonder, intensity: 5 },
    { tag: tag_near },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_sho,
  title: "The seeds",
  precis:
    "<p>The seeds from the parcel don’t come up. At night the girls see Totoro dance around the bed, and dance along. A tree shoots up into the sky, and they fly over the fields.</p>",
  notes:
    "<p>Development. In the morning the tree is gone, and there are small green shoots. It was a dream, and it wasn’t.</p>",
  importance: 3,
  tags: [
    { tag: tag_satsuki, intensity: 3 },
    { tag: tag_mei, intensity: 3 },
    { tag: tag_totoro, intensity: 4 },
    { tag: tag_tree },
    { tag: tag_house },
    { tag: tag_wonder, intensity: 5 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_sho,
  title: "Corn for Mother",
  precis:
    "<p>They pick vegetables with Granny. Mei holds on to an ear of corn: it will make Mother well.</p>",
  notes: "<p>Development ends quietly. The corn will matter more than it seems to.</p>",
  importance: 2,
  tags: [
    { tag: tag_satsuki, intensity: 2 },
    { tag: tag_mei, intensity: 4 },
    { tag: tag_granny, intensity: 3 },
    { tag: tag_corn, role: "setup" },
    { tag: tag_worry, intensity: 2 },
    { tag: tag_near },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_ten,
  title: "A telegram",
  precis:
    "<p>The hospital wants Father to ring. Mother isn’t coming home this week. Satsuki shouts at Mei, and then cries in front of Granny: what if Mother dies?</p>",
  notes:
    "<p>Turn. What nobody spoke of is said. All the happy days before were also a way of not saying it.</p>",
  importance: 3,
  tags: [
    { tag: tag_satsuki, intensity: 5, role: "breaks down" },
    { tag: tag_mei, intensity: 2 },
    { tag: tag_granny, intensity: 3 },
    { tag: tag_mother, intensity: 2, role: "mentioned" },
    { tag: tag_kanta, role: "brings the telegram" },
    { tag: tag_worry, intensity: 5, role: "turning point" },
    { tag: tag_wonder, intensity: 0 },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_ten,
  title: "Mei is gone",
  precis:
    "<p>Mei has set off for the hospital by herself with the corn in her arms. The whole village looks for her. In a pond they find a small sandal.</p>",
  notes:
    "<p>Turn. The wide country where they played is suddenly too large. The sandal isn’t hers.</p>",
  importance: 3,
  tags: [
    { tag: tag_mei, intensity: 4, role: "lost" },
    { tag: tag_satsuki, intensity: 4 },
    { tag: tag_granny, intensity: 2 },
    { tag: tag_kanta, intensity: 2, role: "helps" },
    { tag: tag_corn },
    { tag: tag_worry, intensity: 5 },
    { tag: tag_near },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_ketsu,
  title: "Please, Totoro",
  precis:
    "<p>Satsuki runs to the great tree and asks for help. Totoro lifts her into its crown, smiles, and calls the Catbus. The sign on its front changes to Mei.</p>",
  notes:
    "<p>Conclusion. The two worlds, that of the wood and that of the hospital, come together.</p>",
  importance: 3,
  tags: [
    { tag: tag_satsuki, intensity: 5 },
    { tag: tag_totoro, intensity: 5, role: "helps" },
    { tag: tag_catbus, intensity: 3 },
    { tag: tag_tree },
    { tag: tag_worry, intensity: 3 },
    { tag: tag_wonder, intensity: 5, role: "payoff" },
    { tag: tag_near, role: "payoff" },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_ketsu,
  title: "On the windowsill",
  precis:
    "<p>The Catbus takes both of them to the hospital. From a tree they see their parents laugh: it was only a cold. On the windowsill lies an ear of corn with words scratched into it.</p>",
  notes:
    "<p>Conclusion. Nothing was defeated. The first visit and the last stand side by side, and what lies between them has changed how we see both.</p>",
  importance: 3,
  tags: [
    { tag: tag_satsuki, intensity: 3 },
    { tag: tag_mei, intensity: 3 },
    { tag: tag_mother, intensity: 2 },
    { tag: tag_father },
    { tag: tag_catbus, intensity: 4 },
    { tag: tag_corn, role: "payoff" },
    { tag: tag_worry, intensity: 0, role: "payoff" },
    { tag: tag_wonder, intensity: 4 },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_ketsu,
  title: "The bath is full again",
  precis:
    "<p>Granny takes the girls in her arms. In the pictures at the end Mother is home, and Totoro looks on from afar.</p>",
  notes: "<p>Conclusion. Life goes on among neighbours.</p>",
  importance: 2,
  tags: [
    { tag: tag_satsuki, intensity: 2 },
    { tag: tag_mei, intensity: 2 },
    { tag: tag_mother, intensity: 2 },
    { tag: tag_granny, intensity: 2 },
    { tag: tag_totoro },
    { tag: tag_house },
    { tag: tag_worry, intensity: -3 },
    { tag: tag_near },
  ],
};

export const story: Story = {
  format: 1,
  title: "My Neighbor Totoro",
  synopsis:
    "<p>Two sisters move to the country with their father, to be near their mother in hospital. They find that the house and the wood have inhabitants of their own. When the younger one gets lost, the older one asks the strangest of their neighbours for help.</p>",
  chapters: [chapter_ki, chapter_sho, chapter_ten, chapter_ketsu],
  tags: [
    tag_satsuki,
    tag_mei,
    tag_father,
    tag_mother,
    tag_granny,
    tag_kanta,
    tag_totoro,
    tag_catbus,
    tag_house,
    tag_tree,
    tag_umbrella,
    tag_corn,
    tag_worry,
    tag_wonder,
    tag_near,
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
  ],
  notes:
    "<p>This is one reading of the film from 1988, in words of its own.</p><p>The notes of each scene say which of the four parts of Kishōtenketsu it stands for. Nobody in this story is an enemy, and there is no fight to win. The parts are of very different lengths, as they often are. One may also see the Turn earlier, in the meeting at the bus stop. Here it is Mei’s disappearance, since it shows all that came before in another light.</p><p>In Intensity, “Worry about Mother” is quiet for a long time, and “Wonder” answers it.</p>",
  guide: "kishotenketsu",
};
