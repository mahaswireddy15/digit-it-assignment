"use client";

import { useActionState } from "react";
import styles from "@/components/ui.module.css";
import type { FormState } from "@/lib/forms";
import { saveCourse } from "../actions";

type Props = {
  instructors: { id: number; name: string }[];
  course?: { id: number; code: string; title: string; description: string; instructorId: number | null };
};

/** Used to add a course, and to edit one when `course` is given. */
export default function CourseForm({ instructors, course }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveCourse.bind(null, course?.id ?? null),
    {},
  );
  // After an error, keep what was typed.
  const values = state.values ?? {
    code: course?.code ?? "",
    title: course?.title ?? "",
    description: course?.description ?? "",
    instructor: String(course?.instructorId ?? ""),
  };

  return (
    <form action={action} className={styles.form}>
      {state.error && <p role="alert" className={styles.error}>{state.error}</p>}
      {state.saved && <p role="status" className={styles.success}>Changes saved.</p>}

      <div className={styles.field}>
        <label htmlFor="code">Course code</label>
        <input id="code" name="code" defaultValue={values.code} maxLength={12} placeholder="CS101" required />
      </div>
      <div className={styles.field}>
        <label htmlFor="title">Title</label>
        <input id="title" name="title" defaultValue={values.title} maxLength={120} required />
      </div>
      <div className={styles.field}>
        <label htmlFor="description">Description (optional)</label>
        <textarea id="description" name="description" defaultValue={values.description} maxLength={2000} />
      </div>
      <div className={styles.field}>
        <label htmlFor="instructor">Instructor</label>
        {/* key: React does not re-apply a select's defaultValue without a remount */}
        <select id="instructor" name="instructor" key={values.instructor} defaultValue={values.instructor}>
          <option value="">Not assigned</option>
          {instructors.map((i) => (
            <option key={i.id} value={i.id}>{i.name}</option>
          ))}
        </select>
      </div>
      <div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Saving…" : course ? "Save changes" : "Add course"}
        </button>
      </div>
    </form>
  );
}
