import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import type { Role } from "./roles";

const COOKIE = "session";
const SESSION_HOURS = 12;

export type User = { id: number; name: string; email: string; role: Role };

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Compared against when the email is unknown, so both cases take the same time
// and response speed does not reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", 12);

/** Returns the user when the email and password match an active account. */
export async function verifyCredentials(email: string, password: string): Promise<User | null> {
  const { rows } = await db.query(
    "SELECT id, name, email, role, password_hash, is_active FROM users WHERE email = $1",
    [email],
  );
  const row = rows[0];
  const matches = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !matches || !row.is_active) return null;
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  await db.query("DELETE FROM sessions WHERE expires_at < now()");
  await db.query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [
    hashToken(token),
    userId,
    expires,
  ]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

const API_SESSION_DAYS = 30;

/**
 * Starts a session for the mobile app. The token is returned once, to be kept on the phone,
 * and only its hash is stored, the same as a web session.
 */
export async function createApiSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + API_SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.query("DELETE FROM sessions WHERE expires_at < now()");
  await db.query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [
    hashToken(token),
    userId,
    expires,
  ]);
  return token;
}

/** The user behind an `Authorization: Bearer <token>` header, or null. */
export async function userFromRequest(request: Request): Promise<User | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.email, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND u.is_active`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

/** Ends the session behind a bearer token. */
export async function endApiSession(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (token) await db.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await db.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  store.delete(COOKIE);
}

// cache() means a layout and a page in the same request share one query.
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.email, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND u.is_active`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
});

/** Call at the top of every protected page and server action. */
export async function requireRole(role: Role): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login/${role}`);
  if (user.role !== role) redirect(`/${user.role}`);
  return user;
}

/** Changes a user's own password and signs them out on every other device. */
export async function changePassword(userId: number, current: string, next: string): Promise<boolean> {
  const { rows } = await db.query("SELECT password_hash FROM users WHERE id = $1", [userId]);
  if (!(await bcrypt.compare(current, rows[0].password_hash))) return false;
  await db.query("UPDATE users SET password_hash = $2 WHERE id = $1", [userId, await bcrypt.hash(next, 12)]);
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  await db.query("DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2", [userId, hashToken(token)]);
  return true;
}
