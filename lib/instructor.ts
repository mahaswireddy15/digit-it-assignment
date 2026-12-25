import "server-only";
import { notFound } from "next/navigation";
import type { PoolClient } from "pg";
import { requireRole } from "./auth";
import { db, transaction } from "./db";
import { parseId } from "./params";

// Ownership checks. Every instructor page and action goes through one of these,
// so an instructor can only reach courses assigned to them that are not archived.

export async function getOwnCourse(id: string | number) {
  const user = await requireRole("instructor");
  const { rows } = await db.query(
    `SELECT id, code, title, description FROM courses
      WHERE id = $1 AND instructor_id = $2 AND is_active`,
    [parseId(String(id)), user.id],
  );
  if (!rows[0]) notFound();
  return rows[0] as { id: number; code: string; title: string; description: string };
}

export type Assessment = {
  id: number;
  course_id: number;
  course_title: string;
  title: string;
  instructions: string;
  kind: "assessment" | "quiz";
  duration_minutes: number;
  pass_marks: number;
  status: "draft" | "published";
  results_released: boolean;
};

export async function getOwnAssessment(id: string | number): Promise<Assessment> {
  const user = await requireRole("instructor");
  const { rows } = await db.query(
    `SELECT a.id, a.course_id, c.title AS course_title, a.title, a.instructions, a.kind,
            a.duration_minutes, a.pass_marks, a.status, a.results_released
       FROM assessments a JOIN courses c ON c.id = a.course_id
      WHERE a.id = $1 AND c.instructor_id = $2 AND c.is_active`,
    [parseId(String(id)), user.id],
  );
  if (!rows[0]) notFound();
  return rows[0];
}

/**
 * Runs a change on a draft assessment inside a transaction. The row is locked, so a
 * question cannot be added or edited at the same moment the assessment is published.
 * Returns false, changing nothing, when the assessment is no longer a draft.
 */
export async function changeDraft(
  assessmentId: number,
  change: (client: PoolClient) => Promise<unknown>,
): Promise<boolean> {
  await getOwnAssessment(assessmentId);
  return transaction(async (client) => {
    const isDraft = (await lockAssessment(client, assessmentId)) === "draft";
    if (isDraft) await change(client);
    return isDraft;
  });
}

/** Locks an assessment until the transaction ends, and returns its status. */
export async function lockAssessment(client: PoolClient, id: number): Promise<string | undefined> {
  const { rows } = await client.query("SELECT status FROM assessments WHERE id = $1 FOR UPDATE", [id]);
  return rows[0]?.status;
}

type Queryable = Pick<PoolClient, "query">;

/** Returns the id of a course topic, creating the topic when it is new. */
export async function topicId(client: Queryable, courseId: number, name: string): Promise<number> {
  const { rows } = await client.query(
    `INSERT INTO topics (course_id, name) VALUES ($1, $2)
     ON CONFLICT (course_id, lower(name)) DO UPDATE SET name = topics.name
     RETURNING id`,
    [courseId, name],
  );
  return rows[0].id;
}

export async function topicNames(courseId: number): Promise<string[]> {
  const { rows } = await db.query("SELECT name FROM topics WHERE course_id = $1 ORDER BY name", [
    courseId,
  ]);
  return rows.map((r) => r.name);
}

/** Lists what still stops an assessment from being published. Empty means ready. */
export async function publishProblems(client: Queryable, assessmentId: number): Promise<string[]> {
  const { rows } = await client.query(
    `SELECT a.pass_marks, count(q.id)::int AS questions, COALESCE(sum(q.marks), 0)::int AS total,
            (count(q.id) FILTER (WHERE NOT q.is_approved))::int AS unapproved
       FROM assessments a LEFT JOIN questions q ON q.assessment_id = a.id
      WHERE a.id = $1 GROUP BY a.id`,
    [assessmentId],
  );
  const { pass_marks, questions, total, unapproved } = rows[0];
  if (questions === 0) return ["Add at least one question."];
  const problems = [];
  if (unapproved > 0) problems.push(`Approve or delete the unapproved AI questions (${unapproved}).`);
  if (pass_marks > total) {
    problems.push(`Passing marks are ${pass_marks}, but the questions only add up to ${total}.`);
  }
  return problems;
}
