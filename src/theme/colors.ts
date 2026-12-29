import type { Color } from "../model/story.ts";

type Channels = readonly [red: number, green: number, blue: number];

/** A colour from its hue in degrees, and its saturation and lightness in percent. */
export function hsl(hue: number, saturation: number, lightness: number): Color {
  const light = lightness / 100;
  const reach = (saturation / 100) * Math.min(light, 1 - light);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return 255 * (light - reach * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return fromChannels([channel(0), channel(8), channel(4)]);
}

/** The border of a scene that has a colour of its own. */
export function borderOf(color: Color): Color {
  const [red, green, blue] = channelsOf(color);
  return fromChannels([red * 0.7, green * 0.7, blue * 0.7]);
}

/** How well two colours can be told apart: from 1, not at all, to 21. */
export function contrast(a: Color, b: Color): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((one, other) => other - one);
  return (light + 0.05) / (dark + 0.05);
}

/** Black or white, whichever can be read better on a colour that an author chose. */
export function textOn(background: Color): Color {
  const [black, white] = ["#000000", "#ffffff"] as const;
  return contrast(black, background) >= contrast(white, background) ? black : white;
}

/** The colour itself, or the first darker shade of it that shows as a line or a dot. */
export function lineOn(background: Color, color: Color): Color {
  const channels = channelsOf(color);
  for (let share = 100; share > 0; share--) {
    // The same share of every channel keeps the hue.
    const [red, green, blue] = channels.map((channel) => (channel * share) / 100);
    const shade = fromChannels([red, green, blue]);
    if (contrast(shade, background) >= 3) return shade;
  }
  return "#000000";
}

function channelsOf(color: Color): Channels {
  const number = Number.parseInt(color.slice(1), 16);
  return [number >> 16, (number >> 8) & 255, number & 255];
}

function fromChannels(channels: Channels): Color {
  return `#${channels.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
}

function luminance(color: Color): number {
  const [red, green, blue] = channelsOf(color).map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
