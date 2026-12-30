import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_one: Chapter = {
  title: "1985",
  notes: "<p>Setup. It ends when there is no way back.</p>",
};

const chapter_two: Chapter = {
  title: "1955",
  notes: "<p>Confrontation. It ends when Marty’s parents kiss.</p>",
};

const chapter_three: Chapter = { title: "The Lightning", notes: "<p>Resolution.</p>" };

const tag_marty: Tag = {
  name: "Marty McFly",
  type: "character",
  description:
    "<p>He plays the guitar, is late for school, and doesn’t like to be called a chicken.</p>",
  color: "#ef9a9a",
};

const tag_doc: Tag = {
  name: "Doc Brown",
  type: "character",
  description: "<p>An inventor. One of his machines works.</p>",
  color: "#9aef9a",
};

const tag_george: Tag = {
  name: "George McFly",
  type: "character",
  description: "<p>Marty’s father, who has never stood up to anybody.</p>",
  color: "#9abdef",
};

const tag_lorraine: Tag = {
  name: "Lorraine",
  type: "character",
  description: "<p>Marty’s mother. She wasn’t as good as she says.</p>",
  color: "#d99aef",
};

const tag_biff: Tag = {
  name: "Biff Tannen",
  type: "character",
  description: "<p>He has pushed George around since school.</p>",
  color: "#efd59a",
};

const tag_jennifer: Tag = {
  name: "Jennifer",
  type: "character",
  description: "<p>Marty’s girlfriend.</p>",
  color: "#9aefd9",
};

const tag_car: Tag = {
  name: "The DeLorean",
  type: "thing",
  icon: "🚗",
  description: "<p>A time machine. It needs 88 miles an hour, and a great deal of power.</p>",
};

const tag_tower: Tag = {
  name: "The clock tower",
  type: "location",
  description: "<p>It stopped when lightning struck it, on a Saturday in November 1955.</p>",
};

const tag_photo: Tag = {
  name: "The photograph",
  type: "thing",
  icon: "🖼️",
  description: "<p>Marty with his brother and sister, who fade from it.</p>",
};

const tag_letter: Tag = {
  name: "Marty’s letter",
  type: "detail",
  description: "<p>It warns Doc of what will happen to him.</p>",
};

const tag_exists: Tag = {
  name: "Marty exists",
  type: "emotion",
  description: "<p>How sure it is that he will be born. Below zero, he fades.</p>",
};

const tag_courage: Tag = {
  name: "George’s courage",
  type: "emotion",
  description: "<p>How much George dares.</p>",
};

const tag_change: Tag = {
  name: "It can be changed",
  type: "theme",
  description: "<p>If you put your mind to it, nothing is settled. Who believes it?</p>",
};

