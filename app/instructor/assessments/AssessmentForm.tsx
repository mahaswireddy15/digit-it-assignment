"use client";

import { useActionState } from "react";
import styles from "@/components/ui.module.css";
import type { FormState } from "@/lib/forms";
import { saveAssessment } from "../actions";

type Props = {
  courseId: number;
  assessment?: {
    id: number;
    title: string;
    instructions: string;
    duration: string;
    passMarks: string;
    kind: string;
  };
};

/** Used to create an assessment, and to edit one when `assessment` is given. */
export default function AssessmentForm({ courseId, assessment }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveAssessment.bind(null, courseId, assessment?.id ?? null),
    {},
  );
  const values = state.values ??
    assessment ?? { title: "", instructions: "", duration: "20", passMarks: "", kind: "assessment" };

  return (
    <form action={action} className={styles.form}>
      {state.error && <p role="alert" className={styles.error}>{state.error}</p>}
      {state.saved && <p role="status" className={styles.success}>Changes saved.</p>}

      <div className={styles.field}>
        <label htmlFor="title">Title</label>
        <input id="title" name="title" defaultValue={values.title} maxLength={150} required />
      </div>
      <div className={styles.field}>
        <label htmlFor="instructions">Instructions (optional)</label>
        <textarea id="instructions" name="instructions" defaultValue={values.instructions} maxLength={2000} />
      </div>
      <div className={styles.field}>
        <label htmlFor="kind">Type</label>
        <select id="kind" name="kind" key={values.kind} defaultValue={values.kind}>
          <option value="assessment">Assessment: a formal test</option>
          <option value="quiz">Quiz: a short check-in</option>
        </select>
        <small>Students see quizzes and assessments in separate sections.</small>
      </div>
      <div className={styles.fieldRow}>
        <div className={styles.field}>
          <label htmlFor="duration">Duration (minutes)</label>
          <input id="duration" name="duration" type="number" min={1} max={300} defaultValue={values.duration} required />
        </div>
        <div className={styles.field}>
          <label htmlFor="passMarks">Passing marks</label>
          <input id="passMarks" name="passMarks" type="number" min={1} max={1000} defaultValue={values.passMarks} required />
        </div>
      </div>
      <div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Saving…" : assessment ? "Save settings" : "Create assessment"}
        </button>
      </div>
    </form>
  );
}
