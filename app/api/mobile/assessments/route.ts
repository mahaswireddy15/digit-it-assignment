import { finishExpired } from "@/lib/attempts";
import { json, studentFrom, preflight } from "@/lib/api";
import { assessmentState, listAssessments } from "@/lib/student";

/** The student's quizzes and assessments, with the state of each one. */
export async function GET(request: Request) {
  const auth = await studentFrom(request);
  if ("response" in auth) return auth.response;
  await finishExpired({ studentId: auth.user.id });
  const items = await listAssessments(auth.user.id);
  return json({
    user: { id: auth.user.id, name: auth.user.name },
    assessments: items.map((a) => ({
      id: a.id,
      title: a.title,
      kind: a.kind,
      course: a.course,
      duration_minutes: a.duration_minutes,
      questions: a.questions,
      marks: a.marks,
      pass_marks: a.pass_marks,
      state: assessmentState(a),
      score: a.score,
    })),
  });
}


export const OPTIONS = preflight;
