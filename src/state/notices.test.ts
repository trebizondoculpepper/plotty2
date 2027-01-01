import { describe, expect, test } from "vite-plus/test";
import { close, hear, settle, shown, stillTrue, tell, type News, type Notices } from "./notices.ts";

const notice = (about: string, more: Partial<News> = {}): News => ({
  ...{ kind: "notice", about, title: `About ${about}` },
  ...more,
});
const all = (...news: readonly News[]) => news.reduce<Notices>(tell, []);
const about = (notices: Notices) => notices.map((each) => each.about);

describe("what is told near the bottom", () => {
  test("two show, errors first, and the others wait for their turn", () => {
    const four = all(notice("a"), notice("b"), notice("c", { kind: "error" }), notice("d"));
    expect(about(shown(four))).toEqual(["c", "a"]);
    const [error] = shown(four);
    expect(about(shown(close(four, error.key)))).toEqual(["a", "b"]);
  });

  test("the same again renews the one that is there", () => {
    const [first, second] = [
      all(notice("a"), notice("b")),
      all(notice("a"), notice("b"), notice("a")),
    ];
    expect(second.map(({ key }) => key)).toEqual(first.map(({ key }) => key));
    expect(second.map(({ times }) => times)).toEqual([2, 1]);
    // It is an answer to what the author did again.
    const heard = hear(first, first[0].key);
    expect(heard.map(({ isHeard }) => isHeard)).toEqual([true, false]);
    expect(tell(heard, notice("a"))[0].isHeard).toBe(false);
  });

  test("other news of the same thing takes its place, also when it works by now", () => {
    const failed = all(notice("save", { kind: "error" }), notice("b"));
    const saved = tell(failed, notice("save", { title: "Saved" }));
    expect(about(saved)).toEqual(["save", "b"]);
    expect(saved[0].key).not.toBe(failed[0].key);
    expect(about(settle(failed, "save"))).toEqual(["b"]);
    expect(settle(failed, "open")).toBe(failed);
  });

  test("what is about the story goes with Undo and with another story", () => {
    const story = {};
    const both = all(notice("a", { at: { story, turns: 1 } }), notice("b"));
    expect(stillTrue(both, { story, turns: 1 })).toBe(both);
    expect(about(stillTrue(both, { story, turns: 2 }))).toEqual(["b"]);
    expect(about(stillTrue(both, { story: {}, turns: 1 }))).toEqual(["b"]);
    const whole = all(notice("a", { at: { story } }));
    expect(stillTrue(whole, { story, turns: 2 })).toBe(whole);
    expect(stillTrue(whole, { story: {}, turns: 2 })).toEqual([]);
  });
});
