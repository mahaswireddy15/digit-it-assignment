"use client";

import { useActionState } from "react";
import styles from "@/components/ui.module.css";
import type { FormState } from "@/lib/forms";
import { saveProject } from "../project-actions";

type Props = {
  /** Given when creating; a project cannot move to another course later. */
  courses?: { id: number; title: string }[];
  project?: { id: number; title: string; description: string; due: string; maxMarks: string };
};

export default function ProjectForm({ courses, project }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveProject.bind(null, project?.id ?? null),
    {},
  );
  const values: Record<string, string | number> = state.values ??
    project ?? { course: "", title: "", description: "", due: "", maxMarks: "20" };

  return (
    <form action={action} className={styles.form}>
      {state.error && <p role="alert" className={styles.error}>{state.error}</p>}
      {state.saved && <p role="status" className={styles.success}>Changes saved.</p>}

      {courses && (
        <div className={styles.field}>
          <label htmlFor="course">Course</label>
          {/* key: React does not re-apply a select's defaultValue without a remount */}
          <select id="course" name="course" key={values.course} defaultValue={values.course} required>
            <option value="">Choose a course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </div>
      )}
      <div className={styles.field}>
        <label htmlFor="title">Title</label>
        <input id="title" name="title" defaultValue={values.title} maxLength={150} required />
      </div>
      <div className={styles.field}>
        <label htmlFor="description">What students should do</label>
        <textarea id="description" name="description" defaultValue={values.description} maxLength={5000} required />
      </div>
      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="due">Due (Indian time)</label>
          <input id="due" name="due" type="datetime-local" defaultValue={values.due} required />
        </div>
        <div className={styles.field}>
          <label htmlFor="maxMarks">Marks</label>
          <input id="maxMarks" name="maxMarks" type="number" min={1} max={100} defaultValue={values.maxMarks} required />
        </div>
      </div>
      <div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Saving…" : project ? "Save changes" : "Create project"}
        </button>
      </div>
    </form>
  );
}
