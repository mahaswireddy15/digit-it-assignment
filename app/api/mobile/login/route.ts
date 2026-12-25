import { createApiSession, verifyCredentials } from "@/lib/auth";
import { error, json, readJson, preflight } from "@/lib/api";

/** Signs a student in and returns a token for the phone to keep. */
export async function POST(request: Request) {
  const body = await readJson(request);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!email || !password) return error("Enter your email and password.", 400);

  const user = await verifyCredentials(email, password);
  if (!user) return error("Email or password is incorrect.", 401);
  if (user.role !== "student") return error("The mobile app is for students. Use the web app for your account.", 403);

  const token = await createApiSession(user.id);
  return json({ token, user: { id: user.id, name: user.name, email: user.email } });
}

export const OPTIONS = preflight;
