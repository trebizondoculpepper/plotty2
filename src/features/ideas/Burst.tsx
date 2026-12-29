import { useEffect, useState } from "react";
import styles from "./Ideas.module.css";

/** Five minutes, in seconds. */
const LENGTH = 300;

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Five minutes to write down whatever comes. */
export function Burst({ onClose }: { readonly onClose: () => void }) {
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(start);
  const elapsed = Math.min(LENGTH, Math.floor((now - start) / 1000));
  const over = elapsed === LENGTH;
  useEffect(() => {
    if (over) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [over]);
  return (
    <section aria-label="5-min burst" className={styles.burst}>
      <progress aria-label="Time that has passed" max={LENGTH} value={elapsed} />
      {!over && (
        <span>
          {clock(elapsed)} elapsed, {clock(LENGTH - elapsed)} left
        </span>
      )}
      <output>{over && "Time’s up"}</output>
      <button type="button" onClick={onClose}>
        {over ? "Close" : "Stop"}
      </button>
    </section>
  );
}
