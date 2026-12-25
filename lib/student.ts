import "server-only";
import { notFound } from "next/navigation";
import { finishExpired } from "./attempts";
import { requireRole } from "./auth";
import { db } from "./db";
import { parseId } from "./params";

// Access checks and queries for students. Every query joins enrollments, so a student
// can only ever reach courses they are enrolled in and that are not archived.

/** Checks for a student, and grades any attempt of theirs that has run out of time. */
export async function requireStudent() {
  const user = await requireRole("student");
  await finishExpired({ studentId: user.id });
  return user;
}

export async function getEnrolledCourse(studentId: number, id: string) {
  const { rows } = await db.query(
    `SELECT c.id, c.code, c.title, c.description, u.name AS instructor
       FROM courses c
       JOIN enrollments e ON e.course_id = c.id AND e.student_id = $2
       LEFT JOIN users u ON u.id = c.instructor_id
      WHERE c.id = $1 AND c.is_active`,
    [parseId(id), studentId],
  );
  if (!rows[0]) notFound();
  return rows[0];
}

export type StudentAssessment = {
  id: number;
  title: string;
  instructions: string;
  course_id: number;
  course: string;
  kind: "assessment" | "quiz";
  duration_minutes: number;
  pass_marks: number;
  results_released: boolean;
  questions: number;
  marks: number;
  attempt_id: number | null;
  submitted_at: Date | null;
  /** Null until results are released, so a page cannot show it early by mistake. */
  score: number | null;
};

/** Published assessments in the student's courses, with the student's own attempt. */
export async function listAssessments(
  studentId: number,
  filter: { courseId?: number; assessmentId?: number | null } = {},
): Promise<StudentAssessment[]> {
  const { rows } = await db.query(
    `SELECT a.id, a.title, a.instructions, a.course_id, c.title AS course, a.kind, a.duration_minutes,
            a.pass_marks, a.results_released, t.id AS attempt_id, t.submitted_at,
            CASE WHEN a.results_released THEN t.score END AS score,
            (SELECT count(*) FROM questions WHERE assessment_id = a.id)::int AS questions,
            (SELECT sum(marks) FROM questions WHERE assessment_id = a.id)::int AS marks
       FROM assessments a
       JOIN courses c ON c.id = a.course_id AND c.is_active
       JOIN enrollments e ON e.course_id = c.id AND e.student_id = $1
       LEFT JOIN attempts t ON t.assessment_id = a.id AND t.student_id = $1
      WHERE a.status = 'published'
        AND ($2::int IS NULL OR a.course_id = $2)
        AND ($3::int IS NULL OR a.id = $3)
      ORDER BY t.submitted_at DESC NULLS FIRST, a.id`,
    [studentId, filter.courseId ?? null, filter.assessmentId ?? null],
  );
  return rows;
}

export async function getAssessment(studentId: number, id: string): Promise<StudentAssessment> {
  const assessmentId = parseId(id);
  if (!assessmentId) notFound();
  const [assessment] = await listAssessments(studentId, { assessmentId });
  if (!assessment) notFound();
  return assessment;
}

export type AssessmentState = "open" | "in-progress" | "waiting" | "released" | "closed";

export function assessmentState(a: StudentAssessment): AssessmentState {
  if (a.attempt_id && !a.submitted_at) return "in-progress";
  if (a.attempt_id) return a.results_released ? "released" : "waiting";
  return a.results_released ? "closed" : "open";
}

export const RECOMMEND_BELOW = 50;

export type TopicScore = {
  topic_id: number;
  topic: string;
  course: string;
  earned: number;
  total: number;
  percent: number;
  isWeak: boolean;
};

export type TopicResult = TopicScore & { materials: { id: number; title: string }[] };

/** Adds the percentage. It is rounded down, so 49.9% never shows as 50%. */
export function withPercent<T extends { earned: number; total: number }>(row: T) {
  return {
    ...row,
    percent: Math.floor((row.earned * 100) / row.total),
    isWeak: row.earned * 100 < row.total * RECOMMEND_BELOW,
  };
}

/**
 * Topic-wise performance worked out from saved answers, over all released results or one
 * assessment. Topics scoring below 50% come with the course materials for that topic.
 */
export async function topicResults(studentId: number, assessmentId?: number): Promise<TopicResult[]> {
  const { rows } = await db.query(
    `SELECT t.id AS topic_id, t.name AS topic, c.title AS course, sum(q.marks)::int AS total,
            COALESCE(sum(q.marks) FILTER (WHERE s.selected_option = q.correct_option), 0)::int AS earned
       FROM attempts p
       JOIN assessments a ON a.id = p.assessment_id AND a.results_released
       JOIN courses c ON c.id = a.course_id AND c.is_active
       JOIN enrollments e ON e.course_id = c.id AND e.student_id = p.student_id
       JOIN questions q ON q.assessment_id = a.id
       JOIN topics t ON t.id = q.topic_id
       LEFT JOIN answers s ON s.attempt_id = p.id AND s.question_id = q.id
      WHERE p.student_id = $1 AND p.submitted_at IS NOT NULL
        AND ($2::int IS NULL OR a.id = $2)
      GROUP BY t.id, c.id ORDER BY c.title, t.name`,
    [studentId, assessmentId ?? null],
  );
  const results = (rows as Omit<TopicScore, "percent" | "isWeak">[]).map(withPercent);

  const weak = results.filter((r) => r.isWeak).map((r) => r.topic_id);
  const materials = await db.query(
    "SELECT id, title, topic_id FROM materials WHERE topic_id = ANY($1::int[]) ORDER BY title",
    [weak],
  );
  return results.map((r) => ({
    ...r,
    materials: materials.rows.filter((m) => m.topic_id === r.topic_id),
  }));
}
