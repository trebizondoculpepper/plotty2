import { useId, type ReactNode } from "react";
import styles from "./Switch.module.css";

interface SwitchProps {
  readonly label: string;
  readonly isOn: boolean;
  readonly onTurn: (isOn: boolean) => void;
  /** Says what it does, below it. */
  readonly children: ReactNode;
  readonly isDisabled?: boolean;
  /** It gets the focus when the window opens. */
  readonly isFirst?: boolean;
}

/** A choice between on and off that counts at once. */
export function Switch({ label, isOn, onTurn, children, ...is }: SwitchProps) {
  const about = useId();
  return (
    <div>
      <label className={styles.switch}>
        <input
          type="checkbox"
          role="switch"
          data-focus-first={is.isFirst || undefined}
          disabled={is.isDisabled}
          checked={isOn}
          aria-checked={isOn}
          aria-describedby={about}
          onChange={({ target }) => onTurn(target.checked)}
        />
        {label}
      </label>
      <p id={about} className={styles.about}>
        {children}
      </p>
    </div>
  );
}
