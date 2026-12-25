import styles from "./ui.module.css";

/** Text box that suggests the course's existing topics but also accepts a new one. */
export default function TopicField({ topics, value }: { topics: string[]; value: string }) {
  return (
    <div className={styles.field}>
      <label htmlFor="topic">Topic</label>
      <input id="topic" name="topic" list="topics" defaultValue={value} maxLength={80} autoComplete="off" required />
      <datalist id="topics">
        {topics.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <small>Pick an existing topic or type a new one.</small>
    </div>
  );
}
