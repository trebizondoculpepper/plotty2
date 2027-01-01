import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_all: Chapter = { title: "Chapter 1" };

const tag_harry: Tag = {
  name: "Harry Burns",
  type: "character",
  description:
    "<p>He expects the worst and says so. He reads the last page of a book first, in case he dies before the end.</p>",
  color: "#9abdef",
  icon: "📖",
};

const tag_sally: Tag = {
  name: "Sally Albright",
  type: "character",
  description:
    "<p>A journalist who likes things in order, and exactly as she wants them. She is sure that she is fine.</p>",
  color: "#ef9acb",
  icon: "🥗",
};

const tag_jess: Tag = {
  name: "Jess",
  type: "character",
  description: "<p>Harry’s best friend, who writes for magazines.</p>",
  color: "#9aef9a",
  icon: "✍️",
};

const tag_marie: Tag = {
  name: "Marie",
  type: "character",
  description: "<p>Sally’s best friend, who knows a good sentence when she reads one.</p>",
  color: "#efd59a",
  icon: "💬",
};

const tag_orders: Tag = {
  name: "Sally’s orders",
  type: "thing",
  description:
    "<p>How Sally orders food: nothing as it stands on the menu, and the sauce on the side. In Intensity, what that is to Harry. Below zero it gets on his nerves.</p>",
};

const tag_friends: Tag = {
  name: "Just friends",
  type: "theme",
  description:
    "<p>Harry says that a man and a woman can’t, and Sally says that they can. In Intensity, how well the friendship does. Below zero there is none.</p>",
};

const tag_new_year: Tag = {
  name: "New Year’s Eve",
  type: "event",
  description: "<p>The night on which nobody wants to be alone. It comes twice.</p>",
};

