import styles from "./VersionLabel.module.css";

const SOURCE = "https://github.com/trebizondoculpepper/plotty2";

/** In the corner of every page: where its code is, and which version it is. */
export function VersionLabel({ version, commit }: { version: string; commit: string }) {
  const name = "Source code (opens in a new tab)";
  return (
    <small className={styles.version} data-commit={commit}>
      <a href={SOURCE} target="_blank" rel="noopener noreferrer" aria-label={name} title={name}>
        Source code <span aria-hidden="true">↗</span>
      </a>{" "}
      <span>{version}</span>
    </small>
  );
}
