"use server";

import bcrypt from "bcrypt";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDuplicate, passwordProblem, text, type FormState } from "@/lib/forms";
import { parseId } from "@/lib/params";
import { noticeHref } from "@/lib/notices";
import { isRole } from "@/lib/roles";

// Server actions can be called directly, so every one checks for an admin first.

const refresh = () => revalidatePath("/admin", "layout");

/** Creates a user when id is null, otherwise updates that user. */
export async function saveUser(
  id: number | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const admin = await requireRole("admin");
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const role = text(form, "role");
  const password = String(form.get("password") ?? "");
  const idNumber = text(form, "idNumber").toUpperCase();
  const department = text(form, "department");
  const semester = text(form, "semester");
  const values = { name, email, role, idNumber, department, semester };
  const fail = (error: string): FormState => ({ error, values });

  if (!name || name.length > 100) return fail("Enter a name of up to 100 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");
  if (id === null && !isRole(role)) return fail("Choose a role.");
  // Required for a new user; on edit, blank means "keep the current password".
  if (id === null || password) {
    const problem = passwordProblem(password);
    if (problem) return fail(problem);
  }
  if (idNumber.length > 30 || department.length > 80 || semester.length > 20) {
    return fail("One of the profile details is too long.");
  }

  const hash = password ? await bcrypt.hash(password, 12) : null;
  let newId: number;
  try {
    if (id === null) {
      const { rows } = await db.query(
        `INSERT INTO users (name, email, password_hash, role, id_number, department, semester)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [name, email, hash, role, idNumber || null, department, semester],
      );
      newId = rows[0].id;
    } else {
      await db.query(
        `UPDATE users SET name = $2, email = $3, password_hash = COALESCE($4, password_hash),
                id_number = $5, department = $6, semester = $7
          WHERE id = $1`,
        [id, name, email, hash, idNumber || null, department, semester],
      );
      // A new password signs the user out everywhere (except the admin doing it).
      if (hash && id !== admin.id) await db.query("DELETE FROM sessions WHERE user_id = $1", [id]);
      refresh();
      return { saved: true };
    }
  } catch (error) {
    if (isDuplicate(error)) {
      const isEmail = (error as { constraint?: string }).constraint?.includes("email");
      return fail(`Another account already uses this ${isEmail ? "email" : "roll number or staff ID"}.`);
    }
    throw error;
  }
  refresh();
  redirect(`/admin/users/${newId}?created=1`);
}

export async function setUserActive(id: number, active: boolean) {
  const admin = await requireRole("admin");
  // An admin cannot lock themselves out.
  if (id === admin.id) redirect(noticeHref(`/admin/users/${id}`, "own-account"));
  await db.query("UPDATE users SET is_active = $2 WHERE id = $1", [id, active]);
  if (!active) await db.query("DELETE FROM sessions WHERE user_id = $1", [id]);
  refresh();
  redirect(noticeHref(`/admin/users/${id}`, active ? "user-activated" : "user-deactivated"));
}

/** Creates a course when id is null, otherwise updates that course. */
export async function saveCourse(
  id: number | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  await requireRole("admin");
  const code = text(form, "code").toUpperCase();
  const title = text(form, "title");
  const description = text(form, "description");
  const instructor = text(form, "instructor");
  const values = { code, title, description, instructor };
  const fail = (error: string): FormState => ({ error, values });

  if (!/^[A-Z0-9-]{2,12}$/.test(code)) {
    return fail("Use 2 to 12 letters, numbers or hyphens for the course code.");
  }
  if (!title || title.length > 120) return fail("Enter a title of up to 120 characters.");
  if (description.length > 2000) return fail("Keep the description under 2,000 characters.");

  let instructorId: number | null = null;
  if (instructor) {
    // An inactive instructor is allowed only if they already teach this course.
    const { rows } = await db.query(
      `SELECT id FROM users
        WHERE id = $1 AND role = 'instructor'
          AND (is_active OR id = (SELECT instructor_id FROM courses WHERE id = $2))`,
      [parseId(instructor), id],
    );
    if (!rows[0]) return fail("Choose an active instructor.");
    instructorId = rows[0].id;
  }

  let newId: number;
  try {
    if (id === null) {
      const { rows } = await db.query(
        `INSERT INTO courses (code, title, description, instructor_id)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [code, title, description, instructorId],
      );
      newId = rows[0].id;
    } else {
      await db.query(
        `UPDATE courses SET code = $2, title = $3, description = $4, instructor_id = $5
          WHERE id = $1`,
        [id, code, title, description, instructorId],
      );
      refresh();
      return { saved: true };
    }
  } catch (error) {
    if (isDuplicate(error)) return fail("Another course already uses this code.");
    throw error;
  }
  refresh();
  redirect(`/admin/courses/${newId}?created=1`);
}

export async function setCourseActive(id: number, active: boolean) {
  await requireRole("admin");
  await db.query("UPDATE courses SET is_active = $2 WHERE id = $1", [id, active]);
  refresh();
  redirect(noticeHref(`/admin/courses/${id}`, active ? "course-activated" : "course-archived"));
}

export async function enrolStudents(courseId: number, form: FormData) {
  await requireRole("admin");
  const ids = form.getAll("student").map((v) => parseId(String(v))).filter((v) => v !== null);
  // Selecting from users means only active students can ever be enrolled.
  const { rowCount } = await db.query(
    `INSERT INTO enrollments (course_id, student_id)
     SELECT $1, id FROM users WHERE id = ANY($2::int[]) AND role = 'student' AND is_active
     ON CONFLICT DO NOTHING`,
    [courseId, ids],
  );
  refresh();
  redirect(
    noticeHref(`/admin/courses/${courseId}`, rowCount ? "students-enrolled" : "students-not-enrolled"),
  );
}

export async function removeStudent(courseId: number, studentId: number) {
  await requireRole("admin");
  await db.query("DELETE FROM enrollments WHERE course_id = $1 AND student_id = $2", [
    courseId,
    studentId,
  ]);
  refresh();
  redirect(noticeHref(`/admin/courses/${courseId}`, "student-removed"));
}
