import type { GuideId } from "./model/guide.ts";

/** One stage of a guide. */
export interface Stage {
  readonly name: string;
  /** In one sentence, what happens in it. */
  readonly hint: string;
  /** What it does for the story as a whole. */
  readonly purpose: string;
  /** The stage in a story that many people know. */
  readonly example?: string;
  /** A page elsewhere about this stage, at the right place. */
  readonly link?: string;
}

/** A way to look at the shape of a story. It only reminds the author of it. */
export interface Guide {
  readonly name: string;
  readonly purpose: string;
  /** Who thought of it, and from what. */
  readonly background: string;
  /** Whose pages the links of the stages go to. */
  readonly source: string;
  /** Clockwise from the top of the wheel. */
  readonly stages: readonly Stage[];
}

const CIRCLE = "https://reedsy.com/blog/guide/story-structure/dan-harmon-story-circle/";
const JOURNEY = "https://reedsy.com/blog/guide/story-structure/heros-journey/";

export const GUIDES: Readonly<Record<GuideId, Guide>> = {
  "story-circle": {
    name: "Dan Harmon’s Story Circle",
    purpose:
      "Follows someone who wants something, leaves what they know to get it, pays for it, and comes home changed.",
    background:
      "Dan Harmon, who writes for television, drew it from Joseph Campbell’s hero’s journey. The top half is the familiar world and the bottom half the unfamiliar one.",
    source: "Reedsy",
    stages: [
      {
        name: "You",
        hint: "Someone is in a place that they know.",
        purpose:
          "It shows who the story is about and what is normal for them, so that a reader can tell later what has changed. Often they are comfortable there, but not whole.",
        link: `${CIRCLE}#1__a_character_is_in_a_zone_of_comfort`,
      },
      {
        name: "Need",
        hint: "Something is missing, or they want something.",
        purpose:
          "It gives the story its direction. What they want and what they need can be two things, and the difference often carries the ending.",
        link: `${CIRCLE}#2__but_they_want_something`,
      },
      {
        name: "Go",
        hint: "They cross into a situation that is new to them.",
        purpose:
          "Here the story leaves the familiar half of the circle. It is stronger when they choose to go, or can’t easily turn round.",
        link: `${CIRCLE}#3__they_enter_an_unfamiliar_situation`,
      },
      {
        name: "Search",
        hint: "They try, fail and adapt.",
        purpose:
          "What worked at home no longer does. Each attempt takes something away from them that they were used to, or teaches them something.",
        link: `${CIRCLE}#4__adapt_to_it`,
      },
      {
        name: "Find",
        hint: "They get what they wanted.",
        purpose:
          "It stands opposite the beginning, at the bottom of the circle. What they find may turn out to be something other than they expected.",
        link: `${CIRCLE}#5__get_what_they_wanted`,
      },
      {
        name: "Take",
        hint: "They pay a heavy price for it.",
        purpose:
          "Getting it has a cost, which shows how much it is worth to them. Without a price, the change that follows is hard to believe.",
        link: `${CIRCLE}#6__pay_a_heavy_price_for_it`,
      },
      {
        name: "Return",
        hint: "They go back to where they began.",
        purpose:
          "It mirrors the moment when they left. They bring back what they found, and the familiar world tests whether it holds.",
        link: `${CIRCLE}#7__then_return_to_their_familiar_situation`,
      },
      {
        name: "Change",
        hint: "They are no longer who they were.",
        purpose:
          "It answers the first stage. The place may be the same, and what they do in it now shows the difference.",
        link: `${CIRCLE}#8__having_changed`,
      },
    ],
  },
  "heros-journey": {
    name: "Christopher Vogler’s Hero’s Journey",
    purpose:
      "Follows a hero who departs from everyday life, is tested in an unfamiliar world, and returns with something of worth.",
    background:
      "In 1949 Joseph Campbell described a pattern that he found in myths from all over the world, the monomyth, in seventeen stages. Christopher Vogler made these twelve from it for people who write films. The examples are one reading of the film Shrek. A story needn’t have every stage, or one scene for each.",
    source: "Reedsy",
    stages: [
      {
        name: "Ordinary World",
        hint: "Everyday life, before anything happens.",
        purpose:
          "It shows what the hero stands to lose or to leave behind, and what is missing from it.",
        example:
          "Shrek lives alone in his swamp and frightens visitors away. He says that this is what he wants.",
        link: `${JOURNEY}#1__ordinary_world`,
      },
      {
        name: "Call to Adventure",
        hint: "Something asks the hero to leave it.",
        purpose: "It disturbs what was settled, and sets the question that the story will answer.",
        example:
          "Fairy-tale creatures who were driven from their homes fill the swamp. To be rid of them, he must go to Lord Farquaad.",
        link: `${JOURNEY}#2__call_to_adventure`,
      },
      {
        name: "Refusal of the Call",
        hint: "The hero hesitates, or says no.",
        purpose: "The doubt shows what is at risk. It can be a scene of its own or a single line.",
        example:
          "This stage is combined with the call. Shrek wants no adventure and no company. He goes only to get his quiet life back.",
        link: `${JOURNEY}#3__refusal_of_the_call`,
      },
      {
        name: "Meeting the Mentor",
        hint: "Someone gives advice, a gift or courage.",
        purpose:
          "The hero gets what they need to set out. It needn’t be a wise old person, or a person at all.",
        example:
          "The film has no clear mentor. In one reading it is Donkey, who knows the way, and later tells Shrek the truth about himself.",
        link: `${JOURNEY}#4__meeting_the_mentor`,
      },
      {
        name: "Crossing the Threshold",
        hint: "The hero commits, and enters an unfamiliar world.",
        purpose:
          "From here on there is no easy way back. It closes the part of the story called departure.",
        example:
          "In Duloc, Shrek makes a bargain with Farquaad: he will fetch Princess Fiona, and get his swamp back for it.",
        link: `${JOURNEY}#5__crossing_the_first_threshold`,
      },
      {
        name: "Tests, Allies, Enemies",
        hint: "The hero learns who helps and what the rules are.",
        purpose: "Smaller trials prepare for the great one, and show whom the hero can trust.",
        example:
          "On the way, Donkey keeps asking what lies under Shrek’s layers, and won’t be sent home. An ally is made against Shrek’s will.",
        link: `${JOURNEY}#6__tests__allies__enemies`,
      },
      {
        name: "Approach to the Cave",
        hint: "The hero prepares for the greatest danger.",
        purpose: "The story slows down before the worst. Plans are made, and fears are named.",
        example: "Shrek leads Donkey over the shaking bridge to the dragon’s castle.",
        link: `${JOURNEY}#7__approach_to_the_inmost_cave`,
      },
      {
        name: "Ordeal",
        hint: "The hero faces what they fear most.",
        purpose:
          "It is a kind of death: the hero could lose everything, and something in them does end.",
        example:
          "They meet the dragon and flee with Fiona. It is the greatest danger to his life. What he fears most, to be rejected, comes later.",
        link: `${JOURNEY}#8__ordeal`,
      },
      {
        name: "Reward",
        hint: "The hero wins something by surviving it.",
        purpose:
          "There is a moment to breathe, and to see what was won. It may not be what the hero came for.",
        example:
          "Fiona is free, so Shrek has what he needs for his bargain. On the way back the two grow close, which is worth more.",
        link: `${JOURNEY}#9__reward__seizing_the_sword_`,
      },
      {
        name: "The Road Back",
        hint: "It is hard to go home.",
        purpose:
          "What the hero did has consequences. They must choose between going on and giving up.",
        example:
          "He overhears half of a talk and thinks that Fiona finds him ugly. He gives her to Farquaad and gets his swamp back, empty and quiet.",
        link: `${JOURNEY}#10__the_road_back`,
      },
      {
        name: "Resurrection",
        hint: "A last test shows that the hero has changed.",
        purpose: "It asks for the opposite of what the hero would have done at the start.",
        example:
          "He walks into a wedding full of people and says that he loves Fiona, though they may laugh at him.",
        link: `${JOURNEY}#11__resurrection`,
      },
      {
        name: "Return with the Elixir",
        hint: "The hero brings something back that helps others.",
        purpose: "It shows what the journey was for, and who is better for it.",
        example:
          "He goes home to the swamp with Fiona, and with friends around him. He chose to be alone, and now he chooses company.",
        link: `${JOURNEY}#12__return_with_the_elixir`,
      },
    ],
  },
};
