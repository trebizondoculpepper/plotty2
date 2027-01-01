/** The id of the scene of a point, from what tells the point from others. Ids have no spaces. */
export const sceneOf = (key: string) => key.split(" ")[0];

/** Each once, since two points can be of the same scene. */
export const scenesOf = (keys: readonly string[]) => [...new Set(keys.map(sceneOf))];
