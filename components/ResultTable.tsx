import Link from "next/link";
import { formatDate } from "@/lib/dates";
import type { ReportRow } from "@/lib/reports";
import styles from "./ui.module.css";

/** Assessment results for instructors. */
export default function ResultTable({ rows, showStudent }: { rows: ReportRow[]; showStudent?: boolean }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {showStudent && <th>Student</th>}
            <th>Assessment</th>
            <th>Course</th>
            <th>Score</th>
            <th className={styles.num}>Percent</th>
            <th>Outcome</th>
            <th>Submitted</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.attempt_id}>
              {showStudent && (
                <td>
                  <Link href={`/instructor/students/${r.student_id}`}>{r.student}</Link>
                </td>
              )}
              <td>
                <Link href={`/instructor/assessments/${r.assessment_id}`}>{r.assessment}</Link>
              </td>
              <td>{r.course}</td>
              <td>
                {r.score} of {r.total}
              </td>
              <td className={styles.num}>{r.percent}%</td>
              <td>{r.passed ? "Passed" : "Not passed"}</td>
              <td>{formatDate(r.submitted_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