const scene_s01: Scene = {
  chapter: chapter_all,
  title: "Two Lives",
  precis:
    "<p>In 1977 two graduates share a car from Chicago to New York, and nothing else. Harry has made up his mind that life ends badly. Sally has made up hers that it can be arranged.</p>",
  notes:
    "<p><b>In the film:</b> Harry is going out with Sally’s friend Amanda, which is how he comes to be in the car. The drive takes about 18 hours, and they don’t know each other.</p><p><b>As structure:</b> Setup. Each has a theory about love and is wrong in their own way: he thinks that he sees through it, and she thinks that she has it under control. The story will take both theories apart.</p>",
  importance: 2,
  tags: [
    { tag: tag_harry, intensity: 3, role: "introduced" },
    { tag: tag_sally, intensity: 3, role: "introduced" },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_all,
  title: "They Meet",
  precis:
    "<p>They argue all the way. At a roadside café Sally takes her order apart and puts it together again, while Harry looks on. He tells her that men and women can’t be friends, and in New York they part without regret.</p>",
  notes:
    "<p><b>In the film:</b> Sally wants a salad with the dressing on the side, and then pie with a whole set of conditions about what goes on it, and where. Harry also lets her know that she is attractive, although he is with her friend. She doesn’t take it well.</p><p><b>As structure:</b> Setup, with the clash. The order is a joke here, and it shows the difference between them in a minute: she says exactly what she wants, and he finds that exhausting. Remember it. It looks like something that stands in the way.</p>",
  importance: 3,
  tags: [
    { tag: tag_harry, intensity: 4 },
    { tag: tag_sally, intensity: 4 },
    { tag: tag_orders, intensity: -2, role: "setup: it exasperates him" },
    { tag: tag_friends, intensity: -3, role: "setup: he says no" },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_all,
  title: "Thrown Together",
  precis:
    "<p>Five years later they are on the same plane, each with somebody else, and part again. Five years after that they meet in a bookshop. Helen has left Harry, and Sally has broken up with Joe. This time they talk, and decide to be friends.</p>",
  notes:
    "<p><b>In the film:</b> On the plane he knows her again by the way she orders. In the bookshop Marie is with Sally, and leaves the two of them alone.</p><p><b>As structure:</b> Setup ends with a decision. Chance brings them together twice, but it is no longer chance that they stay. Both are single now, and a friendship is what each can bear. It also breaks Harry’s own rule, so the question of the story is open.</p>",
  importance: 2,
  tags: [
    { tag: tag_harry, intensity: 3, role: "left by Helen" },
    { tag: tag_sally, intensity: 3, role: "parted from Joe" },
    { tag: tag_marie, intensity: 1, role: "introduced" },
    { tag: tag_orders, intensity: -1, role: "he knows her by it" },
    { tag: tag_friends, intensity: 2, role: "they try it" },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_all,
  title: "Growing Closer",
  precis:
    "<p>They talk on the phone every night, watch the same old film from two beds, and tell each other about their bad dates. On New Year’s Eve they dance, and at midnight both notice something that they don’t mention.</p>",
  notes:
    "<p><b>In the film:</b> They buy a Christmas tree together and carry it home. Harry can imitate how Sally orders by now, with everything on the side. They promise to be each other’s company next New Year’s Eve, if both are still alone.</p><p><b>As structure:</b> Confrontation begins, although it looks like peace. What was strange about the other has become a joke that only the two of them share. From here on they have something to lose, and that is what keeps them quiet.</p>",
  importance: 2,
  tags: [
    { tag: tag_harry, intensity: 3 },
    { tag: tag_sally, intensity: 3 },
    { tag: tag_orders, intensity: 2, role: "a joke between them" },
    { tag: tag_friends, intensity: 5, role: "it works" },
    { tag: tag_new_year, intensity: 3, role: "setup: a dance and a promise" },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_all,
  title: "Crossed Wires",
  precis:
    "<p>Each brings the other a best friend to fall in love with: Jess for Sally, and Marie for Harry. Over dinner Marie quotes a line that Jess once wrote. The two of them leave in one taxi, and Harry and Sally stay behind on the pavement.</p>",
  notes:
    "<p><b>In the film:</b> Neither of the planned couples has anything to say to each other. Jess has never been quoted before, and that settles it. He and Marie soon live together.</p><p><b>As structure:</b> Confrontation, as a comic mirror. Jess and Marie need one evening for what the other two don’t manage in years, because they say at once what they like. One can also read it as a hint at who else belongs together. Harry and Sally don’t remark on it.</p>",
  importance: 2,
  tags: [
    { tag: tag_jess, intensity: 5, role: "meant for Sally" },
    { tag: tag_marie, intensity: 5, role: "meant for Harry" },
    { tag: tag_harry, intensity: 2, role: "matchmaker" },
    { tag: tag_sally, intensity: 2, role: "matchmaker" },
    { tag: tag_friends, intensity: 4 },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_all,
  title: "Bad Timing",
  precis:
    "<p>Sally hears that Joe is going to marry, and calls Harry in tears. He comes to comfort her, and they spend the night together. In the morning he can’t get away fast enough, and by the evening both call it a mistake.</p>",
  notes:
    "<p><b>In the film:</b> Before they have talked to each other, each of them phones a friend: Harry calls Jess, and Sally calls Marie. At dinner the two who could always talk eat their salads in silence.</p><p><b>As structure:</b> Confrontation, at its turning point. They are closer than ever, and for the wrong reason: she is grieving and he is frightened. The morning was the moment to be honest. Both tell the truth, but not to each other.</p>",
  importance: 3,
  tags: [
    { tag: tag_harry, intensity: 4, role: "runs away" },
    { tag: tag_sally, intensity: 5, role: "hurt" },
    { tag: tag_jess, intensity: 2, role: "hears it first" },
    { tag: tag_marie, intensity: 2, role: "hears it first" },
    { tag: tag_friends, intensity: -2, role: "turning point" },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_all,
  title: "They Part",
  precis:
    "<p>Three weeks later Jess and Marie marry. Harry and Sally quarrel at the reception, and she slaps him. Before Christmas he leaves one message after another, and she carries her tree home alone. She won’t be somebody’s second best.</p>",
  notes:
    "<p><b>In the film:</b> Harry wants to go on as if the night had meant nothing, and that is what hurts Sally. When she does pick up the phone, he only offers to keep their promise for New Year’s Eve.</p><p><b>As structure:</b> Confrontation ends at the lowest point. The tree that they carried together is now too heavy for one, so the same picture shows what is missing. He apologises for everything, and still doesn’t say what matters. Each day apart makes plainer that it wasn’t just a friendship.</p>",
  importance: 2,
  tags: [
    { tag: tag_harry, intensity: 3, role: "apologises" },
    { tag: tag_sally, intensity: 5, role: "says no" },
    { tag: tag_jess, intensity: 3, role: "marries Marie" },
    { tag: tag_marie, intensity: 3, role: "marries Jess" },
    { tag: tag_friends, intensity: -5, role: "it is over" },
    { tag: tag_new_year, intensity: 1, role: "the promise is turned down" },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_all,
  title: "Love Is Chosen",
  precis:
    "<p>On New Year’s Eve Harry walks through the city alone, until he understands and begins to run. He finds Sally as she is about to leave the party. He tells her that he loves her, and lists why: all the small things that used to be too much, down to how long she takes to order a sandwich.</p>",
  notes:
    "<p><b>In the film:</b> He sets out from the arch where they said goodbye after the drive. She tells him that she hates him, and kisses him. Between the scenes old couples have told how they met. The last couple is Harry and Sally, who married three months later and had the sauce for the wedding cake on the side.</p><p><b>As structure:</b> Resolution. The sandwich is the order from They Meet once more. Nothing about the habit has changed, and everything about how he sees it: what wore him out is now what he wouldn’t be without. Only somebody who has paid attention for years could make that list, so the joke has become the proof. It is a choice and no accident, and this time he says it to her.</p>",
  importance: 3,
  tags: [
    { tag: tag_harry, intensity: 5, role: "tells the truth" },
    { tag: tag_sally, intensity: 4, role: "decides" },
    { tag: tag_jess, intensity: 1 },
    { tag: tag_marie, intensity: 1 },
    { tag: tag_orders, intensity: 5, role: "payoff: a reason to love her" },
    { tag: tag_friends, intensity: 3, role: "friends, and more" },
    { tag: tag_new_year, intensity: 5, role: "payoff" },
  ],
};

export const story: Story = {
  format: 1,
  title: "When Harry Met Sally…",
  synopsis:
    "<p>Harry is sure that a man and a woman can’t be friends. Over twelve years he and Sally dislike each other, forget each other and become best friends. One night together nearly ends it, until he sees that what he found hardest to bear in her is what he loves.</p>",
  chapters: [chapter_all],
  tags: [tag_harry, tag_sally, tag_jess, tag_marie, tag_orders, tag_friends, tag_new_year],
  scenes: [scene_s01, scene_s02, scene_s03, scene_s04, scene_s05, scene_s06, scene_s07, scene_s08],
  notes:
    "<p>This is one reading of the film from 1989, which Nora Ephron wrote and Rob Reiner directed, in words of its own. It tells the ending.</p><p>Its eight scenes are the eight beats of the genre Romantic Comedy, so that one can look at both side by side. They keep the order of the film, but not its proportions: Thrown Together covers ten years, and Bad Timing a day and a night. Each note keeps apart what happens in the film and what the scene does in the structure.</p><p>Follow “Sally’s orders” in Intensity. The habit is the same from the first café to the last night, and only what it means to Harry changes. A running joke can carry a love story in this way, if it returns when it matters.</p>",
  guide: "three-acts",
};
