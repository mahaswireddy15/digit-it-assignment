import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import styles from "@/components/ui.module.css";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { param, type SearchParams } from "@/lib/params";
import { ROLE_LABEL } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Search",
  description: "Search your courses, assessments, materials and, for admins, people.",
};

type Hit = { href: string; label: string; detail: string };
type Group = { heading: string; hits: Hit[] };

const LIMIT = 25;
/** The text to match, with % and _ taken literally. */
const pattern = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

/** Searches only what the signed-in user is allowed to see. Each role gets its own groups. */
async function search(user: { id: number; role: string }, q: string): Promise<Group[]> {
  const p = pattern(q);
  if (user.role === "admin") {
    const [courses, users] = await Promise.all([
      db.query<{ id: number; code: string; title: string }>(
        `SELECT id, code, title FROM courses WHERE code ILIKE $1 OR title ILIKE $1 ORDER BY title LIMIT ${LIMIT}`,
        [p],
      ),
      db.query<{ id: number; name: string; email: string; role: string }>(
        `SELECT id, name, email, role FROM users WHERE name ILIKE $1 OR email ILIKE $1 ORDER BY name LIMIT ${LIMIT}`,
        [p],
      ),
    ]);
    return [
      { heading: "Courses", hits: courses.rows.map((c) => ({ href: `/admin/courses/${c.id}`, label: c.title, detail: c.code })) },
      { heading: "People", hits: users.rows.map((u) => ({ href: `/admin/users/${u.id}`, label: u.name, detail: `${u.email}, ${ROLE_LABEL[u.role as keyof typeof ROLE_LABEL]}` })) },
    ];
  }

  if (user.role === "instructor") {
    const [courses, assessments, materials] = await Promise.all([
      db.query<{ id: number; code: string; title: string }>(
        `SELECT id, code, title FROM courses WHERE instructor_id = $1 AND is_active AND (code ILIKE $2 OR title ILIKE $2) ORDER BY title LIMIT ${LIMIT}`,
        [user.id, p],
      ),
      db.query<{ id: number; title: string; code: string }>(
        `SELECT a.id, a.title, c.code FROM assessments a JOIN courses c ON c.id = a.course_id
          WHERE c.instructor_id = $1 AND a.title ILIKE $2 ORDER BY a.title LIMIT ${LIMIT}`,
        [user.id, p],
      ),
      db.query<{ id: number; title: string; code: string }>(
        `SELECT m.id, m.title, c.code FROM materials m JOIN courses c ON c.id = m.course_id
          WHERE c.instructor_id = $1 AND m.title ILIKE $2 ORDER BY m.title LIMIT ${LIMIT}`,
        [user.id, p],
      ),
    ]);
    return [
      { heading: "Courses", hits: courses.rows.map((c) => ({ href: `/instructor/courses/${c.id}`, label: c.title, detail: c.code })) },
      { heading: "Assessments", hits: assessments.rows.map((a) => ({ href: `/instructor/assessments/${a.id}`, label: a.title, detail: a.code })) },
      { heading: "Materials", hits: materials.rows.map((m) => ({ href: `/instructor/materials/${m.id}`, label: m.title, detail: m.code })) },
    ];
  }

  // Students: only their own enrolled courses, and only published assessments.
  const [courses, assessments, materials] = await Promise.all([
    db.query<{ id: number; code: string; title: string }>(
      `SELECT c.id, c.code, c.title FROM courses c JOIN enrollments e ON e.course_id = c.id
        WHERE e.student_id = $1 AND c.is_active AND (c.code ILIKE $2 OR c.title ILIKE $2) ORDER BY c.title LIMIT ${LIMIT}`,
      [user.id, p],
    ),
    db.query<{ id: number; title: string; code: string }>(
      `SELECT a.id, a.title, c.code FROM assessments a
          JOIN courses c ON c.id = a.course_id JOIN enrollments e ON e.course_id = c.id
        WHERE e.student_id = $1 AND c.is_active AND a.status = 'published' AND a.title ILIKE $2
        ORDER BY a.title LIMIT ${LIMIT}`,
      [user.id, p],
    ),
    db.query<{ id: number; title: string; code: string }>(
      `SELECT m.id, m.title, c.code FROM materials m
          JOIN courses c ON c.id = m.course_id JOIN enrollments e ON e.course_id = c.id
        WHERE e.student_id = $1 AND c.is_active AND m.title ILIKE $2 ORDER BY m.title LIMIT ${LIMIT}`,
      [user.id, p],
    ),
  ]);
  return [
    { heading: "Courses", hits: courses.rows.map((c) => ({ href: `/student/courses/${c.id}`, label: c.title, detail: c.code })) },
    { heading: "Assessments", hits: assessments.rows.map((a) => ({ href: `/student/assessments/${a.id}`, label: a.title, detail: a.code })) },
    { heading: "Materials", hits: materials.rows.map((m) => ({ href: `/student/materials/${m.id}`, label: m.title, detail: m.code })) },
  ];
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login/student");
  const q = param((await searchParams).q).trim().slice(0, 100);
  const groups = q ? await search(user, q) : [];
  const total = groups.reduce((sum, g) => sum + g.hits.length, 0);

  return (
    <>
      <div className={styles.pageHead}>
        <h1>Search</h1>
      </div>
      {!q && <p className={styles.muted}>Type a name, title or code in the search box above.</p>}
      {q && total === 0 && <p className={styles.empty}>Nothing matches “{q}”.</p>}
      {q && total > 0 && <p className={styles.muted}>{total} result{total === 1 ? "" : "s"} for “{q}”.</p>}
      {groups.map((group) =>
        group.hits.length === 0 ? null : (
          <section key={group.heading} className={styles.searchGroup}>
            <h2>{group.heading}</h2>
            <ul className={styles.todo}>
              {group.hits.map((hit) => (
                <li key={hit.href}>
                  <Link href={hit.href}>{hit.label}</Link>
                  <div className={styles.muted}>{hit.detail}</div>
                </li>
              ))}
            </ul>
          </section>
        ),
      )}
    </>
  );
}
