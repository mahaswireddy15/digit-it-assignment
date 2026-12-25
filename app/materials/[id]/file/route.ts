import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fileResponse } from "@/lib/files";
import { parseId } from "@/lib/params";

/** Serves a material's file to the course's instructor and its enrolled students only. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const { rows } = await db.query(
    `SELECT m.file_name, m.file_data
       FROM materials m JOIN courses c ON c.id = m.course_id
      WHERE m.id = $1 AND m.file_data IS NOT NULL AND c.is_active
        AND (c.instructor_id = $2
             OR EXISTS (SELECT 1 FROM enrollments WHERE course_id = c.id AND student_id = $2))`,
    [parseId((await params).id), user?.id ?? null],
  );
  if (!rows[0]) return new Response("Not found", { status: 404 });

  return fileResponse(rows[0].file_name, rows[0].file_data);
}
