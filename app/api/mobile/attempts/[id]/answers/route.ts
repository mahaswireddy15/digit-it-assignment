import { cleanPicks, error, json, readJson, studentFrom, preflight } from "@/lib/api";
import { saveAnswersFor } from "@/lib/attempt-service";
import { parseId } from "@/lib/params";

/** Saves answers during the attempt. Refused once time is up or the attempt is submitted. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await studentFrom(request);
  if ("response" in auth) return auth.response;
  const attemptId = parseId((await params).id);
  if (!attemptId) return error("Not found.", 404);
  const body = await readJson(request);
  const saved = await saveAnswersFor(auth.user.id, attemptId, cleanPicks(body?.picks));
  if (!saved) return error("Time is up, or this attempt was already submitted.", 409);
  return json({ saved: true });
}

export const OPTIONS = preflight;
