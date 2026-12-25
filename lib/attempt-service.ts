import "server-only";
import type { PoolClient } from "pg";
import { finishExpired, gradeAttempts, type Picks } from "./attempts";
import { db, transaction } from "./db";

// The rules for taking an assessment. The web pages and the mobile API both call these,
// so the two cannot drift apart. Each function takes the student's id, not a cookie.

/** Starts the student's only attempt. Does nothing if they already have one. */
export async function startAttemptFor(studentId: number, assessmentId: number) {
  // FOR SHARE makes this wait if the instructor is unpublishing or releasing right now.
  await db.query(
    `INSERT INTO attempts (assessment_id, student_id, deadline)
     SELECT a.id, $2, now() + make_interval(mins => a.duration_minutes)
       FROM assessments a
       JOIN courses c ON c.id = a.course_id AND c.is_active
       JOIN enrollments e ON e.course_id = c.id AND e.student_id = $2
      WHERE a.id = $1 AND a.status = 'published' AND NOT a.results_released
        FOR SHARE OF a
     ON CONFLICT (assessment_id, student_id) DO NOTHING`,
    [assessmentId, studentId],
  );
}

/** Locks an attempt that is still running. Returns whether there is time left. */
async function lockAttempt(client: PoolClient, attemptId: number, studentId: number) {
  const { rows } = await client.query(
    `SELECT now() < deadline AS in_time FROM attempts
      WHERE id = $1 AND student_id = $2 AND submitted_at IS NULL FOR UPDATE`,
    [attemptId, studentId],
  );
  return rows[0] as { in_time: boolean } | undefined;
}

/** Stores picks, ignoring anything that is not a question of this assessment. */
async function storePicks(client: PoolClient, attemptId: number, picks: Picks) {
  const valid = Object.entries(picks).filter(
    ([id, option]) => /^\d{1,9}$/.test(id) && [0, 1, 2, 3].includes(option),
  );
  await client.query(
    `INSERT INTO answers (attempt_id, question_id, selected_option)
     SELECT a.id, q.id, p.option
       FROM unnest($2::int[], $3::int[]) AS p(question_id, option)
       JOIN attempts a ON a.id = $1
       JOIN questions q ON q.id = p.question_id AND q.assessment_id = a.assessment_id
     ON CONFLICT (attempt_id, question_id) DO UPDATE SET selected_option = EXCLUDED.selected_option`,
    [attemptId, valid.map(([id]) => Number(id)), valid.map(([, option]) => option)],
  );
}

/** Saves picks during the attempt. Returns false once time is up or it was submitted. */
export async function saveAnswersFor(studentId: number, attemptId: number, picks: Picks): Promise<boolean> {
  return transaction(async (client) => {
    const attempt = await lockAttempt(client, attemptId, studentId);
    if (!attempt?.in_time) return false;
    await storePicks(client, attemptId, picks);
    return true;
  });
}

/** Submits and grades. A second submission finds no running attempt and changes nothing. */
export async function submitAttemptFor(studentId: number, attemptId: number, unsaved: Picks) {
  await transaction(async (client) => {
    const attempt = await lockAttempt(client, attemptId, studentId);
    if (!attempt) return;
    if (attempt.in_time) await storePicks(client, attemptId, unsaved);
    await gradeAttempts(client, [attemptId]);
  });
}

/** The server's view of a running attempt, or null when it has ended. */
export async function loadAttemptFor(
  studentId: number,
  attemptId: number,
): Promise<{ remainingMs: number; picks: Picks } | null> {
  await finishExpired({ studentId });
  const { rows } = await db.query(
    `SELECT (extract(epoch FROM deadline - now()) * 1000)::int AS remaining,
            (SELECT json_object_agg(question_id, selected_option) FROM answers WHERE attempt_id = p.id) AS picks
       FROM attempts p WHERE id = $1 AND student_id = $2 AND submitted_at IS NULL`,
    [attemptId, studentId],
  );
  return rows[0] ? { remainingMs: rows[0].remaining, picks: rows[0].picks ?? {} } : null;
}
