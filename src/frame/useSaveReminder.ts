import { useEffect, useState, useSyncExternalStore } from "react";
import { count } from "../reports/reports.ts";
import type { Autosave } from "../state/autosave.ts";
import type { Notice } from "../state/notices.ts";
import { SaveReminder } from "../state/saveReminder.ts";
import { useSwitch } from "../state/useSwitch.ts";
import { useTopDialog } from "../ui/openDialog.ts";

/** Other messages count from 1. */
const KEY = 0;
const ABOUT = "unsaved";

const REMINDER: Notice = {
  ...{ key: KEY, times: 1, isHeard: true, kind: "reminder", about: ABOUT },
  title: "You have made changes for ten minutes, and none of them is saved.",
  more: [
    "They are only in this page, and are lost when it closes. Download the story to keep them.",
  ],
};

/** Whether the author wants to be reminded, on this device. */
export function useReminderSwitch(): readonly [boolean, () => void] {
  const [isOn, turn] = useSwitch("save-reminder", true);
  return [
    isOn,
    () => {
      turn();
      count("settings.reminder");
    },
  ];
}

/** Reminds the author of changes that are nowhere but in this page, among the other messages. */
export function useSaveReminder(autosave: Autosave, download: () => void) {
  const [reminder] = useState(() => new SaveReminder(autosave));
  useEffect(() => reminder.start(), [reminder]);
  const isDue = useSyncExternalStore(reminder.subscribe, reminder.getState);
  const [isOn] = useReminderSwitch();
  const hasDialog = useTopDialog() !== null;
  // Behind a dialog nobody could hear or use it. One that is there already stays.
  const [isOut, setIsOut] = useState(false);
  if (isOut ? !isDue : isDue && !hasDialog) setIsOut(isDue);
  const shown = isDue && isOut && isOn ? [REMINDER] : [];
  return {
    all: shown,
    words: shown.map(({ title }) => title).join(),
    /** Whether it was this one that was closed. */
    close: (key: number) => {
      if (key === KEY) reminder.dismiss();
      return key === KEY;
    },
    ways: {
      [ABOUT]: {
        "Download story": () => {
          count("reminder.download");
          download();
        },
      },
    },
  };
}
