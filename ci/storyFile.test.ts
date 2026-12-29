// @vitest-environment jsdom
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import * as fc from "fast-check";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { newStory } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { anyEdit } from "../src/testing/edits.ts";

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "plotty-files-"));
  const types = resolve("src/storage/storyFile.ts");
  const compilerOptions = {
    strict: true,
    noEmit: true,
    noUnusedLocals: true,
    target: "es2023",
    module: "esnext",
    moduleResolution: "bundler",
    allowImportingTsExtensions: true,
    types: [],
    paths: { plotty: [types] },
  };
  writeFileSync(join(folder, "tsconfig.json"), JSON.stringify({ compilerOptions }));
});
afterEach(() => rmSync(folder, { recursive: true }));

/** What TypeScript has to say about the files in the folder. */
function problems(): string {
  try {
    return execFileSync(resolve("node_modules/.bin/tsc"), ["--project", folder], {
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    if (error instanceof Error && "stdout" in error) return String(error.stdout);
    throw error;
  }
}

test("TypeScript accepts the file of every story", { timeout: 20_000 }, async () => {
  const stories = await fc.sample(fc.array(anyEdit, { minLength: 1, maxLength: 80, size: "max" }), {
    numRuns: 60,
  });
  stories.forEach((edits, i) => {
    const story = edits.reduce((now, { run }) => run(now), newStory());
    writeFileSync(join(folder, `${i}.story.ts`), writeStory(story));
  });
  expect(problems()).toBe("");
});

test("TypeScript accepts the example in the specification, and finds a mistake in it", () => {
  const page = readFileSync("doc/spec/story-file.md", "utf8");
  const example = /```ts\n(import type [^]*?)```/.exec(page)?.[1] ?? "";
  writeFileSync(join(folder, "right.story.ts"), example);
  expect(problems()).toBe("");
  writeFileSync(join(folder, "wrong.story.ts"), example.replaceAll("tag: tag_k1", "tag: tag_x9"));
  expect(problems()).toContain("Cannot find name 'tag_x9'");
});
