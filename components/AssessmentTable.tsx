import Link from "next/link";
import { assessmentState, type StudentAssessment } from "@/lib/student";
import styles from "./ui.module.css";

function status(a: StudentAssessment): string {
  switch (assessmentState(a)) {
    case "open": return "Not started";
    case "in-progress": return "In progress";
    case "waiting": return "Submitted, waiting for results";
    case "closed": return "Closed, not attempted";
    case "released":
      return `${a.score} of ${a.marks}, ${a.score! >= a.pass_marks ? "passed" : "not passed"}`;
  }
}

export default function AssessmentTable(props: { assessments: StudentAssessment[]; showCourse?: boolean }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Assessment</th>
            {props.showCourse && <th>Course</th>}
            <th>Duration</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {props.assessments.map((a) => (
            <tr key={a.id}>
              <td>
                <Link href={`/student/assessments/${a.id}`}>{a.title}</Link>
              </td>
              {props.showCourse && <td>{a.course}</td>}
              <td>{a.duration_minutes} min</td>
              <td>{status(a)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
