"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession, verifyCredentials } from "@/lib/auth";
import { isRole, ROLE_LABEL, type Role } from "@/lib/roles";

export type LoginState = { error?: string; email?: string; correctRole?: Role };

export async function login(role: string, _prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!isRole(role)) return { error: "Unknown sign-in page.", email };
  if (!email || !password) return { error: "Enter your email and password.", email };

  let user;
  try {
    user = await verifyCredentials(email, password);
    // The role is only mentioned once the password has been proved correct.
    if (user?.role === role) await createSession(user.id);
  } catch (error) {
    console.error("Login failed:", error);
    return { error: "We couldn't reach the server. Please try again in a moment.", email };
  }

  if (!user) return { error: "Email or password is incorrect.", email };
  if (user.role !== role) {
    return {
      error: `This account is registered as ${ROLE_LABEL[user.role].toLowerCase()}.`,
      email,
      correctRole: user.role,
    };
  }
  redirect(`/${role}`); // must stay outside try/catch: redirect works by throwing
}

export async function logout() {
  await destroySession();
  redirect("/login/student");
}
