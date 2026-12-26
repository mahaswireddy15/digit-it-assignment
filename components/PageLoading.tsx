import styles from "./ui.module.css";

/** Placeholder shown while a page's content loads. */
export default function PageLoading() {
  return (
    <div role="status" aria-live="polite">
      <span className={styles.srOnly}>Loading…</span>
      <div className={styles.loadingHeading} aria-hidden="true" />
      <div className={styles.loadingBar} aria-hidden="true" />
      <div className={styles.loadingBar} style={{ width: "70%" }} aria-hidden="true" />
      <div className={styles.loadingBlock} aria-hidden="true" />
    </div>
  );
}
