import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { param, parseId, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Courses", description: "Browse, search and filter every course on the platform, and manage their status." };

export default async function CoursesPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole("admin");
  const sp = await searchParams;
  const q = param(sp.q);
  const instructor = parseId(param(sp.instructor));
  const status = ["active", "archived"].includes(param(sp.status)) ? param(sp.status) : "";

  const [courses, instructors] = await Promise.all([
    db.query(
      `SELECT c.id, c.code, c.title, c.is_active, u.name AS instructor,
              (SELECT count(*) FROM enrollments e WHERE e.course_id = c.id)::int AS students
         FROM courses c LEFT JOIN users u ON u.id = c.instructor_id
        WHERE ($1 = '' OR strpos(lower(c.title), lower($1)) > 0 OR strpos(c.code, upper($1)) > 0)
          AND ($2::int IS NULL OR c.instructor_id = $2)
          AND ($3 = '' OR c.is_active = ($3 = 'active'))
        ORDER BY c.code`,
      [q, instructor, status],
    ),
    db.query("SELECT id, name FROM users WHERE role = 'instructor' ORDER BY name"),
  ]);

  return (
    <>
      <div className={styles.pageHead}>
        <h1>Courses</h1>
        <Link href="/admin/courses/new" className={styles.primary}>
          Add course
        </Link>
      </div>

      <section>
        <Form action="/admin/courses" className={styles.filters} key={`${q}|${instructor}|${status}`}>
          <div className={styles.field}>
            <label htmlFor="q">Search</label>
            <input id="q" name="q" type="search" defaultValue={q} />
          </div>
          <div className={styles.field}>
            <label htmlFor="instructor">Instructor</label>
            <select id="instructor" name="instructor" defaultValue={instructor ?? ""}>
              <option value="">All instructors</option>
              {instructors.rows.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={status}>
              <option value="">Any status</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <button type="submit" className={styles.secondary}>
            Apply
          </button>
        </Form>

        {courses.rows.length === 0 ? (
          <p className={styles.empty}>
            No courses match these filters. <Link href="/admin/courses">Clear filters</Link>
          </p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Title</th>
                  <th>Instructor</th>
                  <th className={styles.num}>Students</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {courses.rows.map((c) => (
                  <tr key={c.id}>
                    <td>{c.code}</td>
                    <td>
                      <Link href={`/admin/courses/${c.id}`}>{c.title}</Link>
                    </td>
                    <td className={c.instructor ? undefined : styles.off}>
                      {c.instructor ?? "Not assigned"}
                    </td>
                    <td className={styles.num}>{c.students}</td>
                    <td className={c.is_active ? undefined : styles.off}>
                      {c.is_active ? "Active" : "Archived"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
