/** The ids that join a tab to the view it opens, for screen readers. */
export const PANEL_ID = "view";
export const tabId = (id: string) => `tab-${id}`;

/** Where the view begins, for the link that skips to it. */
export const VIEW_START_ID = "view-start";

/** An open Inspector, for the tab that shows it. */
export const inspectorId = (key: number) => `inspector-${key}`;
