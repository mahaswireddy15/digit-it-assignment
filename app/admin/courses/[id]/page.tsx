import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import SubmitButton from "@/components/SubmitButton";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { param, parseId, type SearchParams } from "@/lib/params";
import { enrolStudents, removeStudent, setCourseActive } from "../../actions";
import CourseForm from "../CourseForm";

export const metadata: Metadata = { title: "Edit course", description: "Edit a course, its instructor and its enrolled students." };

const PICKER_LIMIT = 50;

type Props = { params: Promise<{ id: string }>; searchParams: SearchParams };

export default async function CoursePage({ params, searchParams }: Props) {
  await requireRole("admin");
  const id = parseId((await params).id);
  if (!id) notFound();
  const sp = await searchParams;
  const q = param(sp.q);

  const course = (
    await db.query(
      "SELECT id, code, title, description, instructor_id, is_active FROM courses WHERE id = $1",
      [id],
    )
  ).rows[0];
  if (!course) notFound();

  const [instructors, enrolled, available] = await Promise.all([
    db.query(
      `SELECT id, CASE WHEN is_active THEN name ELSE name || ' (inactive)' END AS name
         FROM users WHERE role = 'instructor' AND (is_active OR id = $1) ORDER BY name`,
      [course.instructor_id],
    ),
    db.query(
      `SELECT u.id, u.name, u.email, u.is_active
         FROM enrollments e JOIN users u ON u.id = e.student_id
        WHERE e.course_id = $1 ORDER BY u.name`,
      [id],
    ),
    db.query(
      `SELECT id, name, email FROM users u
        WHERE role = 'student' AND is_active
          AND NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = $1 AND e.student_id = u.id)
          AND ($2 = '' OR strpos(lower(name), lower($2)) > 0 OR strpos(email, lower($2)) > 0)
        ORDER BY name LIMIT $3`,
      [id, q, PICKER_LIMIT],
    ),
  ]);

  return (
    <>
      <Link href="/admin/courses" className={styles.back}>All courses</Link>
      {param(sp.created) === "1" && (
        <p role="status" className={styles.success}>Course created. You can now enrol students.</p>
      )}
      <div className={styles.pageHead}>
        <div>
          <h1>{course.title}</h1>
          <p className={styles.muted}>
            {course.code}, {course.is_active ? "active" : "archived"}
          </p>
        </div>
        <form action={setCourseActive.bind(null, id, !course.is_active)}>
          <SubmitButton className={styles.secondary}>
            {course.is_active ? "Archive course" : "Restore course"}
          </SubmitButton>
        </form>
      </div>

      <CourseForm
        instructors={instructors.rows}
        course={{
          id,
          code: course.code,
          title: course.title,
          description: course.description,
          instructorId: course.instructor_id,
        }}
      />

      <div className={`${styles.columns} ${styles.section}`}>
        <section>
          <h2>Enrolled students ({enrolled.rows.length})</h2>
          {enrolled.rows.length === 0 ? (
            <p className={styles.muted}>No students yet.</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <tbody>
                  {enrolled.rows.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <Link href={`/admin/users/${s.id}`}>{s.name}</Link>
                        <div className={styles.muted}>
                          <a href={`mailto:${s.email}`}>{s.email}</a>
                          {!s.is_active && " (inactive)"}
                        </div>
                      </td>
                      <td className={styles.action}>
                        <form action={removeStudent.bind(null, id, s.id)}>
                          <SubmitButton className={styles.linkButton} aria-label={`Remove ${s.name}`}>
                            Remove
                          </SubmitButton>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <h2>Enrol students</h2>
          <Form action={`/admin/courses/${id}`} scroll={false} className={styles.filters} key={q}>
            <div className={styles.field}>
              <label htmlFor="q">Find a student</label>
              <input id="q" name="q" type="search" defaultValue={q} />
            </div>
            <button type="submit" className={styles.secondary}>
              Search
            </button>
          </Form>
          {available.rows.length === 0 ? (
            <p className={styles.muted}>
              {q ? "No students match this search." : "Every active student is already enrolled."}
            </p>
          ) : (
            <form action={enrolStudents.bind(null, id)}>
              <div className={styles.picker}>
                {available.rows.map((s) => (
                  <label key={s.id}>
                    <input type="checkbox" name="student" value={s.id} />
                    <span>
                      {s.name} <span className={styles.muted}><a href={`mailto:${s.email}`}>{s.email}</a></span>
                    </span>
                  </label>
                ))}
              </div>
              {available.rows.length === PICKER_LIMIT && (
                <p className={styles.muted}>Showing the first {PICKER_LIMIT}. Search to find others.</p>
              )}
              <SubmitButton className={styles.primary}>Enrol selected</SubmitButton>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
