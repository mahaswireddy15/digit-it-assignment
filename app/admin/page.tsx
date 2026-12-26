import type { Metadata } from "next";
import Link from "next/link";
import { Welcome } from "@/components/Blocks";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin dashboard", description: "Platform overview for admins: active users, courses and items that need attention." };

const pct = (value: number | null) => (value === null ? "No results yet" : `${value}%`);

export default async function AdminHome() {
  const user = await requireRole("admin");

  const [counts, activity, departments, courseCounts, courses, students, issues, idleInstructors] = await Promise.all([
    db.query(`SELECT
      (SELECT count(*) FROM users WHERE role = 'student' AND is_active)::int AS students,
      (SELECT count(*) FROM users WHERE role = 'instructor' AND is_active)::int AS instructors,
      (SELECT count(*) FROM courses WHERE is_active)::int AS courses,
      (SELECT count(*) FROM enrollments e JOIN courses c ON c.id = e.course_id
        WHERE c.is_active)::int AS enrolments`),
    db.query(`SELECT
      (SELECT count(*) FROM attempts WHERE submitted_at IS NOT NULL)::int AS submitted,
      (SELECT round(avg(score * 100.0 / total))::int FROM attempts WHERE submitted_at IS NOT NULL) AS average,
      (SELECT round(avg(CASE WHEN t.score >= a.pass_marks THEN 100.0 ELSE 0 END))::int
         FROM attempts t JOIN assessments a ON a.id = t.assessment_id
        WHERE t.submitted_at IS NOT NULL) AS pass_rate,
      (SELECT count(*) FROM assessments WHERE status = 'published')::int AS published,
      (SELECT count(*) FROM assessments WHERE status = 'draft')::int AS drafts,
      (SELECT count(*) FROM questions WHERE source = 'ai')::int AS ai_questions,
      (SELECT count(*) FROM questions WHERE source = 'ai' AND NOT is_approved)::int AS ai_unapproved,
      (SELECT count(*) FROM project_submissions WHERE marks IS NULL)::int AS projects_to_mark,
      (SELECT count(*) FROM sessions WHERE expires_at > now())::int AS signed_in`),
    db.query(`SELECT COALESCE(NULLIF(department, ''), 'Unassigned') AS department,
        count(*) FILTER (WHERE role = 'student')::int AS students,
        count(*) FILTER (WHERE role = 'instructor')::int AS instructors
      FROM users WHERE role IN ('student', 'instructor') AND is_active
      GROUP BY 1 ORDER BY 1`),
    db.query(`SELECT COALESCE(NULLIF(u.department, ''), 'Unassigned') AS department, count(c.id)::int AS courses
      FROM courses c LEFT JOIN users u ON u.id = c.instructor_id
      WHERE c.is_active GROUP BY 1`),
    db.query(`SELECT c.id, c.code, c.title, u.name AS instructor,
        (SELECT count(*) FROM enrollments e WHERE e.course_id = c.id)::int AS students,
        (SELECT count(*) FROM assessments a WHERE a.course_id = c.id AND a.kind = 'quiz')::int AS quizzes,
        (SELECT count(*) FROM assessments a WHERE a.course_id = c.id AND a.kind = 'assessment')::int AS assessments,
        (SELECT round(avg(p.score * 100.0 / p.total))::int FROM attempts p JOIN assessments a ON a.id = p.assessment_id
          WHERE a.course_id = c.id AND p.submitted_at IS NOT NULL) AS average,
        (SELECT round(avg(CASE WHEN p.score >= a.pass_marks THEN 100.0 ELSE 0 END))::int
           FROM attempts p JOIN assessments a ON a.id = p.assessment_id
          WHERE a.course_id = c.id AND p.submitted_at IS NOT NULL) AS pass_rate
      FROM courses c LEFT JOIN users u ON u.id = c.instructor_id
      WHERE c.is_active ORDER BY c.code`),
    db.query(`SELECT id, name FROM users u
      WHERE role = 'student' AND is_active
        AND NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = u.id)
      ORDER BY name LIMIT 20`),
    db.query(`SELECT c.id, c.title, COALESCE(u.is_active, FALSE) AS has_instructor,
        EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id) AS has_students,
        EXISTS (SELECT 1 FROM assessments a WHERE a.course_id = c.id) AS has_assessments
      FROM courses c LEFT JOIN users u ON u.id = c.instructor_id
      WHERE c.is_active ORDER BY c.title`),
    db.query(`SELECT u.id, u.name FROM users u
      WHERE u.role = 'instructor' AND u.is_active
        AND NOT EXISTS (SELECT 1 FROM courses c WHERE c.instructor_id = u.id AND c.is_active)
      ORDER BY u.name`),
  ]);
  const c = counts.rows[0];
  const a = activity.rows[0];

  // Courses per department come from the instructor's department.
  const courseByDept = new Map(courseCounts.rows.map((r) => [r.department, r.courses]));
  const deptNames = [...new Set([...departments.rows.map((r) => r.department), ...courseByDept.keys()])].sort();
  const deptRows = deptNames.map((name) => {
    const d = departments.rows.find((r) => r.department === name);
    return { name, students: d?.students ?? 0, instructors: d?.instructors ?? 0, courses: courseByDept.get(name) ?? 0 };
  });

  // Each item is one thing for an admin to fix, grouped by kind, so the list reads in order.
  const todo = [
    ...issues.rows
      .filter((r) => !r.has_instructor)
      .map((r) => ({ kind: "Courses", href: `/admin/courses/${r.id}`, name: r.title, issue: "has no active instructor" })),
    ...issues.rows
      .filter((r) => !r.has_students)
      .map((r) => ({ kind: "Courses", href: `/admin/courses/${r.id}`, name: r.title, issue: "has no students" })),
    ...issues.rows
      .filter((r) => !r.has_assessments)
      .map((r) => ({ kind: "Courses", href: `/admin/courses/${r.id}`, name: r.title, issue: "has no quizzes or assessments yet" })),
    ...students.rows.map((r) => ({
      kind: "Students",
      href: `/admin/users/${r.id}`,
      name: r.name,
      issue: "is not enrolled in any course",
    })),
    ...idleInstructors.rows.map((r) => ({
      kind: "Instructors",
      href: `/admin/users/${r.id}`,
      name: r.name,
      issue: "has no active course",
    })),
    ...deptRows
      .filter((d) => d.courses === 0 && d.students + d.instructors > 0)
      .map((d) => ({
        kind: "Departments",
        href: "/admin/users?role=instructor&status=active",
        name: d.name,
        issue: `has ${d.students} student${d.students === 1 ? "" : "s"} but no courses`,
      })),
  ];
  const kinds = [...new Set(todo.map((t) => t.kind))];

  return (
    <>
      <Welcome
        name={user.name}
        role="admin"
        stats={[
          { value: c.students, label: "Active students", href: "/admin/users?role=student&status=active" },
          { value: c.instructors, label: "Active instructors", href: "/admin/users?role=instructor&status=active" },
          { value: c.courses, label: "Active courses", href: "/admin/courses?status=active" },
          { value: c.enrolments, label: "Enrolments" },
        ]}
      />

      <section className={styles.section}>
        <h2>Platform activity</h2>
        <dl className={styles.facts}>
          <div>
            <dt>Signed in now</dt>
            <dd>{a.signed_in}</dd>
          </div>
          <div>
            <dt>Published assessments</dt>
            <dd>{a.published}</dd>
          </div>
          <div>
            <dt>Drafts in progress</dt>
            <dd>{a.drafts}</dd>
          </div>
          <div>
            <dt>Attempts submitted</dt>
            <dd>{a.submitted}</dd>
          </div>
          <div>
            <dt>Average score</dt>
            <dd>{pct(a.average)}</dd>
          </div>
          <div>
            <dt>Passed</dt>
            <dd>{pct(a.pass_rate)}</dd>
          </div>
          <div>
            <dt>AI questions made</dt>
            <dd>
              {a.ai_questions}
              {a.ai_unapproved > 0 && <span className={styles.muted}> ({a.ai_unapproved} not yet approved)</span>}
            </dd>
          </div>
          <div>
            <dt>Projects to mark</dt>
            <dd>{a.projects_to_mark}</dd>
          </div>
        </dl>
      </section>

      <section className={styles.section}>
        <h2>Departments</h2>
        {deptRows.length === 0 ? (
          <p className={styles.muted}>No departments yet. Add a department when you create or edit a user.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Students</th>
                  <th>Instructors</th>
                  <th>Courses</th>
                </tr>
              </thead>
              <tbody>
                {deptRows.map((d) => (
                  <tr key={d.name}>
                    <td>{d.name}</td>
                    <td>{d.students}</td>
                    <td>{d.instructors}</td>
                    <td>{d.courses}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2>Courses</h2>
        {courses.rows.length === 0 ? (
          <p className={styles.muted}>No active courses yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Instructor</th>
                  <th>Students</th>
                  <th>Quizzes</th>
                  <th>Assessments</th>
                  <th>Average</th>
                  <th>Passed</th>
                </tr>
              </thead>
              <tbody>
                {courses.rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link href={`/admin/courses/${r.id}`}>
                        {r.code} {r.title}
                      </Link>
                    </td>
                    <td>{r.instructor ?? <span className={styles.wrong}>None</span>}</td>
                    <td>{r.students}</td>
                    <td>{r.quizzes}</td>
                    <td>{r.assessments}</td>
                    <td>{pct(r.average)}</td>
                    <td>{pct(r.pass_rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2>Needs attention</h2>
        {todo.length === 0 ? (
          <p className={styles.muted}>
            Nothing needs attention. Every course has an instructor, students and an assessment, every student
            is enrolled, and every instructor teaches a course.
          </p>
        ) : (
          <>
            <p className={styles.muted}>
              {todo.length} item{todo.length === 1 ? "" : "s"} to check, in {kinds.join(", ")}.
            </p>
            {kinds.map((kind) => (
              <div key={kind}>
                <h3>{kind}</h3>
                <ul className={styles.todo}>
                  {todo
                    .filter((t) => t.kind === kind)
                    .map((t) => (
                      <li key={t.href + t.name + t.issue}>
                        <Link href={t.href}>{t.name}</Link> {t.issue}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </>
        )}
      </section>
    </>
  );
}
