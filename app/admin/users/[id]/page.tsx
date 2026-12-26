import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SubmitButton from "@/components/SubmitButton";
import styles from "@/components/ui.module.css";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { param, parseId, type SearchParams } from "@/lib/params";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { setUserActive } from "../../actions";
import UserForm from "../UserForm";

export const metadata: Metadata = { title: "Edit user", description: "View and edit a user's details, and activate or deactivate the account." };

type Props = { params: Promise<{ id: string }>; searchParams: SearchParams };

export default async function UserPage({ params, searchParams }: Props) {
  const admin = await requireRole("admin");
  const id = parseId((await params).id);
  if (!id) notFound();

  const [users, courses] = await Promise.all([
    db.query("SELECT id, name, email, role, is_active, id_number, department, semester FROM users WHERE id = $1", [id]),
    db.query(
      `SELECT id, code, title FROM courses c
        WHERE instructor_id = $1
           OR EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.student_id = $1)
        ORDER BY code`,
      [id],
    ),
  ]);
  const user = users.rows[0];
  if (!user) notFound();
  const created = param((await searchParams).created) === "1";

  return (
    <>
      <Link href="/admin/users" className={styles.back}>All users</Link>
      {created && <p role="status" className={styles.success}>Account created.</p>}
      <div className={styles.pageHead}>
        <div>
          <h1>{user.name}</h1>
          <p className={styles.muted}>
            {ROLE_LABEL[user.role as Role]}, {user.is_active ? "active" : "inactive (cannot sign in)"}
          </p>
        </div>
        {user.id !== admin.id && (
          <form action={setUserActive.bind(null, user.id, !user.is_active)}>
            <SubmitButton className={styles.secondary}>
              {user.is_active ? "Deactivate account" : "Reactivate account"}
            </SubmitButton>
          </form>
        )}
      </div>

      <UserForm user={{
          id: user.id,
          name: user.name,
          email: user.email,
          idNumber: user.id_number ?? "",
          department: user.department,
          semester: user.semester,
        }} />

      {user.role !== "admin" && (
        <section className={styles.section}>
          <h2>Courses</h2>
          {courses.rows.length === 0 ? (
            <p className={styles.muted}>
              None yet. Open a <Link href="/admin/courses">course</Link> to{" "}
              {user.role === "student" ? "enrol this student" : "assign this instructor"}.
            </p>
          ) : (
            <ul className={styles.todo}>
              {courses.rows.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/courses/${c.id}`}>{c.title}</Link> {c.code}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
