import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_york: Chapter = { title: "New York", notes: "<p>Separation to Emptiness.</p>" };

const chapter_vermont: Chapter = { title: "Vermont", notes: "<p>Descent to Healing.</p>" };

const chapter_choice: Chapter = { title: "The Offer", notes: "<p>Union.</p>" };

const tag_jc: Tag = {
  name: "J.C. Wiatt",
  type: "character",
  description: "<p>A management consultant whom they call the Tiger Lady.</p>",
  color: "#9abdef",
};

const tag_elizabeth: Tag = {
  name: "Elizabeth",
  type: "character",
  description: "<p>A small girl who lost her parents, and comes to J.C. as an inheritance.</p>",
  color: "#efb99a",
};

const tag_steven: Tag = {
  name: "Steven",
  type: "character",
  description: "<p>He lives with J.C., and works as much as she does.</p>",
  color: "#af9aef",
};

const tag_fritz: Tag = {
  name: "Fritz",
  type: "character",
  description: "<p>Her boss. He says that a man can have it all, and that she can’t.</p>",
  color: "#ef9a9a",
};

const tag_ken: Tag = {
  name: "Ken",
  type: "character",
  description: "<p>Her young assistant, who learns quickly whose place he can take.</p>",
  color: "#9aefd9",
};

const tag_jeff: Tag = {
  name: "Jeff Cooper",
  type: "character",
  description: "<p>The vet in the village.</p>",
  color: "#9aef9a",
};

const tag_office: Tag = {
  name: "The office",
  type: "location",
  description: "<p>High above New York. The lights are never out.</p>",
};

const tag_house: Tag = {
  name: "The farmhouse",
  type: "location",
  description: "<p>A house with an orchard, bought without a look at it.</p>",
};

const tag_apples: Tag = {
  name: "Apple sauce",
  type: "thing",
  icon: "🍎",
  description: "<p>J.C. makes it for Elizabeth, and then for everyone.</p>",
};

const tag_rules: Tag = {
  name: "Success by their rules",
  type: "emotion",
  description: "<p>How much J.C. measures herself by what the office thinks.</p>",
};

const tag_home: Tag = {
  name: "At home with herself",
  type: "emotion",
  description: "<p>How much her life is her own.</p>",
};

const tag_all: Tag = {
  name: "Having it all",
  type: "theme",
  description: "<p>Who says what “all” is?</p>",
};

