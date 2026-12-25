import { cleanPicks, error, json, readJson, studentFrom, preflight } from "@/lib/api";
import { submitAttemptFor } from "@/lib/attempt-service";
import { parseId } from "@/lib/params";

/** Submits and grades. Sending it twice changes nothing the second time. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await studentFrom(request);
  if ("response" in auth) return auth.response;
  const attemptId = parseId((await params).id);
  if (!attemptId) return error("Not found.", 404);
  const body = await readJson(request);
  await submitAttemptFor(auth.user.id, attemptId, cleanPicks(body?.picks));
  return json({ submitted: true });
}

export const OPTIONS = preflight;
