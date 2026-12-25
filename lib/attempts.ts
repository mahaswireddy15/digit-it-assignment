import "server-only";
import type { PoolClient } from "pg";
import { db, transaction } from "./db";

/** Selected option (0 to 3) by question id. */
export type Picks = Record<number, number>;

/**
 * Grades attempts from their saved answers. Callers must lock the attempt rows first, so
 * an answer being saved at the same moment is either counted or refused, never lost.
 */
export async function gradeAttempts(client: PoolClient, attemptIds: number[]) {
  await client.query(
    `UPDATE attempts a
        SET submitted_at = LEAST(now(), a.deadline),
            total = (SELECT sum(marks) FROM questions WHERE assessment_id = a.assessment_id),
            score = (SELECT COALESCE(sum(q.marks), 0)
                       FROM answers s JOIN questions q ON q.id = s.question_id
                      WHERE s.attempt_id = a.id AND s.selected_option = q.correct_option)
      WHERE a.id = ANY($1::int[]) AND a.submitted_at IS NULL`,
    [attemptIds],
  );
}

/**
 * Grades attempts whose time ran out without a submission, for example because the browser
 * was closed. Pages call this before reading results, so no background job is needed.
 */
export async function finishExpired(filter: { studentId?: number; assessmentId?: number }) {
  const where = `submitted_at IS NULL AND deadline <= now()
    AND ($1::int IS NULL OR student_id = $1) AND ($2::int IS NULL OR assessment_id = $2)`;
  const values = [filter.studentId ?? null, filter.assessmentId ?? null];

  const { rows } = await db.query(`SELECT 1 FROM attempts WHERE ${where} LIMIT 1`, values);
  if (rows.length === 0) return;
  await transaction(async (client) => {
    const locked = await client.query(
      `SELECT id FROM attempts WHERE ${where} ORDER BY id FOR UPDATE`,
      values,
    );
    await gradeAttempts(client, locked.rows.map((r) => r.id));
  });
}