const scene_s01: Scene = {
  chapter: chapter_york,
  title: "The Tiger Lady",
  precis:
    "<p>J.C. walks through the office at full speed, with three people taking notes. Fritz offers her a partnership, and asks whether she can give up everything else for it. She says yes at once.</p>",
  notes:
    "<p>Separation, and New values. We don’t see her turn away from anything. It lies behind her, and shows in how easily she says yes.</p>",
  importance: 3,
  tags: [
    { tag: tag_jc, intensity: 5, role: "introduced" },
    { tag: tag_fritz, intensity: 3 },
    { tag: tag_ken },
    { tag: tag_office },
    { tag: tag_rules, intensity: 5, role: "setup" },
    { tag: tag_home, intensity: -2 },
    { tag: tag_all, role: "setup" },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_york,
  title: "An inheritance",
  precis: "<p>A cousin whom she hardly knew has died and left her something. It is a baby.</p>",
  notes:
    "<p>It disturbs a life that seemed complete. The call comes from the side that she had given up.</p>",
  importance: 3,
  tags: [
    { tag: tag_jc, intensity: 3 },
    { tag: tag_elizabeth, intensity: 4, role: "introduced" },
    { tag: tag_rules, intensity: 5 },
    { tag: tag_home, intensity: -2 },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_york,
  title: "A baby at a business lunch",
  precis:
    "<p>She hands Elizabeth in at a cloakroom, talks about markets, and fights with a nappy at home. Steven looks on as if it were happening to someone else.</p>",
  notes:
    "<p>Trials. She treats the child as a task, and is bad at it, for the first time in years.</p>",
  tags: [
    { tag: tag_jc, intensity: 3 },
    { tag: tag_elizabeth, intensity: 4 },
    { tag: tag_steven, intensity: 2 },
    { tag: tag_office },
    { tag: tag_rules, intensity: 4 },
    { tag: tag_home, intensity: -1 },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_york,
  title: "She doesn’t sign",
  precis:
    "<p>J.C. takes Elizabeth to a couple who want to adopt her. She has left already when she turns round and goes back.</p>",
  notes: "<p>Trials. She takes a decision that no rule of hers explains.</p>",
  importance: 3,
  tags: [
    { tag: tag_jc, intensity: 5, role: "turns round" },
    { tag: tag_elizabeth, intensity: 5 },
    { tag: tag_rules, intensity: 3 },
    { tag: tag_home, intensity: 1 },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_york,
  title: "Steven moves out",
  precis:
    "<p>Steven doesn’t want a child. They part kindly, and quickly, as they did everything.</p>",
  notes: "<p>Trials. What fell apart so easily was held together by work.</p>",
  tags: [
    { tag: tag_jc, intensity: 2 },
    { tag: tag_steven, intensity: 4, role: "leaves" },
    { tag: tag_elizabeth, intensity: 2 },
    { tag: tag_rules, intensity: 4 },
    { tag: tag_home, intensity: 0 },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_york,
  title: "Both at once",
  precis:
    "<p>She wins a great client. She also goes through one nanny after another, and takes Elizabeth to classes for babies who must get ahead. Ken answers the calls that she misses.</p>",
  notes: "<p>Trials. She tries to raise a child by the rules of the office.</p>",
  importance: 2,
  tags: [
    { tag: tag_jc, intensity: 4 },
    { tag: tag_elizabeth, intensity: 3 },
    { tag: tag_ken, intensity: 2, role: "rises" },
    { tag: tag_office },
    { tag: tag_rules, intensity: 5 },
    { tag: tag_home, intensity: -1 },
    { tag: tag_all },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_york,
  title: "A smaller client",
  precis:
    "<p>Ken has gone behind her back. She wants him off her team. Fritz gives him the client instead, and her a smaller one. He says that she has lost her edge.</p>",
  notes:
    "<p>Emptiness. She has done all that was asked, and sees what it was worth to them. She resigns.</p>",
  importance: 3,
  tags: [
    { tag: tag_jc, intensity: 5, role: "resigns" },
    { tag: tag_fritz, intensity: 4 },
    { tag: tag_ken, intensity: 4, role: "takes over" },
    { tag: tag_office, role: "left" },
    { tag: tag_rules, intensity: 1 },
    { tag: tag_home, intensity: -2 },
    { tag: tag_all, role: "turning point" },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_vermont,
  title: "A house from a picture",
  precis:
    "<p>J.C. buys a farmhouse in Vermont that she has only seen in an advertisement, and drives there with Elizabeth.</p>",
  notes: "<p>Yearning. She longs for a life of which she has only a picture.</p>",
  importance: 2,
  tags: [
    { tag: tag_jc, intensity: 3 },
    { tag: tag_elizabeth },
    { tag: tag_house, role: "introduced" },
    { tag: tag_rules, intensity: 0 },
    { tag: tag_home, intensity: 1 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_vermont,
  title: "The well is dry",
  precis:
    "<p>The roof leaks, the heating dies, and in the middle of winter there is no water. She screams at the man who tells her so, and faints in the snow.</p>",
  notes:
    "<p>Descent. Everything that she relied on fails, and last of all she does herself. The film makes us laugh at it.</p>",
  importance: 3,
  tags: [
    { tag: tag_jc, intensity: 5, role: "breaks down" },
    { tag: tag_house },
    { tag: tag_rules, intensity: -1 },
    { tag: tag_home, intensity: -4 },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_vermont,
  title: "On the vet’s table",
  precis:
    "<p>She wakes, takes Jeff for a doctor, and pours out her heart. Then she sees that his patients are animals.</p>",
  notes: "<p>Descent. She has said aloud how lonely she is, by mistake, to the right person.</p>",
  tags: [
    { tag: tag_jc, intensity: 4 },
    { tag: tag_jeff, intensity: 3, role: "introduced" },
    { tag: tag_home, intensity: -3 },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_vermont,
  title: "She wants to go back",
  precis:
    "<p>Nobody will buy the house. J.C. looks through advertisements for jobs in New York, and keeps out of Jeff’s way.</p>",
  notes: "<p>Yearning, for the wrong thing. She still thinks that this is an interruption.</p>",
  tags: [
    { tag: tag_jc, intensity: 2 },
    { tag: tag_jeff },
    { tag: tag_house },
    { tag: tag_rules, intensity: 2 },
    { tag: tag_home, intensity: -2 },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_vermont,
  title: "Baby food for grown-ups",
  precis:
    "<p>Visitors from the city buy all the baby food that she has cooked for Elizabeth. J.C. goes to a library and looks up the numbers.</p>",
  notes:
    "<p>Healing. What she can do and whom she does it for come together. The Tiger Lady is of use to Elizabeth’s mother.</p>",
  importance: 3,
  tags: [
    { tag: tag_jc, intensity: 4 },
    { tag: tag_elizabeth, intensity: 2 },
    { tag: tag_apples, role: "introduced" },
    { tag: tag_house },
    { tag: tag_rules, intensity: 1 },
    { tag: tag_home, intensity: 2 },
    { tag: tag_all },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_vermont,
  title: "Country Baby",
  precis:
    "<p>Orders come in faster than she can cook. Half the village works in her kitchen. At a dance Jeff asks her again, and she stays.</p>",
  notes: "<p>Healing. She works as hard as ever, and nobody has to be hidden away for it.</p>",
  importance: 2,
  tags: [
    { tag: tag_jc, intensity: 4 },
    { tag: tag_elizabeth },
    { tag: tag_jeff, intensity: 3 },
    { tag: tag_apples },
    { tag: tag_house },
    { tag: tag_rules, intensity: 0 },
    { tag: tag_home, intensity: 4 },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_choice,
  title: "Fritz is on the phone",
  precis:
    "<p>The great client of old wants to buy Country Baby. J.C. puts on her suit and goes to New York.</p>",
  notes: "<p>Union, as a test. All that she once wanted is on the table.</p>",
  importance: 2,
  tags: [
    { tag: tag_jc, intensity: 3 },
    { tag: tag_fritz, intensity: 3, role: "asks" },
    { tag: tag_ken },
    { tag: tag_apples },
    { tag: tag_rules, intensity: 4 },
    { tag: tag_home, intensity: 2 },
    { tag: tag_all },
  ],
};

const scene_s15: Scene = {
  chapter: chapter_choice,
  title: "No, thank you",
  precis:
    "<p>They offer her millions, a flat and a high position. She goes out to be glad about it, comes back, and says no. She can do it herself, and be home when Elizabeth is awake.</p>",
  notes:
    "<p>Union. She refuses the terms and not the work. She says what success is, and in their own language.</p>",
  importance: 3,
  tags: [
    { tag: tag_jc, intensity: 5, role: "decides" },
    { tag: tag_fritz, intensity: 2 },
    { tag: tag_ken },
    { tag: tag_office },
    { tag: tag_apples },
    { tag: tag_rules, intensity: -3, role: "payoff" },
    { tag: tag_home, intensity: 5 },
    { tag: tag_all, role: "payoff" },
  ],
};

const scene_s16: Scene = {
  chapter: chapter_choice,
  title: "Home before dark",
  precis: "<p>J.C. comes home to Jeff and Elizabeth, and sits down with the child on her lap.</p>",
  notes: "<p>Union. The film ends quietly, in a chair, and not in an office.</p>",
  importance: 2,
  tags: [
    { tag: tag_jc, intensity: 3 },
    { tag: tag_elizabeth, intensity: 4 },
    { tag: tag_jeff, intensity: 2 },
    { tag: tag_house },
    { tag: tag_rules, intensity: -3 },
    { tag: tag_home, intensity: 5, role: "payoff" },
  ],
};

export const story: Story = {
  format: 1,
  title: "Baby Boom",
  synopsis:
    "<p>A consultant who has given everything to her career inherits a baby. She tries to have both, loses the promotion she has worked for, and flees to a broken farmhouse. There she makes something of her own, and must say what success is when the old one comes back with an offer.</p>",
  chapters: [chapter_york, chapter_vermont, chapter_choice],
  tags: [
    tag_jc,
    tag_elizabeth,
    tag_steven,
    tag_fritz,
    tag_ken,
    tag_jeff,
    tag_office,
    tag_house,
    tag_apples,
    tag_rules,
    tag_home,
    tag_all,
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
  ],
  notes:
    "<p>This is one reading of the film from 1987, in words of its own.</p><p>The notes of each scene say which of Maureen Murdock’s stages it stands for. The film wasn’t made from them, and Murdock’s book came three years later. So the stages are found in it afterwards. Separation and New values are over before it begins, and only show in how J.C. lives. Yearning and Descent come close together.</p><p>In Intensity, “Success by their rules” falls below zero, and “At home with herself” rises.</p>",
  guide: "heroines-journey",
};
