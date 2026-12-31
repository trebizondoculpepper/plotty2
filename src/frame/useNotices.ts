import { useState } from "react";
import {
  close,
  hear,
  settle,
  stillTrue,
  tell,
  type Moment,
  type News,
  type Notices,
} from "../state/notices.ts";
import { topDialog } from "../ui/openDialog.ts";

/** What there is to tell near the bottom of the page. */
export function useNotices(now: Moment) {
  const [kept, setKept] = useState<Notices>([]);
  const all = stillTrue(kept, now);
  if (all !== kept) setKept(all);
  return {
    all,
    tell: (news: News) => {
      const dialog = topDialog();
      setKept((before) => tell(before, { ...news, dialog }));
    },
    settle: (about: string) => setKept((before) => settle(before, about)),
    hear: (key: number) => setKept((before) => hear(before, key)),
    close: (key: number) => setKept((before) => close(before, key)),
  };
}