const scene_s01: Scene = {
  chapter: chapter_one,
  title: "Too loud",
  precis:
    "<p>Marty is late for school, and his band is stopped after a few bars. He tells Jennifer that he may not be good enough, just like his father.</p>",
  notes:
    "<p>Setup. It says what he wants, and what he is afraid of: that nobody in his family has ever become anything.</p>",
  importance: 2,
  tags: [
    { tag: tag_marty, intensity: 4, role: "introduced" },
    { tag: tag_jennifer, intensity: 2 },
    { tag: tag_change, role: "setup" },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_one,
  title: "Save the clock tower",
  precis:
    "<p>A woman collects money for the clock that lightning stopped thirty years ago. She gives Marty a leaflet, and Jennifer writes a number on it.</p>",
  notes: "<p>Setup. It seems to be a detail, and the whole third act hangs on it.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 2 },
    { tag: tag_jennifer, intensity: 2 },
    { tag: tag_tower, role: "setup" },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_one,
  title: "Dinner with the McFlys",
  precis:
    "<p>Biff has wrecked the car and has George do his work. Lorraine drinks, and tells how she fell in love when her father’s car hit George.</p>",
  notes:
    "<p>Setup. It shows the family that Marty has, and tells how it began. Both will change.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 2 },
    { tag: tag_george, intensity: 2 },
    { tag: tag_lorraine, intensity: 3 },
    { tag: tag_biff, intensity: 4 },
    { tag: tag_exists, intensity: 5 },
    { tag: tag_courage, intensity: -5, role: "setup" },
    { tag: tag_change },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_one,
  title: "A car that isn’t there",
  precis:
    "<p>At night, in a car park, Doc sends his dog one minute ahead in time. He also explains how he got the plutonium, and from whom.</p>",
  notes: "<p>Setup. The rules of the machine are shown and not only told.</p>",
  importance: 2,
  tags: [
    { tag: tag_marty, intensity: 3 },
    { tag: tag_doc, intensity: 5, role: "introduced" },
    { tag: tag_car, role: "introduced" },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_one,
  title: "Eighty-eight",
  precis:
    "<p>The people whom Doc cheated arrive and shoot him. Marty flees in the car, looks at the speed, and is gone.</p>",
  notes:
    "<p>The end of act one. He has no plutonium for the way back. From here there is another question.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 4 },
    { tag: tag_doc, intensity: 4, role: "shot" },
    { tag: tag_car },
    { tag: tag_exists, intensity: 5 },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_two,
  title: "The wrong decade",
  precis:
    "<p>Marty walks through his town in 1955. In a café he sits next to a shy boy whom Biff calls by the name of McFly.</p>",
  notes: "<p>Confrontation. The new situation, and the first person he knows in it.</p>",
  importance: 2,
  tags: [
    { tag: tag_marty, intensity: 3 },
    { tag: tag_george, intensity: 2 },
    { tag: tag_biff, intensity: 3 },
    { tag: tag_tower, role: "still works" },
    { tag: tag_exists, intensity: 5 },
    { tag: tag_courage, intensity: -5 },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_two,
  title: "The car hits the wrong boy",
  precis:
    "<p>George falls out of a tree and into the road. Marty pushes him away and is hit himself. When he wakes, his mother is nursing him, and she is in love.</p>",
  notes: "<p>Confrontation. The obstacle is made by the hero himself, and in the kindest way.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 5 },
    { tag: tag_george },
    { tag: tag_lorraine, intensity: 4, role: "in love" },
    { tag: tag_exists, intensity: 1 },
    { tag: tag_courage, intensity: -5 },
    { tag: tag_change, role: "turning point" },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_two,
  title: "The one man who can help",
  precis:
    "<p>Doc doesn’t believe a word, until Marty tells him how he had the idea for the machine. It needs the power of a lightning stroke, and nobody knows where one will strike. Marty has the leaflet.</p>",
  notes: "<p>Confrontation. The goal is now clear: this place, this second, on Saturday night.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 3 },
    { tag: tag_doc, intensity: 4 },
    { tag: tag_car },
    { tag: tag_tower, role: "payoff" },
    { tag: tag_exists, intensity: 1 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_two,
  title: "The brother has no head",
  precis:
    "<p>Doc looks at the photograph, and Marty’s brother has begun to fade. If his parents don’t kiss at the dance, he goes too.</p>",
  notes: "<p>Confrontation. It raises the stakes. There are two tasks for one evening now.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 3 },
    { tag: tag_doc, intensity: 3 },
    { tag: tag_photo, role: "setup" },
    { tag: tag_exists, intensity: -1 },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_two,
  title: "George says no",
  precis:
    "<p>Marty tries to bring them together. George doesn’t dare to ask, and Lorraine looks only at Marty, all the more after he has made a fool of Biff.</p>",
  notes: "<p>The middle. Every attempt makes it worse, since he does what George should do.</p>",
  importance: 2,
  tags: [
    { tag: tag_marty, intensity: 4 },
    { tag: tag_george, intensity: 3 },
    { tag: tag_lorraine, intensity: 3 },
    { tag: tag_biff, intensity: 3, role: "humiliated" },
    { tag: tag_exists, intensity: -2 },
    { tag: tag_courage, intensity: -3 },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_two,
  title: "A letter for later",
  precis:
    "<p>Marty wants to tell Doc how he will die. Doc doesn’t want to hear it. Marty writes it down, and hides it in his coat.</p>",
  notes:
    "<p>Confrontation. It keeps the question of the first act alive while we look elsewhere.</p>",
  tags: [
    { tag: tag_marty, intensity: 4 },
    { tag: tag_doc, intensity: 2 },
    { tag: tag_letter, role: "setup" },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_two,
  title: "You leave her alone",
  precis:
    "<p>Marty is to play the villain in the car, so that George can save her. Biff gets there first. George opens the door, sees who it is, and could still walk away. He makes a fist.</p>",
  notes: "<p>The highest point of act two. The plan fails, and so it becomes real.</p>",
  importance: 3,
  tags: [
    { tag: tag_george, intensity: 5, role: "stands up" },
    { tag: tag_lorraine, intensity: 3 },
    { tag: tag_biff, intensity: 4, role: "defeated" },
    { tag: tag_exists, intensity: -3 },
    { tag: tag_courage, intensity: 5, role: "payoff" },
    { tag: tag_change, role: "payoff" },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_two,
  title: "Earth Angel",
  precis:
    "<p>Marty stands in for the guitarist and grows weaker with each bar. His hand begins to vanish. Then George kisses Lorraine.</p>",
  notes:
    "<p>The end of act two. The question of whether he will exist is answered. How he gets home isn’t.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 5 },
    { tag: tag_george, intensity: 4 },
    { tag: tag_lorraine, intensity: 3 },
    { tag: tag_photo, role: "payoff" },
    { tag: tag_exists, intensity: 5, role: "payoff" },
    { tag: tag_courage, intensity: 5 },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_three,
  title: "The cable comes loose",
  precis:
    "<p>Doc finds the letter and tears it up. A branch pulls out the cable, minutes before the stroke. He climbs along the clock, and the car won’t start.</p>",
  notes:
    "<p>Resolution. One last obstacle after another, against a clock in the plain sense of the word.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 3 },
    { tag: tag_doc, intensity: 5 },
    { tag: tag_car },
    { tag: tag_tower },
    { tag: tag_letter, role: "torn up" },
  ],
};

const scene_s15: Scene = {
  chapter: chapter_three,
  title: "Ten minutes early",
  precis:
    "<p>Marty has set the time so that he can warn Doc. The car dies, he runs, and sees it all happen again. Then Doc sits up, with the letter in his hand.</p>",
  notes:
    "<p>Resolution. It answers what the letter asked. Doc has decided that a rule can be broken too.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 4 },
    { tag: tag_doc, intensity: 4, role: "alive" },
    { tag: tag_car },
    { tag: tag_letter, role: "payoff" },
    { tag: tag_change },
  ],
};

const scene_s16: Scene = {
  chapter: chapter_three,
  title: "Another breakfast",
  precis:
    "<p>Marty wakes in the same house with another family. George has written a book, his parents are in love, and Biff polishes their car.</p>",
  notes: "<p>Resolution. It mirrors the dinner of act one, piece by piece.</p>",
  importance: 3,
  tags: [
    { tag: tag_marty, intensity: 3 },
    { tag: tag_george, intensity: 3 },
    { tag: tag_lorraine, intensity: 2 },
    { tag: tag_biff },
    { tag: tag_exists, intensity: 5 },
    { tag: tag_courage, intensity: 5 },
    { tag: tag_change },
  ],
};

const scene_s17: Scene = {
  chapter: chapter_three,
  title: "No roads",
  precis:
    "<p>Jennifer is there and all is well, for a moment. Doc comes out of the future and needs them both: it is about their children.</p>",
  notes: "<p>After the resolution. The story is over, and a door opens for the next.</p>",
  importance: 1,
  tags: [
    { tag: tag_marty, intensity: 2 },
    { tag: tag_jennifer, intensity: 2 },
    { tag: tag_doc, intensity: 4 },
    { tag: tag_car },
  ],
};

export const story: Story = {
  format: 1,
  title: "Back to the Future",
  synopsis:
    "<p>A boy who fears that he will become like his parents lands in the year in which they met, and prevents it. Before a stroke of lightning can send him home, he must bring the two together, or he will never have been born.</p>",
  chapters: [chapter_one, chapter_two, chapter_three],
  tags: [
    tag_marty,
    tag_doc,
    tag_george,
    tag_lorraine,
    tag_biff,
    tag_jennifer,
    tag_car,
    tag_tower,
    tag_photo,
    tag_letter,
    tag_exists,
    tag_courage,
    tag_change,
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
  ],
  notes:
    "<p>This is one reading of the first film, from 1985, in words of its own.</p><p>The notes say what each scene does in the three-act structure. Act one asks whether Marty will ever become somebody. When he stands in 1955 the question changes: will he exist at all? Act three brings both answers. Watch how much the first act prepares: nearly everything in the last one was in it.</p><p>In Intensity, “Marty exists” falls and is saved at the last moment, and “George’s courage” rises.</p>",
  guide: "three-acts",
};
