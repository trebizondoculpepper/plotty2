import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** An empty repository for a test. */
export function testFolder() {
  const folder = mkdtempSync(join(tmpdir(), "plotty-ci-"));

  function git(...args: string[]): string {
    const who = ["-c", "user.name=Test", "-c", "user.email=test@example.com"];
    // Without the settings of this computer, such as signing or hooks.
    const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
    for (const name of ["GIT_DIR", "GIT_INDEX_FILE", "GIT_WORK_TREE"])
      Reflect.deleteProperty(env, name);
    return execFileSync("git", [...who, ...args], { cwd: folder, encoding: "utf8", env }).trim();
  }

  function commit(message: string): string {
    git("commit", "--all", "--allow-empty", "--quiet", "--message", message);
    return git("rev-parse", "HEAD");
  }

  git("init", "--quiet", "--initial-branch=main");
  return { folder, git, commit, remove: () => rmSync(folder, { recursive: true }) };
}
