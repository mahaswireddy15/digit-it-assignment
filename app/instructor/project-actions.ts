"use server";

import { revalidatePath } from "next/cache";
import { noticeHref } from "@/lib/notices";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { fromInputDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { text, type FormState } from "@/lib/forms";
import { getOwnCourse } from "@/lib/instructor";
import { parseId } from "@/lib/params";
import { getOwnProject } from "@/lib/projects";

const refresh = () => revalidatePath("/instructor", "layout");

/** Creates a project when id is null, otherwise updates that project. */
export async function saveProject(id: number | null, _prev: FormState, form: FormData): Promise<FormState> {
  await requireRole("instructor");
  const values = {
    course: text(form, "course"),
    title: text(form, "title"),
    description: text(form, "description"),
    due: text(form, "due"),
    maxMarks: text(form, "maxMarks"),
  };
  const fail = (error: string): FormState => ({ error, values });
  const due = fromInputDate(values.due);
  const maxMarks = parseId(values.maxMarks);

  if (!values.title || values.title.length > 150) return fail("Enter a title of up to 150 characters.");
  if (!values.description || values.description.length > 5000) {
    return fail("Describe the project in up to 5,000 characters.");
  }
  if (!due) return fail("Choose a due date and time.");
  if (!maxMarks || maxMarks > 100) return fail("Set marks between 1 and 100.");

  if (id !== null) {
    await getOwnProject(id);
    const { rowCount } = await db.query(
      `UPDATE projects SET title = $2, description = $3, due_at = $4, max_marks = $5
        WHERE id = $1
          AND NOT EXISTS (SELECT 1 FROM project_submissions WHERE project_id = $1 AND marks > $5)`,
      [id, values.title, values.description, due, maxMarks],
    );
    if (!rowCount) return fail("A student already has more marks than that. Lower their marks first.");
    refresh();
    return { saved: true };
  }

  if (due <= new Date()) return fail("The due date must be in the future.");
  if (!parseId(values.course)) return fail("Choose a course.");
  const course = await getOwnCourse(values.course);
  const { rows } = await db.query(
    `INSERT INTO projects (course_id, title, description, due_at, max_marks)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [course.id, values.title, values.description, due, maxMarks],
  );
  refresh();
  redirect(`/instructor/projects/${rows[0].id}`);
}

/** Deletes a project nobody has submitted to, so student work is never lost. */
export async function deleteProject(id: number) {
  await getOwnProject(id);
  const { rowCount } = await db.query(
    "DELETE FROM projects WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM project_submissions WHERE project_id = $1)",
    [id],
  );
  refresh();
  if (rowCount) redirect(noticeHref("/instructor/projects", "project-deleted"));
  redirect(noticeHref(`/instructor/projects/${id}`, "project-not-deleted"));
}

/**
 * Saves marks and feedback. `version` is the submission time the instructor was looking at:
 * if the student has sent a newer version since, the marks are refused.
 */
export async function markSubmission(
  submissionId: number,
  version: number,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireRole("instructor");
  const values = { marks: text(form, "marks"), feedback: text(form, "feedback") };
  const fail = (error: string): FormState => ({ error, values });
  if (values.feedback.length > 2000) return fail("Keep the feedback under 2,000 characters.");

  const { rows } = await db.query(
    `SELECT p.max_marks FROM project_submissions s
       JOIN projects p ON p.id = s.project_id JOIN courses c ON c.id = p.course_id
      WHERE s.id = $1 AND c.instructor_id = $2 AND c.is_active`,
    [submissionId, user.id],
  );
  if (!rows[0]) return fail("This submission was not found.");
  if (!/^\d{1,3}$/.test(values.marks) || Number(values.marks) > rows[0].max_marks) {
    return fail(`Give marks from 0 to ${rows[0].max_marks}.`);
  }
  const { rowCount } = await db.query(
    `UPDATE project_submissions SET marks = $2, feedback = $3
      WHERE id = $1 AND date_trunc('milliseconds', submitted_at) = $4`,
    [submissionId, Number(values.marks), values.feedback, new Date(version)],
  );
  if (!rowCount) return fail("The student has sent a newer version. Reload the page to see it.");
  refresh();
  return { saved: true };
}
