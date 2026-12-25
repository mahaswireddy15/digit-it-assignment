"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { changePassword, getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { passwordProblem, text, type FormState } from "@/lib/forms";

// These always act on the signed-in user. No id is accepted from the browser.
async function requireUser() {
  return (await getCurrentUser()) ?? redirect("/login/student");
}

export async function saveProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = { phone: text(form, "phone"), about: text(form, "about") };
  if (values.phone && !/^\+?[\d\s-]{7,20}$/.test(values.phone)) {
    return { error: "Enter a valid phone number, or leave it blank.", values };
  }
  if (values.about.length > 500) return { error: "Keep this under 500 characters.", values };
  await db.query("UPDATE users SET phone = $2, about = $3 WHERE id = $1", [user.id, values.phone, values.about]);
  revalidatePath(`/${user.role}`, "layout");
  return { saved: true };
}

export async function savePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const next = String(form.get("next") ?? "");
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (next !== form.get("confirm")) return { error: "The two new passwords do not match." };
  if (!(await changePassword(user.id, String(form.get("current") ?? ""), next))) {
    return { error: "Your current password is not correct." };
  }
  return { saved: true };
}
