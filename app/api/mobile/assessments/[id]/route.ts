import { db } from "@/lib/db";
import { error, json, studentFrom, preflight } from "@/lib/api";
import { loadAttemptFor } from "@/lib/attempt-service";
import { finishExpired } from "@/lib/attempts";
import { assessmentState, listAssessments, topicResults } from "@/lib/student";
import { parseId } from "@/lib/params";

/**
 * One assessment for the student, shaped by its state. The correct answers are only sent
 * once results are released, the same rule as the web app.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await studentFrom(request);
  if ("response" in auth) return auth.response;
  const user = auth.user;
  const assessmentId = parseId((await params).id);
  if (!assessmentId) return error("Not found.", 404);
  await finishExpired({ studentId: user.id, assessmentId });

  const [a] = await listAssessments(user.id, { assessmentId });
  if (!a) return error("Not found.", 404);
  const state = assessmentState(a);
  const base = {
    id: a.id,
    title: a.title,
    kind: a.kind,
    course: a.course,
    instructions: a.instructions,
    duration_minutes: a.duration_minutes,
    pass_marks: a.pass_marks,
    marks: a.marks,
    question_count: a.questions,
    state,
    attempt_id: a.attempt_id,
  };

  if (state === "in-progress") {
    const [attempt, { rows }] = await Promise.all([
      loadAttemptFor(user.id, a.attempt_id!),
      db.query("SELECT id, text, options, marks FROM questions WHERE assessment_id = $1 ORDER BY id", [a.id]),
    ]);
    return json({
      ...base,
      remaining_ms: attempt?.remainingMs ?? 0,
      picks: attempt?.picks ?? {},
      // The correct option is deliberately absent here.
      questions: rows,
    });
  }

  if (state === "released") {
    const [topics, { rows }] = await Promise.all([
      topicResults(user.id, a.id),
      db.query(
        `SELECT q.id, q.text, q.options, q.correct_option, q.explanation, q.marks, s.selected_option
           FROM questions q LEFT JOIN answers s ON s.question_id = q.id AND s.attempt_id = $2
          WHERE q.assessment_id = $1 ORDER BY q.id`,
        [a.id, a.attempt_id],
      ),
    ]);
    return json({
      ...base,
      score: a.score,
      total: a.marks,
      passed: a.score! >= a.pass_marks,
      questions: rows,
      topics: topics.map((t) => ({ topic: t.topic, earned: t.earned, total: t.total, percent: t.percent, isWeak: t.isWeak })),
    });
  }

  return json(base);
}

export const OPTIONS = preflight;
