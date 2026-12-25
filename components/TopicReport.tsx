import Link from "next/link";
import { RECOMMEND_BELOW, type TopicResult, type TopicScore } from "@/lib/student";
import styles from "./ui.module.css";

/** Topic scores as a table with bars. The marker on each bar is the 50% line. */
export function TopicScores({ topics, showCourse }: { topics: TopicScore[]; showCourse?: boolean }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Topic</th>
            {showCourse && <th>Course</th>}
            <th className={styles.barCell}>Score</th>
            <th>Marks</th>
          </tr>
        </thead>
        <tbody>
          {topics.map((t) => (
            <tr key={t.topic_id}>
              <td>{t.topic}</td>
              {showCourse && <td>{t.course}</td>}
              <td className={styles.barCell}>
                <div className={styles.barRow}>
                  <div className={styles.bar} aria-hidden="true">
                    <span style={{ width: `${t.percent}%` }} />
                  </div>
                  <strong>{t.percent}%</strong>
                </div>
                {t.isWeak && <small>Below {RECOMMEND_BELOW}%</small>}
              </td>
              <td>
                {t.earned} of {t.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** What to study for every topic below 50%. */
export function Recommendations({ topics }: { topics: TopicResult[] }) {
  const weak = topics.filter((t) => t.isWeak).sort((a, b) => a.percent - b.percent);
  if (weak.length === 0) {
    return (
      <p className={styles.muted}>
        You scored {RECOMMEND_BELOW}% or more in every topic, so there is nothing you need to revise.
      </p>
    );
  }
  return (
    <ul className={styles.todo}>
      {weak.map((t) => (
        <li key={t.topic_id}>
          <strong>{t.topic}</strong>{" "}
          <span className={styles.muted}>
            {t.course}, you scored {t.percent}%
          </span>
          {t.materials.length > 0 ? (
            t.materials.map((m) => (
              <div key={m.id}>
                Study <Link href={`/student/materials/${m.id}`}>{m.title}</Link>
              </div>
            ))
          ) : (
            <div>
              There is no material for this topic yet. Go through the explanations in your results and
              ask your instructor for reading.
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
