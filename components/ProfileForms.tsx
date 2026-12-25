"use client";

import { useActionState } from "react";
import { savePassword, saveProfile } from "@/app/profile-actions";
import type { FormState } from "@/lib/forms";
import styles from "./ui.module.css";

function Message({ state, saved }: { state: FormState; saved: string }) {
  if (state.error) return <p role="alert" className={styles.error}>{state.error}</p>;
  return state.saved ? <p role="status" className={styles.success}>{saved}</p> : null;
}

export function ContactForm({ phone, about }: { phone: string; about: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, {});
  const values = state.values ?? { phone, about };
  return (
    <form action={action} className={styles.form}>
      <Message state={state} saved="Details saved." />
      <div className={styles.field}>
        <label htmlFor="phone">Phone</label>
        <input id="phone" name="phone" type="tel" defaultValue={values.phone} maxLength={20} autoComplete="tel" />
      </div>
      <div className={styles.field}>
        <label htmlFor="about">About you</label>
        <textarea id="about" name="about" defaultValue={values.about} maxLength={500} />
      </div>
      <div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(savePassword, {});
  return (
    <form action={action} className={styles.form}>
      <Message state={state} saved="Password changed. Other devices have been signed out." />
      <div className={styles.field}>
        <label htmlFor="current">Current password</label>
        <input id="current" name="current" type="password" autoComplete="current-password" required />
      </div>
      <div className={styles.field}>
        <label htmlFor="next">New password</label>
        <input id="next" name="next" type="password" autoComplete="new-password" minLength={8} required />
        <small>At least 8 characters.</small>
      </div>
      <div className={styles.field}>
        <label htmlFor="confirm">New password again</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </div>
      <div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Saving…" : "Change password"}
        </button>
      </div>
    </form>
  );
}
