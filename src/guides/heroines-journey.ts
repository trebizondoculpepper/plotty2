import type { Guide } from "./guide.ts";

/** Straight to a sentence, on a page without places to go to. */
const JOURNEY = "https://maureenmurdock.com/articles-the-heroines-journey/#:~:text=";

export const HEROINES_JOURNEY: Guide = {
  name: "Maureen Murdock’s Heroine’s Journey",
  purpose:
    "Follows someone who succeeds by the values of others, finds that it isn’t enough, and turns inward to become whole.",
  background:
    "Maureen Murdock, a student of Joseph Campbell’s work, wrote it in 1990 in answer to his hero’s journey. These are the stages of her own account from 2016, in Plotty’s words and in one reading of them. By feminine and masculine she means two sides of a person, so it isn’t only for women. The examples are one small story, written for Plotty.",
  source: "Maureen Murdock’s site",
  stages: [
    {
      name: "Separation",
      hint: "She turns away from where she comes from.",
      purpose:
        "Murdock calls it the separation from the feminine. What she rejects seems weak or small to her. It is a part of herself, and she will miss it later.",
      example:
        "Mara grew up over her mother’s bakery, where half the street came to talk. She wants to be nothing like that.",
      link: `${JOURNEY}begins%20with%20an%20Initial%20Separation`,
    },
    {
      name: "New values",
      hint: "She takes on the values of those with power.",
      purpose:
        "Murdock calls it the identification with the masculine. Someone’s approval becomes the measure of her worth, often that of a father or a mentor.",
      example:
        "At a property firm she learns to be quick, hard and never sentimental, as the man who hired her is.",
      link: `${JOURNEY}Athena%20symbolizes%20the%20second%20stage`,
    },
    {
      name: "Trials",
      hint: "She proves herself by the rules of others.",
      purpose:
        "On the road of trials she gains real skill and strength. Inside, she also fights what she was told about herself.",
      example: "She closes deals that nobody else could, and stops going home on Sundays.",
      link: `${JOURNEY}the%20Road%20of%20Trials%20where%20the%20focus`,
    },
    {
      name: "Emptiness",
      hint: "She has what she wanted, and it feels empty.",
      purpose:
        "Murdock calls it spiritual aridity. Outward success brings the question of who she has become for it. The story turns from winning to asking.",
      example:
        "She becomes director, the post that everyone wanted. Her first task is to clear the street with the bakery in it.",
      link: `${JOURNEY}may%20experience%20a%20sense%20of%20Spiritual%20Aridity`,
    },
    {
      name: "Descent",
      hint: "A loss or a crisis makes her stop, and look within.",
      purpose:
        "From outside it can look as if nothing happens. It can’t be hurried, and what held her up until now no longer does.",
      example:
        "She can’t sign. She takes leave without a reason, and for weeks she answers no calls.",
      link: `${JOURNEY}faced%20with%20a%20Descent`,
    },
    {
      name: "Yearning",
      hint: "She longs for what she left behind.",
      purpose:
        "She reaches for the side of herself that she rejected at the start, and often for a mother or a friend. She sees now what it was worth.",
      example:
        "One morning at five she stands in the bakery and asks her mother to show her the dough again.",
      link: `${JOURNEY}There%20is%20an%20Urgent%20Yearning`,
    },
    {
      name: "Healing",
      hint: "She sorts what harmed her from what she can keep.",
      purpose:
        "Murdock calls it healing the wounded masculine. The strength she gained was never the enemy, only that it ruled alone.",
      example:
        "She sees that her hardness hurt her, and that her skill with contracts didn’t. She reads the plans for the street once more.",
      link: `${JOURNEY}involves%20Healing%20the%20Unrelated`,
    },
    {
      name: "Union",
      hint: "Both sides of her work together.",
      purpose:
        "Murdock calls it a sacred marriage, of the two sides within one person. She doesn’t go back to who she was. She can do now what neither side could alone.",
      example:
        "She gives up the post, and wins a lease for the whole street with all that the firm taught her.",
      link: `${JOURNEY}the%20Sacred%20Marriage%20of%20the`,
    },
  ],
};
