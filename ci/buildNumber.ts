import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/**
 * The last part of the version: 1 for the commit that set the first two parts in package.json,
 * and higher for everything built on it. The same commit always has the same number. The folder
 * needs its whole history.
 */
export function buildNumber(folder: string, commit: string): number {
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: folder, encoding: "utf8", stdio: "pipe" }).trim();
  // Two spaces: the version of the app, and not that of a tool further inside the file.
  const start = git("log", "-1", "--format=%H", '-G^  "version":', commit, "--", "package.json");
  if (start === "") throw new Error("No commit sets the version in package.json");
  return Number(git("rev-list", "--count", `${start}..${commit}`)) + 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(buildNumber(".", "HEAD"));
}
