/** The first name that fits, since most browsers also claim to be the ones further down. */
const BROWSERS: readonly (readonly [name: string, version: RegExp])[] = [
  ["Edge", /\bEdg(?:A|iOS)?\/(\d+(?:\.\d+)?)/],
  ["Opera", /\bOPR\/(\d+(?:\.\d+)?)/],
  ["Samsung Internet", /\bSamsungBrowser\/(\d+(?:\.\d+)?)/],
  ["Firefox", /\b(?:Firefox|FxiOS)\/(\d+(?:\.\d+)?)/],
  ["Chrome", /\b(?:Headless)?(?:Chrome|CriOS)\/(\d+(?:\.\d+)?)/],
  ["Safari", /\bVersion\/(\d+(?:\.\d+)?).*\bSafari\//],
];

const SYSTEMS: readonly (readonly [name: string, sign: RegExp])[] = [
  ["Windows", /\bWindows\b/],
  ["Android", /\bAndroid\b/],
  ["iOS", /\b(?:iPhone|iPad|iPod)\b/],
  ["ChromeOS", /\bCrOS\b/],
  ["macOS", /\bMac OS X\b/],
  ["Linux", /\bLinux\b/],
];

interface Device {
  readonly browser?: { readonly name: string; readonly version: string };
  readonly os?: { readonly name: string };
}

/**
 * Which browser and which kind of system it is, and no more. What a browser says about itself also
 * has the model of a phone and other details, so that line is never sent. Unknown ones are left out.
 */
export function deviceOf(agent: string): Device {
  const browser = BROWSERS.flatMap(([name, sign]) => {
    const version = sign.exec(agent)?.[1];
    return version === undefined ? [] : [{ name, version }];
  })[0];
  const system = SYSTEMS.find(([, sign]) => sign.test(agent));
  return { ...(browser && { browser }), ...(system && { os: { name: system[0] } }) };
}
