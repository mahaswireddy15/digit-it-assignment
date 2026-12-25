"use client";

import { useActionState } from "react";
import styles from "@/components/ui.module.css";
import { ROLE_LABEL, ROLES } from "@/lib/roles";
import type { FormState } from "@/lib/forms";
import { saveUser } from "../actions";

type Details = { name: string; email: string; idNumber: string; department: string; semester: string };
type Props = { user?: Details & { id: number } };

/** Used to add a user, and to edit one when `user` is given. */
export default function UserForm({ user }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveUser.bind(null, user?.id ?? null),
    {},
  );
  // After an error, keep what was typed.
  const empty = { name: "", email: "", idNumber: "", department: "", semester: "" };
  const values: Record<string, string> = state.values ?? { ...empty, ...user, id: "", role: "student" };

  return (
    <form action={action} className={styles.form}>
      {state.error && <p role="alert" className={styles.error}>{state.error}</p>}
      {state.saved && <p role="status" className={styles.success}>Changes saved.</p>}

      <div className={styles.field}>
        <label htmlFor="name">Full name</label>
        <input id="name" name="name" defaultValue={values.name} maxLength={100} required />
      </div>
      <div className={styles.field}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" defaultValue={values.email} autoComplete="off" required />
      </div>
      {!user && (
        <div className={styles.field}>
          <label htmlFor="role">Role</label>
          {/* key: React does not re-apply a select's defaultValue without a remount */}
          <select id="role" name="role" key={values.role} defaultValue={values.role}>
            {ROLES.map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]}</option>
            ))}
          </select>
          <small>The role can't be changed later.</small>
        </div>
      )}
      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="idNumber">Roll number or staff ID</label>
          <input id="idNumber" name="idNumber" defaultValue={values.idNumber} maxLength={30} />
        </div>
        <div className={styles.field}>
          <label htmlFor="semester">Semester (students)</label>
          <input id="semester" name="semester" defaultValue={values.semester} maxLength={20} />
        </div>
      </div>
      <div className={styles.field}>
        <label htmlFor="department">Department</label>
        <input id="department" name="department" defaultValue={values.department} maxLength={80} />
      </div>
      <div className={styles.field}>
        <label htmlFor="password">{user ? "New password" : "Password"}</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          aria-describedby="password-help"
          required={!user}
        />
        <small id="password-help">
          {user ? "Leave blank to keep the current password." : "At least 8 characters."}
        </small>
      </div>
      <div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Saving…" : user ? "Save changes" : "Add user"}
        </button>
      </div>
    </form>
  );
}
