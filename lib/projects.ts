import "server-only";
import { notFound } from "next/navigation";
import { requireRole } from "./auth";
import { db } from "./db";
import { parseId } from "./params";

export type Project = {
  id: number;
  course: string;
  title: string;
  description: string;
  due_at: Date;
  is_open: boolean;
  max_marks: number;
};

/* Instructors */

export type InstructorProject = Project & { submitted: number; unmarked: number };

export async function instructorProjects(instructorId: number, q = ""): Promise<InstructorProject[]> {
  const { rows } = await db.query(
    `SELECT p.id, p.title, p.description, p.due_at, p.due_at >= now() AS is_open, p.max_marks, c.title AS course,
            count(s.id)::int AS submitted, (count(s.id) FILTER (WHERE s.marks IS NULL))::int AS unmarked
       FROM projects p
       JOIN courses c ON c.id = p.course_id AND c.is_active AND c.instructor_id = $1
       LEFT JOIN project_submissions s ON s.project_id = p.id
      WHERE $2 = '' OR strpos(lower(p.title || ' ' || c.title), lower($2)) > 0
      GROUP BY p.id, c.id ORDER BY p.due_at DESC, p.id`,
    [instructorId, q],
  );
  return rows;
}

/** The project, or a not-found page unless it is in one of this instructor's courses. */
export async function getOwnProject(id: string | number): Promise<Project & { course_id: number }> {
  const user = await requireRole("instructor");
  const { rows } = await db.query(
    `SELECT p.id, p.course_id, p.title, p.description, p.due_at, p.due_at >= now() AS is_open,
            p.max_marks, c.title AS course
       FROM projects p JOIN courses c ON c.id = p.course_id
      WHERE p.id = $1 AND c.instructor_id = $2 AND c.is_active`,
    [parseId(String(id)), user.id],
  );
  if (!rows[0]) notFound();
  return rows[0];
}

/* Students */

export type StudentProject = Project & {
  submission_id: number | null;
  submitted_at: Date | null;
  url: string | null;
  notes: string | null;
  file_name: string | null;
  marks: number | null;
  feedback: string | null;
};

/** Projects in the student's courses, with the student's own submission. */
export async function studentProjects(studentId: number, projectId?: number): Promise<StudentProject[]> {
  const { rows } = await db.query(
    `SELECT p.id, p.title, p.description, p.due_at, p.due_at >= now() AS is_open, p.max_marks, c.title AS course,
            s.id AS submission_id, s.submitted_at, s.url, s.notes, s.file_name, s.marks, s.feedback
       FROM projects p
       JOIN courses c ON c.id = p.course_id AND c.is_active
       JOIN enrollments e ON e.course_id = c.id AND e.student_id = $1
       LEFT JOIN project_submissions s ON s.project_id = p.id AND s.student_id = $1
      WHERE $2::int IS NULL OR p.id = $2
      ORDER BY p.due_at, p.id`,
    [studentId, projectId ?? null],
  );
  return rows;
}

export function projectStatus(p: StudentProject): string {
  if (p.marks !== null) return `Marked, ${p.marks} of ${p.max_marks}`;
  if (p.submission_id) return "Submitted";
  return p.is_open ? "Not submitted" : "Closed, not submitted";
}
