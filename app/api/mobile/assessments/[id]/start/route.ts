import { error, json, studentFrom, preflight } from "@/lib/api";
import { startAttemptFor } from "@/lib/attempt-service";
import { listAssessments, assessmentState } from "@/lib/student";
import { parseId } from "@/lib/params";

/** Starts the student's only attempt. The timer starts here, on the server. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await studentFrom(request);
  if ("response" in auth) return auth.response;
  const assessmentId = parseId((await params).id);
  if (!assessmentId) return error("Not found.", 404);

  await startAttemptFor(auth.user.id, assessmentId);
  const [a] = await listAssessments(auth.user.id, { assessmentId });
  if (!a) return error("Not found.", 404);
  if (assessmentState(a) !== "in-progress") return error("This assessment cannot be started.", 409);
  return json({ attempt_id: a.attempt_id });
}

export const OPTIONS = preflight;
