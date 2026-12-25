"use client";

import { useActionState } from "react";
import { markSubmission } from "@/app/instructor/project-actions";
import styles from "@/components/ui.module.css";
import type { FormState } from "@/lib/forms";

type Props = {
  submissionId: number;
  version: number;
  student: string;
  maxMarks: number;
  marks: number | null;
  feedback: string;
};

export default function MarkForm(props: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    markSubmission.bind(null, props.submissionId, props.version),
    {},
  );
  const values = state.values ?? { marks: String(props.marks ?? ""), feedback: props.feedback };

  return (
    <form action={action} className={styles.form} aria-label={`Marks for ${props.student}`}>
      {state.error && <p role="alert" className={styles.error}>{state.error}</p>}
      {state.saved && <p role="status" className={styles.success}>Marks saved.</p>}
      <div className={styles.field}>
        <label htmlFor={`marks-${props.submissionId}`}>Marks out of {props.maxMarks}</label>
        <input
          id={`marks-${props.submissionId}`}
          name="marks"
          type="number"
          min={0}
          max={props.maxMarks}
          defaultValue={values.marks}
          required
        />
      </div>
      <div className={styles.field}>
        <label htmlFor={`feedback-${props.submissionId}`}>Feedback (optional)</label>
        <textarea id={`feedback-${props.submissionId}`} name="feedback" defaultValue={values.feedback} maxLength={2000} />
      </div>
      <div>
        <button type="submit" className={styles.primary} disabled={pending}>
          {pending ? "Saving…" : props.marks === null ? "Save marks" : "Update marks"}
        </button>
      </div>
    </form>
  );
}
