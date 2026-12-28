/** The version to show: major and minor from package.json, then the number of the build. */
export function versionOf(packageVersion: string, buildNumber: string): string {
  const [major, minor] = packageVersion.split(".");
  return `${major}.${minor}.${buildNumber}`;
}
