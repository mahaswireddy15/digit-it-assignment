import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fileResponse } from "@/lib/files";
import { parseId } from "@/lib/params";

/** Serves a submitted file to the student who sent it and the course's instructor only. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const { rows } = await db.query(
    `SELECT s.file_name, s.file_data
       FROM project_submissions s
       JOIN projects p ON p.id = s.project_id
       JOIN courses c ON c.id = p.course_id
      WHERE s.id = $1 AND s.file_data IS NOT NULL AND c.is_active
        AND (s.student_id = $2 OR c.instructor_id = $2)`,
    [parseId((await params).id), user?.id ?? null],
  );
  if (!rows[0]) return new Response("Not found", { status: 404 });
  return fileResponse(rows[0].file_name, rows[0].file_data);
}
