import type { Metadata } from "next";
import Link from "next/link";
import { Welcome } from "@/components/Blocks";
import styles from "@/components/ui.module.css";
import { formatDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { studentProjects } from "@/lib/projects";
import { assessmentState, listAssessments, requireStudent } from "@/lib/student";

export const metadata: Metadata = { title: "Student dashboard", description: "Your courses, assessments to take and projects that need attention." };

// The dashboard shows what needs doing. Scores, topics and recommendations are on Performance.
export default async function StudentDashboard() {
  const user = await requireStudent();
  const [assessments, projects, courses] = await Promise.all([
    listAssessments(user.id),
    studentProjects(user.id),
    db.query(
      `SELECT count(*)::int AS n FROM enrollments e JOIN courses c ON c.id = e.course_id
        WHERE e.student_id = $1 AND c.is_active`,
      [user.id],
    ),
  ]);
  const todo = assessments.filter((a) => ["open", "in-progress"].includes(assessmentState(a)));
  const openProjects = projects.filter((p) => p.is_open && !p.submission_id);
  const released = assessments.filter((a) => assessmentState(a) === "released");
  const average =
    released.reduce((sum, a) => sum + (a.score! * 100) / a.marks, 0) / (released.length || 1);

  return (
    <>
      <Welcome
        name={user.name}
        role="student"
        stats={[
          { value: courses.rows[0].n, label: "Courses", href: "/student/courses" },
          { value: todo.length, label: "Assessments to take", href: "/student/assessments" },
          { value: released.length, label: "Results", href: "/student/performance" },
          { value: released.length ? `${Math.round(average)}%` : "–", label: "Average score", href: "/student/performance" },
        ]}
      />

      <div className={styles.blocks}>
        <section>
          <h2>Assessments to take</h2>
          {todo.length === 0 ? (
            <p className={styles.muted}>Nothing to take right now.</p>
          ) : (
            <ul className={styles.todo}>
              {todo.map((a) => (
                <li key={a.id} className={styles.todoRow}>
                  <div>
                    <strong>{a.title}</strong>
                    <div className={styles.muted}>
                      {a.course}, {a.duration_minutes} min
                    </div>
                  </div>
                  <Link href={`/student/assessments/${a.id}`} className={styles.primary}>
                    {assessmentState(a) === "open" ? "Open" : "Continue"}
                    <span className={styles.srOnly}> {a.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2>Projects to submit</h2>
          {openProjects.length === 0 ? (
            <p className={styles.muted}>Nothing to submit right now.</p>
          ) : (
            <ul className={styles.todo}>
              {openProjects.map((p) => (
                <li key={p.id} className={styles.todoRow}>
                  <div>
                    <strong>{p.title}</strong>
                    <div className={styles.muted}>
                      {p.course}, due {formatDate(p.due_at)}
                    </div>
                  </div>
                  <Link href={`/student/projects/${p.id}`} className={styles.primary}>
                    Open<span className={styles.srOnly}> {p.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
