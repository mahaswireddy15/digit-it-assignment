"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { login, type LoginState } from "@/app/actions";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import styles from "./login.module.css";

export default function LoginForm({ role }: { role: Role }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    login.bind(null, role),
    {},
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className={styles.form}>
      {state.error && (
        <p id="login-error" role="alert" className={styles.error}>
          {state.error}{" "}
          {state.correctRole && (
            <Link href={`/login/${state.correctRole}`}>
              Go to {ROLE_LABEL[state.correctRole].toLowerCase()} sign in
            </Link>
          )}
        </p>
      )}

      <div className={styles.field}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
          aria-describedby={state.error ? "login-error" : undefined}
          required
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="password">Password</label>
        <div className={styles.passwordBox}>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            aria-describedby={state.error ? "login-error" : undefined}
            required
          />
          <button
            type="button"
            className={styles.toggle}
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((shown) => !shown)}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <button type="submit" className={styles.submit} disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
