"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { PROJECT_FILE_TYPES, readUpload } from "@/lib/files";
import { isWebLink, text, type FormState } from "@/lib/forms";
import { studentProjects } from "@/lib/projects";

/** Sends a project, or replaces the version sent earlier. */
export async function submitProject(projectId: number, _prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireRole("student");
  const values = { url: text(form, "url"), notes: text(form, "notes") };
  const fail = (error: string): FormState => ({ error, values });

  const [project] = await studentProjects(user.id, projectId);
  if (!project) return fail("This project was not found.");
  if (values.url && !isWebLink(values.url)) return fail("Enter a full web link starting with https://");
  if (values.notes.length > 2000) return fail("Keep the notes under 2,000 characters.");
  const { file, error } = readUpload(form, PROJECT_FILE_TYPES);
  if (error) return fail(error);
  if (!values.url && !file && !project.file_name) return fail("Add a link or a file.");

  // The due date and "not marked yet" are checked inside the statement, so they hold
  // even if the project closes or is marked while this request is on its way.
  const { rowCount } = await db.query(
    `INSERT INTO project_submissions (project_id, student_id, url, notes, file_name, file_data)
     SELECT id, $2, $3, $4, $5, $6 FROM projects WHERE id = $1 AND due_at >= now()
     ON CONFLICT (project_id, student_id) DO UPDATE
        SET url = EXCLUDED.url, notes = EXCLUDED.notes, submitted_at = now(),
            file_name = COALESCE(EXCLUDED.file_name, project_submissions.file_name),
            file_data = COALESCE(EXCLUDED.file_data, project_submissions.file_data)
      WHERE project_submissions.marks IS NULL`,
    [projectId, user.id, values.url, values.notes, file?.name ?? null, file ? Buffer.from(await file.arrayBuffer()) : null],
  );
  if (!rowCount) return fail("This project is closed or already marked, so it can't be changed.");
  revalidatePath("/student", "layout");
  return { saved: true };
}
