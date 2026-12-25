import "server-only";
import { db } from "./db";
import { param, parseId } from "./params";
import { RECOMMEND_BELOW, withPercent, type TopicScore } from "./student";

// Figures for instructors. Everything is calculated from graded attempts in courses the
// instructor teaches, including results that have not been released to students yet.

const TOPIC_SOURCE = `
  FROM attempts p
  JOIN assessments a ON a.id = p.assessment_id
  JOIN courses c ON c.id = a.course_id AND c.is_active AND c.instructor_id = $1
  JOIN questions q ON q.assessment_id = a.id
  JOIN topics t ON t.id = q.topic_id
  LEFT JOIN answers s ON s.attempt_id = p.id AND s.question_id = q.id`;
const EARNED = "COALESCE(sum(q.marks) FILTER (WHERE s.selected_option = q.correct_option), 0)::int";

/** Marks earned per topic, for all of the instructor's students or just one. */
export async function topicScores(instructorId: number, studentId?: number): Promise<TopicScore[]> {
  const { rows } = await db.query(
    `SELECT t.id AS topic_id, t.name AS topic, c.title AS course,
            sum(q.marks)::int AS total, ${EARNED} AS earned
       ${TOPIC_SOURCE}
      WHERE p.submitted_at IS NOT NULL AND ($2::int IS NULL OR p.student_id = $2)
      GROUP BY t.id, c.id ORDER BY c.title, t.name`,
    [instructorId, studentId ?? null],
  );
  return rows.map(withPercent);
}

export type WeakTopic = TopicScore & { student_id: number; student: string };

/** Currently enrolled students with a topic below 50%, lowest score first. */
export async function studentsNeedingHelp(instructorId: number): Promise<WeakTopic[]> {
  const { rows } = await db.query(
    `SELECT u.id AS student_id, u.name AS student, t.id AS topic_id, t.name AS topic,
            c.title AS course, sum(q.marks)::int AS total, ${EARNED} AS earned
       ${TOPIC_SOURCE}
       JOIN users u ON u.id = p.student_id AND u.is_active
       JOIN enrollments e ON e.course_id = c.id AND e.student_id = u.id
      WHERE p.submitted_at IS NOT NULL
      GROUP BY u.id, t.id, c.id
     HAVING ${EARNED} * 100 < sum(q.marks) * ${RECOMMEND_BELOW}
      ORDER BY ${EARNED}::numeric / sum(q.marks), u.name, t.name`,
    [instructorId],
  );
  return rows.map(withPercent);
}

export type InstructorCourse = {
  id: number;
  code: string;
  title: string;
  description: string;
  students: number;
  materials: number;
  quizzes: number;
  assessments: number;
  drafts: number;
  unapproved: number;
  average: number | null;
  /** Share of submitted attempts that passed, or null when none are submitted yet. */
  passRate: number | null;
};

/** The instructor's courses with their size and average result. */
export async function instructorCourses(instructorId: number): Promise<InstructorCourse[]> {
  const { rows } = await db.query(
    `SELECT c.id, c.code, c.title, c.description,
            (SELECT count(*) FROM enrollments WHERE course_id = c.id)::int AS students,
            (SELECT count(*) FROM materials WHERE course_id = c.id)::int AS materials,
            (SELECT count(*) FROM assessments WHERE course_id = c.id AND kind = 'quiz')::int AS quizzes,
            (SELECT count(*) FROM assessments WHERE course_id = c.id AND kind = 'assessment')::int AS assessments,
            (SELECT count(*) FROM assessments WHERE course_id = c.id AND status = 'draft')::int AS drafts,
            (SELECT count(*) FROM questions q JOIN assessments a ON a.id = q.assessment_id
              WHERE a.course_id = c.id AND NOT q.is_approved)::int AS unapproved,
            (SELECT round(avg(p.score * 100.0 / p.total))::int
               FROM attempts p JOIN assessments a ON a.id = p.assessment_id
              WHERE a.course_id = c.id AND p.submitted_at IS NOT NULL) AS average,
            (SELECT round(avg(CASE WHEN p.score >= a.pass_marks THEN 100.0 ELSE 0 END))::int
               FROM attempts p JOIN assessments a ON a.id = p.assessment_id
              WHERE a.course_id = c.id AND p.submitted_at IS NOT NULL) AS "passRate"
       FROM courses c WHERE instructor_id = $1 AND is_active ORDER BY code`,
    [instructorId],
  );
  return rows;
}

export type ReportFilters = {
  q: string;
  course: number | null;
  assessment: number | null;
  outcome: "" | "passed" | "not-passed";
};

/** Reads filters from the URL. The page and the download both use this, so they agree. */
export function reportFilters(query: Record<string, string | string[] | undefined>): ReportFilters {
  const outcome = param(query.outcome);
  return {
    q: param(query.q),
    course: parseId(param(query.course)),
    assessment: parseId(param(query.assessment)),
    outcome: outcome === "passed" || outcome === "not-passed" ? outcome : "",
  };
}

export type ReportRow = {
  attempt_id: number;
  student_id: number;
  student: string;
  email: string;
  course: string;
  assessment_id: number;
  assessment: string;
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  submitted_at: Date;
};

export async function resultRows(
  instructorId: number,
  f: Partial<ReportFilters> & { student?: number },
): Promise<ReportRow[]> {
  const { rows } = await db.query(
    `SELECT p.id AS attempt_id, u.id AS student_id, u.name AS student, u.email, c.title AS course,
            a.id AS assessment_id, a.title AS assessment, p.score, p.total,
            floor(p.score * 100.0 / p.total)::int AS percent, p.score >= a.pass_marks AS passed,
            p.submitted_at
       FROM attempts p
       JOIN assessments a ON a.id = p.assessment_id
       JOIN courses c ON c.id = a.course_id AND c.is_active AND c.instructor_id = $1
       JOIN users u ON u.id = p.student_id
      WHERE p.submitted_at IS NOT NULL
        AND ($2 = '' OR strpos(lower(u.name), lower($2)) > 0 OR strpos(u.email, lower($2)) > 0)
        AND ($3::int IS NULL OR c.id = $3)
        AND ($4::int IS NULL OR a.id = $4)
        AND ($5 = '' OR (p.score >= a.pass_marks) = ($5 = 'passed'))
        AND ($6::int IS NULL OR u.id = $6)
      ORDER BY p.submitted_at DESC, p.id DESC`,
    [instructorId, f.q ?? "", f.course ?? null, f.assessment ?? null, f.outcome ?? "", f.student ?? null],
  );
  return rows;
}

/** Average percentage and pass rate. Each result counts equally. */
export function summarise(rows: ReportRow[]) {
  if (rows.length === 0) return null;
  const average = rows.reduce((sum, r) => sum + (r.score * 100) / r.total, 0) / rows.length;
  const passed = rows.filter((r) => r.passed).length;
  return {
    results: rows.length,
    average: Math.round(average),
    passed,
    passRate: Math.round((passed * 100) / rows.length),
  };
}
