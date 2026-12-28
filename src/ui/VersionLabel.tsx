import styles from "./VersionLabel.module.css";

export function VersionLabel({ version, commit }: { version: string; commit: string }) {
  return (
    <small className={styles.version} data-commit={commit}>
      {version}
    </small>
  );
}
