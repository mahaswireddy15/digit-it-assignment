import type { Metadata } from "next";
import Link from "next/link";
import { plural, Welcome } from "@/components/Blocks";
import styles from "@/components/ui.module.css";
import { finishExpired } from "@/lib/attempts";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { instructorProjects } from "@/lib/projects";
import {
  instructorCourses,
  resultRows,
  studentsNeedingHelp,
  summarise,
  topicScores,
} from "@/lib/reports";
import { RECOMMEND_BELOW } from "@/lib/student";

export const metadata: Metadata = { title: "Instructor dashboard", description: "Your courses, assessments to review and results at a glance." };

const HELP_LIMIT = 15;

// The dashboard shows what needs attention. Courses, class performance and reports have their own pages.
export default async function InstructorDashboard() {
  const user = await requireRole("instructor");
  await finishExpired({});

  const [counts, courses, results, projects, pending, topics, help] = await Promise.all([
    db.query(
      `SELECT count(DISTINCT e.student_id)::int AS students
         FROM enrollments e JOIN courses c ON c.id = e.course_id
        WHERE c.instructor_id = $1 AND c.is_active`,
      [user.id],
    ),
    instructorCourses(user.id),
    resultRows(user.id, {}),
    instructorProjects(user.id),
    db.query(
      `SELECT * FROM (
         SELECT a.id, a.title, a.status,
                (SELECT count(*) FROM questions WHERE assessment_id = a.id AND NOT is_approved)::int AS unapproved,
                (SELECT count(*) FROM attempts WHERE assessment_id = a.id AND submitted_at IS NOT NULL)::int AS submitted,
                (SELECT count(*) FROM attempts WHERE assessment_id = a.id AND submitted_at IS NULL)::int AS running
           FROM assessments a JOIN courses c ON c.id = a.course_id
          WHERE c.instructor_id = $1 AND c.is_active AND NOT a.results_released) x
        WHERE unapproved > 0 OR (submitted > 0 AND running = 0)
        ORDER BY title`,
      [user.id],
    ),
    topicScores(user.id),
    studentsNeedingHelp(user.id),
  ]);

  const summary = summarise(results);
  const toMark = projects.filter((p) => p.unmarked > 0);

  return (
    <>
      <Welcome
        name={user.name}
        role="instructor"
        stats={[
          { value: courses.length, label: "Courses", href: "/instructor/courses" },
          { value: counts.rows[0].students, label: "Students" },
          { value: results.length, label: "Results", href: "/instructor/reports" },
          { value: summary ? `${summary.average}%` : "\u2013", label: "Average score", href: "/instructor/reports" },
        ]}
      />

      <section>
        <h2>Waiting for you</h2>
        {pending.rows.length + toMark.length === 0 ? (
          <p className={styles.muted}>No results to release, projects to mark or AI questions to review.</p>
        ) : (
          <ul className={styles.todo}>
            {pending.rows.map((a) => (
              <li key={a.id}>
                <Link href={`/instructor/assessments/${a.id}`}>{a.title}</Link>{" "}
                {a.unapproved > 0
                  ? `has AI questions to review (${a.unapproved})`
                  : `has results to release (${a.submitted} submitted)`}
              </li>
            ))}
            {toMark.map((p) => (
              <li key={`project-${p.id}`}>
                <Link href={`/instructor/projects/${p.id}`}>{p.title}</Link> has projects to mark ({p.unmarked})
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>Students who need help</h2>
        {help.length === 0 ? (
          <p className={styles.muted}>
            {topics.length === 0
              ? "This fills in once students submit assessments."
              : `Every student has scored ${RECOMMEND_BELOW}% or more in every topic.`}
          </p>
        ) : (
          <>
            <p className={`${styles.muted} ${styles.lead}`}>
              Topics where a student is below {RECOMMEND_BELOW}%, lowest first.
              {help.length > HELP_LIMIT && ` Showing ${HELP_LIMIT} of ${plural(help.length, "topic")}.`}
            </p>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Topic</th>
                    <th>Course</th>
                    <th className={styles.num}>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {help.slice(0, HELP_LIMIT).map((h) => (
                    <tr key={`${h.student_id}-${h.topic_id}`}>
                      <td>
                        <Link href={`/instructor/students/${h.student_id}`}>{h.student}</Link>
                      </td>
                      <td>{h.topic}</td>
                      <td>{h.course}</td>
                      <td className={styles.num}>{h.percent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </>
  );
}
