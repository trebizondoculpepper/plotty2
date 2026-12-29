// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vite-plus/test";
import {
  dropScreens,
  keepScreen,
  keepTabScreen,
  readScreen,
  readTabScreen,
  type Screen,
} from "./screens.ts";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

const WHEEL: Screen = { view: "wheel", tag: null };
const TEXT: Screen = { view: "text", tag: "tmara" };

test("each copy has a screen of its own, and the tab has one too", () => {
  expect(readScreen("one")).toBeNull();
  expect(readTabScreen()).toBeNull();
  keepScreen("one", WHEEL);
  keepScreen("two", TEXT);
  expect(readScreen("one")).toEqual(WHEEL);
  expect(readScreen("two")).toEqual(TEXT);
  keepScreen("one", TEXT);
  expect(readScreen("one")).toEqual(TEXT);
  expect(readTabScreen()).toBeNull();
  keepTabScreen(WHEEL);
  expect(readTabScreen()).toEqual(WHEEL);
  dropScreens();
  expect([readScreen("one"), readScreen("two"), readTabScreen()]).toEqual([null, null, null]);
});

test("only the eight that changed last stay", () => {
  for (let i = 1; i <= 8; i += 1) keepScreen(`c${i}`, WHEEL);
  keepScreen("c1", TEXT);
  keepScreen("c9", WHEEL);
  expect(readScreen("c1")).toEqual(TEXT);
  expect(readScreen("c2")).toBeNull();
  expect(readScreen("c3")).toEqual(WHEEL);
});

test("nonsense counts as nothing, and what is right beside it still counts", () => {
  for (const nonsense of ["{", "null", "7", '{"one":1}', '[1,null,["one"],["one",{"view":3}]]']) {
    localStorage.setItem("plotty.screens", nonsense);
    sessionStorage.setItem("plotty.tab-screen", nonsense);
    expect(readScreen("one")).toBeNull();
    expect(readTabScreen()).toBeNull();
  }
  localStorage.setItem("plotty.screens", '[5,["one",{"view":"text","tag":4}]]');
  expect(readScreen("one")).toEqual({ view: "text", tag: null });
});

test("a browser that refuses does no harm", () => {
  const refuse = () => {
    throw new DOMException("No", "QuotaExceededError");
  };
  for (const name of ["getItem", "setItem", "removeItem"] as const) {
    vi.spyOn(Storage.prototype, name).mockImplementation(refuse);
  }
  keepScreen("one", WHEEL);
  keepTabScreen(WHEEL);
  dropScreens();
  expect([readScreen("one"), readTabScreen()]).toEqual([null, null]);
});
