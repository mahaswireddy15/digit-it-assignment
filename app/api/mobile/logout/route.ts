import { endApiSession } from "@/lib/auth";
import { json, preflight } from "@/lib/api";

export async function POST(request: Request) {
  await endApiSession(request);
  return json({ ok: true });
}

export const OPTIONS = preflight;
