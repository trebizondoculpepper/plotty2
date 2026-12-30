import { expect, test } from "vite-plus/test";
import { deviceOf } from "./device.ts";

const WEBKIT = "AppleWebKit/537.36 (KHTML, like Gecko)";

test.each([
  [
    `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${WEBKIT} Chrome/143.0.0.0 Safari/537.36 Edg/143.0.1.2`,
    { browser: { name: "Edge", version: "143.0" }, os: { name: "Windows" } },
  ],
  [
    `Mozilla/5.0 (Linux; Android 16; Pixel 10) ${WEBKIT} Chrome/143.0.0.0 Mobile Safari/537.36`,
    { browser: { name: "Chrome", version: "143.0" }, os: { name: "Android" } },
  ],
  [
    "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1",
    { browser: { name: "Safari", version: "26.1" }, os: { name: "iOS" } },
  ],
  [
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:146.0) Gecko/20100101 Firefox/146.0",
    { browser: { name: "Firefox", version: "146.0" }, os: { name: "macOS" } },
  ],
  ["Something else", {}],
])("%s", (agent, device) => {
  expect(deviceOf(agent)).toEqual(device);
});
