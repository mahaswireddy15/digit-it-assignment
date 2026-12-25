import "server-only";
import { userFromRequest, type User } from "./auth";

// Helpers for the mobile API under /api/mobile. Every response is JSON, and every route
// that needs a user checks the bearer token first.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...CORS } });

/** Answers the browser's preflight check for a cross-origin request. */
export const preflight = () => new Response(null, { status: 204, headers: CORS });

export const error = (message: string, status: number) => json({ error: message }, status);

/** The signed-in student, or a 401 response to return straight away. */
export async function studentFrom(request: Request): Promise<{ user: User } | { response: Response }> {
  const user = await userFromRequest(request);
  if (!user) return { response: error("Please sign in again.", 401) };
  if (user.role !== "student") return { response: error("The mobile app is for students.", 403) };
  return { user };
}

/** Reads a JSON body, or returns null when it is missing or malformed. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Keeps only valid answers, the same rule as the web app: question id to option 0 to 3. */
export function cleanPicks(value: unknown): Record<number, number> {
  const picks: Record<number, number> = {};
  if (!value || typeof value !== "object") return picks;
  for (const [id, option] of Object.entries(value as Record<string, unknown>)) {
    if (/^\d{1,9}$/.test(id) && Number.isInteger(option) && (option as number) >= 0 && (option as number) <= 3) {
      picks[Number(id)] = option as number;
    }
  }
  return picks;
}
